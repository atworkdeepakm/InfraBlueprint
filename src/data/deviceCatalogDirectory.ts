import type { DeviceBlueprint, DomainId } from '../types/blueprint';
import { getBrandDisplayName, getDeviceModelDisplay } from './registry';

export type DocReadiness = 'open-docs' | 'partial-docs' | 'portal-gated';

export type CatalogDomain =
  | 'Storage (SAN / NAS)'
  | 'Object & Cloud Storage'
  | 'Hyperconverged (HCI)'
  | 'Backup & Data Protection'
  | 'Network & SAN Switches'
  | 'Compute / OS & Bare-Metal'
  | 'Virtualization & Containers'
  | 'Public Cloud'
  | 'Identity & SaaS'
  | 'Databases & Observability';

export const CATALOG_DOMAINS: readonly CatalogDomain[] = [
  'Storage (SAN / NAS)',
  'Object & Cloud Storage',
  'Hyperconverged (HCI)',
  'Backup & Data Protection',
  'Network & SAN Switches',
  'Compute / OS & Bare-Metal',
  'Virtualization & Containers',
  'Public Cloud',
  'Identity & SaaS',
  'Databases & Observability',
] as const;

export interface MasterCatalogDevice {
  catalogId: string;
  /** Matches `DeviceBlueprint.id` in `src/data/registry.ts` when added */
  blueprintId: string;
  /** Optional alternate blueprint IDs that also mark this entry Available */
  matchBlueprintIds?: string[];
  domain: CatalogDomain;
  brand: string;
  deviceName: string;
  modelsSeries: string[];
  osVersions: string[];
  collectionMethods: string[];
  docReadiness: DocReadiness;
  docSourceSummary: string;
  summary: string;
  workSupported?: 'actual' | 'synthetic';
}

export interface ResolvedCatalogDevice extends MasterCatalogDevice {
  isAvailable: boolean;
  /** Concise single-line track / version hint displayed in the compact list row */
  primaryTrackHint: string;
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
    label: 'Public Docs',
    shortLabel: 'Public Docs',
    description:
      'Public vendor REST API schema, Swagger/OpenAPI spec, or full CLI reference is openly accessible without a support paywall.',
  },
  'partial-docs': {
    label: 'Partial Docs',
    shortLabel: 'Partial Docs',
    description:
      'Overview guides and core CLI commands are public, while exact REST response schemas or KB details may require verification.',
  },
  'portal-gated': {
    label: 'Portal Gated',
    shortLabel: 'Portal Gated',
    description:
      'Detailed API guides, MIBs, or release matrices sit behind a customer or partner support portal account.',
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
      return 'Storage (SAN / NAS)';
    case 'backup':
      return 'Backup & Data Protection';
    case 'network_san':
      return 'Network & SAN Switches';
    case 'compute_os':
      return 'Compute / OS & Bare-Metal';
    case 'virtualization':
      return 'Virtualization & Containers';
    case 'cloud_identity':
      return 'Identity & SaaS';
    default:
      return 'Compute / OS & Bare-Metal';
  }
}

/**
 * Curated global catalog of 78 enterprise & mid-market infrastructure platforms
 * across 10 distinct domains. Entries matching `src/data/registry.ts` automatically
 * flip to Available and pull live OS/firmware versions from the registered blueprint.
 */
export const MASTER_CATALOG_DEVICES: MasterCatalogDevice[] = [
  // ===========================================================================
  // 1. Storage (SAN / NAS) — 15 devices (9 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-pure-flasharray',
    blueprintId: 'pure-flasharray',
    domain: 'Storage (SAN / NAS)',
    brand: 'Pure Storage',
    deviceName: 'Pure Storage FlashArray',
    modelsSeries: ['FlashArray//XL', 'FlashArray//X', 'FlashArray//C', 'FlashArray//E'],
    osVersions: ['Purity//FA 6.4–6.7+', 'Purity//FA 6.0–6.3', 'Purity//FA 5.3'],
    collectionMethods: ['REST API v2 (OAuth2 / X-Auth-Token)', 'SSH CLI (purevol / purehost)', 'Purity GUI Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Purity//FA REST 2.x OpenAPI spec and PyPureClient documentation.',
    summary: 'All-NVMe enterprise block and unified array with Purity//FA REST 2.x API and pure* CLI.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-dell-powerstore',
    blueprintId: 'dell-powerstore',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerStore',
    modelsSeries: ['PowerStore 500T / 1200T', 'PowerStore 3200T / 5200T', 'PowerStore 9200T', 'PowerStore X'],
    osVersions: ['PowerStoreOS 5.0–5.1.x', 'PowerStoreOS 4.3.1 LTS2026', 'PowerStoreOS 4.1.0 LTS2025'],
    collectionMethods: ['PowerStore REST API (/api/rest, Dell-EMC-Token)', 'pstcli (PowerStore CLI)', 'PowerStore Manager Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal PowerStore REST Swagger and pstcli guides.',
    summary: 'Container-based NVMe unified block and file array supporting REST 206 pagination and metrics/generate.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-dell-powervault-me',
    blueprintId: 'dell-powervault-me',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerVault ME5 / ME4',
    modelsSeries: ['ME5212 / ME5224 / ME5284', 'ME5012 / ME5024 / ME5084', 'ME4012 / ME4024 / ME4084'],
    osVersions: ['ME5.2.0.x', 'ME5.1.2.x', 'ME4 GT280R014+'],
    collectionMethods: ['Native HTTPS API (/api/login SHA256)', 'SSH CLI (show volumes/pools)', 'PowerVault Manager Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell KB 000525559, KB 000523477, and PowerVault ME5 CLI Reference Guide.',
    summary: 'Entry and mid-market FC/iSCSI/SAS dual-controller SAN supporting ADAPT RAID and /api REST.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-dell-unity-xt',
    blueprintId: 'dell-unity-xt',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell Technologies',
    deviceName: 'Dell Unity XT / Unity Family',
    modelsSeries: ['Unity XT 380 / 380F', 'Unity XT 480 / 480F', 'Unity XT 680 / 880F', 'Unity 300–650F / UnityVSA'],
    osVersions: ['Unity OE 5.5.4–5.5.5+', 'Unity OE 5.5.0–5.5.3', 'Unity OE 5.4.x'],
    collectionMethods: ['Unisphere REST API (/api/types, X-EMC-REST-CLIENT)', 'uemcli', 'Unisphere HTML5 Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal Unisphere REST API 3028 and Dell KB 000020641.',
    summary: 'Mid-market unified block and NAS storage array managed via Unisphere REST and uemcli.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-netapp-ontap',
    blueprintId: 'netapp-ontap',
    domain: 'Storage (SAN / NAS)',
    brand: 'NetApp',
    deviceName: 'NetApp ONTAP (AFF / FAS / ASA)',
    modelsSeries: ['AFF A-Series / C-Series', 'ASA r2 SAN-Only', 'FAS Hybrid'],
    osVersions: ['ONTAP 9.18–9.19+', 'ONTAP 9.16–9.17', 'ONTAP 9.14–9.15'],
    collectionMethods: ['ONTAP REST API (/api HAL+JSON)', 'SSH Clustershell CLI', 'ONTAP System Manager UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'NetApp ONTAP 9 REST API Swagger docs and netapp-ontap Python SDK.',
    summary: 'Multi-protocol SVM unified storage covering SAN LUNs, NFS/SMB NAS volumes, and SnapMirror.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-hpe-alletra-primera',
    blueprintId: 'hpe-alletra-primera',
    domain: 'Storage (SAN / NAS)',
    brand: 'HPE',
    deviceName: 'HPE Alletra MP / 9000 & Primera',
    modelsSeries: ['Alletra Storage MP B10000', 'Alletra 9000', 'HPE Primera (A630–C670)', 'HPE 3PAR StoreServ'],
    osVersions: ['Alletra OS 10.5–10.6+', 'Alletra 9000 / Primera OS 4.5', '3PAR OS 3.3.1'],
    collectionMethods: ['WSAPI REST (HTTPS 443 /api/v1)', 'SSH CLI (showvv / showhost)', 'DSCC / SSMC Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE Alletra / Primera WSAPI REST and CLI reference guides.',
    summary: 'Mission-critical Tier-0 NVMe block SAN arrays sharing WSAPI and show* CLI architecture.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-hpe-nimble-alletra6k',
    blueprintId: 'hpe-nimble-alletra6k',
    domain: 'Storage (SAN / NAS)',
    brand: 'HPE',
    deviceName: 'HPE Nimble / Alletra 5000 & 6000',
    modelsSeries: ['Alletra 6010–6090', 'Alletra 5010–5050', 'Nimble AF20–AF80', 'Nimble HF20–HF60'],
    osVersions: ['Array OS 6.1.3.x', 'Array OS 6.1.2.x', 'NimbleOS 6.0.x / 5.x'],
    collectionMethods: ['NimbleOS REST API (HTTPS 5392 /v1)', 'SSH CLI (vol --list)', 'Array Web UI / InfoSight'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE Support Center NimbleOS 6.x REST API and CLI Administration guides.',
    summary: 'Mid-market CASL SAN storage groups sharing HTTPS port 5392 REST API and MiB/Bytes schemas.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-hpe-msa',
    blueprintId: 'hpe-msa',
    domain: 'Storage (SAN / NAS)',
    brand: 'HPE',
    deviceName: 'HPE MSA 2070 / 2060 / 2050',
    modelsSeries: ['MSA 2070 / 2072 (Gen 7)', 'MSA 2060 / 2062 (Gen 6)', 'MSA 1060 Entry', 'MSA 2050 / 2052 (Gen 5)'],
    osVersions: ['IN320R001-4.0.1 (Gen 7)', 'IN210P004-4.0.1 (Gen 6)', 'VL270P008 (Gen 5)'],
    collectionMethods: ['Native HTTPS API (/api/login SHA256)', 'SSH CLI (show volumes)', 'SMU v4 / v3 Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE MSA 2070/2060 CLI and Redfish/REST API Reference Guides.',
    summary: 'Entry and mid-market dual-controller FC/iSCSI/SAS SAN featuring MSA-DP+ disk groups.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-ibm-flashsystem',
    blueprintId: 'ibm-flashsystem',
    domain: 'Storage (SAN / NAS)',
    brand: 'IBM',
    deviceName: 'IBM FlashSystem & SAN Volume Controller',
    modelsSeries: ['FlashSystem 5200 / 5300 / 5600', 'FlashSystem 7300 / 9500', 'FlashSystem 5015 / 5045', 'SAN Volume Controller (SVC)'],
    osVersions: ['Storage Virtualize 9.1.x', 'Storage Virtualize 8.7.0.x LTS', 'Storage Virtualize 8.6.0.x LTS'],
    collectionMethods: ['Storage Virtualize REST (:7443 POST /rest/v1)', 'SSH CLI (svcinfo ls*)', 'Storage Virtualize GUI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'IBM Documentation Storage Virtualize 9.1.x and Redbook REDP-5736.',
    summary: 'Enterprise and mid-market FlashCore NVMe storage clusters using POST-only HTTPS 7443 REST.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-synology-dsm',
    blueprintId: 'synology-dsm',
    matchBlueprintIds: ['synology-rackstation', 'synology-nas'],
    domain: 'Storage (SAN / NAS)',
    brand: 'Synology',
    deviceName: 'Synology DSM (RackStation / FlashStation / SA)',
    modelsSeries: ['RS2423RP+ / RS3621xs+', 'SA3410 / SA3610', 'FS3600 / FS6400 All-Flash'],
    osVersions: ['DSM 7.4', 'DSM 7.3 LTS', 'DSM 7.2 / 6.2'],
    collectionMethods: ['DSM WebAPI (/webapi/entry.cgi)', 'SSH CLI (synoshare / mdadm / btrfs)', 'DSM Storage Manager UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Synology Developer DSM WebAPI Guide and public CLI/SNMP documentation.',
    summary: 'Entry and mid-market NAS and iSCSI appliance supporting SMB/NFS shares, Btrfs volumes, and LUN snapshots.',
  },
  {
    catalogId: 'cat-dell-powermax',
    blueprintId: 'dell-powermax-vmax',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerMax / VMAX All Flash',
    modelsSeries: ['PowerMax 2500 / 8500', 'PowerMax 2000 / 8000', 'VMAX 250F / 950F'],
    osVersions: ['PowerMaxOS 10.2 / 10.1', 'PowerMaxOS 5978'],
    collectionMethods: ['Unisphere for PowerMax REST API (/univmax/restapi)', 'Solutions Enabler SYMCLI (symcfg / symdev)', 'Unisphere GUI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal Unisphere for PowerMax REST API and SYMCLI guides.',
    summary: 'Tier-0 enterprise mainframe and open-systems NVMe SAN managed via Unisphere REST or SYMCLI.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-dell-powerscale',
    blueprintId: 'dell-powerscale-isilon',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerScale / Isilon',
    modelsSeries: ['PowerScale F210 / F710 / F910', 'PowerScale H700 / A300', 'Isilon Gen6 F800 / H500'],
    osVersions: ['OneFS 9.10 / 9.9', 'OneFS 9.7 / 9.5 LTS', 'OneFS 9.4'],
    collectionMethods: ['OneFS Platform API (/platform/*)', 'SSH CLI (isi status / isi smb / isi nfs)', 'OneFS WebUI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell PowerScale OneFS API Reference and CLI Administration Guide.',
    summary: 'Scale-out unstructured NAS clusters managing SMB/NFS exports, SmartQuotas, and SyncIQ policies.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-hitachi-vsp',
    blueprintId: 'hitachi-vsp',
    domain: 'Storage (SAN / NAS)',
    brand: 'Hitachi Vantara',
    deviceName: 'Hitachi VSP One Block / VSP E & 5000',
    modelsSeries: ['VSP One Block 24 / 26 / 28', 'VSP E590 / E790 / E1090', 'VSP 5200 / 5600'],
    osVersions: ['SVOS RF 9.8+', 'Ops Center Administrator API 11.x / 10.x'],
    collectionMethods: ['Configuration Manager REST API (/ConfigurationManager/v1)', 'CCI RAIDCOM CLI', 'Ops Center Web UI'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'Hitachi Vantara Docs public REST overview; detailed microcode matrices require portal access.',
    summary: 'High-availability enterprise block SAN arrays with dynamic provisioning pools and GAD replication.',
  },
  {
    catalogId: 'cat-truenas-enterprise',
    blueprintId: 'truenas-enterprise',
    domain: 'Storage (SAN / NAS)',
    brand: 'iXsystems',
    deviceName: 'TrueNAS Enterprise (SCALE / CORE)',
    modelsSeries: ['TrueNAS M40 / M50 / M60 HA', 'TrueNAS R-Series', 'TrueNAS F-Series NVMe'],
    osVersions: ['TrueNAS SCALE 24.10 / 25.04', 'TrueNAS CORE 13.3 / 13.0'],
    collectionMethods: ['TrueNAS REST v2.0 & WebSocket API (/api/v2.0)', 'midclt CLI / zpool / zfs', 'TrueNAS Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'TrueNAS API v2.0 interactive docs and midclt command reference.',
    summary: 'OpenZFS enterprise unified NAS/iSCSI/FC storage with native REST v2.0 and midclt CLI.',
  },
  {
    catalogId: 'cat-lenovo-de-series',
    blueprintId: 'lenovo-de-series',
    domain: 'Storage (SAN / NAS)',
    brand: 'Lenovo',
    deviceName: 'Lenovo ThinkSystem DE Series',
    modelsSeries: ['DE4000H / DE4000F', 'DE6000H / DE6000F', 'DE6400F / DE6600F All-Flash'],
    osVersions: ['SANtricity OS 11.80 / 11.90', 'SANtricity OS 11.70'],
    collectionMethods: ['SANtricity Web Services Proxy REST (/devmgr/v2)', 'SMcli Command Line', 'ThinkSystem System Manager UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Lenovo ThinkSystem DE Series SANtricity REST API and SMcli Reference.',
    summary: 'Entry and mid-market FC/iSCSI/SAS block SAN arrays running SANtricity OS with Dynamic Disk Pools.',
  },
  {
    catalogId: 'cat-dell-powerflex',
    blueprintId: 'dell-powerflex',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerFlex',
    modelsSeries: ['PowerFlex 4U / 2U Rack', 'PowerFlex Appliance', 'PowerFlex Custom Nodes'],
    osVersions: ['PowerFlex 4.6 / 4.5', 'PowerFlex 3.6'],
    collectionMethods: ['PowerFlex Gateway REST API (/api/*)', 'scli (MDM CLI)', 'PowerFlex Manager UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal PowerFlex REST API and scli Reference.',
    summary: 'Software-defined scale-out NVMe block/file HCI & storage cluster collecting Protection Domains, Storage Pools, Volumes, and SDC hosts.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-vast-dataplatform',
    blueprintId: 'vast-dataplatform',
    domain: 'Storage (SAN / NAS)',
    brand: 'VAST Data',
    deviceName: 'VAST DataPlatform',
    modelsSeries: ['VAST CBox & DBox', 'Ceres / Gemini All-Flash Clusters'],
    osVersions: ['VAST OS 5.2 / 5.1', 'VAST OS 4.7'],
    collectionMethods: ['VAST Management REST API (/api/v5/*)', 'vast-cli', 'VAST Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'VAST Data VMS REST API Swagger and CLI documentation.',
    summary: 'Disaggregated shared-everything NVMe/QLC NAS, S3, and database storage platform with Views, Quotas, and VIP pools.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-infinidat-infinibox',
    blueprintId: 'infinidat-infinibox',
    domain: 'Storage (SAN / NAS)',
    brand: 'Infinidat',
    deviceName: 'Infinidat InfiniBox',
    modelsSeries: ['InfiniBox F2400 / F4400 / F6400', 'InfiniBox SSA II All-Flash'],
    osVersions: ['InfuzOS 8.x / 7.x'],
    collectionMethods: ['InfiniBox REST API (/api/rest/*)', 'InfiniShell CLI', 'InfiniMetrics / Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Infinidat InfiniBox REST API and InfiniShell public documentation.',
    summary: 'Petabyte-scale enterprise block and file array covering Storage Pools, Volumes, Host Ports, File Systems, and Snapshots.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-netapp-ontap-7mode',
    blueprintId: 'netapp-ontap-7mode',
    domain: 'Storage (SAN / NAS)',
    brand: 'NetApp',
    deviceName: 'NetApp ONTAP 7-Mode',
    modelsSeries: ['FAS3200 / FAS6200', 'V-Series Legacy 7-Mode'],
    osVersions: ['Data ONTAP 8.2.x (7-Mode)', 'Data ONTAP 8.1.x'],
    collectionMethods: ['SSH CLI (aggr / vol / lun / igroup / qtree / cifs / nfs)', 'ONTAPI XML (ZAPI)'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'NetApp 7-Mode Command Reference and migration assessment prerequisites.',
    summary: 'Legacy 7-Mode Data ONTAP controllers still inventoried for pre-migration to ONTAP Cluster-Mode / AFF.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-netapp-eseries',
    blueprintId: 'netapp-eseries',
    domain: 'Storage (SAN / NAS)',
    brand: 'NetApp',
    deviceName: 'NetApp E-Series / SANtricity',
    modelsSeries: ['E2800 / E5700', 'EF300 / EF600 NVMe All-Flash'],
    osVersions: ['SANtricity OS 11.80 / 11.70'],
    collectionMethods: ['SANtricity REST API (/devmgr/v2)', 'SMcli Command Line', 'SANtricity System Manager UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'NetApp SANtricity Web Services Proxy REST API documentation.',
    summary: 'Dedicated high-throughput FC/iSCSI/NVMe-oF SAN block arrays with Dynamic Disk Pools and Volume Groups.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-dell-emc-vnx',
    blueprintId: 'dell-emc-vnx',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell EMC',
    deviceName: 'Dell EMC VNX / VNX2 (Block & File)',
    modelsSeries: ['VNX5200 / VNX5400 / VNX5600 / VNX5800 / VNX7600 / VNX8000', 'VG2 / VG8 Unified Gateways'],
    osVersions: ['VNX OE Block 05.33', 'VNX File OE 8.1'],
    collectionMethods: ['NaviSecCLI (naviseccli getall / storagepool / lun)', 'Control Station SSH CLI (nas_fs / server_export)', 'Unisphere for VNX'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'Legacy EMC VNX NaviSecCLI and Control Station nas_* CLI Reference.',
    summary: 'Legacy unified SAN & NAS arrays tracked closely in storage refresh and migration assessments.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-dell-emc-vplex',
    blueprintId: 'dell-emc-vplex',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell EMC',
    deviceName: 'Dell EMC VPLEX',
    modelsSeries: ['VPLEX VS6 / VS2', 'VPLEX Local & Metro Dual-Clusters'],
    osVersions: ['GeoSynchrony 6.2 / 6.1'],
    collectionMethods: ['VPLEX REST API v1/v2 (:443 /vplex)', 'VPLEXcli over SSH', 'VPLEX Management Console'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell VPLEX GeoSynchrony REST API and VPLEXcli Command Reference.',
    summary: 'Active-active storage virtualization directors mapping Virtual Volumes, Storage Views, Front/Back-End Ports, and Array Claims.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-dell-emc-xtremio',
    blueprintId: 'dell-emc-xtremio',
    domain: 'Storage (SAN / NAS)',
    brand: 'Dell EMC',
    deviceName: 'Dell EMC XtremIO',
    modelsSeries: ['XtremIO X2 (X2-S / X2-R / X2-T)', 'XtremIO X1 (Legacy X-Brick)'],
    osVersions: ['XIOS 6.3 / 6.2', 'XIOS 4.0'],
    collectionMethods: ['XtremIO REST API (/api/json/v2 & v3)', 'XMCLI over SSH', 'XtremIO Management Server UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell XtremIO REST API and XMCLI User Guide.',
    summary: 'Deduplicated all-flash X-Brick block SAN arrays collecting Cluster, Volumes, Initiator Groups, LUN Maps, and Snapshots.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-ibm-xiv',
    blueprintId: 'ibm-xiv',
    domain: 'Storage (SAN / NAS)',
    brand: 'IBM',
    deviceName: 'IBM XIV Storage System',
    modelsSeries: ['XIV Gen3 (2810 / 2812-214 / 314)'],
    osVersions: ['XIV Software 11.6 / 11.5'],
    collectionMethods: ['XCLI Utility (vol_list, pool_list, host_list, mapping_list)', 'XIV GUI Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'IBM Knowledge Center XIV Gen3 XCLI Reference Guide.',
    summary: 'Grid-architecture FC/iSCSI block array inventoried via read-only XCLI for workload migration to FlashSystem.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-hpe-eva-6000',
    blueprintId: 'hpe-eva-6000',
    domain: 'Storage (SAN / NAS)',
    brand: 'HPE',
    deviceName: 'HPE EVA 6000',
    modelsSeries: ['StorageWorks EVA 6000 / 6400 / 8000'],
    osVersions: ['XCS 6200 / 6110 (Legacy/Synthetic)'],
    collectionMethods: ['SSSU CLI (ls vdisk / ls disk_group / ls host)', 'Command View EVA Export'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'Legacy HP StorageWorks Command View EVA / SSSU CLI specification (synthetic offline baseline).',
    summary: 'EOSL Enterprise Virtual Array model retained strictly as a legacy/synthetic pre-migration reference baseline.',
    workSupported: 'synthetic',
  },

  // ===========================================================================
  // 2. Object & Cloud Storage — 5 devices
  // ===========================================================================
  {
    catalogId: 'cat-dell-ecs-objectscale',
    blueprintId: 'dell-ecs-objectscale',
    matchBlueprintIds: ['dell-ecs', 'dell-objectscale'],
    domain: 'Object & Cloud Storage',
    brand: 'Dell Technologies',
    deviceName: 'Dell ECS / ObjectScale',
    modelsSeries: ['ECS EX500 / EXF900 / EX5000', 'ObjectScale Software-Defined Appliance', 'ObjectScale XF960'],
    osVersions: ['ECS 3.8.x LTS', 'ObjectScale 1.4 / 1.3'],
    collectionMethods: ['ECS Management REST API (:4443 /object/*)', 'S3 Compatible API & Bucket Inventory', 'ECS / ObjectScale Portal'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal ECS & ObjectScale Management REST API reference.',
    summary: 'Enterprise geo-distributed S3 object storage covering VDCs, replication groups, namespaces, and buckets.',
  },
  {
    catalogId: 'cat-netapp-storagegrid',
    blueprintId: 'netapp-storagegrid',
    domain: 'Object & Cloud Storage',
    brand: 'NetApp',
    deviceName: 'NetApp StorageGRID',
    modelsSeries: ['SG6160 / SG6060', 'SGF6112 All-Flash', 'SG110 / SG1100 Services Appliance'],
    osVersions: ['StorageGRID 12.1', 'StorageGRID 11.9', 'StorageGRID 11.8'],
    collectionMethods: ['Grid Management REST API (/api/v4 & /api/v3)', 'Tenant Management API (S3 Buckets / ILM)', 'Grid Manager Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'NetApp StorageGRID 12.1 Grid & Tenant Management Swagger API docs.',
    summary: 'Software-defined S3 object platform capturing storage nodes, ILM rules, tenants, buckets, and erasure coding.',
  },
  {
    catalogId: 'cat-pure-flashblade',
    blueprintId: 'pure-flashblade',
    domain: 'Object & Cloud Storage',
    brand: 'Pure Storage',
    deviceName: 'Pure Storage FlashBlade (//S & //E)',
    modelsSeries: ['FlashBlade//S200 / //S500', 'FlashBlade//E Capacity', 'FlashBlade Gen 1'],
    osVersions: ['Purity//FB 4.5 / 4.4', 'Purity//FB 4.3 LTS', 'Purity//FB 3.3'],
    collectionMethods: ['Purity//FB REST API 2.x (/api/2.*)', 'SSH CLI (purebucket / purefs / pureblade)', 'Purity//FB GUI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Pure Storage Purity//FB REST 2.x OpenAPI spec and CLI Reference.',
    summary: 'Unified fast file and object (UFFO) scale-out array tracking S3 buckets, NFS/SMB file systems, and blades.',
  },
  {
    catalogId: 'cat-minio-aistor',
    blueprintId: 'minio-aistor',
    domain: 'Object & Cloud Storage',
    brand: 'MinIO',
    deviceName: 'MinIO Enterprise / AIStor',
    modelsSeries: ['MinIO AIStor Enterprise', 'MinIO Distributed Erasure Cluster', 'MinIO SUBNET Managed'],
    osVersions: ['AIStor 2026.x / RELEASE.2025+', 'MinIO Community / Enterprise'],
    collectionMethods: ['mc admin CLI (mc admin info --json / bucket ls)', 'MinIO Admin REST API & Prometheus Metrics', 'MinIO Console UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'MinIO official mc admin CLI reference and Prometheus metrics schema.',
    summary: 'High-performance S3-compatible object storage collecting erasure pools, buckets, ILM tiers, and site replication.',
  },
  {
    catalogId: 'cat-wasabi-backblaze-b2',
    blueprintId: 'wasabi-backblaze-b2',
    domain: 'Object & Cloud Storage',
    brand: 'Wasabi / Backblaze',
    deviceName: 'Wasabi / Backblaze B2 Cloud Object',
    modelsSeries: ['Wasabi Hot Cloud Storage (S3)', 'Backblaze B2 Cloud Storage (S3 / Native API)'],
    osVersions: ['S3 Compatible API v4', 'Backblaze B2 Native API v3'],
    collectionMethods: ['AWS CLI / rclone S3 Read-Only List (list-buckets / stats)', 'Wasabi / Backblaze Billing & Usage API', 'Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Wasabi S3/WACM API docs and Backblaze B2 Native & S3 API reference.',
    summary: 'Immutable cloud S3 object targets used for backup offloads, bucket lock compliance, and capacity sizing.',
  },

  // ===========================================================================
  // 3. Hyperconverged (HCI) — 6 devices
  // ===========================================================================
  {
    catalogId: 'cat-nutanix-aos',
    blueprintId: 'nutanix-aos-prism',
    domain: 'Hyperconverged (HCI)',
    brand: 'Nutanix',
    deviceName: 'Nutanix AOS & Prism Central',
    modelsSeries: ['NX-1000 / NX-3000 / NX-8000', 'Dell XC / HPE DX', 'Nutanix Cloud Clusters (NC2)'],
    osVersions: ['AOS 7.0 / 6.10 LTS', 'Prism Central pc.2024.x+', 'AOS 6.5 LTS'],
    collectionMethods: ['Prism v4 / v3 REST API (:9440 /api/nutanix/v3)', 'ncli / acli (CVM SSH)', 'Prism Element / Central UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Nutanix Developers Portal v4/v3 API Explorer and ncli Command Reference.',
    summary: 'Leading HCI platform capturing clusters, AHV/ESXi VMs, storage containers, and protection domains.',
  },
  {
    catalogId: 'cat-vmware-vsan',
    blueprintId: 'vmware-vsan',
    domain: 'Hyperconverged (HCI)',
    brand: 'Broadcom (VMware)',
    deviceName: 'VMware vSAN (ESA & OSA)',
    modelsSeries: ['vSAN Express Storage Architecture (ESA)', 'vSAN Original Storage Architecture (OSA)', 'vSAN Stretched Cluster'],
    osVersions: ['vSphere / vSAN 9.0', 'vSphere / vSAN 8.0 U3', 'vSphere / vSAN 7.0 U3'],
    collectionMethods: ['vSAN Management API (pyVmomi / PowerCLI Get-Vsan*)', 'esxcli vsan / RVC', 'vSphere Client UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Broadcom VMware vSAN Management SDK and PowerCLI vSAN cmdlets.',
    summary: 'ESXi-integrated software-defined HCI storage tracking ESA/OSA disk groups, storage policies, and health.',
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
    docSourceSummary: 'Dell Developer Portal VxRail Manager API 8.0 / 7.0 specification.',
    summary: 'Turnkey VMware vSAN HCI appliances with lifecycle bundles, chassis topology, and cluster health.',
  },
  {
    catalogId: 'cat-hpe-simplivity',
    blueprintId: 'hpe-simplivity',
    domain: 'Hyperconverged (HCI)',
    brand: 'HPE',
    deviceName: 'HPE SimpliVity (OmniStack)',
    modelsSeries: ['SimpliVity 380 Gen11 / Gen10', 'SimpliVity 325 / 2600', 'SimpliVity Storage Node'],
    osVersions: ['OmniStack 5.1 / 5.0', 'OmniStack 4.2.x', 'OmniStack 4.1.x'],
    collectionMethods: ['SimpliVity REST API (/api/virtual_machines)', 'svt-* CLI on OVC', 'vCenter SimpliVity Plugin'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE SimpliVity REST API Developer Guide and svt CLI Reference.',
    summary: 'Edge and mid-market HCI featuring inline deduplication, compression, and integrated VM backup policies.',
  },
  {
    catalogId: 'cat-scale-hypercore',
    blueprintId: 'scale-hypercore',
    domain: 'Hyperconverged (HCI)',
    brand: 'Scale Computing',
    deviceName: 'Scale Computing HyperCore',
    modelsSeries: ['HC1250 / HC3250 / HC5250', 'HE150 / HE500 Edge', 'SC//Fleet Manager'],
    osVersions: ['HyperCore 9.4 / 9.3', 'HyperCore 9.2'],
    collectionMethods: ['HyperCore REST API (/rest/v1/*)', 'HyperCore Web UI Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Scale Computing HyperCore REST API interactive Swagger documentation.',
    summary: 'Mid-market and multi-site edge HCI without external hypervisor licensing or VSA overhead.',
  },
  {
    catalogId: 'cat-azure-local',
    blueprintId: 'azure-local',
    domain: 'Hyperconverged (HCI)',
    brand: 'Microsoft',
    deviceName: 'Microsoft Azure Local (Stack HCI)',
    modelsSeries: ['Azure Local Integrated Systems', 'Validated S2D Nodes (Dell AX / HPE DL)', 'Windows Server Storage Spaces Direct'],
    osVersions: ['Azure Local OS 24H2 / 23H2', 'Windows Server 2025 / 2022 Datacenter'],
    collectionMethods: ['PowerShell (Get-Cluster, Get-StoragePool, Get-VirtualDisk)', 'Windows Admin Center / AzStackHci Module', 'Azure Resource Graph'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Azure Local PowerShell and FailoverClusters documentation.',
    summary: 'Hyper-V and Storage Spaces Direct HCI clusters connected to Azure Arc management.',
  },

  // ===========================================================================
  // 4. Backup & Data Protection — 12 devices (1 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-dell-networker',
    blueprintId: 'dell-networker',
    domain: 'Backup & Data Protection',
    brand: 'Dell Technologies',
    deviceName: 'Dell NetWorker',
    modelsSeries: ['NetWorker Virtual Edition (NVE)', 'NetWorker Physical Server', 'vProxy VBA + DD Boost'],
    osVersions: ['NetWorker 19.10–19.11+', 'NetWorker 19.7–19.9', 'NetWorker 9.2 / 18.x'],
    collectionMethods: ['NetWorker REST API (:9090/nwrestapi/v3)', 'SSH CLI (mminfo / nsradmin)', 'NMC / NWUI Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal NetWorker REST API and Command Reference.',
    summary: 'Enterprise backup catalog covering policies, workflows, clients, savesets, and Data Domain devices.',
  },
  {
    catalogId: 'cat-veeam-vbr',
    blueprintId: 'veeam-vbr',
    domain: 'Backup & Data Protection',
    brand: 'Veeam Software',
    deviceName: 'Veeam Backup & Replication',
    modelsSeries: ['Veeam Software Appliance (VSA — Hardened Linux, v13+)', 'Windows VBR Server', 'Veeam Data Platform'],
    osVersions: ['VBR 13.1 – 13.2+', 'VBR 13.0.x', 'VBR 12.3.x'],
    collectionMethods: ['VBR REST API (HTTPS TCP 9419)', 'PowerShell Module (Veeam.Backup.PowerShell)', 'VBR Console / Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Veeam Help Center REST API 1.3-rev2 & 1.2-rev1, KB2053, and PowerShell Reference.',
    summary: 'Widely deployed enterprise and mid-market backup server covering jobs, repositories, proxies, and restore points.',
  },
  {
    catalogId: 'cat-dell-powerprotect-dd',
    blueprintId: 'dell-data-domain',
    domain: 'Backup & Data Protection',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerProtect Data Domain',
    modelsSeries: ['DDPE: DD9910 / DD9900 / DD9410 / DD6900 / DD6400 / DD3300', 'DDVE (Virtual Edition)'],
    osVersions: ['DDOS 8.3.0.15-1161254', 'DDOS 8.6 LTS2026', 'DDOS 7.13 LTS2024'],
    collectionMethods: ['Data Domain REST API (:3009 /rest/v1.0 & v2.0)', 'DD SSH CLI (mtree / filesys / ddboost)', 'DD System Manager UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal PowerProtect DD REST API and DDOS CLI Guide.',
    summary: 'Purpose-built deduplication appliances capturing MTrees, DD Boost storage units, Cloud Tier, and replication.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-dell-ppdm',
    blueprintId: 'dell-ppdm',
    domain: 'Backup & Data Protection',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerProtect Data Manager (PPDM)',
    modelsSeries: ['PPDM Virtual Appliance', 'DM5500 Integrated Appliance'],
    osVersions: ['PPDM 19.19 / 19.18', 'PPDM 19.16 / 19.17'],
    collectionMethods: ['PPDM REST API (:8443 /api/v2 & /api/v3)', 'PPDM Web UI Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal PowerProtect Data Manager REST API reference.',
    summary: 'Modern software-defined protection platform managing VMware, Kubernetes, SQL/Oracle, and NAS protection policies.',
  },
  {
    catalogId: 'cat-dell-avamar',
    blueprintId: 'dell-avamar',
    domain: 'Backup & Data Protection',
    brand: 'Dell Technologies',
    deviceName: 'Dell Avamar',
    modelsSeries: ['Avamar Virtual Edition (AVE)', 'Avamar Data Store (ADS) Gen4T', 'Avamar + Data Domain'],
    osVersions: ['Avamar 19.12 / 19.10', 'Avamar 19.7–19.9'],
    collectionMethods: ['Avamar REST API (:8543 /api/v1)', 'SSH CLI (mccli / status.dpn / capacity.sh)', 'AUI Web Interface'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell Developer Portal Avamar REST API and mccli Command Reference.',
    summary: 'Source-side deduplication backup servers tracking domains, clients, datasets, retention policies, and GSAN capacity.',
  },
  {
    catalogId: 'cat-rubrik-cdm',
    blueprintId: 'rubrik-cdm',
    domain: 'Backup & Data Protection',
    brand: 'Rubrik',
    deviceName: 'Rubrik Security Cloud / CDM',
    modelsSeries: ['Rubrik r6400 / r7400 Brik', 'Rubrik Cloud Cluster', 'Edge Virtual Appliance'],
    osVersions: ['CDM 9.3 / 9.2', 'Rubrik Security Cloud (RSC) GraphQL'],
    collectionMethods: ['Rubrik CDM REST API (/api/v1 & v2)', 'RSC GraphQL API (/api/graphql)', 'Rubrik Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Rubrik API Playground and RSC GraphQL Schema documentation.',
    summary: 'Zero-trust immutable backup clusters tracking SLA Domains, protected workloads, archival, and replication.',
  },
  {
    catalogId: 'cat-cohesity-dataprotect',
    blueprintId: 'cohesity-dataprotect',
    domain: 'Backup & Data Protection',
    brand: 'Cohesity',
    deviceName: 'Cohesity DataProtect',
    modelsSeries: ['Cohesity C5000 / C6000', 'Cohesity Cloud Edition', 'OEM Validated Nodes'],
    osVersions: ['Cohesity DataPlatform 7.2 / 7.1.x', 'Cohesity Helios SaaS API'],
    collectionMethods: ['Cohesity REST API v2 (/v2/data-protect)', 'iris_cli over SSH', 'Helios / Cluster UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cohesity Developer Portal OpenAPI v2 specifications.',
    summary: 'Scale-out secondary storage and protection platform tracking protection groups, storage domains, and views.',
  },
  {
    catalogId: 'cat-commvault',
    blueprintId: 'commvault-commcell',
    domain: 'Backup & Data Protection',
    brand: 'Commvault',
    deviceName: 'Commvault Cloud / CommCell',
    modelsSeries: ['CommServe + MediaAgent', 'HyperScale X Appliance', 'Commvault Cloud SaaS'],
    osVersions: ['Platform Release 2025 / 2024E', 'Feature Release 11.36 / 11.32 LTS'],
    collectionMethods: ['Commvault REST API (/commandcenter/api)', 'qlist / CVPowershellSDK', 'Command Center UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Commvault API Documentation (api.commvault.com) and Command Center REST.',
    summary: 'Multi-workload CommCell inventory spanning clients, plans, storage pools, MediaAgents, and SLA reports.',
  },
  {
    catalogId: 'cat-veritas-netbackup',
    blueprintId: 'veritas-netbackup',
    domain: 'Backup & Data Protection',
    brand: 'Cohesity (Veritas)',
    deviceName: 'Veritas NetBackup',
    modelsSeries: ['NetBackup Flex / Flex Scale Appliances', 'NetBackup 5250 / 5350', 'Primary & Media Servers'],
    osVersions: ['NetBackup 10.5 / 10.4', 'NetBackup 10.2–10.3', 'NetBackup 9.1'],
    collectionMethods: ['NetBackup REST API (/netbackup/config & jobs)', 'Admin CLI (bppllist / nbdevquery / bpimagelist)', 'NetBackup Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Veritas SORT and NetBackup REST API Swagger documentation.',
    summary: 'Enterprise backup topology covering policies, SLP lifecycles, MSDP pools, tape libraries, and jobs.',
  },
  {
    catalogId: 'cat-arctera-backup-exec',
    blueprintId: 'arctera-backup-exec',
    domain: 'Backup & Data Protection',
    brand: 'Arctera (Veritas)',
    deviceName: 'Veritas / Arctera Backup Exec',
    modelsSeries: ['Backup Exec Media Server (Windows)', 'Central Admin Server (CASO)', 'Deduplication & Tape Storage'],
    osVersions: ['Backup Exec 23 / 22.2', 'Backup Exec 21.x'],
    collectionMethods: ['BEMCLI PowerShell Module (Get-BEJob / Get-BEStorage)', 'Backup Exec Console Reports'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Arctera Backup Exec BEMCLI PowerShell Command Reference.',
    summary: 'Mid-market Windows backup servers tracking agents, job definitions, disk/tape targets, and retention schedules.',
  },
  {
    catalogId: 'cat-synology-active-backup',
    blueprintId: 'synology-active-backup',
    domain: 'Backup & Data Protection',
    brand: 'Synology',
    deviceName: 'Synology Active Backup / ActiveProtect',
    modelsSeries: ['ActiveProtect DP7400 / DP340', 'DSM Active Backup Suite on RackStation'],
    osVersions: ['APM 1.x / DSM 7.4 ABB', 'DSM 7.2 ABB 2.7'],
    collectionMethods: ['Synology WebAPI (/webapi/entry.cgi)', 'ActiveProtect / ABB Console Export'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'Public administration docs; internal ABB CGI endpoints are partially documented.',
    summary: 'License-free entry and mid-market backup appliance protecting VMware, Hyper-V, Windows, Linux, and M365.',
  },
  {
    catalogId: 'cat-acronis-cyber-protect',
    blueprintId: 'acronis-cyber-protect',
    domain: 'Backup & Data Protection',
    brand: 'Acronis',
    deviceName: 'Acronis Cyber Protect',
    modelsSeries: ['Cyber Protect 16 On-Premises', 'Cyber Protect Cloud Console', 'Backup Gateway Appliance'],
    osVersions: ['Cyber Protect 16', 'Cyber Platform API v2'],
    collectionMethods: ['Acronis Platform REST API (/api/2 & /api/vault_manager)', 'acrocmd CLI', 'Web Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Acronis Developer Portal Cyber Platform API v2 Swagger.',
    summary: 'Managed-service and mid-market platform for image backups, vaults, and cyber protection plans.',
  },
  {
    catalogId: 'cat-opentext-data-protector',
    blueprintId: 'opentext-data-protector',
    domain: 'Backup & Data Protection',
    brand: 'OpenText (HPE)',
    deviceName: 'OpenText (HPE) Data Protector',
    modelsSeries: ['Cell Manager + Media Agents', 'StoreOnce / Dedupe Store Targets'],
    osVersions: ['Data Protector 24.x / 23.x', 'Data Protector 11.x'],
    collectionMethods: ['Data Protector REST API (:7116)', 'OmniCLI (omnidb / omnimm / omnirpt / omnicellinfo)', 'DP GUI Export'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'OpenText Data Protector CLI Reference (omni*) and Cell Manager REST API.',
    summary: 'Enterprise backup Cell Manager inventorying clients, backup specifications, media pools, libraries, and sessions.',
    workSupported: 'actual',
  },

  // ===========================================================================
  // 5. Network & SAN Switches — 13 devices (1 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-brocade-san-switch',
    blueprintId: 'brocade-san-switch',
    domain: 'Network & SAN Switches',
    brand: 'Broadcom / Brocade',
    deviceName: 'Brocade Fibre Channel SAN Switches',
    modelsSeries: ['Brocade Gen 8 / Gen 7 (G720 / G730)', 'Brocade X7-4 / X7-8 Directors', 'Dell Connectrix DS-6620B / DS-7720B'],
    osVersions: ['Fabric OS 10.0.x', 'Fabric OS 9.2.x', 'Fabric OS 8.2.x LTS'],
    collectionMethods: ['FOS RESTCONF API (/rest/running)', 'SSH CLI (switchshow / zoneshow / porterrshow)', 'Web Tools / SANnav UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Broadcom Brocade Fabric OS REST API Reference and FOS Command Reference.',
    summary: 'FC SAN fabrics including active/defined zonesets, aliases, WWN logins, ISL trunks, and SFP optics.',
  },
  {
    catalogId: 'cat-cisco-mds',
    blueprintId: 'cisco-mds-9000',
    domain: 'Network & SAN Switches',
    brand: 'Cisco',
    deviceName: 'Cisco MDS 9000 SAN Switches',
    modelsSeries: ['MDS 9148T / 9132T / 9396T', 'MDS 9124V / 9148V 64G', 'MDS 9706 / 9710 / 9718 Directors'],
    osVersions: ['NX-OS 9.4(x)', 'NX-OS 9.3(x) / 9.2(x)', 'NX-OS 8.4(x)'],
    collectionMethods: ['NX-API REST / JSON-RPC (/ins)', 'SSH CLI (show vsan / show zoneset / show flogi)', 'NDFC Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco MDS 9000 NX-API Programmability and CLI Configuration Guides.',
    summary: 'Enterprise FC SAN fabrics capturing VSANs, fcalias, zonesets, FLOGI/FCNS databases, and port-channels.',
  },
  {
    catalogId: 'cat-cisco-nexus-9000',
    blueprintId: 'cisco-nexus-9000',
    domain: 'Network & SAN Switches',
    brand: 'Cisco',
    deviceName: 'Cisco Nexus 9000 Series (NX-OS)',
    modelsSeries: ['Nexus 9300-FX3 / GX2 / 9500 / 9800', 'Nexus 3000 (Legacy)'],
    osVersions: ['NX-OS 10.6(x)M', 'NX-OS 10.5(x)M / 10.4(x)', 'NX-OS 9.3(x)'],
    collectionMethods: ['NX-API CLI (HTTPS 443 /ins)', 'SSH CLI (show * | json)', 'NDFC Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco Nexus 9000 Series NX-OS Programmability Guide (NX-API JSON-RPC).',
    summary: 'Data center leaf/spine Ethernet switches covering interfaces, DOM optics, VLANs, vPC, LLDP/CDP, multi-VRF L3, and hardware FRUs.',
  },
  {
    catalogId: 'cat-cisco-catalyst-nexus',
    blueprintId: 'cisco-catalyst-9000-iosxe',
    domain: 'Network & SAN Switches',
    brand: 'Cisco',
    deviceName: 'Cisco Catalyst Switches (IOS-XE)',
    modelsSeries: ['Catalyst 9200 / 9300 / 9400 / 9500 / 9600', 'Catalyst 3850 (Legacy)'],
    osVersions: ['IOS-XE 17.15', 'IOS-XE 17.12 LTS', 'IOS-XE 17.9 / 17.6'],
    collectionMethods: ['RESTCONF (/restconf/data)', 'SSH CLI (show vlan / show cdp / show lldp / show ip route)', 'Catalyst Center'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco DevNet IOS-XE YANG/RESTCONF documentation.',
    summary: 'Campus, core, and leaf-spine Ethernet switching inventory, VLANs, SVIs, BGP/OSPF, and CDP/LLDP.',
  },
  {
    catalogId: 'cat-arista-eos',
    blueprintId: 'arista-7000-eos',
    workSupported: 'actual',
    domain: 'Network & SAN Switches',
    brand: 'Arista Networks',
    deviceName: 'Arista EOS Switches',
    modelsSeries: ['7050X / 7060X / 7280R3', '7500R3 / 7800R3 Modular', '720XP / 722XP Campus & vEOS'],
    osVersions: ['EOS 4.33 / 4.34', 'EOS 4.32 M-Release', 'EOS 4.31 / 4.29'],
    collectionMethods: ['Arista eAPI JSON-RPC (/command-api)', 'SSH CLI (| json)', 'Arista CloudVision Portal'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Arista EOS eAPI Command API and Software Lifecycle documentation.',
    summary: 'Data center leaf-spine & campus switching collecting eAPI Sysdb JSON for MLAG, VLANs, EVPN-VXLAN, DOM, and VRFs.',
  },
  {
    catalogId: 'cat-hpe-aruba-cx',
    blueprintId: 'hpe-aruba-cx-aoscx',
    workSupported: 'actual',
    domain: 'Network & SAN Switches',
    brand: 'HPE Aruba',
    deviceName: 'HPE Aruba CX Switches',
    modelsSeries: ['CX 8325 / 8360 / 9300 / 10000 (VSX)', 'CX 6300 / 6400 (VSF)', 'CX 6200 / 6100 / 6000'],
    osVersions: ['AOS-CX 10.15 / 10.14', 'AOS-CX 10.13 LSR', 'AOS-CX 10.10 / 10.08'],
    collectionMethods: ['AOS-CX REST API (/rest/v10.09 · ?depth=2)', 'SSH CLI (no page)', 'HPE Aruba Central'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Aruba Developer Hub AOS-CX REST API v10.09+ Guide & CLI Reference.',
    summary: 'Enterprise campus & core switching featuring OVSDB REST API, VSX/VSF HA, PoE telemetry, and clean BOM SKU capture.',
  },
  {
    catalogId: 'cat-dell-powerswitch',
    blueprintId: 'dell-powerswitch',
    domain: 'Network & SAN Switches',
    brand: 'Dell Technologies',
    deviceName: 'Dell PowerSwitch (OS10 / SONiC)',
    modelsSeries: ['PowerSwitch S5200F-ON / S5448F-ON', 'PowerSwitch Z9432F-ON / Z9664F-ON', 'PowerSwitch N3200-ON'],
    osVersions: ['SmartFabric OS10 10.5.6 / 10.6', 'Enterprise SONiC 4.4 / 4.2'],
    collectionMethods: ['OS10 RESTCONF (/restconf/data)', 'SONiC gNMI / REST & SSH CLI (show vlt / show vlan)', 'SmartFabric Manager'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Dell SmartFabric OS10 RESTCONF YANG Guide and Enterprise SONiC CLI Reference.',
    summary: 'Open-networking storage and leaf-spine switches capturing VLT/MC-LAG peers, RoCEv2/iSCSI QoS, and VLANs.',
  },
  {
    catalogId: 'cat-juniper-junos',
    blueprintId: 'juniper-junos',
    domain: 'Network & SAN Switches',
    brand: 'Juniper (HPE)',
    deviceName: 'Juniper EX / QFX / SRX',
    modelsSeries: ['EX3400 / EX4100 / EX4400', 'QFX5120 / QFX5130', 'SRX340 / SRX1500 / SRX4120'],
    osVersions: ['Junos OS 24.2 / 23.4R2', 'Junos OS 21.4R3 LTS', 'Junos Evolved'],
    collectionMethods: ['NETCONF / PyEZ & Junos REST API', 'SSH CLI (| display json / xml)', 'Mist / Space Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Juniper TechLibrary NETCONF, PyEZ, and REST API documentation.',
    summary: 'Structured XML/JSON Junos outputs for Virtual Chassis, EVPN, firewall security zones, and BGP/OSPF.',
  },
  {
    catalogId: 'cat-fortinet-fortigate',
    blueprintId: 'fortinet-fortigate-fortios',
    domain: 'Network & SAN Switches',
    brand: 'Fortinet',
    deviceName: 'Fortinet FortiGate NGFW',
    modelsSeries: ['FortiGate 60F / 100F / 200F / 400F', 'FortiGate 600F / 1000F / 3000F', 'FortiGate-VM (KVM / VMware / Cloud)'],
    osVersions: ['FortiOS 7.6 / 7.4.x', 'FortiOS 7.2.x LTS', 'FortiOS 7.0.x'],
    collectionMethods: ['FortiOS REST API (/api/v2/cmdb & monitor)', 'SSH CLI (get system / show firewall)', 'FortiOS Web GUI'],
    docReadiness: 'partial-docs',
    docSourceSummary: 'Fortinet Docs public CLI guides; REST API Swagger verified across FortiOS 7.4/7.2/7.0.',
    workSupported: 'actual',
    summary: 'Enterprise and mid-market NGFW covering firewall policies, IPsec/SSL VPNs, SD-WAN, VIPs, NAT, BGP, and HA cluster health.',
  },
  {
    catalogId: 'cat-palo-alto-panos',
    blueprintId: 'palo-alto-panos',
    workSupported: 'actual',
    domain: 'Network & SAN Switches',
    brand: 'Palo Alto Networks',
    deviceName: 'Palo Alto Networks PAN-OS',
    modelsSeries: ['PA-400 / PA-1400 / PA-3400', 'PA-5400 / PA-7500', 'VM-Series & Panorama Managed'],
    osVersions: ['PAN-OS 11.2 / 11.1', 'PAN-OS 10.2 Extended LTS', 'PAN-OS 10.1'],
    collectionMethods: ['PAN-OS XML API (/api/?type=op) + REST API (/restapi/v{VER}/)', 'SSH CLI (set cli pager off)', 'PAN-OS WebUI / Panorama'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Palo Alto PAN-OS XML & REST API Reference and EOL Summary.',
    summary: 'Hybrid operational + config firewall inventory covering Security/NAT policies (including Panorama Pre/Post rules), HA, VPNs, and licenses.',
  },
  {
    catalogId: 'cat-cisco-secure-firewall',
    blueprintId: 'cisco-secure-firewall',
    domain: 'Network & SAN Switches',
    brand: 'Cisco',
    deviceName: 'Cisco Secure Firewall (FTD / FMC)',
    modelsSeries: ['Secure Firewall 1200 / 3100 / 4200 Series', 'Firepower 1010 / 2100', 'Firewall Management Center (FMC)'],
    osVersions: ['FTD / FMC 7.6 / 7.4', 'FTD / FMC 7.2 LTS'],
    collectionMethods: ['FMC REST API (/api/fmc_config/v1)', 'FDM Local REST API (/api/fdm/latest)', 'FTD SSH CLI (show access-control-config)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco DevNet Secure Firewall Management Center (FMC) REST API Explorer.',
    summary: 'Next-generation firewalls managing access control policies, NAT rules, site-to-site VPNs, and HA pairs.',
  },
  {
    catalogId: 'cat-sonicwall-sonicos',
    blueprintId: 'sonicwall-sonicos',
    domain: 'Network & SAN Switches',
    brand: 'SonicWall',
    deviceName: 'SonicWall Firewalls',
    modelsSeries: ['TZ270 / TZ470 / TZ670', 'NSa 2700 / 3700 / 4700', 'NSsp 10700'],
    osVersions: ['SonicOS 7.1.x', 'SonicOS 7.0.1', 'SonicOS 6.5.4'],
    collectionMethods: ['SonicOS API (/api/sonicos Digest/CHAP)', 'SSH CLI (show access-rules / nat-policies)', 'NSM / Appliance Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'SonicWall SonicOS 7.x Swagger API Portal (sonicos-api.sonicwall.com).',
    summary: 'Entry and mid-market firewalls capturing access rules, NAT policies, zones, DHCP scopes, and VPNs.',
  },
  {
    catalogId: 'cat-sophos-firewall',
    blueprintId: 'sophos-firewall',
    domain: 'Network & SAN Switches',
    brand: 'Sophos',
    deviceName: 'Sophos Firewall',
    modelsSeries: ['XGS Series (XGS 87–6500)', 'XG Series Hardware & Virtual'],
    osVersions: ['SFOS 21.x / 20.x', 'SFOS 19.5'],
    collectionMethods: ['SFOS XML API (:4444 /webconsole/APIController)', 'SSH CLI / Sophos Central Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Sophos Firewall SFOS XML API Reference and Diagnostics CLI guide.',
    summary: 'Next-generation firewalls tracking firewall rules, zones, interfaces, IPSec/RED VPNs, and HA status.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-cisco-meraki',
    blueprintId: 'cisco-meraki',
    domain: 'Network & SAN Switches',
    brand: 'Cisco Meraki',
    deviceName: 'Cisco Meraki Cloud Stack',
    modelsSeries: ['MX68 / MX85 / MX250 / MX450', 'MS130 / MS225 / MS390', 'MR46 / MR57 Wi-Fi'],
    osVersions: ['Meraki Dashboard API v1 (SaaS)', 'MX 18.x / MS 15.x Firmware'],
    collectionMethods: ['Meraki Dashboard REST API v1 (api.meraki.com)', 'Meraki Dashboard UI Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco Meraki Developer Hub OpenAPI v1 specification.',
    summary: 'Cloud-managed branch networking collecting org networks, MX L3/VPN rules, and MS switch port topologies.',
  },
  {
    catalogId: 'cat-f5-bigip',
    blueprintId: 'f5-bigip-tmos',
    domain: 'Network & SAN Switches',
    brand: 'F5',
    deviceName: 'F5 BIG-IP (LTM / DNS / ASM)',
    modelsSeries: ['BIG-IP rSeries (r2600 / r4600 / r5600 / r10600)', 'BIG-IP Virtual Edition (VE)', 'iSeries i2600–i10800'],
    osVersions: ['TMOS 17.1.x LTS', 'TMOS 16.1.x', 'TMOS 15.1.x'],
    collectionMethods: ['iControl REST API (/mgmt/tm/*)', 'TMSH CLI (list ltm virtual / pool / rule)', 'BIG-IP Configuration Utility UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'F5 CloudDocs iControl REST API and TMSH Reference.',
    workSupported: 'actual',
    summary: 'Application delivery controllers tracking Virtual Servers, Pools, Nodes, iRules, GTM/DNS Wide IPs, and SSL certificates.',
  },

  // ===========================================================================
  // 6. Compute / OS & Bare-Metal — 6 devices (3 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-windows-server',
    blueprintId: 'windows-server',
    domain: 'Compute / OS & Bare-Metal',
    brand: 'Microsoft',
    deviceName: 'Microsoft Windows Server',
    modelsSeries: ['Bare-Metal Server', 'VM Guest', 'Failover Cluster Node (WSFC)'],
    osVersions: ['Windows Server 2025', 'Windows Server 2022', 'Windows Server 2019 / 2016'],
    collectionMethods: ['PowerShell & CIM (Local / WinRM)', 'Native OS CLI', 'WAC / Server Manager Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn PowerShell Storage, NetAdapter, and FailoverClusters docs.',
    summary: 'Host OS inventory covering FC/iSCSI MPIO paths, Disk/Volume layout, NIC teaming, roles, and WSFC nodes.',
  },
  {
    catalogId: 'cat-enterprise-linux',
    blueprintId: 'enterprise-linux',
    domain: 'Compute / OS & Bare-Metal',
    brand: 'Enterprise Linux',
    deviceName: 'Enterprise Linux (RHEL / Ubuntu / SLES)',
    modelsSeries: ['RHEL / Rocky / AlmaLinux', 'Ubuntu Server LTS', 'SUSE Linux Enterprise Server (SLES)'],
    osVersions: ['RHEL 7–10', 'Ubuntu 20.04–26.04 LTS', 'SLES 15–16'],
    collectionMethods: ['Native Bash CLI (multipath / lsblk / lvs)', 'sos report / supportconfig', 'Cockpit / YaST Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Red Hat, Ubuntu, SUSE, and util-linux/LVM2 JSON output specifications.',
    summary: 'Linux SAN/NAS host profiling: DM-Multipath WWNs, LVM2 PVs/VGs/LVs, fstab/NFS mounts, and PCI HBAs.',
  },
  {
    catalogId: 'cat-server-bmc-redfish',
    blueprintId: 'server-bmc-redfish',
    domain: 'Compute / OS & Bare-Metal',
    brand: 'Multi-Vendor BMC',
    deviceName: 'Multi-Vendor BMC (DMTF Redfish)',
    modelsSeries: ['Dell PowerEdge iDRAC 9 / 10', 'HPE ProLiant iLO 5 / 6', 'Lenovo ThinkSystem XCC / XCC2', 'OpenBMC / Cisco CIMC'],
    osVersions: ['Redfish 2023–2026.2', 'Redfish 2020–2022', 'Older iDRAC8 / iLO5'],
    collectionMethods: ['DMTF Redfish REST API (/redfish/v1)', 'Vendor BMC CLI (racadm / ilorest)', 'BMC Web Console'],
    docReadiness: 'open-docs',
    docSourceSummary: 'DMTF Redfish Resource Schema and Dell/HPE/Lenovo Redfish Extensions.',
    summary: 'Agentless bare-metal hardware inventory: service tags, CPUs, DIMMs, RAID controllers, and NIC MACs.',
  },
  {
    catalogId: 'cat-ibm-aix',
    blueprintId: 'ibm-aix-powervm',
    domain: 'Compute / OS & Bare-Metal',
    brand: 'IBM',
    deviceName: 'IBM AIX & PowerVM',
    modelsSeries: ['IBM Power10 (S1014 / E1050 / E1080)', 'IBM Power9 (S922 / E980)', 'VIOS Dual-VIO'],
    osVersions: ['AIX 7.3 TL3 / TL2', 'AIX 7.2 TL5', 'VIOS 4.1 / 3.1'],
    collectionMethods: ['SSH CLI (lsvg, lspv, lspath, lsdev, fcstat)', 'HMC REST API (:12443 /rest/api/uom)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'IBM Documentation AIX 7.3 Commands and Power HMC REST API.',
    summary: 'IBM Power LPARs, VIOS NPIV/vSCSI mappings, LVM volume groups, and MPIO disk PVIDs.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-hpe-hpux',
    blueprintId: 'hpe-hpux',
    domain: 'Compute / OS & Bare-Metal',
    brand: 'HPE',
    deviceName: 'HPE HP-UX',
    modelsSeries: ['Integrity Superdome 2 / SD Flex', 'Integrity rx2800 / bl860c i4–i6'],
    osVersions: ['HP-UX 11i v3 (B.11.31)'],
    collectionMethods: ['SSH CLI (ioscan -fnNC disk, vgdisplay -v, lvdisplay, swlist, fcmsutil, machinfo)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE HP-UX 11i v3 System Administration & Agile Naming Model (ioscan / LVM) guides.',
    summary: 'Mission-critical Integrity PA-RISC / Itanium hosts tracking agile LUN paths, LVM volume groups, HBAs, and Serviceguard.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-oracle-solaris',
    blueprintId: 'oracle-solaris',
    domain: 'Compute / OS & Bare-Metal',
    brand: 'Oracle',
    deviceName: 'Oracle Solaris',
    modelsSeries: ['SPARC T8 / M8 / S7 Servers', 'x86 Solaris Zones & LDOMs'],
    osVersions: ['Oracle Solaris 11.4 / 11.3', 'Solaris 10'],
    collectionMethods: ['SSH CLI (mpathadm, luxadm, format, zpool, zfs, dladm, ipadm, zoneadm, ldm)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Oracle Solaris 11.4 Storage Administration, ZFS, and LDOMs documentation.',
    summary: 'Enterprise SPARC/x86 hosts covering MPxIO SAN paths, ZFS pools/datasets, Zones, LDOMs, and IPMP interfaces.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-cisco-ucs-intersight',
    blueprintId: 'cisco-ucs-intersight',
    domain: 'Compute / OS & Bare-Metal',
    brand: 'Cisco',
    deviceName: 'Cisco UCS & Intersight',
    modelsSeries: ['UCS 6454 / 6536 FI', 'UCS X-Series (X210c) & B200 M6', 'Intersight Managed Mode (IMM)'],
    osVersions: ['UCS Manager 4.3(x) / 4.2(x)', 'Cisco Intersight SaaS / Virtual Appliance'],
    collectionMethods: ['Intersight OpenAPI v1 (/api/v1)', 'UCSM XML API (/nuova) & PowerTool', 'UCSM SSH CLI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco DevNet Intersight REST OpenAPI and UCSM XML API docs.',
    summary: 'Blade and rack chassis server profiles, vHBA WWPNs, vNIC MAC pools, and upstream SAN/LAN uplinks.',
  },
  {
    catalogId: 'cat-hpe-oneview',
    blueprintId: 'hpe-oneview',
    domain: 'Compute / OS & Bare-Metal',
    brand: 'HPE',
    deviceName: 'HPE Synergy & OneView',
    modelsSeries: ['Synergy 12000 Frames', 'Synergy 480 Gen11 / Gen10 Compute', 'ProLiant Managed via OneView'],
    osVersions: ['HPE OneView 10.0 / 9.x', 'HPE OneView 8.x'],
    collectionMethods: ['OneView REST API (/rest/server-profiles)', 'OneView PowerShell Library', 'OneView Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'HPE OneView REST API Reference (hpe.com/info/oneview/docs).',
    summary: 'Composable infrastructure server profiles, Virtual Connect interconnects, and SAN uplinks.',
  },

  // ===========================================================================
  // 7. Virtualization & Containers — 6 devices (1 currently available)
  // ===========================================================================
  {
    catalogId: 'cat-vmware-vsphere',
    blueprintId: 'vmware-vsphere',
    domain: 'Virtualization & Containers',
    brand: 'Broadcom (VMware)',
    deviceName: 'VMware vSphere / vCenter',
    modelsSeries: ['vCenter Server Appliance (VCSA)', 'VCF / vSAN HCI Cluster', 'Standalone ESXi Hosts'],
    osVersions: ['vSphere 9.0 / VCF 9.x', 'vSphere 8.0 U3', 'vSphere 7.0 U3'],
    collectionMethods: ['VCF PowerCLI (Connect-VIServer)', 'vCenter REST API (/api/vcenter/*)', 'RVTools 4.8.2 Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Broadcom VMware vSphere Automation REST API and PowerCLI docs.',
    summary: 'Compute, VM, VMDK, VMFS/NFS/RDM datastore inventory, vDS portgroups, snapshots, and FC/iSCSI HBAs.',
  },
  {
    catalogId: 'cat-microsoft-hyperv',
    blueprintId: 'microsoft-hyperv',
    domain: 'Virtualization & Containers',
    brand: 'Microsoft',
    deviceName: 'Microsoft Hyper-V & SCVMM',
    modelsSeries: ['Hyper-V Failover Clusters', 'System Center Virtual Machine Manager', 'Standalone Hyper-V'],
    osVersions: ['Windows Server 2025 Hyper-V', 'Windows Server 2022 / 2019 Hyper-V'],
    collectionMethods: ['PowerShell (Get-VM, Get-VHD, Get-ClusterSharedVolume)', 'SCVMM PowerShell Module', 'Failover Cluster Manager'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Hyper-V and FailoverClusters PowerShell modules.',
    summary: 'Hyper-V virtualization clusters tracking VMs, VHDX chains, CSV LUNs, and virtual switches.',
  },
  {
    catalogId: 'cat-proxmox-ve',
    blueprintId: 'proxmox-ve',
    domain: 'Virtualization & Containers',
    brand: 'Proxmox',
    deviceName: 'Proxmox VE (PVE + Ceph)',
    modelsSeries: ['PVE Single Node / Corosync Cluster', 'PVE + Ceph HCI', 'Proxmox Backup Server'],
    osVersions: ['Proxmox VE 8.3 / 8.2', 'Proxmox VE 7.4'],
    collectionMethods: ['Proxmox VE REST API (:8006 /api2/json)', 'pvesh / qm / pct / zfs CLI', 'PVE Web UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Proxmox VE API Viewer (pve.proxmox.com/pve-docs/api-viewer).',
    summary: 'Open-source enterprise virtualization collecting KVM VMs, LXC containers, Ceph pools, and ZFS datasets.',
  },
  {
    catalogId: 'cat-openshift-kubernetes',
    blueprintId: 'openshift-kubernetes',
    domain: 'Virtualization & Containers',
    brand: 'Red Hat / CNCF',
    deviceName: 'Red Hat OpenShift & Kubernetes',
    modelsSeries: ['OpenShift Container Platform (OCP)', 'SUSE Rancher / RKE2', 'Enterprise Kubernetes'],
    osVersions: ['OCP 4.18 / 4.17 (K8s 1.30–1.31)', 'Kubernetes 1.29–1.32'],
    collectionMethods: ['Kubernetes / OpenShift REST API (/api/v1 & /apis)', 'oc / kubectl CLI (JSON/YAML)', 'OpenShift Console'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Kubernetes API Reference and OpenShift REST API Reference.',
    summary: 'Container and OpenShift Virtualization inventory covering Nodes, Namespaces, CSI StorageClasses, and PVCs.',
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
    docSourceSummary: 'XenServer XAPI SDK and xe CLI public documentation.',
    summary: 'VDI and enterprise hypervisor resource pools mapping SRs, VDIs, PBDs, VIFs, and host pools.',
  },
  {
    catalogId: 'cat-oracle-olvm',
    blueprintId: 'oracle-olvm',
    domain: 'Virtualization & Containers',
    brand: 'Oracle',
    deviceName: 'Oracle Linux Virtualization Manager',
    modelsSeries: ['OLVM Engine + KVM Hosts', 'oVirt / RHV Compatible Clusters'],
    osVersions: ['OLVM 4.5 (oVirt 4.5)', 'OLVM 4.4'],
    collectionMethods: ['oVirt Engine REST API (/ovirt-engine/api)', 'SSH CLI (virsh / vdsm-client)', 'Admin Portal UI'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Oracle Linux Virtualization Manager and oVirt REST API v4 docs.',
    summary: 'KVM virtualization clusters managing storage domains, FC/iSCSI LUNs, networks, and VM templates.',
  },
  {
    catalogId: 'cat-oracle-vm',
    blueprintId: 'oracle-vm',
    domain: 'Virtualization & Containers',
    brand: 'Oracle',
    deviceName: 'Oracle VM (OVM)',
    modelsSeries: ['Oracle VM Server for x86', 'Oracle VM Manager / Server Pools'],
    osVersions: ['OVM 3.4.x'],
    collectionMethods: ['Oracle VM Manager REST API (:7002 /ovm/core/wsapi/rest)', 'OVM CLI (ssh admin@ovmm:10000)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Oracle VM 3.4 Web Services REST API and OVM CLI Reference.',
    summary: 'Xen-based Oracle VM pools capturing Server Pools, VMs, Repositories, SAN LUNs, and VLAN networks.',
    workSupported: 'actual',
  },

  // ===========================================================================
  // 8. Public Cloud — 4 devices
  // ===========================================================================
  {
    catalogId: 'cat-aws-cloud',
    blueprintId: 'aws-cloud-infrastructure',
    workSupported: 'actual',
    domain: 'Public Cloud',
    brand: 'Amazon Web Services',
    deviceName: 'Amazon Web Services (AWS)',
    modelsSeries: ['AWS Organizations Multi-Account', 'EC2 / EBS / VPC / S3 / EKS / RDS', 'AWS Outposts'],
    osVersions: ['AWS API (STS ReadOnlyAccess)'],
    collectionMethods: ['AWS CLI v2 (describe-* / list-*)', 'AWS SDK (boto3)', 'AWS Resource Explorer Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'AWS CLI and Boto3 public service API reference.',
    summary: 'Cloud landing-zone inventory of accounts, VPCs, security groups, EC2, EBS, EFS/FSx, RDS, and S3.',
  },
  {
    catalogId: 'cat-azure-cloud',
    blueprintId: 'microsoft-azure-cloud',
    workSupported: 'actual',
    domain: 'Public Cloud',
    brand: 'Microsoft',
    deviceName: 'Microsoft Azure',
    modelsSeries: ['Azure Commercial & Sovereign Clouds', 'Azure VMware Solution (AVS)', 'Azure NetApp Files'],
    osVersions: ['ARM REST API', 'Azure Resource Graph API'],
    collectionMethods: ['Azure Resource Graph (Search-AzGraph / az graph query)', 'Az PowerShell / Azure CLI', 'Azure Portal Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Azure Resource Graph and ARM REST API documentation.',
    summary: 'Fast KQL Resource Graph discovery of VMs, Managed Disks, VNets, ExpressRoute, ANF, and Backup Vaults.',
  },
  {
    catalogId: 'cat-gcp-cloud',
    blueprintId: 'gcp-cloud-infrastructure',
    workSupported: 'actual',
    domain: 'Public Cloud',
    brand: 'Google Cloud',
    deviceName: 'Google Cloud Platform (GCP)',
    modelsSeries: ['GCP Organizations & Folders', 'GCE / GKE / Cloud Storage / Filestore', 'Google Cloud VMware Engine'],
    osVersions: ['Cloud Asset API v1'],
    collectionMethods: ['gcloud asset search-all-resources', 'Cloud Asset REST API (/v1/assets)', 'Cloud Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Google Cloud Asset Inventory and gcloud CLI public documentation.',
    summary: 'Cross-project discovery of GCE VMs, Persistent Disks, VPCs, Cloud SQL, GKE clusters, and IAM bindings.',
  },
  {
    catalogId: 'cat-oci-cloud',
    blueprintId: 'oci-cloud',
    domain: 'Public Cloud',
    brand: 'Oracle',
    deviceName: 'Oracle Cloud Infrastructure (OCI)',
    modelsSeries: ['OCI Tenancies & Compartments', 'Compute / Block Volume / VCN / Exadata Cloud', 'Oracle Cloud VMware Solution'],
    osVersions: ['OCI REST API (20160918+)'],
    collectionMethods: ['OCI CLI (oci search resource structured-search)', 'OCI Python SDK', 'OCI Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Oracle Cloud Infrastructure REST API and OCI CLI documentation.',
    summary: 'Tenancy-wide compartment inventory covering Compute instances, Block/File Storage, VCNs, and Autonomous DB.',
  },

  // ===========================================================================
  // 9. Identity & SaaS — 9 devices
  // ===========================================================================
  {
    catalogId: 'cat-microsoft-ad-ds',
    blueprintId: 'microsoft-active-directory',
    domain: 'Identity & SaaS',
    brand: 'Microsoft',
    deviceName: 'Microsoft Active Directory (AD DS)',
    modelsSeries: ['Multi-Domain / Multi-Site Forest', 'Single-Domain Corporate Forest', 'Core / Read-Only Domain Controller (RODC)'],
    osVersions: ['AD Schema 2025 / 2022', 'AD Schema 2019 / 2016'],
    collectionMethods: ['PowerShell (ActiveDirectory / GroupPolicy / DnsServer)', 'Read-Only LDAP / ADSI Query', 'RSAT MMC Runbook'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn ActiveDirectory, GroupPolicy, and DnsServer PowerShell documentation.',
    workSupported: 'actual',
    summary: 'Domain controllers, FSMO roles, forest trusts, AD sites and subnets, OUs, GPOs, privileged groups, and integrated DNS zones.',
  },
  {
    catalogId: 'cat-microsoft-entra-id',
    blueprintId: 'microsoft-entra-id',
    domain: 'Identity & SaaS',
    brand: 'Microsoft',
    deviceName: 'Microsoft Entra ID',
    modelsSeries: ['Entra ID P1 / P2', 'Entra Connect / Cloud Sync', 'Entra Private Access'],
    osVersions: ['Microsoft Graph v1.0 / beta'],
    collectionMethods: ['Microsoft Graph REST API (/v1.0)', 'Microsoft.Graph PowerShell SDK', 'Entra Admin Center Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Microsoft Graph Identity and Conditional Access API docs.',
    summary: 'Cloud directory users, groups, enterprise SSO apps, Conditional Access policies, and hybrid sync status.',
  },
  {
    catalogId: 'cat-microsoft-365',
    blueprintId: 'microsoft-365-tenant',
    workSupported: 'actual',
    domain: 'Identity & SaaS',
    brand: 'Microsoft',
    deviceName: 'Microsoft 365 (Core Tenant)',
    modelsSeries: ['M365 E5 / E3 / Business Premium', 'Entra Core Directory & Licenses', 'Exchange Online / SharePoint / OneDrive / Teams'],
    osVersions: ['Microsoft Graph v1.0 + /beta', 'ExchangeOnlineManagement 3.11.1+'],
    collectionMethods: ['Microsoft Graph REST API (/v1.0 — Core M365)', 'Exchange Online PowerShell v3 (App-Only CBA)', 'M365 Admin Center Runbook'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Graph OpenAPI v1.0 (core-m365 verified extraction) + ExchangeOnlineManagement 3.11.1+ docs.',
    summary: 'Core M365 Tenant inventory covering Entra identity, domains/AD sync, license pools & expiry (/directory/subscriptions), users, groups, apps, and Exchange/SharePoint/OneDrive/Teams footprint.',
  },
  {
    catalogId: 'cat-microsoft-intune',
    blueprintId: 'microsoft-intune-mdm',
    workSupported: 'actual',
    domain: 'Identity & SaaS',
    brand: 'Microsoft',
    deviceName: 'Microsoft Intune (MDM / MAM)',
    modelsSeries: ['Intune Plan 1 / Intune Suite', 'Windows Autopilot & Co-Management (SCCM)', 'macOS / iOS / Android MDM'],
    osVersions: ['Microsoft Graph v1.0 + /beta (DeviceManagement)'],
    collectionMethods: ['Microsoft Graph REST API (/v1.0/deviceManagement/*)', 'Intune Admin Center Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Graph OpenAPI DeviceManagement specs (planned from docs/extracted/intune/).',
    summary: 'Endpoint MDM/MAM inventory tracking managedDevices, hardware serials, compliance policies, encryption, and detected apps.',
  },
  {
    catalogId: 'cat-microsoft-defender-xdr',
    blueprintId: 'microsoft-defender-xdr',
    workSupported: 'actual',
    domain: 'Identity & SaaS',
    brand: 'Microsoft',
    deviceName: 'Microsoft Defender XDR',
    modelsSeries: ['Defender for Endpoint (P1/P2)', 'Defender for Identity & Office 365', 'Entra ID Protection (P2 Risky Users)'],
    osVersions: ['Microsoft Graph Security API v1.0 (/security/*)'],
    collectionMethods: ['Microsoft Graph Security API (/v1.0/security/* & /identityProtection/*)', 'Microsoft Defender Portal Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Graph OpenAPI Security & IdentityProtection specs (planned from docs/extracted/defender/).',
    summary: 'SecOps posture covering Microsoft Secure Score, Defender XDR alerts/incidents, TVM exposure, and Entra ID Protection risky users.',
  },
  {
    catalogId: 'cat-microsoft-purview',
    blueprintId: 'microsoft-purview',
    workSupported: 'actual',
    domain: 'Identity & SaaS',
    brand: 'Microsoft',
    deviceName: 'Microsoft Purview (Compliance & DLP)',
    modelsSeries: ['Information Protection & Sensitivity Labels', 'Data Loss Prevention (DLP) & Retention', 'Audit / eDiscovery'],
    osVersions: ['ExchangeOnlineManagement 3.11.1+ (IPPS)', 'Microsoft Graph Compliance API'],
    collectionMethods: ['Security & Compliance PowerShell (Connect-IPPSSession)', 'Microsoft Purview Portal Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn Security & Compliance PowerShell (Connect-IPPSSession) reference.',
    summary: 'Compliance posture capturing retention policies, DLP rules, sensitivity labels, insider risk, and unified audit config.',
  },
  {
    catalogId: 'cat-okta-identity',
    blueprintId: 'okta-identity',
    domain: 'Identity & SaaS',
    brand: 'Okta',
    deviceName: 'Okta Workforce Identity',
    modelsSeries: ['Okta Identity Engine (OIE)', 'Okta Classic Engine', 'AD / LDAP Directory Agents'],
    osVersions: ['Okta API v1 (OAuth2 Scopes)'],
    collectionMethods: ['Okta REST API (/api/v1/users, apps, groups, policies)', 'Okta Admin Console Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Okta Developer API Reference (developer.okta.com/docs/reference).',
    summary: 'SSO SAML/OIDC applications, SCIM directories, MFA policies, groups, and AD agent topology.',
  },
  {
    catalogId: 'cat-cisco-duo',
    blueprintId: 'cisco-duo',
    domain: 'Identity & SaaS',
    brand: 'Cisco',
    deviceName: 'Cisco Duo',
    modelsSeries: ['Duo Essentials / Advantage / Premier', 'Duo Authentication Proxy'],
    osVersions: ['Duo Admin API v1 / v2'],
    collectionMethods: ['Duo Admin REST API (HMAC-SHA512 /admin/v1)', 'Duo Admin Panel CSV Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Cisco Duo Admin API public developer reference.',
    summary: 'MFA user enrollment, protected applications, authentication proxies, trusted endpoints, and policy rules.',
  },
  {
    catalogId: 'cat-servicenow-cmdb',
    blueprintId: 'servicenow-cmdb',
    domain: 'Identity & SaaS',
    brand: 'ServiceNow',
    deviceName: 'ServiceNow CMDB',
    modelsSeries: ['ITOM Discovery & Service Mapping', 'CMDB CI Tables & Relationships'],
    osVersions: ['Xanadu / Yokohama / Washington DC', 'Table API v2 & CMDB Instance API'],
    collectionMethods: ['ServiceNow Table & CMDB REST API (/api/now/table/cmdb_ci*)', 'CMDB Query Builder Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'ServiceNow Developer Table API and CMDB Instance REST API docs.',
    summary: 'Authoritative CI baseline export covering servers, clusters, storage arrays, applications, and cmdb_rel_ci maps.',
  },
  {
    catalogId: 'cat-slack-enterprise',
    blueprintId: 'slack-enterprise',
    domain: 'Identity & SaaS',
    brand: 'Salesforce (Slack)',
    deviceName: 'Slack Enterprise Grid',
    modelsSeries: ['Enterprise Grid Organizations', 'Workspaces / Channels / SCIM Apps'],
    osVersions: ['Slack Web API & Discovery / Audit Logs API'],
    collectionMethods: ['Slack REST Web API (/api/admin.teams.list, users.list, conversations.list)', 'Org Admin Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Slack Developer API Reference (api.slack.com/methods).',
    summary: 'SaaS collaboration inventory covering Enterprise Grid workspaces, members, channels, retention policies, and app integrations.',
    workSupported: 'actual',
  },
  {
    catalogId: 'cat-zoom-workplace',
    blueprintId: 'zoom-workplace',
    domain: 'Identity & SaaS',
    brand: 'Zoom',
    deviceName: 'Zoom Workplace',
    modelsSeries: ['Zoom Enterprise Tenant', 'Users / Zoom Rooms / Zoom Phone'],
    osVersions: ['Zoom REST API v2 (Server-to-Server OAuth)'],
    collectionMethods: ['Zoom REST API v2 (/v2/users, rooms, groups, metrics)', 'Zoom Admin Portal Reports'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Zoom Developer Docs REST API v2 Reference (developers.zoom.us/docs/api).',
    summary: 'Cloud unified communications inventory covering licensed users, Zoom Rooms, groups, role assignments, and utilization.',
    workSupported: 'actual',
  },

  // ===========================================================================
  // 10. Databases & Observability — 5 devices
  // ===========================================================================
  {
    catalogId: 'cat-microsoft-sql',
    blueprintId: 'microsoft-sql',
    domain: 'Databases & Observability',
    brand: 'Microsoft',
    deviceName: 'Microsoft SQL Server',
    modelsSeries: ['SQL Server Enterprise / Standard', 'Always On Availability Groups', 'Failover Cluster Instances'],
    osVersions: ['SQL Server 2022', 'SQL Server 2019', 'SQL Server 2016 / 2017'],
    collectionMethods: ['PowerShell dbatools / SqlServer (sys.dm_* / sys.databases)', 'Read-Only T-SQL Query Pack', 'SSMS Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Microsoft Learn SQL Server DMVs and dbatools command reference.',
    summary: 'Database instance discovery, licensing/edition, AG replicas, data/log LUN mapping, and tempdb sizing.',
  },
  {
    catalogId: 'cat-postgresql',
    blueprintId: 'postgresql',
    domain: 'Databases & Observability',
    brand: 'PostgreSQL / EDB',
    deviceName: 'PostgreSQL / EDB',
    modelsSeries: ['PostgreSQL Primary / Streaming Standby', 'Patroni HA Clusters', 'EDB Postgres Advanced Server'],
    osVersions: ['PostgreSQL 17 / 16', 'PostgreSQL 15 / 14', 'PostgreSQL 13'],
    collectionMethods: ['psql Read-Only SQL (pg_stat_*, pg_tablespace, pg_replication_slots)', 'Patroni REST API (:8008)'],
    docReadiness: 'open-docs',
    docSourceSummary: 'PostgreSQL System Catalogs and Patroni REST API official docs.',
    summary: 'Cluster topology, databases, tablespace mounts, extensions, WAL replication lag, and connection sizing.',
  },
  {
    catalogId: 'cat-oracle-database',
    blueprintId: 'oracle-database',
    domain: 'Databases & Observability',
    brand: 'Oracle',
    deviceName: 'Oracle Database',
    modelsSeries: ['Oracle Real Application Clusters (RAC)', 'Single Instance + ASM', 'Exadata Storage Cells'],
    osVersions: ['Oracle Database 23ai', 'Oracle Database 19c LTS', 'Oracle Database 12c'],
    collectionMethods: ['Read-Only SQL*Plus (v$database, v$asm_diskgroup, cdb_pdbs)', 'srvctl / asmcmd', 'OEM Grid Control'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Oracle Database Reference (v$database, v$asm_diskgroup) and ASM Command Reference.',
    summary: 'RAC nodes, CDB/PDB inventory, ASM diskgroups and LUN paths, Data Guard lag, and feature usage.',
  },
  {
    catalogId: 'cat-vmware-aria-ops',
    blueprintId: 'vmware-aria-ops',
    domain: 'Databases & Observability',
    brand: 'Broadcom (VMware)',
    deviceName: 'VMware Aria Operations',
    modelsSeries: ['Aria Operations Standard / Advanced / Enterprise', 'Cloud Proxy Collectors'],
    osVersions: ['Aria Operations 8.18 / 8.16', 'vROps 8.10–8.14'],
    collectionMethods: ['Aria Operations Suite-API (/suite-api/api/resources)', 'Aria Operations UI CSV/PDF Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'Broadcom VMware Aria Operations Suite-API Swagger documentation.',
    summary: 'Right-sizing and capacity metrics across vSphere, vSAN, and storage adapters via /suite-api REST.',
  },
  {
    catalogId: 'cat-solarwinds-orion',
    blueprintId: 'solarwinds-orion',
    domain: 'Databases & Observability',
    brand: 'SolarWinds',
    deviceName: 'SolarWinds Observability',
    modelsSeries: ['Network Performance Monitor (NPM)', 'Server & Application Monitor (SAM)', 'Storage Resource Monitor (SRM)'],
    osVersions: ['SolarWinds Platform 2025.x / 2024.x', 'Orion Platform 2022.x'],
    collectionMethods: ['SWIS REST / SWQL API (:17774 /SolarWinds/InformationService/v3/Json)', 'Web Console Report Export'],
    docReadiness: 'open-docs',
    docSourceSummary: 'SolarWinds OrionSDK SWIS and SWQL schema documentation.',
    summary: 'Unified NMS node inventory, monitored interfaces, polling engines, alerts, and storage array metrics.',
  },
];

function buildPrimaryTrackHint(versions: string[]): string {
  const clean = versions.map((v) => v.trim()).filter(Boolean);
  if (clean.length === 0) return 'Version track customizable';
  if (clean.length === 1) return clean[0];
  return `${clean[0]} / ${clean[1]}`;
}

/**
 * Dynamically merges `MASTER_CATALOG_DEVICES` with all blueprints currently
 * registered in `src/data/registry.ts` (`BLUEPRINTS`).
 * - Matching entries flip `isAvailable = true` and pull live versions, models,
 *   and collection methods directly from the registered blueprint.
 * - Any newly registered blueprint not yet listed in `MASTER_CATALOG_DEVICES`
 *   is also surfaced automatically as `Available`.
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
      const liveVersions = matched.versions.map((v) => v.label);
      const liveShortVersions = matched.versions.map((v) => v.shortLabel || v.label);
      const liveModels = matched.hardwareTiers.map((tier) => getDeviceModelDisplay(matched, tier));
      const liveMethods = matched.collectionMethods.map((m) => m.label);

      const liveModelsJoined = liveModels.join(' ').toLowerCase();
      const mergedModels = [
        ...liveModels,
        ...entry.modelsSeries.filter(
          (m) => !liveModelsJoined.includes(m.toLowerCase()),
        ),
      ];
      const liveVersionsJoined = liveVersions.join(' ').toLowerCase();
      const mergedVersions = [
        ...liveVersions,
        ...entry.osVersions.filter(
          (v) => !liveVersionsJoined.includes(v.toLowerCase()),
        ),
      ];

      return {
        ...entry,
        blueprintId: matched.id,
        modelsSeries: mergedModels.length > 0 ? mergedModels : entry.modelsSeries,
        osVersions: mergedVersions.length > 0 ? mergedVersions : entry.osVersions,
        collectionMethods: liveMethods.length > 0 ? liveMethods : entry.collectionMethods,
        isAvailable: true,
        primaryTrackHint: buildPrimaryTrackHint(
          liveShortVersions.length > 0 ? liveShortVersions : entry.osVersions
        ),
        blueprint: matched,
      };
    }

    return {
      ...entry,
      isAvailable: false,
      primaryTrackHint: buildPrimaryTrackHint(entry.osVersions),
      blueprint: undefined,
    };
  });

  // Auto-surface any newly registered blueprint not yet listed in MASTER_CATALOG_DEVICES
  for (const bp of blueprints) {
    if (matchedBlueprintIds.has(bp.id)) continue;
    const brand = getBrandDisplayName(bp);
    const modelsSeries = bp.hardwareTiers.map((tier) => getDeviceModelDisplay(bp, tier));
    const osVersions = bp.versions.map((v) => v.label);
    const shortVersions = bp.versions.map((v) => v.shortLabel || v.label);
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
      summary: `${bp.deviceFamily} pre-parsing collection blueprint loaded dynamically from registry.`,
      isAvailable: true,
      primaryTrackHint: buildPrimaryTrackHint(shortVersions.length > 0 ? shortVersions : osVersions),
      blueprint: bp,
    });
  }

  return resolved;
}
