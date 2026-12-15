import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Braces,
  CornerDownLeft,
  HardDrive,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  Table2,
  Terminal,
  X,
} from 'lucide-react';
import {
  hydrateCompactSearchIndex,
  queryGlobalSearch,
  type CompactSearchBundle,
  type GlobalSearchItem,
  type SearchResultCategory,
  type SearchScope,
} from '../utils/globalSearchIndex';

interface GlobalSearchModalProps {
  open: boolean;
  activeDeviceId?: string;
  activeDeviceName?: string;
  onClose: () => void;
  onSelectResult: (item: GlobalSearchItem) => void;
}

// Module-level session cache for lazily fetched public/search-index.json (cleared on error so retry works)
let cachedSearchIndexPromise: Promise<GlobalSearchItem[]> | null = null;

function fetchSearchIndexOnce(): Promise<GlobalSearchItem[]> {
  if (cachedSearchIndexPromise) return cachedSearchIndexPromise;
  const base =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ||
    './';
  const url = `${base.endsWith('/') ? base : `${base}/`}search-index.json`;
  cachedSearchIndexPromise = fetch(url)
    .then((res) => {
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} loading search-index.json`);
      }
      return res.json() as Promise<CompactSearchBundle>;
    })
    .then((bundle) => hydrateCompactSearchIndex(bundle))
    .catch((err) => {
      cachedSearchIndexPromise = null;
      throw err;
    });
  return cachedSearchIndexPromise;
}

const SCOPE_TABS: Array<{ id: SearchScope; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'device', label: 'Devices' },
  { id: 'api', label: 'Scope & APIs' },
  { id: 'json', label: 'Raw JSON & Keys' },
  { id: 'header', label: 'Report Headers' },
  { id: 'requirement', label: 'Auth & Traps' },
];

const CATEGORY_META: Record<
  SearchResultCategory,
  { label: string; icon: typeof HardDrive; pillCls: string }
> = {
  device: {
    label: 'Device',
    icon: HardDrive,
    pillCls:
      'bg-indigo-50 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-indigo-800/70',
  },
  api: {
    label: 'API / Cmd',
    icon: Terminal,
    pillCls:
      'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800/70',
  },
  json: {
    label: 'Raw JSON',
    icon: Braces,
    pillCls:
      'bg-sky-50 text-sky-700 ring-sky-200/80 dark:bg-sky-950/70 dark:text-sky-300 dark:ring-sky-800/70',
  },
  header: {
    label: 'Header',
    icon: Table2,
    pillCls:
      'bg-violet-50 text-violet-700 ring-violet-200/80 dark:bg-violet-950/70 dark:text-violet-300 dark:ring-violet-800/70',
  },
  requirement: {
    label: 'Auth / Trap',
    icon: ShieldAlert,
    pillCls:
      'bg-amber-50 text-amber-800 ring-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800/70',
  },
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({
  text,
  tokens,
}: {
  text: string;
  tokens: string[];
}) {
  if (!tokens.length || !text) return <>{text}</>;
  const pattern = tokens.map(escapeRegExp).filter(Boolean).join('|');
  if (!pattern) return <>{text}</>;
  const regex = new RegExp(`(${pattern})`, 'gi');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, idx) =>
        tokens.some((t) => part.toLowerCase() === t) ? (
          <mark
            key={idx}
            className="rounded bg-amber-200/90 px-0.5 text-slate-950 dark:bg-amber-400/35 dark:text-amber-100"
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        ),
      )}
    </>
  );
}

export function GlobalSearchModal({
  open,
  activeDeviceId,
  activeDeviceName,
  onClose,
  onSelectResult,
}: GlobalSearchModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [currentDeviceOnly, setCurrentDeviceOnly] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [index, setIndex] = useState<GlobalSearchItem[]>([]);
  const [indexLoading, setIndexLoading] = useState(false);
  const [indexError, setIndexError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const loadIndex = useCallback(() => {
    setIndexLoading(true);
    setIndexError(null);
    let cancelled = false;
    fetchSearchIndexOnce()
      .then((items) => {
        if (!cancelled) {
          setIndex(items);
          setIndexLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setIndexError(
            err instanceof Error ? err.message : 'Failed to load search index.',
          );
          setIndexLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Lazily fetch public/search-index.json on first modal open
  useEffect(() => {
    if (!open || index.length > 0 || indexLoading) return;
    return loadIndex();
  }, [open, index.length, indexLoading, loadIndex]);

  // 120ms debounce on search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(rawInput);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [rawInput]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    if (!activeDeviceId) {
      setCurrentDeviceOnly(false);
    }
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, activeDeviceId]);

  const queryTokens = useMemo(
    () =>
      debouncedQuery
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [debouncedQuery],
  );

  const searchResponse = useMemo(() => {
    if (index.length === 0) {
      return {
        results: [],
        totalMatches: 0,
        countsByScope: {
          all: 0,
          device: 0,
          api: 0,
          json: 0,
          header: 0,
          requirement: 0,
        },
      };
    }
    return queryGlobalSearch(index, debouncedQuery, {
      scope,
      currentDeviceOnly: Boolean(activeDeviceId && currentDeviceOnly),
      activeDeviceId,
      maxResults: 50,
    });
  }, [index, debouncedQuery, scope, currentDeviceOnly, activeDeviceId]);

  const { results, totalMatches, countsByScope } = searchResponse;

  useEffect(() => {
    setActiveIndex(0);
  }, [debouncedQuery, scope, currentDeviceOnly]);

  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const idx = SCOPE_TABS.findIndex((t) => t.id === scope);
      const nextIdx = e.shiftKey
        ? (idx - 1 + SCOPE_TABS.length) % SCOPE_TABS.length
        : (idx + 1) % SCOPE_TABS.length;
      setScope(SCOPE_TABS[nextIdx].id);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
      return;
    }
    if (e.key === 'Enter') {
      const target = results[activeIndex];
      if (target) {
        e.preventDefault();
        onSelectResult(target);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Scoped Search"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 px-4 pt-[7vh] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl ring-1 ring-slate-950/5 dark:border-slate-800 dark:bg-[#0f1626] dark:ring-white/10">
        {/* Top Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <input
            ref={inputRef}
            type="text"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="Search APIs, CLI commands, JSON keys, filenames, headers, RBAC roles, traps, or devices..."
            aria-label="Search APIs, JSON, headers, traps, or devices"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          {rawInput && (
            <button
              type="button"
              onClick={() => {
                setRawInput('');
                setDebouncedQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Category Filter Chips + Current Device Scope Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/80 px-4 py-2 dark:border-slate-800/90 dark:bg-[#0b101d]">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Search categories">
            {SCOPE_TABS.map((tab) => {
              const active = scope === tab.id;
              const count = countsByScope[tab.id] ?? 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScope(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200/90 hover:bg-slate-100 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700/80 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>

          {activeDeviceId && (
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setCurrentDeviceOnly(false)}
                className={`rounded-md px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                  !currentDeviceOnly
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                All Devices
              </button>
              <button
                type="button"
                onClick={() => setCurrentDeviceOnly(true)}
                title={activeDeviceName ? `Filter strictly to ${activeDeviceName}` : 'Current device only'}
                className={`rounded-md px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                  currentDeviceOnly
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Current Device Only
              </button>
            </div>
          )}
        </div>

        {/* Results List */}
        <div className="max-h-[56vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {indexLoading ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
              <p className="mt-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Loading global search index…
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Fetched once per session across all 99 devices.
              </p>
            </div>
          ) : indexError ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center space-y-2.5">
              <AlertTriangle className="h-6 w-6 text-rose-500" />
              <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                Could not load search index
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {indexError}
              </p>
              <button
                type="button"
                onClick={() => loadIndex()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <AlertTriangle className="h-6 w-6 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                No matches found for &ldquo;{debouncedQuery}&rdquo;
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Try searching a vendor name, endpoint path (e.g. <code className="font-mono">subscribedSkus</code>), JSON key (<code className="font-mono">prepaidUnits.enabled</code>), or RBAC role.
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const catMeta = CATEGORY_META[item.category];
              const CatIcon = catMeta.icon;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => onSelectResult(item)}
                  className={`flex w-full items-start justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50/90 dark:bg-indigo-950/55'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold ring-1 ${catMeta.pillCls}`}
                      >
                        <CatIcon className="h-3 w-3 shrink-0" />
                        <span>{catMeta.label}</span>
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[260px]">
                        {item.deviceName}
                      </span>
                      {item.methodLabel && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item.methodLabel}
                        </span>
                      )}
                      {item.badge && (
                        <span className="rounded bg-slate-100/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:bg-slate-800/90 dark:text-slate-400">
                          {item.badge}
                        </span>
                      )}
                    </div>

                    <div
                      className={`truncate text-xs font-semibold text-slate-900 dark:text-slate-50 ${
                        item.category === 'api' || item.category === 'json'
                          ? 'font-mono'
                          : ''
                      }`}
                    >
                      <HighlightedText text={item.title} tokens={queryTokens} />
                    </div>

                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      <HighlightedText text={item.snippet} tokens={queryTokens} />
                    </div>
                  </div>

                  <div className="mt-1 shrink-0 text-slate-400 dark:text-slate-500">
                    {isSelected ? (
                      <CornerDownLeft className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 opacity-50" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints & Total Match Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/80 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-[#0b101d] dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-300 bg-white px-1 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">↑</kbd>
              <kbd className="rounded border border-slate-300 bg-white px-1 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-300 bg-white px-1 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">↵</kbd>
              <span>Jump</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-slate-300 bg-white px-1 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">Tab</kbd>
              <span>Cycle filter</span>
            </span>
          </div>
          <span className="font-mono text-[10px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
            Showing {results.length} of {totalMatches.toLocaleString()} matches
          </span>
        </div>
      </div>
    </div>
  );
}
