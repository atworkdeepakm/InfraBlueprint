import * as XLSX from 'xlsx';
import type { ResolvedBlueprintView, SelectionState } from '../../types/blueprint';
import type { IngestedBundle } from './bundleIngestor';
import { parseCsvRows, type ReconciliationResult, type ReconcileVerdict } from './captureReconciler';
import type { LocalMirrorResult, LocalMirrorSheet } from './localMirrorEngine';

export interface ParsedReportSheet {
  sheetName: string;
  headers: string[];
  rows: Record<string, string>[];
}

export interface ParsedReportWorkbook {
  sourceName: string;
  sheets: ParsedReportSheet[];
}

export type DiscrepancyCategory = 'Type A' | 'Type B' | 'Type C' | 'Type D';

export interface DiffRowItem {
  id: string;
  joinKey: string;
  normalizedKey: string;
  columnName: string;
  reportColumnName: string;
  rawValue: string;
  reportValue: string;
  status: 'match' | DiscrepancyCategory;
  rootCauseHint: string;
  backingFile?: string;
}

export interface DiffSummaryCounts {
  totalChecked: number;
  matches: number;
  typeA: number;
  typeB: number;
  typeC: number;
  typeD: number;
  rawRowCount: number;
  reportRowCount: number;
}

export interface ReportDiffResult {
  blueprintSheetName: string;
  importedSheetName: string;
  joinKeyColumn: string;
  items: DiffRowItem[];
  counts: DiffSummaryCounts;
  unmatchedReportColumns: string[];
}

function matrixToParsedSheet(sheetName: string, matrix: unknown[][]): ParsedReportSheet {
  const nonEmpty = matrix.filter((r) =>
    Array.isArray(r) && r.some((cell) => String(cell ?? '').trim() !== ''),
  );
  if (nonEmpty.length === 0) {
    return { sheetName, headers: [], rows: [] };
  }
  const rawHeaders = nonEmpty[0].map((h, i) => {
    const s = String(h ?? '').trim();
    return s || `Column_${i + 1}`;
  });
  const rows: Record<string, string>[] = [];
  for (let rIdx = 1; rIdx < nonEmpty.length; rIdx += 1) {
    const line = nonEmpty[rIdx];
    const obj: Record<string, string> = {};
    for (let cIdx = 0; cIdx < rawHeaders.length; cIdx += 1) {
      obj[rawHeaders[cIdx]] = String(line[cIdx] ?? '').trim();
    }
    rows.push(obj);
  }
  return { sheetName, headers: rawHeaders, rows };
}

export async function parseImportedReportFile(file: File): Promise<ParsedReportWorkbook> {
  if (file.name.toLowerCase().endsWith('.csv')) {
    const text = await file.text();
    const { headers, rows } = parseCsvRows(text);
    const mappedRows = rows.map((vals) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = vals[i] ?? '';
      });
      return obj;
    });
    return {
      sourceName: file.name,
      sheets: [{ sheetName: file.name.replace(/\.csv$/i, ''), headers, rows: mappedRows }],
    };
  }

  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheets: ParsedReportSheet[] = wb.SheetNames.map((name) => {
    const ws = wb.Sheets[name];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    return matrixToParsedSheet(name, matrix);
  });

  return {
    sourceName: file.name,
    sheets,
  };
}

export function parsePastedReportTable(text: string): ParsedReportWorkbook {
  const trimmed = text.trim();
  if (!trimmed) {
    return { sourceName: 'Pasted Table', sheets: [{ sheetName: 'Pasted Data', headers: [], rows: [] }] };
  }

  const lines = trimmed.split(/\r\n|\r|\n/).filter((l) => l.trim().length > 0);
  const firstLine = lines[0] ?? '';
  const hasTabs = firstLine.includes('\t');

  if (hasTabs) {
    const matrix = lines.map((line) => line.split('\t').map((c) => c.trim()));
    return {
      sourceName: 'Pasted TSV Table',
      sheets: [matrixToParsedSheet('Pasted Data', matrix)],
    };
  }

  const { headers, rows } = parseCsvRows(trimmed);
  const mappedRows = rows.map((vals) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });

  return {
    sourceName: 'Pasted CSV Table',
    sheets: [{ sheetName: 'Pasted Data', headers, rows: mappedRows }],
  };
}

function normToken(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function autoMatchReportSheet(
  blueprintSheetName: string,
  workbook: ParsedReportWorkbook | null,
): string {
  if (!workbook || workbook.sheets.length === 0) return '';
  const exact = workbook.sheets.find(
    (s) => s.sheetName.toLowerCase() === blueprintSheetName.toLowerCase(),
  );
  if (exact) return exact.sheetName;

  const targetNorm = normToken(blueprintSheetName);
  const normMatch = workbook.sheets.find((s) => normToken(s.sheetName) === targetNorm);
  if (normMatch) return normMatch.sheetName;

  const partial = workbook.sheets.find((s) => {
    const sNorm = normToken(s.sheetName);
    return sNorm.includes(targetNorm) || targetNorm.includes(sNorm);
  });
  if (partial) return partial.sheetName;

  return workbook.sheets[0].sheetName;
}

export function normalizeJoinKey(
  value: unknown,
  opts: { normalizeWwnMac: boolean; shortHostname: boolean },
): string {
  let s = String(value ?? '').trim().toLowerCase();
  if (!s) return '';

  if (opts.normalizeWwnMac) {
    // Strip ':' and '-' / '.' from WWN or MAC identifiers (pure hex pairs/quads)
    const isHexMacOrWwn =
      /^[0-9a-f]{2}(?:[:.-][0-9a-f]{2}){5,7}$/.test(s) ||
      /^[0-9a-f]{4}(?:\.[0-9a-f]{4}){2,3}$/.test(s);
    if (isHexMacOrWwn) {
      s = s.replace(/[:.-]/g, '');
    }
  }

  if (opts.shortHostname && !s.includes('@')) {
    const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(s);
    if (!isIpv4 && s.includes('.')) {
      s = s.split('.')[0] ?? s;
    }
  }

  return s;
}

function matchReportColumn(
  bpColumnName: string,
  reportHeaders: string[],
): string | null {
  const exact = reportHeaders.find(
    (h) => h.trim().toLowerCase() === bpColumnName.trim().toLowerCase(),
  );
  if (exact) return exact;

  const bpNorm = normToken(bpColumnName);
  const normMatch = reportHeaders.find((h) => normToken(h) === bpNorm);
  if (normMatch) return normMatch;

  // Fallback token overlap (ignore parenthetical unit hints when matching base column names)
  const bpBaseNorm = normToken(bpColumnName.replace(/\([^)]*\)/g, ''));
  if (bpBaseNorm.length >= 3) {
    const baseMatch = reportHeaders.find((h) => {
      const hBase = normToken(h.replace(/\([^)]*\)/g, ''));
      return hBase === bpBaseNorm || hBase.includes(bpBaseNorm) || bpBaseNorm.includes(hBase);
    });
    if (baseMatch) return baseMatch;
  }

  return null;
}

function parseNumericCandidate(val: string): number | null {
  const cleaned = val.trim().replace(/,/g, '');
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

const KNOWN_RATIO_HINTS: { ratio: number; tol: number; label: string }[] = [
  { ratio: 1024 / 1000, tol: 0.015, label: 'Binary (1024) vs Decimal (1000) base drift (1.024x)' },
  { ratio: 1024 ** 2 / 1000 ** 2, tol: 0.015, label: 'Binary MiB vs Decimal MB drift (ratio 1.0486x)' },
  { ratio: 1024 ** 3 / 1000 ** 3, tol: 0.015, label: 'Binary GiB vs Decimal GB drift (ratio 1.0737x)' },
  { ratio: 1024 ** 4 / 1000 ** 4, tol: 0.015, label: 'Binary TiB vs Decimal TB drift (ratio 1.0995x)' },
  { ratio: 1024 ** 3, tol: 0.02, label: 'Raw Bytes vs Binary GiB scaling (1024^3 = 1,073,741,824x)' },
  { ratio: 1000 ** 3, tol: 0.02, label: 'Raw Bytes vs Decimal GB scaling (1000^3 = 1,000,000,000x)' },
  { ratio: 1024 ** 2, tol: 0.02, label: 'Raw Bytes vs Binary MiB scaling (1024^2x)' },
  { ratio: 1000 ** 2, tol: 0.02, label: 'Raw Bytes vs Decimal MB scaling (1000^2x)' },
  { ratio: 1024, tol: 0.015, label: 'Binary 1024x unit conversion mismatch' },
  { ratio: 1000, tol: 0.015, label: 'Decimal 1000x unit conversion mismatch' },
  { ratio: 512, tol: 0.015, label: '512-byte Block Count vs Bytes mismatch (512x)' },
];

export function detectNumericMismatchHint(rawNum: number, reportNum: number): string {
  if (rawNum === 0 || reportNum === 0) {
    return 'Zero vs non-zero value mismatch beyond 0.5% tolerance.';
  }
  const hi = Math.max(Math.abs(rawNum), Math.abs(reportNum));
  const lo = Math.min(Math.abs(rawNum), Math.abs(reportNum));
  const ratio = hi / lo;

  for (const spec of KNOWN_RATIO_HINTS) {
    if (Math.abs(ratio - spec.ratio) / spec.ratio <= spec.tol) {
      return `Suspected Type D: ${spec.label}`;
    }
  }

  const pctDiff = ((Math.abs(rawNum - reportNum) / hi) * 100).toFixed(2);
  return `Numeric mismatch (${pctDiff}% delta > 0.5% tolerance; ratio ${ratio.toFixed(4)}x).`;
}

function getEndpointVerdictForFile(
  fileName: string,
  reconciliation: ReconciliationResult | null,
): ReconcileVerdict | null {
  if (!reconciliation || !fileName) return null;
  const hit = reconciliation.items.find(
    (it) => it.outputFile.toLowerCase() === fileName.toLowerCase(),
  );
  return hit ? hit.verdict : null;
}

export function runRawVsReportDiff(params: {
  mirrorSheet: LocalMirrorSheet;
  importedSheet: ParsedReportSheet;
  joinKeyColumn: string;
  reconciliation: ReconciliationResult | null;
  normalizeWwnMac: boolean;
  shortHostname: boolean;
}): ReportDiffResult {
  const {
    mirrorSheet,
    importedSheet,
    joinKeyColumn,
    reconciliation,
    normalizeWwnMac,
    shortHostname,
  } = params;

  const normOpts = { normalizeWwnMac, shortHostname };
  const rawColForKey =
    mirrorSheet.columns.find(
      (c) => (c.effectiveColumnName || c.columnName) === joinKeyColumn,
    ) ?? mirrorSheet.columns[0];
  const reportKeyHeader =
    matchReportColumn(joinKeyColumn, importedSheet.headers) ??
    importedSheet.headers[0] ??
    '';

  const rawByKey = new Map<string, (typeof mirrorSheet.rows)[number]>();
  for (const r of mirrorSheet.rows) {
    const rawVal = rawColForKey
      ? r.cells[rawColForKey.id]?.rawValue ?? r.joinKeyValue
      : r.joinKeyValue;
    const nk = normalizeJoinKey(rawVal, normOpts) || normalizeJoinKey(r.joinKeyValue, normOpts);
    if (nk && !rawByKey.has(nk)) {
      rawByKey.set(nk, r);
    }
  }

  const reportByKey = new Map<string, Record<string, string>>();
  for (const repRow of importedSheet.rows) {
    const keyVal = reportKeyHeader ? repRow[reportKeyHeader] ?? '' : '';
    const nk = normalizeJoinKey(keyVal, normOpts);
    if (nk && !reportByKey.has(nk)) {
      reportByKey.set(nk, repRow);
    }
  }

  const allKeys = new Set<string>([...rawByKey.keys(), ...reportByKey.keys()]);
  const colPairs = mirrorSheet.columns
    .filter((c) => !c.isExternalDb)
    .map((c) => {
      const label = c.effectiveColumnName || c.columnName;
      const repCol = matchReportColumn(label, importedSheet.headers);
      return { bpCol: c, bpLabel: label, repCol };
    });

  const matchedRepCols = new Set(colPairs.map((p) => p.repCol).filter(Boolean) as string[]);
  const unmatchedReportColumns = importedSheet.headers.filter((h) => !matchedRepCols.has(h));

  const items: DiffRowItem[] = [];
  const counts: DiffSummaryCounts = {
    totalChecked: 0,
    matches: 0,
    typeA: 0,
    typeB: 0,
    typeC: 0,
    typeD: 0,
    rawRowCount: mirrorSheet.rows.length,
    reportRowCount: importedSheet.rows.length,
  };

  let seq = 0;
  for (const nk of allKeys) {
    const rawRow = rawByKey.get(nk);
    const repRow = reportByKey.get(nk);
    const displayKey =
      (rawRow &&
        (rawColForKey
          ? String(rawRow.cells[rawColForKey.id]?.rawValue ?? rawRow.joinKeyValue)
          : rawRow.joinKeyValue)) ||
      (repRow && reportKeyHeader ? repRow[reportKeyHeader] : nk) ||
      nk;

    // If whole row exists in Raw but is completely absent from Report
    if (rawRow && !repRow) {
      counts.totalChecked += 1;
      counts.typeC += 1;
      items.push({
        id: `diff-${++seq}`,
        joinKey: displayKey,
        normalizedKey: nk,
        columnName: joinKeyColumn || '(Whole Row)',
        reportColumnName: reportKeyHeader || '—',
        rawValue: displayKey,
        reportValue: '(row missing)',
        status: 'Type C',
        rootCauseHint:
          'Type C: Object present in Raw payload but completely omitted from imported report.',
      });
      continue;
    }

    for (const pair of colPairs) {
      if (!pair.repCol && !repRow) continue;
      const cell = rawRow?.cells[pair.bpCol.id];
      const rawValStr =
        !rawRow || !cell || cell.state === 'missing_key'
          ? ''
          : cell.rawValue === null
            ? 'null'
            : String(cell.rawValue);
      const repValStr = pair.repCol && repRow ? (repRow[pair.repCol] ?? '').trim() : '';

      // Skip columns not present in imported report unless backing endpoint explicitly failed A/B
      const epVerdict = getEndpointVerdictForFile(pair.bpCol.effectiveFileName, reconciliation);

      if (epVerdict === 'fail_not_attempted') {
        counts.totalChecked += 1;
        counts.typeA += 1;
        items.push({
          id: `diff-${++seq}`,
          joinKey: displayKey,
          normalizedKey: nk,
          columnName: pair.bpLabel,
          reportColumnName: pair.repCol ?? '—',
          rawValue: '(not attempted)',
          reportValue: repValStr || '—',
          status: 'Type A',
          rootCauseHint: `Type A: Backing file "${pair.bpCol.effectiveFileName}" was not collected / excluded from capture.`,
          backingFile: pair.bpCol.effectiveFileName,
        });
        continue;
      }

      if (
        epVerdict === 'fail_rbac' ||
        epVerdict === 'fail_execution' ||
        epVerdict === 'fail_corrupted'
      ) {
        counts.totalChecked += 1;
        counts.typeB += 1;
        items.push({
          id: `diff-${++seq}`,
          joinKey: displayKey,
          normalizedKey: nk,
          columnName: pair.bpLabel,
          reportColumnName: pair.repCol ?? '—',
          rawValue: `(${epVerdict})`,
          reportValue: repValStr || '—',
          status: 'Type B',
          rootCauseHint: `Type B: Backing file "${pair.bpCol.effectiveFileName}" failed capture (${epVerdict}).`,
          backingFile: pair.bpCol.effectiveFileName,
        });
        continue;
      }

      if (!pair.repCol) continue;

      counts.totalChecked += 1;

      const rawPopulated = Boolean(
        cell && (cell.state === 'populated' || cell.state === 'zero'),
      );

      if (rawPopulated && repValStr === '') {
        counts.typeC += 1;
        items.push({
          id: `diff-${++seq}`,
          joinKey: displayKey,
          normalizedKey: nk,
          columnName: pair.bpLabel,
          reportColumnName: pair.repCol,
          rawValue: rawValStr,
          reportValue: '(blank)',
          status: 'Type C',
          rootCauseHint:
            'Type C: Value is populated in Raw payload but missing/blank in the imported report.',
          backingFile: pair.bpCol.effectiveFileName,
        });
        continue;
      }

      if (!rawPopulated && repValStr !== '') {
        counts.typeB += 1;
        items.push({
          id: `diff-${++seq}`,
          joinKey: displayKey,
          normalizedKey: nk,
          columnName: pair.bpLabel,
          reportColumnName: pair.repCol,
          rawValue: '(missing in raw)',
          reportValue: repValStr,
          status: 'Type B',
          rootCauseHint:
            'Type B: Report contains value, but Raw field path returned missing/null.',
          backingFile: pair.bpCol.effectiveFileName,
        });
        continue;
      }

      if (!rawPopulated && repValStr === '') {
        counts.matches += 1;
        items.push({
          id: `diff-${++seq}`,
          joinKey: displayKey,
          normalizedKey: nk,
          columnName: pair.bpLabel,
          reportColumnName: pair.repCol,
          rawValue: '—',
          reportValue: '—',
          status: 'match',
          rootCauseHint: 'Both empty.',
          backingFile: pair.bpCol.effectiveFileName,
        });
        continue;
      }

      const rawNum = parseNumericCandidate(rawValStr);
      const repNum = parseNumericCandidate(repValStr);
      if (rawNum !== null && repNum !== null) {
        const denom = Math.max(Math.abs(rawNum), Math.abs(repNum), 1e-9);
        const relDiff = Math.abs(rawNum - repNum) / denom;
        if (relDiff <= 0.005 || (rawNum === 0 && repNum === 0)) {
          counts.matches += 1;
          items.push({
            id: `diff-${++seq}`,
            joinKey: displayKey,
            normalizedKey: nk,
            columnName: pair.bpLabel,
            reportColumnName: pair.repCol,
            rawValue: rawValStr,
            reportValue: repValStr,
            status: 'match',
            rootCauseHint: relDiff === 0 ? 'Exact numeric match.' : 'Matched within 0.5% tolerance.',
            backingFile: pair.bpCol.effectiveFileName,
          });
        } else {
          counts.typeD += 1;
          items.push({
            id: `diff-${++seq}`,
            joinKey: displayKey,
            normalizedKey: nk,
            columnName: pair.bpLabel,
            reportColumnName: pair.repCol,
            rawValue: rawValStr,
            reportValue: repValStr,
            status: 'Type D',
            rootCauseHint: detectNumericMismatchHint(rawNum, repNum),
            backingFile: pair.bpCol.effectiveFileName,
          });
        }
        continue;
      }

      // Case-insensitive string match (plus WWN/MAC normalized equivalence)
      const normRawStr = normalizeJoinKey(rawValStr, { normalizeWwnMac, shortHostname: false });
      const normRepStr = normalizeJoinKey(repValStr, { normalizeWwnMac, shortHostname: false });
      if (normRawStr === normRepStr) {
        counts.matches += 1;
        items.push({
          id: `diff-${++seq}`,
          joinKey: displayKey,
          normalizedKey: nk,
          columnName: pair.bpLabel,
          reportColumnName: pair.repCol,
          rawValue: rawValStr,
          reportValue: repValStr,
          status: 'match',
          rootCauseHint: 'Exact text match.',
          backingFile: pair.bpCol.effectiveFileName,
        });
      } else {
        counts.typeD += 1;
        items.push({
          id: `diff-${++seq}`,
          joinKey: displayKey,
          normalizedKey: nk,
          columnName: pair.bpLabel,
          reportColumnName: pair.repCol,
          rawValue: rawValStr,
          reportValue: repValStr,
          status: 'Type D',
          rootCauseHint: 'Type D: Text/enum value mismatch between Raw capture and Report.',
          backingFile: pair.bpCol.effectiveFileName,
        });
      }
    }
  }

  return {
    blueprintSheetName: mirrorSheet.reportName,
    importedSheetName: importedSheet.sheetName,
    joinKeyColumn,
    items,
    counts,
    unmatchedReportColumns,
  };
}

export function buildDiscrepancyAuditWorkbook(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  bundle: IngestedBundle | null;
  reconciliation: ReconciliationResult | null;
  mirror: LocalMirrorResult | null;
  diffResult: ReportDiffResult | null;
}): XLSX.WorkBook {
  const { view, selection, bundle, reconciliation, mirror, diffResult } = params;
  const wb = XLSX.utils.book_new();

  // Tab 1: Audit Summary
  const summaryRows: (string | number)[][] = [
    ['InfraBlueprint — Local Validation & Discrepancy Audit'],
    ['Generated At (UTC)', new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')],
    ['Device', `${view.blueprint.brand} ${view.blueprint.deviceFamily}`],
    ['Model Tier', view.tier.name],
    ['OS / Version Track', view.version.label],
    ['Collection Method', view.methodMeta.label],
    ['Report Mode', selection.reportMode.toUpperCase()],
    ['Bundle Source', bundle?.sourceLabel ?? 'None loaded'],
    ['Manifest Present', reconciliation?.hasManifest ? 'Yes (v1.0.0)' : 'No'],
    ['Error Log Present', reconciliation?.hasErrorLog ? 'Yes' : 'No'],
    [],
    ['Capture Health Summary', 'Count'],
    ['PASS', reconciliation?.counts.pass ?? 0],
    ['PASS — Valid Empty', reconciliation?.counts.pass_empty ?? 0],
    ['WARN — Unsupported / Optional', reconciliation?.counts.warn_unsupported ?? 0],
    ['FAIL — RBAC Blocker (Type B)', reconciliation?.counts.fail_rbac ?? 0],
    ['FAIL — Execution Error (Type B)', reconciliation?.counts.fail_execution ?? 0],
    ['FAIL — Not Attempted (Type A)', reconciliation?.counts.fail_not_attempted ?? 0],
    ['FAIL — Corrupted / Truncated (Type B)', reconciliation?.counts.fail_corrupted ?? 0],
    ['Extra / Unrecognized Files', reconciliation?.extraFiles.length ?? 0],
    [],
    ['4-Point Sheet Audit Summary', 'Rows', 'PK Column', 'Distinct PKs', 'Completeness %', 'Math Alerts'],
  ];

  for (const sh of mirror?.sheets ?? []) {
    summaryRows.push([
      sh.reportName,
      sh.audit.rowAndKeyIntegrity.totalRows,
      sh.audit.rowAndKeyIntegrity.pkColumn,
      sh.audit.rowAndKeyIntegrity.distinctPkCount,
      `${sh.audit.completeness.overallPct}%`,
      sh.mathInvariants.length,
    ]);
  }

  if (diffResult) {
    summaryRows.push([]);
    summaryRows.push(['Raw vs. Report Diff Summary', 'Count']);
    summaryRows.push(['Sheet Compared', `${diffResult.blueprintSheetName} <-> ${diffResult.importedSheetName}`]);
    summaryRows.push(['Matched Cells', diffResult.counts.matches]);
    summaryRows.push(['Type A (Not Collected)', diffResult.counts.typeA]);
    summaryRows.push(['Type B (Collected, Missing in Raw)', diffResult.counts.typeB]);
    summaryRows.push(['Type C (Present in Raw, Missing in Report)', diffResult.counts.typeC]);
    summaryRows.push(['Type D (Present, Mismatched)', diffResult.counts.typeD]);
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Audit Summary');

  // Tab 2: Capture Health (3-Way)
  const healthRows: (string | number)[][] = [
    [
      'Verdict',
      'Discrepancy Class',
      'Output File',
      'Endpoint / Command',
      'Match Layer',
      'Bytes',
      'Parsed Rows',
      'Required Role / Scope',
      'Evidence / Notes',
    ],
  ];

  for (const item of reconciliation?.items ?? []) {
    healthRows.push([
      item.verdict,
      item.discrepancyClass,
      item.outputFile,
      item.endpointOrCommand,
      item.matchLayer,
      item.matchedFile?.bytes ?? 0,
      item.formatCheck.rowCount ?? '',
      item.requiredPermissions.join(', '),
      item.evidenceSummary,
    ]);
  }
  const wsHealth = XLSX.utils.aoa_to_sheet(healthRows);
  XLSX.utils.book_append_sheet(wb, wsHealth, 'Capture Health (3-Way)');

  // Tab 3: Field Discrepancies (A-D)
  const diffRows: (string | number)[][] = [
    [
      'Discrepancy Type',
      'Join Key',
      'Blueprint Column',
      'Report Column',
      'Raw Value',
      'Report Value',
      'Backing File',
      'Automated Root-Cause Hint',
    ],
  ];

  for (const d of diffResult?.items ?? []) {
    if (d.status === 'match') continue;
    diffRows.push([
      d.status,
      d.joinKey,
      d.columnName,
      d.reportColumnName,
      d.rawValue,
      d.reportValue,
      d.backingFile ?? '',
      d.rootCauseHint,
    ]);
  }
  const wsDiff = XLSX.utils.aoa_to_sheet(diffRows);
  XLSX.utils.book_append_sheet(wb, wsDiff, 'Field Discrepancies (A-D)');

  return wb;
}

export function buildDiscrepancyAuditUint8Array(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  bundle: IngestedBundle | null;
  reconciliation: ReconciliationResult | null;
  mirror: LocalMirrorResult | null;
  diffResult: ReportDiffResult | null;
}): Uint8Array {
  const wb = buildDiscrepancyAuditWorkbook(params);
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as Uint8Array;
}

export function exportDiscrepancyAuditXlsx(params: {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  bundle: IngestedBundle | null;
  reconciliation: ReconciliationResult | null;
  mirror: LocalMirrorResult | null;
  diffResult: ReportDiffResult | null;
}): void {
  const bytes = buildDiscrepancyAuditUint8Array(params);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${params.view.blueprint.id}_validation_audit.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
