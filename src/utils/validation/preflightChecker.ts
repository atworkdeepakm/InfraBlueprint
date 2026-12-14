import JSZip from 'jszip';

export type PreflightSeverity = 'pass' | 'warn' | 'fail';

export type LocalFileExt = 'json' | 'csv' | 'txt' | 'xml' | 'log' | 'other';

export interface PreflightIssue {
  severity: 'warn' | 'fail';
  rule: string;
  message: string;
}

export interface LocalRawFile {
  id: string;
  relativePath: string;
  baseName: string;
  ext: LocalFileExt;
  bytes: number;
  sizeKb: number;
  text: string;
  status: PreflightSeverity;
  recordCount: number;
  recordLabel: string;
  issues: PreflightIssue[];
  errorSnippet?: string;
}

export interface PreflightSummary {
  totalFiles: number;
  pass: number;
  warn: number;
  fail: number;
  totalRecords: number;
  totalKb: number;
}

const SUPPORTED_ZIP_EXTS = new Set(['json', 'csv', 'txt', 'xml', 'log']);

const AUTH_ERROR_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\bHTTP[\s/:_-]*401\b|\b401\s+Unauthorized\b/i, label: 'HTTP 401 Unauthorized' },
  { re: /\bHTTP[\s/:_-]*403\b|\b403\s+Forbidden\b/i, label: 'HTTP 403 Forbidden' },
  { re: /\bAccess[\s_-]?Denied\b/i, label: 'Access Denied' },
  { re: /\bPermissionDenied\b|\bPermission\s+denied\b/i, label: 'Permission Denied' },
  { re: /\bAuthorization_RequestDenied\b/i, label: 'Authorization_RequestDenied' },
  { re: /\bUnauthorized\b/i, label: 'Unauthorized' },
  { re: /\bForbidden\b/i, label: 'Forbidden' },
];

const TRUNCATION_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /--More--/i, label: 'CLI pager marker (--More--)' },
  { re: /---\s*more\s*---/i, label: 'CLI pager marker (--- more ---)' },
  { re: /Output\s+truncated/i, label: 'Output truncated marker' },
  { re: /Press\s+any\s+key\s+to\s+continue/i, label: 'Interactive pager prompt' },
];

export function extractBaseFileName(pathOrName: string): string {
  const norm = pathOrName.replace(/\\/g, '/').trim();
  const parts = norm.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? norm;
}

function detectExt(fileName: string): LocalFileExt {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.endsWith('.txt')) return 'txt';
  if (lower.endsWith('.xml')) return 'xml';
  if (lower.endsWith('.log')) return 'log';
  return 'other';
}

function extractSnippetAround(text: string, matchIndex: number, radius = 140): string {
  const start = Math.max(0, matchIndex - 40);
  const end = Math.min(text.length, matchIndex + radius);
  return text.slice(start, end).replace(/\r/g, '').trim();
}

export function countCsvDataRows(csvText: string): number {
  const clean = csvText.replace(/^\uFEFF/, '');
  let rowCount = 0;
  let inQuotes = false;
  let hasContentInRow = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '"') {
      if (inQuotes && clean[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      hasContentInRow = true;
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      if (hasContentInRow) {
        rowCount++;
        hasContentInRow = false;
      }
    } else if (ch !== ' ' && ch !== '\t') {
      hasContentInRow = true;
    }
  }
  if (hasContentInRow) rowCount++;
  return Math.max(0, rowCount - 1); // exclude header row
}

function countJsonRecords(parsed: unknown): { count: number; label: string } {
  if (Array.isArray(parsed)) {
    return { count: parsed.length, label: `${parsed.length} items` };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const preferredKeys = ['value', 'items', 'data', 'results', 'result', 'records', 'entries'];
    for (const k of preferredKeys) {
      if (Array.isArray(obj[k])) {
        const len = (obj[k] as unknown[]).length;
        return { count: len, label: `${len} (${k}[])` };
      }
    }
    // Fallback: largest top-level array property
    let bestKey = '';
    let bestLen = -1;
    for (const [k, v] of Object.entries(obj)) {
      if (Array.isArray(v) && v.length > bestLen) {
        bestKey = k;
        bestLen = v.length;
      }
    }
    if (bestKey) {
      return { count: bestLen, label: `${bestLen} (${bestKey}[])` };
    }
    const keys = Object.keys(obj).length;
    return { count: keys > 0 ? 1 : 0, label: keys > 0 ? '1 object' : '0 keys' };
  }
  return { count: parsed !== null && parsed !== undefined ? 1 : 0, label: '1 scalar' };
}

function isJsonAuthErrorEnvelope(parsed: unknown): string | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;
  const errObj = obj.error && typeof obj.error === 'object' ? (obj.error as Record<string, unknown>) : null;
  const statusVal = Number(obj.status ?? obj.statusCode ?? obj.httpStatus ?? errObj?.status ?? 0);
  if (statusVal === 401 || statusVal === 403) {
    const msg = String(errObj?.message ?? obj.message ?? obj.detail ?? `HTTP ${statusVal}`);
    return `HTTP ${statusVal}: ${msg}`;
  }
  if (errObj) {
    const code = String(errObj.code ?? errObj.message ?? '');
    if (/401|403|denied|unauthoriz|forbid|nonpremium/i.test(code)) {
      return `JSON Error Envelope: ${code}`;
    }
  }
  return null;
}

export function analyzeLocalRawFile(params: {
  id: string;
  relativePath: string;
  bytes: number;
  text: string;
}): LocalRawFile {
  const baseName = extractBaseFileName(params.relativePath);
  const ext = detectExt(baseName);
  const sizeKb = Number((params.bytes / 1024).toFixed(2));
  const issues: PreflightIssue[] = [];
  let errorSnippet: string | undefined;
  let recordCount = 0;
  let recordLabel = '0';

  const trimmed = params.text.trim();

  // Check 1: 0-byte / empty file
  if (params.bytes === 0 || trimmed.length === 0) {
    issues.push({
      severity: 'fail',
      rule: 'Empty File',
      message: 'File is 0 bytes or contains only whitespace.',
    });
    return {
      id: params.id,
      relativePath: params.relativePath,
      baseName,
      ext,
      bytes: params.bytes,
      sizeKb,
      text: params.text,
      status: 'fail',
      recordCount: 0,
      recordLabel: '0',
      issues,
      errorSnippet: '(empty file)',
    };
  }

  // Check 2: JSON syntax + HTML error page saved inside .json
  let parsedJson: unknown = undefined;
  let jsonValid = false;
  if (ext === 'json') {
    if (/^\s*<!doctype\s+html|^\s*<html[\s>]/i.test(trimmed)) {
      issues.push({
        severity: 'fail',
        rule: 'HTML Error Page in JSON',
        message: 'HTML markup detected inside a .json file (likely proxy/SSO/502 error page).',
      });
      errorSnippet = trimmed.slice(0, 260);
    } else {
      try {
        parsedJson = JSON.parse(trimmed);
        jsonValid = true;
        const rec = countJsonRecords(parsedJson);
        recordCount = rec.count;
        recordLabel = rec.label;

        const envErr = isJsonAuthErrorEnvelope(parsedJson);
        if (envErr) {
          issues.push({
            severity: 'fail',
            rule: 'Permission / Auth Failure',
            message: envErr,
          });
          errorSnippet = trimmed.slice(0, 320);
        }
      } catch (err) {
        issues.push({
          severity: 'fail',
          rule: 'Malformed JSON',
          message: `JSON.parse failed: ${err instanceof Error ? err.message : String(err)}`,
        });
        errorSnippet = trimmed.slice(0, 320);
      }
    }
  } else if (ext === 'csv') {
    recordCount = countCsvDataRows(params.text);
    recordLabel = `${recordCount} rows`;
  } else {
    const nonEmptyLines = params.text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    recordCount = nonEmptyLines.length;
    recordLabel = `${recordCount} lines`;
  }

  // Check 3: Permission / auth failure patterns (if not already flagged via JSON envelope)
  const alreadyFlaggedAuth = issues.some((i) => i.rule === 'Permission / Auth Failure');
  if (!alreadyFlaggedAuth) {
    // Only scan full text on smaller files or error-like payloads (avoid false positives on large valid JSON payloads unless error keyword present)
    const shouldScanAuth = !jsonValid || recordCount <= 1;
    if (shouldScanAuth) {
      for (const pat of AUTH_ERROR_PATTERNS) {
        const m = pat.re.exec(params.text);
        if (m) {
          issues.push({
            severity: ext === 'json' ? 'fail' : 'warn',
            rule: 'Permission / Auth Failure',
            message: `Matched "${pat.label}" — verify read-only RBAC role or API token scope.`,
          });
          if (!errorSnippet) {
            errorSnippet = extractSnippetAround(params.text, m.index);
          }
          break;
        }
      }
    }
  }

  // Check 4: CLI truncation markers
  for (const pat of TRUNCATION_PATTERNS) {
    const m = pat.re.exec(params.text);
    if (m) {
      issues.push({
        severity: 'warn',
        rule: 'CLI Truncation',
        message: `Detected ${pat.label}. Disable terminal paging before collection.`,
      });
      if (!errorSnippet) {
        errorSnippet = extractSnippetAround(params.text, m.index);
      }
      break;
    }
  }

  const hasFail = issues.some((i) => i.severity === 'fail');
  const hasWarn = issues.some((i) => i.severity === 'warn');
  const status: PreflightSeverity = hasFail ? 'fail' : hasWarn ? 'warn' : 'pass';

  return {
    id: params.id,
    relativePath: params.relativePath,
    baseName,
    ext,
    bytes: params.bytes,
    sizeKb,
    text: params.text,
    status,
    recordCount,
    recordLabel,
    issues,
    errorSnippet,
  };
}

/**
 * Ingests dropped files, folder uploads (webkitdirectory), and .zip archives
 * strictly in browser RAM — zero network calls, zero localStorage writes.
 */
export async function ingestLocalFilesInRam(
  inputFiles: FileList | File[],
): Promise<LocalRawFile[]> {
  const arr = Array.from(inputFiles);
  const results: LocalRawFile[] = [];
  let seq = 0;

  for (const file of arr) {
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.zip')) {
      const buf = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(buf);
      const entryNames = Object.keys(zip.files).sort();
      for (const entryPath of entryNames) {
        const entry = zip.files[entryPath];
        if (!entry || entry.dir) continue;
        if (entryPath.startsWith('__MACOSX/') || entryPath.includes('/.DS_Store')) continue;
        const ext = detectExt(entryPath);
        if (!SUPPORTED_ZIP_EXTS.has(ext)) continue;
        const u8 = await entry.async('uint8array');
        const text = new TextDecoder('utf-8', { fatal: false }).decode(u8);
        seq += 1;
        results.push(
          analyzeLocalRawFile({
            id: `zip-${seq}-${entryPath}`,
            relativePath: entryPath,
            bytes: u8.byteLength,
            text,
          }),
        );
      }
    } else {
      const rel =
        (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
        file.name;
      if (rel.includes('/.DS_Store') || rel.startsWith('__MACOSX/')) continue;
      const buf = await file.arrayBuffer();
      const text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
      seq += 1;
      results.push(
        analyzeLocalRawFile({
          id: `file-${seq}-${rel}`,
          relativePath: rel,
          bytes: buf.byteLength,
          text,
        }),
      );
    }
  }

  return results;
}

export function computePreflightSummary(files: LocalRawFile[]): PreflightSummary {
  let pass = 0;
  let warn = 0;
  let fail = 0;
  let totalRecords = 0;
  let totalBytes = 0;

  for (const f of files) {
    if (f.status === 'pass') pass += 1;
    else if (f.status === 'warn') warn += 1;
    else fail += 1;
    totalRecords += f.recordCount;
    totalBytes += f.bytes;
  }

  return {
    totalFiles: files.length,
    pass,
    warn,
    fail,
    totalRecords,
    totalKb: Number((totalBytes / 1024).toFixed(1)),
  };
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildPreflightCsv(files: LocalRawFile[]): string {
  const headers = [
    'Status',
    'Base File Name',
    'Relative Path',
    'Format',
    'Size (KB)',
    'Record Count',
    'Issues',
  ];
  const rows = files.map((f) => [
    f.status.toUpperCase(),
    f.baseName,
    f.relativePath,
    f.ext.toUpperCase(),
    f.sizeKb,
    f.recordCount,
    f.issues.length > 0
      ? f.issues.map((i) => `[${i.rule}] ${i.message}`).join(' | ')
      : 'OK',
  ]);
  return [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
}
