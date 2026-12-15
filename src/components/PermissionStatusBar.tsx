import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ActivePermissionSummary, PermissionTier } from '../types/blueprint';
import { PERMISSION_TIER_META } from '../utils/scopePermissionEngine';

interface PermissionStatusBarProps {
  permissions: ActivePermissionSummary;
  currentPage: 'scope' | 'requirements' | 'report';
  onRemoveEndpoint: (endpointId: string) => void;
  onResetToLeastPrivilege: () => void;
  onViewRequirements: () => void;
}

const INLINE_ROLE_LIMIT = 4;

function getTierStyles(tier: PermissionTier) {
  if (tier === 'elevated_optional') {
    return {
      bar: 'border-amber-200/90 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30',
      badge: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300/80 dark:bg-amber-900/60 dark:text-amber-200 dark:ring-amber-700/70',
      iconColor: 'text-amber-600 dark:text-amber-400',
    };
  }
  if (tier === 'multi_readonly') {
    return {
      bar: 'border-sky-200/90 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/30',
      badge: 'bg-sky-100 text-sky-900 ring-1 ring-sky-300/80 dark:bg-sky-900/60 dark:text-sky-200 dark:ring-sky-700/70',
      iconColor: 'text-sky-600 dark:text-sky-400',
    };
  }
  return {
    bar: 'border-emerald-200/80 bg-emerald-50/55 dark:border-emerald-900/50 dark:bg-emerald-950/25',
    badge: 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300/80 dark:bg-emerald-900/60 dark:text-emerald-200 dark:ring-emerald-700/70',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  };
}

function getRolePillClasses(tier: PermissionTier): string {
  if (tier === 'elevated_optional') {
    return 'border-amber-300/80 bg-white/90 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200';
  }
  if (tier === 'multi_readonly') {
    return 'border-sky-300/80 bg-white/90 text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200';
  }
  return 'border-slate-200 bg-white/90 text-slate-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200';
}

export function PermissionStatusBar({
  permissions,
  currentPage,
  onRemoveEndpoint,
  onResetToLeastPrivilege,
  onViewRequirements,
}: PermissionStatusBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const overflowRef = useRef<HTMLDivElement | null>(null);

  const { highestTier, activeRoles, triggeredEndpointsCount } = permissions;
  const styles = getTierStyles(highestTier);
  const tierMeta = PERMISSION_TIER_META[highestTier];

  const visibleRoles = activeRoles.slice(0, INLINE_ROLE_LIMIT);
  const overflowRoles = activeRoles.slice(INLINE_ROLE_LIMIT);
  const elevatedRoles = activeRoles.filter((r) => r.tier !== 'least_readonly');
  const hasElevated = highestTier !== 'least_readonly' && elevatedRoles.length > 0;

  useEffect(() => {
    if (!overflowOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverflowOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (overflowRef.current && !overflowRef.current.contains(e.target as Node)) {
        setOverflowOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [overflowOpen]);

  useEffect(() => {
    if (overflowRoles.length === 0 && overflowOpen) {
      setOverflowOpen(false);
    }
  }, [overflowRoles.length, overflowOpen]);

  return (
    <div
      data-component="permission-status-bar"
      data-permission-tier={highestTier}
      className={`relative rounded-xl border transition-colors ${styles.bar}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${styles.badge}`}
          >
            {highestTier === 'elevated_optional' ? (
              <AlertTriangle className={`h-3 w-3 ${styles.iconColor}`} />
            ) : highestTier === 'multi_readonly' ? (
              <Shield className={`h-3 w-3 ${styles.iconColor}`} />
            ) : (
              <ShieldCheck className={`h-3 w-3 ${styles.iconColor}`} />
            )}
            <span>{tierMeta.bannerLabel}</span>
          </span>

          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {visibleRoles.map((role) => (
              <span
                key={role.roleOrScope}
                title={role.summary}
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${getRolePillClasses(
                  role.tier,
                )}`}
              >
                {role.tier !== 'least_readonly' ? `+ ${role.roleOrScope}` : role.roleOrScope}
              </span>
            ))}

            {overflowRoles.length > 0 && (
              <div ref={overflowRef} className="relative">
                <button
                  type="button"
                  onClick={() => setOverflowOpen((o) => !o)}
                  aria-expanded={overflowOpen}
                  aria-haspopup="true"
                  className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/60 cursor-pointer"
                >
                  <span>+{overflowRoles.length} scopes</span>
                  {overflowOpen ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>

                {overflowOpen && (
                  <div
                    role="dialog"
                    aria-label="Additional required roles and scopes"
                    className="absolute left-0 top-full z-40 mt-1.5 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 dark:border-slate-800">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        Additional Required Scopes ({overflowRoles.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setOverflowOpen(false)}
                        aria-label="Close scopes popover"
                        className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="max-h-60 space-y-1.5 overflow-y-auto pr-0.5">
                      {overflowRoles.map((role) => (
                        <div
                          key={role.roleOrScope}
                          className="rounded-lg border border-slate-100 bg-slate-50/80 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950/60"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                                role.tier === 'elevated_optional'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                                  : role.tier === 'multi_readonly'
                                    ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                              }`}
                            >
                              {PERMISSION_TIER_META[role.tier].shortBadge}
                            </span>
                            <code className="break-all font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                              {role.roleOrScope}
                            </code>
                          </div>
                          {role.summary && (
                            <p className="mt-0.5 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                              {role.summary}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasElevated && (
            <>
              <button
                type="button"
                onClick={() => setDrawerOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300/80 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span>
                  Triggered by {triggeredEndpointsCount}{' '}
                  {triggeredEndpointsCount === 1 ? 'endpoint' : 'endpoints'}
                </span>
                {drawerOpen ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onResetToLeastPrivilege();
                }}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset to Least-Privilege</span>
              </button>
            </>
          )}

          {currentPage !== 'requirements' && (
            <button
              type="button"
              onClick={onViewRequirements}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200 cursor-pointer"
            >
              <span>View Setup in Requirements</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {hasElevated && drawerOpen && (
        <div className="border-t border-slate-200/80 bg-white/95 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/95 rounded-b-xl space-y-2.5">
          {elevatedRoles.map((role) => (
            <div
              key={role.roleOrScope}
              className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      role.tier === 'elevated_optional'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                        : 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200'
                    }`}
                  >
                    {PERMISSION_TIER_META[role.tier].shortBadge}
                  </span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {role.roleOrScope}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {role.summary}
                </span>
              </div>

              <div className="mt-2 divide-y divide-slate-200/70 dark:divide-slate-800/80">
                {role.triggeredBy.map((ep) => (
                  <div
                    key={ep.id}
                    className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <code className="truncate font-mono text-[11px] text-slate-800 dark:text-slate-200">
                        {ep.pathOrCommand}
                      </code>
                      <span className="shrink-0 font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                        {ep.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveEndpoint(ep.id)}
                      title={`Remove ${ep.label} from active scope`}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
