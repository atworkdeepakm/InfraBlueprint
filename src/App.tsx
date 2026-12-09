import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Database, LayoutGrid, Moon, Sun } from 'lucide-react';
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
import { DeviceCatalogPage } from './components/DeviceCatalogPage';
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

  const [stage, setStage] = useState<'wizard' | 'blueprint' | 'catalog'>('wizard');
  const [prevStage, setPrevStage] = useState<'wizard' | 'blueprint'>('wizard');
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [wizardCompletedOnce, setWizardCompletedOnce] = useState<boolean>(false);
  const [activePage, setActivePage] = useState<PageId>('requirements');
  const [deviceRequests, setDeviceRequests] = useState<DeviceRequestItem[]>(() =>
    readDeviceRequests(),
  );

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
  const [validationBundle, setValidationBundle] = useState<IngestedBundle | null>(null);
  const [validationReconcileMode, setValidationReconcileMode] = useState<
    'active_scope' | 'full_catalog'
  >('active_scope');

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
    const nextScope = buildInitialScopeState(
      blueprint,
      selection.versionId,
      selection.method,
    );
    setScopeState(nextScope);
    setActiveReportSheet(blueprint.reportTabs[0]?.reportName ?? '');
    setDeepLinkRawFileName(null);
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
    navigateToPage('raw');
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
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Minimal 2-Row Shopping-Style Sticky Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
        {/* Row 1 — Minimal Utility Bar (52px) */}
        <div
          className={`mx-auto flex h-[52px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 ${
            stage === 'blueprint' ? 'border-b border-slate-100 dark:border-slate-800/80' : ''
          }`}
        >
          {/* Left: Clean Logo & Title (clicks back to Wizard Step 1) */}
          <button
            type="button"
            onClick={() => {
              if (stage !== 'wizard') {
                setWizardStep(1);
                setStage('wizard');
              }
            }}
            className={`flex items-center gap-2.5 shrink-0 text-left ${
              stage !== 'wizard' ? 'cursor-pointer hover:opacity-85 transition-opacity' : ''
            }`}
            title={stage !== 'wizard' ? 'Back to Blueprint Wizard' : undefined}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <Database className="h-3.5 w-3.5" />
            </div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              InfraBlueprint
            </h1>
          </button>

          {/* Center: Single Clickable 5-Part Selection Path Pill + Change Button */}
          {stage === 'blueprint' && (
            <div className="hidden md:flex items-center gap-2 min-w-0">
              <div
                aria-label="Active Blueprint Path"
                className="flex items-center gap-1.5 truncate rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                {pathSegments.map((seg, idx) => (
                  <span key={seg.step} className="inline-flex items-center gap-1.5 min-w-0">
                    {idx > 0 && (
                      <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
                        •
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setWizardStep(seg.step);
                        setStage('wizard');
                      }}
                      title={`Jump to Step ${seg.step}: ${seg.label}`}
                      className="truncate hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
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
                className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Change
              </button>
            </div>
          )}

          {/* Right: Device Catalog / Back Button + Clean Light/Dark Icon Button */}
          <div className="flex items-center gap-2 shrink-0">
            {stage === 'blueprint' && (
              <button
                type="button"
                onClick={() => {
                  setWizardStep(1);
                  setStage('wizard');
                }}
                className="md:hidden rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                Change
              </button>
            )}
            {stage !== 'catalog' && (
              <button
                type="button"
                onClick={handleOpenCatalog}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 cursor-pointer"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Device Catalog</span>
                {deviceRequests.length > 0 && (
                  <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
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
              className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Row 2 — Shopping-Style Page Navigation Bar (44px) */}
        {stage === 'blueprint' && (
          <nav
            aria-label="Blueprint Page Navigation"
            className="mx-auto flex h-[44px] max-w-[1440px] items-stretch gap-1 overflow-x-auto px-4 sm:px-6"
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
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : validationBadge.tone === 'amber'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                  : isActive
                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';

              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => navigateToPage(page.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <span>{getPageLabel(page)}</span>
                  {badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono ${badgeToneClass}`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Stage 1: Guided 5-Step Wizard OR Stage 2: Blueprint Page OR Stage 3: Device Catalog */}
      {stage === 'catalog' ? (
        <DeviceCatalogPage
          blueprints={BLUEPRINTS}
          backLabel={prevStage === 'blueprint' ? 'Back to Blueprint' : 'Back to Wizard'}
          requests={deviceRequests}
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
              onSwitchMethod={(method) => handleSelectionChange({ method })}
              onToggleEndpoint={handleToggleEndpoint}
              onConfigureScope={() => navigateToPage('scope')}
            />
          )}

          {activePage === 'raw' && (
            <RawOutputPage
              view={view}
              selection={selection}
              activeScopeLabel={activeScopeLabel}
              initialFileName={deepLinkRawFileName}
              onConsumeInitialFile={() => setDeepLinkRawFileName(null)}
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
            />
          )}

          {/* Subtle Bottom Previous / Next Page Links */}
          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
            <div>
              {prevPage && (
                <button
                  type="button"
                  onClick={() => navigateToPage(prevPage.id)}
                  className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous: {getPageLabel(prevPage)}</span>
                </button>
              )}
            </div>
            <div>
              {nextPage && (
                <button
                  type="button"
                  onClick={() => navigateToPage(nextPage.id)}
                  className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
                >
                  <span>Next: {getPageLabel(nextPage)}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </main>
      )}
    </div>
  );
}

export default App;
