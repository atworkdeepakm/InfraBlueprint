import type { CollectionMethodId } from '../types/blueprint';

export interface MethodUiMeta {
  /** True for HTTP/REST endpoints that display method badges (GET/POST/DELETE) */
  isRestEndpoint: boolean;
  /** Primary field-path mapping source in DeviceBlueprint.reportHeaders */
  fieldSource: 'raw' | 'cli' | 'webUi';
  /** Badge label shown in Commands / APIs when httpMethod is absent */
  commandBadge: string;
  /** Short provenance label shown in Report Spec legend */
  provenanceShort: string;
  /** Detailed provenance tooltip prefix in Report Spec table */
  provenancePrefix: string;
}

export const METHOD_INFO: Record<CollectionMethodId, MethodUiMeta> = {
  rest_v2: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'REST',
    provenanceShort: 'Official REST API',
    provenancePrefix: 'Official REST API — Directly mapped from verified',
  },
  rest_v3: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'REST',
    provenanceShort: 'Official REST API',
    provenancePrefix: 'Official REST API — Directly mapped from verified',
  },
  fos_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'REST',
    provenanceShort: 'Official REST API',
    provenancePrefix: 'Official REST API — Directly mapped from verified',
  },
  vcenter_rest: {
    isRestEndpoint: true,
    fieldSource: 'cli',
    commandBadge: 'REST',
    provenanceShort: 'Official REST API',
    provenancePrefix: 'Official REST API — Directly mapped from verified',
  },
  redfish_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'REDFISH',
    provenanceShort: 'Official Redfish API',
    provenancePrefix: 'Official DMTF Redfish REST API — Directly mapped from verified OData JSON',
  },
  powerstore_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'REST',
    provenanceShort: 'PowerStore REST API',
    provenancePrefix: 'Official Dell PowerStore REST API — Directly mapped from verified /api/rest JSON & /metrics/generate',
  },
  ontap_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'HAL+JSON',
    provenanceShort: 'ONTAP REST API',
    provenancePrefix: 'Official NetApp ONTAP REST API — Directly mapped from verified HAL+JSON records',
  },
  hpe_wsapi: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'WSAPI',
    provenanceShort: 'HPE WSAPI v1',
    provenancePrefix: 'Official HPE WSAPI v1 — Directly mapped from verified Alletra MP / 9000 / Primera JSON',
  },
  me_native_api: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'ME API',
    provenanceShort: 'PowerVault Native API',
    provenancePrefix: 'Official Dell PowerVault ME5/ME4 Native HTTPS API — Directly mapped from verified /api/show/* JSON',
  },
  msa_native_api: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'MSA API',
    provenanceShort: 'HPE MSA Native API',
    provenancePrefix: 'Official HPE MSA Gen 5/6/7 Native HTTPS API — Directly mapped from verified /api/show/* JSON',
  },
  nimble_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'NIMBLE REST',
    provenanceShort: 'HPE NimbleOS REST v1 (5392)',
    provenancePrefix: 'Official HPE NimbleOS / Alletra 5000 & 6000 REST API v1 (HTTPS TCP 5392) — Directly mapped from /v1/*/detail JSON',
  },
  unity_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'UNISPHERE REST',
    provenanceShort: 'Unisphere REST API',
    provenancePrefix: 'Official Dell Unity Unisphere REST API — Directly mapped from verified /api/types/*/instances JSON',
  },
  ibm_sv_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'POST 7443',
    provenanceShort: 'Storage Virtualize REST (7443)',
    provenancePrefix: 'Official IBM Storage Virtualize REST API (HTTPS TCP 7443 POST-Only) — Directly mapped from verified /rest/v1/ls* JSON',
  },
  veeam_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'VBR REST',
    provenanceShort: 'VBR REST API (9419)',
    provenancePrefix: 'Official Veeam Backup & Replication REST API (HTTPS TCP 9419 · x-api-version) — Directly mapped from verified /api/v1/* JSON',
  },
  veeam_ps: {
    isRestEndpoint: false,
    fieldSource: 'cli',
    commandBadge: 'VBR PS',
    provenanceShort: 'Veeam.Backup.PowerShell',
    provenancePrefix: 'Official Veeam.Backup.PowerShell Module — Directly mapped from verified Get-VBR* JSON exports',
  },
  dd_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'DD REST :3009',
    provenanceShort: 'DD REST API (3009)',
    provenancePrefix: 'Official Dell PowerProtect DD REST API (HTTPS TCP 3009 · X-DD-AUTH-TOKEN) — Directly mapped from verified /rest/v1.0 & /v2.0 JSON',
  },
  pve_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'PVE REST :8006',
    provenanceShort: 'PVE REST API (8006)',
    provenancePrefix: 'Official Proxmox VE REST API (HTTPS TCP 8006 · PVEAPIToken) — Directly mapped from verified /api2/json JSON',
  },
  onefs_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'OneFS PAPI :8080',
    provenanceShort: 'OneFS PAPI (8080)',
    provenancePrefix: 'Official Dell PowerScale OneFS Platform API (HTTPS TCP 8080 · isisessid + X-CSRF-Token) — Directly mapped from verified /platform/* JSON',
  },
  powermax_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'Unisphere :8443',
    provenanceShort: 'Unisphere REST (8443)',
    provenancePrefix: 'Official Dell Unisphere for PowerMax REST API (HTTPS TCP 8443 · Monitor Role) — Directly mapped from verified /univmax/restapi JSON',
  },
  ppdm_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'PPDM REST :8443',
    provenanceShort: 'PPDM REST API (8443)',
    provenancePrefix: 'Official Dell PowerProtect Data Manager REST API v2/v3 (HTTPS TCP 8443 · Bearer JWT · Read-Only) — Directly mapped from verified /api/v2/* JSON',
  },
  commvault_rest: {
    isRestEndpoint: true,
    fieldSource: 'raw',
    commandBadge: 'Commvault REST',
    provenanceShort: 'Commvault REST API',
    provenancePrefix: 'Official Commvault Command Center REST API (HTTPS TCP 443 · Accept: application/json · View Role) — Directly mapped from verified /commandcenter/api JSON',
  },
  ps_cim: {
    isRestEndpoint: false,
    fieldSource: 'raw',
    commandBadge: 'PS/CIM',
    provenanceShort: 'Official PS / CIM',
    provenancePrefix: 'Official PS / CIM — Directly mapped from verified PowerShell & CIM output',
  },
  vcf_powercli: {
    isRestEndpoint: false,
    fieldSource: 'raw',
    commandBadge: 'PowerCLI',
    provenanceShort: 'Official PowerCLI',
    provenancePrefix: 'Official VCF PowerCLI — Directly mapped from verified vSphere SOAP / PowerCLI cmdlets',
  },
  ssh_cli: {
    isRestEndpoint: false,
    fieldSource: 'cli',
    commandBadge: 'CLI',
    provenanceShort: 'Official Output',
    provenancePrefix: 'Official CLI Output — Directly mapped from verified',
  },
  win_cli: {
    isRestEndpoint: false,
    fieldSource: 'cli',
    commandBadge: 'CLI',
    provenanceShort: 'Official Output',
    provenancePrefix: 'Official CLI Output — Directly mapped from verified',
  },
  bmc_cli: {
    isRestEndpoint: false,
    fieldSource: 'cli',
    commandBadge: 'BMC CLI',
    provenanceShort: 'racadm / ilorest',
    provenancePrefix: 'Official Vendor BMC CLI — Mapped from verified racadm / ilorest / onecli / ipmitool output',
  },
  pstcli: {
    isRestEndpoint: false,
    fieldSource: 'cli',
    commandBadge: 'PSTCLI',
    provenanceShort: 'Dell pstcli',
    provenancePrefix: 'Official Dell PowerStore CLI (pstcli) — Mapped from verified read-only show output',
  },
  uemcli: {
    isRestEndpoint: false,
    fieldSource: 'cli',
    commandBadge: 'UEMCLI',
    provenanceShort: 'Dell uemcli',
    provenancePrefix: 'Official Dell Unisphere CLI (uemcli) — Mapped from verified read-only show -detail output',
  },
  linux_cli: {
    isRestEndpoint: false,
    fieldSource: 'raw',
    commandBadge: 'BASH',
    provenanceShort: 'Official Linux CLI',
    provenancePrefix: 'Official Linux CLI / Kernel — Directly mapped from verified POSIX/JSON output',
  },
  sos_bundle: {
    isRestEndpoint: false,
    fieldSource: 'cli',
    commandBadge: 'SOS',
    provenanceShort: 'sos / supportconfig',
    provenancePrefix: 'Vendor Diagnostic Archive — Mapped from verified sos report / supportconfig paths',
  },
  rvtools: {
    isRestEndpoint: false,
    fieldSource: 'webUi',
    commandBadge: 'RVTools',
    provenanceShort: 'RVTools 4.8.2',
    provenancePrefix: 'Dell RVTools 4.8.2 — Directly mapped from verified multi-tab RVTools export',
  },
  web_ui: {
    isRestEndpoint: false,
    fieldSource: 'webUi',
    commandBadge: 'GUI',
    provenanceShort: 'Official Output',
    provenancePrefix: 'Official UI Output — Directly mapped from verified',
  },
};
