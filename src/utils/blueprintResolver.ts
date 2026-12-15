import { getBrandDisplayName, isUseCaseIncluded } from '../data/generated/blueprintMeta';
import {
  calculateActivePermissions,
  getBaselineMethodRole,
  getBaselineTabs,
  isHeaderInBaseline,
  normalizeCommandScopeMeta,
} from './scopePermissionEngine';
import type {
  CollectionMethodMeta,
  DeviceBlueprint,
  MethodSetupOption,
  MethodVerifyProbe,
  ResolvedBlueprintView,
  ResolvedCommand,
  ResolvedHeaderRow,
  ResolvedMethodRequirements,
  ResolvedReportTab,
  RoadmapDeviceStub,
  ScopeSelectionState,
  SelectionState,
} from '../types/blueprint';

export interface CustomReportConfig {
  enabledSheets: Set<string>;
  selectedHeaderIds: Set<string>;
  scopeState?: ScopeSelectionState;
}

function buildMethodPlainTextGuide(params: {
  blueprint: DeviceBlueprint;
  methodMeta: CollectionMethodMeta;
  targetValue: string;
  targetSub: string;
  portTitle: string;
  portSub: string;
  roleValue: string;
  neverRolesLabel: string;
  authTitle: string;
  authSub: string;
  setupOptions: MethodSetupOption[];
  verifyProbes: MethodVerifyProbe[];
}): string {
  const lines: string[] = [
    `SUBJECT: ${params.blueprint.brand} ${params.blueprint.deviceFamily} — ${params.methodMeta.label} Prerequisites`,
    '',
    '1. SUMMARY PREREQUISITES',
    `   - Collection Method: ${params.methodMeta.label}`,
    `   - Target Endpoint:   ${params.targetValue}${params.targetSub ? ` (${params.targetSub})` : ''}`,
    `   - Required Port:     ${params.portTitle}${params.portSub ? ` — ${params.portSub}` : ''}`,
    `   - Least-Privilege:   ${params.roleValue}${params.neverRolesLabel ? ` (${params.neverRolesLabel})` : ''}`,
    `   - Auth Mechanism:    ${params.authTitle}${params.authSub ? ` — ${params.authSub}` : ''}`,
  ];

  params.setupOptions.forEach((opt, idx) => {
    lines.push('', `${idx + 2}. ${opt.tabLabel.toUpperCase()}`);
    opt.steps.forEach((stepText, stepIdx) => {
      lines.push(`   Step ${stepIdx + 1}: ${stepText}`);
    });
    if (opt.codeBlock) {
      lines.push('');
      opt.codeBlock.split('\n').forEach((codeLine) => lines.push(`   ${codeLine}`));
    }
  });

  if (params.verifyProbes.length > 0) {
    lines.push('', `${params.setupOptions.length + 2}. 1-MINUTE VERIFICATION TEST`);
    params.verifyProbes.forEach((probe) => {
      lines.push(`   # ${probe.label}`);
      lines.push(`   ${probe.command}`);
    });
  }

  return lines.join('\n');
}

function resolveMethodRequirements(
  blueprint: DeviceBlueprint,
  methodMeta: CollectionMethodMeta,
): ResolvedMethodRequirements {
  const prereq = blueprint.prerequisiteSummary;
  const guide = blueprint.onboardingGuide;
  const override = blueprint.methodRequirements?.[methodMeta.id];
  const relevantNet = blueprint.networkRequirements.find((n) =>
    n.methods.includes(methodMeta.id),
  );
  const authDetail = blueprint.authMethods.find((a) => a.method === methodMeta.id);

  const fallbackPort =
    prereq?.portSummaryByMethod[methodMeta.id] ??
    (relevantNet
      ? {
        title: `${relevantNet.protocol} ${relevantNet.port}`,
        sub: relevantNet.purpose,
      }
      : methodMeta.id === 'ssh_cli'
        ? { title: 'SSH TCP 22', sub: 'Inbound TCP 22 from Collector Host.' }
        : { title: 'HTTPS TCP 443', sub: 'Inbound TCP 443 from Collector Host.' });

  const fallbackAuth =
    prereq?.authSummaryByMethod[methodMeta.id] ??
    (authDetail
      ? {
        title: authDetail.title,
        sub: authDetail.sessionHeaderOrMechanism,
      }
      : {
        title: 'Read-Only API / CLI Auth',
        sub: 'Scoped to least-privilege read-only access.',
      });

  const targetLabel = override?.targetLabel ?? prereq?.targetLabel ?? 'Target Endpoint';
  const targetValue = override?.targetValue ?? prereq?.targetValue ?? 'Management Endpoint';
  const targetSub = override?.targetSub ?? prereq?.targetSub ?? '';
  const portTitle = override?.portTitle ?? fallbackPort.title;
  const portSub = override?.portSub ?? fallbackPort.sub;
  const roleLabel = override?.roleLabel ?? prereq?.roleLabel ?? 'Least-Privilege Role';
  const roleValue = override?.roleValue ?? prereq?.roleValue ?? authDetail?.roleRequired ?? 'readonly';
  const neverRolesLabel = override?.neverRolesLabel ?? prereq?.neverRolesLabel ?? '';
  const roleSub = override?.roleSub ?? prereq?.roleSub ?? authDetail?.readOnlyGuarantee ?? '';
  const authTitle = override?.authTitle ?? fallbackAuth.title;
  const authSub = override?.authSub ?? fallbackAuth.sub;

  let setupOptions: MethodSetupOption[];
  let verifyProbes: MethodVerifyProbe[];

  if (override) {
    setupOptions = override.setupOptions;
    verifyProbes = override.verifyProbes;
  } else {
    setupOptions = [];
    if (methodMeta.id === 'web_ui' && guide) {
      setupOptions.push({
        id: 'gui',
        tabLabel: guide.guiTabLabel,
        kind: 'gui',
        steps: guide.guiSteps,
        ...(guide.guiCodeBlock ? { codeBlock: guide.guiCodeBlock } : {}),
      });
    } else if (guide) {
      const cliOpt: MethodSetupOption = {
        id: 'cli',
        tabLabel: guide.cliTabLabel,
        kind: 'cli',
        steps: guide.cliSteps,
        codeBlock: guide.cliCodeBlock,
      };
      const guiOpt: MethodSetupOption = {
        id: 'gui',
        tabLabel: guide.guiTabLabel,
        kind: 'gui',
        steps: guide.guiSteps,
        ...(guide.guiCodeBlock ? { codeBlock: guide.guiCodeBlock } : {}),
      };
      setupOptions = guide.cliFirst ? [cliOpt, guiOpt] : [guiOpt, cliOpt];
    } else if (authDetail) {
      setupOptions.push({
        id: 'auth',
        tabLabel: authDetail.title,
        kind: 'cli',
        steps: authDetail.steps,
        codeBlock: authDetail.endpointOrCommand,
      });
    }

    verifyProbes =
      guide?.verifyProbes ??
      (authDetail
        ? [
          {
            label: `Verify ${methodMeta.shortLabel} access (${portTitle})`,
            command: authDetail.endpointOrCommand,
          },
        ]
        : []);
  }

  const verifyTabLabel =
    override?.verifyTabLabel ?? guide?.verifyTabLabel ?? '1-Minute Verification Test';
  const setupSummary =
    override?.setupSummary ??
    `Client-ready instructions to configure and verify ${methodMeta.label} access.`;

  const plainTextGuide =
    override?.plainTextGuide ??
    buildMethodPlainTextGuide({
      blueprint,
      methodMeta,
      targetValue,
      targetSub,
      portTitle,
      portSub,
      roleValue,
      neverRolesLabel,
      authTitle,
      authSub,
      setupOptions,
      verifyProbes,
    });

  return {
    targetLabel,
    targetValue,
    targetSub,
    portTitle,
    portSub,
    roleLabel,
    roleValue,
    neverRolesLabel,
    roleSub,
    authTitle,
    authSub,
    setupSummary,
    setupOptions,
    verifyTabLabel,
    verifyProbes,
    plainTextGuide,
  };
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
    effectiveMethodId === 'hpe_wsapi' ||
    effectiveMethodId === 'me_native_api' ||
    effectiveMethodId === 'msa_native_api' ||
    effectiveMethodId === 'nimble_rest' ||
    effectiveMethodId === 'unity_rest' ||
    effectiveMethodId === 'ibm_sv_rest' ||
    effectiveMethodId === 'veeam_rest' ||
    effectiveMethodId === 'dd_rest' ||
    effectiveMethodId === 'pve_rest' ||
    effectiveMethodId === 'onefs_rest' ||
    effectiveMethodId === 'powermax_rest' ||
    effectiveMethodId === 'ppdm_rest' ||
    effectiveMethodId === 'commvault_rest' ||
    effectiveMethodId === 'hyperv_ps' ||
    effectiveMethodId === 'nutanix_v4_rest' ||
    effectiveMethodId === 'cisco_nxapi' ||
    effectiveMethodId === 'cisco_restconf' ||
    effectiveMethodId === 'ms_graph_rest' ||
    effectiveMethodId === 'arista_eapi' ||
    effectiveMethodId === 'aoscx_rest' ||
    effectiveMethodId === 'panos_api' ||
    effectiveMethodId === 'fortios_rest' ||
    effectiveMethodId === 'f5_icontrol_rest' ||
    effectiveMethodId === 'ad_ps' ||
    effectiveMethodId === 'aws_boto3' ||
    effectiveMethodId === 'azure_arg_rest' ||
    effectiveMethodId === 'gcp_asset_rest' ||
    effectiveMethodId === 'servicenow_rest' ||
    effectiveMethodId === 'rest_api' ||
    effectiveMethodId === 'xml_api' ||
    effectiveMethodId === 'graphql_api' ||
    effectiveMethodId === 'k8s_api' ||
    effectiveMethodId === 'netconf_api' ||
    effectiveMethodId === 's3_api' ||
    effectiveMethodId === 'xapi_rpc';

  const methodSupport = version.methodSupport[effectiveMethodId] ?? {
    status: 'supported',
    badge: 'Supported',
  };

  const isBaselineMode = selection.reportMode === 'baseline';

  const cmdByFile = new Map<string, string>();
  for (const cmd of blueprint.commands) {
    if (cmd.method !== effectiveMethodId || cmd.kind !== 'data') continue;
    const override = version.endpointOverrides?.[cmd.id];
    if (override?.status === 'unavailable') continue;
    const effPath = override?.pathOverride ?? cmd.commandOrPath;
    const formatted = cmd.httpMethod ? `${cmd.httpMethod} ${effPath}` : effPath;
    if (!cmdByFile.has(cmd.targetFileName)) {
      cmdByFile.set(cmd.targetFileName, formatted);
    }
  }

  const resolveHeaderRow = (
    row: DeviceBlueprint['reportHeaders'][number],
    activeTabNames: Set<string>,
  ): ResolvedHeaderRow => {
    const effectiveMainColumnName = isBaselineMode
      ? (row.baselineSection ?? row.mainColumnName)
      : row.mainColumnName;
    const effectiveColumnName = isBaselineMode
      ? (row.baselineColumnName ?? row.columnName)
      : row.columnName;
    const effectiveLogicsIfAny =
      isBaselineMode && row.baselineLogic !== undefined
        ? row.baselineLogic
        : row.logicsIfAny;
    const rawClickable =
      isBaselineMode && row.baselineClickable !== undefined
        ? row.baselineClickable
        : row.clickable;
    const effectiveClickable =
      rawClickable && activeTabNames.has(rawClickable) ? rawClickable : '';

    if (row.sourceType === 'external_db') {
      return {
        ...row,
        effectiveMainColumnName,
        effectiveColumnName,
        effectiveLogicsIfAny,
        effectiveRawFieldPath: row.rawFieldPath,
        effectiveFileName: row.fileName,
        effectiveClickable,
        effectiveCommandOrEndpoint:
          isBaselineMode && row.baselineCommandOrEndpoint !== undefined
            ? row.baselineCommandOrEndpoint
            : '',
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
      effectiveMethodId === 'uemcli' ||
      effectiveMethodId === 'veeam_ps' ||
      effectiveMethodId === 'vcenter_rest' ||
      effectiveMethodId === 'hyperv_wmi' ||
      effectiveMethodId === 'exo_ps' ||
      effectiveMethodId === 'ad_ldap' ||
      effectiveMethodId === 'aws_cli' ||
      effectiveMethodId === 'azure_cli' ||
      effectiveMethodId === 'gcp_cli' ||
      effectiveMethodId === 'mg_graph_ps' ||
      effectiveMethodId === 'powershell_cli' ||
      effectiveMethodId === 'sql_readonly' ||
      effectiveMethodId === 'ipps_ps' ||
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
        effectiveMainColumnName,
        effectiveColumnName,
        effectiveLogicsIfAny,
        effectiveRawFieldPath: `UNMAPPED (${methodMeta.shortLabel} unavailable on ${version.shortLabel})`,
        effectiveFileName: methodFile,
        effectiveClickable,
        effectiveCommandOrEndpoint: '',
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
        effectiveMainColumnName,
        effectiveColumnName,
        effectiveLogicsIfAny,
        effectiveRawFieldPath: `UNMAPPED (Unavailable in ${version.shortLabel})`,
        effectiveFileName: headerOverride.fileNameOverride ?? methodFile,
        effectiveClickable,
        effectiveCommandOrEndpoint: '',
        isUnmapped: true,
        isExternalDb: false,
        unmappedReason: headerOverride.note,
      };
    }

    if (!methodPath) {
      const requiresCli = isRestMethod && Boolean(row.cliFieldPath);
      return {
        ...row,
        effectiveMainColumnName,
        effectiveColumnName,
        effectiveLogicsIfAny,
        effectiveRawFieldPath: requiresCli
          ? 'UNMAPPED (Requires SSH CLI)'
          : `UNMAPPED (Not exposed via ${methodMeta.shortLabel})`,
        effectiveFileName: methodFile,
        effectiveClickable,
        effectiveCommandOrEndpoint: '',
        isUnmapped: true,
        isExternalDb: false,
        unmappedReason: requiresCli
          ? `Requires SSH CLI fallback (${row.cliFieldPath}) — not exposed in ${methodMeta.shortLabel}.`
          : `${methodMeta.label} output does not expose "${row.columnName}".`,
      };
    }

    const resolvedFileName = headerOverride?.fileNameOverride ?? methodFile;
    const effectiveCommandOrEndpoint =
      isBaselineMode && row.baselineCommandOrEndpoint !== undefined
        ? row.baselineCommandOrEndpoint
        : (cmdByFile.get(resolvedFileName) ?? '');

    return {
      ...row,
      effectiveMainColumnName,
      effectiveColumnName,
      effectiveLogicsIfAny,
      effectiveRawFieldPath: headerOverride?.rawFieldPathOverride ?? methodPath,
      effectiveFileName: resolvedFileName,
      effectiveClickable,
      effectiveCommandOrEndpoint,
      isUnmapped: false,
      isExternalDb: false,
    };
  };

  const scopeState = customConfig?.scopeState;
  const includeExtendedFields = scopeState?.includeExtendedFields ?? false;
  const baselineRole = getBaselineMethodRole(blueprint, effectiveMethodId);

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
  const allMethodDataCommands = allMethodCommands.filter((c) => c.kind === 'data');

  // Determine which sheets are active for the current reportMode & unified scopeState
  const activeTabSpecs = isBaselineMode
    ? getBaselineTabs(blueprint, effectiveMethodId)
    : blueprint.reportTabs.filter((tab) => {
      if (scopeState) {
        if (selection.reportMode === 'custom') {
          return scopeState.selectedSheetNames.has(tab.reportName);
        }
        if (!scopeState.selectedSheetNames.has(tab.reportName)) {
          return false;
        }
        if (selection.reportMode === 'detailed') return true;
        return tab.isGeneralSheet && (selection.useCase !== 'infra' || isUseCaseIncluded(tab.minUseCase, 'infra'));
      }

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
    const tabDefinedHeaders = blueprint.reportHeaders.filter((h) => h.reportName === spec.reportName);
    const isExtendedOnlyTab =
      tabDefinedHeaders.length > 0 && tabDefinedHeaders.every((h) => Boolean(h.isExtendedField));
    const allRowsForTab = (
      isBaselineMode
        ? tabDefinedHeaders.filter((h) => isHeaderInBaseline(blueprint, h))
        : tabDefinedHeaders.filter((h) => !h.isExtendedField || includeExtendedFields || isExtendedOnlyTab)
    ).map((h) => resolveHeaderRow(h, activeTabNames));

    let rows: ResolvedHeaderRow[];
    if (isBaselineMode) {
      rows = allRowsForTab;
    } else if (selection.reportMode === 'general') {
      rows = allRowsForTab.filter(
        (h) =>
          (h.depth === 'general' ||
            ((includeExtendedFields || isExtendedOnlyTab) && Boolean(h.isExtendedField))) &&
          (selection.useCase !== 'infra' || isUseCaseIncluded(h.minUseCase, 'infra')),
      );
    } else if (selection.reportMode === 'custom' && (scopeState || customConfig)) {
      const headerSet = scopeState?.selectedHeaderIds ?? customConfig!.selectedHeaderIds;
      rows = allRowsForTab.filter((h) => headerSet.has(h.id));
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
      effectiveMethodId === 'uemcli' ||
      effectiveMethodId === 'veeam_ps' ||
      effectiveMethodId === 'vcenter_rest' ||
      effectiveMethodId === 'hyperv_wmi' ||
      effectiveMethodId === 'exo_ps' ||
      effectiveMethodId === 'ad_ldap' ||
      effectiveMethodId === 'aws_cli' ||
      effectiveMethodId === 'azure_cli' ||
      effectiveMethodId === 'gcp_cli' ||
      effectiveMethodId === 'mg_graph_ps' ||
      effectiveMethodId === 'powershell_cli' ||
      effectiveMethodId === 'sql_readonly' ||
      effectiveMethodId === 'ipps_ps' ||
      effectiveMethodId === 'sos_bundle'
    ) {
      neededTargetFiles.add(row.cliFileName ?? row.fileName.replace(/\.json$/, '.csv'));
    } else {
      neededTargetFiles.add(row.webUiFileName ?? row.fileName);
    }
  }

  // Data commands synced dynamically to unified scopeState (or fallback to report rows when scopeState omitted)
  const dataCommands = scopeState
    ? allMethodDataCommands.filter((c) => scopeState.selectedEndpointIds.has(c.id))
    : allMethodDataCommands.filter((c) => {
      const meta = normalizeCommandScopeMeta(c, baselineRole);
      if (meta.isExtended) return false;
      return (
        neededTargetFiles.has(c.targetFileName) ||
        ((effectiveMethodId === 'web_ui' ||
          effectiveMethodId === 'rvtools' ||
          effectiveMethodId === 'bmc_cli' ||
          effectiveMethodId === 'pstcli' ||
          effectiveMethodId === 'uemcli' ||
          effectiveMethodId === 'veeam_rest' ||
          effectiveMethodId === 'veeam_ps' ||
          effectiveMethodId === 'sos_bundle') &&
          c.feedsTabs.some((t) => activeTabNames.has(t)))
      );
    });

  const selectedEndpointIds = scopeState
    ? scopeState.selectedEndpointIds
    : new Set(dataCommands.map((c) => c.id));

  const activePermissions = calculateActivePermissions(
    blueprint,
    version.id,
    effectiveMethodId,
    selectedEndpointIds,
  );

  const commands = [...discoveryAuthCommands, ...dataCommands];
  const activeCommandTargets = new Set(commands.map((c) => c.targetFileName));
  if (isRestMethod || effectiveMethodId === 'vcenter_rest') {
    activeCommandTargets.add('api_version.json');
    activeCommandTargets.add('nw_api_version.json');
    activeCommandTargets.add('collection-date.json');
    activeCommandTargets.add('error_403_rbac.json');
    if (effectiveMethodId === 'veeam_rest') {
      activeCommandTargets.add('empty_data_normal.json');
      activeCommandTargets.add('error_403_rbac.json');
    }
    if (effectiveMethodId === 'dd_rest') {
      activeCommandTargets.add('ddve_empty_enclosures.json');
      activeCommandTargets.add('empty_cloud_units.json');
    }
    if (effectiveMethodId === 'powermax_rest') {
      activeCommandTargets.add('error_404_wrong_api_ver.json');
    }
    if (effectiveMethodId === 'ppdm_rest') {
      activeCommandTargets.add('empty_alerts.json');
      activeCommandTargets.add('error_403_rbac.json');
    }
    if (effectiveMethodId === 'commvault_rest') {
      activeCommandTargets.add('error_401_xml_default.json');
    }
    if (effectiveMethodId === 'hyperv_ps') {
      activeCommandTargets.add('pass_through_disk.json');
      activeCommandTargets.add('empty_cluster_standalone.json');
    }
    if (effectiveMethodId === 'nutanix_v4_rest') {
      activeCommandTargets.add('empty_vpcs.json');
      activeCommandTargets.add('error_403_iam.json');
    }
    if (blueprint.id === 'cisco-mds-9000' && effectiveMethodId === 'cisco_nxapi') {
      activeCommandTargets.add('empty_device_alias.json');
    }
    if (blueprint.id === 'cisco-nexus-9000' && effectiveMethodId === 'cisco_nxapi') {
      activeCommandTargets.add('vpc_not_configured.json');
    }
    if (blueprint.id === 'cisco-catalyst-9000-iosxe' && effectiveMethodId === 'cisco_restconf') {
      activeCommandTargets.add('error_404_restconf_disabled.json');
    }
    if (effectiveMethodId === 'ms_graph_rest') {
      activeCommandTargets.add('empty_items_normal.json');
      activeCommandTargets.add('error_403_nonpremium.json');
    }
    if (effectiveMethodId === 'arista_eapi') {
      activeCommandTargets.add('mlag_disabled.json');
    }
    if (effectiveMethodId === 'aoscx_rest') {
      activeCommandTargets.add('empty_vsx.json');
    }
    if (effectiveMethodId === 'panos_api') {
      activeCommandTargets.add('error_403_api_key.xml');
    }
    if (effectiveMethodId === 'fortios_rest') {
      activeCommandTargets.add('error_401_trusted_host.json');
    }
    if (effectiveMethodId === 'f5_icontrol_rest') {
      activeCommandTargets.add('error_401_token_expired.json');
    }
    if (effectiveMethodId === 'ad_ps') {
      activeCommandTargets.add('empty_trusts.json');
    }
    if (effectiveMethodId === 'aws_boto3') {
      activeCommandTargets.add('error_access_denied_ce.json');
    }
    if (effectiveMethodId === 'azure_arg_rest') {
      activeCommandTargets.add('error_429_arg_quota.json');
    }
    if (effectiveMethodId === 'gcp_asset_rest') {
      activeCommandTargets.add('error_403_api_disabled.json');
    }
    if (effectiveMethodId === 'servicenow_rest') {
      activeCommandTargets.add('error_403_acl.json');
    }
    if (effectiveMethodId === 'ms_graph_rest' && blueprint.id === 'microsoft-entra-id') {
      activeCommandTargets.add('error_429_throttled.json');
      activeCommandTargets.add('error_403_missing_consent.json');
    }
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
      effectiveMethodId === 'hpe_wsapi' ||
      effectiveMethodId === 'me_native_api' ||
      effectiveMethodId === 'msa_native_api' ||
      effectiveMethodId === 'nimble_rest' ||
      effectiveMethodId === 'unity_rest' ||
      effectiveMethodId === 'ibm_sv_rest' ||
      effectiveMethodId === 'veeam_rest' ||
      effectiveMethodId === 'dd_rest' ||
      effectiveMethodId === 'pve_rest' ||
      effectiveMethodId === 'onefs_rest' ||
      effectiveMethodId === 'powermax_rest' ||
      effectiveMethodId === 'ppdm_rest' ||
      effectiveMethodId === 'commvault_rest' ||
      effectiveMethodId === 'hyperv_ps' ||
      effectiveMethodId === 'nutanix_v4_rest' ||
      effectiveMethodId === 'cisco_nxapi' ||
      effectiveMethodId === 'cisco_restconf' ||
      effectiveMethodId === 'ms_graph_rest' ||
      effectiveMethodId === 'arista_eapi' ||
      effectiveMethodId === 'aoscx_rest' ||
      effectiveMethodId === 'panos_api' ||
      effectiveMethodId === 'fortios_rest' ||
      effectiveMethodId === 'f5_icontrol_rest' ||
      effectiveMethodId === 'ad_ps' ||
      effectiveMethodId === 'aws_boto3' ||
      effectiveMethodId === 'azure_arg_rest' ||
      effectiveMethodId === 'gcp_asset_rest' ||
      effectiveMethodId === 'servicenow_rest'
    ) {
      activeCommandTargets.add('collection-date.json');
    }
  }

  const retain403Sample = activePermissions.highestTier !== 'least_readonly';

  const syntheticFiles = [
    ...blueprint.syntheticFiles.filter(
      (f) =>
        f.method === effectiveMethodId &&
        (activeCommandTargets.has(f.fileName) ||
          (retain403Sample && /403/i.test(f.fileName))),
    ),
  ];
  const existingSyntheticNames = new Set(syntheticFiles.map((f) => f.fileName));
  for (const cmd of dataCommands) {
    if (cmd.schemaStatus === 'endpoint_verified' && !existingSyntheticNames.has(cmd.targetFileName)) {
      existingSyntheticNames.add(cmd.targetFileName);
      syntheticFiles.push({
        id: `placeholder-${cmd.id}`,
        fileName: cmd.targetFileName,
        method: effectiveMethodId,
        minUseCase: cmd.minUseCase,
        format: isRestMethod ? 'json' : 'txt',
        sourceCommandOrPath: cmd.httpMethod
          ? `${cmd.httpMethod} ${cmd.effectiveCommandOrPath}`
          : cmd.effectiveCommandOrPath,
        description: cmd.description,
        schemaHighlights: [
          'URI Verified • Schema Pending',
          'No fabricated payload — awaiting verified live capture',
        ],
        content: '',
        isPlaceholder: true,
        schemaStatus: 'endpoint_verified',
      });
    }
  }

  const objectModelNodes = blueprint.objectModelNodes.filter((n) =>
    selection.reportMode === 'detailed'
      ? true
      : activeTabNames.has(n.reportName) || isUseCaseIncluded(n.minUseCase, selection.useCase),
  );
  const activeNodeIds = new Set(objectModelNodes.map((n) => n.id));
  const objectModelEdges = blueprint.objectModelEdges.filter(
    (e) => activeNodeIds.has(e.source) && activeNodeIds.has(e.target),
  );

  const methodRequirements = resolveMethodRequirements(blueprint, methodMeta);

  const relevantNetwork = blueprint.networkRequirements.filter((n) =>
    n.methods.includes(effectiveMethodId),
  );

  const checklistLines = [
    `# ${blueprint.clientChecklistHeader}`,
    '',
    `- **Platform / Model:** ${blueprint.brand} ${blueprint.deviceFamily} (${tier.name})`,
    `- **Target OS / Version:** ${version.label} (${version.restApiVersion})`,
    `- **Collection Method:** ${methodMeta.label} (${methodSupport.badge})`,
    `- **Target Endpoint:** ${methodRequirements.targetValue}${methodRequirements.targetSub ? ` — ${methodRequirements.targetSub}` : ''}`,
    `- **Required Port:** ${methodRequirements.portTitle} — ${methodRequirements.portSub}`,
    `- **Least-Privilege Role:** ${methodRequirements.roleValue}${methodRequirements.neverRolesLabel ? ` (${methodRequirements.neverRolesLabel})` : ''}`,
    `- **Auth Mechanism:** ${methodRequirements.authTitle} — ${methodRequirements.authSub}`,
    '',
    '## 1. Network & Firewall Prerequisites',
    ...relevantNetwork.map(
      (net) => `- **${net.protocol} (${net.port})**: \`${net.direction}\` — ${net.purpose}.`,
    ),
    '',
    methodRequirements.plainTextGuide,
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
    methodRequirements,
    discoveryAuthCommands,
    dataCommands,
    allMethodDataCommands,
    selectedEndpointIds,
    activePermissions,
    includeExtendedFields,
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

/** Lowercase and strip punctuation so brand labels compare tolerantly. */
export function normalizeBrandLabel(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/**
 * First meaningful token of a device family, ignoring generic words and any
 * parenthetical suffix. "7000 Series (EOS)" -> "7000", "8000 Series" -> "8000".
 */
export function firstFamilyToken(value: string): string {
  const cleaned = value
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim();
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const generic = new Set(['series', 'platform', 'family']);
  const picked = tokens.find((t) => !generic.has(t.toLowerCase())) ?? tokens[0] ?? '';
  return picked.toLowerCase();
}

/**
 * True when two brand labels refer to the same vendor (case/spacing/suffix
 * tolerant), e.g. "Arista" and "Arista Networks".
 */
export function brandLabelsMatch(a: string, b: string): boolean {
  const na = normalizeBrandLabel(a);
  const nb = normalizeBrandLabel(b);
  if (!na || !nb) return false;
  return na === nb || na.startsWith(nb) || nb.startsWith(na);
}

/**
 * True when a roadmap "coming soon" stub is already shipped as a live
 * blueprint in the same domain. Prevents the wizard from advertising a
 * delivered platform as locked/upcoming (regression guard for Arista EOS,
 * which shipped while its roadmap stub was still registered).
 */
export function isRoadmapStubShipped(
  stub: RoadmapDeviceStub,
  blueprints: Array<
    Pick<
      DeviceBlueprint,
      'id' | 'domainId' | 'brand' | 'wizardBrandLabel' | 'deviceFamily'
    >
  >,
): boolean {
  const candidates = blueprints.filter((bp) => bp.domainId === stub.domainId);
  if (candidates.length === 0) return false;

  if (stub.blueprintId && candidates.some((bp) => bp.id === stub.blueprintId)) {
    return true;
  }

  const stubToken = firstFamilyToken(stub.deviceFamily);
  return candidates.some((bp) => {
    const bpBrand = getBrandDisplayName(bp) || bp.brand;
    if (!brandLabelsMatch(stub.brand, bpBrand)) return false;
    if (!stubToken) return true;
    const bpToken = firstFamilyToken(bp.deviceFamily);
    return !bpToken || bpToken === stubToken;
  });
}
