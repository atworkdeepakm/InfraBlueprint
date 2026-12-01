import pureFlashArrayJson from './blueprints/pureFlashArray.json';
import dellNetWorkerJson from './blueprints/dellNetWorker.json';
import brocadeSanSwitchBlueprint from './blueprints/brocadeSanSwitch';
import windowsServerBlueprint from './blueprints/windowsServer';
import vmwareVsphereBlueprint from './blueprints/vmwareVsphere';
import type {
  DeviceBlueprint,
  DomainId,
  DomainMeta,
  RoadmapDeviceStub,
  UseCaseId,
  UseCaseMeta,
} from '../types/blueprint';

export const DOMAINS: DomainMeta[] = [
  {
    id: 'storage_san',
    label: 'Storage (SAN Block)',
    shortLabel: 'Storage (SAN)',
    active: true,
    description: 'Enterprise Fibre Channel, iSCSI, and NVMe-oF block storage arrays.',
    plannedDevices: ['Pure Storage FlashArray (Pilot #1)', 'Dell PowerStore', 'NetApp ONTAP', 'HPE Alletra'],
  },
  {
    id: 'compute_os',
    label: 'Compute / OS',
    shortLabel: 'Compute / OS',
    active: true,
    description: 'Single-host & Failover Cluster OS, compute, block disk/MPIO, network socket dependencies, and Registry inventory.',
    plannedDevices: ['Microsoft Windows Server (Device #4)', 'RHEL / Linux Hosts', 'Cisco UCS', 'HPE iLO / Dell iDRAC'],
  },
  {
    id: 'virtualization',
    label: 'Virtualization',
    shortLabel: 'Virtualization',
    active: true,
    description:
      'Single vCenter Server or standalone ESXi cluster inventory, datastores, FC HBAs, VMDKs, snapshots & licenses.',
    plannedDevices: ['VMware vSphere / ESXi (Device #5)', 'Nutanix AHV', 'Microsoft Hyper-V', 'Red Hat OpenShift Virt'],
  },
  {
    id: 'network_san',
    label: 'Network & SAN Switches',
    shortLabel: 'Network & SAN',
    active: true,
    description: 'Direct single-switch Fibre Channel SAN collection: Fabric OS REST, zoning, FLOGI/FDMI, optics, and ISL trunks.',
    plannedDevices: ['Brocade SAN Switches (Device #3)', 'Cisco MDS NX-OS', 'Cisco Nexus / Arista EOS'],
  },
  {
    id: 'backup',
    label: 'Backup & Data Protection',
    shortLabel: 'Backup',
    active: true,
    description: 'Enterprise backup control planes, save set catalogs, policy workflows, and Data Domain storage.',
    plannedDevices: ['Dell NetWorker (Device #2)', 'Dell PowerProtect DD', 'Veeam B&R', 'Cohesity DataProtect'],
  },
  {
    id: 'cloud_identity',
    label: 'Cloud & Identity',
    shortLabel: 'Cloud & Identity',
    active: false,
    description: 'Cloud infrastructure inventory, IAM roles, and directory services.',
    plannedDevices: ['AWS Organization', 'Azure Resource Graph', 'Active Directory / Entra ID'],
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
  dellNetWorkerJson as DeviceBlueprint,
  brocadeSanSwitchBlueprint,
  windowsServerBlueprint,
  vmwareVsphereBlueprint,
];

export const ROADMAP_DEVICES: RoadmapDeviceStub[] = [
  {
    id: 'rhel-linux',
    domainId: 'compute_os',
    brand: 'Red Hat / Linux',
    deviceFamily: 'RHEL / Rocky / Ubuntu Linux',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/linuxServer.ts',
  },
  {
    id: 'cisco-ucs',
    domainId: 'compute_os',
    brand: 'Cisco',
    deviceFamily: 'UCS Manager / Intersight',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/ciscoUcs.ts',
  },
  {
    id: 'dell-idrac-hpe-ilo',
    domainId: 'compute_os',
    brand: 'Dell / HPE',
    deviceFamily: 'PowerEdge iDRAC / ProLiant iLO',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/bmcServers.ts',
  },
  {
    id: 'cisco-mds-nxos',
    domainId: 'network_san',
    brand: 'Cisco',
    deviceFamily: 'MDS 9000 (NX-OS)',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/ciscoMdsNxos.ts',
  },
  {
    id: 'cisco-nexus-arista',
    domainId: 'network_san',
    brand: 'Cisco / Arista',
    deviceFamily: 'Nexus / Arista EOS',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/ethernetSwitches.ts',
  },
  {
    id: 'dell-powerstore',
    domainId: 'storage_san',
    brand: 'Dell Technologies',
    deviceFamily: 'PowerStore',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/dellPowerStore.json',
  },
  {
    id: 'netapp-ontap',
    domainId: 'storage_san',
    brand: 'NetApp',
    deviceFamily: 'ONTAP AFF / FAS',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/netappOntap.json',
  },
  {
    id: 'hpe-alletra',
    domainId: 'storage_san',
    brand: 'HPE',
    deviceFamily: 'Alletra 9000 / 6000',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/hpeAlletra.json',
  },
  {
    id: 'dell-powerprotect-dd',
    domainId: 'backup',
    brand: 'Dell Technologies',
    deviceFamily: 'PowerProtect DD (DDOS)',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/dellPowerProtectDD.json',
  },
  {
    id: 'veeam-br',
    domainId: 'backup',
    brand: 'Veeam',
    deviceFamily: 'Backup & Replication',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/veeamBackup.json',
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
    id: 'nutanix-ahv',
    domainId: 'virtualization',
    brand: 'Nutanix',
    deviceFamily: 'AHV / Prism Central & Element',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/nutanixAhv.ts',
  },
  {
    id: 'ms-hyperv',
    domainId: 'virtualization',
    brand: 'Microsoft',
    deviceFamily: 'Hyper-V / SCVMM',
    status: 'coming_soon',
    expectedBlueprintFile: 'src/data/blueprints/hyperV.ts',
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
