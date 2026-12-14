import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, Copy, KeyRound, Search } from 'lucide-react';
import type {
  CollectionMethodId,
  ResolvedBlueprintView,
  SelectionState,
} from '../types/blueprint';
import { CopyButton } from './CopyButton';
import { METHOD_INFO } from '../utils/methodMeta';
import {
  PERMISSION_TIER_META,
  getBaselineMethodRole,
  normalizeCommandScopeMeta,
} from '../utils/scopePermissionEngine';

interface CommandsPageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  highlightCommandId?: string | null;
  onConsumeHighlight?: () => void;
  onSwitchMethod: (method: CollectionMethodId) => void;
  onToggleEndpoint?: (endpointId: string) => void;
  onConfigureScope?: () => void;
}

function IconCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied' : `Copy: ${text}`}
      aria-label={`Copy ${text}`}
      className={`inline-flex h-6 w-6 items-center justify-center rounded transition-opacity cursor-pointer ${
        copied
          ? 'text-emerald-600 opacity-100 dark:text-emerald-400'
          : 'text-slate-400 opacity-45 hover:bg-slate-100 hover:text-slate-700 group-hover:opacity-100 dark:hover:bg-slate-800 dark:hover:text-slate-200'
      }`}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

export function CommandsPage({
  view,
  selection,
  highlightCommandId,
  onConsumeHighlight,
  onSwitchMethod,
  onToggleEndpoint,
  onConfigureScope,
}: CommandsPageProps) {
  const [query, setQuery] = useState('');
  const [flashedId, setFlashedId] = useState<string | null>(null);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const methodInfo = METHOD_INFO[selection.method];
  const isRest = methodInfo.isRestEndpoint;
  const baselineRole = getBaselineMethodRole(view.blueprint, view.methodMeta.id);

  useEffect(() => {
    if (!highlightCommandId) return;
    setQuery('');
    setFlashedId(highlightCommandId);
    const frame = window.requestAnimationFrame(() => {
      const el = rowRefs.current.get(highlightCommandId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    const timer = window.setTimeout(() => setFlashedId(null), 2200);
    onConsumeHighlight?.();
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [highlightCommandId, onConsumeHighlight]);

  const filteredAllCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return view.allMethodDataCommands;
    return view.allMethodDataCommands.filter(
      (cmd) =>
        cmd.effectiveCommandOrPath.toLowerCase().includes(q) ||
        cmd.targetFileName.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.feedsTabs.some((t) => t.toLowerCase().includes(q)),
    );
  }, [view.allMethodDataCommands, query]);

  const copyAllText = useMemo(() => {
    const selectedVisible = filteredAllCommands.filter((c) =>
      view.selectedEndpointIds.has(c.id),
    );
    const available = selectedVisible.filter((c) => c.effectiveStatus !== 'unavailable');
    const items = available.length > 0 ? available : selectedVisible;
    if (isRest) {
      return items
        .map((c) => `${c.httpMethod ?? 'GET'} ${c.effectiveCommandOrPath}  # -> ${c.targetFileName}`)
        .join('\n');
    }
    if (
      selection.method === 'ps_cim' ||
      selection.method === 'vcf_powercli' ||
      selection.method === 'linux_cli'
    ) {
      return items
        .map((c) => `${c.effectiveCommandOrPath}  # -> ${c.targetFileName}`)
        .join('\n');
    }
    if (
      selection.method === 'ssh_cli' ||
      selection.method === 'win_cli' ||
      selection.method === 'bmc_cli' ||
      selection.method === 'pstcli' ||
      selection.method === 'uemcli'
    ) {
      return items.map((c) => `${c.effectiveCommandOrPath} > ${c.targetFileName}`).join('\n');
    }
    return items.map((c) => `${c.effectiveCommandOrPath}  [${c.targetFileName}]`).join('\n');
  }, [filteredAllCommands, view.selectedEndpointIds, isRest, selection.method]);

  const isUnsupported = view.methodSupport.status === 'unsupported';
  const modeLabel =
    selection.reportMode === 'baseline'
      ? 'Baseline'
      : selection.reportMode === 'general'
        ? 'General'
        : selection.reportMode === 'detailed'
          ? 'Detailed'
          : 'Custom';

  const authFlowText =
    view.blueprint.authFlowBannerByMethod?.[view.methodMeta.id] ??
    (view.discoveryAuthCommands.length > 0
      ? `Auth Flow: ${view.discoveryAuthCommands
          .map((c) => `${c.httpMethod ?? ''} ${c.effectiveCommandOrPath}`.trim())
          .join(' -> ')}`
      : `Auth Flow: ${view.methodMeta.label}`);

  return (
    <div className="space-y-3" data-page="commands">
      {/* Compact Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search endpoints, commands, files..."
              className="w-64 rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Selected <strong className="font-mono">{view.activePermissions.selectedCount}</strong> /{' '}
            <strong className="font-mono">{view.activePermissions.totalCount}</strong> ({modeLabel})
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {onConfigureScope && (
            <button
              type="button"
              onClick={onConfigureScope}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
            >
              <span>Configure Full Scope &amp; Presets</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <CopyButton
            text={copyAllText}
            label="Copy Active"
            copiedLabel="Copied Active"
            size="sm"
          />
        </div>
      </div>

      {isUnsupported && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50/80 px-4 py-2 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            <span>
              <strong>{view.methodMeta.label} is unavailable/incomplete on {view.version.label}.</strong> Switch to SSH CLI for automated collection.
            </span>
          </div>
          {view.version.deltaAlert?.recommendedMethod && (
            <button
              type="button"
              onClick={() => onSwitchMethod(view.version.deltaAlert!.recommendedMethod!)}
              className="rounded bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              Switch to SSH CLI
            </button>
          )}
        </div>
      )}

      {/* Slim 1-Line Auth Flow Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100/80 px-4 py-2 text-xs dark:bg-slate-900/90">
        <div className="flex items-center gap-2 min-w-0">
          <KeyRound className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span className="truncate font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300">
            {authFlowText}
          </span>
        </div>
        {view.discoveryAuthCommands.length > 0 && (
          <CopyButton
            text={view.discoveryAuthCommands
              .map((c) => `${c.httpMethod ?? ''} ${c.effectiveCommandOrPath}`.trim())
              .join('\n')}
            label="Copy Auth"
            size="xs"
          />
        )}
      </div>

      {/* Compact Clean 5-Column Reference Table */}
      <div className="rounded-lg border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-50/70 text-[10px] uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="w-10 px-3 py-2.5 text-center">Use</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Method</th>
                <th className="px-3 py-2.5">Endpoint / Command</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Permission</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Output File</th>
                <th className="px-3 py-2.5">Feeds Sheet(s)</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Copy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredAllCommands.map((cmd) => {
                const unavailable = cmd.effectiveStatus === 'unavailable';
                const isSelected = view.selectedEndpointIds.has(cmd.id);
                const meta = normalizeCommandScopeMeta(cmd, baselineRole);
                const tierMeta = PERMISSION_TIER_META[meta.permissionTier];
                const activeFeeds = cmd.feedsTabs.filter((t) => view.activeTabNames.has(t));
                const copyValue = cmd.httpMethod
                  ? `${cmd.httpMethod} ${cmd.effectiveCommandOrPath}`
                  : cmd.effectiveCommandOrPath;
                const isFlashed = flashedId === cmd.id;
                return (
                  <tr
                    key={cmd.id}
                    ref={(el) => {
                      if (el) rowRefs.current.set(cmd.id, el);
                      else rowRefs.current.delete(cmd.id);
                    }}
                    className={`group transition-colors duration-300 ${
                      isFlashed
                        ? 'bg-amber-100/90 ring-2 ring-inset ring-amber-400 dark:bg-amber-500/25 dark:ring-amber-400/70'
                        : unavailable
                          ? 'bg-red-50/70 dark:bg-red-950/30'
                          : isSelected
                            ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                            : 'bg-slate-50/40 opacity-60 hover:opacity-90 dark:bg-slate-950/30'
                    }`}
                  >
                    <td className="px-3 py-2.5 align-top text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleEndpoint?.(cmd.id)}
                        aria-label={`Toggle ${cmd.targetFileName}`}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          unavailable
                            ? 'bg-red-600 text-white'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                        }`}
                      >
                        {unavailable
                          ? 'UNAVAIL'
                          : cmd.httpMethod ?? methodInfo.commandBadge}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        <code
                          className={`font-mono font-semibold ${
                            unavailable
                              ? 'line-through text-red-700 dark:text-red-300'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {cmd.effectiveCommandOrPath}
                        </code>
                        {cmd.schemaStatus === 'endpoint_verified' && (
                          <span
                            title="Endpoint URI is verified from vendor documentation; raw JSON schema sample pending live capture"
                            className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-300/80 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70"
                          >
                            URI Verified • Schema Pending
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {cmd.versionNote ?? cmd.description}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      <span
                        title={`${meta.requiredPermissions.join(', ')}${meta.permissionNote ? ` — ${meta.permissionNote}` : ''}`}
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          meta.permissionTier === 'elevated_optional'
                            ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-300/80 dark:bg-amber-950/60 dark:text-amber-300'
                            : meta.permissionTier === 'multi_readonly'
                              ? 'bg-sky-50 text-sky-800 ring-1 ring-sky-300/80 dark:bg-sky-950/60 dark:text-sky-300'
                              : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300'
                        }`}
                      >
                        {tierMeta.shortBadge}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 align-top font-mono text-[11px] text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {cmd.targetFileName}
                    </td>
                    <td className="px-3 py-2.5 align-top text-[11px] text-slate-500 dark:text-slate-400">
                      {activeFeeds.length > 0 ? activeFeeds.join(' · ') : '—'}
                    </td>
                    <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                      <IconCopyButton text={copyValue} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredAllCommands.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-500">
              No commands match your current search.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
