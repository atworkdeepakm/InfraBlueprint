import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  FileCode2,
  MinusSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Table2,
  X,
} from 'lucide-react';
import type {
  ApiCategory,
  CollectionMethodId,
  CollectionPurpose,
  PermissionTier,
  ResolvedBlueprintView,
  ResolvedCommand,
  ScopeSelectionState,
  SelectionState,
} from '../types/blueprint';
import { METHOD_INFO } from '../utils/methodMeta';
import {
  API_CATEGORY_META,
  API_CATEGORY_ORDER,
  COLLECTION_PURPOSE_META,
  COLLECTION_PURPOSE_ORDER,
  PERMISSION_TIER_META,
  getBaselineMethodRole,
  normalizeCommandScopeMeta,
} from '../utils/scopePermissionEngine';
import {
  applyPurposeGoals,
  computePurposeCoverage,
  getMatchingCompanionHints,
  getUnlockedOutcomes,
} from '../utils/purposeAdvisor';
import { PermissionStatusBar } from './PermissionStatusBar';

interface ApiScopePageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  scopeState: ScopeSelectionState;
  onApplyPurpose: (purpose: CollectionPurpose) => void;
  onToggleGoal?: (purpose: CollectionPurpose) => void;
  onToggleStrictLeastPrivilege?: (strict: boolean) => void;
  onAddGapEndpoints?: (endpointIds: string[]) => void;
  onSwitchMethod?: (method: CollectionMethodId) => void;
  onToggleEndpoint: (endpointId: string) => void;
  onSetEndpoints: (endpointIds: string[], checked: boolean) => void;
  onToggleIncludeExtendedFields: (enabled: boolean) => void;
  onResetToLeastPrivilege: () => void;
  onViewRequirements: () => void;
  onViewRawSample: (fileName: string) => void;
  onViewInReport: (sheetName: string) => void;
}

type TierFilter = 'all' | PermissionTier;

function PermissionTierPill({
  tier,
  tooltip,
}: {
  tier: PermissionTier;
  tooltip: string;
}) {
  const meta = PERMISSION_TIER_META[tier];
  if (tier === 'elevated_optional') {
    return (
      <span
        title={tooltip}
        className="inline-flex shrink-0 items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-300/80 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70"
      >
        {meta.shortBadge}
      </span>
    );
  }
  if (tier === 'multi_readonly') {
    return (
      <span
        title={tooltip}
        className="inline-flex shrink-0 items-center rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800 ring-1 ring-sky-300/80 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/70"
      >
        {meta.shortBadge}
      </span>
    );
  }
  return (
    <span
      title={tooltip}
      className="inline-flex shrink-0 items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60"
    >
      {meta.shortBadge}
    </span>
  );
}

export function ApiScopePage({
  view,
  selection,
  scopeState,
  onApplyPurpose,
  onToggleGoal,
  onToggleStrictLeastPrivilege,
  onAddGapEndpoints,
  onSwitchMethod,
  onToggleEndpoint,
  onSetEndpoints,
  onToggleIncludeExtendedFields,
  onResetToLeastPrivilege,
  onViewRequirements,
  onViewRawSample,
  onViewInReport,
}: ApiScopePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [collapsedCategories, setCollapsedCategories] = useState<Set<ApiCategory>>(
    () => new Set(),
  );
  const [expandedRowIds, setExpandedRowIds] = useState<Set<string>>(() => new Set());

  const { blueprint, methodMeta, allMethodDataCommands, activePermissions } = view;
  const methodInfo = METHOD_INFO[selection.method];
  const isManualRunbook = methodMeta.scriptConfig.mode === 'manual-runbook';
  const baselineRole = getBaselineMethodRole(blueprint, methodMeta.id);

  // Map each targetFileName -> report columns exposed by that file
  const columnsByFile = useMemo(() => {
    const map = new Map<string, Array<{ columnName: string; rawPath: string; reportName: string; isExtended: boolean }>>();
    for (const h of blueprint.reportHeaders) {
      if (h.sourceType === 'external_db') continue;
      const targetFile =
        methodInfo.fieldSource === 'cli'
          ? (h.cliFileName ?? h.fileName)
          : methodInfo.fieldSource === 'webUi'
            ? (h.webUiFileName ?? h.fileName)
            : h.fileName;
      const rawPath =
        methodInfo.fieldSource === 'cli'
          ? (h.cliFieldPath ?? h.rawFieldPath)
          : methodInfo.fieldSource === 'webUi'
            ? (h.webUiFieldPath ?? h.rawFieldPath)
            : h.rawFieldPath;
      const list = map.get(targetFile) ?? [];
      list.push({
        columnName: h.columnName,
        rawPath,
        reportName: h.reportName,
        isExtended: Boolean(h.isExtendedField),
      });
      map.set(targetFile, list);
    }
    return map;
  }, [blueprint.reportHeaders, methodInfo.fieldSource]);

  const syntheticFileSet = useMemo(
    () =>
      new Set(
        blueprint.syntheticFiles
          .filter((f) => f.method === methodMeta.id)
          .map((f) => f.fileName),
      ),
    [blueprint.syntheticFiles, methodMeta.id],
  );

  const enrichedCommands = useMemo(() => {
    return allMethodDataCommands.map((cmd) => {
      const meta = normalizeCommandScopeMeta(cmd, baselineRole);
      const exposedColumns = columnsByFile.get(cmd.targetFileName) ?? [];
      return { cmd, meta, exposedColumns };
    });
  }, [allMethodDataCommands, baselineRole, columnsByFile]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedCommands.filter(({ cmd, meta, exposedColumns }) => {
      if (tierFilter !== 'all' && meta.permissionTier !== tierFilter) return false;
      if (!q) return true;
      const haystack = [
        cmd.effectiveCommandOrPath,
        cmd.targetFileName,
        cmd.description,
        meta.permissionNote ?? '',
        ...meta.requiredPermissions,
        ...meta.unlocksSheets,
        ...exposedColumns.map((c) => `${c.columnName} ${c.rawPath}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enrichedCommands, searchQuery, tierFilter]);

  const groupedByCategory = useMemo(() => {
    const buckets = new Map<
      ApiCategory,
      Array<{
        cmd: ResolvedCommand;
        meta: ReturnType<typeof normalizeCommandScopeMeta>;
        exposedColumns: Array<{ columnName: string; rawPath: string; reportName: string; isExtended: boolean }>;
      }>
    >();

    for (const cat of API_CATEGORY_ORDER) {
      buckets.set(cat, []);
    }
    for (const item of filteredItems) {
      const list = buckets.get(item.meta.category);
      if (list) list.push(item);
      else buckets.set(item.meta.category, [item]);
    }
    return API_CATEGORY_ORDER.map((cat) => ({
      category: cat,
      label: API_CATEGORY_META[cat].label,
      items: buckets.get(cat) ?? [],
    })).filter((g) => g.items.length > 0);
  }, [filteredItems]);

  const toggleCategoryCollapse = (cat: ApiCategory) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const toggleRowExpand = (id: string) => {
    setExpandedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleIds = filteredItems.map((i) => i.cmd.id);
  const extendedFieldsTotal = blueprint.reportHeaders.filter((h) => h.isExtendedField).length;

  const activeGoals: CollectionPurpose[] = useMemo(() => {
    if (scopeState.activeGoals && scopeState.activeGoals.length > 0) {
      return scopeState.activeGoals;
    }
    return scopeState.activePurpose === 'custom'
      ? ['least_core']
      : [scopeState.activePurpose];
  }, [scopeState.activeGoals, scopeState.activePurpose]);

  const strictLeastPrivilege = Boolean(scopeState.strictLeastPrivilege);

  const skippedElevatedCount = useMemo(() => {
    if (!strictLeastPrivilege) return 0;
    return applyPurposeGoals(
      blueprint,
      selection.versionId,
      methodMeta.id,
      activeGoals,
      true,
    ).skippedElevatedCount;
  }, [strictLeastPrivilege, blueprint, selection.versionId, methodMeta.id, activeGoals]);

  const unlockedOutcomes = useMemo(
    () => getUnlockedOutcomes(blueprint, activeGoals),
    [blueprint, activeGoals],
  );

  const selectedCategories = useMemo(() => {
    const cats = new Set<ApiCategory>();
    for (const cmd of allMethodDataCommands) {
      if (!scopeState.selectedEndpointIds.has(cmd.id)) continue;
      cats.add(normalizeCommandScopeMeta(cmd, baselineRole).category);
    }
    return cats;
  }, [allMethodDataCommands, scopeState.selectedEndpointIds, baselineRole]);

  const companionHints = useMemo(
    () =>
      getMatchingCompanionHints(
        blueprint,
        methodMeta.id,
        activeGoals,
        selectedCategories,
      ),
    [blueprint, methodMeta.id, activeGoals, selectedCategories],
  );

  const { metrics: coverageMetrics, gapSuggestions } = useMemo(
    () =>
      computePurposeCoverage(
        view,
        scopeState.selectedEndpointIds,
        strictLeastPrivilege,
      ),
    [view, scopeState.selectedEndpointIds, strictLeastPrivilege],
  );

  return (
    <div className="space-y-4" data-page="scope">
      {/* Live 3-Tier Permission Bar */}
      <PermissionStatusBar
        permissions={activePermissions}
        currentPage="scope"
        onRemoveEndpoint={onToggleEndpoint}
        onResetToLeastPrivilege={onResetToLeastPrivilege}
        onViewRequirements={onViewRequirements}
      />

      {/* Manual Runbook Notice (when GUI method is active) */}
      {isManualRunbook && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Manual Runbook Mode ({methodMeta.label}):</strong> Select the GUI navigation &amp; export sections below to tailor your runbook checklist and report sheets (zero scripts generated).
            </span>
          </div>
        </div>
      )}

      {/* Row 1 — 2-Way Scope Advisor Bar */}
      <div
        className="rounded-xl border border-slate-200/80 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 space-y-2.5"
        data-section="scope-advisor"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Goals:
            </span>
            {COLLECTION_PURPOSE_ORDER.map((purposeId) => {
              const meta = COLLECTION_PURPOSE_META[purposeId];
              const isSelectedGoal =
                scopeState.activePurpose !== 'custom'
                  ? scopeState.activePurpose === purposeId
                  : activeGoals.includes(purposeId);
              const isAll = purposeId === 'all_readonly';
              return (
                <button
                  key={purposeId}
                  type="button"
                  onClick={() =>
                    onToggleGoal ? onToggleGoal(purposeId) : onApplyPurpose(purposeId)
                  }
                  title={`${meta.description} (multi-select supported for core goals)`}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isSelectedGoal
                      ? 'bg-slate-900 text-white shadow-xs dark:bg-slate-100 dark:text-slate-900'
                      : isAll
                        ? 'border border-indigo-200 bg-indigo-50/60 text-indigo-700 hover:bg-indigo-100/70 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/70'
                        : 'border border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAll ? `${meta.label} (${allMethodDataCommands.length})` : meta.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onToggleStrictLeastPrivilege && (
              <button
                type="button"
                role="switch"
                aria-checked={strictLeastPrivilege}
                onClick={() => onToggleStrictLeastPrivilege(!strictLeastPrivilege)}
                title="Automatically exclude Tier 2 & Tier 3 elevated endpoints even when selecting Security & Audit or All Read-Only"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  strictLeastPrivilege
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-300'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Strict Least-Privilege Only</span>
              </button>
            )}

            {strictLeastPrivilege && skippedElevatedCount > 0 && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800">
                {skippedElevatedCount} elevated endpoint{skippedElevatedCount > 1 ? 's' : ''} skipped to stay Tier 1
              </span>
            )}

            {scopeState.activePurpose === 'custom' && activeGoals.length <= 1 && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800/70">
                Custom Scope
              </span>
            )}

            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              <strong className="text-slate-900 dark:text-slate-100">
                {activePermissions.selectedCount}
              </strong>{' '}
              / {activePermissions.totalCount} active
            </span>
          </div>
        </div>

        {/* Slim 1-Line Unlocked Outcomes Strip */}
        {unlockedOutcomes.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
              <Sparkles className="h-3 w-3" />
              <span>Unlocked Outcomes:</span>
            </span>
            {unlockedOutcomes.slice(0, 3).map((item, idx) => (
              <span key={item.purpose} className="inline-flex items-center gap-1">
                {idx > 0 && <span className="text-slate-300 dark:text-slate-700">·</span>}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  {item.headline}:
                </strong>{' '}
                <span className="text-slate-500 dark:text-slate-400">
                  {item.outcomes.slice(0, 2).join('; ')}
                </span>
              </span>
            ))}
          </div>
        )}

        {/* Conditional Companion Method Hint */}
        {companionHints.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-1.5 text-[11px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{companionHints[0].message}</span>
            </div>
            {onSwitchMethod && (() => {
              const targetMeta = blueprint.collectionMethods.find(
                (m) => m.id === companionHints[0].targetMethodId,
              );
              return (
                <button
                  type="button"
                  onClick={() => onSwitchMethod(companionHints[0].targetMethodId)}
                  className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline dark:text-amber-300 shrink-0 cursor-pointer"
                >
                  <span>Switch to {targetMeta?.shortLabel ?? companionHints[0].targetMethodId}</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              );
            })()}
          </div>
        )}

        {/* Direction 2 — Live Horizontal Coverage Bar + 1-Click Gap Chips */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800/80"
          data-section="live-coverage-bar"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Coverage:</span>
            {coverageMetrics
              .filter((m) => m.total > 0)
              .map((m) => (
                <span key={m.purpose} className="inline-flex items-center gap-1 font-mono">
                  <span className="font-sans text-slate-600 dark:text-slate-300">{m.label}</span>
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

          {gapSuggestions.length > 0 && onAddGapEndpoints && (
            <div className="flex flex-wrap items-center gap-1.5">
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

        {/* Row 2 — Filter & Bulk Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800/80">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search GET endpoints, commands, raw files, fields, sheets, or permissions..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/80 py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear scope search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Tier Segmented Filter */}
          <div
            role="group"
            aria-label="Filter by permission tier"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'least_readonly', label: 'Least RO' },
                { id: 'multi_readonly', label: 'Multi-RO' },
                { id: 'elevated_optional', label: 'Elevated' },
              ] as const
            ).map((seg) => (
              <button
                key={seg.id}
                type="button"
                onClick={() => setTierFilter(seg.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  tierFilter === seg.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {seg.label}
              </button>
            ))}
          </div>

          {/* Extended Fields Toggle */}
          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={scopeState.includeExtendedFields}
              onChange={(e) => onToggleIncludeExtendedFields(e.target.checked)}
              className="h-3.5 w-3.5 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              Include Extended / Optional Fields
              {extendedFieldsTotal > 0 ? ` (${extendedFieldsTotal})` : ''}
            </span>
          </label>

          {/* Bulk Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSetEndpoints(visibleIds, true)}
              disabled={visibleIds.length === 0}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              Select All Visible
            </button>
            <button
              type="button"
              onClick={() => onApplyPurpose('least_core')}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              Core Only
            </button>
          </div>
        </div>
      </div>

      {/* Categorized Full Endpoint / Command Catalog */}
      {groupedByCategory.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No endpoints or commands match your active filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setTierFilter('all');
            }}
            className="mt-3 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByCategory.map(({ category, label, items }) => {
            const isCollapsed = collapsedCategories.has(category);
            const catIds = items.map((i) => i.cmd.id);
            const selectedInCat = catIds.filter((id) =>
              scopeState.selectedEndpointIds.has(id),
            ).length;
            const allChecked = selectedInCat === catIds.length && catIds.length > 0;
            const someChecked = selectedInCat > 0 && selectedInCat < catIds.length;

            return (
              <section
                key={category}
                className="overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Category Header with Tri-State Checkbox */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800/80 dark:bg-slate-950/40">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onSetEndpoints(catIds, !allChecked)}
                      aria-label={`Toggle all endpoints in ${label}`}
                      className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 cursor-pointer"
                    >
                      {allChecked ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : someChecked ? (
                        <MinusSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCategoryCollapse(category)}
                      className="flex items-center gap-1.5 text-left cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      <span className="text-xs font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                        {label}
                      </span>
                    </button>
                  </div>

                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    ({selectedInCat} / {catIds.length})
                  </span>
                </div>

                {/* Compact Endpoint Rows */}
                {!isCollapsed && (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {items.map(({ cmd, meta, exposedColumns }) => {
                      const isChecked = scopeState.selectedEndpointIds.has(cmd.id);
                      const isExpanded = expandedRowIds.has(cmd.id);
                      const unavailable = cmd.effectiveStatus === 'unavailable';
                      const hasRawSample = syntheticFileSet.has(cmd.targetFileName);
                      const primarySheet = meta.unlocksSheets[0];

                      const badgeText = unavailable
                        ? 'UNAVAIL'
                        : isManualRunbook
                          ? 'UI'
                          : cmd.httpMethod ?? methodInfo.commandBadge;

                      const tooltipText = [
                        `Required: ${meta.requiredPermissions.join(', ')}`,
                        meta.permissionNote ? meta.permissionNote : '',
                      ]
                        .filter(Boolean)
                        .join(' — ');

                      return (
                        <div
                          key={cmd.id}
                          className={`transition-colors ${
                            isChecked
                              ? 'bg-white dark:bg-slate-900'
                              : 'bg-slate-50/40 opacity-75 dark:bg-slate-950/30'
                          }`}
                        >
                          {/* Compact 1-Line Row */}
                          <div className="flex flex-wrap lg:flex-nowrap items-center gap-3 px-4 py-2.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => onToggleEndpoint(cmd.id)}
                              aria-label={`Select ${cmd.targetFileName}`}
                              className="h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />

                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                unavailable
                                  ? 'bg-red-600 text-white'
                                  : isManualRunbook
                                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {badgeText}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <code
                                  className={`truncate font-mono text-xs font-semibold ${
                                    unavailable
                                      ? 'line-through text-red-700 dark:text-red-300'
                                      : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  {cmd.effectiveCommandOrPath}
                                </code>
                                <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                  {cmd.versionNote ?? cmd.description}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                                {cmd.targetFileName}
                              </span>

                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                  meta.isExtended
                                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                }`}
                              >
                                {meta.isExtended ? 'Extended' : 'Core'}
                              </span>

                              {cmd.schemaStatus === 'endpoint_verified' && (
                                <span
                                  title="Endpoint URI is verified from vendor documentation; raw JSON schema sample pending live capture"
                                  className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-300/80 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70"
                                >
                                  URI Verified • Schema Pending
                                </span>
                              )}

                              {cmd.schemaStatus === 'illustrative' && (
                                <span
                                  title="Illustrative schema example modeled on official vendor guide"
                                  className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                                >
                                  Illustrative
                                </span>
                              )}

                              {meta.unlocksSheets.slice(0, 2).map((sheet) => (
                                <span
                                  key={sheet}
                                  className="hidden xl:inline-flex rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                >
                                  {sheet}
                                </span>
                              ))}

                              <PermissionTierPill
                                tier={meta.permissionTier}
                                tooltip={tooltipText}
                              />

                              <button
                                type="button"
                                onClick={() => toggleRowExpand(cmd.id)}
                                aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Expandable Inline Detail Panel */}
                          {isExpanded && (
                            <div className="border-t border-slate-100 bg-slate-50/70 px-11 py-3 text-xs space-y-2.5 dark:border-slate-800/80 dark:bg-slate-950/50">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                                      Required Permissions:
                                    </span>
                                    {meta.requiredPermissions.map((perm) => (
                                      <code
                                        key={perm}
                                        className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                      >
                                        {perm}
                                      </code>
                                    ))}
                                  </div>
                                  {meta.permissionNote && (
                                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                                      {meta.permissionNote}
                                    </p>
                                  )}
                                  {meta.unlocksSheets.length > 0 && (
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                      Unlocks Report Sheet(s):{' '}
                                      <span className="font-medium text-slate-700 dark:text-slate-200">
                                        {meta.unlocksSheets.join(', ')}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  {hasRawSample && (
                                    <button
                                      type="button"
                                      onClick={() => onViewRawSample(cmd.targetFileName)}
                                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                                    >
                                      <FileCode2 className="h-3 w-3" />
                                      <span>View Raw Sample</span>
                                      <ArrowRight className="h-3 w-3" />
                                    </button>
                                  )}
                                  {primarySheet && (
                                    <button
                                      type="button"
                                      onClick={() => onViewInReport(primarySheet)}
                                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                                    >
                                      <Table2 className="h-3 w-3" />
                                      <span>View in Report</span>
                                      <ArrowRight className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {exposedColumns.length > 0 && (
                                <div className="pt-1">
                                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                                    Mapped Raw Fields &amp; Report Columns ({exposedColumns.length})
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {exposedColumns.map((col, idx) => (
                                      <span
                                        key={`${col.columnName}-${idx}`}
                                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                                      >
                                        <span className="font-medium">{col.columnName}</span>
                                        <code className="font-mono text-[10px] text-slate-400">
                                          {col.rawPath}
                                        </code>
                                        {col.isExtended && (
                                          <span className="rounded bg-indigo-50 px-1 text-[9px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                            Ext
                                          </span>
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
