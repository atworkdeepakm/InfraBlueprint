import pureFlashArrayJson from './blueprints/pureFlashArray.json';
import dellNetWorkerJson from './blueprints/dellNetWorker.json';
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
    active: false,
    description: 'Bare-metal servers, blade chassis, RHEL/Linux, and Windows Server hosts.',
    plannedDevices: ['Cisco UCS', 'HPE Synergy / iLO', 'Dell PowerEdge iDRAC', 'RHEL / Windows'],
  },
  {
    id: 'virtualization',
    label: 'Virtualization',
    shortLabel: 'Virtualization',
    active: false,
    description: 'Hypervisors, clusters, datastores, vSwitches, and VM placement.',
    plannedDevices: ['VMware vSphere / vCenter', 'Nutanix AHV', 'Red Hat OpenShift Virt'],
  },
  {
    id: 'network_san',
    label: 'Network & SAN Switches',
    shortLabel: 'Network & SAN',
    active: false,
    description: 'Fibre Channel directors, zoning fabrics, and Ethernet leaf/spine switches.',
    plannedDevices: ['Brocade FOS', 'Cisco MDS NX-OS', 'Cisco Nexus / Arista EOS'],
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

// Drop-in blueprint catalog: add Device #2..#35 JSON imports here with zero UI changes.
export const BLUEPRINTS: DeviceBlueprint[] = [
  pureFlashArrayJson as DeviceBlueprint,
  dellNetWorkerJson as DeviceBlueprint,
];

export const ROADMAP_DEVICES: RoadmapDeviceStub[] = [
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
];

export function getBlueprintById(deviceId: string): DeviceBlueprint {
  return BLUEPRINTS.find((bp) => bp.id === deviceId) ?? BLUEPRINTS[0];
}

export function getBlueprintsForDomain(domainId: DomainId): DeviceBlueprint[] {
  return BLUEPRINTS.filter((bp) => bp.domainId === domainId);
}
