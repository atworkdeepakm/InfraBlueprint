import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Database,
  LayoutGrid,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import {
  BLUEPRINTS,
  DOMAINS,
  getBlueprintById,
  getBrandDisplayName,
  getDeviceModelDisplay,
} from './data/registry';
import {
  readDeviceRequests,
  writeDeviceRequests,
  type DeviceRequestItem,
} from './data/deviceCatalogDirectory';
import type {
  CollectionPurpose,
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
import { ApiScopePage } from './components/ApiScopePage';
import { RequirementsPage } from './components/RequirementsPage';
import { ReportPage } from './components/ReportPage';
import { CommandsPage } from './components/CommandsPage';
import { RawOutputPage } from './components/RawOutputPage';
import { ArchitecturePage } from './components/ArchitecturePage';
import { ScriptsPage } from './components/ScriptsPage';
import { ValidatePage } from './components/ValidatePage';
import { LocalValidateWorkbench } from './components/LocalValidateWorkbench';
import type { LocalRawFile } from './utils/validation/preflightChecker';
import type { HeaderLintResult } from './utils/validation/headerLinter';
import { DeviceCatalogPage } from './components/DeviceCatalogPage';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import type { GlobalSearchItem } from './utils/globalSearchIndex';
import type { IngestedBundle } from './utils/validation/bundleIngestor';
import {
  getValidationTabBadge,
  reconcileCaptureBundle,
} from './utils/validation/captureReconciler';

export type PageId =
  | 'scope'
  | 'requirements'
  | 'report'
  | 'commands'
  | 'raw'
  | 'architecture'
  | 'scripts'
  | 'validate';

const PAGES: { id: PageId; label: string }[] = [
  { id: 'scope', label: 'API & Scope' },
  { id: 'requirements', label: 'Requirements' },
  { id: 'report', label: 'Report' },
  { id: 'commands', label: 'Commands / APIs' },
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

  const initialBlueprint = BLUEPRINTS[0];
  const defaultTierId =
    initialBlueprint.hardwareTiers.find((t) => t.id === 'fa-x')?.id ??
    initialBlueprint.hardwareTiers[0].id;

  const [stage, setStage] = useState<'wizard' | 'blueprint' | 'catalog' | 'validate'>('wizard');
  const [prevStage, setPrevStage] = useState<'wizard' | 'blueprint'>('wizard');
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [wizardCompletedOnce, setWizardCompletedOnce] = useState<boolean>(false);
  const [activePage, setActivePage] = useState<PageId>('requirements');
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [deviceRequests, setDeviceRequests] = useState<DeviceRequestItem[]>(() =>
    readDeviceRequests(),
  );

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

  const [selection, setSelection] = useState<SelectionState>({
    domainId: 'storage_san',
    useCase: 'pre_migration',
    deviceId: initialBlueprint.id,
    tierId: defaultTierId,
    versionId: initialBlueprint.versions[0].id,
    method: 'rest_v2',
    reportMode: 'detailed',
  });

  const [scopeState, setScopeState] = useState<ScopeSelectionState>(() =>
    buildInitialScopeState(
      initialBlueprint,
      initialBlueprint.versions[0].id,
      'rest_v2',
    ),
  );
  const [activeReportSheet, setActiveReportSheet] = useState<string>('Systeminfo');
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
  const [validationBundle, setValidationBundle] = useState<IngestedBundle | null>(null);
  const [validationReconcileMode, setValidationReconcileMode] = useState<
    'active_scope' | 'full_catalog'
  >('active_scope');
  // 100% transient in-RAM local Validate workbench state (NEVER persisted to localStorage)
  const [localValidateFiles, setLocalValidateFiles] = useState<LocalRawFile[]>([]);
  const [localLintResult, setLocalLintResult] = useState<HeaderLintResult | null>(null);
  const [localLintWbBuffer, setLocalLintWbBuffer] = useState<{
    name: string;
    buffer: ArrayBuffer;
  } | null>(null);

  const blueprint = useMemo(
    () => getBlueprintById(selection.deviceId),
    [selection.deviceId],
  );

  // Clear loaded local validation bundle cleanly whenever the user switches to a different Device
  useEffect(() => {
    setValidationBundle(null);
  }, [blueprint.id]);

  // Reset unified scope cleanly whenever Device, Version Track, or Collection Method changes
  useEffect(() => {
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
      setActiveReportSheet(
        pending.target.sheetName ?? blueprint.reportTabs[0]?.reportName ?? '',
      );
      return;
    }

    setScopeState(nextScope);
    setActiveReportSheet(blueprint.reportTabs[0]?.reportName ?? '');
    setDeepLinkRawFileName(null);
    setDeepLinkRawHighlight(null);
    setDeepLinkCommandId(null);
    setDeepLinkHeaderId(null);
    setDeepLinkRequirement(null);
  }, [blueprint, selection.versionId, selection.method]);

  const view = useMemo(
    () =>
      resolveBlueprintView(blueprint, selection, {
        enabledSheets: scopeState.selectedSheetNames,
        selectedHeaderIds: scopeState.selectedHeaderIds,
        scopeState,
      }),
    [blueprint, selection, scopeState],
  );

  const validationReconcile = useMemo(() => {
    if (!validationBundle) return null;
    return reconcileCaptureBundle(validationBundle, view, validationReconcileMode);
  }, [validationBundle, view, validationReconcileMode]);

  const validationBadge = useMemo(
    () => getValidationTabBadge(validationReconcile),
    [validationReconcile],
  );

  useEffect(() => {
    if (
      view.reportTabs.length > 0 &&
      !view.activeTabNames.has(activeReportSheet)
    ) {
      setActiveReportSheet(view.reportTabs[0].spec.reportName);
    }
  }, [view.activeTabNames, view.reportTabs, activeReportSheet]);

  const clearUrlHash = () => {
    try {
      if (
        typeof window !== 'undefined' &&
        window.location &&
        window.location.hash &&
        typeof window.history?.replaceState === 'function'
      ) {
        window.history.replaceState(
          null,
          '',
          window.location.pathname + window.location.search,
        );
      }
    } catch {
      // ignore restricted history contexts (e.g. opaque/sandboxed origins)
    }
  };

  useEffect(() => {
    clearUrlHash();
  }, [stage, activePage, wizardStep]);

  const scrollTop = () => {
    clearUrlHash();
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
      deviceId: initialBlueprint.id,
      tierId: defaultTierId,
      versionId: initialBlueprint.versions[0].id,
      method: 'rest_v2',
      reportMode: 'detailed',
    });
    setWizardCompletedOnce(true);
    setStage('blueprint');
    setActivePage('requirements');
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
    const targetBp = getBlueprintById(blueprintId);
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
    setScopeState((prev) => setIncludeExtendedFieldsInScope(prev, blueprint, enabled));
  };

  const handleToggleCustomSheet = (sheetName: string) => {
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
    setScopeState(
      syncScopeToBaseline(blueprint, selection.versionId, selection.method),
    );
  };

  const handleJumpToReportSheet = (sheetName: string) => {
    if (!scopeState.selectedSheetNames.has(sheetName)) {
      handleEnableSheetInScope(sheetName);
    }
    if (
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
    const backing = view.allMethodDataCommands.find((c) => c.targetFileName === fileName);
    if (backing && !scopeState.selectedEndpointIds.has(backing.id)) {
      handleSetEndpoints([backing.id], true);
    }
    setDeepLinkRawFileName(fileName);
    setDeepLinkRawHighlight(null);
    navigateToPage('raw');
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

    const targetBp = getBlueprintById(item.deviceId);
    const sameDevice = targetBp.id === blueprint.id;

    // Pick target method (prefer hit's methodId if valid on target blueprint)
    const validTargetMethod =
      item.methodId &&
      targetBp.collectionMethods.some((m) => m.id === item.methodId)
        ? item.methodId
        : sameDevice
          ? selection.method
          : targetBp.collectionMethods[0]?.id ?? selection.method;

    const targetTierId = sameDevice
      ? selection.tierId
      : (targetBp.hardwareTiers.find((t) => t.id === 'fa-x' || t.id === 'ps-gen2-t')?.id ??
        targetBp.hardwareTiers[0].id);

    const targetVersionId = sameDevice
      ? selection.versionId
      : (targetBp.versions.find(
          (v) => v.methodSupport[validTargetMethod]?.status !== 'unsupported',
        )?.id ?? targetBp.versions[0].id);

    const needsContextSwitch =
      !sameDevice ||
      validTargetMethod !== selection.method ||
      targetVersionId !== selection.versionId;

    // Auto-switch to Detailed mode on api/json/header deep-link jumps so hidden rows/files always render
    const needsDetailedMode =
      item.category === 'api' ||
      item.category === 'json' ||
      item.category === 'header';

    const nextReportMode: ReportMode = needsDetailedMode
      ? 'detailed'
      : sameDevice
        ? selection.reportMode
        : 'detailed';

    // Set transient highlight targets for the destination page
    setDeepLinkCommandId(item.category === 'api' ? (item.target.commandId ?? null) : null);
    setDeepLinkRawFileName(item.category === 'json' ? (item.target.fileName ?? null) : null);
    setDeepLinkRawHighlight(
      item.category === 'json'
        ? (item.target.leafKey ?? item.target.textLine ?? null)
        : null,
    );
    setDeepLinkHeaderId(item.category === 'header' ? (item.target.headerId ?? null) : null);
    setDeepLinkRequirement(
      item.category === 'requirement'
        ? {
            section: item.target.requirementSection ?? 'prereqs',
            term: item.target.requirementTerm,
          }
        : null,
    );

    if (needsContextSwitch) {
      pendingDeepLinkRef.current = item;
      setSelection({
        domainId: targetBp.domainId,
        useCase: selection.useCase,
        deviceId: targetBp.id,
        tierId: targetTierId,
        versionId: targetVersionId,
        method: validTargetMethod,
        reportMode: nextReportMode,
      });
    } else {
      if (needsDetailedMode && selection.reportMode !== 'detailed') {
        setSelection((prev) => ({ ...prev, reportMode: 'detailed' }));
      }
      if (needsDetailedMode) {
        setScopeState((prev) => {
          let updated = setIncludeExtendedFieldsInScope(
            prev,
            targetBp,
            true,
          );
          const idsToEnable: string[] = [];
          if (item.target.commandId) idsToEnable.push(item.target.commandId);
          if (item.target.fileName) {
            for (const mc of getMethodDataCommands(targetBp, validTargetMethod)) {
              if (mc.targetFileName === item.target.fileName) idsToEnable.push(mc.id);
            }
          }
          if (idsToEnable.length > 0) {
            updated = setEndpointsInScope(
              updated,
              targetBp,
              targetVersionId,
              validTargetMethod,
              idsToEnable,
              true,
            );
          }
          if (item.target.sheetName && !updated.selectedSheetNames.has(item.target.sheetName)) {
            updated = toggleSheetInScope(
              updated,
              targetBp,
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
        ? 'commands'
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
  const brandLabel = getBrandDisplayName(blueprint);
  const modelLabel = getDeviceModelDisplay(blueprint, view.tier);
  const pathSegments: { step: number; label: string }[] = [
    { step: 1, label: activeDomain.shortLabel },
    { step: 2, label: brandLabel },
    { step: 3, label: modelLabel },
    { step: 4, label: view.version.shortLabel },
    { step: 5, label: view.methodMeta.shortLabel },
  ];

  const isManualRunbook = view.methodMeta.scriptConfig.mode === 'manual-runbook';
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
              <span>{BLUEPRINTS.length} Live</span>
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
              if (page.id === 'scope') {
                badge = `${view.activePermissions.selectedCount}/${view.activePermissions.totalCount}`;
              }
              if (page.id === 'report') badge = modeBadgeLabel;
              if (page.id === 'commands') {
                badge = `${view.activePermissions.selectedCount}/${view.activePermissions.totalCount}`;
              }
              if (page.id === 'raw') badge = String(view.syntheticFiles.length);
              if (page.id === 'scripts') badge = scriptsBadgeLabel;
              if (page.id === 'validate' && validationBadge) {
                badge = validationBadge.label;
              }

              const badgeToneClass =
                page.id === 'validate' && validationBadge
                  ? validationBadge.tone === 'emerald'
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800/60'
                    : validationBadge.tone === 'amber'
                      ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800/60'
                      : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-950/70 dark:text-rose-300 dark:ring-rose-800/60'
                  : isActive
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
      {stage === 'validate' ? (
        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          <LocalValidateWorkbench
            files={localValidateFiles}
            onSetFiles={setLocalValidateFiles}
            lintResult={localLintResult}
            onSetLintResult={setLocalLintResult}
            lintWorkbookBuffer={localLintWbBuffer}
            onSetLintWorkbookBuffer={setLocalLintWbBuffer}
            backLabel={prevStage === 'blueprint' ? 'Back to Blueprint' : 'Back to Wizard'}
            onBack={handleBackFromValidateWorkbench}
          />
        </main>
      ) : stage === 'catalog' ? (
        <DeviceCatalogPage
          blueprints={BLUEPRINTS}
          backLabel={prevStage === 'blueprint' ? 'Back to Blueprint' : 'Back to Wizard'}
          requests={deviceRequests}
          initialSearchQuery={catalogSearchQuery}
          onConsumeInitialSearch={() => setCatalogSearchQuery(null)}
          onBack={handleBackFromCatalog}
          onOpenBlueprint={handleOpenBlueprintFromCatalog}
          onUpsertRequest={handleUpsertDeviceRequest}
          onDeleteRequest={handleDeleteDeviceRequest}
          onClearRequests={handleClearDeviceRequests}
        />
      ) : stage === 'wizard' ? (
        <WizardView
          step={wizardStep}
          selection={selection}
          blueprint={blueprint}
          allBlueprints={BLUEPRINTS}
          allStepsUnlocked={wizardCompletedOnce}
          onStepChange={setWizardStep}
          onChangeSelection={handleSelectionChange}
          onFinish={handleFinishWizard}
          onSkipToDefault={handleSkipToDefault}
          onOpenCatalog={handleOpenCatalog}
          onOpenQuickSearch={() => setPaletteOpen(true)}
        />
      ) : (
        <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          {activePage === 'scope' && (
            <ApiScopePage
              view={view}
              selection={selection}
              scopeState={scopeState}
              onApplyPurpose={handleApplyPurpose}
              onToggleGoal={handleToggleGoal}
              onToggleStrictLeastPrivilege={handleToggleStrictLeastPrivilege}
              onAddGapEndpoints={handleAddGapEndpoints}
              onSwitchMethod={(method) => handleSelectionChange({ method })}
              onToggleEndpoint={handleToggleEndpoint}
              onSetEndpoints={handleSetEndpoints}
              onToggleIncludeExtendedFields={handleToggleIncludeExtendedFields}
              onResetToLeastPrivilege={handleResetToLeastPrivilege}
              onViewRequirements={() => navigateToPage('requirements')}
              onViewRawSample={handleJumpToRawSample}
              onViewInReport={handleJumpToReportSheet}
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
          )}

          {activePage === 'commands' && (
            <CommandsPage
              view={view}
              selection={selection}
              highlightCommandId={deepLinkCommandId}
              onConsumeHighlight={() => setDeepLinkCommandId(null)}
              onSwitchMethod={(method) => handleSelectionChange({ method })}
              onToggleEndpoint={handleToggleEndpoint}
              onConfigureScope={() => navigateToPage('scope')}
              onViewRawSample={handleJumpToRawSample}
              onViewReportSheet={handleJumpToReportSheet}
            />
          )}

          {activePage === 'raw' && (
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
          )}

          {activePage === 'architecture' && (
            <ArchitecturePage
              view={view}
              selection={selection}
              onJumpToReportSheet={handleJumpToReportSheet}
            />
          )}

          {activePage === 'scripts' && (
            <ScriptsPage
              view={view}
              selection={selection}
              activeScopeLabel={activeScopeLabel}
            />
          )}

          {activePage === 'validate' && (
            <ValidatePage
              view={view}
              selection={selection}
              activeScopeLabel={activeScopeLabel}
              bundle={validationBundle}
              reconcileMode={validationReconcileMode}
              onSetBundle={setValidationBundle}
              onChangeReconcileMode={setValidationReconcileMode}
              onViewRequirements={() => navigateToPage('requirements')}
              localFiles={localValidateFiles}
              onSetLocalFiles={setLocalValidateFiles}
              localLintResult={localLintResult}
              onSetLocalLintResult={setLocalLintResult}
              localLintWbBuffer={localLintWbBuffer}
              onSetLocalLintWbBuffer={setLocalLintWbBuffer}
            />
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
        blueprints={BLUEPRINTS}
        activeDeviceId={stage === 'blueprint' ? blueprint.id : undefined}
        activeDeviceName={stage === 'blueprint' ? `${brandLabel} ${blueprint.deviceFamily}` : undefined}
        onClose={() => setPaletteOpen(false)}
        onSelectResult={handleSelectGlobalSearchResult}
      />
    </div>
  );
}

export default App;
