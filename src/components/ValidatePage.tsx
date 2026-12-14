import { Fragment, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileUp,
  FlaskConical,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import type { ResolvedBlueprintView, SelectionState } from '../types/blueprint';
import {
  buildInMemoryTestBundle,
  ingestDroppedFiles,
  type IngestedBundle,
} from '../utils/validation/bundleIngestor';
import {
  reconcileCaptureBundle,
  type ReconcileVerdict,
  type ReconciledItem,
  type ReconciliationResult,
} from '../utils/validation/captureReconciler';
import {
  buildLocalMirror,
  type LocalMirrorSheet,
} from '../utils/validation/localMirrorEngine';
import {
  autoMatchReportSheet,
  exportDiscrepancyAuditXlsx,
  parseImportedReportFile,
  parsePastedReportTable,
  runRawVsReportDiff,
  type DiscrepancyCategory,
  type ParsedReportWorkbook,
} from '../utils/validation/reportDiffEngine';
import { LocalValidateWorkbench } from './LocalValidateWorkbench';
import type { LocalRawFile } from '../utils/validation/preflightChecker';
import type { HeaderLintResult } from '../utils/validation/headerLinter';

interface ValidatePageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  activeScopeLabel: string;
  bundle: IngestedBundle | null;
  reconcileMode: 'active_scope' | 'full_catalog';
  onSetBundle: (bundle: IngestedBundle | null) => void;
  onChangeReconcileMode: (mode: 'active_scope' | 'full_catalog') => void;
  onViewRequirements: () => void;
  localFiles?: LocalRawFile[];
  onSetLocalFiles?: (files: LocalRawFile[]) => void;
  localLintResult?: HeaderLintResult | null;
  onSetLocalLintResult?: (result: HeaderLintResult | null) => void;
  localLintWbBuffer?: { name: string; buffer: ArrayBuffer } | null;
  onSetLocalLintWbBuffer?: (wb: { name: string; buffer: ArrayBuffer } | null) => void;
}

type ValidateSubMode = 'capture_health' | 'local_mirror' | 'report_diff';
type HealthFilter = 'all' | 'pass' | 'warn' | 'fail' | 'rbac';

const VERDICT_STYLE: Record<
  ReconcileVerdict,
  { label: string; cls: string; dot: string }
> = {
  pass: {
    label: 'PASS',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  pass_empty: {
    label: 'PASS — Valid Empty',
    cls: 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800/70 dark:bg-teal-950/60 dark:text-teal-300',
    dot: 'bg-teal-500',
  },
  warn_unsupported: {
    label: 'WARN — Unsupported',
    cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  fail_rbac: {
    label: 'FAIL — RBAC Blocker',
    cls: 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/60 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  fail_execution: {
    label: 'FAIL — Execution Error',
    cls: 'border-red-300 bg-red-50 text-red-800 dark:border-red-800/80 dark:bg-red-950/60 dark:text-red-300',
    dot: 'bg-red-500',
  },
  fail_not_attempted: {
    label: 'FAIL — Not Attempted',
    cls: 'border-red-300 bg-red-50 text-red-800 dark:border-red-800/80 dark:bg-red-950/60 dark:text-red-300',
    dot: 'bg-red-500',
  },
  fail_corrupted: {
    label: 'FAIL — Corrupted / Truncated',
    cls: 'border-red-300 bg-red-50 text-red-800 dark:border-red-800/80 dark:bg-red-950/60 dark:text-red-300',
    dot: 'bg-red-500',
  },
};

const DIFF_TYPE_BADGE: Record<DiscrepancyCategory, string> = {
  'Type A':
    'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  'Type B':
    'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  'Type C':
    'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  'Type D':
    'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
};

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

export function ValidatePage({
  view,
  selection,
  activeScopeLabel,
  bundle,
  reconcileMode,
  onSetBundle,
  onChangeReconcileMode,
  onViewRequirements,
  localFiles,
  onSetLocalFiles,
  localLintResult,
  onSetLocalLintResult,
  localLintWbBuffer,
  onSetLocalLintWbBuffer,
}: ValidatePageProps) {
  const [workbenchMode, setWorkbenchMode] = useState<'local' | 'blueprint'>('local');
  const [fallbackLocalFiles, setFallbackLocalFiles] = useState<LocalRawFile[]>([]);
  const [fallbackLintResult, setFallbackLintResult] = useState<HeaderLintResult | null>(null);
  const [fallbackLintWbBuffer, setFallbackLintWbBuffer] = useState<{
    name: string;
    buffer: ArrayBuffer;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const reportFileInputRef = useRef<HTMLInputElement | null>(null);

  const [subMode, setSubMode] = useState<ValidateSubMode>('capture_health');
  const [dragOver, setDragOver] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [healthFilter, setHealthFilter] = useState<HealthFilter>('all');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [showExtraFiles, setShowExtraFiles] = useState(false);

  // Mode 2 state
  const [activeMirrorTab, setActiveMirrorTab] = useState<string>(
    view.reportTabs[0]?.spec.reportName ?? '',
  );
  const [mirrorSearch, setMirrorSearch] = useState('');
  const [showByteUnits, setShowByteUnits] = useState(true);

  // Mode 3 state
  const [importedWorkbook, setImportedWorkbook] = useState<ParsedReportWorkbook | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [selectedBlueprintSheet, setSelectedBlueprintSheet] = useState<string>(
    view.reportTabs[0]?.spec.reportName ?? '',
  );
  const [selectedImportedSheet, setSelectedImportedSheet] = useState<string>('');
  const [joinKeyCol, setJoinKeyCol] = useState<string>('');
  const [normalizeWwnMac, setNormalizeWwnMac] = useState(true);
  const [shortHostname, setShortHostname] = useState(false);
  const [mismatchesOnly, setMismatchesOnly] = useState(true);
  const [diffError, setDiffError] = useState<string | null>(null);

  const reconciliation: ReconciliationResult | null = useMemo(() => {
    if (!bundle) return null;
    return reconcileCaptureBundle(bundle, view, reconcileMode);
  }, [bundle, view, reconcileMode]);

  const localMirror = useMemo(() => {
    if (!bundle || !reconciliation) return null;
    return buildLocalMirror(bundle, view, reconciliation);
  }, [bundle, view, reconciliation]);

  useEffect(() => {
    const firstSheet = view.reportTabs[0]?.spec.reportName ?? '';
    setActiveMirrorTab(firstSheet);
    setSelectedBlueprintSheet(firstSheet);
    setExpandedItemId(null);
    setIngestError(null);
    setDiffError(null);
    setImportedWorkbook(null);
  }, [view.blueprint.id, view.methodMeta.id, view.version.id]);

  const activeMirrorSheet: LocalMirrorSheet | null = useMemo(() => {
    if (!localMirror || localMirror.sheets.length === 0) return null;
    return (
      localMirror.sheets.find((s) => s.reportName === activeMirrorTab) ??
      localMirror.sheets[0]
    );
  }, [localMirror, activeMirrorTab]);

  const diffBlueprintMirrorSheet: LocalMirrorSheet | null = useMemo(() => {
    if (!localMirror || localMirror.sheets.length === 0) return null;
    return (
      localMirror.sheets.find((s) => s.reportName === selectedBlueprintSheet) ??
      localMirror.sheets[0]
    );
  }, [localMirror, selectedBlueprintSheet]);

  useEffect(() => {
    if (!diffBlueprintMirrorSheet) return;
    const bpTab = view.reportTabs.find(
      (t) => t.spec.reportName === diffBlueprintMirrorSheet.reportName,
    );
    const defaultJoin =
      bpTab?.spec.keyColumn ??
      diffBlueprintMirrorSheet.columns[0]?.effectiveColumnName ??
      '';
    setJoinKeyCol(defaultJoin);
    if (importedWorkbook) {
      setSelectedImportedSheet(
        autoMatchReportSheet(diffBlueprintMirrorSheet.reportName, importedWorkbook),
      );
    }
  }, [diffBlueprintMirrorSheet, view.reportTabs, importedWorkbook]);

  const activeImportedSheet = useMemo(() => {
    if (!importedWorkbook || importedWorkbook.sheets.length === 0) return null;
    return (
      importedWorkbook.sheets.find((s) => s.sheetName === selectedImportedSheet) ??
      importedWorkbook.sheets[0]
    );
  }, [importedWorkbook, selectedImportedSheet]);

  const diffResult = useMemo(() => {
    if (!diffBlueprintMirrorSheet || !activeImportedSheet) return null;
    return runRawVsReportDiff({
      mirrorSheet: diffBlueprintMirrorSheet,
      importedSheet: activeImportedSheet,
      joinKeyColumn: joinKeyCol,
      reconciliation,
      normalizeWwnMac,
      shortHostname,
    });
  }, [
    diffBlueprintMirrorSheet,
    activeImportedSheet,
    joinKeyCol,
    reconciliation,
    normalizeWwnMac,
    shortHostname,
  ]);

  const handleLoadFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files);
    if (arr.length === 0) return;
    setIngestError(null);
    try {
      const next = await ingestDroppedFiles(arr, view.blueprint.id);
      onSetBundle(next);
    } catch (err) {
      setIngestError(
        err instanceof Error ? err.message : 'Unable to parse dropped files.',
      );
    }
  };

  const handleDropBundle = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleLoadFiles(e.dataTransfer.files);
    }
  };

  const handleLoadSyntheticTest = () => {
    setIngestError(null);
    const testBundle = buildInMemoryTestBundle(view, selection, activeScopeLabel);
    onSetBundle(testBundle);
  };

  const handleLoadReportFile = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    setDiffError(null);
    try {
      const parsed = await parseImportedReportFile(f);
      setImportedWorkbook(parsed);
      if (diffBlueprintMirrorSheet) {
        setSelectedImportedSheet(
          autoMatchReportSheet(diffBlueprintMirrorSheet.reportName, parsed),
        );
      }
      setShowPasteBox(false);
    } catch (err) {
      setDiffError(
        err instanceof Error ? err.message : 'Failed to parse report workbook.',
      );
    }
  };

  const handleApplyPastedReport = () => {
    setDiffError(null);
    const parsed = parsePastedReportTable(pastedText);
    if ((parsed.sheets[0]?.headers.length ?? 0) === 0) {
      setDiffError('Paste a header row and at least one data row (TSV or CSV).');
      return;
    }
    setImportedWorkbook(parsed);
    setSelectedImportedSheet(parsed.sheets[0].sheetName);
  };

  const filteredHealthItems: ReconciledItem[] = useMemo(() => {
    if (!reconciliation) return [];
    return reconciliation.items.filter((it) => {
      if (healthFilter === 'all') return true;
      if (healthFilter === 'pass') {
        return it.verdict === 'pass' || it.verdict === 'pass_empty';
      }
      if (healthFilter === 'warn') return it.verdict === 'warn_unsupported';
      if (healthFilter === 'rbac') return it.verdict === 'fail_rbac';
      return (
        it.verdict === 'fail_rbac' ||
        it.verdict === 'fail_execution' ||
        it.verdict === 'fail_not_attempted' ||
        it.verdict === 'fail_corrupted'
      );
    });
  }, [reconciliation, healthFilter]);

  const filteredMirrorRows = useMemo(() => {
    if (!activeMirrorSheet) return [];
    const q = mirrorSearch.trim().toLowerCase();
    if (!q) return activeMirrorSheet.rows;
    return activeMirrorSheet.rows.filter(
      (r) =>
        r.joinKeyValue.toLowerCase().includes(q) ||
        Object.values(r.cells).some((c) =>
          c.displayValue.toLowerCase().includes(q),
        ),
    );
  }, [activeMirrorSheet, mirrorSearch]);

  const visibleDiffItems = useMemo(() => {
    if (!diffResult) return [];
    if (!mismatchesOnly) return diffResult.items;
    return diffResult.items.filter((i) => i.status !== 'match');
  }, [diffResult, mismatchesOnly]);

  const passTotal = reconciliation
    ? reconciliation.counts.pass + reconciliation.counts.pass_empty
    : 0;
  const warnTotal = reconciliation ? reconciliation.counts.warn_unsupported : 0;
  const failTotal = reconciliation
    ? reconciliation.counts.fail_rbac +
      reconciliation.counts.fail_execution +
      reconciliation.counts.fail_not_attempted +
      reconciliation.counts.fail_corrupted
    : 0;

  return (
    <div className="space-y-4">
      {/* Mode Switcher: Universal Local Workbench vs Blueprint Contract Mode */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center rounded-xl border border-slate-200/90 bg-slate-100/80 p-1 text-xs dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setWorkbenchMode('local')}
            className={`rounded-lg px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
              workbenchMode === 'local'
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-[#111827] dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Local Workbench (Preflight · Mirror · .xlsx Linter)
          </button>
          <button
            type="button"
            onClick={() => setWorkbenchMode('blueprint')}
            className={`rounded-lg px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
              workbenchMode === 'blueprint'
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-[#111827] dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Blueprint Contract Mode ({view.blueprint.brand})
          </button>
        </div>
      </div>

      {workbenchMode === 'local' ? (
        <LocalValidateWorkbench
          files={localFiles ?? fallbackLocalFiles}
          onSetFiles={onSetLocalFiles ?? setFallbackLocalFiles}
          lintResult={localLintResult !== undefined ? localLintResult : fallbackLintResult}
          onSetLintResult={onSetLocalLintResult ?? setFallbackLintResult}
          lintWorkbookBuffer={
            localLintWbBuffer !== undefined ? localLintWbBuffer : fallbackLintWbBuffer
          }
          onSetLintWorkbookBuffer={onSetLocalLintWbBuffer ?? setFallbackLintWbBuffer}
        />
      ) : (
        <>
      {/* 1. Slim Privacy & Context Banner */}
      <div className="wb-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 px-4 py-3 dark:border-slate-800/90">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% Local In-Browser Validator
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Files stay strictly in local browser memory — zero uploads
            </span>
          </div>
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {view.blueprint.brand} {view.blueprint.deviceFamily} • {view.version.shortLabel} •{' '}
            {view.methodMeta.shortLabel} • Active Scope{' '}
            <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
              {view.activePermissions.selectedCount}/{view.activePermissions.totalCount}
            </span>{' '}
            ({selection.reportMode.toUpperCase()})
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadSyntheticTest}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60 cursor-pointer"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Load Synthetic Test Bundle
          </button>

          {bundle && (
            <>
              <button
                type="button"
                onClick={() => onSetBundle(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Files
              </button>
              <button
                type="button"
                onClick={() =>
                  exportDiscrepancyAuditXlsx({
                    view,
                    selection,
                    bundle,
                    reconciliation,
                    mirror: localMirror,
                    diffResult,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export Audit .xlsx
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. Compact Drop Zone / Collapsible Intake Summary Bar */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".zip,.json,.csv,.txt,.log"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void handleLoadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {!bundle ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => void handleDropBundle(e)}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
            dragOver
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
              : 'border-slate-300/90 bg-white dark:border-slate-700/80 dark:bg-[#111827]/80'
          }`}
        >
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Upload className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Drop a collected <code className="font-mono">.zip</code> bundle or loose{' '}
            <code className="font-mono">.json / .csv / .txt / .log</code> files
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Auto-detects <code className="font-mono">collection_manifest.json</code> and{' '}
            <code className="font-mono">errors.log</code>, or click{' '}
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              Load Synthetic Test Bundle
            </span>{' '}
            above for a 1-click closed-loop audit.
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <FileUp className="h-3.5 w-3.5" />
            Browse Local Files
          </button>
          {ingestError && (
            <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {ingestError}
            </p>
          )}
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => void handleDropBundle(e)}
          className="wb-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 px-4 py-2.5 text-xs dark:border-slate-800/90"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {bundle.sourceLabel}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Manifest:{' '}
              {bundle.manifest ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Detected ({bundle.manifest.schemaVersion})
                </span>
              ) : (
                <span className="text-amber-700 dark:text-amber-400">Absent</span>
              )}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Error Log:{' '}
              {bundle.errorLogs.length > 0 ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Detected ({bundle.errorLogs.length})
                </span>
              ) : (
                <span className="text-slate-500">Absent</span>
              )}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Raw Files: {bundle.rawFiles.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> {passTotal} Pass
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <AlertTriangle className="h-3 w-3" /> {warnTotal} Warn
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
              <XCircle className="h-3 w-3" /> {failTotal} Fail
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="ml-1 rounded-md border border-slate-200 px-2 py-0.5 font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              Replace Files
            </button>
          </div>
        </div>
      )}

      {/* 3. 3-Mode Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Validation Modes"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
        >
          {(
            [
              { id: 'capture_health', label: '1. Capture Health' },
              { id: 'local_mirror', label: '2. Local Mirror & 4-Point Audit' },
              { id: 'report_diff', label: '3. Raw vs. Report Diff' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={subMode === m.id}
              onClick={() => setSubMode(m.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                subMode === m.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {!bundle || !reconciliation ? (
        <div className="wb-card rounded-xl border border-slate-200/90 px-5 py-10 text-center text-xs text-slate-500 dark:border-slate-800/90 dark:text-slate-400">
          Load a local capture bundle or click <strong className="text-slate-700 dark:text-slate-200">Load Synthetic Test Bundle</strong> to inspect 3-way capture health, run the 4-point Local Mirror audit, or diff against an exported Excel/CSV report.
        </div>
      ) : (
        <>
          {/* MODE 1: CAPTURE HEALTH */}
          {subMode === 'capture_health' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `All (${reconciliation.items.length})` },
                      { id: 'pass', label: `Pass (${passTotal})` },
                      { id: 'warn', label: `Warnings (${warnTotal})` },
                      { id: 'fail', label: `Failures (${failTotal})` },
                      {
                        id: 'rbac',
                        label: `RBAC Blockers (${reconciliation.counts.fail_rbac})`,
                      },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setHealthFilter(pill.id)}
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        healthFilter === pill.id
                          ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => onChangeReconcileMode('active_scope')}
                    className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                      reconcileMode === 'active_scope'
                        ? 'bg-slate-900 text-white dark:bg-indigo-600'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Active Scope Only
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeReconcileMode('full_catalog')}
                    className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                      reconcileMode === 'full_catalog'
                        ? 'bg-slate-900 text-white dark:bg-indigo-600'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Full Catalog ({view.allMethodDataCommands.length})
                  </button>
                </div>
              </div>

              <div className="wb-card max-h-[62vh] overflow-auto rounded-xl border border-slate-200/90 dark:border-slate-800/90">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:bg-[#0d1424]/95 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]">
                    <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      <th className="px-3 py-2.5">Status Verdict</th>
                      <th className="px-3 py-2.5">Output File</th>
                      <th className="px-3 py-2.5">Endpoint / Command</th>
                      <th className="px-3 py-2.5">Format Check</th>
                      <th className="px-3 py-2.5">Size / Rows</th>
                      <th className="px-3 py-2.5">Manifest / Error Evidence</th>
                      <th className="px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredHealthItems.map((item) => {
                      const vStyle = VERDICT_STYLE[item.verdict];
                      const isOpen = expandedItemId === item.id;
                      return (
                        <Fragment key={item.id}>
                          <tr
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${vStyle.cls}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${vStyle.dot}`} />
                                {vStyle.label}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                              <div>{item.outputFile}</div>
                              {item.matchLayer !== 'exact' && item.matchLayer !== 'none' && (
                                <span className="text-[10px] text-indigo-600 dark:text-indigo-400">
                                  matched via {item.matchLayer}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 max-w-[260px] truncate">
                              {item.endpointOrCommand}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <span
                                className={`text-[11px] font-medium ${
                                  item.formatCheck.valid
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-rose-700 dark:text-rose-400'
                                }`}
                              >
                                {item.formatCheck.format.toUpperCase()}{' '}
                                {item.formatCheck.valid ? 'OK' : 'Issue'}
                              </span>
                              {item.formatCheck.concealedPrivacyHashes && (
                                <div className="text-[10px] text-amber-700 dark:text-amber-400">
                                  Concealed UPN Hashes
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] whitespace-nowrap text-slate-600 dark:text-slate-300">
                              {formatBytes(item.matchedFile?.bytes ?? 0)}
                              {item.formatCheck.rowCount !== null
                                ? ` / ${item.formatCheck.rowCount} rows`
                                : ''}
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-slate-600 dark:text-slate-300 max-w-[300px]">
                              <div>{item.evidenceSummary}</div>
                              {item.verdict === 'fail_rbac' &&
                                item.requiredPermissions.length > 0 && (
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                    <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                                      Role ({item.permissionTier}):{' '}
                                      {item.requiredPermissions.join(', ')}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={onViewRequirements}
                                      className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                                    >
                                      View Setup in Requirements
                                      <ArrowRight className="h-3 w-3" />
                                    </button>
                                  </div>
                                )}
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedItemId(isOpen ? null : item.id)
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                {isOpen ? (
                                  <ChevronDown className="h-3 w-3" />
                                ) : (
                                  <ChevronRight className="h-3 w-3" />
                                )}
                                Inspect
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr
                              className="bg-slate-50/80 dark:bg-slate-950/60"
                            >
                              <td colSpan={7} className="px-4 py-3">
                                <div className="grid gap-3 md:grid-cols-2">
                                  <div>
                                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                      Raw Payload Preview (first 40 lines)
                                    </div>
                                    <pre className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                                      {item.matchedFile
                                        ? item.matchedFile.text
                                            .split(/\r\n|\r|\n/)
                                            .slice(0, 40)
                                            .join('\n')
                                        : '(File absent from bundle)'}
                                    </pre>
                                  </div>
                                  <div className="space-y-2">
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                      Manifest & Error Log Evidence
                                    </div>
                                    <div className="rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                                      <div>Discrepancy Class: {item.discrepancyClass}</div>
                                      <div>Permission Tier: {item.permissionTier}</div>
                                      {item.permissionNote && (
                                        <div className="mt-1 text-slate-500">
                                          Note: {item.permissionNote}
                                        </div>
                                      )}
                                      {item.errorLogSnippets.length > 0 && (
                                        <div className="mt-2 border-t border-slate-100 pt-2 text-rose-700 dark:border-slate-800 dark:text-rose-300">
                                          {item.errorLogSnippets.map((line, i) => (
                                            <div key={i}>{line}</div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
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
              </div>

              {reconciliation.extraFiles.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setShowExtraFiles((s) => !s)}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <span>
                      Extra / Unrecognized Files ({reconciliation.extraFiles.length})
                    </span>
                    {showExtraFiles ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                  {showExtraFiles && (
                    <div className="border-t border-slate-100 px-4 py-2.5 text-xs dark:border-slate-800">
                      <div className="flex flex-wrap gap-2">
                        {reconciliation.extraFiles.map((ef) => (
                          <span
                            key={ef.id}
                            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {ef.relativePath} ({formatBytes(ef.bytes)})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MODE 2: LOCAL MIRROR & 4-POINT AUDIT */}
          {subMode === 'local_mirror' && localMirror && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {localMirror.sheets.map((sh) => (
                    <button
                      key={sh.reportName}
                      type="button"
                      onClick={() => setActiveMirrorTab(sh.reportName)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        activeMirrorSheet?.reportName === sh.reportName
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {sh.reportName}{' '}
                      <span className="ml-1 font-mono text-[10px] opacity-75">
                        ({sh.rows.length})
                      </span>
                    </button>
                  ))}
                </div>
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  Mode: {selection.reportMode}
                </span>
              </div>

              {activeMirrorSheet && (
                <>
                  {/* 4-Point Targeted Architect Audit Strip */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="wb-card rounded-xl border border-slate-200/90 p-3 dark:border-slate-800/90">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        1. Rows & PK Integrity
                      </div>
                      <div className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                        {activeMirrorSheet.audit.rowAndKeyIntegrity.totalRows} rows •{' '}
                        {activeMirrorSheet.audit.rowAndKeyIntegrity.distinctPkCount} unique
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        PK: {activeMirrorSheet.audit.rowAndKeyIntegrity.pkColumn}
                        {activeMirrorSheet.audit.rowAndKeyIntegrity.duplicatePkCount > 0 && (
                          <span className="ml-1 font-semibold text-rose-600 dark:text-rose-400">
                            ({activeMirrorSheet.audit.rowAndKeyIntegrity.duplicatePkCount} dup)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="wb-card rounded-xl border border-slate-200/90 p-3 dark:border-slate-800/90">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        2. Min / Max Extremes
                      </div>
                      {activeMirrorSheet.audit.numericExtremes.length > 0 ? (
                        <div className="mt-1 space-y-0.5 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                          {activeMirrorSheet.audit.numericExtremes.slice(0, 2).map((ex) => (
                            <div key={ex.columnName} className="truncate">
                              <span className="font-sans font-medium">{ex.columnName}:</span>{' '}
                              {ex.min.toLocaleString()} – {ex.max.toLocaleString()}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="mt-1 text-xs text-slate-500">No numeric columns</div>
                      )}
                    </div>

                    <div className="wb-card rounded-xl border border-slate-200/90 p-3 dark:border-slate-800/90">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        3. Binary GiB vs Decimal GB
                      </div>
                      {activeMirrorSheet.audit.unitSpotCheck ? (
                        <div className="mt-1 text-[11px] text-slate-700 dark:text-slate-300">
                          <div className="truncate font-semibold">
                            {activeMirrorSheet.audit.unitSpotCheck.rowKey} (
                            {activeMirrorSheet.audit.unitSpotCheck.columnName})
                          </div>
                          <div className="font-mono">
                            {activeMirrorSheet.audit.unitSpotCheck.rawBytes.toLocaleString()} B →{' '}
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                              {activeMirrorSheet.audit.unitSpotCheck.gib.toFixed(2)} GiB
                            </span>{' '}
                            / {activeMirrorSheet.audit.unitSpotCheck.gb.toFixed(2)} GB
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 text-xs text-slate-500">
                          No Byte-unit capacity field on sheet
                        </div>
                      )}
                    </div>

                    <div className="wb-card rounded-xl border border-slate-200/90 p-3 dark:border-slate-800/90">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        4. Completeness %
                      </div>
                      <div className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                        {activeMirrorSheet.audit.completeness.overallPct}%{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({activeMirrorSheet.audit.completeness.populatedCells}/
                          {activeMirrorSheet.audit.completeness.totalCells} cells)
                        </span>
                      </div>
                      {activeMirrorSheet.audit.completeness.fullyNullColumns.length > 0 && (
                        <div className="mt-0.5 truncate text-[11px] text-amber-700 dark:text-amber-400">
                          100% null:{' '}
                          {activeMirrorSheet.audit.completeness.fullyNullColumns.join(', ')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Math Invariant & Trap Alerts */}
                  {(activeMirrorSheet.mathInvariants.length > 0 ||
                    activeMirrorSheet.relatedTraps.length > 0) && (
                    <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                      {activeMirrorSheet.mathInvariants.map((m, idx) => (
                        <div key={`math-${idx}`} className="flex items-start gap-1.5">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{m.message}</span>
                        </div>
                      ))}
                      {activeMirrorSheet.relatedTraps.slice(0, 3).map((t) => (
                        <div key={`trap-${t.number}`} className="flex items-start gap-1.5">
                          <FileCheck2 className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-80" />
                          <span>
                            <strong>Trap #{t.number} ({t.title}):</strong> {t.detail}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeMirrorSheet.mode === 'cli_text_preview' ? (
                    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        CLI Text Preview (Raw Inspection Mode)
                      </div>
                      {activeMirrorSheet.cliPreviewFiles.map((cf) => (
                        <div key={cf.fileName}>
                          <div className="mb-1 font-mono text-[11px] text-slate-500">
                            {cf.fileName} ({cf.totalLines} lines)
                          </div>
                          <pre className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                            {cf.previewText}
                          </pre>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="relative w-full max-w-xs">
                          <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="text"
                            value={mirrorSearch}
                            onChange={(e) => setMirrorSearch(e.target.value)}
                            placeholder="Filter extracted rows..."
                            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showByteUnits}
                            onChange={(e) => setShowByteUnits(e.target.checked)}
                            className="rounded border-slate-300 text-indigo-600"
                          />
                          Show Raw Bytes vs GiB / GB
                        </label>
                      </div>

                      <div className="wb-card max-h-[460px] overflow-auto rounded-xl border border-slate-200/90 dark:border-slate-800/90">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:bg-[#0d1424]/95 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]">
                            <tr className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                              <th className="px-3 py-2">#</th>
                              {activeMirrorSheet.columns.map((col) => (
                                <th key={col.id} className="px-3 py-2 whitespace-nowrap">
                                  {col.effectiveColumnName || col.columnName}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {filteredMirrorRows.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={activeMirrorSheet.columns.length + 1}
                                  className="px-4 py-6 text-center text-slate-500"
                                >
                                  No extracted rows match this sheet in the loaded bundle.
                                </td>
                              </tr>
                            ) : (
                              filteredMirrorRows.map((row) => (
                                <tr
                                  key={row.rowIndex}
                                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                >
                                  <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                                    {row.rowIndex + 1}
                                  </td>
                                  {activeMirrorSheet.columns.map((col) => {
                                    const cell = row.cells[col.id];
                                    return (
                                      <td
                                        key={col.id}
                                        className="px-3 py-2 font-mono text-[11px] text-slate-800 dark:text-slate-200"
                                      >
                                        <span
                                          className={
                                            cell?.state === 'missing_key'
                                              ? 'text-amber-600 dark:text-amber-400'
                                              : cell?.state === 'explicit_null'
                                                ? 'italic text-slate-400'
                                                : ''
                                          }
                                        >
                                          {cell?.displayValue ?? '—'}
                                        </span>
                                        {showByteUnits &&
                                          cell?.gibValue !== undefined &&
                                          cell?.gbValue !== undefined && (
                                            <div className="text-[10px] text-indigo-600 dark:text-indigo-400">
                                              {cell.gibValue.toFixed(2)} GiB /{' '}
                                              {cell.gbValue.toFixed(2)} GB
                                            </div>
                                          )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* MODE 3: RAW VS REPORT DIFF */}
          {subMode === 'report_diff' && localMirror && (
            <div className="space-y-3">
              <input
                ref={reportFileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  void handleLoadReportFile(e.target.files);
                  e.target.value = '';
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs">
                  <div className="font-semibold text-slate-800 dark:text-slate-100">
                    Compare Extracted Raw Logs vs. Final Report Workbook (.xlsx / .csv / Paste)
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    {importedWorkbook
                      ? `Loaded: ${importedWorkbook.sourceName} (${importedWorkbook.sheets.length} sheet${importedWorkbook.sheets.length === 1 ? '' : 's'})`
                      : 'Upload your exported .xlsx/.csv report or paste tab/comma-separated rows for locked portal checks.'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => reportFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Upload .xlsx / .csv
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasteBox((s) => !s)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
                  >
                    {showPasteBox ? 'Hide Paste Table' : 'Paste Table / OCR Text'}
                  </button>
                </div>
              </div>

              {showPasteBox && (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <textarea
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    rows={5}
                    placeholder="Paste CSV or Tab-separated report headers + rows here..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">
                      Supports comma-separated CSV or Excel tab-separated pastes directly in memory.
                    </span>
                    <button
                      type="button"
                      onClick={handleApplyPastedReport}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                    >
                      Run Diff
                    </button>
                  </div>
                </div>
              )}

              {diffError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                  {diffError}
                </div>
              )}

              {diffResult && (
                <>
                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                    <label className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600 dark:text-slate-400">
                        Blueprint Sheet:
                      </span>
                      <select
                        value={diffBlueprintMirrorSheet?.reportName ?? ''}
                        onChange={(e) => setSelectedBlueprintSheet(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {localMirror.sheets.map((s) => (
                          <option key={s.reportName} value={s.reportName}>
                            {s.reportName}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600 dark:text-slate-400">
                        Report Sheet:
                      </span>
                      <select
                        value={activeImportedSheet?.sheetName ?? ''}
                        onChange={(e) => setSelectedImportedSheet(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {importedWorkbook?.sheets.map((s) => (
                          <option key={s.sheetName} value={s.sheetName}>
                            {s.sheetName}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600 dark:text-slate-400">
                        Join Key:
                      </span>
                      <select
                        value={joinKeyCol}
                        onChange={(e) => setJoinKeyCol(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {(diffBlueprintMirrorSheet?.columns ?? []).map((c) => {
                          const label = c.effectiveColumnName || c.columnName;
                          return (
                            <option key={c.id} value={label}>
                              {label}
                            </option>
                          );
                        })}
                      </select>
                    </label>

                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={normalizeWwnMac}
                        onChange={(e) => setNormalizeWwnMac(e.target.checked)}
                      />
                      Normalize WWN/MAC
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={shortHostname}
                        onChange={(e) => setShortHostname(e.target.checked)}
                      />
                      Match Short Hostname
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mismatchesOnly}
                        onChange={(e) => setMismatchesOnly(e.target.checked)}
                      />
                      Mismatches Only
                    </label>
                  </div>

                  {/* Discrepancy Type A/B/C/D Summary */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Matches: {diffResult.counts.matches}
                    </span>
                    <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      Type A (Not Collected): {diffResult.counts.typeA}
                    </span>
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                      Type B (Missing in Raw): {diffResult.counts.typeB}
                    </span>
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      Type C (Missing in Report): {diffResult.counts.typeC}
                    </span>
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                      Type D (Value Mismatch): {diffResult.counts.typeD}
                    </span>
                  </div>

                  <div className="wb-card max-h-[58vh] overflow-auto rounded-xl border border-slate-200/90 dark:border-slate-800/90">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:bg-[#0d1424]/95 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]">
                        <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          <th className="px-3 py-2.5">Join Key</th>
                          <th className="px-3 py-2.5">Column</th>
                          <th className="px-3 py-2.5">Raw Value</th>
                          <th className="px-3 py-2.5">Report Value</th>
                          <th className="px-3 py-2.5">Discrepancy Type</th>
                          <th className="px-3 py-2.5">Automated Root-Cause Hint</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {visibleDiffItems.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-4 py-6 text-center text-slate-500"
                            >
                              {mismatchesOnly
                                ? 'Zero discrepancies detected between Raw capture and imported Report!'
                                : 'No comparable rows found.'}
                            </td>
                          </tr>
                        ) : (
                          visibleDiffItems.map((row) => (
                            <tr
                              key={row.id}
                              className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                            >
                              <td className="px-3 py-2 font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                                {row.joinKey}
                              </td>
                              <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                                {row.columnName}
                              </td>
                              <td className="px-3 py-2 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                                {row.rawValue}
                              </td>
                              <td className="px-3 py-2 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                                {row.reportValue}
                              </td>
                              <td className="px-3 py-2 whitespace-nowrap">
                                {row.status === 'match' ? (
                                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    Match
                                  </span>
                                ) : (
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${DIFF_TYPE_BADGE[row.status]}`}
                                  >
                                    {row.status}
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300">
                                {row.rootCauseHint}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
        </>
      )}
    </div>
  );
}
