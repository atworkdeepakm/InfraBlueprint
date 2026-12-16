import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  buildPlainEnglishScopeSummary,
  evaluateFreshnessBadge,
  extractVerifiedSourceLinks,
  type FreshnessDeviceEntry,
} from '../utils/provenanceSummary';

interface ProvenanceBannerProps {
  deviceFamily: string;
  domainId?: string;
  reportTabNames: string[];
  lastVerifiedDate?: string;
  officialGuides?: Array<{
    title: string;
    url: string;
    docVersionScope?: string;
  }>;
  freshnessEntry?: FreshnessDeviceEntry;
  compact?: boolean;
}

export function ProvenanceBanner({
  deviceFamily,
  domainId,
  reportTabNames,
  lastVerifiedDate,
  officialGuides,
  freshnessEntry,
  compact = false,
}: ProvenanceBannerProps) {
  const scopeSummary = buildPlainEnglishScopeSummary({
    domainId,
    deviceFamily,
    reportTabNames,
  });
  const sourceLinks = extractVerifiedSourceLinks(officialGuides);
  const badge = evaluateFreshnessBadge(lastVerifiedDate, freshnessEntry);

  const badgeCls =
    badge.tone === 'orange'
      ? 'border-orange-300 bg-orange-50 text-orange-900 dark:border-orange-800/80 dark:bg-orange-950/50 dark:text-orange-200'
      : badge.tone === 'amber'
        ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-200'
        : badge.tone === 'emerald'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
          : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';

  return (
    <section
      aria-label="Data Provenance and Collection Scope"
      className={`wb-card rounded-xl border border-slate-200/90 dark:border-slate-800/90 ${
        compact ? 'p-3.5 space-y-3' : 'px-4 py-3 space-y-2.5'
      }`}
    >
      {/* Top Row: What We Collect + Freshness Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>What We Collect (Read-Only Scope)</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {scopeSummary}
          </p>
        </div>

        {/* Data Freshness Pill + Manual Upstream Link if Update Available */}
        <div className="flex flex-col items-start sm:items-end gap-1 shrink-0">
          <span
            title={badge.detail}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeCls}`}
          >
            {badge.tone === 'orange' ? (
              <RefreshCw className="h-3 w-3 shrink-0" />
            ) : badge.tone === 'amber' ? (
              <AlertTriangle className="h-3 w-3 shrink-0" />
            ) : badge.tone === 'emerald' ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" />
            ) : (
              <Clock className="h-3 w-3 shrink-0" />
            )}
            <span>{badge.label}</span>
          </span>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            {badge.detail}
          </span>
          {badge.tone === 'orange' && badge.upstreamUrl && (
            <a
              href={badge.upstreamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:underline dark:text-orange-300"
            >
              <span>Inspect &amp; fetch manually</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* Bottom Row: Where Our Data Comes From (Zero Invented URLs — Guard #4) */}
      <div className="border-t border-slate-100 pt-2 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            <BookOpen className="h-3 w-3" />
            <span>Sources:</span>
          </span>
          {sourceLinks.length === 0 ? (
            <span className="text-[11px] italic text-slate-400 dark:text-slate-500">
              No official URL recorded yet
            </span>
          ) : (
            sourceLinks.slice(0, compact ? 3 : 4).map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                title={src.docVersionScope ? `${src.title} (${src.docVersionScope})` : src.title}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200/90 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/70 dark:border-slate-700/80 dark:bg-slate-900 dark:text-indigo-300 dark:hover:border-indigo-700"
              >
                <span className="truncate max-w-[240px]">{src.title}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
              </a>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
