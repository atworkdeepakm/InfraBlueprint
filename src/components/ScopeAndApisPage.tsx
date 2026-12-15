import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  KeyRound,
  Layers,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';
import type {
  ApiCategory,
  CollectionMethodId,
  CollectionPurpose,
  PermissionTier,
  ResolvedBlueprintView,
  ScopeSelectionState,
  SelectionState,
} from '../types/blueprint';
import { CopyButton } from './CopyButton';
import { PermissionStatusBar } from './PermissionStatusBar';
import { METHOD_INFO } from '../utils/methodMeta';
import {
  COLLECTION_PURPOSE_META,
  COLLECTION_PURPOSE_ORDER,
  PERMISSION_TIER_META,
  getBaselineMethodRole,
  normalizeCommandScopeMeta,
  syncScopeToBaseline,
} from '../utils/scopePermissionEngine';
import {
  computePurposeCoverage,
  getMatchingCompanionHints,
  getUnlockedOutcomes,
} from '../utils/purposeAdvisor';
import {
  DEVICE_PART_META,
  DEVICE_PART_ORDER,
  explainEndpoint,
  type DevicePartId,
  type EndpointExplanation,
} from '../utils/apiExplainer';

export interface ScopeAndApisPageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  scopeState: ScopeSelectionState;
  highlightCommandId?: string | null;
  onConsumeHighlight?: () => void;
  onApplyPurpose: (purpose: CollectionPurpose) => void;
  onToggleGoal?: (purpose: CollectionPurpose) => void;
  onToggleStrictLeastPrivilege?: (strict: boolean) => void;
  onAddGapEndpoints?: (endpointIds: string[]) => void;
  onSwitchMethod: (method: CollectionMethodId) => void;
  onToggleEndpoint: (endpointId: string) => void;
  onSetEndpoints: (endpointIds: string[], checked: boolean) => void;
  onToggleIncludeExtendedFields: (enabled: boolean) => void;
  onResetToLeastPrivilege: () => void;
  onSyncScopeToBaseline?: () => void;
  onViewRequirements: () => void;
  onViewRawSample: (fileName: string) => void;
  onViewReportSheet: (sheetName: string) => void;
}

type TierFilter = 'all' | PermissionTier;

const PAGE_SIZE = 50;
const LARGE_CATALOG_THRESHOLD = 60;

function IconCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied' : `Copy: ${text}`}
      aria-label={`Copy ${text}`}
      className={`inline-flex h-6 w-6 items-center justify-center rounded transition-opacity cursor-pointer ${
        copied
          ? 'text-emerald-600 opacity-100 dark:text-emerald-400'
          : 'text-slate-400 opacity-45 hover:bg-slate-100 hover:text-slate-700 group-hover:opacity-100 dark:hover:bg-slate-800 dark:hover:text-slate-200'
      }`}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

export function ScopeAndApisPage({
  view,
  selection,
  scopeState,
  highlightCommandId,
  onConsumeHighlight,
  onApplyPurpose,
  onToggleGoal,
  onToggleStrictLeastPrivilege,
  onAddGapEndpoints,
  onSwitchMethod,
  onToggleEndpoint,
  onSetEndpoints,
  onToggleIncludeExtendedFields,
  onResetToLeastPrivilege,
  onSyncScopeToBaseline,
  onViewRequirements,
  onViewRawSample,
  onViewReportSheet,
}: ScopeAndApisPageProps) {
  const [advisorExpanded, setAdvisorExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [activePart, setActivePart] = useState<DevicePartId | 'all'>('all');
  const [scopeViewMode, setScopeViewMode] = useState<'active' | 'all'>(() =>
    view.allMethodDataCommands.length > LARGE_CATALOG_THRESHOLD ? 'active' : 'all',
  );
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [flashedId, setFlashedId] = useState<string | null>(null);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());

  const { blueprint, methodMeta, allMethodDataCommands, activePermissions } = view;
  const methodInfo = METHOD_INFO[selection.method];
  const isRest = methodInfo.isRestEndpoint;
  const baselineRole = getBaselineMethodRole(blueprint, methodMeta.id);

  // Reset filters, expanded drawers, default scope view, and pagination when switching device or method
  useEffect(() => {
    setActivePart('all');
    setTierFilter('all');
    setExpandedIds(new Set());
    setScopeViewMode(
      allMethodDataCommands.length > LARGE_CATALOG_THRESHOLD ? 'active' : 'all',
    );
    setVisibleLimit(PAGE_SIZE);
  }, [blueprint.id, selection.method, allMethodDataCommands.length]);

  // Reset pagination whenever local filters change
  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [query, activePart, tierFilter, scopeViewMode]);

  // Preserve Ctrl+K deep-link scroll & 2.2s highlight (unhiding & raising pagination if needed)
  useEffect(() => {
    if (!highlightCommandId) return;
    setQuery('');
    setActivePart('all');
    setTierFilter('all');
    const isInActiveScope = view.selectedEndpointIds.has(highlightCommandId);
    const targetMode: 'active' | 'all' = isInActiveScope ? scopeViewMode : 'all';
    if (!isInActiveScope) {
      setScopeViewMode('all');
    }
    const targetList =
      targetMode === 'active'
        ? allMethodDataCommands.filter((c) => view.selectedEndpointIds.has(c.id))
        : allMethodDataCommands;
    const targetIdx = targetList.findIndex((c) => c.id === highlightCommandId);
    if (targetIdx >= PAGE_SIZE) {
      setVisibleLimit(Math.max(PAGE_SIZE, targetIdx + 10));
    }
    setFlashedId(highlightCommandId);
    let frame2 = 0;
    const frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => {
        const el = rowRefs.current.get(highlightCommandId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    const timer = window.setTimeout(() => setFlashedId(null), 2200);
    onConsumeHighlight?.();
    return () => {
      window.cancelAnimationFrame(frame1);
      if (frame2) window.cancelAnimationFrame(frame2);
      window.clearTimeout(timer);
    };
  }, [
    highlightCommandId,
    onConsumeHighlight,
    allMethodDataCommands,
    view.selectedEndpointIds,
    scopeViewMode,
  ]);

  const explanationsById = useMemo(() => {
    const map = new Map<string, EndpointExplanation>();
    for (const cmd of allMethodDataCommands) {
      map.set(cmd.id, explainEndpoint(cmd, blueprint, selection.method));
    }
    return map;
  }, [allMethodDataCommands, blueprint, selection.method]);

  const partCounts = useMemo(() => {
    const counts = new Map<DevicePartId, number>();
    for (const cmd of allMethodDataCommands) {
      const exp = explanationsById.get(cmd.id);
      if (!exp) continue;
      counts.set(exp.devicePart.id, (counts.get(exp.devicePart.id) ?? 0) + 1);
    }
    return DEVICE_PART_ORDER.filter((id) => (counts.get(id) ?? 0) > 0).map((id) => ({
      meta: DEVICE_PART_META[id],
      count: counts.get(id) ?? 0,
    }));
  }, [allMethodDataCommands, explanationsById]);

  const activeGoals: CollectionPurpose[] = useMemo(() => {
    if (scopeState.activeGoals && scopeState.activeGoals.length > 0) {
      return scopeState.activeGoals;
    }
    return scopeState.activePurpose === 'custom' ? [] : [scopeState.activePurpose];
  }, [scopeState.activeGoals, scopeState.activePurpose]);

  const strictLP = Boolean(scopeState.strictLeastPrivilege);

  const { metrics: coverageMetrics, gapSuggestions } = useMemo(
    () =>
      computePurposeCoverage(view, scopeState.selectedEndpointIds, strictLP),
    [view, scopeState.selectedEndpointIds, strictLP],
  );

  const unlockedOutcomes = useMemo(
    () => getUnlockedOutcomes(blueprint, activeGoals),
    [blueprint, activeGoals],
  );

  const selectedCategories = useMemo(() => {
    const cats = new Set<ApiCategory>();
    for (const cmd of allMethodDataCommands) {
      if (scopeState.selectedEndpointIds.has(cmd.id)) {
        cats.add(normalizeCommandScopeMeta(cmd, baselineRole).category);
      }
    }
    return cats;
  }, [allMethodDataCommands, scopeState.selectedEndpointIds, baselineRole]);

  const companionHints = useMemo(
    () =>
      getMatchingCompanionHints(
        blueprint,
        selection.method,
        activeGoals,
        selectedCategories,
      ),
    [blueprint, selection.method, activeGoals, selectedCategories],
  );

  // Check whether active scope matches Baseline report sheets (for Scripts Synced / Out of Sync badge)
  const isBaselineSynced = useMemo(() => {
    if (selection.reportMode !== 'baseline') return true;
    const expected = syncScopeToBaseline(blueprint, selection.versionId, selection.method);
    if (expected.selectedEndpointIds.size !== view.selectedEndpointIds.size) {
      return false;
    }
    for (const id of expected.selectedEndpointIds) {
      if (!view.selectedEndpointIds.has(id)) return false;
    }
    return true;
  }, [blueprint, selection.versionId, selection.method, selection.reportMode, view.selectedEndpointIds]);

  const allCatalogMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allMethodDataCommands.filter((cmd) => {
      const exp = explanationsById.get(cmd.id);
      const meta = normalizeCommandScopeMeta(cmd, baselineRole);
      if (tierFilter !== 'all' && meta.permissionTier !== tierFilter) return false;
      if (activePart !== 'all' && exp?.devicePart.id !== activePart) return false;
      if (!q) return true;
      return (
        cmd.effectiveCommandOrPath.toLowerCase().includes(q) ||
        cmd.targetFileName.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.feedsTabs.some((t) => t.toLowerCase().includes(q)) ||
        meta.requiredPermissions.some((p) => p.toLowerCase().includes(q)) ||
        (exp?.devicePart.label.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allMethodDataCommands, explanationsById, baselineRole, tierFilter, activePart, query]);

  const filteredCommands = useMemo(() => {
    if (scopeViewMode === 'active') {
      return allCatalogMatches.filter((cmd) => view.selectedEndpointIds.has(cmd.id));
    }
    return allCatalogMatches;
  }, [allCatalogMatches, scopeViewMode, view.selectedEndpointIds]);

  const visibleCommands = useMemo(
    () => filteredCommands.slice(0, visibleLimit),
    [filteredCommands, visibleLimit],
  );
  const remainingCount = Math.max(0, filteredCommands.length - visibleCommands.length);

  const allVisibleExpanded = useMemo(
    () =>
      visibleCommands.length > 0 &&
      visibleCommands.every((c) => expandedIds.has(c.id)),
    [visibleCommands, expandedIds],
  );

  const toggleExpandRow = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleExpandAll = () => {
    if (allVisibleExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(visibleCommands.map((c) => c.id)));
    }
  };

  const copyAllText = useMemo(() => {
    const selectedVisible = filteredCommands.filter((c) =>
      view.selectedEndpointIds.has(c.id),
    );
    const available = selectedVisible.filter((c) => c.effectiveStatus !== 'unavailable');
    const items = available.length > 0 ? available : selectedVisible;
    if (isRest) {
      return items
        .map((c) => `${c.httpMethod ?? 'GET'} ${c.effectiveCommandOrPath}  # -> ${c.targetFileName}`)
        .join('\n');
    }
    if (
      selection.method === 'ps_cim' ||
      selection.method === 'vcf_powercli' ||
      selection.method === 'linux_cli'
    ) {
      return items
        .map((c) => `${c.effectiveCommandOrPath}  # -> ${c.targetFileName}`)
        .join('\n');
    }
    if (
      selection.method === 'ssh_cli' ||
      selection.method === 'win_cli' ||
      selection.method === 'bmc_cli' ||
      selection.method === 'pstcli' ||
      selection.method === 'uemcli'
    ) {
      return items.map((c) => `${c.effectiveCommandOrPath} > ${c.targetFileName}`).join('\n');
    }
    return items.map((c) => `${c.effectiveCommandOrPath}  [${c.targetFileName}]`).join('\n');
  }, [filteredCommands, view.selectedEndpointIds, isRest, selection.method]);

  const isUnsupported = view.methodSupport.status === 'unsupported';
  const extendedFieldsTotal = blueprint.reportHeaders.filter((h) => h.isExtendedField).length;
  const authFlowText =
    blueprint.authFlowBannerByMethod?.[methodMeta.id] ??
    (view.discoveryAuthCommands.length > 0
      ? `Auth Flow: ${view.discoveryAuthCommands
          .map((c) => `${c.httpMethod ?? ''} ${c.effectiveCommandOrPath}`.trim())
          .join(' -> ')}`
      : `Auth Flow: ${methodMeta.label}`);

  const activeGoalSummary =
    activeGoals.length > 0
      ? activeGoals.map((g) => COLLECTION_PURPOSE_META[g].shortLabel).join(' + ')
      : 'Custom Scope';

  return (
    <div className="space-y-3" data-page="scope-and-apis">
      {/* 1. Live 3-Tier Permission Bar */}
      <PermissionStatusBar
        permissions={activePermissions}
        currentPage="scope"
        onRemoveEndpoint={onToggleEndpoint}
        onResetToLeastPrivilege={onResetToLeastPrivilege}
        onViewRequirements={onViewRequirements}
      />

      {/* 2. Collapsible Purpose Advisor & Coverage Panel (collapsed by default for immediate table focus) */}
      <div className="wb-card rounded-xl border border-slate-200/90 dark:border-slate-800/90">
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] min-w-0">
            <button
              type="button"
              onClick={() => setAdvisorExpanded((o) => !o)}
              aria-expanded={advisorExpanded}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-1 font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Purpose Advisor: {activeGoalSummary}</span>
              {advisorExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>

            <div className="hidden sm:flex flex-wrap items-center gap-x-2.5 gap-y-1">
              {coverageMetrics
                .filter((m) => m.total > 0)
                .map((m) => (
                  <span key={m.purpose} className="inline-flex items-center gap-1 font-mono">
                    <span className="font-sans text-slate-500 dark:text-slate-400">
                      {m.label}
                    </span>
                    <strong
                      className={
                        m.percent === 100
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : m.percent > 0
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      {m.percent}%
                    </strong>
                  </span>
                ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleStrictLeastPrivilege && (
              <label className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200/80 bg-emerald-50/60 px-2 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={strictLP}
                  onChange={(e) => onToggleStrictLeastPrivilege(e.target.checked)}
                  className="h-3 w-3 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <ShieldCheck className="h-3 w-3" />
                <span className="hidden md:inline">Strict Least-Privilege</span>
                <span className="md:hidden">Tier 1 Only</span>
              </label>
            )}
          </div>
        </div>

        {advisorExpanded && (
          <div className="space-y-2.5 border-t border-slate-100 px-3.5 py-3 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center gap-1.5">
              {COLLECTION_PURPOSE_ORDER.map((purpose) => {
                const pMeta = COLLECTION_PURPOSE_META[purpose];
                const isActive = activeGoals.includes(purpose);
                return (
                  <button
                    key={purpose}
                    type="button"
                    onClick={() =>
                      onToggleGoal ? onToggleGoal(purpose) : onApplyPurpose(purpose)
                    }
                    title={pMeta.description}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    {pMeta.label}
                  </button>
                );
              })}
            </div>

            {unlockedOutcomes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  Unlocked Outcomes:
                </span>
                {unlockedOutcomes.slice(0, 2).map((item) => (
                  <span
                    key={item.purpose}
                    className="rounded-md bg-slate-100/80 px-2 py-0.5 dark:bg-slate-800/80"
                  >
                    <strong className="text-slate-800 dark:text-slate-100">
                      {item.headline}:
                    </strong>{' '}
                    {item.outcomes.slice(0, 2).join('; ')}
                  </span>
                ))}
              </div>
            )}

            {gapSuggestions.length > 0 && onAddGapEndpoints && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {gapSuggestions.map((sug) => (
                  <button
                    key={sug.purpose}
                    type="button"
                    onClick={() => onAddGapEndpoints(sug.missingEndpointIds)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      sug.staysLeastPrivilege
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/70'
                        : 'bg-sky-50 text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800/70'
                    }`}
                  >
                    <Plus className="h-3 w-3 shrink-0" />
                    <span>{sug.chipText}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {companionHints.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 bg-amber-50/70 px-3.5 py-1.5 text-[11px] text-amber-900 rounded-b-xl dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{companionHints[0].message}</span>
            </div>
            {(() => {
              const targetMeta = blueprint.collectionMethods.find(
                (m) => m.id === companionHints[0].targetMethodId,
              );
              return (
                <button
                  type="button"
                  onClick={() => onSwitchMethod(companionHints[0].targetMethodId)}
                  className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline dark:text-amber-300 shrink-0 cursor-pointer"
                >
                  <span>
                    Switch to {targetMeta?.shortLabel ?? companionHints[0].targetMethodId}
                  </span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              );
            })()}
          </div>
        )}
      </div>

      {/* 3. Slim Auth Flow Strip with Copy Auth */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100/80 px-4 py-2 text-xs dark:bg-slate-900/90">
        <div className="flex items-center gap-2 min-w-0">
          <KeyRound className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span className="truncate font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300">
            {authFlowText}
          </span>
        </div>
        {view.discoveryAuthCommands.length > 0 && (
          <CopyButton
            text={view.discoveryAuthCommands
              .map((c) => `${c.httpMethod ?? ''} ${c.effectiveCommandOrPath}`.trim())
              .join('\n')}
            label="Copy Auth"
            size="xs"
          />
        )}
      </div>

      {isUnsupported && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50/80 px-4 py-2 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            <span>
              <strong>
                {methodMeta.label} is unavailable/incomplete on {view.version.label}.
              </strong>{' '}
              Switch to a supported fallback method for automated collection.
            </span>
          </div>
          {view.version.deltaAlert?.recommendedMethod && (
            <button
              type="button"
              onClick={() => onSwitchMethod(view.version.deltaAlert!.recommendedMethod!)}
              className="rounded bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              Switch Method
            </button>
          )}
        </div>
      )}

      {/* 4. Unified Filter, Sync Status & Bulk Action Toolbar */}
      <div className="wb-card flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200/90 px-3.5 py-2.5 dark:border-slate-800/90">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search endpoints, commands, files, scopes..."
              className="w-60 rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Scope visibility mode"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => setScopeViewMode('active')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                scopeViewMode === 'active'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Active Scope Only ({activePermissions.selectedCount})
            </button>
            <button
              type="button"
              onClick={() => setScopeViewMode('all')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                scopeViewMode === 'all'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              All Catalog ({activePermissions.totalCount})
            </button>
          </div>

          <div
            role="group"
            aria-label="Filter by permission tier"
            className="hidden xl:inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800"
          >
            {(
              [
                { id: 'all', label: 'All Tiers' },
                { id: 'least_readonly', label: 'Tier 1' },
                { id: 'multi_readonly', label: 'Tier 2' },
                { id: 'elevated_optional', label: 'Tier 3' },
              ] as const
            ).map((seg) => (
              <button
                key={seg.id}
                type="button"
                onClick={() => setTierFilter(seg.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  tierFilter === seg.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {seg.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Scripts Synced / Out of Sync with Baseline indicator (Guard #4) */}
          {isBaselineSynced ? (
            <span
              title="Collector File 1 scripts are live-synced to the selected endpoints below"
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60"
            >
              <CheckCircle2 className="h-3 w-3" />
              <span>Scripts Synced</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onSyncScopeToBaseline?.()}
              title="Active endpoints differ from Baseline report sheets — click to sync Scripts File 1"
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-300/80 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Out of Sync · Sync Baseline</span>
            </button>
          )}

          {extendedFieldsTotal > 0 && (
            <label className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={scopeState.includeExtendedFields}
                onChange={(e) => onToggleIncludeExtendedFields(e.target.checked)}
                className="h-3 w-3 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>+ Extended ({extendedFieldsTotal})</span>
            </label>
          )}

          <button
            type="button"
            onClick={() =>
              onSetEndpoints(
                visibleCommands.map((c) => c.id),
                true,
              )
            }
            disabled={visibleCommands.length === 0}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            Select Visible
          </button>

          <button
            type="button"
            onClick={handleToggleExpandAll}
            disabled={visibleCommands.length === 0}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            {allVisibleExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            )}
            <span>{allVisibleExpanded ? 'Collapse All' : 'Expand All'}</span>
          </button>

          <CopyButton
            text={copyAllText}
            label="Copy Active"
            copiedLabel="Copied Active"
            size="sm"
          />
        </div>
      </div>

      {/* 5. Single-Row Device Part Filter Strip */}
      {partCounts.length > 1 && (
        <div
          aria-label="Filter endpoints by device subsystem"
          className="wb-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Layers className="h-3.5 w-3.5" />
            <span>Device Part:</span>
          </span>
          <button
            type="button"
            onClick={() => setActivePart('all')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              activePart === 'all'
                ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>All Parts</span>
            <span
              className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                activePart === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {allMethodDataCommands.length}
            </span>
          </button>
          {partCounts.map(({ meta, count }) => {
            const isActive = activePart === meta.id;
            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => setActivePart(isActive ? 'all' : meta.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? meta.activeChipClass
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span>{meta.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                    isActive
                      ? 'bg-black/15 text-current dark:bg-black/20'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 6. Unified Endpoints & Commands Table with Solid Sticky Header & Inline Explain Drawer */}
      <div className="wb-card overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800/90">
        <div className="w-full max-h-[68vh] overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-400 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]">
              <tr>
                <th className="w-10 px-3 py-2.5 text-center">Use</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Method</th>
                <th className="px-3 py-2.5">Endpoint / Command</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Permission</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Output File</th>
                <th className="px-3 py-2.5">Feeds Sheet(s)</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {visibleCommands.map((cmd) => {
                const unavailable = cmd.effectiveStatus === 'unavailable';
                const isSelected = view.selectedEndpointIds.has(cmd.id);
                const meta = normalizeCommandScopeMeta(cmd, baselineRole);
                const tierMeta = PERMISSION_TIER_META[meta.permissionTier];
                const activeFeeds = cmd.feedsTabs.filter((t) => view.activeTabNames.has(t));
                const copyValue = cmd.httpMethod
                  ? `${cmd.httpMethod} ${cmd.effectiveCommandOrPath}`
                  : cmd.effectiveCommandOrPath;
                const isFlashed = flashedId === cmd.id;
                const isExpanded = expandedIds.has(cmd.id);
                const explanation = explanationsById.get(cmd.id)!;

                return (
                  <Fragment key={cmd.id}>
                    <tr
                      ref={(el) => {
                        if (el) rowRefs.current.set(cmd.id, el);
                        else rowRefs.current.delete(cmd.id);
                      }}
                      onClick={() => toggleExpandRow(cmd.id)}
                      className={`group transition-colors duration-300 cursor-pointer ${
                        isFlashed
                          ? 'bg-amber-100/90 ring-2 ring-inset ring-amber-400 dark:bg-amber-500/25 dark:ring-amber-400/70'
                          : isExpanded
                            ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                            : unavailable
                              ? 'bg-red-50/70 dark:bg-red-950/30'
                              : isSelected
                                ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                                : 'bg-slate-50/40 opacity-65 hover:opacity-95 dark:bg-slate-950/30'
                      }`}
                    >
                      <td
                        className="px-3 py-2.5 align-top text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleEndpoint(cmd.id)}
                          aria-label={`Toggle ${cmd.targetFileName}`}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-2.5 align-top whitespace-nowrap">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            unavailable
                              ? 'bg-red-600 text-white'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                          }`}
                        >
                          {unavailable
                            ? 'UNAVAIL'
                            : cmd.httpMethod ?? methodInfo.commandBadge}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <code
                            className={`font-mono font-semibold ${
                              unavailable
                                ? 'line-through text-red-700 dark:text-red-300'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {cmd.effectiveCommandOrPath}
                          </code>
                          <span
                            title={explanation.devicePart.layerDescription}
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${explanation.devicePart.badgeClass}`}
                          >
                            {explanation.devicePart.shortLabel}
                          </span>
                          {cmd.schemaStatus === 'endpoint_verified' && (
                            <span
                              title="Endpoint URI is verified from vendor documentation; raw JSON schema sample pending live capture"
                              className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-300/80 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70"
                            >
                              URI Verified • Schema Pending
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {cmd.versionNote ?? cmd.description}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-top whitespace-nowrap">
                        <span
                          title={`${meta.requiredPermissions.join(', ')}${meta.permissionNote ? ` — ${meta.permissionNote}` : ''}`}
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            meta.permissionTier === 'elevated_optional'
                              ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-300/80 dark:bg-amber-950/60 dark:text-amber-300'
                              : meta.permissionTier === 'multi_readonly'
                                ? 'bg-sky-50 text-sky-800 ring-1 ring-sky-300/80 dark:bg-sky-950/60 dark:text-sky-300'
                                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300'
                          }`}
                        >
                          {tierMeta.shortBadge}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 align-top font-mono text-[11px] text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {cmd.targetFileName}
                      </td>
                      <td className="px-3 py-2.5 align-top text-[11px] text-slate-500 dark:text-slate-400">
                        {activeFeeds.length > 0 ? activeFeeds.join(' · ') : '—'}
                      </td>
                      <td
                        className="px-3 py-2.5 align-top text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleExpandRow(cmd.id)}
                            aria-expanded={isExpanded}
                            aria-label={isExpanded ? 'Hide explanation' : 'Explain endpoint'}
                            className={`inline-flex items-center gap-0.5 rounded px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                              isExpanded
                                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                            <span>Explain</span>
                          </button>
                          <IconCopyButton text={copyValue} />
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/75 dark:bg-slate-950/55">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900/95">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              <div className="space-y-1">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                  Device Layer
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${explanation.devicePart.badgeClass}`}
                                  >
                                    {explanation.devicePart.label}
                                  </span>
                                </div>
                                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                                  {explanation.devicePart.layerDescription}
                                </p>
                              </div>

                              <div className="space-y-1.5">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                  What This {isRest ? 'API' : 'Command'} Does
                                </div>
                                <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
                                  {explanation.plainSummary}
                                </p>
                                {explanation.decodedParams.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                                    {explanation.decodedParams.map((dp) => (
                                      <span
                                        key={dp.param}
                                        title={dp.meaning}
                                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                                      >
                                        <code className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                                          {dp.param}
                                        </code>
                                        <span className="text-slate-400">·</span>
                                        <span>{dp.meaning}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="space-y-1.5">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                  Outputs &amp; Feeds Into
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onViewRawSample(explanation.linkedArtifacts.rawFileName)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50/70 px-2 py-1 font-mono text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-950 cursor-pointer"
                                  >
                                    <FileCode2 className="h-3 w-3 shrink-0" />
                                    <span>{explanation.linkedArtifacts.rawFileName}</span>
                                    {explanation.linkedArtifacts.hasSyntheticSample && (
                                      <span className="rounded bg-indigo-600/15 px-1 py-0.2 font-sans text-[9px] font-semibold uppercase text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-200">
                                        {explanation.linkedArtifacts.sampleFormat ?? 'sample'}
                                      </span>
                                    )}
                                  </button>

                                  {explanation.linkedArtifacts.reportSheets.map((sheet) => (
                                    <button
                                      key={sheet.sheetName}
                                      type="button"
                                      onClick={() => onViewReportSheet(sheet.sheetName)}
                                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                                    >
                                      <Table2 className="h-3 w-3 shrink-0 text-slate-400" />
                                      <span>{sheet.sheetName}</span>
                                      {sheet.columnCount > 0 && (
                                        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                                          · {sheet.columnCount} cols
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {explanation.watchOuts.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    <ShieldAlert className="h-3 w-3 text-amber-500" />
                                    <span>Permissions &amp; Watch-Outs</span>
                                  </div>
                                  <ul className="space-y-1">
                                    {explanation.watchOuts.map((w, idx) => (
                                      <li
                                        key={`${w.kind}-${idx}`}
                                        className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300"
                                      >
                                        <span
                                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                            w.severity === 'critical'
                                              ? 'bg-rose-500'
                                              : w.severity === 'warning'
                                                ? 'bg-amber-500'
                                                : 'bg-sky-500'
                                          }`}
                                        />
                                        <span>
                                          <strong className="font-semibold text-slate-800 dark:text-slate-100">
                                            {w.title}:
                                          </strong>{' '}
                                          {w.detail}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>

          {filteredCommands.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2.5">
              <p>
                {scopeViewMode === 'active' && allCatalogMatches.length > 0
                  ? `0 matches in Active Scope — ${allCatalogMatches.length} match${allCatalogMatches.length === 1 ? '' : 'es'} exist in All Catalog.`
                  : 'No commands match your current search or filter.'}
              </p>
              {scopeViewMode === 'active' && allCatalogMatches.length > 0 && (
                <button
                  type="button"
                  onClick={() => setScopeViewMode('all')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950 cursor-pointer"
                >
                  <span>Show {allCatalogMatches.length} matches in All Catalog</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {remainingCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/70 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/90">
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              Showing {visibleCommands.length} of {filteredCommands.length} endpoints
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950 cursor-pointer"
              >
                Show {Math.min(PAGE_SIZE, remainingCount)} more
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredCommands.length)}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                Show All ({filteredCommands.length})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
