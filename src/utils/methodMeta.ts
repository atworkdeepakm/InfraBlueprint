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
