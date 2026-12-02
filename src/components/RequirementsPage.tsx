import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Globe,
  Terminal,
} from 'lucide-react';
import type {
  CollectionMethodId,
  ResolvedBlueprintView,
  SelectionState,
} from '../types/blueprint';
import { CopyButton } from './CopyButton';

interface RequirementsPageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  onSwitchMethod: (method: CollectionMethodId) => void;
}

type OnboardingTabId = 'gui' | 'cli' | 'verify';

export function RequirementsPage({
  view,
  selection,
  onSwitchMethod,
}: RequirementsPageProps) {
  const { blueprint, version, methodSupport } = view;
  const guide = blueprint.onboardingGuide;
  const [onboardingTab, setOnboardingTab] = useState<OnboardingTabId>(() =>
    guide?.cliFirst ? 'cli' : 'gui',
  );

  useEffect(() => {
    setOnboardingTab(guide?.cliFirst ? 'cli' : 'gui');
  }, [blueprint.id, guide?.cliFirst]);

  const delta = version.deltaAlert;

  const prereq = blueprint.prerequisiteSummary;
  const portInfo =
    prereq?.portSummaryByMethod[view.methodMeta.id] ??
    (selection.method === 'ssh_cli'
      ? { title: 'SSH TCP 22', sub: 'Inbound TCP 22 from Collector Host.' }
      : { title: 'HTTPS TCP 443', sub: 'Inbound TCP 443 from Collector Host.' });
  const authInfo =
    prereq?.authSummaryByMethod[view.methodMeta.id] ?? {
      title: 'Read-Only API / CLI Auth',
      sub: 'Scoped to least-privilege read-only access.',
    };

  const isUnsupported = methodSupport.status === 'unsupported';

  return (
    <div className="space-y-5" data-page="requirements">
      {/* Inline Page Title + Single Subtle Version Compatibility Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Collection Prerequisites
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${isUnsupported || delta?.severity === 'critical'
              ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
              : delta?.severity === 'warning'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
          >
            {isUnsupported || delta?.severity === 'critical' ? (
              <AlertTriangle className="h-3 w-3" />
            ) : (
              <CheckCircle2 className="h-3 w-3" />
            )}
            <span>
              {version.label} · {version.restApiVersion} · {methodSupport.badge}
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
            <span>Switch to SSH CLI ({delta.title})</span>
          </button>
        )}
      </div>

      {/* Single Sleek 4-Column Summary Strip Separated by Light Vertical Dividers */}
      <section
        aria-label="Prerequisites Summary Strip"
        className="rounded-lg border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 divide-y divide-slate-200/80 sm:grid-cols-2 lg:grid-cols-4 sm:divide-y-0 lg:divide-x dark:divide-slate-800">
          <div className="px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {prereq?.targetLabel ?? 'Target'}
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
              {prereq?.targetValue ?? 'Management VIP (vir0)'}
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {prereq?.targetSub ?? 'HA failover-safe management endpoint.'}
            </p>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Port
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
              {portInfo.title}
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {portInfo.sub}
            </p>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {prereq?.roleLabel ?? 'Read-Only Role'}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <code className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-xs font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                {prereq?.roleValue ?? 'readonly'}
              </code>
              <span className="text-[11px] font-medium text-red-600 dark:text-red-400">
                {prereq?.neverRolesLabel ?? 'Never admin'}
              </span>
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {prereq?.roleSub ?? 'Strictly read-only query permissions.'}
            </p>
          </div>

          <div className="px-4 py-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Auth
            </div>
            <div className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100 truncate" title={authInfo.title}>
              {authInfo.title}
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
              {authInfo.sub}
            </p>
          </div>
        </div>
      </section>

      {/* Version / Lifecycle Delta Note (when active version defines a specific warning or note) */}
      {delta && (
        <div
          role="note"
          className={`flex items-start gap-2.5 rounded-lg border px-4 py-2.5 text-xs ${delta.severity === 'critical'
            ? 'border-red-200 bg-red-50/70 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200'
            : delta.severity === 'warning'
              ? 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
              : 'border-indigo-200/80 bg-indigo-50/60 text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200'
            }`}
        >
          <AlertTriangle
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${delta.severity === 'critical'
              ? 'text-red-600 dark:text-red-400'
              : delta.severity === 'warning'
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

      {/* Clean Tabbed Official Step-by-Step Client Setup Guide */}
      {guide && (
        <section className="rounded-lg border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Official Step-by-Step Client Setup Guide
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Client-ready instructions to provision the read-only collector account.
              </p>
            </div>
            <CopyButton
              text={guide.plainTextGuide}
              label="Copy Guide"
              copiedLabel="Guide Copied!"
              size="sm"
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-4 border-b border-slate-200/80 px-4 dark:border-slate-800"
            role="tablist"
            aria-label="Client Setup Options"
          >
            {(guide.cliFirst ? ['cli', 'gui'] as const : ['gui', 'cli'] as const).map((tabKey) =>
              tabKey === 'cli' ? (
                <button
                  key="cli"
                  type="button"
                  role="tab"
                  aria-selected={onboardingTab === 'cli'}
                  onClick={() => setOnboardingTab('cli')}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${onboardingTab === 'cli'
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                >
                  <Terminal className="h-3.5 w-3.5" />
                  <span>{guide.cliTabLabel}</span>
                </button>
              ) : (
                <button
                  key="gui"
                  type="button"
                  role="tab"
                  aria-selected={onboardingTab === 'gui'}
                  onClick={() => setOnboardingTab('gui')}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${onboardingTab === 'gui'
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>{guide.guiTabLabel}</span>
                </button>
              ),
            )}

            <button
              type="button"
              role="tab"
              aria-selected={onboardingTab === 'verify'}
              onClick={() => setOnboardingTab('verify')}
              className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${onboardingTab === 'verify'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{guide.verifyTabLabel}</span>
            </button>
          </div>

          <div className="p-5">
            {onboardingTab === 'gui' && (
              guide.guiCodeBlock ? (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                  <ol className="lg:col-span-6 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {guide.guiSteps.map((stepText, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {idx + 1}
                        </span>
                        <span>{stepText}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="lg:col-span-6 rounded-lg bg-slate-50 p-3.5 dark:bg-slate-950">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Remote Commands
                      </span>
                      <CopyButton text={guide.guiCodeBlock} label="Copy" size="xs" />
                    </div>
                    <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                      {guide.guiCodeBlock}
                    </pre>
                  </div>
                </div>
              ) : (
                <ol className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {guide.guiSteps.map((stepText, idx) => (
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

            {onboardingTab === 'cli' && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
                <ol className="lg:col-span-6 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {guide.cliSteps.map((stepText, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {idx + 1}
                      </span>
                      <span>{stepText}</span>
                    </li>
                  ))}
                </ol>
                <div className="lg:col-span-6 rounded-lg bg-slate-50 p-3.5 dark:bg-slate-950">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      CLI Command Sequence
                    </span>
                    <CopyButton text={guide.cliCodeBlock} label="Copy" size="xs" />
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                    {guide.cliCodeBlock}
                  </pre>
                </div>
              </div>
            )}

            {onboardingTab === 'verify' && (
              <div className="space-y-3">
                {guide.verifyProbes.map((probe, idx) => (
                  <div key={idx} className="rounded-lg bg-slate-50 p-3.5 dark:bg-slate-950">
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
    </div>
  );
}
