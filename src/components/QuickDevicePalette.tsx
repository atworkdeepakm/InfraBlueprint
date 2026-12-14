import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  Check,
  Cloud,
  CornerDownLeft,
  Cpu,
  Database,
  HardDrive,
  KeyRound,
  Layers,
  LayoutGrid,
  Network,
  Search,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DOMAINS, getBrandDisplayName } from '../data/registry';
import type { DeviceBlueprint, DomainId } from '../types/blueprint';

interface QuickDevicePaletteProps {
  open: boolean;
  blueprints: DeviceBlueprint[];
  activeDeviceId?: string;
  onClose: () => void;
  onSelectBlueprint: (blueprintId: string) => void;
  onOpenCatalog: () => void;
}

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

interface IndexedBlueprint {
  bp: DeviceBlueprint;
  brandDisplay: string;
  domainLabel: string;
  domainShort: string;
  primaryText: string;
  fullHaystack: string;
  modelsPreview: string;
  latestVersion: string;
  methodChips: string[];
}

export function QuickDevicePalette({
  open,
  blueprints,
  activeDeviceId,
  onClose,
  onSelectBlueprint,
  onOpenCatalog,
}: QuickDevicePaletteProps) {
  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all'>('all');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const domainMap = useMemo(() => {
    const m = new Map<DomainId, { label: string; shortLabel: string }>();
    for (const d of DOMAINS) {
      m.set(d.id, { label: d.label, shortLabel: d.shortLabel });
    }
    return m;
  }, []);

  const availableDomains = useMemo(() => {
    const present = new Set(blueprints.map((bp) => bp.domainId));
    return DOMAINS.filter((d) => present.has(d.id));
  }, [blueprints]);

  const indexed = useMemo<IndexedBlueprint[]>(() => {
    return blueprints.map((bp) => {
      const brandDisplay = getBrandDisplayName(bp);
      const dMeta = domainMap.get(bp.domainId);
      const domainLabel = dMeta?.label ?? bp.domainId;
      const domainShort = dMeta?.shortLabel ?? bp.domainId;

      const allModels = bp.hardwareTiers.flatMap((t) => [
        t.name,
        t.shortName ?? '',
        ...t.models,
      ]);
      const allVersions = bp.versions.flatMap((v) => [
        v.label,
        v.shortLabel,
        v.restApiVersion,
      ]);
      const allMethods = bp.collectionMethods.flatMap((m) => [
        m.label,
        m.shortLabel,
        m.transport,
        m.id,
      ]);

      const primaryText = `${brandDisplay} ${bp.brand} ${bp.deviceFamily} ${bp.id}`.toLowerCase();
      const fullHaystack = [
        primaryText,
        domainLabel,
        domainShort,
        bp.domainId,
        ...allModels,
        ...allVersions,
        ...allMethods,
      ]
        .join(' ')
        .toLowerCase();

      const flatModels = bp.hardwareTiers.flatMap((t) => t.models).filter(Boolean);
      const modelsPreview =
        flatModels.length > 0
          ? flatModels.slice(0, 3).join(', ')
          : bp.hardwareTiers
              .map((t) => t.shortName ?? t.name)
              .slice(0, 2)
              .join(' · ');

      const latestVersion = bp.versions[0]?.shortLabel ?? bp.versions[0]?.label ?? '';
      const methodChips = bp.collectionMethods.slice(0, 3).map((m) => m.shortLabel);

      return {
        bp,
        brandDisplay,
        domainLabel,
        domainShort,
        primaryText,
        fullHaystack,
        modelsPreview,
        latestVersion,
        methodChips,
      };
    });
  }, [blueprints, domainMap]);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const tokens = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];

    const filtered = indexed.filter((entry) => {
      if (domainFilter !== 'all' && entry.bp.domainId !== domainFilter) return false;
      if (tokens.length === 0) return true;
      return tokens.every((tok) => entry.fullHaystack.includes(tok));
    });

    if (tokens.length === 0) {
      return filtered;
    }

    const scoreEntry = (entry: IndexedBlueprint): number => {
      let score = 0;
      const fam = entry.bp.deviceFamily.toLowerCase();
      const brand = entry.brandDisplay.toLowerCase();
      if (fam === trimmed || `${brand} ${fam}` === trimmed) score += 100;
      if (fam.startsWith(trimmed) || brand.startsWith(trimmed)) score += 60;
      for (const tok of tokens) {
        if (fam.includes(tok)) score += 24;
        if (brand.includes(tok)) score += 18;
        if (entry.primaryText.includes(tok)) score += 12;
        if (entry.domainLabel.toLowerCase().includes(tok)) score += 8;
      }
      if (entry.bp.id === activeDeviceId) score += 2;
      return score;
    };

    return [...filtered].sort((a, b) => scoreEntry(b) - scoreEntry(a));
  }, [indexed, query, domainFilter, activeDeviceId]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setDomainFilter('all');
    setActiveIndex(0);
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, domainFilter]);

  useEffect(() => {
    if (!open) return;
    const node = itemRefs.current[activeIndex];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length === 0 ? 0 : (prev + 1) % results.length,
        );
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length === 0 ? 0 : (prev - 1 + results.length) % results.length,
        );
        return;
      }
      if (e.key === 'Home') {
        e.preventDefault();
        setActiveIndex(0);
        return;
      }
      if (e.key === 'End' && results.length > 0) {
        e.preventDefault();
        setActiveIndex(results.length - 1);
        return;
      }
      if (e.key === 'Enter' && results.length > 0) {
        const picked = results[activeIndex] ?? results[0];
        if (picked) {
          e.preventDefault();
          onSelectBlueprint(picked.bp.id);
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, results, activeIndex, onSelectBlueprint, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 px-4 pt-[10vh] backdrop-blur-[2px] dark:bg-black/65"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Device Switcher"
        onClick={(e) => e.stopPropagation()}
        className="wb-elevated wb-animate-palette flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#0f1624]"
      >
        {/* Top Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3 dark:border-slate-800/90">
          <Search className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${blueprints.length} live blueprints by device, brand, domain, model, OS, or method...`}
            aria-label="Search live device blueprints"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:shadow-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="wb-kbd hidden sm:inline-flex border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            ESC
          </kbd>
        </div>

        {/* Compact Domain Quick Filter Chips */}
        <div className="wb-no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-slate-800/70 dark:bg-[#0b101c]/80">
          <button
            type="button"
            onClick={() => setDomainFilter('all')}
            className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              domainFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            All ({blueprints.length})
          </button>
          {availableDomains.map((d) => {
            const active = domainFilter === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDomainFilter(d.id)}
                className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                {d.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Results List */}
        <div
          role="listbox"
          aria-label="Matching device blueprints"
          className="max-h-[54vh] overflow-y-auto p-2"
        >
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No live blueprints match &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try searching by vendor, OS version, REST/SSH method, or inspect the full Device Catalog for planned devices.
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                {(query || domainFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setDomainFilter('all');
                      inputRef.current?.focus();
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Reset Search
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCatalog();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Open Device Catalog
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-0.5">
              {results.map((entry, idx) => {
                const isHighlighted = idx === activeIndex;
                const isCurrent = entry.bp.id === activeDeviceId;
                const Icon = DOMAIN_ICONS[entry.bp.domainId] ?? HardDrive;

                return (
                  <button
                    key={entry.bp.id}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onSelectBlueprint(entry.bp.id);
                      onClose();
                    }}
                    className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      isHighlighted
                        ? 'bg-indigo-50/90 text-slate-900 ring-1 ring-indigo-200/80 dark:bg-indigo-950/55 dark:text-slate-50 dark:ring-indigo-800/70'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          isHighlighted
                            ? 'border-indigo-200 bg-indigo-600 text-white dark:border-indigo-500/40 dark:bg-indigo-500'
                            : 'border-slate-200/80 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {entry.brandDisplay}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600">/</span>
                          <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {entry.bp.deviceFamily}
                          </span>
                          {isCurrent && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60">
                              <Check className="h-2.5 w-2.5" />
                              Active
                            </span>
                          )}
                        </div>

                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {entry.latestVersion && (
                            <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300">
                              {entry.latestVersion}
                            </span>
                          )}
                          {entry.modelsPreview && (
                            <>
                              <span className="text-slate-300 dark:text-slate-600">·</span>
                              <span className="truncate max-w-[240px] sm:max-w-[300px]">
                                {entry.modelsPreview}
                              </span>
                            </>
                          )}
                          <span className="hidden sm:inline text-slate-300 dark:text-slate-600">·</span>
                          <span className="hidden sm:inline-flex items-center gap-1">
                            {entry.methodChips.map((chip) => (
                              <span
                                key={chip}
                                className="rounded bg-slate-100 px-1.5 py-0.2 font-mono text-[10px] text-slate-600 dark:bg-slate-800/90 dark:text-slate-300"
                              >
                                {chip}
                              </span>
                            ))}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden md:inline-flex rounded-md border border-slate-200/80 bg-white/80 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-400">
                        {entry.domainShort}
                      </span>
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-md transition-opacity ${
                          isHighlighted
                            ? 'bg-indigo-600 text-white opacity-100 dark:bg-indigo-500'
                            : 'text-slate-400 opacity-0 group-hover:opacity-60'
                        }`}
                      >
                        <CornerDownLeft className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Palette Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/80 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800/90 dark:bg-[#0b101c]/90 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="tabular-nums font-medium">
              {results.length} of {blueprints.length} live
            </span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <kbd className="wb-kbd border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                ↑↓
              </kbd>
              <span>Navigate</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <kbd className="wb-kbd border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                ↵
              </kbd>
              <span>Open</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCatalog();
            }}
            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
