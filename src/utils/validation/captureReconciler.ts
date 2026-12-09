import type {
  PermissionTier,
  ResolvedBlueprintView,
  ResolvedCommand,
} from '../../types/blueprint';
import type { ManifestItemRecord } from '../../types/manifest';
import {
  getBaselineMethodRole,
  normalizeCommandScopeMeta,
} from '../scopePermissionEngine';
import {
  normalizeArchiveFileName,
  type IngestedBundle,
  type IngestedRawFile,
} from './bundleIngestor';

export type ReconcileVerdict =
  | 'pass'
  | 'pass_empty'
  | 'fail_rbac'
  | 'warn_unsupported'
  | 'fail_execution'
  | 'fail_not_attempted'
  | 'fail_corrupted';

export type DiscrepancyClass = 'None' | 'Type A' | 'Type B' | 'Type A/B';

export interface FormatCheckResult {
  valid: boolean;
  format: 'json' | 'csv' | 'txt' | 'unknown';
  rowCount: number | null;
  warnings: string[];
  error?: string;
  concealedPrivacyHashes?: boolean;
  isEmptyPayload?: boolean;
  hasErrorEnvelope?: boolean;
  errorEnvelopeStatus?: number;
}

export interface ReconciledItem {
  id: string;
  outputFile: string;
  endpointOrCommand: string;
  category: string;
  inActiveScope: boolean;
  permissionTier: PermissionTier;
  requiredPermissions: string[];
  permissionNote?: string;
  verdict: ReconcileVerdict;
  discrepancyClass: DiscrepancyClass;
  matchLayer: 'exact' | 'normalized_basename' | 'json_fingerprint' | 'none';
  matchedFile?: IngestedRawFile;
  manifestRecord?: ManifestItemRecord;
  errorLogSnippets: string[];
  formatCheck: FormatCheckResult;
  evidenceSummary: string;
  isEdgeCaseSample?: boolean;
}

export interface ReconciliationResult {
  mode: 'active_scope' | 'full_catalog';
  items: ReconciledItem[];
  extraFiles: IngestedRawFile[];
  counts: Record<ReconcileVerdict, number>;
  totalExpected: number;
  hasManifest: boolean;
  hasErrorLog: boolean;
}

export function parseCsvRows(text: string): { headers: string[]; rows: string[][] } {
  const clean = text.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) records.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) records.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) records.push(row);
  }

  const headers = records[0] ?? [];
  const dataRows = records.slice(1);
  return { headers, rows: dataRows };
}

function isConcealedUpnHash(val: string): boolean {
  const v = val.trim();
  if (!v || v.includes('@')) return false;
  return /^[A-F0-9]{24,64}$/i.test(v) || /^[A-Za-z0-9+/]{24,64}={0,2}$/.test(v);
}

function countJsonRows(parsed: unknown): { count: number; empty: boolean } {
  if (Array.isArray(parsed)) {
    return { count: parsed.length, empty: parsed.length === 0 };
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if ('result' in obj && obj.result === null) {
      return { count: 0, empty: true };
    }
    for (const key of ['items', 'value', 'data', 'entries', 'mtree', 'records', 'results']) {
      if (Array.isArray(obj[key])) {
        const arr = obj[key] as unknown[];
        return { count: arr.length, empty: arr.length === 0 };
      }
    }
    for (const v of Object.values(obj)) {
      if (Array.isArray(v)) {
        return { count: v.length, empty: v.length === 0 };
      }
    }
    if (typeof obj.count === 'number' && obj.count === 0) {
      return { count: 0, empty: true };
    }
    return { count: Object.keys(obj).length > 0 ? 1 : 0, empty: Object.keys(obj).length === 0 };
  }
  return { count: 0, empty: true };
}

export function inspectRawFileIntegrity(file: IngestedRawFile | undefined): FormatCheckResult {
  if (!file) {
    return {
      valid: false,
      format: 'unknown',
      rowCount: null,
      warnings: [],
      error: 'File not present in dropped bundle.',
    };
  }

  const trimmed = file.text.trim();
  const warnings: string[] = [];

  if (file.bytes === 0 || trimmed.length === 0) {
    return {
      valid: false,
      format: file.extension === 'json' || file.extension === 'csv' || file.extension === 'txt' ? file.extension : 'unknown',
      rowCount: 0,
      warnings,
      error: '0-byte or whitespace-only output file.',
      isEmptyPayload: true,
    };
  }

  const htmlLeakMatch = trimmed.match(/^\s*(<!DOCTYPE\s+html|<html\b|.*502 Bad Gateway|.*503 Service)/i);
  if (htmlLeakMatch && (file.extension === 'json' || file.extension === 'csv')) {
    return {
      valid: false,
      format: file.extension,
      rowCount: null,
      warnings,
      error: 'HTML / gateway error page captured inside payload file instead of API data.',
    };
  }

  if (file.extension === 'json') {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const obj = parsed as Record<string, unknown>;
        const rawStatus =
          typeof obj.status === 'number'
            ? obj.status
            : typeof obj.http_status === 'number'
              ? obj.http_status
              : typeof obj.code === 'number'
                ? obj.code
                : undefined;
        const hasErrKey =
          Boolean(obj.error) ||
          (Array.isArray(obj.errors) && obj.errors.length > 0) ||
          (rawStatus !== undefined && rawStatus >= 400);
        if (hasErrKey) {
          const msg =
            typeof obj.error === 'string'
              ? obj.error
              : typeof obj.message === 'string'
                ? obj.message
                : typeof obj.error === 'object' && obj.error !== null && 'message' in obj.error
                  ? String((obj.error as Record<string, unknown>).message)
                  : `Embedded HTTP/API error envelope (${rawStatus ?? 'error'})`;
          return {
            valid: false,
            format: 'json',
            rowCount: 0,
            warnings,
            error: msg,
            hasErrorEnvelope: true,
            errorEnvelopeStatus: rawStatus,
          };
        }
      }
      const counted = countJsonRows(parsed);
      return {
        valid: true,
        format: 'json',
        rowCount: counted.count,
        warnings,
        isEmptyPayload: counted.empty,
      };
    } catch (err) {
      return {
        valid: false,
        format: 'json',
        rowCount: null,
        warnings,
        error: `Malformed JSON: ${err instanceof Error ? err.message : 'parse failed'}`,
      };
    }
  }

  if (file.extension === 'csv') {
    const { headers, rows } = parseCsvRows(trimmed);
    if (headers.length === 0) {
      return {
        valid: false,
        format: 'csv',
        rowCount: 0,
        warnings,
        error: 'CSV header row missing.',
      };
    }
    const upnIdx = headers.findIndex((h) =>
      /^(user principal name|upn|owner principal name)$/i.test(h.trim()),
    );
    let concealed = false;
    if (upnIdx >= 0 && rows.length > 0) {
      concealed = rows.some((r) => isConcealedUpnHash(r[upnIdx] ?? ''));
      if (concealed) {
        warnings.push(
          'M365 concealed privacy hashes detected (displayConcealedNames=true). Reveal names in M365 Org Settings -> Reports or cross-join with users.json.',
        );
      }
    }
    return {
      valid: true,
      format: 'csv',
      rowCount: rows.length,
      warnings,
      concealedPrivacyHashes: concealed,
      isEmptyPayload: rows.length === 0,
    };
  }

  // CLI .txt / .log inspection
  const pagerMatch = trimmed.match(/(--More--|Press any key to continue|lines \d+-\d+)/i);
  if (pagerMatch) {
    return {
      valid: false,
      format: 'txt',
      rowCount: file.lineCount,
      warnings,
      error: `CLI pager truncation detected ("${pagerMatch[1]}"). Re-run with terminal length 0 / --no-pager.`,
    };
  }

  const cliErrMatch = trimmed.match(
    /(Permission denied|Invalid command|Authorization failed|command not found|\*{4,})/i,
  );
  if (cliErrMatch) {
    const isRbac = /Permission denied|Authorization failed/i.test(cliErrMatch[1]);
    return {
      valid: false,
      format: 'txt',
      rowCount: file.lineCount,
      warnings,
      error: `CLI banner detected: "${cliErrMatch[1]}"`,
      hasErrorEnvelope: true,
      errorEnvelopeStatus: isRbac ? 403 : 1,
    };
  }

  return {
    valid: true,
    format: 'txt',
    rowCount: file.lineCount,
    warnings,
    isEmptyPayload: false,
  };
}

function buildJsonKeyHints(view: ResolvedBlueprintView): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const h of view.allResolvedHeaders) {
    if (h.isExternalDb || !h.effectiveRawFieldPath || !h.effectiveFileName) continue;
    const firstSeg = h.effectiveRawFieldPath.split('.')[0]?.replace(/\[\d*\]$/, '').trim();
    if (!firstSeg || /^external db/i.test(firstSeg) || /^unmapped/i.test(firstSeg)) continue;
    if (!map.has(h.effectiveFileName)) {
      map.set(h.effectiveFileName, new Set());
    }
    map.get(h.effectiveFileName)!.add(firstSeg);
  }
  return map;
}

function matchesJsonFingerprint(file: IngestedRawFile, expectedKeys: Set<string>): boolean {
  if (file.extension !== 'json' || expectedKeys.size === 0) return false;
  try {
    const parsed = JSON.parse(file.text) as unknown;
    const keySet = new Set<string>();
    const collectKeys = (obj: unknown) => {
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        for (const k of Object.keys(obj as Record<string, unknown>)) {
          keySet.add(k);
        }
      }
    };
    collectKeys(parsed);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const rec = parsed as Record<string, unknown>;
      for (const arrKey of ['items', 'value', 'data', 'entries']) {
        if (Array.isArray(rec[arrKey]) && rec[arrKey][0]) {
          collectKeys(rec[arrKey][0]);
        }
      }
    } else if (Array.isArray(parsed) && parsed[0]) {
      collectKeys(parsed[0]);
    }
    let hits = 0;
    for (const ek of expectedKeys) {
      if (keySet.has(ek)) hits += 1;
    }
    return hits >= Math.min(2, expectedKeys.size) && hits > 0;
  } catch {
    return false;
  }
}

function findMatchingErrorLines(
  errorLogs: IngestedRawFile[],
  outputFile: string,
  endpointOrCommand: string,
): { snippets: string[]; signature?: 'rbac' | 'unsupported' | 'execution' } {
  if (errorLogs.length === 0) return { snippets: [] };
  const fileLower = outputFile.toLowerCase();
  const normLower = normalizeArchiveFileName(outputFile);
  const pathToken = (endpointOrCommand ?? '')
    .replace(/^(GET|POST|PUT|DELETE)\s+/i, '')
    .split('?')[0]
    .trim()
    .toLowerCase();

  const matched: string[] = [];
  for (const log of errorLogs) {
    for (const line of log.text.split(/\r\n|\r|\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const lower = trimmed.toLowerCase();
      if (
        lower.includes(fileLower) ||
        lower.includes(normLower) ||
        (pathToken.length > 4 && lower.includes(pathToken))
      ) {
        matched.push(trimmed);
      }
    }
  }

  const joined = matched.join(' ');
  let signature: 'rbac' | 'unsupported' | 'execution' | undefined;
  if (/\b(401|403)\b|permission denied|unauthorized|forbidden|access_denied/i.test(joined)) {
    signature = 'rbac';
  } else if (/\b(404|405)\b|not found|unsupported|unavailable/i.test(joined)) {
    signature = 'unsupported';
  } else if (/timeout|\b(500|502|503)\b|ssl|tls|connection refused|error/i.test(joined)) {
    signature = 'execution';
  }

  return { snippets: matched.slice(0, 8), signature };
}

function isEmptyAllowed(
  cmd: ResolvedCommand | undefined,
  manifestRec: ManifestItemRecord | undefined,
): boolean {
  if (manifestRec?.allowEmpty || manifestRec?.status === 'empty_ok') return true;
  if (!cmd) return false;
  const note = `${cmd.description ?? ''} ${cmd.paginationNotes ?? ''} ${cmd.permissionNote ?? ''}`.toLowerCase();
  return /empty|items:\s*\[\]|optional|standalone|valid zero/.test(note);
}

interface ExpectedTarget {
  id: string;
  outputFile: string;
  endpointOrCommand: string;
  category: string;
  inActiveScope: boolean;
  permissionTier: PermissionTier;
  requiredPermissions: string[];
  permissionNote?: string;
  cmd?: ResolvedCommand;
  manifestRec?: ManifestItemRecord;
  isEdgeCaseSample?: boolean;
}

export function reconcileCaptureBundle(
  bundle: IngestedBundle,
  view: ResolvedBlueprintView,
  mode: 'active_scope' | 'full_catalog' = 'active_scope',
): ReconciliationResult {
  const baselineRole = getBaselineMethodRole(view.blueprint, view.methodMeta.id);
  const keyHintsByFile = buildJsonKeyHints(view);
  const manifestById = new Map<string, ManifestItemRecord>();
  const manifestByFile = new Map<string, ManifestItemRecord>();

  if (bundle.manifest) {
    for (const rec of bundle.manifest.files) {
      manifestById.set(rec.id, rec);
      manifestByFile.set(rec.outputFile.toLowerCase(), rec);
    }
  }

  const targets: ExpectedTarget[] = [];
  const coveredFiles = new Set<string>();

  for (const cmd of view.allMethodDataCommands) {
    const inScope = view.selectedEndpointIds.has(cmd.id);
    if (mode === 'active_scope' && !inScope) continue;
    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    const endpointOrCommand = (cmd.httpMethod
      ? `${cmd.httpMethod} ${cmd.effectiveCommandOrPath}`
      : cmd.effectiveCommandOrPath) || cmd.targetFileName;
    const mRec =
      manifestById.get(cmd.id) ?? manifestByFile.get(cmd.targetFileName.toLowerCase());
    coveredFiles.add(cmd.targetFileName.toLowerCase());
    targets.push({
      id: cmd.id,
      outputFile: cmd.targetFileName,
      endpointOrCommand,
      category: meta.category,
      inActiveScope: inScope,
      permissionTier: meta.permissionTier,
      requiredPermissions: meta.requiredPermissions,
      permissionNote: meta.permissionNote,
      cmd,
      manifestRec: mRec,
    });
  }

  // Include explicit edge-case samples recorded in collection_manifest.json (e.g. 403 RBAC / empty_ok)
  if (bundle.manifest) {
    const fallbackElevatedPerm =
      view.blueprint.permissionCatalog?.find((p) => p.tier === 'elevated_optional') ??
      view.blueprint.permissionCatalog?.find((p) => p.tier === 'multi_readonly');

    for (const rec of bundle.manifest.files) {
      const fLower = rec.outputFile.toLowerCase();
      if (coveredFiles.has(fLower)) continue;
      if (rec.status === 'skipped') continue;
      if (rec.status === 'access_denied' || rec.status === 'empty_ok') {
        coveredFiles.add(fLower);
        const elevatedRoles =
          rec.status === 'access_denied' && fallbackElevatedPerm
            ? [fallbackElevatedPerm.roleOrScope]
            : bundle.manifest.requiredPermissions;
        targets.push({
          id: rec.id,
          outputFile: rec.outputFile,
          endpointOrCommand: rec.endpointOrCommand || rec.outputFile,
          category: rec.category,
          inActiveScope: true,
          permissionTier: rec.status === 'access_denied' ? fallbackElevatedPerm?.tier ?? rec.permissionTier : rec.permissionTier,
          requiredPermissions: elevatedRoles,
          permissionNote:
            rec.status === 'access_denied'
              ? rec.error ?? 'Requires elevated read-only / auditor RBAC role.'
              : 'Valid empty response edge-case verification.',
          manifestRec: rec,
          isEdgeCaseSample: true,
        });
      }
    }
  }

  // Known auth/discovery metadata files are non-data helper files (do not clutter Extra Files)
  const helperFileNames = new Set(
    view.discoveryAuthCommands
      .map((c) => c.targetFileName.toLowerCase())
      .concat(['collection-date.json', 'api_version.json', 'nw_api_version.json']),
  );

  const usedRawIds = new Set<string>();
  const items: ReconciledItem[] = [];

  const counts: Record<ReconcileVerdict, number> = {
    pass: 0,
    pass_empty: 0,
    fail_rbac: 0,
    warn_unsupported: 0,
    fail_execution: 0,
    fail_not_attempted: 0,
    fail_corrupted: 0,
  };

  for (const target of targets) {
    const targetLower = target.outputFile.toLowerCase();
    const targetNorm = normalizeArchiveFileName(target.outputFile);

    // 3-layer file identity match
    let matchLayer: ReconciledItem['matchLayer'] = 'none';
    let matchedFile: IngestedRawFile | undefined = bundle.rawFiles.find(
      (f) => !usedRawIds.has(f.id) && f.fileName === target.outputFile,
    );
    if (!matchedFile) {
      matchedFile = bundle.rawFiles.find(
        (f) => !usedRawIds.has(f.id) && f.fileName.toLowerCase() === targetLower,
      );
    }
    if (matchedFile) {
      matchLayer = 'exact';
    } else {
      matchedFile = bundle.rawFiles.find(
        (f) => !usedRawIds.has(f.id) && f.normalizedName === targetNorm,
      );
      if (matchedFile) {
        matchLayer = 'normalized_basename';
      } else {
        const expectedKeys = keyHintsByFile.get(target.outputFile);
        if (expectedKeys && expectedKeys.size > 0) {
          matchedFile = bundle.rawFiles.find(
            (f) => !usedRawIds.has(f.id) && matchesJsonFingerprint(f, expectedKeys),
          );
          if (matchedFile) matchLayer = 'json_fingerprint';
        }
      }
    }

    if (matchedFile) {
      usedRawIds.add(matchedFile.id);
    }

    const formatCheck = inspectRawFileIntegrity(matchedFile);
    const errMatch = findMatchingErrorLines(
      bundle.errorLogs,
      target.outputFile,
      target.endpointOrCommand,
    );

    const manifestStatus = target.manifestRec?.status;
    let verdict: ReconcileVerdict;
    let discrepancyClass: DiscrepancyClass = 'None';
    let evidenceSummary = '';

    // Precedence: 1) Corrupted / HTML / CLI pager truncation on present payload
    //             2) Embedded or manifest or error.log RBAC blocker (401/403)
    //             3) Unsupported / Unavailable on active version (404/405)
    //             4) Execution failure (5xx / timeout / SSL)
    //             5) Missing file & zero evidence -> fail_not_attempted
    //             6) Empty JSON / CSV -> pass_empty if allowed, else pass_empty / warn
    //             7) Valid populated payload -> pass

    const isRbac =
      manifestStatus === 'access_denied' ||
      formatCheck.errorEnvelopeStatus === 401 ||
      formatCheck.errorEnvelopeStatus === 403 ||
      /401|403|forbidden|unauthorized|permission denied|nonpremiumtenant/i.test(
        `${formatCheck.error ?? ''} ${target.manifestRec?.error ?? ''}`,
      ) ||
      errMatch.signature === 'rbac';

    const isUnsupported =
      manifestStatus === 'unsupported' ||
      target.cmd?.effectiveStatus === 'unavailable' ||
      formatCheck.errorEnvelopeStatus === 404 ||
      formatCheck.errorEnvelopeStatus === 405 ||
      errMatch.signature === 'unsupported';

    const isExecErr =
      manifestStatus === 'error' || errMatch.signature === 'execution';

    const isCorruptedHtmlOrParse =
      Boolean(matchedFile) &&
      !formatCheck.valid &&
      !formatCheck.hasErrorEnvelope &&
      !formatCheck.isEmptyPayload;

    if (isCorruptedHtmlOrParse) {
      verdict = 'fail_corrupted';
      discrepancyClass = 'Type B';
      evidenceSummary = formatCheck.error ?? 'Payload corrupted or truncated.';
    } else if (isRbac) {
      verdict = 'fail_rbac';
      discrepancyClass = 'Type B';
      evidenceSummary =
        target.manifestRec?.error ??
        formatCheck.error ??
        errMatch.snippets[0] ??
        'HTTP 401/403 or CLI authorization failure.';
    } else if (isUnsupported) {
      verdict = 'warn_unsupported';
      discrepancyClass = 'Type A/B';
      evidenceSummary =
        target.manifestRec?.error ??
        target.cmd?.versionNote ??
        errMatch.snippets[0] ??
        'Not supported on active version/edition.';
    } else if (isExecErr || (matchedFile && !formatCheck.valid && !formatCheck.isEmptyPayload)) {
      verdict = 'fail_execution';
      discrepancyClass = 'Type B';
      evidenceSummary =
        target.manifestRec?.error ??
        formatCheck.error ??
        errMatch.snippets[0] ??
        'Timeout, 5xx, TLS, or command execution failure.';
    } else if (!matchedFile) {
      if (manifestStatus === 'empty_ok') {
        verdict = 'pass_empty';
        discrepancyClass = 'None';
        evidenceSummary = 'Manifest confirmed valid empty response (0 bytes / empty_ok).';
      } else {
        verdict = 'fail_not_attempted';
        discrepancyClass = 'Type A';
        evidenceSummary =
          manifestStatus === 'skipped'
            ? 'Excluded / skipped by collector run.'
            : 'Expected output file missing and unmentioned in manifest/errors.log.';
      }
    } else if (formatCheck.isEmptyPayload) {
      if (isEmptyAllowed(target.cmd, target.manifestRec)) {
        verdict = 'pass_empty';
        discrepancyClass = 'None';
        evidenceSummary = 'Valid empty payload (0 rows) — endpoint permits empty collections.';
      } else {
        verdict = 'fail_corrupted';
        discrepancyClass = 'Type B';
        evidenceSummary = '0-byte or empty payload on endpoint expecting populated rows.';
      }
    } else {
      verdict = 'pass';
      discrepancyClass = 'None';
      evidenceSummary =
        manifestStatus === 'ok'
          ? `Manifest HTTP ${target.manifestRec?.httpStatusOrExitCode ?? 200} + valid ${formatCheck.format.toUpperCase()} (${formatCheck.rowCount ?? 0} rows).`
          : `Valid ${formatCheck.format.toUpperCase()} (${formatCheck.rowCount ?? 0} rows, ${matchedFile.bytes} B).`;
    }

    counts[verdict] += 1;
    items.push({
      id: target.id,
      outputFile: target.outputFile,
      endpointOrCommand: target.endpointOrCommand,
      category: target.category,
      inActiveScope: target.inActiveScope,
      permissionTier: target.permissionTier,
      requiredPermissions: target.requiredPermissions,
      permissionNote: target.permissionNote,
      verdict,
      discrepancyClass,
      matchLayer,
      matchedFile,
      manifestRecord: target.manifestRec,
      errorLogSnippets: errMatch.snippets,
      formatCheck,
      evidenceSummary,
      isEdgeCaseSample: target.isEdgeCaseSample,
    });
  }

  const extraFiles = bundle.rawFiles.filter((f) => {
    if (usedRawIds.has(f.id)) return false;
    const fLower = f.fileName.toLowerCase();
    if (helperFileNames.has(fLower)) return false;
    return true;
  });

  return {
    mode,
    items,
    extraFiles,
    counts,
    totalExpected: items.length,
    hasManifest: Boolean(bundle.manifest),
    hasErrorLog: bundle.errorLogs.length > 0,
  };
}

export function getValidationTabBadge(
  result: ReconciliationResult | null,
): { label: string; tone: 'emerald' | 'amber' | 'red' } | null {
  if (!result || result.totalExpected === 0) return null;
  const hardFailures =
    result.counts.fail_rbac +
    result.counts.fail_execution +
    result.counts.fail_not_attempted +
    result.counts.fail_corrupted;
  const warnings = result.counts.warn_unsupported;
  if (hardFailures > 0) {
    return {
      label: `${hardFailures} Issue${hardFailures === 1 ? '' : 's'}`,
      tone: 'red',
    };
  }
  if (warnings > 0) {
    return {
      label: `${warnings} Warning${warnings === 1 ? '' : 's'}`,
      tone: 'amber',
    };
  }
  return { label: 'All Pass', tone: 'emerald' };
}
