import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  FileSpreadsheet,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Square,
  Table2,
  X,
} from 'lucide-react';
import type {
  ReportMode,
  ResolvedBlueprintView,
  ResolvedHeaderRow,
  SelectionState,
} from '../types/blueprint';
import { exportReportHeadersXlsx } from '../utils/exporters';
import { METHOD_INFO } from '../utils/methodMeta';
import { PermissionStatusBar } from './PermissionStatusBar';

interface ReportPageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  activeSheet: string;
  customEnabledSheets: Set<string>;
  customSelectedHeaderIds: Set<string>;
  includeExtendedFields?: boolean;
  highlightHeaderId?: string | null;
  onConsumeHighlightHeader?: () => void;
  onSelectSheet: (sheetName: string) => void;
  onChangeReportMode: (mode: ReportMode) => void;
  onToggleCustomSheet: (sheetName: string) => void;
  onEnableSheetInScope?: (sheetName: string) => void;
  onToggleCustomHeader: (headerId: string) => void;
  onSetCustomSheetColumns: (rowIds: string[], checked: boolean) => void;
  onToggleIncludeExtendedFields?: (enabled: boolean) => void;
  onSyncScopeToBaseline?: () => void;
  onRemoveEndpoint?: (endpointId: string) => void;
  onResetToLeastPrivilege?: () => void;
  onViewRequirements?: () => void;
}

type ReportViewMode = 'preview' | 'spec';

interface DrillHighlight {
  fromSheet: string;
  label: string;
  matchValue?: string;
}

export function ReportPage({
  view,
  selection,
  activeSheet,
  customEnabledSheets,
  customSelectedHeaderIds,
  includeExtendedFields = false,
  highlightHeaderId,
  onConsumeHighlightHeader,
  onSelectSheet,
  onChangeReportMode,
  onToggleCustomSheet,
  onEnableSheetInScope,
  onToggleCustomHeader,
  onSetCustomSheetColumns,
  onToggleIncludeExtendedFields,
  onSyncScopeToBaseline,
  onRemoveEndpoint = () => {},
  onResetToLeastPrivilege = () => {},
  onViewRequirements = () => {},
}: ReportPageProps) {
  const [viewMode, setViewMode] = useState<ReportViewMode>('preview');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [trapsDrawerOpen, setTrapsDrawerOpen] = useState(false);
  const [drillHighlight, setDrillHighlight] = useState<DrillHighlight | null>(null);
  const [baselineSyncedToast, setBaselineSyncedToast] = useState(false);
  const [flashedHeaderId, setFlashedHeaderId] = useState<string | null>(null);
  const specRowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const specScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const specTheadRef = useRef<HTMLTableSectionElement | null>(null);
  const triedEnsureForHeaderRef = useRef<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const isBaselineMode = selection.reportMode === 'baseline';
  const isRestMethod = METHOD_INFO[selection.method].isRestEndpoint;

  useEffect(() => {
    if (!baselineSyncedToast) return;
    const t = window.setTimeout(() => setBaselineSyncedToast(false), 1800);
    return () => window.clearTimeout(t);
  }, [baselineSyncedToast]);

  useEffect(() => {
    if (!trapsDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTrapsDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [trapsDrawerOpen]);

  const activeTab =
    view.reportTabs.find((t) => t.spec.reportName === activeSheet) ??
    view.reportTabs[0];

  const customEditingTab =
    view.allReportTabs.find((t) => t.spec.reportName === activeSheet) ??
    view.allReportTabs[0];

  // Put keyColumn first in Preview so the sticky left column is always the primary entity identifier
  const orderedPreviewCols = useMemo(() => {
    if (!activeTab) return [];
    const sample = activeTab.spec.previewRows[0] ?? {};
    const sampleKeys = Object.keys(sample);
    const matched = activeTab.rows.filter((r) => r.columnName in sample).length;

    // Fallback: when sample-row keys do not line up with header names, render the
    // preview from the sample row keys so no cell is blank.
    if (sampleKeys.length > 0 && matched < Math.ceil(activeTab.rows.length / 2)) {
      const byName = new Map(activeTab.rows.map((r) => [r.columnName, r]));
      const base = activeTab.rows[0];
      return sampleKeys.map((key, i) => {
        const hdr = byName.get(key);
        if (hdr) return hdr;
        return {
          ...base,
          id: `preview-${activeTab.spec.reportName}-${i}`,
          columnName: key,
          effectiveMainColumnName: base?.effectiveMainColumnName ?? '',
          effectiveColumnName: key,
          effectiveLogicsIfAny: '',
          metricUnitType: 'String',
          isUnmapped: false,
          effectiveClickable: view.activeTabNames.has(key) ? key : '',
          effectiveCommandOrEndpoint: '',
        } as ResolvedHeaderRow;
      });
    }

    const keyCol = activeTab.spec.keyColumn;
    const idx = activeTab.rows.findIndex((r) => r.columnName === keyCol);
    if (idx <= 0) return activeTab.rows;
    const copy = [...activeTab.rows];
    const [pinned] = copy.splice(idx, 1);
    return [pinned, ...copy];
  }, [activeTab, view.activeTabNames]);

  const displaySpecRows = useMemo(() => {
    const base =
      selection.reportMode === 'custom'
        ? customEditingTab?.allRowsForTab ?? []
        : activeTab?.rows ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.effectiveColumnName.toLowerCase().includes(q) ||
        r.effectiveMainColumnName.toLowerCase().includes(q) ||
        r.effectiveRawFieldPath.toLowerCase().includes(q) ||
        r.effectiveFileName.toLowerCase().includes(q) ||
        r.effectiveLogicsIfAny.toLowerCase().includes(q),
    );
  }, [selection.reportMode, customEditingTab, activeTab, searchQuery]);

  // Guard #3: Wait until target sheet, Detailed mode (if needed), and Excel Mapping (spec)
  // view have mounted before measuring sticky <thead> height, scrolling, and flashing for 3s.
  useEffect(() => {
    if (!highlightHeaderId) {
      triedEnsureForHeaderRef.current = null;
      return;
    }

    if (viewMode !== 'spec') {
      setViewMode('spec');
      return;
    }
    if (searchQuery !== '') {
      setSearchQuery('');
      return;
    }

    const rowInCurrentView = displaySpecRows.some((r) => r.id === highlightHeaderId);
    if (!rowInCurrentView) {
      if (triedEnsureForHeaderRef.current !== highlightHeaderId) {
        triedEnsureForHeaderRef.current = highlightHeaderId;
        const rawHdr = view.blueprint.reportHeaders.find(
          (h) => h.id === highlightHeaderId,
        );
        if (rawHdr) {
          if (activeSheet !== rawHdr.reportName) {
            onSelectSheet(rawHdr.reportName);
          }
          if (
            selection.reportMode === 'baseline' ||
            selection.reportMode === 'general'
          ) {
            onChangeReportMode('detailed');
          }
          if (rawHdr.isExtendedField && !includeExtendedFields) {
            onToggleIncludeExtendedFields?.(true);
          }
          if (!view.activeTabNames.has(rawHdr.reportName)) {
            onEnableSheetInScope?.(rawHdr.reportName);
          }
          return;
        }
      }
      // Header truly not present even after switching; consume cleanly
      onConsumeHighlightHeader?.();
      return;
    }

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const el = specRowRefs.current.get(highlightHeaderId);
        const container = specScrollContainerRef.current;
        if (el && container) {
          const theadH = specTheadRef.current?.offsetHeight ?? 36;
          const containerRect = container.getBoundingClientRect();
          const rowRect = el.getBoundingClientRect();
          const relativeTop =
            rowRect.top - containerRect.top + container.scrollTop;
          const visibleHeight = Math.max(0, container.clientHeight - theadH);
          const targetTop = Math.max(
            0,
            relativeTop -
              theadH -
              Math.max(0, (visibleHeight - rowRect.height) / 2),
          );
          container.scrollTo({ top: targetTop, behavior: 'smooth' });
          container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        setFlashedHeaderId(highlightHeaderId);
        if (flashTimerRef.current !== null) {
          window.clearTimeout(flashTimerRef.current);
        }
        flashTimerRef.current = window.setTimeout(() => {
          setFlashedHeaderId(null);
          flashTimerRef.current = null;
        }, 3000);
        onConsumeHighlightHeader?.();
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [
    highlightHeaderId,
    viewMode,
    searchQuery,
    displaySpecRows,
    activeSheet,
    selection.reportMode,
    includeExtendedFields,
    view.blueprint.reportHeaders,
    view.activeTabNames,
    onSelectSheet,
    onChangeReportMode,
    onToggleIncludeExtendedFields,
    onEnableSheetInScope,
    onConsumeHighlightHeader,
  ]);

  const customSidebarFilteredRows = useMemo(() => {
    const base = customEditingTab?.allRowsForTab ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.columnName.toLowerCase().includes(q) ||
        r.effectiveFileName.toLowerCase().includes(q),
    );
  }, [customEditingTab, searchQuery]);

  const totalUnmappedCount = useMemo(
    () => view.allResolvedHeaders.filter((r) => r.isUnmapped).length,
    [view.allResolvedHeaders],
  );

  const handleDrillDown = (
    targetSheet: string,
    col: ResolvedHeaderRow,
    rawVal: unknown,
  ) => {
    const valStr = rawVal === null || rawVal === undefined ? '' : String(rawVal);
    const isCount = col.metricUnitType === 'Count' || /^\d+(\s*\/\s*\d+)?$/.test(valStr);
    setDrillHighlight({
      fromSheet: col.reportName,
      label: `${col.columnName}: ${valStr}`,
      matchValue: isCount ? undefined : valStr,
    });
    onSelectSheet(targetSheet);
  };

  const isPreviewRowHighlighted = (
    previewRow: Record<string, string | number | boolean | null>,
  ): boolean => {
    if (!drillHighlight) return false;
    if (!drillHighlight.matchValue) return true;
    const needle = drillHighlight.matchValue.toLowerCase();
    return Object.values(previewRow).some(
      (v) => v !== null && v !== undefined && String(v).toLowerCase() === needle,
    );
  };

  const formatPreviewValue = (val: unknown) => {
    if (val === null || val === undefined || val === '') {
      return <span className="text-slate-400 italic">—</span>;
    }
    if (typeof val === 'boolean') {
      return (
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${val
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
        >
          {String(val)}
        </span>
      );
    }
    return <span className="font-mono">{String(val)}</span>;
  };

  const editingTabIds = customEditingTab?.allRowsForTab.map((r) => r.id) ?? [];
  const allEditingChecked =
    editingTabIds.length > 0 &&
    editingTabIds.every((id) => customSelectedHeaderIds.has(id));

  const extendedFieldsCount = useMemo(
    () => view.blueprint.reportHeaders.filter((h) => h.isExtendedField).length,
    [view.blueprint.reportHeaders],
  );

  const disabledScopeTabs = useMemo(
    () =>
      isBaselineMode
        ? []
        : view.allReportTabs.filter(
            (t) =>
              !view.activeTabNames.has(t.spec.reportName) &&
              !customEnabledSheets.has(t.spec.reportName),
          ),
    [isBaselineMode, view.allReportTabs, view.activeTabNames, customEnabledSheets],
  );

  return (
    <div className="space-y-3" data-page="report">
      {/* Live 3-Tier Permission Bar */}
      <PermissionStatusBar
        permissions={view.activePermissions}
        currentPage="report"
        onRemoveEndpoint={onRemoveEndpoint}
        onResetToLeastPrivilege={onResetToLeastPrivilege}
        onViewRequirements={onViewRequirements}
      />

      {/* Single Clean 1-Row Action Toolbar */}
      <div className="wb-card flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200/90 px-3.5 py-2.5 dark:border-slate-800/90">
        {/* Left: Baseline | General | Detailed | Custom */}
        <div
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
          role="group"
          aria-label="Report Mode"
        >
          {(['baseline', 'general', 'detailed', 'custom'] as ReportMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeReportMode(mode)}
              title={
                mode === 'baseline'
                  ? 'Standard work report structure & plain-English DB-team logic (v1 format)'
                  : undefined
              }
              className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition-all cursor-pointer ${selection.reportMode === mode
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
            >
              {mode === 'custom' ? (
                <span className="inline-flex items-center gap-1">
                  <SlidersHorizontal className="h-3 w-3" />
                  Custom
                </span>
              ) : (
                mode
              )}
            </button>
          ))}
        </div>

        {/* Center: Preview (Clickable) | Excel Mapping (8-Col) */}
        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${viewMode === 'preview'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Preview (Clickable)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('spec')}
            title="7-column on-screen mapping view; Export .xlsx downloads full 8-column Excel standard"
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${viewMode === 'spec'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Excel Mapping</span>
          </button>
        </div>

        {/* Right: Sync Scope (Baseline) + Extended Fields + Unmapped Status + Export .xlsx + Traps Drawer Trigger */}
        <div className="flex flex-wrap items-center gap-2">
          {isBaselineMode && onSyncScopeToBaseline && (
            <button
              type="button"
              onClick={() => {
                onSyncScopeToBaseline();
                setBaselineSyncedToast(true);
              }}
              title="Set API & Scope selection strictly to endpoints referenced by Baseline sheets"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                baselineSyncedToast
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-950'
              }`}
            >
              {baselineSyncedToast ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Scope Synced</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Sync Scope to Baseline</span>
                </>
              )}
            </button>
          )}
          {onToggleIncludeExtendedFields && (
            <button
              type="button"
              disabled={isBaselineMode}
              onClick={() => {
                if (!isBaselineMode) onToggleIncludeExtendedFields(!includeExtendedFields);
              }}
              title={
                isBaselineMode
                  ? 'Switch to Detailed or Custom to include extended fields'
                  : 'Include optional extended raw fields in Excel Mapping and .xlsx export'
              }
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isBaselineMode
                  ? 'border-slate-200 bg-slate-50 text-slate-400 opacity-60 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
                  : includeExtendedFields
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 cursor-pointer dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <span>+ Extended Fields{extendedFieldsCount > 0 ? ` (${extendedFieldsCount})` : ''}</span>
            </button>
          )}
          {totalUnmappedCount > 0 ? (
            <span className="rounded-md border border-red-200 bg-red-100 px-2 py-1 text-[11px] font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/70 dark:text-red-300">
              {totalUnmappedCount} Unmapped
            </span>
          ) : (
            <span
              title="100% of active on-device report fields are mapped cleanly"
              className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              0 Unmapped
            </span>
          )}
          <button
            type="button"
            onClick={() => setTrapsDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Traps ({view.traps.length})</span>
          </button>
          <button
            type="button"
            disabled={view.allResolvedHeaders.length === 0}
            onClick={() => void exportReportHeadersXlsx({ view, selection })}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Export .xlsx</span>
          </button>
        </div>
      </div>

      {/* Compact Single-Row Scrollable Sheet Strip */}
      <div className="wb-no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-slate-200/80 pb-1 dark:border-slate-800/80">
        {view.reportTabs.map((tab) => {
          const isCurrent = activeTab?.spec.reportName === tab.spec.reportName;
          return (
            <button
              key={tab.spec.reportName}
              type="button"
              onClick={() => {
                setDrillHighlight(null);
                onSelectSheet(tab.spec.reportName);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-t-md border-b-2 px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${isCurrent
                ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-indigo-300'
                : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                }`}
            >
              <span>{tab.spec.reportName}</span>
              <span className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                {tab.rows.length}
              </span>
              {tab.unmappedCount > 0 && (
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" title="Contains unmapped fields" />
              )}
            </button>
          );
        })}
        {disabledScopeTabs.map((tab) => (
          <div
            key={`disabled-${tab.spec.reportName}`}
            title="All backing endpoints for this sheet are currently unchecked in API & Scope"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-t-md border-b-2 border-transparent px-2.5 py-1.5 text-xs text-slate-400 opacity-75 dark:text-slate-500"
          >
            <span className="line-through">{tab.spec.reportName}</span>
            {onEnableSheetInScope && (
              <button
                type="button"
                onClick={() => {
                  onEnableSheetInScope(tab.spec.reportName);
                  onSelectSheet(tab.spec.reportName);
                }}
                className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 hover:bg-indigo-50 dark:bg-slate-800 dark:text-indigo-400 cursor-pointer"
              >
                Enable in Scope
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Main Workspace: Optional 240px Custom Sidebar + Unclipped Table Card */}
      <div className="flex flex-col lg:flex-row gap-4 items-start min-w-0">
        {selection.reportMode === 'custom' && (
          <aside
            className={`wb-card shrink-0 rounded-xl border border-slate-200/90 dark:border-slate-800/90 overflow-hidden transition-all ${sidebarOpen ? 'w-full lg:w-[244px]' : 'w-full lg:w-11'
              }`}
            aria-label="Custom Sheet and Column Picker"
          >
            {!sidebarOpen ? (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                title="Expand Custom Picker"
                className="flex w-full items-center justify-center py-3 text-slate-600 hover:bg-slate-50 dark:text-slate-300 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex flex-col max-h-[620px]">
                <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    Custom Sheets ({view.reportTabs.length}/{view.allReportTabs.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    title="Collapse Sidebar"
                    className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-2.5 border-b border-slate-100 dark:border-slate-800">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter columns..."
                      className="w-full rounded border border-slate-300 bg-slate-50 py-1 pl-7 pr-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {/* Sheets toggle list */}
                  <div className="p-2.5 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Toggle Sheets (Syncs APIs &amp; Scripts)
                    </div>
                    {view.allReportTabs.map((tab) => {
                      const enabled = customEnabledSheets.has(tab.spec.reportName);
                      const checkedCount = tab.allRowsForTab.filter((r) =>
                        customSelectedHeaderIds.has(r.id),
                      ).length;
                      return (
                        <div
                          key={tab.spec.reportName}
                          className="flex items-center justify-between gap-1 rounded px-1 py-0.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs"
                        >
                          <label className="flex items-center gap-1.5 min-w-0 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={() => onToggleCustomSheet(tab.spec.reportName)}
                              className="h-3.5 w-3.5 rounded text-indigo-600 cursor-pointer"
                            />
                            <span
                              className={`truncate ${enabled
                                ? 'font-medium text-slate-800 dark:text-slate-200'
                                : 'text-slate-400 line-through'
                                }`}
                            >
                              {tab.spec.reportName}
                            </span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              if (!enabled) onToggleCustomSheet(tab.spec.reportName);
                              onSelectSheet(tab.spec.reportName);
                            }}
                            className="shrink-0 font-mono text-[10px] text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                          >
                            {checkedCount}/{tab.allRowsForTab.length}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Active Sheet Columns toggle list */}
                  {customEditingTab && (
                    <div className="p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                          Columns: {customEditingTab.spec.reportName}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onSetCustomSheetColumns(editingTabIds, !allEditingChecked)
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer shrink-0"
                        >
                          {allEditingChecked ? (
                            <CheckSquare className="h-3 w-3" />
                          ) : (
                            <Square className="h-3 w-3" />
                          )}
                          <span>{allEditingChecked ? 'None' : 'All'}</span>
                        </button>
                      </div>
                      <div className="space-y-1">
                        {customSidebarFilteredRows.map((row) => (
                          <label
                            key={row.id}
                            className="flex items-center gap-1.5 rounded px-1 py-0.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-[11px] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={customSelectedHeaderIds.has(row.id)}
                              onChange={() => onToggleCustomHeader(row.id)}
                              className="h-3 w-3 rounded text-indigo-600 cursor-pointer"
                            />
                            <span className="truncate text-slate-700 dark:text-slate-300">
                              {row.columnName}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>
        )}

        {/* Main Table Workspace */}
        <div className="wb-card min-w-0 flex-1 w-full rounded-xl border border-slate-200/90 dark:border-slate-800/90 overflow-hidden">
          {activeTab ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {activeTab.spec.reportName}
                    </h2>
                    {activeTab.spec.reportName === 'Vulnerabilities' && (
                      <span className="inline-flex items-center gap-1 rounded bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:bg-purple-950/70 dark:text-purple-200">
                        <Database className="h-3 w-3" />
                        External Master DB
                      </span>
                    )}
                    {drillHighlight && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                        <span>
                          From {drillHighlight.fromSheet} ({drillHighlight.label})
                        </span>
                        <button
                          type="button"
                          onClick={() => setDrillHighlight(null)}
                          aria-label="Clear drill highlight"
                          className="hover:text-sky-950 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {activeTab.spec.description}
                  </p>
                </div>

                {viewMode === 'preview' ? (
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200 shrink-0">
                    SYNTHETIC PREVIEW
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      className="hidden xl:flex items-center gap-2.5 text-[10px] font-medium text-slate-500 dark:text-slate-400"
                      aria-label="Field Provenance Legend"
                    >
                      <span className="inline-flex items-center gap-1" title="Directly mapped from official vendor REST API / CLI output">
                        <span className="h-2 w-2 rounded-full bg-teal-500" />
                        <span>{METHOD_INFO[selection.method].provenanceShort}</span>
                      </span>
                      <span className="inline-flex items-center gap-1" title="Calculated or joined across official raw fields">
                        <span className="h-2 w-2 rounded-full bg-blue-500" />
                        <span>Derived</span>
                      </span>
                      <span className="inline-flex items-center gap-1" title="EOL/EOS/CVE lookups joined on Model + Version (not unmapped errors)">
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        <span>External Master DB</span>
                      </span>
                      <span className="inline-flex items-center gap-1" title="Shown when switching to an older OS/method where a field cannot be collected">
                        <span className="h-2 w-2 rounded-full bg-red-500" />
                        <span>Unmapped</span>
                      </span>
                    </div>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter field paths..."
                        className="w-44 rounded-md border border-slate-300 bg-slate-50 py-1 pl-8 pr-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                )}
              </div>

              {viewMode === 'preview' ? (
                <div className="w-full max-h-[68vh] overflow-auto">
                  {orderedPreviewCols.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      No columns selected for this sheet.
                    </div>
                  ) : (
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-xs text-[11px] uppercase tracking-wider text-slate-500 shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:bg-[#0d1424]/95 dark:text-slate-400 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]">
                        <tr>
                          {orderedPreviewCols.map((col, idx) => (
                            <th
                              key={col.id}
                              className={`px-3.5 py-2.5 whitespace-nowrap ${idx === 0
                                ? 'sticky left-0 z-30 border-r border-slate-200/90 bg-slate-50 dark:border-slate-800 dark:bg-[#0d1424]'
                                : ''
                                }`}
                            >
                              <div>{col.effectiveColumnName}</div>
                              <div className="font-mono text-[9px] font-normal text-slate-400">
                                {col.metricUnitType}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {activeTab.spec.previewRows.map((previewRow, rowIdx) => {
                          const highlighted = isPreviewRowHighlighted(previewRow);
                          return (
                            <tr
                              key={rowIdx}
                              className={
                                highlighted
                                  ? 'bg-sky-50/90 dark:bg-sky-950/40'
                                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                              }
                            >
                              {orderedPreviewCols.map((col, colIdx) => {
                                const rawVal =
                                  previewRow[col.effectiveColumnName] ??
                                  previewRow[col.columnName];
                                const hasValue =
                                  rawVal !== null && rawVal !== undefined && rawVal !== '';
                                const canDrill = Boolean(col.effectiveClickable) && hasValue;

                                const stickyClasses =
                                  colIdx === 0
                                    ? `sticky left-0 z-10 border-r border-slate-200/90 font-semibold dark:border-slate-800 ${highlighted
                                      ? 'bg-sky-50 dark:bg-sky-950'
                                      : 'bg-white dark:bg-[#111827]'
                                    }`
                                    : '';

                                return (
                                  <td
                                    key={col.id}
                                    className={`px-3.5 py-2.5 whitespace-nowrap ${stickyClasses} ${col.isUnmapped
                                      ? 'bg-red-50/80 text-red-700 dark:bg-red-950/30 dark:text-red-300'
                                      : 'text-slate-800 dark:text-slate-200'
                                      }`}
                                  >
                                    {col.isUnmapped ? (
                                      <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-red-800 dark:bg-red-900/60 dark:text-red-200">
                                        {!col.rawFieldPath && col.cliFieldPath
                                          ? 'UNMAPPED (Requires SSH CLI)'
                                          : 'UNMAPPED'}
                                      </span>
                                    ) : canDrill ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDrillDown(col.effectiveClickable, col, rawVal)
                                        }
                                        title={`Jump to ${col.effectiveClickable}`}
                                        className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/70 dark:text-sky-300 dark:hover:bg-sky-900/70 cursor-pointer"
                                      >
                                        <span>{String(rawVal)}</span>
                                        <ArrowUpRight className="h-3 w-3" />
                                      </button>
                                    ) : (
                                      formatPreviewValue(rawVal)
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              ) : (
                <div
                  ref={specScrollContainerRef}
                  className="w-full max-h-[68vh] overflow-auto"
                >
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead
                      ref={specTheadRef}
                      className="sticky top-0 z-20 bg-slate-50/95 backdrop-blur-xs text-[10px] uppercase tracking-wider text-slate-500 shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:bg-[#0d1424]/95 dark:text-slate-400 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]"
                    >
                      <tr>
                        <th className="sticky left-0 z-30 border-r border-slate-200/90 bg-slate-50 px-2.5 py-2.5 whitespace-nowrap dark:border-slate-800 dark:bg-[#0d1424]">
                          {isBaselineMode ? 'Main Column Name' : 'Section'}
                        </th>
                        <th className="px-2.5 py-2 whitespace-nowrap">Column Name</th>
                        <th className="px-2.5 py-2 whitespace-nowrap">
                          {isBaselineMode ? (isRestMethod ? 'Field in Raw JSON' : 'Field in Raw Log') : 'Raw Field Path'}
                        </th>
                        <th className="px-2.5 py-2 whitespace-nowrap">File Name</th>
                        {!isBaselineMode && <th className="px-2 py-2 whitespace-nowrap">Unit</th>}
                        <th className="px-2.5 py-2">{isBaselineMode ? 'Logics if any' : 'Logic'}</th>
                        {isBaselineMode && (
                          <th className="px-2.5 py-2 whitespace-nowrap">
                            {isRestMethod ? 'API Endpoint' : 'Command'}
                          </th>
                        )}
                        <th className="px-2.5 py-2 whitespace-nowrap">Clickable</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {displaySpecRows.map((row) => {
                        const checked =
                          selection.reportMode !== 'custom' ||
                          customSelectedHeaderIds.has(row.id);

                        const provenanceLabel = row.isUnmapped
                          ? `Unmapped — ${row.unmappedReason ?? 'Not exposed in selected version/method'}`
                          : row.isExternalDb
                            ? 'External Master DB — EOL/EOS/CVE lookup joined on Model + Version (not an unmapped error)'
                            : row.sourceType === 'derived'
                              ? 'Derived — Calculated or joined from official raw fields'
                              : METHOD_INFO[selection.method].isRestEndpoint
                                ? `${METHOD_INFO[selection.method].provenancePrefix} ${view.blueprint.brand} REST endpoint`
                                : METHOD_INFO[selection.method].provenancePrefix.endsWith('verified')
                                  ? `${METHOD_INFO[selection.method].provenancePrefix} ${view.blueprint.brand} output`
                                  : METHOD_INFO[selection.method].provenancePrefix;

                        const provenanceDotClass = row.isUnmapped
                          ? 'bg-red-500'
                          : row.isExternalDb
                            ? 'bg-amber-500'
                            : row.sourceType === 'derived'
                              ? 'bg-blue-500'
                              : 'bg-teal-500';

                        const isFlashed = flashedHeaderId === row.id;
                        return (
                          <tr
                            key={row.id}
                            ref={(el) => {
                              if (el) specRowRefs.current.set(row.id, el);
                              else specRowRefs.current.delete(row.id);
                            }}
                            className={`transition-colors duration-300 ${
                              isFlashed
                                ? 'bg-amber-100/90 ring-2 ring-inset ring-amber-400 dark:bg-amber-500/25 dark:ring-amber-400/70'
                                : row.isUnmapped
                                  ? 'bg-red-50/90 text-red-950 dark:bg-red-950/40 dark:text-red-100'
                                  : !checked
                                    ? 'opacity-45 hover:opacity-80'
                                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td
                              className={`sticky left-0 z-10 border-r border-slate-200/90 px-2.5 py-2 text-slate-600 whitespace-nowrap dark:border-slate-800 dark:text-slate-300 ${
                                isFlashed
                                  ? 'bg-amber-100 dark:bg-amber-950/80'
                                  : row.isUnmapped
                                    ? 'bg-red-50 dark:bg-red-950'
                                    : 'bg-white dark:bg-[#111827]'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                {selection.reportMode === 'custom' && (
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => onToggleCustomHeader(row.id)}
                                    aria-label={`Include ${row.columnName}`}
                                    className="h-3.5 w-3.5 rounded text-indigo-600 cursor-pointer"
                                  />
                                )}
                                <span>{row.effectiveMainColumnName}</span>
                              </div>
                            </td>
                            <td className="px-2.5 py-2 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <span>{row.effectiveColumnName}</span>
                                {row.isExtendedField && (
                                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                    Extended
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-2.5 py-2 font-mono whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5" title={provenanceLabel}>
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${provenanceDotClass}`}
                                  aria-label={provenanceLabel}
                                />
                                {row.isUnmapped ? (
                                  <span className="inline-block rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    {row.effectiveRawFieldPath}
                                  </span>
                                ) : (
                                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-indigo-700 dark:bg-slate-800 dark:text-indigo-300">
                                    {row.effectiveRawFieldPath}
                                  </code>
                                )}
                              </div>
                            </td>
                            <td className="px-2.5 py-2 whitespace-nowrap">
                              {row.isExternalDb ? (
                                <span
                                  title={provenanceLabel}
                                  className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200"
                                >
                                  <Database className="h-3 w-3" />
                                  External Master DB
                                </span>
                              ) : (
                                <span className="font-mono text-slate-700 dark:text-slate-300">
                                  {row.effectiveFileName}
                                </span>
                              )}
                            </td>
                            {!isBaselineMode && (
                              <td className="px-2 py-2 whitespace-nowrap">
                                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  {row.metricUnitType}
                                </span>
                              </td>
                            )}
                            <td className="px-2.5 py-2 text-slate-600 dark:text-slate-300 leading-snug max-w-[260px]">
                              {row.effectiveLogicsIfAny ? (
                                row.effectiveLogicsIfAny
                              ) : isBaselineMode ? (
                                <span className="text-[10px] italic text-slate-300 dark:text-slate-600">
                                  (blank)
                                </span>
                              ) : (
                                <span className="text-slate-300 dark:text-slate-600">—</span>
                              )}
                            </td>
                            {isBaselineMode && (
                              <td className="px-2.5 py-2 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {row.effectiveCommandOrEndpoint || ''}
                              </td>
                            )}
                            <td className="px-2.5 py-2 whitespace-nowrap">
                              {row.effectiveClickable ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectSheet(row.effectiveClickable)}
                                  className="inline-flex items-center gap-1 rounded bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300 cursor-pointer"
                                >
                                  <span>
                                    {isBaselineMode
                                      ? `Clickable to ${row.effectiveClickable}`
                                      : row.effectiveClickable}
                                  </span>
                                  <ArrowUpRight className="h-2.5 w-2.5" />
                                </button>
                              ) : (
                                <span className="text-slate-300 dark:text-slate-600">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500">
              All report sheets are unchecked in Custom mode. Enable at least one sheet in the sidebar.
            </div>
          )}
        </div>
      </div>

      {/* Slide-Over Drawer for the 6 Verified Pure Storage Mapping Traps */}
      {trapsDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
          onClick={() => setTrapsDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${view.traps.length} Verified ${view.blueprint.brand} Mapping Traps`}
        >
          <div
            className="wb-elevated flex h-full w-full max-w-md flex-col border-l border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#0f1624]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {view.traps.length} Verified {view.blueprint.brand} Mapping Traps
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrapsDrawerOpen(false)}
                aria-label="Close Traps Drawer"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {view.traps.map((trap) => (
                <div
                  key={trap.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      <span className="mr-1 font-mono text-amber-600 dark:text-amber-400">
                        #{trap.number}
                      </span>
                      {trap.title}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${trap.severity === 'critical'
                        ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                        : trap.severity === 'warning'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                        }`}
                    >
                      {trap.severity}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {trap.detail}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {trap.affectedFiles.map((f) => (
                      <span
                        key={f}
                        className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-700 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
