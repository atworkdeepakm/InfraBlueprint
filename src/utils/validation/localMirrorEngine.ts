import type {
  CollectionTrap,
  ResolvedBlueprintView,
  ResolvedHeaderRow,
  ResolvedReportTab,
} from '../../types/blueprint';
import {
  normalizeArchiveFileName,
  type IngestedBundle,
  type IngestedRawFile,
} from './bundleIngestor';
import { parseCsvRows, type ReconciliationResult } from './captureReconciler';

export type CellPresenceState = 'populated' | 'zero' | 'explicit_null' | 'missing_key';

export interface MirrorCell {
  headerId: string;
  columnName: string;
  rawValue: string | number | boolean | null;
  displayValue: string;
  state: CellPresenceState;
  isByteColumn: boolean;
  gibValue?: number;
  gbValue?: number;
}

export interface MirrorRow {
  rowIndex: number;
  joinKeyValue: string;
  cells: Record<string, MirrorCell>;
}

export interface MathInvariantAlert {
  severity: 'warning' | 'error';
  message: string;
  rowKey?: string;
}

export interface SheetArchitectAudit {
  rowAndKeyIntegrity: {
    totalRows: number;
    pkColumn: string;
    distinctPkCount: number;
    duplicatePkCount: number;
    duplicateExamples: string[];
  };
  numericExtremes: {
    columnName: string;
    min: number;
    max: number;
  }[];
  unitSpotCheck: {
    rowKey: string;
    columnName: string;
    rawBytes: number;
    gib: number;
    gb: number;
  } | null;
  completeness: {
    overallPct: number;
    populatedCells: number;
    totalCells: number;
    fullyNullColumns: string[];
  };
}

export interface LocalMirrorSheet {
  reportName: string;
  mode: 'structured' | 'cli_text_preview' | 'empty';
  columns: ResolvedHeaderRow[];
  rows: MirrorRow[];
  cliPreviewFiles: { fileName: string; previewText: string; totalLines: number }[];
  mathInvariants: MathInvariantAlert[];
  relatedTraps: CollectionTrap[];
  audit: SheetArchitectAudit;
  backingFiles: string[];
}

export interface LocalMirrorResult {
  sheets: LocalMirrorSheet[];
}

const GIB_DIVISOR = 1024 ** 3;
const GB_DIVISOR = 1000 ** 3;

export function isByteMetricColumn(col: ResolvedHeaderRow): boolean {
  const metric = (col.metricUnitType ?? '').toLowerCase();
  const name = (col.effectiveColumnName || col.columnName).toLowerCase();
  if (/\bbytes?\b/.test(metric) || /\(bytes?\)/.test(name)) return true;
  if (metric === 'integer' || metric === 'float' || metric === 'count') return false;
  return /\bbytes?\b/.test(name);
}

function getContainerRows(parsed: unknown): unknown[] {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    for (const k of ['items', 'value', 'data', 'entries', 'mtree', 'records', 'results']) {
      if (Array.isArray(obj[k])) return obj[k] as unknown[];
    }
    for (const v of Object.values(obj)) {
      if (Array.isArray(v)) return v;
    }
    return [obj];
  }
  return [];
}

interface ExtractedPathValue {
  value: string | number | boolean | null | undefined;
  found: boolean;
}

function walkFromNode(node: unknown, segments: string[]): ExtractedPathValue {
  if (segments.length === 0) {
    if (node === undefined) return { value: undefined, found: false };
    if (node === null) return { value: null, found: true };
    if (typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
      return { value: node, found: true };
    }
    if (Array.isArray(node)) {
      if (node.length === 0) return { value: '[]', found: true };
      const scalars = node
        .map((el) =>
          el === null || el === undefined
            ? ''
            : typeof el === 'object'
              ? JSON.stringify(el)
              : String(el),
        )
        .filter(Boolean);
      return { value: scalars.join(', '), found: true };
    }
    return { value: JSON.stringify(node), found: true };
  }

  if (node === null || node === undefined) {
    return { value: undefined, found: false };
  }

  const [head, ...rest] = segments;
  const match = head.match(/^([^\[]+)(?:\[(\d*)\])?$/);
  if (!match) return { value: undefined, found: false };
  const key = match[1];
  const bracketPresent = head.includes('[');
  const explicitIdx = match[2] !== undefined && match[2] !== '' ? Number(match[2]) : null;

  if (typeof node !== 'object' || Array.isArray(node)) {
    return { value: undefined, found: false };
  }
  const obj = node as Record<string, unknown>;
  if (!(key in obj)) {
    return { value: undefined, found: false };
  }

  const nextVal = obj[key];
  if (!bracketPresent) {
    return walkFromNode(nextVal, rest);
  }

  if (!Array.isArray(nextVal)) {
    return { value: undefined, found: false };
  }
  if (nextVal.length === 0) {
    return { value: '', found: true };
  }

  if (explicitIdx !== null) {
    return walkFromNode(nextVal[explicitIdx], rest);
  }

  // Expand wildcard array inside a single row (e.g. assignedLicenses[].skuId)
  const collected: string[] = [];
  let anyFound = false;
  for (const el of nextVal) {
    const res = walkFromNode(el, rest);
    if (res.found) {
      anyFound = true;
      if (res.value !== null && res.value !== undefined && String(res.value) !== '') {
        collected.push(String(res.value));
      }
    }
  }
  if (!anyFound) return { value: undefined, found: false };
  if (collected.length === 1) {
    const num = Number(collected[0]);
    if (Number.isFinite(num) && collected[0].trim() !== '') {
      return { value: num, found: true };
    }
    return { value: collected[0], found: true };
  }
  return { value: collected.join(', '), found: true };
}

function extractValueForRow(
  rootParsed: unknown,
  rowObj: unknown,
  rowIdx: number,
  rawPath: string,
): ExtractedPathValue {
  const clean = rawPath.trim();
  if (!clean) return { value: undefined, found: false };
  if (clean.startsWith('[].') || clean.startsWith('[0].')) {
    const sub = clean.replace(/^\[\d*\]\./, '').split('.');
    return walkFromNode(rowObj, sub);
  }

  const segs = clean.split('.');
  const firstMatch = segs[0]?.match(/^([^\[]+)\[\]$/);
  if (firstMatch && rootParsed && typeof rootParsed === 'object' && !Array.isArray(rootParsed)) {
    const rootRec = rootParsed as Record<string, unknown>;
    const arrCandidate = rootRec[firstMatch[1]];
    if (Array.isArray(arrCandidate)) {
      const targetEl = arrCandidate[rowIdx] ?? rowObj;
      return walkFromNode(targetEl, segs.slice(1));
    }
  }

  const direct = walkFromNode(rowObj, segs);
  if (direct.found) return direct;

  // Fallback to singleton/root extraction (e.g. value[0].displayName, total_item_count)
  return walkFromNode(rootParsed, segs);
}

function formatCell(
  extracted: ExtractedPathValue,
  header: ResolvedHeaderRow,
): MirrorCell {
  const byteCol = isByteMetricColumn(header);
  const colLabel = header.effectiveColumnName || header.columnName;

  if (!extracted.found) {
    return {
      headerId: header.id,
      columnName: colLabel,
      rawValue: null,
      displayValue: '— (missing)',
      state: 'missing_key',
      isByteColumn: byteCol,
    };
  }

  if (extracted.value === null) {
    return {
      headerId: header.id,
      columnName: colLabel,
      rawValue: null,
      displayValue: 'null',
      state: 'explicit_null',
      isByteColumn: byteCol,
    };
  }

  if (typeof extracted.value === 'number' && extracted.value === 0) {
    return {
      headerId: header.id,
      columnName: colLabel,
      rawValue: 0,
      displayValue: '0',
      state: 'zero',
      isByteColumn: byteCol,
      ...(byteCol ? { gibValue: 0, gbValue: 0 } : {}),
    };
  }

  const raw = extracted.value;
  let gibValue: number | undefined;
  let gbValue: number | undefined;
  if (byteCol && typeof raw === 'number' && Number.isFinite(raw)) {
    gibValue = raw / GIB_DIVISOR;
    gbValue = raw / GB_DIVISOR;
  } else if (byteCol && typeof raw === 'string' && /^\d+(\.\d+)?$/.test(raw.trim())) {
    const num = Number(raw);
    gibValue = num / GIB_DIVISOR;
    gbValue = num / GB_DIVISOR;
  }

  return {
    headerId: header.id,
    columnName: colLabel,
    rawValue: raw ?? null,
    displayValue: raw === undefined ? '' : String(raw),
    state: 'populated',
    isByteColumn: byteCol,
    gibValue,
    gbValue,
  };
}

function resolveRawFileForSheet(
  fileName: string,
  bundle: IngestedBundle,
  reconciliation: ReconciliationResult,
): IngestedRawFile | undefined {
  const recMatch = reconciliation.items.find(
    (it) => it.outputFile.toLowerCase() === fileName.toLowerCase() && it.matchedFile,
  );
  if (recMatch?.matchedFile) return recMatch.matchedFile;
  const exact = bundle.rawFiles.find(
    (f) => f.fileName.toLowerCase() === fileName.toLowerCase(),
  );
  if (exact) return exact;
  const norm = normalizeArchiveFileName(fileName);
  return bundle.rawFiles.find((f) => f.normalizedName === norm);
}

function guessRecordJoinKey(obj: unknown, fallbackIdx: number): string {
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    const r = obj as Record<string, unknown>;
    for (const k of [
      'name',
      'Name',
      'userPrincipalName',
      'UserPrincipalName',
      'serial',
      'serialNumber',
      'hostname',
      'fqdn',
      'id',
      'DomainName',
    ]) {
      const v = r[k];
      if (typeof v === 'string' && v.trim()) return v.trim();
      if (typeof v === 'number') return String(v);
    }
  }
  return `row-${fallbackIdx + 1}`;
}

function runMathInvariants(
  rows: MirrorRow[],
  columns: ResolvedHeaderRow[],
): MathInvariantAlert[] {
  const alerts: MathInvariantAlert[] = [];
  const colMeta = columns.map((c) => ({
    id: c.id,
    name: (c.effectiveColumnName || c.columnName).toLowerCase(),
    label: c.effectiveColumnName || c.columnName,
  }));

  const totalCol = colMeta.find((c) => /\btotal\b/.test(c.name) && !/used|free|avail/.test(c.name));
  const usedCol = colMeta.find((c) => /\bused\b/.test(c.name));
  const freeCol = colMeta.find((c) => /\b(free|avail|available|remaining)\b/.test(c.name));

  for (const row of rows) {
    for (const cm of colMeta) {
      const cell = row.cells[cm.id];
      if (cell && typeof cell.rawValue === 'number' && cell.rawValue < 0) {
        alerts.push({
          severity: 'error',
          rowKey: row.joinKeyValue,
          message: `Negative numeric value (${cell.rawValue}) in "${cm.label}" on row "${row.joinKeyValue}".`,
        });
      }
    }

    if (totalCol && usedCol && freeCol) {
      const tVal = Number(row.cells[totalCol.id]?.rawValue);
      const uVal = Number(row.cells[usedCol.id]?.rawValue);
      const fVal = Number(row.cells[freeCol.id]?.rawValue);
      if (
        Number.isFinite(tVal) &&
        Number.isFinite(uVal) &&
        Number.isFinite(fVal) &&
        tVal > 0 &&
        row.cells[totalCol.id]?.state !== 'missing_key' &&
        row.cells[usedCol.id]?.state !== 'missing_key' &&
        row.cells[freeCol.id]?.state !== 'missing_key'
      ) {
        const delta = Math.abs(uVal + fVal - tVal);
        if (delta / tVal > 0.02) {
          alerts.push({
            severity: 'warning',
            rowKey: row.joinKeyValue,
            message: `Math invariant drift on "${row.joinKeyValue}": Used (${uVal}) + Free (${fVal}) differs from Total (${tVal}) by ${((delta / tVal) * 100).toFixed(1)}%.`,
          });
        }
      }
    }
  }

  return alerts.slice(0, 10);
}

function buildArchitectAudit(
  tab: ResolvedReportTab,
  columns: ResolvedHeaderRow[],
  rows: MirrorRow[],
): SheetArchitectAudit {
  const pkCol =
    columns.find(
      (c) => (c.effectiveColumnName || c.columnName) === tab.spec.keyColumn,
    ) ?? columns[0];
  const pkColName = pkCol ? pkCol.effectiveColumnName || pkCol.columnName : 'Row Key';

  const seen = new Map<string, number>();
  for (const row of rows) {
    const val = pkCol ? row.cells[pkCol.id]?.displayValue : row.joinKeyValue;
    const key =
      val && val !== '— (missing)' && val !== 'null'
        ? val.trim()
        : row.joinKeyValue;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  const duplicateExamples: string[] = [];
  let duplicatePkCount = 0;
  for (const [k, cnt] of seen.entries()) {
    if (cnt > 1) {
      duplicatePkCount += cnt - 1;
      if (duplicateExamples.length < 4) duplicateExamples.push(`${k} (x${cnt})`);
    }
  }

  const numericExtremes: SheetArchitectAudit['numericExtremes'] = [];
  for (const col of columns) {
    const vals: number[] = [];
    for (const r of rows) {
      const cell = r.cells[col.id];
      if (!cell || cell.rawValue === null) continue;
      if (typeof cell.rawValue === 'number' && Number.isFinite(cell.rawValue)) {
        vals.push(cell.rawValue);
      }
    }
    if (vals.length > 0 && numericExtremes.length < 4) {
      numericExtremes.push({
        columnName: col.effectiveColumnName || col.columnName,
        min: Math.min(...vals),
        max: Math.max(...vals),
      });
    }
  }

  let unitSpotCheck: SheetArchitectAudit['unitSpotCheck'] = null;
  for (const row of rows) {
    for (const col of columns) {
      const cell = row.cells[col.id];
      if (
        cell &&
        cell.isByteColumn &&
        typeof cell.rawValue === 'number' &&
        cell.rawValue > 0 &&
        cell.gibValue !== undefined &&
        cell.gbValue !== undefined
      ) {
        unitSpotCheck = {
          rowKey: row.joinKeyValue,
          columnName: cell.columnName,
          rawBytes: cell.rawValue,
          gib: cell.gibValue,
          gb: cell.gbValue,
        };
        break;
      }
    }
    if (unitSpotCheck) break;
  }

  const dataColumns = columns.filter((c) => !c.isExternalDb);
  let populatedCells = 0;
  const totalCells = rows.length * dataColumns.length;
  const fullyNullColumns: string[] = [];

  for (const col of dataColumns) {
    let colHits = 0;
    for (const row of rows) {
      const c = row.cells[col.id];
      if (c && (c.state === 'populated' || c.state === 'zero')) {
        populatedCells += 1;
        colHits += 1;
      }
    }
    if (rows.length > 0 && colHits === 0) {
      fullyNullColumns.push(col.effectiveColumnName || col.columnName);
    }
  }

  const overallPct =
    totalCells > 0 ? Math.round((populatedCells / totalCells) * 100) : rows.length === 0 ? 0 : 100;

  return {
    rowAndKeyIntegrity: {
      totalRows: rows.length,
      pkColumn: pkColName,
      distinctPkCount: seen.size,
      duplicatePkCount,
      duplicateExamples,
    },
    numericExtremes,
    unitSpotCheck,
    completeness: {
      overallPct,
      populatedCells,
      totalCells,
      fullyNullColumns,
    },
  };
}

export function buildLocalMirror(
  bundle: IngestedBundle,
  view: ResolvedBlueprintView,
  reconciliation: ReconciliationResult,
): LocalMirrorResult {
  const sheets: LocalMirrorSheet[] = [];

  for (const tab of view.reportTabs) {
    const columns = tab.rows.filter((r) => !r.isUnmapped);
    const backingFiles = Array.from(
      new Set(
        columns
          .filter((c) => !c.isExternalDb && c.effectiveFileName)
          .map((c) => c.effectiveFileName),
      ),
    );

    const fileMap = new Map<string, IngestedRawFile>();
    for (const bf of backingFiles) {
      const found = resolveRawFileForSheet(bf, bundle, reconciliation);
      if (found) fileMap.set(bf, found);
    }

    const cliPreviewFiles: LocalMirrorSheet['cliPreviewFiles'] = [];
    let hasStructuredFiles = false;

    // Extract rows per backing file
    const perFileRows = new Map<
      string,
      { key: string; cells: Record<string, MirrorCell> }[]
    >();

    for (const bf of backingFiles) {
      const rawFile = fileMap.get(bf);
      const colsForFile = columns.filter((c) => c.effectiveFileName === bf);
      if (!rawFile || colsForFile.length === 0) continue;

      if (rawFile.extension === 'txt' || rawFile.extension === 'log') {
        cliPreviewFiles.push({
          fileName: rawFile.fileName,
          previewText: rawFile.text.split(/\r\n|\r|\n/).slice(0, 60).join('\n'),
          totalLines: rawFile.lineCount,
        });
        continue;
      }

      if (rawFile.extension === 'csv') {
        hasStructuredFiles = true;
        const { headers, rows: csvRows } = parseCsvRows(rawFile.text);
        const headerIndex = new Map<string, number>();
        headers.forEach((h, idx) => headerIndex.set(h.toLowerCase().trim(), idx));

        const extractedList = csvRows.map((csvRow, rowIdx) => {
          const cellMap: Record<string, MirrorCell> = {};
          let rowKey = `row-${rowIdx + 1}`;
          for (const col of colsForFile) {
            const pathKey = (col.effectiveRawFieldPath || '').trim().toLowerCase();
            const idx = headerIndex.get(pathKey);
            const rawStr = idx !== undefined ? csvRow[idx] : undefined;
            const num =
              rawStr !== undefined && rawStr !== '' && /^-?\d+(\.\d+)?$/.test(rawStr)
                ? Number(rawStr)
                : rawStr;
            const cell = formatCell(
              { value: num, found: idx !== undefined && rawStr !== undefined && rawStr !== '' },
              col,
            );
            cellMap[col.id] = cell;
            if (
              rowKey.startsWith('row-') &&
              typeof cell.rawValue === 'string' &&
              cell.rawValue.trim()
            ) {
              rowKey = cell.rawValue.trim();
            }
          }
          return { key: rowKey, cells: cellMap };
        });
        perFileRows.set(bf, extractedList);
        continue;
      }

      if (rawFile.extension === 'json') {
        try {
          const parsed = JSON.parse(rawFile.text) as unknown;
          hasStructuredFiles = true;
          const containerRows = getContainerRows(parsed);
          const extractedList = containerRows.map((rowObj, rowIdx) => {
            const cellMap: Record<string, MirrorCell> = {};
            for (const col of colsForFile) {
              const path = col.effectiveRawFieldPath || col.rawFieldPath || '';
              const extracted = extractValueForRow(parsed, rowObj, rowIdx, path);
              cellMap[col.id] = formatCell(extracted, col);
            }
            return {
              key: guessRecordJoinKey(rowObj, rowIdx),
              cells: cellMap,
            };
          });
          perFileRows.set(bf, extractedList);
        } catch {
          cliPreviewFiles.push({
            fileName: rawFile.fileName,
            previewText: rawFile.text.split(/\r\n|\r|\n/).slice(0, 40).join('\n'),
            totalLines: rawFile.lineCount,
          });
        }
      }
    }

    const bfLowerSet = new Set(backingFiles.map((f) => f.toLowerCase()));
    const relatedTraps = view.traps.filter((t) =>
      t.affectedFiles.some((af) => bfLowerSet.has(af.toLowerCase())),
    );

    if (!hasStructuredFiles && cliPreviewFiles.length > 0) {
      sheets.push({
        reportName: tab.spec.reportName,
        mode: 'cli_text_preview',
        columns,
        rows: [],
        cliPreviewFiles,
        mathInvariants: [],
        relatedTraps,
        audit: buildArchitectAudit(tab, columns, []),
        backingFiles,
      });
      continue;
    }

    // Align multi-file rows cleanly
    let maxRowCount = 0;
    for (const list of perFileRows.values()) {
      if (list.length > maxRowCount) maxRowCount = list.length;
    }

    const primaryKeyCol =
      columns.find(
        (c) => (c.effectiveColumnName || c.columnName) === tab.spec.keyColumn,
      ) ?? columns[0];

    const mergedRows: MirrorRow[] = [];
    const fileEntries = Array.from(perFileRows.entries());
    const primaryList = fileEntries.reduce<
      { key: string; cells: Record<string, MirrorCell> }[]
    >((best, [, list]) => (list.length > best.length ? list : best), []);

    for (let i = 0; i < maxRowCount; i += 1) {
      const cells: Record<string, MirrorCell> = {};
      const anchorKey = (primaryList[i]?.key ?? `row-${i + 1}`).toLowerCase();
      let fallbackKey = primaryList[i]?.key ?? `row-${i + 1}`;

      for (const [, list] of fileEntries) {
        if (list.length === 0) continue;
        // Broadcast singleton metadata (e.g. tenant ID in 1-row organization.json) across multi-row domains
        const entry =
          list.length === 1 && maxRowCount > 1
            ? list[0]
            : (!anchorKey.startsWith('row-')
                ? list.find((r) => r.key.toLowerCase() === anchorKey)
                : undefined) ?? list[i];
        if (!entry) continue;
        Object.assign(cells, entry.cells);
        if (fallbackKey.startsWith('row-') && !entry.key.startsWith('row-')) {
          fallbackKey = entry.key;
        }
      }

      // Fill External DB & uncollected cells
      for (const col of columns) {
        if (cells[col.id]) continue;
        const colLabel = col.effectiveColumnName || col.columnName;
        cells[col.id] = {
          headerId: col.id,
          columnName: colLabel,
          rawValue: null,
          displayValue: col.isExternalDb ? 'External Master DB' : '— (missing)',
          state: col.isExternalDb ? 'populated' : 'missing_key',
          isByteColumn: isByteMetricColumn(col),
        };
      }

      const pkCell = primaryKeyCol ? cells[primaryKeyCol.id] : undefined;
      const joinKeyValue =
        pkCell &&
        pkCell.rawValue !== null &&
        pkCell.state !== 'missing_key' &&
        String(pkCell.rawValue).trim()
          ? String(pkCell.rawValue).trim()
          : fallbackKey;

      mergedRows.push({
        rowIndex: i,
        joinKeyValue,
        cells,
      });
    }

    const mathInvariants = runMathInvariants(mergedRows, columns);
    const audit = buildArchitectAudit(tab, columns, mergedRows);

    sheets.push({
      reportName: tab.spec.reportName,
      mode: mergedRows.length > 0 ? 'structured' : 'empty',
      columns,
      rows: mergedRows,
      cliPreviewFiles,
      mathInvariants,
      relatedTraps,
      audit,
      backingFiles,
    });
  }

  return { sheets };
}
