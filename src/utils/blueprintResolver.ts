import { isUseCaseIncluded, USE_CASES } from '../data/registry';
import type {
  DeviceBlueprint,
  ResolvedBlueprintView,
  ResolvedCommand,
  ResolvedHeaderRow,
  ResolvedReportTab,
  SelectionState,
} from '../types/blueprint';

export interface CustomReportConfig {
  enabledSheets: Set<string>;
  selectedHeaderIds: Set<string>;
}

export function resolveBlueprintView(
  blueprint: DeviceBlueprint,
  selection: SelectionState,
  customConfig?: CustomReportConfig,
): ResolvedBlueprintView {
  const tier =
    blueprint.hardwareTiers.find((t) => t.id === selection.tierId) ??
    blueprint.hardwareTiers[0];

  const version =
    blueprint.versions.find((v) => v.id === selection.versionId) ??
    blueprint.versions[0];

  const methodMeta =
    blueprint.collectionMethods.find((m) => m.id === selection.method) ??
    blueprint.collectionMethods[0];

  const effectiveMethodId = methodMeta.id;
  const isRestMethod =
    effectiveMethodId === 'rest_v2' ||
    effectiveMethodId === 'rest_v3' ||
    effectiveMethodId === 'fos_rest' ||
    effectiveMethodId === 'ps_cim' ||
    effectiveMethodId === 'vcf_powercli' ||
    effectiveMethodId === 'linux_cli' ||
    effectiveMethodId === 'redfish_rest' ||
    effectiveMethodId === 'powerstore_rest' ||
    effectiveMethodId === 'ontap_rest' ||
    effectiveMethodId === 'hpe_wsapi';

  const methodSupport = version.methodSupport[effectiveMethodId] ?? {
    status: 'supported',
    badge: 'Supported',
  };

  const resolveHeaderRow = (
    row: DeviceBlueprint['reportHeaders'][number],
    activeTabNames: Set<string>,
  ): ResolvedHeaderRow => {
    const effectiveClickable =
      row.clickable && activeTabNames.has(row.clickable) ? row.clickable : '';

    if (row.sourceType === 'external_db') {
      return {
        ...row,
        effectiveRawFieldPath: row.rawFieldPath,
        effectiveFileName: row.fileName,
        effectiveClickable,
        isUnmapped: false,
        isExternalDb: true,
      };
    }

    let methodPath: string | null | undefined = row.rawFieldPath;
    let methodFile: string = row.fileName;

    if (
      effectiveMethodId === 'ssh_cli' ||
      effectiveMethodId === 'win_cli' ||
      effectiveMethodId === 'bmc_cli' ||
      effectiveMethodId === 'pstcli' ||
      effectiveMethodId === 'vcenter_rest' ||
      effectiveMethodId === 'sos_bundle'
    ) {
      methodPath = row.cliFieldPath ?? null;
      methodFile = row.cliFileName ?? row.fileName;
    } else if (effectiveMethodId === 'web_ui' || effectiveMethodId === 'rvtools') {
      methodPath = row.webUiFieldPath ?? null;
      methodFile = row.webUiFileName ?? row.fileName;
    }

    const headerOverride = version.headerOverrides?.[row.id];
    const isRestUnsupportedOnVersion =
      isRestMethod &&
      methodSupport.status === 'unsupported' &&
      row.fileName !== 'api_version.json' &&
      row.fileName !== 'nw_api_version.json' &&
      row.fileName !== 'collection-date.json';

    if (isRestUnsupportedOnVersion) {
      return {
        ...row,
        effectiveRawFieldPath: `UNMAPPED (${methodMeta.shortLabel} unavailable on ${version.shortLabel})`,
        effectiveFileName: methodFile,
        effectiveClickable,
        isUnmapped: true,
        isExternalDb: false,
        unmappedReason:
          methodSupport.reason ??
          `${methodMeta.label} is unavailable on ${version.label}. Switch to SSH CLI.`,
      };
    }

    if (headerOverride && !headerOverride.available) {
      return {
        ...row,
        effectiveRawFieldPath: `UNMAPPED (Unavailable in ${version.shortLabel})`,
        effectiveFileName: headerOverride.fileNameOverride ?? methodFile,
        effectiveClickable,
        isUnmapped: true,
        isExternalDb: false,
        unmappedReason: headerOverride.note,
      };
    }

    if (!methodPath) {
      const requiresCli = isRestMethod && Boolean(row.cliFieldPath);
      return {
        ...row,
        effectiveRawFieldPath: requiresCli
          ? 'UNMAPPED (Requires SSH CLI)'
          : `UNMAPPED (Not exposed via ${methodMeta.shortLabel})`,
        effectiveFileName: methodFile,
        effectiveClickable,
        isUnmapped: true,
        isExternalDb: false,
        unmappedReason: requiresCli
          ? `Requires SSH CLI fallback (${row.cliFieldPath}) — not exposed in ${methodMeta.shortLabel}.`
          : `${methodMeta.label} output does not expose "${row.columnName}".`,
      };
    }

    return {
      ...row,
      effectiveRawFieldPath: headerOverride?.rawFieldPathOverride ?? methodPath,
      effectiveFileName: headerOverride?.fileNameOverride ?? methodFile,
      effectiveClickable,
      isUnmapped: false,
      isExternalDb: false,
    };
  };

  // Determine which sheets are active for the current reportMode
  const activeTabSpecs = blueprint.reportTabs.filter((tab) => {
    if (selection.reportMode === 'detailed') return true;
    if (selection.reportMode === 'custom') {
      return customConfig ? customConfig.enabledSheets.has(tab.reportName) : true;
    }
    // General mode respects useCase scope while keeping only core general sheets
    return tab.isGeneralSheet && (selection.useCase !== 'infra' || isUseCaseIncluded(tab.minUseCase, 'infra'));
  });

  const activeTabNames = new Set(activeTabSpecs.map((t) => t.reportName));

  // Build allReportTabs (for Custom picker UI) and active reportTabs
  const buildTabEntry = (spec: DeviceBlueprint['reportTabs'][number]): ResolvedReportTab => {
    const allRowsForTab = blueprint.reportHeaders
      .filter((h) => h.reportName === spec.reportName)
      .map((h) => resolveHeaderRow(h, activeTabNames));

    let rows: ResolvedHeaderRow[];
    if (selection.reportMode === 'general') {
      rows = allRowsForTab.filter(
        (h) =>
          h.depth === 'general' &&
          (selection.useCase !== 'infra' || isUseCaseIncluded(h.minUseCase, 'infra')),
      );
    } else if (selection.reportMode === 'custom' && customConfig) {
      rows = allRowsForTab.filter((h) => customConfig.selectedHeaderIds.has(h.id));
    } else {
      rows = allRowsForTab;
    }

    return {
      spec,
      allRowsForTab,
      rows,
      unmappedCount: rows.filter((r) => r.isUnmapped).length,
    };
  };

  const allReportTabs = blueprint.reportTabs.map(buildTabEntry);
  const reportTabs = activeTabSpecs.map(buildTabEntry);
  const allResolvedHeaders = reportTabs.flatMap((t) => t.rows);

  // Derive required raw files strictly from the active checked report rows
  const neededTargetFiles = new Set<string>();
  for (const row of allResolvedHeaders) {
    if (row.isExternalDb) continue;
    if (isRestMethod) {
      if (row.fileName) neededTargetFiles.add(row.fileName);
    } else if (
      effectiveMethodId === 'ssh_cli' ||
      effectiveMethodId === 'win_cli' ||
      effectiveMethodId === 'bmc_cli' ||
      effectiveMethodId === 'pstcli' ||
      effectiveMethodId === 'vcenter_rest' ||
      effectiveMethodId === 'sos_bundle'
    ) {
      neededTargetFiles.add(row.cliFileName ?? row.fileName.replace(/\.json$/, '.csv'));
    } else {
      neededTargetFiles.add(row.webUiFileName ?? row.fileName);
    }
  }

  const allMethodCommands: ResolvedCommand[] = blueprint.commands
    .filter((cmd) => cmd.method === effectiveMethodId)
    .map((cmd) => {
      const override = version.endpointOverrides?.[cmd.id];
      return {
        ...cmd,
        effectiveStatus: override?.status ?? 'available',
        effectiveCommandOrPath: override?.pathOverride ?? cmd.commandOrPath,
        versionNote: override?.note,
      };
    });

  const discoveryAuthCommands = allMethodCommands.filter(
    (c) => c.kind === 'discovery' || c.kind === 'auth',
  );

  // Data commands synced dynamically to active sheets & columns
  const dataCommands = allMethodCommands.filter(
    (c) =>
      c.kind === 'data' &&
      (neededTargetFiles.has(c.targetFileName) ||
        ((effectiveMethodId === 'web_ui' ||
          effectiveMethodId === 'rvtools' ||
          effectiveMethodId === 'bmc_cli' ||
          effectiveMethodId === 'pstcli' ||
          effectiveMethodId === 'sos_bundle') &&
          c.feedsTabs.some((t) => activeTabNames.has(t)))),
  );

  const commands = [...discoveryAuthCommands, ...dataCommands];
  const activeCommandTargets = new Set(commands.map((c) => c.targetFileName));
  if (isRestMethod || effectiveMethodId === 'vcenter_rest') {
    activeCommandTargets.add('api_version.json');
    activeCommandTargets.add('nw_api_version.json');
    if (
      neededTargetFiles.has('collection-date.json') ||
      effectiveMethodId === 'fos_rest' ||
      effectiveMethodId === 'ps_cim' ||
      effectiveMethodId === 'vcf_powercli' ||
      effectiveMethodId === 'vcenter_rest' ||
      effectiveMethodId === 'linux_cli' ||
      effectiveMethodId === 'redfish_rest' ||
      effectiveMethodId === 'powerstore_rest' ||
      effectiveMethodId === 'ontap_rest' ||
      effectiveMethodId === 'hpe_wsapi'
    ) {
      activeCommandTargets.add('collection-date.json');
    }
  }

  const syntheticFiles = blueprint.syntheticFiles.filter(
    (f) => f.method === effectiveMethodId && activeCommandTargets.has(f.fileName),
  );

  const objectModelNodes = blueprint.objectModelNodes.filter((n) =>
    selection.reportMode === 'detailed'
      ? true
      : activeTabNames.has(n.reportName) || isUseCaseIncluded(n.minUseCase, selection.useCase),
  );
  const activeNodeIds = new Set(objectModelNodes.map((n) => n.id));
  const objectModelEdges = blueprint.objectModelEdges.filter(
    (e) => activeNodeIds.has(e.source) && activeNodeIds.has(e.target),
  );

  const useCaseMeta =
    USE_CASES.find((u) => u.id === selection.useCase) ?? USE_CASES[0];

  const relevantNetwork = blueprint.networkRequirements.filter((n) =>
    n.methods.includes(effectiveMethodId),
  );

  const checklistLines = [
    `# ${blueprint.clientChecklistHeader}`,
    '',
    `- **Platform / Tier:** ${blueprint.brand} ${blueprint.deviceFamily} (${tier.name})`,
    `- **Target OS / Version:** ${version.label} (${version.restApiVersion})`,
    `- **Collection Purpose:** ${useCaseMeta.label}`,
    `- **Collection Method:** ${methodMeta.label} (${methodSupport.badge})`,
    `- **Target Endpoint:** ${blueprint.prerequisiteSummary?.targetValue ?? 'Management VIP (vir0)'} — ${blueprint.prerequisiteSummary?.targetSub ?? ''}`,
    '',
    '## 1. Network & Firewall Prerequisites',
    ...relevantNetwork.map(
      (net) => `- **${net.protocol} (${net.port})**: \`${net.direction}\` — ${net.purpose}.`,
    ),
    '',
    blueprint.clientSetupStepsMarkdown,
    '',
    `## 2. Scoped Read-Only Targets (${dataCommands.length} active)`,
    ...dataCommands.map(
      (cmd) =>
        `- \`${cmd.httpMethod ? `${cmd.httpMethod} ` : ''}${cmd.effectiveCommandOrPath}\` -> \`${cmd.targetFileName}\``,
    ),
  ];

  return {
    blueprint,
    tier,
    version,
    methodMeta,
    methodSupport,
    discoveryAuthCommands,
    dataCommands,
    commands,
    syntheticFiles,
    allReportTabs,
    reportTabs,
    allResolvedHeaders,
    activeTabNames,
    objectModelNodes,
    objectModelEdges,
    traps: blueprint.traps,
    clientChecklistMarkdown: checklistLines.join('\n'),
  };
}
