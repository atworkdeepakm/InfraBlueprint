import type {
  CollectionCommand,
  CollectionMethodId,
  CollectionPurpose,
  DeviceBlueprint,
  ResolvedCommand,
} from '../types/blueprint';
import {
  COLLECTION_PURPOSE_META,
  getBaselineMethodRole,
  normalizeCommandScopeMeta,
} from './scopePermissionEngine';

export type DevicePartId =
  | 'system_control_plane'
  | 'hardware_physical'
  | 'logical_storage'
  | 'host_access_mapping'
  | 'compute_virtualization'
  | 'network_fabric'
  | 'identity_licensing'
  | 'backup_replication'
  | 'security_audit_health';

export interface DevicePartMeta {
  id: DevicePartId;
  label: string;
  shortLabel: string;
  layerDescription: string;
  badgeClass: string;
  activeChipClass: string;
}

export interface DecodedParam {
  param: string;
  meaning: string;
}

export interface LinkedReportSheet {
  sheetName: string;
  columnCount: number;
}

export interface WatchOutItem {
  kind: 'permission' | 'pagination' | 'trap' | 'schema' | 'version';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
}

export interface EndpointExplanation {
  devicePart: DevicePartMeta;
  plainSummary: string;
  decodedParams: DecodedParam[];
  linkedArtifacts: {
    rawFileName: string;
    hasSyntheticSample: boolean;
    sampleFormat?: 'json' | 'csv' | 'txt' | 'xml';
    reportSheets: LinkedReportSheet[];
  };
  watchOuts: WatchOutItem[];
}

export const DEVICE_PART_ORDER: DevicePartId[] = [
  'system_control_plane',
  'hardware_physical',
  'logical_storage',
  'host_access_mapping',
  'compute_virtualization',
  'network_fabric',
  'identity_licensing',
  'backup_replication',
  'security_audit_health',
];

export const DEVICE_PART_META: Record<DevicePartId, DevicePartMeta> = {
  system_control_plane: {
    id: 'system_control_plane',
    label: 'System & Control Plane',
    shortLabel: 'System',
    layerDescription:
      'Core appliance identity, OS/firmware version, cluster topology, and global management configuration.',
    badgeClass:
      'bg-slate-100 text-slate-700 ring-1 ring-slate-200/90 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700',
    activeChipClass:
      'bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-900 dark:border-slate-200',
  },
  hardware_physical: {
    id: 'hardware_physical',
    label: 'Hardware & Physical',
    shortLabel: 'Hardware',
    layerDescription:
      'Physical chassis, controllers, drives, enclosures, HBAs, SFP optics, power, and thermal components.',
    badgeClass:
      'bg-orange-50 text-orange-800 ring-1 ring-orange-200/80 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-800/70',
    activeChipClass:
      'bg-orange-600 text-white border-orange-600 dark:bg-orange-500 dark:text-slate-950 dark:border-orange-500',
  },
  logical_storage: {
    id: 'logical_storage',
    label: 'Logical Storage',
    shortLabel: 'Storage',
    layerDescription:
      'Provisioned capacity abstractions — volumes, LUNs, pools, aggregates, filesystems, shares, MTrees, buckets, and snapshots.',
    badgeClass:
      'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800/70',
    activeChipClass:
      'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:text-white dark:border-indigo-500',
  },
  host_access_mapping: {
    id: 'host_access_mapping',
    label: 'Host & Access Mapping',
    shortLabel: 'Host Access',
    layerDescription:
      'Server-to-storage connectivity — registered hosts, initiators, WWNs, SAN zones, LUN masking, and client ACLs.',
    badgeClass:
      'bg-cyan-50 text-cyan-800 ring-1 ring-cyan-200/80 dark:bg-cyan-950/60 dark:text-cyan-300 dark:ring-cyan-800/70',
    activeChipClass:
      'bg-cyan-600 text-white border-cyan-600 dark:bg-cyan-500 dark:text-slate-950 dark:border-cyan-500',
  },
  compute_virtualization: {
    id: 'compute_virtualization',
    label: 'Compute & Virtualization',
    shortLabel: 'Compute',
    layerDescription:
      'Virtual machines, hypervisors, cluster nodes, containers, CPU/RAM resources, OS services, and installed software.',
    badgeClass:
      'bg-violet-50 text-violet-800 ring-1 ring-violet-200/80 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800/70',
    activeChipClass:
      'bg-violet-600 text-white border-violet-600 dark:bg-violet-500 dark:text-white dark:border-violet-500',
  },
  network_fabric: {
    id: 'network_fabric',
    label: 'Network & Fabric',
    shortLabel: 'Network',
    layerDescription:
      'Interfaces, VLANs, routing tables, SAN/Ethernet switches, firewall rules, DNS/NAT, and transport connectors.',
    badgeClass:
      'bg-teal-50 text-teal-800 ring-1 ring-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/70',
    activeChipClass:
      'bg-teal-600 text-white border-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:border-teal-500',
  },
  identity_licensing: {
    id: 'identity_licensing',
    label: 'Identity & Licensing',
    shortLabel: 'Identity',
    layerDescription:
      'Directory users, groups, RBAC roles, enterprise apps, service principals, subscriptions, and SKU license assignments.',
    badgeClass:
      'bg-sky-50 text-sky-800 ring-1 ring-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/70',
    activeChipClass:
      'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500',
  },
  backup_replication: {
    id: 'backup_replication',
    label: 'Backup & Replication',
    shortLabel: 'Backup',
    layerDescription:
      'Data protection jobs, policies, save sets, replication targets, repositories, schedules, and recovery points.',
    badgeClass:
      'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/70',
    activeChipClass:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500',
  },
  security_audit_health: {
    id: 'security_audit_health',
    label: 'Security, Audit & Health',
    shortLabel: 'Security & Health',
    layerDescription:
      'Audit trails, sign-ins, alerts, compliance posture, encryption/KMS, performance telemetry, and service usage reports.',
    badgeClass:
      'bg-rose-50 text-rose-800 ring-1 ring-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/70',
    activeChipClass:
      'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:text-white dark:border-rose-500',
  },
};

const DEFAULT_PURPOSE_BY_PART: Record<DevicePartId, string> = {
  system_control_plane: 'core inventory baseline and platform governance',
  hardware_physical: 'hardware lifecycle, capacity, and physical health auditing',
  logical_storage: 'capacity sizing, thin-provisioning analysis, and migration planning',
  host_access_mapping: 'server-to-storage dependency mapping and cutover readiness',
  compute_virtualization: 'workload sizing, consolidation, and migration discovery',
  network_fabric: 'topology discovery, path redundancy, and connectivity validation',
  identity_licensing: 'identity governance, RBAC review, and license FinOps optimization',
  backup_replication: 'RPO/SLA verification, protection coverage, and recovery readiness',
  security_audit_health: 'security posture review, audit compliance, and operational health checks',
};

function hasWord(text: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(text));
}

function classifyDevicePart(
  command: ResolvedCommand | CollectionCommand,
  blueprint: DeviceBlueprint,
): DevicePartId {
  const cmdStr =
    'effectiveCommandOrPath' in command
      ? command.effectiveCommandOrPath
      : command.commandOrPath;
  const primaryText = `${cmdStr} ${command.targetFileName}`.toLowerCase();
  const fullText =
    `${cmdStr} ${command.targetFileName} ${command.description} ${command.feedsTabs.join(' ')}`.toLowerCase();

  // 1. Security, Audit & Health (check usage reports, audit logs, alerts, compliance, perf, encryption first)
  if (
    hasWord(primaryText, [
      /\bauditlog/,
      /\baudit[-_]?log/,
      /\bsignins?\b/,
      /\bsecurescores?\b/,
      /\balerts?\b/,
      /\bevents?\b/,
      /\bcompliance\b/,
      /\bhealth\b/,
      /\bperformance\b/,
      /\bperf\b/,
      /\bstats\b/,
      /\bmetrics?\b/,
      /\breports\//,
      /getoffice365|getmailboxusage|getsharepointsiteusage|getonedriveusage|getteamsuseractivity/,
      /\brisky/,
      /\bkmip\b|\bkms\b|\bencryption\b|\blockbox\b|\bretention[-_]?lock/,
      /\bserviceannouncement\b/,
      /\bsecurityconfig\b/,
    ])
  ) {
    return 'security_audit_health';
  }

  // 2. Identity & Licensing
  if (
    hasWord(primaryText, [
      /\busers?\b/,
      /\bgroups?\b/,
      /\bdirectoryroles?\b/,
      /\brolemanagement\b/,
      /\broles?\b/,
      /\bsubscribedskus?\b/,
      /\bskus?\b/,
      /\bsubscriptions?\b/,
      /\bapplications?\b/,
      /\bserviceprincipals?\b/,
      /\boauth2?/,
      /\bpim\b/,
      /\bconditionalaccess\b/,
      /\bidentity\b/,
      /\baduser\b|\badgroup\b|\bget-ad/,
      /\bdirectory[-_]?service/,
      /\badmins?\b/,
      /\bmailbox/,
      /\bteams\b/,
      /\bsites\b/,
      /\bdrives\b/,
      /\binboxrule\b/,
    ]) &&
    !(
      primaryText.includes('drives') &&
      blueprint.domainId !== 'cloud_identity'
    )
  ) {
    return 'identity_licensing';
  }

  // 3. Backup & Replication
  if (
    hasWord(primaryText, [
      /\bmminfo\b/,
      /\bnsradmin\b/,
      /\bsavesets?\b/,
      /\bbackups?\b/,
      /\breplications?\b/,
      /\bprotection[-_]?groups?\b/,
      /\brepositor(y|ies)\b/,
      /\bschedules?\b/,
      /\brecovery\b/,
      /\brestore\b/,
      /\bjukebox\b/,
      /\bddboost\b/,
      /\bbackupjobs?\b/,
      /\bjobs?\b/,
    ]) ||
    (blueprint.domainId === 'backup' &&
      hasWord(primaryText, [/\bpolic(y|ies)\b/, /\bworkflows?\b/, /\bactions?\b/, /\bdevices?\b/]))
  ) {
    return 'backup_replication';
  }

  // 4. Host & Access Mapping
  if (
    hasWord(primaryText, [
      /\bhosts?\b/,
      /\bhost[-_]?groups?\b/,
      /\binitiators?\b/,
      /\bmasking\b/,
      /\bzones?\b|\bzoneshow\b|\bcfgshow\b/,
      /\bflogi\b/,
      /\bnsshow\b/,
      /\bconnections?\b/,
      /\bigroups?\b/,
      /\bclients?\b/,
      /\blun[-_]?map/,
      /\bexport[-_]?polic/,
    ]) &&
    !hasWord(primaryText, [/\bvmhosts?\b|\besxi\b|\bhypervisor/])
  ) {
    return 'host_access_mapping';
  }

  // 5. Logical Storage
  if (
    hasWord(primaryText, [
      /\bvolumes?\b/,
      /get-volume/,
      /\bluns?\b/,
      /\bpools?\b/,
      /\bstoragepool/,
      /\baggregates?\b/,
      /\bfilesystems?\b/,
      /\bfilesys\b/,
      /\bshares?\b/,
      /\bexports?\b/,
      /\bmtrees?\b/,
      /\bbuckets?\b/,
      /\bdatastores?\b/,
      /\bsnapshots?\b/,
      /\bquotas?\b/,
      /\bqtrees?\b/,
      /\bcifs\b|\bnfs\b|\bsmb\b/,
      /\bdiskgroup/,
      /\blvm\b|\bvgs?\b|\blvs?\b/,
    ]) ||
    ((blueprint.domainId === 'storage_san' || blueprint.domainId === 'object_storage') &&
      hasWord(primaryText, [/\bpods?\b/, /\bcontainers?\b/]))
  ) {
    return 'logical_storage';
  }

  // 6. Hardware & Physical
  if (
    hasWord(primaryText, [
      /\bchassis\b/,
      /\bdrives?\b/,
      /\bdisks?\b/,
      /\bphysicaldisk/,
      /\benclosures?\b/,
      /\bcontrollers?\b/,
      /\bhardware\b/,
      /\bsfp\b|\btransceiver/,
      /\bbmc\b|\bidrac\b|\bilo\b/,
      /\bfans?\b|\bpsu\b|\bpower\b|\bthermal\b|\bsensors?\b/,
      /\bfru\b|\bshelf\b|\bshelves\b|\bdimm\b|\bhba\b/,
      /\bports?\b/,
    ]) &&
    !hasWord(primaryText, [/\bportgroups?\b|\btransport/])
  ) {
    return 'hardware_physical';
  }

  // 7. Compute & Virtualization
  if (
    hasWord(primaryText, [
      /\bvms?\b|\bvirtualmachines?\b|get-vm\b/,
      /\besxi\b|\bvmhosts?\b|\bhypervisors?\b/,
      /\bnodes?\b/,
      /\bpods?\b|\bcontainers?\b|\bdeployments?\b/,
      /\bcpu\b|\bprocessors?\b|\blscpu\b/,
      /\bmemory\b|\bram\b|\bfree\b/,
      /\bprocesses?\b|\bservices?\b|\bsystemctl\b/,
      /\bpackages?\b|\bsoftware\b|\bhotfix\b|\brpm\b|\bdpkg\b/,
      /get-computerinfo|\buname\b/,
    ])
  ) {
    return 'compute_virtualization';
  }

  // 8. Network & Fabric
  if (
    hasWord(primaryText, [
      /\binterfaces?\b/,
      /\bvlans?\b/,
      /\broutes?\b|\brouting\b/,
      /\bswitches?\b|\bswitchshow\b/,
      /\bfabric\b|\bfabricshow\b/,
      /\bfirewalls?\b/,
      /\bnat\b|\bdns\b|\btcp\b|\bnetstat\b/,
      /\bbgp\b|\bospf\b|\blldp\b|\bcdp\b|\barp\b/,
      /\bnetwork/,
      /\bsubnets?\b|\bvswitch\b|\bportgroups?\b/,
      /\btransportrule\b|\bconnector\b|\bdkim/,
    ]) ||
    (blueprint.domainId === 'network_san' && hasWord(primaryText, [/\bpolic(y|ies)\b/]))
  ) {
    return 'network_fabric';
  }

  // 9. System & Control Plane
  if (
    hasWord(primaryText, [
      /\borganization\b/,
      /\bdomains?\b/,
      /\bclusters?\b/,
      /\bsystems?\b|\bsysinfo\b/,
      /\bversion\b/,
      /\bconfig\b|\bconfiguration\b/,
      /\bsettings?\b/,
      /\barrays?\b|\bappliance\b/,
      /\bntp\b|\bsnmp\b|\buptime\b|\binfo\b/,
      /\blicenses?\b/,
    ])
  ) {
    return 'system_control_plane';
  }

  // Secondary check on fullText (description + feedsTabs)
  if (hasWord(fullText, [/\baudit\b|\bcompliance\b|\balert\b|\busage\b|\bsecurity\b/])) {
    return 'security_audit_health';
  }
  if (hasWord(fullText, [/\blicense\b|\bsku\b|\buser\b|\bgroup\b|\brole\b|\bentra\b/])) {
    return 'identity_licensing';
  }
  if (hasWord(fullText, [/\bbackup\b|\breplication\b|\bsaveset\b|\brecovery\b/])) {
    return 'backup_replication';
  }
  if (hasWord(fullText, [/\bvolume\b|\blun\b|\bpool\b|\bsnapshot\b|\bfilesystem\b|\bmtree\b/])) {
    return 'logical_storage';
  }
  if (hasWord(fullText, [/\bhost\b|\binitiator\b|\bwwn\b|\bzone\b|\bmasking\b/])) {
    return 'host_access_mapping';
  }
  if (hasWord(fullText, [/\bchassis\b|\bdrive\b|\bdisk\b|\bcontroller\b|\bhardware\b|\bsfp\b/])) {
    return 'hardware_physical';
  }
  if (hasWord(fullText, [/\bvm\b|\bhypervisor\b|\bcpu\b|\bmemory\b|\bprocess\b|\bservice\b/])) {
    return 'compute_virtualization';
  }
  if (hasWord(fullText, [/\binterface\b|\bvlan\b|\broute\b|\bswitch\b|\bfirewall\b|\bnetwork\b/])) {
    return 'network_fabric';
  }

  // Fallback to command.category if defined
  switch (command.category) {
    case 'capacity_storage':
      return 'logical_storage';
    case 'workloads_compute':
      return 'compute_virtualization';
    case 'network_connectivity':
      return 'network_fabric';
    case 'protection_backup':
      return 'backup_replication';
    case 'security_audit':
    case 'operations_jobs':
      return 'security_audit_health';
    case 'core_identity':
    case 'extended_config':
    default:
      return 'system_control_plane';
  }
}

function decodeParamsAndFlags(cmdStr: string): DecodedParam[] {
  const decoded: DecodedParam[] = [];
  const seen = new Set<string>();
  const add = (param: string, meaning: string) => {
    const key = param.toLowerCase();
    if (seen.has(key) || decoded.length >= 4) return;
    seen.add(key);
    decoded.push({ param, meaning });
  };

  // REST query string parameters
  const qIdx = cmdStr.indexOf('?');
  if (qIdx >= 0) {
    const queryStr = cmdStr.slice(qIdx + 1);
    const pairs = queryStr.split('&');
    for (const rawPair of pairs) {
      const [rawKey, rawVal = ''] = rawPair.split('=');
      const key = rawKey.trim();
      const val = rawVal.trim();
      const lowerKey = key.toLowerCase();
      if (!key) continue;
      if (lowerKey === '$select' || lowerKey === 'fields') {
        const fieldCount = val ? val.split(',').length : 0;
        add(
          `${key}=...`,
          fieldCount > 0
            ? `Restricts payload to ${fieldCount} specific field${fieldCount === 1 ? '' : 's'} to reduce response size`
            : 'Projects only requested JSON properties',
        );
      } else if (lowerKey === '$expand') {
        add(`${key}=${val || '...'}`, 'Inlines related child objects in a single API call');
      } else if (lowerKey === '$top' || lowerKey === 'limit' || lowerKey === 'max_records') {
        add(`${key}=${val}`, `Caps page size to ${val || 'N'} records per request`);
      } else if (lowerKey === '$filter' || lowerKey === 'filter') {
        add(`${key}=...`, 'Filters returned objects server-side before transfer');
      } else if (lowerKey === '$count') {
        add(`${key}=${val}`, 'Requests total matching record count in response metadata');
      } else if (lowerKey === 'continuation_token' || lowerKey === 'offset' || lowerKey === 'page') {
        add(`${key}=${val || '...'}`, 'Controls cursor/offset pagination across large result sets');
      } else if (lowerKey === 'format') {
        add(`${key}=${val}`, `Requests ${val.toUpperCase()} response encoding`);
      } else if (lowerKey === 'total_only' || lowerKey === 'destroyed') {
        add(`${key}=${val}`, `Toggles ${key.replace(/_/g, ' ')} inclusion (${val})`);
      }
    }
  }

  // OData function arguments like (period='D30')
  const periodMatch = cmdStr.match(/period=['"]?([A-Za-z0-9]+)['"]?/i);
  if (periodMatch) {
    const days = periodMatch[1].replace(/^D/i, '');
    add(
      `period='${periodMatch[1]}'`,
      `Aggregates rolling ${days}-day usage window`,
    );
  }

  // Common CLI / PowerShell flags
  if (/\s-avot\b/.test(cmdStr)) {
    add('-avot', 'Lists all save sets ordered by time with verbose details');
  }
  if (/\s-r\s+['"]?[^'"]+/.test(cmdStr) && /\bmminfo\b/i.test(cmdStr)) {
    add('-r <fields>', 'Selects exact report columns for structured CSV/text parsing');
  }
  if (/\s-q\s+/.test(cmdStr) && /\bmminfo\b/i.test(cmdStr)) {
    add('-q <query>', 'Filters save sets by time window, client, or status');
  }
  if (/ConvertTo-Json/i.test(cmdStr)) {
    add('ConvertTo-Json', 'Serializes PowerShell objects into structured JSON output');
  }
  if (/-ResultSize\s+Unlimited/i.test(cmdStr)) {
    add('-ResultSize Unlimited', 'Disables default 1,000-row Exchange Online cap');
  }
  if (/\s--all\b|\s-a\b/.test(cmdStr) && !cmdStr.includes('?')) {
    add('--all / -a', 'Includes all objects/records instead of default summary subset');
  }
  if (/\s-o\s+json\b|--output\s+json\b|--json\b/i.test(cmdStr)) {
    add('JSON output', 'Emits machine-readable JSON for reliable downstream parsing');
  }

  return decoded;
}

function buildPlainSummary(
  command: ResolvedCommand | CollectionCommand,
  devicePart: DevicePartMeta,
  blueprint: DeviceBlueprint,
): string {
  const cmdStr =
    'effectiveCommandOrPath' in command
      ? command.effectiveCommandOrPath
      : command.commandOrPath;
  const rawDesc = (
    ('versionNote' in command && command.versionNote) ||
    command.description ||
    ''
  ).trim();

  // Sentence 1: What it collects
  let sentence1: string;
  if (rawDesc.length >= 12) {
    const normalized = rawDesc.endsWith('.') ? rawDesc : `${rawDesc}.`;
    sentence1 = normalized;
  } else {
    const verb = command.httpMethod ? `Queries ${command.httpMethod} ${cmdStr}` : `Runs \`${cmdStr}\``;
    sentence1 = `${verb} against the ${blueprint.deviceFamily} ${devicePart.label.toLowerCase()} layer.`;
  }

  // Sentence 2: Which layer & engineering purpose
  const meaningfulPurposes = (command.purposes ?? []).filter(
    (p): p is CollectionPurpose => p !== 'least_core' && p !== 'all_readonly',
  );
  let purposePhrase: string;
  if (meaningfulPurposes.length > 0) {
    const labels = meaningfulPurposes
      .slice(0, 3)
      .map((p) => COLLECTION_PURPOSE_META[p]?.label ?? p);
    purposePhrase =
      labels.length === 1
        ? labels[0]
        : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
  } else {
    purposePhrase = DEFAULT_PURPOSE_BY_PART[devicePart.id];
  }

  const sentence2 = `Touches the ${devicePart.label} layer to support ${purposePhrase}.`;
  return `${sentence1} ${sentence2}`;
}

function resolveLinkedArtifacts(
  command: ResolvedCommand | CollectionCommand,
  blueprint: DeviceBlueprint,
  activeMethod: CollectionMethodId,
): EndpointExplanation['linkedArtifacts'] {
  const rawFileName = command.targetFileName || command.cliOutputFileName || 'output.json';
  const rawLower = rawFileName.toLowerCase();
  const cliLower = command.cliOutputFileName?.toLowerCase();
  const cmdStr =
    'effectiveCommandOrPath' in command
      ? command.effectiveCommandOrPath
      : command.commandOrPath;
  const cmdBase = cmdStr.split('?')[0].toLowerCase();

  // Match synthetic sample file
  const exactMethodSample = blueprint.syntheticFiles.find(
    (f) =>
      f.method === activeMethod &&
      (f.fileName.toLowerCase() === rawLower ||
        (cliLower ? f.fileName.toLowerCase() === cliLower : false)),
  );
  const anyMethodSample =
    exactMethodSample ??
    blueprint.syntheticFiles.find(
      (f) =>
        f.fileName.toLowerCase() === rawLower ||
        (cliLower ? f.fileName.toLowerCase() === cliLower : false),
    );

  // Count report columns per sheet referencing this command or its raw file
  const sheetCounts = new Map<string, number>();

  for (const h of blueprint.reportHeaders) {
    const fileMatches =
      h.fileName.toLowerCase() === rawLower ||
      (h.cliFileName && h.cliFileName.toLowerCase() === rawLower) ||
      (cliLower !== undefined &&
        (h.fileName.toLowerCase() === cliLower ||
          (h.cliFileName && h.cliFileName.toLowerCase() === cliLower)));
    const endpointMatches =
      Boolean(h.baselineCommandOrEndpoint) &&
      h.baselineCommandOrEndpoint!.toLowerCase().includes(cmdBase);

    if (fileMatches || endpointMatches) {
      sheetCounts.set(h.reportName, (sheetCounts.get(h.reportName) ?? 0) + 1);
    }
  }

  // Ensure explicitly declared feedsTabs / unlocksSheets are also represented
  const declaredSheets = new Set<string>([
    ...(command.feedsTabs ?? []),
    ...(command.unlocksSheets ?? []),
  ]);
  for (const sheetName of declaredSheets) {
    if (!sheetCounts.has(sheetName)) {
      const tabTotal = blueprint.reportHeaders.filter(
        (h) => h.reportName === sheetName,
      ).length;
      sheetCounts.set(sheetName, tabTotal);
    }
  }

  const reportSheets: LinkedReportSheet[] = Array.from(sheetCounts.entries())
    .map(([sheetName, columnCount]) => ({ sheetName, columnCount }))
    .sort((a, b) => b.columnCount - a.columnCount || a.sheetName.localeCompare(b.sheetName));

  return {
    rawFileName,
    hasSyntheticSample: Boolean(anyMethodSample && !anyMethodSample.isPlaceholder),
    sampleFormat: anyMethodSample?.format,
    reportSheets,
  };
}

function buildWatchOuts(
  command: ResolvedCommand | CollectionCommand,
  blueprint: DeviceBlueprint,
  activeMethod: CollectionMethodId,
  linkedArtifacts: EndpointExplanation['linkedArtifacts'],
): WatchOutItem[] {
  const watchOuts: WatchOutItem[] = [];
  const baselineRole = getBaselineMethodRole(blueprint, activeMethod);
  const scopeMeta = normalizeCommandScopeMeta(command, baselineRole);

  // 1. Permission / RBAC scope watch-out
  if (scopeMeta.permissionTier === 'elevated_optional') {
    watchOuts.push({
      kind: 'permission',
      severity: 'critical',
      title: `Elevated Role Required: ${scopeMeta.requiredPermissions.join(', ')}`,
      detail:
        scopeMeta.permissionNote ??
        'Requires additional or privileged permissions beyond the baseline read-only account.',
    });
  } else if (scopeMeta.permissionTier === 'multi_readonly') {
    watchOuts.push({
      kind: 'permission',
      severity: 'warning',
      title: `Additional Read-Only Scope: ${scopeMeta.requiredPermissions.join(', ')}`,
      detail:
        scopeMeta.permissionNote ??
        'Requires an extra read-only role or API scope beyond core baseline access.',
    });
  } else if (scopeMeta.permissionNote) {
    watchOuts.push({
      kind: 'permission',
      severity: 'info',
      title: `Permission Scope: ${scopeMeta.requiredPermissions.join(', ')}`,
      detail: scopeMeta.permissionNote,
    });
  }

  // 2. Version / availability override
  if ('effectiveStatus' in command && command.effectiveStatus !== 'available') {
    watchOuts.push({
      kind: 'version',
      severity: command.effectiveStatus === 'unavailable' ? 'critical' : 'warning',
      title: `Version Status: ${command.effectiveStatus.toUpperCase()}`,
      detail:
        command.versionNote ??
        'Behavior differs or is unavailable on the selected OS/firmware version track.',
    });
  }

  // 3. Pagination / CSV notes
  if (command.paginationNotes) {
    watchOuts.push({
      kind: 'pagination',
      severity: 'info',
      title: 'Pagination / Output Handling',
      detail: command.paginationNotes,
    });
  }

  // 4. Schema pending notice
  if (command.schemaStatus === 'endpoint_verified') {
    watchOuts.push({
      kind: 'schema',
      severity: 'info',
      title: 'URI Verified • Schema Pending',
      detail:
        'Endpoint URI is verified from vendor documentation; field-level raw payload sample is pending live capture.',
    });
  }

  // 5. Relevant blueprint traps (matched by affectedFiles or affectedTabs, capped to top 2)
  const rawLower = linkedArtifacts.rawFileName.toLowerCase();
  const sheetSet = new Set(
    linkedArtifacts.reportSheets.map((s) => s.sheetName.toLowerCase()),
  );

  const matchedTraps = blueprint.traps.filter((trap) => {
    const fileHit = trap.affectedFiles.some(
      (f) => f.toLowerCase() === rawLower || rawLower.includes(f.toLowerCase()),
    );
    const tabHit = trap.affectedTabs.some((t) => sheetSet.has(t.toLowerCase()));
    return fileHit || tabHit;
  });

  for (const trap of matchedTraps.slice(0, 2)) {
    watchOuts.push({
      kind: 'trap',
      severity: trap.severity,
      title: `Trap #${trap.number}: ${trap.title}`,
      detail: trap.detail,
    });
  }

  return watchOuts;
}

export function explainEndpoint(
  command: ResolvedCommand | CollectionCommand,
  blueprint: DeviceBlueprint,
  activeMethod: CollectionMethodId,
): EndpointExplanation {
  const partId = classifyDevicePart(command, blueprint);
  const devicePart = DEVICE_PART_META[partId];
  const cmdStr =
    'effectiveCommandOrPath' in command
      ? command.effectiveCommandOrPath
      : command.commandOrPath;
  const plainSummary = buildPlainSummary(command, devicePart, blueprint);
  const decodedParams = decodeParamsAndFlags(cmdStr);
  const linkedArtifacts = resolveLinkedArtifacts(command, blueprint, activeMethod);
  const watchOuts = buildWatchOuts(command, blueprint, activeMethod, linkedArtifacts);

  return {
    devicePart,
    plainSummary,
    decodedParams,
    linkedArtifacts,
    watchOuts,
  };
}
