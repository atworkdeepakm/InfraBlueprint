import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Boxes,
  Check,
  ClipboardList,
  Cloud,
  Compass,
  Copy,
  Cpu,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  HardDrive,
  KeyRound,
  Layers,
  Lock,
  Network,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATALOG_DOMAINS,
  DOC_READINESS_META,
  RESOLVED_CATALOG_DEVICES,
  type DocReadiness,
  type DeviceRequestItem,
  type ResolvedCatalogDevice,
} from '../data/generated/catalogMeta';
import { downloadTextFile } from '../utils/exporters';
import {
  fetchFreshnessSnapshotOnce,
  type FreshnessSnapshot,
} from '../utils/provenanceSummary';
import { ProvenanceBanner } from './ProvenanceBanner';

interface DeviceCatalogPageProps {
  backLabel: string;
  requests: DeviceRequestItem[];
  initialSearchQuery?: string | null;
  onConsumeInitialSearch?: () => void;
  onBack: () => void;
  onOpenBlueprint: (blueprintId: string) => void;
  onOpenNewDeviceGuide?: () => void;
  onUpsertRequest: (item: DeviceRequestItem) => void;
  onDeleteRequest: (requestId: string) => void;
  onClearRequests: () => void;
}

type StatusSegment = 'all' | 'available' | 'missing';
type WorkFilterMode = 'all' | 'work';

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

const CATALOG_DOMAIN_ICONS: Record<string, typeof HardDrive> = {
  'Storage (SAN / NAS)': HardDrive,
  'Object & Cloud Storage': Boxes,
  'Hyperconverged (HCI)': Server,
  'Backup & Data Protection': ShieldCheck,
  'Network & SAN Switches': Network,
  'Compute / OS & Bare-Metal': Cpu,
  'Virtualization & Containers': Layers,
  'Public Cloud': Cloud,
  'Identity & SaaS': KeyRound,
  'Databases & Observability': Database,
};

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

function DocAvailabilityNote({ readiness }: { readiness: DocReadiness }) {
  const meta = DOC_READINESS_META[readiness];
  if (readiness === 'open-docs') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60">
        <BookOpen className="h-3 w-3 shrink-0" />
        {meta.label}
      </span>
    );
  }
  if (readiness === 'partial-docs') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800/60">
        <BookOpen className="h-3 w-3 shrink-0" />
        {meta.label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800/60">
      <Lock className="h-3 w-3 shrink-0" />
      {meta.label}
    </span>
  );
}

function StatusPill({
  isAvailable,
  isRequested,
}: {
  isAvailable: boolean;
  isRequested: boolean;
}) {
  if (isAvailable) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Available
      </span>
    );
  }
  if (isRequested) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800/60">
        Requested ✓
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
      Not Added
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
  backLabel,
  requests,
  initialSearchQuery,
  onConsumeInitialSearch,
  onBack,
  onOpenBlueprint,
  onOpenNewDeviceGuide,
  onUpsertRequest,
  onDeleteRequest,
  onClearRequests,
}: DeviceCatalogPageProps) {
  const catalogDevices = RESOLVED_CATALOG_DEVICES;

  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState(() => initialSearchQuery ?? '');
  const [freshnessSnapshot, setFreshnessSnapshot] = useState<FreshnessSnapshot | null>(null);
  const [updatesOnly, setUpdatesOnly] = useState(false);

  useEffect(() => {
    let active = true;
    fetchFreshnessSnapshotOnce().then((snap) => {
      if (active && snap) setFreshnessSnapshot(snap);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!initialSearchQuery) return;
    setSelectedDomain('all');
    setSearchQuery(initialSearchQuery);
    onConsumeInitialSearch?.();
  }, [initialSearchQuery, onConsumeInitialSearch]);
  const [statusSegment, setStatusSegment] = useState<StatusSegment>('all');
  const [workFilter, setWorkFilter] = useState<WorkFilterMode>('all');

  const [selectedDevice, setSelectedDevice] = useState<ResolvedCatalogDevice | null>(null);
  const [draft, setDraft] = useState<RequestDraft | null>(null);
  const [formError, setFormError] = useState<string>('');
  const [queueDrawerOpen, setQueueDrawerOpen] = useState<boolean>(false);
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

  const counts = useMemo(() => {
    let available = 0;
    let planned = 0;
    let workTotal = 0;
    let workAvailable = 0;
    let workSynthetic = 0;
    const byDomain = new Map<string, { total: number; available: number }>();

    for (const domain of CATALOG_DOMAINS) {
      byDomain.set(domain, { total: 0, available: 0 });
    }

    for (const d of catalogDevices) {
      if (d.isAvailable) available += 1;
      else planned += 1;

      if (d.workSupported) {
        workTotal += 1;
        if (d.isAvailable) workAvailable += 1;
        if (d.workSupported === 'synthetic') workSynthetic += 1;
      }

      const entry = byDomain.get(d.domain) ?? { total: 0, available: 0 };
      entry.total += 1;
      if (d.isAvailable) entry.available += 1;
      byDomain.set(d.domain, entry);
    }

    let domainsWithLive = 0;
    for (const [, stat] of byDomain.entries()) {
      if (stat.available > 0) domainsWithLive += 1;
    }

    const availablePct =
      catalogDevices.length > 0
        ? Math.round((available / catalogDevices.length) * 100)
        : 0;
    const workPct =
      workTotal > 0 ? Math.round((workAvailable / workTotal) * 100) : 0;

    return {
      total: catalogDevices.length,
      available,
      planned,
      availablePct,
      workTotal,
      workAvailable,
      workSynthetic,
      workPct,
      domainsWithLive,
      byDomain,
    };
  }, [catalogDevices]);

  const updatesAvailableCount = useMemo(() => {
    if (!freshnessSnapshot) return 0;
    return catalogDevices.filter(
      (d) => freshnessSnapshot.devices[d.blueprintId]?.status === 'update_available',
    ).length;
  }, [catalogDevices, freshnessSnapshot]);

  const filteredDevices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogDevices.filter((device) => {
      if (selectedDomain !== 'all' && device.domain !== selectedDomain) return false;
      if (statusSegment === 'available' && !device.isAvailable) return false;
      if (statusSegment === 'missing' && device.isAvailable) return false;
      if (workFilter === 'work' && !device.workSupported) return false;
      if (
        updatesOnly &&
        freshnessSnapshot?.devices[device.blueprintId]?.status !== 'update_available'
      ) {
        return false;
      }

      if (q.length > 0) {
        const haystack = [
          device.deviceName,
          device.brand,
          device.domain,
          device.primaryTrackHint,
          device.summary,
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
  }, [catalogDevices, selectedDomain, statusSegment, workFilter, updatesOnly, freshnessSnapshot, searchQuery]);

  const groupedDomains = useMemo(() => {
    const map = new Map<string, ResolvedCatalogDevice[]>();
    for (const domain of CATALOG_DOMAINS) {
      map.set(domain, []);
    }
    for (const device of filteredDevices) {
      const bucket = map.get(device.domain);
      if (bucket) bucket.push(device);
      else map.set(device.domain, [device]);
    }
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [filteredDevices]);

  useEffect(() => {
    if (!draft && !queueDrawerOpen && !selectedDevice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (draft) {
          setDraft(null);
          setFormError('');
        } else if (queueDrawerOpen) {
          setQueueDrawerOpen(false);
        } else if (selectedDevice) {
          setSelectedDevice(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [draft, queueDrawerOpen, selectedDevice]);

  const openModalForDevice = (device: ResolvedCatalogDevice) => {
    const existing = requestsByCatalogId.get(device.catalogId);
    setSelectedDevice(null);
    setFormError('');
    setDraft(createDraftFromDevice(device, existing));
  };

  const openModalForUnlisted = () => {
    setSelectedDevice(null);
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
    setQueueDrawerOpen(true);
  };

  const buildMarkdownExport = (): string => {
    const lines: string[] = [
      '# InfraBlueprint Device Request Queue',
      '',
      `Exported: ${new Date().toISOString()}`,
      `Total Requests: ${requests.length}`,
      '',
      '| # | Domain (Device Type) | Brand | Device Model | Exact OS Version | Preferred Method | Documentation | Notes |',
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
      source: 'InfraBlueprint Device Catalog',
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
      'Source_Type',
      'Domain',
      'Brand',
      'Device_Model',
      'Exact_OS_Version',
      'Preferred_Method',
      'Documentation',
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
        'Documentation',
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
      ['Available_Blueprints_In_App', counts.available],
      ['Master_Catalog_Entries', counts.total],
      ['Domains_Covered', CATALOG_DOMAINS.length],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 30 }, { wch: 48 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

    downloadBinaryXlsx('infrablueprint-device-requests.xlsx', wb);
  };

  const renderDeviceRow = (device: ResolvedCatalogDevice) => {
    const existingReq = requestsByCatalogId.get(device.catalogId);
    const isSelected = selectedDevice?.catalogId === device.catalogId;

    return (
      <div
        key={device.catalogId}
        role="button"
        tabIndex={0}
        onClick={() => setSelectedDevice(device)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedDevice(device);
          }
        }}
        className={`group relative flex items-center justify-between gap-4 px-4 py-3 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
          isSelected
            ? 'bg-indigo-50/70 dark:bg-indigo-950/35'
            : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/45'
        }`}
      >
        {isSelected && (
          <span
            aria-hidden="true"
            className="absolute inset-y-1.5 left-0 w-0.5 rounded-r-full bg-indigo-600 dark:bg-indigo-400"
          />
        )}
        {/* 1. Device Name & Brand */}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2 truncate">
            <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
              {device.deviceName}
            </span>
            <span className="shrink-0 text-xs text-slate-300 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="truncate text-xs text-slate-500 dark:text-slate-400">
              {device.brand}
            </span>
            {device.workSupported && (
              <span
                title={
                  device.workSupported === 'synthetic'
                    ? 'Work-supported device (Legacy / Synthetic baseline)'
                    : 'Work-supported enterprise platform'
                }
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  device.workSupported === 'synthetic'
                    ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60'
                    : 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800/60'
                }`}
              >
                {device.workSupported === 'synthetic' ? 'Work · Synthetic' : 'Work'}
              </span>
            )}
            {freshnessSnapshot?.devices[device.blueprintId]?.status === 'update_available' && (
              <span
                title="Newer upstream vendor documentation/spec detected in freshness.json"
                className="inline-flex shrink-0 items-center gap-1 rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800 ring-1 ring-orange-300/80 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-800/70"
              >
                <RefreshCw className="h-2.5 w-2.5" />
                Update
              </span>
            )}
          </div>
          {/* Mobile-only subtle track subtitle */}
          <div className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500 md:hidden">
            {device.primaryTrackHint}
          </div>
        </div>

        {/* 2. Primary Track / Scope Hint (Desktop) */}
        <div
          title={device.primaryTrackHint}
          className="hidden md:block w-[240px] lg:w-[270px] shrink-0 truncate text-xs text-slate-500 dark:text-slate-400"
        >
          {device.primaryTrackHint}
        </div>

        {/* 3. Status Pill */}
        <div className="shrink-0 w-[96px] flex justify-end">
          <StatusPill isAvailable={device.isAvailable} isRequested={Boolean(existingReq)} />
        </div>

        {/* 4. Single Primary Action Button */}
        <div className="shrink-0 w-[92px] flex justify-end">
          {device.isAvailable ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenBlueprint(device.blueprintId);
              }}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-indigo-400 dark:hover:text-slate-950 transition-colors cursor-pointer"
            >
              Open →
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openModalForDevice(device);
              }}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                existingReq
                  ? 'border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100/70 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {existingReq ? 'Edit' : '+ Request'}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-[1360px] px-4 pt-5 pb-12 sm:px-6">
      {/* A. Header + Action Cluster */}
      <div className="pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </button>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Device Catalog
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {counts.available} Live
              </span>
              <span className="mx-1.5 text-slate-300 dark:text-slate-600">•</span>
              <span className="tabular-nums">{counts.planned} Planned</span>
              <span className="mx-1.5 text-slate-300 dark:text-slate-600">across</span>
              <span className="tabular-nums">{CATALOG_DOMAINS.length} Domains</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenNewDeviceGuide && (
              <button
                type="button"
                onClick={onOpenNewDeviceGuide}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200/90 bg-indigo-50/80 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100/80 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-950 transition-colors cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>New Device Guide</span>
              </button>
            )}
            <button
              type="button"
              onClick={openModalForUnlisted}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-[0_1px_1px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Request Unlisted
            </button>
            <button
              type="button"
              onClick={() => setQueueDrawerOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                requests.length > 0
                  ? 'border-indigo-200 bg-indigo-50/80 text-indigo-700 hover:bg-indigo-100/80 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300'
                  : 'border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Request Queue ({requests.length})</span>
            </button>
          </div>
        </div>

        {/* Sleek Top KPI Summary Strip (Unified Hairline Bar) */}
        <section
          aria-label="Catalog Coverage Summary"
          className="wb-card mt-4 grid grid-cols-1 divide-y divide-slate-200/80 rounded-xl border border-slate-200/90 sm:grid-cols-3 sm:divide-y-0 sm:divide-x dark:border-slate-800/90 dark:divide-slate-800/80"
        >
          {/* KPI 1: Live Blueprints Coverage */}
          <div className="px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Live Blueprints
              </span>
              <span className="font-mono text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {counts.availablePct}%
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {counts.available}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                / {counts.total} cataloged platforms
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${counts.availablePct}%` }}
              />
            </div>
          </div>

          {/* KPI 2: Work-Supported Coverage */}
          <div className="px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Work-Supported Matrix
              </span>
              <span className="font-mono text-xs font-bold tabular-nums text-sky-700 dark:text-sky-400">
                {counts.workPct}%
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {counts.workAvailable}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                / {counts.workTotal} live
                {counts.workSynthetic > 0 ? ` · ${counts.workSynthetic} legacy/synthetic` : ''}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300"
                style={{ width: `${counts.workPct}%` }}
              />
            </div>
          </div>

          {/* KPI 3: 10 Domains Breakdown */}
          <div className="px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Domain Coverage
              </span>
              <span className="font-mono text-xs font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {counts.domainsWithLive}/{CATALOG_DOMAINS.length} Live
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {CATALOG_DOMAINS.length}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                infrastructure domains indexed
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1" title="Domain live readiness bars">
              {CATALOG_DOMAINS.map((dom) => {
                const stat = counts.byDomain.get(dom) ?? { total: 0, available: 0 };
                const ratio = stat.total > 0 ? stat.available / stat.total : 0;
                return (
                  <button
                    key={dom}
                    type="button"
                    onClick={() => setSelectedDomain(dom)}
                    title={`${dom}: ${stat.available}/${stat.total} live`}
                    className={`h-1.5 flex-1 rounded-full transition-opacity hover:opacity-80 cursor-pointer ${
                      ratio === 1
                        ? 'bg-emerald-500'
                        : ratio > 0
                          ? 'bg-indigo-500'
                          : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* B. Clean 2-Pane Layout: Left Domain Sidebar + Main List */}
      <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* Mobile & Tablet Crisp Domain Filter Chips */}
        <div
          aria-label="Filter by Domain"
          className="wb-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
        >
          <button
            type="button"
            onClick={() => setSelectedDomain('all')}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedDomain === 'all'
                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300'
            }`}
          >
            All ({counts.total})
          </button>
          {CATALOG_DOMAINS.map((domain) => {
            const c = counts.byDomain.get(domain) ?? { total: 0, available: 0 };
            const active = selectedDomain === domain;
            return (
              <button
                key={domain}
                type="button"
                onClick={() => setSelectedDomain(domain)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300'
                }`}
              >
                <span>{domain}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-white/85' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {c.available}/{c.total}
                </span>
              </button>
            );
          })}
        </div>

        {/* Desktop Left Domain Sidebar (~248px fixed width) */}
        <aside
          aria-label="Infrastructure Domains"
          className="hidden lg:block w-[248px] shrink-0 sticky top-[72px]"
        >
          <nav className="space-y-0.5">
            <button
              type="button"
              onClick={() => setSelectedDomain('all')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                selectedDomain === 'all'
                  ? 'bg-slate-900 font-semibold text-white shadow-xs dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="truncate">All Devices</span>
              <span
                className={`ml-2 rounded-full px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                  selectedDomain === 'all'
                    ? 'bg-white/15 text-white dark:bg-slate-900/15 dark:text-slate-900'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {counts.total}
              </span>
            </button>

            <div className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              10 Infrastructure Domains
            </div>

            {CATALOG_DOMAINS.map((domain) => {
              const c = counts.byDomain.get(domain) ?? { total: 0, available: 0 };
              const active = selectedDomain === domain;
              const Icon = CATALOG_DOMAIN_ICONS[domain] ?? HardDrive;
              return (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedDomain(domain)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 font-semibold text-white shadow-xs dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-600 hover:bg-slate-200/55 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active
                          ? 'text-indigo-300 dark:text-indigo-600'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span className="truncate">{domain}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
                    {c.available > 0 && (
                      <span
                        title={`${c.available} available blueprint${c.available > 1 ? 's' : ''}`}
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                          active
                            ? 'text-emerald-300 dark:text-emerald-700'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {c.available}
                      </span>
                    )}
                    <span
                      className={`text-[11px] ${
                        active
                          ? 'text-white/75 dark:text-slate-900/70'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {c.total}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Area: 2-Control Top Bar + Compact 1-Row Device List */}
        <div className="min-w-0 flex-1 space-y-4">
          {/* Strictly 2 Controls: Search Input + 3-Way Segmented Filter */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search device, brand, model, or version..."
                className="w-full rounded-lg border border-slate-200/90 bg-white py-2 pl-9 pr-8 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_1px_rgba(15,23,42,0.02)] focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100"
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

            <button
              type="button"
              onClick={() => setWorkFilter((prev) => (prev === 'work' ? 'all' : 'work'))}
              title="Filter to devices synced from our work-supported enterprise matrix"
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                workFilter === 'work'
                  ? 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              Work Supported
            </button>

            <button
              type="button"
              onClick={() => setUpdatesOnly((prev) => !prev)}
              title="Filter to devices with newer upstream vendor documentation detected in freshness.json"
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                updatesOnly
                  ? 'border-orange-300 bg-orange-50 text-orange-900 dark:border-orange-700 dark:bg-orange-950/60 dark:text-orange-200'
                  : updatesAvailableCount > 0
                    ? 'border-orange-200 bg-orange-50/50 text-orange-800 hover:bg-orange-50 dark:border-orange-900/70 dark:bg-orange-950/30 dark:text-orange-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <RefreshCw className="h-3 w-3" />
              <span>Updates Available ({updatesAvailableCount})</span>
            </button>

            <div
              role="group"
              aria-label="Filter by availability"
              className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'available', label: 'Available' },
                  { id: 'missing', label: 'Not Added' },
                ] as const
              ).map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setStatusSegment(seg.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    statusSegment === seg.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {seg.label}
                </button>
              ))}
            </div>
          </div>

          {/* C. Compact 1-Row Device List */}
          {filteredDevices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No matching devices found
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Adjust your search or filter, or queue an unlisted platform request.
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusSegment('all');
                    setSelectedDomain('all');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={openModalForUnlisted}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Request Unlisted
                </button>
              </div>
            </div>
          ) : selectedDomain === 'all' ? (
            <div className="space-y-5">
              {groupedDomains.map(([domainName, devices]) => (
                <section key={domainName} className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {domainName}
                    </h3>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {devices.length}
                    </span>
                  </div>
                  <div className="wb-card overflow-hidden rounded-xl border border-slate-200/90 divide-y divide-slate-100 dark:border-slate-800/90 dark:divide-slate-800/80">
                    {devices.map(renderDeviceRow)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {selectedDomain}
                </h3>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                  {filteredDevices.length}
                </span>
              </div>
              <div className="wb-card overflow-hidden rounded-xl border border-slate-200/90 divide-y divide-slate-100 dark:border-slate-800/90 dark:divide-slate-800/80">
                {filteredDevices.map(renderDeviceRow)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* D. Right-Side Device Detail Drawer (Progressive Disclosure) */}
      {selectedDevice && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
          onClick={() => setSelectedDevice(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="device-detail-drawer-title"
            onClick={(e) => e.stopPropagation()}
            className="wb-elevated flex h-full w-full max-w-[440px] flex-col border-l border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#0f1624]"
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
              <div className="min-w-0">
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {selectedDevice.brand}
                </div>
                <h3
                  id="device-detail-drawer-title"
                  className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  {selectedDevice.deviceName}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <StatusPill
                    isAvailable={selectedDevice.isAvailable}
                    isRequested={requestsByCatalogId.has(selectedDevice.catalogId)}
                  />
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {selectedDevice.domain}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDevice(null)}
                aria-label="Close detail drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedDevice.summary}
              </p>

              {/* Supported Models / Series */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Supported Models / Series
                </h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedDevice.modelsSeries.map((model) => (
                    <span
                      key={model}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300"
                    >
                      {model}
                    </span>
                  ))}
                </div>
              </div>

              {/* OS / Firmware Versions */}
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    OS / Firmware Versions
                  </h4>
                  {selectedDevice.isAvailable && (
                    <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      Synced from Blueprint
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedDevice.osVersions.map((ver) => (
                    <span
                      key={ver}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
                    >
                      {ver}
                    </span>
                  ))}
                </div>
              </div>

              {/* Collection Methods */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Collection Methods
                </h4>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {selectedDevice.collectionMethods.map((method) => (
                    <li key={method} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" />
                      <span>{method}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Provenance, What We Collect & Freshness */}
              <ProvenanceBanner
                compact
                deviceFamily={selectedDevice.deviceName}
                domainId={selectedDevice.domainId}
                reportTabNames={selectedDevice.reportTabNames ?? []}
                lastVerifiedDate={selectedDevice.lastVerifiedDate}
                officialGuides={selectedDevice.officialGuides}
                freshnessEntry={freshnessSnapshot?.devices[selectedDevice.blueprintId]}
              />

              {/* Documentation Availability */}
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Documentation Availability
                  </span>
                  <DocAvailabilityNote readiness={selectedDevice.docReadiness} />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {selectedDevice.docSourceSummary}
                </p>
              </div>
            </div>

            {/* Sticky Drawer Footer */}
            <div className="border-t border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
              {selectedDevice.isAvailable ? (
                <button
                  type="button"
                  onClick={() => onOpenBlueprint(selectedDevice.blueprintId)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-indigo-400 dark:hover:text-slate-950 transition-colors cursor-pointer"
                >
                  Open Blueprint
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openModalForDevice(selectedDevice)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {requestsByCatalogId.has(selectedDevice.catalogId)
                    ? 'Edit Queued Request'
                    : 'Request This Device'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Click-to-Request Modal */}
      {draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[1px]"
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
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {draft.isUnlisted ? 'Unlisted Device' : 'Catalog Request'}
                  </span>
                  <DocAvailabilityNote readiness={draft.docReadiness} />
                </div>
                <h3
                  id="request-device-modal-title"
                  className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  {draft.id ? 'Edit Queued Request' : 'Request Blueprint Addition'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Saved locally in your browser queue. Export anytime to Markdown, JSON, CSV, or XLSX.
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
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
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
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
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
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Device Model / Series
                </label>
                <input
                  type="text"
                  value={draft.deviceModel}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, deviceModel: e.target.value } : prev))
                  }
                  placeholder="e.g., Veeam VBR Server, Cisco MDS 9148T, FortiGate 200F"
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
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Exact OS / Firmware Version
                </label>
                <input
                  type="text"
                  value={draft.osVersion}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, osVersion: e.target.value } : prev))
                  }
                  placeholder="e.g., VBR v13.2, DDOS 8.6 LTS2026, StorageGRID 12.1"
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

              {/* 5. Preferred Method & Documentation */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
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
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Documentation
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
                    <option value="open-docs">Public Docs</option>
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
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={draft.notes}
                  onChange={(e) =>
                    setDraft((prev) => (prev ? { ...prev, notes: e.target.value } : prev))
                  }
                  placeholder="Optional: assessment timeline, RBAC constraints, HA topology, or specific metrics required..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    setFormError('');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {draft.id ? 'Update Request' : 'Add to Queue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Queue Slide-Over Drawer */}
      {queueDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
          onClick={() => setQueueDrawerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-queue-drawer-title"
            onClick={(e) => e.stopPropagation()}
            className="wb-elevated flex h-full w-full max-w-[460px] flex-col border-l border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#0f1624]"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
              <div>
                <h3
                  id="request-queue-drawer-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Request Queue ({requests.length})
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Stored locally in your browser. Export your backlog anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQueueDrawerOpen(false)}
                aria-label="Close queue drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={requests.length === 0}
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {copiedMarkdown ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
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
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  .json
                </button>
                <button
                  type="button"
                  disabled={requests.length === 0}
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  .csv
                </button>
                <button
                  type="button"
                  disabled={requests.length === 0}
                  onClick={handleDownloadXlsx}
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-45 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <Download className="h-3 w-3 -ml-0.5" />
                  .xlsx
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {requests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
                  <ClipboardList className="mx-auto h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                    Your request queue is empty
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Click &ldquo;+ Request&rdquo; on any planned device or &ldquo;+ Request Unlisted&rdquo; to add one.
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
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {item.domain}
                          </span>
                          <DocAvailabilityNote readiness={item.docReadiness} />
                        </div>
                        <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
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
                        <dt className="inline font-medium text-slate-700 dark:text-slate-300">
                          OS Version:{' '}
                        </dt>
                        <dd className="inline">{item.osVersion}</dd>
                      </div>
                      <div>
                        <dt className="inline font-medium text-slate-700 dark:text-slate-300">
                          Method:{' '}
                        </dt>
                        <dd className="inline">{item.preferredMethod}</dd>
                      </div>
                      {item.notes && (
                        <div>
                          <dt className="inline font-medium text-slate-700 dark:text-slate-300">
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

            <div className="flex items-center justify-between border-t border-slate-200/80 px-5 py-3 dark:border-slate-800">
              {requests.length > 0 ? (
                <button
                  type="button"
                  onClick={onClearRequests}
                  className="text-xs font-medium text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
                >
                  Clear All
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setQueueDrawerOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 cursor-pointer"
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
