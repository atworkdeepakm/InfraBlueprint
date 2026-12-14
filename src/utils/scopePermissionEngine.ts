import type {
  ActivePermissionRole,
  ActivePermissionSummary,
  ApiCategory,
  CollectionCommand,
  CollectionMethodId,
  CollectionPurpose,
  DeviceBlueprint,
  PermissionDefinition,
  PermissionTier,
  ReportHeaderRow,
  ReportTabSpec,
  ScopeSelectionState,
} from '../types/blueprint';

export const API_CATEGORY_META: Record<
  ApiCategory,
  { label: string; order: number; description: string }
> = {
  core_identity: {
    label: 'Core & Identity',
    order: 1,
    description: 'System identity, cluster metadata, version, and baseline discovery',
  },
  capacity_storage: {
    label: 'Capacity & Storage',
    order: 2,
    description: 'Pools, volumes, repositories, drives, and storage capacity telemetry',
  },
  workloads_compute: {
    label: 'Workloads & Compute',
    order: 3,
    description: 'Hosts, VMs, clients, LUNs, and compute inventory',
  },
  network_connectivity: {
    label: 'Network & Connectivity',
    order: 4,
    description: 'Interfaces, ports, fabrics, zones, and SAN/LAN paths',
  },
  protection_backup: {
    label: 'Protection & Backup',
    order: 5,
    description: 'Policies, workflows, snapshots, replication, and restore points',
  },
  operations_jobs: {
    label: 'Operations, Jobs & Alerts',
    order: 6,
    description: 'Jobs, sessions, save sets, events, and active alerts',
  },
  security_audit: {
    label: 'Security, RBAC & Audit',
    order: 7,
    description: 'User groups, audit logs, security compliance, and malware checks',
  },
  extended_config: {
    label: 'Extended Config & Licensing',
    order: 8,
    description: 'Optional governance, multi-tenant zones, lockboxes, and licensing',
  },
};

export const API_CATEGORY_ORDER: readonly ApiCategory[] = [
  'core_identity',
  'capacity_storage',
  'workloads_compute',
  'network_connectivity',
  'protection_backup',
  'operations_jobs',
  'security_audit',
  'extended_config',
] as const;

export const COLLECTION_PURPOSE_META: Record<
  CollectionPurpose,
  { label: string; shortLabel: string; description: string }
> = {
  least_core: {
    label: 'Least-Privilege Core',
    shortLabel: 'Least-Privilege Core',
    description: 'Default baseline Tier 1 read-only endpoints only',
  },
  infra_inventory: {
    label: 'Infra Inventory',
    shortLabel: 'Infra Inventory',
    description: 'Core assets, hardware, storage topology, and configuration baseline',
  },
  migration_sizing: {
    label: 'Migration Sizing',
    shortLabel: 'Migration Sizing',
    description: 'Workloads, clients, policies, paths, and cutover dependencies',
  },
  capacity_finops: {
    label: 'Capacity & FinOps',
    shortLabel: 'Capacity & FinOps',
    description: 'Storage capacity, pools, volumes, utilization, and licensing',
  },
  security_audit: {
    label: 'Security & Audit',
    shortLabel: 'Security & Audit',
    description: 'RBAC, audit logs, security posture, and governance endpoints',
  },
  health_sla: {
    label: 'Health & SLA',
    shortLabel: 'Health & SLA',
    description: 'Jobs, sessions, alerts, and operational SLA telemetry',
  },
  all_readonly: {
    label: 'Select All Read-Only',
    shortLabel: 'All Read-Only',
    description: '100% of safe read-only endpoints/commands and extended fields',
  },
};

export const COLLECTION_PURPOSE_ORDER: readonly CollectionPurpose[] = [
  'least_core',
  'infra_inventory',
  'migration_sizing',
  'capacity_finops',
  'security_audit',
  'health_sla',
  'all_readonly',
] as const;

export const PERMISSION_TIER_META: Record<
  PermissionTier,
  {
    rank: number;
    bannerLabel: string;
    shortBadge: string;
    description: string;
  }
> = {
  least_readonly: {
    rank: 1,
    bannerLabel: 'Least-Privilege Read-Only',
    shortBadge: 'Least RO',
    description: 'Single baseline least-privilege read-only role',
  },
  multi_readonly: {
    rank: 2,
    bannerLabel: 'Multiple Read-Only Roles',
    shortBadge: 'Multi-RO',
    description: 'Still 100% read-only; requires additional read-only role(s) or scope(s)',
  },
  elevated_optional: {
    rank: 3,
    bannerLabel: 'Additional Permissions May Be Required',
    shortBadge: 'Elevated',
    description: 'Additional or elevated permissions may be required; may return HTTP 403 on standard RO',
  },
};

export interface NormalizedCommandScopeMeta {
  category: ApiCategory;
  purposes: CollectionPurpose[];
  permissionTier: PermissionTier;
  requiredPermissions: string[];
  permissionNote?: string;
  isExtended: boolean;
  unlocksSheets: string[];
}

export function getBaselineMethodRole(
  blueprint: DeviceBlueprint,
  methodId: CollectionMethodId,
): string {
  const overrideRole = blueprint.methodRequirements?.[methodId]?.roleValue;
  if (overrideRole) return overrideRole;
  const prereqRole = blueprint.prerequisiteSummary?.roleValue;
  if (prereqRole) return prereqRole;
  const authRole = blueprint.authMethods.find((a) => a.method === methodId)?.roleRequired;
  return authRole || 'Read-Only';
}

export function normalizeCommandScopeMeta(
  cmd: CollectionCommand,
  baselineRole: string,
): NormalizedCommandScopeMeta {
  return {
    category: cmd.category ?? 'core_identity',
    purposes:
      cmd.purposes && cmd.purposes.length > 0
        ? cmd.purposes
        : ['least_core', 'infra_inventory', 'all_readonly'],
    permissionTier: cmd.permissionTier ?? 'least_readonly',
    requiredPermissions:
      cmd.requiredPermissions && cmd.requiredPermissions.length > 0
        ? cmd.requiredPermissions
        : [baselineRole],
    permissionNote: cmd.permissionNote,
    isExtended: Boolean(cmd.isExtended),
    unlocksSheets:
      cmd.unlocksSheets && cmd.unlocksSheets.length > 0 ? cmd.unlocksSheets : cmd.feedsTabs,
  };
}

export function getMethodDataCommands(
  blueprint: DeviceBlueprint,
  methodId: CollectionMethodId,
): CollectionCommand[] {
  return blueprint.commands.filter((c) => c.method === methodId && c.kind === 'data');
}

function getExternalDbOnlySheets(blueprint: DeviceBlueprint): Set<string> {
  const result = new Set<string>();
  for (const tab of blueprint.reportTabs) {
    const rows = blueprint.reportHeaders.filter((h) => h.reportName === tab.reportName);
    if (rows.length > 0 && rows.every((r) => r.sourceType === 'external_db')) {
      result.add(tab.reportName);
    }
  }
  return result;
}

export function getCoreAnchorEndpointIds(
  blueprint: DeviceBlueprint,
  methodId: CollectionMethodId,
): Set<string> {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);
  const anchors = new Set<string>();

  for (const cmd of dataCmds) {
    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    if (
      meta.category === 'core_identity' &&
      !meta.isExtended &&
      meta.permissionTier === 'least_readonly'
    ) {
      anchors.add(cmd.id);
    }
  }

  if (anchors.size === 0 && dataCmds.length > 0) {
    anchors.add(dataCmds[0].id);
  }
  return anchors;
}

export function computeSheetsFromSelectedEndpoints(
  blueprint: DeviceBlueprint,
  methodId: CollectionMethodId,
  selectedEndpointIds: Set<string>,
): Set<string> {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);
  const sheets = new Set<string>(getExternalDbOnlySheets(blueprint));

  for (const cmd of dataCmds) {
    if (!selectedEndpointIds.has(cmd.id)) continue;
    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    for (const s of meta.unlocksSheets) {
      sheets.add(s);
    }
  }
  return sheets;
}

function isExtendedOnlySheet(blueprint: DeviceBlueprint, sheetName: string): boolean {
  const rows = blueprint.reportHeaders.filter((h) => h.reportName === sheetName);
  return rows.length > 0 && rows.every((h) => Boolean(h.isExtendedField));
}

export function computeDefaultHeaderIdsForSheets(
  blueprint: DeviceBlueprint,
  sheetNames: Set<string>,
  includeExtendedFields: boolean,
): Set<string> {
  const ids = new Set<string>();
  for (const h of blueprint.reportHeaders) {
    if (!sheetNames.has(h.reportName)) continue;
    if (h.isExtendedField && !includeExtendedFields && !isExtendedOnlySheet(blueprint, h.reportName)) {
      continue;
    }
    ids.add(h.id);
  }
  return ids;
}

export function buildInitialScopeState(
  blueprint: DeviceBlueprint,
  _versionId: string,
  methodId: CollectionMethodId,
): ScopeSelectionState {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);

  const selectedEndpointIds = new Set<string>();
  for (const cmd of dataCmds) {
    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    if (!meta.isExtended && meta.permissionTier === 'least_readonly') {
      selectedEndpointIds.add(cmd.id);
    }
  }
  // Fallback if a blueprint has only extended/non-Tier-1 commands on this method
  if (selectedEndpointIds.size === 0) {
    for (const cmd of dataCmds) selectedEndpointIds.add(cmd.id);
  }

  const selectedSheetNames = computeSheetsFromSelectedEndpoints(
    blueprint,
    methodId,
    selectedEndpointIds,
  );
  const selectedHeaderIds = computeDefaultHeaderIdsForSheets(
    blueprint,
    selectedSheetNames,
    false,
  );

  return {
    activePurpose: 'least_core',
    selectedEndpointIds,
    selectedSheetNames,
    selectedHeaderIds,
    includeExtendedFields: false,
  };
}

export function applyPurposePreset(
  blueprint: DeviceBlueprint,
  _versionId: string,
  methodId: CollectionMethodId,
  purpose: CollectionPurpose,
): ScopeSelectionState {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);
  const selectedEndpointIds = new Set<string>();

  if (purpose === 'all_readonly') {
    for (const cmd of dataCmds) {
      selectedEndpointIds.add(cmd.id);
    }
  } else {
    // Always preserve core identity anchor endpoints so parent join keys remain valid
    const anchors = getCoreAnchorEndpointIds(blueprint, methodId);
    for (const id of anchors) selectedEndpointIds.add(id);

    for (const cmd of dataCmds) {
      const meta = normalizeCommandScopeMeta(cmd, baselineRole);
      if (purpose === 'least_core') {
        if (!meta.isExtended && meta.permissionTier === 'least_readonly') {
          selectedEndpointIds.add(cmd.id);
        }
      } else if (meta.purposes.includes(purpose)) {
        selectedEndpointIds.add(cmd.id);
      }
    }
  }

  const includeExtendedFields = purpose === 'all_readonly' || purpose === 'security_audit';
  const selectedSheetNames = computeSheetsFromSelectedEndpoints(
    blueprint,
    methodId,
    selectedEndpointIds,
  );
  const selectedHeaderIds = computeDefaultHeaderIdsForSheets(
    blueprint,
    selectedSheetNames,
    includeExtendedFields,
  );

  return {
    activePurpose: purpose,
    selectedEndpointIds,
    selectedSheetNames,
    selectedHeaderIds,
    includeExtendedFields,
  };
}

export function setEndpointsInScope(
  state: ScopeSelectionState,
  blueprint: DeviceBlueprint,
  _versionId: string,
  methodId: CollectionMethodId,
  endpointIds: string[],
  checked: boolean,
): ScopeSelectionState {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);
  const cmdById = new Map(dataCmds.map((c) => [c.id, c]));

  const nextEndpoints = new Set(state.selectedEndpointIds);
  for (const id of endpointIds) {
    if (!cmdById.has(id)) continue;
    if (checked) nextEndpoints.add(id);
    else nextEndpoints.delete(id);
  }

  // Recompute which sheets have at least 1 active backing endpoint
  const sheetsWithActiveEndpoints = computeSheetsFromSelectedEndpoints(
    blueprint,
    methodId,
    nextEndpoints,
  );

  const nextSheets = new Set(state.selectedSheetNames);
  const nextHeaders = new Set(state.selectedHeaderIds);

  // Auto-enable newly unlocked sheets
  for (const sheet of sheetsWithActiveEndpoints) {
    if (!nextSheets.has(sheet)) {
      nextSheets.add(sheet);
      const allowExtForSheet = state.includeExtendedFields || isExtendedOnlySheet(blueprint, sheet);
      for (const h of blueprint.reportHeaders) {
        if (h.reportName === sheet && (!h.isExtendedField || allowExtForSheet)) {
          nextHeaders.add(h.id);
        }
      }
    }
  }

  // Auto-disable sheets that now have zero active backing endpoints
  const externalOnly = getExternalDbOnlySheets(blueprint);
  for (const sheet of Array.from(nextSheets)) {
    if (externalOnly.has(sheet)) continue;
    // Check if any command on this method feeds this sheet
    const hasAnyMethodBacking = dataCmds.some((c) =>
      normalizeCommandScopeMeta(c, baselineRole).unlocksSheets.includes(sheet),
    );
    if (hasAnyMethodBacking && !sheetsWithActiveEndpoints.has(sheet)) {
      nextSheets.delete(sheet);
    }
  }

  return {
    ...state,
    activePurpose: 'custom',
    selectedEndpointIds: nextEndpoints,
    selectedSheetNames: nextSheets,
    selectedHeaderIds: nextHeaders,
  };
}

export function toggleEndpointInScope(
  state: ScopeSelectionState,
  blueprint: DeviceBlueprint,
  versionId: string,
  methodId: CollectionMethodId,
  endpointId: string,
): ScopeSelectionState {
  const isCurrentlyChecked = state.selectedEndpointIds.has(endpointId);
  return setEndpointsInScope(
    state,
    blueprint,
    versionId,
    methodId,
    [endpointId],
    !isCurrentlyChecked,
  );
}

export function toggleSheetInScope(
  state: ScopeSelectionState,
  blueprint: DeviceBlueprint,
  _versionId: string,
  methodId: CollectionMethodId,
  sheetName: string,
  forceChecked?: boolean,
): ScopeSelectionState {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);

  const nextSheets = new Set(state.selectedSheetNames);
  const nextEndpoints = new Set(state.selectedEndpointIds);
  const nextHeaders = new Set(state.selectedHeaderIds);

  const willEnable =
    forceChecked !== undefined ? forceChecked : !nextSheets.has(sheetName);

  if (willEnable) {
    nextSheets.add(sheetName);
    const allowExtForSheet = state.includeExtendedFields || isExtendedOnlySheet(blueprint, sheetName);
    for (const h of blueprint.reportHeaders) {
      if (h.reportName === sheetName && (!h.isExtendedField || allowExtForSheet)) {
        nextHeaders.add(h.id);
      }
    }

    // Enable backing endpoints for this sheet (prefer Tier 1 non-extended; if none, enable all backing)
    const backing = dataCmds.filter((c) =>
      normalizeCommandScopeMeta(c, baselineRole).unlocksSheets.includes(sheetName),
    );
    const coreBacking = backing.filter((c) => {
      const m = normalizeCommandScopeMeta(c, baselineRole);
      return !m.isExtended && m.permissionTier === 'least_readonly';
    });
    const toEnable = coreBacking.length > 0 ? coreBacking : backing;
    for (const c of toEnable) {
      nextEndpoints.add(c.id);
    }
  } else {
    nextSheets.delete(sheetName);

    // Remove backing endpoints that ONLY feed disabled sheets, never dropping shared or standalone extended endpoints
    for (const cmd of dataCmds) {
      if (!nextEndpoints.has(cmd.id)) continue;
      const meta = normalizeCommandScopeMeta(cmd, baselineRole);
      if (!meta.unlocksSheets.includes(sheetName)) continue;
      if (meta.isExtended && meta.unlocksSheets.length === 0) continue;
      const feedsAnyRemainingActiveSheet = meta.unlocksSheets.some((s) => nextSheets.has(s));
      if (!feedsAnyRemainingActiveSheet) {
        nextEndpoints.delete(cmd.id);
      }
    }
  }

  return {
    ...state,
    activePurpose: 'custom',
    selectedEndpointIds: nextEndpoints,
    selectedSheetNames: nextSheets,
    selectedHeaderIds: nextHeaders,
  };
}

export function toggleHeaderInScope(
  state: ScopeSelectionState,
  headerId: string,
): ScopeSelectionState {
  const nextHeaders = new Set(state.selectedHeaderIds);
  if (nextHeaders.has(headerId)) nextHeaders.delete(headerId);
  else nextHeaders.add(headerId);
  return {
    ...state,
    selectedHeaderIds: nextHeaders,
  };
}

export function setSheetHeadersInScope(
  state: ScopeSelectionState,
  rowIds: string[],
  checked: boolean,
): ScopeSelectionState {
  const nextHeaders = new Set(state.selectedHeaderIds);
  for (const id of rowIds) {
    if (checked) nextHeaders.add(id);
    else nextHeaders.delete(id);
  }
  return {
    ...state,
    selectedHeaderIds: nextHeaders,
  };
}

export function setIncludeExtendedFieldsInScope(
  state: ScopeSelectionState,
  blueprint: DeviceBlueprint,
  includeExtendedFields: boolean,
): ScopeSelectionState {
  const nextHeaders = new Set(state.selectedHeaderIds);
  for (const h of blueprint.reportHeaders) {
    if (!h.isExtendedField) continue;
    if (includeExtendedFields && state.selectedSheetNames.has(h.reportName)) {
      nextHeaders.add(h.id);
    } else if (!includeExtendedFields) {
      nextHeaders.delete(h.id);
    }
  }
  return {
    ...state,
    includeExtendedFields,
    selectedHeaderIds: nextHeaders,
  };
}

export function calculateActivePermissions(
  blueprint: DeviceBlueprint,
  _versionId: string,
  methodId: CollectionMethodId,
  selectedEndpointIds: Set<string>,
): ActivePermissionSummary {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);
  const catalogByRole = new Map<string, PermissionDefinition>();
  for (const def of blueprint.permissionCatalog ?? []) {
    catalogByRole.set(def.roleOrScope, def);
  }

  let highestTier: PermissionTier = 'least_readonly';
  let triggeredEndpointsCount = 0;
  let selectedCount = 0;

  const roleMap = new Map<
    string,
    {
      roleOrScope: string;
      tier: PermissionTier;
      summary: string;
      setupSteps: string[];
      triggeredBy: Array<{ id: string; label: string; pathOrCommand: string }>;
    }
  >();

  const tierRank = (t: PermissionTier) => PERMISSION_TIER_META[t].rank;

  for (const cmd of dataCmds) {
    if (!selectedEndpointIds.has(cmd.id)) continue;
    selectedCount += 1;

    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    if (tierRank(meta.permissionTier) > tierRank(highestTier)) {
      highestTier = meta.permissionTier;
    }
    if (meta.permissionTier !== 'least_readonly') {
      triggeredEndpointsCount += 1;
    }

    for (const roleName of meta.requiredPermissions) {
      const catDef = catalogByRole.get(roleName);
      // Infer role tier from catalog if listed; otherwise, baseline roles stay Tier 1 while extra roles inherit endpoint tier
      const inferredTier: PermissionTier = catDef
        ? catDef.tier
        : roleName === baselineRole
          ? 'least_readonly'
          : meta.permissionTier;

      let existing = roleMap.get(roleName);
      if (!existing) {
        existing = {
          roleOrScope: roleName,
          tier: inferredTier,
          summary:
            catDef?.summary ??
            (inferredTier === 'least_readonly'
              ? 'Baseline least-privilege read-only role for core collection.'
              : meta.permissionNote ?? 'Additional role/scope required for selected extended endpoint(s).'),
          setupSteps: catDef?.setupSteps ? [...catDef.setupSteps] : [],
          triggeredBy: [],
        };
        roleMap.set(roleName, existing);
      } else if (tierRank(inferredTier) > tierRank(existing.tier)) {
        existing.tier = inferredTier;
      }

      if (!existing.triggeredBy.some((t) => t.id === cmd.id)) {
        existing.triggeredBy.push({
          id: cmd.id,
          label: cmd.targetFileName,
          pathOrCommand: cmd.commandOrPath,
        });
      }
    }
  }

  // If zero endpoints are selected, still display baseline Tier 1 role cleanly
  if (roleMap.size === 0) {
    const catDef = catalogByRole.get(baselineRole);
    roleMap.set(baselineRole, {
      roleOrScope: baselineRole,
      tier: 'least_readonly',
      summary: catDef?.summary ?? 'Baseline least-privilege read-only role.',
      setupSteps: catDef?.setupSteps ? [...catDef.setupSteps] : [],
      triggeredBy: [],
    });
  }

  const activeRoles: ActivePermissionRole[] = Array.from(roleMap.values()).sort((a, b) => {
    const diff = tierRank(a.tier) - tierRank(b.tier);
    if (diff !== 0) return diff;
    return a.roleOrScope.localeCompare(b.roleOrScope);
  });

  return {
    highestTier,
    activeRoles,
    triggeredEndpointsCount,
    selectedCount,
    totalCount: dataCmds.length,
  };
}

export function resetScopeToLeastPrivilege(
  state: ScopeSelectionState,
  blueprint: DeviceBlueprint,
  versionId: string,
  methodId: CollectionMethodId,
): ScopeSelectionState {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);

  const nextEndpoints = new Set<string>();
  for (const cmd of dataCmds) {
    if (!state.selectedEndpointIds.has(cmd.id)) continue;
    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    if (meta.permissionTier === 'least_readonly') {
      nextEndpoints.add(cmd.id);
    }
  }

  // If user had ONLY Tier 2/3 items checked, fall back cleanly to baseline least_core
  if (nextEndpoints.size === 0) {
    return buildInitialScopeState(blueprint, versionId, methodId);
  }

  const nextSheets = computeSheetsFromSelectedEndpoints(
    blueprint,
    methodId,
    nextEndpoints,
  );
  const nextHeaders = computeDefaultHeaderIdsForSheets(
    blueprint,
    nextSheets,
    state.includeExtendedFields,
  );

  // Check if nextEndpoints matches exact default least_core set
  const initial = buildInitialScopeState(blueprint, versionId, methodId);
  const matchesLeastCore =
    nextEndpoints.size === initial.selectedEndpointIds.size &&
    Array.from(nextEndpoints).every((id) => initial.selectedEndpointIds.has(id));

  return {
    activePurpose: matchesLeastCore ? 'least_core' : 'custom',
    selectedEndpointIds: nextEndpoints,
    selectedSheetNames: nextSheets,
    selectedHeaderIds: nextHeaders,
    includeExtendedFields: state.includeExtendedFields,
  };
}

export function isTabInBaseline(
  blueprint: DeviceBlueprint,
  tab: ReportTabSpec,
  methodId?: CollectionMethodId,
): boolean {
  if (tab.baselineMethods && methodId && !tab.baselineMethods.includes(methodId)) {
    return false;
  }
  const hasExplicitTabBaseline = blueprint.reportTabs.some(
    (t) => t.inBaseline !== undefined,
  );
  if (hasExplicitTabBaseline) {
    return Boolean(tab.inBaseline);
  }
  const rows = blueprint.reportHeaders.filter((h) => h.reportName === tab.reportName);
  if (rows.length === 0) return true;
  return rows.some((h) => !h.isExtendedField);
}

export function isHeaderInBaseline(
  blueprint: DeviceBlueprint,
  row: ReportHeaderRow,
): boolean {
  if (row.isExtendedField) return false;
  const hasExplicitRowBaseline = blueprint.reportHeaders.some(
    (h) => h.inBaseline !== undefined,
  );
  if (hasExplicitRowBaseline) {
    return Boolean(row.inBaseline);
  }
  return true;
}

export function getBaselineTabs(
  blueprint: DeviceBlueprint,
  methodId?: CollectionMethodId,
): ReportTabSpec[] {
  return blueprint.reportTabs
    .map((tab, originalIndex) => ({ tab, originalIndex }))
    .filter(({ tab }) => isTabInBaseline(blueprint, tab, methodId))
    .sort((a, b) => {
      const orderA = a.tab.baselineOrder ?? 9999;
      const orderB = b.tab.baselineOrder ?? 9999;
      if (orderA !== orderB) return orderA - orderB;
      return a.originalIndex - b.originalIndex;
    })
    .map(({ tab }) => tab);
}

export function syncScopeToBaseline(
  blueprint: DeviceBlueprint,
  _versionId: string,
  methodId: CollectionMethodId,
): ScopeSelectionState {
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);
  const baselineTabs = getBaselineTabs(blueprint, methodId);
  const baselineTabNames = new Set(baselineTabs.map((t) => t.reportName));

  const baselineHeaders = blueprint.reportHeaders.filter(
    (h) => baselineTabNames.has(h.reportName) && isHeaderInBaseline(blueprint, h),
  );

  const isCliMethod =
    methodId === 'ssh_cli' ||
    methodId === 'win_cli' ||
    methodId === 'bmc_cli' ||
    methodId === 'pstcli' ||
    methodId === 'uemcli' ||
    methodId === 'veeam_ps' ||
    methodId === 'vcenter_rest' ||
    methodId === 'exo_ps' ||
    methodId === 'ad_ldap' ||
    methodId === 'aws_cli' ||
    methodId === 'azure_cli' ||
    methodId === 'gcp_cli' ||
    methodId === 'mg_graph_ps' ||
    methodId === 'powershell_cli' ||
    methodId === 'sql_readonly' ||
    methodId === 'ipps_ps' ||
    methodId === 'sos_bundle';
  const isWebUiMethod = methodId === 'web_ui' || methodId === 'rvtools';

  const referencedFiles = new Set<string>();
  for (const h of baselineHeaders) {
    if (h.sourceType === 'external_db') continue;
    if (isCliMethod) {
      referencedFiles.add(h.cliFileName ?? h.fileName.replace(/\.json$/, '.csv'));
    } else if (isWebUiMethod) {
      referencedFiles.add(h.webUiFileName ?? h.fileName);
    } else if (h.fileName) {
      referencedFiles.add(h.fileName);
    }
  }

  const selectedEndpointIds = new Set<string>();
  for (const cmd of dataCmds) {
    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    if (meta.isExtended) continue;
    if (referencedFiles.has(cmd.targetFileName)) {
      selectedEndpointIds.add(cmd.id);
    } else if (
      (isCliMethod || isWebUiMethod) &&
      meta.unlocksSheets.some((s) => baselineTabNames.has(s))
    ) {
      selectedEndpointIds.add(cmd.id);
    }
  }

  // Fallback if method files don't directly match targetFileName
  if (selectedEndpointIds.size === 0) {
    for (const cmd of dataCmds) {
      const meta = normalizeCommandScopeMeta(cmd, baselineRole);
      if (!meta.isExtended && meta.unlocksSheets.some((s) => baselineTabNames.has(s))) {
        selectedEndpointIds.add(cmd.id);
      }
    }
  }

  // Preserve core identity anchor endpoints so parent join keys remain valid
  for (const anchorId of getCoreAnchorEndpointIds(blueprint, methodId)) {
    selectedEndpointIds.add(anchorId);
  }

  return {
    activePurpose: 'custom',
    selectedEndpointIds,
    selectedSheetNames: baselineTabNames,
    selectedHeaderIds: new Set(baselineHeaders.map((h) => h.id)),
    includeExtendedFields: false,
  };
}
