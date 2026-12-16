import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileJson,
  FileText,
  Pencil,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { downloadTextFile } from '../utils/exporters';

export type DiscoveryCategoryId =
  | 'storage_san'
  | 'object_storage'
  | 'backup'
  | 'network_san'
  | 'server_os'
  | 'virtualization_hci'
  | 'cloud_identity_saas'
  | 'database';

export type DiscoveryConfidence =
  | 'not_started'
  | 'doc_verified'
  | 'needs_lab'
  | 'lab_verified';

export interface DiscoveryWorksheetDraft {
  id: string;
  deviceName: string;
  category: DiscoveryCategoryId;
  docUrls: string[];
  chosenMethod: string;
  port: string;
  readOnlyRole: string;
  coreObjects: string[];
  planToCollect: string;
  willNotCollect: string;
  confidence: DiscoveryConfidence;
  updatedAt: string;
}

interface RankedCollectionPath {
  rank: number;
  method: string;
  whatItGives: string;
  typicalPort: string;
  typicalRole: string;
  askClientFirst: string;
}

interface CategoryPlaybook {
  id: DiscoveryCategoryId;
  label: string;
  rankedPaths: RankedCollectionPath[];
  starterObjects: string[];
  defaultCollect: string;
  defaultNotCollect: string;
}

const STORAGE_KEY = 'infrablueprint_discovery_worksheets_v1';

const CONFIDENCE_META: Record<
  DiscoveryConfidence,
  { label: string; badgeCls: string }
> = {
  not_started: {
    label: 'Not Started',
    badgeCls:
      'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  },
  doc_verified: {
    label: 'Doc-Verified',
    badgeCls:
      'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800',
  },
  needs_lab: {
    label: 'Needs Lab Verification',
    badgeCls:
      'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
  },
  lab_verified: {
    label: 'Lab-Verified',
    badgeCls:
      'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800',
  },
};

const CATEGORY_PLAYBOOKS: CategoryPlaybook[] = [
  {
    id: 'storage_san',
    label: 'Storage SAN/NAS',
    rankedPaths: [
      {
        rank: 1,
        method: 'Native REST API (OpenAPI / Swagger)',
        whatItGives: 'Structured JSON for arrays, controllers, pools, volumes/LUNs, hosts, WWNs, snapshots, and capacity metrics.',
        typicalPort: 'HTTPS TCP 443 (or vendor mgmt port e.g. 5392 / 7443 / 8443)',
        typicalRole: 'Read-Only / Monitor / Security Auditor (never Storage Admin)',
        askClientFirst: 'Ask for the exact OS/firmware version, management VIP, and whether REST API is enabled on the array.',
      },
      {
        rank: 2,
        method: 'SSH CLI (Read-Only Commands)',
        whatItGives: 'Hardware/FC port details, legacy model coverage, and fallback when REST is unavailable on older OS tracks.',
        typicalPort: 'SSH TCP 22',
        typicalRole: 'Read-Only CLI / Monitor user',
        askClientFirst: 'Ask whether SSH key or password auth is permitted from the collector jump host.',
      },
      {
        rank: 3,
        method: 'Vendor Support Bundle / Web GUI Export',
        whatItGives: 'Offline point-in-time inventory when direct collector access is blocked by change control.',
        typicalPort: 'HTTPS TCP 443 (Manual browser download)',
        typicalRole: 'Read-Only GUI Operator',
        askClientFirst: 'Ask if the client can export the built-in CSV/JSON inventory or support config dump.',
      },
    ],
    starterObjects: ['Array / System', 'Controllers & Drives', 'Storage Pools', 'Volumes / LUNs', 'Hosts & Initiators (WWN)', 'Snapshots & Replication', 'Ports & Interfaces'],
    defaultCollect: 'Read-only hardware inventory, firmware versions, storage pools, volumes/LUNs, host WWN mappings, and capacity efficiency metrics.',
    defaultNotCollect: 'Actual block/file payload data inside volumes or shares, encryption keys, or admin passwords.',
  },
  {
    id: 'object_storage',
    label: 'Object Storage',
    rankedPaths: [
      {
        rank: 1,
        method: 'Management REST API (Admin/Read-Only)',
        whatItGives: 'Cluster nodes, storage pools, tenants/namespaces, buckets, quotas, ILM/lifecycle policies, and replication.',
        typicalPort: 'HTTPS TCP 443 / 4443 / 9001',
        typicalRole: 'Read-Only System Monitor / Auditor',
        askClientFirst: 'Ask for the management API endpoint (distinct from the S3 data endpoint) and read-only tenant scope.',
      },
      {
        rank: 2,
        method: 'S3 Control / CLI (`mc`, `aws s3api`)',
        whatItGives: 'Bucket list, versioning, object-lock retention, encryption settings, and bucket policies.',
        typicalPort: 'HTTPS TCP 443 / 9000',
        typicalRole: 'Read-Only IAM Policy (`s3:ListAllMyBuckets`, `s3:GetBucket*` — no `s3:GetObject`)',
        askClientFirst: 'Confirm S3 IAM policy explicitly denies `s3:GetObject` so object contents are never touched.',
      },
      {
        rank: 3,
        method: 'Web Console / Prometheus Metrics Export',
        whatItGives: 'Aggregate capacity, node health, and throughput counters.',
        typicalPort: 'HTTPS TCP 443',
        typicalRole: 'Read-Only Viewer',
        askClientFirst: 'Ask if a read-only metrics endpoint or console CSV export is available.',
      },
    ],
    starterObjects: ['Cluster & Nodes', 'Tenants / Namespaces', 'Buckets & Quotas', 'ILM / Retention Policies', 'Replication Groups', 'Certificates & Endpoints'],
    defaultCollect: 'Read-only cluster topology, node capacity, tenant/bucket metadata, object-lock policies, and replication status.',
    defaultNotCollect: 'Stored object contents (`s3:GetObject`), secret access keys, or customer payload files.',
  },
  {
    id: 'backup',
    label: 'Backup',
    rankedPaths: [
      {
        rank: 1,
        method: 'Backup Server REST API (OpenAPI / Swagger)',
        whatItGives: 'Backup jobs, policies, protected clients/VMs, repositories/storage targets, schedules, and recent job SLA/RPO history.',
        typicalPort: 'HTTPS TCP 443 / 9090 / 9419 / 1556',
        typicalRole: 'Monitor / Read-Only Operator (+ Auditors only if audit logs needed)',
        askClientFirst: 'Ask for the backup server version, whether REST API is enabled, and what retention window (e.g. 7–30 days) of job history to pull.',
      },
      {
        rank: 2,
        method: 'Vendor CLI / PowerShell Module',
        whatItGives: 'Deep catalog save-set queries (`mminfo`, `bpimagelist`, Veeam PowerShell) and legacy version support.',
        typicalPort: 'SSH TCP 22 or WinRM 5985/5986',
        typicalRole: 'Read-Only / Backup Viewer',
        askClientFirst: 'Ask if the collector can run locally on the backup management server or over SSH/WinRM.',
      },
      {
        rank: 3,
        method: 'Built-in Scheduled Reports / CSV Export',
        whatItGives: 'Job success/failure summaries and protected capacity tables.',
        typicalPort: 'HTTPS TCP 443 (Web UI)',
        typicalRole: 'Report Viewer',
        askClientFirst: 'Ask for the last 30 days of backup job and protected-capacity reports in CSV/Excel format.',
      },
    ],
    starterObjects: ['Backup Server & Proxies', 'Protected Clients / VMs', 'Backup Policies & Schedules', 'Jobs & SLA History (30d)', 'Repositories / Dedupe Targets', 'Replication / Copy Jobs'],
    defaultCollect: 'Read-only backup server inventory, policies, protected workloads, repository capacity, and 30-day job success/failure metadata.',
    defaultNotCollect: 'Backed-up file contents, restore operations, encryption lockboxes, or credential vaults.',
  },
  {
    id: 'network_san',
    label: 'Network / SAN Switch',
    rankedPaths: [
      {
        rank: 1,
        method: 'RESTCONF / Vendor REST API (NX-API / FOS REST / eAPI)',
        whatItGives: 'Structured JSON for chassis, interfaces, optics/DOM, VLANs/VRFs, routing, SAN zones, FLOGI/name-server, and firewall policies.',
        typicalPort: 'HTTPS TCP 443',
        typicalRole: 'Read-Only / Network-Operator / User',
        askClientFirst: 'Ask whether REST/RESTCONF/eAPI is enabled on the management VRF and which OS version is running.',
      },
      {
        rank: 2,
        method: 'SSH CLI (`show ...` Read-Only Commands)',
        whatItGives: 'Universal coverage across every switch/firewall model and OS version with zero API enablement needed.',
        typicalPort: 'SSH TCP 22',
        typicalRole: 'Privilege 1 / Read-Only / User (disable paging: `terminal length 0`)',
        askClientFirst: 'Ask for a read-only TACACS+/RADIUS or local account and confirm management jump-host reachability.',
      },
      {
        rank: 3,
        method: 'Central Controller API (DNA / Meraki / Panorama / FortiManager)',
        whatItGives: 'Fleet-wide device inventory and policy exports from a single management API.',
        typicalPort: 'HTTPS TCP 443',
        typicalRole: 'Read-Only API Key / Auditor',
        askClientFirst: 'Ask if devices are centrally managed so we can collect the entire fleet from one controller.',
      },
    ],
    starterObjects: ['Chassis & Modules', 'Interfaces & Transceivers (SFP/DOM)', 'VLANs / VRFs & Routing', 'SAN Zones & Name Server', 'Firewall / NAT Policies', 'High Availability & Firmware'],
    defaultCollect: 'Read-only device inventory, interface/port status, transceiver health, VLAN/zone topology, and firewall/routing policies.',
    defaultNotCollect: 'Live packet captures, pre-shared VPN keys, SNMP community secrets, or user passwords.',
  },
  {
    id: 'server_os',
    label: 'Server OS / Bare-Metal',
    rankedPaths: [
      {
        rank: 1,
        method: 'SSH Bash CLI (Linux/Unix) or PowerShell CIM/WMI (Windows)',
        whatItGives: 'Exact CPU/RAM, OS patch level, local disks/mounts, NICs/IPs, running services, installed software, and HBA WWNs.',
        typicalPort: 'SSH TCP 22 (Linux/Unix) · WinRM 5985/5986 (Windows)',
        typicalRole: 'Standard Non-Root / Read-Only CIM User (no root/Domain Admin required for baseline)',
        askClientFirst: 'Ask for OS distribution/version, whether WinRM/SSH is open from the collector, and if an agentless run is preferred.',
      },
      {
        rank: 2,
        method: 'Out-of-Band BMC Redfish REST API (iDRAC / iLO / CIMC)',
        whatItGives: 'Physical chassis serials, BIOS/firmware, DIMMs, drives, PSUs, fans, and health sensors independent of the guest OS.',
        typicalPort: 'HTTPS TCP 443 (OOB Management Network)',
        typicalRole: 'Redfish ReadOnly Operator',
        askClientFirst: 'Ask if OOB BMC IPs are reachable on the management VLAN for hardware-level inventory.',
      },
      {
        rank: 3,
        method: 'Config Management / CMDB Export (SCCM / Ansible / Satellite)',
        whatItGives: 'Fleet-wide host facts without touching individual servers.',
        typicalPort: 'HTTPS TCP 443 / SQL Read-Only',
        typicalRole: 'Read-Only Viewer',
        askClientFirst: 'Ask if servers are already inventoried in SCCM, Ansible Tower, or Red Hat Satellite.',
      },
    ],
    starterObjects: ['Host & OS Version', 'CPU & Memory', 'Disks, Mounts & LVM', 'Network Interfaces & Routes', 'Services & Installed Packages', 'HBAs / Storage Paths'],
    defaultCollect: 'Read-only OS/hardware inventory, CPU/RAM sizing, disk/filesystem layout, network configuration, and installed software lists.',
    defaultNotCollect: 'Application data files, user home directories, `/etc/shadow`, or credential stores.',
  },
  {
    id: 'virtualization_hci',
    label: 'Virtualization / HCI',
    rankedPaths: [
      {
        rank: 1,
        method: 'Cluster / Hypervisor Manager REST API or PowerCLI',
        whatItGives: 'Clusters, hosts, VMs, vCPU/vRAM, virtual disks, datastores/storage containers, vSwitches/portgroups, and snapshots.',
        typicalPort: 'HTTPS TCP 443 (or 8006/9440)',
        typicalRole: 'Read-Only Administrator / Viewer',
        askClientFirst: 'Ask for the central manager FQDN (vCenter, Prism Central, Proxmox cluster, SCVMM) and exact version.',
      },
      {
        rank: 2,
        method: 'RVTools / Native CLI Export (`esxcli`, `ncli`, `Get-VM`)',
        whatItGives: 'Fast point-in-time inventory workbook or JSON dump when direct API scripting is restricted.',
        typicalPort: 'HTTPS TCP 443 / SSH TCP 22',
        typicalRole: 'Read-Only Viewer',
        askClientFirst: 'Ask if the client already runs RVTools or can run our read-only PowerShell/Python script on a jump box.',
      },
      {
        rank: 3,
        method: 'Web Console Inventory Export',
        whatItGives: 'Basic VM and host CSV tables.',
        typicalPort: 'HTTPS TCP 443',
        typicalRole: 'Read-Only Viewer',
        askClientFirst: 'Ask for exported Host, VM, and Datastore CSV views from the management console.',
      },
    ],
    starterObjects: ['Clusters & Datacenters', 'Hypervisor Hosts', 'Virtual Machines & Snapshots', 'Datastores / HCI Pools', 'Virtual Networks & Portgroups', 'Licensing & HA/DRS'],
    defaultCollect: 'Read-only cluster, host, VM sizing, snapshot, datastore, and virtual network topology metadata.',
    defaultNotCollect: 'Guest VM disk contents, guest OS credentials, or console screen captures.',
  },
  {
    id: 'cloud_identity_saas',
    label: 'Cloud / Identity / SaaS',
    rankedPaths: [
      {
        rank: 1,
        method: 'Official REST / Graph API (OAuth 2.0 Client Credentials / Read-Only Token)',
        whatItGives: 'Tenant/org profile, users, groups, roles, licenses/SKUs, apps, policies, subscriptions, and usage/posture reports.',
        typicalPort: 'HTTPS TCP 443 (Outbound to SaaS API)',
        typicalRole: 'Least-Privilege Read-Only API Scopes (`*.Read.All`, Global Reader — never Write/Admin)',
        askClientFirst: 'Ask for the tenant edition/tier (some endpoints require Enterprise/P1/P2 licenses) and whether an App Registration can be granted read-only scopes.',
      },
      {
        rank: 2,
        method: 'Vendor Cloud CLI / PowerShell SDK (`az`, `aws`, `gcloud`, EXO PS)',
        whatItGives: 'Fills REST API gaps (e.g. Exchange mailbox forwarding/ACLs, Resource Graph queries, IAM credential reports).',
        typicalPort: 'HTTPS TCP 443',
        typicalRole: 'Read-Only / View-Only Organization Management / Security Reader',
        askClientFirst: 'Ask if app-only certificate auth or federated read-only CLI login is approved by security.',
      },
      {
        rank: 3,
        method: 'Admin Portal CSV Exports',
        whatItGives: 'Users, licenses, and billing exports when API app registration is delayed.',
        typicalPort: 'HTTPS TCP 443 (Browser)',
        typicalRole: 'Reports Reader / Global Reader',
        askClientFirst: 'Ask if privacy-concealed names (`displayConcealedNames`) are enabled on usage reports.',
      },
    ],
    starterObjects: ['Tenant / Organization & Domains', 'Subscriptions & Licenses (SKUs)', 'Users, Groups & Admin Roles', 'Enterprise Apps & OAuth Grants', 'Policies & Conditional Access', 'Usage & Posture Reports'],
    defaultCollect: 'Read-only tenant metadata, license counts/expiry, user/group/role directory structure, and security posture summaries.',
    defaultNotCollect: 'User email bodies, chat messages, SharePoint/Drive file contents, or passwords/tokens.',
  },
  {
    id: 'database',
    label: 'Database',
    rankedPaths: [
      {
        rank: 1,
        method: 'Read-Only System Catalog SQL Queries (DMVs / `pg_catalog` / `V$` Views)',
        whatItGives: 'Instance version/edition, CPU/memory config, database sizes, tablespaces/datafiles, HA/replication lag, and backup history.',
        typicalPort: 'TCP 1433 (SQL Server) · 5432 (Postgres) · 1521 (Oracle)',
        typicalRole: 'Read-Only Monitoring Role (`VIEW SERVER STATE` / `pg_monitor` / `SELECT_CATALOG_ROLE` — zero business table SELECT)',
        askClientFirst: 'Ask for the DB engine version/edition, listener port, and a read-only system-view monitoring account.',
      },
      {
        rank: 2,
        method: 'Cloud / Management Control Plane API (RDS / Azure SQL / OEM)',
        whatItGives: 'Managed instance sizing, storage allocation, backup retention, and parameter groups without direct DB login.',
        typicalPort: 'HTTPS TCP 443',
        typicalRole: 'Read-Only Cloud/OEM Viewer',
        askClientFirst: 'Ask if the databases are PaaS-managed (AWS RDS, Azure SQL, Cloud SQL) so metadata can be pulled from the cloud API.',
      },
      {
        rank: 3,
        method: 'DBA-Run Read-Only Diagnostic Script',
        whatItGives: 'Same system catalog output run directly by the client DBA when network ports are firewalled.',
        typicalPort: 'Local execution by DBA',
        typicalRole: 'Client DBA (Read-Only script)',
        askClientFirst: 'Offer the transparent plain-text `.sql` script so the DBA can review every `SELECT` against system views only.',
      },
    ],
    starterObjects: ['Instance & Edition/Version', 'Databases & Sizing', 'Datafiles / Tablespaces', 'HA / Replication / AlwaysOn', 'Backup History & RPO', 'Logins & Server Roles'],
    defaultCollect: 'Read-only database engine version, instance sizing, datafile/tablespace capacity, HA status, and backup metadata.',
    defaultNotCollect: 'Customer business table rows, PII/financial records, or database user password hashes.',
  },
];

function readSavedDrafts(): DiscoveryWorksheetDraft[] {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return [];
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DiscoveryWorksheetDraft[]) : [];
  } catch {
    return [];
  }
}

function writeSavedDrafts(drafts: DiscoveryWorksheetDraft[]): void {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // ignore storage quota errors
  }
}

function createBlankDraft(category: DiscoveryCategoryId): DiscoveryWorksheetDraft {
  const pb =
    CATEGORY_PLAYBOOKS.find((c) => c.id === category) ?? CATEGORY_PLAYBOOKS[0];
  const topPath = pb.rankedPaths[0];
  return {
    id: `disc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    deviceName: '',
    category,
    docUrls: [],
    chosenMethod: topPath.method,
    port: topPath.typicalPort,
    readOnlyRole: topPath.typicalRole,
    coreObjects: [...pb.starterObjects],
    planToCollect: pb.defaultCollect,
    willNotCollect: pb.defaultNotCollect,
    confidence: 'not_started',
    updatedAt: new Date().toISOString(),
  };
}

interface NewDeviceDiscoveryPageProps {
  backLabel?: string;
  onBack?: () => void;
}

export function NewDeviceDiscoveryPage({
  backLabel = 'Back',
  onBack,
}: NewDeviceDiscoveryPageProps) {
  const [savedDrafts, setSavedDrafts] = useState<DiscoveryWorksheetDraft[]>(() =>
    readSavedDrafts(),
  );
  const [draft, setDraft] = useState<DiscoveryWorksheetDraft>(() =>
    createBlankDraft('storage_san'),
  );
  const [newUrlInput, setNewUrlInput] = useState('');
  const [newObjInput, setNewObjInput] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    writeSavedDrafts(savedDrafts);
  }, [savedDrafts]);

  const playbook = useMemo(
    () =>
      CATEGORY_PLAYBOOKS.find((c) => c.id === draft.category) ??
      CATEGORY_PLAYBOOKS[0],
    [draft.category],
  );

  const handleCategoryChange = (nextCat: DiscoveryCategoryId) => {
    const nextPb =
      CATEGORY_PLAYBOOKS.find((c) => c.id === nextCat) ?? CATEGORY_PLAYBOOKS[0];
    setDraft((prev) => ({
      ...prev,
      category: nextCat,
      chosenMethod: nextPb.rankedPaths[0].method,
      port: nextPb.rankedPaths[0].typicalPort,
      readOnlyRole: nextPb.rankedPaths[0].typicalRole,
      coreObjects: [...nextPb.starterObjects],
      planToCollect: nextPb.defaultCollect,
      willNotCollect: nextPb.defaultNotCollect,
    }));
  };

  const searchQueryBase = draft.deviceName.trim() || playbook.label;

  const docFinderLinks = useMemo(() => {
    const q = encodeURIComponent(searchQueryBase);
    return [
      {
        label: 'Official REST API Reference',
        url: `https://www.google.com/search?q=${q}+official+REST+API+reference+documentation`,
      },
      {
        label: 'GitHub OpenAPI / Swagger Spec',
        url: `https://github.com/search?q=${q}+openapi+OR+swagger&type=repositories`,
      },
      {
        label: 'Official CLI Reference Guide',
        url: `https://www.google.com/search?q=${q}+official+CLI+command+reference+guide`,
      },
      {
        label: 'Read-Only Role / RBAC Setup',
        url: `https://www.google.com/search?q=${q}+read-only+role+RBAC+monitoring+user+permissions`,
      },
      {
        label: 'Vendor EOL / Lifecycle Page',
        url: `https://www.google.com/search?q=${q}+end+of+life+end+of+support+lifecycle+matrix`,
      },
    ];
  }, [searchQueryBase]);

  const handleAddDocUrl = () => {
    const clean = newUrlInput.trim();
    if (!clean) return;
    if (!draft.docUrls.includes(clean)) {
      setDraft((prev) => ({ ...prev, docUrls: [...prev.docUrls, clean] }));
    }
    setNewUrlInput('');
  };

  const handleAddCoreObject = () => {
    const clean = newObjInput.trim();
    if (!clean) return;
    if (!draft.coreObjects.includes(clean)) {
      setDraft((prev) => ({ ...prev, coreObjects: [...prev.coreObjects, clean] }));
    }
    setNewObjInput('');
  };

  const handleSaveDraft = () => {
    const name = draft.deviceName.trim() || `Untitled ${playbook.label} Device`;
    const stamped: DiscoveryWorksheetDraft = {
      ...draft,
      deviceName: name,
      updatedAt: new Date().toISOString(),
    };
    setDraft(stamped);
    setSavedDrafts((prev) => {
      const idx = prev.findIndex((d) => d.id === stamped.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = stamped;
        return next;
      }
      return [stamped, ...prev];
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleDeleteDraft = (id: string) => {
    setSavedDrafts((prev) => prev.filter((d) => d.id !== id));
    if (draft.id === id) {
      setDraft(createBlankDraft(draft.category));
    }
  };

  const buildBriefMarkdown = (): string => {
    const name = draft.deviceName.trim() || `Untitled ${playbook.label} Device`;
    return [
      `# New Device Discovery Brief — ${name}`,
      '',
      `- **Category:** ${playbook.label}`,
      `- **Confidence:** ${CONFIDENCE_META[draft.confidence].label}`,
      `- **Updated:** ${new Date().toISOString().slice(0, 10)}`,
      '',
      '## Chosen Collection Approach',
      `- **Method:** ${draft.chosenMethod || 'TBD'}`,
      `- **Port / Transport:** ${draft.port || 'TBD'}`,
      `- **Read-Only Role / Scope:** ${draft.readOnlyRole || 'TBD'}`,
      '',
      '## Official Documentation & Spec URLs',
      ...(draft.docUrls.length > 0
        ? draft.docUrls.map((u) => `- ${u}`)
        : ['- None recorded yet']),
      '',
      '## Core Objects to Collect',
      ...(draft.coreObjects.length > 0
        ? draft.coreObjects.map((o) => `- ${o}`)
        : ['- TBD']),
      '',
      '## What We Plan to Collect',
      draft.planToCollect || 'TBD',
      '',
      '## What We Will NOT Collect',
      draft.willNotCollect || 'TBD',
      '',
    ].join('\n');
  };

  const safeSlug = (draft.deviceName.trim() || playbook.id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  return (
    <div className="space-y-4" data-page="new-device-discovery">
      {/* Header Bar */}
      <div className="wb-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 px-4 py-3 dark:border-slate-800/90">
        <div className="flex flex-wrap items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </button>
          )}
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
              New Device Discovery Guide
            </h1>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Zero-clue starter playbook for researching a brand-new platform before writing any script.
          </span>
        </div>

        <button
          type="button"
          onClick={() => setDraft(createBlankDraft(draft.category))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-indigo-500" />
          <span>New Blank Worksheet</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Main 4-Step Discovery Column */}
        <div className="lg:col-span-8 space-y-4">
          {/* Step 1: Name & Category */}
          <section className="wb-card rounded-xl border border-slate-200/90 p-4 space-y-3 dark:border-slate-800/90">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-bold text-white">
                1
              </span>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                Device Name &amp; Category
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Vendor &amp; Model Name
                </label>
                <input
                  type="text"
                  value={draft.deviceName}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, deviceName: e.target.value }))
                  }
                  placeholder="e.g. Huawei OceanStor Dorado, Citrix NetScaler, Qumulo..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Infrastructure Category
                </label>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    handleCategoryChange(e.target.value as DiscoveryCategoryId)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                >
                  {CATEGORY_PLAYBOOKS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Step 2: How This Category Usually Exposes Data */}
          <section className="wb-card rounded-xl border border-slate-200/90 p-4 space-y-3 dark:border-slate-800/90">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-bold text-white">
                  2
                </span>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  How {playbook.label} Usually Exposes Data
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">
                Click any path to pre-fill your worksheet
              </span>
            </div>

            <div className="space-y-2.5">
              {playbook.rankedPaths.map((p) => {
                const isPicked = draft.chosenMethod === p.method;
                return (
                  <button
                    key={p.rank}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        chosenMethod: p.method,
                        port: p.typicalPort,
                        readOnlyRole: p.typicalRole,
                      }))
                    }
                    className={`w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      isPicked
                        ? 'border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500/20 dark:border-indigo-400/80 dark:bg-indigo-950/35'
                        : 'border-slate-200/80 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        #{p.rank} · {p.method}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {p.typicalPort}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                      {p.whatItGives}
                    </p>
                    <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                      <div className="text-slate-500 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-200">
                          Read-Only Role:
                        </strong>{' '}
                        {p.typicalRole}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        <strong className="text-indigo-700 dark:text-indigo-300">
                          Ask Client First:
                        </strong>{' '}
                        {p.askClientFirst}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: 1-Click Official Doc & Spec Finders */}
          <section className="wb-card rounded-xl border border-slate-200/90 p-4 space-y-3 dark:border-slate-800/90">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-bold text-white">
                3
              </span>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                1-Click Official Doc &amp; Spec Finders
              </h2>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Pre-filled outbound searches for{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {searchQueryBase}
              </strong>{' '}
              (opens in a new tab):
            </p>
            <div className="flex flex-wrap gap-2">
              {docFinderLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/70 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300 dark:hover:border-indigo-700"
                >
                  <Search className="h-3.5 w-3.5 opacity-75" />
                  <span>{link.label}</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </a>
              ))}
            </div>
          </section>

          {/* Step 4: Structured Discovery Worksheet */}
          <section className="wb-card rounded-xl border border-slate-200/90 p-4 space-y-4 dark:border-slate-800/90">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-bold text-white">
                  4
                </span>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  Structured Discovery Worksheet
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(Object.keys(CONFIDENCE_META) as DiscoveryConfidence[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, confidence: c }))}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 transition-all cursor-pointer ${
                      draft.confidence === c
                        ? `${CONFIDENCE_META[c].badgeCls} ring-2`
                        : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700'
                    }`}
                  >
                    {CONFIDENCE_META[c].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Method / Port / Role */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Chosen Collection Method
                </label>
                <input
                  type="text"
                  value={draft.chosenMethod}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, chosenMethod: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Port / Transport
                </label>
                <input
                  type="text"
                  value={draft.port}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, port: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Read-Only Role / Scope
                </label>
                <input
                  type="text"
                  value={draft.readOnlyRole}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, readOnlyRole: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
              </div>
            </div>

            {/* Official Doc URLs Found */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Official Doc / OpenAPI URLs Found
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newUrlInput}
                  onChange={(e) => setNewUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDocUrl();
                    }
                  }}
                  placeholder="https://docs.vendor.com/api-reference..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddDocUrl}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add URL</span>
                </button>
              </div>
              {draft.docUrls.length > 0 && (
                <div className="space-y-1 pt-1">
                  {draft.docUrls.map((u) => (
                    <div
                      key={u}
                      className="flex items-center justify-between gap-2 rounded-md border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <a
                        href={u}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate font-mono text-indigo-700 hover:underline dark:text-indigo-300"
                      >
                        {u}
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            docUrls: prev.docUrls.filter((x) => x !== u),
                          }))
                        }
                        aria-label={`Remove ${u}`}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Core Objects (Editable Starter List) */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Core Objects This Device Has
              </label>
              <div className="flex flex-wrap gap-1.5">
                {draft.coreObjects.map((obj) => (
                  <span
                    key={obj}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <span>{obj}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          coreObjects: prev.coreObjects.filter((o) => o !== obj),
                        }))
                      }
                      aria-label={`Remove ${obj}`}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newObjInput}
                  onChange={(e) => setNewObjInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCoreObject();
                    }
                  }}
                  placeholder="Add object (e.g. QoS Policies, Audit Logs, Tenants)..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddCoreObject}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Object</span>
                </button>
              </div>
            </div>

            {/* Plain-English Scope: What We Collect vs Will NOT Collect */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                  What We Plan to Collect (Plain English)
                </label>
                <textarea
                  rows={3}
                  value={draft.planToCollect}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, planToCollect: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-rose-700 dark:text-rose-400 mb-1">
                  What We Will NOT Collect
                </label>
                <textarea
                  rows={3}
                  value={draft.willNotCollect}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, willNotCollect: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0b101c] dark:text-slate-100"
                />
              </div>
            </div>

            {/* Worksheet Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                {savedToast ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                <span>{savedToast ? 'Saved to Browser Drafts' : 'Save Draft'}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `discovery_brief_${safeSlug}.md`,
                      buildBriefMarkdown(),
                      'text/markdown;charset=utf-8',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Download Discovery Brief (.md)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `discovery_draft_${safeSlug}.json`,
                      JSON.stringify(draft, null, 2),
                      'application/json;charset=utf-8',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Export Draft JSON</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Sidebar: Saved Discovery Drafts in localStorage */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="wb-card rounded-xl border border-slate-200/90 p-4 space-y-3 dark:border-slate-800/90">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-indigo-500" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  Saved Draft Discoveries ({savedDrafts.length})
                </h2>
              </div>
              <Sparkles className="h-3.5 w-3.5 text-slate-400" />
            </div>

            {savedDrafts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                No saved drafts yet. Fill out the worksheet and click <strong>Save Draft</strong> to keep your research here in localStorage.
              </div>
            ) : (
              <div className="space-y-2">
                {savedDrafts.map((item) => {
                  const isActive = item.id === draft.id;
                  const catLabel =
                    CATEGORY_PLAYBOOKS.find((c) => c.id === item.category)?.label ??
                    item.category;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border p-3 transition-colors ${
                        isActive
                          ? 'border-indigo-400 bg-indigo-50/60 dark:border-indigo-700 dark:bg-indigo-950/35'
                          : 'border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                            {item.deviceName}
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                            {catLabel} · {item.docUrls.length} URL{item.docUrls.length === 1 ? '' : 's'}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold ring-1 ${CONFIDENCE_META[item.confidence].badgeCls}`}
                        >
                          {CONFIDENCE_META[item.confidence].label}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-slate-400">
                          {item.updatedAt.slice(0, 10)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDraft(item)}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                          >
                            <Pencil className="h-2.5 w-2.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDraft(item.id)}
                            aria-label={`Delete ${item.deviceName}`}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 mb-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>Separate From Client Logs</span>
              </div>
              Discovery worksheets only store your public vendor research notes in browser <code className="font-mono">localStorage</code> — completely separate from in-RAM client logs in Validate.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
