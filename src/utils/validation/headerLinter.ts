import * as XLSX from 'xlsx';
import { extractNormalizedJsonPaths } from '../globalSearchIndex';
import { extractBaseFileName, type LocalRawFile } from './preflightChecker';

export type LintSeverity = 'error' | 'warning' | 'info';

export interface HeaderLintIssue {
  id: string;
  sheet: string;
  row: number;
  column: string;
  severity: LintSeverity;
  rule: string;
  details: string;
  suggestion?: string;
}

export interface HeaderLintResult {
  workbookName: string;
  sheetCount: number;
  rowsChecked: number;
  rawJsonFilesMatched: number;
  errorCount: number;
  warningCount: number;
  missingRawPathCount: number;
  issues: HeaderLintIssue[];
}

const EXPECTED_8COL_SLOTS: Array<{
  slot: string;
  aliases: string[];
}> = [
  { slot: 'Report Name', aliases: ['report name', 'sheet name'] },
  { slot: 'Main Column Name', aliases: ['main column name', 'section', 'main column'] },
  { slot: 'Column Name', aliases: ['column name', 'header name', 'field label'] },
  {
    slot: 'Field in Raw Log / JSON',
    aliases: [
      'field in raw json',
      'field in raw log',
      'field in raw log (or json)',
      'raw field path',
      'raw field',
    ],
  },
  { slot: 'File Name', aliases: ['file name', 'raw file', 'source file'] },
  { slot: 'Logics if any', aliases: ['logics if any', 'logic', 'logics', 'transformation'] },
  {
    slot: 'Command / API Endpoint',
    aliases: ['command', 'api endpoint', 'command / api endpoint', 'endpoint'],
  },
  { slot: 'Clickable', aliases: ['clickable', 'drill-down', 'link'] },
];

const PLACEHOLDER_REGEX = /^(\?+|tbd|todo|fixme|<tbd>|n\/a\s*\?|pending\s*\?)$/i;
const IGNORE_FILE_REGEX = /^(external\s+master\s+db|derived|calculated|n\/a|none|-|—)$/i;

function normalizePathForMatch(rawPath: string): string {
  return rawPath
    .trim()
    .replace(/^\$\.?/, '')
    .replace(/\[\d*\]/g, '[]')
    .replace(/^\[\]\.?/, '')
    .toLowerCase();
}

function stripBrackets(path: string): string {
  return path.replace(/\[\]/g, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] =
        a[i - 1] === b[j - 1]
          ? prev
          : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

function findClosestPathSuggestion(
  targetPath: string,
  candidates: string[],
): string | undefined {
  if (candidates.length === 0) return undefined;
  const normTarget = stripBrackets(normalizePathForMatch(targetPath));
  const targetLeaf = normTarget.split('.').pop() ?? normTarget;

  let bestCandidate = '';
  let bestScore = Infinity;

  for (const cand of candidates) {
    const normCand = stripBrackets(cand.toLowerCase());
    const candLeaf = normCand.split('.').pop() ?? normCand;
    if (candLeaf === targetLeaf) {
      return cand; // exact leaf match under a different parent prefix
    }
    const leafDist = levenshtein(targetLeaf, candLeaf);
    const fullDist = levenshtein(normTarget, normCand);
    const score = leafDist * 2 + fullDist * 0.5;
    if (score < bestScore) {
      bestScore = score;
      bestCandidate = cand;
    }
  }

  return bestScore <= Math.max(8, targetLeaf.length * 1.4) ? bestCandidate : undefined;
}

function extractClickableTargetSheet(cellVal: string): string | null {
  const trimmed = cellVal.trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || /^no$/i.test(trimmed)) {
    return null;
  }
  const m1 = trimmed.match(/^clickable\s+to\s+(.+)$/i);
  if (m1) return m1[1].trim();
  const m2 = trimmed.match(/^(?:->|→)\s*(.+)$/);
  if (m2) return m2[1].trim();
  return trimmed;
}

export function lintHeaderWorkbook(
  buffer: ArrayBuffer,
  workbookName: string,
  loadedRawFiles: LocalRawFile[],
): HeaderLintResult {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetNames = wb.SheetNames;
  const sheetNameLookup = new Map<string, string>();
  for (const sn of sheetNames) {
    sheetNameLookup.set(sn.trim().toLowerCase(), sn);
  }

  // Pre-build normalized JSON path maps keyed strictly by lowercased base filename
  // (ignoring parent folder prefixes inside .zip or folder uploads)
  const rawPathsByBaseName = new Map<
    string,
    { rawFile: LocalRawFile; exactSet: Set<string>; noBracketSet: Set<string>; allPaths: string[] }
  >();

  for (const rf of loadedRawFiles) {
    if (rf.ext !== 'json' || rf.status === 'fail') continue;
    const baseKey = extractBaseFileName(rf.baseName || rf.relativePath).toLowerCase();
    const extracted = extractNormalizedJsonPaths(rf.text);
    const exactSet = new Set<string>();
    const noBracketSet = new Set<string>();
    const allPaths: string[] = [];

    for (const item of extracted) {
      const norm = normalizePathForMatch(item.path);
      exactSet.add(norm);
      noBracketSet.add(stripBrackets(norm));
      // Also allow matching without leading root array key (e.g. `prepaidUnits.enabled` matching `value[].prepaidUnits.enabled`)
      const withoutRoot = norm.replace(/^[a-z0-9_]+\[\]\./i, '');
      if (withoutRoot !== norm) {
        exactSet.add(withoutRoot);
        noBracketSet.add(stripBrackets(withoutRoot));
      }
      allPaths.push(item.path);
    }

    rawPathsByBaseName.set(baseKey, {
      rawFile: rf,
      exactSet,
      noBracketSet,
      allPaths,
    });
  }

  const issues: HeaderLintIssue[] = [];
  let issueSeq = 0;
  const pushIssue = (issue: Omit<HeaderLintIssue, 'id'>) => {
    issueSeq += 1;
    issues.push({ id: `lint-${issueSeq}`, ...issue });
  };

  let rowsChecked = 0;
  const matchedRawFilesSet = new Set<string>();

  for (const sheetName of sheetNames) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;

    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: '',
      blankrows: true,
    });
    if (matrix.length === 0) continue;

    // 1. Validate Row 1 headers against expected 8-column job standard
    const headerRow = (matrix[0] ?? []).map((c) => String(c ?? '').trim());
    const headerLower = headerRow.map((h) => h.toLowerCase());

    const colIdxBySlot = new Map<string, number>();
    for (const expected of EXPECTED_8COL_SLOTS) {
      const foundIdx = headerLower.findIndex((h) => expected.aliases.includes(h));
      if (foundIdx === -1) {
        pushIssue({
          sheet: sheetName,
          row: 1,
          column: expected.slot,
          severity: 'warning',
          rule: '8-Column Header Standard',
          details: `Expected Row 1 header "${expected.slot}" is missing or misnamed.`,
        });
      } else {
        colIdxBySlot.set(expected.slot, foundIdx);
      }
    }

    const colNameIdx = colIdxBySlot.get('Column Name') ?? 2;
    const rawFieldIdx = colIdxBySlot.get('Field in Raw Log / JSON') ?? 3;
    const fileNameIdx = colIdxBySlot.get('File Name') ?? 4;
    const clickableIdx = colIdxBySlot.get('Clickable') ?? 7;

    // Trim trailing completely blank rows so we only flag embedded ghost rows
    let lastNonEmptyRow = matrix.length - 1;
    while (
      lastNonEmptyRow > 0 &&
      (matrix[lastNonEmptyRow] ?? []).every((cell) => String(cell ?? '').trim() === '')
    ) {
      lastNonEmptyRow -= 1;
    }

    const seenColumnNames = new Map<string, number>();

    for (let r = 1; r <= lastNonEmptyRow; r++) {
      const rowCells = (matrix[r] ?? []).map((c) => String(c ?? '').trim());
      const excelRowNum = r + 1;

      // 2a. Ghost / completely blank row embedded in sheet
      if (rowCells.every((c) => c === '')) {
        pushIssue({
          sheet: sheetName,
          row: excelRowNum,
          column: '(Entire Row)',
          severity: 'warning',
          rule: 'Ghost / Blank Row',
          details: `Row ${excelRowNum} is completely blank between active rows.`,
        });
        continue;
      }

      rowsChecked += 1;

      // 2b. Unresolved placeholders (?, TBD, TODO)
      for (let c = 0; c < rowCells.length; c++) {
        const val = rowCells[c];
        if (val && PLACEHOLDER_REGEX.test(val)) {
          pushIssue({
            sheet: sheetName,
            row: excelRowNum,
            column: headerRow[c] || `Col ${c + 1}`,
            severity: 'warning',
            rule: 'Unresolved Placeholder',
            details: `Cell contains placeholder "${val}" — finalize before handoff.`,
          });
        }
      }

      // 3. Duplicate Column Name within the same sheet
      const colNameVal = rowCells[colNameIdx] ?? '';
      if (colNameVal) {
        const key = colNameVal.toLowerCase();
        const prevRow = seenColumnNames.get(key);
        if (prevRow !== undefined) {
          pushIssue({
            sheet: sheetName,
            row: excelRowNum,
            column: colNameVal,
            severity: 'error',
            rule: 'Duplicate Column Name',
            details: `"${colNameVal}" already appears on row ${prevRow} in sheet "${sheetName}".`,
          });
        } else {
          seenColumnNames.set(key, excelRowNum);
        }
      }

      // 4. Clickable target sheet validation
      const clickableVal = rowCells[clickableIdx] ?? '';
      const targetSheet = extractClickableTargetSheet(clickableVal);
      if (targetSheet && !sheetNameLookup.has(targetSheet.toLowerCase())) {
        pushIssue({
          sheet: sheetName,
          row: excelRowNum,
          column: colNameVal || 'Clickable',
          severity: 'error',
          rule: 'Broken Clickable Link',
          details: `Clickable cell "${clickableVal}" points to sheet "${targetSheet}", which does not exist in this workbook.`,
        });
      }

      // 5. Raw JSON field path verification (matches File Name by base filename)
      if (rawPathsByBaseName.size > 0) {
        const fileCell = rowCells[fileNameIdx] ?? '';
        const fieldCell = rowCells[rawFieldIdx] ?? '';
        if (
          fileCell &&
          fieldCell &&
          !IGNORE_FILE_REGEX.test(fileCell) &&
          !IGNORE_FILE_REGEX.test(fieldCell) &&
          !/external\s+db/i.test(fieldCell)
        ) {
          const baseFileKey = extractBaseFileName(fileCell).toLowerCase();
          const rawEntry = rawPathsByBaseName.get(baseFileKey);
          if (rawEntry) {
            matchedRawFilesSet.add(baseFileKey);
            // Support multi-field expressions separated by `+` or `,` by checking each simple dot-path token
            const candidateTokens = fieldCell
              .split(/\s*(?:\+|,|\/)\s*/)
              .map((t) => t.trim())
              .filter((t) => /^[a-zA-Z_$][a-zA-Z0-9_$.[\]-]*$/.test(t));

            const pathsToVerify = candidateTokens.length > 0 ? candidateTokens : [fieldCell];
            for (const pathTok of pathsToVerify) {
              const normTok = normalizePathForMatch(pathTok);
              const strippedTok = stripBrackets(normTok);
              const exists =
                rawEntry.exactSet.has(normTok) ||
                rawEntry.noBracketSet.has(strippedTok);

              if (!exists) {
                const suggestion = findClosestPathSuggestion(pathTok, rawEntry.allPaths);
                pushIssue({
                  sheet: sheetName,
                  row: excelRowNum,
                  column: colNameVal || `Row ${excelRowNum}`,
                  severity: 'error',
                  rule: 'Missing Raw JSON Path',
                  details: `Path "${pathTok}" not found in "${rawEntry.rawFile.baseName}" (${rawEntry.rawFile.relativePath}).`,
                  suggestion,
                });
              }
            }
          }
        }
      }
    }
  }

  let errorCount = 0;
  let warningCount = 0;
  let missingRawPathCount = 0;
  for (const iss of issues) {
    if (iss.severity === 'error') errorCount += 1;
    else if (iss.severity === 'warning') warningCount += 1;
    if (iss.rule === 'Missing Raw JSON Path') missingRawPathCount += 1;
  }

  return {
    workbookName,
    sheetCount: sheetNames.length,
    rowsChecked,
    rawJsonFilesMatched: matchedRawFilesSet.size,
    errorCount,
    warningCount,
    missingRawPathCount,
    issues,
  };
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildHeaderLintCsv(result: HeaderLintResult): string {
  const headers = ['Sheet', 'Row', 'Column', 'Severity', 'Rule', 'Details', 'Suggestion'];
  const rows = result.issues.map((i) => [
    i.sheet,
    i.row,
    i.column,
    i.severity.toUpperCase(),
    i.rule,
    i.details,
    i.suggestion ?? '',
  ]);
  return [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
}
