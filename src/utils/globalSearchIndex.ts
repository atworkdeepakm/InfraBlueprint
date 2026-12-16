import { METHOD_INFO } from './methodMeta';
import type {
  CollectionMethodId,
  DeviceBlueprint,
  DomainId,
  DomainMeta,
} from '../types/blueprint';
import type { ResolvedCatalogDevice } from '../data/deviceCatalogDirectory';

export type SearchScope =
  | 'all'
  | 'device'
  | 'api'
  | 'json'
  | 'header'
  | 'requirement';

export type SearchResultCategory = Exclude<SearchScope, 'all'>;

export interface SearchDeepLinkTarget {
  commandId?: string;
  fileName?: string;
  jsonPath?: string;
  leafKey?: string;
  textLine?: string;
  sheetName?: string;
  headerId?: string;
  columnName?: string;
  requirementSection?: 'prereqs' | 'roles' | 'setup' | 'traps';
  requirementTerm?: string;
  catalogQuery?: string;
}

export interface GlobalSearchItem {
  id: string;
  category: SearchResultCategory;
  deviceId: string;
  deviceName: string;
  brand: string;
  domainLabel: string;
  isBlueprintAvailable: boolean;
  methodId?: CollectionMethodId;
  methodLabel?: string;
  title: string;
  snippet: string;
  badge?: string;
  target: SearchDeepLinkTarget;
  titleLower: string;
  secondaryLower: string;
  leafKeyLower: string;
  haystackLower: string;
  /** Optional trimmed extra keywords used only when serializing compact build-time index */
  extraSearchTerms?: string;
}

/** Compact JSON representation written to public/search-index.json (deduplicates device metadata & omits derived lowercase fields). */
export interface CompactSearchItem {
  c: SearchResultCategory;
  d: string;
  m?: CollectionMethodId;
  ml?: string;
  t: string;
  s: string;
  bg?: string;
  tg: SearchDeepLinkTarget;
  x?: string;
}

export interface CompactSearchBundle {
  /** Device lookup table: deviceId -> [deviceName, brand, domainLabel, isAvailable(0|1)] */
  d: Record<string, [string, string, string, 0 | 1]>;
  /** Compact search items */
  i: CompactSearchItem[];
}

function cleanText(str: string | undefined, maxLen: number): string {
  if (!str) return '';
  const collapsed = str.replace(/\s+/g, ' ').trim();
  return collapsed.length > maxLen ? `${collapsed.slice(0, maxLen - 1)}…` : collapsed;
}

export function compactSearchIndex(items: GlobalSearchItem[]): CompactSearchBundle {
  const deviceTable: Record<string, [string, string, string, 0 | 1]> = {};
  const compactItems: CompactSearchItem[] = [];

  for (const item of items) {
    if (!deviceTable[item.deviceId]) {
      deviceTable[item.deviceId] = [
        cleanText(item.deviceName, 80),
        cleanText(item.brand, 50),
        cleanText(item.domainLabel, 50),
        item.isBlueprintAvailable ? 1 : 0,
      ];
    }
    const title = cleanText(item.title, 120);
    const snippet = cleanText(item.snippet, 100);
    const out: CompactSearchItem = {
      c: item.category,
      d: item.deviceId,
      t: title,
      s: snippet,
      tg: item.target,
    };
    if (item.methodId) out.m = item.methodId;
    if (item.methodLabel) out.ml = cleanText(item.methodLabel, 32);
    if (item.badge) out.bg = cleanText(item.badge, 28);
    // Keep extra search terms concise and omit if already contained in title/snippet
    const extra = cleanText(item.extraSearchTerms, 90);
    if (extra && !snippet.toLowerCase().includes(extra.toLowerCase())) {
      out.x = extra;
    }
    compactItems.push(out);
  }

  return { d: deviceTable, i: compactItems };
}

export function hydrateCompactSearchIndex(
  bundle: CompactSearchBundle,
): GlobalSearchItem[] {
  const deviceTable = bundle.d ?? {};
  const compact = bundle.i ?? [];
  return compact.map((c, idx) => {
    const dev = deviceTable[c.d] ?? [c.d, '', '', 0];
    const [deviceName, brand, domainLabel, avail] = dev;
    const titleLower = c.t.toLowerCase();
    const secondaryLower =
      `${deviceName} ${brand} ${c.s} ${c.ml ?? ''} ${c.bg ?? ''}`.toLowerCase();
    const leafKeyLower = (c.tg?.leafKey ?? '').toLowerCase();
    const haystackLower =
      `${titleLower} ${secondaryLower} ${leafKeyLower} ${domainLabel.toLowerCase()} ${(c.x ?? '').toLowerCase()}`;
    return {
      id: `${c.c}::${c.d}::${idx}`,
      category: c.c,
      deviceId: c.d,
      deviceName,
      brand,
      domainLabel,
      isBlueprintAvailable: avail === 1,
      methodId: c.m,
      methodLabel: c.ml,
      title: c.t,
      snippet: c.s,
      badge: c.bg,
      target: c.tg ?? {},
      titleLower,
      secondaryLower,
      leafKeyLower,
      haystackLower,
    };
  });
}

export interface GlobalSearchQueryOptions {
  scope: SearchScope;
  currentDeviceOnly: boolean;
  activeDeviceId?: string;
  maxResults?: number;
}

export interface GlobalSearchResponse {
  results: GlobalSearchItem[];
  totalMatches: number;
  countsByScope: Record<SearchScope, number>;
}

const MAX_JSON_DEPTH = 7;
const MAX_ARRAY_SAMPLE = 3;
const MAX_KEYS_PER_JSON_FILE = 120;
const MAX_LINES_PER_TEXT_FILE = 25;

function formatSampleScalar(val: unknown): string {
  if (val === null) return 'null';
  if (val === undefined) return '';
  if (typeof val === 'string') {
    const clean = val.replace(/\s+/g, ' ').trim();
    return clean.length > 48 ? `"${clean.slice(0, 45)}..."` : `"${clean}"`;
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  return '';
}

export function extractLeafKeyFromPath(normalizedPath: string): string {
  const segments = normalizedPath
    .replace(/\[\]/g, '')
    .split('.')
    .filter(Boolean);
  return segments[segments.length - 1] ?? normalizedPath;
}

/**
 * Safely parses JSON content, normalizes all array indices to `[]`
 * (e.g. `items[].field`, `value[].prepaidUnits.enabled`), and deduplicates
 * identical normalized dot-paths per file so large sample arrays never flood results.
 */
export function extractNormalizedJsonPaths(
  jsonText: string,
): Array<{ path: string; leafKey: string; sample: string }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return [];
  }

  const seen = new Map<string, string>();

  const walk = (node: unknown, prefix: string, depth: number) => {
    if (depth > MAX_JSON_DEPTH || seen.size >= MAX_KEYS_PER_JSON_FILE) return;
    if (node === null || node === undefined) return;

    if (Array.isArray(node)) {
      const arrPrefix = prefix ? `${prefix}[]` : '[]';
      const limit = Math.min(node.length, MAX_ARRAY_SAMPLE);
      if (limit === 0 && prefix && !seen.has(prefix)) {
        seen.set(prefix, '[]');
      }
      for (let i = 0; i < limit; i++) {
        const el = node[i];
        if (el !== null && typeof el === 'object') {
          walk(el, arrPrefix, depth + 1);
        } else if (prefix && !seen.has(arrPrefix)) {
          seen.set(arrPrefix, formatSampleScalar(el));
        }
      }
      return;
    }

    if (typeof node === 'object') {
      const entries = Object.entries(node as Record<string, unknown>);
      for (const [k, v] of entries) {
        if (seen.size >= MAX_KEYS_PER_JSON_FILE) break;
        const nextPath = prefix ? `${prefix}.${k}` : k;
        if (v === null || typeof v !== 'object') {
          if (!seen.has(nextPath)) {
            seen.set(nextPath, formatSampleScalar(v));
          }
        } else if (Array.isArray(v)) {
          if (!seen.has(nextPath)) {
            seen.set(nextPath, `[${v.length} items]`);
          }
          walk(v, nextPath, depth + 1);
        } else {
          walk(v, nextPath, depth + 1);
        }
      }
    }
  };

  walk(parsed, '', 0);

  return Array.from(seen.entries()).map(([path, sample]) => ({
    path,
    leafKey: extractLeafKeyFromPath(path),
    sample,
  }));
}

function parseCsvHeaderColumns(csvText: string): string[] {
  const firstLine = csvText.replace(/^\uFEFF/, '').split(/\r?\n/)[0] ?? '';
  if (!firstLine.trim()) return [];
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) cols.push(cur.trim());
  return Array.from(new Set(cols.filter(Boolean)));
}

function makeItem(
  base: Omit<
    GlobalSearchItem,
    'titleLower' | 'secondaryLower' | 'leafKeyLower' | 'haystackLower'
  > & { extraSearchTerms?: string },
): GlobalSearchItem {
  const { extraSearchTerms, ...rest } = base;
  const titleLower = rest.title.toLowerCase();
  const secondaryLower =
    `${rest.deviceName} ${rest.brand} ${rest.snippet} ${rest.methodLabel ?? ''} ${rest.badge ?? ''}`.toLowerCase();
  const leafKeyLower = (rest.target.leafKey ?? '').toLowerCase();
  const haystackLower = `${titleLower} ${secondaryLower} ${leafKeyLower} ${rest.domainLabel.toLowerCase()} ${(extraSearchTerms ?? '').toLowerCase()}`;
  return {
    ...rest,
    extraSearchTerms,
    titleLower,
    secondaryLower,
    leafKeyLower,
    haystackLower,
  };
}

export function buildGlobalSearchIndex(
  blueprints: DeviceBlueprint[],
  domains: DomainMeta[],
  resolvedCatalog: ResolvedCatalogDevice[],
  getBrandDisplayNameFn: (bp: DeviceBlueprint) => string,
): GlobalSearchItem[] {
  const items: GlobalSearchItem[] = [];
  const domainMap = new Map<DomainId, string>();
  for (const d of domains) {
    domainMap.set(d.id, d.label);
  }

  // 1. Index Devices (live blueprints + catalog directory)
  const indexedBlueprintDevices = new Set<string>();

  for (const entry of resolvedCatalog) {
    const liveBp = entry.blueprint;
    const deviceId = liveBp?.id ?? entry.blueprintId ?? entry.catalogId;
    if (liveBp) indexedBlueprintDevices.add(liveBp.id);

    const models = entry.modelsSeries.slice(0, 4).join(' · ');
    const versions = entry.osVersions.slice(0, 3).join(' · ');
    items.push(
      makeItem({
        id: `dev::${entry.catalogId}`,
        category: 'device',
        deviceId,
        deviceName: entry.deviceName,
        brand: entry.brand,
        domainLabel: entry.domain,
        isBlueprintAvailable: entry.isAvailable,
        title: entry.deviceName,
        snippet: `${entry.domain} · ${models || versions}`,
        badge: entry.isAvailable ? 'Available' : 'Catalog Only',
        target: entry.isAvailable ? {} : { catalogQuery: entry.deviceName },
        extraSearchTerms: [
          entry.catalogId,
          entry.blueprintId,
          ...entry.modelsSeries,
          ...entry.osVersions,
          ...entry.collectionMethods,
          entry.summary,
          liveBp?.deviceFamily ?? '',
          liveBp?.wizardBrandLabel ?? '',
        ].join(' '),
      }),
    );
  }

  for (const bp of blueprints) {
    if (indexedBlueprintDevices.has(bp.id)) continue;
    const brandDisplay = getBrandDisplayNameFn(bp);
    const domainLabel = domainMap.get(bp.domainId) ?? bp.domainId;
    items.push(
      makeItem({
        id: `dev::bp::${bp.id}`,
        category: 'device',
        deviceId: bp.id,
        deviceName: `${brandDisplay} ${bp.deviceFamily}`,
        brand: brandDisplay,
        domainLabel,
        isBlueprintAvailable: true,
        title: `${brandDisplay} ${bp.deviceFamily}`,
        snippet: `${domainLabel} · ${bp.versions[0]?.shortLabel ?? ''}`,
        badge: 'Available',
        target: {},
        extraSearchTerms: [
          bp.id,
          bp.brand,
          ...bp.hardwareTiers.flatMap((t) => [t.name, ...t.models]),
          ...bp.versions.map((v) => v.label),
          ...bp.collectionMethods.map((m) => m.label),
        ].join(' '),
      }),
    );
  }

  // 2–5. Index APIs/Commands, Raw JSON & Keys, Report Headers, Requirements & Traps
  for (const bp of blueprints) {
    const brandDisplay = getBrandDisplayNameFn(bp);
    const deviceName = bp.deviceFamily.toLowerCase().includes(brandDisplay.toLowerCase())
      ? bp.deviceFamily
      : `${brandDisplay} ${bp.deviceFamily}`;
    const domainLabel = domainMap.get(bp.domainId) ?? bp.domainId;

    const methodLabelById = new Map<CollectionMethodId, string>();
    for (const m of bp.collectionMethods) {
      methodLabelById.set(m.id, m.shortLabel);
    }

    // 2. APIs / Commands
    for (const cmd of bp.commands) {
      if (cmd.kind !== 'data') continue;
      const mLabel = methodLabelById.get(cmd.method) ?? cmd.method;
      const badge = cmd.httpMethod ?? METHOD_INFO[cmd.method]?.commandBadge ?? 'CLI';
      const title = cmd.httpMethod
        ? `${cmd.httpMethod} ${cmd.commandOrPath}`
        : cmd.commandOrPath;
      items.push(
        makeItem({
          id: `api::${bp.id}::${cmd.method}::${cmd.id}`,
          category: 'api',
          deviceId: bp.id,
          deviceName,
          brand: brandDisplay,
          domainLabel,
          isBlueprintAvailable: true,
          methodId: cmd.method,
          methodLabel: mLabel,
          title,
          snippet: `${cmd.targetFileName} · ${cmd.description}`,
          badge,
          target: {
            commandId: cmd.id,
            fileName: cmd.targetFileName,
          },
          extraSearchTerms: [
            cmd.id,
            cmd.targetFileName,
            ...(cmd.feedsTabs ?? []),
            ...(cmd.requiredPermissions ?? []),
            cmd.category ?? '',
          ].join(' '),
        }),
      );
    }

    // 3. Raw Output Filenames + Deduplicated Normalized JSON Paths / CSV Cols / TXT lines
    const seenFileNames = new Set<string>();
    for (const sf of bp.syntheticFiles) {
      const mLabel = methodLabelById.get(sf.method) ?? sf.method;
      const fileUniqueKey = `${sf.method}::${sf.fileName}`;
      if (seenFileNames.has(fileUniqueKey)) continue;
      seenFileNames.add(fileUniqueKey);

      items.push(
        makeItem({
          id: `json-file::${bp.id}::${sf.method}::${sf.fileName}`,
          category: 'json',
          deviceId: bp.id,
          deviceName,
          brand: brandDisplay,
          domainLabel,
          isBlueprintAvailable: true,
          methodId: sf.method,
          methodLabel: mLabel,
          title: sf.fileName,
          snippet: `${sf.sourceCommandOrPath} · ${sf.description}`,
          badge: sf.format.toUpperCase(),
          target: {
            fileName: sf.fileName,
          },
          extraSearchTerms: [
            sf.description,
            sf.sourceCommandOrPath,
            ...(sf.schemaHighlights ?? []),
          ].join(' '),
        }),
      );

      if (sf.format === 'json') {
        const paths = extractNormalizedJsonPaths(sf.content);
        for (const entry of paths) {
          items.push(
            makeItem({
              id: `json-key::${bp.id}::${sf.method}::${sf.fileName}::${entry.path}`,
              category: 'json',
              deviceId: bp.id,
              deviceName,
              brand: brandDisplay,
              domainLabel,
              isBlueprintAvailable: true,
              methodId: sf.method,
              methodLabel: mLabel,
              title: entry.path,
              snippet: `${sf.fileName}${entry.sample ? ` · sample: ${entry.sample}` : ''}`,
              badge: 'JSON Key',
              target: {
                fileName: sf.fileName,
                jsonPath: entry.path,
                leafKey: entry.leafKey,
              },
              extraSearchTerms: `${sf.fileName} ${entry.leafKey} ${entry.sample} ${sf.sourceCommandOrPath}`,
            }),
          );
        }
      } else if (sf.format === 'csv') {
        const cols = parseCsvHeaderColumns(sf.content);
        for (const col of cols) {
          items.push(
            makeItem({
              id: `csv-col::${bp.id}::${sf.method}::${sf.fileName}::${col}`,
              category: 'json',
              deviceId: bp.id,
              deviceName,
              brand: brandDisplay,
              domainLabel,
              isBlueprintAvailable: true,
              methodId: sf.method,
              methodLabel: mLabel,
              title: col,
              snippet: `${sf.fileName} · CSV Column`,
              badge: 'CSV Col',
              target: {
                fileName: sf.fileName,
                leafKey: col,
                textLine: col,
              },
              extraSearchTerms: `${sf.fileName} ${sf.sourceCommandOrPath}`,
            }),
          );
        }
      } else {
        const seenLines = new Set<string>();
        const rawLines = sf.content.split(/\r?\n/);
        for (const rawLine of rawLines) {
          if (seenLines.size >= MAX_LINES_PER_TEXT_FILE) break;
          const trimmed = rawLine.trim();
          if (trimmed.length < 4 || /^[-=+#*\s]+$/.test(trimmed)) continue;
          const norm = trimmed.replace(/\s+/g, ' ');
          if (seenLines.has(norm.toLowerCase())) continue;
          seenLines.add(norm.toLowerCase());
          const displayLine = norm.length > 90 ? `${norm.slice(0, 87)}...` : norm;
          items.push(
            makeItem({
              id: `txt-line::${bp.id}::${sf.method}::${sf.fileName}::${seenLines.size}`,
              category: 'json',
              deviceId: bp.id,
              deviceName,
              brand: brandDisplay,
              domainLabel,
              isBlueprintAvailable: true,
              methodId: sf.method,
              methodLabel: mLabel,
              title: displayLine,
              snippet: `${sf.fileName} · Raw CLI output line`,
              badge: 'Raw Log',
              target: {
                fileName: sf.fileName,
                textLine: trimmed,
              },
              extraSearchTerms: `${sf.fileName} ${sf.sourceCommandOrPath}`,
            }),
          );
        }
      }
    }

    // 4. Report Headers & Sheets
    const defaultMethodId = bp.collectionMethods[0]?.id;
    const defaultMethodLabel = bp.collectionMethods[0]?.shortLabel;
    for (const hdr of bp.reportHeaders) {
      const pathDisplay = hdr.rawFieldPath || hdr.cliFieldPath || 'External DB';
      items.push(
        makeItem({
          id: `hdr::${bp.id}::${hdr.id}`,
          category: 'header',
          deviceId: bp.id,
          deviceName,
          brand: brandDisplay,
          domainLabel,
          isBlueprintAvailable: true,
          methodId: defaultMethodId,
          methodLabel: defaultMethodLabel,
          title: hdr.columnName,
          snippet: `Sheet: ${hdr.reportName} · ${hdr.mainColumnName} · ${pathDisplay}`,
          badge: hdr.inBaseline ? 'Baseline' : 'Detailed',
          target: {
            sheetName: hdr.reportName,
            headerId: hdr.id,
            fileName: hdr.fileName,
          },
          extraSearchTerms: [
            hdr.reportName,
            hdr.mainColumnName,
            hdr.baselineColumnName ?? '',
            hdr.rawFieldPath ?? '',
            hdr.cliFieldPath ?? '',
            hdr.fileName,
            hdr.logicsIfAny,
            hdr.baselineLogic ?? '',
          ].join(' '),
        }),
      );
    }

    // 5. Requirements: Ports, Auth, RBAC Roles, Traps
    for (const net of bp.networkRequirements) {
      const mId = net.methods[0];
      items.push(
        makeItem({
          id: `req-net::${bp.id}::${net.protocol}::${net.port}`,
          category: 'requirement',
          deviceId: bp.id,
          deviceName,
          brand: brandDisplay,
          domainLabel,
          isBlueprintAvailable: true,
          methodId: mId,
          methodLabel: mId ? methodLabelById.get(mId) : undefined,
          title: `${net.protocol} (${net.port})`,
          snippet: `${net.direction} · ${net.purpose}`,
          badge: 'Port',
          target: {
            requirementSection: 'prereqs',
            requirementTerm: net.port,
          },
          extraSearchTerms: `${net.notes} ${net.methods.join(' ')}`,
        }),
      );
    }

    for (const auth of bp.authMethods) {
      items.push(
        makeItem({
          id: `req-auth::${bp.id}::${auth.id}`,
          category: 'requirement',
          deviceId: bp.id,
          deviceName,
          brand: brandDisplay,
          domainLabel,
          isBlueprintAvailable: true,
          methodId: auth.method,
          methodLabel: methodLabelById.get(auth.method),
          title: `${auth.title} — ${auth.roleRequired}`,
          snippet: `${auth.sessionHeaderOrMechanism} · ${auth.readOnlyGuarantee}`,
          badge: 'Auth / RBAC',
          target: {
            requirementSection: 'prereqs',
            requirementTerm: auth.roleRequired,
          },
          extraSearchTerms: [
            auth.endpointOrCommand,
            auth.roleRequired,
            ...auth.neverRequestRoles,
            ...auth.steps,
          ].join(' '),
        }),
      );
    }

    for (const perm of bp.permissionCatalog ?? []) {
      items.push(
        makeItem({
          id: `req-perm::${bp.id}::${perm.tier}::${perm.roleOrScope}`,
          category: 'requirement',
          deviceId: bp.id,
          deviceName,
          brand: brandDisplay,
          domainLabel,
          isBlueprintAvailable: true,
          methodId: defaultMethodId,
          methodLabel: defaultMethodLabel,
          title: perm.roleOrScope,
          snippet: perm.summary,
          badge:
            perm.tier === 'least_readonly'
              ? 'Tier 1 RBAC'
              : perm.tier === 'multi_readonly'
                ? 'Tier 2 RBAC'
                : 'Tier 3 RBAC',
          target: {
            requirementSection: 'roles',
            requirementTerm: perm.roleOrScope,
          },
          extraSearchTerms: (perm.setupSteps ?? []).join(' '),
        }),
      );
    }

    for (const trap of bp.traps) {
      items.push(
        makeItem({
          id: `req-trap::${bp.id}::${trap.id}`,
          category: 'requirement',
          deviceId: bp.id,
          deviceName,
          brand: brandDisplay,
          domainLabel,
          isBlueprintAvailable: true,
          methodId: defaultMethodId,
          methodLabel: defaultMethodLabel,
          title: trap.title,
          snippet: trap.detail,
          badge: `Trap · ${trap.severity}`,
          target: {
            requirementSection: 'traps',
            requirementTerm: trap.title,
          },
          extraSearchTerms: [
            ...trap.affectedFiles,
            ...trap.affectedTabs,
            trap.severity,
          ].join(' '),
        }),
      );
    }
  }

  return items;
}

export function queryGlobalSearch(
  index: GlobalSearchItem[],
  rawQuery: string,
  options: GlobalSearchQueryOptions,
): GlobalSearchResponse {
  const { scope, currentDeviceOnly, activeDeviceId, maxResults = 50 } = options;
  const tokens = rawQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const countsByScope: Record<SearchScope, number> = {
    all: 0,
    device: 0,
    api: 0,
    json: 0,
    header: 0,
    requirement: 0,
  };

  const scored: Array<{ item: GlobalSearchItem; score: number }> = [];

  for (let i = 0; i < index.length; i++) {
    const item = index[i];
    if (currentDeviceOnly && activeDeviceId && item.deviceId !== activeDeviceId) {
      continue;
    }

    if (tokens.length === 0) {
      countsByScope.all += 1;
      countsByScope[item.category] += 1;
      if (scope === 'all' || item.category === scope) {
        let defaultScore = item.category === 'device' ? 50 : 10;
        if (activeDeviceId && item.deviceId === activeDeviceId) defaultScore += 40;
        if (item.isBlueprintAvailable) defaultScore += 5;
        if (scored.length < maxResults * 4 || defaultScore >= 50) {
          scored.push({ item, score: defaultScore });
        }
      }
      continue;
    }

    let matchedAll = true;
    for (let t = 0; t < tokens.length; t++) {
      if (!item.haystackLower.includes(tokens[t])) {
        matchedAll = false;
        break;
      }
    }
    if (!matchedAll) continue;

    countsByScope.all += 1;
    countsByScope[item.category] += 1;

    if (scope !== 'all' && item.category !== scope) {
      continue;
    }

    const joined = tokens.join(' ');
    let score = 10;
    if (item.titleLower === joined) {
      score += 220;
    } else if (item.leafKeyLower && item.leafKeyLower === joined) {
      score += 180;
    } else if (item.titleLower.startsWith(joined)) {
      score += 120;
    } else if (item.titleLower.includes(joined)) {
      score += 80;
    }

    let titleHits = 0;
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      if (item.titleLower === tok || item.leafKeyLower === tok) {
        score += 55;
        titleHits++;
      } else if (item.titleLower.startsWith(tok)) {
        score += 35;
        titleHits++;
      } else if (item.titleLower.includes(tok)) {
        score += 22;
        titleHits++;
      } else if (item.secondaryLower.includes(tok)) {
        score += 8;
      }
    }
    if (titleHits === tokens.length) score += 30;
    if (item.category === 'device') score += 12;
    if (item.isBlueprintAvailable) score += 8;
    if (activeDeviceId && item.deviceId === activeDeviceId) score += 6;

    scored.push({ item, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.title.length - b.item.title.length;
  });

  const totalMatches = scope === 'all' ? countsByScope.all : countsByScope[scope];
  const results = scored.slice(0, maxResults).map((s) => s.item);

  return {
    results,
    totalMatches,
    countsByScope,
  };
}
