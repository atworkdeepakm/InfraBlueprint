import type {
  ApiCategory,
  CollectionMethodId,
  CollectionPurpose,
  CompanionMethodHint,
  DeviceBlueprint,
  ResolvedBlueprintView,
  ScopeSelectionState,
} from '../types/blueprint';
import {
  computeDefaultHeaderIdsForSheets,
  computeSheetsFromSelectedEndpoints,
  getBaselineMethodRole,
  getCoreAnchorEndpointIds,
  getMethodDataCommands,
  normalizeCommandScopeMeta,
} from './scopePermissionEngine';

export const CORE_ADVISOR_PURPOSES: readonly CollectionPurpose[] = [
  'infra_inventory',
  'migration_sizing',
  'capacity_finops',
  'security_audit',
  'health_sla',
] as const;

export const GOAL_SHORT_LABELS: Record<CollectionPurpose, string> = {
  least_core: 'Core',
  infra_inventory: 'Infra',
  migration_sizing: 'Migration',
  capacity_finops: 'Cost / FinOps',
  security_audit: 'Security',
  health_sla: 'Health & SLA',
  all_readonly: 'All Read-Only',
};

const GENERIC_PURPOSE_OUTCOMES: Record<
  CollectionPurpose,
  { headline: string; clientOutcomes: string[] }
> = {
  least_core: {
    headline: 'Baseline Read-Only Identity & Topology',
    clientOutcomes: [
      'System identity, firmware & hardware serials',
      'Core storage/compute/network inventory with zero extra RBAC',
    ],
  },
  infra_inventory: {
    headline: 'Complete Physical & Logical Asset Baseline',
    clientOutcomes: [
      'End-to-end hardware, node, interface & software inventory',
      'Foundation for CMDB reconciliation and lifecycle EOSL audits',
    ],
  },
  migration_sizing: {
    headline: 'Workload, Path & Cutover Dependency Map',
    clientOutcomes: [
      'Mapped hosts, volumes/datastores, WWPN/IP paths & policies',
      'Clean cutover wave sizing and replication/bandwidth baselines',
    ],
  },
  capacity_finops: {
    headline: 'Capacity Optimization & License Reclamation',
    clientOutcomes: [
      'Physical vs logical utilization, thin overcommit & dedupe ratios',
      'Unused snapshots, idle allocations & license entitlement usage',
    ],
  },
  security_audit: {
    headline: 'RBAC, Encryption & Access Governance',
    clientOutcomes: [
      'Local/directory admin accounts, MFA/SSO & certificate posture',
      'Encryption at rest, immutability / retention lock & audit trails',
    ],
  },
  health_sla: {
    headline: 'SLA Compliance & Hardware Fault Triage',
    clientOutcomes: [
      'Failed jobs, RPO gaps & active critical/warning system alerts',
      'Hardware sensor, port error, CRC/DOM & performance headroom flags',
    ],
  },
  all_readonly: {
    headline: 'Full Read-Only Telemetry & Extended Attributes',
    clientOutcomes: [
      '100% of verified read-only endpoints, optional tables & extended fields',
      'Complete report workbook coverage + manifest evidence across every sheet',
    ],
  },
};

export interface ApplyGoalsResult {
  scopeState: ScopeSelectionState;
  skippedElevatedCount: number;
}

export function applyPurposeGoals(
  blueprint: DeviceBlueprint,
  _versionId: string,
  methodId: CollectionMethodId,
  rawGoals: CollectionPurpose[],
  strictLeastPrivilege: boolean,
): ApplyGoalsResult {
  const goals: CollectionPurpose[] =
    rawGoals.length > 0 ? Array.from(new Set(rawGoals)) : ['least_core'];
  const baselineRole = getBaselineMethodRole(blueprint, methodId);
  const dataCmds = getMethodDataCommands(blueprint, methodId);
  const anchors = getCoreAnchorEndpointIds(blueprint, methodId);
  const selectedEndpointIds = new Set<string>();
  const skippedIds = new Set<string>();

  const considerCmd = (cmd: (typeof dataCmds)[number]) => {
    const meta = normalizeCommandScopeMeta(cmd, baselineRole);
    if (strictLeastPrivilege && meta.permissionTier !== 'least_readonly') {
      skippedIds.add(cmd.id);
      return;
    }
    selectedEndpointIds.add(cmd.id);
  };

  if (goals.includes('all_readonly')) {
    for (const cmd of dataCmds) {
      considerCmd(cmd);
    }
  } else {
    for (const id of anchors) {
      const anchorCmd = dataCmds.find((c) => c.id === id);
      if (anchorCmd) considerCmd(anchorCmd);
    }

    for (const cmd of dataCmds) {
      const meta = normalizeCommandScopeMeta(cmd, baselineRole);
      const matchesGoal = goals.some((g) => {
        if (g === 'least_core') {
          return !meta.isExtended && meta.permissionTier === 'least_readonly';
        }
        return meta.purposes.includes(g);
      });
      if (matchesGoal) {
        considerCmd(cmd);
      }
    }
  }

  if (selectedEndpointIds.size === 0 && dataCmds.length > 0) {
    const firstSafe = dataCmds.find(
      (c) => normalizeCommandScopeMeta(c, baselineRole).permissionTier === 'least_readonly',
    );
    selectedEndpointIds.add((firstSafe ?? dataCmds[0]).id);
  }

  const includeExtendedFields =
    goals.includes('all_readonly') || goals.includes('security_audit');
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

  const activePurpose: CollectionPurpose | 'custom' =
    goals.length === 1 ? goals[0] : 'custom';

  return {
    scopeState: {
      activePurpose,
      activeGoals: goals,
      strictLeastPrivilege,
      selectedEndpointIds,
      selectedSheetNames,
      selectedHeaderIds,
      includeExtendedFields,
    },
    skippedElevatedCount: skippedIds.size,
  };
}

export function getUnlockedOutcomes(
  blueprint: DeviceBlueprint,
  goals: CollectionPurpose[],
): Array<{ purpose: CollectionPurpose; headline: string; outcomes: string[] }> {
  const effectiveGoals = goals.length > 0 ? goals : ['least_core' as CollectionPurpose];
  const insightsByPurpose = new Map(
    (blueprint.purposeInsights ?? []).map((p) => [p.purpose, p]),
  );

  return effectiveGoals.map((purpose) => {
    const custom = insightsByPurpose.get(purpose);
    if (custom) {
      return {
        purpose,
        headline: custom.headline,
        outcomes: custom.clientOutcomes,
      };
    }
    const fallback = GENERIC_PURPOSE_OUTCOMES[purpose];
    return {
      purpose,
      headline: fallback.headline,
      outcomes: fallback.clientOutcomes,
    };
  });
}

export function getMatchingCompanionHints(
  blueprint: DeviceBlueprint,
  activeMethodId: CollectionMethodId,
  activeGoals: CollectionPurpose[],
  selectedCategories: Set<ApiCategory>,
): CompanionMethodHint[] {
  const hints = blueprint.companionMethodHints ?? [];
  if (hints.length === 0) return [];
  const validMethodIds = new Set(blueprint.collectionMethods.map((m) => m.id));

  return hints.filter((hint) => {
    if (hint.targetMethodId === activeMethodId) return false;
    if (!validMethodIds.has(hint.targetMethodId)) return false;

    const goalMatch =
      !hint.whenPurposes ||
      hint.whenPurposes.length === 0 ||
      hint.whenPurposes.some((p) => activeGoals.includes(p));
    const catMatch =
      !hint.whenCategories ||
      hint.whenCategories.length === 0 ||
      hint.whenCategories.some((c) => selectedCategories.has(c));

    return goalMatch || catMatch;
  });
}

export interface PurposeCoverageMetric {
  purpose: CollectionPurpose;
  label: string;
  selected: number;
  total: number;
  percent: number;
}

export interface PurposeGapSuggestion {
  purpose: CollectionPurpose;
  label: string;
  missingEndpointIds: string[];
  missingCount: number;
  staysLeastPrivilege: boolean;
  extraRoles: string[];
  chipText: string;
}

export function computePurposeCoverage(
  view: ResolvedBlueprintView,
  selectedEndpointIds: Set<string>,
  strictLeastPrivilege: boolean,
): {
  metrics: PurposeCoverageMetric[];
  gapSuggestions: PurposeGapSuggestion[];
} {
  const baselineRole = getBaselineMethodRole(view.blueprint, view.methodMeta.id);
  const available = view.allMethodDataCommands.filter(
    (c) => c.effectiveStatus !== 'unavailable',
  );
  const commands = available.length > 0 ? available : view.allMethodDataCommands;

  const metrics: PurposeCoverageMetric[] = [];
  const candidates: PurposeGapSuggestion[] = [];

  for (const purpose of CORE_ADVISOR_PURPOSES) {
    const eligibleCmds = commands.filter((c) => {
      const meta = normalizeCommandScopeMeta(c, baselineRole);
      return meta.purposes.includes(purpose);
    });

    if (eligibleCmds.length === 0) {
      metrics.push({
        purpose,
        label: GOAL_SHORT_LABELS[purpose],
        selected: 0,
        total: 0,
        percent: 0,
      });
      continue;
    }

    const effectiveTotalCmds = strictLeastPrivilege
      ? eligibleCmds.filter(
          (c) => normalizeCommandScopeMeta(c, baselineRole).permissionTier === 'least_readonly',
        )
      : eligibleCmds;

    if (effectiveTotalCmds.length === 0) {
      metrics.push({
        purpose,
        label: GOAL_SHORT_LABELS[purpose],
        selected: 0,
        total: 0,
        percent: 0,
      });
      continue;
    }

    const selected = effectiveTotalCmds.filter((c) =>
      selectedEndpointIds.has(c.id),
    ).length;
    const total = effectiveTotalCmds.length;
    const percent = Math.round((selected / total) * 100);
    const label = GOAL_SHORT_LABELS[purpose];

    metrics.push({ purpose, label, selected, total, percent });

    const missingCmds = effectiveTotalCmds.filter(
      (c) => !selectedEndpointIds.has(c.id),
    );
    if (percent > 0 && percent < 100 && missingCmds.length >= 1 && missingCmds.length <= 5) {
      const extraRolesSet = new Set<string>();
      let staysLeastPrivilege = true;
      for (const mc of missingCmds) {
        const meta = normalizeCommandScopeMeta(mc, baselineRole);
        if (meta.permissionTier !== 'least_readonly') {
          staysLeastPrivilege = false;
          for (const r of meta.requiredPermissions) {
            if (r !== baselineRole) extraRolesSet.add(r);
          }
        }
      }
      const extraRoles = Array.from(extraRolesSet);
      const roleSuffix = staysLeastPrivilege
        ? 'Stays Least-Privilege'
        : extraRoles.length > 0
          ? `Requires + ${extraRoles.slice(0, 2).join(', ')}`
          : 'Requires Elevated RBAC';
      const plural = missingCmds.length === 1 ? 'endpoint' : 'endpoints';
      candidates.push({
        purpose,
        label,
        missingEndpointIds: missingCmds.map((c) => c.id),
        missingCount: missingCmds.length,
        staysLeastPrivilege,
        extraRoles,
        chipText: `+ Add ${missingCmds.length} ${plural} for 100% ${label} (${roleSuffix})`,
      });
    }
  }

  candidates.sort((a, b) => a.missingCount - b.missingCount);
  return {
    metrics,
    gapSuggestions: candidates.slice(0, 2),
  };
}
