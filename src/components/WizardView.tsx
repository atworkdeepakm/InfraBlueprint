import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Building2,
  Check,
  Cloud,
  Cpu,
  Database,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  LayoutGrid,
  Lock,
  Network,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
  Zap,
} from 'lucide-react';
import {
  DOMAINS,
  ROADMAP_DEVICES,
  getBrandDisplayName,
  getDeviceModelDisplay,
  type BlueprintSummary,
} from '../data/generated/blueprintMeta';
import { METHOD_INFO } from '../utils/methodMeta';
import { brandLabelsMatch, isRoadmapStubShipped } from '../utils/blueprintResolver';
import type {
  CollectionMethodId,
  DomainId,
  HardwareTier,
  SelectionState,
} from '../types/blueprint';

interface WizardViewProps {
  step: number;
  selection: SelectionState;
  blueprint: BlueprintSummary;
  allBlueprints: BlueprintSummary[];
  allStepsUnlocked?: boolean;
  onStepChange: (step: number) => void;
  onChangeSelection: (patch: Partial<SelectionState>) => void;
  onFinish: () => void;
  onSkipToDefault: () => void;
  onOpenCatalog?: () => void;
  onOpenQuickSearch?: () => void;
  recentDevices?: string[];
  onSelectRecentDevice?: (deviceId: string) => void;
}

const STEP_LABELS = [
  '1. Device Type',
  '2. Brand',
  '3. Device Model',
  '4. OS Version',
  '5. Collection Method',
];

const DOMAIN_ICONS: Record<DomainId, typeof HardDrive> = {
  storage_san: HardDrive,
  object_storage: Boxes,
  hci: Server,
  backup: ShieldCheck,
  network_san: Network,
  compute_os: Cpu,
  virtualization: Layers,
  public_cloud: Cloud,
  cloud_identity: KeyRound,
  databases_observability: Database,
};

const METHOD_ICONS: Record<CollectionMethodId, typeof Globe> = {
  rest_v2: Globe,
  rest_v3: Globe,
  fos_rest: Globe,
  vcenter_rest: Globe,
  redfish_rest: Globe,
  powerstore_rest: Globe,
  ontap_rest: Globe,
  hpe_wsapi: Globe,
  me_native_api: Globe,
  msa_native_api: Globe,
  nimble_rest: Globe,
  unity_rest: Globe,
  ibm_sv_rest: Globe,
  veeam_rest: Globe,
  veeam_ps: Terminal,
  dd_rest: Globe,
  pve_rest: Globe,
  onefs_rest: Globe,
  powermax_rest: Globe,
  ppdm_rest: Globe,
  commvault_rest: Globe,
  hyperv_ps: Terminal,
  hyperv_wmi: Terminal,
  nutanix_v4_rest: Globe,
  cisco_nxapi: Globe,
  cisco_restconf: Globe,
  ms_graph_rest: Globe,
  exo_ps: Terminal,
  arista_eapi: Globe,
  aoscx_rest: Globe,
  panos_api: Globe,
  fortios_rest: Globe,
  f5_icontrol_rest: Globe,
  ad_ps: Terminal,
  ad_ldap: Terminal,
  aws_boto3: Globe,
  aws_cli: Terminal,
  azure_arg_rest: Globe,
  azure_cli: Terminal,
  gcp_asset_rest: Globe,
  gcp_cli: Terminal,
  servicenow_rest: Globe,
  mg_graph_ps: Terminal,
  rest_api: Globe,
  xml_api: Globe,
  graphql_api: Globe,
  powershell_cli: Terminal,
  sql_readonly: Database,
  k8s_api: Globe,
  netconf_api: Network,
  s3_api: Globe,
  ipps_ps: Terminal,
  xapi_rpc: Globe,
  ps_cim: Terminal,
  vcf_powercli: Terminal,
  linux_cli: Terminal,
  ssh_cli: Terminal,
  win_cli: Terminal,
  bmc_cli: Terminal,
  pstcli: Terminal,
  uemcli: Terminal,
  sos_bundle: Layers,
  rvtools: Layers,
  web_ui: Layers,
};

const SUPPORT_RANK: Record<'preferred' | 'supported' | 'fallback' | 'unsupported', number> = {
  preferred: 0,
  supported: 1,
  fallback: 2,
  unsupported: 3,
};

function getDefaultTier(bp: BlueprintSummary): HardwareTier {
  return (
    bp.hardwareTiers.find((t) => t.id === 'fa-x' || t.id === 'ps-gen2-t') ??
    bp.hardwareTiers[0]
  );
}

function getPreferredMethodForVersion(
  bp: BlueprintSummary,
  versionId: string,
): CollectionMethodId {
  const ver = bp.versions.find((v) => v.id === versionId) ?? bp.versions[0];
  return (
    bp.collectionMethods.find((m) => ver?.methodSupport[m.id]?.status === 'preferred')
      ?.id ??
    ver?.deltaAlert?.recommendedMethod ??
    bp.collectionMethods[0]?.id ??
    'rest_v2'
  );
}

export function WizardView({
  step,
  selection,
  blueprint,
  allBlueprints,
  allStepsUnlocked = false,
  onStepChange,
  onChangeSelection,
  onFinish,
  onSkipToDefault,
  onOpenCatalog,
  onOpenQuickSearch,
  recentDevices = [],
  onSelectRecentDevice,
}: WizardViewProps) {
  const [maxStepReached, setMaxStepReached] = useState<number>(() =>
    allStepsUnlocked ? 5 : step,
  );
  const [brandSearch, setBrandSearch] = useState('');
  const [modelSearch, setModelSearch] = useState('');

  useEffect(() => {
    setMaxStepReached((prev) => (allStepsUnlocked ? 5 : Math.max(prev, step)));
  }, [step, allStepsUnlocked]);

  useEffect(() => {
    setBrandSearch('');
  }, [step, selection.domainId]);

  const activeDomain =
    DOMAINS.find((d) => d.id === selection.domainId) ?? DOMAINS[0];
  const activeTier =
    blueprint.hardwareTiers.find((t) => t.id === selection.tierId) ??
    blueprint.hardwareTiers[0];
  const activeVersion =
    blueprint.versions.find((v) => v.id === selection.versionId) ??
    blueprint.versions[0];
  const activeMethodMeta =
    blueprint.collectionMethods.find((m) => m.id === selection.method) ??
    blueprint.collectionMethods[0];

  const blueprintsByDomain = useMemo(() => {
    const map = new Map<DomainId, BlueprintSummary[]>();
    for (const bp of allBlueprints) {
      const list = map.get(bp.domainId);
      if (list) list.push(bp);
      else map.set(bp.domainId, [bp]);
    }
    return map;
  }, [allBlueprints]);

  const activeDomains = useMemo(
    () =>
      DOMAINS.filter((d) => {
        const count = blueprintsByDomain.get(d.id)?.length ?? 0;
        return count > 0;
      }),
    [blueprintsByDomain],
  );

  const upcomingDomains = useMemo(
    () =>
      DOMAINS.filter((d) => {
        const count = blueprintsByDomain.get(d.id)?.length ?? 0;
        return count === 0;
      }),
    [blueprintsByDomain],
  );

  const domainBlueprints = useMemo(
    () => blueprintsByDomain.get(selection.domainId) ?? [],
    [blueprintsByDomain, selection.domainId],
  );
  const domainStubs = ROADMAP_DEVICES.filter(
    (d) => d.domainId === selection.domainId,
  );
  // Drop stubs whose platform already ships as a live blueprint, so a delivered
  // device is never advertised as locked/upcoming.
  const upcomingStubs = domainStubs.filter(
    (stub) => !isRoadmapStubShipped(stub, domainBlueprints),
  );

  // Step 2: Unique Brands in selected Device Type (preserving registry order)
  const activeBrands = useMemo(() => {
    const list: { brandName: string; blueprints: BlueprintSummary[] }[] = [];
    const brandIndex = new Map<string, number>();
    for (const bpItem of domainBlueprints) {
      const brandName = getBrandDisplayName(bpItem);
      const existingIdx = brandIndex.get(brandName);
      if (existingIdx !== undefined) {
        list[existingIdx].blueprints.push(bpItem);
      } else {
        brandIndex.set(brandName, list.length);
        list.push({ brandName, blueprints: [bpItem] });
      }
    }
    return list;
  }, [domainBlueprints]);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return activeBrands;
    return activeBrands.filter(({ brandName, blueprints }) => {
      if (brandName.toLowerCase().includes(q)) return true;
      return blueprints.some(
        (b) =>
          b.deviceFamily.toLowerCase().includes(q) ||
          b.brand.toLowerCase().includes(q) ||
          b.hardwareTiers.some(
            (t) =>
              t.name.toLowerCase().includes(q) ||
              t.models.some((m) => m.toLowerCase().includes(q)),
          ),
      );
    });
  }, [activeBrands, brandSearch]);

  const upcomingBrandStubs = upcomingStubs.filter(
    (stub) =>
      !activeBrands.some(({ brandName }) =>
        brandLabelsMatch(stub.brand, brandName),
      ),
  );

  const selectedBrandName = getBrandDisplayName(blueprint);

  useEffect(() => {
    setModelSearch('');
  }, [step, selectedBrandName, selection.domainId]);

  const brandBlueprints = useMemo(
    () =>
      domainBlueprints.filter(
        (b) => getBrandDisplayName(b) === selectedBrandName,
      ),
    [domainBlueprints, selectedBrandName],
  );
  const brandModelStubs = upcomingStubs.filter(
    (stub) => brandLabelsMatch(stub.brand, selectedBrandName),
  );

  const totalModelChoices = useMemo(
    () => brandBlueprints.reduce((sum, bp) => sum + bp.hardwareTiers.length, 0),
    [brandBlueprints],
  );

  const filteredBrandBlueprints = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    if (!q) {
      return brandBlueprints.map((bpItem) => ({
        bpItem,
        tiers: bpItem.hardwareTiers,
      }));
    }
    return brandBlueprints
      .map((bpItem) => {
        const bpMatch =
          bpItem.deviceFamily.toLowerCase().includes(q) ||
          bpItem.brand.toLowerCase().includes(q);
        const matchedTiers = bpMatch
          ? bpItem.hardwareTiers
          : bpItem.hardwareTiers.filter((t) =>
              [
                t.name,
                t.shortName ?? '',
                t.tagline,
                t.mediaType,
                t.targetWorkload,
                ...t.models,
              ]
                .join(' ')
                .toLowerCase()
                .includes(q),
            );
        return { bpItem, tiers: matchedTiers };
      })
      .filter((entry) => entry.tiers.length > 0);
  }, [brandBlueprints, modelSearch]);

  const recentSummaries = useMemo(() => {
    if (!recentDevices.length) return [];
    const byId = new Map(allBlueprints.map((b) => [b.id, b]));
    return recentDevices
      .map((id) => byId.get(id))
      .filter((b): b is BlueprintSummary => Boolean(b));
  }, [recentDevices, allBlueprints]);

  const stepSubLabels = [
    activeDomain.shortLabel,
    maxStepReached >= 2 ? selectedBrandName : '',
    maxStepReached >= 3 ? getDeviceModelDisplay(blueprint, activeTier) : '',
    maxStepReached >= 4 ? activeVersion.shortLabel : '',
    maxStepReached >= 5 ? activeMethodMeta.shortLabel : '',
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="wb-card rounded-2xl border border-slate-200/90 p-5 dark:border-slate-800/90 sm:p-7">
        {/* Header + Quick Shortcuts */}
        <div className="flex flex-col gap-3.5 border-b border-slate-200/70 pb-5 dark:border-slate-800/80 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Configure Collection Blueprint
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {allBlueprints.length} Live · {activeDomains.length} Domains
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Follow the 5 hardware-first choices to open method-specific Requirements, Reports, APIs, and Collector Scripts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenQuickSearch && (
              <button
                type="button"
                onClick={onOpenQuickSearch}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50/90 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-white hover:text-indigo-700 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <span>Search APIs, JSON, headers...</span>
                <kbd className="wb-kbd border border-slate-200 bg-white font-mono text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  ⌘K
                </kbd>
              </button>
            )}

            {onOpenCatalog && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Open Full Catalog</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSkipToDefault}
              title="Skip straight to Pure Storage FlashArray 6.4+ REST v2"
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200/90 bg-indigo-50/80 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100/80 dark:border-indigo-800/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-950 cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Skip to Default</span>
            </button>
          </div>
        </div>

        {/* Recent Devices Quick-Pick Strip (Synced with Validate via urlState.ts) */}
        {step === 1 && recentSummaries.length > 0 && onSelectRecentDevice && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Recent Devices:
            </span>
            {recentSummaries.map((bp) => {
              const brand = getBrandDisplayName(bp);
              const label = bp.deviceFamily.toLowerCase().includes(brand.toLowerCase())
                ? bp.deviceFamily
                : `${brand} ${bp.deviceFamily}`;
              return (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => onSelectRecentDevice(bp.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 cursor-pointer"
                >
                  <span>{label}</span>
                  <ArrowRight className="h-2.5 w-2.5 opacity-60" />
                </button>
              );
            })}
          </div>
        )}

        {/* Clickable 5-Step Breadcrumb Progress Bar */}
        <nav className="my-5" aria-label="Wizard Progress">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {STEP_LABELS.map((label, idx) => {
              const num = idx + 1;
              const isCurrent = step === num;
              const isReachable = num <= maxStepReached;
              const isDone = isReachable && step !== num && num < maxStepReached;
              const chosenSub = stepSubLabels[idx];

              return (
                <li key={label}>
                  <button
                    type="button"
                    disabled={!isReachable}
                    onClick={() => isReachable && onStepChange(num)}
                    className={`flex w-full flex-col items-start rounded-xl border px-3 py-2 text-left transition-all ${
                      isCurrent
                        ? 'border-indigo-500/90 bg-indigo-50/80 text-indigo-950 ring-1 ring-indigo-500/15 dark:border-indigo-400/80 dark:bg-indigo-950/50 dark:text-indigo-100'
                        : isReachable
                          ? 'border-emerald-200/90 bg-emerald-50/50 text-emerald-950 hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-emerald-200 dark:hover:bg-emerald-950/40 cursor-pointer'
                          : 'border-slate-200/80 bg-slate-50/60 text-slate-400 cursor-not-allowed dark:border-slate-800/80 dark:bg-[#0c111d]/60 dark:text-slate-600'
                    }`}
                  >
                    <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider">
                      {(isDone || (isReachable && !isCurrent)) && (
                        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <span>Step {num}</span>
                    </span>
                    <span className="mt-0.5 w-full truncate text-xs font-semibold">
                      {label.replace(/^\d+\.\s*/, '')}
                    </span>
                    {chosenSub && (
                      <span
                        className={`mt-0.5 w-full truncate text-[10px] ${
                          isCurrent
                            ? 'text-indigo-700/80 dark:text-indigo-300/80'
                            : 'text-emerald-700/80 dark:text-emerald-300/80'
                        }`}
                      >
                        {chosenSub}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Active Step Content (Strictly ONE Step Visible at a Time) */}
        <div className="min-h-[280px]">
          {/* STEP 1 — DEVICE TYPE (ALL 10 DOMAINS) */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    1. Type of Device
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Choose an infrastructure domain to narrow down supported brands, models, and read-only collection methods.
                  </p>
                </div>
                <span className="text-[11px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                  {activeDomains.length} of {DOMAINS.length} domains live
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {activeDomains.map((domain) => {
                  const bpsInDomain = blueprintsByDomain.get(domain.id) ?? [];
                  const firstBp = bpsInDomain[0];
                  if (!firstBp) return null;
                  const selected = selection.domainId === domain.id;
                  const DomainIcon = DOMAIN_ICONS[domain.id] ?? HardDrive;
                  const brandCount = new Set(
                    bpsInDomain.map((b) => getBrandDisplayName(b)),
                  ).size;
                  const deviceCount = bpsInDomain.length;

                  return (
                    <button
                      key={domain.id}
                      type="button"
                      onClick={() => {
                        const sameDomain = selection.domainId === domain.id;
                        if (!sameDomain) {
                          const defTier = getDefaultTier(firstBp);
                          const defVerId =
                            defTier.requiredVersionId ?? firstBp.versions[0].id;
                          onChangeSelection({
                            domainId: domain.id,
                            deviceId: firstBp.id,
                            tierId: defTier.id,
                            versionId: defVerId,
                            method: getPreferredMethodForVersion(firstBp, defVerId),
                            reportMode: 'detailed',
                          });
                          setMaxStepReached(2);
                        } else {
                          setMaxStepReached((prev) => Math.max(prev, 2));
                        }
                        onStepChange(2);
                      }}
                      className={`group flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20 hover:bg-indigo-50 dark:border-indigo-400/80 dark:bg-indigo-950/45 dark:hover:bg-indigo-950/60'
                          : 'border-slate-200/90 bg-white hover:border-indigo-300/90 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-[#0d1424]/70 dark:hover:border-indigo-700/70 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                            selected
                              ? 'border-indigo-500 bg-indigo-600 text-white dark:bg-indigo-500'
                              : 'border-slate-200/80 bg-slate-50 text-slate-600 group-hover:border-indigo-200 group-hover:bg-indigo-50/60 group-hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:group-hover:border-indigo-800 dark:group-hover:text-indigo-300'
                          }`}
                        >
                          <DomainIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                              {domain.label}
                            </span>
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60">
                              {brandCount} {brandCount === 1 ? 'Brand' : 'Brands'} · {deviceCount}{' '}
                              {deviceCount === 1 ? 'Device' : 'Devices'}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {domain.description}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                          selected
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-300 group-hover:text-indigo-500 dark:text-slate-600 dark:group-hover:text-indigo-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {upcomingDomains.length > 0 && (
                <div className="pt-1">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Upcoming Device Types
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {upcomingDomains.map((domain) => {
                      const DomainIcon = DOMAIN_ICONS[domain.id] ?? Lock;
                      return (
                        <span
                          key={domain.id}
                          title={`${domain.description} Planned: ${domain.plannedDevices.join(', ')}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/80 px-2.5 py-1 text-[11px] text-slate-500 dark:border-slate-700/80 dark:bg-slate-900/50 dark:text-slate-400"
                        >
                          <DomainIcon className="h-3 w-3 opacity-70" />
                          <span>{domain.shortLabel}</span>
                          <span className="text-[10px] opacity-65">· Upcoming</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2 — BRAND */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    2. Select Brand (Vendor)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Registered vendors under{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {activeDomain.label}
                    </span>
                    {' '}({activeBrands.length} {activeBrands.length === 1 ? 'brand' : 'brands'}).
                  </p>
                </div>

                {activeBrands.length > 6 && (
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={brandSearch}
                      onChange={(e) => setBrandSearch(e.target.value)}
                      placeholder={`Filter ${activeBrands.length} brands or models...`}
                      aria-label="Filter brands"
                      className="w-full rounded-lg border border-slate-200/90 bg-slate-50/80 py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-100"
                    />
                    {brandSearch && (
                      <button
                        type="button"
                        onClick={() => setBrandSearch('')}
                        aria-label="Clear brand filter"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {filteredBrands.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-6 py-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    No brands in {activeDomain.shortLabel} match &ldquo;{brandSearch}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBrandSearch('')}
                    className="mt-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    Clear filter
                  </button>
                </div>
              ) : (
                <div
                  className={`grid grid-cols-1 gap-2.5 ${
                    filteredBrands.length >= 2 ? 'sm:grid-cols-2' : ''
                  }`}
                >
                  {filteredBrands.map(({ brandName, blueprints }) => {
                    const isSelected = selectedBrandName === brandName;
                    const targetBp = blueprints[0];
                    const familyNames = blueprints
                      .map((b) => b.deviceFamily)
                      .join(' · ');
                    const totalTiers = blueprints.reduce(
                      (sum, b) => sum + b.hardwareTiers.length,
                      0,
                    );

                    return (
                      <button
                        key={brandName}
                        type="button"
                        onClick={() => {
                          if (selectedBrandName !== brandName) {
                            const defTier = getDefaultTier(targetBp);
                            const defVerId =
                              defTier.requiredVersionId ?? targetBp.versions[0].id;
                            onChangeSelection({
                              deviceId: targetBp.id,
                              tierId: defTier.id,
                              versionId: defVerId,
                              method: getPreferredMethodForVersion(targetBp, defVerId),
                            });
                            setMaxStepReached(3);
                          } else {
                            setMaxStepReached((prev) => Math.max(prev, 3));
                          }
                          onStepChange(3);
                        }}
                        className={`group flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20 dark:border-indigo-400/80 dark:bg-indigo-950/45'
                            : 'border-slate-200/90 bg-white hover:border-indigo-300/90 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-[#0d1424]/70 dark:hover:border-indigo-700/70 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                              isSelected
                                ? 'border-indigo-500 bg-indigo-600 text-white dark:bg-indigo-500'
                                : 'border-slate-200/80 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            <Building2 className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {brandName}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {blueprints.length} {blueprints.length === 1 ? 'Family' : 'Families'} · {totalTiers} Series
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                              {familyNames}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-slate-600 dark:group-hover:text-indigo-400" />
                      </button>
                    );
                  })}
                </div>
              )}

              {upcomingBrandStubs.length > 0 && (
                <div className="pt-1">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Upcoming Brands in {activeDomain.shortLabel}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {upcomingBrandStubs.map((stub) => (
                      <span
                        key={stub.id}
                        title={`${stub.brand} ${stub.deviceFamily} (${stub.expectedBlueprintFile})`}
                        className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-400 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-500"
                      >
                        <Lock className="h-2.5 w-2.5" />
                        <span>
                          {stub.brand} · {stub.deviceFamily}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3 — DEVICE MODEL / SERIES */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    3. Select Device Model / Series
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Choose the{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {selectedBrandName}
                    </span>{' '}
                    hardware or deployment model under {activeDomain.label}.
                  </p>
                </div>

                {(totalModelChoices > 6 || brandBlueprints.length > 6) && (
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      placeholder={`Filter ${totalModelChoices} models & series...`}
                      aria-label="Filter device models"
                      className="w-full rounded-lg border border-slate-200/90 bg-slate-50/80 py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-100"
                    />
                    {modelSearch && (
                      <button
                        type="button"
                        onClick={() => setModelSearch('')}
                        aria-label="Clear model filter"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {filteredBrandBlueprints.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-6 py-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    No {selectedBrandName} models match &ldquo;{modelSearch}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setModelSearch('')}
                    className="mt-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    Clear filter
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredBrandBlueprints.map(({ bpItem, tiers }) => (
                    <div key={bpItem.id} className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                          <Cpu className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>
                            {bpItem.brand} — {bpItem.deviceFamily}
                          </span>
                        </span>
                        {bpItem.id === 'hpe-alletra-primera' && (
                          <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-800/60">
                            Excludes Alletra 5000 / 6000 (NimbleOS)
                          </span>
                        )}
                        {bpItem.id === 'hpe-nimble-alletra6k' && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-800 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:ring-indigo-800/60">
                            NimbleOS / Array OS 6.x (REST TCP 5392)
                          </span>
                        )}
                        {bpItem.id === 'dell-unity-xt' && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-800 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:ring-indigo-800/60">
                            Unisphere REST / UEMCLI (HTTPS TCP 443)
                          </span>
                        )}
                        {bpItem.id === 'ibm-flashsystem' && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-800 ring-1 ring-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:ring-indigo-800/60">
                            IBM Storage Virtualize (REST TCP 7443 POST-Only · svcinfo SSH 22)
                          </span>
                        )}
                      </div>

                      <div
                        className={`grid grid-cols-1 gap-2.5 ${
                          tiers.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                        }`}
                      >
                        {tiers.map((tier) => {
                          const selected =
                            selection.deviceId === bpItem.id &&
                            selection.tierId === tier.id;
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              onClick={() => {
                                const targetVersionId =
                                  tier.requiredVersionId ??
                                  (bpItem.id === selection.deviceId
                                    ? selection.versionId
                                    : bpItem.versions[0].id);
                                const targetMethod =
                                  bpItem.id === selection.deviceId
                                    ? selection.method
                                    : getPreferredMethodForVersion(
                                        bpItem,
                                        targetVersionId,
                                      );
                                onChangeSelection({
                                  deviceId: bpItem.id,
                                  tierId: tier.id,
                                  versionId: targetVersionId,
                                  method: targetMethod,
                                });
                                setMaxStepReached((prev) => Math.max(prev, 4));
                                onStepChange(4);
                              }}
                              className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20 dark:border-indigo-400/80 dark:bg-indigo-950/45'
                                  : 'border-slate-200/90 bg-white hover:border-indigo-300/90 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-[#0d1424]/70 dark:hover:border-indigo-700/70 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {tier.name}
                                  </span>
                                  {tier.supportStatus.includes('EOSS Passed') && (
                                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800 dark:bg-red-950 dark:text-red-300">
                                      {tier.supportStatus}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                                  {tier.tagline}
                                </div>
                                {tier.models.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {tier.models.slice(0, 3).map((m) => (
                                      <span
                                        key={m}
                                        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                      >
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">
                                  {tier.mediaType}
                                </p>
                              </div>
                              <div className="mt-3 border-t border-slate-100 pt-2 font-mono text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                                {tier.typicalLatency} · {tier.rawCapacityRange}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {brandModelStubs.length > 0 && (
                <div className="pt-1">
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Upcoming {selectedBrandName} Series
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {brandModelStubs.map((stub) => (
                      <span
                        key={stub.id}
                        className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-400 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-500"
                      >
                        <Lock className="h-2.5 w-2.5" />
                        <span>{stub.deviceFamily}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4 — OS / FIRMWARE VERSION */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  4. Select Running Software / OS Version
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Version selection determines API compatibility, lifecycle notices, and unsupported method locks.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {blueprint.versions.map((ver) => {
                  const selected = selection.versionId === ver.id;
                  const restMethod = blueprint.collectionMethods.find(
                    (m) => METHOD_INFO[m.id].isRestEndpoint,
                  )?.id;
                  const isRestUnsupported = Boolean(
                    restMethod &&
                      ver.methodSupport[restMethod]?.status === 'unsupported',
                  );

                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => {
                        const isCurrentUnsupported =
                          ver.methodSupport[selection.method]?.status ===
                          'unsupported';
                        const preferredForVer = getPreferredMethodForVersion(
                          blueprint,
                          ver.id,
                        );
                        onChangeSelection({
                          versionId: ver.id,
                          method: isCurrentUnsupported
                            ? preferredForVer
                            : selection.method,
                        });
                        setMaxStepReached(5);
                        onStepChange(5);
                      }}
                      className={`group flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20 dark:border-indigo-400/80 dark:bg-indigo-950/45'
                          : 'border-slate-200/90 bg-white hover:border-indigo-300/90 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-[#0d1424]/70 dark:hover:border-indigo-700/70 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {ver.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              ver.deltaAlert?.severity === 'critical'
                                ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'
                                : isRestUnsupported || ver.deltaAlert?.severity === 'warning'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60'
                            }`}
                          >
                            {ver.supportStatus}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {ver.restApiVersion}
                          </span>
                        </div>
                        {ver.deltaAlert && (
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                            {ver.deltaAlert.summary}
                          </p>
                        )}
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-slate-600 dark:group-hover:text-indigo-400" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 5 — COLLECTION METHOD */}
          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  5. Select Collection Method
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ranked for{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {activeVersion.label}
                  </span>
                  . Picking a method opens Requirements tailored strictly to that transport.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {[...blueprint.collectionMethods]
                  .sort((a, b) => {
                    const sa =
                      activeVersion.methodSupport[a.id]?.status ?? 'supported';
                    const sb =
                      activeVersion.methodSupport[b.id]?.status ?? 'supported';
                    if (SUPPORT_RANK[sa] !== SUPPORT_RANK[sb]) {
                      return SUPPORT_RANK[sa] - SUPPORT_RANK[sb];
                    }
                    return a.priorityRank - b.priorityRank;
                  })
                  .map((method, idx) => {
                    const support = activeVersion.methodSupport[method.id] ?? {
                      status: 'supported',
                      badge: 'Supported',
                    };
                    const Icon = METHOD_ICONS[method.id];
                    const isUnsupported = support.status === 'unsupported';
                    const isPreferred = support.status === 'preferred';
                    const isSelected =
                      selection.method === method.id && !isUnsupported;

                    return (
                      <button
                        key={method.id}
                        type="button"
                        disabled={isUnsupported}
                        aria-disabled={isUnsupported}
                        onClick={() => {
                          if (isUnsupported) return;
                          onChangeSelection({ method: method.id });
                          onFinish();
                        }}
                        className={`group flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all ${
                          isUnsupported
                            ? 'border-slate-200/80 bg-slate-100/70 opacity-65 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/40'
                            : isPreferred || isSelected
                              ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20 hover:bg-indigo-50 dark:border-indigo-400/80 dark:bg-indigo-950/45 cursor-pointer'
                              : 'border-slate-200/90 bg-white hover:border-indigo-300/90 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-[#0d1424]/70 dark:hover:border-indigo-700/70 dark:hover:bg-slate-800/50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                            {isUnsupported ? (
                              <Lock className="h-4 w-4 text-slate-400" />
                            ) : (
                              <Icon className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs text-slate-400">
                                #{idx + 1}
                              </span>
                              <span
                                className={`text-sm font-semibold ${
                                  isUnsupported
                                    ? 'text-slate-500 dark:text-slate-400'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {method.label}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  isUnsupported
                                    ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                    : isPreferred
                                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60'
                                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                              >
                                {support.badge}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                {method.transport}
                              </span>
                            </div>
                            {method.bestWhenHint && !isUnsupported && (
                              <p className="mt-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                                {method.bestWhenHint}
                              </p>
                            )}
                            <p
                              className={`mt-0.5 text-xs ${
                                isUnsupported
                                  ? 'font-medium text-red-700 dark:text-red-300'
                                  : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {support.reason ??
                                `${method.outputFormat} · ${method.attributeCoverage}`}
                            </p>
                          </div>
                        </div>
                        {isUnsupported ? (
                          <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                        ) : (
                          <Sparkles className="h-4 w-4 shrink-0 text-indigo-500 opacity-70 group-hover:opacity-100" />
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Wizard Navigation */}
        <div className="mt-6 flex items-center justify-between border-t border-slate-200/70 pt-4 dark:border-slate-800/80">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => onStepChange(Math.max(1, step - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={() => (step < 5 ? onStepChange(step + 1) : onFinish())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 cursor-pointer"
          >
            <span>{step < 5 ? 'Continue' : 'Open Requirements Page'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
