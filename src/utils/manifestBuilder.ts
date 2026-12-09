import type {
  ResolvedBlueprintView,
  SelectionState,
  SyntheticFile,
} from '../types/blueprint';
import type {
  CollectionManifest,
  ManifestItemRecord,
  ManifestItemStatus,
} from '../types/manifest';
import { METHOD_INFO } from './methodMeta';
import { getBaselineMethodRole, normalizeCommandScopeMeta } from './scopePermissionEngine';

function utf8ByteLength(text: string): number {
  if (!text) return 0;
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

function isEmptyPayloadFile(file: SyntheticFile | undefined): boolean {
  if (!file) return false;
  if (/empty/i.test(file.fileName)) return true;
  if (file.format !== 'json' || !file.content.trim()) return false;
  try {
    const parsed = JSON.parse(file.content) as unknown;
    if (Array.isArray(parsed)) return parsed.length === 0;
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if ('result' in obj && obj.result === null) return true;
      if (Array.isArray(obj.items) && obj.items.length === 0) return true;
      if (Array.isArray(obj.data) && obj.data.length === 0) return true;
      if (Array.isArray(obj.value) && obj.value.length === 0) return true;
      if (typeof obj.count === 'number' && obj.count === 0) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function resolveCollectedAtUtc(view: ResolvedBlueprintView): string {
  const dateFile = view.syntheticFiles.find(
    (f) => f.fileName === 'collection-date.json',
  );
  if (dateFile && dateFile.content.trim()) {
    try {
      const parsed = JSON.parse(dateFile.content) as Record<string, unknown>;
      const candidate =
        parsed.collection_date_utc ?? parsed.collectionDate ?? parsed.timestamp;
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim();
      }
    } catch {
      // Fall back to formatted UTC timestamp
    }
  }
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function buildSyntheticManifest(
  view: ResolvedBlueprintView,
  selection: SelectionState,
  activePurposeLabel?: string,
): CollectionManifest {
  const baselineRole = getBaselineMethodRole(view.blueprint, view.methodMeta.id);
  const isRest =
    (METHOD_INFO[view.methodMeta.id] ?? METHOD_INFO[selection.method])?.isRestEndpoint ??
    false;
  const syntheticByFile = new Map<string, SyntheticFile>();
  for (const sf of view.syntheticFiles) {
    if (!syntheticByFile.has(sf.fileName)) {
      syntheticByFile.set(sf.fileName, sf);
    }
  }

  const records: ManifestItemRecord[] = [];
  const recordedFileNames = new Set<string>();

  for (const cmd of view.allMethodDataCommands) {
    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    const isSelected = view.selectedEndpointIds.has(cmd.id);
    const endpointOrCommand = cmd.httpMethod
      ? `${cmd.httpMethod} ${cmd.effectiveCommandOrPath}`
      : cmd.effectiveCommandOrPath;
    recordedFileNames.add(cmd.targetFileName);

    if (!isSelected) {
      records.push({
        id: cmd.id,
        outputFile: cmd.targetFileName,
        endpointOrCommand,
        category: meta.category,
        permissionTier: meta.permissionTier,
        status: 'skipped',
        httpStatusOrExitCode: 0,
        bytes: 0,
      });
      continue;
    }

    if (cmd.effectiveStatus === 'unavailable') {
      records.push({
        id: cmd.id,
        outputFile: cmd.targetFileName,
        endpointOrCommand,
        category: meta.category,
        permissionTier: meta.permissionTier,
        status: 'unsupported',
        httpStatusOrExitCode: isRest ? 404 : 1,
        bytes: 0,
        error: cmd.versionNote ?? `Not supported on ${view.version.shortLabel}`,
      });
      continue;
    }

    const sf = syntheticByFile.get(cmd.targetFileName);
    const bytes = utf8ByteLength(sf?.content ?? '');
    const emptySample = isEmptyPayloadFile(sf);

    const status: ManifestItemStatus = emptySample ? 'empty_ok' : 'ok';
    records.push({
      id: cmd.id,
      outputFile: cmd.targetFileName,
      endpointOrCommand,
      category: meta.category,
      permissionTier: meta.permissionTier,
      status,
      httpStatusOrExitCode: isRest ? 200 : 0,
      bytes,
      ...(emptySample ? { allowEmpty: true } : {}),
    });
  }

  for (const sf of view.syntheticFiles) {
    if (recordedFileNames.has(sf.fileName)) continue;
    if (!/403/i.test(sf.fileName)) continue;
    recordedFileNames.add(sf.fileName);
    records.push({
      id: sf.id,
      outputFile: sf.fileName,
      endpointOrCommand: sf.sourceCommandOrPath,
      category: 'security_audit',
      permissionTier: view.activePermissions.highestTier,
      status: 'access_denied',
      httpStatusOrExitCode: 403,
      bytes: utf8ByteLength(sf.content),
      error: 'HTTP 403 Forbidden — elevated or auditor RBAC role required (redacted)',
    });
  }

  let ok = 0;
  let emptyOk = 0;
  let accessDenied = 0;
  let unsupported = 0;
  let error = 0;
  let skipped = 0;
  for (const rec of records) {
    if (rec.status === 'ok') ok += 1;
    else if (rec.status === 'empty_ok') emptyOk += 1;
    else if (rec.status === 'access_denied') accessDenied += 1;
    else if (rec.status === 'unsupported') unsupported += 1;
    else if (rec.status === 'error') error += 1;
    else if (rec.status === 'skipped') skipped += 1;
  }

  return {
    schemaVersion: '1.0.0',
    generatedBy: 'InfraBlueprint',
    collectedAtUtc: resolveCollectedAtUtc(view),
    deviceId: view.blueprint.id,
    deviceName: `${view.blueprint.brand} ${view.blueprint.deviceFamily}`,
    modelTier: view.tier.shortName ?? view.tier.name,
    osVersion: view.version.shortLabel,
    collectionMethod: view.methodMeta.id,
    activePurpose: activePurposeLabel ?? 'Least-Privilege Core',
    activePermissionTier: view.activePermissions.highestTier,
    requiredPermissions: view.activePermissions.activeRoles.map((r) => r.roleOrScope),
    totals: {
      expected: records.length,
      ok,
      emptyOk,
      accessDenied,
      unsupported,
      error,
      skipped,
    },
    files: records,
    errorLogFile: 'errors.log',
  };
}

export function buildSyntheticManifestFile(
  view: ResolvedBlueprintView,
  selection: SelectionState,
  activePurposeLabel?: string,
): SyntheticFile {
  const manifest = buildSyntheticManifest(view, selection, activePurposeLabel);
  return {
    id: '__collection_manifest__',
    fileName: 'collection_manifest.json',
    method: view.methodMeta.id,
    minUseCase: selection.useCase,
    format: 'json',
    sourceCommandOrPath: 'InfraBlueprint Evidence Contract v1.0.0',
    description:
      'Standardized collector telemetry & RBAC evidence manifest consumed by Phase 3 Validate.',
    schemaHighlights: [
      `schemaVersion: "${manifest.schemaVersion}"`,
      `totals.ok: ${manifest.totals.ok} | emptyOk: ${manifest.totals.emptyOk} | skipped: ${manifest.totals.skipped}`,
      `tier: ${manifest.activePermissionTier}`,
    ],
    content: JSON.stringify(manifest, null, 2),
  };
}
