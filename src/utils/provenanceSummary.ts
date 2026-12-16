export type FreshnessStatus =
  | 'up_to_date'
  | 'update_available'
  | 'manual_check_only'
  | 'unreachable';

export interface FreshnessDeviceEntry {
  deviceId: string;
  lastVerifiedDate?: string;
  lastCheckedAt: string;
  upstreamLastModified?: string;
  upstreamTag?: string;
  status: FreshnessStatus;
  sourceUrl?: string;
  note?: string;
}

export interface FreshnessSnapshot {
  schemaVersion: '1.0.0';
  generatedAt: string;
  devices: Record<string, FreshnessDeviceEntry>;
}

export interface ProvenanceSourceLink {
  title: string;
  url: string;
  docVersionScope?: string;
}

export interface FreshnessBadgeInfo {
  tone: 'emerald' | 'amber' | 'orange' | 'slate';
  label: string;
  detail: string;
  upstreamUrl?: string;
}

let cachedFreshnessPromise: Promise<FreshnessSnapshot | null> | null = null;

/**
 * Lazily fetches public/freshness.json once per session.
 * Degrades gracefully (returns null) if freshness.json has not been generated yet.
 */
export function fetchFreshnessSnapshotOnce(): Promise<FreshnessSnapshot | null> {
  if (cachedFreshnessPromise) return cachedFreshnessPromise;
  const base =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ||
    './';
  const url = `${base.endsWith('/') ? base : `${base}/`}freshness.json`;

  cachedFreshnessPromise = fetch(url)
    .then(async (res) => {
      if (res.status === 404) return null;
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('json') && !contentType.includes('text/plain')) {
        return null;
      }
      const parsed = (await res.json()) as Partial<FreshnessSnapshot>;
      if (!parsed || typeof parsed !== 'object' || !parsed.devices) return null;
      return parsed as FreshnessSnapshot;
    })
    .catch(() => {
      // Clear cached promise on transient network error so retry works later
      cachedFreshnessPromise = null;
      return null;
    });

  return cachedFreshnessPromise;
}

/**
 * Guard #4: Strictly returns official doc/OpenAPI URLs actually recorded on the blueprint.
 * Never fabricates or guesses vendor links.
 */
export function extractVerifiedSourceLinks(
  guides?: Array<{ title: string; url: string; docVersionScope?: string }>,
): ProvenanceSourceLink[] {
  if (!Array.isArray(guides) || guides.length === 0) return [];
  const seen = new Set<string>();
  const out: ProvenanceSourceLink[] = [];
  for (const g of guides) {
    const url = (g.url || '').trim();
    if (!/^https?:\/\/\S+/i.test(url)) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    out.push({
      title: (g.title || url).trim(),
      url,
      docVersionScope: g.docVersionScope?.trim() || undefined,
    });
  }
  return out;
}

const DOMAIN_EXCLUSION_NOTE: Record<string, string> = {
  storage_san:
    'Read-only configuration & capacity metadata only — does not access user files, LUN payload data, or passwords.',
  object_storage:
    'Read-only bucket, tenant, and capacity metadata only — does not read or download stored object contents.',
  hci:
    'Read-only cluster, VM, and storage configuration metadata only — does not access guest OS files or application data.',
  backup:
    'Read-only job, policy, client, and catalog metadata only — does not restore or inspect backed-up user files.',
  network_san:
    'Read-only topology, port, zone, and policy metadata only — does not capture live packet payloads or credentials.',
  compute_os:
    'Read-only hardware, OS, service, and package inventory only — does not access user documents or secrets.',
  virtualization:
    'Read-only host, VM, datastore, and cluster inventory only — does not access guest files or application databases.',
  public_cloud:
    'Read-only resource, IAM, and subscription metadata only — does not access customer data inside storage or databases.',
  cloud_identity:
    'Read-only tenant, license, directory, and posture metadata only — does not read user emails, files, or passwords.',
  databases_observability:
    'Read-only instance, schema/sizing, and health metadata only — does not query customer business table rows.',
};

/**
 * Auto-generates a concise 2-sentence plain-English "What We Collect" summary
 * derived strictly from the blueprint's report sheet names and domain.
 */
export function buildPlainEnglishScopeSummary(params: {
  domainId?: string;
  deviceFamily: string;
  reportTabNames: string[];
}): string {
  const sheets = params.reportTabNames
    .map((s) => s.trim())
    .filter(Boolean);
  const preview = sheets.slice(0, 5);
  const moreCount = Math.max(0, sheets.length - preview.length);

  const scopeSentence =
    preview.length > 0
      ? `Collects ${preview.join(', ')}${moreCount > 0 ? `, plus ${moreCount} more report tab${moreCount === 1 ? '' : 's'}` : ''} for ${params.deviceFamily}.`
      : `Collects read-only inventory, configuration, and capacity metadata for ${params.deviceFamily}.`;

  const exclusionNote =
    (params.domainId && DOMAIN_EXCLUSION_NOTE[params.domainId]) ||
    'Read-only configuration & metadata only — does not access user files, emails, or passwords.';

  return `${scopeSentence} ${exclusionNote}`;
}

export function evaluateFreshnessBadge(
  lastVerifiedDate?: string,
  snapshotEntry?: FreshnessDeviceEntry,
): FreshnessBadgeInfo {
  const verifiedDateStr = (
    lastVerifiedDate ||
    snapshotEntry?.lastVerifiedDate ||
    ''
  ).trim();

  if (snapshotEntry?.status === 'update_available') {
    const upstreamHint = snapshotEntry.upstreamTag
      ? `Upstream ${snapshotEntry.upstreamTag}`
      : snapshotEntry.upstreamLastModified
        ? `Upstream updated ${snapshotEntry.upstreamLastModified.slice(0, 10)}`
        : 'Newer upstream documentation detected';
    return {
      tone: 'orange',
      label: 'New Upstream Update Available',
      detail: verifiedDateStr
        ? `${upstreamHint} (Last checked: ${verifiedDateStr})`
        : upstreamHint,
      upstreamUrl: snapshotEntry.sourceUrl,
    };
  }

  if (verifiedDateStr) {
    const parsed = Date.parse(verifiedDateStr);
    if (!Number.isNaN(parsed)) {
      const ageDays = Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24));
      if (ageDays <= 90) {
        return {
          tone: 'emerald',
          label: 'Verified',
          detail: `Last checked: ${verifiedDateStr}`,
        };
      }
      return {
        tone: 'amber',
        label: 'Review Due (>90d)',
        detail: `Last checked: ${verifiedDateStr} (${ageDays}d ago)`,
      };
    }
    return {
      tone: 'emerald',
      label: 'Verified',
      detail: `Last checked: ${verifiedDateStr}`,
    };
  }

  return {
    tone: 'slate',
    label: 'Date Not Recorded',
    detail: 'No verification date recorded yet',
  };
}
