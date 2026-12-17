import type { DeviceBlueprint } from '../types/blueprint';

type BlueprintTrap = DeviceBlueprint['traps'][number];

export interface FieldLookupRecord {
  id: string;
  headerId?: string;
  deviceId: string;
  deviceName: string;
  brand: string;
  domainLabel: string;
  reportName: string;
  mainColumnName: string;
  columnName: string;
  rawFieldPath: string;
  fileName: string;
  commandOrEndpoint: string;
  metricUnitType: string;
  logicsIfAny: string;
  sourceType: 'on_device' | 'derived' | 'external_db';
}

export interface CompactFieldItem {
  d: string;
  s: string;
  m?: string;
  c: string;
  rp: string;
  f: string;
  cmd?: string;
  u?: string;
  l?: string;
  st?: 'd' | 'e';
}

export interface CompactFieldLookupBundle {
  /** Device lookup table: deviceId -> [deviceName, brand, domainLabel] */
  d: Record<string, [string, string, string]>;
  i: CompactFieldItem[];
}

export type FieldGranularityKind =
  | 'summary_total'
  | 'per_item'
  | 'external_reference';

export interface PlainEnglishFieldExplanation {
  whatItIs: string;
  whyPresented: string;
  whereItComesFrom: {
    isExternalReference: boolean;
    commandOrEndpoint: string;
    rawFileName: string;
    rawFieldName: string;
    externalBadgeLabel: string;
  };
  simpleEnglishRule: string;
  quickManualCheck: string;
  whatToCheck: {
    healthyValue: string;
    commonTrap: string;
  };
  granularity: {
    kind: FieldGranularityKind;
    label: string;
    beginnerHint: string;
  };
  isAutoDrafted: boolean;
  relevantTraps: string[];
  rawToReportFlow: {
    rawFileName: string;
    rawKey: string;
    sampleRawValue: string;
    simpleRule: string;
    expectedReportValue: string;
    isExternal: boolean;
  };
  beginnerChecklist: Array<{
    id: string;
    title: string;
    check: string;
  }>;
}

export interface ReportPositionNeighbor {
  headerId: string;
  columnName: string;
  isTarget: boolean;
  samples: string[];
}

export interface ReportPositionContext {
  sheetName: string;
  colIndex: number; // 1-based
  totalCols: number;
  resolvedHeaderId: string;
  neighbors: ReportPositionNeighbor[];
  sampleRowCount: number;
}

export interface RawSourceSnippetLine {
  lineNum: number;
  text: string;
  isMatch: boolean;
}

export interface RawSourceSnippet {
  fileName: string;
  format: string;
  leafKey: string;
  lines: RawSourceSnippetLine[];
}

const EXTERNAL_BADGE_LABEL =
  'External Reference / Not Collected Directly From Device';

function cleanStr(val: string | undefined, maxLen: number): string {
  if (!val) return '';
  const collapsed = val.replace(/\s+/g, ' ').trim();
  return collapsed.length > maxLen ? `${collapsed.slice(0, maxLen - 1)}…` : collapsed;
}

export function compactFieldLookupIndex(
  records: FieldLookupRecord[],
): CompactFieldLookupBundle {
  const deviceTable: Record<string, [string, string, string]> = {};
  const items: CompactFieldItem[] = [];

  for (const r of records) {
    if (!deviceTable[r.deviceId]) {
      deviceTable[r.deviceId] = [
        cleanStr(r.deviceName, 80),
        cleanStr(r.brand, 50),
        cleanStr(r.domainLabel, 50),
      ];
    }
    const item: CompactFieldItem = {
      d: r.deviceId,
      s: cleanStr(r.reportName, 60),
      c: cleanStr(r.columnName, 80),
      rp: cleanStr(r.rawFieldPath, 100),
      f: cleanStr(r.fileName, 80),
    };
    const mainCol = cleanStr(r.mainColumnName, 60);
    if (mainCol && mainCol !== item.c) item.m = mainCol;
    const cmd = cleanStr(r.commandOrEndpoint, 120);
    if (cmd) item.cmd = cmd;
    const unit = cleanStr(r.metricUnitType, 28);
    if (unit && unit !== 'String') item.u = unit;
    const logic = cleanStr(r.logicsIfAny, 140);
    if (logic && logic !== '—' && logic !== '-' && logic.toLowerCase() !== 'direct') {
      item.l = logic;
    }
    if (r.sourceType === 'derived') item.st = 'd';
    else if (r.sourceType === 'external_db') item.st = 'e';
    items.push(item);
  }

  return { d: deviceTable, i: items };
}

export function hydrateCompactFieldIndex(
  bundle: CompactFieldLookupBundle,
): FieldLookupRecord[] {
  const table = bundle.d ?? {};
  const items = bundle.i ?? [];
  return items.map((c, idx) => {
    const dev = table[c.d] ?? [c.d, '', ''];
    return {
      id: `fld::${c.d}::${idx}`,
      deviceId: c.d,
      deviceName: dev[0],
      brand: dev[1],
      domainLabel: dev[2],
      reportName: c.s,
      mainColumnName: c.m ?? c.c,
      columnName: c.c,
      rawFieldPath: c.rp,
      fileName: c.f,
      commandOrEndpoint: c.cmd ?? '',
      metricUnitType: c.u ?? 'String',
      logicsIfAny: c.l ?? '',
      sourceType:
        c.st === 'e' ? 'external_db' : c.st === 'd' ? 'derived' : 'on_device',
    };
  });
}

function isExternalField(record: FieldLookupRecord): boolean {
  if (record.sourceType === 'external_db') return true;
  const combined =
    `${record.fileName} ${record.rawFieldPath} ${record.reportName}`.toLowerCase();
  return (
    combined.includes('external master db') ||
    combined.includes('external_db') ||
    combined.includes('n/a (external') ||
    combined.includes('vendor lifecycle') ||
    combined.includes('cve master')
  );
}

const GRANULARITY_LABELS: Record<FieldGranularityKind, string> = {
  summary_total: 'Summary / Tenant Total',
  per_item: 'Per-Item Row',
  external_reference: 'External Reference',
};

function isSummaryTotalField(record: FieldLookupRecord): boolean {
  const col = (record.columnName || '').trim();
  const colLower = col.toLowerCase();
  const rawPath = (record.rawFieldPath || '').trim();
  const rawLower = rawPath.toLowerCase();
  const fileLower = (record.fileName || '').toLowerCase();
  const cmdLower = (record.commandOrEndpoint || '').toLowerCase();
  const sheetLower = (record.reportName || '').toLowerCase();
  const unitLower = (record.metricUnitType || '').toLowerCase();
  const endpointAndFile = `${fileLower} ${cmdLower}`;

  // Pure date, timestamp, or identifier columns are never aggregate count totals
  const isDateOrIdCol =
    unitLower === 'date' ||
    unitLower === 'timestamp' ||
    unitLower === 'epoch s' ||
    /\b(date|time|timestamp|upn|user principal name|display name|email address|uuid|guid)\b/.test(
      colLower,
    );
  if (isDateOrIdCol) return false;

  // Explicit column or raw key aggregate count patterns
  const hasAggregateCol =
    /\b(user\s*count|active\s*user\s*count|total\s+.*count|prepaid\s*units|consumed\s*units|enabled\s*units|suspended\s*units|warning\s*units)\b/.test(
      colLower,
    ) ||
    /(^|[._])total_[a-z0-9_]*_count\b/.test(rawLower) ||
    /\b(total[A-Z][a-zA-Z0-9]*Count|userCount|activeUserCount|compliantDeviceCount|nonCompliantDeviceCount|conflictDeviceCount|errorDeviceCount|configManagerCount|coManagedDeviceCount|intuneDeviceCount|tenantAttachDeviceCount|deviceWithoutCloudIdentityCount|unsupportedOSversionDeviceCount|compliantUserCount|allowedDeviceCount|blockedDeviceCount|quarantinedDeviceCount|unavailableDeviceCount)\b/.test(
      rawPath,
    ) ||
    /\b(tenant|cluster|org|organization|overall|summary|total)\b.*\b(count|users|mailboxes|devices|licenses|seats|alerts|sites|groups|vms|hosts|volumes)\b/.test(
      colLower,
    );
  if (hasAggregateCol) return true;

  // Endpoint / file / sheet indicates aggregate summary or counts (not per-item detail)
  const isDetailEndpoint =
    /(userdetail|detail|users\.json|mailboxes\.json|devices\.json)/.test(
      endpointAndFile,
    );
  const hasSummarySource =
    !isDetailEndpoint &&
    /(get[a-z0-9]*counts|activitycounts|usercounts|groupcounts|summariz|summary)/.test(
      endpointAndFile,
    );
  const hasSummarySheet = /\bsummary\b/.test(sheetLower);
  const isCountOrMetricCol =
    unitLower === 'count' ||
    unitLower === 'integer' ||
    unitLower === 'float' ||
    /\b(count|counts|total|sum|units|active|inactive)\b/.test(colLower);

  return (hasSummarySource || hasSummarySheet) && isCountOrMetricCol;
}

function classifyGranularity(
  record: FieldLookupRecord,
  isExternal: boolean,
): { kind: FieldGranularityKind; label: string; beginnerHint: string } {
  if (isExternal) {
    return {
      kind: 'external_reference',
      label: GRANULARITY_LABELS.external_reference,
      beginnerHint:
        'Looked up from an external vendor lifecycle or security catalog using model or version details — not collected live from the device.',
    };
  }
  if (isSummaryTotalField(record)) {
    return {
      kind: 'summary_total',
      label: GRANULARITY_LABELS.summary_total,
      beginnerHint:
        'This is a single rolled-up total across the whole tenant, cluster, or policy scope — it tells you how many overall, and cannot list individual inactive accounts, mailboxes, or objects.',
    };
  }
  return {
    kind: 'per_item',
    label: GRANULARITY_LABELS.per_item,
    beginnerHint:
      'Each row on this sheet represents one individual user, mailbox, device, volume, or rule so you can inspect and filter specific items.',
  };
}

function buildWhatItIs(
  record: FieldLookupRecord,
  isExternal: boolean,
  granularityKind: FieldGranularityKind,
): { whatItIs: string; isAutoDrafted: boolean } {
  const col = record.columnName.trim();
  const sheet = record.reportName.trim();
  const leaf = extractLeafKeyFromPath(record.rawFieldPath);
  const colAndLeaf = `${col} ${leaf}`.toLowerCase();
  const unitLower = (record.metricUnitType || '').trim().toLowerCase();

  if (isExternal) {
    if (/cve|vulnerab|advisory|cvss/.test(colAndLeaf)) {
      return {
        whatItIs: `Known security vulnerability or advisory rating matched to the ${record.deviceName} software version on the ${sheet} sheet.`,
        isAutoDrafted: false,
      };
    }
    if (/eol|eos|end of|support|lifecycle/.test(colAndLeaf)) {
      return {
        whatItIs: `Vendor end-of-life or end-of-support milestone date for this ${record.deviceName} model or OS version.`,
        isAutoDrafted: false,
      };
    }
    return {
      whatItIs: `External reference attribute ("${col}") enriched from a master catalog for the ${sheet} sheet.`,
      isAutoDrafted: false,
    };
  }

  if (granularityKind === 'summary_total') {
    return {
      whatItIs: `A tenant- or device-wide summary total ("${col}") reporting an aggregate count across ${record.deviceName} on the ${sheet} sheet — this is a total number, NOT an individual user, mailbox, or object row.`,
      isAutoDrafted: false,
    };
  }

  if (/serial|service tag|asset tag|part number|chassis id/.test(colAndLeaf)) {
    return {
      whatItIs: `The unique hardware serial number or asset identifier for this ${record.deviceName} component on the ${sheet} sheet.`,
      isAutoDrafted: false,
    };
  }
  if (/version|firmware|os |ddos|purity|ontap|build|release/.test(colAndLeaf)) {
    return {
      whatItIs: `The running software, operating system, or firmware version reported by ${record.deviceName}.`,
      isAutoDrafted: false,
    };
  }
  if (/license|sku|subscription|entitlement|seat|plan|shelfware|prepaid|consumed/.test(colAndLeaf)) {
    return {
      whatItIs: `Subscription or license detail ("${col}") tracking purchased, assigned, or unused entitlements on ${record.deviceName}.`,
      isAutoDrafted: false,
    };
  }
  if (/dedup|compression|reduction|data reduction|savings|cleanable/.test(colAndLeaf)) {
    return {
      whatItIs: `Storage efficiency metric ("${col}") showing how much space is saved through deduplication, compression, or cleanup.`,
      isAutoDrafted: false,
    };
  }
  if (
    /capacity|used|free|available|allocated|provisioned|total size|raw|usable|space|quota|gib|tb|gb|mib|mb|bytes|blocks/.test(
      colAndLeaf,
    ) ||
    ['gb', 'gib', 'tb', 'tib', 'mb', 'mib', 'kb', 'kib', '512b blocks'].includes(unitLower)
  ) {
    return {
      whatItIs: `Storage capacity measurement ("${col}") showing how much space is provisioned, used, or remaining on the ${sheet} sheet.`,
      isAutoDrafted: false,
    };
  }

  // Check dates, timestamps, and durations BEFORE identity or object nouns
  if (
    /\b(date|time|datetime|timestamp|created|modified|updated|deleted|refresh|last|expir|age|days|uptime|duration)\b/.test(
      colAndLeaf,
    ) ||
    ['date', 'timestamp', 'epoch s', 'days', 'minutes', 'seconds'].includes(unitLower)
  ) {
    if (/refresh/.test(colAndLeaf)) {
      return {
        whatItIs: `Report refresh date ("${col}") showing when ${record.deviceName} generated this ${sheet} data.`,
        isAutoDrafted: false,
      };
    }
    if (/deleted/.test(colAndLeaf)) {
      return {
        whatItIs: `Deletion date ("${col}") recording when this ${sheet} item was deleted (blank if still active).`,
        isAutoDrafted: false,
      };
    }
    return {
      whatItIs: `Timestamp or age indicator ("${col}") recording when this ${sheet} item was created, last active, or scheduled to expire.`,
      isAutoDrafted: false,
    };
  }

  // Check counters, telemetry, and activity metrics BEFORE identity nouns
  if (
    /\b(count|counts|total|number of|activity|score|rate|latency|iops|throughput|bandwidth|percent|utilization|temperature|temp|watt|volt|rpm|frequency)\b/.test(
      colAndLeaf,
    ) ||
    [
      'count',
      'integer',
      'float',
      'percent',
      'percentage',
      'score',
      'celsius',
      'watts',
      'volts',
      'rpm',
      'mbps',
      'gbps',
      'kbps',
      'mhz',
      'dbm',
      'uw',
      'nm',
    ].includes(unitLower)
  ) {
    return {
      whatItIs: `Numeric metric or activity counter ("${col}") measuring usage, quantity, performance, or score for this ${sheet} row.`,
      isAutoDrafted: false,
    };
  }

  if (
    unitLower === 'boolean' ||
    /^(is |has |allow|enable|disable|require|block|enforce|is_|has_)/i.test(col)
  ) {
    return {
      whatItIs: `Yes or No status flag ("${col}") showing whether this setting or condition is active on ${record.deviceName}.`,
      isAutoDrafted: false,
    };
  }

  if (/wwn|wwpn|wwnn|iqn|initiator|masking|host group|zone|flogi|port/.test(colAndLeaf) || unitLower === 'wwn') {
    return {
      whatItIs: `Connectivity or host-access identifier ("${col}") showing how servers, ports, or fabric paths attach to ${record.deviceName}.`,
      isAutoDrafted: false,
    };
  }
  if (/backup|saveset|job|policy|schedule|rpo|retention|recovery|replication|clone/.test(colAndLeaf)) {
    return {
      whatItIs: `Data protection detail ("${col}") tracking backup jobs, protection policies, retention windows, or replication targets.`,
      isAutoDrafted: false,
    };
  }
  if (
    /\b(ip|ipv4|ipv6|mac|vlan|subnet|gateway|dns|fqdn|hostname|interface|nic|route|firewall|nat|vip|cidr)\b/.test(
      colAndLeaf,
    ) ||
    ['ip', 'mac', 'uri'].includes(unitLower)
  ) {
    return {
      whatItIs: `Network configuration detail ("${col}") identifying addresses, interfaces, VLANs, or routing rules on ${record.deviceName}.`,
      isAutoDrafted: false,
    };
  }
  if (/volume|lun|pool|aggregate|mtree|datastore|filesystem|share|export|bucket|snapshot|disk|drive|controller|enclosure/.test(colAndLeaf)) {
    return {
      whatItIs: `Logical or physical storage detail ("${col}") describing a volume, pool, share, disk, or snapshot on the ${sheet} sheet.`,
      isAutoDrafted: false,
    };
  }
  if (/cpu|vcpu|core|memory|ram|vm|hypervisor|cluster|node|esxi|host/.test(colAndLeaf)) {
    return {
      whatItIs: `Compute or virtualization resource detail ("${col}") describing servers, VMs, cluster nodes, CPU, or memory allocation.`,
      isAutoDrafted: false,
    };
  }
  if (/alert|event|health|status|state|compliance|error|warning|failed|severity/.test(colAndLeaf)) {
    return {
      whatItIs: `Operational health or compliance indicator ("${col}") showing the current state or any open warnings on ${record.deviceName}.`,
      isAutoDrafted: false,
    };
  }
  if (
    /\b(user|users|group|groups|role|roles|admin|mfa|conditional|signin|sign-in|principal|app|application|owner|upn|email|mailbox|display name|account|tenant|domain)\b/.test(
      colAndLeaf,
    )
  ) {
    return {
      whatItIs: `Identity or access detail ("${col}") describing a user account, group, admin role, mailbox, or enterprise application on the ${sheet} sheet.`,
      isAutoDrafted: false,
    };
  }
  if (/\b(model|manufacturer|vendor|brand|chassis|hardware|platform|product)\b/.test(colAndLeaf)) {
    return {
      whatItIs: `Hardware or platform model attribute ("${col}") identifying the ${record.deviceName} product type on the ${sheet} sheet.`,
      isAutoDrafted: false,
    };
  }
  if (/\b(region|location|site|datacenter|availability zone|rack|room|country)\b/.test(colAndLeaf)) {
    return {
      whatItIs: `Location or placement detail ("${col}") showing the site, region, or datacenter for this ${sheet} item.`,
      isAutoDrafted: false,
    };
  }
  if (/\b(protocol|transport|encryption|cipher|tls|ssl|auth|authentication)\b/.test(colAndLeaf)) {
    return {
      whatItIs: `Protocol or security setting ("${col}") describing how connections or authentication work on ${record.deviceName}.`,
      isAutoDrafted: false,
    };
  }
  if (/\b(description|summary|notes|comment|reason|message|title)\b/.test(colAndLeaf)) {
    return {
      whatItIs: `Descriptive text ("${col}") explaining the purpose, note, or details for this ${sheet} entry.`,
      isAutoDrafted: false,
    };
  }
  if (/\b(id|uuid|guid|identifier|key|name|label|alias|tier|type|category|mode)\b/.test(colAndLeaf)) {
    return {
      whatItIs: `Object identifier or classification ("${col}") naming or categorizing this ${sheet} item on ${record.deviceName}.`,
      isAutoDrafted: false,
    };
  }

  return {
    whatItIs: `Derived from raw field metadata for "${col}" on the ${sheet} sheet — confirm exact meaning in the vendor doc.`,
    isAutoDrafted: true,
  };
}

function buildWhyPresented(
  record: FieldLookupRecord,
  isExternal: boolean,
  granularityKind: FieldGranularityKind,
): string {
  const leaf = extractLeafKeyFromPath(record.rawFieldPath);
  const colAndLeaf = `${record.columnName} ${leaf}`.toLowerCase();
  const sheetLower = record.reportName.toLowerCase();

  if (isExternal) {
    if (/cve|vulnerab|advisory/.test(colAndLeaf)) {
      return 'Helps security and operations teams spot unpatched versions that need urgent upgrades.';
    }
    return 'Helps planners flag aging hardware or unsupported OS versions before renewal or migration.';
  }
  if (granularityKind === 'summary_total') {
    return 'Gives planners and operators a fast overall count to gauge tenant or device scale before drilling into per-item detail sheets.';
  }
  if (/license|sku|subscription|unused|unassigned|disabled|shelfware|expir/.test(colAndLeaf)) {
    return 'Helps FinOps and IT teams reclaim unused licenses, avoid renewal surprises, and right-size spending.';
  }
  if (/capacity|used|free|available|provisioned|space|dedup|compression|reduction|cleanable|quota/.test(colAndLeaf)) {
    return 'Helps architects spot capacity risk, measure storage efficiency, and size target hardware accurately.';
  }
  if (/wwn|initiator|masking|zone|host|client|connection|export|share|datastore/.test(colAndLeaf)) {
    return 'Maps server and application dependencies so nothing breaks during cutover or storage migration.';
  }
  if (/backup|job|rpo|retention|replication|policy|schedule|failed/.test(colAndLeaf)) {
    return 'Verifies that workloads meet backup SLA and RPO targets and highlights unprotected or failing jobs.';
  }
  if (/admin|role|mfa|conditional|risky|audit|compliance|encryption|forward|rule|security|certificate/.test(colAndLeaf)) {
    return 'Supports security audits by highlighting privileged access sprawl, misconfigurations, or compliance gaps.';
  }
  if (/version|firmware|os |model|serial|chassis|drive|disk|hardware|controller|fan|psu/.test(colAndLeaf)) {
    return 'Establishes an accurate asset baseline for lifecycle planning, vendor support checks, and refresh sizing.';
  }
  if (/ip |vlan|subnet|interface|dns|route|firewall|port|switch|fabric/.test(colAndLeaf)) {
    return 'Documents network topology and connectivity rules needed for troubleshooting and migration cutover.';
  }
  if (/alert|health|status|state|uptime|error|warning/.test(colAndLeaf)) {
    return 'Gives engineers a quick operational health check to catch active faults before making changes.';
  }
  if (/date|time|refresh|deleted|last/.test(`${colAndLeaf} ${sheetLower}`)) {
    return `Helps reviewers verify how fresh the ${record.reportName} data is and spot inactive or recently deleted items.`;
  }
  return `Provides clear visibility into ${record.reportName} configuration so teams can audit, size, and plan safely.`;
}

// Hard safety guard: never allow raw SQL, regex literals, or byte-divisor math in Simple English Rule
const FORBIDDEN_TECHNICAL_PATTERN =
  /\b(SELECT\s+|LEFT\s+JOIN|INNER\s+JOIN|RIGHT\s+JOIN|OUTER\s+JOIN|JOIN\s+\w+\s+ON|COALESCE\s*\(|CASE\s+WHEN|GROUP\s+BY|ORDER\s+BY|CAST\s*\(|CONCAT\s*\(|NVL\s*\()\b|1024\s*\^|1024\s*\*\*|1073741824|1048576|1000\s*\^|\/\s*1024|\*\s*512|>>\s*\d+|\/[^/\s]{2,}\/[gimsuy]*/i;

function buildSimpleEnglishRule(
  record: FieldLookupRecord,
  isExternal: boolean,
): string {
  if (isExternal) {
    return 'Looked up from an external vendor reference catalog using the device model or software version, rather than pulled directly from the device.';
  }

  const logic = (record.logicsIfAny || '').trim();
  const unit = (record.metricUnitType || '').trim();
  const combined = `${logic} ${unit} ${record.columnName}`.toLowerCase();

  // Blank or explicit 1:1 direct copy
  if (
    !logic ||
    logic === '—' ||
    logic === '-' ||
    /^direct(\s+1:1)?(\s+mapping|\s+copy|\s+pull)?\.?$/i.test(logic) ||
    /^none\.?$/i.test(logic) ||
    /^raw\s+value\.?$/i.test(logic)
  ) {
    if (record.sourceType === 'derived') {
      return 'Summarized from the collected raw data for this item so it is easy to read on the report.';
    }
    return 'Shown directly as it appears in the raw log. If the raw log is empty, this stays blank.';
  }

  // Byte / storage unit conversion
  if (
    /1024|1073741824|1048576|1000\^|bytes|512b|512\s*byte|mib|gib|tib|kilobyte|megabyte|gigabyte|terabyte/.test(
      combined,
    ) &&
    /divid|convert|\/|gib|gb|tb|tib|mb|mib|bytes|blocks/.test(combined)
  ) {
    if (/tb|tib|terabyte/.test(combined)) {
      return 'Converted from raw storage bytes into human-readable terabytes for display.';
    }
    if (/mb|mib|megabyte/.test(combined)) {
      return 'Converted from raw storage bytes into human-readable megabytes for display.';
    }
    return 'Converted from raw storage bytes into human-readable gigabytes for display.';
  }

  // Percentage or efficiency ratio
  if (/%|percent|ratio|utilization|dedup|compression|reduction|efficiency/.test(combined) && /\/|\*|calc|comput|ratio|percent/.test(combined)) {
    return 'Calculated as a simple percentage or efficiency ratio from the collected capacity numbers.';
  }

  // Cross-file join / ID lookup
  if (/\bjoin\b|lookup|matched|cross-ref|resolve.*id|guid|skuId|mapped\s+from|subtracting\s+disabled/i.test(logic)) {
    return 'Matched across two collected raw files using a shared identifier so the report shows a readable name or count instead of an internal ID.';
  }

  // Count / sum / aggregation
  if (/\bcount\b|\bsum\b|\btotal\b|length|number\s+of|aggregat/i.test(logic) || unit === 'Count') {
    return 'Counts or totals the matching items collected for this device.';
  }

  // Timestamp / epoch / date formatting
  if (/epoch|timestamp|iso|utc|millis|seconds|days\s+since|date\s+format/i.test(combined)) {
    return 'Converted from a raw system timestamp into a readable calendar date or duration.';
  }

  // Boolean / status / conditional label
  if (/\bcase\s+when\b|\bif\b|true\/false|yes\/no|boolean|enabled|disabled|status|active\/inactive|coalesce/i.test(combined)) {
    return 'Shows a clean Yes/No or Active/Inactive label based on the raw status value.';
  }

  // Concatenation / formatting
  if (/\bconcat\b|comma|join\s+with|combine|format|trim|split|regex/i.test(logic)) {
    return 'Combines or cleans up the collected raw values into a single readable text label.';
  }

  // If the original logic note is already clean plain English (substantial, no SQL/regex/math), keep it tidy
  if (logic.length >= 20 && logic.length <= 130 && !FORBIDDEN_TECHNICAL_PATTERN.test(logic) && !/[{}[\]<>\\]/.test(logic)) {
    const clean = logic.endsWith('.') ? logic : `${logic}.`;
    if (!FORBIDDEN_TECHNICAL_PATTERN.test(clean)) {
      return clean;
    }
  }

  // Safe plain-English fallback
  return record.sourceType === 'derived'
    ? 'Calculated from the collected raw fields for this device and formatted for easy reading on the report.'
    : 'Shown directly as it appears in the raw log. If the raw log is empty, this stays blank.';
}

function sanitizeRawFieldHint(
  rawFieldPath: string | undefined,
  fallbackColumnName: string,
): string {
  const cleaned = (rawFieldPath || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallbackColumnName;
  // Strip parenthetical formula or SQL/math notes like "(or SUM Enabled CapacityMiB / 1024)"
  const withoutParens = cleaned.replace(/\s*\([^)]*\)/g, '').trim();
  const candidate = withoutParens || cleaned;
  if (
    FORBIDDEN_TECHNICAL_PATTERN.test(candidate) ||
    /\b(SUM|AVG|COUNT|MIN|MAX)\s*\(/i.test(candidate) ||
    /\s[/*^]\s*\d+/.test(candidate)
  ) {
    const leaf = extractLeafKeyFromPath(candidate);
    if (leaf && !FORBIDDEN_TECHNICAL_PATTERN.test(leaf)) {
      return leaf;
    }
    return fallbackColumnName;
  }
  return candidate;
}

function buildQuickManualCheck(
  record: FieldLookupRecord,
  isExternal: boolean,
): string {
  if (isExternal) {
    return `Do not hunt for "${record.columnName}" in raw logs — verify the device model and OS version on the System tab, then check the vendor lifecycle or security advisory bulletin.`;
  }
  const file = record.fileName || 'the collected raw output file';
  const field = sanitizeRawFieldHint(record.rawFieldPath, record.columnName);
  const isByteLike = /bytes|gib|gb|tb|tib|mb|mib|512b/i.test(
    `${record.metricUnitType} ${record.logicsIfAny} ${record.columnName}`,
  );
  if (isByteLike) {
    return `Open ${file}, locate "${field}", and confirm the raw number matches this report value after converting to the displayed size unit.`;
  }
  return `Open ${file}, find "${field}", and eyeball that the value matches what is shown under "${record.columnName}" on the ${record.reportName} sheet.`;
}

function sanitizePlainText(text: string, fallback: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned || FORBIDDEN_TECHNICAL_PATTERN.test(cleaned)) {
    return fallback;
  }
  return cleaned;
}

const TRAP_STOP_WORDS = new Set([
  'name',
  'names',
  'date',
  'dates',
  'time',
  'count',
  'counts',
  'total',
  'totals',
  'type',
  'status',
  'state',
  'value',
  'values',
  'info',
  'data',
  'list',
  'item',
  'items',
  'file',
  'files',
  'report',
  'reports',
  'sheet',
  'field',
  'column',
  'last',
  'first',
  'from',
  'with',
  'that',
  'this',
  'when',
  'into',
  'only',
  'also',
  'more',
  'such',
  'each',
  'true',
  'false',
  'null',
  'none',
  'number',
  'string',
  'boolean',
  'display',
  'refresh',
  'deleted',
  'created',
  'updated',
  'modified',
  'object',
  'objects',
  'detail',
  'details',
  'summary',
  'general',
  'microsoft',
  'graph',
  'azure',
  'device',
  'devices',
  'system',
  'config',
  'user',
  'users',
  'active',
  'period',
  'json',
  'csv',
]);

function stemDomainToken(token: string): string {
  if (token.length > 5 && token.endsWith('ies')) {
    return `${token.slice(0, -3)}y`;
  }
  if (token.length > 5 && token.endsWith('es') && /(ches|shes|sses|xes|zes)$/.test(token)) {
    return token.slice(0, -2);
  }
  if (token.length > 4 && token.endsWith('s') && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
}

function tokenizeDomainText(text: string): Set<string> {
  const out = new Set<string>();
  if (!text) return out;
  // Split camelCase / PascalCase boundaries before tokenizing
  const expanded = text.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  const rawParts = expanded.toLowerCase().split(/[^a-z0-9]+/);
  for (const part of rawParts) {
    if (part.length < 4 || TRAP_STOP_WORDS.has(part)) continue;
    const stemmed = stemDomainToken(part);
    if (stemmed.length >= 4 && !TRAP_STOP_WORDS.has(stemmed)) {
      out.add(stemmed);
    }
  }
  return out;
}

function findMatchingSyntheticFile(
  blueprint: DeviceBlueprint | null | undefined,
  fileName: string,
) {
  if (!blueprint || !fileName) return undefined;
  const cleanFile = fileName.trim();
  const baseLower = cleanFile.split('/').pop()?.toLowerCase() ?? cleanFile.toLowerCase();
  return (
    blueprint.syntheticFiles.find((f) => f.fileName === cleanFile) ??
    blueprint.syntheticFiles.find(
      (f) =>
        (f.fileName.split('/').pop()?.toLowerCase() ?? f.fileName.toLowerCase()) ===
        baseLower,
    )
  );
}

function extractInlineSyntheticTraps(
  blueprint: DeviceBlueprint | null | undefined,
  fileName: string,
): string[] {
  const file = findMatchingSyntheticFile(blueprint, fileName);
  if (!file || !file.content) return [];
  const lines = file.content.replace(/\r\n/g, '\n').split('\n');
  const traps: string[] = [];
  const seen = new Set<string>();
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^#\s*(?:Trap|Note)\s*:\s*(.+)$/i);
    if (!match || !match[1]) continue;
    const cleaned = sanitizePlainText(match[1], '');
    if (cleaned && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      traps.push(cleaned);
    }
  }
  return traps;
}

function collectRelevantTraps(
  record: FieldLookupRecord,
  isExternal: boolean,
  traps?: BlueprintTrap[],
  blueprint?: DeviceBlueprint | null,
): string[] {
  if (isExternal) return [];

  const results: string[] = [];
  const seen = new Set<string>();
  const pushUnique = (msg: string) => {
    const cleaned = sanitizePlainText(msg, '');
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      results.push(cleaned);
    }
  };

  // 1. Extract inline `# Trap:` / `# Note:` comments from matched raw sample file
  const inlineTraps = extractInlineSyntheticTraps(blueprint, record.fileName);
  for (const t of inlineTraps) {
    pushUnique(t);
  }

  // 2. Match blueprint-level traps using strict domain overlap or file/endpoint + overlap
  const effectiveTraps = traps ?? blueprint?.traps;
  if (Array.isArray(effectiveTraps) && effectiveTraps.length > 0) {
    const fileBase = (record.fileName || '').split('/').pop()?.toLowerCase() ?? '';
    const fileStem = fileBase.replace(/\.[a-z0-9]+$/i, '');
    const cmdLower = (record.commandOrEndpoint || '').toLowerCase();
    const fieldLeaf = extractLeafKeyFromPath(record.rawFieldPath);
    const colTokens = tokenizeDomainText(`${record.columnName} ${record.rawFieldPath}`);
    const sourceTokens = tokenizeDomainText(
      `${record.columnName} ${record.rawFieldPath} ${fileStem} ${record.commandOrEndpoint}`,
    );

    const scored: Array<{ trap: BlueprintTrap; score: number }> = [];

    for (const trap of effectiveTraps) {
      const trapFiles = trap.affectedFiles.map(
        (f: string) => f.split('/').pop()?.toLowerCase() ?? '',
      );
      const trapText = `${trap.title} ${trap.detail}`;
      const trapTokens = tokenizeDomainText(trapText);

      const fileMatched = Boolean(
        fileBase && trapFiles.some((tf: string) => tf === fileBase),
      );
      const endpointMatched = Boolean(
        (cmdLower &&
          trapFiles.some((tf: string) => {
            const stem = tf.replace(/\.[a-z0-9]+$/i, '');
            return stem.length >= 6 && cmdLower.includes(stem);
          })) ||
          (fileStem.length >= 8 && trapText.toLowerCase().includes(fileStem)),
      );

      let colOverlap = 0;
      for (const tok of colTokens) {
        if (trapTokens.has(tok)) colOverlap++;
      }

      let sourceOverlap = 0;
      for (const tok of sourceTokens) {
        if (trapTokens.has(tok)) sourceOverlap++;
      }

      const leafLower = fieldLeaf.toLowerCase();
      const leafMatched = Boolean(
        leafLower.length >= 5 &&
          !TRAP_STOP_WORDS.has(leafLower) &&
          trapTokens.has(stemDomainToken(leafLower)),
      );

      const qualifies =
        colOverlap >= 2 ||
        sourceOverlap >= 2 ||
        ((fileMatched || endpointMatched) && (sourceOverlap >= 1 || leafMatched));

      if (!qualifies) continue;

      const score =
        (fileMatched ? 4 : 0) +
        (endpointMatched ? 3 : 0) +
        (leafMatched ? 3 : 0) +
        colOverlap * 2 +
        sourceOverlap;

      scored.push({ trap, score });
    }

    scored.sort((a, b) => b.score - a.score);
    for (const entry of scored.slice(0, 3)) {
      const firstSentence =
        entry.trap.detail.split(/(?<=[.!?])\s+/)[0] ?? entry.trap.title;
      const candidate = `${entry.trap.title}: ${firstSentence}`;
      pushUnique(
        candidate.length > 200 ? `${entry.trap.title}.` : candidate,
      );
    }
  }

  return results;
}

function buildHealthyValueCue(
  record: FieldLookupRecord,
  isExternal: boolean,
  granularityKind: FieldGranularityKind,
): string {
  const col = record.columnName.trim();
  const unit = (record.metricUnitType || '').trim().toLowerCase();
  const leaf = extractLeafKeyFromPath(record.rawFieldPath);
  const colAndLeaf = `${col} ${leaf}`.toLowerCase();

  if (isExternal) {
    if (/cve|vulnerab|advisory|cvss/.test(colAndLeaf)) {
      return 'A valid CVE identifier or severity rating matching the device software version, or blank if no advisories apply.';
    }
    return 'A clear calendar date or lifecycle status (for example Active, Approaching End of Support, or End of Life) matched to the model and OS version.';
  }

  if (granularityKind === 'summary_total') {
    return 'A single whole number (0 or higher) representing the aggregate total across the tenant or device scope.';
  }

  if (unit === 'boolean' || /^(is |has |enabled|disabled|active|mfa|encrypted|compressed|dedup|thin|online)/i.test(col)) {
    return 'A clean Yes/No, True/False, or Active/Inactive status value with no raw numeric flags.';
  }
  if (/percent|%|utilization/.test(colAndLeaf) || unit === 'percentage' || unit === 'percent') {
    return 'A percentage between 0% and 100% that aligns with the used and total capacity columns on the same row.';
  }
  if (/ratio|reduction|dedup|compression/.test(colAndLeaf)) {
    return 'A positive ratio (such as 1.0x or higher) showing storage savings; 1.0x is normal for uncompressible data.';
  }
  if (
    /bytes|gib|gb|tb|tib|mb|mib|capacity|used|free|available|provisioned|space|size|quota/.test(
      `${colAndLeaf} ${unit}`,
    )
  ) {
    return 'A non-negative size number in the displayed storage unit; used space should not exceed total provisioned or usable space.';
  }
  if (/date|time|created|modified|deleted|refresh|last |expir|timestamp/.test(colAndLeaf) || unit === 'timestamp' || unit === 'date') {
    return 'A valid calendar date or timestamp that is not in the distant past (such as 1970) unless the item has never been used.';
  }
  if (unit === 'count' || /count|total |number of|licenses|assigned|unassigned|seats|cores|vcpu/.test(colAndLeaf)) {
    return 'A whole number (0 or higher) matching the number of records or seats found in the raw file.';
  }
  if (/serial|id|wwn|iqn|uuid|guid|mac|ip |fqdn|hostname|upn|email|name/.test(colAndLeaf)) {
    return 'A populated, readable identifier with no extra spaces, error text, or truncated characters.';
  }
  if (/status|state|health|compliance/.test(colAndLeaf)) {
    return 'A clear operational state (such as Healthy, Online, Compliant, or Warning) matching the raw log status.';
  }
  const safeHint = sanitizeRawFieldHint(record.rawFieldPath, col);
  return `A clear, readable value matching "${safeHint}" in the raw log, or blank if the device does not report it.`;
}

function buildCommonTrapCue(
  record: FieldLookupRecord,
  isExternal: boolean,
  granularityKind: FieldGranularityKind,
  relevantTraps: string[],
): string {
  if (relevantTraps.length > 0) {
    return relevantTraps[0];
  }

  const leaf = extractLeafKeyFromPath(record.rawFieldPath);
  const colAndLeaf = `${record.columnName} ${leaf} ${record.metricUnitType}`.toLowerCase();

  if (isExternal) {
    return 'Watch for blank or mismatched lifecycle dates when the device model name or software version string is slightly different from the vendor catalog.';
  }
  if (granularityKind === 'summary_total') {
    return 'Watch for reading this tenant-wide total as an individual user row, or seeing stale counts because usage reports can lag 24 to 48 hours.';
  }
  if (/bytes|gib|gb|tb|tib|mb|mib|capacity|used|free|available|provisioned|space|size/.test(colAndLeaf)) {
    return 'Watch for decimal GB vs binary GiB mix-ups (about a 7% difference) or missing raw values accidentally displaying as 0 instead of blank.';
  }
  if (/license|sku|subscription|unassigned|unused|disabled|shelfware/.test(colAndLeaf)) {
    return 'Watch for disabled accounts still holding paid licenses, or missing read-only directory permissions causing license counts to appear blank.';
  }
  if (/user|upn|email|mailbox|signin|audit|mfa|risky|conditional/.test(colAndLeaf)) {
    return 'Watch for concealed privacy hashes instead of real user names (when tenant report anonymization is enabled) or missing read-only permissions causing blank rows.';
  }
  if (/wwn|initiator|masking|host|zone|port|flogi/.test(colAndLeaf)) {
    return 'Watch for colon vs non-colon WWN formatting differences or offline paths that appear in config but are not actively logged in.';
  }
  if (/date|time|refresh|deleted|last |expir|age/.test(colAndLeaf)) {
    return 'Watch for timezone shifts (UTC vs local time) or stale cached timestamps when a device or report has not refreshed recently.';
  }
  return 'Watch for missing raw fields silently turning into 0, truncated CLI output, or missing read-only permissions leaving this column blank.';
}

export function extractLeafKeyFromPath(rawFieldPath: string): string {
  const cleaned = (rawFieldPath || '').trim();
  if (!cleaned) return '';
  // Strip array brackets, quotes, and leading JSONPath markers
  const normalized = cleaned
    .replace(/^\$\.?/, '')
    .replace(/\[\d*\]/g, '')
    .replace(/\[\*\]/g, '')
    .replace(/['"`]/g, '')
    .trim();
  const segments = normalized
    .split(/[./\\:\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (segments.length === 0) return cleaned;
  return segments[segments.length - 1];
}

function formatCompactSampleValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  const str = String(val).trim();
  return str.length > 36 ? `${str.slice(0, 35)}…` : str;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function normalizeMatchKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveJsonFieldFromObject(
  obj: Record<string, unknown>,
  rawFieldPath: string,
  columnName: string,
): unknown {
  if (!obj || typeof obj !== 'object') return undefined;
  const cleanedPath = (rawFieldPath || '')
    .replace(/^\$\.?/, '')
    .replace(/\[\d*\]/g, '')
    .replace(/\[\*\]/g, '')
    .trim();

  const trySegments = (segs: string[]): unknown => {
    let cur: unknown = obj;
    for (const seg of segs) {
      if (cur === null || cur === undefined) return undefined;
      if (Array.isArray(cur)) {
        cur = cur[0];
      }
      if (!cur || typeof cur !== 'object') return undefined;
      const rec = cur as Record<string, unknown>;
      if (rec[seg] !== undefined) {
        cur = rec[seg];
      } else {
        const segLower = seg.toLowerCase();
        const k = Object.keys(rec).find((key) => key.toLowerCase() === segLower);
        if (!k) return undefined;
        cur = rec[k];
      }
    }
    if (Array.isArray(cur)) return cur[0];
    return cur;
  };

  if (cleanedPath) {
    const segs = cleanedPath.split(/[./]+/).filter(Boolean);
    const direct = trySegments(segs);
    if (direct !== undefined && (typeof direct !== 'object' || direct === null)) {
      return direct;
    }
    // Strip common root wrappers like value / items / data / results
    if (segs.length > 1 && ['value', 'items', 'data', 'results', 'entries'].includes(segs[0].toLowerCase())) {
      const stripped = trySegments(segs.slice(1));
      if (stripped !== undefined && (typeof stripped !== 'object' || stripped === null)) {
        return stripped;
      }
    }
  }

  const leaf = extractLeafKeyFromPath(rawFieldPath);
  const candidates = [leaf, columnName].filter(Boolean);
  for (const cand of candidates) {
    const normCand = normalizeMatchKey(cand);
    const queue: Array<Record<string, unknown>> = [obj];
    let visited = 0;
    while (queue.length > 0 && visited < 20) {
      const cur = queue.shift()!;
      visited++;
      for (const [k, v] of Object.entries(cur)) {
        if (k.toLowerCase() === cand.toLowerCase() || normalizeMatchKey(k) === normCand) {
          if (v !== null && typeof v !== 'object') return v;
          if (Array.isArray(v) && v.length > 0 && typeof v[0] !== 'object') return v[0];
        }
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          queue.push(v as Record<string, unknown>);
        } else if (Array.isArray(v) && v.length > 0 && v[0] && typeof v[0] === 'object') {
          queue.push(v[0] as Record<string, unknown>);
        }
      }
    }
  }
  return undefined;
}

function extractSyntheticSampleValues(
  blueprint: DeviceBlueprint | null | undefined,
  fileName: string,
  rawFieldPath: string,
  columnName: string,
  maxRows = 2,
): string[] {
  const file = findMatchingSyntheticFile(blueprint, fileName);
  if (!file || !file.content) return [];

  const leaf = extractLeafKeyFromPath(rawFieldPath);
  const matchNeedles = [leaf, rawFieldPath, columnName].filter(Boolean);

  if (file.format === 'csv' || file.fileName.toLowerCase().endsWith('.csv')) {
    const lines = file.content
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));
    if (lines.length < 2) return [];
    const headers = parseCsvLine(lines[0]);
    let colIdx = -1;
    for (const needle of matchNeedles) {
      const needleLower = needle.toLowerCase();
      colIdx = headers.findIndex((h) => h.toLowerCase() === needleLower);
      if (colIdx >= 0) break;
    }
    if (colIdx < 0) {
      for (const needle of matchNeedles) {
        const normNeedle = normalizeMatchKey(needle);
        if (!normNeedle) continue;
        colIdx = headers.findIndex((h) => normalizeMatchKey(h) === normNeedle);
        if (colIdx >= 0) break;
      }
    }
    if (colIdx < 0) return [];
    const out: string[] = [];
    for (let r = 1; r < lines.length && out.length < maxRows; r++) {
      const rowCells = parseCsvLine(lines[r]);
      if (colIdx < rowCells.length && rowCells[colIdx] !== '') {
        out.push(formatCompactSampleValue(rowCells[colIdx]));
      }
    }
    return out;
  }

  if (file.format === 'json' || file.fileName.toLowerCase().endsWith('.json')) {
    try {
      const parsed = JSON.parse(file.content) as unknown;
      let rows: Record<string, unknown>[] = [];
      if (Array.isArray(parsed)) {
        rows = parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'));
      } else if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        const arrKey = ['value', 'items', 'entries', 'data', 'results', 'records', 'resources'].find(
          (k) => Array.isArray(obj[k]),
        );
        if (arrKey && Array.isArray(obj[arrKey])) {
          rows = (obj[arrKey] as unknown[]).filter(
            (x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'),
          );
        }
        if (rows.length === 0) {
          const anyArrKey = Object.keys(obj).find(
            (k) => Array.isArray(obj[k]) && (obj[k] as unknown[]).some((el) => el && typeof el === 'object'),
          );
          if (anyArrKey) {
            rows = (obj[anyArrKey] as unknown[]).filter(
              (x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'),
            );
          }
        }
        if (rows.length === 0) {
          rows = [obj];
        }
      }
      const out: string[] = [];
      for (let r = 0; r < rows.length && out.length < maxRows; r++) {
        const val = resolveJsonFieldFromObject(rows[r], rawFieldPath, columnName);
        if (val !== undefined && val !== null && val !== '') {
          out.push(formatCompactSampleValue(val));
        }
      }
      return out;
    } catch {
      return [];
    }
  }

  // Fallback for txt / xml key-value lines
  const lines = file.content.replace(/\r\n/g, '\n').split('\n');
  const leafLower = leaf.toLowerCase();
  if (leafLower) {
    for (const ln of lines) {
      const trimmed = ln.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      if (file.format === 'xml') {
        const openTag = `<${leafLower}>`;
        const closeTag = `</${leafLower}>`;
        const lowerLn = trimmed.toLowerCase();
        const sIdx = lowerLn.indexOf(openTag);
        const eIdx = lowerLn.indexOf(closeTag);
        if (sIdx >= 0 && eIdx > sIdx + openTag.length) {
          return [formatCompactSampleValue(trimmed.slice(sIdx + openTag.length, eIdx))];
        }
      } else {
        const colonIdx = trimmed.indexOf(':');
        const eqIdx = trimmed.indexOf('=');
        const sepIdx = colonIdx > 0 ? colonIdx : eqIdx;
        if (sepIdx > 0) {
          const keyPart = trimmed.slice(0, sepIdx).trim().toLowerCase();
          if (keyPart === leafLower || normalizeMatchKey(keyPart) === normalizeMatchKey(leaf)) {
            const valPart = trimmed.slice(sepIdx + 1).trim();
            if (valPart) return [formatCompactSampleValue(valPart)];
          }
        }
      }
    }
  }
  return [];
}

function getPreviewSampleValues(
  blueprint: DeviceBlueprint | null | undefined,
  reportName: string,
  columnName: string,
  maxRows = 2,
): string[] {
  if (!blueprint) return [];
  const sheetLower = reportName.trim().toLowerCase();
  const tabSpec =
    blueprint.reportTabs.find((t) => t.reportName === reportName) ??
    blueprint.reportTabs.find((t) => t.reportName.toLowerCase() === sheetLower);
  const rows = tabSpec?.previewRows?.slice(0, maxRows) ?? [];
  const out: string[] = [];
  for (const row of rows) {
    let val = row[columnName];
    if (val === undefined) {
      const matchedKey = Object.keys(row).find(
        (k) => k.toLowerCase() === columnName.toLowerCase(),
      );
      if (matchedKey) val = row[matchedKey];
    }
    if (val !== undefined && val !== null && val !== '') {
      const formatted = formatCompactSampleValue(val);
      if (formatted !== '—') out.push(formatted);
    }
  }
  return out;
}

/**
 * Computes exact column position on its report sheet + immediate left/right neighbor columns
 * and 1-2 realistic sample values from blueprint.reportTabs previewRows or syntheticFiles.
 */
export function extractReportPositionContext(
  blueprint: DeviceBlueprint | null,
  reportName: string,
  columnName: string,
  headerId?: string,
): ReportPositionContext | null {
  if (!blueprint) return null;
  const sheetLower = reportName.trim().toLowerCase();
  const colLower = columnName.trim().toLowerCase();

  let sheetHeaders = blueprint.reportHeaders.filter(
    (h) => h.reportName === reportName,
  );
  if (sheetHeaders.length === 0) {
    sheetHeaders = blueprint.reportHeaders.filter(
      (h) => h.reportName.toLowerCase() === sheetLower,
    );
  }
  if (sheetHeaders.length === 0) return null;

  let targetIdx = headerId
    ? sheetHeaders.findIndex((h) => h.id === headerId)
    : -1;
  if (targetIdx < 0) {
    targetIdx = sheetHeaders.findIndex((h) => h.columnName === columnName);
  }
  if (targetIdx < 0) {
    targetIdx = sheetHeaders.findIndex(
      (h) => h.columnName.toLowerCase() === colLower,
    );
  }
  if (targetIdx < 0) return null;

  const targetHdr = sheetHeaders[targetIdx];
  const resolvedSheetName = targetHdr.reportName;
  const tabSpec =
    blueprint.reportTabs.find((t) => t.reportName === resolvedSheetName) ??
    blueprint.reportTabs.find(
      (t) => t.reportName.toLowerCase() === resolvedSheetName.toLowerCase(),
    );
  const previewRows = tabSpec?.previewRows?.slice(0, 2) ?? [];

  // Scope neighbor selection cleanly when a sheet merges multiple source files/sections
  const distinctFiles = new Set(
    sheetHeaders.map((h) => (h.fileName || '').trim().toLowerCase()).filter(Boolean),
  );
  let scopedHeaders = sheetHeaders;
  if (distinctFiles.size > 1 && targetHdr.fileName) {
    const targetFileLower = targetHdr.fileName.trim().toLowerCase();
    const sameFileHeaders = sheetHeaders.filter(
      (h) => (h.fileName || '').trim().toLowerCase() === targetFileLower,
    );
    if (sameFileHeaders.length >= 2) {
      scopedHeaders = sameFileHeaders;
    } else if (targetHdr.mainColumnName) {
      const targetMainLower = targetHdr.mainColumnName.trim().toLowerCase();
      const sameSectionHeaders = sheetHeaders.filter(
        (h) => (h.mainColumnName || '').trim().toLowerCase() === targetMainLower,
      );
      if (sameSectionHeaders.length >= 2) {
        scopedHeaders = sameSectionHeaders;
      }
    }
  }

  const scopedTargetIdx = scopedHeaders.findIndex((h) => h.id === targetHdr.id);
  const activeIdx = scopedTargetIdx >= 0 ? scopedTargetIdx : 0;
  const scopedCount = scopedHeaders.length;

  let start = Math.max(0, activeIdx - 2);
  let end = Math.min(scopedCount - 1, activeIdx + 2);
  while (end - start < 4 && (start > 0 || end < scopedCount - 1)) {
    if (start > 0) start--;
    else if (end < scopedCount - 1) end++;
  }

  // Deduplicate by columnName so duplicate labels never appear in neighbors (target always kept)
  const targetLabelLower = targetHdr.columnName.trim().toLowerCase();
  const seenLabels = new Set<string>([targetLabelLower]);
  const windowHeaders: typeof scopedHeaders = [];
  for (let i = start; i <= end; i++) {
    const hdr = scopedHeaders[i];
    const isTarget = i === activeIdx;
    const labelLower = hdr.columnName.trim().toLowerCase();
    if (isTarget) {
      windowHeaders.push(hdr);
    } else if (!seenLabels.has(labelLower)) {
      seenLabels.add(labelLower);
      windowHeaders.push(hdr);
    }
  }

  const rawNeighborSamples = windowHeaders.map((hdr) => {
    const previewVals = previewRows.map((row) => {
      const direct = row[hdr.columnName];
      if (direct !== undefined && direct !== null && direct !== '') {
        return formatCompactSampleValue(direct);
      }
      const matchedKey = Object.keys(row).find(
        (k) => k.toLowerCase() === hdr.columnName.toLowerCase(),
      );
      if (matchedKey && row[matchedKey] !== undefined && row[matchedKey] !== null && row[matchedKey] !== '') {
        return formatCompactSampleValue(row[matchedKey]);
      }
      return '';
    });

    const hasAllPreview = previewVals.length > 0 && previewVals.every((v) => v && v !== '—' && !v.startsWith('sample_'));
    if (hasAllPreview) {
      return previewVals;
    }

    const synVals = extractSyntheticSampleValues(
      blueprint,
      hdr.fileName || hdr.cliFileName || '',
      hdr.rawFieldPath || hdr.cliFieldPath || '',
      hdr.columnName,
      2,
    );

    const merged: string[] = [];
    const targetLen = Math.max(previewVals.length, synVals.length);
    for (let r = 0; r < targetLen; r++) {
      const pVal = previewVals[r];
      const sVal = synVals[r];
      if (sVal && (!pVal || pVal === '—' || pVal.startsWith('sample_'))) {
        merged.push(sVal);
      } else if (pVal && pVal !== '—') {
        merged.push(pVal);
      } else if (sVal) {
        merged.push(sVal);
      } else {
        merged.push('—');
      }
    }
    return merged;
  });

  const sampleRowCount = Math.min(
    2,
    Math.max(
      previewRows.length,
      ...rawNeighborSamples.map((s) => s.length),
      0,
    ),
  );

  const neighbors: ReportPositionNeighbor[] = windowHeaders.map((hdr, idx) => {
    const vals = rawNeighborSamples[idx];
    const samples: string[] = [];
    for (let r = 0; r < sampleRowCount; r++) {
      samples.push(vals[r] ?? vals[0] ?? '—');
    }
    return {
      headerId: hdr.id,
      columnName: hdr.columnName,
      isTarget: hdr.id === targetHdr.id,
      samples,
    };
  });

  return {
    sheetName: resolvedSheetName,
    colIndex: targetIdx + 1,
    totalCols: sheetHeaders.length,
    resolvedHeaderId: targetHdr.id,
    neighbors,
    sampleRowCount,
  };
}

/**
 * Extracts a compact 5-8 line raw output snippet centered on the matched field key
 * from blueprint.syntheticFiles (100% local, zero network calls).
 */
export function extractRawSourceSnippet(
  blueprint: DeviceBlueprint | null,
  fileName: string,
  rawFieldPath: string,
): RawSourceSnippet | null {
  if (!blueprint || !fileName) return null;
  const cleanFile = fileName.trim();
  const baseLower = cleanFile.split('/').pop()?.toLowerCase() ?? cleanFile.toLowerCase();

  const file =
    blueprint.syntheticFiles.find((f) => f.fileName === cleanFile) ??
    blueprint.syntheticFiles.find(
      (f) =>
        (f.fileName.split('/').pop()?.toLowerCase() ?? f.fileName.toLowerCase()) ===
        baseLower,
    );
  if (!file || !file.content) return null;

  const allLines = file.content.replace(/\r\n/g, '\n').split('\n');
  if (allLines.length === 0) return null;

  const leafKey = extractLeafKeyFromPath(rawFieldPath);
  const leafLower = leafKey.toLowerCase();

  if (file.format === 'csv') {
    const slice = allLines.slice(0, Math.min(6, allLines.length));
    return {
      fileName: file.fileName,
      format: file.format,
      leafKey,
      lines: slice.map((text, idx) => ({
        lineNum: idx + 1,
        text,
        isMatch: idx === 0 && Boolean(leafLower && text.toLowerCase().includes(leafLower)),
      })),
    };
  }

  let matchIdx = -1;
  if (leafLower) {
    if (file.format === 'json') {
      const quotedNeedle = `"${leafLower}"`;
      matchIdx = allLines.findIndex((ln) => ln.toLowerCase().includes(quotedNeedle));
    }
    if (matchIdx < 0) {
      matchIdx = allLines.findIndex((ln) => ln.toLowerCase().includes(leafLower));
    }
  }

  // Fallback: try rawFieldPath verbatim
  if (matchIdx < 0 && rawFieldPath.trim()) {
    const rawLower = rawFieldPath.trim().toLowerCase();
    matchIdx = allLines.findIndex((ln) => ln.toLowerCase().includes(rawLower));
  }

  let startIdx: number;
  let endIdx: number;
  if (matchIdx >= 0) {
    startIdx = Math.max(0, matchIdx - 3);
    endIdx = Math.min(allLines.length - 1, matchIdx + 3);
    // Pad to 7 lines when available
    while (endIdx - startIdx < 6 && (startIdx > 0 || endIdx < allLines.length - 1)) {
      if (endIdx < allLines.length - 1) endIdx++;
      else if (startIdx > 0) startIdx--;
    }
  } else {
    startIdx = 0;
    endIdx = Math.min(allLines.length - 1, 6);
  }

  const lines: RawSourceSnippetLine[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    lines.push({
      lineNum: i + 1,
      text: allLines[i],
      isMatch: i === matchIdx,
    });
  }

  return {
    fileName: file.fileName,
    format: file.format,
    leafKey,
    lines,
  };
}

function buildBeginnerChecklist(
  record: FieldLookupRecord,
  isExternal: boolean,
  granularityKind: FieldGranularityKind,
): Array<{ id: string; title: string; check: string }> {
  const col = record.columnName.trim();
  const sheet = record.reportName.trim();
  const file = record.fileName || 'the raw sample file';
  const unit = (record.metricUnitType || '').trim();
  const colAndLeaf = `${col} ${extractLeafKeyFromPath(record.rawFieldPath)}`.toLowerCase();

  let rowCountCheck: string;
  if (granularityKind === 'summary_total') {
    rowCountCheck = `Confirm "${col}" appears as an aggregate summary row (or one row per date period), not a per-user or per-object list.`;
  } else if (isExternal) {
    rowCountCheck = `Verify every device model or OS row on the ${sheet} sheet has a matched catalog entry rather than missing rows.`;
  } else {
    rowCountCheck = `Check that the row count on ${sheet} matches the items inside ${file} (an exact 100 or 1000 rows can indicate truncated paging).`;
  }

  let blankVsZeroCheck: string;
  if (granularityKind === 'summary_total') {
    blankVsZeroCheck = '0 means zero active items were counted; a blank cell usually means the endpoint returned no rows or lacked permissions.';
  } else if (isExternal) {
    blankVsZeroCheck = 'A blank cell means the device model or software version did not match an entry in the external reference catalog.';
  } else {
    blankVsZeroCheck = 'Confirm missing raw values stay blank instead of silently turning into 0, and verify 0 reflects a real zero count.';
  }

  const needsPrivacyCheck =
    !isExternal &&
    /user|upn|email|mailbox|site|display name|activity|usage/.test(
      `${colAndLeaf} ${file.toLowerCase()}`,
    );
  const isStorageSize =
    /bytes|gib|gb|tb|tib|mb|mib|capacity|used|free|available|provisioned|space|size/.test(
      `${colAndLeaf} ${unit.toLowerCase()}`,
    );
  const isDateCol =
    /date|time|refresh|deleted|created|expir|timestamp/.test(colAndLeaf) ||
    ['date', 'timestamp', 'epoch s'].includes(unit.toLowerCase());

  let unitsTitle = 'Units & Format';
  let unitsCheck: string;
  if (needsPrivacyCheck) {
    unitsTitle = 'Units & Unmasked Names';
    unitsCheck =
      'Confirm real names or UPNs appear (not 32-character privacy hashes) and counts or dates use a consistent format.';
  } else if (isStorageSize) {
    unitsCheck = `Verify numbers match the displayed ${unit || 'storage'} unit so decimal and binary sizes are not mixed.`;
  } else if (isDateCol) {
    unitsCheck =
      'Confirm dates use a clean calendar format (such as YYYY-MM-DD) and note whether timestamps are UTC or local time.';
  } else {
    unitsCheck = `Verify values match the expected ${unit || 'text'} format with no raw JSON braces or truncated characters.`;
  }

  let spotCheck: string;
  if (granularityKind === 'summary_total') {
    spotCheck =
      'Compare the summary total against your known tenant or cluster size to ensure it is plausible and not unexpectedly 0.';
  } else if (isExternal) {
    spotCheck =
      'Spot-check the oldest or highest-risk model against the vendor end-of-support or security advisory notice.';
  } else {
    spotCheck = `Sort ascending and descending on "${col}" to spot outliers, then spot-check one high and one low value against ${file}.`;
  }

  return [
    {
      id: 'row-count',
      title: 'Row Count',
      check: sanitizePlainText(
        rowCountCheck,
        'Compare the number of rows on the report sheet against the collected raw items.',
      ),
    },
    {
      id: 'blank-vs-zero',
      title: 'Blank vs. Zero',
      check: sanitizePlainText(
        blankVsZeroCheck,
        'Verify missing raw values remain blank while genuine zero counts display as 0.',
      ),
    },
    {
      id: 'units-format',
      title: unitsTitle,
      check: sanitizePlainText(
        unitsCheck,
        'Verify displayed units and value formatting match the report header.',
      ),
    },
    {
      id: 'spot-check',
      title: 'High/Low Spot-Check',
      check: sanitizePlainText(
        spotCheck,
        'Spot-check the highest and lowest values against the collected raw output.',
      ),
    },
  ];
}

function buildRawToReportFlow(
  record: FieldLookupRecord,
  isExternal: boolean,
  simpleEnglishRule: string,
  blueprint?: DeviceBlueprint | null,
): PlainEnglishFieldExplanation['rawToReportFlow'] {
  if (isExternal) {
    const previewVals = getPreviewSampleValues(
      blueprint,
      record.reportName,
      record.columnName,
      1,
    );
    return {
      rawFileName: '',
      rawKey: '',
      sampleRawValue: 'External catalog lookup',
      simpleRule: simpleEnglishRule,
      expectedReportValue: previewVals[0] ?? '—',
      isExternal: true,
    };
  }

  const synVals = extractSyntheticSampleValues(
    blueprint,
    record.fileName,
    record.rawFieldPath,
    record.columnName,
    1,
  );
  const previewVals = getPreviewSampleValues(
    blueprint,
    record.reportName,
    record.columnName,
    1,
  );
  const rawSample = synVals[0] ?? (previewVals[0] && !previewVals[0].startsWith('sample_') ? previewVals[0] : '—');

  let expectedReportValue = '—';
  if (synVals[0]) {
    const lowerRaw = synVals[0].toLowerCase();
    const unitLower = (record.metricUnitType || '').toLowerCase();
    if (unitLower === 'boolean' && (lowerRaw === 'true' || lowerRaw === 'false')) {
      expectedReportValue = lowerRaw === 'true' ? 'Yes' : 'No';
    } else {
      expectedReportValue = synVals[0];
    }
  } else if (previewVals[0]) {
    expectedReportValue = previewVals[0];
  }

  return {
    rawFileName: record.fileName || '',
    rawKey: record.rawFieldPath || record.columnName,
    sampleRawValue: rawSample,
    simpleRule: simpleEnglishRule,
    expectedReportValue,
    isExternal: false,
  };
}

export function explainReportField(
  record: FieldLookupRecord,
  traps?: BlueprintTrap[],
  blueprint?: DeviceBlueprint | null,
): PlainEnglishFieldExplanation {
  const isExternal = isExternalField(record);
  const granularity = classifyGranularity(record, isExternal);
  const { whatItIs: rawWhatItIs, isAutoDrafted } = buildWhatItIs(
    record,
    isExternal,
    granularity.kind,
  );
  const whatItIs = sanitizePlainText(
    rawWhatItIs,
    `Derived from raw field metadata for "${record.columnName}" on the ${record.reportName} sheet — confirm exact meaning in the vendor doc.`,
  );
  const whyPresented = sanitizePlainText(
    buildWhyPresented(record, isExternal, granularity.kind),
    `Provides clear visibility into ${record.reportName} configuration so teams can audit, size, and plan safely.`,
  );
  let simpleEnglishRule = buildSimpleEnglishRule(record, isExternal);

  // Final hard safety check (Guard #2)
  if (!simpleEnglishRule || FORBIDDEN_TECHNICAL_PATTERN.test(simpleEnglishRule)) {
    simpleEnglishRule = isExternal
      ? 'Looked up from an external vendor reference catalog rather than pulled directly from the device.'
      : 'Shown directly as it appears in the raw log. If the raw log is empty, this stays blank.';
  }

  const safeFieldHint = sanitizeRawFieldHint(record.rawFieldPath, record.columnName);
  const quickManualCheck = sanitizePlainText(
    buildQuickManualCheck(record, isExternal),
    `Open ${record.fileName || 'the collected raw output'} and compare "${safeFieldHint}" against "${record.columnName}" on the ${record.reportName} sheet.`,
  );

  const relevantTraps = collectRelevantTraps(
    record,
    isExternal,
    traps,
    blueprint,
  );

  const healthyValue = sanitizePlainText(
    buildHealthyValueCue(record, isExternal, granularity.kind),
    'A clear, non-empty value matching the collected raw output for this item.',
  );
  const commonTrap = sanitizePlainText(
    buildCommonTrapCue(record, isExternal, granularity.kind, relevantTraps),
    'Watch for missing raw fields silently turning into 0 or blank values caused by missing read-only permissions.',
  );

  const rawToReportFlow = buildRawToReportFlow(
    record,
    isExternal,
    simpleEnglishRule,
    blueprint,
  );
  const beginnerChecklist = buildBeginnerChecklist(
    record,
    isExternal,
    granularity.kind,
  );

  return {
    whatItIs,
    whyPresented,
    whereItComesFrom: {
      isExternalReference: isExternal,
      commandOrEndpoint: isExternal ? '' : record.commandOrEndpoint,
      rawFileName: isExternal ? '' : record.fileName,
      rawFieldName: isExternal ? '' : record.rawFieldPath,
      externalBadgeLabel: EXTERNAL_BADGE_LABEL,
    },
    simpleEnglishRule,
    quickManualCheck,
    whatToCheck: {
      healthyValue,
      commonTrap,
    },
    granularity: {
      ...granularity,
      beginnerHint: sanitizePlainText(
        granularity.beginnerHint,
        'Shows whether this column is a summary total, a per-item row, or an external catalog reference.',
      ),
    },
    isAutoDrafted,
    relevantTraps,
    rawToReportFlow,
    beginnerChecklist,
  };
}
