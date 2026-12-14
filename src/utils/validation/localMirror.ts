import type { LocalRawFile } from './preflightChecker';

export type UnitConversionMode = 'raw' | 'gib' | 'mib' | 'gb' | 'mb';

export const UNIT_CONVERSION_META: Record<
  UnitConversionMode,
  { label: string; shortLabel: string; divisor: number; suffix: string }
> = {
  raw: { label: 'Raw', shortLabel: 'Raw', divisor: 1, suffix: '' },
  gib: { label: '÷ 1024³ (GiB)', shortLabel: 'GiB', divisor: 1024 ** 3, suffix: ' GiB' },
  mib: { label: '÷ 1024² (MiB)', shortLabel: 'MiB', divisor: 1024 ** 2, suffix: ' MiB' },
  gb: { label: '÷ 1000³ (GB)', shortLabel: 'GB', divisor: 1000 ** 3, suffix: ' GB' },
  mb: { label: '÷ 1000² (MB)', shortLabel: 'MB', divisor: 1000 ** 2, suffix: ' MB' },
};

export interface MirrorColumnAudit {
  column: string;
  populatedCount: number;
  nullOrBlankCount: number;
  zeroCount: number; // explicitly tracked separately from null/blank
  isNumeric: boolean;
}

export interface NumericColumnStats {
  column: string;
  count: number;
  min: number;
  max: number;
  sum: number;
}

export interface LocalMirrorTable {
  fileName: string;
  relativePath: string;
  format: 'json' | 'csv';
  detectedArrayRoot: string;
  columns: string[];
  rows: Array<Record<string, unknown>>;
  rowCount: number;
  columnAudits: MirrorColumnAudit[];
  nullAlertColumns: MirrorColumnAudit[];
  numericColumns: string[];
  parseError?: string;
}

const MAX_FLATTEN_DEPTH = 6;
const PRIMARY_ARRAY_KEYS = [
  'value',
  'items',
  'data',
  'results',
  'result',
  'records',
  'entries',
];

function flattenRecord(
  obj: unknown,
  prefix = '',
  depth = 0,
  out: Record<string, unknown> = {},
): Record<string, unknown> {
  if (depth > MAX_FLATTEN_DEPTH) {
    if (prefix) out[prefix] = JSON.stringify(obj);
    return out;
  }
  if (obj === null || obj === undefined) {
    if (prefix) out[prefix] = obj;
    return out;
  }
  if (Array.isArray(obj)) {
    if (obj.length === 0) {
      if (prefix) out[prefix] = '[]';
      return out;
    }
    const allScalars = obj.every((el) => el === null || typeof el !== 'object');
    if (allScalars) {
      if (prefix) out[prefix] = obj.map((el) => String(el ?? '')).join('; ');
    } else {
      if (prefix) out[prefix] = `[${obj.length} items]`;
      // Also flatten first element's keys so nested metrics remain inspectable
      if (obj[0] && typeof obj[0] === 'object') {
        flattenRecord(obj[0], prefix ? `${prefix}[]` : '[]', depth + 1, out);
      }
    }
    return out;
  }
  if (typeof obj === 'object') {
    const entries = Object.entries(obj as Record<string, unknown>);
    if (entries.length === 0 && prefix) {
      out[prefix] = '{}';
      return out;
    }
    for (const [k, v] of entries) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      if (v === null || typeof v !== 'object') {
        out[nextKey] = v;
      } else {
        flattenRecord(v, nextKey, depth + 1, out);
      }
    }
    return out;
  }
  if (prefix) out[prefix] = obj;
  return out;
}

function parseCsvToRecords(csvText: string): {
  columns: string[];
  rows: Array<Record<string, unknown>>;
} {
  const clean = csvText.replace(/^\uFEFF/, '');
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '"') {
      if (inQuotes && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(cell);
      cell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((c) => c.trim().length > 0)) {
        matrix.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim().length > 0)) {
      matrix.push(row);
    }
  }

  if (matrix.length === 0) return { columns: [], rows: [] };
  const columns = matrix[0].map((h, idx) => h.trim() || `Column_${idx + 1}`);
  const rows: Array<Record<string, unknown>> = [];

  for (let r = 1; r < matrix.length; r++) {
    const rec: Record<string, unknown> = {};
    for (let c = 0; c < columns.length; c++) {
      const rawVal = (matrix[r][c] ?? '').trim();
      if (rawVal === '') {
        rec[columns[c]] = '';
      } else if (/^-?\d+(\.\d+)?$/.test(rawVal) && rawVal.length <= 16) {
        rec[columns[c]] = Number(rawVal);
      } else {
        rec[columns[c]] = rawVal;
      }
    }
    rows.push(rec);
  }

  return { columns, rows };
}

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const t = val.trim();
    if (t !== '' && /^-?\d+(\.\d+)?$/.test(t) && t.length <= 18) {
      const n = Number(t);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

export function buildUniversalMirrorFromFile(file: LocalRawFile): LocalMirrorTable {
  if (file.ext === 'csv') {
    const { columns, rows } = parseCsvToRecords(file.text);
    return finalizeMirrorTable(file, 'csv', 'CSV Rows', columns, rows);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(file.text);
  } catch (err) {
    return {
      fileName: file.baseName,
      relativePath: file.relativePath,
      format: 'json',
      detectedArrayRoot: '(parse error)',
      columns: [],
      rows: [],
      rowCount: 0,
      columnAudits: [],
      nullAlertColumns: [],
      numericColumns: [],
      parseError: `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  let rawItems: unknown[] = [];
  let detectedArrayRoot = 'root[]';

  if (Array.isArray(parsed)) {
    rawItems = parsed;
    detectedArrayRoot = 'root[]';
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    let foundKey: string | null = null;
    for (const k of PRIMARY_ARRAY_KEYS) {
      if (Array.isArray(obj[k])) {
        foundKey = k;
        break;
      }
    }
    if (!foundKey) {
      let bestLen = -1;
      for (const [k, v] of Object.entries(obj)) {
        if (Array.isArray(v) && v.length > bestLen) {
          foundKey = k;
          bestLen = v.length;
        }
      }
    }
    if (foundKey) {
      rawItems = obj[foundKey] as unknown[];
      detectedArrayRoot = `${foundKey}[]`;
    } else {
      rawItems = [obj];
      detectedArrayRoot = 'root (object)';
    }
  }

  const colOrder: string[] = [];
  const colSeen = new Set<string>();
  const rows: Array<Record<string, unknown>> = [];

  for (const item of rawItems) {
    const flat =
      item && typeof item === 'object' && !Array.isArray(item)
        ? flattenRecord(item)
        : { value: item };
    for (const k of Object.keys(flat)) {
      if (!colSeen.has(k)) {
        colSeen.add(k);
        colOrder.push(k);
      }
    }
    rows.push(flat);
  }

  return finalizeMirrorTable(file, 'json', detectedArrayRoot, colOrder, rows);
}

function finalizeMirrorTable(
  file: LocalRawFile,
  format: 'json' | 'csv',
  detectedArrayRoot: string,
  columns: string[],
  rows: Array<Record<string, unknown>>,
): LocalMirrorTable {
  const columnAudits: MirrorColumnAudit[] = columns.map((col) => {
    let populatedCount = 0;
    let nullOrBlankCount = 0;
    let zeroCount = 0;
    let numericHits = 0;

    for (const row of rows) {
      const val = row[col];
      if (val === null || val === undefined || (typeof val === 'string' && val.trim() === '')) {
        nullOrBlankCount += 1;
      } else {
        populatedCount += 1;
        const num = toFiniteNumber(val);
        if (num !== null) {
          numericHits += 1;
          if (num === 0) zeroCount += 1;
        }
      }
    }

    const isNumeric = populatedCount > 0 && numericHits / populatedCount >= 0.8;
    return {
      column: col,
      populatedCount,
      nullOrBlankCount,
      zeroCount,
      isNumeric,
    };
  });

  const nullAlertColumns = columnAudits.filter((c) => c.nullOrBlankCount > 0);
  const numericColumns = columnAudits.filter((c) => c.isNumeric).map((c) => c.column);

  return {
    fileName: file.baseName,
    relativePath: file.relativePath,
    format,
    detectedArrayRoot,
    columns,
    rows,
    rowCount: rows.length,
    columnAudits,
    nullAlertColumns,
    numericColumns,
  };
}

export function computeNumericStats(
  rows: Array<Record<string, unknown>>,
  column: string,
): NumericColumnStats | null {
  if (!column) return null;
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let count = 0;

  for (const row of rows) {
    const n = toFiniteNumber(row[column]);
    if (n === null) continue;
    if (n < min) min = n;
    if (n > max) max = n;
    sum += n;
    count += 1;
  }

  if (count === 0) return null;
  return { column, count, min, max, sum };
}

export function formatValueWithUnit(
  value: unknown,
  isNumericCol: boolean,
  unitMode: UnitConversionMode,
): string {
  if (value === null) return 'null';
  if (value === undefined || (typeof value === 'string' && value.trim() === '')) {
    return '— (blank)';
  }
  if (isNumericCol) {
    const n = toFiniteNumber(value);
    if (n !== null) {
      if (unitMode === 'raw') {
        return Number.isInteger(n) ? n.toLocaleString() : n.toFixed(2);
      }
      const meta = UNIT_CONVERSION_META[unitMode];
      const converted = n / meta.divisor;
      return `${converted.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}${meta.suffix}`;
    }
  }
  return String(value);
}

export function buildMirrorSummaryMarkdown(
  table: LocalMirrorTable,
  selectedNumericCol: string,
  unitMode: UnitConversionMode,
): string {
  const stats = selectedNumericCol
    ? computeNumericStats(table.rows, selectedNumericCol)
    : null;
  const meta = UNIT_CONVERSION_META[unitMode];
  const lines: string[] = [
    `### Local Mirror Audit — \`${table.fileName}\``,
    `- **Source Path:** \`${table.relativePath}\` (${table.format.toUpperCase()} · root: \`${table.detectedArrayRoot}\`)`,
    `- **Exact Parsed Row Count:** **${table.rowCount.toLocaleString()}** rows across **${table.columns.length}** columns`,
    `- **Null / Blank Alerts (0 ≠ null):** ${
      table.nullAlertColumns.length === 0
        ? '0 columns with nulls/blanks'
        : table.nullAlertColumns
            .slice(0, 8)
            .map((c) => `\`${c.column}\` (${c.nullOrBlankCount} blank/null, ${c.zeroCount} numeric zero)`)
            .join(', ')
    }`,
  ];

  if (stats) {
    const fmt = (v: number) =>
      unitMode === 'raw'
        ? v.toLocaleString()
        : `${(v / meta.divisor).toFixed(2)}${meta.suffix} (raw: ${v.toLocaleString()})`;
    lines.push(
      `- **Numeric Audit (\`${stats.column}\` · ${meta.label}):** Min = \`${fmt(stats.min)}\` | Max = \`${fmt(stats.max)}\` | Sum = \`${fmt(stats.sum)}\` (${stats.count} numeric values)`,
    );
  }

  return lines.join('\n');
}
