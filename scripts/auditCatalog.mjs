import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const TMP_DIR = path.join(ROOT, 'node_modules', '.cache', 'infrablueprint-gen');
const CACHE_DIR = path.join(ROOT, '.cache');
const OUT_PATH = path.join(ROOT, 'public', 'catalog-audit.json');
const MAX_REPORT_BYTES = 150 * 1024;
const MAX_ISSUES_PER_DEVICE = 10;

const HTTP_METHODS = new Set([
  'get',
  'post',
  'put',
  'delete',
  'patch',
  'head',
  'options',
]);

const SQL_MATH_REGEX_LEAK_RE =
  /\b(SELECT\s+|LEFT\s+JOIN|INNER\s+JOIN|RIGHT\s+JOIN|OUTER\s+JOIN|JOIN\s+\w+\s+ON|COALESCE\s*\(|CASE\s+WHEN|GROUP\s+BY|ORDER\s+BY|CAST\s*\(|CONCAT\s*\(|NVL\s*\()\b|1024\s*\^|1024\s*\*\*|1073741824|1048576|1000\s*\^|\/\s*1024|\*\s*512|>>\s*\d+|(?:^|[\s(])\/(?:\\.|[^/\s]){2,}\/[gimsuy]+\b/i;

const STOP_WORDS = new Set([
  'about', 'after', 'also', 'before', 'being', 'between', 'blank', 'check',
  'collected', 'column', 'columns', 'common', 'confirm', 'data', 'default',
  'device', 'devices', 'direct', 'displayed', 'empty', 'enabled', 'ensure',
  'every', 'field', 'fields', 'file', 'files', 'from', 'have', 'info', 'into',
  'item', 'items', 'list', 'matching', 'missing', 'more', 'name', 'names',
  'note', 'only', 'other', 'output', 'page', 'report', 'reports', 'return',
  'returned', 'returns', 'rows', 'same', 'sheet', 'should', 'show', 'shown',
  'shows', 'some', 'status', 'such', 'that', 'their', 'them', 'then', 'there',
  'these', 'this', 'those', 'through', 'time', 'true', 'false', 'type',
  'under', 'unit', 'units', 'until', 'used', 'using', 'value', 'values',
  'verify', 'watch', 'when', 'where', 'which', 'while', 'will', 'with',
  'without', 'would', 'your',
]);

function toPosixPath(p) {
  return p.replace(/\\/g, '/');
}

function parseCliArgs(argv) {
  const openApiDirs = [];
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg.startsWith('--openapi-dir=')) {
      const val = arg.slice('--openapi-dir='.length).trim();
      if (val) openApiDirs.push(path.resolve(process.cwd(), val));
    } else if (arg === '--openapi-dir' && i + 1 < argv.length) {
      const val = argv[++i].trim();
      if (val) openApiDirs.push(path.resolve(process.cwd(), val));
    }
  }

  return { openApiDirs, dryRun };
}

function loadRegistryAndExplainer() {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const entryFile = path.join(TMP_DIR, 'audit_entry.ts');
  const outBundle = path.join(TMP_DIR, 'audit_bundle.cjs');

  const regPosix = toPosixPath(path.join(ROOT, 'src', 'data', 'registry.ts'));
  const explainerPosix = toPosixPath(
    path.join(ROOT, 'src', 'utils', 'plainEnglishFieldExplainer.ts'),
  );

  fs.writeFileSync(
    entryFile,
    `
import {
  BLUEPRINTS,
  DOMAINS,
  getBrandDisplayName,
} from '${regPosix}';
import {
  explainReportField,
} from '${explainerPosix}';

export const AUDIT_DATA = {
  BLUEPRINTS,
  DOMAINS,
  getBrandDisplayName,
  explainReportField,
};
`,
    'utf8',
  );

  const require = createRequire(import.meta.url);
  const esbuild = require('esbuild');
  esbuild.buildSync({
    entryPoints: [entryFile],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: outBundle,
  });

  delete require.cache[require.resolve(outBundle)];
  const mod = require(outBundle);
  return mod.AUDIT_DATA;
}

function walkSpecFiles(dir, out, seen) {
  if (!fs.existsSync(dir)) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSpecFiles(full, out, seen);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (ext === '.yaml' || ext === '.yml' || ext === '.json') {
        const resolved = path.resolve(full);
        if (!seen.has(resolved)) {
          seen.add(resolved);
          out.push(resolved);
        }
      }
    }
  }
}

function stripYamlQuotes(str) {
  const s = str.trim();
  if (
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2) ||
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2)
  ) {
    return s.slice(1, -1).replace(/''/g, "'");
  }
  return s;
}

function extractUrlHostAndBase(urlStr) {
  const cleaned = stripYamlQuotes(urlStr);
  try {
    const parsed = new URL(cleaned);
    const base = parsed.pathname.replace(/\/+$/, '');
    return {
      host: parsed.hostname.toLowerCase(),
      basePath: base === '/' ? '' : base,
    };
  } catch {
    if (cleaned.startsWith('/')) {
      const base = cleaned.replace(/\/+$/, '');
      return { host: '', basePath: base === '/' ? '' : base };
    }
    return { host: '', basePath: '' };
  }
}

function normalizeRestPath(rawPath, stripBasePaths = []) {
  if (!rawPath) return '';
  let p = String(rawPath).trim();
  p = p.replace(/^https?:\/\/[^/\s]+/i, '');
  p = p.split('?')[0].split('#')[0].trim();
  if (!p) return '';
  if (!p.startsWith('/')) p = `/${p}`;

  for (const base of stripBasePaths) {
    if (!base) continue;
    const b = base.toLowerCase();
    const pLow = p.toLowerCase();
    if (pLow === b) {
      p = '/';
      break;
    }
    if (pLow.startsWith(`${b}/`)) {
      p = p.slice(b.length);
      break;
    }
  }

  p = p.replace(/\/{2,}/g, '/');
  if (p.length > 1) p = p.replace(/\/+$/, '');

  // Normalize path params ({id}, <id>) and OData function args ((period='D30') / (period='{period}'))
  p = p.replace(/\{[^}]+\}/g, '{param}');
  p = p.replace(/<[^>]+>/g, '{param}');
  p = p.replace(/\(([^)]+)\)/g, (_m, inner) => {
    const normalizedInner = inner
      .replace(/=\s*'[^']*'/g, '={param}')
      .replace(/=\s*"[^"]*"/g, '={param}')
      .replace(/=\s*\{[^}]+\}/g, '={param}');
    return `(${normalizedInner})`;
  });

  return p.toLowerCase();
}

function parseJsonOpenApiSpec(content, absPath, explicitDir) {
  let doc;
  try {
    doc = JSON.parse(content);
  } catch {
    return null;
  }
  if (
    !doc ||
    typeof doc !== 'object' ||
    (typeof doc.openapi !== 'string' && typeof doc.swagger !== 'string') ||
    !doc.paths ||
    typeof doc.paths !== 'object' ||
    Array.isArray(doc.paths)
  ) {
    return null;
  }

  const serverUrls = [];
  if (Array.isArray(doc.servers)) {
    for (const s of doc.servers) {
      if (s && typeof s.url === 'string' && s.url.trim()) {
        serverUrls.push(s.url.trim());
      }
    }
  }
  if (typeof doc.host === 'string' && doc.host.trim()) {
    const scheme = Array.isArray(doc.schemes) && doc.schemes[0] ? doc.schemes[0] : 'https';
    const base = typeof doc.basePath === 'string' ? doc.basePath : '';
    serverUrls.push(`${scheme}://${doc.host.trim()}${base}`);
  }

  const serverHosts = [];
  const serverBasePaths = [];
  for (const u of serverUrls) {
    const { host, basePath } = extractUrlHostAndBase(u);
    if (host && !serverHosts.includes(host)) serverHosts.push(host);
    if (basePath && !serverBasePaths.includes(basePath)) serverBasePaths.push(basePath);
  }

  const operations = new Set();
  for (const [rawPath, pathItem] of Object.entries(doc.paths)) {
    if (!pathItem || typeof pathItem !== 'object') continue;
    const norm = normalizeRestPath(rawPath, serverBasePaths);
    if (!norm) continue;
    for (const key of Object.keys(pathItem)) {
      const m = key.toLowerCase();
      if (HTTP_METHODS.has(m)) {
        operations.add(`${m.toUpperCase()} ${norm}`);
      }
    }
  }

  if (operations.size === 0) return null;

  const relFromRoot = toPosixPath(path.relative(ROOT, absPath));
  return {
    relPath: relFromRoot.startsWith('..') ? toPosixPath(absPath) : relFromRoot,
    title: typeof doc.info?.title === 'string' ? doc.info.title : '',
    serverHosts,
    serverBasePaths,
    operations,
    fromExplicitDir: explicitDir,
  };
}

function parseYamlOpenApiSpec(content, absPath, explicitDir) {
  // Fast pre-check before line scanning
  if (
    !/^(openapi|swagger)\s*:/m.test(content) ||
    !/^paths\s*:/m.test(content)
  ) {
    return null;
  }

  const lines = content.split(/\r?\n/);
  let topSection = '';
  let title = '';
  const serverUrls = [];
  let swaggerHost = '';
  let swaggerBasePath = '';

  let pathIndent = -1;
  let methodIndent = -1;
  let currentRawPath = '';
  const rawOperations = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line || /^\s*#/.test(line)) continue;

    const indentMatch = line.match(/^(\s*)(.*)$/);
    const indent = indentMatch ? indentMatch[1].length : 0;
    const trimmed = indentMatch ? indentMatch[2].trim() : '';
    if (!trimmed) continue;

    if (indent === 0) {
      const keyMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*:(.*)$/);
      topSection = keyMatch ? keyMatch[1] : '';
      if (topSection === 'host' && keyMatch[2]) {
        swaggerHost = stripYamlQuotes(keyMatch[2]);
      } else if (topSection === 'basePath' && keyMatch[2]) {
        swaggerBasePath = stripYamlQuotes(keyMatch[2]);
      }
      currentRawPath = '';
      methodIndent = -1;
      continue;
    }

    if (topSection === 'info' && !title) {
      const m = trimmed.match(/^title\s*:\s*(.+)$/);
      if (m) title = stripYamlQuotes(m[1]);
    } else if (topSection === 'servers') {
      const m = trimmed.match(/^(?:-\s*)?url\s*:\s*(.+)$/);
      if (m) {
        const val = m[1].replace(/\s+#.*$/, '').trim();
        if (val) serverUrls.push(stripYamlQuotes(val));
      }
    } else if (topSection === 'paths') {
      if (pathIndent === -1) {
        pathIndent = indent;
      }

      if (indent === pathIndent) {
        methodIndent = -1;
        currentRawPath = '';
        if (trimmed.endsWith(':')) {
          const candidate = stripYamlQuotes(trimmed.slice(0, -1));
          if (candidate.startsWith('/')) {
            currentRawPath = candidate;
          }
        }
        continue;
      }

      if (currentRawPath && indent > pathIndent) {
        if (methodIndent === -1) {
          methodIndent = indent;
        }
        if (indent === methodIndent && trimmed.endsWith(':')) {
          const key = stripYamlQuotes(trimmed.slice(0, -1)).toLowerCase();
          if (HTTP_METHODS.has(key)) {
            rawOperations.push([key.toUpperCase(), currentRawPath]);
          }
        }
      }
    }
  }

  if (swaggerHost) {
    serverUrls.push(`https://${swaggerHost}${swaggerBasePath}`);
  }

  const serverHosts = [];
  const serverBasePaths = [];
  for (const u of serverUrls) {
    const { host, basePath } = extractUrlHostAndBase(u);
    if (host && !serverHosts.includes(host)) serverHosts.push(host);
    if (basePath && !serverBasePaths.includes(basePath)) serverBasePaths.push(basePath);
  }

  const operations = new Set();
  for (const [method, rawPath] of rawOperations) {
    const norm = normalizeRestPath(rawPath, serverBasePaths);
    if (norm) operations.add(`${method} ${norm}`);
  }

  if (operations.size === 0) return null;

  const relFromRoot = toPosixPath(path.relative(ROOT, absPath));
  return {
    relPath: relFromRoot.startsWith('..') ? toPosixPath(absPath) : relFromRoot,
    title,
    serverHosts,
    serverBasePaths,
    operations,
    fromExplicitDir: explicitDir,
  };
}

function loadLocalOpenApiSpecs(openApiDirs) {
  const candidates = [];
  const seen = new Set();

  for (const dir of openApiDirs) {
    walkSpecFiles(dir, candidates, seen);
  }
  const explicitCount = candidates.length;
  walkSpecFiles(CACHE_DIR, candidates, seen);

  const specs = [];
  for (let idx = 0; idx < candidates.length; idx++) {
    const absPath = candidates[idx];
    const fromExplicitDir = idx < explicitCount;
    const ext = path.extname(absPath).toLowerCase();
    let content;
    try {
      content = fs.readFileSync(absPath, 'utf8');
    } catch {
      continue;
    }
    const parsed =
      ext === '.json'
        ? parseJsonOpenApiSpec(content, absPath, fromExplicitDir)
        : parseYamlOpenApiSpec(content, absPath, fromExplicitDir);
    if (parsed) {
      specs.push(parsed);
    }
  }

  specs.sort((a, b) => a.relPath.localeCompare(b.relPath));
  return specs;
}

function specAppliesToBlueprint(spec, bp) {
  const targetParts = [
    bp.id,
    bp.brand,
    bp.deviceFamily,
    bp.prerequisiteSummary?.targetValue || '',
    ...(bp.collectionMethods || []).map(
      (m) => `${m.id} ${m.label} ${m.runnerSpec?.baseUrlHint || ''}`,
    ),
    ...(bp.officialGuides || []).map((g) => `${g.url} ${g.title}`),
    ...(bp.referenceFiles || []).map((r) => `${r.localPath} ${r.title}`),
  ];
  const bpText = targetParts.join(' ').toLowerCase();

  if (spec.serverHosts.length > 0) {
    for (const host of spec.serverHosts) {
      if (bpText.includes(host)) return true;
      if (
        host === 'graph.microsoft.com' &&
        (bp.collectionMethods || []).some(
          (m) => m.id === 'ms_graph_rest' || m.id === 'mg_graph_ps',
        )
      ) {
        return true;
      }
    }
    return false;
  }

  // Hostless spec: match by blueprint id, brand/family tokens, or explicit referenceFiles
  const specText = `${spec.relPath} ${spec.title}`.toLowerCase();
  const idTokens = bp.id
    .toLowerCase()
    .split(/[-_]+/)
    .filter((t) => t.length >= 4);
  if (specText.includes(bp.id.toLowerCase())) return true;
  if (idTokens.length > 0 && idTokens.every((t) => specText.includes(t))) return true;

  for (const ref of bp.referenceFiles || []) {
    const base = path.basename(ref.localPath || '').toLowerCase();
    if (base && specText.includes(base)) return true;
  }

  return false;
}

function extractDomainTokens(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 4 && !STOP_WORDS.has(t)),
  );
}

function isValidHttpsUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!/^https:\/\/\S+$/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function collectPlainEnglishStrings(exp) {
  if (!exp || typeof exp !== 'object') return [];
  const texts = [
    exp.whatItIs,
    exp.whyPresented,
    exp.simpleEnglishRule,
    exp.quickManualCheck,
    exp.whatToCheck?.healthyValue,
    exp.whatToCheck?.commonTrap,
    exp.granularity?.label,
    exp.granularity?.beginnerHint,
    exp.rawToReportFlow?.simpleRule,
  ];
  if (Array.isArray(exp.relevantTraps)) {
    texts.push(...exp.relevantTraps);
  }
  if (Array.isArray(exp.beginnerChecklist)) {
    for (const item of exp.beginnerChecklist) {
      if (item) {
        texts.push(item.title, item.check);
      }
    }
  }
  return texts.filter((t) => typeof t === 'string' && t.trim().length > 0);
}

function isGenericFallbackExplanation(exp, record) {
  if (!exp || typeof exp !== 'object') return true;
  if (typeof exp.isAutoDrafted === 'boolean') {
    return exp.isAutoDrafted;
  }
  // Pre-Track 2 compatibility check
  const what = (exp.whatItIs || '').trim();
  const why = (exp.whyPresented || '').trim();
  const genericWhat =
    what.startsWith(`The "${record.columnName.trim()}" attribute collected from`) &&
    what.endsWith('report sheet.');
  const genericWhy = why.startsWith('Provides clear visibility into ');
  return genericWhat && genericWhy;
}

function auditDevice(bp, domainLabelMap, getBrandDisplayName, explainReportField, openApiSpecs) {
  const brandDisplay = getBrandDisplayName(bp);
  const deviceName = bp.deviceFamily.toLowerCase().includes(brandDisplay.toLowerCase())
    ? bp.deviceFamily
    : `${brandDisplay} ${bp.deviceFamily}`;
  const domainLabel = domainLabelMap.get(bp.domainId) ?? bp.domainId;

  const sheetNames = new Set((bp.reportTabs || []).map((t) => t.reportName));

  const sfNames = new Set();
  const sfBaseNames = new Set();
  for (const sf of bp.syntheticFiles || []) {
    if (!sf.fileName) continue;
    const lower = sf.fileName.trim().toLowerCase();
    sfNames.add(lower);
    sfBaseNames.add(lower.split('/').pop() || lower);
  }

  const cmdFileSet = new Set();
  const cmdByFile = new Map();
  for (const cmd of bp.commands || []) {
    const label = cmd.httpMethod
      ? `${cmd.httpMethod} ${cmd.commandOrPath}`
      : cmd.commandOrPath;
    if (cmd.targetFileName) {
      const tLower = cmd.targetFileName.trim().toLowerCase();
      cmdFileSet.add(tLower);
      if (cmd.kind === 'data' && !cmdByFile.has(tLower)) {
        cmdByFile.set(tLower, label);
      }
    }
    if (cmd.cliOutputFileName) {
      const cLower = cmd.cliOutputFileName.trim().toLowerCase();
      cmdFileSet.add(cLower);
      if (cmd.kind === 'data' && !cmdByFile.has(cLower)) {
        cmdByFile.set(cLower, label);
      }
    }
  }

  const headers = bp.reportHeaders || [];
  const totalFields = headers.length;

  let verifiedLinksCount = 0;
  let brokenLinksCount = 0;
  let duplicateColumnsCount = 0;
  let genericFallbackCount = 0;
  let sqlMathLeakCount = 0;

  const criticalIssues = [];
  const advisoryIssues = [];
  const seenIssues = new Set();

  const pushUnique = (arr, msg) => {
    if (!seenIssues.has(msg)) {
      seenIssues.add(msg);
      arr.push(msg);
    }
  };

  // (b) Provenance check
  const guides = bp.officialGuides || [];
  const validGuides = guides.filter((g) => isValidHttpsUrl(g?.url));
  const hasOfficialDocs = validGuides.length > 0;
  if (!hasOfficialDocs) {
    pushUnique(criticalIssues, 'Missing valid https:// URL in officialGuides');
  } else {
    for (const g of guides) {
      if (!isValidHttpsUrl(g?.url)) {
        pushUnique(
          criticalIssues,
          `Invalid officialGuides URL: ${g?.url ? String(g.url) : '(empty)'}`,
        );
      }
    }
  }

  // Track duplicates per sheet and check each field
  const seenSheetColumns = new Set();
  const duplicateSamples = [];
  const unrelatedTrapSamples = [];

  for (const h of headers) {
    // 1. Duplicate columnName within same reportName sheet
    const dupKey = `${(h.reportName || '').trim().toLowerCase()}::${(h.columnName || '').trim().toLowerCase()}`;
    if (seenSheetColumns.has(dupKey)) {
      duplicateColumnsCount++;
      if (duplicateSamples.length < 3) {
        duplicateSamples.push(`"${h.reportName} -> ${h.columnName}"`);
      }
    } else {
      seenSheetColumns.add(dupKey);
    }

    // 2. Structural parity checks
    let headerBroken = 0;
    if (!sheetNames.has(h.reportName)) {
      headerBroken++;
      pushUnique(
        criticalIssues,
        `Header "${h.columnName}" references unknown sheet "${h.reportName}"`,
      );
    }
    if (h.clickable && !sheetNames.has(h.clickable)) {
      headerBroken++;
      pushUnique(
        criticalIssues,
        `Broken clickable sheet "${h.clickable}" on "${h.reportName} -> ${h.columnName}"`,
      );
    }

    if (h.sourceType !== 'external_db') {
      const primaryFile = (h.fileName || h.cliFileName || '').trim();
      if (!primaryFile) {
        headerBroken++;
        pushUnique(
          criticalIssues,
          `On-device header "${h.reportName} -> ${h.columnName}" has no source fileName`,
        );
      } else {
        const filesToCheck = [h.fileName, h.cliFileName]
          .filter(Boolean)
          .map((f) => f.trim().toLowerCase());
        const hasCmd =
          filesToCheck.some((f) => cmdFileSet.has(f)) ||
          Boolean(h.baselineCommandOrEndpoint);
        if (!hasCmd) {
          headerBroken++;
          pushUnique(
            criticalIssues,
            `Unmapped source file "${primaryFile}" (no matching command) for "${h.reportName} -> ${h.columnName}"`,
          );
        }

        const primaryLower = primaryFile.toLowerCase();
        const primaryBase = primaryLower.split('/').pop() || primaryLower;
        if (!sfNames.has(primaryLower) && !sfBaseNames.has(primaryBase)) {
          headerBroken++;
          pushUnique(
            criticalIssues,
            `Missing syntheticFile "${primaryFile}" referenced by "${h.reportName} -> ${h.columnName}"`,
          );
        }
      }
    }

    if (headerBroken === 0) {
      verifiedLinksCount++;
    } else {
      brokenLinksCount += headerBroken;
    }

    // 3. Explainer quality check
    const fileLower = (h.fileName || '').trim().toLowerCase();
    const cliFileLower = (h.cliFileName || '').trim().toLowerCase();
    const resolvedCmd =
      h.baselineCommandOrEndpoint ||
      cmdByFile.get(fileLower) ||
      (cliFileLower ? cmdByFile.get(cliFileLower) : '') ||
      '';

    const record = {
      id: `${bp.id}::${h.id}`,
      headerId: h.id,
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
    };

    const exp = explainReportField(record, bp.traps, bp);

    if (isGenericFallbackExplanation(exp, record)) {
      genericFallbackCount++;
    }

    let fieldHasLeak = false;
    if (!exp?.simpleEnglishRule || !exp.simpleEnglishRule.trim()) {
      fieldHasLeak = true;
      pushUnique(
        criticalIssues,
        `Empty simpleEnglishRule on "${h.reportName} -> ${h.columnName}"`,
      );
    }

    const plainStrings = collectPlainEnglishStrings(exp);
    for (const txt of plainStrings) {
      if (SQL_MATH_REGEX_LEAK_RE.test(txt)) {
        fieldHasLeak = true;
        pushUnique(
          criticalIssues,
          `Technical SQL/regex/math leak in explainer for "${h.reportName} -> ${h.columnName}"`,
        );
        break;
      }
    }
    if (fieldHasLeak) {
      sqlMathLeakCount++;
    }

    // Check unrelated trap attachment when relevantTraps is populated
    if (Array.isArray(exp?.relevantTraps) && exp.relevantTraps.length > 0) {
      const fieldTokens = extractDomainTokens(
        `${record.columnName} ${record.mainColumnName} ${record.reportName} ${record.rawFieldPath} ${record.commandOrEndpoint} ${record.metricUnitType}`,
      );
      const fileBase = (record.fileName || '').split('/').pop()?.toLowerCase() || '';
      for (const trapText of exp.relevantTraps) {
        const trapStr = String(trapText || '');
        const trapLower = trapStr.toLowerCase();
        if (fileBase && trapLower.includes(fileBase)) continue;
        const trapTokens = extractDomainTokens(trapStr);
        let overlap = 0;
        for (const t of fieldTokens) {
          if (trapTokens.has(t)) overlap++;
        }
        if (overlap === 0 && fieldTokens.size > 0 && trapTokens.size > 0) {
          if (unrelatedTrapSamples.length < 3) {
            unrelatedTrapSamples.push(`"${h.reportName} -> ${h.columnName}"`);
          }
        }
      }
    }
  }

  if (duplicateColumnsCount > 0) {
    pushUnique(
      advisoryIssues,
      `${duplicateColumnsCount} duplicate columnName entries in same sheet (e.g. ${duplicateSamples.join(', ')})`,
    );
  }
  if (unrelatedTrapSamples.length > 0) {
    pushUnique(
      advisoryIssues,
      `Potential unrelated trap match on ${unrelatedTrapSamples.join(', ')}`,
    );
  }
  if (genericFallbackCount > 0) {
    pushUnique(
      advisoryIssues,
      `${genericFallbackCount}/${totalFields} fields use generic auto-drafted explainer fallback`,
    );
  }

  // (d) Optional OpenAPI path check
  const restCommands = (bp.commands || []).filter(
    (c) => c.kind === 'data' && Boolean(c.httpMethod),
  );
  const totalRestEndpoints = restCommands.length;
  let specMatchedEndpoints = 0;

  if (totalRestEndpoints > 0 && openApiSpecs.length > 0) {
    const applicableSpecs = openApiSpecs.filter((s) =>
      specAppliesToBlueprint(s, bp),
    );
    if (applicableSpecs.length > 0) {
      for (const cmd of restCommands) {
        const httpMethod = String(cmd.httpMethod).toUpperCase();
        let matched = false;
        for (const spec of applicableSpecs) {
          const normPath = normalizeRestPath(
            cmd.commandOrPath,
            spec.serverBasePaths,
          );
          if (normPath && spec.operations.has(`${httpMethod} ${normPath}`)) {
            matched = true;
            break;
          }
        }
        if (matched) specMatchedEndpoints++;
      }
    }
  }

  // Trust level rules
  let trustLevel;
  if (
    specMatchedEndpoints > 0 &&
    brokenLinksCount === 0 &&
    sqlMathLeakCount === 0
  ) {
    trustLevel = 'spec_verified';
  } else if (
    hasOfficialDocs &&
    brokenLinksCount === 0 &&
    sqlMathLeakCount === 0
  ) {
    trustLevel = 'doc_referenced';
  } else {
    trustLevel = 'needs_review';
  }

  const combinedIssues = [...criticalIssues, ...advisoryIssues].slice(
    0,
    MAX_ISSUES_PER_DEVICE,
  );

  return {
    deviceId: bp.id,
    deviceName,
    trustLevel,
    totalFields,
    verifiedLinksCount,
    brokenLinksCount,
    duplicateColumnsCount,
    genericFallbackCount,
    sqlMathLeakCount,
    specMatchedEndpoints,
    totalRestEndpoints,
    hasOfficialDocs,
    issues: combinedIssues,
  };
}

function main() {
  const t0 = Date.now();
  const { openApiDirs, dryRun } = parseCliArgs(process.argv.slice(2));
  const data = loadRegistryAndExplainer();
  const openApiSpecs = loadLocalOpenApiSpecs(openApiDirs);

  const domainLabelMap = new Map(
    (data.DOMAINS || []).map((d) => [d.id, d.label]),
  );

  const devices = {};
  const totals = {
    totalDevices: 0,
    totalFields: 0,
    specVerifiedDevices: 0,
    docReferencedDevices: 0,
    needsReviewDevices: 0,
    totalBrokenLinks: 0,
    totalDuplicateColumns: 0,
    totalGenericFallbacks: 0,
    totalSqlMathLeaks: 0,
  };

  for (const bp of data.BLUEPRINTS) {
    const summary = auditDevice(
      bp,
      domainLabelMap,
      data.getBrandDisplayName,
      data.explainReportField,
      openApiSpecs,
    );
    devices[bp.id] = summary;
    totals.totalDevices++;
    totals.totalFields += summary.totalFields;
    if (summary.trustLevel === 'spec_verified') totals.specVerifiedDevices++;
    else if (summary.trustLevel === 'doc_referenced') totals.docReferencedDevices++;
    else totals.needsReviewDevices++;
    totals.totalBrokenLinks += summary.brokenLinksCount;
    totals.totalDuplicateColumns += summary.duplicateColumnsCount;
    totals.totalGenericFallbacks += summary.genericFallbackCount;
    totals.totalSqlMathLeaks += summary.sqlMathLeakCount;
  }

  const report = {
    schemaVersion: '1.0.0',
    generatedAt: new Date().toISOString(),
    openApiSpecsUsed: openApiSpecs.map((s) => s.relPath),
    totals,
    devices,
  };

  const json = JSON.stringify(report);
  const bytes = Buffer.byteLength(json, 'utf8');
  if (bytes >= MAX_REPORT_BYTES) {
    throw new Error(
      `[auditCatalog] Report size ${bytes} bytes exceeds 150 KB limit (${MAX_REPORT_BYTES} bytes)`,
    );
  }

  if (!dryRun) {
    fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
    fs.writeFileSync(OUT_PATH, json, 'utf8');
  }

  const sizeKb = (bytes / 1024).toFixed(1);
  console.log(
    `[auditCatalog]${dryRun ? ' (dry-run)' : ''} ${totals.totalDevices} devices, ${totals.totalFields} fields | spec_verified=${totals.specVerifiedDevices}, doc_referenced=${totals.docReferencedDevices}, needs_review=${totals.needsReviewDevices} | brokenLinks=${totals.totalBrokenLinks}, dupCols=${totals.totalDuplicateColumns}, genericFallbacks=${totals.totalGenericFallbacks}, sqlMathLeaks=${totals.totalSqlMathLeaks} | specs=${openApiSpecs.length} | ${sizeKb} KB in ${Date.now() - t0}ms`,
  );
}

main();
