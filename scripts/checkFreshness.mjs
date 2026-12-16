import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const PUBLIC_FRESHNESS_PATH = path.join(ROOT, 'public', 'freshness.json');
const GENERATED_META_PATH = path.join(ROOT, 'src', 'data', 'generated', 'blueprintMeta.ts');
const TMP_DIR = path.join(ROOT, 'node_modules', '.cache', 'infrablueprint-freshness');

const TIMEOUT_MS = 8000;
const MAX_CONCURRENCY = 5;
const USER_AGENT = 'InfraBlueprint-Freshness-Checker/1.0 (polite-head-only)';

const LOGIN_PORTAL_PATTERNS = [
  /\/login\b/i,
  /\/signin\b/i,
  /\/sign-in\b/i,
  /\/sso\b/i,
  /\/auth\b/i,
  /support\.broadcom\.com/i,
  /support\.hpe\.com/i,
  /dell\.com\/support\/home/i,
  /mysupport\.netapp\.com/i,
  /support\.purestorage\.com/i,
];

function parseCliDeviceFilter() {
  const arg = process.argv.find((a) => a.startsWith('--device='));
  return arg ? arg.slice('--device='.length).trim() : null;
}

function loadExistingSnapshot() {
  try {
    if (!fs.existsSync(PUBLIC_FRESHNESS_PATH)) return null;
    const parsed = JSON.parse(fs.readFileSync(PUBLIC_FRESHNESS_PATH, 'utf8'));
    if (parsed && typeof parsed === 'object' && parsed.devices) {
      return parsed;
    }
  } catch {
    // ignore corrupt existing file
  }
  return null;
}

function loadBlueprintSummaries() {
  if (!fs.existsSync(GENERATED_META_PATH)) {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'generateRuntimeIndexes.mjs')], {
      cwd: ROOT,
      stdio: 'inherit',
    });
  }
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const outBundle = path.join(TMP_DIR, 'meta.cjs');
  const esbuildBin = path.join(ROOT, 'node_modules', 'esbuild', 'bin', 'esbuild');
  execFileSync(
    process.execPath,
    [
      esbuildBin,
      GENERATED_META_PATH,
      '--bundle',
      '--platform=node',
      '--format=cjs',
      `--outfile=${outBundle}`,
    ],
    { cwd: ROOT, stdio: 'pipe' },
  );
  const require = createRequire(import.meta.url);
  delete require.cache[require.resolve(outBundle)];
  return require(outBundle).BLUEPRINT_SUMMARIES;
}

function parseGitHubRepo(url) {
  const m = url.match(/^https?:\/\/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (!m) return null;
  return { owner: m[1], repo: m[2].replace(/\.git$/i, '') };
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      redirect: 'follow',
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkGitHubRepo(owner, repo, sourceUrl, lastVerifiedDate) {
  const headers = {
    'User-Agent': USER_AGENT,
    Accept: 'application/vnd.github+json',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const relRes = await fetchWithTimeout(
      `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
      { method: 'GET', headers },
    );
    if (relRes.ok) {
      const rel = await relRes.json();
      const upstreamDate = rel.published_at || rel.created_at;
      const upstreamTag = rel.tag_name || rel.name;
      const status = isUpstreamNewer(upstreamDate, lastVerifiedDate)
        ? 'update_available'
        : 'up_to_date';
      return {
        status,
        sourceUrl: rel.html_url || sourceUrl,
        upstreamLastModified: upstreamDate,
        upstreamTag,
      };
    }

    // Fallback to latest commit timestamp if repo has no formal GitHub Releases
    const commitRes = await fetchWithTimeout(
      `https://api.github.com/repos/${owner}/${repo}/commits?per_page=1`,
      { method: 'GET', headers },
    );
    if (commitRes.ok) {
      const commits = await commitRes.json();
      const latestDate = commits?.[0]?.commit?.committer?.date;
      const sha = commits?.[0]?.sha?.slice(0, 7);
      const status = isUpstreamNewer(latestDate, lastVerifiedDate)
        ? 'update_available'
        : 'up_to_date';
      return {
        status,
        sourceUrl,
        upstreamLastModified: latestDate,
        upstreamTag: sha ? `commit ${sha}` : undefined,
      };
    }
    if (commitRes.status === 401 || commitRes.status === 403) {
      return {
        status: 'manual_check_only',
        sourceUrl,
        note: `GitHub API returned HTTP ${commitRes.status} (set GITHUB_TOKEN to raise rate limits)`,
      };
    }
    return {
      status: 'unreachable',
      sourceUrl,
      note: `GitHub API HTTP ${commitRes.status}`,
    };
  } catch (err) {
    return {
      status: 'unreachable',
      sourceUrl,
      note: err instanceof Error ? err.message : String(err),
    };
  }
}

function isUpstreamNewer(upstreamDateStr, lastVerifiedDateStr) {
  if (!upstreamDateStr || !lastVerifiedDateStr) return false;
  const upstreamMs = Date.parse(upstreamDateStr);
  const verifiedMs = Date.parse(lastVerifiedDateStr);
  if (Number.isNaN(upstreamMs) || Number.isNaN(verifiedMs)) return false;
  // Require upstream to be at least 24h newer than lastVerifiedDate to avoid timezone false positives
  return upstreamMs > verifiedMs + 24 * 60 * 60 * 1000;
}

async function checkPublicUrlHead(url, lastVerifiedDate) {
  if (LOGIN_PORTAL_PATTERNS.some((re) => re.test(url))) {
    return {
      status: 'manual_check_only',
      sourceUrl: url,
      note: 'Portal-gated vendor site — verify manually',
    };
  }

  try {
    const res = await fetchWithTimeout(url, {
      method: 'HEAD',
      headers: { 'User-Agent': USER_AGENT },
    });

    const finalUrl = res.url || url;
    if (
      res.status === 401 ||
      res.status === 403 ||
      LOGIN_PORTAL_PATTERNS.some((re) => re.test(finalUrl))
    ) {
      return {
        status: 'manual_check_only',
        sourceUrl: url,
        note: `HTTP ${res.status} / login-gated portal`,
      };
    }

    if (!res.ok) {
      return {
        status: 'unreachable',
        sourceUrl: url,
        note: `HTTP ${res.status}`,
      };
    }

    const lastMod = res.headers.get('last-modified') || undefined;
    const status = isUpstreamNewer(lastMod, lastVerifiedDate)
      ? 'update_available'
      : 'up_to_date';
    return {
      status,
      sourceUrl: url,
      upstreamLastModified: lastMod ? new Date(lastMod).toISOString() : undefined,
    };
  } catch (err) {
    return {
      status: 'unreachable',
      sourceUrl: url,
      note: err instanceof Error ? err.message : String(err),
    };
  }
}

async function checkSingleDevice(bp, existingEntry) {
  const nowIso = new Date().toISOString();
  const preservedVerifiedDate =
    bp.lastVerifiedDate || existingEntry?.lastVerifiedDate || undefined;
  const validGuides = (bp.officialGuides || []).filter(
    (g) => g.url && /^https?:\/\/\S+/i.test(g.url.trim()),
  );

  if (validGuides.length === 0) {
    return {
      deviceId: bp.id,
      ...(preservedVerifiedDate ? { lastVerifiedDate: preservedVerifiedDate } : {}),
      lastCheckedAt: nowIso,
      status: 'manual_check_only',
      note: 'No official URL recorded on blueprint',
    };
  }

  // Prefer GitHub-hosted OpenAPI spec URL if present, otherwise first official doc URL
  const ghGuide = validGuides.find((g) => parseGitHubRepo(g.url));
  const targetGuide = ghGuide || validGuides[0];
  const ghRepo = parseGitHubRepo(targetGuide.url);

  const result = ghRepo
    ? await checkGitHubRepo(
        ghRepo.owner,
        ghRepo.repo,
        targetGuide.url,
        preservedVerifiedDate,
      )
    : await checkPublicUrlHead(targetGuide.url, preservedVerifiedDate);

  return {
    deviceId: bp.id,
    ...(preservedVerifiedDate ? { lastVerifiedDate: preservedVerifiedDate } : {}),
    lastCheckedAt: nowIso,
    ...result,
  };
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function next() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx]);
    }
  }
  const runners = Array.from(
    { length: Math.min(limit, items.length) },
    () => next(),
  );
  await Promise.all(runners);
  return results;
}

async function main() {
  const deviceFilter = parseCliDeviceFilter();
  const summaries = loadBlueprintSummaries();
  const existing = loadExistingSnapshot();
  const devicesMap = { ...(existing?.devices ?? {}) };

  const targets = deviceFilter
    ? summaries.filter((b) => b.id === deviceFilter)
    : summaries;

  if (deviceFilter && targets.length === 0) {
    console.error(`[check-freshness] Unknown device ID: ${deviceFilter}`);
    process.exit(1);
  }

  console.log(
    `[check-freshness] Checking ${targets.length} device${targets.length === 1 ? '' : 's'} (timeout=${TIMEOUT_MS}ms, concurrency=${MAX_CONCURRENCY})...`,
  );

  const checkedEntries = await runWithConcurrency(
    targets,
    MAX_CONCURRENCY,
    (bp) => checkSingleDevice(bp, devicesMap[bp.id]),
  );

  const counts = {
    up_to_date: 0,
    update_available: 0,
    manual_check_only: 0,
    unreachable: 0,
  };

  for (const entry of checkedEntries) {
    devicesMap[entry.deviceId] = entry;
    counts[entry.status] = (counts[entry.status] || 0) + 1;
  }

  const snapshot = {
    schemaVersion: '1.0.0',
    generatedAt: new Date().toISOString(),
    devices: devicesMap,
  };

  fs.mkdirSync(path.dirname(PUBLIC_FRESHNESS_PATH), { recursive: true });
  fs.writeFileSync(PUBLIC_FRESHNESS_PATH, JSON.stringify(snapshot, null, 2), 'utf8');

  console.log(
    `[check-freshness] Wrote public/freshness.json | up_to_date=${counts.up_to_date}, update_available=${counts.update_available}, manual_check_only=${counts.manual_check_only}, unreachable=${counts.unreachable}`,
  );
}

main().catch((err) => {
  console.error('[check-freshness] Fatal error:', err);
  process.exit(1);
});
