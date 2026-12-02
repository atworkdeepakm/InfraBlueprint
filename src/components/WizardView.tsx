import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cpu,
  Database,
  Globe,
  HardDrive,
  Layers,
  Lock,
  Network,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { DOMAINS, ROADMAP_DEVICES, USE_CASES } from '../data/registry';
import { METHOD_INFO } from '../utils/methodMeta';
import type {
  CollectionMethodId,
  DeviceBlueprint,
  SelectionState,
  UseCaseId,
} from '../types/blueprint';

interface WizardViewProps {
  step: number;
  selection: SelectionState;
  blueprint: DeviceBlueprint;
  allBlueprints: DeviceBlueprint[];
  onStepChange: (step: number) => void;
  onChangeSelection: (patch: Partial<SelectionState>) => void;
  onFinish: () => void;
  onSkipToDefault: () => void;
}

const STEP_LABELS = [
  '1. Domain',
  '2. Use Case',
  '3. Device & Tier',
  '4. OS Version',
  '5. Method',
];

const METHOD_ICONS: Record<CollectionMethodId, typeof Globe> = {
  rest_v2: Globe,
  rest_v3: Globe,
  fos_rest: Globe,
  vcenter_rest: Globe,
  redfish_rest: Globe,
  powerstore_rest: Globe,
  ontap_rest: Globe,
  hpe_wsapi: Globe,
  ps_cim: Terminal,
  vcf_powercli: Terminal,
  linux_cli: Terminal,
  ssh_cli: Terminal,
  win_cli: Terminal,
  bmc_cli: Terminal,
  pstcli: Terminal,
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

export function WizardView({
  step,
  selection,
  blueprint,
  allBlueprints,
  onStepChange,
  onChangeSelection,
  onFinish,
  onSkipToDefault,
}: WizardViewProps) {
  const activeVersion =
    blueprint.versions.find((v) => v.id === selection.versionId) ??
    blueprint.versions[0];

  const domainBlueprints = allBlueprints.filter((b) => b.domainId === selection.domainId);
  const domainStubs = ROADMAP_DEVICES.filter((d) => d.domainId === selection.domainId);

  return (
    <div className="mx-auto max-w-3xl py-6 px-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {/* Header + Skip Link */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Configure Collection Blueprint
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Step through 5 quick choices to scope your Pre-Parsing report headers, APIs, and collector scripts.
            </p>
          </div>
          <button
            type="button"
            onClick={onSkipToDefault}
            className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 transition-colors cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Skip to Default (Pure FlashArray 6.4+ REST v2)</span>
          </button>
        </div>

        {/* 5-Step Progress Indicator */}
        <nav className="my-6" aria-label="Wizard Progress">
          <ol className="grid grid-cols-5 gap-2">
            {STEP_LABELS.map((label, idx) => {
              const num = idx + 1;
              const isCurrent = step === num;
              const isDone = step > num;
              return (
                <li key={label}>
                  <button
                    type="button"
                    disabled={num > step}
                    onClick={() => num <= step && onStepChange(num)}
                    className={`flex w-full flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-all ${isCurrent
                      ? 'border-indigo-600 bg-indigo-50/90 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-100'
                      : isDone
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300 cursor-pointer'
                        : 'border-slate-200 bg-slate-50/60 text-slate-400 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-600'
                      }`}
                  >
                    <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider">
                      {isDone && <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />}
                      <span>Step {num}</span>
                    </span>
                    <span className="mt-0.5 truncate text-xs font-semibold w-full">
                      {label.replace(/^\d+\.\s*/, '')}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Active Step Content (ONLY active step shown) */}
        <div className="min-h-[260px]">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  1. Select Infrastructure Domain
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select an active domain catalog below to configure device tier, OS version, and report scope.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {DOMAINS.filter((d) => d.active).map((domain) => {
                  const firstBp = allBlueprints.find((b) => b.domainId === domain.id) ?? allBlueprints[0];
                  const selected = selection.domainId === domain.id;
                  const preferredMethod = firstBp.collectionMethods[0]?.id ?? 'rest_v2';
                  const DomainIcon =
                    domain.id === 'network_san'
                      ? Network
                      : domain.id === 'backup'
                        ? Database
                        : domain.id === 'compute_os'
                          ? Cpu
                          : domain.id === 'virtualization'
                            ? Layers
                            : HardDrive;
                  return (
                    <button
                      key={domain.id}
                      type="button"
                      onClick={() => {
                        const defaultTierObj =
                          firstBp.hardwareTiers.find((t) => t.id === 'fa-x') ??
                          firstBp.hardwareTiers[0];
                        onChangeSelection({
                          domainId: domain.id,
                          deviceId: firstBp.id,
                          tierId: defaultTierObj.id,
                          versionId: defaultTierObj.requiredVersionId ?? firstBp.versions[0].id,
                          method: preferredMethod,
                        });
                        onStepChange(2);
                      }}
                      className={`group flex w-full items-center justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${selected
                        ? 'border-2 border-indigo-500 bg-indigo-50/60 hover:bg-indigo-50 dark:border-indigo-500/80 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                        }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${selected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                            }`}
                        >
                          <DomainIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {domain.label}
                            </span>
                            {allBlueprints
                              .filter((b) => b.domainId === domain.id)
                              .map((bpItem) => (
                                <span
                                  key={bpItem.id}
                                  className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                >
                                  {bpItem.brand} {bpItem.deviceFamily} Ready
                                </span>
                              ))}
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                            {domain.description}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600 transition-transform group-hover:translate-x-1 dark:text-indigo-400" />
                    </button>
                  );
                })}
              </div>

              <div className="pt-2">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Upcoming Blueprint Domains (Drop-In JSON Roadmap)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DOMAINS.filter((d) => !d.active).map((domain) => (
                    <span
                      key={domain.id}
                      title={`${domain.description} Planned: ${domain.plannedDevices.join(', ')}`}
                      className="inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-400 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-500"
                    >
                      <Lock className="h-2.5 w-2.5" />
                      <span>{domain.shortLabel}</span>
                      <span className="text-[9px] opacity-75">· Coming Soon</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2. Select Collection Purpose / Use Case
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sets the initial report scope and depth (you can switch General / Detailed / Custom anytime on the blueprint page).
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {USE_CASES.map((uc) => {
                  const selected = selection.useCase === uc.id;
                  return (
                    <button
                      key={uc.id}
                      type="button"
                      onClick={() => {
                        onChangeSelection({
                          useCase: uc.id as UseCaseId,
                          reportMode: uc.id === 'infra' ? 'general' : 'detailed',
                        });
                        onStepChange(3);
                      }}
                      className={`group flex items-center justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${selected
                        ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/50'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                        }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {uc.label}
                          </span>
                          {uc.id === 'pre_migration' && (
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                              Recommended Baseline
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {uc.summary}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  3. Select Device &amp; Hardware / Deployment Tier
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose the {blueprint.brand} {blueprint.deviceFamily} tier (schemas remain unified across tiers).
                </p>
              </div>

              {domainBlueprints.length > 1 ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <span>Choose Device / Platform Blueprint</span>
                    <span className="font-normal normal-case">
                      {domainStubs.length > 0
                        ? `Future: ${domainStubs.map((s) => s.deviceFamily).join(', ')}`
                        : `All ${domainBlueprints.length} Platforms Active`}
                    </span>
                  </div>
                  <div
                    className={`grid grid-cols-1 gap-2.5 ${
                      domainBlueprints.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                    }`}
                  >
                    {domainBlueprints.map((bpItem) => {
                      const isActiveDevice = bpItem.id === blueprint.id;
                      const defaultTier =
                        bpItem.hardwareTiers.find((t) => t.id === 'fa-x' || t.id === 'ps-gen2-t') ??
                        bpItem.hardwareTiers[0];
                      return (
                        <button
                          key={bpItem.id}
                          type="button"
                          onClick={() =>
                            onChangeSelection({
                              deviceId: bpItem.id,
                              tierId: defaultTier.id,
                              versionId: defaultTier.requiredVersionId ?? bpItem.versions[0].id,
                              method: bpItem.collectionMethods[0].id,
                            })
                          }
                          className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${isActiveDevice
                            ? 'border-2 border-indigo-600 bg-indigo-50/80 dark:border-indigo-400 dark:bg-indigo-950/50'
                            : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                              <Cpu
                                className={`h-3.5 w-3.5 ${isActiveDevice
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-slate-400'
                                  }`}
                              />
                              <span>
                                {bpItem.brand} — {bpItem.deviceFamily}
                              </span>
                            </span>
                            {isActiveDevice && (
                              <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                Selected
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {bpItem.hardwareTiers.map((t) => t.shortName ?? t.name).join(' · ')}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span>
                      {blueprint.brand} — {blueprint.deviceFamily}
                    </span>
                  </span>
                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                    Future: {domainStubs.map((s) => s.deviceFamily).join(', ')}
                  </span>
                </div>
              )}

              <div
                className={`grid grid-cols-1 gap-3 ${blueprint.hardwareTiers.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                  }`}
              >
                {blueprint.hardwareTiers.map((tier) => {
                  const selected = selection.tierId === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        onChangeSelection({
                          deviceId: blueprint.id,
                          tierId: tier.id,
                          ...(tier.requiredVersionId ? { versionId: tier.requiredVersionId } : {}),
                        });
                        onStepChange(4);
                      }}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${selected
                        ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/50'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                        }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {tier.name}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                          {tier.tagline}
                        </div>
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
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  4. Select Running Software / OS Version
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Version selection drives REST API compatibility checks and field mapping warnings.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {blueprint.versions.map((ver) => {
                  const selected = selection.versionId === ver.id;
                  const restMethod = blueprint.collectionMethods.find(
                    (m) => METHOD_INFO[m.id].isRestEndpoint,
                  )?.id;
                  const isRestUnsupported = Boolean(
                    restMethod && ver.methodSupport[restMethod]?.status === 'unsupported',
                  );
                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => {
                        const isCurrentUnsupported =
                          ver.methodSupport[selection.method]?.status === 'unsupported';
                        const preferredForVer =
                          blueprint.collectionMethods.find(
                            (m) => ver.methodSupport[m.id]?.status === 'preferred',
                          )?.id ??
                          ver.deltaAlert?.recommendedMethod ??
                          blueprint.collectionMethods[0]?.id ??
                          selection.method;
                        onChangeSelection({
                          versionId: ver.id,
                          method: isCurrentUnsupported ? preferredForVer : selection.method,
                        });
                        onStepChange(5);
                      }}
                      className={`group flex items-center justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${selected
                        ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/50'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                        }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {ver.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${isRestUnsupported
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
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
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  5. Select Collection Method
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ranked by automation readiness and attribute coverage for{' '}
                  <span className="font-semibold">{activeVersion.label}</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {[...blueprint.collectionMethods]
                  .sort((a, b) => {
                    const sa = activeVersion.methodSupport[a.id]?.status ?? 'supported';
                    const sb = activeVersion.methodSupport[b.id]?.status ?? 'supported';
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
                    const isSelected = selection.method === method.id && !isUnsupported;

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
                        className={`group flex items-center justify-between rounded-xl border p-4 text-left transition-all ${isUnsupported
                          ? 'border-slate-200 bg-slate-100/80 opacity-65 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/50'
                          : isPreferred || isSelected
                            ? 'border-indigo-500 bg-indigo-50/60 hover:bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950/40 cursor-pointer'
                            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70 cursor-pointer'
                          }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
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
                                className={`text-sm font-bold ${isUnsupported
                                  ? 'text-slate-500 dark:text-slate-400'
                                  : 'text-slate-900 dark:text-slate-100'
                                  }`}
                              >
                                {method.label}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${isUnsupported
                                  ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                  : isPreferred
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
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
                              className={`mt-0.5 text-xs ${isUnsupported
                                ? 'font-medium text-red-700 dark:text-red-300'
                                : 'text-slate-600 dark:text-slate-300'
                                }`}
                            >
                              {support.reason ?? `${method.outputFormat} · ${method.attributeCoverage}`}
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
        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => onStepChange(Math.max(1, step - 1))}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={() => (step < 5 ? onStepChange(step + 1) : onFinish())}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            <span>{step < 5 ? 'Continue' : 'Open Blueprint Page'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
