import type { DeviceBlueprint } from '../../types/blueprint';

const UNITY_SYNTH_BASIC_SYS_INFO = JSON.stringify(
  {
    '@base': 'https://192.0.2.78/api/types/basicSystemInfo/instances',
    updated: '2026-12-03T04:30:00.000Z',
    entries: [
      {
        content: {
          id: '0',
          model: 'Unity XT 480F',
          name: 'UNITY-XT-01',
          softwareVersion: '5.5.5.0.5.073',
          apiVersion: '5.5',
          earliestApiVersion: '4.0',
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_SYSTEM = JSON.stringify(
  {
    '@base': 'https://192.0.2.78/api/types/system/instances',
    updated: '2026-12-03T04:30:01.000Z',
    entries: [
      {
        content: {
          id: '0',
          name: 'UNITY-XT-01',
          model: 'Unity XT 480F',
          serialNumber: 'CKM002600001',
          health: {
            value: 5,
            descriptionIds: ['ALRT_COMPONENT_OK'],
            descriptions: ['The system is operating normally.'],
          },
          isAutoFailbackEnabled: true,
          macAddress: '00:60:16:aa:bb:01',
          internalModel: 'OBERON_ALL_FLASH_480F',
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_SYSTEM_CAPACITY = JSON.stringify(
  {
    '@base': 'https://192.0.2.78/api/types/systemCapacity/instances',
    updated: '2026-12-03T04:30:02.000Z',
    entries: [
      {
        content: {
          id: '0',
          sizeFree: 26388279066624,
          sizeTotal: 43980465111040,
          sizeUsed: 17592186044416,
          sizeSubscribed: 21990232555520,
          sizePreallocated: 2199023255552,
          dataReductionRatio: 2.84,
          dataReductionPercent: 64.79,
          dataReductionSizeSaved: 14843406974976,
          overallEfficiencyRatio: 3.12,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_SW_VERSIONS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: '0',
          version: '5.5.5.0.5.073',
          revision: 73,
          releaseDate: '2026-10-15T00:00:00.000Z',
          fullVersion: 'Unity Operating Environment (OE) 5.5.5.0.5.073',
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_LICENSES = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'UNISPHERE_BASE',
          name: 'Unisphere Management Base (.XML)',
          isInstalled: true,
          isValid: true,
          isPermanent: true,
          expires: null,
          version: '5.5',
        },
      },
      {
        content: {
          id: 'REPLICATION_NATIVE',
          name: 'Native Sync & Async Replication',
          isInstalled: true,
          isValid: true,
          isPermanent: true,
          expires: null,
          version: '5.5',
        },
      },
      {
        content: {
          id: 'UNIFIED_FILE_PROTOCOLS',
          name: 'SMB / NFS Unified File Protocols',
          isInstalled: true,
          isValid: true,
          isPermanent: true,
          expires: null,
          version: '5.5',
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_SPS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'spa',
          name: 'SP A',
          health: { value: 5, descriptions: ['SP A is operating normally.'] },
          serialNumber: 'CF22600001',
          partNumber: '110-499-104C',
          model: 'Unity XT 480F SP',
          memorySize: 103079215104,
          isRescueMode: false,
          needsReplacement: false,
        },
      },
      {
        content: {
          id: 'spb',
          name: 'SP B',
          health: { value: 5, descriptions: ['SP B is operating normally.'] },
          serialNumber: 'CF22600002',
          partNumber: '110-499-104C',
          model: 'Unity XT 480F SP',
          memorySize: 103079215104,
          isRescueMode: false,
          needsReplacement: false,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_ENCLOSURES = JSON.stringify(
  {
    dpe: {
      entries: [
        {
          content: {
            id: 'dpe_0',
            name: 'DPE',
            model: 'Unity XT 25x2.5 DPE',
            serialNumber: 'CKM002600001',
            partNumber: '100-564-888-02',
            health: { value: 5, descriptions: ['The enclosure is operating normally.'] },
            slotNumber: 0,
            bus: 0,
          },
        },
      ],
    },
    dae: {
      entries: [
        {
          content: {
            id: 'dae_0_1',
            name: 'DAE 0 1',
            model: '25 Drive 2.5" SAS DAE',
            serialNumber: 'CF22600099',
            partNumber: '100-565-204-01',
            health: { value: 5, descriptions: ['The enclosure is operating normally.'] },
            slotNumber: 1,
            bus: 0,
          },
        },
      ],
    },
  },
  null,
  2,
);

const UNITY_SYNTH_DISKS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'dpe_disk_0',
          name: 'DPE Disk 0',
          slotNumber: 0,
          tierType: 'EXTREME_PERFORMANCE',
          diskTechnology: 'SAS_FLASH_3',
          size: 2065341186048,
          rawSize: 2100405305344,
          rpm: 0,
          vendorSize: 1920000000000,
          model: 'HUSMR7619BDP301',
          manufacturer: 'HGST',
          emcSerialNumber: 'S3X26000001',
          firmwareVersion: 'C410',
          health: { value: 5, descriptions: ['The disk is operating normally.'] },
          pool: { id: 'pool_1' },
        },
      },
      {
        content: {
          id: 'dpe_disk_1',
          name: 'DPE Disk 1',
          slotNumber: 1,
          tierType: 'EXTREME_PERFORMANCE',
          diskTechnology: 'SAS_FLASH_3',
          size: 2065341186048,
          rawSize: 2100405305344,
          rpm: 0,
          vendorSize: 1920000000000,
          model: 'HUSMR7619BDP301',
          manufacturer: 'HGST',
          emcSerialNumber: 'S3X26000002',
          firmwareVersion: 'C410',
          health: { value: 5, descriptions: ['The disk is operating normally.'] },
          pool: { id: 'pool_1' },
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_POOLS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'pool_1',
          name: 'Pool_NVMe_Flash_01',
          description: 'Unified All-Flash Dynamic Pool (RAID 5 4+1)',
          type: 2,
          typeLabel: 'Dynamic',
          health: { value: 5, descriptions: ['The storage pool is operating normally.'] },
          sizeFree: 26388279066624,
          sizeTotal: 43980465111040,
          sizeUsed: 17592186044416,
          sizeSubscribed: 21990232555520,
          dataReductionRatio: 2.84,
          dataReductionPercent: 64.79,
          alertThreshold: 80,
          isFASTCacheEnabled: false,
          isAllFlash: true,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_LUNS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'sv_1',
          name: 'LUN-VMFS-01',
          description: 'VMware vSphere Datastore LUN',
          type: 'GenericStorage',
          wwn: '60:06:01:60:12:34:56:00:a1:b2:c3:d4:e5:f6:00:01',
          health: { value: 5, descriptions: ['The LUN is operating normally.'] },
          sizeTotal: 4398046511104,
          sizeAllocated: 1932735283200,
          sizeUsed: 1932735283200,
          isThinEnabled: true,
          isDataReductionEnabled: true,
          pool: { id: 'pool_1', name: 'Pool_NVMe_Flash_01' },
          defaultNode: 0,
          currentNode: 0,
          hostAccess: [{ host: { id: 'Host_1', name: 'ESXI-PROD-01' }, hlu: 0, accessMask: 1 }],
          snapCount: 2,
          isReplicationDestination: false,
        },
      },
      {
        content: {
          id: 'sv_2',
          name: 'LUN-SQL-01',
          description: 'SQL Server Production Data (Trespassed Check Example)',
          type: 'Standalone',
          wwn: '60:06:01:60:12:34:56:00:a1:b2:c3:d4:e5:f6:00:02',
          health: { value: 5, descriptions: ['The LUN is operating normally.'] },
          sizeTotal: 2199023255552,
          sizeAllocated: 1099511627776,
          sizeUsed: 1099511627776,
          isThinEnabled: true,
          isDataReductionEnabled: true,
          pool: { id: 'pool_1', name: 'Pool_NVMe_Flash_01' },
          defaultNode: 1,
          currentNode: 0,
          hostAccess: [{ host: { id: 'Host_2', name: 'SQL-PROD-01' }, hlu: 1, accessMask: 1 }],
          snapCount: 1,
          isReplicationDestination: false,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_SNAPS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: '38654705665',
          name: 'SNAP-VMFS-01-DAILY',
          storageResource: { id: 'sv_1', name: 'LUN-VMFS-01' },
          lun: { id: 'sv_1', name: 'LUN-VMFS-01' },
          filesystem: null,
          creationTime: '2026-12-03T02:00:00.000Z',
          expirationTime: '2026-12-10T02:00:00.000Z',
          size: 4398046511104,
          state: 2,
          isReadOnly: true,
          isAutoDelete: true,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_HOSTS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'Host_1',
          name: 'ESXI-PROD-01',
          description: 'VMware ESXi 8.0 Compute Host',
          type: 1,
          osType: 'VMware ESXi 8.0',
          health: { value: 5, descriptions: ['The host is operating normally.'] },
          fcHostInitiators: [{ id: 'HostInitiator_1' }],
          iscsiHostInitiators: [{ id: 'HostInitiator_2' }],
          hostLUNs: [{ id: 'Host_1_sv_1_prod' }],
          hostIPPorts: [{ id: 'HostIPPort_1', address: '192.0.2.151' }],
        },
      },
      {
        content: {
          id: 'Host_2',
          name: 'SQL-PROD-01',
          description: 'Microsoft SQL Server Windows 2022',
          type: 1,
          osType: 'Windows Server 2022',
          health: { value: 5, descriptions: ['The host is operating normally.'] },
          fcHostInitiators: [{ id: 'HostInitiator_3' }],
          iscsiHostInitiators: [],
          hostLUNs: [{ id: 'Host_2_sv_2_prod' }],
          hostIPPorts: [{ id: 'HostIPPort_2', address: '192.0.2.152' }],
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_HOST_INITIATORS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'HostInitiator_1',
          type: 1,
          typeLabel: 'FC',
          initiatorId: '21:00:00:24:ff:31:d0:01',
          parentHost: { id: 'Host_1', name: 'ESXI-PROD-01' },
          health: { value: 5 },
          paths: [{ id: 'HostInitiator_1_spa_fc4' }],
        },
      },
      {
        content: {
          id: 'HostInitiator_2',
          type: 2,
          typeLabel: 'iSCSI',
          initiatorId: 'iqn.1998-01.com.vmware:esxi-prod-01',
          parentHost: { id: 'Host_1', name: 'ESXI-PROD-01' },
          health: { value: 5 },
          paths: [{ id: 'HostInitiator_2_iscsi_1' }],
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_HOST_INIT_PATHS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'HostInitiator_1_spa_fc4',
          initiator: { id: 'HostInitiator_1' },
          fcPort: { id: 'spa_fc4' },
          iscsiPortal: null,
          isLoggedIn: true,
        },
      },
      {
        content: {
          id: 'HostInitiator_2_iscsi_1',
          initiator: { id: 'HostInitiator_2' },
          fcPort: null,
          iscsiPortal: { id: 'if_1' },
          isLoggedIn: true,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_FC_PORTS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'spa_fc4',
          name: 'SP A FC Port 4',
          slotNumber: 4,
          wwn: '50:06:01:60:08:60:10:01',
          health: { value: 5 },
          currentSpeed: 32,
          requestedSpeed: 0,
          availableSpeeds: [8, 16, 32],
          storageProcessor: { id: 'spa' },
          isLinkUp: true,
        },
      },
      {
        content: {
          id: 'spb_fc4',
          name: 'SP B FC Port 4',
          slotNumber: 4,
          wwn: '50:06:01:60:08:60:10:09',
          health: { value: 5 },
          currentSpeed: 32,
          requestedSpeed: 0,
          availableSpeeds: [8, 16, 32],
          storageProcessor: { id: 'spb' },
          isLinkUp: true,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_ETH_PORTS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'spa_eth2',
          name: 'SP A Ethernet Port 2',
          macAddress: '00:60:16:aa:bb:10',
          health: { value: 5 },
          speed: 25000,
          mtu: 9000,
          isLinkUp: true,
          storageProcessor: { id: 'spa' },
          portNumber: 2,
        },
      },
      {
        content: {
          id: 'spb_eth2',
          name: 'SP B Ethernet Port 2',
          macAddress: '00:60:16:aa:bb:20',
          health: { value: 5 },
          speed: 25000,
          mtu: 9000,
          isLinkUp: true,
          storageProcessor: { id: 'spb' },
          portNumber: 2,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_ISCSI_PORTALS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'if_1',
          ipAddress: '192.0.2.178',
          netmask: '255.255.255.0',
          gateway: '192.0.2.1',
          vlanId: 110,
          iscsiNode: { id: 'iscsi_node_spa', name: 'iqn.1992-04.com.emc:cx.ckm002600001.a0' },
          ethernetPort: { id: 'spa_eth2' },
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_NAS_SERVERS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'nas_1',
          name: 'NAS-CORP-01',
          health: { value: 5, descriptions: ['The NAS server is operating normally.'] },
          homeSP: { id: 'spa' },
          currentSP: { id: 'spa' },
          pool: { id: 'pool_1' },
          isReplicationDestination: false,
          isMultiProtocolEnabled: true,
          fileInterfaces: [{ id: 'if_nas_1', ipAddress: '192.0.2.180' }],
          cifsServer: [{ id: 'cifs_1', domain: 'corp.example.com' }],
          nfsServer: { id: 'nfs_1', nfsv4Enabled: true },
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_FILESYSTEMS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'fs_1',
          name: 'FS-FINANCE-01',
          description: 'Corporate Finance Multi-Protocol Share',
          health: { value: 5, descriptions: ['The file system is operating normally.'] },
          nasServer: { id: 'nas_1' },
          pool: { id: 'pool_1' },
          sizeTotal: 10995116277760,
          sizeUsed: 4398046511104,
          sizeAllocated: 4837851162214,
          isThinEnabled: true,
          isDataReductionEnabled: true,
          supportedProtocols: 2,
          cifsShare: [{ id: 'SMBShare_1' }],
          nfsShare: [{ id: 'NFSShare_1' }],
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_CIFS_NFS_SHARES = JSON.stringify(
  {
    cifsShare: {
      entries: [
        {
          content: {
            id: 'SMBShare_1',
            name: 'finance',
            path: '/',
            filesystem: { id: 'fs_1' },
            isEncryptionEnabled: true,
            isContinuousAvailabilityEnabled: true,
          },
        },
      ],
    },
    nfsShare: {
      entries: [
        {
          content: {
            id: 'NFSShare_1',
            name: 'finance_nfs',
            path: '/',
            filesystem: { id: 'fs_1' },
            defaultAccess: 0,
            readOnlyHosts: [],
            readWriteHosts: [{ id: 'Host_1' }],
          },
        },
      ],
    },
  },
  null,
  2,
);

const UNITY_SYNTH_REPLICATION = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'rep_1',
          name: 'REP-VMFS-01-DR',
          replicationResourceType: 1,
          srcResourceId: 'sv_1',
          dstResourceId: 'sv_101',
          remoteSystem: { id: 'RS_1', name: 'UNITY-DR-02' },
          status: 0,
          syncState: 1,
          maxTimeOutOfSync: 900,
          lastSyncTime: '2026-12-03T04:20:00.000Z',
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_ALERTS = JSON.stringify(
  {
    entries: [
      {
        content: {
          id: 'alert_104',
          timestamp: '2026-12-03T01:15:00.000Z',
          severity: 4,
          component: { id: 'sv_2', name: 'LUN-SQL-01' },
          message: 'LUN-SQL-01 is running on non-default Storage Processor SP A (default: SP B).',
          state: 1,
          isAcknowledged: false,
        },
      },
    ],
  },
  null,
  2,
);

const UNITY_SYNTH_COLLECTION_DATE = JSON.stringify(
  {
    collected_at_utc: '2026-12-03T04:30:05Z',
    unisphere_host: '192.0.2.78',
    array_name: 'UNITY-XT-01',
    model: 'Unity XT 480F',
    serial_number: 'CKM002600001',
    unity_oe: '5.5.5.0.5.073',
    method: 'unity_rest',
  },
  null,
  2,
);

export const dellUnityXtBlueprint: DeviceBlueprint = {
  id: 'dell-unity-xt',
  domainId: 'storage_san',
  brand: 'Dell Technologies',
  deviceFamily: 'Unity XT / Unity Family',
  architectureSummary:
    'Single-array Dell Unity XT & Unity Family Unified SAN Block & File (SMB/NFS) collection over Unisphere REST API (HTTPS TCP 443, mandatory X-EMC-REST-CLIENT: true header, explicit fields= lists without invalid ?fields=*, EMC-CSRF-TOKEN + session cookie, and mandatory POST /api/types/loginSessionInfo/action/logout) or official uemcli using the least-privilege operator role.',
  lastVerifiedDate: '2026-12-03',
  verificationBadge: 'Dell Unisphere REST 3028 · KB 000020641 · KB 000022794 Verified',
  honestLimitations: [
    'Header X-EMC-REST-CLIENT: true Is Mandatory on Every Request: Omitting this custom header causes Unity ECOM to reject requests with HTTP 400/406 even with valid Basic Auth credentials.',
    'No ?fields=* Wildcard (Explicit fields= Required): Calling GET /api/types/lun/instances without an explicit comma-separated fields=... query returns only {"id": "sv_1"} with zero attributes.',
    'Mandatory CSRF Logout (POST /api/types/loginSessionInfo/action/logout): Capture EMC-CSRF-TOKEN from GET /api/types/loginSessionInfo/instances response headers and always POST /logout with that token + cookie inside finally:.',
    '3-Layer Capacity Separation & entries[].content Wrapper: Capacity values arrive in raw Bytes (/ 1024^3 = GiB) wrapped under entries[].content. Never sum disks + pools + luns + filesystems together.',
    'Check SP Trespass (currentNode != defaultNode & currentSP != homeSP): Comparing LUN currentNode vs defaultNode and NAS server currentSP vs homeSP catches trespassed workloads prior to migration.',
    'Unity OE 5.5.x TLS 1.2 & .XML Licenses + uemcli Password Rules: Unity OE 5.5 enforces TLS 1.2+ (5.5.3+ requires .XML licenses); avoid shell characters (#!?|$*[]{}"\'&) in operator passwords to prevent uemcli error 0x6000068.',
  ],
  clientChecklistHeader: 'Dell Unity XT / Unity Family — Pre-Collection Prerequisites',
  clientSetupStepsMarkdown: `Dell Unity XT / Unity Family — Read-Only Collection Prerequisites
===============================================================================

Target Endpoint: Unisphere Management IP / FQDN (https://192.0.2.78 / UNITY-XT-01)
Required Port: HTTPS TCP 443 (TLS 1.2+ mandatory on Unity OE 5.5.x)
Least-Privilege Role: operator (Built-in read-only monitoring role — Dell KB 000022794)
Auth Flow (REST): Basic Auth GET /api/types/loginSessionInfo/instances + X-EMC-REST-CLIENT: true -> capture EMC-CSRF-TOKEN + cookie -> explicit fields= GETs -> POST /api/types/loginSessionInfo/action/logout

1. Create Read-Only Operator Account:
   uemcli -d 192.0.2.78 -u Local/admin -p <AdminPass> /user/account create -name collector_ro -role operator -type local -passwd "<StrongPass>"
2. Avoid #!?|$*[]\\{}"'& characters in passwords to prevent uemcli error 0x6000068.`,

  prerequisiteSummary: {
    targetLabel: 'Target Endpoint',
    targetValue: 'Unisphere Management IP / FQDN',
    targetSub: 'Floating Unisphere Management IP (e.g., 192.0.2.78 / UNITY-XT-01) serving ECOM REST API & uemcli.',
    roleLabel: 'Least-Privilege Role',
    roleValue: 'operator',
    neverRolesLabel: 'Never administrator / service',
    roleSub: 'Built-in read-only monitoring role (Dell KB 000022794).',
    portSummaryByMethod: {
      unity_rest: {
        title: 'HTTPS TCP 443',
        sub: 'Collector Host -> Unisphere Management IP (TLS 1.2+ mandatory on Unity OE 5.5+).',
      },
      uemcli: {
        title: 'HTTPS TCP 443 (uemcli)',
        sub: 'Requires Dell Unisphere CLI client installed on jump host -> Unisphere Management IP TCP 443.',
      },
      web_ui: {
        title: 'HTTPS TCP 443 (HTML5 UI)',
        sub: 'Browser -> https://192.0.2.78 Unisphere HTML5 Web Console.',
      },
    },
    authSummaryByMethod: {
      unity_rest: {
        title: 'X-EMC-REST-CLIENT + EMC-CSRF-TOKEN',
        sub: 'Basic Auth GET /api/types/loginSessionInfo/instances -> save cookie + EMC-CSRF-TOKEN -> POST /logout.',
      },
      uemcli: {
        title: '-u Local/collector_ro -p <PASS>',
        sub: 'Unisphere CLI credentials over HTTPS 443 (operator role).',
      },
      web_ui: {
        title: 'Browser Session',
        sub: 'Sign in as Local/collector_ro (Operator read-only role) for visual verification & CSV exports.',
      },
    },
  },

  methodRequirements: {
    unity_rest: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Unisphere Management IP / FQDN',
      targetSub: 'Floating Unisphere Management IP (e.g., 192.0.2.78 / UNITY-XT-01) serving Unisphere ECOM REST.',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Collector Host -> Unisphere Management IP (TLS 1.2+ mandatory on Unity OE 5.5+).',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'operator',
      neverRolesLabel: 'Never administrator / service',
      roleSub: 'Built-in read-only monitoring role (Dell KB 000022794).',
      authTitle: 'X-EMC-REST-CLIENT + EMC-CSRF-TOKEN',
      authSub:
        'Basic Auth -> GET /api/types/loginSessionInfo/instances + X-EMC-REST-CLIENT: true -> save cookie & EMC-CSRF-TOKEN -> POST /api/types/loginSessionInfo/action/logout.',
      setupSummary:
        'Create a read-only operator account in Unisphere UI or uemcli, then verify curl Login -> GET with explicit fields= -> CSRF Logout.',
      setupOptions: [
        {
          id: 'unity_gui',
          tabLabel: 'Unisphere Web UI — ~2 mins',
          kind: 'gui',
          codeBlockLabel: 'Password Hygiene & Role Note',
          steps: [
            'Open https://<Unity_Mgmt_IP> (e.g., https://192.0.2.78) as admin.',
            'Navigate to Settings (Gear Icon) -> Users and Groups -> User Management -> + (Add).',
            'Create Local user collector_ro, assign Role = Operator (Read-Only), and set a strong password avoiding shell special characters (#!?|$*[]\\{}"\'&).',
            'Click Finish and share the Unisphere Management IP/FQDN + collector_ro credentials (HTTPS TCP 443).',
          ],
          codeBlock: `# Role Required (Dell KB 000022794): operator (Read-Only)
# Avoid special chars in password: #!?|$*[]\\{}"'& (prevents uemcli error 0x6000068)
# TLS 1.2+ is mandatory on Unity OE 5.5.x`,
        },
        {
          id: 'unity_uemcli_user',
          tabLabel: 'uemcli User Creation — Exact Syntax',
          kind: 'cli',
          codeBlockLabel: 'Create Read-Only operator Account via uemcli',
          steps: [
            'From a jump host with Dell Unisphere CLI (uemcli) installed, run /user/account create as Local/admin.',
            'Confirm -role operator and -type local are specified cleanly with HTTPS TCP 443 open.',
          ],
          codeBlock: `uemcli -d <Unity_Mgmt_IP> -u Local/admin -p <AdminPass> /user/account create -name collector_ro -role operator -type local -passwd "<StrongPass>"`,
        },
      ],
      verifyTabLabel: '1-Minute Verification Test — curl Login -> GET -> Logout',
      verifyProbes: [
        {
          label: '1. Unauthenticated basic identity check (must pass X-EMC-REST-CLIENT: true)',
          command:
            'curl -sk -H "X-EMC-REST-CLIENT: true" "https://<Unity_IP>/api/types/basicSystemInfo/instances?compact=true"',
        },
        {
          label: '2. Authenticate, save session cookie (-c unity_cookie.txt), and capture EMC-CSRF-TOKEN (-D -)',
          command:
            'curl -sk -D - -c unity_cookie.txt -u collector_ro -H "X-EMC-REST-CLIENT: true" "https://<Unity_IP>/api/types/loginSessionInfo/instances"',
        },
        {
          label: '3. Test LUN query WITH explicit fields= + mandatory CSRF POST logout',
          command:
            'curl -sk -b unity_cookie.txt -H "X-EMC-REST-CLIENT: true" "https://<Unity_IP>/api/types/lun/instances?compact=true&fields=id,name,wwn,sizeTotal,sizeAllocated"\ncurl -sk -X POST -b unity_cookie.txt -H "X-EMC-REST-CLIENT: true" -H "EMC-CSRF-TOKEN: <TOKEN>" "https://<Unity_IP>/api/types/loginSessionInfo/action/logout"',
        },
      ],
    },
    uemcli: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Unisphere Management IP',
      targetSub: 'Requires Dell Unisphere CLI (uemcli) binary installed on collector jump host -> 192.0.2.78.',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Official Dell Unisphere CLI (uemcli) communicates over HTTPS TCP 443 (TLS 1.2+ on OE 5.5+).',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'operator',
      neverRolesLabel: 'Never administrator / service',
      roleSub: 'All show -detail queries operate read-only under Local/collector_ro.',
      authTitle: '-u Local/collector_ro -p <PASS>',
      authSub: 'Pass -u Local/collector_ro -p <PASS>; avoid shell chars #!?|$*[]\\{}"\'& to prevent error 0x6000068.',
      setupSummary:
        'Install Dell Unisphere CLI (uemcli), configure certificate verification behavior with setlevel.sh, and test read-only /sys/general show.',
      setupOptions: [
        {
          id: 'unity_uemcli_setup',
          tabLabel: 'Unisphere CLI (uemcli) Client & Cert Setup (~3 mins)',
          kind: 'cli',
          codeBlockLabel: 'uemcli Install & Security Level Setup',
          steps: [
            'Install Dell Unisphere CLI (uemcli) on the Linux or Windows jump host.',
            'Provision Local user collector_ro with -role operator via /user/account create or Unisphere UI.',
            'Configure Unisphere certificate verification mode (setlevel.sh low or import array TLS cert into uemcli trust store).',
            'Ensure password excludes #!?|$*[]\\{}"\'& shell metacharacters so uemcli does not fail with 0x6000068.',
          ],
          codeBlock: `# Create operator user if not yet provisioned:
uemcli -d 192.0.2.78 -u Local/admin -p <AdminPass> /user/account create -name collector_ro -role operator -type local -passwd "<StrongPass>"

# Linux jump host cert verification level (when using self-signed array cert):
sudo /opt/emc/uemcli/bin/setlevel.sh low`,
        },
      ],
      verifyTabLabel: '1-Minute uemcli Verification',
      verifyProbes: [
        {
          label: 'Verify read-only uemcli handshake & system details over HTTPS 443',
          command:
            'uemcli -d 192.0.2.78 -u Local/collector_ro -p "<PASS>" /sys/general show -detail',
        },
        {
          label: 'Verify CSV table output flag (-output csv) works cleanly',
          command:
            'uemcli -d 192.0.2.78 -u Local/collector_ro -p "<PASS>" /stor/prov/luns/lun show -output csv',
        },
      ],
    },
    web_ui: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Unisphere Management IP',
      targetSub: 'Open https://192.0.2.78 in a modern browser (TLS 1.2+ enabled).',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Admin / Engineer Browser -> Unisphere HTML5 Web Console (HTTPS TCP 443).',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'operator',
      neverRolesLabel: 'Never administrator / service',
      roleSub: 'Unisphere HTML5 UI hides create/modify/delete actions for Operator users.',
      authTitle: 'Browser Session',
      authSub: 'Interactive HTML5 Web UI login using Local/collector_ro (Operator role).',
      setupSummary:
        'Verify Operator browser sign-in to Unisphere HTML5 UI and confirm table CSV export access.',
      setupOptions: [
        {
          id: 'unity_webui_setup',
          tabLabel: 'Unisphere HTML5 Web Console (~2 mins)',
          kind: 'gui',
          steps: [
            'Provision Local user collector_ro with Role = Operator under Settings -> Users and Groups -> User Management.',
            'Sign in at https://<Unity_Mgmt_IP> (e.g., https://192.0.2.78) as collector_ro.',
            'Verify read-only access across System, Storage (Pools / Block / File), Access (Hosts / Initiators), and Events/Alerts CSV export menus.',
          ],
        },
      ],
      verifyTabLabel: '1-Minute Web UI Check',
      verifyProbes: [
        {
          label: 'Confirm Unisphere HTML5 HTTPS 443 console is reachable',
          command: 'curl -skI https://192.0.2.78/',
        },
      ],
    },
  },

  onboardingGuide: {
    cliFirst: false,
    guiTabLabel: 'Unisphere Web UI — ~2 mins',
    guiSteps: [
      'Open https://<Unity_Mgmt_IP> as admin.',
      'Navigate to Settings (Gear Icon) -> Users and Groups -> User Management -> + (Add).',
      'Create Local user collector_ro, Role = Operator (Read-Only), avoiding #!?|$*[]\\{}"\'& in passwords.',
    ],
    cliTabLabel: 'uemcli User Creation — Exact Syntax',
    cliSteps: ['Run /user/account create via uemcli over HTTPS 443.'],
    cliCodeBlock:
      'uemcli -d <Unity_Mgmt_IP> -u Local/admin -p <AdminPass> /user/account create -name collector_ro -role operator -type local -passwd "<StrongPass>"',
    verifyTabLabel: '1-Minute Verification Test',
    verifyProbes: [
      {
        label: 'Test Login -> LUN explicit fields -> Logout',
        command:
          'curl -sk -D - -c unity_cookie.txt -u collector_ro -H "X-EMC-REST-CLIENT: true" "https://192.0.2.78/api/types/loginSessionInfo/instances"',
      },
    ],
    plainTextGuide: `Dell Unity XT — Unisphere operator Role Onboarding:
uemcli -d 192.0.2.78 -u Local/admin -p <AdminPass> /user/account create -name collector_ro -role operator -type local -passwd "<StrongPass>"`,
  },

  authFlowBannerByMethod: {
    unity_rest:
      'Unisphere REST Auth Flow: Basic Auth GET /api/types/loginSessionInfo/instances (X-EMC-REST-CLIENT: true) -> capture EMC-CSRF-TOKEN + session cookie -> explicit fields= GETs (per_page=1000) -> mandatory POST /api/types/loginSessionInfo/action/logout.',
    uemcli:
      'Dell uemcli Runbook: Execute read-only uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> ... show -detail (or -output csv) over HTTPS 443.',
    web_ui:
      'Unisphere HTML5 Web UI Runbook: Sign in at https://192.0.2.78 as collector_ro (Operator) for visual verification & table CSV exports.',
  },

  infraSwimlanes: [
    {
      title: 'Out-of-Band Control & Unisphere ECOM Service Plane',
      accent: 'indigo',
      blocks: [
        {
          id: 'unity_collector',
          title: 'Collector Script (Python REST)',
          subtitle: '2 Files · unity_endpoints.txt + collect_unity_api.py',
          detail:
            'Sends X-EMC-REST-CLIENT: true, keeps session cookie + EMC-CSRF-TOKEN, passes explicit fields=, and logs out in finally:.',
          accent: 'indigo',
        },
        {
          id: 'unity_ecom',
          title: 'Unisphere Management IP (ECOM)',
          subtitle: '192.0.2.78 · HTTPS TCP 443 · operator role',
          detail:
            'Floating management VIP serving /api/types/* REST endpoints, uemcli over HTTPS 443, and Unisphere HTML5 UI.',
          accent: 'emerald',
        },
        {
          id: 'unity_oe',
          title: 'Unity OE 5.5.x Control Plane',
          subtitle: 'REST /api/types/* & UEMCLI · TLS 1.2+',
          detail:
            'Requires TLS 1.2+ and .XML license format on Unity OE 5.5.3+. Checks EOSS dates (5.4.1 Dec 2026 / 5.3.1 Oct 2026).',
          accent: 'indigo',
        },
      ],
    },
    {
      title: 'Dual-SP Unified Storage Core (Active-Active SP A / SP B + Dynamic Pools)',
      accent: 'slate',
      blocks: [
        {
          id: 'unity_sp',
          title: 'Active-Active Storage Processors (SP A & SP B)',
          subtitle: 'storageProcessor · Check LUN & NAS Trespass',
          detail:
            'Compare defaultNode vs currentNode on LUNs and homeSP vs currentSP on NAS servers to catch non-optimal SP ownership.',
          accent: 'slate',
        },
        {
          id: 'unity_enc',
          title: 'DPE + DAE Enclosures & Physical Drives',
          subtitle: 'dpe + dae + disk · SAS Flash / NVMe / NL-SAS',
          detail:
            'Captures hardware FRUs, slot numbers, disk tiers, raw vs usable Bytes, and drive firmware revisions.',
          accent: 'slate',
        },
        {
          id: 'unity_pool',
          title: 'Dynamic / Traditional Pools + Data Reduction',
          subtitle: 'pool · Inline Compression & Dedupe',
          detail:
            'All capacity fields are reported in raw Bytes (/ 1024^3 = GiB). Keep Pools separate from Disks, LUNs, and File Systems.',
          accent: 'emerald',
        },
      ],
    },
    {
      title: 'Unified SAN Block, NAS File & Replication Plane',
      accent: 'cyan',
      blocks: [
        {
          id: 'unity_block',
          title: 'Block: LUNs + Snapshots + Host Access (HLU)',
          subtitle: 'FC Target Ports · iSCSI Portals · hosts & initiators',
          detail:
            'Correlates LUN hostAccess[] HLU mappings with FC WWPNs / iSCSI IQNs and logged-in hostInitiatorPath records.',
          accent: 'cyan',
        },
        {
          id: 'unity_file',
          title: 'File: NAS Servers -> File Systems -> Shares',
          subtitle: 'SMB/CIFS Shares & NFS Exports · Ethernet Ports',
          detail:
            'Returns [] cleanly on Block-only deployments without failing collection.',
          accent: 'cyan',
        },
        {
          id: 'unity_repl',
          title: 'Native Async / Sync / MetroSync Replication',
          subtitle: 'replicationSession + alert + External EOL DB',
          detail:
            'Tracks RPO maxTimeOutOfSync, active alerts, and hardware/OE EOSS lifecycle status (Gen 1 Jul 2026 / XT AFA Jul 2030).',
          accent: 'indigo',
        },
      ],
    },
  ],

  hardwareTiers: [
    {
      id: 'unity-xt-afa',
      name: 'Unity XT All-Flash (380F / 480F / 680F / 880F)',
      shortName: 'Unity XT All-Flash',
      tagline: 'Unified All-Flash SAN/NAS · End of Sale Aug 1, 2025 · EOSS Jul 31, 2030 (Major PowerStore migration source)',
      mediaType: 'All-Flash SAS / NVMe SSD (Dynamic Pools + Inline Data Reduction)',
      targetWorkload: 'Enterprise VMware vSphere, SQL Server, Oracle & Unified SMB/NFS Consolidation',
      models: ['Unity XT 380F', 'Unity XT 480F', 'Unity XT 680F', 'Unity XT 880F'],
      rawCapacityRange: 'Up to 16 PB effective per dual-SP array',
      effectiveCapacityRange: 'Inline Data Reduction 2.5x–3.5x typical',
      protocols: ['FC (32G)', 'iSCSI (25G/10G)', 'SMB 3.x', 'NFS v3/v4.1', 'vVols'],
      typicalLatency: '< 0.5 ms',
      controllerArchitecture: 'Dual Active-Active Storage Processors (SP A / SP B) Unified Block & File',
      supportStatus: 'EOS Aug 1, 2025 · EOSS Jul 31, 2030',
    },
    {
      id: 'unity-xt-hybrid',
      name: 'Unity XT Hybrid (380 / 480 / 680 / 880)',
      shortName: 'Unity XT Hybrid',
      tagline: 'Unified Hybrid Flash/Spinning Disk · Active through EOSS Jan 31, 2033',
      mediaType: 'FAST VP Multi-Tier (SAS Flash + SAS 10K + NL-SAS HDD) + Optional FAST Cache',
      targetWorkload: 'Mixed Tier General Purpose Block LUNs & Multi-Protocol File Shares',
      models: ['Unity XT 380', 'Unity XT 480', 'Unity XT 680', 'Unity XT 880'],
      rawCapacityRange: 'Up to 16 PB raw multi-tier',
      effectiveCapacityRange: 'FAST VP auto-tiering + Flash Cache',
      protocols: ['FC (32G)', 'iSCSI (25G/10G)', 'SMB 3.x', 'NFS v3/v4.1'],
      typicalLatency: '1–5 ms (Tier dependent)',
      controllerArchitecture: 'Dual Active-Active Storage Processors (SP A / SP B) Unified Block & File',
      supportStatus: 'Active · EOSS Jan 31, 2033',
    },
    {
      id: 'unity-gen1-x50f',
      name: 'Unity Gen 1 / x50F (300–600 / 350F–650F)',
      shortName: 'Unity Gen 1 / x50F',
      tagline: 'Legacy Unified Array · EOSS passed Jul 31, 2026 · Runs Unity OE 5.x (High-priority US refresh target)',
      mediaType: 'All-Flash (350F–650F) & Hybrid (300–600)',
      targetWorkload: 'Aging Production SAN/NAS Workloads Prioritized for PowerStore Refresh',
      models: ['Unity 300/350F', 'Unity 400/450F', 'Unity 500/550F', 'Unity 600/650F'],
      rawCapacityRange: 'Up to 10 PB raw',
      effectiveCapacityRange: 'Legacy compression / FAST VP',
      protocols: ['FC (16G)', 'iSCSI (10G)', 'SMB', 'NFS'],
      typicalLatency: '1–4 ms',
      controllerArchitecture: 'Dual Active-Active Gen 1 Storage Processors (runs Unity OE 5.x)',
      supportStatus: 'EOSS Passed Jul 31, 2026',
    },
    {
      id: 'unity-vsa',
      name: 'UnityVSA (Virtual Storage Appliance)',
      shortName: 'UnityVSA',
      tagline: 'Software-defined Unity VM on ESXi · End of Security Support Dec 31, 2027',
      mediaType: 'Virtual Disks (VMDK) backed by VMware vSphere Datastores',
      targetWorkload: 'ROBO File/NAS Gateways, Dev/Test & Asynchronous DR Targets',
      models: ['UnityVSA Professional (4–50 TB)', 'UnityVSA Community (4 TB)', 'UnityVSA HA Dual-SP'],
      rawCapacityRange: 'Up to 50 TB licensed usable',
      effectiveCapacityRange: 'Single-SP or Dual-SP HA on ESXi',
      protocols: ['iSCSI', 'SMB 3.x', 'NFS v3/v4.1'],
      typicalLatency: 'Host datastore dependent',
      controllerArchitecture: 'Virtual Appliance on VMware ESXi (Single or Dual-SP HA)',
      supportStatus: 'EOSS Dec 31, 2027',
    },
  ],

  versions: [
    {
      id: 'unity-oe-5.5.4-5.5.5',
      label: 'Unity OE 5.5.4 – 5.5.5+ (5.5 SP4 / SP5)',
      shortLabel: 'Unity OE 5.5.4–5.5.5+',
      supportStatus: 'Current Active',
      restApiVersion: 'Unisphere REST v5.5',
      methodSupport: {
        unity_rest: { status: 'preferred', badge: 'Preferred · Full JSON' },
        uemcli: { status: 'fallback', badge: 'Fallback CLI' },
        web_ui: { status: 'fallback', badge: 'Visual / Manual CSV' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Current Active Unity OE Release Track (KB 000020641)',
        summary:
          '5.5.5.0.5.073 (Oct 2026, EOSS Oct 2028) & 5.5.4.0.5.037 (Dell Recommended Target Code, EOSS Mar 2028).',
        bullets: [
          'TLS 1.2+ is mandatory for Unisphere REST API and uemcli connections.',
          'Unity OE 5.5.3+ requires new .XML format license files (legacy .lic files must be regenerated prior to upgrade).',
        ],
      },
    },
    {
      id: 'unity-oe-5.5.0-5.5.3',
      label: 'Unity OE 5.5.0 – 5.5.3',
      shortLabel: 'Unity OE 5.5.0–5.5.3',
      supportStatus: 'Supported 5.5 Track',
      restApiVersion: 'Unisphere REST v5.5',
      methodSupport: {
        unity_rest: { status: 'preferred', badge: 'Preferred · Full JSON' },
        uemcli: { status: 'fallback', badge: 'Fallback CLI' },
        web_ui: { status: 'fallback', badge: 'Visual / Manual CSV' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Supported Unity OE 5.5 Maintenance Release Track',
        summary: 'TLS 1.2+ is mandatory for management sessions; 5.5.3+ requires .XML licenses.',
        bullets: [
          'Verify installed license format in licenses.json before planning NDU to 5.5.4/5.5.5+.',
        ],
      },
    },
    {
      id: 'unity-oe-5.4',
      label: 'Unity OE 5.4.x',
      shortLabel: 'Unity OE 5.4.x',
      supportStatus: 'EOSS Dec 31, 2026',
      restApiVersion: 'Unisphere REST v5.4',
      methodSupport: {
        unity_rest: { status: 'preferred', badge: 'Preferred · Full JSON' },
        uemcli: { status: 'fallback', badge: 'Fallback CLI' },
        web_ui: { status: 'fallback', badge: 'Visual / Manual CSV' },
      },
      deltaAlert: {
        severity: 'warning',
        title: 'Lifecycle Notice — Unity OE 5.4.1 EOSS Dec 31, 2026',
        summary: '5.4.1 reaches End of Service Support (EOSS) on Dec 31, 2026 — schedule NDU to 5.5.4/5.5.5+.',
        bullets: [
          'Unisphere REST API & uemcli schemas remain 100% supported for collection with zero unmapped fields.',
          'Verify .XML license readiness and SP non-trespassed health prior to upgrading to Unity OE 5.5.x.',
        ],
      },
    },
    {
      id: 'unity-oe-5.3-older',
      label: 'Unity OE 5.3.x & Older (5.0 – 5.3)',
      shortLabel: 'Unity OE 5.0–5.3',
      supportStatus: 'EOSS Passed Oct 31, 2026',
      restApiVersion: 'Unisphere REST v5.0–5.3',
      methodSupport: {
        unity_rest: { status: 'preferred', badge: 'Preferred · Full JSON' },
        uemcli: { status: 'fallback', badge: 'Fallback CLI' },
        web_ui: { status: 'fallback', badge: 'Visual / Manual CSV' },
      },
      deltaAlert: {
        severity: 'critical',
        title: 'CRITICAL EOSS ALERT — Unity OE 5.3.1 Passed EOSS Oct 31, 2026',
        summary:
          '5.3.1 passed End of Service Support on Oct 31, 2026; arrays below 5.1 require an intermediate hop to 5.4.1 before upgrading to 5.5.',
        bullets: [
          'Flag in migration assessment: verify whether array hardware (Gen 1 vs XT) permits 5.5 upgrade or requires replacement.',
          'All Unisphere REST explicit fields= queries work cleanly on Unity OE 5.0–5.3.',
        ],
      },
    },
  ],

  collectionMethods: [
    {
      id: 'unity_rest',
      label: 'Unisphere Management REST API',
      shortLabel: 'Unisphere REST API',
      priorityRank: 1,
      transport: 'HTTPS TCP 443 (JSON · X-EMC-REST-CLIENT: true)',
      outputFormat: 'Normalized Unity JSON (22 Resource Endpoints)',
      automationReadiness: 'Full Automation · 2-File Python Bundle',
      attributeCoverage: '100% Block, File/NAS, Initiators, Ports & HW',
      limitations:
        'Requires X-EMC-REST-CLIENT: true header, explicit fields= query (never ?fields=*), and CSRF POST logout.',
      bestWhenHint:
        'Best when Python 3 has HTTPS 443 access to Unisphere — zero Dell client binaries needed, full JSON schema with explicit fields= & CSRF session cleanup.',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote: 'Python 3 standard library only (zero external packages; handles cookies + EMC-CSRF-TOKEN)',
        supportedLanguages: ['python'],
        scriptPreset: 'unity_rest_py',
      },
    },
    {
      id: 'uemcli',
      label: 'Unisphere CLI (uemcli)',
      shortLabel: 'Unisphere CLI (uemcli)',
      priorityRank: 2,
      transport: 'HTTPS TCP 443 (Dell uemcli Binary)',
      outputFormat: 'Detail Text (-detail) or CSV (-output csv)',
      automationReadiness: 'Manual Runbook · Jump Host CLI',
      attributeCoverage: '100% Parity with Unisphere REST',
      limitations: 'Requires Dell Unisphere CLI (uemcli) installed on jump host; avoid shell chars in passwords (0x6000068).',
      bestWhenHint:
        'Best when Dell Unisphere CLI (uemcli) is already installed on an approved jump host and custom Python scripts cannot run.',
      scriptConfig: {
        mode: 'manual-runbook',
        preferredLanguageNote: 'Runbook only — zero collector scripts needed (use uemcli -detail or -output csv flags).',
        runbookSteps: [
          'Verify collector_ro account exists with -role operator (Local/collector_ro) and HTTPS TCP 443 is open to 192.0.2.78.',
          'Configure certificate verification once on jump host (e.g., setlevel.sh low on Linux if array uses self-signed TLS certs).',
          'Run read-only /sys/general show -detail, /sys/soft/ver show, and /sys/lic show to record model, serial, Unity OE, and licenses.',
          'Capture hardware & storage pools via /env/sp show -detail, /env/disk show -detail, and /stor/config/pool show -detail.',
          'Export Block & Unified File topology via /stor/prov/luns/lun show -detail, /stor/prov/fs show -detail, /net/nas/server show -detail, and SMB/NFS shares (add -output csv when tabular CSV is desired).',
          'Capture SAN host/HLU mappings, ports, replication & alerts via /remote/host show -detail, /remote/host/hlu show -detail, /net/port/fc show -detail, /net/port/eth show -detail, /prot/rep/session show -detail, and /event/alert show.',
        ],
      },
    },
    {
      id: 'web_ui',
      label: 'Unisphere HTML5 Web UI',
      shortLabel: 'Unisphere Web UI',
      priorityRank: 3,
      transport: 'HTTPS TCP 443 (HTML5 Browser)',
      outputFormat: 'Manual CSV Grid Exports & Screenshots',
      automationReadiness: 'Manual Runbook Only',
      attributeCoverage: 'Visual Tables & Summary Metrics',
      limitations: 'Manual per-table CSV exports; not suitable for unattended batch collection across many arrays.',
      bestWhenHint:
        'Best for quick visual spot-checks and manual per-table CSV exports over HTTPS 443 when automated access is unavailable.',
      scriptConfig: {
        mode: 'manual-runbook',
        preferredLanguageNote: 'Manual HTML5 UI runbook — zero scripts.',
        runbookSteps: [
          'Log into https://192.0.2.78 as Local/collector_ro (Operator read-only role).',
          'Open Dashboard / System -> System View to verify SP A/B health, serial number, Unity OE version, and licenses.',
          'Open Storage -> Pools, Storage -> Block -> LUNs, and Storage -> File -> NAS Servers / File Systems and export each table via the CSV icon.',
          'Open Access -> Hosts -> Initiators and Protection & Mobility -> Replication -> Sessions + Events -> Alerts to export remaining CSV tables.',
        ],
      },
    },
  ],

  officialGuides: [
    {
      title: 'Dell Developer Portal — Unity Unisphere REST API Reference',
      url: 'https://developer.dell.com/apis/3028/versions/5.2.0',
      docVersionScope: 'Unisphere REST API (/api/types/*/instances, X-EMC-REST-CLIENT, EMC-CSRF-TOKEN)',
      verificationBadge: 'Official Dell API Docs · Verified',
      lastVerifiedDate: '2026-12-03',
      description: 'Official Unisphere Management REST API schema reference for Dell Unity / Unity XT.',
    },
    {
      title: 'Dell KB 000020641 — Dell Unity OE Revision Matrix (Oct 28, 2026)',
      url: 'https://www.dell.com/support/kbdoc/en-us/000020641/dell-emc-unity-oe-revision-matrix',
      docVersionScope: 'Unity OE 5.0–5.5.5+ Builds, Target Code & EOSS Dates',
      verificationBadge: 'Official Dell KB · Verified Oct 2026',
      lastVerifiedDate: '2026-12-03',
      description: 'Official Unity OE build matrix, recommended Target Codes (5.5.4/5.5.5+), TLS 1.2+, and EOSS dates.',
    },
    {
      title: 'Dell KB 000022794 — Dell Unity User Roles (operator Read-Only)',
      url: 'https://www.dell.com/support/kbdoc/en-us/000022794/dell-emc-unity-different-user-roles-on-dell-emc-unity-array-user-correctable',
      docVersionScope: 'operator vs administrator RBAC scope',
      verificationBadge: 'Official Dell KB · Verified',
      lastVerifiedDate: '2026-12-03',
      description: 'Documents exact read-only privileges for the built-in operator role.',
    },
    {
      title: 'Dell KB 000126652 — Dell Unity Info Hub (Release Notes & Guides, Nov 2026)',
      url: 'https://www.dell.com/support/kbdoc/en-us/000126652/dell-emc-unity-info-hub-product-documents-and-information',
      docVersionScope: 'Unity XT / Gen 1 / UnityVSA Administration, REST & UEMCLI Guides',
      verificationBadge: 'Official Dell Info Hub · Verified Nov 2026',
      lastVerifiedDate: '2026-12-03',
      description: 'Central Dell index for Unity OE Release Notes, UEMCLI Command Reference, and Security Guides.',
    },
  ],

  networkRequirements: [
    {
      protocol: 'HTTPS',
      port: 'TCP 443',
      direction: 'Collector Host -> Unisphere Management IP (192.0.2.78)',
      methods: ['unity_rest', 'uemcli', 'web_ui'],
      purpose: 'Unisphere ECOM REST API (/api/types/*), uemcli HTTPS transport, and HTML5 Web UI.',
      notes: 'Unity OE 5.5+ enforces TLS 1.2+ only.',
    },
  ],

  authMethods: [
    {
      id: 'auth-unity-rest',
      method: 'unity_rest',
      title: 'Basic Auth Login -> X-EMC-REST-CLIENT + EMC-CSRF-TOKEN -> POST Logout',
      roleRequired: 'operator',
      neverRequestRoles: ['administrator', 'service'],
      endpointOrCommand: 'GET /api/types/loginSessionInfo/instances -> POST /api/types/loginSessionInfo/action/logout',
      sessionHeaderOrMechanism: 'Headers: X-EMC-REST-CLIENT: true + EMC-CSRF-TOKEN + session cookie',
      readOnlyGuarantee: 'operator role permits full monitoring and blocks configuration changes.',
      steps: [
        'Always send X-EMC-REST-CLIENT: true on every Unisphere HTTP call.',
        'Authenticate Basic Auth to GET /api/types/loginSessionInfo/instances and capture EMC-CSRF-TOKEN + Set-Cookie.',
        'Query all 22 /api/types/<resource>/instances endpoints with explicit fields= and paginate per_page=1000.',
        'Always call POST /api/types/loginSessionInfo/action/logout with EMC-CSRF-TOKEN in finally:.',
      ],
    },
    {
      id: 'auth-unity-uemcli',
      method: 'uemcli',
      title: 'Dell Unisphere CLI (uemcli) Read-Only Credentials',
      roleRequired: 'operator',
      neverRequestRoles: ['administrator', 'service'],
      endpointOrCommand: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /sys/general show -detail',
      sessionHeaderOrMechanism: 'HTTPS TCP 443 uemcli Transport',
      readOnlyGuarantee: 'Strictly read-only show queries under Local/collector_ro.',
      steps: [
        'Install Dell Unisphere CLI on the jump host and configure TLS trust (setlevel.sh).',
        'Execute read-only show -detail or -output csv commands as Local/collector_ro.',
      ],
    },
    {
      id: 'auth-unity-webui',
      method: 'web_ui',
      title: 'Unisphere HTML5 Web Console (Operator)',
      roleRequired: 'operator',
      neverRequestRoles: ['administrator'],
      endpointOrCommand: 'https://192.0.2.78',
      sessionHeaderOrMechanism: 'Browser HTTPS Session',
      readOnlyGuarantee: 'Configuration/Provisioning actions are disabled for Operator.',
      steps: ['Sign into https://192.0.2.78 as Local/collector_ro and export grid CSVs.'],
    },
  ],

  commands: [
    // Auth commands
    {
      id: 'cmd-unity-login',
      method: 'unity_rest',
      kind: 'auth',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/loginSessionInfo/instances',
      targetFileName: 'login_session.json',
      feedsTabs: [],
      description: 'Authenticate via Basic Auth + X-EMC-REST-CLIENT: true -> capture session cookie & EMC-CSRF-TOKEN response header.',
    },
    {
      id: 'cmd-unity-logout',
      method: 'unity_rest',
      kind: 'auth',
      minUseCase: 'infra',
      httpMethod: 'POST',
      commandOrPath: '/api/types/loginSessionInfo/action/logout',
      targetFileName: 'login_session.json',
      feedsTabs: [],
      description: 'Mandatory cleanup inside finally: passing EMC-CSRF-TOKEN + session cookie.',
    },

    // 22 Verified Unisphere REST GET Resources (explicit fields= — zero ?fields=*)
    {
      id: 'cmd-unity-basic-info',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/basicSystemInfo/instances?compact=true&fields=id,model,name,softwareVersion,apiVersion,earliestApiVersion',
      apiPathSuffix: 'basicSystemInfo|id,model,name,softwareVersion,apiVersion,earliestApiVersion',
      targetFileName: 'basic_system_info.json',
      feedsTabs: ['System Summary'],
      description: 'Unauthenticated array identity check (model, name, softwareVersion, apiVersion, earliestApiVersion).',
    },
    {
      id: 'cmd-unity-system',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/system/instances?compact=true&fields=id,name,model,serialNumber,health,isAutoFailbackEnabled,macAddress,internalModel',
      apiPathSuffix: 'system|id,name,model,serialNumber,health,isAutoFailbackEnabled,macAddress,internalModel',
      targetFileName: 'system.json',
      feedsTabs: ['System Summary', 'Vulnerabilities & EOL'],
      description: 'Array identity, model, serial number, overall health, auto-failback & MAC.',
    },
    {
      id: 'cmd-unity-syscap',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/systemCapacity/instances?compact=true&fields=id,sizeFree,sizeTotal,sizeUsed,sizeSubscribed,sizePreallocated,dataReductionRatio,dataReductionPercent,dataReductionSizeSaved,overallEfficiencyRatio',
      apiPathSuffix: 'systemCapacity|id,sizeFree,sizeTotal,sizeUsed,sizeSubscribed,sizePreallocated,dataReductionRatio,dataReductionPercent,dataReductionSizeSaved,overallEfficiencyRatio',
      targetFileName: 'system_capacity.json',
      feedsTabs: ['System Summary'],
      description: 'System capacity totals (Bytes), subscribed space, data reduction & overall efficiency ratios.',
    },
    {
      id: 'cmd-unity-sw',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/installedSoftwareVersion/instances?compact=true&fields=id,version,revision,releaseDate,fullVersion',
      apiPathSuffix: 'installedSoftwareVersion|id,version,revision,releaseDate,fullVersion',
      targetFileName: 'software_versions.json',
      feedsTabs: ['System Summary', 'Vulnerabilities & EOL'],
      description: 'Installed Unity OE fullVersion, build revision & release date.',
    },
    {
      id: 'cmd-unity-lic',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/license/instances?compact=true&fields=id,name,isInstalled,isValid,isPermanent,expires,version',
      apiPathSuffix: 'license|id,name,isInstalled,isValid,isPermanent,expires,version',
      targetFileName: 'licenses.json',
      feedsTabs: ['System Summary'],
      description: 'Installed Unity features & .XML license status (valid, permanent, expiration).',
    },
    {
      id: 'cmd-unity-sp',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/storageProcessor/instances?compact=true&fields=id,name,health,serialNumber,partNumber,model,memorySize,isRescueMode,needsReplacement',
      apiPathSuffix: 'storageProcessor|id,name,health,serialNumber,partNumber,model,memorySize,isRescueMode,needsReplacement',
      targetFileName: 'storage_processors.json',
      feedsTabs: ['System Summary', 'Hardware & Disks'],
      description: 'SP A & SP B health, serial, part number, RAM & rescue/replacement flags.',
    },
    {
      id: 'cmd-unity-enc',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/dpe/instances & /api/types/dae/instances?compact=true&fields=id,name,model,serialNumber,partNumber,health,slotNumber,bus',
      apiPathSuffix: 'dpe+dae|id,name,model,serialNumber,partNumber,health,slotNumber,bus;id,name,model,serialNumber,partNumber,health,slotNumber,bus',
      targetFileName: 'enclosures_dpe_dae.json',
      feedsTabs: ['Hardware & Disks'],
      description: 'DPE head enclosure and DAE expansion shelves (model, serial, part, health, bus).',
    },
    {
      id: 'cmd-unity-disk',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/disk/instances?compact=true&per_page=1000&fields=id,name,slotNumber,tierType,diskTechnology,size,rawSize,rpm,vendorSize,model,manufacturer,emcSerialNumber,firmwareVersion,health,pool',
      apiPathSuffix: 'disk|id,name,slotNumber,tierType,diskTechnology,size,rawSize,rpm,vendorSize,model,manufacturer,emcSerialNumber,firmwareVersion,health,pool',
      targetFileName: 'disks.json',
      paginationNotes: 'Paginate per_page=1000&page=1..N; sizes in Bytes.',
      feedsTabs: ['Hardware & Disks'],
      description: 'Physical drive inventory (slot, tier, technology, usable/raw Bytes, vendor model, firmware, pool).',
    },
    {
      id: 'cmd-unity-pool',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/pool/instances?compact=true&per_page=1000&fields=id,name,description,type,health,sizeFree,sizeTotal,sizeUsed,sizeSubscribed,dataReductionRatio,dataReductionPercent,alertThreshold,isFASTCacheEnabled,isAllFlash',
      apiPathSuffix: 'pool|id,name,description,type,health,sizeFree,sizeTotal,sizeUsed,sizeSubscribed,dataReductionRatio,dataReductionPercent,alertThreshold,isFASTCacheEnabled,isAllFlash',
      targetFileName: 'pools.json',
      feedsTabs: ['System Summary', 'Storage Pools'],
      description: 'Dynamic/Traditional storage pools, capacities (Bytes), DRR & threshold flags.',
    },
    {
      id: 'cmd-unity-lun',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/lun/instances?compact=true&per_page=1000&fields=id,name,description,type,wwn,health,sizeTotal,sizeAllocated,sizeUsed,isThinEnabled,isDataReductionEnabled,pool,defaultNode,currentNode,hostAccess,snapCount,isReplicationDestination',
      apiPathSuffix: 'lun|id,name,description,type,wwn,health,sizeTotal,sizeAllocated,sizeUsed,isThinEnabled,isDataReductionEnabled,pool,defaultNode,currentNode,hostAccess,snapCount,isReplicationDestination',
      targetFileName: 'luns.json',
      paginationNotes: 'Paginate per_page=1000&page=1..N; compare currentNode vs defaultNode for LUN trespass.',
      feedsTabs: ['System Summary', 'LUNs (Block)'],
      description: 'Block LUNs, WWN, sizes (Bytes), thin/DRR flags, defaultNode vs currentNode, hostAccess HLU & snapCount.',
    },
    {
      id: 'cmd-unity-snap',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/types/snap/instances?compact=true&per_page=1000&fields=id,name,storageResource,lun,filesystem,creationTime,expirationTime,size,state,isReadOnly,isAutoDelete',
      apiPathSuffix: 'snap|id,name,storageResource,lun,filesystem,creationTime,expirationTime,size,state,isReadOnly,isAutoDelete',
      targetFileName: 'snaps.json',
      feedsTabs: ['System Summary', 'Snapshots'],
      description: 'Block & File snapshots (parent resource, creation/expiration, size Bytes, read-only & auto-delete).',
    },
    {
      id: 'cmd-unity-host',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/host/instances?compact=true&per_page=1000&fields=id,name,description,type,osType,health,fcHostInitiators,iscsiHostInitiators,hostLUNs,hostIPPorts',
      apiPathSuffix: 'host|id,name,description,type,osType,health,fcHostInitiators,iscsiHostInitiators,hostLUNs,hostIPPorts',
      targetFileName: 'hosts.json',
      feedsTabs: ['System Summary', 'Hosts, Initiators & HLU Maps'],
      description: 'SAN/NAS hosts, OS type, FC/iSCSI initiator refs, hostLUN refs & host IP ports.',
    },
    {
      id: 'cmd-unity-host-init',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/hostInitiator/instances?compact=true&per_page=1000&fields=id,type,initiatorId,parentHost,health,paths',
      apiPathSuffix: 'hostInitiator|id,type,initiatorId,parentHost,health,paths',
      targetFileName: 'host_initiators.json',
      feedsTabs: ['Hosts, Initiators & HLU Maps'],
      description: 'Registered FC WWPN & iSCSI IQN initiators linked to parent hosts.',
    },
    {
      id: 'cmd-unity-init-paths',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/hostInitiatorPath/instances?compact=true&per_page=1000&fields=id,initiator,fcPort,iscsiPortal,isLoggedIn',
      apiPathSuffix: 'hostInitiatorPath|id,initiator,fcPort,iscsiPortal,isLoggedIn',
      targetFileName: 'host_initiator_paths.json',
      feedsTabs: ['Hosts, Initiators & HLU Maps'],
      description: 'Live initiator login paths binding WWPN/IQN -> target fcPort or iscsiPortal.',
    },
    {
      id: 'cmd-unity-fc-port',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/fcPort/instances?compact=true&fields=id,name,slotNumber,wwn,health,currentSpeed,requestedSpeed,availableSpeeds,storageProcessor,isLinkUp',
      apiPathSuffix: 'fcPort|id,name,slotNumber,wwn,health,currentSpeed,requestedSpeed,availableSpeeds,storageProcessor,isLinkUp',
      targetFileName: 'fc_ports.json',
      feedsTabs: ['System Summary', 'Target Ports (FC / Eth / iSCSI)'],
      description: 'Fibre Channel target ports, Target WWPNs, speeds (Gbps) & link state.',
    },
    {
      id: 'cmd-unity-eth-port',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/ethernetPort/instances?compact=true&fields=id,name,macAddress,health,speed,mtu,isLinkUp,storageProcessor,portNumber',
      apiPathSuffix: 'ethernetPort|id,name,macAddress,health,speed,mtu,isLinkUp,storageProcessor,portNumber',
      targetFileName: 'ethernet_ports.json',
      feedsTabs: ['Target Ports (FC / Eth / iSCSI)'],
      description: 'Ethernet ports for iSCSI/NAS/replication (MAC, speed Mbps, MTU, link state).',
    },
    {
      id: 'cmd-unity-iscsi-portal',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/types/iscsiPortal/instances?compact=true&fields=id,ipAddress,netmask,gateway,vlanId,iscsiNode,ethernetPort',
      apiPathSuffix: 'iscsiPortal|id,ipAddress,netmask,gateway,vlanId,iscsiNode,ethernetPort',
      targetFileName: 'iscsi_portals.json',
      feedsTabs: ['Target Ports (FC / Eth / iSCSI)'],
      description: 'iSCSI target portal IPs, netmasks, gateways, VLAN IDs & IQN nodes.',
    },
    {
      id: 'cmd-unity-nas',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/types/nasServer/instances?compact=true&fields=id,name,health,homeSP,currentSP,pool,isReplicationDestination,isMultiProtocolEnabled,fileInterfaces,cifsServer,nfsServer',
      apiPathSuffix: 'nasServer|id,name,health,homeSP,currentSP,pool,isReplicationDestination,isMultiProtocolEnabled,fileInterfaces,cifsServer,nfsServer',
      targetFileName: 'nas_servers.json',
      paginationNotes: 'Returns [] gracefully on Block-only deployments; compare currentSP vs homeSP.',
      feedsTabs: ['System Summary', 'NAS Servers & File Systems'],
      description: 'Unified File NAS servers, home/current SP, pool, multiprotocol & file interface bindings.',
    },
    {
      id: 'cmd-unity-fs',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/types/filesystem/instances?compact=true&per_page=1000&fields=id,name,description,health,nasServer,pool,sizeTotal,sizeUsed,sizeAllocated,isThinEnabled,isDataReductionEnabled,supportedProtocols,cifsShare,nfsShare',
      apiPathSuffix: 'filesystem|id,name,description,health,nasServer,pool,sizeTotal,sizeUsed,sizeAllocated,isThinEnabled,isDataReductionEnabled,supportedProtocols,cifsShare,nfsShare',
      targetFileName: 'filesystems.json',
      feedsTabs: ['NAS Servers & File Systems'],
      description: 'NAS file systems, total/used/allocated Bytes, thin/DRR flags & protocol bindings.',
    },
    {
      id: 'cmd-unity-shares',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/types/cifsShare/instances & /api/types/nfsShare/instances?compact=true',
      apiPathSuffix: 'cifsShare+nfsShare|id,name,path,filesystem,isEncryptionEnabled,isContinuousAvailabilityEnabled;id,name,path,filesystem,defaultAccess,readOnlyHosts,readWriteHosts',
      targetFileName: 'cifs_nfs_shares.json',
      feedsTabs: ['NAS Servers & File Systems'],
      description: 'SMB/CIFS shares (encryption, continuous availability) & NFS exports (access rules & hosts).',
    },
    {
      id: 'cmd-unity-repl',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'migration',
      httpMethod: 'GET',
      commandOrPath: '/api/types/replicationSession/instances?compact=true&fields=id,name,replicationResourceType,srcResourceId,dstResourceId,remoteSystem,status,syncState,maxTimeOutOfSync,lastSyncTime',
      apiPathSuffix: 'replicationSession|id,name,replicationResourceType,srcResourceId,dstResourceId,remoteSystem,status,syncState,maxTimeOutOfSync,lastSyncTime',
      targetFileName: 'replication_sessions.json',
      feedsTabs: ['System Summary', 'Replication & Alerts'],
      description: 'Native sync/async/MetroSync replication sessions, remote peer, sync state & RPO maxTimeOutOfSync.',
    },
    {
      id: 'cmd-unity-alerts',
      method: 'unity_rest',
      kind: 'data',
      minUseCase: 'migration',
      httpMethod: 'GET',
      commandOrPath: '/api/types/alert/instances?compact=true&per_page=1000&filter=state eq 1&fields=id,timestamp,severity,component,message,state,isAcknowledged',
      apiPathSuffix: 'alert|id,timestamp,severity,component,message,state,isAcknowledged',
      targetFileName: 'alerts.json',
      feedsTabs: ['System Summary', 'Replication & Alerts'],
      description: 'Active system alerts filtered to state == 1 (unacknowledged/active warnings & faults).',
    },

    // 17 Verified uemcli Fallback Commands (Runbook Mode)
    { id: 'cmd-uemcli-sys', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /sys/general show -detail', targetFileName: 'uemcli_sys_general.txt', cliOutputFileName: 'uemcli_sys_general.txt', feedsTabs: ['System Summary'], description: 'Array name, model, serial number & overall health (add -output csv for CSV).' },
    { id: 'cmd-uemcli-ver', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /sys/soft/ver show', targetFileName: 'uemcli_soft_ver.txt', cliOutputFileName: 'uemcli_soft_ver.txt', feedsTabs: ['System Summary'], description: 'Installed Unity OE release version & build date.' },
    { id: 'cmd-uemcli-lic', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /sys/lic show', targetFileName: 'uemcli_lic.txt', cliOutputFileName: 'uemcli_lic.txt', feedsTabs: ['System Summary'], description: 'Installed .XML feature licenses and expiration.' },
    { id: 'cmd-uemcli-sp', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /env/sp show -detail', targetFileName: 'uemcli_env_sp.txt', cliOutputFileName: 'uemcli_env_sp.txt', feedsTabs: ['System Summary', 'Hardware & Disks'], description: 'SP A & SP B hardware serials, memory, part numbers & health.' },
    { id: 'cmd-uemcli-disk', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /env/disk show -detail', targetFileName: 'uemcli_env_disk.txt', cliOutputFileName: 'uemcli_env_disk.txt', feedsTabs: ['Hardware & Disks'], description: 'Physical drive enclosures, slots, technology, sizes & firmware.' },
    { id: 'cmd-uemcli-pool', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /stor/config/pool show -detail', targetFileName: 'uemcli_pools.txt', cliOutputFileName: 'uemcli_pools.txt', feedsTabs: ['System Summary', 'Storage Pools'], description: 'Storage pools, Dynamic/Traditional mode, capacities & DRR (supports -output csv).' },
    { id: 'cmd-uemcli-lun', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /stor/prov/luns/lun show -detail', targetFileName: 'uemcli_luns.txt', cliOutputFileName: 'uemcli_luns.txt', feedsTabs: ['System Summary', 'LUNs (Block)', 'Snapshots'], description: 'Block LUNs, WWNs, sizes, Default vs Current SP & snapshots (supports -output csv).' },
    { id: 'cmd-uemcli-fs', method: 'uemcli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /stor/prov/fs show -detail', targetFileName: 'uemcli_fs.txt', cliOutputFileName: 'uemcli_fs.txt', feedsTabs: ['NAS Servers & File Systems'], description: 'Unified NAS file systems, capacities & thin/DRR properties.' },
    { id: 'cmd-uemcli-nas', method: 'uemcli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /net/nas/server show -detail', targetFileName: 'uemcli_nas.txt', cliOutputFileName: 'uemcli_nas.txt', feedsTabs: ['NAS Servers & File Systems'], description: 'NAS servers, home/current SP & multiprotocol configuration.' },
    { id: 'cmd-uemcli-cifs', method: 'uemcli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /stor/prov/fs/cifs show -detail', targetFileName: 'uemcli_cifs.txt', cliOutputFileName: 'uemcli_cifs.txt', feedsTabs: ['NAS Servers & File Systems'], description: 'SMB/CIFS share names, paths & encryption flags.' },
    { id: 'cmd-uemcli-nfs', method: 'uemcli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /stor/prov/fs/nfs show -detail', targetFileName: 'uemcli_nfs.txt', cliOutputFileName: 'uemcli_nfs.txt', feedsTabs: ['NAS Servers & File Systems'], description: 'NFS exports, paths, default access & host access lists.' },
    { id: 'cmd-uemcli-host', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /remote/host show -detail', targetFileName: 'uemcli_hosts.txt', cliOutputFileName: 'uemcli_hosts.txt', feedsTabs: ['Hosts, Initiators & HLU Maps'], description: 'SAN/NAS hosts, OS types, initiators & logged-in paths.' },
    { id: 'cmd-uemcli-hlu', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /remote/host/hlu show -detail', targetFileName: 'uemcli_hlu.txt', cliOutputFileName: 'uemcli_hlu.txt', feedsTabs: ['LUNs (Block)', 'Hosts, Initiators & HLU Maps'], description: 'Host-to-LUN HLU mapping table (supports -output csv).' },
    { id: 'cmd-uemcli-fc', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /net/port/fc show -detail', targetFileName: 'uemcli_fc_ports.txt', cliOutputFileName: 'uemcli_fc_ports.txt', feedsTabs: ['Target Ports (FC / Eth / iSCSI)'], description: 'Target FC ports, Target WWPNs, speeds & link status.' },
    { id: 'cmd-uemcli-eth', method: 'uemcli', kind: 'data', minUseCase: 'infra', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /net/port/eth show -detail', targetFileName: 'uemcli_eth_ports.txt', cliOutputFileName: 'uemcli_eth_ports.txt', feedsTabs: ['Target Ports (FC / Eth / iSCSI)'], description: 'Ethernet ports & iSCSI portal VLAN/MTU settings.' },
    { id: 'cmd-uemcli-rep', method: 'uemcli', kind: 'data', minUseCase: 'migration', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /prot/rep/session show -detail', targetFileName: 'uemcli_rep.txt', cliOutputFileName: 'uemcli_rep.txt', feedsTabs: ['Replication & Alerts'], description: 'Replication sessions, remote system, sync state & RPO.' },
    { id: 'cmd-uemcli-alert', method: 'uemcli', kind: 'data', minUseCase: 'migration', commandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro -p <PASS> /event/alert show', targetFileName: 'uemcli_alerts.txt', cliOutputFileName: 'uemcli_alerts.txt', feedsTabs: ['Replication & Alerts'], description: 'Active system alerts and acknowledgment states.' },

    // Web UI Manual Export
    {
      id: 'cmd-unity-webui',
      method: 'web_ui',
      kind: 'data',
      minUseCase: 'infra',
      commandOrPath: 'Unisphere HTML5 UI (https://192.0.2.78) -> System / Storage / Access / Protection -> Export CSV',
      targetFileName: 'unity_webui_export.csv',
      feedsTabs: [
        'System Summary',
        'Storage Pools',
        'LUNs (Block)',
        'Snapshots',
        'Hosts, Initiators & HLU Maps',
        'Target Ports (FC / Eth / iSCSI)',
        'NAS Servers & File Systems',
        'Hardware & Disks',
        'Replication & Alerts',
      ],
      description: 'Interactive Unisphere HTML5 GUI verification & manual CSV table exports under Operator role.',
    },
  ],

  syntheticFiles: [
    { id: 'sf-u-basic', fileName: 'basic_system_info.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/basicSystemInfo/instances?compact=true', description: 'Unauthenticated model, softwareVersion & apiVersion baseline.', schemaHighlights: ['softwareVersion', 'apiVersion'], content: UNITY_SYNTH_BASIC_SYS_INFO },
    { id: 'sf-u-sys', fileName: 'system.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/system/instances', description: 'Array identity, model, serialNumber (CKM002600001) & health.', schemaHighlights: ['entries[0].content.serialNumber'], content: UNITY_SYNTH_SYSTEM },
    { id: 'sf-u-cap', fileName: 'system_capacity.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/systemCapacity/instances', description: 'Array total/used/free/subscribed Bytes & dataReductionRatio.', schemaHighlights: ['sizeTotal', 'dataReductionRatio', 'overallEfficiencyRatio'], content: UNITY_SYNTH_SYSTEM_CAPACITY },
    { id: 'sf-u-sw', fileName: 'software_versions.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/installedSoftwareVersion/instances', description: 'Installed Unity OE 5.5.5.0.5.073 full version & releaseDate.', schemaHighlights: ['version', 'fullVersion'], content: UNITY_SYNTH_SW_VERSIONS },
    { id: 'sf-u-lic', fileName: 'licenses.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/license/instances', description: 'Installed .XML format licenses & validity.', schemaHighlights: ['name', 'isValid', 'isPermanent'], content: UNITY_SYNTH_LICENSES },
    { id: 'sf-u-sp', fileName: 'storage_processors.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/storageProcessor/instances', description: 'SP A & SP B health, serials, memorySize & rescue flags.', schemaHighlights: ['id', 'serialNumber', 'memorySize'], content: UNITY_SYNTH_SPS },
    { id: 'sf-u-enc', fileName: 'enclosures_dpe_dae.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/dpe/instances + dae/instances', description: 'DPE head enclosure and DAE expansion shelves.', schemaHighlights: ['dpe.entries', 'dae.entries'], content: UNITY_SYNTH_ENCLOSURES },
    { id: 'sf-u-disk', fileName: 'disks.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/disk/instances', description: 'Physical SAS Flash / NVMe / NL-SAS disks, firmware & Byte capacities.', schemaHighlights: ['slotNumber', 'diskTechnology', 'firmwareVersion'], content: UNITY_SYNTH_DISKS },
    { id: 'sf-u-pool', fileName: 'pools.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/pool/instances', description: 'Dynamic/Traditional pools, Bytes, DRR & FAST Cache flags.', schemaHighlights: ['isAllFlash', 'sizeTotal', 'dataReductionRatio'], content: UNITY_SYNTH_POOLS },
    { id: 'sf-u-lun', fileName: 'luns.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/lun/instances', description: 'Block LUNs (WWN, Bytes, defaultNode vs currentNode trespass check, hostAccess HLU).', schemaHighlights: ['wwn', 'defaultNode', 'currentNode', 'hostAccess'], content: UNITY_SYNTH_LUNS },
    { id: 'sf-u-snap', fileName: 'snaps.json', method: 'unity_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/types/snap/instances', description: 'LUN & Filesystem snapshots with expiration & auto-delete flags.', schemaHighlights: ['storageResource', 'isReadOnly', 'isAutoDelete'], content: UNITY_SYNTH_SNAPS },
    { id: 'sf-u-host', fileName: 'hosts.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/host/instances', description: 'SAN/NAS hosts, OS types, initiators & hostLUN references.', schemaHighlights: ['osType', 'fcHostInitiators'], content: UNITY_SYNTH_HOSTS },
    { id: 'sf-u-init', fileName: 'host_initiators.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/hostInitiator/instances', description: 'FC WWPN & iSCSI IQN initiators per parent host.', schemaHighlights: ['initiatorId', 'parentHost'], content: UNITY_SYNTH_HOST_INITIATORS },
    { id: 'sf-u-paths', fileName: 'host_initiator_paths.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/hostInitiatorPath/instances', description: 'Live initiator login state binding to target FC/iSCSI ports.', schemaHighlights: ['isLoggedIn', 'fcPort'], content: UNITY_SYNTH_HOST_INIT_PATHS },
    { id: 'sf-u-fc', fileName: 'fc_ports.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/fcPort/instances', description: 'FC target ports, Target WWPNs & speeds.', schemaHighlights: ['wwn', 'currentSpeed', 'isLinkUp'], content: UNITY_SYNTH_FC_PORTS },
    { id: 'sf-u-eth', fileName: 'ethernet_ports.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/ethernetPort/instances', description: 'Ethernet front-end ports, MACs, speeds & MTU 9000.', schemaHighlights: ['macAddress', 'mtu', 'speed'], content: UNITY_SYNTH_ETH_PORTS },
    { id: 'sf-u-iscsi', fileName: 'iscsi_portals.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/types/iscsiPortal/instances', description: 'iSCSI target portal IPs, netmasks, gateways & VLANs.', schemaHighlights: ['ipAddress', 'vlanId', 'iscsiNode'], content: UNITY_SYNTH_ISCSI_PORTALS },
    { id: 'sf-u-nas', fileName: 'nas_servers.json', method: 'unity_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/types/nasServer/instances', description: 'Unified File NAS servers & homeSP vs currentSP failover check.', schemaHighlights: ['homeSP', 'currentSP', 'isMultiProtocolEnabled'], content: UNITY_SYNTH_NAS_SERVERS },
    { id: 'sf-u-fs', fileName: 'filesystems.json', method: 'unity_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/types/filesystem/instances', description: 'Unified SMB/NFS filesystems & capacity Bytes.', schemaHighlights: ['sizeTotal', 'isThinEnabled', 'isDataReductionEnabled'], content: UNITY_SYNTH_FILESYSTEMS },
    { id: 'sf-u-shares', fileName: 'cifs_nfs_shares.json', method: 'unity_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/types/cifsShare + nfsShare', description: 'SMB/CIFS shares & NFS exports attached to filesystems.', schemaHighlights: ['cifsShare.entries', 'nfsShare.entries'], content: UNITY_SYNTH_CIFS_NFS_SHARES },
    { id: 'sf-u-repl', fileName: 'replication_sessions.json', method: 'unity_rest', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/types/replicationSession/instances', description: 'Replication session status, syncState & RPO maxTimeOutOfSync.', schemaHighlights: ['syncState', 'maxTimeOutOfSync', 'lastSyncTime'], content: UNITY_SYNTH_REPLICATION },
    { id: 'sf-u-alert', fileName: 'alerts.json', method: 'unity_rest', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/types/alert/instances?filter=state eq 1', description: 'Active array alerts filtered to state == 1.', schemaHighlights: ['severity', 'component', 'message'], content: UNITY_SYNTH_ALERTS },
    { id: 'sf-u-cdate', fileName: 'collection-date.json', method: 'unity_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'Collector UTC Metadata', description: 'UTC collection timestamp written by collect_unity_api.py.', schemaHighlights: ['collected_at_utc', 'serial_number'], content: UNITY_SYNTH_COLLECTION_DATE },
    {
      id: 'sf-u-uemcli-sys',
      fileName: 'uemcli_sys_general.txt',
      method: 'uemcli',
      minUseCase: 'infra',
      format: 'txt',
      sourceCommandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro /sys/general show -detail',
      description: 'Sample read-only uemcli system summary output.',
      schemaHighlights: ['Model', 'Serial number', 'System name'],
      content: `1:    System name          = UNITY-XT-01\n      Model                = Unity XT 480F\n      Serial number        = CKM002600001\n      Health state         = OK (5)`,
    },
    {
      id: 'sf-u-uemcli-lun',
      fileName: 'uemcli_luns.txt',
      method: 'uemcli',
      minUseCase: 'infra',
      format: 'txt',
      sourceCommandOrPath: 'uemcli -d 192.0.2.78 -u Local/collector_ro /stor/prov/luns/lun show -detail',
      description: 'Sample read-only uemcli LUN show -detail output.',
      schemaHighlights: ['ID', 'WWN', 'Default SP', 'Current SP'],
      content: `1:    ID           = sv_1\n      Name         = LUN-VMFS-01\n      WWN          = 60:06:01:60:12:34:56:00:a1:b2:c3:d4:e5:f6:00:01\n      Default SP   = SPA\n      Current SP   = SPA\n\n2:    ID           = sv_2\n      Name         = LUN-SQL-01\n      Default SP   = SPB\n      Current SP   = SPA`,
    },
  ],

  reportTabs: [
    {
      reportName: 'System Summary',
      description:
        'Central hub for UNITY-XT-01 (Unity XT 480F, CKM002600001), Unity OE 5.5.5, SP A/B health & memory, capacity efficiency, licenses, and clickable drill-downs.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Array Name & Model',
      previewRows: [
        {
          'Array Name & Model': 'UNITY-XT-01 (Unity XT 480F)',
          'Serial Number & Overall Health': 'CKM002600001 (OK / 5)',
          'Unity OE Version & API Baseline': '5.5.5.0.5.073 (API v5.5 · Min v4.0)',
          'API Version & Earliest Supported API': 'API v5.5 (Earliest v4.0)',
          'SP A & SP B Serial, Memory & Health': 'SP A (CF22600001, 96 GiB OK) / SP B (CF22600002, 96 GiB OK)',
          'System Capacity (Total / Used / Free / Subscribed)': '40.0 TiB Total / 16.0 TiB Used / 24.0 TiB Free (20.0 TiB Sub)',
          'Data Reduction & Overall Efficiency Ratio': '2.84:1 DRR (64.79% saved) · 3.12:1 Efficiency',
          'Installed Licenses': 'Unisphere Base (.XML), Replication, Unified File (Valid)',
          'Storage Pools Count': '1 Pool ->',
          'LUNs (Block) Count': '2 LUNs (1 Trespassed) ->',
          'Snapshots Count': '1 Snapshot ->',
          'Hosts & Initiators Count': '2 Hosts / 2 Initiators ->',
          'Target Ports Count': '2 FC / 2 Eth / 1 iSCSI Portal ->',
          'NAS Servers & File Systems Count': '1 NAS Server / 1 FS ->',
          'Hardware & Disks Count': '2 Enclosures / 2 Disks ->',
          'Replication & Alerts Count': '1 Repl Session / 1 Active Alert ->',
          'EOL & Advisory Status': 'XT 480F EOSS Jul 31, 2030 · OE 5.5.5 ->',
        },
      ],
    },
    {
      reportName: 'Storage Pools',
      description:
        'Dynamic & Traditional storage pools, Flash/FAST Cache flags, capacity Bytes, Data Reduction ratios, and alert thresholds.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Pool Name & ID',
      previewRows: [
        {
          'Pool Name & ID': 'Pool_NVMe_Flash_01 (pool_1)',
          'Pool Type, All-Flash & FAST Cache Flags': 'Dynamic Pool · All-Flash: Yes · FAST Cache: No',
          'Pool Health': 'OK (5)',
          'Pool Total / Used / Free / Subscribed (Bytes)': '43,980,465,111,040 B / 17,592,186,044,416 B / 26,388,279,066,624 B / 21,990,232,555,520 B',
          'Data Reduction Ratio & %': '2.84:1 (64.79%)',
          'Alert Threshold %': 80,
          'Parent Array Hub': 'UNITY-XT-01 ->',
        },
      ],
    },
    {
      reportName: 'LUNs (Block)',
      description:
        'Block LUNs (sv_*), WWNs, Pool, Provisioned vs Allocated Bytes, Thin/DRR flags, Default SP vs Current SP trespass check, and Mapped Host + HLU.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'LUN ID & Name',
      previewRows: [
        {
          'LUN ID & Name': 'sv_1 · LUN-VMFS-01',
          'WWN & LUN Type': '60:06:01:60:12:34:56:00:a1:b2:c3:d4:e5:f6:00:01 (GenericStorage)',
          'Pool Name': 'Pool_NVMe_Flash_01 ->',
          'Provisioned (sizeTotal) & Allocated (Bytes)': '4,398,046,511,104 B (4.0 TiB) / 1,932,735,283,200 B',
          'Thin & Data Reduction Enabled': 'Thin: true · DRR: true',
          'Default SP vs Current SP (Trespass Check)': 'Default SP 0 / Current SP 0 (Aligned)',
          'Snapshot Count': '2 ->',
          'Mapped Host(s) & HLU (hostAccess)': 'ESXI-PROD-01 (HLU 0) ->',
        },
        {
          'LUN ID & Name': 'sv_2 · LUN-SQL-01',
          'WWN & LUN Type': '60:06:01:60:12:34:56:00:a1:b2:c3:d4:e5:f6:00:02 (Standalone)',
          'Pool Name': 'Pool_NVMe_Flash_01 ->',
          'Provisioned (sizeTotal) & Allocated (Bytes)': '2,199,023,255,552 B (2.0 TiB) / 1,099,511,627,776 B',
          'Thin & Data Reduction Enabled': 'Thin: true · DRR: true',
          'Default SP vs Current SP (Trespass Check)': 'Default SP 1 / Current SP 0 (TRESPASSED!)',
          'Snapshot Count': '1 ->',
          'Mapped Host(s) & HLU (hostAccess)': 'SQL-PROD-01 (HLU 1) ->',
        },
      ],
    },
    {
      reportName: 'Snapshots',
      description:
        'Block & File snapshots linked to parent storageResource, creation/expiration timestamps, Byte sizes, read-only & auto-delete flags.',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Snapshot Name',
      previewRows: [
        {
          'Snapshot Name': 'SNAP-VMFS-01-DAILY',
          'Source Resource (LUN / Filesystem)': 'LUN-VMFS-01 (sv_1) ->',
          'Creation & Expiration Time': '2026-12-03T02:00Z -> 2026-12-10T02:00Z',
          'Snapshot Size (Bytes) & State': '4,398,046,511,104 B · Ready (2)',
          'Read-Only & Auto-Delete Flags': 'Read-Only: true · Auto-Delete: true',
        },
      ],
    },
    {
      reportName: 'Hosts, Initiators & HLU Maps',
      description:
        'Hosts (ESXI-PROD-01 / SQL-PROD-01), OS Types, Initiator WWPN/IQN IDs, Logged-In Status via hostInitiatorPath, Target Ports & HLU mappings.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Host Name & ID',
      previewRows: [
        {
          'Host Name & ID': 'ESXI-PROD-01 (Host_1)',
          'Host OS Type & Health': 'VMware ESXi 8.0 · OK (5)',
          'Initiator Protocol & ID (WWPN / IQN)': 'FC: 21:00:00:24:ff:31:d0:01 | iSCSI: iqn.1998-01.com.vmware:esxi-prod-01',
          'Logged-In Status & Target Port / Portal': 'Logged In: true -> spa_fc4 / 192.0.2.178',
          'Mapped LUN Name & HLU Number': 'LUN-VMFS-01 (HLU 0) ->',
        },
        {
          'Host Name & ID': 'SQL-PROD-01 (Host_2)',
          'Host OS Type & Health': 'Windows Server 2022 · OK (5)',
          'Initiator Protocol & ID (WWPN / IQN)': 'FC: 21:00:00:24:ff:31:d0:02',
          'Logged-In Status & Target Port / Portal': 'Logged In: true -> spb_fc4',
          'Mapped LUN Name & HLU Number': 'LUN-SQL-01 (HLU 1) ->',
        },
      ],
    },
    {
      reportName: 'Target Ports (FC / Eth / iSCSI)',
      description:
        'Front-end Target FC Ports (WWPN 50:06:01:60:...), Ethernet Ports (MAC, Speed, MTU 9000), and iSCSI Portals (IP, Netmask, Gateway, VLAN).',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'SP & Port Name',
      previewRows: [
        {
          'SP & Port Name': 'SP A · SP A FC Port 4 (spa_fc4)',
          'Port Protocol & Address (WWPN / MAC)': 'FC · 50:06:01:60:08:60:10:01',
          'Link Up, Current Speed & MTU': 'Up: true · 32 Gbps (FC)',
          'iSCSI Portal IP, Netmask, Gateway & VLAN': 'N/A (Fibre Channel Target)',
        },
        {
          'SP & Port Name': 'SP A · SP A Ethernet Port 2 (spa_eth2)',
          'Port Protocol & Address (WWPN / MAC)': 'Ethernet / iSCSI · 00:60:16:aa:bb:10',
          'Link Up, Current Speed & MTU': 'Up: true · 25,000 Mbps · MTU 9000',
          'iSCSI Portal IP, Netmask, Gateway & VLAN': '192.0.2.178 / 255.255.255.0 · GW 192.0.2.1 · VLAN 110',
        },
      ],
    },
    {
      reportName: 'NAS Servers & File Systems',
      description:
        'Unified File NAS Servers (Home SP vs Current SP check), Pool, File Systems (Bytes, Thin/DRR), SMB/CIFS Shares & NFS Exports.',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'NAS Server Name',
      previewRows: [
        {
          'NAS Server Name': 'NAS-CORP-01 (nas_1)',
          'Home SP vs Current SP & Multi-Protocol': 'Home: spa · Current: spa · Multi-Protocol: true',
          'NAS Pool': 'Pool_NVMe_Flash_01 ->',
          'File System Name & Sizes (Bytes)': 'FS-FINANCE-01 · 10.0 TiB Total / 4.0 TiB Used (Thin + DRR)',
          'SMB / CIFS Shares & NFS Exports': 'SMB: \\\\NAS-CORP-01\\finance (Encrypted/CA) | NFS: /finance (RW: Host_1)',
        },
      ],
    },
    {
      reportName: 'Hardware & Disks',
      description:
        'DPE/DAE Enclosures, Storage Processors (SP A/B Serials & Memory), and Physical Drives (Slot, Tier, Technology, Raw/Usable Bytes, Firmware, Pool).',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Component / Disk Slot',
      previewRows: [
        {
          'Component / Disk Slot': 'DPE Disk 0 (Slot 0)',
          'Enclosure Model & Serial (DPE / DAE)': 'Unity XT 25x2.5 DPE (CKM002600001) + DAE 0 1 (CF22600099)',
          'SP Serial, Part & RAM': 'SP A CF22600001 (96 GiB) / SP B CF22600002 (96 GiB)',
          'Disk Tier, Technology & Firmware': 'EXTREME_PERFORMANCE · SAS_FLASH_3 · HGST HUSMR7619BDP301 (FW C410)',
          'Disk Usable / Raw Size (Bytes) & Health': '2,065,341,186,048 B Usable / 2,100,405,305,344 B Raw · OK (5)',
          'Assigned Pool': 'Pool_NVMe_Flash_01 ->',
        },
      ],
    },
    {
      reportName: 'Replication & Alerts',
      description:
        'Native Async / Sync / MetroSync Replication Sessions (status, sync state, RPO maxTimeOutOfSync) and Active System Alerts (state == 1).',
      minUseCase: 'migration',
      isGeneralSheet: false,
      keyColumn: 'Session / Alert ID',
      previewRows: [
        {
          'Session / Alert ID': 'REP-VMFS-01-DR (rep_1)',
          'Replication Source, Dest & Remote System': 'sv_1 -> sv_101 @ UNITY-DR-02',
          'Replication Status, Sync State & RPO (s)': 'OK (0) · In Sync (1) · RPO 900s (Last: 2026-12-03T04:20Z)',
          'Active Alert Timestamp, Severity & Component': '2026-12-03T01:15Z · Warning (4) · LUN-SQL-01 (sv_2)',
          'Alert Message & Acknowledged Flag': 'LUN-SQL-01 running on non-default SP A (default SP B) · Ack: false',
        },
      ],
    },
    {
      reportName: 'Vulnerabilities & EOL',
      description:
        'External Master DB joined on Hardware Model + Unity OE Version: Hardware EOSS (XT AFA Jul 2030 / Hybrid Jan 2033 / Gen 1 Jul 2026) & OE EOSS.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Hardware Model & Unity OE',
      previewRows: [
        {
          'Hardware Model & Unity OE': 'Unity XT 480F (Unity OE 5.5.5.0.5.073)',
          'Hardware End-of-Sale & EOSS Date': 'XT AFA EOS Aug 1, 2025 / EOSS Jul 31, 2030 (Gen 1 passed Jul 31, 2026)',
          'Unity OE Release EOSS Matrix (KB 000020641)': '5.5.5 EOSS Oct 2028 · 5.4.1 EOSS Dec 31, 2026 · 5.3.1 EOSS Passed Oct 31, 2026',
          'DSA / CVE Advisory Severity Counts': 'External Master DB Lookup on Model + fullVersion',
        },
      ],
    },
  ],

  reportHeaders: [
    // Sheet 1: System Summary
    { id: 'u-s1-model', reportName: 'System Summary', mainColumnName: 'Array Identity', columnName: 'Array Name & Model', rawFieldPath: 'entries[].content.name + " (" + model + ")"', cliFieldPath: '/sys/general show -> System name / Model', webUiFieldPath: 'System -> System View', fileName: 'system.json', cliFileName: 'uemcli_sys_general.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Joins basicSystemInfo & External Lifecycle DB.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s1-serial', reportName: 'System Summary', mainColumnName: 'Array Identity', columnName: 'Serial Number & Overall Health', rawFieldPath: 'entries[].content.serialNumber + " (" + health.value + ")"', cliFieldPath: '/sys/general show -> Serial number / Health state', webUiFieldPath: 'System -> System View -> Serial', fileName: 'system.json', cliFileName: 'uemcli_sys_general.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'CKM* serial joins External Dell EOL DB.', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s1-oe', reportName: 'System Summary', mainColumnName: 'Software & API', columnName: 'Unity OE Version & API Baseline', rawFieldPath: 'installedSoftwareVersion.fullVersion + basicSystemInfo.apiVersion', cliFieldPath: '/sys/soft/ver show -> Version', webUiFieldPath: 'Settings -> Software -> Software Upgrades', fileName: 'software_versions.json', cliFileName: 'uemcli_soft_ver.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Cross-checked against basic_system_info.json.', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s1-basic', reportName: 'System Summary', mainColumnName: 'Software & API', columnName: 'API Version & Earliest Supported API', rawFieldPath: 'entries[].content.apiVersion + " / min " + earliestApiVersion', cliFieldPath: '/sys/soft/ver show -> Release', webUiFieldPath: 'System -> System View', fileName: 'basic_system_info.json', cliFileName: 'uemcli_soft_ver.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Unauthenticated handshake baseline.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s1-sp', reportName: 'System Summary', mainColumnName: 'Storage Processors', columnName: 'SP A & SP B Serial, Memory & Health', rawFieldPath: 'entries[].content.name / serialNumber / memorySize / health.value', cliFieldPath: '/env/sp show -detail -> SP A/B Serial / Memory / Health', webUiFieldPath: 'System -> System View -> Enclosures -> SP', fileName: 'storage_processors.json', cliFileName: 'uemcli_env_sp.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Flags rescue mode or failed SP.', clickable: 'Hardware & Disks', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s1-cap', reportName: 'System Summary', mainColumnName: 'Capacity & Efficiency', columnName: 'System Capacity (Total / Used / Free / Subscribed)', rawFieldPath: 'entries[].content.sizeTotal / sizeUsed / sizeFree / sizeSubscribed', cliFieldPath: '/stor/config/pool show -> Total / Used / Free', webUiFieldPath: 'Dashboard -> System Capacity', fileName: 'system_capacity.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Bytes / 1024^3 = GiB; never sum with pools/LUNs.', clickable: 'Storage Pools', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s1-eff', reportName: 'System Summary', mainColumnName: 'Capacity & Efficiency', columnName: 'Data Reduction & Overall Efficiency Ratio', rawFieldPath: 'entries[].content.dataReductionRatio + " / " + overallEfficiencyRatio', cliFieldPath: '/stor/config/pool show -> Data Reduction', webUiFieldPath: 'Dashboard -> Efficiency Savings', fileName: 'system_capacity.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Ratio', logicsIfAny: 'Hardware savings ratio for sizing.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s1-lic', reportName: 'System Summary', mainColumnName: 'Licensing', columnName: 'Installed Licenses', rawFieldPath: 'entries[].content.name + " (Valid=" + isValid + ")"', cliFieldPath: '/sys/lic show -> Feature / Valid', webUiFieldPath: 'Settings -> Software -> Licenses', fileName: 'licenses.json', cliFileName: 'uemcli_lic.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'OE 5.5.3+ requires .XML licenses.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s1-cnt-pool', reportName: 'System Summary', mainColumnName: 'Inventory Counts', columnName: 'Storage Pools Count', rawFieldPath: 'COUNT(pools.json -> entries[])', cliFieldPath: 'COUNT(/stor/config/pool)', webUiFieldPath: 'Storage -> Pools count', fileName: 'pools.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Storage Pools sheet.', clickable: 'Storage Pools', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'u-s1-cnt-lun', reportName: 'System Summary', mainColumnName: 'Inventory Counts', columnName: 'LUNs (Block) Count', rawFieldPath: 'COUNT(luns.json -> entries[])', cliFieldPath: 'COUNT(/stor/prov/luns/lun)', webUiFieldPath: 'Storage -> Block -> LUNs count', fileName: 'luns.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens LUNs (Block) sheet.', clickable: 'LUNs (Block)', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'u-s1-cnt-snap', reportName: 'System Summary', mainColumnName: 'Inventory Counts', columnName: 'Snapshots Count', rawFieldPath: 'COUNT(snaps.json -> entries[])', cliFieldPath: 'COUNT(/stor/prov/luns/lun snapshots)', webUiFieldPath: 'Storage -> Snapshots count', fileName: 'snaps.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Snapshots sheet.', clickable: 'Snapshots', depth: 'full', minUseCase: 'pre_migration', sourceType: 'derived' },
    { id: 'u-s1-cnt-host', reportName: 'System Summary', mainColumnName: 'Inventory Counts', columnName: 'Hosts & Initiators Count', rawFieldPath: 'COUNT(hosts.json -> entries[])', cliFieldPath: 'COUNT(/remote/host)', webUiFieldPath: 'Access -> Hosts count', fileName: 'hosts.json', cliFileName: 'uemcli_hosts.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Hosts, Initiators & HLU Maps sheet.', clickable: 'Hosts, Initiators & HLU Maps', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'u-s1-cnt-port', reportName: 'System Summary', mainColumnName: 'Inventory Counts', columnName: 'Target Ports Count', rawFieldPath: 'COUNT(fc_ports) + COUNT(ethernet_ports)', cliFieldPath: 'COUNT(/net/port/fc + eth)', webUiFieldPath: 'System -> System View -> I/O Ports', fileName: 'fc_ports.json', cliFileName: 'uemcli_fc_ports.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Target Ports (FC / Eth / iSCSI) sheet.', clickable: 'Target Ports (FC / Eth / iSCSI)', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'u-s1-cnt-nas', reportName: 'System Summary', mainColumnName: 'Inventory Counts', columnName: 'NAS Servers & File Systems Count', rawFieldPath: 'COUNT(nas_servers.json -> entries[])', cliFieldPath: 'COUNT(/net/nas/server)', webUiFieldPath: 'Storage -> File -> NAS Servers', fileName: 'nas_servers.json', cliFileName: 'uemcli_nas.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens NAS Servers & File Systems sheet.', clickable: 'NAS Servers & File Systems', depth: 'full', minUseCase: 'pre_migration', sourceType: 'derived' },
    { id: 'u-s1-cnt-hw', reportName: 'System Summary', mainColumnName: 'Inventory Counts', columnName: 'Hardware & Disks Count', rawFieldPath: 'COUNT(disks.json -> entries[])', cliFieldPath: 'COUNT(/env/disk)', webUiFieldPath: 'System -> System View -> Drives', fileName: 'disks.json', cliFileName: 'uemcli_env_disk.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Hardware & Disks sheet.', clickable: 'Hardware & Disks', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'u-s1-cnt-rep', reportName: 'System Summary', mainColumnName: 'Inventory Counts', columnName: 'Replication & Alerts Count', rawFieldPath: 'COUNT(replication_sessions) + COUNT(alerts)', cliFieldPath: 'COUNT(/prot/rep/session + /event/alert)', webUiFieldPath: 'Protection -> Replication & Events -> Alerts', fileName: 'replication_sessions.json', cliFileName: 'uemcli_rep.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Replication & Alerts sheet.', clickable: 'Replication & Alerts', depth: 'full', minUseCase: 'migration', sourceType: 'derived' },
    { id: 'u-s1-cnt-eol', reportName: 'System Summary', mainColumnName: 'Lifecycle Status', columnName: 'EOL & Advisory Status', rawFieldPath: 'External Master DB (Model + Unity OE)', cliFieldPath: 'External Master DB (Model + Unity OE)', webUiFieldPath: 'External Master DB', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'String', logicsIfAny: 'Opens Vulnerabilities & EOL sheet.', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'external_db' },

    // Sheet 2: Storage Pools
    { id: 'u-s2-id', reportName: 'Storage Pools', mainColumnName: 'Pool Identity', columnName: 'Pool Name & ID', rawFieldPath: 'entries[].content.name + " (" + id + ")"', cliFieldPath: '/stor/config/pool show -detail -> Name / ID', webUiFieldPath: 'Storage -> Pools -> Name', fileName: 'pools.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Unique Pool ID (pool_1) joined by LUNs & Filesystems.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s2-type', reportName: 'Storage Pools', mainColumnName: 'Pool Architecture', columnName: 'Pool Type, All-Flash & FAST Cache Flags', rawFieldPath: 'entries[].content.type / isAllFlash / isFASTCacheEnabled', cliFieldPath: '/stor/config/pool show -detail -> Type / FAST Cache', webUiFieldPath: 'Storage -> Pools -> Properties', fileName: 'pools.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Dynamic vs Traditional pool architecture.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s2-hlth', reportName: 'Storage Pools', mainColumnName: 'Pool Architecture', columnName: 'Pool Health', rawFieldPath: 'entries[].content.health.value / descriptions[0]', cliFieldPath: '/stor/config/pool show -detail -> Health state', webUiFieldPath: 'Storage -> Pools -> Health', fileName: 'pools.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: '5 = OK.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s2-cap', reportName: 'Storage Pools', mainColumnName: 'Capacity (Bytes)', columnName: 'Pool Total / Used / Free / Subscribed (Bytes)', rawFieldPath: 'entries[].content.sizeTotal / sizeUsed / sizeFree / sizeSubscribed', cliFieldPath: '/stor/config/pool show -detail -> Total / Used / Free / Subscribed', webUiFieldPath: 'Storage -> Pools -> Total / Used / Free', fileName: 'pools.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Convert raw Bytes / 1024^3 = GiB.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s2-drr', reportName: 'Storage Pools', mainColumnName: 'Efficiency', columnName: 'Data Reduction Ratio & %', rawFieldPath: 'entries[].content.dataReductionRatio + " (" + dataReductionPercent + "%)"', cliFieldPath: '/stor/config/pool show -detail -> Data Reduction', webUiFieldPath: 'Storage -> Pools -> Compression/DRR', fileName: 'pools.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Ratio', logicsIfAny: 'Pool inline reduction savings.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s2-thr', reportName: 'Storage Pools', mainColumnName: 'Thresholds', columnName: 'Alert Threshold %', rawFieldPath: 'entries[].content.alertThreshold', cliFieldPath: '/stor/config/pool show -detail -> Alert threshold', webUiFieldPath: 'Storage -> Pools -> Alert Threshold', fileName: 'pools.json', cliFileName: 'uemcli_pools.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Percent', logicsIfAny: 'Default 70–85% high watermark.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s2-hub', reportName: 'Storage Pools', mainColumnName: 'Navigation', columnName: 'Parent Array Hub', rawFieldPath: 'system.json -> name', cliFieldPath: '/sys/general show -> System name', webUiFieldPath: 'System -> System View', fileName: 'system.json', cliFileName: 'uemcli_sys_general.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Links back to System Summary.', clickable: 'System Summary', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },

    // Sheet 3: LUNs (Block)
    { id: 'u-s3-id', reportName: 'LUNs (Block)', mainColumnName: 'LUN Identity', columnName: 'LUN ID & Name', rawFieldPath: 'entries[].content.id + " · " + name', cliFieldPath: '/stor/prov/luns/lun show -detail -> ID / Name', webUiFieldPath: 'Storage -> Block -> LUNs -> Name', fileName: 'luns.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Unique LUN ID (sv_*).', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s3-wwn', reportName: 'LUNs (Block)', mainColumnName: 'LUN Identity', columnName: 'WWN & LUN Type', rawFieldPath: 'entries[].content.wwn + " (" + type + ")"', cliFieldPath: '/stor/prov/luns/lun show -detail -> WWN / Type', webUiFieldPath: 'Storage -> Block -> LUNs -> WWN', fileName: 'luns.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: '60:06:01:60:* SCSI NAA identifier.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s3-pool', reportName: 'LUNs (Block)', mainColumnName: 'Placement', columnName: 'Pool Name', rawFieldPath: 'entries[].content.pool.id / name', cliFieldPath: '/stor/prov/luns/lun show -detail -> Pool', webUiFieldPath: 'Storage -> Block -> LUNs -> Pool', fileName: 'luns.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Joins Storage Pools sheet.', clickable: 'Storage Pools', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s3-size', reportName: 'LUNs (Block)', mainColumnName: 'Capacity (Bytes)', columnName: 'Provisioned (sizeTotal) & Allocated (Bytes)', rawFieldPath: 'entries[].content.sizeTotal + " / " + sizeAllocated', cliFieldPath: '/stor/prov/luns/lun show -detail -> Size / Allocated', webUiFieldPath: 'Storage -> Block -> LUNs -> Size / Allocated', fileName: 'luns.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Convert raw Bytes / 1024^3 = GiB.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s3-thin', reportName: 'LUNs (Block)', mainColumnName: 'Efficiency Flags', columnName: 'Thin & Data Reduction Enabled', rawFieldPath: 'entries[].content.isThinEnabled + " / " + isDataReductionEnabled', cliFieldPath: '/stor/prov/luns/lun show -detail -> Thin / Data reduction', webUiFieldPath: 'Storage -> Block -> LUNs -> Thin / DRR', fileName: 'luns.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'Thin & inline compression flags.', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s3-sp', reportName: 'LUNs (Block)', mainColumnName: 'SP Ownership', columnName: 'Default SP vs Current SP (Trespass Check)', rawFieldPath: 'entries[].content.defaultNode + " vs " + currentNode', cliFieldPath: '/stor/prov/luns/lun show -detail -> Default SP / Current SP', webUiFieldPath: 'Storage -> Block -> LUNs -> SP Owner', fileName: 'luns.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Alert if currentNode != defaultNode (LUN trespassed).', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s3-snap', reportName: 'LUNs (Block)', mainColumnName: 'Protection', columnName: 'Snapshot Count', rawFieldPath: 'entries[].content.snapCount', cliFieldPath: '/stor/prov/luns/lun show -detail -> Snapshots', webUiFieldPath: 'Storage -> Block -> LUNs -> Snapshots', fileName: 'luns.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Snapshots sheet.', clickable: 'Snapshots', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s3-host', reportName: 'LUNs (Block)', mainColumnName: 'Host Access', columnName: 'Mapped Host(s) & HLU (hostAccess)', rawFieldPath: 'entries[].content.hostAccess[].host.id + " (HLU " + hlu + ")"', cliFieldPath: '/remote/host/hlu show -detail -> Host / HLU', webUiFieldPath: 'Storage -> Block -> LUNs -> Access', fileName: 'luns.json', cliFileName: 'uemcli_hlu.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Links to Hosts, Initiators & HLU Maps.', clickable: 'Hosts, Initiators & HLU Maps', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 4: Snapshots
    { id: 'u-s4-name', reportName: 'Snapshots', mainColumnName: 'Identity', columnName: 'Snapshot Name', rawFieldPath: 'entries[].content.name', cliFieldPath: '/stor/prov/luns/lun show -detail -> Snapshot name', webUiFieldPath: 'Storage -> Snapshots -> Name', fileName: 'snaps.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Block & File snapshot identifier.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s4-src', reportName: 'Snapshots', mainColumnName: 'Parent', columnName: 'Source Resource (LUN / Filesystem)', rawFieldPath: 'entries[].content.storageResource.id / lun.id / filesystem.id', cliFieldPath: '/stor/prov/luns/lun show -detail -> Source LUN/FS', webUiFieldPath: 'Storage -> Snapshots -> Storage Resource', fileName: 'snaps.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens LUNs (Block) sheet.', clickable: 'LUNs (Block)', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s4-time', reportName: 'Snapshots', mainColumnName: 'Lifecycle', columnName: 'Creation & Expiration Time', rawFieldPath: 'entries[].content.creationTime + " -> " + expirationTime', cliFieldPath: '/stor/prov/luns/lun show -detail -> Creation / Expiration', webUiFieldPath: 'Storage -> Snapshots -> Created / Expires', fileName: 'snaps.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Date', logicsIfAny: 'ISO-8601 UTC creation & expiration schedule.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s4-size', reportName: 'Snapshots', mainColumnName: 'Capacity & State', columnName: 'Snapshot Size (Bytes) & State', rawFieldPath: 'entries[].content.size + " / state " + state', cliFieldPath: '/stor/prov/luns/lun show -detail -> Size / State', webUiFieldPath: 'Storage -> Snapshots -> Size / State', fileName: 'snaps.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Snapshot logical capacity (Bytes).', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s4-flags', reportName: 'Snapshots', mainColumnName: 'Retention Policy', columnName: 'Read-Only & Auto-Delete Flags', rawFieldPath: 'entries[].content.isReadOnly + " / " + isAutoDelete', cliFieldPath: '/stor/prov/luns/lun show -detail -> Access / Auto-delete', webUiFieldPath: 'Storage -> Snapshots -> Properties', fileName: 'snaps.json', cliFileName: 'uemcli_luns.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'Retention flags.', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 5: Hosts, Initiators & HLU Maps
    { id: 'u-s5-host', reportName: 'Hosts, Initiators & HLU Maps', mainColumnName: 'Host Identity', columnName: 'Host Name & ID', rawFieldPath: 'entries[].content.name + " (" + id + ")"', cliFieldPath: '/remote/host show -detail -> Name / ID', webUiFieldPath: 'Access -> Hosts -> Name', fileName: 'hosts.json', cliFileName: 'uemcli_hosts.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Unique host record (Host_1).', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s5-os', reportName: 'Hosts, Initiators & HLU Maps', mainColumnName: 'Host OS', columnName: 'Host OS Type & Health', rawFieldPath: 'entries[].content.osType + " · " + health.value', cliFieldPath: '/remote/host show -detail -> OS type / Health', webUiFieldPath: 'Access -> Hosts -> OS Type', fileName: 'hosts.json', cliFileName: 'uemcli_hosts.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Host OS type drives ALUA/multipathing settings.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s5-init', reportName: 'Hosts, Initiators & HLU Maps', mainColumnName: 'Initiators', columnName: 'Initiator Protocol & ID (WWPN / IQN)', rawFieldPath: 'entries[].content.type + ": " + initiatorId', cliFieldPath: '/remote/host show -detail -> Initiators (WWPN/IQN)', webUiFieldPath: 'Access -> Initiators -> Initiator ID', fileName: 'host_initiators.json', cliFileName: 'uemcli_hosts.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Joined via parentHost.id -> hosts.json.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s5-path', reportName: 'Hosts, Initiators & HLU Maps', mainColumnName: 'Fabric Login', columnName: 'Logged-In Status & Target Port / Portal', rawFieldPath: 'entries[].content.isLoggedIn + " -> " + (fcPort.id || iscsiPortal.id)', cliFieldPath: '/remote/host show -detail -> Logged In / Path', webUiFieldPath: 'Access -> Initiators -> Paths', fileName: 'host_initiator_paths.json', cliFileName: 'uemcli_hosts.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Target Ports (FC / Eth / iSCSI) sheet.', clickable: 'Target Ports (FC / Eth / iSCSI)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s5-hlu', reportName: 'Hosts, Initiators & HLU Maps', mainColumnName: 'LUN Mapping', columnName: 'Mapped LUN Name & HLU Number', rawFieldPath: 'luns[].name + " (HLU " + hostAccess[].hlu + ")"', cliFieldPath: '/remote/host/hlu show -detail -> LUN / HLU', webUiFieldPath: 'Access -> Hosts -> LUNs', fileName: 'luns.json', cliFileName: 'uemcli_hlu.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens LUNs (Block) sheet.', clickable: 'LUNs (Block)', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },

    // Sheet 6: Target Ports (FC / Eth / iSCSI)
    { id: 'u-s6-id', reportName: 'Target Ports (FC / Eth / iSCSI)', mainColumnName: 'Port Identity', columnName: 'SP & Port Name', rawFieldPath: 'entries[].content.storageProcessor.id + " · " + name + " (" + id + ")"', cliFieldPath: '/net/port/fc show & /net/port/eth show -> SP / Port', webUiFieldPath: 'System -> System View -> I/O Ports', fileName: 'fc_ports.json', cliFileName: 'uemcli_fc_ports.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Combines SP A & SP B FC and Ethernet target ports.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s6-proto', reportName: 'Target Ports (FC / Eth / iSCSI)', mainColumnName: 'Layer 2 / SAN ID', columnName: 'Port Protocol & Address (WWPN / MAC)', rawFieldPath: 'fcPort.wwn || ethernetPort.macAddress', cliFieldPath: '/net/port/fc show -> WWN / /net/port/eth show -> MAC', webUiFieldPath: 'System -> System View -> WWN / MAC', fileName: 'fc_ports.json', cliFileName: 'uemcli_fc_ports.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Target WWPN joined cleanly with Brocade/Cisco SAN FLOGI.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s6-link', reportName: 'Target Ports (FC / Eth / iSCSI)', mainColumnName: 'Link & Speed', columnName: 'Link Up, Current Speed & MTU', rawFieldPath: 'entries[].content.isLinkUp + " · " + speed + " · MTU " + mtu', cliFieldPath: '/net/port/eth show -detail -> Link / Speed / MTU', webUiFieldPath: 'Settings -> Access -> Ethernet', fileName: 'ethernet_ports.json', cliFileName: 'uemcli_eth_ports.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Verifies 25GbE/32G link up and MTU 9000 jumbo frames.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s6-iscsi', reportName: 'Target Ports (FC / Eth / iSCSI)', mainColumnName: 'iSCSI Portal', columnName: 'iSCSI Portal IP, Netmask, Gateway & VLAN', rawFieldPath: 'entries[].content.ipAddress + " / " + netmask + " · VLAN " + vlanId', cliFieldPath: '/net/port/eth show -detail -> iSCSI Portal IP / VLAN', webUiFieldPath: 'Settings -> Access -> iSCSI Interfaces', fileName: 'iscsi_portals.json', cliFileName: 'uemcli_eth_ports.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Joined to ethernetPort.id.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 7: NAS Servers & File Systems
    { id: 'u-s7-nas', reportName: 'NAS Servers & File Systems', mainColumnName: 'NAS Identity', columnName: 'NAS Server Name', rawFieldPath: 'entries[].content.name + " (" + id + ")"', cliFieldPath: '/net/nas/server show -detail -> Name / ID', webUiFieldPath: 'Storage -> File -> NAS Servers', fileName: 'nas_servers.json', cliFileName: 'uemcli_nas.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Returns [] gracefully on Block-only deployments.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s7-sp', reportName: 'NAS Servers & File Systems', mainColumnName: 'SP Ownership', columnName: 'Home SP vs Current SP & Multi-Protocol', rawFieldPath: 'entries[].content.homeSP.id + " vs " + currentSP.id + " · " + isMultiProtocolEnabled', cliFieldPath: '/net/nas/server show -detail -> Home SP / Current SP / Multiprotocol', webUiFieldPath: 'Storage -> File -> NAS Servers -> SP / Protocol', fileName: 'nas_servers.json', cliFileName: 'uemcli_nas.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Alert when currentSP != homeSP (NAS server failed over).', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s7-pool', reportName: 'NAS Servers & File Systems', mainColumnName: 'Pool Placement', columnName: 'NAS Pool', rawFieldPath: 'entries[].content.pool.id', cliFieldPath: '/net/nas/server show -detail -> Pool', webUiFieldPath: 'Storage -> File -> NAS Servers -> Pool', fileName: 'nas_servers.json', cliFileName: 'uemcli_nas.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Storage Pools sheet.', clickable: 'Storage Pools', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s7-fs', reportName: 'NAS Servers & File Systems', mainColumnName: 'File Systems', columnName: 'File System Name & Sizes (Bytes)', rawFieldPath: 'entries[].content.name + " · " + sizeTotal + " / " + sizeUsed + " (Thin/DRR)"', cliFieldPath: '/stor/prov/fs show -detail -> Name / Size / Used / Thin / DRR', webUiFieldPath: 'Storage -> File -> File Systems', fileName: 'filesystems.json', cliFileName: 'uemcli_fs.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Bytes / 1024^3 = GiB; joined by nasServer.id.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'u-s7-shares', reportName: 'NAS Servers & File Systems', mainColumnName: 'SMB & NFS Exports', columnName: 'SMB / CIFS Shares & NFS Exports', rawFieldPath: 'cifsShare.entries[].content.name + " | " + nfsShare.entries[].content.name', cliFieldPath: '/stor/prov/fs/cifs show & /stor/prov/fs/nfs show -> Share / Export', webUiFieldPath: 'Storage -> File -> SMB Shares / NFS Shares', fileName: 'cifs_nfs_shares.json', cliFileName: 'uemcli_cifs.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Captures SMB encryption, CA & NFS host RW/RO ACLs.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 8: Hardware & Disks
    { id: 'u-s8-slot', reportName: 'Hardware & Disks', mainColumnName: 'Disk Identity', columnName: 'Component / Disk Slot', rawFieldPath: 'entries[].content.name + " (Slot " + slotNumber + ")"', cliFieldPath: '/env/disk show -detail -> ID / Slot', webUiFieldPath: 'System -> System View -> Enclosures -> Drives', fileName: 'disks.json', cliFileName: 'uemcli_env_disk.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Drive location inside DPE or DAE.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s8-enc', reportName: 'Hardware & Disks', mainColumnName: 'Enclosures', columnName: 'Enclosure Model & Serial (DPE / DAE)', rawFieldPath: 'dpe.entries[].content + dae.entries[].content -> model / serialNumber', cliFieldPath: '/env/disk show -detail -> Enclosure / Bus', webUiFieldPath: 'System -> System View -> Enclosures', fileName: 'enclosures_dpe_dae.json', cliFileName: 'uemcli_env_disk.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Lists head DPE and bus-attached DAE expansion shelves.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s8-sp', reportName: 'Hardware & Disks', mainColumnName: 'Controllers (SPs)', columnName: 'SP Serial, Part & RAM', rawFieldPath: 'entries[].content.name + " " + serialNumber + " (" + memorySize + ")"', cliFieldPath: '/env/sp show -detail -> Serial / Part / Memory', webUiFieldPath: 'System -> System View -> SPs', fileName: 'storage_processors.json', cliFileName: 'uemcli_env_sp.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Captures partNumber, memorySize, isRescueMode & needsReplacement.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s8-tech', reportName: 'Hardware & Disks', mainColumnName: 'Drive Specs', columnName: 'Disk Tier, Technology & Firmware', rawFieldPath: 'entries[].content.tierType / diskTechnology / model / firmwareVersion', cliFieldPath: '/env/disk show -detail -> Tier / Type / Model / Firmware', webUiFieldPath: 'System -> System View -> Drives -> Firmware', fileName: 'disks.json', cliFileName: 'uemcli_env_disk.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Flags drive firmware advisories.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s8-cap', reportName: 'Hardware & Disks', mainColumnName: 'Raw vs Usable Bytes', columnName: 'Disk Usable / Raw Size (Bytes) & Health', rawFieldPath: 'entries[].content.size + " / " + rawSize + " · " + health.value', cliFieldPath: '/env/disk show -detail -> Size / Raw size / Health', webUiFieldPath: 'System -> System View -> Drives -> Size', fileName: 'disks.json', cliFileName: 'uemcli_env_disk.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Raw Bytes; do NOT sum with Pool or LUN totals.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'u-s8-pool', reportName: 'Hardware & Disks', mainColumnName: 'Pool Binding', columnName: 'Assigned Pool', rawFieldPath: 'entries[].content.pool.id', cliFieldPath: '/env/disk show -detail -> Pool', webUiFieldPath: 'System -> System View -> Drives -> Pool', fileName: 'disks.json', cliFileName: 'uemcli_env_disk.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Storage Pools sheet.', clickable: 'Storage Pools', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 9: Replication & Alerts
    { id: 'u-s9-id', reportName: 'Replication & Alerts', mainColumnName: 'Replication Session', columnName: 'Session / Alert ID', rawFieldPath: 'entries[].content.name + " (" + id + ")"', cliFieldPath: '/prot/rep/session show -detail -> Name / ID', webUiFieldPath: 'Protection & Mobility -> Replication -> Sessions', fileName: 'replication_sessions.json', cliFileName: 'uemcli_rep.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Replication session identifier.', clickable: '', depth: 'general', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'u-s9-peer', reportName: 'Replication & Alerts', mainColumnName: 'Endpoints', columnName: 'Replication Source, Dest & Remote System', rawFieldPath: 'entries[].content.srcResourceId + " -> " + dstResourceId + " @ " + remoteSystem.name', cliFieldPath: '/prot/rep/session show -detail -> Source / Destination / Remote System', webUiFieldPath: 'Protection & Mobility -> Replication -> Remote System', fileName: 'replication_sessions.json', cliFileName: 'uemcli_rep.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Tracks source-to-target DR dependency.', clickable: '', depth: 'general', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'u-s9-rpo', reportName: 'Replication & Alerts', mainColumnName: 'Sync & RPO', columnName: 'Replication Status, Sync State & RPO (s)', rawFieldPath: 'entries[].content.status / syncState / maxTimeOutOfSync / lastSyncTime', cliFieldPath: '/prot/rep/session show -detail -> Status / Sync state / RPO', webUiFieldPath: 'Protection & Mobility -> Replication -> Sync State', fileName: 'replication_sessions.json', cliFileName: 'uemcli_rep.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'maxTimeOutOfSync in seconds.', clickable: '', depth: 'general', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'u-s9-alert', reportName: 'Replication & Alerts', mainColumnName: 'Active Alerts', columnName: 'Active Alert Timestamp, Severity & Component', rawFieldPath: 'entries[].content.timestamp + " · " + severity + " · " + component.name', cliFieldPath: '/event/alert show -> Time / Severity / Component', webUiFieldPath: 'Events -> Alerts', fileName: 'alerts.json', cliFileName: 'uemcli_alerts.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Filtered to active state == 1.', clickable: '', depth: 'general', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'u-s9-msg', reportName: 'Replication & Alerts', mainColumnName: 'Alert Details', columnName: 'Alert Message & Acknowledged Flag', rawFieldPath: 'entries[].content.message + " · Ack: " + isAcknowledged', cliFieldPath: '/event/alert show -> Message / Acknowledged', webUiFieldPath: 'Events -> Alerts -> Description', fileName: 'alerts.json', cliFileName: 'uemcli_alerts.txt', webUiFileName: 'unity_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Highlights unresolved hardware or trespassed LUN notices.', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },

    // Sheet 10: Vulnerabilities & EOL (External Master DB)
    { id: 'u-s10-key', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Join Keys', columnName: 'Hardware Model & Unity OE', rawFieldPath: 'system.model + " (" + installedSoftwareVersion.fullVersion + ")"', cliFieldPath: '/sys/general show (Model) + /sys/soft/ver show', webUiFieldPath: 'System -> System View (Model + OE)', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'String', logicsIfAny: 'External Master DB join key (not an unmapped error).', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'model + fullVersion' },
    { id: 'u-s10-hw-eoss', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Hardware Lifecycle', columnName: 'Hardware End-of-Sale & EOSS Date', rawFieldPath: 'External_DB.dell_unity_hw_eol[model].eoss_date', cliFieldPath: 'External_DB.dell_unity_hw_eol[model].eoss_date', webUiFieldPath: 'External Master DB', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'Date', logicsIfAny: 'Unity XT AFA EOS Aug 1, 2025 / EOSS Jul 31, 2030; XT Hybrid Jan 31, 2033; Gen 1 EOSS Jul 31, 2026; UnityVSA Dec 31, 2027.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'model' },
    { id: 'u-s10-oe-eoss', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Software Lifecycle', columnName: 'Unity OE Release EOSS Matrix (KB 000020641)', rawFieldPath: 'External_DB.dell_unity_oe_eoss[fullVersion].eoss_date', cliFieldPath: 'External_DB.dell_unity_oe_eoss[fullVersion].eoss_date', webUiFieldPath: 'External Master DB', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'Date', logicsIfAny: '5.5.5 EOSS Oct 2028; 5.5.4 EOSS Mar 2028; 5.4.1 EOSS Dec 31, 2026; 5.3.1 EOSS Passed Oct 31, 2026.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'fullVersion' },
    { id: 'u-s10-cve', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Security Advisories', columnName: 'DSA / CVE Advisory Severity Counts', rawFieldPath: 'External_DB.dell_dsa_matrix[fullVersion].severity_summary', cliFieldPath: 'External_DB.dell_dsa_matrix[fullVersion].severity_summary', webUiFieldPath: 'External Master DB', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'String', logicsIfAny: 'Maps Critical/High Dell Security Advisories (DSAs) offline.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'fullVersion' },
  ],

  traps: [
    {
      id: 'trap-unity-1',
      number: 1,
      title: 'Header X-EMC-REST-CLIENT: true Is Mandatory on Every Request',
      severity: 'critical',
      detail:
        'Omitting the custom HTTP header X-EMC-REST-CLIENT: true causes Dell Unity ECOM to reject requests with HTTP 400 or 406 even when Basic Auth credentials and session cookies are valid.',
      affectedFiles: ['basic_system_info.json', 'system.json', 'luns.json'],
      affectedTabs: ['System Summary', 'LUNs (Block)'],
    },
    {
      id: 'trap-unity-2',
      number: 2,
      title: 'No ?fields=* Wildcard (Explicit fields= Required)',
      severity: 'critical',
      detail:
        'Unisphere REST does NOT support ?fields=*. Calling GET /api/types/lun/instances without an explicit comma-separated fields=... query string returns only {"id": "sv_1"} with zero attributes.',
      affectedFiles: ['luns.json', 'pools.json', 'hosts.json', 'disks.json'],
      affectedTabs: ['LUNs (Block)', 'Storage Pools', 'Hosts, Initiators & HLU Maps', 'Hardware & Disks'],
    },
    {
      id: 'trap-unity-3',
      number: 3,
      title: 'Mandatory CSRF Logout (POST /api/types/loginSessionInfo/action/logout)',
      severity: 'critical',
      detail:
        'Capture EMC-CSRF-TOKEN from the initial GET /api/types/loginSessionInfo/instances response headers and always POST /api/types/loginSessionInfo/action/logout with that token and session cookie inside finally: to avoid exhausting active Unisphere sessions.',
      affectedFiles: ['login_session.json'],
      affectedTabs: ['System Summary'],
    },
    {
      id: 'trap-unity-4',
      number: 4,
      title: '3-Layer Storage Separation & entries[].content Wrapper',
      severity: 'warning',
      detail:
        'Every Unity REST collection wraps objects inside entries[].content and reports capacity metrics in raw Bytes (/ 1024^3 = GiB). Never sum physical disks + storage pools + LUNs + file systems together.',
      affectedFiles: ['system_capacity.json', 'pools.json', 'luns.json', 'filesystems.json', 'disks.json'],
      affectedTabs: ['System Summary', 'Storage Pools', 'LUNs (Block)', 'NAS Servers & File Systems', 'Hardware & Disks'],
    },
    {
      id: 'trap-unity-5',
      number: 5,
      title: 'Check SP Trespass (currentNode != defaultNode & currentSP != homeSP)',
      severity: 'warning',
      detail:
        'Comparing currentNode vs defaultNode on LUNs (and currentSP vs homeSP on NAS servers) immediately highlights trespassed workloads or failed Storage Processors prior to cutover.',
      affectedFiles: ['luns.json', 'nas_servers.json', 'alerts.json'],
      affectedTabs: ['LUNs (Block)', 'NAS Servers & File Systems', 'Replication & Alerts'],
    },
    {
      id: 'trap-unity-6',
      number: 6,
      title: 'Unity OE 5.5.x TLS 1.2 & .XML License Prerequisites + uemcli Password Characters',
      severity: 'info',
      detail:
        'Unity OE 5.5 enforces TLS 1.2+ only (and 5.5.3+ requires .XML licenses); when using uemcli, avoid shell characters (#!?|$*[]{}"\'&) in the operator password to prevent error 0x6000068.',
      affectedFiles: ['licenses.json', 'software_versions.json'],
      affectedTabs: ['System Summary', 'Vulnerabilities & EOL'],
    },
  ],

  objectModelNodes: [
    { id: 'u-node-sys', reportName: 'System Summary', label: 'System Summary', sourceFile: 'system.json + system_capacity.json', isHub: true, primaryKey: 'serialNumber', minUseCase: 'infra', defaultX: 600, defaultY: 85 },
    { id: 'u-node-eol', reportName: 'Vulnerabilities & EOL', label: 'Vulnerabilities & EOL', sourceFile: 'EXTERNAL_LIFECYCLE_DB', isExternal: true, primaryKey: 'model + fullVersion', minUseCase: 'infra', defaultX: 250, defaultY: 85 },
    { id: 'u-node-repl', reportName: 'Replication & Alerts', label: 'Replication & Alerts', sourceFile: 'replication_sessions.json + alerts.json', primaryKey: 'id', minUseCase: 'migration', defaultX: 950, defaultY: 85 },
    { id: 'u-node-pool', reportName: 'Storage Pools', label: 'Storage Pools', sourceFile: 'pools.json', primaryKey: 'id (pool_1)', minUseCase: 'infra', defaultX: 300, defaultY: 245 },
    { id: 'u-node-hw', reportName: 'Hardware & Disks', label: 'Hardware & Disks', sourceFile: 'dpe/dae + disks.json + sp', primaryKey: 'id', minUseCase: 'infra', defaultX: 740, defaultY: 245 },
    { id: 'u-node-ports', reportName: 'Target Ports (FC / Eth / iSCSI)', label: 'Target Ports (FC/Eth/iSCSI)', sourceFile: 'fc_ports.json + eth + iscsi', primaryKey: 'id (wwn / ipAddress)', minUseCase: 'infra', defaultX: 1020, defaultY: 245 },
    { id: 'u-node-lun', reportName: 'LUNs (Block)', label: 'LUNs (Block)', sourceFile: 'luns.json', primaryKey: 'id (sv_1 / wwn)', minUseCase: 'infra', defaultX: 220, defaultY: 410 },
    { id: 'u-node-nas', reportName: 'NAS Servers & File Systems', label: 'NAS Servers & File Systems', sourceFile: 'nas_servers.json + filesystems.json', primaryKey: 'id (nas_1 / fs_1)', minUseCase: 'pre_migration', defaultX: 560, defaultY: 410 },
    { id: 'u-node-snap', reportName: 'Snapshots', label: 'Snapshots', sourceFile: 'snaps.json', primaryKey: 'id', minUseCase: 'pre_migration', defaultX: 220, defaultY: 575 },
    { id: 'u-node-host', reportName: 'Hosts, Initiators & HLU Maps', label: 'Hosts, Initiators & HLU', sourceFile: 'hosts + host_initiators + paths', isBridge: true, primaryKey: 'id (Host_1 / initiatorId)', minUseCase: 'infra', defaultX: 700, defaultY: 575 },
  ],

  objectModelEdges: [
    { id: 'u-edge-1', source: 'u-node-sys', target: 'u-node-pool', joinKey: 'system.id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'u-edge-2', source: 'u-node-sys', target: 'u-node-hw', joinKey: 'system.id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'u-edge-3', source: 'u-node-sys', target: 'u-node-ports', joinKey: 'storageProcessor.id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'u-edge-4', source: 'u-node-sys', target: 'u-node-repl', joinKey: 'system.id', cardinality: '1:N', minUseCase: 'migration' },
    { id: 'u-edge-5', source: 'u-node-sys', target: 'u-node-eol', joinKey: 'model + fullVersion', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
    { id: 'u-edge-6', source: 'u-node-pool', target: 'u-node-lun', joinKey: 'pool.id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'u-edge-7', source: 'u-node-pool', target: 'u-node-nas', joinKey: 'pool.id / nasServer.id', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'u-edge-8', source: 'u-node-lun', target: 'u-node-snap', joinKey: 'lun.id / storageResource.id', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'u-edge-9', source: 'u-node-lun', target: 'u-node-host', joinKey: 'hostAccess[].host.id / hlu', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'u-edge-10', source: 'u-node-host', target: 'u-node-ports', joinKey: 'initiatorId / fcPort.id', cardinality: 'M:N', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default dellUnityXtBlueprint;

