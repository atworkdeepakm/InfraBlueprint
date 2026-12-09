import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { METHOD_INFO } from './methodMeta';
import { buildSyntheticManifest } from './manifestBuilder';
import type {
  DeviceBlueprint,
  ObjectModelEdge,
  ObjectModelNode,
  ResolvedBlueprintView,
  SelectionState,
  UseCaseId,
} from '../types/blueprint';

const EXCEL_HEADER_COLUMNS = [
  'Report Name',
  'Main Column Name',
  'Column Name',
  'Raw Field Path',
  'File Name',
  'Metric / Unit Type',
  'Logics if any',
  'Command / API Endpoint',
  'Clickable',
] as const;

function xmlEscape(val: string): string {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colLetter(colIdxZeroBased: number): string {
  return String.fromCharCode(65 + colIdxZeroBased);
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(
  fileName: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, fileName);
}

function sanitizeSheetName(name: string, usedNames: Set<string>): string {
  const cleaned = name
    .replace(/[:\\/?*\[\]]/g, '_')
    .trim()
    .slice(0, 31);
  let candidate = cleaned || 'Sheet';
  let counter = 1;
  while (usedNames.has(candidate)) {
    const suffix = `_${counter++}`;
    candidate = cleaned.slice(0, 31 - suffix.length) + suffix;
  }
  usedNames.add(candidate);
  return candidate;
}

export function buildReportHeadersWorkbook(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
}): XLSX.WorkBook {
  const { view, selection } = params;
  const wb = XLSX.utils.book_new();
  const usedSheetNames = new Set<string>();

  const summarySheetName = sanitizeSheetName('Summary & Join Keys', usedSheetNames);
  const summaryRows: (string | number)[][] = [
    ['InfraBlueprint — Pre-Parsing Excel Report Header Specification'],
    ['Generated At', new Date().toISOString()],
    ['Brand & Family', `${view.blueprint.brand} — ${view.blueprint.deviceFamily}`],
    ['Hardware Tier', `${view.tier.name} (${view.tier.tagline})`],
    ['OS / Firmware Version', `${view.version.label} (${view.version.restApiVersion})`],
    ['Collection Use Case', selection.useCase],
    ['Collection Method', `${view.methodMeta.label} (${view.methodSupport.badge})`],
    ['Report Mode', selection.reportMode.toUpperCase()],
    [],
    ['Active Report Sheets Included', 'Active Columns', 'Unmapped Columns', 'Description'],
  ];

  const activeTabs = view.reportTabs.filter((tab) => tab.rows.length > 0);
  const sheetNameByReportName = new Map<string, string>();
  for (const tab of activeTabs) {
    sheetNameByReportName.set(
      tab.spec.reportName,
      sanitizeSheetName(tab.spec.reportName, usedSheetNames),
    );
  }

  for (const tab of activeTabs) {
    summaryRows.push([
      tab.spec.reportName,
      tab.rows.length,
      tab.unmappedCount,
      tab.spec.description,
    ]);
  }

  summaryRows.push([]);
  summaryRows.push(['Verified Collection & Mapping Traps', 'Severity', 'Affected Files', 'Details']);
  for (const trap of view.traps) {
    summaryRows.push([
      `#${trap.number} ${trap.title}`,
      trap.severity.toUpperCase(),
      trap.affectedFiles.join(', '),
      trap.detail,
    ]);
  }

  const summaryWs = XLSX.utils.aoa_to_sheet(summaryRows);
  summaryWs['!cols'] = [{ wch: 36 }, { wch: 22 }, { wch: 28 }, { wch: 76 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, summarySheetName);

  for (const tab of activeTabs) {
    const sheetName = sheetNameByReportName.get(tab.spec.reportName)!;
    const aoa: string[][] = [
      [...EXCEL_HEADER_COLUMNS],
      ...tab.rows.map((row) => [
        row.reportName,
        row.effectiveMainColumnName,
        row.effectiveColumnName,
        row.effectiveRawFieldPath,
        row.effectiveFileName,
        row.metricUnitType,
        row.effectiveLogicsIfAny,
        row.effectiveCommandOrEndpoint,
        row.effectiveClickable,
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = EXCEL_HEADER_COLUMNS.map((colHeader, colIdx) => {
      const maxCellLen = aoa.reduce((max, r) => {
        const val = r[colIdx] ?? '';
        return Math.max(max, String(val).length);
      }, colHeader.length);
      return { wch: Math.min(68, Math.max(14, maxCellLen + 3)) };
    });

    // Merge Col A (Report Name) across all data rows and contiguous Col B (Main Column Name) runs
    const merges: XLSX.Range[] = [];
    if (tab.rows.length > 1) {
      merges.push({ s: { r: 1, c: 0 }, e: { r: tab.rows.length, c: 0 } });
    }
    let runStart = 0;
    while (runStart < tab.rows.length) {
      const sectionVal = tab.rows[runStart].effectiveMainColumnName;
      let runEnd = runStart;
      while (
        runEnd + 1 < tab.rows.length &&
        tab.rows[runEnd + 1].effectiveMainColumnName === sectionVal
      ) {
        runEnd += 1;
      }
      if (runEnd > runStart) {
        merges.push({ s: { r: runStart + 1, c: 1 }, e: { r: runEnd + 1, c: 1 } });
      }
      runStart = runEnd + 1;
    }
    if (merges.length > 0) {
      ws['!merges'] = merges;
    }

    // Attach clickable internal sheet hyperlinks on Col I (Clickable)
    for (let i = 0; i < tab.rows.length; i += 1) {
      const targetReport = tab.rows[i].effectiveClickable;
      if (!targetReport) continue;
      const targetSheet = sheetNameByReportName.get(targetReport);
      if (!targetSheet) continue;
      const cellAddr = XLSX.utils.encode_cell({ r: i + 1, c: 8 });
      const cell = ws[cellAddr];
      if (cell) {
        cell.l = {
          Target: `#'${targetSheet.replace(/'/g, "''")}'!A1`,
          Tooltip: `Jump to ${targetReport}`,
        };
      }
    }

    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  return wb;
}

const BASELINE_STYLES_XML =
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="0"/>' +
  '<fonts count="4">' +
  '<font><name val="Calibri"/><family val="2"/><color theme="1"/><sz val="11"/><scheme val="minor"/></font>' +
  '<font><name val="Aptos Narrow"/><b val="1"/><color rgb="00000000"/><sz val="12"/></font>' +
  '<font><name val="Aptos Narrow"/><color rgb="00000000"/><sz val="11"/></font>' +
  '<font><name val="Aptos Narrow"/><color rgb="000563C1"/><sz val="11"/><u val="single"/></font>' +
  '</fonts>' +
  '<fills count="4">' +
  '<fill><patternFill/></fill>' +
  '<fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="00F2F2F2"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="00FFFFFF"/></patternFill></fill>' +
  '</fills>' +
  '<borders count="2">' +
  '<border><left/><right/><top/><bottom/><diagonal/></border>' +
  '<border><left style="thin"><color rgb="00000000"/></left><right style="thin"><color rgb="00000000"/></right><top style="thin"><color rgb="00000000"/></top><bottom style="thin"><color rgb="00000000"/></bottom></border>' +
  '</borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="6">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" xfId="0"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" xfId="0"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" xfId="0"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" xfId="0"/>' +
  '<xf numFmtId="0" fontId="3" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" xfId="0"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0" hidden="0"/></cellStyles>' +
  '</styleSheet>';

export async function buildBaselineStyledXlsxUint8Array(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
}): Promise<Uint8Array> {
  const { view, selection } = params;
  const isRest = METHOD_INFO[selection.method].isRestEndpoint;
  const headerCols = isRest
    ? [
        'Report Name',
        'Main Column Name',
        'Column Name',
        'Field in Raw JSON',
        'File Name',
        'Logics if any',
        'API Endpoint',
        'Clickable',
      ]
    : [
        'Report Name',
        'Main Column Name',
        'Column Name',
        'Field in Raw Log',
        'File Name',
        'Logics if any',
        'Command',
        'Clickable',
      ];

  const activeTabs = view.reportTabs.filter((tab) => tab.rows.length > 0);
  const usedSheetNames = new Set<string>();
  const sheetNameByReportName = new Map<string, string>();
  for (const tab of activeTabs) {
    sheetNameByReportName.set(
      tab.spec.reportName,
      sanitizeSheetName(tab.spec.reportName, usedSheetNames),
    );
  }

  const zip = new JSZip();
  const contentTypeOverrides: string[] = [
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
  ];
  const workbookSheetsXml: string[] = [];
  const workbookRelsXml: string[] = [];
  const filterDefinedNamesXml: string[] = [];

  activeTabs.forEach((tab, tabIdx) => {
    const sheetNumber = tabIdx + 1;
    const sheetName = sheetNameByReportName.get(tab.spec.reportName)!;
    const escapedSheetName = xmlEscape(sheetName);
    const totalRows = tab.rows.length + 1;
    const dimensionRef = `A1:H${totalRows}`;

    contentTypeOverrides.push(
      `<Override PartName="/xl/worksheets/sheet${sheetNumber}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    );
    workbookSheetsXml.push(
      `<sheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" name="${escapedSheetName}" sheetId="${sheetNumber}" state="visible" r:id="rId${sheetNumber}"/>`,
    );
    workbookRelsXml.push(
      `<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="/xl/worksheets/sheet${sheetNumber}.xml" Id="rId${sheetNumber}"/>`,
    );
    const quotedSheetRef = `'${sheetName.replace(/'/g, "''")}'`;
    filterDefinedNamesXml.push(
      `<definedName name="_xlnm._FilterDatabase" localSheetId="${tabIdx}" hidden="1">${xmlEscape(quotedSheetRef)}!$A$1:$H$${totalRows}</definedName>`,
    );

    const mergeRefs: string[] = [];
    if (tab.rows.length > 1) {
      mergeRefs.push(`A2:A${totalRows}`);
    }

    const colBRunStarts = new Set<number>([0]);
    let runStart = 0;
    while (runStart < tab.rows.length) {
      const sectionVal = tab.rows[runStart].effectiveMainColumnName;
      let runEnd = runStart;
      while (
        runEnd + 1 < tab.rows.length &&
        tab.rows[runEnd + 1].effectiveMainColumnName === sectionVal
      ) {
        runEnd += 1;
      }
      if (runEnd > runStart) {
        mergeRefs.push(`B${runStart + 2}:B${runEnd + 2}`);
      }
      runStart = runEnd + 1;
      if (runStart < tab.rows.length) {
        colBRunStarts.add(runStart);
      }
    }

    const rowMatrix: string[][] = [
      headerCols,
      ...tab.rows.map((row, idx) => {
        const cleanLogic =
          !row.effectiveLogicsIfAny ||
          row.effectiveLogicsIfAny.trim() === '—' ||
          row.effectiveLogicsIfAny.trim() === '-'
            ? ''
            : row.effectiveLogicsIfAny;
        const targetSheet = row.effectiveClickable
          ? sheetNameByReportName.get(row.effectiveClickable)
          : undefined;
        const clickableText = targetSheet ? `Clickable to ${targetSheet}` : '';
        return [
          idx === 0 ? tab.spec.reportName : '',
          colBRunStarts.has(idx) ? row.effectiveMainColumnName : '',
          row.effectiveColumnName,
          row.effectiveRawFieldPath,
          row.effectiveFileName,
          cleanLogic,
          row.effectiveCommandOrEndpoint,
          clickableText,
        ];
      }),
    ];

    const defaultWidths = [20, 24, 30, 44, 28, 46, 44, 26];
    const colsXml = defaultWidths
      .map((baseW, cIdx) => {
        const maxLen = rowMatrix.reduce(
          (mx, r) => Math.max(mx, String(r[cIdx] ?? '').length),
          baseW - 3,
        );
        const w = Math.min(64, Math.max(baseW, maxLen + 3));
        return `<col width="${w}" customWidth="1" min="${cIdx + 1}" max="${cIdx + 1}"/>`;
      })
      .join('');

    const hyperlinkEntries: Array<{ ref: string; id: string; target: string }> = [];
    const rowsXml = rowMatrix
      .map((cells, rIdx) => {
        const excelRow = rIdx + 1;
        const ht = rIdx === 0 ? 24 : 20;
        const cellsXml = cells
          .map((val, cIdx) => {
            const ref = `${colLetter(cIdx)}${excelRow}`;
            let styleId = 3;
            if (rIdx === 0) {
              styleId = 1;
            } else if (cIdx === 0 || cIdx === 1) {
              styleId = 2;
            } else if (cIdx === 7 && val) {
              const targetReport = tab.rows[rIdx - 1].effectiveClickable;
              const targetSheet = sheetNameByReportName.get(targetReport);
              if (targetSheet) {
                styleId = 5;
                const relId = `rId${hyperlinkEntries.length + 1}`;
                hyperlinkEntries.push({
                  ref,
                  id: relId,
                  target: `#'${targetSheet.replace(/'/g, "''")}'!A1`,
                });
              }
            }
            const inner = val ? `<is><t>${xmlEscape(val)}</t></is>` : '';
            return `<c r="${ref}" s="${styleId}" t="inlineStr">${inner}</c>`;
          })
          .join('');
        return `<row r="${excelRow}" ht="${ht}" customHeight="1">${cellsXml}</row>`;
      })
      .join('');

    const mergesXml =
      mergeRefs.length > 0
        ? `<mergeCells count="${mergeRefs.length}">${mergeRefs
            .map((ref) => `<mergeCell ref="${ref}"/>`)
            .join('')}</mergeCells>`
        : '';

    const hyperlinksXml =
      hyperlinkEntries.length > 0
        ? `<hyperlinks>${hyperlinkEntries
            .map(
              (hl) =>
                `<hyperlink xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ref="${hl.ref}" r:id="${hl.id}"/>`,
            )
            .join('')}</hyperlinks>`
        : '';

    const sheetXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetPr><outlinePr summaryBelow="1" summaryRight="1"/><pageSetUpPr/></sheetPr>' +
      `<dimension ref="${dimensionRef}"/>` +
      '<sheetViews><sheetView showGridLines="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A1" sqref="A1"/></sheetView></sheetViews>' +
      '<sheetFormatPr baseColWidth="8" defaultRowHeight="15"/>' +
      `<cols>${colsXml}</cols>` +
      `<sheetData>${rowsXml}</sheetData>` +
      `<autoFilter ref="${dimensionRef}"/>` +
      mergesXml +
      hyperlinksXml +
      '<pageMargins left="0.75" right="0.75" top="1" bottom="1" header="0.5" footer="0.5"/>' +
      '</worksheet>';

    zip.file(`xl/worksheets/sheet${sheetNumber}.xml`, sheetXml);

    if (hyperlinkEntries.length > 0) {
      const sheetRelsXml =
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        hyperlinkEntries
          .map(
            (hl) =>
              `<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xmlEscape(hl.target)}" TargetMode="External" Id="${hl.id}"/>`,
          )
          .join('') +
        '</Relationships>';
      zip.file(`xl/worksheets/_rels/sheet${sheetNumber}.xml.rels`, sheetRelsXml);
    }
  });

  workbookRelsXml.push(
    `<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml" Id="rId${activeTabs.length + 1}"/>`,
  );

  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      contentTypeOverrides.join('') +
      '</Types>',
  );
  zip.file(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml" Id="rId1"/>' +
      '</Relationships>',
  );
  zip.file(
    'xl/workbook.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<workbookPr/><bookViews><workbookView visibility="visible" minimized="0" showHorizontalScroll="1" showVerticalScroll="1" showSheetTabs="1" tabRatio="600" firstSheet="0" activeTab="0" autoFilterDateGrouping="1"/></bookViews>' +
      `<sheets>${workbookSheetsXml.join('')}</sheets>` +
      (filterDefinedNamesXml.length > 0
        ? `<definedNames>${filterDefinedNamesXml.join('')}</definedNames>`
        : '') +
      '<calcPr calcId="124519" fullCalcOnLoad="1"/></workbook>',
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${workbookRelsXml.join('')}</Relationships>`,
  );
  zip.file('xl/styles.xml', BASELINE_STYLES_XML);

  return zip.generateAsync({ type: 'uint8array' });
}

export async function exportReportHeadersXlsx(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
}): Promise<void> {
  const { view, selection } = params;
  const filename = `InfraBlueprint_${view.blueprint.id}_${selection.reportMode}_headers.xlsx`;
  if (selection.reportMode === 'baseline') {
    const bytes = await buildBaselineStyledXlsxUint8Array({ view, selection });
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    triggerBlobDownload(blob, filename);
    return;
  }
  const wb = buildReportHeadersWorkbook({ view, selection });
  const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbOut], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, filename);
}

export async function exportSyntheticPackZip(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  activeScopeLabel?: string;
}): Promise<void> {
  const { view, selection, activeScopeLabel } = params;
  const zip = new JSZip();

  const manifest = buildSyntheticManifest(view, selection, activeScopeLabel);
  zip.file('collection_manifest.json', JSON.stringify(manifest, null, 2) + '\n');

  const readme = [
    '========================================================================',
    `SYNTHETIC SAMPLE DATA — Modeled on Official ${view.blueprint.brand} Documentation`,
    'Zero Live Client Data',
    '========================================================================',
    '',
    `Device:            ${view.blueprint.brand} ${view.blueprint.deviceFamily} (${view.tier.name})`,
    `Version Scope:     ${view.version.label}`,
    `Report Mode:       ${selection.reportMode}`,
    `Collection Method: ${view.methodMeta.label}`,
    `Active Scope:      ${manifest.activePurpose}`,
    `Manifest Contract: collection_manifest.json (schemaVersion ${manifest.schemaVersion})`,
    `Files Included:    ${view.syntheticFiles.length + 1}`,
    '',
    'File Manifest:',
    '- collection_manifest.json  [InfraBlueprint Evidence Contract v1.0.0]',
    ...view.syntheticFiles.map(
      (f) => `- ${f.fileName}  [${f.sourceCommandOrPath}] — ${f.description}`,
    ),
    '',
  ].join('\n');

  zip.file('README_SYNTHETIC_PACK.txt', readme);
  for (const file of view.syntheticFiles) {
    zip.file(file.fileName, (file.content || `// ${file.sourceCommandOrPath} (URI Verified • Schema Pending)`) + '\n');
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const fileName = `InfraBlueprint_${view.blueprint.id}_${selection.method}_${selection.reportMode}_synthetic_pack.zip`;
  triggerBlobDownload(blob, fileName);
}

export async function exportScriptBundleZip(params: {
  commandsFileName: string;
  commandsFileContent: string;
  runnerFileName: string;
  runnerFileContent: string;
  readmeContent: string;
  bundleName: string;
}): Promise<void> {
  const zip = new JSZip();
  zip.file(params.commandsFileName, params.commandsFileContent);
  zip.file(params.runnerFileName, params.runnerFileContent);
  zip.file('README_RUN.txt', params.readmeContent);
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, params.bundleName);
}

export function exportArrowsAppJson(params: {
  nodes: ObjectModelNode[];
  edges: ObjectModelEdge[];
  positions: Record<string, { x: number; y: number }>;
  blueprint: DeviceBlueprint;
  useCase: UseCaseId;
}): void {
  const { nodes, edges, positions, blueprint, useCase } = params;

  const arrowsPayload = {
    style: {
      'font-family': 'sans-serif',
      'background-color': '#ffffff',
      'node-color': '#f8fafc',
      'border-color': '#334155',
      'border-width': 2,
      radius: 46,
      'node-padding': 4,
      'arrow-color': '#475569',
      'arrow-width': 2,
      'caption-position': 'inside',
      'caption-max-width': 200,
    },
    nodes: nodes.map((node) => {
      const pos = positions[node.id] ?? { x: node.defaultX, y: node.defaultY };
      return {
        id: node.id,
        position: { x: Math.round(pos.x), y: Math.round(pos.y) },
        caption: node.label,
        labels: [node.sourceFile],
        properties: {
          reportName: node.reportName,
          primaryKey: node.primaryKey,
          role: node.isHub
            ? 'Hub'
            : node.isBridge
              ? 'Bridge'
              : node.isExternal
                ? 'External Master DB'
                : 'Entity',
        },
        style: node.isHub
          ? { 'node-color': '#eef2ff', 'border-color': '#4f46e5' }
          : node.isExternal
            ? { 'node-color': '#fffbeb', 'border-color': '#d97706' }
            : node.isBridge
              ? { 'node-color': '#ecfeff', 'border-color': '#0891b2' }
              : {},
      };
    }),
    relationships: edges.map((edge) => ({
      id: edge.id,
      fromId: edge.source,
      toId: edge.target,
      type: edge.joinKey,
      properties: {
        cardinality: edge.cardinality,
        style: edge.style ?? 'solid',
      },
    })),
  };

  const fileName = `InfraBlueprint_${blueprint.id}_${useCase}_arrows_model.json`;
  downloadTextFile(
    fileName,
    JSON.stringify(arrowsPayload, null, 2) + '\n',
    'application/json;charset=utf-8',
  );
}

export function parseArrowsAppJson(jsonText: string): {
  nodes: ObjectModelNode[];
  edges: ObjectModelEdge[];
  positions: Record<string, { x: number; y: number }>;
} {
  const parsed = JSON.parse(jsonText) as {
    nodes?: Array<{
      id?: string;
      position?: { x?: number; y?: number };
      caption?: string;
      labels?: string[];
      properties?: {
        reportName?: string;
        primaryKey?: string;
        role?: string;
      };
    }>;
    relationships?: Array<{
      id?: string;
      fromId?: string;
      toId?: string;
      type?: string;
      properties?: { cardinality?: string; style?: string };
    }>;
  };

  if (!parsed || !Array.isArray(parsed.nodes)) {
    throw new Error('Invalid Arrows.app JSON: missing nodes[] array.');
  }

  const positions: Record<string, { x: number; y: number }> = {};
  const nodes: ObjectModelNode[] = parsed.nodes.map((n, idx) => {
    const id = String(n.id || `custom-node-${idx + 1}`);
    const rawX = typeof n.position?.x === 'number' ? n.position.x : 220 + (idx % 4) * 240;
    const rawY = typeof n.position?.y === 'number' ? n.position.y : 140 + Math.floor(idx / 4) * 160;
    const x = Math.max(120, Math.min(1120, rawX));
    const y = Math.max(50, Math.min(670, rawY));
    positions[id] = { x, y };

    const role = n.properties?.role ?? '';
    return {
      id,
      reportName: n.properties?.reportName || n.caption || `Entity ${idx + 1}`,
      label: n.caption || `Entity ${idx + 1}`,
      sourceFile: n.labels?.[0] || 'custom_source.json',
      primaryKey: n.properties?.primaryKey || 'id',
      isHub: role === 'Hub',
      isBridge: role === 'Bridge',
      isExternal: role === 'External Master DB',
      minUseCase: 'infra',
      defaultX: x,
      defaultY: y,
    };
  });

  const validIds = new Set(nodes.map((n) => n.id));
  const edges: ObjectModelEdge[] = (parsed.relationships ?? [])
    .filter((r) => r.fromId && r.toId && validIds.has(r.fromId) && validIds.has(r.toId))
    .map((r, idx) => {
      const card = r.properties?.cardinality;
      const cardinality: '1:1' | '1:N' | 'M:N' =
        card === '1:1' || card === '1:N' || card === 'M:N' ? card : '1:N';
      const lineStyle: 'solid' | 'dashed' =
        r.properties?.style === 'dashed' ? 'dashed' : 'solid';
      return {
        id: String(r.id || `custom-edge-${idx + 1}`),
        source: String(r.fromId),
        target: String(r.toId),
        joinKey: String(r.type || 'join_key'),
        cardinality,
        style: lineStyle,
        minUseCase: 'infra',
      };
    });

  return { nodes, edges, positions };
}
