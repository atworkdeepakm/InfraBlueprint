import { Fragment, useMemo, useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Search,
  ShieldCheck,
  Table2,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { downloadTextFile } from '../utils/exporters';
import {
  buildPreflightCsv,
  computePreflightSummary,
  ingestLocalFilesInRam,
  type LocalRawFile,
  type PreflightSeverity,
} from '../utils/validation/preflightChecker';
import {
  UNIT_CONVERSION_META,
  buildMirrorSummaryMarkdown,
  buildUniversalMirrorFromFile,
  computeNumericStats,
  formatValueWithUnit,
  type UnitConversionMode,
} from '../utils/validation/localMirror';
import {
  buildHeaderLintCsv,
  lintHeaderWorkbook,
  type HeaderLintResult,
  type LintSeverity,
} from '../utils/validation/headerLinter';

export interface LocalValidateWorkbenchProps {
  files: LocalRawFile[];
  onSetFiles: (files: LocalRawFile[]) => void;
  lintResult: HeaderLintResult | null;
  onSetLintResult: (result: HeaderLintResult | null) => void;
  lintWorkbookBuffer: { name: string; buffer: ArrayBuffer } | null;
  onSetLintWorkbookBuffer: (
    wb: { name: string; buffer: ArrayBuffer } | null,
  ) => void;
  backLabel?: string;
  onBack?: () => void;
}

type WorkbenchSubTab = 'preflight' | 'mirror' | 'linter';
type PreflightFilter = 'all' | PreflightSeverity;
type LintFilter = 'all' | LintSeverity | 'missing_path';

const UNIT_MODES: UnitConversionMode[] = ['raw', 'gib', 'mib', 'gb', 'mb'];

export function LocalValidateWorkbench({
  files,
  onSetFiles,
  lintResult,
  onSetLintResult,
  lintWorkbookBuffer,
  onSetLintWorkbookBuffer,
  backLabel,
  onBack,
}: LocalValidateWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchSubTab>('preflight');
  const [draggingRaw, setDraggingRaw] = useState(false);
  const [busyIngest, setBusyIngest] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [clearedToast, setClearedToast] = useState(false);

  // Sub-Tab A: Capture Preflight state
  const [preflightFilter, setPreflightFilter] = useState<PreflightFilter>('all');
  const [preflightSearch, setPreflightSearch] = useState('');
  const [expandedFileId, setExpandedFileId] = useState<string | null>(null);

  // Sub-Tab B: Local Mirror state
  const [selectedMirrorFileId, setSelectedMirrorFileId] = useState<string>('');
  const [mirrorColSearch, setMirrorColSearch] = useState('');
  const [mirrorRowSearch, setMirrorRowSearch] = useState('');
  const [selectedNumericCol, setSelectedNumericCol] = useState<string>('');
  const [unitMode, setUnitMode] = useState<UnitConversionMode>('raw');
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Sub-Tab C: Header .xlsx Linter state
  const [draggingXlsx, setDraggingXlsx] = useState(false);
  const [lintFilter, setLintFilter] = useState<LintFilter>('all');
  const [lintSearch, setLintSearch] = useState('');
  const [lintError, setLintError] = useState<string | null>(null);

  const filesInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const xlsxInputRef = useRef<HTMLInputElement | null>(null);

  const summary = useMemo(() => computePreflightSummary(files), [files]);

  const jsonFilesLoadedCount = useMemo(
    () => files.filter((f) => f.ext === 'json' && f.status !== 'fail').length,
    [files],
  );

  const handleIngestRaw = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    setBusyIngest(true);
    setIngestError(null);
    try {
      const incoming = await ingestLocalFilesInRam(fileList);
      if (incoming.length === 0) {
        setIngestError('No supported .json, .csv, .txt, .xml, or .log files found.');
        return;
      }
      // Merge by relativePath (replacing duplicates if re-dropped)
      const byPath = new Map<string, LocalRawFile>();
      for (const existing of files) byPath.set(existing.relativePath, existing);
      for (const next of incoming) byPath.set(next.relativePath, next);
      const merged = Array.from(byPath.values());
      onSetFiles(merged);

      // Re-run active header linter automatically against updated raw JSON files
      if (lintWorkbookBuffer) {
        onSetLintResult(
          lintHeaderWorkbook(
            lintWorkbookBuffer.buffer,
            lintWorkbookBuffer.name,
            merged,
          ),
        );
      }
    } catch (err) {
      setIngestError(
        `Failed to parse dropped files: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setBusyIngest(false);
    }
  };

  const handleIngestXlsx = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = Array.from(fileList)[0];
    if (!file) return;
    setLintError(null);
    try {
      const buffer = await file.arrayBuffer();
      const result = lintHeaderWorkbook(buffer, file.name, files);
      onSetLintWorkbookBuffer({ name: file.name, buffer });
      onSetLintResult(result);
    } catch (err) {
      setLintError(
        `Failed to read Excel workbook: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleClearSession = () => {
    onSetFiles([]);
    onSetLintResult(null);
    onSetLintWorkbookBuffer(null);
    setExpandedFileId(null);
    setSelectedMirrorFileId('');
    setSelectedNumericCol('');
    setPreflightSearch('');
    setMirrorColSearch('');
    setMirrorRowSearch('');
    setLintSearch('');
    setIngestError(null);
    setLintError(null);
    setClearedToast(true);
    window.setTimeout(() => setClearedToast(false), 2000);
  };

  // Filtered preflight rows
  const filteredPreflightFiles = useMemo(() => {
    const q = preflightSearch.trim().toLowerCase();
    return files.filter((f) => {
      if (preflightFilter !== 'all' && f.status !== preflightFilter) return false;
      if (!q) return true;
      return (
        f.baseName.toLowerCase().includes(q) ||
        f.relativePath.toLowerCase().includes(q) ||
        f.issues.some((i) => i.message.toLowerCase().includes(q) || i.rule.toLowerCase().includes(q))
      );
    });
  }, [files, preflightFilter, preflightSearch]);

  // Sub-Tab B: Mirrorable files (.json & .csv)
  const mirrorableFiles = useMemo(
    () => files.filter((f) => (f.ext === 'json' || f.ext === 'csv') && f.bytes > 0),
    [files],
  );

  const activeMirrorFile = useMemo(() => {
    if (mirrorableFiles.length === 0) return null;
    return (
      mirrorableFiles.find((f) => f.id === selectedMirrorFileId) ??
      mirrorableFiles[0]
    );
  }, [mirrorableFiles, selectedMirrorFileId]);

  const mirrorTable = useMemo(() => {
    if (!activeMirrorFile) return null;
    return buildUniversalMirrorFromFile(activeMirrorFile);
  }, [activeMirrorFile]);

  const effectiveNumericCol = useMemo(() => {
    if (!mirrorTable || mirrorTable.numericColumns.length === 0) return '';
    if (mirrorTable.numericColumns.includes(selectedNumericCol)) {
      return selectedNumericCol;
    }
    return mirrorTable.numericColumns[0];
  }, [mirrorTable, selectedNumericCol]);

  const numericStats = useMemo(() => {
    if (!mirrorTable || !effectiveNumericCol) return null;
    return computeNumericStats(mirrorTable.rows, effectiveNumericCol);
  }, [mirrorTable, effectiveNumericCol]);

  const numericColSet = useMemo(
    () => new Set(mirrorTable?.numericColumns ?? []),
    [mirrorTable],
  );

  const visibleMirrorColumns = useMemo(() => {
    if (!mirrorTable) return [];
    const q = mirrorColSearch.trim().toLowerCase();
    if (!q) return mirrorTable.columns;
    return mirrorTable.columns.filter((c) => c.toLowerCase().includes(q));
  }, [mirrorTable, mirrorColSearch]);

  const visibleMirrorRows = useMemo(() => {
    if (!mirrorTable) return [];
    const q = mirrorRowSearch.trim().toLowerCase();
    const base = !q
      ? mirrorTable.rows
      : mirrorTable.rows.filter((row) =>
          visibleMirrorColumns.some((c) =>
            String(row[c] ?? '').toLowerCase().includes(q),
          ),
        );
    return base.slice(0, 200);
  }, [mirrorTable, mirrorRowSearch, visibleMirrorColumns]);

  const handleCopyMirrorMarkdown = async () => {
    if (!mirrorTable) return;
    const md = buildMirrorSummaryMarkdown(mirrorTable, effectiveNumericCol, unitMode);
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = md;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 1800);
  };

  // Sub-Tab C: Filtered lint issues
  const filteredLintIssues = useMemo(() => {
    if (!lintResult) return [];
    const q = lintSearch.trim().toLowerCase();
    return lintResult.issues.filter((iss) => {
      if (lintFilter === 'missing_path' && iss.rule !== 'Missing Raw JSON Path') return false;
      if (lintFilter !== 'all' && lintFilter !== 'missing_path' && iss.severity !== lintFilter) {
        return false;
      }
      if (!q) return true;
      return (
        iss.sheet.toLowerCase().includes(q) ||
        iss.column.toLowerCase().includes(q) ||
        iss.rule.toLowerCase().includes(q) ||
        iss.details.toLowerCase().includes(q) ||
        (iss.suggestion ?? '').toLowerCase().includes(q)
      );
    });
  }, [lintResult, lintFilter, lintSearch]);

  const onRawDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingRaw(false);
    void handleIngestRaw(e.dataTransfer.files);
  };

  const onXlsxDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingXlsx(false);
    void handleIngestXlsx(e.dataTransfer.files);
  };

  const hasSessionData = files.length > 0 || lintResult !== null;

  return (
    <div className="space-y-4" data-page="local-validate-workbench">
      {/* Top Privacy & Clear Session Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel ?? 'Back'}</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/70">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>100% Local Browser Memory — Zero Uploads</span>
          </span>
          {clearedToast && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Check className="h-3 w-3" />
              Session RAM wiped
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleClearSession}
          disabled={!hasSessionData}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            hasSessionData
              ? 'border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950 cursor-pointer'
              : 'border border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
          }`}
          title="Wipe all dropped client raw files and Excel workbooks from browser RAM"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear Session</span>
        </button>
      </div>

      {/* Shared Dropzone for Raw Logs / Folder / ZIP (compact once loaded) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDraggingRaw(true);
        }}
        onDragLeave={() => setDraggingRaw(false)}
        onDrop={onRawDrop}
        className={`rounded-xl border-2 border-dashed transition-colors ${
          draggingRaw
            ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/35'
            : 'border-slate-300/90 bg-white dark:border-slate-700/80 dark:bg-[#0f1626]'
        } ${files.length > 0 ? 'px-4 py-3' : 'px-6 py-7'}`}
      >
        <input
          ref={filesInputRef}
          type="file"
          multiple
          accept=".json,.csv,.txt,.xml,.log,.zip"
          className="hidden"
          onChange={(e) => {
            void handleIngestRaw(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          // @ts-expect-error webkitdirectory is supported in Chromium/Edge/Safari/Firefox for local folder pickers
          webkitdirectory=""
          className="hidden"
          onChange={(e) => {
            void handleIngestRaw(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={zipInputRef}
          type="file"
          accept=".zip"
          className="hidden"
          onChange={(e) => {
            void handleIngestRaw(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <Upload className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {busyIngest
                  ? 'Parsing files in local browser RAM...'
                  : files.length > 0
                    ? `${files.length} local file${files.length === 1 ? '' : 's'} loaded (${summary.totalKb} KB · ${summary.totalRecords.toLocaleString()} records) — drop more to append`
                    : 'Drop raw .zip archive, local folder, or .json / .csv / .txt / .xml files here'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Shared across Capture Preflight, Local Mirror, and Header .xlsx Linter. Never uploaded or saved to disk.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => filesInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-indigo-500" />
              <span>Select Files</span>
            </button>
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <FolderOpen className="h-3.5 w-3.5 text-amber-500" />
              <span>Select Folder</span>
            </button>
            <button
              type="button"
              onClick={() => zipInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>Upload .zip</span>
            </button>
          </div>
        </div>

        {ingestError && (
          <div className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            {ingestError}
          </div>
        )}
      </div>

      {/* 3 Focused Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Local Validate Sub-Tools"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900/90"
      >
        {(
          [
            {
              id: 'preflight',
              label: '1. Capture Preflight',
              badge: files.length > 0 ? `${summary.pass}/${summary.totalFiles}` : undefined,
            },
            {
              id: 'mirror',
              label: '2. Local Mirror',
              badge: mirrorableFiles.length > 0 ? `${mirrorableFiles.length} files` : undefined,
            },
            {
              id: 'linter',
              label: '3. Header .xlsx Linter',
              badge: lintResult
                ? `${lintResult.errorCount} err · ${lintResult.warningCount} warn`
                : undefined,
            },
          ] as Array<{ id: WorkbenchSubTab; label: string; badge?: string }>
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80 dark:bg-[#111827] dark:text-indigo-300 dark:ring-slate-700'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="rounded-full bg-slate-100 px-1.5 py-0.2 font-mono text-[10px] tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================= SUB-TAB A: CAPTURE PREFLIGHT ================= */}
      {activeTab === 'preflight' && (
        <div className="space-y-4">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 dark:border-slate-800 dark:bg-[#111827]">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Total Files
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {summary.totalFiles}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/20">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Pass
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                {summary.pass}
              </div>
            </div>
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 px-3.5 py-3 dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Warn
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-800 dark:text-amber-300">
                {summary.warn}
              </div>
            </div>
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 px-3.5 py-3 dark:border-rose-900/60 dark:bg-rose-950/20">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Fail
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-rose-700 dark:text-rose-300">
                {summary.fail}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 dark:border-slate-800 dark:bg-[#111827]">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Total Records
              </div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {summary.totalRecords.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Filter Toolbar + Export CSV */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'pass', 'warn', 'fail'] as PreflightFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPreflightFilter(f)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                    preflightFilter === f
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                  }`}
                >
                  {f}
                </button>
              ))}
              <div className="relative ml-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={preflightSearch}
                  onChange={(e) => setPreflightSearch(e.target.value)}
                  placeholder="Filter files or errors..."
                  className="w-52 rounded-lg border border-slate-200 bg-white py-1 pl-8 pr-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={files.length === 0}
              onClick={() =>
                downloadTextFile(
                  'infrablueprint_preflight_report.csv',
                  buildPreflightCsv(files),
                  'text/csv;charset=utf-8',
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-indigo-500" />
              <span>Export Preflight CSV</span>
            </button>
          </div>

          {/* Preflight Health Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827]">
            {filteredPreflightFiles.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                {files.length === 0
                  ? 'Drop raw capture files, a folder, or a .zip archive above to run deterministic preflight checks.'
                  : 'No files match the current filter.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[10px] uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-400">
                    <tr>
                      <th className="w-8 px-2.5 py-2.5" />
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">File Name</th>
                      <th className="px-3 py-2.5">Format</th>
                      <th className="px-3 py-2.5 text-right">Size (KB)</th>
                      <th className="px-3 py-2.5 text-right">Records</th>
                      <th className="px-3 py-2.5">Preflight Findings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredPreflightFiles.map((file) => {
                      const isExpanded = expandedFileId === file.id;
                      const canExpand = Boolean(file.errorSnippet || file.issues.length > 0);
                      return (
                        <Fragment key={file.id}>
                          <tr
                            onClick={() =>
                              canExpand &&
                              setExpandedFileId(isExpanded ? null : file.id)
                            }
                            className={`${
                              canExpand ? 'cursor-pointer' : ''
                            } hover:bg-slate-50/80 dark:hover:bg-slate-800/40`}
                          >
                            <td className="px-2.5 py-2.5 text-slate-400">
                              {canExpand &&
                                (isExpanded ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                ))}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {file.status === 'pass' ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/70">
                                  <CheckCircle2 className="h-3 w-3" />
                                  PASS
                                </span>
                              ) : file.status === 'warn' ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70">
                                  <AlertTriangle className="h-3 w-3" />
                                  WARN
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/70">
                                  <XCircle className="h-3 w-3" />
                                  FAIL
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                {file.baseName}
                              </div>
                              {file.relativePath !== file.baseName && (
                                <div className="font-mono text-[10px] text-slate-400">
                                  {file.relativePath}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-mono uppercase text-[10px] text-slate-500">
                              {file.ext}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {file.sizeKb.toFixed(2)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {file.recordLabel}
                            </td>
                            <td className="px-3 py-2.5 text-[11px]">
                              {file.issues.length === 0 ? (
                                <span className="text-emerald-700 dark:text-emerald-400">
                                  Healthy — valid syntax &amp; non-empty
                                </span>
                              ) : (
                                <div className="space-y-0.5">
                                  {file.issues.map((iss, idx) => (
                                    <div
                                      key={idx}
                                      className={
                                        iss.severity === 'fail'
                                          ? 'font-medium text-rose-700 dark:text-rose-300'
                                          : 'font-medium text-amber-800 dark:text-amber-300'
                                      }
                                    >
                                      <strong>{iss.rule}:</strong> {iss.message}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                          {isExpanded && file.errorSnippet && (
                            <tr className="bg-slate-50/90 dark:bg-[#0b101d]">
                              <td colSpan={7} className="px-6 py-3">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                                  Matched Error / Truncation Snippet
                                </div>
                                <pre className="max-h-40 overflow-auto rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] text-rose-800 dark:border-slate-800 dark:bg-slate-950 dark:text-rose-200">
                                  {file.errorSnippet}
                                </pre>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= SUB-TAB B: LOCAL MIRROR ================= */}
      {activeTab === 'mirror' && (
        <div className="space-y-4">
          {mirrorableFiles.length === 0 ? (
            <div className="rounded-xl border border-slate-200/90 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-400">
              Drop at least one `.json` or `.csv` file above to inspect it in Local Mirror mode.
            </div>
          ) : (
            <>
              {/* File Selector + Copy Summary Markdown */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Table2 className="h-4 w-4 text-indigo-500" />
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Inspect File:
                  </label>
                  <select
                    value={activeMirrorFile?.id ?? ''}
                    onChange={(e) => setSelectedMirrorFileId(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {mirrorableFiles.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.baseName} ({f.recordLabel})
                      </option>
                    ))}
                  </select>
                  {mirrorTable && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      root: {mirrorTable.detectedArrayRoot}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCopyMirrorMarkdown}
                  disabled={!mirrorTable || Boolean(mirrorTable.parseError)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
                >
                  {copiedSummary ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedSummary ? 'Copied Markdown' : 'Copy Summary Markdown'}</span>
                </button>
              </div>

              {mirrorTable?.parseError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                  {mirrorTable.parseError}
                </div>
              ) : mirrorTable ? (
                <>
                  {/* 4-Point Audit Strip */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                    {/* 1. Row Count */}
                    <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827]">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        1. Row Count
                      </div>
                      <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                        {mirrorTable.rowCount.toLocaleString()}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {mirrorTable.columns.length} flattened columns
                      </div>
                    </div>

                    {/* 2. Null / Blank Alerts */}
                    <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827]">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        2. Null / Blank Alerts (0 ≠ null)
                      </div>
                      <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                        {mirrorTable.nullAlertColumns.length} cols
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {mirrorTable.nullAlertColumns.length === 0
                          ? 'Zero null/blank cells detected'
                          : mirrorTable.nullAlertColumns
                              .slice(0, 3)
                              .map((c) => `${c.column} (${c.nullOrBlankCount})`)
                              .join(', ')}
                      </div>
                    </div>

                    {/* 3. Min / Max / Sum */}
                    <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          3. Min / Max / Sum
                        </span>
                        {mirrorTable.numericColumns.length > 0 && (
                          <select
                            value={effectiveNumericCol}
                            onChange={(e) => setSelectedNumericCol(e.target.value)}
                            aria-label="Select numeric column for Min/Max/Sum"
                            className="max-w-[140px] rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            {mirrorTable.numericColumns.map((col) => (
                              <option key={col} value={col}>
                                {col}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                      {numericStats ? (
                        <div className="mt-1.5 space-y-0.5 font-mono text-[11px] tabular-nums text-slate-800 dark:text-slate-200">
                          <div>
                            Min: <strong>{formatValueWithUnit(numericStats.min, true, unitMode)}</strong> · Max:{' '}
                            <strong>{formatValueWithUnit(numericStats.max, true, unitMode)}</strong>
                          </div>
                          <div>
                            Sum: <strong className="text-indigo-600 dark:text-indigo-400">{formatValueWithUnit(numericStats.sum, true, unitMode)}</strong>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-2 text-[11px] text-slate-400">
                          No numeric columns in this file
                        </div>
                      )}
                    </div>

                    {/* 4. Instant Unit Converter Toggle */}
                    <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827]">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        4. Unit Converter (Numeric Cols)
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {UNIT_MODES.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setUnitMode(m)}
                            className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                              unitMode === m
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {UNIT_CONVERSION_META[m].label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Column & Row Filter Bar */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={mirrorColSearch}
                        onChange={(e) => setMirrorColSearch(e.target.value)}
                        placeholder="Filter column names..."
                        className="w-52 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={mirrorRowSearch}
                        onChange={(e) => setMirrorRowSearch(e.target.value)}
                        placeholder="Search cell values..."
                        className="w-56 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Showing {visibleMirrorRows.length} of {mirrorTable.rowCount} rows · {visibleMirrorColumns.length} cols
                    </span>
                  </div>

                  {/* Scrollable Local Mirror Data Table */}
                  <div className="max-h-[58vh] overflow-auto rounded-xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827]">
                    <table className="w-full border-collapse text-left font-mono text-[11px]">
                      <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 text-[10px] text-slate-600 dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-300">
                        <tr>
                          <th className="w-10 border-r border-slate-200/70 px-2.5 py-2 text-right text-slate-400 dark:border-slate-800">
                            #
                          </th>
                          {visibleMirrorColumns.map((col) => {
                            const audit = mirrorTable.columnAudits.find((a) => a.column === col);
                            return (
                              <th key={col} className="whitespace-nowrap px-3 py-2 font-semibold">
                                <div className="flex items-center gap-1.5">
                                  <span>{col}</span>
                                  {audit && audit.nullOrBlankCount > 0 && (
                                    <span
                                      title={`${audit.nullOrBlankCount} null/blank · ${audit.zeroCount} numeric zero`}
                                      className="rounded bg-amber-100 px-1 py-0.2 text-[9px] text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                                    >
                                      {audit.nullOrBlankCount} null
                                    </span>
                                  )}
                                </div>
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {visibleMirrorRows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          >
                            <td className="border-r border-slate-200/70 px-2.5 py-1.5 text-right text-[10px] text-slate-400 dark:border-slate-800">
                              {rIdx + 1}
                            </td>
                            {visibleMirrorColumns.map((col) => {
                              const rawVal = row[col];
                              const isNullOrBlank =
                                rawVal === null ||
                                rawVal === undefined ||
                                (typeof rawVal === 'string' && rawVal.trim() === '');
                              const isZero = rawVal === 0 || rawVal === '0';
                              const isNum = numericColSet.has(col);
                              const formatted = formatValueWithUnit(rawVal, isNum, unitMode);
                              return (
                                <td
                                  key={col}
                                  className={`whitespace-nowrap px-3 py-1.5 ${
                                    isNullOrBlank
                                      ? 'bg-amber-50/60 italic text-amber-700 dark:bg-amber-950/20 dark:text-amber-400'
                                      : isZero
                                        ? 'font-semibold text-sky-700 dark:text-sky-300'
                                        : 'text-slate-800 dark:text-slate-200'
                                  }`}
                                >
                                  {formatted}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </>
          )}
        </div>
      )}

      {/* ================= SUB-TAB C: HEADER .XLSX LINTER ================= */}
      {activeTab === 'linter' && (
        <div className="space-y-4">
          {/* Excel Workbook Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingXlsx(true);
            }}
            onDragLeave={() => setDraggingXlsx(false)}
            onDrop={onXlsxDrop}
            className={`rounded-xl border-2 border-dashed px-5 py-5 transition-colors ${
              draggingXlsx
                ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/35'
                : 'border-slate-300/90 bg-white dark:border-slate-700/80 dark:bg-[#0f1626]'
            }`}
          >
            <input
              ref={xlsxInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                void handleIngestXlsx(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <FileSpreadsheet className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {lintResult
                        ? `Linted Workbook: ${lintResult.workbookName}`
                        : 'Drop any 8-column Report Header .xlsx workbook to lint'}
                    </span>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/70">
                      {jsonFilesLoadedCount > 0
                        ? `${jsonFilesLoadedCount} raw .json file${jsonFilesLoadedCount === 1 ? '' : 's'} attached for live path verification`
                        : 'Optional: drop raw .json files above for live path verification'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Checks Row 1 8-column headers, ghost rows, placeholders (?, TBD, TODO), duplicate Column Names, Clickable sheet links, and base-filename matched JSON paths.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => xlsxInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>{lintResult ? 'Load Another .xlsx' : 'Select Header .xlsx'}</span>
              </button>
            </div>
            {lintError && (
              <div className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                {lintError}
              </div>
            )}
          </div>

          {lintResult && (
            <>
              {/* Lint KPI Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Sheets
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {lintResult.sheetCount}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Rows Checked
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {lintResult.rowsChecked}
                  </div>
                </div>
                <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 px-3.5 py-3 dark:border-rose-900/60 dark:bg-rose-950/20">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Errors
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-rose-700 dark:text-rose-300">
                    {lintResult.errorCount}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 px-3.5 py-3 dark:border-amber-900/60 dark:bg-amber-950/20">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Warnings
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-amber-800 dark:text-amber-300">
                    {lintResult.warningCount}
                  </div>
                </div>
                <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 px-3.5 py-3 dark:border-rose-900/60 dark:bg-rose-950/20">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Missing Raw Paths
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-rose-700 dark:text-rose-300">
                    {lintResult.missingRawPathCount}
                  </div>
                </div>
              </div>

              {/* Filter Toolbar + Export Lint Report CSV */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All Issues' },
                      { id: 'error', label: 'Errors' },
                      { id: 'warning', label: 'Warnings' },
                      { id: 'missing_path', label: 'Missing Raw Paths' },
                    ] as Array<{ id: LintFilter; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setLintFilter(f.id)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        lintFilter === f.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <div className="relative ml-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={lintSearch}
                      onChange={(e) => setLintSearch(e.target.value)}
                      placeholder="Filter sheet, rule, or details..."
                      className="w-56 rounded-lg border border-slate-200 bg-white py-1 pl-8 pr-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      'infrablueprint_header_lint_report.csv',
                      buildHeaderLintCsv(lintResult),
                      'text/csv;charset=utf-8',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Export Lint Report (.csv)</span>
                </button>
              </div>

              {/* Issues Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827]">
                {filteredLintIssues.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-10 text-center">
                    <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                    <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {lintResult.issues.length === 0
                        ? 'Zero issues found — workbook passed all header & path checks!'
                        : 'No issues match the current filter.'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200/80 bg-slate-50/90 text-[10px] uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-2.5">Sheet</th>
                          <th className="px-3 py-2.5 text-right">Row</th>
                          <th className="px-3 py-2.5">Column</th>
                          <th className="px-3 py-2.5">Severity</th>
                          <th className="px-3 py-2.5">Rule</th>
                          <th className="px-3 py-2.5">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {filteredLintIssues.map((iss) => {
                          const isMissingRaw = iss.rule === 'Missing Raw JSON Path';
                          return (
                            <tr
                              key={iss.id}
                              className={
                                isMissingRaw
                                  ? 'bg-rose-50/75 dark:bg-rose-950/30'
                                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                              }
                            >
                              <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {iss.sheet}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                                {iss.row}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {iss.column}
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                {iss.severity === 'error' ? (
                                  <span className="inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-800 dark:bg-rose-950/80 dark:text-rose-300">
                                    ERROR
                                  </span>
                                ) : (
                                  <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                                    WARN
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-semibold whitespace-nowrap text-slate-700 dark:text-slate-300">
                                {iss.rule}
                              </td>
                              <td className="px-3 py-2.5 text-[11px] text-slate-700 dark:text-slate-300">
                                <div className={isMissingRaw ? 'font-medium text-rose-800 dark:text-rose-200' : ''}>
                                  {iss.details}
                                </div>
                                {iss.suggestion && (
                                  <div className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/70">
                                    Closest match: <strong>{iss.suggestion}</strong>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
