import { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileWarning,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import type {
  CatalogAuditReport,
  CatalogTrustLevel,
  DeviceAuditSummary,
} from '../types/catalogAudit';
import { CopyButton } from './CopyButton';

export interface TrustLevelMetaItem {
  label: string;
  shortLabel: string;
  description: string;
  badgeCls: string;
  dotCls: string;
}

export const TRUST_LEVEL_META: Record<CatalogTrustLevel, TrustLevelMetaItem> = {
  spec_verified: {
    label: 'Spec-Verified',
    shortLabel: 'Spec-Verified',
    description:
      'REST endpoints matched against local OpenAPI specs with zero broken links or parser leaks.',
    badgeCls:
      'border-emerald-200/90 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300',
    dotCls: 'bg-emerald-500',
  },
  doc_referenced: {
    label: 'Doc-Referenced',
    shortLabel: 'Doc-Referenced',
    description:
      'Backed by official vendor documentation links and passed structural integrity checks.',
    badgeCls:
      'border-sky-200/90 bg-sky-50 text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300',
    dotCls: 'bg-sky-500',
  },
  needs_review: {
    label: 'Needs Review',
    shortLabel: 'Needs Review',
    description:
      'Flagged for broken links, missing official doc provenance, SQL/math leaks, or high generic fallbacks.',
    badgeCls:
      'border-amber-200/90 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
    dotCls: 'bg-amber-500',
  },
};

let cachedAuditPromise: Promise<CatalogAuditReport | null> | null = null;

/**
 * Lazily fetches `${BASE_URL}catalog-audit.json` once per session.
 * Clears cached promise on error so Retry works; returns null gracefully if 404 or SPA HTML fallback.
 */
export function fetchCatalogAuditOnce(
  forceRefresh = false,
): Promise<CatalogAuditReport | null> {
  if (forceRefresh) {
    cachedAuditPromise = null;
  }
  if (cachedAuditPromise) return cachedAuditPromise;

  const base =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ||
    './';
  const url = `${base.endsWith('/') ? base : `${base}/`}catalog-audit.json`;

  cachedAuditPromise = fetch(url)
    .then(async (res) => {
      if (res.status === 404) {
        return null;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} loading catalog-audit.json`);
      }
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        return null;
      }
      const text = await res.text();
      const trimmed = text.trimStart();
      if (!trimmed || trimmed.startsWith('<')) {
        // SPA HTML fallback returned with 200 OK
        return null;
      }
      const parsed = JSON.parse(trimmed) as Partial<CatalogAuditReport>;
      if (
        !parsed ||
        parsed.schemaVersion !== '1.0.0' ||
        !parsed.totals ||
        !parsed.devices
      ) {
        return null;
      }
      return parsed as CatalogAuditReport;
    })
    .catch((err) => {
      cachedAuditPromise = null;
      throw err;
    });

  return cachedAuditPromise;
}

export interface ValidationAuditDrawerProps {
  open: boolean;
  onClose: () => void;
  report: CatalogAuditReport | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  activeDeviceId?: string;
  activeDeviceName?: string;
}

function TrustBadge({ level }: { level: CatalogTrustLevel }) {
  const meta = TRUST_LEVEL_META[level];
  return (
    <span
      title={meta.description}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeCls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotCls}`} />
      <span>{meta.label}</span>
    </span>
  );
}

function formatGeneratedAt(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString();
  } catch {
    return iso;
  }
}

export function ValidationAuditDrawer({
  open,
  onClose,
  report,
  loading = false,
  error = null,
  onRetry,
  activeDeviceId,
  activeDeviceName,
}: ValidationAuditDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeDeviceAudit: DeviceAuditSummary | null =
    report && activeDeviceId && report.devices[activeDeviceId]
      ? report.devices[activeDeviceId]
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-audit-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0f1624]">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2
                id="catalog-audit-drawer-title"
                className="text-sm font-bold text-slate-900 dark:text-slate-50"
              >
                Catalog Truth &amp; Audit
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {report
                ? `Generated ${formatGeneratedAt(report.generatedAt)} · Schema v${report.schemaVersion}`
                : 'Offline integrity, documentation provenance, and OpenAPI endpoint audit'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close catalog audit drawer"
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300">
              Loading catalog audit summary…
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 space-y-2.5 dark:border-rose-900/70 dark:bg-rose-950/35">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Could not load catalog-audit.json</span>
              </div>
              <p className="text-[11px] text-rose-700 dark:text-rose-300">
                {error}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {!loading && !error && !report && (
            <div className="rounded-xl border border-amber-200/90 bg-amber-50/60 p-4 space-y-2.5 dark:border-amber-900/60 dark:bg-amber-950/25">
              <div className="flex items-start gap-2.5">
                <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-950 dark:text-amber-100">
                    Audit report not generated yet
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                    <code>public/catalog-audit.json</code> was not found. Generate it locally with the command below, then click Re-check.
                  </p>
                </div>
              </div>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Re-check</span>
                </button>
              )}
            </div>
          )}

          {/* Active Device Audit Summary */}
          {report && activeDeviceAudit && (
            <section className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Active Device Audit
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {activeDeviceName || activeDeviceAudit.deviceName}
                  </h3>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {activeDeviceAudit.deviceId} · {activeDeviceAudit.totalFields} fields
                  </div>
                </div>
                <TrustBadge level={activeDeviceAudit.trustLevel} />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold text-slate-400">
                    Links Verified / Broken
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {activeDeviceAudit.verifiedLinksCount}
                    </span>
                    {' / '}
                    <span
                      className={
                        activeDeviceAudit.brokenLinksCount > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {activeDeviceAudit.brokenLinksCount}
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold text-slate-400">
                    OpenAPI REST Match
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                    {activeDeviceAudit.specMatchedEndpoints} /{' '}
                    {activeDeviceAudit.totalRestEndpoints}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold text-slate-400">
                    Duplicate Columns
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                    {activeDeviceAudit.duplicateColumnsCount}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold text-slate-400">
                    Generic Fallbacks
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                    {activeDeviceAudit.genericFallbackCount}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold text-slate-400">
                    SQL / Math Leaks
                  </div>
                  <div
                    className={`mt-0.5 font-mono text-xs font-bold tabular-nums ${
                      activeDeviceAudit.sqlMathLeakCount > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {activeDeviceAudit.sqlMathLeakCount}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold text-slate-400">
                    Official Docs
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {activeDeviceAudit.hasOfficialDocs ? 'Linked (HTTPS)' : 'Missing'}
                  </div>
                </div>
              </div>

              {activeDeviceAudit.issues.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-[11px] font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>No structural or quality issues flagged for this device.</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Flagged Issues ({activeDeviceAudit.issues.length})
                  </div>
                  <ul className="space-y-1">
                    {activeDeviceAudit.issues.map((issue, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/60 px-2.5 py-1.5 text-[11px] text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200"
                      >
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span className="break-words">{issue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Overall 99-Device Truth Breakdown */}
          {report && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Overall {report.totals.totalDevices}-Device Truth Breakdown
                </div>
                <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {report.totals.totalFields.toLocaleString()} total fields
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/60 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                  <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {TRUST_LEVEL_META.spec_verified.label}
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-900 dark:text-emerald-200">
                    {report.totals.specVerifiedDevices}
                  </div>
                  <div className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
                    devices
                  </div>
                </div>

                <div className="rounded-xl border border-sky-200/90 bg-sky-50/60 p-3 dark:border-sky-900/60 dark:bg-sky-950/25">
                  <div className="text-[10px] font-semibold text-sky-700 dark:text-sky-400">
                    {TRUST_LEVEL_META.doc_referenced.label}
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-sky-900 dark:text-sky-200">
                    {report.totals.docReferencedDevices}
                  </div>
                  <div className="text-[10px] text-sky-700/80 dark:text-sky-300/80">
                    devices
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200/90 bg-amber-50/60 p-3 dark:border-amber-900/60 dark:bg-amber-950/25">
                  <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                    {TRUST_LEVEL_META.needs_review.label}
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-900 dark:text-amber-200">
                    {report.totals.needsReviewDevices}
                  </div>
                  <div className="text-[10px] text-amber-700/80 dark:text-amber-300/80">
                    devices
                  </div>
                </div>
              </div>

              {/* Structural & Quality Issue Totals */}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#111827]">
                  <span className="text-slate-600 dark:text-slate-300">
                    Broken Links
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      report.totals.totalBrokenLinks > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {report.totals.totalBrokenLinks.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#111827]">
                  <span className="text-slate-600 dark:text-slate-300">
                    Duplicate Columns
                  </span>
                  <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-100">
                    {report.totals.totalDuplicateColumns.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#111827]">
                  <span className="text-slate-600 dark:text-slate-300">
                    Auto-Drafted Fallbacks
                  </span>
                  <span className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300">
                    {report.totals.totalGenericFallbacks.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-200/90 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#111827]">
                  <span className="text-slate-600 dark:text-slate-300">
                    SQL / Math Leaks
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      report.totals.totalSqlMathLeaks > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {report.totals.totalSqlMathLeaks.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* OpenAPI Specs Summary */}
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <Database className="h-3.5 w-3.5 text-indigo-500" />
                  <span>
                    OpenAPI Specs Matched ({report.openApiSpecsUsed.length})
                  </span>
                </div>
                {report.openApiSpecsUsed.length === 0 ? (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    No local OpenAPI specs were included during this audit run. Pass{' '}
                    <code>--openapi-dir=&lt;path&gt;</code> to verify REST endpoints.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {report.openApiSpecsUsed.slice(0, 12).map((spec) => (
                      <span
                        key={spec}
                        className="rounded bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                      >
                        {spec}
                      </span>
                    ))}
                    {report.openApiSpecsUsed.length > 12 && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        +{report.openApiSpecsUsed.length - 12} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Local CLI Snippet */}
          <section className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 space-y-2.5 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <Terminal className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Run Catalog Audit Locally</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Re-generate <code>public/catalog-audit.json</code> across all 99 blueprints (optionally pointing to local OpenAPI YAML/JSON specs):
            </p>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
                <code className="font-mono text-[11px] text-slate-800 dark:text-slate-200 break-all">
                  npm run audit-catalog
                </code>
                <CopyButton text="npm run audit-catalog" />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
                <code className="font-mono text-[11px] text-slate-800 dark:text-slate-200 break-all">
                  npm run audit-catalog -- --openapi-dir=&lt;path&gt;
                </code>
                <CopyButton text="npm run audit-catalog -- --openapi-dir=<path>" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
