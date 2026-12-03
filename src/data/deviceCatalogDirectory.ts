import type { DeviceBlueprint, DomainId } from '../types/blueprint';
import { getBrandDisplayName, getDeviceModelDisplay } from './registry';

export type DocReadiness = 'open-docs' | 'partial-docs' | 'portal-gated';

export type CatalogDomain =
  | 'Storage (SAN / Unified)'
  | 'Hyperconverged (HCI)'
  | 'Backup & Data Protection'
  | 'Network & SAN Switches'
  | 'Compute / OS'
  | 'Virtualization & Containers'
  | 'Cloud & Identity'
  | 'Databases & Observability';

export const CATALOG_DOMAINS: readonly CatalogDomain[] = [
  'Storage (SAN / Unified)',
  'Hyperconverged (HCI)',
  'Backup & Data Protection',
  'Network & SAN Switches',
  'Compute / OS',
  'Virtualization & Containers',
  'Cloud & Identity',
  'Databases & Observability',
] as const;

export interface MasterCatalogDevice {
  catalogId: string;
  /** Matches `DeviceBlueprint.id` in `src/data/registry.ts` when added */
  blueprintId: string;
  /** Optional alternate blueprint IDs that should also mark this entry Available */
  matchBlueprintIds?: string[];
  domain: CatalogDomain;
  brand: string;
  deviceName: string;
  modelsSeries: string[];
  osVersions: string[];
  collectionMethods: string[];
  docReadiness: DocReadiness;
  docSourceSummary: string;
  usSmbMidTier: boolean;
  summary: string;
}

export interface ResolvedCatalogDevice extends MasterCatalogDevice {
  isAvailable: boolean;
  blueprint?: DeviceBlueprint;
}

export interface DeviceRequestItem {
  id: string;
  catalogId?: string;
  isUnlisted?: boolean;
  domain: string;
  brand: string;
  deviceModel: string;
  osVersion: string;
  preferredMethod: string;
  notes: string;
  docReadiness: DocReadiness;
  createdAt: string;
}

export const DEVICE_REQUESTS_STORAGE_KEY = 'infrablueprint_device_requests_v1';

export const DOC_READINESS_META: Record<
  DocReadiness,
  { label: string; shortLabel: string; description: string }
> = {
  'open-docs': {
    label: 'Open Docs',
    shortLabel: 'Open Docs',
    description:
      'Public vendor REST API schema, Swagger/OpenAPI spec, or full CLI reference is openly accessible without a support entitlement paywall.',
  },
  'partial-docs': {
    label: 'Partial Docs',
    shortLabel: 'Partial Docs',
    description:
      'Overview docs and core CLI commands are public, while exact REST response schemas or KB details may require customer verification.',
  },
  'portal-gated': {
    label: 'Portal Gated',
    shortLabel: 'Portal Gated',
    description:
      'Detailed API guides, MIBs, or release matrices sit behind a customer support portal login (e.g., partner/entitlement account).',
  },
};

export function readDeviceRequests(): DeviceRequestItem[] {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(DEVICE_REQUESTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DeviceRequestItem[]) : [];
  } catch {
    return [];
  }
}

export function writeDeviceRequests(items: DeviceRequestItem[]): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(DEVICE_REQUESTS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function mapDomainIdToCatalogDomain(domainId: DomainId): CatalogDomain {
  switch (domainId) {
    case 'storage_san':
      return 'Storage (SAN / Unified)';
    case 'backup':
      return 'Backup & Data Protection';
    case 'network_san':
      return 'Network & SAN Switches';
    case 'compute_os':
      return 'Compute / OS';
    case 'virtualization':
      return 'Virtualization & Containers';
    case 'cloud_identity':
      return 'Cloud & Identity';
    default:
      return 'Compute / OS';
  }
}

/**
 * Curated master catalog of 62 enterprise & US SMB/mid-market infrastructure platforms
 * across 8 domains. Entries whose `blueprintId` exists in `src/data/registry.ts`
 * automatically resolve to Available.
 */
export const MASTER_CATALOG_DEVICES: MasterCatalogDevice[] = [
  // ===========================================================================
  // 1. Storage (SAN / Unified) — 14 devices (9 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-pure-flasharray',
    blueprintId: 'pure-flasharray',
    domain: 'Storage (SAN / Unified)',
    brand: 'Pure Storage',
    deviceName: 'Pure Storage FlashArray (//X, //XL, //C, //E)',
    modelsSeries: ['FlashArray//X', 'FlashArray//XL', 'FlashArray//C', 'FlashArray//E'],
    osVersions: ['Purity//FA 6.6.x–6.8.x (Latest)', 'Purity//FA 6.4.x–6.5.x LTS', 'Purity//FA 6.1.x–6.3.x'],
    collectionMethods: ['Native REST API 2.x (OAuth2 / X-Auth-Token)', 'SSH CLI (purevol / purehost)', 'Purity GUI Manual Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Pure1 / Purity//FA REST 2.x OpenAPI spec & PyPureClient docs.',
    usSmbMidTier: true,
    summary: 'All-NVMe enterprise block & unified array with REST 2.x API and pure* CLI.',
  },
  {
    catalogId: 'cat-dell-powerstore',
    blueprintId: 'dell-powerstore',
    domain: 'Storage (SAN / Unified)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerStore (T & X Unified SAN)',
    modelsSeries: ['PowerStore 500T / 1200T', 'PowerStore 3200T / 5200T', 'PowerStore 9200T', 'PowerStore X'],
    osVersions: ['PowerStoreOS 4.0 / 4.1', 'PowerStoreOS 3.5 / 3.6 LTS', 'PowerStoreOS 3.0–3.2'],
    collectionMethods: ['Native REST API (/api/rest, Dell-EMC-Token)', 'pstcli (PowerStore CLI)', 'PowerStore Manager Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal PowerStore REST Swagger & pstcli guides.',
    usSmbMidTier: true,
    summary: 'Container-based NVMe unified array replacing SC/Compellent and mid-range XtremIO.',
  },
  {
    catalogId: 'cat-dell-powervault-me',
    blueprintId: 'dell-powervault-me',
    domain: 'Storage (SAN / Unified)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerVault ME5 & ME4 Series',
    modelsSeries: ['ME5012 / ME5024', 'ME5084 Dense', 'ME4012 / ME4024 / ME4084'],
    osVersions: ['ME5.1.2.1.0+', 'ME5.1.1.0.5', 'ME4 GT280R014+'],
    collectionMethods: ['Native REST API (/api/login SHA256)', 'SSH CLI (show volumes/pools)', 'PowerVault Manager Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell KB 000525559, KB 000523477 & ME5 CLI Reference Guide.',
    usSmbMidTier: true,
    summary: 'US SMB entry SAN supporting FC/iSCSI/SAS with ADAPT RAID and dual-controller /api REST.',
  },
  {
    catalogId: 'cat-dell-unity-xt',
    blueprintId: 'dell-unity-xt',
    domain: 'Storage (SAN / Unified)',
    brand: 'Dell Technologies',
    deviceName: 'Dell Unity XT & Unity Family',
    modelsSeries: ['Unity XT 380 / 380F', 'Unity XT 480 / 480F', 'Unity XT 680 / 880F', 'Unity 300–650F'],
    osVersions: ['Unity OE 5.5.x LTS', 'Unity OE 5.3–5.4', 'Unity OE 5.0–5.2'],
    collectionMethods: ['Unisphere REST API (/api/types, X-EMC-REST-CLIENT)', 'uemcli', 'Unisphere Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal Unisphere REST API 3028 & Dell KB 000020641.',
    usSmbMidTier: true,
    summary: 'Widely deployed mid-market unified block & NAS array with Unisphere REST & uemcli.',
  },
  {
    catalogId: 'cat-netapp-ontap',
    blueprintId: 'netapp-ontap',
    domain: 'Storage (SAN / Unified)',
    brand: 'NetApp',
    deviceName: 'NetApp AFF / FAS / ASA (ONTAP)',
    modelsSeries: ['AFF A-Series (A150–A900)', 'AFF C-Series Capacity Flash', 'ASA SAN-Only', 'FAS Hybrid'],
    osVersions: ['ONTAP 9.15 / 9.16P', 'ONTAP 9.13 / 9.14P', 'ONTAP 9.10–9.12'],
    collectionMethods: ['ONTAP REST API (/api, Basic/OAuth2)', 'SSH Clustershell CLI', 'System Manager Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'NetApp ONTAP 9 REST API Swagger docs & netapp-ontap Python SDK.',
    usSmbMidTier: true,
    summary: 'Multi-protocol SVM unified storage with SAN LUNs, NFS/SMB NAS, and SnapMirror.',
  },
  {
    catalogId: 'cat-hpe-alletra-primera',
    blueprintId: 'hpe-alletra-primera',
    domain: 'Storage (SAN / Unified)',
    brand: 'HPE',
    deviceName: 'HPE Alletra Storage MP / 9000 & Primera',
    modelsSeries: ['Alletra Storage MP B10000', 'Alletra 9000 (9060/9080)', 'HPE Primera (A630–C670)', 'HPE 3PAR StoreServ'],
    osVersions: ['Alletra OS 10.3–10.5', 'Primera / Alletra 9000 OS 4.x', '3PAR OS 3.3.1'],
    collectionMethods: ['WSAPI REST (HTTPS 443 /api/v1)', 'SSH CLI (showvv / showhost)', 'Data Services Cloud Console / UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE Alletra / Primera WSAPI REST & CLI reference guides.',
    usSmbMidTier: false,
    summary: 'Tier-0 mission-critical NVMe block SAN arrays sharing WSAPI & show* CLI architecture.',
  },
  {
    catalogId: 'cat-hpe-nimble-alletra6k',
    blueprintId: 'hpe-nimble-alletra6k',
    domain: 'Storage (SAN / Unified)',
    brand: 'HPE',
    deviceName: 'HPE Nimble Storage / Alletra 5000 & 6000',
    modelsSeries: ['Alletra 6010 / 6030 / 6050 / 6090', 'Alletra 5010 / 5030 / 5050', 'Nimble AF20–AF80', 'Nimble HF20–HF60'],
    osVersions: ['NimbleOS 6.1.x', 'NimbleOS 6.0.x', 'NimbleOS 5.2 / 5.3'],
    collectionMethods: ['NimbleOS REST API (HTTPS 5392 /v1)', 'SSH CLI (vol --list)', 'Array Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE Support Center NimbleOS 6.x REST API & CLI Administration guides.',
    usSmbMidTier: true,
    summary: 'Popular mid-market CASL SAN groups sharing HTTPS port 5392 REST API & MiB/Bytes schema.',
  },
  {
    catalogId: 'cat-hpe-msa',
    blueprintId: 'hpe-msa',
    domain: 'Storage (SAN / Unified)',
    brand: 'HPE',
    deviceName: 'HPE MSA 2070 / 2060 / 2050 / 1060',
    modelsSeries: ['MSA 2070 / 2072 (Gen 7)', 'MSA 2060 / 2062 (Gen 6)', 'MSA 1060 Entry', 'MSA 2050 / 2052 (Gen 5)'],
    osVersions: ['IN100P001 / IN210R004 (Gen 6/7)', 'VL270P005 (Gen 5)'],
    collectionMethods: ['Native REST API (/api/login SHA256)', 'SSH CLI (show volumes)', 'SMU v4 / v3 Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE MSA 2070/2060 CLI & Redfish/REST API Reference Guides (dp00005398en_us).',
    usSmbMidTier: true,
    summary: 'High-volume US SMB dual-controller FC/iSCSI/SAS SAN with MSA-DP+ disk groups.',
  },
  {
    catalogId: 'cat-ibm-flashsystem',
    blueprintId: 'ibm-flashsystem',
    domain: 'Storage (SAN / Unified)',
    brand: 'IBM',
    deviceName: 'IBM FlashSystem & SAN Volume Controller',
    modelsSeries: ['FlashSystem 5300 / 5200', 'FlashSystem 7300 / 9500', 'FlashSystem 5015 / 5045', 'SAN Volume Controller (SVC)'],
    osVersions: ['Storage Virtualize 9.1 LTS', 'Storage Virtualize 8.7 LTS', 'Storage Virtualize 8.5 / 8.6'],
    collectionMethods: ['Storage Virtualize REST (:7443 POST /rest/v1)', 'SSH CLI (svcinfo ls*)', 'Storage Virtualize GUI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'IBM Documentation Storage Virtualize 9.1.x & REDP-5736.',
    usSmbMidTier: true,
    summary: 'Enterprise & mid-market FlashCore NVMe storage clusters using POST-only HTTPS 7443 REST.',
  },
  {
    catalogId: 'cat-dell-powermax',
    blueprintId: 'dell-powermax',
    domain: 'Storage (SAN / Unified)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerMax / VMAX All Flash',
    modelsSeries: ['PowerMax 2500 / 8500', 'PowerMax 2000 / 8000', 'VMAX 250F / 950F'],
    osVersions: ['PowerMaxOS 10.1 / 10.2', 'PowerMaxOS 5978 (Q3 2020+)'],
    collectionMethods: ['Unisphere for PowerMax REST API (/univmax/restapi)', 'Solutions Enabler SYMCLI (symcfg / symdev)', 'Unisphere GUI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal Unisphere for PowerMax REST API & SYMCLI docs.',
    usSmbMidTier: false,
    summary: 'Tier-0 mainframe & open-systems NVMe SAN managed via Unisphere REST or SYMCLI.',
  },
  {
    catalogId: 'cat-dell-powerscale',
    blueprintId: 'dell-powerscale',
    domain: 'Storage (SAN / Unified)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerScale / Isilon Scale-Out NAS',
    modelsSeries: ['PowerScale F210 / F710 / F910', 'PowerScale H700 / A300', 'Isilon Gen6 F800 / H500'],
    osVersions: ['OneFS 9.9 / 9.10', 'OneFS 9.5 / 9.7 LTS', 'OneFS 9.1–9.4'],
    collectionMethods: ['OneFS Platform API (/platform/*)', 'SSH CLI (isi status / isi smb / isi nfs)', 'OneFS WebUI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell PowerScale OneFS API Reference & CLI Administration Guide.',
    usSmbMidTier: false,
    summary: 'Scale-out unstructured NAS clusters with SMB/NFS exports, SmartQuotas, and SyncIQ.',
  },
  {
    catalogId: 'cat-hitachi-vsp',
    blueprintId: 'hitachi-vsp',
    domain: 'Storage (SAN / Unified)',
    brand: 'Hitachi Vantara',
    deviceName: 'Hitachi VSP One Block / VSP E & 5000 Series',
    modelsSeries: ['VSP One Block 24 / 26 / 28', 'VSP E590 / E790 / E1090', 'VSP 5200 / 5600'],
    osVersions: ['SVOS RF 9.8+', 'Ops Center Administrator API 10.x / 11.x'],
    collectionMethods: ['Configuration Manager REST API (/ConfigurationManager/v1)', 'CCI RAIDCOM CLI', 'Ops Center Web UI'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'Hitachi Vantara Docs public REST overview; detailed microcode matrices gated.',
    usSmbMidTier: false,
    summary: 'High-availability block SAN arrays with dynamic provisioning pools and GAD replication.',
  },
  {
    catalogId: 'cat-synology-rackstation',
    blueprintId: 'synology-rackstation',
    domain: 'Storage (SAN / Unified)',
    brand: 'Synology',
    deviceName: 'Synology RackStation / FlashStation / SA',
    modelsSeries: ['RS2423RP+ / RS3621xs+', 'SA3410 / SA3610', 'FS3600 / FS6400 All-Flash'],
    osVersions: ['DSM 7.2.x', 'DSM 7.1', 'DSM 6.2.4'],
    collectionMethods: ['DSM WebAPI (/webapi/entry.cgi)', 'SSH CLI (synoshare / mdadm / btrfs)', 'DSM Storage Manager UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Synology Developer DSM WebAPI Guide & public CLI/MIB docs.',
    usSmbMidTier: true,
    summary: 'Very common US SMB NAS & iSCSI appliance supporting SMB/NFS shares and LUN snapshots.',
  },
  {
    catalogId: 'cat-truenas-enterprise',
    blueprintId: 'truenas-enterprise',
    domain: 'Storage (SAN / Unified)',
    brand: 'iXsystems',
    deviceName: 'TrueNAS Enterprise (SCALE / CORE)',
    modelsSeries: ['TrueNAS M40 / M50 / M60 HA', 'TrueNAS R-Series', 'TrueNAS F-Series NVMe'],
    osVersions: ['TrueNAS SCALE 24.10 / 24.04', 'TrueNAS CORE 13.0 / 13.3'],
    collectionMethods: ['TrueNAS REST v2.0 & WebSocket API (/api/v2.0)', 'midclt CLI / zpool / zfs', 'TrueNAS Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'TrueNAS API v2.0 interactive docs & midclt reference.',
    usSmbMidTier: true,
    summary: 'OpenZFS enterprise unified NAS/iSCSI/FC storage with native REST v2.0 and midclt CLI.',
  },

  // ===========================================================================
  // 2. Hyperconverged (HCI) — 6 devices
  // ===========================================================================
  {
    catalogId: 'cat-nutanix-aos',
    blueprintId: 'nutanix-aos',
    domain: 'Hyperconverged (HCI)',
    brand: 'Nutanix',
    deviceName: 'Nutanix AOS & Prism Central (AHV / ESXi)',
    modelsSeries: ['NX-1000 / NX-3000 / NX-8000', 'Dell XC / HPE DX', 'Nutanix Cloud Clusters (NC2)'],
    osVersions: ['AOS 6.10 LTS / 7.0', 'Prism Central pc.2024.x', 'AOS 6.5 LTS'],
    collectionMethods: ['Prism v4 / v3 REST API (:9440 /api/nutanix/v3)', 'ncli / acli (CVM SSH)', 'Prism Element / Central UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Nutanix Developers Portal v3/v4 API Explorer & ncli Command Reference.',
    usSmbMidTier: true,
    summary: 'Leading HCI platform capturing clusters, AHV VMs, storage containers, and protection domains.',
  },
  {
    catalogId: 'cat-vmware-vsan',
    blueprintId: 'vmware-vsan',
    domain: 'Hyperconverged (HCI)',
    brand: 'Broadcom (VMware)',
    deviceName: 'VMware vSAN (ESA & OSA)',
    modelsSeries: ['vSAN Express Storage Architecture (ESA)', 'vSAN Original Storage Architecture (OSA)', 'vSAN Stretched Cluster'],
    osVersions: ['vSphere / vSAN 8.0 U3', 'vSphere / vSAN 8.0 U2', 'vSphere / vSAN 7.0 U3'],
    collectionMethods: ['vSAN Management API (pyVmomi / PowerCLI Get-Vsan*)', 'esxcli vsan / RVC', 'vSphere Client UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Broadcom VMware vSAN Management SDK & PowerCLI vSAN cmdlets.',
    usSmbMidTier: true,
    summary: 'ESXi-integrated software-defined HCI storage with ESA/OSA disk groups, policies, and health.',
  },
  {
    catalogId: 'cat-dell-vxrail',
    blueprintId: 'dell-vxrail',
    domain: 'Hyperconverged (HCI)',
    brand: 'Dell Technologies',
    deviceName: 'Dell VxRail HCI Appliances',
    modelsSeries: ['VxRail VE-660 / VP-760', 'VxRail E660 / P670 / V670', 'VxRail Dynamic Nodes'],
    osVersions: ['VxRail 8.0.3xx', 'VxRail 8.0.2xx', 'VxRail 7.0.5xx'],
    collectionMethods: ['VxRail Manager REST API (/rest/vxm/v1)', 'vCenter + VxRail Plugin', 'ESXi / VxRail CLI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal VxRail Manager API 4.7/7.0/8.0 spec.',
    usSmbMidTier: true,
    summary: 'Turnkey VMware vSAN HCI appliances with lifecycle bundles, chassis topology, and cluster health.',
  },
  {
    catalogId: 'cat-hpe-simplivity',
    blueprintId: 'hpe-simplivity',
    domain: 'Hyperconverged (HCI)',
    brand: 'HPE',
    deviceName: 'HPE SimpliVity (OmniStack)',
    modelsSeries: ['SimpliVity 380 Gen10 / Gen11', 'SimpliVity 325 / 2600', 'SimpliVity Storage Node'],
    osVersions: ['OmniStack 5.0 / 5.1', 'OmniStack 4.2.x', 'OmniStack 4.1.x'],
    collectionMethods: ['SimpliVity REST API (/api/virtual_machines)', 'svt-* CLI on OVC', 'vCenter SimpliVity Plugin'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE SimpliVity REST API Developer Guide & svt CLI Reference.',
    usSmbMidTier: true,
    summary: 'Edge/SMB HCI featuring inline dedupe/compression and rapid VM backup policies.',
  },
  {
    catalogId: 'cat-scale-hypercore',
    blueprintId: 'scale-hypercore',
    domain: 'Hyperconverged (HCI)',
    brand: 'Scale Computing',
    deviceName: 'Scale Computing HyperCore (SC//HyperCore)',
    modelsSeries: ['HC1250 / HC3250 / HC5250', 'HE150 / HE500 Edge', 'SC//Fleet Manager'],
    osVersions: ['HyperCore 9.3 / 9.4', 'HyperCore 9.2'],
    collectionMethods: ['HyperCore REST API (/rest/v1/*)', 'HyperCore Web UI Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Scale Computing HyperCore REST API interactive Swagger docs.',
    usSmbMidTier: true,
    summary: 'US SMB & multi-site edge HCI without external hypervisor licensing or VSA overhead.',
  },
  {
    catalogId: 'cat-azure-local',
    blueprintId: 'azure-local',
    domain: 'Hyperconverged (HCI)',
    brand: 'Microsoft',
    deviceName: 'Azure Local / Azure Stack HCI (S2D)',
    modelsSeries: ['Azure Local Integrated Systems', 'Validated S2D Nodes (Dell AX / HPE DL)', 'Windows Server Storage Spaces Direct'],
    osVersions: ['Azure Stack HCI OS 23H2 / 24H2', 'Windows Server 2022 / 2025 Datacenter'],
    collectionMethods: ['PowerShell (Get-Cluster, Get-StoragePool, Get-VirtualDisk)', 'Windows Admin Center / AzStackHci Module', 'Azure Resource Graph'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Azure Local PowerShell & FailoverClusters docs.',
    usSmbMidTier: true,
    summary: 'SMB/Enterprise Hyper-V + Storage Spaces Direct clusters connected to Azure Arc.',
  },

  // ===========================================================================
  // 3. Backup & Data Protection — 9 devices (1 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-dell-networker',
    blueprintId: 'dell-networker',
    domain: 'Backup & Data Protection',
    brand: 'Dell Technologies',
    deviceName: 'Dell NetWorker & Data Domain Target Integration',
    modelsSeries: ['NetWorker Virtual Edition (NVE)', 'NetWorker Physical Server', 'vProxy VBA + DD Boost'],
    osVersions: ['NetWorker 19.11 / 19.12', 'NetWorker 19.9 / 19.10 LTS', 'NetWorker 19.7–19.8'],
    collectionMethods: ['NetWorker REST API (:9090/nwrestapi/v3)', 'SSH CLI (mminfo / nsradmin)', 'NetWorker Management Console (NMC)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal NetWorker REST API & Command Reference.',
    usSmbMidTier: true,
    summary: 'Enterprise backup catalog, policies, workflows, clients, savesets, and Data Domain devices.',
  },
  {
    catalogId: 'cat-veeam-vbr',
    blueprintId: 'veeam-vbr',
    domain: 'Backup & Data Protection',
    brand: 'Veeam',
    deviceName: 'Veeam Backup & Replication (VBR)',
    modelsSeries: ['Veeam VBR Server (Windows / Linux Repo)', 'Veeam ONE', 'Veeam Hardened Linux Repository'],
    osVersions: ['Veeam VBR v12.2 / v12.3', 'Veeam VBR v12.1', 'Veeam VBR v11a'],
    collectionMethods: ['Veeam VBR REST API (:9419 /api/v1)', 'PowerShell Module (Veeam.Backup.PowerShell)', 'VBR Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Veeam Help Center VBR v12.x REST API Swagger & PowerShell Reference.',
    usSmbMidTier: true,
    summary: '#1 US SMB & mid-market backup server covering jobs, repositories, proxies, WAN/tape, and restore points.',
  },
  {
    catalogId: 'cat-dell-powerprotect-dd',
    blueprintId: 'dell-powerprotect-dd',
    domain: 'Backup & Data Protection',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerProtect DD (Data Domain)',
    modelsSeries: ['DD6400 / DD6900 / DD9400 / DD9910', 'DD3300 Entry', 'DDVE (Virtual Edition)'],
    osVersions: ['DDOS 7.13 LTS / 8.x', 'DDOS 7.10 / 7.7 LTS'],
    collectionMethods: ['Data Domain REST API (:3009 /rest/v1.0 & v2.0)', 'DD SSH CLI (mtree / filesys / ddboost)', 'DD System Manager UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal PowerProtect DD REST API & DDOS CLI Guide.',
    usSmbMidTier: true,
    summary: 'Purpose-built deduplication appliances capturing MTrees, DD Boost units, Cloud Tier, and replication.',
  },
  {
    catalogId: 'cat-rubrik-cdm',
    blueprintId: 'rubrik-cdm',
    domain: 'Backup & Data Protection',
    brand: 'Rubrik',
    deviceName: 'Rubrik Security Cloud / CDM Cluster',
    modelsSeries: ['Rubrik r6400 / r7400 Brik', 'Rubrik Cloud Cluster', 'Edge Virtual Appliance'],
    osVersions: ['CDM 9.1 / 9.2', 'Rubrik Security Cloud (RSC) GraphQL'],
    collectionMethods: ['Rubrik CDM REST API (/api/v1 & v2)', 'RSC GraphQL API (/api/graphql)', 'Rubrik Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Rubrik API Playground & RSC GraphQL Schema documentation.',
    usSmbMidTier: true,
    summary: 'Zero-trust immutable backup clusters tracking SLA Domains, protected workloads, archival, and replication.',
  },
  {
    catalogId: 'cat-cohesity-dataprotect',
    blueprintId: 'cohesity-dataprotect',
    domain: 'Backup & Data Protection',
    brand: 'Cohesity',
    deviceName: 'Cohesity DataProtect (Helios / Cluster)',
    modelsSeries: ['Cohesity C5000 / C6000', 'Cohesity Cloud Edition', 'HPE / Cisco OEM Nodes'],
    osVersions: ['Cohesity DataPlatform 7.1.x / 7.2', 'Cohesity Helios SaaS API'],
    collectionMethods: ['Cohesity REST API v2 (/v2/data-protect)', 'iris_cli over SSH', 'Helios / Cluster UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cohesity Developer Portal OpenAPI v2 specifications.',
    usSmbMidTier: false,
    summary: 'Scale-out secondary storage & protection platform tracking protection groups, storage domains, and views.',
  },
  {
    catalogId: 'cat-commvault',
    blueprintId: 'commvault',
    domain: 'Backup & Data Protection',
    brand: 'Commvault',
    deviceName: 'Commvault Cloud / CommCell Platform',
    modelsSeries: ['CommServe + MediaAgent', 'HyperScale X Appliance', 'Commvault SaaS Metallic'],
    osVersions: ['Platform Release 2024 / 2024E (FR34/FR36)', 'Feature Release 11.32 LTS'],
    collectionMethods: ['Commvault REST API (/commandcenter/api)', 'qlist / PowerShell CVPowershellSDK', 'Command Center UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Commvault API Documentation (api.commvault.com) & Command Center REST.',
    usSmbMidTier: false,
    summary: 'Multi-workload CommCell inventory spanning clients, plans, storage pools, MediaAgents, and SLA reports.',
  },
  {
    catalogId: 'cat-veritas-netbackup',
    blueprintId: 'veritas-netbackup',
    domain: 'Backup & Data Protection',
    brand: 'Cohesity (Veritas)',
    deviceName: 'Veritas NetBackup (Primary / Media / Flex)',
    modelsSeries: ['NetBackup Flex / Flex Scale Appliances', 'NetBackup 5250 / 5350', 'Software Primary & Media Servers'],
    osVersions: ['NetBackup 10.4 / 10.5', 'NetBackup 10.1–10.3', 'NetBackup 9.1'],
    collectionMethods: ['NetBackup REST API (/netbackup/config & jobs)', 'Admin CLI (bppllist / nbdevquery / bpimagelist)', 'NetBackup Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Veritas SORT & NetBackup REST API Swagger on Developer Portal.',
    usSmbMidTier: false,
    summary: 'Enterprise backup topology covering policies, SLP lifecycles, MSDP pools, tape libraries, and jobs.',
  },
  {
    catalogId: 'cat-synology-active-backup',
    blueprintId: 'synology-active-backup',
    domain: 'Backup & Data Protection',
    brand: 'Synology',
    deviceName: 'Synology Active Backup for Business / ActiveProtect',
    modelsSeries: ['ActiveProtect DP7400 / DP340', 'DSM Active Backup Suite on RackStation'],
    osVersions: ['APM 1.0 / DSM 7.2 ABB 2.7'],
    collectionMethods: ['Synology WebAPI (/webapi/entry.cgi?api=SYNO.ActiveBackup.*)', 'Synology Console Export'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'Public admin docs; ABB internal CGI endpoints partially documented.',
    usSmbMidTier: true,
    summary: 'No-per-seat SMB backup appliance protecting VMware, Hyper-V, Windows, and M365 workloads.',
  },
  {
    catalogId: 'cat-acronis-cyber-protect',
    blueprintId: 'acronis-cyber-protect',
    domain: 'Backup & Data Protection',
    brand: 'Acronis',
    deviceName: 'Acronis Cyber Protect Cloud / 16',
    modelsSeries: ['Cyber Protect 16 On-Premises', 'Cyber Protect Cloud MSP Console', 'Backup Gateway Appliance'],
    osVersions: ['Cyber Protect 16 (Build 37xxx+)', 'Cyber Cloud API v2'],
    collectionMethods: ['Acronis Platform REST API (/api/2 & /api/vault_manager)', 'acrocmd CLI', 'Web Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Acronis Developer Portal Cyber Platform API v2 Swagger.',
    usSmbMidTier: true,
    summary: 'Widely used by US MSPs and SMBs for unified image backup and cyber protection plans.',
  },

  // ===========================================================================
  // 4. Network & SAN Switches — 11 devices (1 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-brocade-san-switch',
    blueprintId: 'brocade-san-switch',
    domain: 'Network & SAN Switches',
    brand: 'Broadcom / Brocade',
    deviceName: 'Brocade Fibre Channel SAN Switches (Gen 7 / Gen 6)',
    modelsSeries: ['Brocade G720 / G730 / G620', 'Brocade X7-4 / X7-8 Directors', 'Dell Connectrix DS-6620B / DS-7720B'],
    osVersions: ['Fabric OS (FOS) 9.2.x', 'Fabric OS 9.0–9.1.x', 'Fabric OS 8.2.x LTS'],
    collectionMethods: ['FOS RESTCONF API (/rest/running)', 'SSH CLI (switchshow / zoneshow / porterrshow)', 'SANnav Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Broadcom Brocade Fabric OS REST API Reference & FOS Command Reference.',
    usSmbMidTier: true,
    summary: 'FC SAN fabrics including active/defined zonesets, aliases, WWN logins, ISL trunks, and SFP optics.',
  },
  {
    catalogId: 'cat-cisco-mds',
    blueprintId: 'cisco-mds',
    domain: 'Network & SAN Switches',
    brand: 'Cisco',
    deviceName: 'Cisco MDS 9000 SAN Switches & Directors',
    modelsSeries: ['MDS 9148T / 9132T / 9396T', 'MDS 9124V / 9148V 64G', 'MDS 9706 / 9710 / 9718 Directors'],
    osVersions: ['NX-OS 9.4(x)', 'NX-OS 9.2(x) / 9.3(x)', 'NX-OS 8.4(x)'],
    collectionMethods: ['NX-API REST / JSON-RPC (/ins)', 'SSH CLI (show vsan / show zoneset / show flogi)', 'Nexus Dashboard Fabric Controller'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco MDS 9000 NX-API Programmability & CLI Configuration Guides.',
    usSmbMidTier: false,
    summary: 'Enterprise FC SAN fabrics capturing VSANs, fcalias, zonesets, FLOGI/FCNS databases, and port-channels.',
  },
  {
    catalogId: 'cat-cisco-catalyst-nexus',
    blueprintId: 'cisco-catalyst-nexus',
    domain: 'Network & SAN Switches',
    brand: 'Cisco',
    deviceName: 'Cisco Catalyst & Nexus Data Center Switches',
    modelsSeries: ['Catalyst 9200 / 9300 / 9500', 'Nexus 9300-FX3 / GX2 / 9500', 'Catalyst 3850 / 2960-X'],
    osVersions: ['IOS-XE 17.12 LTS / 17.15', 'NX-OS 10.3(x) / 10.4(x)', 'IOS 15.2'],
    collectionMethods: ['RESTCONF (/restconf/data) & NX-API', 'SSH CLI (show vlan / show cdp / show lldp / show ip route)', 'Catalyst Center / NDFC'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco DevNet IOS-XE YANG/RESTCONF & NX-OS NX-API docs.',
    usSmbMidTier: true,
    summary: 'Campus, core, and leaf-spine Ethernet switching inventory, VLANs, SVIs, BGP/OSPF, and CDP/LLDP.',
  },
  {
    catalogId: 'cat-arista-eos',
    blueprintId: 'arista-eos',
    domain: 'Network & SAN Switches',
    brand: 'Arista Networks',
    deviceName: 'Arista EOS Leaf/Spine Switches (CloudVision)',
    modelsSeries: ['7050X3 / 7050X4', '7280R3 / 7500R3', '720XP Campus'],
    osVersions: ['EOS 4.32F / 4.33', 'EOS 4.30M / 4.31', 'CloudVision 2024.x'],
    collectionMethods: ['Arista eAPI JSON-RPC (/command-api)', 'gNMI / RESTCONF / CloudVision API', 'SSH CLI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Arista EOS eAPI & CloudVision REST/gRPC public documentation.',
    usSmbMidTier: false,
    summary: 'Storage/VM leaf-spine switching collecting EVPN/VXLAN, MLAG, VLANs, optics DOM, and BGP peers.',
  },
  {
    catalogId: 'cat-hpe-aruba-cx',
    blueprintId: 'hpe-aruba-cx',
    domain: 'Network & SAN Switches',
    brand: 'HPE Aruba',
    deviceName: 'HPE Aruba AOS-CX & ProCurve Switches',
    modelsSeries: ['Aruba CX 6200 / 6300 / 6400', 'Aruba CX 8325 / 8360 / 10000', 'Aruba 2930F / 3810M'],
    osVersions: ['AOS-CX 10.13 LTS / 10.14', 'AOS-CX 10.10 LTS', 'AOS-Switch 16.11'],
    collectionMethods: ['AOS-CX REST API (/rest/v10.09+)', 'SSH CLI (show vlan / show vsx)', 'Aruba Central API'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Aruba Developer Hub AOS-CX REST API Swagger.',
    usSmbMidTier: true,
    summary: 'Mid-market campus & iSCSI/TOR switching with VSX redundancy and full REST OpenAPI models.',
  },
  {
    catalogId: 'cat-juniper-junos',
    blueprintId: 'juniper-junos',
    domain: 'Network & SAN Switches',
    brand: 'Juniper (HPE)',
    deviceName: 'Juniper EX / QFX Switches & SRX Firewalls',
    modelsSeries: ['EX3400 / EX4100 / EX4400', 'QFX5120 / QFX5130', 'SRX340 / SRX1500 / SRX4120'],
    osVersions: ['Junos OS 23.4R2 / 24.2', 'Junos OS 21.4R3 LTS', 'Junos Evolved'],
    collectionMethods: ['NETCONF / PyEZ & Junos REST API', 'SSH CLI (| display json / xml)', 'Mist / Space Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Juniper TechLibrary NETCONF, PyEZ & REST API docs.',
    usSmbMidTier: true,
    summary: 'Structured XML/JSON Junos outputs for Virtual Chassis, EVPN, firewall zones, and BGP/OSPF.',
  },
  {
    catalogId: 'cat-fortinet-fortigate',
    blueprintId: 'fortinet-fortigate',
    domain: 'Network & SAN Switches',
    brand: 'Fortinet',
    deviceName: 'FortiGate NGFW & FortiSwitch',
    modelsSeries: ['FortiGate 60F / 100F / 200F', 'FortiGate 600F / 1000F / 3000F', 'FortiGate-VM'],
    osVersions: ['FortiOS 7.4.x / 7.6', 'FortiOS 7.2.x LTS', 'FortiOS 7.0.x'],
    collectionMethods: ['FortiOS REST API (/api/v2/cmdb & monitor)', 'SSH CLI (get system / show firewall)', 'FortiManager JSON-RPC'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'Fortinet Docs & FNDN public CLI guides; full REST API Swagger requires FNDN registration.',
    usSmbMidTier: true,
    summary: '#1 US SMB/mid-market NGFW covering firewall policies, IPsec/SSL VPNs, SD-WAN, VIPs, and interfaces.',
  },
  {
    catalogId: 'cat-palo-alto-panos',
    blueprintId: 'palo-alto-panos',
    domain: 'Network & SAN Switches',
    brand: 'Palo Alto Networks',
    deviceName: 'Palo Alto NGFW (PAN-OS & Panorama)',
    modelsSeries: ['PA-440 / PA-460 / PA-1410', 'PA-3400 / PA-5400', 'VM-Series & Panorama M-Series'],
    osVersions: ['PAN-OS 11.1 / 11.2', 'PAN-OS 10.2 LTS', 'PAN-OS 10.1'],
    collectionMethods: ['PAN-OS REST API (/restapi/v10.2 & v11.0)', 'XML API (/api/?type=config&action=get)', 'SSH CLI / Panorama Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Palo Alto PAN-OS Developer Docs REST & XML API Reference.',
    usSmbMidTier: true,
    summary: 'Enterprise security policy, address objects, NAT, zones, GlobalProtect VPN, and Panorama templates.',
  },
  {
    catalogId: 'cat-sonicwall-sonicos',
    blueprintId: 'sonicwall-sonicos',
    domain: 'Network & SAN Switches',
    brand: 'SonicWall',
    deviceName: 'SonicWall TZ / NSa / NSsp Firewalls',
    modelsSeries: ['TZ270 / TZ470 / TZ670', 'NSa 2700 / 3700 / 4700', 'NSsp 10700'],
    osVersions: ['SonicOS 7.1.x', 'SonicOS 7.0.1', 'SonicOS 6.5.4'],
    collectionMethods: ['SonicOS API (/api/sonicos RFC 2617 Digest/CHAP)', 'SSH CLI (show access-rules / nat-policies)', 'NSM / Appliance Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'SonicWall SonicOS 7.x Swagger API Portal (sonicos-api.sonicwall.com).',
    usSmbMidTier: true,
    summary: 'Classic US SMB firewall migrating rules, NAT objects, zones, DHCP scopes, and site-to-site VPNs.',
  },
  {
    catalogId: 'cat-cisco-meraki',
    blueprintId: 'cisco-meraki',
    domain: 'Network & SAN Switches',
    brand: 'Cisco Meraki',
    deviceName: 'Cisco Meraki MX / MS / MR Cloud Managed Stack',
    modelsSeries: ['MX68 / MX85 / MX250 / MX450', 'MS130 / MS225 / MS390', 'MR46 / MR57 Wi-Fi'],
    osVersions: ['Meraki Dashboard API v1 (SaaS)', 'MX 18.x / MS 15.x Firmware'],
    collectionMethods: ['Meraki Dashboard REST API v1 (api.meraki.com)', 'Meraki Dashboard UI Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco Meraki Developer Hub OpenAPI v1 spec.',
    usSmbMidTier: true,
    summary: 'Cloud-managed US SMB branch networking collecting org networks, MX L3/VPN rules, and MS switch ports.',
  },
  {
    catalogId: 'cat-f5-bigip',
    blueprintId: 'f5-bigip',
    domain: 'Network & SAN Switches',
    brand: 'F5',
    deviceName: 'F5 BIG-IP LTM / DNS / ASM (TMOS)',
    modelsSeries: ['BIG-IP r2600 / r4600 / r5600 / r10600', 'BIG-IP Virtual Edition (VE)', 'iSeries i2600–i10800'],
    osVersions: ['TMOS 17.1.x LTS', 'TMOS 16.1.x', 'TMOS 15.1.x'],
    collectionMethods: ['iControl REST API (/mgmt/tm/*)', 'TMSH CLI (list ltm virtual / pool / rule)', 'BIG-IP Configuration Utility UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'F5 CloudDocs iControl REST API & TMSH Reference.',
    usSmbMidTier: false,
    summary: 'Application delivery controllers tracking Virtual Servers, Pools, Nodes, iRules, and SSL certs.',
  },

  // ===========================================================================
  // 5. Compute / OS — 7 devices (3 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-windows-server',
    blueprintId: 'windows-server',
    domain: 'Compute / OS',
    brand: 'Microsoft',
    deviceName: 'Microsoft Windows Server (Failover Cluster, MPIO, Hyper-V)',
    modelsSeries: ['Windows Server Datacenter', 'Windows Server Standard', 'Server Core'],
    osVersions: ['Windows Server 2025 (LTSC)', 'Windows Server 2022', 'Windows Server 2019 / 2016'],
    collectionMethods: ['WinRM / PowerShell Remoting (CIM / WMI)', 'PowerShell Direct / Local Script', 'Windows Admin Center'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn PowerShell Storage, NetAdapter & FailoverClusters docs.',
    usSmbMidTier: true,
    summary: 'Host OS, FC/iSCSI MPIO paths, Disk/Volume layout, NIC teaming, IIS/SQL roles, and WSFC nodes.',
  },
  {
    catalogId: 'cat-enterprise-linux',
    blueprintId: 'enterprise-linux',
    domain: 'Compute / OS',
    brand: 'Enterprise Linux',
    deviceName: 'Enterprise Linux (RHEL / Ubuntu / Rocky / Oracle)',
    modelsSeries: ['Red Hat Enterprise Linux (RHEL)', 'Ubuntu Server LTS', 'Rocky / AlmaLinux', 'Oracle Linux (UEK)'],
    osVersions: ['RHEL 9.x / Rocky 9.x', 'RHEL 8.x', 'Ubuntu 24.04 LTS / 22.04 LTS'],
    collectionMethods: ['SSH CLI (multipath -ll, lsblk -J, lvs --reportformat json)', 'Ansible Ad-Hoc Facts', 'Cockpit Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Red Hat, Ubuntu & util-linux/LVM2 JSON output specifications.',
    usSmbMidTier: true,
    summary: 'Linux SAN/NAS host profiling: DM-Multipath WWNs, LVM2 PVs/VGs/LVs, fstab/NFS mounts, and PCI HBA.',
  },
  {
    catalogId: 'cat-server-bmc-redfish',
    blueprintId: 'server-bmc-redfish',
    domain: 'Compute / OS',
    brand: 'Multi-Vendor BMC (Redfish)',
    deviceName: 'Server BMC Out-of-Band (Dell iDRAC, HPE iLO, Lenovo XCC, Cisco CIMC)',
    modelsSeries: ['Dell PowerEdge iDRAC 9 / 10', 'HPE ProLiant iLO 5 / 6', 'Lenovo ThinkSystem XCC / XCC2', 'Cisco UCS CIMC'],
    osVersions: ['DMTF Redfish 1.18–1.20 / iDRAC 7.x', 'HPE iLO 6 1.6x / iLO 5 3.0x', 'Lenovo XCC2 2.x'],
    collectionMethods: ['DMTF Redfish REST API (/redfish/v1)', 'Vendor RACADM / hponcfg / ilorest CLI', 'BMC Web Console'],
    docReadiness: 'open-docs',
    docSourceSummary: 'DMTF Redfish Resource Schema & Dell/HPE/Lenovo Redfish Extensions.',
    usSmbMidTier: true,
    summary: 'Agentless bare-metal hardware inventory: service tags, CPUs, DIMMs, PERC/SmartArray RAID, and NIC MACs.',
  },
  {
    catalogId: 'cat-suse-sles',
    blueprintId: 'suse-sles',
    domain: 'Compute / OS',
    brand: 'SUSE',
    deviceName: 'SUSE Linux Enterprise Server (SLES / SAP HANA)',
    modelsSeries: ['SLES 15 Standard', 'SLES for SAP Applications', 'SLES HA Extension'],
    osVersions: ['SLES 15 SP5 / SP6', 'SLES 15 SP4', 'SLES 12 SP5'],
    collectionMethods: ['SSH CLI (zypper, multipath, wicked/nmcli, crm)', 'YaST / SUSE Manager API'],
    docReadiness: 'open-docs',
    docSourceSummary: 'SUSE Documentation (documentation.suse.com) public CLI/API guides.',
    usSmbMidTier: false,
    summary: 'Mission-critical SAP HANA / Pacemaker cluster Linux hosts collecting storage, cluster, and kernel params.',
  },
  {
    catalogId: 'cat-ibm-aix',
    blueprintId: 'ibm-aix',
    domain: 'Compute / OS',
    brand: 'IBM',
    deviceName: 'IBM AIX & PowerVM VIOS',
    modelsSeries: ['IBM Power10 (S1014 / E1050 / E1080)', 'IBM Power9 (S922 / E980)', 'VIOS Dual-VIO'],
    osVersions: ['AIX 7.3 TL2 / TL3', 'AIX 7.2 TL5', 'VIOS 4.1 / 3.1'],
    collectionMethods: ['SSH CLI (lsvg, lspv, lspath, lsdev, fcstat)', 'HMC REST API (:12443 /rest/api/uom)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'IBM Documentation AIX 7.3 Commands & Power HMC REST API.',
    usSmbMidTier: false,
    summary: 'IBM Power LPARs, VIOS NPIV/vSCSI mappings, LVM volume groups, and MPIO disk PVIDs.',
  },
  {
    catalogId: 'cat-cisco-ucs-intersight',
    blueprintId: 'cisco-ucs-intersight',
    domain: 'Compute / OS',
    brand: 'Cisco',
    deviceName: 'Cisco UCS Fabric Interconnects & Intersight',
    modelsSeries: ['UCS 6454 / 6536 FI', 'UCS X-Series (X210c) & B200 M6', 'Intersight Managed Mode (IMM)'],
    osVersions: ['UCS Manager 4.3(x) / 4.2(x)', 'Cisco Intersight SaaS / Virtual Appliance'],
    collectionMethods: ['Intersight OpenAPI v1 (/api/v1)', 'UCSM XML API (/nuova) & PowerTool', 'UCSM SSH CLI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco DevNet Intersight REST OpenAPI & UCSM XML API docs.',
    usSmbMidTier: false,
    summary: 'Blade/rack chassis server profiles, vHBA WWPNs, vNIC MAC pools, and upstream SAN/LAN uplinks.',
  },
  {
    catalogId: 'cat-hpe-oneview',
    blueprintId: 'hpe-oneview',
    domain: 'Compute / OS',
    brand: 'HPE',
    deviceName: 'HPE Synergy & OneView Infrastructure',
    modelsSeries: ['Synergy 12000 Frames', 'Synergy 480 Gen10/Gen11 Compute', 'ProLiant Managed via OneView'],
    osVersions: ['HPE OneView 9.x / 10.0', 'HPE OneView 8.x'],
    collectionMethods: ['OneView REST API (/rest/server-profiles)', 'OneView PowerShell Library', 'OneView Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE OneView REST API Reference (hpe.com/info/oneview/docs).',
    usSmbMidTier: false,
    summary: 'Composable infrastructure server profiles, Virtual Connect FlexFabric interconnects, and SAN uplinks.',
  },

  // ===========================================================================
  // 6. Virtualization & Containers — 6 devices (1 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-vmware-vsphere',
    blueprintId: 'vmware-vsphere',
    domain: 'Virtualization & Containers',
    brand: 'Broadcom (VMware)',
    deviceName: 'VMware vSphere & vCenter Server (ESXi)',
    modelsSeries: ['vCenter Server Appliance (VCSA)', 'ESXi Clusters / Hosts', 'VMware Cloud Foundation (VCF)'],
    osVersions: ['vSphere 8.0 U3', 'vSphere 8.0 U1/U2', 'vSphere 7.0 U3'],
    collectionMethods: ['PowerCLI (Connect-VIServer)', 'vSphere REST API (/api/vcenter/*)', 'RVTools / vSphere Client Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Broadcom VMware vSphere Automation REST API & PowerCLI docs.',
    usSmbMidTier: true,
    summary: 'Compute/VM/VMDK/Datastore VMFS/NFS/RDM inventory, vDS portgroups, snapshots, and FC/iSCSI HBAs.',
  },
  {
    catalogId: 'cat-microsoft-hyperv',
    blueprintId: 'microsoft-hyperv',
    domain: 'Virtualization & Containers',
    brand: 'Microsoft',
    deviceName: 'Microsoft Hyper-V & SCVMM (CSV Clusters)',
    modelsSeries: ['Hyper-V Failover Clusters', 'System Center Virtual Machine Manager', 'Standalone Hyper-V'],
    osVersions: ['Windows Server 2025 Hyper-V', 'Windows Server 2022 / 2019 Hyper-V'],
    collectionMethods: ['PowerShell (Get-VM, Get-VHD, Get-ClusterSharedVolume)', 'SCVMM PowerShell Module', 'Failover Cluster Manager'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Hyper-V & FailoverClusters PowerShell modules.',
    usSmbMidTier: true,
    summary: 'Cost-effective VMware alternative tracking VMs, VHDX chains, CSV LUNs, and vSwitches.',
  },
  {
    catalogId: 'cat-proxmox-ve',
    blueprintId: 'proxmox-ve',
    domain: 'Virtualization & Containers',
    brand: 'Proxmox',
    deviceName: 'Proxmox Virtual Environment (PVE + Ceph)',
    modelsSeries: ['PVE Single Node / Corosync Cluster', 'PVE + Ceph HCI', 'Proxmox Backup Server'],
    osVersions: ['Proxmox VE 8.2 / 8.3', 'Proxmox VE 7.4'],
    collectionMethods: ['Proxmox VE REST API (:8006 /api2/json)', 'pvesh / qm / pct / zfs CLI', 'PVE Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Proxmox VE API Viewer (pve.proxmox.com/pve-docs/api-viewer).',
    usSmbMidTier: true,
    summary: 'Fast-growing Broadcom/VMware SMB replacement collecting KVM VMs, LXC containers, Ceph pools, and ZFS.',
  },
  {
    catalogId: 'cat-openshift-kubernetes',
    blueprintId: 'openshift-kubernetes',
    domain: 'Virtualization & Containers',
    brand: 'Red Hat / CNCF',
    deviceName: 'Red Hat OpenShift & Enterprise Kubernetes',
    modelsSeries: ['OpenShift Container Platform (OCP)', 'SUSE Rancher / RKE2', 'VMware vSphere with Tanzu'],
    osVersions: ['OCP 4.16 / 4.17 (K8s 1.29–1.30)', 'Kubernetes 1.28–1.31'],
    collectionMethods: ['Kubernetes / OpenShift REST API (/api/v1 & /apis)', 'oc / kubectl CLI (JSON/YAML)', 'OpenShift Console'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Kubernetes API Reference & OpenShift REST API Reference.',
    usSmbMidTier: true,
    summary: 'Container & OpenShift Virtualization inventory covering Nodes, Namespaces, CSI StorageClasses, PVCs, and Pods.',
  },
  {
    catalogId: 'cat-citrix-xenserver',
    blueprintId: 'citrix-xenserver',
    domain: 'Virtualization & Containers',
    brand: 'Cloud Software Group',
    deviceName: 'XenServer 8 / Citrix Hypervisor',
    modelsSeries: ['XenServer 8 Resource Pool', 'Citrix Hypervisor 8.2 CU1 LTSR'],
    osVersions: ['XenServer 8.4', 'Citrix Hypervisor 8.2 CU1 LTSR'],
    collectionMethods: ['XAPI XML-RPC / JSON-RPC (HTTPS)', 'SSH CLI (xe vm-list, xe sr-list, xe pbd-list)', 'XenCenter UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'XenServer XAPI SDK & xe CLI public documentation.',
    usSmbMidTier: true,
    summary: 'Citrix VDI / legacy virtualization pools mapping SRs, VDIs, PBDs, VIFs, and resource pools.',
  },
  {
    catalogId: 'cat-oracle-olvm',
    blueprintId: 'oracle-olvm',
    domain: 'Virtualization & Containers',
    brand: 'Oracle',
    deviceName: 'Oracle Linux Virtualization Manager (oVirt / RHV)',
    modelsSeries: ['OLVM Engine + KVM Hosts', 'Red Hat Virtualization (RHV) Legacy'],
    osVersions: ['OLVM 4.5 (oVirt 4.5)', 'RHV 4.4'],
    collectionMethods: ['oVirt Engine REST API (/ovirt-engine/api)', 'SSH CLI (virsh / vdsm-client)', 'Admin Portal UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Oracle Linux Virtualization Manager & oVirt REST API v4 docs.',
    usSmbMidTier: false,
    summary: 'KVM virtualization clusters managing storage domains, FC/iSCSI LUNs, and VM templates.',
  },

  // ===========================================================================
  // 7. Cloud & Identity — 6 devices
  // ===========================================================================
  {
    catalogId: 'cat-microsoft-ad-entra',
    blueprintId: 'microsoft-ad-entra',
    domain: 'Cloud & Identity',
    brand: 'Microsoft',
    deviceName: 'Active Directory (AD DS) & Microsoft Entra ID',
    modelsSeries: ['On-Prem Active Directory Forests/Domains', 'Entra ID / Entra Connect', 'Entra Private Access'],
    osVersions: ['AD Schema 2016–2025', 'Microsoft Graph v1.0'],
    collectionMethods: ['Microsoft Graph REST API (/v1.0)', 'PowerShell (ActiveDirectory & Microsoft.Graph)', 'ADSI / LDAP Read-Only'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Graph API v1.0 & ActiveDirectory PowerShell docs.',
    usSmbMidTier: true,
    summary: 'Domain controllers, FSMO roles, trusts, AD sites/subnets, OUs, GPOs, DNS zones, and Entra sync.',
  },
  {
    catalogId: 'cat-aws-cloud',
    blueprintId: 'aws-cloud',
    domain: 'Cloud & Identity',
    brand: 'Amazon Web Services',
    deviceName: 'AWS Cloud Infrastructure (EC2, EBS, VPC, S3, EKS)',
    modelsSeries: ['AWS Organizations Multi-Account', 'Single-Account Workloads', 'AWS Outposts'],
    osVersions: ['AWS API 2016-11-15+ (STS ReadOnlyAccess)'],
    collectionMethods: ['AWS CLI v2 (aws ec2/s3/rds/iam describe-*)', 'AWS SDK (boto3)', 'AWS Resource Explorer Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'AWS CLI & Boto3 public service API reference.',
    usSmbMidTier: true,
    summary: 'Cloud landing-zone inventory of accounts, VPCs, security groups, EC2, EBS, EFS/FSx, RDS, and S3.',
  },
  {
    catalogId: 'cat-azure-cloud',
    blueprintId: 'azure-cloud',
    domain: 'Cloud & Identity',
    brand: 'Microsoft',
    deviceName: 'Microsoft Azure Subscriptions & Resource Graph',
    modelsSeries: ['Azure Commercial / US Gov', 'Azure VMware Solution (AVS)', 'Azure NetApp Files'],
    osVersions: ['ARM REST API (2024-x)', 'Azure Resource Graph API'],
    collectionMethods: ['Azure Resource Graph (Search-AzGraph / az graph query)', 'Az PowerShell / Azure CLI', 'Azure Portal CSV Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Azure Resource Graph & ARM REST API docs.',
    usSmbMidTier: true,
    summary: 'Fast KQL Resource Graph collection of VMs, Managed Disks, VNets, ExpressRoute, ANF, and Backup Vaults.',
  },
  {
    catalogId: 'cat-gcp-cloud',
    blueprintId: 'gcp-cloud',
    domain: 'Cloud & Identity',
    brand: 'Google Cloud',
    deviceName: 'Google Cloud Platform (Cloud Asset Inventory)',
    modelsSeries: ['GCP Organizations & Folders', 'GCE / GKE / Cloud Storage / Filestore', 'Google Cloud VMware Engine'],
    osVersions: ['Cloud Asset API v1'],
    collectionMethods: ['gcloud asset search-all-resources', 'Cloud Asset REST API (/v1/assets)', 'Cloud Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Google Cloud Asset Inventory & gcloud CLI public documentation.',
    usSmbMidTier: true,
    summary: 'Cross-project discovery of GCE VMs, Persistent Disks, VPCs, Cloud SQL, GKE, and IAM bindings.',
  },
  {
    catalogId: 'cat-okta-identity',
    blueprintId: 'okta-identity',
    domain: 'Cloud & Identity',
    brand: 'Okta',
    deviceName: 'Okta Workforce Identity Cloud',
    modelsSeries: ['Okta Identity Engine (OIE)', 'Okta Classic Engine', 'AD/LDAP Agents'],
    osVersions: ['Okta API v1 (OAuth2 Scopes)'],
    collectionMethods: ['Okta REST API (/api/v1/users, apps, groups, policies)', 'Okta Admin Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Okta Developer API Reference (developer.okta.com/docs/reference).',
    usSmbMidTier: true,
    summary: 'SSO SAML/OIDC applications, SCIM directories, MFA policies, groups, and AD agent topology.',
  },
  {
    catalogId: 'cat-microsoft-365',
    blueprintId: 'microsoft-365',
    domain: 'Cloud & Identity',
    brand: 'Microsoft',
    deviceName: 'Microsoft 365 Tenant (Exchange Online, SharePoint, Teams)',
    modelsSeries: ['M365 E3 / E5 / Business Premium', 'Hybrid Exchange Server', 'SharePoint & OneDrive'],
    osVersions: ['Microsoft Graph v1.0 / ExchangeOnlineManagement v3.5+'],
    collectionMethods: ['Microsoft Graph API + Exchange Online PowerShell', 'PnP / SharePoint Admin PowerShell', 'M365 Admin Center'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn M365 Graph Reports & ExchangeOnlineManagement docs.',
    usSmbMidTier: true,
    summary: 'Tenant-to-tenant M&A pre-migration sizing: mailboxes, SharePoint sites, Teams, licenses, and domains.',
  },

  // ===========================================================================
  // 8. Databases & Observability — 5 devices
  // ===========================================================================
  {
    catalogId: 'cat-microsoft-sql',
    blueprintId: 'microsoft-sql',
    domain: 'Databases & Observability',
    brand: 'Microsoft',
    deviceName: 'Microsoft SQL Server (Always On AG & FCI)',
    modelsSeries: ['SQL Server Enterprise / Standard', 'Always On Availability Groups', 'Failover Cluster Instances'],
    osVersions: ['SQL Server 2022', 'SQL Server 2019', 'SQL Server 2016 / 2017'],
    collectionMethods: ['PowerShell dbatools / SqlServer (sys.dm_* / sys.databases)', 'Read-Only T-SQL Query Pack', 'SSMS / MAP Toolkit'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn SQL Server DMVs & open-source dbatools command reference.',
    usSmbMidTier: true,
    summary: 'Database instance discovery, licensing/edition, AG replicas, data/log LUN mapping, and tempdb sizing.',
  },
  {
    catalogId: 'cat-postgresql',
    blueprintId: 'postgresql',
    domain: 'Databases & Observability',
    brand: 'PostgreSQL / EDB',
    deviceName: 'PostgreSQL & EDB Postgres Advanced Server',
    modelsSeries: ['PostgreSQL Primary / Streaming Standby', 'Patroni HA Clusters', 'EDB Postgres Distributed'],
    osVersions: ['PostgreSQL 16 / 17', 'PostgreSQL 14 / 15', 'PostgreSQL 13'],
    collectionMethods: ['psql Read-Only SQL (pg_stat_*, pg_tablespace, pg_replication_slots)', 'Patroni REST API (:8008)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'PostgreSQL System Catalogs & Patroni REST API official docs.',
    usSmbMidTier: true,
    summary: 'Cluster topology, databases, tablespace mounts, extensions, WAL replication lag, and connection sizing.',
  },
  {
    catalogId: 'cat-oracle-database',
    blueprintId: 'oracle-database',
    domain: 'Databases & Observability',
    brand: 'Oracle',
    deviceName: 'Oracle Database (RAC, ASM & Data Guard)',
    modelsSeries: ['Oracle Real Application Clusters (RAC)', 'Single Instance + ASM', 'Exadata Storage Cells'],
    osVersions: ['Oracle Database 23ai', 'Oracle Database 19c LTS', 'Oracle Database 12c'],
    collectionMethods: ['Read-Only SQL*Plus (v$database, v$asm_diskgroup, cdb_pdbs)', 'srvctl / asmcmd / oratop', 'OEM Grid Control'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Oracle Database Reference (v$ views) & ASM Command Reference.',
    usSmbMidTier: false,
    summary: 'RAC nodes, CDB/PDB inventory, ASM diskgroups/LUN paths, Data Guard standby lag, and licensing options.',
  },
  {
    catalogId: 'cat-vmware-aria-ops',
    blueprintId: 'vmware-aria-ops',
    domain: 'Databases & Observability',
    brand: 'Broadcom (VMware)',
    deviceName: 'VMware Aria Operations (vROps)',
    modelsSeries: ['Aria Operations Standard / Advanced / Enterprise', 'Cloud Proxy Collectors'],
    osVersions: ['Aria Operations 8.16 / 8.18', 'vROps 8.10–8.14'],
    collectionMethods: ['Aria Operations Suite-API (/suite-api/api/resources)', 'Aria Operations UI CSV/PDF Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Broadcom VMware Aria Operations Suite-API Swagger docs.',
    usSmbMidTier: true,
    summary: 'Right-sizing & capacity metrics across vSphere, vSAN, and storage adapters via /suite-api REST.',
  },
  {
    catalogId: 'cat-solarwinds-orion',
    blueprintId: 'solarwinds-orion',
    domain: 'Databases & Observability',
    brand: 'SolarWinds',
    deviceName: 'SolarWinds Observability Self-Hosted (NPM / SAM / SRM)',
    modelsSeries: ['Network Performance Monitor (NPM)', 'Server & Application Monitor (SAM)', 'Storage Resource Monitor (SRM)'],
    osVersions: ['SolarWinds Platform 2024.x', 'Orion Platform 2020.2 / 2022.x'],
    collectionMethods: ['SWIS REST / SWQL API (:17774 /SolarWinds/InformationService/v3/Json)', 'Web Console Report Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'SolarWinds OrionSDK SWIS & SWQL schema documentation.',
    usSmbMidTier: true,
    summary: 'Unified US SMB/mid-market NMS node list, interfaces, polling engines, alerts, and storage arrays.',
  },
];

/**
 * Dynamically merges `MASTER_CATALOG_DEVICES` with all blueprints currently
 * registered in `src/data/registry.ts` (`BLUEPRINTS`).
 * - Any matching entry automatically flips `isAvailable = true`.
 * - Any newly registered blueprint in `BLUEPRINTS` that has not yet been added
 *   to `MASTER_CATALOG_DEVICES` is also surfaced automatically as `Available`.
 */
export function resolveCatalogDirectory(
  blueprints: DeviceBlueprint[]
): ResolvedCatalogDevice[] {
  const byId = new Map<string, DeviceBlueprint>();
  for (const bp of blueprints) {
    byId.set(bp.id, bp);
  }

  const matchedBlueprintIds = new Set<string>();

  const resolved: ResolvedCatalogDevice[] = MASTER_CATALOG_DEVICES.map((entry) => {
    let matched = byId.get(entry.blueprintId);
    if (!matched && entry.matchBlueprintIds) {
      for (const altId of entry.matchBlueprintIds) {
        const candidate = byId.get(altId);
        if (candidate) {
          matched = candidate;
          break;
        }
      }
    }

    if (matched) {
      matchedBlueprintIds.add(matched.id);
    }

    return {
      ...entry,
      isAvailable: Boolean(matched),
      blueprint: matched,
    };
  });

  // Auto-surface any newly registered blueprint not yet listed in MASTER_CATALOG_DEVICES
  for (const bp of blueprints) {
    if (matchedBlueprintIds.has(bp.id)) continue;
    const brand = getBrandDisplayName(bp);
    const modelsSeries = bp.hardwareTiers.map((tier) => getDeviceModelDisplay(bp, tier));
    const osVersions = bp.versions.map((v) => v.label);
    const collectionMethods = bp.collectionMethods.map((m) => m.label);

    resolved.push({
      catalogId: `cat-auto-${bp.id}`,
      blueprintId: bp.id,
      domain: mapDomainIdToCatalogDomain(bp.domainId),
      brand,
      deviceName: bp.deviceFamily,
      modelsSeries,
      osVersions,
      collectionMethods,
      docReadiness: 'open-docs',
      docSourceSummary: 'Auto-synced directly from src/data/registry.ts',
      usSmbMidTier: true,
      summary: `${bp.deviceFamily} pre-parsing collection blueprint loaded dynamically from registry.`,
      isAvailable: true,
      blueprint: bp,
    });
  }

  return resolved;
}
