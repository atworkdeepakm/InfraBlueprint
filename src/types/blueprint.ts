export type DomainId =
  | 'storage_san'
  | 'object_storage'
  | 'hci'
  | 'backup'
  | 'network_san'
  | 'compute_os'
  | 'virtualization'
  | 'public_cloud'
  | 'cloud_identity'
  | 'databases_observability';

export interface DomainMeta {
  id: DomainId;
  label: string;
  shortLabel: string;
  active: boolean;
  description: string;
  plannedDevices: string[];
}

export type UseCaseId = 'infra' | 'pre_migration' | 'migration';

export interface UseCaseMeta {
  id: UseCaseId;
  label: string;
  shortLabel: string;
  summary: string;
  scopeDescription: string;
}

export type CollectionMethodId =
  | 'rest_v2'
  | 'rest_v3'
  | 'fos_rest'
  | 'ps_cim'
  | 'vcf_powercli'
  | 'vcenter_rest'
  | 'redfish_rest'
  | 'powerstore_rest'
  | 'ontap_rest'
  | 'hpe_wsapi'
  | 'me_native_api'
  | 'msa_native_api'
  | 'nimble_rest'
  | 'unity_rest'
  | 'ibm_sv_rest'
  | 'veeam_rest'
  | 'veeam_ps'
  | 'dd_rest'
  | 'pve_rest'
  | 'onefs_rest'
  | 'powermax_rest'
  | 'ppdm_rest'
  | 'commvault_rest'
  | 'hyperv_ps'
  | 'hyperv_wmi'
  | 'nutanix_v4_rest'
  | 'cisco_nxapi'
  | 'cisco_restconf'
  | 'ms_graph_rest'
  | 'exo_ps'
  | 'arista_eapi'
  | 'aoscx_rest'
  | 'panos_api'
  | 'fortios_rest'
  | 'f5_icontrol_rest'
  | 'ad_ps'
  | 'ad_ldap'
  | 'aws_boto3'
  | 'aws_cli'
  | 'azure_arg_rest'
  | 'azure_cli'
  | 'gcp_asset_rest'
  | 'gcp_cli'
  | 'servicenow_rest'
  | 'mg_graph_ps'
  | 'rest_api'
  | 'xml_api'
  | 'graphql_api'
  | 'powershell_cli'
  | 'sql_readonly'
  | 'k8s_api'
  | 'netconf_api'
  | 's3_api'
  | 'ipps_ps'
  | 'xapi_rpc'
  | 'linux_cli'
  | 'ssh_cli'
  | 'win_cli'
  | 'bmc_cli'
  | 'pstcli'
  | 'uemcli'
  | 'sos_bundle'
  | 'rvtools'
  | 'web_ui';

export type ReportMode = 'baseline' | 'general' | 'detailed' | 'custom';

export type HeaderDepth = 'general' | 'full';

export type ScriptLanguage = 'python' | 'bash' | 'powershell';

export type SchemaStatus = 'verified_payload' | 'endpoint_verified' | 'illustrative';

export interface BlueprintReferenceFile {
  title: string;
  type: 'pdf' | 'xlsx' | 'openapi' | 'zip';
  localPath: string;
  note?: string;
}

export type PermissionTier =
  | 'least_readonly'
  | 'multi_readonly'
  | 'elevated_optional';

export type ApiCategory =
  | 'core_identity'
  | 'capacity_storage'
  | 'workloads_compute'
  | 'network_connectivity'
  | 'protection_backup'
  | 'operations_jobs'
  | 'security_audit'
  | 'extended_config';

export type CollectionPurpose =
  | 'least_core'
  | 'infra_inventory'
  | 'migration_sizing'
  | 'capacity_finops'
  | 'security_audit'
  | 'health_sla'
  | 'all_readonly';

export interface PermissionDefinition {
  tier: PermissionTier;
  roleOrScope: string;
  summary: string;
  setupSteps?: string[];
}

export interface ActivePermissionRole {
  roleOrScope: string;
  tier: PermissionTier;
  summary: string;
  setupSteps: string[];
  triggeredBy: Array<{
    id: string;
    label: string;
    pathOrCommand: string;
  }>;
}

export interface ActivePermissionSummary {
  highestTier: PermissionTier;
  activeRoles: ActivePermissionRole[];
  triggeredEndpointsCount: number;
  selectedCount: number;
  totalCount: number;
}

export interface PurposeInsightMeta {
  purpose: CollectionPurpose;
  headline: string;
  clientOutcomes: string[];
}

export interface CompanionMethodHint {
  whenPurposes?: CollectionPurpose[];
  whenCategories?: ApiCategory[];
  message: string;
  targetMethodId: CollectionMethodId;
}

export interface ScopeSelectionState {
  activePurpose: CollectionPurpose | 'custom';
  activeGoals?: CollectionPurpose[];
  strictLeastPrivilege?: boolean;
  selectedEndpointIds: Set<string>;
  selectedSheetNames: Set<string>;
  selectedHeaderIds: Set<string>;
  includeExtendedFields: boolean;
}

export type ScriptPresetId =
  | 'pure_rest_v2'
  | 'pure_ssh_cli'
  | 'nw_rest_v3'
  | 'nw_ssh_cli'
  | 'brocade_fos_rest'
  | 'brocade_ssh_cli'
  | 'win_ps_cim'
  | 'win_native_cli'
  | 'vsphere_powercli'
  | 'vsphere_rest'
  | 'linux_bash_cli'
  | 'bmc_redfish_rest'
  | 'powerstore_rest_py'
  | 'ontap_rest_py'
  | 'ontap_ssh_cli'
  | 'hpe_wsapi_py'
  | 'hpe_ssh_cli'
  | 'me5_native_api_py'
  | 'me5_ssh_cli'
  | 'msa_native_api_py'
  | 'msa_ssh_cli'
  | 'nimble_rest_py'
  | 'nimble_ssh_cli'
  | 'unity_rest_py'
  | 'ibm_sv_rest_py'
  | 'ibm_sv_ssh_cli'
  | 'veeam_rest_py'
  | 'veeam_ps_module'
  | 'dd_rest_py'
  | 'dd_ssh_cli'
  | 'pve_rest_py'
  | 'pve_ssh_cli'
  | 'onefs_rest_py'
  | 'onefs_ssh_cli'
  | 'powermax_rest_py'
  | 'powermax_symcli'
  | 'ppdm_rest_py'
  | 'commvault_rest_py'
  | 'commvault_qcli'
  | 'hyperv_ps'
  | 'hyperv_wmi_ps'
  | 'nutanix_v4_rest_py'
  | 'nutanix_cvm_ssh'
  | 'ibm_aix_ssh'
  | 'cisco_mds_nxapi_py'
  | 'cisco_mds_ssh'
  | 'cisco_nexus_nxapi_py'
  | 'cisco_nexus_ssh'
  | 'cisco_iosxe_restconf_py'
  | 'cisco_iosxe_ssh'
  | 'm365_graph_py'
  | 'm365_exo_ps'
  | 'arista_eapi_py'
  | 'arista_ssh_sh'
  | 'aoscx_rest_py'
  | 'aoscx_ssh_sh'
  | 'panos_api_py'
  | 'panos_ssh_sh'
  | 'fortigate_api_py'
  | 'fortigate_ssh_sh'
  | 'f5_api_py'
  | 'f5_tmsh_sh'
  | 'ad_ps_runner'
  | 'ad_ldap_runner'
  | 'aws_boto3_py'
  | 'aws_cli_sh'
  | 'azure_arg_py'
  | 'azure_cli_sh'
  | 'gcp_api_py'
  | 'gcp_cli_sh'
  | 'servicenow_api_py'
  | 'entra_graph_py'
  | 'entra_mggraph_ps'
  | 'universal_rest_py'
  | 'universal_cli_sh'
  | 'universal_ps'
  | 'universal_sql_sh';

export interface UniversalRunnerSpec {
  authType:
    | 'bearer'
    | 'oauth2'
    | 'basic'
    | 'session_cookie'
    | 'api_key'
    | 'hmac'
    | 'xml_api'
    | 'ssh_cli'
    | 'local_cli'
    | 'powershell'
    | 'sql_cli';
  defaultPort?: number;
  baseUrlHint?: string;
  testTarget?: string;
  paginationNote?: string;
  filePrefix?: string;
  cliBinary?: string;
  envHint?: string;
}

export interface MethodScriptConfig {
  mode: 'two-file-script' | 'manual-runbook';
  preferredLanguageNote: string;
  supportedLanguages?: ScriptLanguage[];
  runbookSteps?: string[];
  scriptPreset?: ScriptPresetId;
  runnerSpec?: UniversalRunnerSpec;
}

export interface PrerequisiteSummary {
  targetLabel: string;
  targetValue: string;
  targetSub: string;
  roleLabel?: string;
  roleValue: string;
  neverRolesLabel: string;
  roleSub: string;
  authSummaryByMethod: Partial<Record<CollectionMethodId, { title: string; sub: string }>>;
  portSummaryByMethod: Partial<Record<CollectionMethodId, { title: string; sub: string }>>;
}

export interface ClientOnboardingGuide {
  cliFirst?: boolean;
  guiTabLabel: string;
  guiSteps: string[];
  guiCodeBlock?: string;
  cliTabLabel: string;
  cliSteps: string[];
  cliCodeBlock: string;
  verifyTabLabel: string;
  verifyProbes: { label: string; command: string }[];
  plainTextGuide: string;
}

export interface MethodSetupOption {
  id: string;
  tabLabel: string;
  kind: 'gui' | 'cli';
  steps: string[];
  codeBlock?: string;
  codeBlockLabel?: string;
}

export interface MethodVerifyProbe {
  label: string;
  command: string;
}

export interface MethodRequirementOverride {
  targetLabel?: string;
  targetValue?: string;
  targetSub?: string;
  portTitle: string;
  portSub: string;
  roleLabel?: string;
  roleValue?: string;
  neverRolesLabel?: string;
  roleSub?: string;
  authTitle: string;
  authSub: string;
  setupSummary?: string;
  setupOptions: MethodSetupOption[];
  verifyTabLabel?: string;
  verifyProbes: MethodVerifyProbe[];
  plainTextGuide?: string;
}

export interface ResolvedMethodRequirements {
  targetLabel: string;
  targetValue: string;
  targetSub: string;
  portTitle: string;
  portSub: string;
  roleLabel: string;
  roleValue: string;
  neverRolesLabel: string;
  roleSub: string;
  authTitle: string;
  authSub: string;
  setupSummary: string;
  setupOptions: MethodSetupOption[];
  verifyTabLabel: string;
  verifyProbes: MethodVerifyProbe[];
  plainTextGuide: string;
}

export interface InfraBlockSpec {
  id: string;
  title: string;
  subtitle: string;
  tag?: string;
  detail: string;
  accent: 'indigo' | 'emerald' | 'cyan' | 'slate';
}

export interface InfraSwimlaneSpec {
  title: string;
  accent: 'indigo' | 'slate' | 'cyan';
  blocks: InfraBlockSpec[];
}

export type MetricUnitType =
  | 'Bytes'
  | 'bps'
  | 'Bytes/s'
  | 'IOPS'
  | 'Ratio'
  | 'Epoch ms'
  | 'Microseconds'
  | 'Count'
  | 'String'
  | 'Boolean'
  | 'Enum'
  | 'Date'
  | 'Score'
  | 'uW'
  | 'nm'
  | 'Celsius'
  | 'Percent'
  | 'RPM'
  | 'KB'
  | 'KiB'
  | 'MiB'
  | 'MB'
  | 'GiB'
  | 'GB'
  | 'MHz'
  | 'Watts'
  | 'Volts'
  | 'Kbps'
  | 'Mbps'
  | 'Gbps'
  | 'Minutes'
  | 'Days'
  | 'Epoch s'
  | '512B Blocks'
  | 'dBm'
  | 'TB'
  | 'TiB'
  | 'Integer'
  | 'Float'
  | 'IP'
  | 'WWN'
  | 'MAC'
  | 'URI'
  | 'JSON'
  | 'Seconds';

export interface HardwareTier {
  id: string;
  name: string;
  shortName?: string;
  requiredVersionId?: string;
  tagline: string;
  mediaType: string;
  targetWorkload: string;
  models: string[];
  rawCapacityRange: string;
  effectiveCapacityRange: string;
  protocols: string[];
  typicalLatency: string;
  controllerArchitecture: string;
  supportStatus: string;
}

export interface MethodSupportInfo {
  status: 'preferred' | 'supported' | 'fallback' | 'unsupported';
  badge: string;
  reason?: string;
}

export interface VersionDeltaAlert {
  severity: 'info' | 'warning' | 'critical';
  title: string;
  summary: string;
  bullets: string[];
  recommendedMethod?: CollectionMethodId;
}

export interface EndpointOverride {
  status: 'available' | 'deprecated' | 'unavailable' | 'changed';
  pathOverride?: string;
  note?: string;
}

export interface HeaderOverride {
  available: boolean;
  rawFieldPathOverride?: string | null;
  fileNameOverride?: string;
  note?: string;
}

export interface VersionProfile {
  id: string;
  label: string;
  shortLabel: string;
  supportStatus: string;
  restApiVersion: string;
  methodSupport: Partial<Record<CollectionMethodId, MethodSupportInfo>>;
  deltaAlert?: VersionDeltaAlert;
  endpointOverrides?: Record<string, EndpointOverride>;
  headerOverrides?: Record<string, HeaderOverride>;
}

export interface CollectionMethodMeta {
  id: CollectionMethodId;
  label: string;
  shortLabel: string;
  priorityRank: number;
  transport: string;
  outputFormat: string;
  automationReadiness: string;
  attributeCoverage: string;
  limitations: string;
  bestWhenHint?: string;
  scriptConfig: MethodScriptConfig;
}

export interface OfficialGuide {
  title: string;
  url: string;
  docVersionScope: string;
  verificationBadge: string;
  lastVerifiedDate: string;
  description: string;
}

export interface NetworkRequirement {
  protocol: string;
  port: string;
  direction: string;
  methods: CollectionMethodId[];
  purpose: string;
  notes: string;
}

export interface AuthMethodDetail {
  id: string;
  method: CollectionMethodId;
  title: string;
  roleRequired: string;
  neverRequestRoles: string[];
  endpointOrCommand: string;
  sessionHeaderOrMechanism: string;
  readOnlyGuarantee: string;
  steps: string[];
}

export interface CollectionCommand {
  id: string;
  method: CollectionMethodId;
  kind: 'discovery' | 'auth' | 'data';
  minUseCase: UseCaseId;
  httpMethod?: 'GET' | 'POST' | 'DELETE';
  restScope?: 'chassis' | 'vf' | 'cluster' | 'per_volume';
  commandOrPath: string;
  apiPathSuffix?: string;
  targetFileName: string;
  cliOutputFileName?: string;
  paginationNotes?: string;
  feedsTabs: string[];
  description: string;
  category?: ApiCategory;
  purposes?: CollectionPurpose[];
  permissionTier?: PermissionTier;
  requiredPermissions?: string[];
  permissionNote?: string;
  isExtended?: boolean;
  unlocksSheets?: string[];
  schemaStatus?: SchemaStatus;
}

export interface SyntheticFile {
  id: string;
  fileName: string;
  method: CollectionMethodId;
  minUseCase: UseCaseId;
  format: 'json' | 'csv' | 'txt' | 'xml';
  sourceCommandOrPath: string;
  description: string;
  schemaHighlights: string[];
  content: string;
  isPlaceholder?: boolean;
  schemaStatus?: SchemaStatus;
}

export interface ReportHeaderRow {
  id: string;
  reportName: string;
  mainColumnName: string;
  columnName: string;
  rawFieldPath: string;
  cliFieldPath?: string | null;
  webUiFieldPath?: string | null;
  fileName: string;
  cliFileName?: string;
  webUiFileName?: string;
  metricUnitType: MetricUnitType;
  logicsIfAny: string;
  clickable: string;
  depth: HeaderDepth;
  minUseCase: UseCaseId;
  sourceType: 'on_device' | 'derived' | 'external_db';
  externalJoinKey?: string;
  isExtendedField?: boolean;
  purposes?: CollectionPurpose[];
  inBaseline?: boolean;
  baselineSection?: string;
  baselineColumnName?: string;
  baselineLogic?: string;
  baselineClickable?: string;
  baselineCommandOrEndpoint?: string;
}

export interface ReportTabSpec {
  reportName: string;
  description: string;
  minUseCase: UseCaseId;
  isGeneralSheet: boolean;
  keyColumn: string;
  previewRows: Record<string, string | number | boolean | null>[];
  inBaseline?: boolean;
  baselineOrder?: number;
  baselineMethods?: CollectionMethodId[];
}

export interface CollectionTrap {
  id: string;
  number: number;
  title: string;
  severity: 'critical' | 'warning' | 'info';
  detail: string;
  affectedFiles: string[];
  affectedTabs: string[];
}

export interface ObjectModelNode {
  id: string;
  reportName: string;
  label: string;
  sourceFile: string;
  isHub?: boolean;
  isExternal?: boolean;
  isBridge?: boolean;
  primaryKey: string;
  minUseCase: UseCaseId;
  defaultX: number;
  defaultY: number;
}

export interface ObjectModelEdge {
  id: string;
  source: string;
  target: string;
  joinKey: string;
  cardinality: '1:1' | '1:N' | 'M:N';
  style?: 'solid' | 'dashed';
  minUseCase: UseCaseId;
}

export interface DeviceBlueprint {
  id: string;
  domainId: DomainId;
  brand: string;
  wizardBrandLabel?: string;
  deviceFamily: string;
  architectureSummary: string;
  lastVerifiedDate: string;
  verificationBadge: string;
  honestLimitations: string[];
  clientChecklistHeader: string;
  clientSetupStepsMarkdown: string;
  prerequisiteSummary?: PrerequisiteSummary;
  onboardingGuide?: ClientOnboardingGuide;
  methodRequirements?: Partial<Record<CollectionMethodId, MethodRequirementOverride>>;
  authFlowBannerByMethod?: Partial<Record<CollectionMethodId, string>>;
  permissionCatalog?: PermissionDefinition[];
  infraSwimlanes?: InfraSwimlaneSpec[];
  hardwareTiers: HardwareTier[];
  versions: VersionProfile[];
  collectionMethods: CollectionMethodMeta[];
  officialGuides: OfficialGuide[];
  referenceFiles?: BlueprintReferenceFile[];
  purposeInsights?: PurposeInsightMeta[];
  companionMethodHints?: CompanionMethodHint[];
  networkRequirements: NetworkRequirement[];
  authMethods: AuthMethodDetail[];
  commands: CollectionCommand[];
  syntheticFiles: SyntheticFile[];
  reportTabs: ReportTabSpec[];
  reportHeaders: ReportHeaderRow[];
  traps: CollectionTrap[];
  objectModelNodes: ObjectModelNode[];
  objectModelEdges: ObjectModelEdge[];
}

export interface RoadmapDeviceStub {
  id: string;
  domainId: DomainId;
  brand: string;
  deviceFamily: string;
  status: 'coming_soon';
  expectedBlueprintFile: string;
  /**
   * Blueprint id that ships this stub. Set it when the platform already has a
   * live blueprint so the wizard can suppress the duplicate "upcoming" chip
   * instead of listing an already-delivered device as locked.
   */
  blueprintId?: string;
}

export interface SelectionState {
  domainId: DomainId;
  useCase: UseCaseId;
  deviceId: string;
  tierId: string;
  versionId: string;
  method: CollectionMethodId;
  reportMode: ReportMode;
}

export interface ResolvedCommand extends CollectionCommand {
  effectiveStatus: 'available' | 'deprecated' | 'unavailable' | 'changed';
  effectiveCommandOrPath: string;
  versionNote?: string;
}

export interface ResolvedHeaderRow extends ReportHeaderRow {
  effectiveMainColumnName: string;
  effectiveColumnName: string;
  effectiveLogicsIfAny: string;
  effectiveRawFieldPath: string;
  effectiveFileName: string;
  effectiveClickable: string;
  effectiveCommandOrEndpoint: string;
  isUnmapped: boolean;
  isExternalDb: boolean;
  unmappedReason?: string;
}

export interface ResolvedReportTab {
  spec: ReportTabSpec;
  allRowsForTab: ResolvedHeaderRow[];
  rows: ResolvedHeaderRow[];
  unmappedCount: number;
}

export interface ResolvedBlueprintView {
  blueprint: DeviceBlueprint;
  tier: HardwareTier;
  version: VersionProfile;
  methodMeta: CollectionMethodMeta;
  methodSupport: MethodSupportInfo;
  methodRequirements: ResolvedMethodRequirements;
  discoveryAuthCommands: ResolvedCommand[];
  dataCommands: ResolvedCommand[];
  allMethodDataCommands: ResolvedCommand[];
  selectedEndpointIds: Set<string>;
  activePermissions: ActivePermissionSummary;
  includeExtendedFields: boolean;
  commands: ResolvedCommand[];
  syntheticFiles: SyntheticFile[];
  allReportTabs: ResolvedReportTab[];
  reportTabs: ResolvedReportTab[];
  allResolvedHeaders: ResolvedHeaderRow[];
  activeTabNames: Set<string>;
  objectModelNodes: ObjectModelNode[];
  objectModelEdges: ObjectModelEdge[];
  traps: CollectionTrap[];
  clientChecklistMarkdown: string;
}
