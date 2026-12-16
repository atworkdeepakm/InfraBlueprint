import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Compass,
  Database,
  LayoutGrid,
  Loader2,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import {
  BLUEPRINT_SUMMARIES,
  DOMAINS,
  getBlueprintSummaryById,
  getBrandDisplayName,
  getDeviceModelDisplay,
} from './data/generated/blueprintMeta';
import {
  getCachedBlueprintById,
  loadBlueprintById,
} from './data/generated/blueprintLoaders';
import {
  readDeviceRequests,
  writeDeviceRequests,
  type DeviceRequestItem,
} from './data/generated/catalogMeta';
import type {
  CollectionMethodId,
  CollectionPurpose,
  DeviceBlueprint,
  ReportMode,
  ScopeSelectionState,
  SelectionState,
} from './types/blueprint';
import { resolveBlueprintView } from './utils/blueprintResolver';
import {
  COLLECTION_PURPOSE_META,
  buildInitialScopeState,
  getBaselineMethodRole,
  getMethodDataCommands,
  normalizeCommandScopeMeta,
  resetScopeToLeastPrivilege,
  setEndpointsInScope,
  setIncludeExtendedFieldsInScope,
  setSheetHeadersInScope,
  syncScopeToBaseline,
  toggleEndpointInScope,
  toggleHeaderInScope,
  toggleSheetInScope,
} from './utils/scopePermissionEngine';
import { applyPurposeGoals } from './utils/purposeAdvisor';
import { WizardView } from './components/WizardView';
import { ScopeAndApisPage } from './components/ScopeAndApisPage';
import { RequirementsPage } from './components/RequirementsPage';
import type { LocalRawFile } from './utils/validation/preflightChecker';
import type { HeaderLintResult } from './utils/validation/headerLinter';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import type { GlobalSearchItem } from './utils/globalSearchIndex';
import type { ExactReportRowTarget } from './components/ValidatePage';
import { extractLeafKeyFromPath } from './utils/plainEnglishFieldExplainer';
import {
  buildAppHash,
  parseAppHashState,
  readRecentDevices,
  recordRecentDevice,
} from './utils/urlState';

const ReportPage = lazy(() =>
  import('./components/ReportPage').then((m) => ({ default: m.ReportPage })),
);
const RawOutputPage = lazy(() =>
  import('./components/RawOutputPage').then((m) => ({ default: m.RawOutputPage })),
);
const ArchitecturePage = lazy(() =>
  import('./components/ArchitecturePage').then((m) => ({ default: m.ArchitecturePage })),
);
const ScriptsPage = lazy(() =>
  import('./components/ScriptsPage').then((m) => ({ default: m.ScriptsPage })),
);
const ValidatePage = lazy(() =>
  import('./components/ValidatePage').then((m) => ({ default: m.ValidatePage })),
);
const DeviceCatalogPage = lazy(() =>
  import('./components/DeviceCatalogPage').then((m) => ({
    default: m.DeviceCatalogPage,
  })),
);
const NewDeviceDiscoveryPage = lazy(() =>
  import('./components/NewDeviceDiscoveryPage').then((m) => ({
    default: m.NewDeviceDiscoveryPage,
  })),
);

function PageLoadingFallback({ label = 'Loading view…' }: { label?: string }) {
  return (
    <div className="wb-card flex flex-col items-center justify-center rounded-xl border border-slate-200/90 px-6 py-16 text-center dark:border-slate-800/90">
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
      <p className="mt-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
        {label}
      </p>
    </div>
  );
}

const EMPTY_SCOPE_STATE: ScopeSelectionState = {
  activePurpose: 'least_core',
  selectedEndpointIds: new Set<string>(),
  selectedSheetNames: new Set<string>(),
  selectedHeaderIds: new Set<string>(),
  includeExtendedFields: false,
};

export type PageId =
  | 'requirements'
  | 'scope'
  | 'report'
  | 'raw'
  | 'architecture'
  | 'scripts'
  | 'validate';

const PAGES: { id: PageId; label: string }[] = [
  { id: 'requirements', label: 'Requirements' },
  { id: 'scope', label: 'Scope & APIs' },
  { id: 'report', label: 'Report' },
  { id: 'raw', label: 'Raw Output' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'scripts', label: 'Scripts / Runbook' },
  { id: 'validate', label: 'Validate' },
];

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('infrablueprint_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('infrablueprint_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const initialSummary = BLUEPRINT_SUMMARIES[0];
  const defaultTierId =
    initialSummary.hardwareTiers.find((t) => t.id === 'fa-x')?.id ??
    initialSummary.hardwareTiers[0].id;

  const initialHashState = useMemo(() => {
    if (typeof window === 'undefined' || !window.location.hash) return null;
    const raw = window.location.hash.replace(/^#\/?\??/, '').trim();
    if (!raw || !raw.includes('=')) return null;
    const params = new URLSearchParams(raw);
    const s = params.get('stage');
    if (
      s !== 'wizard' &&
      s !== 'blueprint' &&
      s !== 'catalog' &&
      s !== 'validate' &&
      s !== 'new-device'
    ) {
      return null;
    }
    if (s !== 'blueprint') {
      return { stage: s as 'wizard' | 'catalog' | 'validate' | 'new-device' };
    }
    const devId = params.get('device');
    const summary = devId ? BLUEPRINT_SUMMARIES.find((b) => b.id === devId) : undefined;
    if (!summary) return { stage: 'wizard' as const };
    const tierParam = params.get('tier');
    const verParam = params.get('version');
    const methodParam = params.get('method') as CollectionMethodId | null;
    const rawTabParam = params.get('tab');
    const normalizedTabParam =
      rawTabParam === 'commands' || rawTabParam === 'api-scope'
        ? 'scope'
        : rawTabParam;
    const tabParam = normalizedTabParam as PageId | null;
    const sheetParam = params.get('sheet');
    return {
      stage: 'blueprint' as const,
      summary,
      tierId:
        tierParam && summary.hardwareTiers.some((t) => t.id === tierParam)
          ? tierParam
          : summary.hardwareTiers[0]?.id ?? defaultTierId,
      versionId:
        verParam && summary.versions.some((v) => v.id === verParam)
          ? verParam
          : summary.versions[0]?.id ?? '',
      method:
        methodParam && summary.collectionMethods.some((m) => m.id === methodParam)
          ? methodParam
          : summary.collectionMethods[0]?.id ?? 'rest_v2',
      tab:
        tabParam && PAGES.some((p) => p.id === tabParam)
          ? tabParam
          : ('requirements' as PageId),
      sheet:
        sheetParam && summary.reportTabNames.includes(sheetParam)
          ? sheetParam
          : summary.defaultReportTab,
    };
  }, [defaultTierId]);

  const [stage, setStage] = useState<
    'wizard' | 'blueprint' | 'catalog' | 'validate' | 'new-device'
  >(() => initialHashState?.stage ?? 'wizard');
  const [prevStage, setPrevStage] = useState<'wizard' | 'blueprint'>(() =>
    initialHashState?.stage === 'blueprint' ? 'blueprint' : 'wizard',
  );
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [wizardCompletedOnce, setWizardCompletedOnce] = useState<boolean>(
    () => initialHashState?.stage === 'blueprint',
  );
  const [activePage, setActivePage] = useState<PageId>(() =>
    initialHashState?.stage === 'blueprint' ? initialHashState.tab : 'requirements',
  );
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [deviceRequests, setDeviceRequests] = useState<DeviceRequestItem[]>(() =>
    readDeviceRequests(),
  );
  const [recentDevices, setRecentDevices] = useState<string[]>(() =>
    readRecentDevices(),
  );
  const isRestoringHashRef = useRef<boolean>(false);
  const prevStageForHistoryRef = useRef<string>(stage);
  const hasMountedHashRef = useRef<boolean>(false);

  const handleRecordRecentDevice = (deviceId: string) => {
    setRecentDevices(recordRecentDevice(deviceId));
  };

  // Global Ctrl+K / Cmd+K Quick Device Switcher shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    writeDeviceRequests(deviceRequests);
  }, [deviceRequests]);

  const [selection, setSelection] = useState<SelectionState>(() => {
    if (initialHashState?.stage === 'blueprint') {
      return {
        domainId: initialHashState.summary.domainId,
        useCase: 'pre_migration',
        deviceId: initialHashState.summary.id,
        tierId: initialHashState.tierId,
        versionId: initialHashState.versionId,
        method: initialHashState.method,
        reportMode: 'detailed',
      };
    }
    return {
      domainId: 'storage_san',
      useCase: 'pre_migration',
      deviceId: initialSummary.id,
      tierId: defaultTierId,
      versionId: initialSummary.versions[0].id,
      method: 'rest_v2',
      reportMode: 'detailed',
    };
  });

  const activeSummary = useMemo(
    () => getBlueprintSummaryById(selection.deviceId),
    [selection.deviceId],
  );

  const [loadedBlueprint, setLoadedBlueprint] = useState<DeviceBlueprint | null>(() =>
    getCachedBlueprintById(selection.deviceId) ?? null,
  );
  const [blueprintLoadError, setBlueprintLoadError] = useState<string | null>(null);
  const [blueprintReloadNonce, setBlueprintReloadNonce] = useState<number>(0);
  const loadSeqRef = useRef<number>(0);

  const [scopeState, setScopeState] = useState<ScopeSelectionState>(EMPTY_SCOPE_STATE);
  const [activeReportSheet, setActiveReportSheet] = useState<string>(() =>
    initialHashState?.stage === 'blueprint'
      ? initialHashState.sheet
      : initialSummary.defaultReportTab || 'Systeminfo',
  );
  const [deepLinkRawFileName, setDeepLinkRawFileName] = useState<string | null>(null);
  const [deepLinkRawHighlight, setDeepLinkRawHighlight] = useState<string | null>(null);
  const [deepLinkCommandId, setDeepLinkCommandId] = useState<string | null>(null);
  const [deepLinkHeaderId, setDeepLinkHeaderId] = useState<string | null>(null);
  const [deepLinkRequirement, setDeepLinkRequirement] = useState<{
    section: 'prereqs' | 'roles' | 'setup' | 'traps';
    term?: string;
  } | null>(null);
  const [catalogSearchQuery, setCatalogSearchQuery] = useState<string | null>(null);
  const pendingDeepLinkRef = useRef<GlobalSearchItem | null>(null);
  // 100% transient in-RAM local Validate workbench state (NEVER persisted to localStorage)
  const [localValidateFiles, setLocalValidateFiles] = useState<LocalRawFile[]>([]);
  const [localLintResult, setLocalLintResult] = useState<HeaderLintResult | null>(null);
  const [localLintWbBuffer, setLocalLintWbBuffer] = useState<{
    name: string;
    buffer: ArrayBuffer;
  } | null>(null);

  // Lazy-load the active device blueprint ONLY when entering blueprint stage (cancelling stale loads)
  useEffect(() => {
    if (stage !== 'blueprint') return;
    const cached = getCachedBlueprintById(selection.deviceId);
    if (cached) {
      setLoadedBlueprint(cached);
      setBlueprintLoadError(null);
      return;
    }

    const seq = ++loadSeqRef.current;
    setBlueprintLoadError(null);
    loadBlueprintById(selection.deviceId)
      .then((bp) => {
        if (loadSeqRef.current !== seq) return;
        setLoadedBlueprint(bp);
      })
      .catch((err) => {
        if (loadSeqRef.current !== seq) return;
        setBlueprintLoadError(
          err instanceof Error ? err.message : 'Failed to load device blueprint.',
        );
      });
  }, [stage, selection.deviceId, blueprintReloadNonce]);

  const blueprint =
    loadedBlueprint && loadedBlueprint.id === selection.deviceId
      ? loadedBlueprint
      : null;

  // Reset unified scope cleanly whenever loaded Blueprint, Version Track, or Collection Method changes.
  // Guard #2: Deferred Ctrl+K deep-link highlights are activated ONLY here once the target blueprint has resolved.
  useEffect(() => {
    if (!blueprint) return;
    let nextScope = buildInitialScopeState(
      blueprint,
      selection.versionId,
      selection.method,
    );
    const pending = pendingDeepLinkRef.current;
    if (pending && pending.deviceId === blueprint.id) {
      pendingDeepLinkRef.current = null;
      if (
        pending.category === 'api' ||
        pending.category === 'json' ||
        pending.category === 'header'
      ) {
        nextScope = setIncludeExtendedFieldsInScope(
          nextScope,
          blueprint,
          true,
        );
        const idsToEnable: string[] = [];
        if (pending.target.commandId) {
          idsToEnable.push(pending.target.commandId);
        }
        if (pending.target.fileName) {
          const matchingCmds = getMethodDataCommands(blueprint, selection.method).filter(
            (c) => c.targetFileName === pending.target.fileName,
          );
          for (const mc of matchingCmds) idsToEnable.push(mc.id);
        }
        if (idsToEnable.length > 0) {
          nextScope = setEndpointsInScope(
            nextScope,
            blueprint,
            selection.versionId,
            selection.method,
            idsToEnable,
            true,
          );
        }
        if (pending.target.sheetName && !nextScope.selectedSheetNames.has(pending.target.sheetName)) {
          nextScope = toggleSheetInScope(
            nextScope,
            blueprint,
            selection.versionId,
            selection.method,
            pending.target.sheetName,
            true,
          );
        }
      }
      setScopeState(nextScope);
      const resolvedHeaderId =
        pending.category === 'header'
          ? (() => {
              if (
                pending.target.headerId &&
                blueprint.reportHeaders.some((h) => h.id === pending.target.headerId)
              ) {
                return pending.target.headerId;
              }
              if (pending.target.sheetName && pending.target.columnName) {
                const sLower = pending.target.sheetName.toLowerCase();
                const cLower = pending.target.columnName.toLowerCase();
                const found =
                  blueprint.reportHeaders.find(
                    (h) =>
                      h.reportName === pending.target.sheetName &&
                      h.columnName === pending.target.columnName,
                  ) ??
                  blueprint.reportHeaders.find(
                    (h) =>
                      h.reportName.toLowerCase() === sLower &&
                      h.columnName.toLowerCase() === cLower,
                  );
                return found?.id ?? pending.target.headerId ?? null;
              }
              return pending.target.headerId ?? null;
            })()
          : null;
      const resolvedCommandId =
        pending.category === 'api'
          ? (() => {
              if (pending.target.commandId) return pending.target.commandId;
              if (pending.target.fileName) {
                const fLower = pending.target.fileName.toLowerCase();
                const found = getMethodDataCommands(blueprint, selection.method).find(
                  (c) =>
                    c.targetFileName.toLowerCase() === fLower ||
                    (c.cliOutputFileName &&
                      c.cliOutputFileName.toLowerCase() === fLower),
                );
                return found?.id ?? null;
              }
              return null;
            })()
          : null;
      setActiveReportSheet(
        pending.target.sheetName ?? blueprint.reportTabs[0]?.reportName ?? '',
      );
      setDeepLinkCommandId(resolvedCommandId);
      setDeepLinkRawFileName(
        pending.category === 'json' ? (pending.target.fileName ?? null) : null,
      );
      setDeepLinkRawHighlight(
        pending.category === 'json'
          ? (pending.target.leafKey ?? pending.target.textLine ?? null)
          : null,
      );
      setDeepLinkHeaderId(resolvedHeaderId);
      setDeepLinkRequirement(
        pending.category === 'requirement'
          ? {
              section: pending.target.requirementSection ?? 'prereqs',
              term: pending.target.requirementTerm,
            }
          : null,
      );
      return;
    }

    setScopeState(nextScope);
    setActiveReportSheet((prev) =>
      blueprint.reportTabs.some((t) => t.reportName === prev)
        ? prev
        : (blueprint.reportTabs[0]?.reportName ?? ''),
    );
    setDeepLinkRawFileName(null);
    setDeepLinkRawHighlight(null);
    setDeepLinkCommandId(null);
    setDeepLinkHeaderId(null);
    setDeepLinkRequirement(null);
  }, [blueprint, selection.versionId, selection.method]);

  const view = useMemo(
    () =>
      blueprint
        ? resolveBlueprintView(blueprint, selection, {
            enabledSheets: scopeState.selectedSheetNames,
            selectedHeaderIds: scopeState.selectedHeaderIds,
            scopeState,
          })
        : null,
    [blueprint, selection, scopeState],
  );

  useEffect(() => {
    if (
      view &&
      view.reportTabs.length > 0 &&
      !view.activeTabNames.has(activeReportSheet)
    ) {
      setActiveReportSheet(view.reportTabs[0].spec.reportName);
    }
  }, [view, activeReportSheet]);

  // Record visited blueprint device in shared recentDevices (localStorage: device IDs only)
  useEffect(() => {
    if (stage === 'blueprint' && selection.deviceId) {
      setRecentDevices(recordRecentDevice(selection.deviceId));
    }
  }, [stage, selection.deviceId]);

  // Restore stage/device/tab cleanly on Browser Back/Forward (popstate / hashchange)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHistoryChange = () => {
      const parsed = parseAppHashState(window.location.hash);
      if (!parsed) return;
      isRestoringHashRef.current = true;
      prevStageForHistoryRef.current = parsed.stage;
      if (parsed.stage !== 'blueprint') {
        setStage(parsed.stage);
      } else {
        const summary = parsed.deviceId
          ? BLUEPRINT_SUMMARIES.find((b) => b.id === parsed.deviceId)
          : undefined;
        if (!summary) {
          setStage('wizard');
        } else {
          const nextTierId =
            parsed.tierId && summary.hardwareTiers.some((t) => t.id === parsed.tierId)
              ? parsed.tierId
              : summary.hardwareTiers[0]?.id ?? defaultTierId;
          const nextVersionId =
            parsed.versionId && summary.versions.some((v) => v.id === parsed.versionId)
              ? parsed.versionId
              : summary.versions[0]?.id ?? '';
          const nextMethod =
            parsed.method && summary.collectionMethods.some((m) => m.id === parsed.method)
              ? parsed.method
              : summary.collectionMethods[0]?.id ?? 'rest_v2';
          setSelection((prev) => ({
            ...prev,
            domainId: summary.domainId,
            deviceId: summary.id,
            tierId: nextTierId,
            versionId: nextVersionId,
            method: nextMethod,
          }));
          setActivePage(parsed.tab ?? 'requirements');
          if (parsed.sheet && summary.reportTabNames.includes(parsed.sheet)) {
            setActiveReportSheet(parsed.sheet);
          }
          setStage('blueprint');
        }
      }
      window.setTimeout(() => {
        isRestoringHashRef.current = false;
      }, 0);
    };
    window.addEventListener('popstate', onHistoryChange);
    window.addEventListener('hashchange', onHistoryChange);
    return () => {
      window.removeEventListener('popstate', onHistoryChange);
      window.removeEventListener('hashchange', onHistoryChange);
    };
  }, [defaultTierId]);

  // Persist lightweight URL hash so refreshing (F5) restores the exact stage/device/tab
  // and stage transitions (e.g. standalone Validate -> Blueprint) push cleanly for Browser Back.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isRestoringHashRef.current) return;
    const nextHash = buildAppHash({
      stage,
      deviceId: selection.deviceId,
      tierId: selection.tierId,
      versionId: selection.versionId,
      method: selection.method,
      tab: activePage,
      sheet: activeReportSheet,
    });
    const stageChanged =
      hasMountedHashRef.current && prevStageForHistoryRef.current !== stage;
    prevStageForHistoryRef.current = stage;
    hasMountedHashRef.current = true;
    try {
      if (window.location.hash !== nextHash) {
        if (stageChanged && typeof window.history?.pushState === 'function') {
          window.history.pushState(null, '', nextHash);
        } else if (typeof window.history?.replaceState === 'function') {
          window.history.replaceState(null, '', nextHash);
        }
      }
    } catch {
      // ignore restricted history contexts
    }
  }, [
    stage,
    selection.deviceId,
    selection.tierId,
    selection.versionId,
    selection.method,
    activePage,
    activeReportSheet,
  ]);

  const scrollTop = () => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  };

  const navigateToPage = (page: PageId) => {
    setActivePage(page);
    scrollTop();
  };

  const handleSelectionChange = (patch: Partial<SelectionState>) => {
    setSelection((prev) => ({ ...prev, ...patch }));
  };

  const handleFinishWizard = () => {
    setWizardCompletedOnce(true);
    setStage('blueprint');
    setActivePage('requirements');
    scrollTop();
  };

  const handleSkipToDefault = () => {
    setSelection({
      domainId: 'storage_san',
      useCase: 'pre_migration',
      deviceId: initialSummary.id,
      tierId: defaultTierId,
      versionId: initialSummary.versions[0].id,
      method: 'rest_v2',
      reportMode: 'detailed',
    });
    setWizardCompletedOnce(true);
    setStage('blueprint');
    setActivePage('requirements');
    scrollTop();
  };

  const handleOpenNewDeviceGuide = () => {
    if (stage === 'wizard' || stage === 'blueprint') {
      setPrevStage(stage);
    }
    setStage('new-device');
    scrollTop();
  };

  const handleBackFromNewDeviceGuide = () => {
    setStage(prevStage);
    scrollTop();
  };

  const handleOpenCatalog = () => {
    if (stage === 'wizard' || stage === 'blueprint') {
      setPrevStage(stage);
    }
    setStage('catalog');
    scrollTop();
  };

  const handleBackFromCatalog = () => {
    setStage(prevStage);
    scrollTop();
  };

  const handleOpenValidateWorkbench = () => {
    if (stage === 'wizard' || stage === 'blueprint') {
      setPrevStage(stage);
    }
    setStage('validate');
    scrollTop();
  };

  const handleBackFromValidateWorkbench = () => {
    setStage(prevStage);
    scrollTop();
  };

  const handleOpenBlueprintFromCatalog = (blueprintId: string) => {
    const targetBp = getBlueprintSummaryById(blueprintId);
    const nextTierId = targetBp.hardwareTiers[0]?.id ?? '';
    const nextVersion = targetBp.versions[0];
    const nextVersionId = nextVersion?.id ?? '';
    const preferredMethod =
      targetBp.collectionMethods.find(
        (m) => nextVersion?.methodSupport?.[m.id]?.status === 'preferred',
      )?.id ??
      targetBp.collectionMethods[0]?.id ??
      'rest_v2';
    setSelection((prev) => ({
      ...prev,
      domainId: targetBp.domainId,
      deviceId: targetBp.id,
      tierId: nextTierId,
      versionId: nextVersionId,
      method: preferredMethod,
    }));
    setWizardCompletedOnce(true);
    setStage('blueprint');
    setActivePage('requirements');
    scrollTop();
  };

  const handleUpsertDeviceRequest = (item: DeviceRequestItem) => {
    setDeviceRequests((prev) => {
      const idx = prev.findIndex((existing) => existing.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = item;
        return next;
      }
      return [item, ...prev];
    });
  };

  const handleDeleteDeviceRequest = (requestId: string) => {
    setDeviceRequests((prev) => prev.filter((item) => item.id !== requestId));
  };

  const handleClearDeviceRequests = () => {
    setDeviceRequests([]);
  };

  const handleApplyPurpose = (purpose: CollectionPurpose) => {
    if (!blueprint) return;
    setScopeState((prev) =>
      applyPurposeGoals(
        blueprint,
        selection.versionId,
        selection.method,
        [purpose],
        Boolean(prev.strictLeastPrivilege),
      ).scopeState,
    );
  };

  const handleToggleGoal = (purpose: CollectionPurpose) => {
    if (!blueprint) return;
    setScopeState((prev) => {
      const current =
        prev.activeGoals && prev.activeGoals.length > 0
          ? prev.activeGoals
          : prev.activePurpose === 'custom'
            ? []
            : [prev.activePurpose];
      let nextGoals: CollectionPurpose[];
      if (purpose === 'least_core' || purpose === 'all_readonly') {
        nextGoals = [purpose];
      } else {
        const coreGoals = current.filter(
          (g) => g !== 'least_core' && g !== 'all_readonly',
        );
        if (coreGoals.includes(purpose)) {
          const reduced = coreGoals.filter((g) => g !== purpose);
          nextGoals = reduced.length > 0 ? reduced : ['least_core'];
        } else {
          nextGoals = [...coreGoals, purpose];
        }
      }
      return applyPurposeGoals(
        blueprint,
        selection.versionId,
        selection.method,
        nextGoals,
        Boolean(prev.strictLeastPrivilege),
      ).scopeState;
    });
  };

  const handleToggleStrictLeastPrivilege = (strict: boolean) => {
    if (!blueprint) return;
    setScopeState((prev) => {
      const goals = prev.activeGoals ?? (prev.activePurpose === 'custom' ? [] : [prev.activePurpose]);
      if (prev.activePurpose === 'custom' && goals.length === 0) {
        if (strict) {
          const baselineRole = getBaselineMethodRole(blueprint, selection.method);
          const elevatedIds = getMethodDataCommands(blueprint, selection.method)
            .filter(
              (c) =>
                prev.selectedEndpointIds.has(c.id) &&
                normalizeCommandScopeMeta(c, baselineRole).permissionTier !== 'least_readonly',
            )
            .map((c) => c.id);
          const stripped = setEndpointsInScope(
            prev,
            blueprint,
            selection.versionId,
            selection.method,
            elevatedIds,
            false,
          );
          return { ...stripped, strictLeastPrivilege: true };
        }
        return { ...prev, strictLeastPrivilege: false };
      }
      return applyPurposeGoals(
        blueprint,
        selection.versionId,
        selection.method,
        goals,
        strict,
      ).scopeState;
    });
  };

  const handleAddGapEndpoints = (endpointIds: string[]) => {
    if (!blueprint) return;
    setScopeState((prev) =>
      setEndpointsInScope(
        prev,
        blueprint,
        selection.versionId,
        selection.method,
        endpointIds,
        true,
      ),
    );
  };

  const handleToggleEndpoint = (endpointId: string) => {
    if (!blueprint) return;
    setScopeState((prev) =>
      toggleEndpointInScope(
        prev,
        blueprint,
        selection.versionId,
        selection.method,
        endpointId,
      ),
    );
  };

  const handleSetEndpoints = (endpointIds: string[], checked: boolean) => {
    if (!blueprint) return;
    setScopeState((prev) =>
      setEndpointsInScope(
        prev,
        blueprint,
        selection.versionId,
        selection.method,
        endpointIds,
        checked,
      ),
    );
  };

  const handleResetToLeastPrivilege = () => {
    if (!blueprint) return;
    setScopeState((prev) =>
      resetScopeToLeastPrivilege(
        prev,
        blueprint,
        selection.versionId,
        selection.method,
      ),
    );
  };

  const handleToggleIncludeExtendedFields = (enabled: boolean) => {
    if (!blueprint) return;
    setScopeState((prev) => setIncludeExtendedFieldsInScope(prev, blueprint, enabled));
  };

  const handleToggleCustomSheet = (sheetName: string) => {
    if (!blueprint) return;
    setScopeState((prev) =>
      toggleSheetInScope(
        prev,
        blueprint,
        selection.versionId,
        selection.method,
        sheetName,
      ),
    );
  };

  const handleEnableSheetInScope = (sheetName: string) => {
    if (!blueprint) return;
    setScopeState((prev) =>
      toggleSheetInScope(
        prev,
        blueprint,
        selection.versionId,
        selection.method,
        sheetName,
        true,
      ),
    );
  };

  const handleToggleCustomHeader = (headerId: string) => {
    setScopeState((prev) => toggleHeaderInScope(prev, headerId));
  };

  const handleSetCustomSheetColumns = (rowIds: string[], checked: boolean) => {
    setScopeState((prev) => setSheetHeadersInScope(prev, rowIds, checked));
  };

  const handleChangeReportMode = (mode: ReportMode) => {
    handleSelectionChange({ reportMode: mode });
  };

  const handleSyncScopeToBaseline = () => {
    if (!blueprint) return;
    setScopeState(
      syncScopeToBaseline(blueprint, selection.versionId, selection.method),
    );
  };

  const handleJumpToReportSheet = (sheetName: string) => {
    if (!scopeState.selectedSheetNames.has(sheetName)) {
      handleEnableSheetInScope(sheetName);
    }
    if (
      view &&
      !view.activeTabNames.has(sheetName) &&
      (selection.reportMode === 'general' || selection.reportMode === 'baseline')
    ) {
      handleSelectionChange({ reportMode: 'detailed' });
    }
    setActiveReportSheet(sheetName);
    navigateToPage('report');
  };

  const handleJumpToRawSample = (fileName: string) => {
    // Ensure the endpoint backing this file is enabled so it shows up in Raw Output
    const backing = view?.allMethodDataCommands.find((c) => c.targetFileName === fileName);
    if (backing && !scopeState.selectedEndpointIds.has(backing.id)) {
      handleSetEndpoints([backing.id], true);
    }
    setDeepLinkRawFileName(fileName);
    setDeepLinkRawHighlight(null);
    navigateToPage('raw');
  };

  const handleOpenExactReportRowFromValidate = (target: ExactReportRowTarget) => {
    const targetSummary = getBlueprintSummaryById(target.deviceId);
    const brand = getBrandDisplayName(targetSummary);
    const deviceName = targetSummary.deviceFamily
      .toLowerCase()
      .includes(brand.toLowerCase())
      ? targetSummary.deviceFamily
      : `${brand} ${targetSummary.deviceFamily}`;
    handleSelectGlobalSearchResult({
      id: `val-hdr::${target.deviceId}::${target.sheetName}::${target.columnName}`,
      category: 'header',
      deviceId: targetSummary.id,
      deviceName,
      brand,
      domainLabel: targetSummary.domainId,
      isBlueprintAvailable: true,
      title: target.columnName,
      snippet: target.sheetName,
      target: {
        sheetName: target.sheetName,
        headerId: target.headerId,
        columnName: target.columnName,
      },
      titleLower: target.columnName.toLowerCase(),
      secondaryLower: target.sheetName.toLowerCase(),
      leafKeyLower: '',
      haystackLower: `${target.columnName} ${target.sheetName}`.toLowerCase(),
    });
  };

  const handleJumpToRawFromValidate = (
    deviceId: string,
    fileName: string,
    rawFieldPath?: string,
  ) => {
    const targetSummary = getBlueprintSummaryById(deviceId);
    const brand = getBrandDisplayName(targetSummary);
    const deviceName = targetSummary.deviceFamily
      .toLowerCase()
      .includes(brand.toLowerCase())
      ? targetSummary.deviceFamily
      : `${brand} ${targetSummary.deviceFamily}`;
    const leafKey = rawFieldPath ? extractLeafKeyFromPath(rawFieldPath) : undefined;
    handleSelectGlobalSearchResult({
      id: `val-raw::${deviceId}::${fileName}`,
      category: 'json',
      deviceId: targetSummary.id,
      deviceName,
      brand,
      domainLabel: targetSummary.domainId,
      isBlueprintAvailable: true,
      title: fileName,
      snippet: rawFieldPath || fileName,
      target: {
        fileName,
        leafKey,
      },
      titleLower: fileName.toLowerCase(),
      secondaryLower: (rawFieldPath || '').toLowerCase(),
      leafKeyLower: (leafKey || '').toLowerCase(),
      haystackLower: `${fileName} ${rawFieldPath || ''}`.toLowerCase(),
    });
  };

  const handleJumpToScopeFromValidate = (
    deviceId: string,
    commandId?: string,
    fileName?: string,
  ) => {
    const targetSummary = getBlueprintSummaryById(deviceId);
    const brand = getBrandDisplayName(targetSummary);
    const deviceName = targetSummary.deviceFamily
      .toLowerCase()
      .includes(brand.toLowerCase())
      ? targetSummary.deviceFamily
      : `${brand} ${targetSummary.deviceFamily}`;
    handleSelectGlobalSearchResult({
      id: `val-api::${deviceId}::${commandId || fileName || ''}`,
      category: 'api',
      deviceId: targetSummary.id,
      deviceName,
      brand,
      domainLabel: targetSummary.domainId,
      isBlueprintAvailable: true,
      title: fileName || commandId || '',
      snippet: '',
      target: {
        commandId,
        fileName,
      },
      titleLower: '',
      secondaryLower: '',
      leafKeyLower: '',
      haystackLower: '',
    });
  };

  const handleSelectGlobalSearchResult = (item: GlobalSearchItem) => {
    setPaletteOpen(false);

    // Catalog-only device (no blueprint yet) -> open Device Catalog filtered to it
    if (item.category === 'device' && !item.isBlueprintAvailable) {
      setCatalogSearchQuery(item.target.catalogQuery ?? item.deviceName);
      if (stage === 'wizard' || stage === 'blueprint') {
        setPrevStage(stage);
      }
      setStage('catalog');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const targetSummary = getBlueprintSummaryById(item.deviceId);
    const sameLoadedDevice = Boolean(blueprint && blueprint.id === targetSummary.id);

    // Pick target method (prefer hit's methodId if valid on target blueprint)
    const validTargetMethod =
      item.methodId &&
      targetSummary.collectionMethods.some((m) => m.id === item.methodId)
        ? item.methodId
        : sameLoadedDevice
          ? selection.method
          : targetSummary.collectionMethods[0]?.id ?? selection.method;

    const targetTierId = sameLoadedDevice
      ? selection.tierId
      : (targetSummary.hardwareTiers.find((t) => t.id === 'fa-x' || t.id === 'ps-gen2-t')?.id ??
        targetSummary.hardwareTiers[0].id);

    const targetVersionId = sameLoadedDevice
      ? selection.versionId
      : (targetSummary.versions.find(
          (v) => v.methodSupport[validTargetMethod]?.status !== 'unsupported',
        )?.id ?? targetSummary.versions[0].id);

    const needsContextSwitch =
      !sameLoadedDevice ||
      validTargetMethod !== selection.method ||
      targetVersionId !== selection.versionId;

    // Auto-switch to Detailed mode on api/json/header deep-link jumps so hidden rows/files always render
    const needsDetailedMode =
      item.category === 'api' ||
      item.category === 'json' ||
      item.category === 'header';

    const nextReportMode: ReportMode = needsDetailedMode
      ? 'detailed'
      : sameLoadedDevice
        ? selection.reportMode
        : 'detailed';

    if (needsContextSwitch || !blueprint) {
      // Guard #2: Defer setting highlight state until loadBlueprintById() resolves so 2s timers never expire mid-load
      pendingDeepLinkRef.current = item;
      setDeepLinkCommandId(null);
      setDeepLinkRawFileName(null);
      setDeepLinkRawHighlight(null);
      setDeepLinkHeaderId(null);
      setDeepLinkRequirement(null);
      setSelection({
        domainId: targetSummary.domainId,
        useCase: selection.useCase,
        deviceId: targetSummary.id,
        tierId: targetTierId,
        versionId: targetVersionId,
        method: validTargetMethod,
        reportMode: nextReportMode,
      });
    } else {
      // Target blueprint is already loaded and active: apply highlights & scope immediately
      const resolvedHeaderId =
        item.category === 'header'
          ? (() => {
              if (
                item.target.headerId &&
                blueprint.reportHeaders.some((h) => h.id === item.target.headerId)
              ) {
                return item.target.headerId;
              }
              if (item.target.sheetName && item.target.columnName) {
                const sLower = item.target.sheetName.toLowerCase();
                const cLower = item.target.columnName.toLowerCase();
                const found =
                  blueprint.reportHeaders.find(
                    (h) =>
                      h.reportName === item.target.sheetName &&
                      h.columnName === item.target.columnName,
                  ) ??
                  blueprint.reportHeaders.find(
                    (h) =>
                      h.reportName.toLowerCase() === sLower &&
                      h.columnName.toLowerCase() === cLower,
                  );
                return found?.id ?? item.target.headerId ?? null;
              }
              return item.target.headerId ?? null;
            })()
          : null;
      const resolvedCommandId =
        item.category === 'api'
          ? (() => {
              if (item.target.commandId) return item.target.commandId;
              if (item.target.fileName) {
                const fLower = item.target.fileName.toLowerCase();
                const found = getMethodDataCommands(blueprint, validTargetMethod).find(
                  (c) =>
                    c.targetFileName.toLowerCase() === fLower ||
                    (c.cliOutputFileName &&
                      c.cliOutputFileName.toLowerCase() === fLower),
                );
                return found?.id ?? null;
              }
              return null;
            })()
          : null;
      setDeepLinkCommandId(resolvedCommandId);
      setDeepLinkRawFileName(item.category === 'json' ? (item.target.fileName ?? null) : null);
      setDeepLinkRawHighlight(
        item.category === 'json'
          ? (item.target.leafKey ?? item.target.textLine ?? null)
          : null,
      );
      setDeepLinkHeaderId(resolvedHeaderId);
      setDeepLinkRequirement(
        item.category === 'requirement'
          ? {
              section: item.target.requirementSection ?? 'prereqs',
              term: item.target.requirementTerm,
            }
          : null,
      );
      if (needsDetailedMode && selection.reportMode !== 'detailed') {
        setSelection((prev) => ({ ...prev, reportMode: 'detailed' }));
      }
      if (needsDetailedMode) {
        setScopeState((prev) => {
          let updated = setIncludeExtendedFieldsInScope(
            prev,
            blueprint,
            true,
          );
          const idsToEnable: string[] = [];
          if (item.target.commandId) idsToEnable.push(item.target.commandId);
          if (item.target.fileName) {
            for (const mc of getMethodDataCommands(blueprint, validTargetMethod)) {
              if (mc.targetFileName === item.target.fileName) idsToEnable.push(mc.id);
            }
          }
          if (idsToEnable.length > 0) {
            updated = setEndpointsInScope(
              updated,
              blueprint,
              targetVersionId,
              validTargetMethod,
              idsToEnable,
              true,
            );
          }
          if (item.target.sheetName && !updated.selectedSheetNames.has(item.target.sheetName)) {
            updated = toggleSheetInScope(
              updated,
              blueprint,
              targetVersionId,
              validTargetMethod,
              item.target.sheetName,
              true,
            );
          }
          return updated;
        });
      }
      if (item.target.sheetName) {
        setActiveReportSheet(item.target.sheetName);
      }
    }

    const destinationPage: PageId =
      item.category === 'api'
        ? 'scope'
        : item.category === 'json'
          ? 'raw'
          : item.category === 'header'
            ? 'report'
            : item.category === 'requirement'
              ? 'requirements'
              : 'requirements';

    setWizardCompletedOnce(true);
    setStage('blueprint');
    setActivePage(destinationPage);
    if (destinationPage === 'requirements' || item.category === 'device') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeScopeLabel = useMemo(() => {
    const goals = scopeState.activeGoals;
    const baseLabel =
      goals && goals.length > 1
        ? goals.map((g) => COLLECTION_PURPOSE_META[g].shortLabel).join(' + ')
        : scopeState.activePurpose === 'custom'
          ? 'Custom Scope'
          : COLLECTION_PURPOSE_META[scopeState.activePurpose].label;
    return scopeState.strictLeastPrivilege
      ? `${baseLabel} (Strict Least-Privilege)`
      : baseLabel;
  }, [scopeState.activeGoals, scopeState.activePurpose, scopeState.strictLeastPrivilege]);

  const activeDomain =
    DOMAINS.find((d) => d.id === selection.domainId) ?? DOMAINS[0];
  const activeTierSummary =
    activeSummary.hardwareTiers.find((t) => t.id === selection.tierId) ??
    activeSummary.hardwareTiers[0];
  const activeVersionSummary =
    activeSummary.versions.find((v) => v.id === selection.versionId) ??
    activeSummary.versions[0];
  const activeMethodSummary =
    activeSummary.collectionMethods.find((m) => m.id === selection.method) ??
    activeSummary.collectionMethods[0];
  const brandLabel = getBrandDisplayName(activeSummary);
  const modelLabel = getDeviceModelDisplay(activeSummary, activeTierSummary);
  const pathSegments: { step: number; label: string }[] = [
    { step: 1, label: activeDomain.shortLabel },
    { step: 2, label: brandLabel },
    { step: 3, label: modelLabel },
    { step: 4, label: view?.version.shortLabel ?? activeVersionSummary?.shortLabel ?? '' },
    { step: 5, label: view?.methodMeta.shortLabel ?? activeMethodSummary?.shortLabel ?? '' },
  ];

  const isManualRunbook = view ? view.methodMeta.scriptConfig.mode === 'manual-runbook' : false;
  const getPageLabel = (page: { id: PageId; label: string }) =>
    page.id === 'scripts' ? (isManualRunbook ? 'Runbook' : 'Scripts') : page.label;

  const currentPageIndex = PAGES.findIndex((p) => p.id === activePage);
  const prevPage = currentPageIndex > 0 ? PAGES[currentPageIndex - 1] : null;
  const nextPage =
    currentPageIndex < PAGES.length - 1 ? PAGES[currentPageIndex + 1] : null;

  const modeBadgeLabel =
    selection.reportMode === 'baseline'
      ? 'Baseline'
      : selection.reportMode === 'general'
        ? 'General'
        : selection.reportMode === 'detailed'
          ? 'Detailed'
          : 'Custom';

  const scriptsBadgeLabel = isManualRunbook ? 'Manual' : '2 Files';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      {/* Precision Workbench 2-Row Sticky Glass Header */}
      <header className="wb-header sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80">
        {/* Row 1 — Utility Bar (54px) */}
        <div
          className={`mx-auto flex h-[54px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 ${
            stage === 'blueprint' ? 'border-b border-slate-200/60 dark:border-slate-800/70' : ''
          }`}
        >
          {/* Left: Refined Brand Emblem + Live Catalog Count Pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (stage !== 'wizard') {
                  setWizardStep(1);
                  setStage('wizard');
                }
              }}
              className={`group flex items-center gap-2.5 text-left ${
                stage !== 'wizard' ? 'cursor-pointer' : ''
              }`}
              title={stage !== 'wizard' ? 'Back to Blueprint Wizard' : undefined}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs ring-1 ring-inset ring-white/20 transition-transform group-hover:scale-[1.03]">
                <Database className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
                InfraBlueprint
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenCatalog}
              title="View live blueprints in Device Catalog"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-emerald-700 transition-colors hover:bg-emerald-100/80 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950 cursor-pointer"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>{BLUEPRINT_SUMMARIES.length} Live</span>
            </button>
          </div>

          {/* Center: Interactive 5-Step Breadcrumb Path Pill */}
          {stage === 'blueprint' && (
            <div className="hidden lg:flex items-center gap-1.5 min-w-0">
              <div
                aria-label="Active Blueprint Path"
                className="flex items-center gap-1 truncate rounded-full border border-slate-200/90 bg-slate-100/70 px-3 py-1 text-xs font-medium text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300 dark:shadow-none"
              >
                {pathSegments.map((seg, idx) => (
                  <span key={seg.step} className="inline-flex items-center gap-1 min-w-0">
                    {idx > 0 && (
                      <ChevronRight
                        className="h-3 w-3 shrink-0 text-slate-400/80 dark:text-slate-600"
                        aria-hidden="true"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setWizardStep(seg.step);
                        setStage('wizard');
                      }}
                      title={`Jump to Step ${seg.step}: ${seg.label}`}
                      className={`truncate rounded px-1 py-0.5 transition-colors hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-300 cursor-pointer ${
                        idx === 2 ? 'font-semibold text-slate-900 dark:text-slate-100' : ''
                      }`}
                    >
                      {seg.label}
                    </button>
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setWizardStep(1);
                  setStage('wizard');
                }}
                title="Change device, OS version, or collection method in Wizard"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
              >
                <SlidersHorizontal className="h-3 w-3 text-slate-400" />
                <span>Configure</span>
              </button>
            </div>
          )}

          {/* Right: Ctrl+K Quick Device Switcher + Device Catalog + Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {stage === 'blueprint' && (
              <button
                type="button"
                onClick={() => {
                  setWizardStep(1);
                  setStage('wizard');
                }}
                className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                <span>Change</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search APIs, JSON, headers, traps, and devices (Ctrl+K)"
              title="Global Scoped Search — APIs, JSON keys, headers, traps & devices (Ctrl+K / ⌘K)"
              className="group inline-flex items-center gap-2 rounded-lg border border-slate-200/90 bg-slate-50/90 px-2.5 py-1.5 text-xs text-slate-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all hover:border-indigo-300 hover:bg-white hover:text-slate-800 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400 dark:shadow-none dark:hover:border-indigo-700/80 dark:hover:bg-slate-900 dark:hover:text-slate-200 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors" />
              <span className="hidden sm:inline font-medium">
                Search APIs, JSON, headers...
              </span>
              <kbd className="wb-kbd border border-slate-200/90 bg-white font-mono text-slate-500 group-hover:border-indigo-200 group-hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-400 dark:group-hover:border-indigo-800 dark:group-hover:text-indigo-300">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleOpenNewDeviceGuide}
              title="New Device Discovery Guide — zero-clue starter playbook & worksheet for researching a brand-new device"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors cursor-pointer ${
                stage === 'new-device'
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                  : 'border-slate-200/90 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300'
              }`}
            >
              <Compass className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden md:inline">New Device</span>
            </button>

            <button
              type="button"
              onClick={handleOpenValidateWorkbench}
              title="100% Local Validate Workbench — Capture Preflight, Local Mirror & Header .xlsx Linter (Zero Uploads)"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors cursor-pointer ${
                stage === 'validate'
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-slate-200/90 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Validate</span>
              {localValidateFiles.length > 0 && (
                <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-emerald-600 px-1.5 py-0.2 text-[10px] font-bold tabular-nums text-white">
                  {localValidateFiles.length}
                </span>
              )}
            </button>

            {stage !== 'catalog' && (
              <button
                type="button"
                onClick={handleOpenCatalog}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 cursor-pointer"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">Device Catalog</span>
                <span className="sm:hidden">Catalog</span>
                {deviceRequests.length > 0 && (
                  <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] font-bold tabular-nums text-white">
                    {deviceRequests.length}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-600 shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Row 2 — Precision 8-Tab Navigation Strip (44px) */}
        {stage === 'blueprint' && (
          <nav
            aria-label="Blueprint Page Navigation"
            className="wb-no-scrollbar mx-auto flex h-[44px] max-w-[1440px] items-stretch gap-1 overflow-x-auto px-4 sm:px-6"
          >
            {PAGES.map((page) => {
              const isActive = activePage === page.id;
              let badge: string | null = null;
              if (view && page.id === 'scope') {
                badge = `${view.activePermissions.selectedCount}/${view.activePermissions.totalCount}`;
              }
              if (page.id === 'report') badge = modeBadgeLabel;
              if (view && page.id === 'raw') badge = String(view.syntheticFiles.length);
              if (view && page.id === 'scripts') badge = scriptsBadgeLabel;
              if (page.id === 'validate' && localValidateFiles.length > 0) {
                badge = String(localValidateFiles.length);
              }

              const badgeToneClass = isActive
                ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-950/80 dark:text-indigo-300 dark:ring-indigo-800/70'
                : 'bg-slate-100/90 text-slate-500 dark:bg-slate-800/80 dark:text-slate-400';

              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => navigateToPage(page.id)}
                  className={`relative inline-flex shrink-0 items-center gap-1.5 px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span>{getPageLabel(page)}</span>
                  {badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums leading-none ${badgeToneClass}`}
                    >
                      {badge}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-2 bottom-0 left-2 h-[2px] rounded-t-full transition-all ${
                      isActive
                        ? 'bg-indigo-600 opacity-100 dark:bg-indigo-400'
                        : 'bg-slate-300 opacity-0 dark:bg-slate-700'
                    }`}
                  />
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Stage 1: Guided 5-Step Wizard OR Stage 2: Blueprint Page OR Stage 3: Device Catalog OR Stage 4: Local Validate Workbench */}
      {stage === 'new-device' ? (
        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          <Suspense fallback={<PageLoadingFallback label="Loading New Device Discovery Guide…" />}>
            <NewDeviceDiscoveryPage
              backLabel={prevStage === 'blueprint' ? 'Back to Blueprint' : 'Back to Wizard'}
              onBack={handleBackFromNewDeviceGuide}
            />
          </Suspense>
        </main>
      ) : stage === 'validate' ? (
        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          <Suspense fallback={<PageLoadingFallback label="Loading Validate Workbench…" />}>
            <ValidatePage
              view={null}
              backLabel={prevStage === 'blueprint' ? 'Back to Blueprint' : 'Back to Wizard'}
              onBack={handleBackFromValidateWorkbench}
              recentDevices={recentDevices}
              onRecordRecentDevice={handleRecordRecentDevice}
              onOpenExactReportRow={handleOpenExactReportRowFromValidate}
              onJumpToRawFile={handleJumpToRawFromValidate}
              onJumpToScopeCommand={handleJumpToScopeFromValidate}
              localFiles={localValidateFiles}
              onSetLocalFiles={setLocalValidateFiles}
              localLintResult={localLintResult}
              onSetLocalLintResult={setLocalLintResult}
              localLintWbBuffer={localLintWbBuffer}
              onSetLocalLintWbBuffer={setLocalLintWbBuffer}
            />
          </Suspense>
        </main>
      ) : stage === 'catalog' ? (
        <Suspense
          fallback={
            <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
              <PageLoadingFallback label="Loading Device Catalog…" />
            </main>
          }
        >
          <DeviceCatalogPage
            backLabel={prevStage === 'blueprint' ? 'Back to Blueprint' : 'Back to Wizard'}
            requests={deviceRequests}
            initialSearchQuery={catalogSearchQuery}
            onConsumeInitialSearch={() => setCatalogSearchQuery(null)}
            onBack={handleBackFromCatalog}
            onOpenBlueprint={handleOpenBlueprintFromCatalog}
            onOpenNewDeviceGuide={handleOpenNewDeviceGuide}
            onUpsertRequest={handleUpsertDeviceRequest}
            onDeleteRequest={handleDeleteDeviceRequest}
            onClearRequests={handleClearDeviceRequests}
          />
        </Suspense>
      ) : stage === 'wizard' ? (
        <WizardView
          step={wizardStep}
          selection={selection}
          blueprint={activeSummary}
          allBlueprints={BLUEPRINT_SUMMARIES}
          allStepsUnlocked={wizardCompletedOnce}
          onStepChange={setWizardStep}
          onChangeSelection={handleSelectionChange}
          onFinish={handleFinishWizard}
          onSkipToDefault={handleSkipToDefault}
          onOpenCatalog={handleOpenCatalog}
          onOpenQuickSearch={() => setPaletteOpen(true)}
          recentDevices={recentDevices}
          onSelectRecentDevice={handleOpenBlueprintFromCatalog}
        />
      ) : !view ? (
        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          {blueprintLoadError ? (
            <div className="wb-card flex flex-col items-center justify-center rounded-xl border border-rose-200 px-6 py-16 text-center space-y-3 dark:border-rose-900/70">
              <AlertTriangle className="h-6 w-6 text-rose-500" />
              <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                Could not load {brandLabel} {activeSummary.deviceFamily}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {blueprintLoadError}
              </p>
              <button
                type="button"
                onClick={() => setBlueprintReloadNonce((n) => n + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            <PageLoadingFallback
              label={`Loading ${brandLabel} ${activeSummary.deviceFamily} blueprint…`}
            />
          )}
        </main>
      ) : (
        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          {activePage === 'scope' && (
            <ScopeAndApisPage
              view={view}
              selection={selection}
              scopeState={scopeState}
              highlightCommandId={deepLinkCommandId}
              onConsumeHighlight={() => setDeepLinkCommandId(null)}
              onApplyPurpose={handleApplyPurpose}
              onToggleGoal={handleToggleGoal}
              onToggleStrictLeastPrivilege={handleToggleStrictLeastPrivilege}
              onAddGapEndpoints={handleAddGapEndpoints}
              onSwitchMethod={(method) => handleSelectionChange({ method })}
              onToggleEndpoint={handleToggleEndpoint}
              onSetEndpoints={handleSetEndpoints}
              onToggleIncludeExtendedFields={handleToggleIncludeExtendedFields}
              onResetToLeastPrivilege={handleResetToLeastPrivilege}
              onSyncScopeToBaseline={handleSyncScopeToBaseline}
              onViewRequirements={() => navigateToPage('requirements')}
              onViewRawSample={handleJumpToRawSample}
              onViewReportSheet={handleJumpToReportSheet}
            />
          )}

          {activePage === 'requirements' && (
            <RequirementsPage
              view={view}
              selection={selection}
              highlightTarget={deepLinkRequirement}
              onConsumeHighlight={() => setDeepLinkRequirement(null)}
              onSwitchMethod={(method) => handleSelectionChange({ method })}
              onRemoveEndpoint={handleToggleEndpoint}
              onResetToLeastPrivilege={handleResetToLeastPrivilege}
            />
          )}

          {activePage === 'report' && (
            <Suspense fallback={<PageLoadingFallback label="Loading Report & Excel Mapping…" />}>
              <ReportPage
                view={view}
                selection={selection}
                activeSheet={activeReportSheet}
                customEnabledSheets={scopeState.selectedSheetNames}
                customSelectedHeaderIds={scopeState.selectedHeaderIds}
                includeExtendedFields={scopeState.includeExtendedFields}
                highlightHeaderId={deepLinkHeaderId}
                onConsumeHighlightHeader={() => setDeepLinkHeaderId(null)}
                onSelectSheet={setActiveReportSheet}
                onChangeReportMode={handleChangeReportMode}
                onToggleCustomSheet={handleToggleCustomSheet}
                onEnableSheetInScope={handleEnableSheetInScope}
                onToggleCustomHeader={handleToggleCustomHeader}
                onSetCustomSheetColumns={handleSetCustomSheetColumns}
                onToggleIncludeExtendedFields={handleToggleIncludeExtendedFields}
                onSyncScopeToBaseline={handleSyncScopeToBaseline}
                onRemoveEndpoint={handleToggleEndpoint}
                onResetToLeastPrivilege={handleResetToLeastPrivilege}
                onViewRequirements={() => navigateToPage('requirements')}
              />
            </Suspense>
          )}

          {activePage === 'raw' && (
            <Suspense fallback={<PageLoadingFallback label="Loading Raw Output samples…" />}>
              <RawOutputPage
                view={view}
                selection={selection}
                activeScopeLabel={activeScopeLabel}
                initialFileName={deepLinkRawFileName}
                initialHighlightTerm={deepLinkRawHighlight}
                onConsumeInitialFile={() => {
                  setDeepLinkRawFileName(null);
                  setDeepLinkRawHighlight(null);
                }}
              />
            </Suspense>
          )}

          {activePage === 'architecture' && (
            <Suspense fallback={<PageLoadingFallback label="Loading Architecture diagrams…" />}>
              <ArchitecturePage
                view={view}
                selection={selection}
                onJumpToReportSheet={handleJumpToReportSheet}
              />
            </Suspense>
          )}

          {activePage === 'scripts' && (
            <Suspense fallback={<PageLoadingFallback label="Loading Collector Scripts…" />}>
              <ScriptsPage
                view={view}
                selection={selection}
                activeScopeLabel={activeScopeLabel}
              />
            </Suspense>
          )}

          {activePage === 'validate' && (
            <Suspense fallback={<PageLoadingFallback label="Loading Validate Workspace…" />}>
              <ValidatePage
                view={view}
                selection={selection}
                recentDevices={recentDevices}
                onRecordRecentDevice={handleRecordRecentDevice}
                onOpenExactReportRow={handleOpenExactReportRowFromValidate}
                onJumpToRawFile={handleJumpToRawFromValidate}
                onJumpToScopeCommand={handleJumpToScopeFromValidate}
                localFiles={localValidateFiles}
                onSetLocalFiles={setLocalValidateFiles}
                localLintResult={localLintResult}
                onSetLocalLintResult={setLocalLintResult}
                localLintWbBuffer={localLintWbBuffer}
                onSetLocalLintWbBuffer={setLocalLintWbBuffer}
              />
            </Suspense>
          )}

          {/* Polished Footer Previous / Next Controls */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-5 text-xs dark:border-slate-800/80">
            <div>
              {prevPage && (
                <button
                  type="button"
                  onClick={() => navigateToPage(prevPage.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 font-semibold text-slate-700 shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-slate-400" />
                  <span>{getPageLabel(prevPage)}</span>
                </button>
              )}
            </div>
            <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
              {currentPageIndex + 1} / {PAGES.length}
            </span>
            <div>
              {nextPage && (
                <button
                  type="button"
                  onClick={() => navigateToPage(nextPage.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-indigo-200/90 bg-indigo-50/70 px-3 py-1.5 font-semibold text-indigo-700 transition-colors hover:border-indigo-300 hover:bg-indigo-100/80 dark:border-indigo-800/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:border-indigo-700 dark:hover:bg-indigo-950 cursor-pointer"
                >
                  <span>Next: {getPageLabel(nextPage)}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </main>
      )}

      {/* Global Ctrl+K / Cmd+K Scoped Search Modal */}
      <GlobalSearchModal
        open={paletteOpen}
        activeDeviceId={stage === 'blueprint' ? activeSummary.id : undefined}
        activeDeviceName={stage === 'blueprint' ? `${brandLabel} ${activeSummary.deviceFamily}` : undefined}
        onClose={() => setPaletteOpen(false)}
        onSelectResult={handleSelectGlobalSearchResult}
      />
    </div>
  );
}

export default App;
