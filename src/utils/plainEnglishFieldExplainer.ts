export interface FieldLookupRecord {
  id: string;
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

function buildWhatItIs(record: FieldLookupRecord, isExternal: boolean): string {
  const col = record.columnName.trim();
  const sheet = record.reportName.trim();
  const lower = `${col} ${record.mainColumnName} ${sheet}`.toLowerCase();

  if (isExternal) {
    if (/cve|vulnerab|advisory|cvss/.test(lower)) {
      return `Known security vulnerability or advisory rating matched to the ${record.deviceName} software version on the ${sheet} sheet.`;
    }
    if (/eol|eos|end of|support|lifecycle/.test(lower)) {
      return `Vendor end-of-life or end-of-support milestone date for this ${record.deviceName} model or OS version.`;
    }
    return `External reference attribute ("${col}") enriched from a master catalog for the ${sheet} sheet.`;
  }

  if (/serial|service tag|asset tag/.test(lower)) {
    return `The unique hardware serial number or asset identifier for this ${record.deviceName} component on the ${sheet} sheet.`;
  }
  if (/version|firmware|os |ddos|purity|ontap|build|release/.test(lower)) {
    return `The running software, operating system, or firmware version reported by ${record.deviceName}.`;
  }
  if (/license|sku|subscription|entitlement|seat|plan|shelfware|prepaid/.test(lower)) {
    return `Subscription or license count/status ("${col}") tracking purchased, assigned, or unused capacity on ${record.deviceName}.`;
  }
  if (/dedup|compression|reduction|data reduction|savings|cleanable/.test(lower)) {
    return `Storage efficiency metric ("${col}") showing how much space is saved through deduplication, compression, or cleanup.`;
  }
  if (/capacity|used|free|available|allocated|provisioned|total size|raw|usable|space|quota|gib|tb|gb/.test(lower)) {
    return `Storage capacity measurement ("${col}") showing how much space is provisioned, used, or remaining on the ${sheet} sheet.`;
  }
  if (/wwn|wwpn|wwnn|iqn|initiator|masking|host group|zone|flogi|port/.test(lower)) {
    return `Connectivity or host-access identifier ("${col}") showing how servers, ports, or fabric paths attach to ${record.deviceName}.`;
  }
  if (/volume|lun|pool|aggregate|mtree|datastore|filesystem|share|export|bucket|snapshot/.test(lower)) {
    return `Logical storage object detail ("${col}") describing a volume, pool, share, or snapshot on the ${sheet} sheet.`;
  }
  if (/backup|saveset|job|policy|schedule|rpo|retention|recovery|replication|clone/.test(lower)) {
    return `Data protection detail ("${col}") tracking backup jobs, protection policies, retention windows, or replication targets.`;
  }
  if (/user|group|role|admin|mfa|conditional|signin|sign-in|principal|app|owner|upn|email|mailbox/.test(lower)) {
    return `Identity or access detail ("${col}") describing a user account, group, admin role, mailbox, or enterprise application.`;
  }
  if (/ip |ipv4|ipv6|mac|vlan|subnet|gateway|dns|fqdn|hostname|interface|nic|route|firewall|nat/.test(lower)) {
    return `Network configuration detail ("${col}") identifying addresses, interfaces, VLANs, or routing rules on ${record.deviceName}.`;
  }
  if (/cpu|vcpu|core|memory|ram|vm|hypervisor|cluster|node|esxi|host/.test(lower)) {
    return `Compute or virtualization resource detail ("${col}") describing servers, VMs, cluster nodes, CPU, or memory allocation.`;
  }
  if (/alert|event|health|status|state|compliance|error|warning|failed|uptime|score/.test(lower)) {
    return `Operational health or compliance indicator ("${col}") showing the current state or any open warnings on ${record.deviceName}.`;
  }
  if (/date|time|created|modified|last |expir|age|days/.test(lower)) {
    return `Timestamp or age indicator ("${col}") recording when this ${sheet} item was created, last active, or scheduled to expire.`;
  }
  return `The "${col}" attribute collected from ${record.deviceName} for the ${sheet} report sheet.`;
}

function buildWhyPresented(record: FieldLookupRecord, isExternal: boolean): string {
  const lower =
    `${record.columnName} ${record.mainColumnName} ${record.reportName}`.toLowerCase();

  if (isExternal) {
    if (/cve|vulnerab|advisory/.test(lower)) {
      return 'Helps security and operations teams spot unpatched versions that need urgent upgrades.';
    }
    return 'Helps planners flag aging hardware or unsupported OS versions before renewal or migration.';
  }
  if (/license|sku|subscription|unused|unassigned|disabled|shelfware|expir/.test(lower)) {
    return 'Helps FinOps and IT teams reclaim unused licenses, avoid renewal surprises, and right-size spending.';
  }
  if (/capacity|used|free|available|provisioned|space|dedup|compression|reduction|cleanable|quota/.test(lower)) {
    return 'Helps architects spot capacity risk, measure storage efficiency, and size target hardware accurately.';
  }
  if (/wwn|initiator|masking|zone|host|client|connection|export|share|datastore/.test(lower)) {
    return 'Maps server and application dependencies so nothing breaks during cutover or storage migration.';
  }
  if (/backup|job|rpo|retention|replication|policy|schedule|failed/.test(lower)) {
    return 'Verifies that workloads meet backup SLA/RPO targets and highlights unprotected or failing jobs.';
  }
  if (/admin|role|mfa|conditional|risky|audit|compliance|encryption|forward|rule|security|certificate/.test(lower)) {
    return 'Supports security audits by highlighting privileged access sprawl, misconfigurations, or compliance gaps.';
  }
  if (/version|firmware|os |model|serial|chassis|drive|disk|hardware|controller|fan|psu/.test(lower)) {
    return 'Establishes an accurate asset baseline for lifecycle planning, vendor support checks, and refresh sizing.';
  }
  if (/ip |vlan|subnet|interface|dns|route|firewall|port|switch|fabric/.test(lower)) {
    return 'Documents network topology and connectivity rules needed for troubleshooting and migration cutover.';
  }
  if (/alert|health|status|state|uptime|error|warning/.test(lower)) {
    return 'Gives engineers a quick operational health check to catch active faults before making changes.';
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

function buildQuickManualCheck(
  record: FieldLookupRecord,
  isExternal: boolean,
): string {
  if (isExternal) {
    return `Do not hunt for "${record.columnName}" in raw logs — verify the device model and OS version on the System tab, then check the vendor lifecycle or security advisory bulletin.`;
  }
  const file = record.fileName || 'the collected raw output file';
  const field = record.rawFieldPath || record.columnName;
  const isByteLike = /bytes|gib|gb|tb|tib|mb|mib|512b/i.test(
    `${record.metricUnitType} ${record.logicsIfAny} ${record.columnName}`,
  );
  if (isByteLike) {
    return `Open ${file}, locate "${field}", and confirm the raw number matches this report value after converting to the displayed size unit.`;
  }
  return `Open ${file}, find "${field}", and eyeball that the value matches what is shown under "${record.columnName}" on the ${record.reportName} sheet.`;
}

export function explainReportField(
  record: FieldLookupRecord,
): PlainEnglishFieldExplanation {
  const isExternal = isExternalField(record);
  let simpleEnglishRule = buildSimpleEnglishRule(record, isExternal);

  // Final hard safety check (Guard #2)
  if (!simpleEnglishRule || FORBIDDEN_TECHNICAL_PATTERN.test(simpleEnglishRule)) {
    simpleEnglishRule = isExternal
      ? 'Looked up from an external vendor reference catalog rather than pulled directly from the device.'
      : 'Shown directly as it appears in the raw log. If the raw log is empty, this stays blank.';
  }

  return {
    whatItIs: buildWhatItIs(record, isExternal),
    whyPresented: buildWhyPresented(record, isExternal),
    whereItComesFrom: {
      isExternalReference: isExternal,
      commandOrEndpoint: isExternal ? '' : record.commandOrEndpoint,
      rawFileName: isExternal ? '' : record.fileName,
      rawFieldName: isExternal ? '' : record.rawFieldPath,
      externalBadgeLabel: EXTERNAL_BADGE_LABEL,
    },
    simpleEnglishRule,
    quickManualCheck: buildQuickManualCheck(record, isExternal),
  };
}
