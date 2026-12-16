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

function sanitizePlainText(text: string, fallback: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned || FORBIDDEN_TECHNICAL_PATTERN.test(cleaned)) {
    return fallback;
  }
  return cleaned;
}

function buildHealthyValueCue(
  record: FieldLookupRecord,
  isExternal: boolean,
): string {
  const col = record.columnName.trim();
  const unit = (record.metricUnitType || '').trim().toLowerCase();
  const lower = `${col} ${record.mainColumnName} ${record.reportName}`.toLowerCase();

  if (isExternal) {
    if (/cve|vulnerab|advisory|cvss/.test(lower)) {
      return 'A valid CVE identifier or severity rating matching the device software version, or blank if no advisories apply.';
    }
    return 'A clear calendar date or lifecycle status (for example Active, Approaching End of Support, or End of Life) matched to the model and OS version.';
  }

  if (unit === 'boolean' || /^(is |has |enabled|disabled|active|mfa|encrypted|compressed|dedup|thin|online)/i.test(col)) {
    return 'A clean Yes/No, True/False, or Active/Inactive status value with no raw numeric flags.';
  }
  if (/percent|%|utilization/.test(lower) || unit === 'percentage') {
    return 'A percentage between 0% and 100% that aligns with the used and total capacity columns on the same row.';
  }
  if (/ratio|reduction|dedup|compression/.test(lower)) {
    return 'A positive ratio (such as 1.0x or higher) showing storage savings; 1.0x is normal for uncompressible data.';
  }
  if (
    /bytes|gib|gb|tb|tib|mb|mib|capacity|used|free|available|provisioned|space|size|quota/.test(
      `${lower} ${unit}`,
    )
  ) {
    return 'A non-negative size number in the displayed storage unit; used space should not exceed total provisioned or usable space.';
  }
  if (unit === 'count' || /count|total |number of|licenses|assigned|unassigned|seats|cores|vcpu/.test(lower)) {
    return 'A whole number (0 or higher) matching the number of records or seats found in the raw file.';
  }
  if (/date|time|created|modified|last |expir|timestamp/.test(lower) || unit === 'timestamp') {
    return 'A valid calendar date or timestamp that is not in the distant past (such as 1970) unless the item has never been used.';
  }
  if (/serial|id|wwn|iqn|uuid|guid|mac|ip |fqdn|hostname|upn|email|name/.test(lower)) {
    return 'A populated, readable identifier with no extra spaces, error text, or truncated characters.';
  }
  if (/status|state|health|compliance/.test(lower)) {
    return 'A clear operational state (such as Healthy, Online, Compliant, or Warning) matching the raw log status.';
  }
  return `A clear, readable value matching "${record.rawFieldPath || col}" in the raw log, or blank if the device does not report it.`;
}

function buildCommonTrapCue(
  record: FieldLookupRecord,
  isExternal: boolean,
  traps?: BlueprintTrap[],
): string {
  const lower =
    `${record.columnName} ${record.mainColumnName} ${record.reportName} ${record.rawFieldPath} ${record.metricUnitType}`.toLowerCase();

  // Check blueprint traps first for a directly relevant verified warning
  if (Array.isArray(traps) && traps.length > 0 && !isExternal) {
    const fileBase = (record.fileName || '').split('/').pop()?.toLowerCase() ?? '';
    const fieldLeaf = extractLeafKeyFromPath(record.rawFieldPath).toLowerCase();
    const colWords = record.columnName
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);

    let bestTrap: BlueprintTrap | null = null;
    let bestScore = 0;

    for (const trap of traps) {
      let score = 0;
      const trapFiles = trap.affectedFiles.map((f: string) => f.split('/').pop()?.toLowerCase() ?? '');
      if (fileBase && trapFiles.some((tf: string) => tf === fileBase)) {
        score += 3;
      }
      const trapText = `${trap.title} ${trap.detail}`.toLowerCase();
      if (fieldLeaf && fieldLeaf.length >= 4 && trapText.includes(fieldLeaf)) {
        score += 4;
      }
      for (const w of colWords) {
        if (trapText.includes(w)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestTrap = trap;
      }
    }

    if (bestTrap && bestScore >= 3) {
      // Take first sentence of trap detail if clean, else title
      const firstSentence = bestTrap.detail.split(/(?<=[.!?])\s+/)[0] ?? bestTrap.title;
      const candidate = `${bestTrap.title}: ${firstSentence}`;
      const cleaned = sanitizePlainText(
        candidate.length > 180 ? `${bestTrap.title}.` : candidate,
        '',
      );
      if (cleaned) return cleaned;
    }
  }

  if (isExternal) {
    return 'Watch for blank or mismatched lifecycle dates when the device model name or software version string is slightly different from the vendor catalog.';
  }
  if (/bytes|gib|gb|tb|tib|mb|mib|capacity|used|free|available|provisioned|space|size/.test(lower)) {
    return 'Watch for decimal GB vs binary GiB mix-ups (about a 7% difference) or missing raw values accidentally displaying as 0 instead of blank.';
  }
  if (/license|sku|subscription|unassigned|unused|disabled|shelfware/.test(lower)) {
    return 'Watch for disabled accounts still holding paid licenses, or missing read-only directory permissions causing license counts to appear blank.';
  }
  if (/user|upn|email|mailbox|signin|audit|mfa|risky|conditional/.test(lower)) {
    return 'Watch for concealed privacy hashes instead of real user names (when tenant report anonymization is enabled) or missing license/read-only permissions causing blank rows.';
  }
  if (/wwn|initiator|masking|host|zone|port|flogi/.test(lower)) {
    return 'Watch for colon vs non-colon WWN formatting differences or offline paths that appear in config but are not actively logged in.';
  }
  if (/date|time|last |expir|age/.test(lower)) {
    return 'Watch for timezone shifts (UTC vs local time) or stale cached timestamps when a device has not reported recently.';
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

/**
 * Computes exact column position on its report sheet + immediate left/right neighbor columns
 * and 1-2 realistic sample values from blueprint.reportTabs previewRows.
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

  const resolvedSheetName = sheetHeaders[targetIdx].reportName;
  const tabSpec =
    blueprint.reportTabs.find((t) => t.reportName === resolvedSheetName) ??
    blueprint.reportTabs.find(
      (t) => t.reportName.toLowerCase() === resolvedSheetName.toLowerCase(),
    );
  const previewRows = tabSpec?.previewRows?.slice(0, 2) ?? [];

  // Window of up to 5 columns centered on targetIdx (2 left + target + 2 right)
  const totalCols = sheetHeaders.length;
  let start = Math.max(0, targetIdx - 2);
  let end = Math.min(totalCols - 1, targetIdx + 2);
  // Expand slightly if near an edge so up to 5 neighbors show when sheet has >= 5 cols
  while (end - start < 4 && (start > 0 || end < totalCols - 1)) {
    if (start > 0) start--;
    else if (end < totalCols - 1) end++;
  }

  const neighbors: ReportPositionNeighbor[] = [];
  for (let i = start; i <= end; i++) {
    const hdr = sheetHeaders[i];
    const samples = previewRows.map((row) => {
      const direct = row[hdr.columnName];
      if (direct !== undefined) return formatCompactSampleValue(direct);
      const matchedKey = Object.keys(row).find(
        (k) => k.toLowerCase() === hdr.columnName.toLowerCase(),
      );
      return matchedKey ? formatCompactSampleValue(row[matchedKey]) : '—';
    });
    neighbors.push({
      headerId: hdr.id,
      columnName: hdr.columnName,
      isTarget: i === targetIdx,
      samples,
    });
  }

  return {
    sheetName: resolvedSheetName,
    colIndex: targetIdx + 1,
    totalCols,
    resolvedHeaderId: sheetHeaders[targetIdx].id,
    neighbors,
    sampleRowCount: previewRows.length,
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

export function explainReportField(
  record: FieldLookupRecord,
  traps?: BlueprintTrap[],
): PlainEnglishFieldExplanation {
  const isExternal = isExternalField(record);
  let simpleEnglishRule = buildSimpleEnglishRule(record, isExternal);

  // Final hard safety check (Guard #2)
  if (!simpleEnglishRule || FORBIDDEN_TECHNICAL_PATTERN.test(simpleEnglishRule)) {
    simpleEnglishRule = isExternal
      ? 'Looked up from an external vendor reference catalog rather than pulled directly from the device.'
      : 'Shown directly as it appears in the raw log. If the raw log is empty, this stays blank.';
  }

  const healthyValue = sanitizePlainText(
    buildHealthyValueCue(record, isExternal),
    'A clear, non-empty value matching the collected raw output for this item.',
  );
  const commonTrap = sanitizePlainText(
    buildCommonTrapCue(record, isExternal, traps),
    'Watch for missing raw fields silently turning into 0 or blank values caused by missing read-only permissions.',
  );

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
    whatToCheck: {
      healthyValue,
      commonTrap,
    },
  };
}
