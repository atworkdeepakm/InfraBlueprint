import JSZip from 'jszip';
import type { ResolvedBlueprintView, SelectionState, SyntheticFile } from '../../types/blueprint';
import type { CollectionManifest, ManifestItemRecord } from '../../types/manifest';
import { buildSyntheticManifest } from '../manifestBuilder';

export type IngestedFileExt = 'json' | 'csv' | 'txt' | 'log' | 'other';

export interface IngestedRawFile {
  id: string;
  fileName: string;
  normalizedName: string;
  relativePath: string;
  extension: IngestedFileExt;
  bytes: number;
  text: string;
  lineCount: number;
}

export interface IngestedBundle {
  sourceLabel: string;
  loadedAtUtc: string;
  sourceDeviceId: string;
  isSyntheticTest: boolean;
  manifest: CollectionManifest | null;
  manifestFileName: string | null;
  manifestParseError?: string;
  errorLogs: IngestedRawFile[];
  rawFiles: IngestedRawFile[];
  allFileCount: number;
}

function utf8Bytes(text: string): number {
  if (!text) return 0;
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

function countLines(text: string): number {
  if (!text) return 0;
  return text.split(/\r\n|\r|\n/).length;
}

function detectExtension(fileName: string): IngestedFileExt {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.endsWith('.txt')) return 'txt';
  if (lower.endsWith('.log')) return 'log';
  return 'other';
}

export function extractBasename(pathOrName: string): string {
  const parts = pathOrName.replace(/\\/g, '/').split('/');
  return (parts[parts.length - 1] ?? pathOrName).trim();
}

export function normalizeArchiveFileName(fileName: string): string {
  return extractBasename(fileName)
    .toLowerCase()
    .replace(/^\d{8}(?:[_-]\d{4,6})?[_-]+/, '')
    .replace(/^\d{4}-\d{2}-\d{2}(?:[T_-]\d{2,6}Z?)?[_-]+/i, '');
}

export function isErrorLogFileName(fileName: string): boolean {
  const lower = extractBasename(fileName).toLowerCase();
  return (
    lower === 'errors.log' ||
    lower === 'stderr.log' ||
    lower === 'datacollection-log.txt' ||
    /^.*_error(?:s)?\.log$/.test(lower) ||
    /^.*_error(?:s)?\.txt$/.test(lower)
  );
}

function tryParseManifestJson(text: string): {
  manifest: CollectionManifest | null;
  error?: string;
} {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as Record<string, unknown>).schemaVersion === '1.0.0' &&
      Array.isArray((parsed as Record<string, unknown>).files)
    ) {
      return { manifest: parsed as CollectionManifest };
    }
    return {
      manifest: null,
      error: 'JSON does not match InfraBlueprint CollectionManifest schemaVersion 1.0.0.',
    };
  } catch (err) {
    return {
      manifest: null,
      error: err instanceof Error ? err.message : 'Invalid JSON in manifest file.',
    };
  }
}

interface RawEntry {
  relativePath: string;
  text: string;
  bytes?: number;
}

function classifyEntries(
  entries: RawEntry[],
  sourceLabel: string,
  sourceDeviceId: string,
  isSyntheticTest: boolean,
): IngestedBundle {
  let manifest: CollectionManifest | null = null;
  let manifestFileName: string | null = null;
  let manifestParseError: string | undefined;
  const errorLogs: IngestedRawFile[] = [];
  const rawFiles: IngestedRawFile[] = [];

  entries.forEach((entry, index) => {
    const baseName = extractBasename(entry.relativePath);
    if (!baseName) return;
    const lowerBase = baseName.toLowerCase();
    const bytes = entry.bytes ?? utf8Bytes(entry.text);
    const ext = detectExtension(baseName);

    if (lowerBase === 'collection_manifest.json' || lowerBase === 'summary.json') {
      const parsed = tryParseManifestJson(entry.text);
      if (parsed.manifest) {
        manifest = parsed.manifest;
        manifestFileName = entry.relativePath;
        manifestParseError = undefined;
        return;
      }
      if (lowerBase === 'collection_manifest.json') {
        manifestFileName = entry.relativePath;
        manifestParseError = parsed.error;
        return;
      }
      // If summary.json is not a manifest, keep treating it as a regular payload file
    }

    const record: IngestedRawFile = {
      id: `ingested-${index}-${lowerBase}`,
      fileName: baseName,
      normalizedName: normalizeArchiveFileName(baseName),
      relativePath: entry.relativePath,
      extension: ext,
      bytes,
      text: entry.text,
      lineCount: countLines(entry.text),
    };

    if (isErrorLogFileName(baseName)) {
      errorLogs.push(record);
    } else {
      rawFiles.push(record);
    }
  });

  return {
    sourceLabel,
    loadedAtUtc: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    sourceDeviceId,
    isSyntheticTest,
    manifest,
    manifestFileName,
    manifestParseError,
    errorLogs,
    rawFiles,
    allFileCount: rawFiles.length + errorLogs.length + (manifest ? 1 : 0),
  };
}

/**
 * Parses dropped or selected files (either a .zip archive or loose .json/.csv/.txt/.log files)
 * strictly in browser memory using ArrayBuffer + JSZip. Zero network activity.
 */
export async function ingestDroppedFiles(
  files: File[],
  sourceDeviceId: string,
): Promise<IngestedBundle> {
  if (files.length === 0) {
    throw new Error('No files were provided to ingest.');
  }

  const entries: RawEntry[] = [];
  const zipFile = files.find((f) => f.name.toLowerCase().endsWith('.zip'));

  if (zipFile && files.length === 1) {
    const buffer = await zipFile.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);
    const sortedPaths = Object.keys(zip.files).sort((a, b) => a.localeCompare(b));

    for (const relPath of sortedPaths) {
      const zipObj = zip.files[relPath];
      if (!zipObj || zipObj.dir) continue;
      if (relPath.startsWith('__MACOSX/') || extractBasename(relPath) === '.DS_Store') {
        continue;
      }
      const text = await zipObj.async('string');
      entries.push({
        relativePath: relPath,
        text,
        bytes: utf8Bytes(text),
      });
    }

    return classifyEntries(entries, zipFile.name, sourceDeviceId, false);
  }

  for (const file of files) {
    if (file.name.toLowerCase().endsWith('.zip')) {
      const buffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(buffer);
      for (const relPath of Object.keys(zip.files).sort((a, b) => a.localeCompare(b))) {
        const zipObj = zip.files[relPath];
        if (!zipObj || zipObj.dir) continue;
        if (relPath.startsWith('__MACOSX/') || extractBasename(relPath) === '.DS_Store') {
          continue;
        }
        const text = await zipObj.async('string');
        entries.push({
          relativePath: `${file.name}/${relPath}`,
          text,
          bytes: utf8Bytes(text),
        });
      }
      continue;
    }

    const text = await file.text();
    const rel =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    entries.push({
      relativePath: rel,
      text,
      bytes: file.size || utf8Bytes(text),
    });
  }

  const sourceLabel =
    files.length === 1 ? files[0].name : `${files.length} local files`;
  return classifyEntries(entries, sourceLabel, sourceDeviceId, false);
}

/**
 * Generates an in-memory closed-loop validation bundle from the active blueprint's
 * synthetic raw samples, CollectionManifest v1.0.0, and redacted errors.log.
 */
export function buildInMemoryTestBundle(
  view: ResolvedBlueprintView,
  selection: SelectionState,
  activeScopeLabel?: string,
): IngestedBundle {
  const manifest = buildSyntheticManifest(view, selection, activeScopeLabel);
  const includedFiles: SyntheticFile[] = [...view.syntheticFiles];
  const seenFileNames = new Set(includedFiles.map((f) => f.fileName));

  // Ensure a valid-empty sample exists for closed-loop Phase 3 verification
  const hasEmptyInManifest = manifest.files.some((r) => r.status === 'empty_ok');
  if (!hasEmptyInManifest) {
    const bpEmptySample = view.blueprint.syntheticFiles.find(
      (f) => f.method === view.methodMeta.id && /empty/i.test(f.fileName),
    );
    const emptySample: SyntheticFile = bpEmptySample ?? {
      id: '__synthetic_empty_sample__',
      fileName: 'empty_items_normal.json',
      method: view.methodMeta.id,
      minUseCase: selection.useCase,
      format: 'json',
      sourceCommandOrPath: 'GET /api/empty_sample (valid zero-item collection)',
      description: 'Valid empty JSON array sample returned when optional feature is unconfigured.',
      schemaHighlights: ['items: []', 'count: 0'],
      content: JSON.stringify(
        {
          count: 0,
          items: [],
          note: 'Valid empty response (HTTP 200 / exit 0) — zero rows configured.',
        },
        null,
        2,
      ),
    };
    if (!seenFileNames.has(emptySample.fileName)) {
      includedFiles.push(emptySample);
      seenFileNames.add(emptySample.fileName);
    }
    const emptyRec: ManifestItemRecord = {
      id: emptySample.id,
      outputFile: emptySample.fileName,
      endpointOrCommand: emptySample.sourceCommandOrPath,
      category: 'extended_config',
      permissionTier: 'least_readonly',
      status: 'empty_ok',
      httpStatusOrExitCode: 200,
      bytes: utf8Bytes(emptySample.content),
      allowEmpty: true,
    };
    manifest.files.push(emptyRec);
    manifest.totals.emptyOk += 1;
    manifest.totals.expected += 1;
  }

  // Ensure a 403 RBAC edge-case sample exists for closed-loop RBAC blocker verification
  const has403InManifest = manifest.files.some((r) => r.status === 'access_denied');
  if (!has403InManifest) {
    const bp403Sample = view.blueprint.syntheticFiles.find(
      (f) => f.method === view.methodMeta.id && /403/i.test(f.fileName),
    );
    const sample403: SyntheticFile = bp403Sample ?? {
      id: '__synthetic_403_rbac_sample__',
      fileName: 'error_403_elevated_role.json',
      method: view.methodMeta.id,
      minUseCase: selection.useCase,
      format: 'json',
      sourceCommandOrPath: 'GET /api/elevated_security_audit (simulated RBAC 403)',
      description: 'Simulated HTTP 403 RBAC blocker when least-privilege credentials call Tier 2/3 endpoint.',
      schemaHighlights: ['status: 403', 'error: Forbidden'],
      content: JSON.stringify(
        {
          status: 403,
          error: 'Forbidden: elevated read-only or security auditor role required for this endpoint.',
        },
        null,
        2,
      ),
    };
    if (!seenFileNames.has(sample403.fileName)) {
      includedFiles.push(sample403);
      seenFileNames.add(sample403.fileName);
    }
    const rbacRec: ManifestItemRecord = {
      id: sample403.id,
      outputFile: sample403.fileName,
      endpointOrCommand: sample403.sourceCommandOrPath,
      category: 'security_audit',
      permissionTier: 'multi_readonly',
      status: 'access_denied',
      httpStatusOrExitCode: 403,
      bytes: utf8Bytes(sample403.content),
      error: 'HTTP 403 Forbidden — elevated read-only RBAC role required (redacted)',
    };
    manifest.files.push(rbacRec);
    manifest.totals.accessDenied += 1;
    manifest.totals.expected += 1;
  }

  const errorLines: string[] = [
    `# InfraBlueprint Redacted Collection Log (${manifest.collectedAtUtc})`,
    `# Device: ${manifest.deviceName} | Method: ${manifest.collectionMethod} | Purpose: ${manifest.activePurpose}`,
  ];
  for (const rec of manifest.files) {
    if (rec.status === 'access_denied') {
      errorLines.push(
        `[${manifest.collectedAtUtc}] WARN access_denied file=${rec.outputFile} code=${rec.httpStatusOrExitCode} target="${rec.endpointOrCommand}" msg="${rec.error ?? 'HTTP 403 Forbidden / Permission denied'}"`,
      );
    } else if (rec.status === 'unsupported') {
      errorLines.push(
        `[${manifest.collectedAtUtc}] INFO unsupported file=${rec.outputFile} code=${rec.httpStatusOrExitCode} target="${rec.endpointOrCommand}" msg="${rec.error ?? 'Not supported on active version/edition'}"`,
      );
    } else if (rec.status === 'error') {
      errorLines.push(
        `[${manifest.collectedAtUtc}] ERROR failed file=${rec.outputFile} code=${rec.httpStatusOrExitCode} target="${rec.endpointOrCommand}" msg="${rec.error ?? 'Collection error'}"`,
      );
    }
  }
  const errorLogText = errorLines.join('\n') + '\n';

  const entries: RawEntry[] = [
    {
      relativePath: 'collection_manifest.json',
      text: JSON.stringify(manifest, null, 2),
    },
    {
      relativePath: 'errors.log',
      text: errorLogText,
    },
    ...includedFiles
      .filter((sf) => sf.fileName !== 'collection_manifest.json')
      .map((sf) => ({
        relativePath: sf.fileName,
        text: sf.content,
        bytes: utf8Bytes(sf.content),
      })),
  ];

  return classifyEntries(
    entries,
    `Synthetic Test Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
    view.blueprint.id,
    true,
  );
}
