import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  Download,
  FileCode2,
  FileSpreadsheet,
  FolderOpen,
  HardDrive,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Table2,
  Terminal,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type {
  DeviceBlueprint,
  ResolvedBlueprintView,
  SelectionState,
} from '../types/blueprint';
import type { CollectionManifest } from '../types/manifest';
import {
  BLUEPRINT_SUMMARIES,
  getBrandDisplayName,
} from '../data/generated/blueprintMeta';
import {
  getCachedBlueprintById,
  loadBlueprintById,
} from '../data/generated/blueprintLoaders';
import { downloadTextFile } from '../utils/exporters';
import {
  explainReportField,
  extractRawSourceSnippet,
  extractReportPositionContext,
  hydrateCompactFieldIndex,
  type CompactFieldLookupBundle,
  type FieldLookupRecord,
} from '../utils/plainEnglishFieldExplainer';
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

export interface ExactReportRowTarget {
  deviceId: string;
  sheetName: string;
  headerId?: string;
  columnName: string;
}

export interface ValidatePageProps {
  view?: ResolvedBlueprintView | null;
  selection?: SelectionState;
  backLabel?: string;
  onBack?: () => void;
  recentDevices?: string[];
  onRecordRecentDevice?: (deviceId: string) => void;
  onOpenExactReportRow?: (target: ExactReportRowTarget) => void;
  onJumpToRawFile?: (deviceId: string, fileName: string, rawFieldPath?: string) => void;
  onJumpToScopeCommand?: (deviceId: string, commandId?: string, fileName?: string) => void;
  localFiles: LocalRawFile[];
  onSetLocalFiles: (files: LocalRawFile[]) => void;
  localLintResult: HeaderLintResult | null;
  onSetLocalLintResult: (result: HeaderLintResult | null) => void;
  localLintWbBuffer: { name: string; buffer: ArrayBuffer } | null;
  onSetLocalLintWbBuffer: (
    wb: { name: string; buffer: ArrayBuffer } | null,
  ) => void;
}

type MainValidateTab = 'field_lookup' | 'raw_log_check';
type RawToolSubTab = 'preflight' | 'mirror' | 'linter';
type PreflightFilter = 'all' | PreflightSeverity;
type LintFilter = 'all' | LintSeverity | 'missing_path';

const UNIT_MODES: UnitConversionMode[] = ['raw', 'gib', 'mib', 'gb', 'mb'];
const FIELD_LIST_PAGE_SIZE = 40;
const STARTER_QUICK_PICK_IDS = [
  'microsoft-365-tenant',
  'pure-flasharray',
  'dell-networker',
  'dell-powerstore',
];

function buildFieldRecordsFromBlueprint(bp: DeviceBlueprint): FieldLookupRecord[] {
  const brandDisplay = getBrandDisplayName(bp);
  const deviceName = bp.deviceFamily.toLowerCase().includes(brandDisplay.toLowerCase())
    ? bp.deviceFamily
    : `${brandDisplay} ${bp.deviceFamily}`;

  const cmdByFile = new Map<string, string>();
  for (const c of bp.commands) {
    const label = c.httpMethod ? `${c.httpMethod} ${c.commandOrPath}` : c.commandOrPath;
    if (c.targetFileName && !cmdByFile.has(c.targetFileName.toLowerCase())) {
      cmdByFile.set(c.targetFileName.toLowerCase(), label);
    }
    if (c.cliOutputFileName && !cmdByFile.has(c.cliOutputFileName.toLowerCase())) {
      cmdByFile.set(c.cliOutputFileName.toLowerCase(), label);
    }
  }

  const seen = new Set<string>();
  const out: FieldLookupRecord[] = [];
  for (const h of bp.reportHeaders) {
    const key = `${h.reportName}::${h.columnName}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const fileName = h.fileName || h.cliFileName || '';
    const cmd =
      h.baselineCommandOrEndpoint ||
      (fileName ? cmdByFile.get(fileName.toLowerCase()) ?? '' : '');
    out.push({
      id: `dev::${bp.id}::${h.id}`,
      headerId: h.id,
      deviceId: bp.id,
      deviceName,
      brand: brandDisplay,
      domainLabel: bp.domainId,
      reportName: h.reportName,
      mainColumnName: h.mainColumnName || h.columnName,
      columnName: h.columnName,
      rawFieldPath: h.rawFieldPath || h.cliFieldPath || '',
      fileName,
      commandOrEndpoint: cmd,
      metricUnitType: h.metricUnitType || 'String',
      logicsIfAny: h.logicsIfAny || '',
      sourceType: h.sourceType || 'on_device',
    });
  }
  return out;
}

// Module-level session cache for lazily fetched public/field-lookup-index.json (cleared on error so retry works)
let cachedFieldIndexPromise: Promise<FieldLookupRecord[]> | null = null;

function fetchFieldLookupIndexOnce(): Promise<FieldLookupRecord[]> {
  if (cachedFieldIndexPromise) return cachedFieldIndexPromise;
  const base =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ||
    './';
  const url = `${base.endsWith('/') ? base : `${base}/`}field-lookup-index.json`;
  cachedFieldIndexPromise = fetch(url)
    .then((res) => {
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} loading field-lookup-index.json`);
      }
      return res.json() as Promise<CompactFieldLookupBundle>;
    })
    .then((bundle) => hydrateCompactFieldIndex(bundle))
    .catch((err) => {
      cachedFieldIndexPromise = null;
      throw err;
    });
  return cachedFieldIndexPromise;
}

function detectManifestInFiles(files: LocalRawFile[]): CollectionManifest | null {
  for (const f of files) {
    if (
      f.baseName.toLowerCase() === 'collection_manifest.json' ||
      f.baseName.toLowerCase() === 'summary.json'
    ) {
      try {
        const parsed = JSON.parse(f.text) as Partial<CollectionManifest>;
        if (
          parsed &&
          parsed.schemaVersion === '1.0.0' &&
          typeof parsed.deviceName === 'string' &&
          parsed.totals
        ) {
          return parsed as CollectionManifest;
        }
      } catch {
        // ignore invalid manifest JSON
      }
    }
  }
  return null;
}

export function ValidatePage({
  view = null,
  backLabel,
  onBack,
  recentDevices = [],
  onRecordRecentDevice,
  onOpenExactReportRow,
  onJumpToRawFile,
  onJumpToScopeCommand,
  localFiles,
  onSetLocalFiles,
  localLintResult,
  onSetLocalLintResult,
  localLintWbBuffer,
  onSetLocalLintWbBuffer,
}: ValidatePageProps) {
  const [mainTab, setMainTab] = useState<MainValidateTab>('field_lookup');

  // Sub-Tab 1: Device-First Field & Column Lookup (NEVER auto-fetches field-lookup-index.json)
  const [lookupScope, setLookupScope] = useState<'device' | 'all'>('device');
  const [pickedDeviceId, setPickedDeviceId] = useState<string>(
    () => view?.blueprint.id ?? '',
  );
  const [devicePickerOpen, setDevicePickerOpen] = useState(false);
  const [devicePickerQuery, setDevicePickerQuery] = useState('');
  const [standaloneBlueprint, setStandaloneBlueprint] =
    useState<DeviceBlueprint | null>(() =>
      view?.blueprint ??
      (pickedDeviceId ? getCachedBlueprintById(pickedDeviceId) ?? null : null),
    );
  const [deviceLoading, setDeviceLoading] = useState(false);
  const [deviceLoadError, setDeviceLoadError] = useState<string | null>(null);
  const deviceLoadSeqRef = useRef(0);

  const [lookupInput, setLookupInput] = useState('');
  const [lookupQuery, setLookupQuery] = useState('');
  const [selectedSheetFilter, setSelectedSheetFilter] = useState<string>('all');
  const [selectedFieldId, setSelectedFieldId] = useState<string>('');
  const [fieldVisibleLimit, setFieldVisibleLimit] = useState<number>(FIELD_LIST_PAGE_SIZE);
  const [rawSnippetExpanded, setRawSnippetExpanded] = useState(true);

  // Lazy-loaded global field index (fetched ONLY when user explicitly switches to 'all')
  const [globalFields, setGlobalFields] = useState<FieldLookupRecord[]>([]);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Guard #2: Lazy single-device context blueprint for selected field in 'all' mode
  const [allModeContextBp, setAllModeContextBp] = useState<DeviceBlueprint | null>(null);
  const [allModeContextLoading, setAllModeContextLoading] = useState(false);
  const contextLoadSeqRef = useRef(0);
  const devicePickerRef = useRef<HTMLDivElement | null>(null);

  // Keep pickedDeviceId synced when an active blueprint view is provided
  useEffect(() => {
    if (view?.blueprint.id) {
      setPickedDeviceId(view.blueprint.id);
      setStandaloneBlueprint(view.blueprint);
      setDeviceLoadError(null);
      setDeviceLoading(false);
    }
  }, [view]);

  // Close searchable device dropdown on outside click
  useEffect(() => {
    if (!devicePickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (
        devicePickerRef.current &&
        !devicePickerRef.current.contains(e.target as Node)
      ) {
        setDevicePickerOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [devicePickerOpen]);

  // Lazily load ONLY the single selected device chunk in standalone 'device' mode
  const handleSelectValidationDevice = useCallback(
    (deviceId: string) => {
      setPickedDeviceId(deviceId);
      setLookupScope('device');
      setDevicePickerOpen(false);
      setDevicePickerQuery('');
      setSelectedSheetFilter('all');
      setSelectedFieldId('');
      setFieldVisibleLimit(FIELD_LIST_PAGE_SIZE);
      onRecordRecentDevice?.(deviceId);

      if (view && view.blueprint.id === deviceId) {
        setStandaloneBlueprint(view.blueprint);
        setDeviceLoading(false);
        setDeviceLoadError(null);
        return;
      }

      const cached = getCachedBlueprintById(deviceId);
      if (cached) {
        setStandaloneBlueprint(cached);
        setDeviceLoading(false);
        setDeviceLoadError(null);
        return;
      }

      const seq = ++deviceLoadSeqRef.current;
      setDeviceLoading(true);
      setDeviceLoadError(null);
      loadBlueprintById(deviceId)
        .then((bp) => {
          if (deviceLoadSeqRef.current !== seq) return;
          setStandaloneBlueprint(bp);
          setDeviceLoading(false);
        })
        .catch((err) => {
          if (deviceLoadSeqRef.current !== seq) return;
          setDeviceLoadError(
            err instanceof Error ? err.message : 'Failed to load device blueprint.',
          );
          setDeviceLoading(false);
        });
    },
    [view, onRecordRecentDevice],
  );

  useEffect(() => {
    setSelectedSheetFilter('all');
    setFieldVisibleLimit(FIELD_LIST_PAGE_SIZE);
  }, [pickedDeviceId, lookupScope]);

  // 120ms debounce on field search
  useEffect(() => {
    const t = window.setTimeout(() => {
      setLookupQuery(lookupInput);
      setFieldVisibleLimit(FIELD_LIST_PAGE_SIZE);
    }, 120);
    return () => window.clearTimeout(t);
  }, [lookupInput]);

  const loadGlobalFieldIndex = useCallback(() => {
    setGlobalLoading(true);
    setGlobalError(null);
    let cancelled = false;
    fetchFieldLookupIndexOnce()
      .then((records) => {
        if (!cancelled) {
          setGlobalFields(records);
          setGlobalLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setGlobalError(
            err instanceof Error ? err.message : 'Failed to load field lookup index.',
          );
          setGlobalLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ONLY fetch field-lookup-index.json when user explicitly selects 'all' mode
  useEffect(() => {
    if (
      mainTab === 'field_lookup' &&
      lookupScope === 'all' &&
      globalFields.length === 0 &&
      !globalLoading &&
      !globalError
    ) {
      return loadGlobalFieldIndex();
    }
  }, [mainTab, lookupScope, globalFields.length, globalLoading, globalError, loadGlobalFieldIndex]);

  const activeDeviceBlueprint: DeviceBlueprint | null = useMemo(() => {
    if (view && (!pickedDeviceId || pickedDeviceId === view.blueprint.id)) {
      return view.blueprint;
    }
    if (standaloneBlueprint && standaloneBlueprint.id === pickedDeviceId) {
      return standaloneBlueprint;
    }
    return null;
  }, [view, standaloneBlueprint, pickedDeviceId]);

  // Current device field records derived live from active view or lazily loaded single blueprint
  const currentDeviceFields = useMemo<FieldLookupRecord[]>(() => {
    if (view && activeDeviceBlueprint?.id === view.blueprint.id) {
      const bp = view.blueprint;
      const brandDisplay = getBrandDisplayName(bp);
      const deviceName = bp.deviceFamily.toLowerCase().includes(brandDisplay.toLowerCase())
        ? bp.deviceFamily
        : `${brandDisplay} ${bp.deviceFamily}`;

      const seen = new Set<string>();
      const out: FieldLookupRecord[] = [];
      for (const h of view.allResolvedHeaders) {
        const key = `${h.reportName}::${h.effectiveColumnName}`.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
          id: `cur::${bp.id}::${h.id}`,
          headerId: h.id,
          deviceId: bp.id,
          deviceName,
          brand: brandDisplay,
          domainLabel: bp.domainId,
          reportName: h.reportName,
          mainColumnName: h.effectiveMainColumnName || h.mainColumnName,
          columnName: h.effectiveColumnName || h.columnName,
          rawFieldPath: h.effectiveRawFieldPath || h.rawFieldPath,
          fileName: h.effectiveFileName || h.fileName,
          commandOrEndpoint: h.effectiveCommandOrEndpoint || h.baselineCommandOrEndpoint || '',
          metricUnitType: h.metricUnitType,
          logicsIfAny: h.effectiveLogicsIfAny || h.logicsIfAny,
          sourceType: h.sourceType,
        });
      }
      return out;
    }
    if (activeDeviceBlueprint) {
      return buildFieldRecordsFromBlueprint(activeDeviceBlueprint);
    }
    return [];
  }, [view, activeDeviceBlueprint]);

  const currentDeviceSheets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of currentDeviceFields) {
      counts.set(f.reportName, (counts.get(f.reportName) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [currentDeviceFields]);

  const activeFieldPool =
    lookupScope === 'device' ? currentDeviceFields : globalFields;

  const filteredFields = useMemo(() => {
    const tokens = lookupQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    return activeFieldPool.filter((rec) => {
      if (
        lookupScope === 'device' &&
        selectedSheetFilter !== 'all' &&
        rec.reportName !== selectedSheetFilter
      ) {
        return false;
      }
      if (tokens.length === 0) return true;
      const hay =
        `${rec.columnName} ${rec.mainColumnName} ${rec.reportName} ${rec.rawFieldPath} ${rec.fileName} ${rec.deviceName} ${rec.brand} ${rec.commandOrEndpoint}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [activeFieldPool, lookupScope, selectedSheetFilter, lookupQuery]);

  const visibleFields = useMemo(
    () => filteredFields.slice(0, fieldVisibleLimit),
    [filteredFields, fieldVisibleLimit],
  );

  const selectedRecord = useMemo(() => {
    if (filteredFields.length === 0) return null;
    return (
      filteredFields.find((f) => f.id === selectedFieldId) ?? filteredFields[0]
    );
  }, [filteredFields, selectedFieldId]);

  // Guard #2: In 'all' mode, lazily load the selected record's single blueprint for inline Report Strip & Raw Snippet
  useEffect(() => {
    if (lookupScope !== 'all' || !selectedRecord) {
      setAllModeContextLoading(false);
      return;
    }
    const targetId = selectedRecord.deviceId;
    if (activeDeviceBlueprint?.id === targetId) {
      setAllModeContextBp(activeDeviceBlueprint);
      setAllModeContextLoading(false);
      return;
    }
    const cached = getCachedBlueprintById(targetId);
    if (cached) {
      setAllModeContextBp(cached);
      setAllModeContextLoading(false);
      return;
    }
    const seq = ++contextLoadSeqRef.current;
    setAllModeContextLoading(true);
    loadBlueprintById(targetId)
      .then((bp) => {
        if (contextLoadSeqRef.current !== seq) return;
        setAllModeContextBp(bp);
        setAllModeContextLoading(false);
      })
      .catch(() => {
        if (contextLoadSeqRef.current !== seq) return;
        setAllModeContextBp(null);
        setAllModeContextLoading(false);
      });
  }, [lookupScope, selectedRecord, activeDeviceBlueprint]);

  const contextBlueprint: DeviceBlueprint | null = useMemo(() => {
    if (!selectedRecord) return null;
    if (activeDeviceBlueprint?.id === selectedRecord.deviceId) {
      return activeDeviceBlueprint;
    }
    if (allModeContextBp?.id === selectedRecord.deviceId) {
      return allModeContextBp;
    }
    return getCachedBlueprintById(selectedRecord.deviceId) ?? null;
  }, [selectedRecord, activeDeviceBlueprint, allModeContextBp]);

  const selectedExplanation = useMemo(
    () =>
      selectedRecord
        ? explainReportField(selectedRecord, contextBlueprint?.traps)
        : null,
    [selectedRecord, contextBlueprint],
  );

  const reportPositionContext = useMemo(() => {
    if (!selectedRecord || !contextBlueprint) return null;
    return extractReportPositionContext(
      contextBlueprint,
      selectedRecord.reportName,
      selectedRecord.columnName,
      selectedRecord.headerId,
    );
  }, [selectedRecord, contextBlueprint]);

  const rawSourceSnippet = useMemo(() => {
    if (
      !selectedRecord ||
      !contextBlueprint ||
      selectedExplanation?.whereItComesFrom.isExternalReference
    ) {
      return null;
    }
    return extractRawSourceSnippet(
      contextBlueprint,
      selectedRecord.fileName,
      selectedRecord.rawFieldPath,
    );
  }, [selectedRecord, contextBlueprint, selectedExplanation]);

  const matchingCommandIdForSelected = useMemo(() => {
    if (!selectedRecord || !contextBlueprint) return undefined;
    const rawLower = selectedRecord.fileName.toLowerCase();
    const cmds =
      view && view.blueprint.id === contextBlueprint.id
        ? view.allMethodDataCommands
        : contextBlueprint.commands;
    const match = cmds.find(
      (c) =>
        (c.targetFileName && c.targetFileName.toLowerCase() === rawLower) ||
        (c.cliOutputFileName && c.cliOutputFileName.toLowerCase() === rawLower),
    );
    return match?.id;
  }, [view, selectedRecord, contextBlueprint]);

  // Lightweight searchable device options from BLUEPRINT_SUMMARIES (zero blueprint imports)
  const filteredDeviceOptions = useMemo(() => {
    const q = devicePickerQuery.trim().toLowerCase();
    return BLUEPRINT_SUMMARIES.filter((bp) => {
      if (!q) return true;
      const brand = getBrandDisplayName(bp);
      const hay = `${brand} ${bp.deviceFamily} ${bp.domainId} ${bp.id}`.toLowerCase();
      return hay.includes(q);
    });
  }, [devicePickerQuery]);

  const quickPickSummaries = useMemo(() => {
    const byId = new Map(BLUEPRINT_SUMMARIES.map((b) => [b.id, b]));
    const sourceIds =
      recentDevices.length > 0 ? recentDevices : STARTER_QUICK_PICK_IDS;
    return sourceIds
      .map((id) => byId.get(id))
      .filter((b): b is (typeof BLUEPRINT_SUMMARIES)[number] => Boolean(b));
  }, [recentDevices]);

  const pickedDeviceSummary = useMemo(
    () => BLUEPRINT_SUMMARIES.find((b) => b.id === pickedDeviceId) ?? null,
    [pickedDeviceId],
  );

  // =========================================================================
  // Sub-Tab 2: Raw Log Check (Local Only — strictly in browser RAM)
  // =========================================================================
  const [rawToolTab, setRawToolTab] = useState<RawToolSubTab>('preflight');
  const [draggingRaw, setDraggingRaw] = useState(false);
  const [busyIngest, setBusyIngest] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [clearedToast, setClearedToast] = useState(false);

  const [preflightFilter, setPreflightFilter] = useState<PreflightFilter>('all');
  const [preflightSearch, setPreflightSearch] = useState('');
  const [expandedFileId, setExpandedFileId] = useState<string | null>(null);

  const [selectedMirrorFileId, setSelectedMirrorFileId] = useState<string>('');
  const [mirrorColSearch, setMirrorColSearch] = useState('');
  const [mirrorRowSearch, setMirrorRowSearch] = useState('');
  const [selectedNumericCol, setSelectedNumericCol] = useState<string>('');
  const [unitMode, setUnitMode] = useState<UnitConversionMode>('raw');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const [draggingXlsx, setDraggingXlsx] = useState(false);
  const [lintFilter, setLintFilter] = useState<LintFilter>('all');
  const [lintSearch, setLintSearch] = useState('');
  const [lintError, setLintError] = useState<string | null>(null);

  const filesInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const xlsxInputRef = useRef<HTMLInputElement | null>(null);

  const summary = useMemo(() => computePreflightSummary(localFiles), [localFiles]);
  const detectedManifest = useMemo(
    () => detectManifestInFiles(localFiles),
    [localFiles],
  );
  const jsonFilesLoadedCount = useMemo(
    () => localFiles.filter((f) => f.ext === 'json' && f.status !== 'fail').length,
    [localFiles],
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
      const byPath = new Map<string, LocalRawFile>();
      for (const existing of localFiles) byPath.set(existing.relativePath, existing);
      for (const next of incoming) byPath.set(next.relativePath, next);
      const merged = Array.from(byPath.values());
      onSetLocalFiles(merged);

      if (localLintWbBuffer) {
        onSetLocalLintResult(
          lintHeaderWorkbook(
            localLintWbBuffer.buffer,
            localLintWbBuffer.name,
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
      const result = lintHeaderWorkbook(buffer, file.name, localFiles);
      onSetLocalLintWbBuffer({ name: file.name, buffer });
      onSetLocalLintResult(result);
    } catch (err) {
      setLintError(
        `Failed to read Excel workbook: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleClearSession = () => {
    onSetLocalFiles([]);
    onSetLocalLintResult(null);
    onSetLocalLintWbBuffer(null);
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

  const filteredPreflightFiles = useMemo(() => {
    const q = preflightSearch.trim().toLowerCase();
    return localFiles.filter((f) => {
      if (preflightFilter !== 'all' && f.status !== preflightFilter) return false;
      if (!q) return true;
      return (
        f.relativePath.toLowerCase().includes(q) ||
        f.baseName.toLowerCase().includes(q) ||
        f.issues.some((i) => i.message.toLowerCase().includes(q))
      );
    });
  }, [localFiles, preflightFilter, preflightSearch]);

  const mirrorableFiles = useMemo(
    () => localFiles.filter((f) => (f.ext === 'json' || f.ext === 'csv') && f.bytes > 0),
    [localFiles],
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

  const visibleMirrorColumns = useMemo(() => {
    if (!mirrorTable) return [];
    const q = mirrorColSearch.trim().toLowerCase();
    if (!q) return mirrorTable.columns;
    return mirrorTable.columns.filter((c) => c.toLowerCase().includes(q));
  }, [mirrorTable, mirrorColSearch]);

  const visibleMirrorRows = useMemo(() => {
    if (!mirrorTable) return [];
    const q = mirrorRowSearch.trim().toLowerCase();
    if (!q) return mirrorTable.rows.slice(0, 500);
    return mirrorTable.rows
      .filter((row) =>
        Object.values(row).some(
          (v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q),
        ),
      )
      .slice(0, 500);
  }, [mirrorTable, mirrorRowSearch]);

  const numericColSet = useMemo(
    () => new Set(mirrorTable?.numericColumns ?? []),
    [mirrorTable],
  );

  const filteredLintIssues = useMemo(() => {
    if (!localLintResult) return [];
    const q = lintSearch.trim().toLowerCase();
    return localLintResult.issues.filter((issue) => {
      if (lintFilter === 'error' && issue.severity !== 'error') return false;
      if (lintFilter === 'warning' && issue.severity !== 'warning') return false;
      if (lintFilter === 'missing_path' && issue.rule !== 'Missing Raw JSON Path') {
        return false;
      }
      if (!q) return true;
      return (
        issue.sheet.toLowerCase().includes(q) ||
        issue.column.toLowerCase().includes(q) ||
        issue.rule.toLowerCase().includes(q) ||
        issue.details.toLowerCase().includes(q)
      );
    });
  }, [localLintResult, lintFilter, lintSearch]);

  const handleDropRaw = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingRaw(false);
    void handleIngestRaw(e.dataTransfer.files);
  };

  const handleDropXlsx = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingXlsx(false);
    void handleIngestXlsx(e.dataTransfer.files);
  };

  const handleCopyMirrorMarkdown = async () => {
    if (!mirrorTable) return;
    const md = buildMirrorSummaryMarkdown(
      mirrorTable,
      effectiveNumericCol || mirrorTable.numericColumns[0] || '',
      unitMode,
    );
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

  return (
    <div className="space-y-4" data-page="validate">
      {/* Top Bar: Title, Privacy Badge & 2-Tab Switcher */}
      <div className="wb-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 px-4 py-3 dark:border-slate-800/90">
        <div className="flex flex-wrap items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel ?? 'Back'}</span>
            </button>
          )}
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Validate
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            100% Local Browser Memory — Zero Uploads
          </span>
        </div>

        {/* Clean 2-Tab Workspace Switcher */}
        <div
          role="tablist"
          aria-label="Validation workspace tabs"
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'field_lookup'}
            onClick={() => setMainTab('field_lookup')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mainTab === 'field_lookup'
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Field &amp; Column Lookup</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'raw_log_check'}
            onClick={() => setMainTab('raw_log_check')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mainTab === 'raw_log_check'
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Raw Log Check (Local Only)</span>
            {localFiles.length > 0 && (
              <span className="rounded-full bg-emerald-600 px-1.5 py-0.2 font-mono text-[10px] font-bold text-white">
                {localFiles.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* SUB-TAB 1 (DEFAULT): FIELD & COLUMN LOOKUP (PLAIN-ENGLISH)          */}
      {/* =================================================================== */}
      {mainTab === 'field_lookup' && (
        <div className="space-y-3" data-section="field-column-lookup">
          {/* Device-First Selector + Search Bar + Explicit "All 99 Devices" Toggle */}
          <div className="wb-card space-y-2.5 rounded-xl border border-slate-200/90 p-3.5 dark:border-slate-800/90">
            {/* Row 1: Device-First Picker + Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                <div ref={devicePickerRef} className="relative min-w-[250px] max-w-sm flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      setLookupScope('device');
                      setDevicePickerOpen((o) => !o);
                    }}
                    aria-expanded={devicePickerOpen}
                    aria-label="Select a device to validate"
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-left text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-700 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <HardDrive className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      <span className="truncate">
                        {pickedDeviceSummary
                          ? (() => {
                              const b = getBrandDisplayName(pickedDeviceSummary);
                              return pickedDeviceSummary.deviceFamily
                                .toLowerCase()
                                .includes(b.toLowerCase())
                                ? pickedDeviceSummary.deviceFamily
                                : `${b} ${pickedDeviceSummary.deviceFamily}`;
                            })()
                          : 'Select a Device to Validate…'}
                      </span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>

                  {devicePickerOpen && (
                    <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-[#0f1624]">
                      <div className="border-b border-slate-100 p-2 dark:border-slate-800">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            autoFocus
                            value={devicePickerQuery}
                            onChange={(e) => setDevicePickerQuery(e.target.value)}
                            placeholder="Filter 99 devices by brand or model…"
                            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                        {filteredDeviceOptions.length === 0 ? (
                          <div className="p-4 text-center text-xs text-slate-500">
                            No devices match &ldquo;{devicePickerQuery}&rdquo;.
                          </div>
                        ) : (
                          filteredDeviceOptions.map((bp) => {
                            const brand = getBrandDisplayName(bp);
                            const label = bp.deviceFamily
                              .toLowerCase()
                              .includes(brand.toLowerCase())
                              ? bp.deviceFamily
                              : `${brand} ${bp.deviceFamily}`;
                            const isSelected = bp.id === pickedDeviceId;
                            return (
                              <button
                                key={bp.id}
                                type="button"
                                onClick={() => handleSelectValidationDevice(bp.id)}
                                className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60'
                                }`}
                              >
                                <span className="truncate">{label}</span>
                                <span className="shrink-0 font-mono text-[10px] text-slate-400">
                                  {bp.reportTabNames.length} tabs
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 1-Click Recent Devices / Quick Pick Chips */}
                {quickPickSummaries.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-400">
                      {recentDevices.length > 0 ? 'Recent:' : 'Quick Pick:'}
                    </span>
                    {quickPickSummaries.map((bp) => {
                      const brand = getBrandDisplayName(bp);
                      const label = bp.deviceFamily
                        .toLowerCase()
                        .includes(brand.toLowerCase())
                        ? bp.deviceFamily
                        : `${brand} ${bp.deviceFamily}`;
                      const isActive = lookupScope === 'device' && pickedDeviceId === bp.id;
                      return (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() => handleSelectValidationDevice(bp.id)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:text-indigo-300'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Explicit Secondary Toggle: Single Device vs Search Across All 99 Devices */}
              <div
                role="group"
                aria-label="Field lookup scope"
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800 shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setLookupScope('device')}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    lookupScope === 'device'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Single Device{activeDeviceBlueprint ? ` (${currentDeviceFields.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setLookupScope('all')}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    lookupScope === 'all'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Search Across All 99 Devices
                  {globalFields.length > 0 ? ` (${globalFields.length})` : ''}
                </button>
              </div>
            </div>

            {/* Row 2: Instant Column / Field Search Input */}
            {(lookupScope === 'all' || activeDeviceBlueprint) && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder={
                    lookupScope === 'device' && activeDeviceBlueprint
                      ? `Filter ${currentDeviceFields.length} columns on ${activeDeviceBlueprint.deviceFamily} (column name, raw field, or sheet)...`
                      : 'Search across all 99 devices (e.g. Unassigned Licenses, Data Reduction, Serial Number)...'
                  }
                  aria-label="Search report columns and raw fields"
                  className="w-full rounded-lg border border-slate-200/90 bg-slate-50/80 py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
                {lookupInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setLookupInput('');
                      setLookupQuery('');
                    }}
                    aria-label="Clear field search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Sheet Filter Pills (Single Device mode with exact column counts) */}
            {lookupScope === 'device' && activeDeviceBlueprint && currentDeviceSheets.length > 1 && (
              <div className="wb-no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-0.5">
                <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                  Sheet:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSheetFilter('all')}
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    selectedSheetFilter === 'all'
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  All Sheets ({currentDeviceFields.length})
                </button>
                {currentDeviceSheets.map((sh) => (
                  <button
                    key={sh.name}
                    type="button"
                    onClick={() => setSelectedSheetFilter(sh.name)}
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      selectedSheetFilter === sh.name
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {sh.name} ({sh.count})
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Standalone Empty Prompt / Device Loading / Global Index Loading / Error States */}
          {lookupScope === 'device' && deviceLoading ? (
            <div className="wb-card flex flex-col items-center justify-center rounded-xl border border-slate-200/90 px-6 py-16 text-center dark:border-slate-800/90">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
              <p className="mt-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Loading selected device blueprint…
              </p>
            </div>
          ) : lookupScope === 'device' && deviceLoadError ? (
            <div className="wb-card flex flex-col items-center justify-center rounded-xl border border-rose-200 px-6 py-14 text-center space-y-2.5 dark:border-rose-900/70">
              <AlertTriangle className="h-6 w-6 text-rose-500" />
              <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                Could not load device blueprint
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {deviceLoadError}
              </p>
              {pickedDeviceId && (
                <button
                  type="button"
                  onClick={() => handleSelectValidationDevice(pickedDeviceId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          ) : lookupScope === 'device' && !activeDeviceBlueprint ? (
            <div className="wb-card flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-6 py-14 text-center space-y-3 dark:border-slate-700">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                <HardDrive className="h-5 w-5" />
              </div>
              <div className="space-y-1 max-w-md">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Pick a Device to Validate Instantly
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose any device above (or a Recent chip) to load only that single device&apos;s report columns, inline sample strip, and raw source snippets—with zero 99-device index download.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLookupScope('all')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Or Search Across All 99 Devices</span>
              </button>
            </div>
          ) : lookupScope === 'all' && globalLoading ? (
            <div className="wb-card flex flex-col items-center justify-center rounded-xl border border-slate-200/90 px-6 py-16 text-center dark:border-slate-800/90">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
              <p className="mt-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Loading plain-English field index across all 99 devices…
              </p>
            </div>
          ) : lookupScope === 'all' && globalError ? (
            <div className="wb-card flex flex-col items-center justify-center rounded-xl border border-rose-200 px-6 py-14 text-center space-y-2.5 dark:border-rose-900/70">
              <AlertTriangle className="h-6 w-6 text-rose-500" />
              <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                Could not load field lookup index
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {globalError}
              </p>
              <button
                type="button"
                onClick={() => loadGlobalFieldIndex()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            /* 2-Pane Master-Detail: Matching Fields List + Enriched Plain-English Validation Card */
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Left Pane: Matching Report Columns */}
              <div className="lg:col-span-5 wb-card overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800/90">
                <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50 px-3.5 py-2 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-400">
                  <span>Matching Report Columns</span>
                  <span className="font-mono tabular-nums">
                    {filteredFields.length.toLocaleString()}
                  </span>
                </div>

                <div className="max-h-[68vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                  {visibleFields.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      No report columns match &ldquo;{lookupQuery}&rdquo;.
                    </div>
                  ) : (
                    visibleFields.map((rec) => {
                      const isActive = selectedRecord?.id === rec.id;
                      const isExt = rec.sourceType === 'external_db';
                      return (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => setSelectedFieldId(rec.id)}
                          className={`flex w-full flex-col items-start gap-1 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-indigo-50/90 border-l-2 border-indigo-600 dark:bg-indigo-950/50 dark:border-indigo-400'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {rec.columnName}
                            </span>
                            {isExt && (
                              <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                                External
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                            {lookupScope === 'all' && (
                              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                                {rec.deviceName}
                              </span>
                            )}
                            <span className="rounded bg-slate-100 px-1.5 py-0.2 font-medium dark:bg-slate-800">
                              {rec.reportName}
                            </span>
                            {rec.fileName && (
                              <span className="truncate font-mono text-slate-400 dark:text-slate-500 max-w-[180px]">
                                {rec.fileName}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}

                  {filteredFields.length > visibleFields.length && (
                    <div className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          setFieldVisibleLimit((n) => n + FIELD_LIST_PAGE_SIZE)
                        }
                        className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
                      >
                        Show {Math.min(FIELD_LIST_PAGE_SIZE, filteredFields.length - visibleFields.length)} more
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Pane: Enriched Plain-English Validation Card */}
              <div className="lg:col-span-7">
                {selectedRecord && selectedExplanation ? (
                  <div className="wb-card rounded-xl border border-slate-200/90 p-5 space-y-4 dark:border-slate-800/90">
                    {/* Card Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50">
                            {selectedRecord.columnName}
                          </h2>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800/70">
                            Sheet: {selectedRecord.reportName}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                            <HardDrive className="h-3.5 w-3.5 text-slate-400" />
                            {selectedRecord.deviceName}
                          </span>
                          {selectedRecord.mainColumnName &&
                            selectedRecord.mainColumnName !== selectedRecord.columnName && (
                              <span>· Section: {selectedRecord.mainColumnName}</span>
                            )}
                        </div>
                      </div>
                      {allModeContextLoading && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Loading inline preview…
                        </span>
                      )}
                    </div>

                    {/* Inline Report Sheet Position Preview ("Where This Appears in the Report") */}
                    {reportPositionContext && (
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Where This Appears in the Report
                          </span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            Column {reportPositionContext.colIndex} of {reportPositionContext.totalCols} on &ldquo;{reportPositionContext.sheetName}&rdquo;
                          </span>
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-slate-200/90 dark:border-slate-800">
                          <table className="w-full border-collapse text-left text-[11px]">
                            <thead>
                              <tr className="border-b border-slate-200/80 bg-slate-50 dark:border-slate-800 dark:bg-[#0d1424]">
                                {reportPositionContext.neighbors.map((col) => (
                                  <th
                                    key={col.headerId}
                                    className={`px-2.5 py-1.5 whitespace-nowrap font-semibold ${
                                      col.isTarget
                                        ? 'bg-indigo-100/90 text-indigo-900 ring-1 ring-inset ring-indigo-300 dark:bg-indigo-950/80 dark:text-indigo-200 dark:ring-indigo-700'
                                        : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                  >
                                    {col.columnName}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                              {reportPositionContext.sampleRowCount > 0 ? (
                                Array.from({ length: reportPositionContext.sampleRowCount }).map((_, rIdx) => (
                                  <tr key={rIdx}>
                                    {reportPositionContext.neighbors.map((col) => (
                                      <td
                                        key={col.headerId}
                                        className={`px-2.5 py-1.5 font-mono text-[11px] whitespace-nowrap ${
                                          col.isTarget
                                            ? 'bg-indigo-50/70 font-semibold text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-100'
                                            : 'text-slate-600 dark:text-slate-400'
                                        }`}
                                      >
                                        {col.samples[rIdx] ?? '—'}
                                      </td>
                                    ))}
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  {reportPositionContext.neighbors.map((col) => (
                                    <td
                                      key={col.headerId}
                                      className={`px-2.5 py-1.5 text-[10px] italic ${
                                        col.isTarget
                                          ? 'bg-indigo-50/70 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {col.isTarget ? 'Selected column' : 'Neighbor'}
                                    </td>
                                  ))}
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Block 1: What this field is */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        1. What this field is
                      </div>
                      <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        {selectedExplanation.whatItIs}
                      </p>
                    </div>

                    {/* Block 2: Why it is presented on the report */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        2. Why it is presented on the report
                      </div>
                      <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                        {selectedExplanation.whyPresented}
                      </p>
                    </div>

                    {/* Block 3: Where it comes from + Inline Raw Source Snippet */}
                    <div className="space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        3. Where it comes from
                      </div>
                      {selectedExplanation.whereItComesFrom.isExternalReference ? (
                        <div className="inline-flex items-center gap-2 rounded-lg border border-amber-300/80 bg-amber-50/90 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                          <Database className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>
                            {selectedExplanation.whereItComesFrom.externalBadgeLabel}
                          </span>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/80 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                            {selectedExplanation.whereItComesFrom.commandOrEndpoint && (
                              <>
                                <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
                                  <Terminal className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                  {selectedExplanation.whereItComesFrom.commandOrEndpoint}
                                </span>
                                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                              </>
                            )}
                            <span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800/70">
                              <FileCode2 className="h-3 w-3" />
                              {selectedExplanation.whereItComesFrom.rawFileName || 'Raw Output File'}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            <code className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200/80 dark:bg-slate-900 dark:text-sky-300 dark:ring-sky-800/70">
                              {selectedExplanation.whereItComesFrom.rawFieldName ||
                                selectedRecord.columnName}
                            </code>
                          </div>

                          {/* Inline Raw Source Snippet (5-8 lines centered on matched key) */}
                          {rawSourceSnippet && (
                            <div className="overflow-hidden rounded-lg border border-slate-200/90 bg-slate-950 text-slate-200 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => setRawSnippetExpanded((v) => !v)}
                                className="flex w-full items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-900 cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-1.5 truncate">
                                  {rawSnippetExpanded ? (
                                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                  )}
                                  <span>Raw Sample Preview:</span>
                                  <span className="font-mono text-indigo-300">
                                    {rawSourceSnippet.fileName}
                                  </span>
                                </span>
                                {rawSourceSnippet.leafKey && (
                                  <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                                    key: {rawSourceSnippet.leafKey}
                                  </span>
                                )}
                              </button>
                              {rawSnippetExpanded && (
                                <pre className="overflow-x-auto p-2.5 font-mono text-[11px] leading-relaxed">
                                  {rawSourceSnippet.lines.map((ln) => (
                                    <div
                                      key={ln.lineNum}
                                      className={`flex gap-3 px-1.5 rounded-xs ${
                                        ln.isMatch
                                          ? 'bg-amber-500/20 text-amber-100 ring-1 ring-inset ring-amber-400/50'
                                          : 'text-slate-300'
                                      }`}
                                    >
                                      <span className="w-7 shrink-0 select-none text-right text-slate-500 tabular-nums">
                                        {ln.lineNum}
                                      </span>
                                      <span className="whitespace-pre">{ln.text}</span>
                                    </div>
                                  ))}
                                </pre>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {/* Block 4: Simple English Rule (NO SQL, NO MATH FORMULAS) */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        4. Simple English Rule
                      </div>
                      <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100">
                        {selectedExplanation.simpleEnglishRule}
                      </div>
                    </div>

                    {/* Block 5: What to Check / Red Flags + Exact Jump Buttons */}
                    <div className="space-y-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        5. What to Check &amp; Red Flags
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {selectedExplanation.quickManualCheck}
                      </p>
                      <ul className="space-y-1.5 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                        <li className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>
                            <strong className="font-semibold text-slate-900 dark:text-slate-100">
                              Healthy value:{' '}
                            </strong>
                            {selectedExplanation.whatToCheck.healthyValue}
                          </span>
                        </li>
                        <li className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>
                            <strong className="font-semibold text-slate-900 dark:text-slate-100">
                              Common trap:{' '}
                            </strong>
                            {selectedExplanation.whatToCheck.commonTrap}
                          </span>
                        </li>
                      </ul>

                      {/* Exact Deep-Link Jump Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {onOpenExactReportRow && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenExactReportRow({
                                deviceId: selectedRecord.deviceId,
                                sheetName:
                                  reportPositionContext?.sheetName ??
                                  selectedRecord.reportName,
                                headerId:
                                  reportPositionContext?.resolvedHeaderId ??
                                  selectedRecord.headerId,
                                columnName: selectedRecord.columnName,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 transition-colors cursor-pointer"
                          >
                            <Table2 className="h-3.5 w-3.5" />
                            <span>Open Exact Row in Report</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {!selectedExplanation.whereItComesFrom.isExternalReference &&
                          onJumpToRawFile &&
                          selectedRecord.fileName && (
                            <button
                              type="button"
                              onClick={() =>
                                onJumpToRawFile(
                                  selectedRecord.deviceId,
                                  selectedRecord.fileName,
                                  selectedRecord.rawFieldPath,
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
                            >
                              <FileCode2 className="h-3.5 w-3.5" />
                              <span>View in Raw Output</span>
                            </button>
                          )}
                        {!selectedExplanation.whereItComesFrom.isExternalReference &&
                          onJumpToScopeCommand &&
                          (matchingCommandIdForSelected || selectedRecord.fileName) && (
                            <button
                              type="button"
                              onClick={() =>
                                onJumpToScopeCommand(
                                  selectedRecord.deviceId,
                                  matchingCommandIdForSelected,
                                  selectedRecord.fileName,
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                            >
                              <Terminal className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>View in Scope &amp; APIs</span>
                            </button>
                          )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="wb-card rounded-xl border border-dashed border-slate-300 p-12 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Select any report column on the left to see its inline report position, raw sample snippet, and plain-English checks.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2 (SECONDARY): RAW LOG CHECK (100% LOCAL IN BROWSER RAM)    */}
      {/* =================================================================== */}
      {mainTab === 'raw_log_check' && (
        <div className="space-y-4" data-section="raw-log-check">
          {/* Shared Dropzone + Clear Session */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingRaw(true);
            }}
            onDragLeave={() => setDraggingRaw(false)}
            onDrop={handleDropRaw}
            className={`wb-card rounded-xl border-2 border-dashed p-4 transition-colors ${
              draggingRaw
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                : 'border-slate-300/90 dark:border-slate-700/80'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300">
                  <Upload className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {busyIngest
                      ? 'Extracting & analyzing files locally in RAM…'
                      : localFiles.length > 0
                        ? `${localFiles.length} file${localFiles.length === 1 ? '' : 's'} loaded in browser RAM (${summary.totalKb} KB)`
                        : 'Drop client capture files (.json, .csv, .txt, .xml), a folder, or a .zip bundle'}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Shared across Preflight Health, Raw File Table Viewer, and Header .xlsx Linter — zero network uploads, zero localStorage.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                  // @ts-expect-error webkitdirectory is supported in Chromium/Edge/Firefox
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

                <button
                  type="button"
                  onClick={() => filesInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Files</span>
                </button>
                <button
                  type="button"
                  onClick={() => folderInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Folder</span>
                </button>
                <button
                  type="button"
                  onClick={() => zipInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Archive className="h-3.5 w-3.5 text-indigo-500" />
                  <span>.zip</span>
                </button>

                <button
                  type="button"
                  disabled={localFiles.length === 0 && !localLintResult}
                  onClick={handleClearSession}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{clearedToast ? 'Cleared!' : 'Clear Session'}</span>
                </button>
              </div>
            </div>

            {ingestError && (
              <div className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                {ingestError}
              </div>
            )}
          </div>

          {/* Auto-Detected collection_manifest.json Banner */}
          {detectedManifest && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/90 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
              <div className="flex flex-wrap items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-semibold">
                  Manifest Detected: {detectedManifest.deviceName}
                </span>
                <span className="rounded bg-white/80 px-2 py-0.5 font-mono text-[11px] dark:bg-slate-900/80">
                  {detectedManifest.osVersion} · {detectedManifest.collectionMethod}
                </span>
              </div>
              <span className="font-mono text-[11px]">
                {detectedManifest.totals.ok + detectedManifest.totals.emptyOk} /{' '}
                {detectedManifest.totals.expected} OK
                {detectedManifest.totals.accessDenied > 0
                  ? ` · ${detectedManifest.totals.accessDenied} RBAC Denied`
                  : ''}
              </span>
            </div>
          )}

          {/* Inner Tool Switcher: Preflight | Raw File Table Viewer | Header .xlsx Linter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'preflight', label: `Preflight Health (${localFiles.length})` },
                { id: 'mirror', label: `Raw File Table Viewer (${mirrorableFiles.length})` },
                {
                  id: 'linter',
                  label: localLintResult
                    ? `Header .xlsx Linter (${localLintResult.errorCount}E / ${localLintResult.warningCount}W)`
                    : 'Header .xlsx Linter',
                },
              ] as Array<{ id: RawToolSubTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRawToolTab(tab.id)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  rawToolTab === tab.id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tool 1: Preflight Health Check */}
          {rawToolTab === 'preflight' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Files
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {summary.totalFiles}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Pass
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {summary.pass}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 px-3.5 py-2.5 dark:border-amber-900/60 dark:bg-amber-950/20">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Warn
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-800 dark:text-amber-300">
                    {summary.warn}
                  </div>
                </div>
                <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 px-3.5 py-2.5 dark:border-rose-900/60 dark:bg-rose-950/20">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Fail
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-rose-700 dark:text-rose-300">
                    {summary.fail}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#111827]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Records
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {summary.totalRecords.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'pass', 'warn', 'fail'] as PreflightFilter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setPreflightFilter(f)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize cursor-pointer ${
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
                  disabled={localFiles.length === 0}
                  onClick={() =>
                    downloadTextFile(
                      'infrablueprint_preflight_report.csv',
                      buildPreflightCsv(localFiles),
                      'text/csv;charset=utf-8',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Export Preflight CSV</span>
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827]">
                {filteredPreflightFiles.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    {localFiles.length === 0
                      ? 'Drop raw capture files, a folder, or a .zip archive above to run deterministic preflight checks.'
                      : 'No files match the current filter.'}
                  </div>
                ) : (
                  <div className="max-h-[60vh] overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-400 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]">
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
                                <td className="px-2.5 py-2 text-slate-400">
                                  {canExpand &&
                                    (isExpanded ? (
                                      <ChevronDown className="h-3.5 w-3.5" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    ))}
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap">
                                  {file.status === 'pass' ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
                                      <CheckCircle2 className="h-3 w-3" />
                                      PASS
                                    </span>
                                  ) : file.status === 'warn' ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800">
                                      <AlertTriangle className="h-3 w-3" />
                                      WARN
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800">
                                      <XCircle className="h-3 w-3" />
                                      FAIL
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                                  {file.relativePath}
                                </td>
                                <td className="px-3 py-2 font-mono text-[10px] uppercase text-slate-500">
                                  {file.ext}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                  {file.sizeKb.toFixed(1)}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                                  {file.recordLabel}
                                </td>
                                <td className="px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300">
                                  {file.issues.length === 0
                                    ? 'Clean'
                                    : file.issues.map((i) => i.message).join(' · ')}
                                </td>
                              </tr>
                              {isExpanded && file.errorSnippet && (
                                <tr className="bg-slate-50/80 dark:bg-slate-950/60">
                                  <td colSpan={7} className="px-4 py-3">
                                    <pre className="max-h-48 overflow-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-[11px] text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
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

          {/* Tool 2: Raw File Table Viewer (Single Consolidated Mirror Engine) */}
          {rawToolTab === 'mirror' && (
            <div className="space-y-3">
              {mirrorableFiles.length === 0 ? (
                <div className="wb-card rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Drop one or more non-empty `.json` or `.csv` files above to inspect them in the Raw File Table Viewer.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={activeMirrorFile?.id ?? ''}
                        onChange={(e) => setSelectedMirrorFileId(e.target.value)}
                        aria-label="Select raw file to inspect"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
                      {copiedSummary ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedSummary ? 'Copied Markdown' : 'Copy Summary Markdown'}
                      </span>
                    </button>
                  </div>

                  {mirrorTable?.parseError ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                      {mirrorTable.parseError}
                    </div>
                  ) : mirrorTable ? (
                    <>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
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

                        <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              3. Min / Max / Sum
                            </span>
                            {mirrorTable.numericColumns.length > 0 && (
                              <select
                                value={effectiveNumericCol}
                                onChange={(e) => setSelectedNumericCol(e.target.value)}
                                aria-label="Select numeric column"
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
                                Sum:{' '}
                                <strong className="text-indigo-600 dark:text-indigo-400">
                                  {formatValueWithUnit(numericStats.sum, true, unitMode)}
                                </strong>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-2 text-[11px] text-slate-400">
                              No numeric columns in this file
                            </div>
                          )}
                        </div>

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
                                className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold cursor-pointer ${
                                  unitMode === m
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                              >
                                {UNIT_CONVERSION_META[m].label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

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
                          Showing {visibleMirrorRows.length} of {mirrorTable.rowCount} rows ·{' '}
                          {visibleMirrorColumns.length} cols
                        </span>
                      </div>

                      <div className="max-h-[58vh] overflow-auto rounded-xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827]">
                        <table className="w-full border-collapse text-left font-mono text-[11px]">
                          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[10px] text-slate-600 shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-300 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]">
                            <tr>
                              <th className="w-10 border-r border-slate-200/70 px-2.5 py-2 text-right text-slate-400 dark:border-slate-800">
                                #
                              </th>
                              {visibleMirrorColumns.map((col) => (
                                <th key={col} className="whitespace-nowrap px-3 py-2 font-semibold">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {visibleMirrorRows.map((row, idx) => (
                              <tr
                                key={idx}
                                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                              >
                                <td className="border-r border-slate-200/60 px-2.5 py-1.5 text-right text-slate-400 dark:border-slate-800">
                                  {idx + 1}
                                </td>
                                {visibleMirrorColumns.map((col) => {
                                  const val = row[col];
                                  const isNullOrBlank =
                                    val === null || val === undefined || val === '';
                                  return (
                                    <td
                                      key={col}
                                      className="whitespace-nowrap px-3 py-1.5 text-slate-800 dark:text-slate-200"
                                    >
                                      {isNullOrBlank ? (
                                        <span className="italic text-amber-600 dark:text-amber-400">
                                          null
                                        </span>
                                      ) : (
                                        formatValueWithUnit(
                                          val,
                                          numericColSet.has(col),
                                          unitMode,
                                        )
                                      )}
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

          {/* Tool 3: Header .xlsx Linter */}
          {rawToolTab === 'linter' && (
            <div className="space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDraggingXlsx(true);
                }}
                onDragLeave={() => setDraggingXlsx(false)}
                onDrop={handleDropXlsx}
                className={`rounded-xl border-2 border-dashed p-4 transition-colors ${
                  draggingXlsx
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                    : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-[#111827]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {localLintResult
                          ? `Linted: ${localLintResult.workbookName}`
                          : 'Drop any 8-column Report Header .xlsx workbook'}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Checks Row 1 headers, blank rows, placeholders, duplicates, Clickable targets, and verifies Raw JSON paths against {jsonFilesLoadedCount} loaded JSON file{jsonFilesLoadedCount === 1 ? '' : 's'}.
                      </p>
                    </div>
                  </div>
                  <div>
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
                    <button
                      type="button"
                      onClick={() => xlsxInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Choose .xlsx</span>
                    </button>
                  </div>
                </div>
                {lintError && (
                  <div className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                    {lintError}
                  </div>
                )}
              </div>

              {localLintResult && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `All (${localLintResult.issues.length})` },
                          { id: 'error', label: `Errors (${localLintResult.errorCount})` },
                          { id: 'warning', label: `Warnings (${localLintResult.warningCount})` },
                          {
                            id: 'missing_path',
                            label: `Missing Raw Paths (${localLintResult.missingRawPathCount})`,
                          },
                        ] as Array<{ id: LintFilter; label: string }>
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setLintFilter(f.id)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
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
                          placeholder="Filter sheet, rule, details..."
                          className="w-52 rounded-lg border border-slate-200 bg-white py-1 pl-8 pr-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          'infrablueprint_header_lint_report.csv',
                          buildHeaderLintCsv(localLintResult),
                          'text/csv;charset=utf-8',
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 text-indigo-500" />
                      <span>Export Lint Report (.csv)</span>
                    </button>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#111827]">
                    {filteredLintIssues.length === 0 ? (
                      <div className="flex flex-col items-center justify-center p-10 text-center">
                        <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                        <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          {localLintResult.issues.length === 0
                            ? 'Zero issues found — workbook passed all header & path checks!'
                            : 'No issues match the current filter.'}
                        </p>
                      </div>
                    ) : (
                      <div className="max-h-[60vh] overflow-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 shadow-[inset_0_-1px_0_rgba(226,232,240,0.9)] dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-400 dark:shadow-[inset_0_-1px_0_rgba(30,41,59,0.9)]">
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
                            {filteredLintIssues.map((issue) => (
                              <tr
                                key={issue.id}
                                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                              >
                                <td className="px-3 py-2 font-semibold text-slate-900 dark:text-slate-100">
                                  {issue.sheet}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-500">
                                  {issue.row}
                                </td>
                                <td className="px-3 py-2 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                                  {issue.column}
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap">
                                  <span
                                    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                      issue.severity === 'error'
                                        ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800'
                                        : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800'
                                    }`}
                                  >
                                    {issue.severity}
                                  </span>
                                </td>
                                <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200">
                                  {issue.rule}
                                </td>
                                <td className="px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300">
                                  {issue.details}
                                  {issue.suggestion && (
                                    <span className="ml-1.5 font-mono text-indigo-600 dark:text-indigo-400">
                                      (Did you mean: {issue.suggestion}?)
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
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
      )}
    </div>
  );
}
