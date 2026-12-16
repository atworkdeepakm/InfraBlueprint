import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Globe,
  Terminal,
} from 'lucide-react';
import type {
  CollectionMethodId,
  ResolvedBlueprintView,
  SelectionState,
} from '../types/blueprint';
import { METHOD_INFO } from '../utils/methodMeta';
import { CopyButton } from './CopyButton';
import { PermissionStatusBar } from './PermissionStatusBar';
import { ProvenanceBanner } from './ProvenanceBanner';
import {
  fetchFreshnessSnapshotOnce,
  type FreshnessDeviceEntry,
} from '../utils/provenanceSummary';

interface RequirementsPageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  highlightTarget?: {
    section: 'prereqs' | 'roles' | 'setup' | 'traps';
    term?: string;
  } | null;
  onConsumeHighlight?: () => void;
  onSwitchMethod: (method: CollectionMethodId) => void;
  onRemoveEndpoint?: (endpointId: string) => void;
  onResetToLeastPrivilege?: () => void;
}

export function RequirementsPage({
  view,
  highlightTarget,
  onConsumeHighlight,
  onSwitchMethod,
  onRemoveEndpoint = () => {},
  onResetToLeastPrivilege = () => {},
}: RequirementsPageProps) {
  const { blueprint, version, methodMeta, methodSupport, methodRequirements: req } =
    view;
  const [activeTab, setActiveTab] = useState<string>(
    () => req.setupOptions[0]?.id ?? 'verify',
  );
  const [flashedSection, setFlashedSection] = useState<
    'prereqs' | 'roles' | 'setup' | 'traps' | null
  >(null);
  const [flashedTerm, setFlashedTerm] = useState<string | null>(null);
  const [freshnessEntry, setFreshnessEntry] = useState<FreshnessDeviceEntry | undefined>(
    undefined,
  );
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    let active = true;
    fetchFreshnessSnapshotOnce().then((snap) => {
      if (!active || !snap) return;
      setFreshnessEntry(snap.devices[blueprint.id]);
    });
    return () => {
      active = false;
    };
  }, [blueprint.id]);

  useEffect(() => {
    if (!highlightTarget) return;
    setFlashedSection(highlightTarget.section);
    setFlashedTerm(highlightTarget.term ?? null);
    const frame = window.requestAnimationFrame(() => {
      const targetEl =
        sectionRefs.current[highlightTarget.section] ??
        sectionRefs.current.prereqs;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    const timer = window.setTimeout(() => {
      setFlashedSection(null);
      setFlashedTerm(null);
    }, 2400);
    onConsumeHighlight?.();
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [highlightTarget, onConsumeHighlight]);

  useEffect(() => {
    setActiveTab(req.setupOptions[0]?.id ?? 'verify');
  }, [blueprint.id, methodMeta.id, req.setupOptions]);

  const effectiveTab =
    activeTab === 'verify' || req.setupOptions.some((o) => o.id === activeTab)
      ? activeTab
      : (req.setupOptions[0]?.id ?? 'verify');

  const selectedOption = req.setupOptions.find((o) => o.id === effectiveTab);

  const delta = version.deltaAlert;
  const isUnsupported = methodSupport.status === 'unsupported';
  const isRestMethod = METHOD_INFO[methodMeta.id].isRestEndpoint;

  const recommendedMeta = delta?.recommendedMethod
    ? blueprint.collectionMethods.find((m) => m.id === delta.recommendedMethod)
    : undefined;

  const isRecommendedFallbackActive =
    !isUnsupported &&
    Boolean(delta?.recommendedMethod && delta.recommendedMethod === methodMeta.id);

  const deltaSeverity: 'info' | 'warning' | 'critical' = isRecommendedFallbackActive
    ? 'info'
    : (delta?.severity ?? 'info');

  const elevatedRoles = view.activePermissions.activeRoles.filter(
    (r) => r.tier !== 'least_readonly',
  );

  return (
    <div
      className="space-y-5"
      data-page="requirements"
      data-method={methodMeta.id}
    >
      {/* Live 3-Tier Permission Bar */}
      <PermissionStatusBar
        permissions={view.activePermissions}
        currentPage="requirements"
        onRemoveEndpoint={onRemoveEndpoint}
        onResetToLeastPrivilege={onResetToLeastPrivilege}
        onViewRequirements={() => {}}
      />

      {/* Data Provenance, What We Collect & Freshness Badge */}
      <ProvenanceBanner
        deviceFamily={blueprint.deviceFamily}
        domainId={blueprint.domainId}
        reportTabNames={blueprint.reportTabs.map((t) => t.reportName)}
        lastVerifiedDate={blueprint.lastVerifiedDate}
        officialGuides={blueprint.officialGuides}
        freshnessEntry={freshnessEntry}
      />
      {/* Inline Page Title + Active Method & Version Compatibility Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Collection Prerequisites
          </h2>
          <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-indigo-800/60">
            {methodMeta.label}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${
              isUnsupported || deltaSeverity === 'critical'
                ? 'bg-red-50 text-red-800 ring-red-200/80 dark:bg-red-950/70 dark:text-red-300 dark:ring-red-800/60'
                : deltaSeverity === 'warning'
                  ? 'bg-amber-50 text-amber-800 ring-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800/60'
                  : 'bg-emerald-50 text-emerald-800 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60'
            }`}
          >
            {isUnsupported || deltaSeverity === 'critical' ? (
              <AlertTriangle className="h-3 w-3" />
            ) : (
              <CheckCircle2 className="h-3 w-3" />
            )}
            <span>
              {version.label} · {isRestMethod ? version.restApiVersion : methodMeta.shortLabel} ·{' '}
              {methodSupport.badge}
            </span>
          </span>
        </div>

        {isUnsupported && delta?.recommendedMethod && (
          <button
            type="button"
            onClick={() => onSwitchMethod(delta.recommendedMethod!)}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>
              Switch to {recommendedMeta?.shortLabel ?? 'Recommended Method'}
            </span>
          </button>
        )}
      </div>

      {/* Strictly Method-Scoped 4-Column Prerequisites Strip */}
      <section
        ref={(el) => {
          sectionRefs.current.prereqs = el;
        }}
        data-req-section="prereqs"
        aria-label="Prerequisites Summary Strip"
        className={`wb-card rounded-xl border transition-all duration-300 ${
          flashedSection === 'prereqs'
            ? 'border-amber-400 ring-2 ring-amber-400/80 dark:border-amber-400'
            : 'border-slate-200/90 dark:border-slate-800/90'
        }`}
      >
        <div className="grid grid-cols-1 divide-y divide-slate-200/80 sm:grid-cols-2 lg:grid-cols-4 sm:divide-y-0 lg:divide-x dark:divide-slate-800/80">
          <div className="px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {req.targetLabel}
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
              {req.targetValue}
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {req.targetSub}
            </p>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Required Port
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
              {req.portTitle}
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {req.portSub}
            </p>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {req.roleLabel}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {view.activePermissions.activeRoles.map((role) => (
                <code
                  key={role.roleOrScope}
                  title={role.summary}
                  className={`rounded px-1.5 py-0.5 font-mono text-xs font-bold ${
                    role.tier === 'elevated_optional'
                      ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                      : role.tier === 'multi_readonly'
                        ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-300'
                        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                  }`}
                >
                  {role.tier !== 'least_readonly' ? `+ ${role.roleOrScope}` : role.roleOrScope}
                </code>
              ))}
              {req.neverRolesLabel && (
                <span className="text-[11px] font-medium text-red-600 dark:text-red-400">
                  {req.neverRolesLabel}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {req.roleSub}
            </p>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Auth Mechanism
            </div>
            <div
              className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100 truncate"
              title={req.authTitle}
            >
              {req.authTitle}
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {req.authSub}
            </p>
          </div>
        </div>
      </section>

      {/* Hardware Model Lifecycle Alert (when EOSS Passed) */}
      {view.tier.supportStatus.includes('EOSS Passed') && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-red-200/90 bg-red-50/70 px-4 py-2.5 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400" />
          <div>
            <span className="font-semibold">
              {view.tier.name} — {view.tier.supportStatus}:{' '}
            </span>
            <span>{view.tier.tagline}</span>
          </div>
        </div>
      )}

      {/* Version / Lifecycle Delta Note */}
      {delta && (
        <div
          role="note"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-2.5 text-xs ${
            deltaSeverity === 'critical'
              ? 'border-red-200 bg-red-50/70 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200'
              : deltaSeverity === 'warning'
                ? 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
                : 'border-indigo-200/80 bg-indigo-50/60 text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200'
          }`}
        >
          <AlertTriangle
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              deltaSeverity === 'critical'
                ? 'text-red-600 dark:text-red-400'
                : deltaSeverity === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-indigo-600 dark:text-indigo-400'
            }`}
          />
          <div>
            <span className="font-semibold">{delta.title}: </span>
            <span>{delta.summary}</span>
            {delta.bullets && delta.bullets.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px] opacity-90">
                {delta.bullets.map((b, idx) => (
                  <li key={idx}>{b}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Dynamic Additional Role Setup Callout (when Tier 2 or Tier 3 roles are active) */}
      {elevatedRoles.length > 0 && (
        <section
          ref={(el) => {
            sectionRefs.current.roles = el;
          }}
          data-req-section="roles"
          aria-label="Additional Role Setup for Active Scope"
          className={`rounded-xl border p-4 space-y-3 transition-all duration-300 ${
            flashedSection === 'roles'
              ? 'border-amber-400 bg-amber-50/60 ring-2 ring-amber-400/80 dark:border-amber-400 dark:bg-amber-950/30'
              : 'border-sky-200/90 bg-sky-50/45 dark:border-sky-900/60 dark:bg-sky-950/20'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                Additional Role Setup (Active Scope)
              </h3>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Required by {view.activePermissions.triggeredEndpointsCount} extended endpoint
                {view.activePermissions.triggeredEndpointsCount === 1 ? '' : 's'} currently enabled in API &amp; Scope.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetToLeastPrivilege}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              Reset to Least-Privilege
            </button>
          </div>

          <div className="space-y-2.5">
            {elevatedRoles.map((role) => (
              <div
                key={role.roleOrScope}
                className={`rounded-lg border p-3 text-xs ${
                  role.tier === 'elevated_optional'
                    ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30'
                    : 'border-sky-200 bg-white dark:border-sky-900/60 dark:bg-slate-900'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      role.tier === 'elevated_optional'
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200'
                        : 'bg-sky-100 text-sky-900 dark:bg-sky-900/60 dark:text-sky-200'
                    }`}
                  >
                    {role.tier === 'elevated_optional' ? 'Elevated (Optional)' : 'Multi-RO'}
                  </span>
                  <code className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {role.roleOrScope}
                  </code>
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{role.summary}</p>
                {role.setupSteps.length > 0 && (
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] text-slate-700 dark:text-slate-300">
                    {role.setupSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                )}
                {role.triggeredBy.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Triggered by:</span>
                    {role.triggeredBy.map((ep) => (
                      <code
                        key={ep.id}
                        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {ep.label}
                      </code>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Strictly Method-Scoped Setup Guide & 1-Minute Verification Test */}
      <section
        ref={(el) => {
          sectionRefs.current.setup = el;
        }}
        data-req-section="setup"
        className={`wb-card rounded-xl border overflow-hidden transition-all duration-300 ${
          flashedSection === 'setup'
            ? 'border-amber-400 ring-2 ring-amber-400/80 dark:border-amber-400'
            : 'border-slate-200/90 dark:border-slate-800/90'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3 dark:border-slate-800/80">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {methodMeta.label} — Step-by-Step Setup &amp; Verification
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {req.setupSummary}
            </p>
          </div>
          <CopyButton
            text={req.plainTextGuide}
            label="Copy Guide"
            copiedLabel="Guide Copied!"
            size="sm"
          />
        </div>

        <div
          className="flex flex-wrap items-center gap-4 border-b border-slate-200/80 px-4 dark:border-slate-800"
          role="tablist"
          aria-label="Method Setup Steps"
        >
          {req.setupOptions.map((opt) => {
            const isSelected = effectiveTab === opt.id;
            const Icon = opt.kind === 'cli' ? Terminal : Globe;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(opt.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{opt.tabLabel}</span>
              </button>
            );
          })}

          {req.verifyProbes.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'verify'}
              onClick={() => setActiveTab('verify')}
              className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                effectiveTab === 'verify'
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{req.verifyTabLabel}</span>
            </button>
          )}
        </div>

        <div className="p-5">
          {selectedOption && (
            selectedOption.codeBlock ? (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                <ol className="lg:col-span-6 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {selectedOption.steps.map((stepText, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {idx + 1}
                      </span>
                      <span>{stepText}</span>
                    </li>
                  ))}
                </ol>
                <div className="lg:col-span-6 rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800/90 dark:bg-[#0b101c]">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {selectedOption.codeBlockLabel ??
                        (selectedOption.kind === 'cli'
                          ? 'CLI Command Sequence'
                          : 'Configuration Reference')}
                    </span>
                    <CopyButton
                      text={selectedOption.codeBlock}
                      label="Copy"
                      size="xs"
                    />
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                    {selectedOption.codeBlock}
                  </pre>
                </div>
              </div>
            ) : (
              <ol className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {selectedOption.steps.map((stepText, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {idx + 1}
                    </span>
                    <span>{stepText}</span>
                  </li>
                ))}
              </ol>
            )
          )}

          {effectiveTab === 'verify' && (
            <div className="space-y-3">
              {req.verifyProbes.map((probe, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800/90 dark:bg-[#0b101c]"
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {probe.label}
                    </span>
                    <CopyButton text={probe.command} label="Copy" size="xs" />
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs text-indigo-700 dark:text-indigo-300">
                    {probe.command}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Known Collection Traps & Caveats (deep-linkable from Global Search) */}
      {blueprint.traps.length > 0 && (
        <section
          ref={(el) => {
            sectionRefs.current.traps = el;
          }}
          data-req-section="traps"
          aria-label="Known Collection Traps & Warnings"
          className={`wb-card rounded-xl border p-4 space-y-2.5 transition-all duration-300 ${
            flashedSection === 'traps'
              ? 'border-amber-400 ring-2 ring-amber-400/80 dark:border-amber-400'
              : 'border-slate-200/90 dark:border-slate-800/90'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              <span>Known Collection Traps ({blueprint.traps.length})</span>
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {blueprint.traps.map((trap) => {
              const isMatchedTrap =
                flashedSection === 'traps' &&
                flashedTerm &&
                trap.title.toLowerCase().includes(flashedTerm.toLowerCase());
              return (
                <div
                  key={trap.id}
                  className={`rounded-lg border px-3 py-2 text-xs transition-colors duration-300 ${
                    isMatchedTrap
                      ? 'border-amber-400 bg-amber-100/80 ring-1 ring-amber-400 dark:border-amber-400 dark:bg-amber-500/20'
                      : 'border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                    <span
                      className={`rounded px-1.5 py-0.2 font-mono text-[9px] uppercase ${
                        trap.severity === 'critical'
                          ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
                          : trap.severity === 'warning'
                            ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {trap.severity}
                    </span>
                    <span className="truncate">{trap.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                    {trap.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact 1-Row Official Documentation Link Strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200/80 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
          <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
          <span>Official Docs:</span>
        </span>
        {blueprint.officialGuides.map((g) => (
          <a
            key={g.url + g.title}
            href={g.url}
            target="_blank"
            rel="noopener noreferrer"
            title={g.docVersionScope}
            className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <span>{g.title}</span>
            <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
          </a>
        ))}
      </div>

      {/* Slim Local Reference Files Strip */}
      {blueprint.referenceFiles && blueprint.referenceFiles.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200/60 pt-2.5 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400"
          data-section="local-reference-files"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
            <FolderOpen className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Local Reference Files:</span>
          </span>
          {blueprint.referenceFiles.map((ref) => {
            const Icon =
              ref.type === 'xlsx'
                ? FileSpreadsheet
                : ref.type === 'zip'
                  ? Archive
                  : FileText;
            const isDownloadable = ref.type === 'xlsx' || ref.type === 'zip';
            return (
              <a
                key={ref.localPath + ref.title}
                href={ref.localPath}
                target="_blank"
                rel="noopener noreferrer"
                {...(isDownloadable ? { download: '' } : {})}
                title={ref.note ?? ref.localPath}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50/80 px-2.5 py-1 font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300 transition-colors"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                <span className="rounded bg-slate-200/80 px-1 py-0.2 font-mono text-[9px] font-bold uppercase text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  {ref.type}
                </span>
                <span>{ref.title}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
