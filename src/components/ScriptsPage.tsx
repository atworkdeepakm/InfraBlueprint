import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpenCheck,
  Download,
  FileCode2,
  FileText,
  Terminal,
} from 'lucide-react';
import type {
  ResolvedBlueprintView,
  ScriptLanguage,
  SelectionState,
} from '../types/blueprint';
import { downloadTextFile, exportScriptBundleZip } from '../utils/exporters';
import { generateScriptPair } from '../utils/scriptGenerators';
import { CopyButton } from './CopyButton';

interface ScriptsPageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  activeScopeLabel?: string;
}

const LANGUAGE_LABELS: Record<ScriptLanguage, string> = {
  python: 'Python (.py)',
  bash: 'Bash (.sh)',
  powershell: 'PowerShell (.ps1)',
};

export function ScriptsPage({
  view,
  selection,
  activeScopeLabel,
}: ScriptsPageProps) {
  const { scriptConfig } = view.methodMeta;
  const supportedLanguages: ScriptLanguage[] =
    scriptConfig.supportedLanguages && scriptConfig.supportedLanguages.length > 0
      ? scriptConfig.supportedLanguages
      : ['python'];

  const [language, setLanguage] = useState<ScriptLanguage>(supportedLanguages[0]);
  const [zipBusy, setZipBusy] = useState(false);

  // Sync language strictly to the method's operationally valid languages
  const effectiveLang: ScriptLanguage = supportedLanguages.includes(language)
    ? language
    : supportedLanguages[0];

  useEffect(() => {
    if (!supportedLanguages.includes(language)) {
      setLanguage(supportedLanguages[0]);
    }
  }, [view.blueprint.id, view.methodMeta.id, language, supportedLanguages]);

  const scriptPair = useMemo(
    () =>
      scriptConfig.mode === 'two-file-script'
        ? generateScriptPair(view, selection, effectiveLang, undefined, activeScopeLabel)
        : null,
    [scriptConfig.mode, view, selection, effectiveLang, activeScopeLabel],
  );

  const manualRunbookText = useMemo(() => {
    if (scriptConfig.mode !== 'manual-runbook') return '';
    const steps = scriptConfig.runbookSteps ?? [];
    return [
      `# ${view.blueprint.brand} ${view.blueprint.deviceFamily} — ${view.methodMeta.label} Manual Runbook`,
      `# Version: ${view.version.label} | Report Mode: ${selection.reportMode.toUpperCase()}`,
      '',
      'Steps:',
      ...steps.map((s, idx) => `${idx + 1}. ${s}`),
      '',
      `Expected Manual Artifacts (${view.dataCommands.length}):`,
      ...view.dataCommands.map(
        (cmd) => `- ${cmd.effectiveCommandOrPath}  ->  ${cmd.targetFileName}`,
      ),
      '',
    ].join('\n');
  }, [scriptConfig, view, selection.reportMode]);

  const handleDownloadBundle = async () => {
    if (!scriptPair) return;
    setZipBusy(true);
    try {
      await exportScriptBundleZip({
        commandsFileName: scriptPair.commandsFileName,
        commandsFileContent: scriptPair.commandsFileContent,
        runnerFileName: scriptPair.runnerFileName,
        runnerFileContent: scriptPair.runnerFileContent,
        readmeContent: scriptPair.readmeContent,
        bundleName: `InfraBlueprint_${view.blueprint.id}_${scriptPair.effectiveMethod}_${effectiveLang}_bundle.zip`,
      });
    } finally {
      setZipBusy(false);
    }
  };

  if (scriptConfig.mode === 'manual-runbook') {
    const steps = scriptConfig.runbookSteps ?? [];
    return (
      <div className="space-y-4" data-page="scripts" data-script-mode="manual-runbook">
        {/* Clean 1-Row Runbook Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <BookOpenCheck className="h-3.5 w-3.5" />
              <span>Manual Collection Runbook</span>
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {scriptConfig.preferredLanguageNote}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <CopyButton text={manualRunbookText} label="Copy Runbook" size="sm" />
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `InfraBlueprint_${view.blueprint.id}_manual_runbook.txt`,
                  manualRunbookText,
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Runbook (.txt)</span>
            </button>
          </div>
        </div>

        {/* Clean Step-by-Step Operator Procedure */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-lg border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
              {view.methodMeta.label} — Step-by-Step Procedure
            </h2>
            <ol className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {steps.map((stepText, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {idx + 1}
                  </span>
                  <span>{stepText}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-5 rounded-lg border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
              Expected Manual Captures ({view.dataCommands.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {view.dataCommands.map((cmd) => (
                <div key={cmd.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    {cmd.effectiveCommandOrPath}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                    &rarr; {cmd.targetFileName}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-page="scripts" data-script-mode="two-file-script">
      {/* Compact Top Toolbar — ONLY supported languages shown */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
            role="group"
            aria-label="Supported Script Languages"
          >
            {supportedLanguages.map((langId) => (
              <button
                key={langId}
                type="button"
                onClick={() => setLanguage(langId)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  effectiveLang === langId
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {LANGUAGE_LABELS[langId]}
              </button>
            ))}
          </div>

          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {scriptPair?.targetCount ?? 0} targets from Report
          </span>

          <span className="hidden xl:inline text-xs text-slate-500 dark:text-slate-400">
            {scriptConfig.preferredLanguageNote}
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownloadBundle}
          disabled={zipBusy || !scriptPair}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Archive className="h-3.5 w-3.5" />
          <span>{zipBusy ? 'Bundling...' : 'Download Script Bundle (.zip)'}</span>
        </button>
      </div>

      {/* Clean 2-Column Side-by-Side Split (Viewport Fitted) */}
      {scriptPair && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[calc(100vh-250px)] min-h-[480px]">
            {/* Left Column (4 cols): File 1 — Commands / Endpoints File */}
            <div className="lg:col-span-4 flex flex-col min-h-0 rounded-lg border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/70">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      File 1: {scriptPair.commandsFileName}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      Target list ({scriptPair.targetCount} active lines)
                    </div>
                  </div>
                </div>
                <CopyButton text={scriptPair.commandsFileContent} label="Copy File 1" size="xs" />
              </div>
              <pre className="flex-1 overflow-auto bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {scriptPair.commandsFileContent}
              </pre>
            </div>

            {/* Right Column (8 cols): File 2 — Dynamic Runner Script */}
            <div className="lg:col-span-8 flex flex-col min-h-0 rounded-lg border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/70">
                <div className="flex items-center gap-2 min-w-0">
                  {effectiveLang === 'python' ? (
                    <FileCode2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Terminal className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      File 2: {scriptPair.runnerFileName}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      Dynamically reads {scriptPair.commandsFileName} &amp; bundles .zip pack
                    </div>
                  </div>
                </div>
                <CopyButton text={scriptPair.runnerFileContent} label="Copy File 2" size="xs" />
              </div>
              <pre className="flex-1 overflow-auto bg-slate-50 p-3.5 font-mono text-[11px] leading-relaxed text-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {scriptPair.runnerFileContent}
              </pre>
            </div>
          </div>

          {/* Compact 1-Line How to Run Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-4 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 min-w-0">
              <span className="shrink-0 font-semibold text-slate-700 dark:text-slate-300">
                How to Run:
              </span>
              <code className="truncate font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                {scriptPair.howToRunCmd}
              </code>
            </div>
            <CopyButton text={scriptPair.howToRunCmd} label="Copy" size="xs" />
          </div>
        </>
      )}
    </div>
  );
}
