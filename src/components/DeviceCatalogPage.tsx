import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { DeviceBlueprint } from '../types/blueprint';
import {
  CATALOG_DOMAINS,
  DOC_READINESS_META,
  resolveCatalogDirectory,
  type DocReadiness,
  type DeviceRequestItem,
  type ResolvedCatalogDevice,
} from '../data/deviceCatalogDirectory';
import { downloadTextFile } from '../utils/exporters';

interface DeviceCatalogPageProps {
  blueprints: DeviceBlueprint[];
  backLabel: string;
  requests: DeviceRequestItem[];
  onBack: () => void;
  onOpenBlueprint: (blueprintId: string) => void;
  onUpsertRequest: (item: DeviceRequestItem) => void;
  onDeleteRequest: (requestId: string) => void;
  onClearRequests: () => void;
}

type StatusFilter = 'all' | 'available' | 'missing' | 'requested';

interface RequestDraft {
  id?: string;
  catalogId?: string;
  isUnlisted: boolean;
  domainSelect: string;
  customDomain: string;
  brand: string;
  deviceModel: string;
  osVersion: string;
  preferredMethod: string;
  notes: string;
  docReadiness: DocReadiness;
  modelSuggestions: string[];
  versionSuggestions: string[];
  methodSuggestions: string[];
}

const DEFAULT_METHOD_SUGGESTIONS = [
  'Native REST API (Read-Only)',
  'SSH CLI (Read-Only Commands)',
  'PowerShell / WinRM',
  'DMTF Redfish API',
  'Web UI / Manual Export',
];

function escapeCsvCell(value: string): string {
  const safe = value ?? '';
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function downloadBinaryXlsx(fileName: string, workbook: XLSX.WorkBook): void {
  const wbOut = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbOut], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function DocReadinessBadge({
  readiness,
  title,
}: {
  readiness: DocReadiness;
  title?: string;
}) {
  const meta = DOC_READINESS_META[readiness];
  if (readiness === 'open-docs') {
    return (
      <span
        title={title || meta.description}
        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/70"
      >
        <BookOpen className="h-3 w-3 shrink-0" />
        {meta.shortLabel}
      </span>
    );
  }
  if (readiness === 'partial-docs') {
    return (
      <span
        title={title || meta.description}
        className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800/70"
      >
        <AlertTriangle className="h-3 w-3 shrink-0" />
        {meta.shortLabel}
      </span>
    );
  }
  return (
    <span
      title={title || meta.description}
      className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800/70"
    >
      <Lock className="h-3 w-3 shrink-0" />
      {meta.shortLabel}
    </span>
  );
}

function createDraftFromDevice(
  device: ResolvedCatalogDevice,
  existing?: DeviceRequestItem
): RequestDraft {
  if (existing) {
    const isKnownDomain = (CATALOG_DOMAINS as readonly string[]).includes(existing.domain);
    return {
      id: existing.id,
      catalogId: existing.catalogId ?? device.catalogId,
      isUnlisted: Boolean(existing.isUnlisted),
      domainSelect: isKnownDomain ? existing.domain : '__custom__',
      customDomain: isKnownDomain ? '' : existing.domain,
      brand: existing.brand,
      deviceModel: existing.deviceModel,
      osVersion: existing.osVersion,
      preferredMethod: existing.preferredMethod,
      notes: existing.notes,
      docReadiness: existing.docReadiness,
      modelSuggestions: device.modelsSeries,
      versionSuggestions: device.osVersions,
      methodSuggestions: device.collectionMethods,
    };
  }

  return {
    catalogId: device.catalogId,
    isUnlisted: false,
    domainSelect: device.domain,
    customDomain: '',
    brand: device.brand,
    deviceModel: device.modelsSeries[0] ?? device.deviceName,
    osVersion: device.osVersions[0] ?? '',
    preferredMethod: device.collectionMethods[0] ?? 'Native REST API (Read-Only)',
    notes: '',
    docReadiness: device.docReadiness,
    modelSuggestions: device.modelsSeries,
    versionSuggestions: device.osVersions,
    methodSuggestions: device.collectionMethods,
  };
}

function createDraftFromExistingItem(
  item: DeviceRequestItem,
  matchedDevice?: ResolvedCatalogDevice
): RequestDraft {
  const isKnownDomain = (CATALOG_DOMAINS as readonly string[]).includes(item.domain);
  return {
    id: item.id,
    catalogId: item.catalogId,
    isUnlisted: Boolean(item.isUnlisted),
    domainSelect: isKnownDomain ? item.domain : '__custom__',
    customDomain: isKnownDomain ? '' : item.domain,
    brand: item.brand,
    deviceModel: item.deviceModel,
    osVersion: item.osVersion,
    preferredMethod: item.preferredMethod,
    notes: item.notes,
    docReadiness: item.docReadiness,
    modelSuggestions: matchedDevice?.modelsSeries ?? [],
    versionSuggestions: matchedDevice?.osVersions ?? [],
    methodSuggestions: matchedDevice?.collectionMethods ?? DEFAULT_METHOD_SUGGESTIONS,
  };
}

function createBlankUnlistedDraft(): RequestDraft {
  return {
    isUnlisted: true,
    domainSelect: CATALOG_DOMAINS[0],
    customDomain: '',
    brand: '',
    deviceModel: '',
    osVersion: '',
    preferredMethod: DEFAULT_METHOD_SUGGESTIONS[0],
    notes: '',
    docReadiness: 'open-docs',
    modelSuggestions: [],
    versionSuggestions: [],
    methodSuggestions: DEFAULT_METHOD_SUGGESTIONS,
  };
}

export function DeviceCatalogPage({
  blueprints,
  backLabel,
  requests,
  onBack,
  onOpenBlueprint,
  onUpsertRequest,
  onDeleteRequest,
  onClearRequests,
}: DeviceCatalogPageProps) {
  const catalogDevices = useMemo(() => resolveCatalogDirectory(blueprints), [blueprints]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [docFilter, setDocFilter] = useState<'all' | DocReadiness>('all');
  const [usSmbOnly, setUsSmbOnly] = useState<boolean>(false);

  const [draft, setDraft] = useState<RequestDraft | null>(null);
  const [formError, setFormError] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState<boolean>(false);

  const requestsByCatalogId = useMemo(() => {
    const map = new Map<string, DeviceRequestItem>();
    for (const item of requests) {
      if (item.catalogId) {
        map.set(item.catalogId, item);
      }
    }
    return map;
  }, [requests]);

  const uniqueBrands = useMemo(() => {
    const set = new Set<string>();
    for (const d of catalogDevices) {
      set.add(d.brand);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [catalogDevices]);

  const summaryStats = useMemo(() => {
    let available = 0;
    let missing = 0;
    let openDocs = 0;
    let partialOrGated = 0;
    for (const d of catalogDevices) {
      if (d.isAvailable) available += 1;
      else missing += 1;
      if (d.docReadiness === 'open-docs') openDocs += 1;
      else partialOrGated += 1;
    }
    return {
      total: catalogDevices.length,
      available,
      missing,
      openDocs,
      partialOrGated,
    };
  }, [catalogDevices]);

  const filteredDevices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogDevices.filter((device) => {
      const isRequested = requestsByCatalogId.has(device.catalogId);
      if (statusFilter === 'available' && !device.isAvailable) return false;
      if (statusFilter === 'missing' && device.isAvailable) return false;
      if (statusFilter === 'requested' && !isRequested) return false;

      if (domainFilter !== 'all' && device.domain !== domainFilter) return false;
      if (brandFilter !== 'all' && device.brand !== brandFilter) return false;
      if (docFilter !== 'all' && device.docReadiness !== docFilter) return false;
      if (usSmbOnly && !device.usSmbMidTier) return false;

      if (q.length > 0) {
        const haystack = [
          device.deviceName,
          device.brand,
          device.domain,
          device.summary,
          device.docSourceSummary,
          ...device.modelsSeries,
          ...device.osVersions,
          ...device.collectionMethods,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    catalogDevices,
    requestsByCatalogId,
    searchQuery,
    statusFilter,
    domainFilter,
    brandFilter,
    docFilter,
    usSmbOnly,
  ]);

  const groupedDomains = useMemo(() => {
    const map = new Map<string, ResolvedCatalogDevice[]>();
    for (const domain of CATALOG_DOMAINS) {
      map.set(domain, []);
    }
    for (const device of filteredDevices) {
      const bucket = map.get(device.domain);
      if (bucket) {
        bucket.push(device);
      } else {
        map.set(device.domain, [device]);
      }
    }
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [filteredDevices]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== 'all' ||
    domainFilter !== 'all' ||
    brandFilter !== 'all' ||
    docFilter !== 'all' ||
    usSmbOnly;

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setDomainFilter('all');
    setBrandFilter('all');
    setDocFilter('all');
    setUsSmbOnly(false);
  };

  useEffect(() => {
    if (!draft && !drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (draft) {
          setDraft(null);
          setFormError('');
        } else if (drawerOpen) {
          setDrawerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [draft, drawerOpen]);

  const openModalForDevice = (device: ResolvedCatalogDevice) => {
    const existing = requestsByCatalogId.get(device.catalogId);
    setFormError('');
    setDraft(createDraftFromDevice(device, existing));
  };

  const openModalForUnlisted = () => {
    setFormError('');
    setDraft(createBlankUnlistedDraft());
  };

  const openModalForQueuedItem = (item: DeviceRequestItem) => {
    const matchedDevice = item.catalogId
      ? catalogDevices.find((d) => d.catalogId === item.catalogId)
      : undefined;
    setFormError('');
    setDraft(createDraftFromExistingItem(item, matchedDevice));
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;

    const resolvedDomain =
      draft.domainSelect === '__custom__' ? draft.customDomain.trim() : draft.domainSelect.trim();
    const brand = draft.brand.trim();
    const deviceModel = draft.deviceModel.trim();
    const osVersion = draft.osVersion.trim();
    const preferredMethod = draft.preferredMethod.trim();

    if (!resolvedDomain) {
      setFormError('Please select or enter a Device Type (Domain).');
      return;
    }
    if (!brand) {
      setFormError('Please enter the device Brand / Vendor.');
      return;
    }
    if (!deviceModel) {
      setFormError('Please enter the Device Model or Series.');
      return;
    }
    if (!preferredMethod) {
      setFormError('Please specify a Preferred Collection Method.');
      return;
    }

    const requestId =
      draft.id ??
      (draft.catalogId
        ? `req-${draft.catalogId}`
        : `req-custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);

    const payload: DeviceRequestItem = {
      id: requestId,
      catalogId: draft.catalogId,
      isUnlisted: draft.isUnlisted,
      domain: resolvedDomain,
      brand,
      deviceModel,
      osVersion: osVersion || 'Latest / Unspecified',
      preferredMethod,
      notes: draft.notes.trim(),
      docReadiness: draft.docReadiness,
      createdAt: new Date().toISOString(),
    };

    onUpsertRequest(payload);
    setDraft(null);
    setFormError('');
    setDrawerOpen(true);
  };

  const buildMarkdownExport = (): string => {
    const lines: string[] = [
      '# InfraBlueprint Device Request Queue',
      '',
      `Exported: ${new Date().toISOString()}`,
      `Total Requests: ${requests.length}`,
      '',
      '| # | Domain (Device Type) | Brand | Device Model | Exact OS Version | Preferred Method | Doc Readiness | Notes |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ];
    requests.forEach((req, idx) => {
      const clean = (s: string) => (s || '-').replace(/\|/g, '/').replace(/\r?\n/g, ' ');
      lines.push(
        `| ${idx + 1} | ${clean(req.domain)} | ${clean(req.brand)} | ${clean(req.deviceModel)} | ${clean(req.osVersion)} | ${clean(req.preferredMethod)} | ${DOC_READINESS_META[req.docReadiness]?.label ?? req.docReadiness} | ${clean(req.notes)} |`
      );
    });
    return lines.join('\n');
  };

  const handleCopyMarkdown = async () => {
    if (requests.length === 0) return;
    const md = buildMarkdownExport();
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMarkdown(true);
      setTimeout(() => setCopiedMarkdown(false), 1800);
    } catch {
      downloadTextFile('infrablueprint-device-requests.md', md, 'text/markdown;charset=utf-8');
    }
  };

  const handleDownloadJson = () => {
    if (requests.length === 0) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      source: 'InfraBlueprint Static Catalog',
      totalRequests: requests.length,
      requests,
    };
    downloadTextFile(
      'infrablueprint-device-requests.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleDownloadCsv = () => {
    if (requests.length === 0) return;
    const headers = [
      'Request_ID',
      'Catalog_Type',
      'Domain',
      'Brand',
      'Device_Model',
      'Exact_OS_Version',
      'Preferred_Method',
      'Doc_Readiness',
      'Notes',
      'Queued_At',
    ];
    const rows = requests.map((r) => [
      r.id,
      r.isUnlisted ? 'Unlisted Custom' : 'Catalog Item',
      r.domain,
      r.brand,
      r.deviceModel,
      r.osVersion,
      r.preferredMethod,
      DOC_READINESS_META[r.docReadiness]?.label ?? r.docReadiness,
      r.notes,
      r.createdAt,
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((row) => row.map(escapeCsvCell).join(',')),
    ].join('\r\n');
    downloadTextFile('infrablueprint-device-requests.csv', csv, 'text/csv;charset=utf-8');
  };

  const handleDownloadXlsx = () => {
    if (requests.length === 0) return;
    const wb = XLSX.utils.book_new();
    const requestRows = [
      [
        'Request_ID',
        'Source_Type',
        'Device_Type_Domain',
        'Brand',
        'Device_Model',
        'Exact_OS_Version',
        'Preferred_Method',
        'Doc_Readiness',
        'Notes',
        'Queued_At',
      ],
      ...requests.map((r) => [
        r.id,
        r.isUnlisted ? 'Unlisted Custom' : 'Catalog Entry',
        r.domain,
        r.brand,
        r.deviceModel,
        r.osVersion,
        r.preferredMethod,
        DOC_READINESS_META[r.docReadiness]?.label ?? r.docReadiness,
        r.notes || '-',
        r.createdAt,
      ]),
    ];
    const wsRequests = XLSX.utils.aoa_to_sheet(requestRows);
    wsRequests['!cols'] = [
      { wch: 22 },
      { wch: 16 },
      { wch: 26 },
      { wch: 20 },
      { wch: 30 },
      { wch: 24 },
      { wch: 34 },
      { wch: 15 },
      { wch: 38 },
      { wch: 24 },
    ];
    XLSX.utils.book_append_sheet(wb, wsRequests, 'Device_Requests');

    const summaryRows = [
      ['InfraBlueprint — Local Device Request Export'],
      ['Generated_At', new Date().toISOString()],
      ['Total_Queued_Requests', requests.length],
      ['Available_Blueprints_In_App', summaryStats.available],
      ['Master_Catalog_Entries', summaryStats.total],
      ['Note', '100% client-side queue exported from browser localStorage (zero backend).'],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 30 }, { wch: 56 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

    downloadBinaryXlsx('infrablueprint-device-requests.xlsx', wb);
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-6">
      {/* Top Hero & Action Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {backLabel}
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800">
                100% Static · Auto-Synced with Registry
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Device Catalog &amp; Blueprint Request Directory
            </h2>
            <p className="max-w-3xl text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Browse all{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {summaryStats.available} available blueprints
              </span>{' '}
              auto-synced from the active registry plus{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {summaryStats.missing} enterprise &amp; US SMB/mid-market devices
              </span>{' '}
              across 8 infrastructure domains. Click any planned or unlisted device to queue a local request.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openModalForUnlisted}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Request Unlisted Device
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <ClipboardList className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Requested Queue</span>
              <span
                className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                  requests.length > 0
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {requests.length}
              </span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Master Catalog Coverage
            </div>
            <div className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
              {summaryStats.total}{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                devices · {CATALOG_DOMAINS.length} domains
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              Available Blueprints (Live)
            </div>
            <div className="mt-0.5 text-lg font-bold text-emerald-900 dark:text-emerald-200">
              {summaryStats.available}{' '}
              <span className="text-xs font-normal text-emerald-700/80 dark:text-emerald-300/80">
                ready to inspect
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Not Added Yet (Requestable)
            </div>
            <div className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
              {summaryStats.missing}{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                {summaryStats.openDocs} Open Docs
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <div className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
              Local Request Queue
            </div>
            <div className="mt-0.5 text-lg font-bold text-indigo-900 dark:text-indigo-200">
              {requests.length}{' '}
              <span className="text-xs font-normal text-indigo-700/80 dark:text-indigo-300/80">
                queued in browser
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search device, brand, model series, OS/firmware, or collection method..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${summaryStats.total})` },
                { id: 'available', label: `Available (${summaryStats.available})` },
                { id: 'missing', label: `Not Added Yet (${summaryStats.missing})` },
                { id: 'requested', label: `Requested (${requests.filter((r) => Boolean(r.catalogId)).length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Domain Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setDomainFilter('all')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              domainFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            All Domains
          </button>
          {CATALOG_DOMAINS.map((domain) => (
            <button
              key={domain}
              type="button"
              onClick={() => setDomainFilter(domain)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                domainFilter === domain
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {domain}
            </button>
          ))}
        </div>

        {/* Brand / Doc Readiness / US SMB Row */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <span>Brand:</span>
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="all">All Brands ({uniqueBrands.length})</option>
              {uniqueBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <span>Docs:</span>
            <select
              value={docFilter}
              onChange={(e) => setDocFilter(e.target.value as 'all' | DocReadiness)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="all">All Readiness Levels</option>
              <option value="open-docs">Open Docs (Public Spec)</option>
              <option value="partial-docs">Partial Docs</option>
              <option value="portal-gated">Portal Gated</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setUsSmbOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              usSmbOnly
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            US SMB / Mid-Market Only
          </button>

          <div className="ml-auto flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing <strong className="text-slate-800 dark:text-slate-200">{filteredDevices.length}</strong> of{' '}
              {catalogDevices.length}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State or Domain-Grouped Cards */}
      {groupedDomains.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No catalog devices match your active filters.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Reset filters or submit a custom unlisted hardware/software blueprint request.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={openModalForUnlisted}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Request Unlisted Device
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-7">
          {groupedDomains.map(([domainName, devices]) => {
            const availInDomain = devices.filter((d) => d.isAvailable).length;
            return (
              <section key={domainName} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                  <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
                    {domainName}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{devices.length} shown</span>
                    <span>·</span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {availInDomain} available
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                  {devices.map((device) => {
                    const existingReq = requestsByCatalogId.get(device.catalogId);
                    return (
                      <div
                        key={device.catalogId}
                        onClick={() => {
                          if (!device.isAvailable) {
                            openModalForDevice(device);
                          }
                        }}
                        className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                          device.isAvailable
                            ? 'border-emerald-200/90 bg-white shadow-xs dark:border-emerald-900/60 dark:bg-slate-900'
                            : existingReq
                              ? 'border-indigo-300 bg-indigo-50/30 hover:border-indigo-400 dark:border-indigo-800 dark:bg-indigo-950/20 cursor-pointer'
                              : 'border-slate-200 bg-white hover:border-indigo-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700 cursor-pointer'
                        }`}
                      >
                        <div className="space-y-3">
                          {/* Card Top Badges */}
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {device.isAvailable ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Available
                                </span>
                              ) : existingReq ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                                  <Clock className="h-3 w-3" />
                                  Requested
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  Not Added Yet
                                </span>
                              )}
                              <DocReadinessBadge
                                readiness={device.docReadiness}
                                title={device.docSourceSummary}
                              />
                            </div>
                            {device.usSmbMidTier && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                US SMB / Mid
                              </span>
                            )}
                          </div>

                          {/* Brand + Name + Summary */}
                          <div>
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                              {device.brand}
                            </div>
                            <h4 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                              {device.deviceName}
                            </h4>
                            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                              {device.summary}
                            </p>
                          </div>

                          {/* Specs Breakdown */}
                          <div className="space-y-2 border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
                            <div>
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                Models / Series:{' '}
                              </span>
                              <span className="text-slate-600 dark:text-slate-400">
                                {device.modelsSeries.join(' · ')}
                              </span>
                            </div>
                            <div>
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                OS / Firmware:{' '}
                              </span>
                              <span className="text-slate-600 dark:text-slate-400">
                                {device.osVersions.join(' · ')}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {device.collectionMethods.map((method) => (
                                <span
                                  key={method}
                                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                  {method}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Card Footer Action */}
                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                          <span
                            title={device.docSourceSummary}
                            className="truncate text-[11px] text-slate-500 dark:text-slate-400"
                          >
                            {device.docSourceSummary}
                          </span>

                          {device.isAvailable ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenBlueprint(device.blueprintId);
                              }}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              Open Blueprint
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          ) : existingReq ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openModalForDevice(device);
                              }}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/60 cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit Request
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openModalForDevice(device);
                              }}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-200 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Request Blueprint
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Click-to-Request Modal */}
      {draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => {
            setDraft(null);
            setFormError('');
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-device-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {draft.isUnlisted ? 'Unlisted Device' : 'Catalog Request'}
                  </span>
                  <DocReadinessBadge readiness={draft.docReadiness} />
                </div>
                <h3
                  id="request-device-modal-title"
                  className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  {draft.id ? 'Edit Queued Blueprint Request' : 'Request Blueprint Addition'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Saved locally in your browser queue (no backend required). Export anytime to JSON, CSV, XLSX, or Markdown.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setFormError('');
                }}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDraft} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                  {formError}
                </div>
              )}

              {/* 1. Device Type & 2. Brand */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Device Type (Domain)
                  </label>
                  <select
                    value={draft.domainSelect}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, domainSelect: e.target.value } : prev))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {CATALOG_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                    <option value="__custom__">Other / Custom Domain...</option>
                  </select>
                  {draft.domainSelect === '__custom__' && (
                    <input
                      type="text"
                      value={draft.customDomain}
                      onChange={(e) =>
                        setDraft((prev) => (prev ? { ...prev, customDomain: e.target.value } : prev))
                      }
                      placeholder="Enter custom device domain..."
                      className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Brand / Vendor
                  </label>
                  <input
                    type="text"
                    value={draft.brand}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, brand: e.target.value } : prev))
                    }
                    placeholder="e.g., Veeam, Nutanix, Cisco, Synology"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* 3. Device Model */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Device Model / Series
                </label>
                <input
                  type="text"
                  value={draft.deviceModel}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, deviceModel: e.target.value } : prev))
                  }
                  placeholder="e.g., Veeam VBR v12.2 Server, Cisco MDS 9148T, FortiGate 200F"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {draft.modelSuggestions.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {draft.modelSuggestions.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => (prev ? { ...prev, deviceModel: m } : prev))
                        }
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Exact OS Version */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Exact OS / Firmware Version
                </label>
                <input
                  type="text"
                  value={draft.osVersion}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, osVersion: e.target.value } : prev))
                  }
                  placeholder="e.g., AOS 6.10 LTS, NX-OS 9.4(2), FortiOS 7.4.5"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {draft.versionSuggestions.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {draft.versionSuggestions.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => (prev ? { ...prev, osVersion: v } : prev))
                        }
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 5. Preferred Method & Doc Readiness */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Preferred Collection Method
                  </label>
                  <input
                    type="text"
                    value={draft.preferredMethod}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev ? { ...prev, preferredMethod: e.target.value } : prev
                      )
                    }
                    placeholder="e.g., REST API, SSH CLI, PowerShell, Redfish"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Doc Readiness
                  </label>
                  <select
                    value={draft.docReadiness}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev ? { ...prev, docReadiness: e.target.value as DocReadiness } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="open-docs">Open Docs</option>
                    <option value="partial-docs">Partial Docs</option>
                    <option value="portal-gated">Portal Gated</option>
                  </select>
                </div>
              </div>

              {draft.methodSuggestions.length > 0 && (
                <div className="-mt-2 flex flex-wrap gap-1">
                  {draft.methodSuggestions.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => (prev ? { ...prev, preferredMethod: method } : prev))
                      }
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                    >
                      {method}
                    </button>
                  ))}
                </div>
              )}

              {/* 6. Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Notes (Environment Context / Priority / Specific Metrics)
                </label>
                <textarea
                  rows={3}
                  value={draft.notes}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
                  }
                  placeholder="Optional: target assessment deadline, RBAC constraints, HA/stretched topology, specific sheets/columns needed..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    setFormError('');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {draft.id ? 'Update Request' : 'Add to Request Queue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Requested Queue Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-queue-drawer-title"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h3
                  id="request-queue-drawer-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  Requested Blueprint Queue ({requests.length})
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Stored locally in <code className="text-[11px]">localStorage</code>. Export and share your backlog cleanly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Export Action Strip */}
            <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={requests.length === 0}
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {copiedMarkdown ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied Markdown
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Markdown
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={requests.length === 0}
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  .json
                </button>
                <button
                  type="button"
                  disabled={requests.length === 0}
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  .csv
                </button>
                <button
                  type="button"
                  disabled={requests.length === 0}
                  onClick={handleDownloadXlsx}
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-45 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <Download className="h-3 w-3 -ml-0.5" />
                  .xlsx
                </button>
              </div>
            </div>

            {/* Queued Items List */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {requests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
                  <ClipboardList className="mx-auto h-7 w-7 text-slate-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your request queue is empty
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Click any &ldquo;Not Added Yet&rdquo; device card or &ldquo;+ Request Unlisted Device&rdquo; to queue a blueprint request.
                  </p>
                </div>
              ) : (
                requests.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                            {item.domain}
                          </span>
                          <DocReadinessBadge readiness={item.docReadiness} />
                          {item.isUnlisted && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                              Unlisted
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                          {item.brand} — {item.deviceModel}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openModalForQueuedItem(item)}
                          title="Edit request"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(item.id)}
                          title="Remove request"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-rose-600 dark:hover:bg-slate-800 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <dl className="mt-2 grid grid-cols-1 gap-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <div>
                        <dt className="inline font-semibold text-slate-700 dark:text-slate-300">
                          OS Version:{' '}
                        </dt>
                        <dd className="inline">{item.osVersion}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-slate-700 dark:text-slate-300">
                          Method:{' '}
                        </dt>
                        <dd className="inline">{item.preferredMethod}</dd>
                      </div>
                      {item.notes && (
                        <div>
                          <dt className="inline font-semibold text-slate-700 dark:text-slate-300">
                            Notes:{' '}
                          </dt>
                          <dd className="inline">{item.notes}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                ))
              )}
            </div>

            {/* Drawer Footer */}
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 dark:border-slate-800">
              {requests.length > 0 ? (
                <button
                  type="button"
                  onClick={onClearRequests}
                  className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
                >
                  Clear All Requests
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
