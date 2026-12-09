import pureFlashArrayJson from './blueprints/pureFlashArray.json';
import dellPowerStoreBlueprint from './blueprints/dellPowerStore';
import dellPowerVaultMeBlueprint from './blueprints/dellPowerVaultME';
import dellUnityXtBlueprint from './blueprints/dellUnityXt';
import dellPowerScaleBlueprint from './blueprints/dellPowerScale';
import dellPowerMaxBlueprint from './blueprints/dellPowerMax';
import netappOntapBlueprint from './blueprints/netappOntap';
import hpeAlletraPrimeraBlueprint from './blueprints/hpeAlletraPrimera';
import hpeNimbleAlletra6kBlueprint from './blueprints/hpeNimbleAlletra6k';
import hpeMsaBlueprint from './blueprints/hpeMsa';
import ibmFlashSystemBlueprint from './blueprints/ibmFlashSystem';
import dellNetWorkerJson from './blueprints/dellNetWorker.json';
import veeamBackupReplicationBlueprint from './blueprints/veeamBackupReplication';
import dellDataDomainBlueprint from './blueprints/dellDataDomain';
import dellPpdmBlueprint from './blueprints/dellPpdm';
import commvaultCommCellBlueprint from './blueprints/commvaultCommCell';
import brocadeSanSwitchBlueprint from './blueprints/brocadeSanSwitch';
import ciscoCatalyst9000Blueprint from './blueprints/ciscoCatalyst9000';
import ciscoMds9000Blueprint from './blueprints/ciscoMds9000';
import ciscoNexus9000Blueprint from './blueprints/ciscoNexus9000';
import windowsServerBlueprint from './blueprints/windowsServer';
import enterpriseLinuxBlueprint from './blueprints/enterpriseLinux';
import ibmAixBlueprint from './blueprints/ibmAix';
import serverBmcRedfishBlueprint from './blueprints/serverBmcRedfish';
import vmwareVsphereBlueprint from './blueprints/vmwareVsphere';
import proxmoxVeBlueprint from './blueprints/proxmoxVe';
import microsoftHyperVBlueprint from './blueprints/microsoftHyperV';
import nutanixAosBlueprint from './blueprints/nutanixAos';
import microsoft365TenantBlueprint from './blueprints/microsoft365Tenant';
import aristaEosBlueprint from './blueprints/aristaEos';
import hpeArubaCxBlueprint from './blueprints/hpeArubaCx';
import paloAltoPanOsBlueprint from './blueprints/paloAltoPanOs';
import fortinetFortiGateBlueprint from './blueprints/fortinetFortiGate';
import f5BigIpBlueprint from './blueprints/f5BigIp';
import activeDirectoryBlueprint from './blueprints/activeDirectory';
import awsCloudBlueprint from './blueprints/awsCloud';
import azureCloudBlueprint from './blueprints/azureCloud';
import gcpCloudBlueprint from './blueprints/gcpCloud';
import serviceNowCmdbBlueprint from './blueprints/serviceNowCmdb';
import microsoftEntraIdBlueprint from './blueprints/microsoftEntraId';
import type {
  DeviceBlueprint,
  DomainId,
  DomainMeta,
  HardwareTier,
  RoadmapDeviceStub,
  UseCaseId,
  UseCaseMeta,
} from '../types/blueprint';

export const DOMAINS: DomainMeta[] = [
  {
    id: 'storage_san',
    label: 'Storage (SAN / Unified)',
    shortLabel: 'Storage (SAN / Unified)',
    active: true,
    description: 'Enterprise Unified SAN Block & NAS storage arrays (FC, iSCSI, NVMe-oF, SMB/NFS).',
    plannedDevices: [
      'Pure Storage FlashArray (Device #1)',
      'Dell PowerStore (Device #8)',
      'Dell PowerVault ME5 / ME4 (Device #11)',
      'Dell Unity XT / Unity Family (Device #14)',
      'Dell PowerScale / Isilon OneFS (Device #19)',
      'Dell PowerMax / VMAX (Device #20)',
      'NetApp ONTAP — AFF / ASA r2 / FAS (Device #9)',
      'HPE Alletra Storage MP / 9000 / Primera (Device #10)',
      'HPE Nimble Storage / Alletra 5000 & 6000 (Device #13)',
      'HPE MSA 2070 / 2060 / 2050 (Device #12)',
      'IBM FlashSystem & SAN Volume Controller (Device #15)',
    ],
  },
  {
    id: 'backup',
    label: 'Backup & Data Protection',
    shortLabel: 'Backup & Data Protection',
    active: true,
    description: 'Enterprise backup control planes, save set catalogs, policy workflows, and Data Domain storage.',
    plannedDevices: ['Dell NetWorker (Device #2)', 'Veeam Backup & Replication (Device #16)', 'Dell PowerProtect Data Domain (Device #17)', 'Dell PowerProtect Data Manager (Device #21)', 'Commvault Cloud / CommCell (Device #22)', 'Cohesity DataProtect'],
  },
  {
    id: 'network_san',
    label: 'Network & SAN Switches',
    shortLabel: 'Network & SAN Switches',
    active: true,
    description: 'SAN switches, data center leaf/spine, campus switches, NGFW appliances, and ADC/load balancers (FOS, NX-OS, IOS-XE, Arista EOS, Aruba AOS-CX, PAN-OS, FortiOS, TMOS).',
    plannedDevices: ['Brocade SAN Switches (Device #3)', 'Cisco MDS 9000 NX-OS (Device #26)', 'Cisco Nexus 9000 NX-OS (Device #27)', 'Cisco Catalyst 9000 IOS-XE (Device #28)', 'Arista 7000 EOS (Device #30)', 'HPE Aruba CX (Device #31)', 'Palo Alto PAN-OS (Device #32)', 'Fortinet FortiGate NGFW (Device #33)', 'F5 BIG-IP TMOS (Device #34)'],
  },
  {
    id: 'compute_os',
    label: 'Compute / OS',
    shortLabel: 'Compute / OS',
    active: true,
    description:
      'Single-host & Failover Cluster OS, compute, block disk/MPIO, network socket dependencies, and package/Registry inventory.',
    plannedDevices: [
      'Microsoft Windows Server (Device #4)',
      'Enterprise Linux — RHEL / Ubuntu / SLES (Device #6)',
      'IBM AIX / PowerVM (Device #25)',
      'Bare-Metal Server BMC — DMTF Redfish (Device #7)',
      'Cisco UCS',
    ],
  },
  {
    id: 'virtualization',
    label: 'Virtualization',
    shortLabel: 'Virtualization',
    active: true,
    description:
      'Single vCenter Server or standalone ESXi cluster inventory, datastores, FC HBAs, VMDKs, snapshots & licenses.',
    plannedDevices: ['VMware vSphere / ESXi (Device #5)', 'Proxmox VE (Device #18)', 'Microsoft Hyper-V (Device #23)', 'Nutanix AOS & Prism Central (Device #24)', 'Red Hat OpenShift Virt'],
  },
  {
    id: 'cloud_identity',
    label: 'Cloud, Identity & SaaS',
    shortLabel: 'Cloud, Identity & SaaS',
    active: true,
    description: 'Public clouds (AWS, Azure, GCP), SaaS tenants, directory services (Microsoft 365, AD DS), and CMDB platforms.',
    plannedDevices: ['Microsoft 365 (Core Tenant) (Device #29)', 'Microsoft Active Directory (Device #35)', 'Amazon Web Services (Device #36)', 'Microsoft Azure (Device #37)', 'Google Cloud Platform (Device #38)', 'ServiceNow CMDB (Device #39)', 'Microsoft Entra ID (Device #40)'],
  },
];

export const USE_CASES: UseCaseMeta[] = [
  {
    id: 'infra',
    label: 'Infra Data Collection',
    shortLabel: 'Infra',
    summary: 'Core asset identity, capacity/reduction, hardware/drives, users, external EOL/CVE lookup',
    scopeDescription:
      'Baseline asset audit capturing array identity, Purity//FA version, chassis serial/model, raw/used capacity, physical hardware/drives, RBAC users, and External Master Lifecycle DB joins.',
  },
  {
    id: 'pre_migration',
    label: 'Pre-Migration',
    shortLabel: 'Pre-Migration',
    summary: 'Infra + volumes, snapshots, hosts, host groups, LUN masking, WWN paths, performance metrics',
    scopeDescription:
      'Workload discovery & sizing scope adding regular block volumes, snapshot deltas, SAN hosts, host groups, LUN connections, initiator/target WWN fabrics, and IOPS/latency/throughput telemetry.',
  },
  {
    id: 'migration',
    label: 'Migration',
    shortLabel: 'Migration',
    summary: 'Pre-Migration + pods/replication readiness, protection groups, network VLANs/NTP, active alerts',
    scopeDescription:
      'Full cutover readiness scope adding ActiveCluster pods, async protection groups, management/iSCSI network interfaces, VLAN/MTU configuration, NTP sync, and open health alerts.',
  },
];

export const USE_CASE_ORDER: Record<UseCaseId, number> = {
  infra: 1,
  pre_migration: 2,
  migration: 3,
};

export function isUseCaseIncluded(minUseCase: UseCaseId, activeUseCase: UseCaseId): boolean {
  return USE_CASE_ORDER[minUseCase] <= USE_CASE_ORDER[activeUseCase];
}

// Drop-in blueprint catalog: add Device #2..#35 imports here with zero UI changes.
export const BLUEPRINTS: DeviceBlueprint[] = [
  pureFlashArrayJson as DeviceBlueprint,
  dellPowerStoreBlueprint,
  dellPowerVaultMeBlueprint,
  dellUnityXtBlueprint,
  dellPowerScaleBlueprint,
  dellPowerMaxBlueprint,
  netappOntapBlueprint,
  hpeAlletraPrimeraBlueprint,
  hpeNimbleAlletra6kBlueprint,
  hpeMsaBlueprint,
  ibmFlashSystemBlueprint,
  dellNetWorkerJson as DeviceBlueprint,
  veeamBackupReplicationBlueprint,
  dellDataDomainBlueprint,
  dellPpdmBlueprint,
  commvaultCommCellBlueprint,
  brocadeSanSwitchBlueprint,
  ciscoMds9000Blueprint,
  ciscoNexus9000Blueprint,
  ciscoCatalyst9000Blueprint,
  windowsServerBlueprint,
  enterpriseLinuxBlueprint,
  ibmAixBlueprint,
  serverBmcRedfishBlueprint,
  vmwareVsphereBlueprint,
  proxmoxVeBlueprint,
  microsoftHyperVBlueprint,
  nutanixAosBlueprint,
  microsoft365TenantBlueprint,
  aristaEosBlueprint,
  hpeArubaCxBlueprint,
  paloAltoPanOsBlueprint,
  fortinetFortiGateBlueprint,
  f5BigIpBlueprint,
  activeDirectoryBlueprint,
  awsCloudBlueprint,
  azureCloudBlueprint,
  gcpCloudBlueprint,
  serviceNowCmdbBlueprint,
  microsoftEntraIdBlueprint,
];

export const ROADMAP_DEVICES: RoadmapDeviceStub[] = [
  {
    id: 'cisco-ucs',
    domainId: 'compute_os',
    brand: 'Cisco',
    deviceFamily: 'UCS Manager / Intersight',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/ciscoUcs.ts',
  },
  {
    id: 'arista-eos',
    domainId: 'network_san',
    brand: 'Arista',
    deviceFamily: '7000 Series (EOS)',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/aristaEos.ts',
  },
  {
    id: 'cohesity-dp',
    domainId: 'backup',
    brand: 'Cohesity',
    deviceFamily: 'DataProtect',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/cohesityDataProtect.json',
  },
  {
    id: 'openshift-virt',
    domainId: 'virtualization',
    brand: 'Red Hat',
    deviceFamily: 'OpenShift Virtualization (KubeVirt)',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/openshiftVirt.ts',
  },
];

export function getBlueprintById(deviceId: string): DeviceBlueprint {
  return BLUEPRINTS.find((bp) => bp.id === deviceId) ?? BLUEPRINTS[0];
}

export function getBlueprintsForDomain(domainId: DomainId): DeviceBlueprint[] {
  return BLUEPRINTS.filter((bp) => bp.domainId === domainId);
}

/** Canonical vendor/brand label shown in Wizard Step 2 and top path bar. */
export function getBrandDisplayName(bp: DeviceBlueprint): string {
  return bp.wizardBrandLabel ?? bp.brand;
}

/** Hardware model/series label shown in Wizard Step 3 and top path bar. */
export function getDeviceModelDisplay(bp: DeviceBlueprint, tier: HardwareTier): string {
  const short = tier.shortName ?? tier.name;
  switch (bp.id) {
    case 'pure-flasharray':
      return `FlashArray ${short}`;
    case 'dell-powerstore':
      return `PowerStore ${short}`;
    case 'netapp-ontap':
      return `ONTAP ${short}`;
    case 'dell-powervault-me':
    case 'dell-unity-xt':
    case 'hpe-alletra-primera':
    case 'hpe-nimble-alletra6k':
    case 'hpe-msa':
    case 'ibm-flashsystem':
    case 'enterprise-linux':
      return short;
    default:
      return `${bp.deviceFamily} (${short})`;
  }
}
