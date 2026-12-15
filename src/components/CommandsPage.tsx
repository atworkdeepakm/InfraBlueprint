import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  KeyRound,
  Layers,
  Search,
  ShieldAlert,
  Table2,
} from 'lucide-react';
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
import {
  DEVICE_PART_META,
  DEVICE_PART_ORDER,
  explainEndpoint,
  type DevicePartId,
  type EndpointExplanation,
} from '../utils/apiExplainer';

interface CommandsPageProps {
  view: ResolvedBlueprintView;
  selection: SelectionState;
  highlightCommandId?: string | null;
  onConsumeHighlight?: () => void;
  onSwitchMethod: (method: CollectionMethodId) => void;
  onToggleEndpoint?: (endpointId: string) => void;
  onConfigureScope?: () => void;
  onViewRawSample?: (fileName: string) => void;
  onViewReportSheet?: (sheetName: string) => void;
}

function IconCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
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
  onViewRawSample,
  onViewReportSheet,
}: CommandsPageProps) {
  const [query, setQuery] = useState('');
  const [activePart, setActivePart] = useState<DevicePartId | 'all'>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [flashedId, setFlashedId] = useState<string | null>(null);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const methodInfo = METHOD_INFO[selection.method];
  const isRest = methodInfo.isRestEndpoint;
  const baselineRole = getBaselineMethodRole(view.blueprint, view.methodMeta.id);

  // Reset part filter and expanded rows cleanly when switching device or method
  useEffect(() => {
    setActivePart('all');
    setExpandedIds(new Set());
  }, [view.blueprint.id, selection.method]);

  // Preserve Phase 1 Ctrl+K deep-link scroll & 2s highlight
  useEffect(() => {
    if (!highlightCommandId) return;
    setQuery('');
    setActivePart('all');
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

  const explanationsById = useMemo(() => {
    const map = new Map<string, EndpointExplanation>();
    for (const cmd of view.allMethodDataCommands) {
      map.set(cmd.id, explainEndpoint(cmd, view.blueprint, selection.method));
    }
    return map;
  }, [view.allMethodDataCommands, view.blueprint, selection.method]);

  // Live counts per Device Part across the active device + method
  const partCounts = useMemo(() => {
    const counts = new Map<DevicePartId, number>();
    for (const cmd of view.allMethodDataCommands) {
      const exp = explanationsById.get(cmd.id);
      if (!exp) continue;
      const partId = exp.devicePart.id;
      counts.set(partId, (counts.get(partId) ?? 0) + 1);
    }
    return DEVICE_PART_ORDER.filter((id) => (counts.get(id) ?? 0) > 0).map((id) => ({
      meta: DEVICE_PART_META[id],
      count: counts.get(id) ?? 0,
    }));
  }, [view.allMethodDataCommands, explanationsById]);

  const filteredAllCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return view.allMethodDataCommands.filter((cmd) => {
      const exp = explanationsById.get(cmd.id);
      if (activePart !== 'all' && exp?.devicePart.id !== activePart) {
        return false;
      }
      if (!q) return true;
      return (
        cmd.effectiveCommandOrPath.toLowerCase().includes(q) ||
        cmd.targetFileName.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.feedsTabs.some((t) => t.toLowerCase().includes(q)) ||
        (exp?.devicePart.label.toLowerCase().includes(q) ?? false)
      );
    });
  }, [view.allMethodDataCommands, explanationsById, activePart, query]);

  const allVisibleExpanded = useMemo(
    () =>
      filteredAllCommands.length > 0 &&
      filteredAllCommands.every((c) => expandedIds.has(c.id)),
    [filteredAllCommands, expandedIds],
  );

  const toggleExpandRow = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleExpandAll = () => {
    if (allVisibleExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filteredAllCommands.map((c) => c.id)));
    }
  };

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

        <div className="flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={handleToggleExpandAll}
            disabled={filteredAllCommands.length === 0}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            {allVisibleExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            )}
            <span>{allVisibleExpanded ? 'Collapse All' : 'Expand All'}</span>
          </button>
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

      {/* Single-Row Device Part Filter Strip */}
      {partCounts.length > 1 && (
        <div
          aria-label="Filter endpoints by device subsystem"
          className="wb-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Layers className="h-3.5 w-3.5" />
            <span>Device Part:</span>
          </span>
          <button
            type="button"
            onClick={() => setActivePart('all')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              activePart === 'all'
                ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>All Parts</span>
            <span
              className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                activePart === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {view.allMethodDataCommands.length}
            </span>
          </button>
          {partCounts.map(({ meta, count }) => {
            const isActive = activePart === meta.id;
            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => setActivePart(isActive ? 'all' : meta.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? meta.activeChipClass
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span>{meta.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                    isActive
                      ? 'bg-black/15 text-current dark:bg-black/20'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Clean Reference Table with Inline Expandable Context Drawer */}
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
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Actions</th>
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
                const isExpanded = expandedIds.has(cmd.id);
                const explanation = explanationsById.get(cmd.id)!;

                return (
                  <Fragment key={cmd.id}>
                    <tr
                      ref={(el) => {
                        if (el) rowRefs.current.set(cmd.id, el);
                        else rowRefs.current.delete(cmd.id);
                      }}
                      onClick={() => toggleExpandRow(cmd.id)}
                      className={`group transition-colors duration-300 cursor-pointer ${
                        isFlashed
                          ? 'bg-amber-100/90 ring-2 ring-inset ring-amber-400 dark:bg-amber-500/25 dark:ring-amber-400/70'
                          : isExpanded
                            ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                            : unavailable
                              ? 'bg-red-50/70 dark:bg-red-950/30'
                              : isSelected
                                ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                                : 'bg-slate-50/40 opacity-60 hover:opacity-90 dark:bg-slate-950/30'
                      }`}
                    >
                      <td
                        className="px-3 py-2.5 align-top text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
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
                        <div className="flex flex-wrap items-center gap-1.5">
                          <code
                            className={`font-mono font-semibold ${
                              unavailable
                                ? 'line-through text-red-700 dark:text-red-300'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {cmd.effectiveCommandOrPath}
                          </code>
                          <span
                            title={explanation.devicePart.layerDescription}
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${explanation.devicePart.badgeClass}`}
                          >
                            {explanation.devicePart.shortLabel}
                          </span>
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
                      <td
                        className="px-3 py-2.5 align-top text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleExpandRow(cmd.id)}
                            aria-expanded={isExpanded}
                            aria-label={isExpanded ? 'Hide explanation' : 'Explain endpoint'}
                            className={`inline-flex items-center gap-0.5 rounded px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                              isExpanded
                                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                            }`}
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                            <span>Explain</span>
                          </button>
                          <IconCopyButton text={copyValue} />
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/75 dark:bg-slate-950/55">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900/95">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              {/* Micro-Block 1: Device Layer */}
                              <div className="space-y-1">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                  Device Layer
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${explanation.devicePart.badgeClass}`}
                                  >
                                    {explanation.devicePart.label}
                                  </span>
                                </div>
                                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                                  {explanation.devicePart.layerDescription}
                                </p>
                              </div>

                              {/* Micro-Block 2: What This API / Command Does */}
                              <div className="space-y-1.5">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                  What This {isRest ? 'API' : 'Command'} Does
                                </div>
                                <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
                                  {explanation.plainSummary}
                                </p>
                                {explanation.decodedParams.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                                    {explanation.decodedParams.map((dp) => (
                                      <span
                                        key={dp.param}
                                        title={dp.meaning}
                                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                                      >
                                        <code className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                                          {dp.param}
                                        </code>
                                        <span className="text-slate-400">·</span>
                                        <span>{dp.meaning}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Micro-Block 3: Outputs & Feeds Into */}
                              <div className="space-y-1.5">
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                  Outputs &amp; Feeds Into
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onViewRawSample?.(explanation.linkedArtifacts.rawFileName)
                                    }
                                    disabled={!onViewRawSample}
                                    title={
                                      explanation.linkedArtifacts.hasSyntheticSample
                                        ? `Jump to Raw Output: ${explanation.linkedArtifacts.rawFileName}`
                                        : `View Raw Output placeholder for ${explanation.linkedArtifacts.rawFileName}`
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50/70 px-2 py-1 font-mono text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-default dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-950 cursor-pointer"
                                  >
                                    <FileCode2 className="h-3 w-3 shrink-0" />
                                    <span>{explanation.linkedArtifacts.rawFileName}</span>
                                    {explanation.linkedArtifacts.hasSyntheticSample && (
                                      <span className="rounded bg-indigo-600/15 px-1 py-0.2 font-sans text-[9px] font-semibold uppercase text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-200">
                                        {explanation.linkedArtifacts.sampleFormat ?? 'sample'}
                                      </span>
                                    )}
                                  </button>

                                  {explanation.linkedArtifacts.reportSheets.map((sheet) => (
                                    <button
                                      key={sheet.sheetName}
                                      type="button"
                                      onClick={() => onViewReportSheet?.(sheet.sheetName)}
                                      disabled={!onViewReportSheet}
                                      title={`Jump to Report sheet: ${sheet.sheetName}`}
                                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:cursor-default dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                                    >
                                      <Table2 className="h-3 w-3 shrink-0 text-slate-400" />
                                      <span>{sheet.sheetName}</span>
                                      {sheet.columnCount > 0 && (
                                        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                                          · {sheet.columnCount} cols
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Micro-Block 4: Permissions & Watch-Outs (hidden cleanly if none) */}
                              {explanation.watchOuts.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    <ShieldAlert className="h-3 w-3 text-amber-500" />
                                    <span>Permissions &amp; Watch-Outs</span>
                                  </div>
                                  <ul className="space-y-1">
                                    {explanation.watchOuts.map((w, idx) => (
                                      <li
                                        key={`${w.kind}-${idx}`}
                                        className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300"
                                      >
                                        <span
                                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                            w.severity === 'critical'
                                              ? 'bg-rose-500'
                                              : w.severity === 'warning'
                                                ? 'bg-amber-500'
                                                : 'bg-sky-500'
                                          }`}
                                        />
                                        <span>
                                          <strong className="font-semibold text-slate-800 dark:text-slate-100">
                                            {w.title}:
                                          </strong>{' '}
                                          {w.detail}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>

          {filteredAllCommands.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-500">
              No commands match your current search or Device Part filter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
