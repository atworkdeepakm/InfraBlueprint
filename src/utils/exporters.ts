import * as XLSX from 'xlsx';
import JSZip from 'jszip';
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
  'Clickable',
] as const;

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

export function exportReportHeadersXlsx(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
}): void {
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

  for (const tab of view.reportTabs) {
    if (tab.rows.length === 0) continue;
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

  for (const tab of view.reportTabs) {
    if (tab.rows.length === 0) continue;

    const sheetName = sanitizeSheetName(tab.spec.reportName, usedSheetNames);
    const aoa: string[][] = [
      [...EXCEL_HEADER_COLUMNS],
      ...tab.rows.map((row) => [
        row.reportName,
        row.mainColumnName,
        row.columnName,
        row.effectiveRawFieldPath,
        row.effectiveFileName,
        row.metricUnitType,
        row.logicsIfAny,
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
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  const filename = `InfraBlueprint_${view.blueprint.id}_${selection.reportMode}_headers.xlsx`;
  const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbOut], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, filename);
}

export async function exportSyntheticPackZip(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
}): Promise<void> {
  const { view, selection } = params;
  const zip = new JSZip();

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
    `Files Included:    ${view.syntheticFiles.length}`,
    '',
    'File Manifest:',
    ...view.syntheticFiles.map(
      (f) => `- ${f.fileName}  [${f.sourceCommandOrPath}] — ${f.description}`,
    ),
    '',
  ].join('\n');

  zip.file('README_SYNTHETIC_PACK.txt', readme);
  for (const file of view.syntheticFiles) {
    zip.file(file.fileName, file.content + '\n');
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
