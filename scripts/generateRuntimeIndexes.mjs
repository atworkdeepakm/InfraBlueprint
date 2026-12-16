import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const REGISTRY_PATH = path.join(ROOT, 'src', 'data', 'registry.ts');
const GENERATED_DIR = path.join(ROOT, 'src', 'data', 'generated');
const PUBLIC_DIR = path.join(ROOT, 'public');
const TMP_DIR = path.join(ROOT, 'node_modules', '.cache', 'infrablueprint-gen');

function toPosixPath(p) {
  return p.replace(/\\/g, '/');
}

/**
 * Parses src/data/registry.ts (read-only) to map every entry in `export const BLUEPRINTS`
 * to its exact relative module path (normalized to POSIX forward slashes for ../blueprints/...).
 */
function parseRegistryBlueprintImports() {
  const src = fs.readFileSync(REGISTRY_PATH, 'utf8');
  const importMap = new Map();
  const importRe = /import\s+([A-Za-z0-9_$]+)\s+from\s+['"](\.\/blueprints\/[^'"]+)['"]\s*;/g;
  let match;
  while ((match = importRe.exec(src)) !== null) {
    const varName = match[1];
    const relFromData = toPosixPath(match[2]).replace(/^\.\//, '../');
    importMap.set(varName, relFromData);
  }

  const arrayMatch = src.match(
    /export\s+const\s+BLUEPRINTS\s*:\s*DeviceBlueprint\[\]\s*=\s*\[([\s\S]*?)\];/,
  );
  if (!arrayMatch) {
    throw new Error('Could not locate `export const BLUEPRINTS` in src/data/registry.ts');
  }

  const body = arrayMatch[1]
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  const entries = body
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((expr) => expr.replace(/\s+as\s+DeviceBlueprint\b/g, '').trim());

  const orderedPaths = entries.map((varName) => {
    const loaderPath = importMap.get(varName);
    if (!loaderPath) {
      throw new Error(`No import path found in registry.ts for BLUEPRINTS entry: ${varName}`);
    }
    return loaderPath;
  });

  return orderedPaths;
}

function loadRegistryAndSearchData() {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const entryFile = path.join(TMP_DIR, 'extract_entry.ts');
  const outBundle = path.join(TMP_DIR, 'extract_bundle.cjs');

  const regPosix = toPosixPath(path.join(ROOT, 'src', 'data', 'registry.ts'));
  const catPosix = toPosixPath(path.join(ROOT, 'src', 'data', 'deviceCatalogDirectory.ts'));
  const searchPosix = toPosixPath(path.join(ROOT, 'src', 'utils', 'globalSearchIndex.ts'));
  const fieldPosix = toPosixPath(path.join(ROOT, 'src', 'utils', 'plainEnglishFieldExplainer.ts'));

  fs.writeFileSync(
    entryFile,
    `
import {
  BLUEPRINTS,
  DOMAINS,
  ROADMAP_DEVICES,
  USE_CASES,
  USE_CASE_ORDER,
  getBrandDisplayName,
} from '${regPosix}';
import {
  CATALOG_DOMAINS,
  DOC_READINESS_META,
  DEVICE_REQUESTS_STORAGE_KEY,
  resolveCatalogDirectory,
} from '${catPosix}';
import {
  buildGlobalSearchIndex,
  compactSearchIndex,
} from '${searchPosix}';
import {
  compactFieldLookupIndex,
} from '${fieldPosix}';

const resolvedCatalog = resolveCatalogDirectory(BLUEPRINTS);
const fullIndex = buildGlobalSearchIndex(
  BLUEPRINTS,
  DOMAINS,
  resolvedCatalog,
  getBrandDisplayName,
);
const compactIndex = compactSearchIndex(fullIndex);

// Build deduplicated plain-English field lookup records across all 99 blueprints
const domainLabelMap = new Map(DOMAINS.map((d) => [d.id, d.label]));
const fieldRecords = [];
for (const bp of BLUEPRINTS) {
  const brandDisplay = getBrandDisplayName(bp);
  const deviceName = bp.deviceFamily.toLowerCase().includes(brandDisplay.toLowerCase())
    ? bp.deviceFamily
    : brandDisplay + ' ' + bp.deviceFamily;
  const domainLabel = domainLabelMap.get(bp.domainId) ?? bp.domainId;

  const cmdByFile = new Map();
  for (const cmd of bp.commands) {
    if (cmd.kind !== 'data') continue;
    const label = cmd.httpMethod ? (cmd.httpMethod + ' ' + cmd.commandOrPath) : cmd.commandOrPath;
    if (cmd.targetFileName && !cmdByFile.has(cmd.targetFileName.toLowerCase())) {
      cmdByFile.set(cmd.targetFileName.toLowerCase(), label);
    }
    if (cmd.cliOutputFileName && !cmdByFile.has(cmd.cliOutputFileName.toLowerCase())) {
      cmdByFile.set(cmd.cliOutputFileName.toLowerCase(), label);
    }
  }

  const seenKey = new Set();
  for (const h of bp.reportHeaders) {
    const dedupeKey = (h.reportName + '::' + h.columnName).toLowerCase();
    if (seenKey.has(dedupeKey)) continue;
    seenKey.add(dedupeKey);

    const fileLower = (h.fileName || '').toLowerCase();
    const cliFileLower = (h.cliFileName || '').toLowerCase();
    const resolvedCmd =
      h.baselineCommandOrEndpoint ||
      cmdByFile.get(fileLower) ||
      (cliFileLower ? cmdByFile.get(cliFileLower) : '') ||
      '';

    fieldRecords.push({
      id: bp.id + '::' + h.id,
      deviceId: bp.id,
      deviceName,
      brand: brandDisplay,
      domainLabel,
      reportName: h.reportName,
      mainColumnName: h.mainColumnName || h.columnName,
      columnName: h.columnName,
      rawFieldPath: h.rawFieldPath || h.cliFieldPath || '',
      fileName: h.fileName || h.cliFileName || '',
      commandOrEndpoint: resolvedCmd,
      metricUnitType: h.metricUnitType || 'String',
      logicsIfAny: h.logicsIfAny || '',
      sourceType: h.sourceType || 'on_device',
    });
  }
}
const compactFieldIndex = compactFieldLookupIndex(fieldRecords);

export const DATA = {
  BLUEPRINTS,
  DOMAINS,
  ROADMAP_DEVICES,
  USE_CASES,
  USE_CASE_ORDER,
  CATALOG_DOMAINS,
  DOC_READINESS_META,
  DEVICE_REQUESTS_STORAGE_KEY,
  resolvedCatalog: resolvedCatalog.map(({ blueprint: bp, ...rest }) => ({
    ...rest,
    ...(bp?.lastVerifiedDate ? { lastVerifiedDate: bp.lastVerifiedDate } : {}),
    ...(bp?.domainId ? { domainId: bp.domainId } : {}),
    ...(bp?.officialGuides?.length
      ? {
          officialGuides: bp.officialGuides.map((g) => ({
            title: g.title,
            url: g.url,
            docVersionScope: g.docVersionScope,
          })),
        }
      : {}),
    ...(bp?.reportTabs?.length
      ? { reportTabNames: bp.reportTabs.map((t) => t.reportName) }
      : {}),
  })),
  compactIndex,
  fullIndexCount: fullIndex.length,
  compactFieldIndex,
  fieldIndexCount: fieldRecords.length,
};
`,
    'utf8',
  );

  const esbuildBin = path.join(ROOT, 'node_modules', 'esbuild', 'bin', 'esbuild');
  execFileSync(
    process.execPath,
    [
      esbuildBin,
      entryFile,
      '--bundle',
      '--platform=node',
      '--format=cjs',
      `--outfile=${outBundle}`,
    ],
    { cwd: ROOT, stdio: 'pipe' },
  );

  const require = createRequire(import.meta.url);
  delete require.cache[require.resolve(outBundle)];
  const mod = require(outBundle);
  return mod.DATA;
}

function main() {
  const t0 = Date.now();
  const orderedLoaderPaths = parseRegistryBlueprintImports();
  const data = loadRegistryAndSearchData();

  if (orderedLoaderPaths.length !== data.BLUEPRINTS.length) {
    throw new Error(
      `Loader count (${orderedLoaderPaths.length}) !== BLUEPRINTS count (${data.BLUEPRINTS.length})`,
    );
  }

  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });

  // 1. Build lightweight BlueprintSummary[] (zero commands, reportHeaders, syntheticFiles, traps, or objectModel)
  const summaries = data.BLUEPRINTS.map((bp) => ({
    id: bp.id,
    domainId: bp.domainId,
    brand: bp.brand,
    ...(bp.wizardBrandLabel ? { wizardBrandLabel: bp.wizardBrandLabel } : {}),
    deviceFamily: bp.deviceFamily,
    hardwareTiers: bp.hardwareTiers,
    versions: bp.versions.map((v) => ({
      id: v.id,
      label: v.label,
      shortLabel: v.shortLabel,
      supportStatus: v.supportStatus,
      restApiVersion: v.restApiVersion,
      methodSupport: v.methodSupport,
      ...(v.deltaAlert ? { deltaAlert: v.deltaAlert } : {}),
    })),
    collectionMethods: bp.collectionMethods.map((m) => ({
      id: m.id,
      label: m.label,
      shortLabel: m.shortLabel,
      priorityRank: m.priorityRank,
      transport: m.transport,
      outputFormat: m.outputFormat,
      automationReadiness: m.automationReadiness,
      attributeCoverage: m.attributeCoverage,
      limitations: m.limitations,
      ...(m.bestWhenHint ? { bestWhenHint: m.bestWhenHint } : {}),
    })),
    reportTabNames: bp.reportTabs.map((t) => t.reportName),
    defaultReportTab: bp.reportTabs[0]?.reportName ?? '',
    lastVerifiedDate: bp.lastVerifiedDate ?? '',
    officialGuides: (bp.officialGuides ?? []).map((g) => ({
      title: g.title,
      url: g.url,
      docVersionScope: g.docVersionScope,
    })),
  }));

  const blueprintMetaSrc = `/* eslint-disable */
// AUTO-GENERATED by scripts/generateRuntimeIndexes.mjs — DO NOT EDIT MANUALLY.
import type {
  CollectionMethodId,
  CollectionMethodMeta,
  DeviceBlueprint,
  DomainId,
  DomainMeta,
  HardwareTier,
  RoadmapDeviceStub,
  UseCaseId,
  UseCaseMeta,
  VersionProfile,
} from '../../types/blueprint';

export type BlueprintSummaryMethod = Omit<CollectionMethodMeta, 'scriptConfig'>;
export type BlueprintSummaryVersion = Omit<
  VersionProfile,
  'endpointOverrides' | 'headerOverrides'
>;

export interface BlueprintSummary {
  id: string;
  domainId: DomainId;
  brand: string;
  wizardBrandLabel?: string;
  deviceFamily: string;
  hardwareTiers: HardwareTier[];
  versions: BlueprintSummaryVersion[];
  collectionMethods: BlueprintSummaryMethod[];
  reportTabNames: string[];
  defaultReportTab: string;
  lastVerifiedDate: string;
  officialGuides: Array<{
    title: string;
    url: string;
    docVersionScope: string;
  }>;
}

export const DOMAINS: DomainMeta[] = ${JSON.stringify(data.DOMAINS)};

export const USE_CASES: UseCaseMeta[] = ${JSON.stringify(data.USE_CASES)};

export const USE_CASE_ORDER: Record<UseCaseId, number> = ${JSON.stringify(data.USE_CASE_ORDER)};

export const ROADMAP_DEVICES: RoadmapDeviceStub[] = ${JSON.stringify(data.ROADMAP_DEVICES)};

export const BLUEPRINT_SUMMARIES: BlueprintSummary[] = ${JSON.stringify(summaries)};

export const DEFAULT_BLUEPRINT_ID = BLUEPRINT_SUMMARIES[0].id;

export function isUseCaseIncluded(
  minUseCase: UseCaseId,
  activeUseCase: UseCaseId,
): boolean {
  return USE_CASE_ORDER[minUseCase] <= USE_CASE_ORDER[activeUseCase];
}

export function getBlueprintSummaryById(deviceId: string): BlueprintSummary {
  return (
    BLUEPRINT_SUMMARIES.find((bp) => bp.id === deviceId) ??
    BLUEPRINT_SUMMARIES[0]
  );
}

export function getBrandDisplayName(
  bp: Pick<DeviceBlueprint | BlueprintSummary, 'brand' | 'wizardBrandLabel'>,
): string {
  return bp.wizardBrandLabel ?? bp.brand;
}

export function getDeviceModelDisplay(
  bp: Pick<DeviceBlueprint | BlueprintSummary, 'id' | 'deviceFamily'>,
  tier: HardwareTier,
): string {
  const short = tier.shortName ?? tier.name;
  switch (bp.id) {
    case 'pure-flasharray':
      return \`FlashArray \${short}\`;
    case 'dell-powerstore':
      return \`PowerStore \${short}\`;
    case 'netapp-ontap':
      return \`ONTAP \${short}\`;
    case 'dell-powervault-me':
    case 'dell-unity-xt':
    case 'hpe-alletra-primera':
    case 'hpe-nimble-alletra6k':
    case 'hpe-msa':
    case 'ibm-flashsystem':
    case 'enterprise-linux':
      return short;
    default:
      return \`\${bp.deviceFamily} (\${short})\`;
  }
}

export function getPreferredMethodForSummary(
  bp: BlueprintSummary,
  versionId?: string,
): CollectionMethodId {
  const ver =
    bp.versions.find((v) => v.id === versionId) ?? bp.versions[0];
  return (
    bp.collectionMethods.find(
      (m) => ver?.methodSupport?.[m.id]?.status === 'preferred',
    )?.id ??
    ver?.deltaAlert?.recommendedMethod ??
    bp.collectionMethods[0]?.id ??
    'rest_v2'
  );
}
`;

  fs.writeFileSync(path.join(GENERATED_DIR, 'blueprintMeta.ts'), blueprintMetaSrc, 'utf8');

  // 2. Build POSIX dynamic loader map with in-memory cache + in-flight dedupe
  const loaderEntries = data.BLUEPRINTS.map((bp, idx) => {
    const posixRel = toPosixPath(orderedLoaderPaths[idx]);
    return `  ${JSON.stringify(bp.id)}: () => import(${JSON.stringify(posixRel)}).then((m) => m.default as DeviceBlueprint),`;
  }).join('\n');

  const blueprintLoadersSrc = `/* eslint-disable */
// AUTO-GENERATED by scripts/generateRuntimeIndexes.mjs — DO NOT EDIT MANUALLY.
import type { DeviceBlueprint } from '../../types/blueprint';
import { DEFAULT_BLUEPRINT_ID } from './blueprintMeta';

export const BLUEPRINT_LOADERS: Record<string, () => Promise<DeviceBlueprint>> = {
${loaderEntries}
};

const blueprintCache = new Map<string, DeviceBlueprint>();
const inflightLoads = new Map<string, Promise<DeviceBlueprint>>();

export function getCachedBlueprintById(deviceId: string): DeviceBlueprint | undefined {
  return blueprintCache.get(deviceId);
}

export async function loadBlueprintById(deviceId: string): Promise<DeviceBlueprint> {
  const targetId = BLUEPRINT_LOADERS[deviceId] ? deviceId : DEFAULT_BLUEPRINT_ID;
  const cached = blueprintCache.get(targetId);
  if (cached) return cached;

  const inflight = inflightLoads.get(targetId);
  if (inflight) return inflight;

  const loader = BLUEPRINT_LOADERS[targetId];
  const promise = loader()
    .then((bp) => {
      blueprintCache.set(targetId, bp);
      inflightLoads.delete(targetId);
      return bp;
    })
    .catch((err) => {
      inflightLoads.delete(targetId);
      throw err;
    });

  inflightLoads.set(targetId, promise);
  return promise;
}
`;

  fs.writeFileSync(path.join(GENERATED_DIR, 'blueprintLoaders.ts'), blueprintLoadersSrc, 'utf8');

  // 3. Build lightweight pre-resolved catalogMeta.ts (zero registry.ts import at runtime)
  const catalogMetaSrc = `/* eslint-disable */
// AUTO-GENERATED by scripts/generateRuntimeIndexes.mjs — DO NOT EDIT MANUALLY.
import type {
  CatalogDomain,
  DeviceRequestItem,
  DocReadiness,
  MasterCatalogDevice,
} from '../deviceCatalogDirectory';

export type { CatalogDomain, DeviceRequestItem, DocReadiness, MasterCatalogDevice };

export interface ResolvedCatalogDevice extends MasterCatalogDevice {
  isAvailable: boolean;
  primaryTrackHint: string;
  domainId?: string;
  lastVerifiedDate?: string;
  officialGuides?: Array<{
    title: string;
    url: string;
    docVersionScope: string;
  }>;
  reportTabNames?: string[];
}

export const CATALOG_DOMAINS: readonly CatalogDomain[] = ${JSON.stringify(data.CATALOG_DOMAINS)} as const;

export const DEVICE_REQUESTS_STORAGE_KEY = ${JSON.stringify(data.DEVICE_REQUESTS_STORAGE_KEY)};

export const DOC_READINESS_META: Record<
  DocReadiness,
  { label: string; shortLabel: string; description: string }
> = ${JSON.stringify(data.DOC_READINESS_META)};

export const RESOLVED_CATALOG_DEVICES: ResolvedCatalogDevice[] = ${JSON.stringify(data.resolvedCatalog)};

export function readDeviceRequests(): DeviceRequestItem[] {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(DEVICE_REQUESTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DeviceRequestItem[]) : [];
  } catch {
    return [];
  }
}

export function writeDeviceRequests(items: DeviceRequestItem[]): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(DEVICE_REQUESTS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
`;

  fs.writeFileSync(path.join(GENERATED_DIR, 'catalogMeta.ts'), catalogMetaSrc, 'utf8');

  // 4. Write compact minified public/search-index.json
  const searchJson = JSON.stringify(data.compactIndex);
  const searchOutPath = path.join(PUBLIC_DIR, 'search-index.json');
  fs.writeFileSync(searchOutPath, searchJson, 'utf8');

  // 5. Write compact minified public/field-lookup-index.json
  const fieldJson = JSON.stringify(data.compactFieldIndex);
  const fieldOutPath = path.join(PUBLIC_DIR, 'field-lookup-index.json');
  fs.writeFileSync(fieldOutPath, fieldJson, 'utf8');

  const metaKb = (Buffer.byteLength(blueprintMetaSrc, 'utf8') / 1024).toFixed(1);
  const catKb = (Buffer.byteLength(catalogMetaSrc, 'utf8') / 1024).toFixed(1);
  const rawSearchBytes = Buffer.byteLength(searchJson, 'utf8');
  const gzipSearchBytes = zlib.gzipSync(searchJson, { level: 9 }).length;
  const rawFieldBytes = Buffer.byteLength(fieldJson, 'utf8');
  const gzipFieldBytes = zlib.gzipSync(fieldJson, { level: 9 }).length;

  console.log(
    `[generateRuntimeIndexes] ${data.BLUEPRINTS.length} blueprints | blueprintMeta.ts: ${metaKb} KB | catalogMeta.ts: ${catKb} KB | search-index.json: ${data.fullIndexCount} items (${(rawSearchBytes / 1024).toFixed(1)} KB raw / ${(gzipSearchBytes / 1024).toFixed(1)} KB gzip) | field-lookup-index.json: ${data.fieldIndexCount} fields (${(rawFieldBytes / 1024).toFixed(1)} KB raw / ${(gzipFieldBytes / 1024).toFixed(1)} KB gzip) in ${Date.now() - t0}ms`,
  );
}

main();
