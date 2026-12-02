import type { DeviceBlueprint } from '../../types/blueprint';

const MSA_SYNTH_SYSTEM = JSON.stringify(
  {
    system: [
      {
        'system-name': 'HPE-MSA-01',
        'system-contact': 'storage-ops@corp.local',
        'system-location': 'DC-EAST-R02-U12',
        'system-information': 'Primary SMB VMware & SQL SAN Array',
        'vendor-name': 'HPE',
        'product-id': 'MSA 2070 FC',
        'product-brand': 'HPE MSA',
        'scsi-vendor-id': 'HPE',
        'scsi-product-id': 'MSA 2070 FC',
        'enclosure-count': 1,
        'midplane-serial-number': '2S6650A001',
        health: 'OK',
        'health-numeric': 0,
        'current-node-wwn': '208000c0ff510001',
      },
    ],
    status: [{ 'response-type': 'Success', 'response-type-numeric': 0, response: 'Command completed successfully.' }],
  },
  null,
  2,
);

const MSA_SYNTH_VERSIONS = JSON.stringify(
  {
    versions: [
      {
        'object-name': 'versions',
        'controller-id': 'A',
        'bundle-version': 'IN320R001-4.0.1',
        'build-date': 'Fri Oct 09 09:10:00 UTC 2026',
        'sc-fw': 'IN320R001',
        'mc-fw': '4.0.1',
        'hardware-version': '2070-G7',
      },
      {
        'object-name': 'versions',
        'controller-id': 'B',
        'bundle-version': 'IN320R001-4.0.1',
        'build-date': 'Fri Oct 09 09:10:00 UTC 2026',
        'sc-fw': 'IN320R001',
        'mc-fw': '4.0.1',
        'hardware-version': '2070-G7',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_CONTROLLERS = JSON.stringify(
  {
    controllers: [
      {
        'controller-id': 'A',
        'serial-number': '2S6650CTLA',
        'part-number': 'S0K93A',
        status: 'Operational',
        'redundancy-mode': 'Active-Active ULP',
        'redundancy-status': 'Redundant',
        'ip-address': '192.0.2.98',
        'cache-memory-size': 16384,
        health: 'OK',
      },
      {
        'controller-id': 'B',
        'serial-number': '2S6650CTLB',
        'part-number': 'S0K93A',
        status: 'Operational',
        'redundancy-mode': 'Active-Active ULP',
        'redundancy-status': 'Redundant',
        'ip-address': '192.0.2.99',
        'cache-memory-size': 16384,
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_ENCLOSURES = JSON.stringify(
  {
    enclosures: [
      {
        'enclosure-id': 0,
        model: 'HPE MSA 2070 SFF',
        'serial-number': '2S6650A001',
        'midplane-serial-number': '2S6650A001',
        'number-of-disks': 24,
        status: 'Up',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_FRUS = JSON.stringify(
  {
    frus: [
      {
        name: 'IOM A',
        'enclosure-id': 0,
        description: 'HPE MSA 2070 32Gb FC Controller A',
        'part-number': 'S0K93A',
        'serial-number': '2S6650CTLA',
        'fru-status': 'OK',
        'fru-location': 'Controller Slot A',
      },
      {
        name: 'Chassis Midplane',
        'enclosure-id': 0,
        description: 'MSA 2U24 SFF Midplane',
        'part-number': 'R0Q73A',
        'serial-number': '2S6650A001',
        'fru-status': 'OK',
        'fru-location': 'Chassis 0',
      },
      {
        name: 'PSU 0',
        'enclosure-id': 0,
        description: 'AC 580W Redundant Power Supply',
        'part-number': 'Q1H48A',
        'serial-number': '2S6650PSU0',
        'fru-status': 'OK',
        'fru-location': 'PSU Bay 0',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_SENSORS = JSON.stringify(
  {
    sensors: [
      { 'sensor-name': 'CTL-A CPU Temp', 'enclosure-id': 0, 'sensor-type': 'Temperature', value: '41 C', status: 'OK' },
      { 'sensor-name': 'PSU-0 Voltage', 'enclosure-id': 0, 'sensor-type': 'Voltage', value: '12.06 V', status: 'OK' },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_FANS = JSON.stringify(
  {
    fans: [
      { name: 'Fan 0 (PSU 0)', 'enclosure-id': 0, speed: 5250, health: 'OK', status: 'Up' },
      { name: 'Fan 1 (PSU 1)', 'enclosure-id': 0, speed: 5210, health: 'OK', status: 'Up' },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_POOLS = JSON.stringify(
  {
    pools: [
      {
        name: 'A',
        'serial-number': '00c0ff5100010000aaaa01000000',
        'storage-type': 'Virtual',
        'owner-controller': 'A',
        'total-size': '14.5TiB',
        'total-size-numeric': 31214174208,
        'total-avail': '6.2TiB',
        'total-avail-numeric': 13346910208,
        overcommit: 'Disabled',
        'low-threshold': '50%',
        'mid-threshold': '75%',
        'high-threshold': '90%',
        health: 'OK',
      },
      {
        name: 'B',
        'serial-number': '00c0ff5100010000bbbb02000000',
        'storage-type': 'Virtual',
        'owner-controller': 'B',
        'total-size': '14.5TiB',
        'total-size-numeric': 31214174208,
        'total-avail': '11.8TiB',
        'total-avail-numeric': 25397460992,
        overcommit: 'Disabled',
        'low-threshold': '50%',
        'mid-threshold': '75%',
        'high-threshold': '90%',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_DISK_GROUPS = JSON.stringify(
  {
    'disk-groups': [
      {
        name: 'dg_msadp_01',
        pool: 'A',
        raidtype: 'MSA-DP+',
        tier: 'Performance',
        'storage-type': 'Virtual',
        diskcount: 22,
        sparecount: 2,
        'size-numeric': 31214174208,
        'freespace-numeric': 13346910208,
        status: 'FTOL',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_DISKS = JSON.stringify(
  {
    disks: [
      {
        location: '0.1',
        'enclosure-id': 0,
        slot: 1,
        vendor: 'HPE',
        model: 'EG001920JWVKA',
        revision: 'HPD9',
        'serial-number': 'S640MSA000001',
        architecture: 'SSD',
        interface: 'SAS',
        'size-numeric': 3750748848,
        usage: 'VIRTUAL POOL',
        'disk-group': 'dg_msadp_01',
        'ssd-life-left': 98,
        health: 'OK',
      },
      {
        location: '0.24',
        'enclosure-id': 0,
        slot: 24,
        vendor: 'HPE',
        model: 'EG001920JWVKA',
        revision: 'HPD9',
        'serial-number': 'S640MSA000024',
        architecture: 'SSD',
        interface: 'SAS',
        'size-numeric': 3750748848,
        usage: 'GLOBAL SP',
        'disk-group': '',
        'ssd-life-left': 100,
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_VOLUMES = JSON.stringify(
  {
    volumes: [
      {
        'volume-name': 'VOL-VMFS-01',
        wwn: '600c0ff00051a1b2c3d4e50000000001',
        'serial-number': '00c0ff51a1b200000000000101000000',
        'storage-pool-name': 'A',
        'volume-type': 'base',
        'size-numeric': 8589934592,
        'allocated-size-numeric': 4509715660,
        'total-size': '4.0TiB',
        'tier-affinity': 'Performance',
        health: 'OK',
      },
      {
        'volume-name': 'VOL-SQL-01',
        wwn: '600c0ff00051a1b2c3d4e50000000002',
        'serial-number': '00c0ff51a1b200000000000201000000',
        'storage-pool-name': 'A',
        'volume-type': 'standard',
        'size-numeric': 4294967296,
        'allocated-size-numeric': 2576980377,
        'total-size': '2.0TiB',
        'tier-affinity': 'No Affinity',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_SNAPSHOTS = JSON.stringify(
  {
    snapshots: [
      {
        name: 'SNAP-VMFS-01_Hourly',
        'master-volume-name': 'VOL-VMFS-01',
        'creation-date-time': '2026-12-02 04:00:00',
        'snap-data-numeric': 209715200,
        'retention-priority': 'medium',
        status: 'Available',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_MAPS = JSON.stringify(
  {
    'volume-view': [
      {
        volume: 'VOL-VMFS-01',
        'volume-serial': '00c0ff51a1b200000000000101000000',
        'initiator-id': '21000024ff31d001',
        'initiator-nickname': 'ESXI-01-HBA0',
        'host-group': 'HG-ESXI-PROD',
        lun: 0,
        access: 'read-write',
        ports: 'A1,A2,B1,B2',
      },
      {
        volume: 'VOL-SQL-01',
        'volume-serial': '00c0ff51a1b200000000000201000000',
        'initiator-id': 'iqn.1998-01.com.vmware:esxi-01',
        'initiator-nickname': 'ESXI-01-ISCSI',
        'host-group': 'HG-ESXI-PROD',
        lun: 1,
        access: 'read-write',
        ports: 'A3,B3',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_INITIATORS = JSON.stringify(
  {
    initiator: [
      {
        id: '21000024ff31d001',
        nickname: 'ESXI-01-HBA0',
        'host-interface-type': 'FC',
        discovered: 'Yes',
        mapped: 'Yes',
        profile: 'Standard',
      },
      {
        id: 'iqn.1998-01.com.vmware:esxi-01',
        nickname: 'ESXI-01-ISCSI',
        'host-interface-type': 'iSCSI',
        discovered: 'Yes',
        mapped: 'Yes',
        profile: 'Standard',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_HOST_GROUPS = JSON.stringify(
  {
    'host-groups': [
      {
        'host-group-name': 'HG-ESXI-PROD',
        hosts: ['ESXI-01', 'ESXI-02'],
        initiators: ['21000024ff31d001', 'iqn.1998-01.com.vmware:esxi-01'],
        'mapped-volumes': ['VOL-VMFS-01', 'VOL-SQL-01'],
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_PORTS = JSON.stringify(
  {
    port: [
      {
        port: 'A1',
        controller: 'A',
        'port-type': 'FC',
        'target-id': '207000c0ff510001',
        status: 'Up',
        'actual-speed': '32G',
        'configured-speed': 'Auto',
        health: 'OK',
      },
      {
        port: 'B1',
        controller: 'B',
        'port-type': 'FC',
        'target-id': '217000c0ff510001',
        status: 'Up',
        'actual-speed': '32G',
        'configured-speed': 'Auto',
        health: 'OK',
      },
      {
        port: 'A3',
        controller: 'A',
        'port-type': 'iSCSI',
        'target-id': 'iqn.2015-11.com.hpe:storage.msa2070.2s6650a001',
        status: 'Up',
        'actual-speed': '25G',
        'configured-speed': '25G',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_NETWORK = JSON.stringify(
  {
    'network-parameters': [
      { controller: 'A', 'ip-address': '192.0.2.98', subnet: '255.255.255.0', gateway: '192.0.2.1', 'mac-address': '00:c0:ff:51:00:2a' },
      { controller: 'B', 'ip-address': '192.0.2.99', subnet: '255.255.255.0', gateway: '192.0.2.1', 'mac-address': '00:c0:ff:51:00:2b' },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_NTP = JSON.stringify(
  {
    'ntp-status': [{ 'ntp-enabled': 'Enabled', 'ntp-server-address': '192.0.2.254', 'ntp-state': 'Synchronized' }],
  },
  null,
  2,
);

const MSA_SYNTH_PROTOCOLS = JSON.stringify(
  {
    protocols: [
      {
        http: 'Disabled',
        https: 'Enabled',
        ssh: 'Enabled',
        smis: 'Enabled',
        snmp: 'Disabled',
        ftp: 'Disabled',
        sftp: 'Enabled',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_LICENSE = JSON.stringify(
  {
    license: [
      {
        feature: 'Advanced Data Services (ADS) Suite',
        status: 'Licensed',
        'performance-tiering': 'Enabled',
        'snapshot-limit': '512',
        'remote-snap': 'Licensed',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_ALERTS = JSON.stringify(
  {
    alerts: [
      {
        'alert-id': 501,
        severity: 'Informational',
        description: 'Automated Tiering scan completed on Pool A.',
        resolved: 'Yes',
        'time-stamp': '2026-12-01 06:15:00',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_REPL_SETS = JSON.stringify(
  {
    'replication-set': [
      {
        name: 'RSNAP-SQL-DR',
        'primary-volume': 'VOL-SQL-01',
        'secondary-system': 'HPE-MSA-DR-02',
        'sync-status': 'In Sync',
        'run-status': 'Scheduled',
      },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_REMOTE_SYS = JSON.stringify(
  {
    'remote-systems': [{ name: 'HPE-MSA-DR-02', address: '192.0.2.198', status: 'Operational', transport: 'FC' }],
  },
  null,
  2,
);

const MSA_SYNTH_CTL_STATS = JSON.stringify(
  {
    'controller-statistics': [
      { 'controller-id': 'A', 'cpu-load': 15, iops: 15800, 'bytes-per-second-numeric': 612368384, 'number-of-reads': 112004500, 'number-of-writes': 48201900 },
      { 'controller-id': 'B', 'cpu-load': 12, iops: 11200, 'bytes-per-second-numeric': 440401920, 'number-of-reads': 89120400, 'number-of-writes': 35201400 },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_VOL_STATS = JSON.stringify(
  {
    'volume-statistics': [
      { 'volume-name': 'VOL-VMFS-01', iops: 17400, 'bytes-per-second-numeric': 681574400, 'read-cache-hits': 45019401, 'write-cache-hits': 21401200 },
      { 'volume-name': 'VOL-SQL-01', iops: 9600, 'bytes-per-second-numeric': 371195904, 'read-cache-hits': 29029400, 'write-cache-hits': 12201900 },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_PORT_STATS = JSON.stringify(
  {
    'host-port-statistics': [
      { port: 'A1', iops: 9120, 'bytes-per-second-numeric': 361758720, 'avg-rsp-time': 280 },
      { port: 'B1', iops: 8640, 'bytes-per-second-numeric': 341835776, 'avg-rsp-time': 270 },
    ],
  },
  null,
  2,
);

const MSA_SYNTH_COLLECTION_DATE = JSON.stringify(
  {
    collected_at_utc: '2026-12-02T12:15:00Z',
    array_host: '192.0.2.98',
    system_name: 'HPE-MSA-01',
    method: 'msa_native_api',
  },
  null,
  2,
);

export const hpeMsaBlueprint: DeviceBlueprint = {
  id: 'hpe-msa',
  domainId: 'storage_san',
  brand: 'HPE',
  deviceFamily: 'MSA 2070 / 2060 / 2050',
  architectureSummary:
    'Single-array HPE MSA Storage (Gen 7 2070/2072, Gen 6 1060/2060/2062, Gen 5 1050/2050/2052) over built-in HTTPS TCP 443 Native API (GET /api/login/<sha256("user_pass")>, Accept: application/json + datatype: json, 1:1 /api/show/* URIs, mandatory GET /api/exit) or SSH TCP 22 CLI (set cli-parameters pager off) using the built-in monitor role with wbi / cli interfaces.',
  lastVerifiedDate: '2026-12-02',
  verificationBadge: 'HPE MSA Matrix · Notice a00130838en_us · CLI dp00005398en_us Verified (Oct/Nov 2026)',
  honestLimitations: [
    '*-numeric Capacities Are in 512-Byte Blocks (NOT Bytes!): Fields like size-numeric, allocated-size-numeric, and total-size-numeric return 512-byte sector counts — multiply by 512 before dividing by 1024^3 for GiB.',
    'HPE Uses wbi Interface & midplane-serial-number (NO Service Tag): Enable HTTP/JSON API via interfaces wbi,cli on monitor users and capture the chassis serial from system.json midplane-serial-number / frus.json.',
    'XML Default Unless Accept: application/json + datatype: json Sent: Omitting datatype: json yields XML even on /api/login/..., breaking JSON parsers.',
    'Mandatory GET /api/exit & Single-Session Pacing (~0.3s): Reuse one sessionKey with ~0.3s pacing and always run GET /api/exit inside finally: to avoid controller stalls.',
    'Local SHA256 ("user_pass") vs LDAP Basic Auth: Local accounts hash "<user>_<pass>" with SHA256 on GET /api/login/<hash>; LDAP/AD users must pass Basic Auth on GET /api/login.',
    'Smart Assist Versioning & Gen 5 Boundaries: Gen 6/7 append -<SmartAssist> (e.g. IN320R001-4.0.1, IN210P004-4.0.1). Gen 5 (VL270P008) does NOT support Redfish/Swordfish or MSA-DP+, and disk revision catches critical SSD firmware alerts (Notice a00130838en_us).',
  ],
  clientChecklistHeader: 'HPE MSA 2070 / 2060 / 2050 — Pre-Collection Prerequisites',
  clientSetupStepsMarkdown: `HPE MSA Storage (Gen 7 / Gen 6 / Gen 5) — Client Pre-Collection Onboarding Guide
===============================================================================

Target Endpoint: Controller A Management IP (or B): https://192.0.2.98 / HPE-MSA-01
Required Ports:  HTTPS TCP 443 (MSA Native API / SMU v4) | SSH TCP 22 (SSH CLI)
Least-Privilege: monitor role (Read-Only — never manage) with wbi / cli interfaces enabled
Auth Mechanism:  GET /api/login/<sha256("user_pass")> -> sessionKey + datatype: json + GET /api/exit

Option 1: SMU v4 Web UI (~2 mins)
  1. Open https://192.0.2.98 as manage -> Settings -> Users -> Add User.
  2. Create collector_ro, Role = Monitor (Read-Only), Interfaces = Web / API (WBI) (and CLI if needed), Base = Base 2.
  3. Confirm HTTPS is enabled under Settings -> Network -> Services.

Option 2: HPE MSA SSH CLI User Creation & Protocol Check
  create user interfaces wbi,cli locale English password "<StrongPass>" roles monitor collector_ro
  show protocols`,

  prerequisiteSummary: {
    targetLabel: 'Target Endpoint',
    targetValue: 'Controller A Mgmt IP (or B)',
    targetSub: 'Management IP of Controller A (192.0.2.98) or Controller B (192.0.2.99) — HPE-MSA-01.',
    roleLabel: 'Least-Privilege Role',
    roleValue: 'monitor',
    neverRolesLabel: 'Never manage role',
    roleSub: 'Built-in read-only monitor role with wbi (Web/API) and/or cli interfaces enabled.',
    portSummaryByMethod: {
      msa_native_api: {
        title: 'HTTPS TCP 443',
        sub: 'Controller A/B Native HTTPS API (/api/login/<sha256>, /api/show/*, /api/exit) via wbi interface.',
      },
      ssh_cli: {
        title: 'SSH TCP 22',
        sub: 'Direct read-only SSH session on Controller A (192.0.2.98) using monitor role (cli interface).',
      },
      web_ui: {
        title: 'HTTPS TCP 443 (SMU v4)',
        sub: 'HPE Storage Management Utility v4 web console & MSA Health Check log bundle export.',
      },
    },
    authSummaryByMethod: {
      msa_native_api: {
        title: 'SHA256 SessionKey + datatype: json',
        sub: 'GET /api/login/<sha256("user_pass")> -> sessionKey + datatype: json + GET /api/exit (LDAP uses Basic Auth GET /api/login).',
      },
      ssh_cli: {
        title: 'SSH Password / Key + Pager Off',
        sub: 'Local monitor user (cli interface) executing read-only show* commands with set cli-parameters pager off.',
      },
      web_ui: {
        title: 'Browser Session (monitor · wbi)',
        sub: 'SMU v4 Web UI login for visual inspection & Health Check log zip download.',
      },
    },
  },

  onboardingGuide: {
    cliFirst: false,
    guiTabLabel: 'SMU v4 Web UI (~2 mins)',
    guiSteps: [
      'Open https://192.0.2.98 as manage -> Settings -> Users -> Add User.',
      'Create collector_ro with Role = Monitor, Interfaces = Web / API (WBI) (and CLI if needed), Base = Base 2.',
      'Confirm HTTPS is enabled under Settings -> Network -> Services.',
    ],
    cliTabLabel: 'SSH CLI User Creation & Protocol Check',
    cliSteps: [
      'Create read-only monitor account: create user interfaces wbi,cli locale English password "<StrongPass>" roles monitor collector_ro.',
      'Verify HTTPS state with show protocols (enable via set protocols https enabled if disabled).',
    ],
    cliCodeBlock: `create user interfaces wbi,cli locale English password "<StrongPass>" roles monitor collector_ro
show protocols`,
    verifyTabLabel: '1-Minute Verification Test (curl)',
    verifyProbes: [
      {
        label: '1. SHA256 user_password login + datatype: json',
        command: 'curl -sk -H "Accept: application/json" -H "datatype: json" https://192.0.2.98/api/login/<HASH>',
      },
      {
        label: '2. Query /api/show/system & close session via /api/exit',
        command:
          'curl -sk -H "sessionKey: <KEY>" -H "Accept: application/json" -H "datatype: json" https://192.0.2.98/api/show/system && curl -sk -H "sessionKey: <KEY>" https://192.0.2.98/api/exit',
      },
    ],
    plainTextGuide: 'HPE MSA 2070 / 2060 / 2050 — monitor role setup via SMU v4 or create user interfaces wbi,cli.',
  },

  methodRequirements: {
    msa_native_api: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Controller A Mgmt IP (or B)',
      targetSub: 'Controller A (192.0.2.98) or Controller B (192.0.2.99) running built-in MSA HTTPS API.',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Collector Jump Host -> Controller A/B HTTPS TCP 443 (requires wbi interface & HTTPS enabled).',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'monitor (wbi enabled)',
      neverRolesLabel: 'Never manage',
      roleSub: 'Built-in read-only monitor role with Web/API (wbi) interface enabled and Base 2 units.',
      authTitle: 'SHA256 SessionKey + datatype: json',
      authSub: 'GET /api/login/<sha256("user_pass")> -> sessionKey header + datatype: json + GET /api/exit (LDAP uses Basic Auth GET /api/login).',
      setupSummary: 'Enable WBI interface on monitor account, confirm HTTPS via show protocols, and verify SHA256 curl lifecycle.',
      setupOptions: [
        {
          id: 'msa_smu_ui',
          tabLabel: 'SMU v4 Web UI (~2 mins)',
          kind: 'gui',
          codeBlockLabel: 'LDAP & Header Reminder',
          steps: [
            'Open https://192.0.2.98 in a browser and log in as manage.',
            'Navigate to Settings -> Users -> Add User -> enter username collector_ro and a strong password.',
            'Select Role = Monitor (Read-Only), enable Interfaces = Web / API (WBI) (and CLI if needed), set Base = Base 2, and save.',
            'Confirm HTTPS is enabled under Settings -> Network -> Services.',
          ],
          codeBlock: `# Auth Method Summary:
# - Local user: SHA256("collector_ro_<PASS>") -> GET /api/login/<HASH>
# - LDAP user:  Authorization: Basic ...     -> GET /api/login
# - Mandatory headers on EVERY call: Accept: application/json + datatype: json`,
        },
        {
          id: 'msa_cli_user',
          tabLabel: 'SSH CLI User Creation & Protocol Check',
          kind: 'cli',
          codeBlockLabel: 'HPE MSA CLI (manage)',
          steps: [
            'Create collector_ro with wbi and cli interfaces, locale English, and role monitor.',
            'Run show protocols and confirm Secure Web Browser Interface (HTTPS): Enabled (run set protocols https enabled if disabled).',
          ],
          codeBlock: `# 1. Create monitor user with Web/API (wbi) and CLI interfaces
create user interfaces wbi,cli locale English password "<StrongPass>" roles monitor collector_ro

# 2. Verify HTTPS (WBI) protocol state (enable if stopped)
show protocols
# set protocols https enabled`,
        },
      ],
      verifyTabLabel: '1-Minute Verification Test (curl)',
      verifyProbes: [
        {
          label: '1. Generate SHA256 hash of "collector_ro_<PASS>"',
          command: 'printf "collector_ro_<PASS>" | sha256sum',
        },
        {
          label: '2. Login & capture sessionKey from status[0].response',
          command: 'curl -sk -H "Accept: application/json" -H "datatype: json" https://192.0.2.98/api/login/<HASH>',
        },
        {
          label: '3. Query /api/show/system JSON & mandatory /api/exit logout',
          command:
            'curl -sk -H "sessionKey: <KEY>" -H "Accept: application/json" -H "datatype: json" https://192.0.2.98/api/show/system && curl -sk -H "sessionKey: <KEY>" https://192.0.2.98/api/exit',
        },
      ],
    },
    ssh_cli: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Controller A Mgmt IP',
      targetSub: 'Direct SSH TCP 22 access to Controller A management IP (192.0.2.98).',
      portTitle: 'SSH TCP 22',
      portSub: 'Collector Jump Host -> Controller A SSH TCP 22 running non-paged read-only show* commands.',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'monitor (cli enabled)',
      neverRolesLabel: 'Never manage',
      roleSub: 'Built-in read-only monitor role with cli interface enabled.',
      authTitle: 'SSH Password / Key + Pager Off',
      authSub: 'Authenticate as collector_ro and prepend set cli-parameters pager off before every show* command.',
      setupSummary: 'Provision a read-only monitor user with cli interface enabled and test non-paged show system output.',
      setupOptions: [
        {
          id: 'msa_ssh_setup',
          tabLabel: 'MSA CLI User Setup (~1 min)',
          kind: 'cli',
          codeBlockLabel: 'HPE MSA CLI (manage)',
          steps: [
            'Log into HPE MSA Controller A via SSH or SMU v4 as manage.',
            'Create collector_ro with cli interface and roles monitor.',
            'Always prepend set cli-parameters pager off in scripted runs so long disk/map tables do not pause.',
          ],
          codeBlock: `create user interfaces cli locale English password "<StrongPass>" roles monitor collector_ro
show protocols`,
        },
      ],
      verifyTabLabel: '1-Minute SSH CLI Verification',
      verifyProbes: [
        {
          label: '1. Verify non-paged system identity & midplane serial over SSH',
          command: 'ssh collector_ro@192.0.2.98 "set cli-parameters pager off; show system"',
        },
        {
          label: '2. Verify pools, MSA-DP+ disk groups & firmware bundle over SSH',
          command: 'ssh collector_ro@192.0.2.98 "set cli-parameters pager off; show versions; show pools; show disk-groups"',
        },
      ],
    },
    web_ui: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Controller A Mgmt IP',
      targetSub: 'HPE Storage Management Utility v4 (SMU) on https://192.0.2.98.',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Browser HTTPS TCP 443 session to Controller A or Controller B SMU v4 console.',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'monitor (wbi enabled)',
      neverRolesLabel: 'Never manage',
      roleSub: 'Built-in read-only monitor role with Web/API (wbi) browser interface enabled.',
      authTitle: 'Browser Session',
      authSub: 'SMU v4 HTML5 login as collector_ro for visual review & MSA Health Check log zip export.',
      setupSummary: 'Confirm WBI monitor access in SMU v4 and capture an MSA Health Check log bundle if needed.',
      setupOptions: [
        {
          id: 'msa_smu_runbook',
          tabLabel: 'SMU v4 Browser & Health Check Bundle (~2 mins)',
          kind: 'gui',
          steps: [
            'Open https://192.0.2.98 and log in as manage -> Settings -> Users -> Add User -> collector_ro (Role = Monitor, Interface = WBI).',
            'Sign in as collector_ro to review Home, Pools, Volumes, Hosts, Ports, and Hardware components.',
            'Under Maintenance -> Support -> Collect Logs, export the MSA Health Check log zip package for offline engineering review.',
          ],
        },
      ],
      verifyTabLabel: '1-Minute SMU v4 Reachability Check',
      verifyProbes: [
        {
          label: 'Verify HPE MSA SMU v4 HTTPS port 443 responds',
          command: 'curl -skI https://192.0.2.98/',
        },
      ],
    },
  },

  authFlowBannerByMethod: {
    msa_native_api:
      'HPE MSA Native API Flow: GET /api/login/<sha256("user_pass")> (or Basic Auth for LDAP) + datatype: json -> Reuse sessionKey with 0.3s pacing across GET /api/show/* -> Mandatory GET /api/exit in finally:.',
    ssh_cli:
      'HPE MSA SSH CLI Flow: SSH TCP 22 (role: monitor, interface: cli) -> Always prepend set cli-parameters pager off -> Run read-only show* commands.',
    web_ui:
      'HPE SMU v4 Web UI Runbook: HTTPS TCP 443 browser login (monitor, wbi) -> Visual inspection & MSA Health Check log zip download.',
  },

  hardwareTiers: [
    {
      id: 'msa-gen7',
      name: 'MSA 2070 / 2072 (Gen 7)',
      shortName: 'MSA 2070/2072 (Gen 7)',
      requiredVersionId: 'msa-in320r001',
      tagline: 'Current flagship US SMB SAN (FC / iSCSI / SAS · IN320R001-4.0.1 Smart Assist · Redfish/Swordfish + Native API)',
      mediaType: '2U12 LFF / 2U24 SFF SAS Flash & Hybrid + JBOD Expansion',
      targetWorkload: 'US SMB VMware vSphere, Hyper-V, SQL Server, Edge & Veeam primary SAN',
      models: ['HPE MSA 2070', 'HPE MSA 2072 (All-Flash Starter Bundle)'],
      rawCapacityRange: 'Up to 4+ PB Raw',
      effectiveCapacityRange: 'Virtual Pools A / B with MSA-DP+ & Automated Performance Tiering',
      protocols: ['FC 32Gb', 'iSCSI 25/10GbE', 'SAS 12Gb Direct-Attach'],
      typicalLatency: '< 0.5 ms (Performance Tier SSD)',
      controllerArchitecture: 'Active-Active Gen 7 Dual Controllers (A & B) bundled with HPE MSA Smart Assist 4.0.1.',
      supportStatus: 'Current Flagship Series (Oct 2026)',
    },
    {
      id: 'msa-gen6',
      name: 'MSA 1060 / 2060 / 2062 (Gen 6)',
      shortName: 'MSA 1060/2060 (Gen 6)',
      requiredVersionId: 'msa-in210p004',
      tagline: 'High-volume US SMB SAN (FC / 10GbE iSCSI / SAS · IN210P004-4.0.1 Smart Assist · Native API + Redfish/Swordfish)',
      mediaType: '2U12 LFF / 2U24 SFF SAS SSD & 10K/NL-SAS HDDs',
      targetWorkload: 'General SMB virtualization, ROBO branches, hybrid auto-tiered datasets',
      models: ['HPE MSA 1060', 'HPE MSA 2060', 'HPE MSA 2062'],
      rawCapacityRange: 'Up to 3+ PB Raw',
      effectiveCapacityRange: 'Virtual Pools (MSA-DP+ & Automated Performance/Standard/Archive Tiering)',
      protocols: ['FC 16Gb', 'iSCSI 10GbE', 'SAS 12Gb'],
      typicalLatency: '0.5 – 2.0 ms',
      controllerArchitecture: 'Active-Active Dual Controllers A & B (IN210P004-4.0.1 recommended Nov 2026 release).',
      supportStatus: 'Current Active SMB Standard',
    },
    {
      id: 'msa-gen5',
      name: 'MSA 1050 / 2050 / 2052 (Gen 5)',
      shortName: 'MSA 1050/2050 (Gen 5)',
      requiredVersionId: 'msa-vl270p008',
      tagline: 'Legacy active US SMB install base (top refresh/migration target · VL270P008 / VE270P008)',
      mediaType: '2U12 LFF / 2U24 SFF SAS SSD, 10K & Midline SAS',
      targetWorkload: 'Legacy SAN consolidation & hardware refresh migrations to MSA 2070 Gen 7 / Alletra',
      models: ['HPE MSA 1050', 'HPE MSA 2050', 'HPE MSA 2052'],
      rawCapacityRange: 'Up to 2+ PB Raw',
      effectiveCapacityRange: 'Virtual Pools (RAID 1/5/6/10 — no MSA-DP+, no Redfish/Swordfish)',
      protocols: ['FC 16Gb', 'iSCSI 10GbE', 'SAS 12Gb'],
      typicalLatency: '1.0 – 4.0 ms',
      controllerArchitecture: 'Dual Controllers A & B sharing identical /api/show/* & SSH CLI schema (final VL270P008 track).',
      supportStatus: 'Legacy Final Firmware / Top Refresh Target',
    },
  ],

  versions: [
    {
      id: 'msa-in320r001',
      label: 'IN320R001-4.0.1 (MSA Gen 7 — 2070 / 2072)',
      shortLabel: 'IN320R001-4.0.1',
      supportStatus: 'Current Flagship (Oct 9, 2026 · Smart Assist 4.0.1)',
      restApiVersion: 'MSA Native HTTPS API + Redfish/Swordfish',
      methodSupport: {
        msa_native_api: { status: 'preferred', badge: 'Preferred · Native HTTPS API (Universal Gen 5/6/7)' },
        ssh_cli: { status: 'supported', badge: 'Supported · Non-Paged SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · SMU v4 Web UI' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Gen 7 Flagship Release (IN320R001-4.0.1 — Oct 9, 2026)',
        summary: 'All 26 Native API GET endpoints, Smart Assist 4.0.1 metadata, MSA-DP+, and Tiering map with 0 unmapped fields.',
        bullets: [
          'Collect disk revision from disks.json to catch critical HPE SSD firmware notices.',
          'Always send Accept: application/json + datatype: json and call GET /api/exit in finally:.',
        ],
      },
    },
    {
      id: 'msa-in210p004',
      label: 'IN210P004-4.0.1 (MSA Gen 6 — 1060 / 2060 / 2062)',
      shortLabel: 'IN210P004-4.0.1',
      supportStatus: 'Current Recommended (Nov 10, 2026 · Supersedes IN210P003)',
      restApiVersion: 'MSA Native HTTPS API + Redfish/Swordfish',
      methodSupport: {
        msa_native_api: { status: 'preferred', badge: 'Preferred · Native HTTPS API (Smart Assist 4.0.1)' },
        ssh_cli: { status: 'supported', badge: 'Supported · Non-Paged SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · SMU v4 Web UI' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Gen 6 Recommended Standard (IN210P004-4.0.1 — Nov 10, 2026)',
        summary: 'Supersedes IN210P003 with Smart Assist 4.0.1. Per HPE Notice a00130838en_us, IN210P001 and earlier are Inactive.',
        bullets: [
          'Verify running bundle-version in versions.json against Active vs Inactive firmware status in Vulnerabilities & EOL.',
        ],
      },
    },
    {
      id: 'msa-older-gen6-7',
      label: 'IN300R007 / IN210P002–P003 (Older Active Gen 6/7)',
      shortLabel: 'IN300R007 / IN210P002–P003',
      supportStatus: 'Active-Superseded · Stepping Upgrade Rule (>2 Releases)',
      restApiVersion: 'MSA Native HTTPS API (/api/show/*)',
      methodSupport: {
        msa_native_api: { status: 'preferred', badge: 'Preferred · Full /api/show/* Compatibility' },
        ssh_cli: { status: 'supported', badge: 'Supported · Non-Paged SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · SMU v4 Web UI' },
      },
      deltaAlert: {
        severity: 'warning',
        title: 'Active-Superseded Firmware Stepping Alert',
        summary: 'HPE requires multi-hop stepping upgrades if running firmware more than 2 major releases behind IN320R001-4.0.1 or IN210P004-4.0.1.',
        bullets: [
          'Confirm exact bundle-version before scheduling online controller firmware updates prior to migration.',
        ],
      },
    },
    {
      id: 'msa-vl270p008',
      label: 'VL270P008 / VE270P008 (MSA Gen 5 — 2050 / 1050)',
      shortLabel: 'VL270P008 (Gen 5)',
      supportStatus: 'Final Gen 5 Track · Older VL270P007 Inactive May 4, 2026',
      restApiVersion: 'MSA Native HTTPS API ONLY (No Redfish · No MSA-DP+)',
      methodSupport: {
        msa_native_api: { status: 'preferred', badge: 'Preferred · Universal Native API Across Gen 5/6/7' },
        ssh_cli: { status: 'supported', badge: 'Supported · Non-Paged SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · SMU v3/v4 Web UI' },
      },
      deltaAlert: {
        severity: 'warning',
        title: 'Gen 5 Lifecycle & Feature Delta (Notice a00130838en_us)',
        summary: 'Final Gen 5 firmware release (VL270P007/VE270P007 went Inactive May 4, 2026). Gen 5 lacks Redfish/Swordfish and MSA-DP+ RAID — Native HTTPS API (/api/show/*) remains 100% compatible.',
        bullets: [
          'Expect RAID 1/5/6/10 (instead of MSA-DP+) on Gen 5 disk-groups.',
          'Ideal hardware refresh candidate to MSA 2070/2072 (Gen 7) or Alletra.',
        ],
      },
    },
  ],

  collectionMethods: [
    {
      id: 'msa_native_api',
      label: 'MSA Native HTTPS API (JSON)',
      shortLabel: 'MSA Native API',
      priorityRank: 1,
      transport: 'HTTPS TCP 443 -> /api/login/<sha256> + /api/show/* (wbi · datatype: json)',
      outputFormat: 'JSON Payloads (26 /api/show/* GETs + /api/login + /api/exit)',
      automationReadiness: 'Zero-Dependency Python 3 · --ldap, --pace 0.3s & /api/exit Cleanup',
      attributeCoverage: '100% Mapped (0 Unmapped across Gen 5, Gen 6 & Gen 7 · all 9 sheets)',
      limitations: 'Must send datatype: json + Accept: application/json (XML default) and always execute GET /api/exit.',
      bestWhenHint: 'Preferred & universal across Gen 5, Gen 6 & Gen 7 · Built-in HTTPS 443 API (GET /api/login/<sha256> + Accept: application/json + datatype: json + GET /api/exit).',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote:
          'Python 3 Standard Library ONLY — SHA256(user_pass) or --ldap Basic Auth, datatype: json, 0.3s pacing, and mandatory GET /api/exit in finally:.',
        supportedLanguages: ['python'],
        scriptPreset: 'msa_native_api_py',
      },
    },
    {
      id: 'ssh_cli',
      label: 'SSH CLI (show* Commands)',
      shortLabel: 'SSH CLI',
      priorityRank: 2,
      transport: 'SSH TCP 22 -> set cli-parameters pager off; show *',
      outputFormat: 'Clean Unpaged CLI Text Archives (.txt via monitor role)',
      automationReadiness: 'Zero-Dependency Bash · 1:1 Parity with /api/show/* Endpoints',
      attributeCoverage: '100% Parity Across System, Pools, MSA-DP+/Tiering, Volumes, Maps, Ports & Disks',
      limitations: 'Requires cli interface enabled on monitor account and set cli-parameters pager off.',
      bestWhenHint: 'Fallback when HTTPS/WBI is restricted · Direct SSH TCP 22 read-only show commands (set cli-parameters pager off).',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote: 'Bash ONLY — SSH loop prepending set cli-parameters pager off before every read-only show command.',
        supportedLanguages: ['bash'],
        scriptPreset: 'msa_ssh_cli',
      },
    },
    {
      id: 'web_ui',
      label: 'Storage Management Utility (SMU v4 Web UI)',
      shortLabel: 'SMU v4 Web UI',
      priorityRank: 3,
      transport: 'HTTPS TCP 443 Browser Console (SMU v4)',
      outputFormat: 'Manual Visual Inspection & MSA Health Check Log Bundle (.zip)',
      automationReadiness: 'Manual Runbook (Zero Scripts)',
      attributeCoverage: 'SMU v4 Dashboards, Tiering Views & Offline Health Check Archive',
      limitations: 'No automated ZIP collector script; use Collect Logs in SMU to grab offline Health Check bundle.',
      bestWhenHint: 'Manual visual verification & MSA Health Check log bundle export only (HTTPS 443).',
      scriptConfig: {
        mode: 'manual-runbook',
        preferredLanguageNote: 'Manual SMU v4 Web UI & Health Check Log Export Runbook — zero automated scripts.',
        runbookSteps: [
          'Open https://192.0.2.98 in Chrome/Edge and sign in as collector_ro (Role: Monitor, wbi interface).',
          'Capture Home System Overview, Firmware Bundle Version (IN320R001-4.0.1 / IN210P004-4.0.1), and Midplane Serial (2S6650A001).',
          'Inspect Pools, Disk Groups (MSA-DP+ & Performance/Standard/Archive tiering), Volumes, Hosts, and FC/iSCSI Target Ports.',
          'Under Maintenance -> Support -> Collect Logs, export the MSA Health Check log bundle zip if requested.',
        ],
      },
    },
  ],

  officialGuides: [
    {
      title: 'HPE MSA Official Firmware & Release Notes Matrix',
      url: 'https://h41111.www4.hpe.com/storage/msafirmware.html',
      docVersionScope: 'MSA Gen 7 / Gen 6 / Gen 5 Active & Smart Assist Firmware',
      verificationBadge: 'Official HPE Matrix · Verified Oct/Nov 2026',
      lastVerifiedDate: '2026-12-02',
      description: 'Official HPE MSA firmware matrix for IN320R001-4.0.1 (Gen 7), IN210P004-4.0.1 (Gen 6), and VL270P008 (Gen 5).',
    },
    {
      title: 'HPE Notice a00130838en_us — MSA Firmware & Support Policy (Oct 21, 2026)',
      url: 'https://support.hpe.com/hpesc/public/docDisplay?docId=a00130838en_us&docLocale=en_US',
      docVersionScope: 'Active vs Inactive Firmware Policy & May 4, 2026 Cutoff',
      verificationBadge: 'Official HPE Notice · Verified Oct 21, 2026',
      lastVerifiedDate: '2026-12-02',
      description: 'Documents Active vs Inactive HPE MSA firmware tracks and Smart Assist versioning policy.',
    },
    {
      title: 'HPE MSA 2070/2072 CLI Reference Guide (dp00005398en_us)',
      url: 'https://support.hpe.com/hpesc/public/docDisplay?docId=dp00005398en_us&docLocale=en_US',
      docVersionScope: 'MSA Native API, create user wbi/cli & show* CLI Reference',
      verificationBadge: 'Official HPE Guide · Verified',
      lastVerifiedDate: '2026-12-02',
      description: 'Documents create user interfaces wbi,cli roles monitor, show protocols, set cli-parameters pager off, and /api/show/* syntax.',
    },
    {
      title: 'HPE MSA 1060/2060/2062 Redfish/Swordfish API Guide (dp00006610en_us)',
      url: 'https://support.hpe.com/hpesc/public/docDisplay?docId=dp00006610en_us&docLocale=en_US',
      docVersionScope: 'MSA Gen 6/7 Redfish/Swordfish Notes (Excl. Gen 5)',
      verificationBadge: 'Official HPE Guide · Verified May 2026',
      lastVerifiedDate: '2026-12-02',
      description: 'Documents Redfish/Swordfish capabilities on MSA Gen 6 & Gen 7 arrays (noting Gen 5 requires Native API / CLI).',
    },
  ],

  networkRequirements: [
    {
      protocol: 'HTTPS',
      port: 'TCP 443',
      direction: 'Collector Host -> Controller A (192.0.2.98) / B (192.0.2.99)',
      methods: ['msa_native_api', 'web_ui'],
      purpose: 'HPE MSA Native HTTPS API (/api/login, /api/show/*, /api/exit) & SMU v4 Web UI (requires wbi interface & HTTPS enabled)',
      notes: 'Verify show protocols -> HTTPS Enabled.',
    },
    {
      protocol: 'SSH',
      port: 'TCP 22',
      direction: 'Collector Host -> Controller A Mgmt IP (192.0.2.98)',
      methods: ['ssh_cli'],
      purpose: 'Non-paged read-only CLI queries (set cli-parameters pager off; show *) using monitor role (cli interface)',
      notes: 'Ensure cli interface is enabled on collector_ro.',
    },
  ],

  authMethods: [
    {
      id: 'msa-auth-native',
      method: 'msa_native_api',
      title: 'SHA256 <user>_<pass> Login + sessionKey + /api/exit',
      roleRequired: 'monitor (wbi interface)',
      neverRequestRoles: ['manage'],
      endpointOrCommand: 'GET /api/login/<sha256("user_pass")> -> header sessionKey -> GET /api/exit',
      sessionHeaderOrMechanism: 'Headers: sessionKey, Accept: application/json, datatype: json (LDAP uses Basic Auth GET /api/login)',
      readOnlyGuarantee: 'monitor role cannot provision pools, volumes, LUN mappings, or alter firmware.',
      steps: [
        'Create user with interfaces wbi,cli and roles monitor.',
        'Hash "<username>_<password>" with SHA256 (or pass Basic Auth for LDAP) on /api/login.',
        'Send Accept: application/json and datatype: json on all /api/show/* GETs and run GET /api/exit in finally:.',
      ],
    },
    {
      id: 'msa-auth-ssh',
      method: 'ssh_cli',
      title: 'SSH Read-Only Auth (monitor · cli interface)',
      roleRequired: 'monitor (cli interface)',
      neverRequestRoles: ['manage'],
      endpointOrCommand: 'ssh collector_ro@192.0.2.98 "set cli-parameters pager off; show system"',
      sessionHeaderOrMechanism: 'SSH Password / Key with set cli-parameters pager off',
      readOnlyGuarantee: 'monitor CLI permissions allow read-only show* commands only.',
      steps: [
        'Create user with interfaces cli and roles monitor.',
        'Prepend set cli-parameters pager off before every show command.',
      ],
    },
    {
      id: 'msa-auth-webui',
      method: 'web_ui',
      title: 'SMU v4 Web UI Login (monitor · wbi)',
      roleRequired: 'monitor (wbi interface)',
      neverRequestRoles: ['manage'],
      endpointOrCommand: 'https://192.0.2.98',
      sessionHeaderOrMechanism: 'Browser HTTPS TCP 443 session (wbi)',
      readOnlyGuarantee: 'Monitor role restricts SMU to read-only inspection & log export.',
      steps: ['Sign into SMU v4 at https://192.0.2.98 as collector_ro.'],
    },
  ],

  commands: [
    // Auth & Session Lifecycle
    { id: 'cmd-msa-auth-login', method: 'msa_native_api', kind: 'auth', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/login/<sha256(user_pass)>', targetFileName: 'login_session.json', paginationNotes: 'Local users use SHA256("<user>_<pass>"); LDAP accounts use Basic Auth on GET /api/login. Send Accept: application/json + datatype: json.', feedsTabs: ['System Summary'], description: 'Authenticate and obtain single sessionKey token from status[0].response.' },
    { id: 'cmd-msa-auth-exit', method: 'msa_native_api', kind: 'auth', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/exit', targetFileName: 'exit_session.json', paginationNotes: 'Mandatory logout in finally: to avoid controller session exhaustion.', feedsTabs: ['System Summary'], description: 'Close active MSA Native API session cleanly.' },

    // 26 Verified GET /api/show/* Endpoints (Zero service-tag-info)
    { id: 'cmd-msa-system', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/system', apiPathSuffix: 'system', targetFileName: 'system.json', feedsTabs: ['System Summary', 'Vulnerabilities & EOL'], description: 'Array name, HPE vendor, MSA model, midplane-serial-number (primary serial) & overall health.' },
    { id: 'cmd-msa-versions', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/versions', apiPathSuffix: 'versions', targetFileName: 'versions.json', feedsTabs: ['System Summary', 'Vulnerabilities & EOL'], description: 'Smart Assist bundle-version (IN320R001-4.0.1 / IN210P004-4.0.1 / VL270P008), sc-fw & mc-fw per controller A/B.' },
    { id: 'cmd-msa-controllers', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/controllers', apiPathSuffix: 'controllers', targetFileName: 'controllers.json', feedsTabs: ['System Summary'], description: 'Controller A & B serials, part-numbers, redundancy status, management IPs & cache MB.' },
    { id: 'cmd-msa-enclosures', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/enclosures', apiPathSuffix: 'enclosures', targetFileName: 'enclosures.json', feedsTabs: ['Disks & Hardware FRUs'], description: 'Base and JBOD enclosure IDs, models, midplane serials, disk bays & health.' },
    { id: 'cmd-msa-frus', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/frus', apiPathSuffix: 'frus', targetFileName: 'frus.json', feedsTabs: ['Disks & Hardware FRUs'], description: 'FRU inventory: chassis midplane serial, IOM controllers, PSUs, part-numbers & statuses.' },
    { id: 'cmd-msa-sensors', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/sensor-status', apiPathSuffix: 'sensor-status', targetFileName: 'sensor_status.json', feedsTabs: ['Disks & Hardware FRUs'], description: 'Temperature & voltage sensor telemetry.' },
    { id: 'cmd-msa-fans', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/fans', apiPathSuffix: 'fans', targetFileName: 'fans.json', feedsTabs: ['Disks & Hardware FRUs'], description: 'Cooling fan RPMs & health.' },
    { id: 'cmd-msa-pools', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/pools', apiPathSuffix: 'pools', targetFileName: 'pools.json', feedsTabs: ['System Summary', 'Pools & Disk Groups (Tiering)'], description: 'Virtual Pools A & B, owner controller, total/avail [512B blocks!], overcommit & thresholds.' },
    { id: 'cmd-msa-dgs', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/disk-groups', apiPathSuffix: 'disk-groups', targetFileName: 'disk_groups.json', feedsTabs: ['Pools & Disk Groups (Tiering)'], description: 'Disk groups (MSA-DP+ / RAID6/5/10/1), auto-tier (Performance/Standard/Archive), disk/spare counts & 512B sizes.' },
    { id: 'cmd-msa-disks', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/disks', apiPathSuffix: 'disks', targetFileName: 'disks.json', feedsTabs: ['Disks & Hardware FRUs', 'Vulnerabilities & EOL'], description: 'Drive bays, HPE model/serial/firmware revision (catches HPD* SSD advisories), size [512B], usage & ssd-life-left %.' },
    { id: 'cmd-msa-volumes', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/volumes', apiPathSuffix: 'volumes', targetFileName: 'volumes.json', feedsTabs: ['Volumes (Block)'], description: 'Volumes, WWN, serial, pool owner, volume-type (base/standard vs snapshot), 512B block sizes & tier-affinity.' },
    { id: 'cmd-msa-snapshots', method: 'msa_native_api', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/api/show/snapshots', apiPathSuffix: 'snapshots', targetFileName: 'snapshots.json', feedsTabs: ['Snapshots'], description: 'Point-in-time snapshots, master-volume-name, creation date, snap-data [512B blocks] & retention priority.' },
    { id: 'cmd-msa-maps', method: 'msa_native_api', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/api/show/maps', apiPathSuffix: 'maps', targetFileName: 'maps.json', feedsTabs: ['Volumes (Block)', 'Hosts, Initiators & LUN Maps'], description: 'LUN masking mappings binding volumes, initiator WWPN/IQNs, host groups, LUN IDs & ports A1–B4.' },
    { id: 'cmd-msa-initiators', method: 'msa_native_api', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/api/show/initiators', apiPathSuffix: 'initiators', targetFileName: 'initiators.json', feedsTabs: ['Hosts, Initiators & LUN Maps'], description: 'Initiator WWPN/IQN/SAS IDs, nicknames, discovered/mapped flags & host interface types.' },
    { id: 'cmd-msa-hgs', method: 'msa_native_api', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/api/show/host-groups', apiPathSuffix: 'host-groups', targetFileName: 'host_groups.json', feedsTabs: ['Hosts, Initiators & LUN Maps'], description: 'Host group definitions, member hosts & mapped volumes.' },
    { id: 'cmd-msa-ports', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/ports', apiPathSuffix: 'ports', targetFileName: 'ports.json', feedsTabs: ['Target Ports (FC / iSCSI / SAS)'], description: 'Front-end host ports A1–B4 (FC, iSCSI, SAS), target WWPN/IQN, link status & speeds.' },
    { id: 'cmd-msa-net', method: 'msa_native_api', kind: 'data', minUseCase: 'migration', httpMethod: 'GET', commandOrPath: '/api/show/network-parameters', apiPathSuffix: 'network-parameters', targetFileName: 'network_parameters.json', feedsTabs: ['System Summary'], description: 'Controller A & B management IPv4 configuration, subnet, gateway & MAC.' },
    { id: 'cmd-msa-ntp', method: 'msa_native_api', kind: 'data', minUseCase: 'migration', httpMethod: 'GET', commandOrPath: '/api/show/ntp-status', apiPathSuffix: 'ntp-status', targetFileName: 'ntp_status.json', feedsTabs: ['System Summary'], description: 'NTP time synchronization status.' },
    { id: 'cmd-msa-proto', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/protocols', apiPathSuffix: 'protocols', targetFileName: 'protocols.json', feedsTabs: ['System Summary'], description: 'HTTPS/WBI, SSH, SMI-S, SNMP & FTP/SFTP management protocol enabled states.' },
    { id: 'cmd-msa-lic', method: 'msa_native_api', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/api/show/license', apiPathSuffix: 'license', targetFileName: 'license.json', feedsTabs: ['System Summary'], description: 'Advanced Data Services (ADS) suite state: Tiering, 512 Snapshots & Remote Snap.' },
    { id: 'cmd-msa-alerts', method: 'msa_native_api', kind: 'data', minUseCase: 'migration', httpMethod: 'GET', commandOrPath: '/api/show/alerts', apiPathSuffix: 'alerts', targetFileName: 'alerts.json', feedsTabs: ['Performance, Remote Snap & Alerts'], description: 'Active and historical array health/tiering alerts.' },
    { id: 'cmd-msa-repl', method: 'msa_native_api', kind: 'data', minUseCase: 'migration', httpMethod: 'GET', commandOrPath: '/api/show/replication-sets', apiPathSuffix: 'replication-sets', targetFileName: 'replication_sets.json', feedsTabs: ['Performance, Remote Snap & Alerts'], description: 'Remote Snap replication sets & sync status (gracefully [] if unused).' },
    { id: 'cmd-msa-remote', method: 'msa_native_api', kind: 'data', minUseCase: 'migration', httpMethod: 'GET', commandOrPath: '/api/show/remote-systems', apiPathSuffix: 'remote-systems', targetFileName: 'remote_systems.json', feedsTabs: ['Performance, Remote Snap & Alerts'], description: 'Registered Remote Snap peer MSA systems.' },
    { id: 'cmd-msa-cstats', method: 'msa_native_api', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/api/show/controller-statistics', apiPathSuffix: 'controller-statistics', targetFileName: 'controller_stats.json', feedsTabs: ['Performance, Remote Snap & Alerts'], description: 'Controller A & B CPU load %, IOPS & throughput bytes/s.' },
    { id: 'cmd-msa-vstats', method: 'msa_native_api', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/api/show/volume-statistics', apiPathSuffix: 'volume-statistics', targetFileName: 'volume_stats.json', feedsTabs: ['Performance, Remote Snap & Alerts'], description: 'Per-volume IOPS, bytes/s & read/write cache hits.' },
    { id: 'cmd-msa-pstats', method: 'msa_native_api', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/api/show/host-port-statistics', apiPathSuffix: 'host-port-statistics', targetFileName: 'host_port_stats.json', feedsTabs: ['Target Ports (FC / iSCSI / SAS)', 'Performance, Remote Snap & Alerts'], description: 'Per-host-port IOPS, throughput & avg response time us.' },

    // SSH CLI Fallback Commands (Zero service-tag-info)
    { id: 'cmd-msa-cli-sys', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show system', targetFileName: 'show_system.txt', cliOutputFileName: 'show_system.txt', feedsTabs: ['System Summary'], description: 'System name, product-id, midplane serial & health.' },
    { id: 'cmd-msa-cli-ver', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show versions', targetFileName: 'show_versions.txt', cliOutputFileName: 'show_versions.txt', feedsTabs: ['System Summary'], description: 'Controller A/B Smart Assist bundle firmware version.' },
    { id: 'cmd-msa-cli-ctl', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show controllers', targetFileName: 'show_controllers.txt', cliOutputFileName: 'show_controllers.txt', feedsTabs: ['System Summary'], description: 'Controller status, redundancy, cache & mgmt IPs.' },
    { id: 'cmd-msa-cli-encl', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show enclosures', targetFileName: 'show_enclosures.txt', cliOutputFileName: 'show_enclosures.txt', feedsTabs: ['Disks & Hardware FRUs'], description: 'Base/JBOD enclosures, model & midplane serials.' },
    { id: 'cmd-msa-cli-frus', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show frus', targetFileName: 'show_frus.txt', cliOutputFileName: 'show_frus.txt', feedsTabs: ['Disks & Hardware FRUs'], description: 'Chassis midplane, IOMs, PSUs & FRU status.' },
    { id: 'cmd-msa-cli-sens', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show sensor-status', targetFileName: 'show_sensor_status.txt', cliOutputFileName: 'show_sensor_status.txt', feedsTabs: ['Disks & Hardware FRUs'], description: 'Temperature/voltage sensors & fans.' },
    { id: 'cmd-msa-cli-pools', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show pools', targetFileName: 'show_pools.txt', cliOutputFileName: 'show_pools.txt', feedsTabs: ['System Summary', 'Pools & Disk Groups (Tiering)'], description: 'Storage pools A & B sizes, overcommit & thresholds.' },
    { id: 'cmd-msa-cli-dgs', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show disk-groups', targetFileName: 'show_disk_groups.txt', cliOutputFileName: 'show_disk_groups.txt', feedsTabs: ['Pools & Disk Groups (Tiering)'], description: 'Disk groups, MSA-DP+/RAID type & Auto-Tier level.' },
    { id: 'cmd-msa-cli-disks', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show disks', targetFileName: 'show_disks.txt', cliOutputFileName: 'show_disks.txt', feedsTabs: ['Disks & Hardware FRUs'], description: 'Physical drive bays, model, revision & SSD wear left %.' },
    { id: 'cmd-msa-cli-vols', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show volumes', targetFileName: 'show_volumes.txt', cliOutputFileName: 'show_volumes.txt', feedsTabs: ['Volumes (Block)'], description: 'Volumes, WWN, owner pool, provisioned vs allocated size & tier affinity.' },
    { id: 'cmd-msa-cli-snaps', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show snapshots', targetFileName: 'show_snapshots.txt', cliOutputFileName: 'show_snapshots.txt', feedsTabs: ['Snapshots'], description: 'Snapshots, master volume name & consumed space.' },
    { id: 'cmd-msa-cli-maps', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show maps', targetFileName: 'show_maps.txt', cliOutputFileName: 'show_maps.txt', feedsTabs: ['Volumes (Block)', 'Hosts, Initiators & LUN Maps'], description: 'Volume LUN mappings, initiators & host ports A1–B4.' },
    { id: 'cmd-msa-cli-inits', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show initiators', targetFileName: 'show_initiators.txt', cliOutputFileName: 'show_initiators.txt', feedsTabs: ['Hosts, Initiators & LUN Maps'], description: 'FC/iSCSI/SAS initiators, nicknames & discovered/mapped flags.' },
    { id: 'cmd-msa-cli-hgs', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show host-groups', targetFileName: 'show_host_groups.txt', cliOutputFileName: 'show_host_groups.txt', feedsTabs: ['Hosts, Initiators & LUN Maps'], description: 'Host group clusters & member hosts.' },
    { id: 'cmd-msa-cli-ports', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show ports', targetFileName: 'show_ports.txt', cliOutputFileName: 'show_ports.txt', feedsTabs: ['Target Ports (FC / iSCSI / SAS)'], description: 'Front-end ports A1–B4 target WWPN/IQN, link & speed.' },
    { id: 'cmd-msa-cli-net', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'show network-parameters', targetFileName: 'show_network_parameters.txt', cliOutputFileName: 'show_network_parameters.txt', feedsTabs: ['System Summary'], description: 'Controller A & B management IPs & subnet.' },
    { id: 'cmd-msa-cli-ntp', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'show ntp-status', targetFileName: 'show_ntp_status.txt', cliOutputFileName: 'show_ntp_status.txt', feedsTabs: ['System Summary'], description: 'NTP sync status.' },
    { id: 'cmd-msa-cli-proto', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show protocols', targetFileName: 'show_protocols.txt', cliOutputFileName: 'show_protocols.txt', feedsTabs: ['System Summary'], description: 'HTTPS/WBI, SSH, SMI-S & SFTP protocol states.' },
    { id: 'cmd-msa-cli-lic', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show license', targetFileName: 'show_license.txt', cliOutputFileName: 'show_license.txt', feedsTabs: ['System Summary'], description: 'ADS suite license entitlements.' },
    { id: 'cmd-msa-cli-alerts', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'show alerts', targetFileName: 'show_alerts.txt', cliOutputFileName: 'show_alerts.txt', feedsTabs: ['Performance, Remote Snap & Alerts'], description: 'Active/historical array alerts.' },
    { id: 'cmd-msa-cli-repl', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'show replication-sets', targetFileName: 'show_replication_sets.txt', cliOutputFileName: 'show_replication_sets.txt', feedsTabs: ['Performance, Remote Snap & Alerts'], description: 'Remote Snap replication sets & peer systems.' },
    { id: 'cmd-msa-cli-stats', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show controller-statistics; show volume-statistics; show host-port-statistics', targetFileName: 'show_statistics.txt', cliOutputFileName: 'show_statistics.txt', feedsTabs: ['Performance, Remote Snap & Alerts', 'Target Ports (FC / iSCSI / SAS)'], description: 'Controller, volume & port IOPS/throughput counters.' },

    // Web UI Manual Captures
    { id: 'cmd-msa-ui-smu', method: 'web_ui', kind: 'data', minUseCase: 'infra', commandOrPath: 'SMU v4 -> Home / Pools / Volumes / Maintenance -> Collect Logs', targetFileName: 'msa_healthcheck_logs.zip', feedsTabs: ['System Summary', 'Pools & Disk Groups (Tiering)', 'Volumes (Block)', 'Snapshots', 'Hosts, Initiators & LUN Maps', 'Target Ports (FC / iSCSI / SAS)', 'Disks & Hardware FRUs', 'Performance, Remote Snap & Alerts'], description: 'SMU v4 visual capture and exported MSA Health Check diagnostic bundle.' },
  ],

  syntheticFiles: [
    { id: 'sf-msa-sys', fileName: 'system.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/system', description: 'HPE MSA identity, midplane serial & health.', schemaHighlights: ['system[0].product-id', 'midplane-serial-number'], content: MSA_SYNTH_SYSTEM },
    { id: 'sf-msa-ver', fileName: 'versions.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/versions', description: 'Smart Assist bundle firmware versions.', schemaHighlights: ['versions[].bundle-version'], content: MSA_SYNTH_VERSIONS },
    { id: 'sf-msa-ctl', fileName: 'controllers.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/controllers', description: 'Controller A & B status, redundancy & IPs.', schemaHighlights: ['controllers[].part-number', 'ip-address'], content: MSA_SYNTH_CONTROLLERS },
    { id: 'sf-msa-encl', fileName: 'enclosures.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/enclosures', description: 'Chassis & JBOD enclosure midplanes.', schemaHighlights: ['enclosures[].midplane-serial-number'], content: MSA_SYNTH_ENCLOSURES },
    { id: 'sf-msa-frus', fileName: 'frus.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/frus', description: 'Midplane, controller IOM & PSU FRUs.', schemaHighlights: ['frus[].part-number', 'fru-status'], content: MSA_SYNTH_FRUS },
    { id: 'sf-msa-sens', fileName: 'sensor_status.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/sensor-status', description: 'Thermal & voltage sensors.', schemaHighlights: ['sensors[].value'], content: MSA_SYNTH_SENSORS },
    { id: 'sf-msa-fans', fileName: 'fans.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/fans', description: 'Cooling fan RPMs & health.', schemaHighlights: ['fans[].speed'], content: MSA_SYNTH_FANS },
    { id: 'sf-msa-pools', fileName: 'pools.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/pools', description: 'Virtual Pools A & B (512B blocks).', schemaHighlights: ['pools[].total-size-numeric', 'low-threshold'], content: MSA_SYNTH_POOLS },
    { id: 'sf-msa-dgs', fileName: 'disk_groups.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/disk-groups', description: 'Disk groups (MSA-DP+ & Tiering).', schemaHighlights: ['disk-groups[].raidtype', 'tier'], content: MSA_SYNTH_DISK_GROUPS },
    { id: 'sf-msa-disks', fileName: 'disks.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/disks', description: 'Physical drives & SSD firmware revisions.', schemaHighlights: ['disks[].revision', 'ssd-life-left'], content: MSA_SYNTH_DISKS },
    { id: 'sf-msa-vols', fileName: 'volumes.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/volumes', description: 'Volumes (512B blocks & Tier Affinity).', schemaHighlights: ['volumes[].volume-type', 'wwn', 'tier-affinity'], content: MSA_SYNTH_VOLUMES },
    { id: 'sf-msa-snaps', fileName: 'snapshots.json', method: 'msa_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/snapshots', description: 'Snapshots linked to master-volume-name.', schemaHighlights: ['snapshots[].master-volume-name'], content: MSA_SYNTH_SNAPSHOTS },
    { id: 'sf-msa-maps', fileName: 'maps.json', method: 'msa_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/maps', description: 'Volume LUN mappings over ports A1–B4.', schemaHighlights: ['volume-view[].ports', 'lun'], content: MSA_SYNTH_MAPS },
    { id: 'sf-msa-inits', fileName: 'initiators.json', method: 'msa_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/initiators', description: 'FC WWPN & iSCSI IQN initiators.', schemaHighlights: ['initiator[].id'], content: MSA_SYNTH_INITIATORS },
    { id: 'sf-msa-hgs', fileName: 'host_groups.json', method: 'msa_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/host-groups', description: 'Host group clusters & mapped volumes.', schemaHighlights: ['host-groups[].host-group-name'], content: MSA_SYNTH_HOST_GROUPS },
    { id: 'sf-msa-ports', fileName: 'ports.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/ports', description: 'Front-end ports A1–B4 target IDs & speeds.', schemaHighlights: ['port[].port', 'target-id'], content: MSA_SYNTH_PORTS },
    { id: 'sf-msa-net', fileName: 'network_parameters.json', method: 'msa_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/network-parameters', description: 'Management IP parameters A & B.', schemaHighlights: ['network-parameters[].ip-address'], content: MSA_SYNTH_NETWORK },
    { id: 'sf-msa-ntp', fileName: 'ntp_status.json', method: 'msa_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/ntp-status', description: 'NTP sync state.', schemaHighlights: ['ntp-status[0].ntp-state'], content: MSA_SYNTH_NTP },
    { id: 'sf-msa-proto', fileName: 'protocols.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/protocols', description: 'HTTPS/WBI, SSH, SMI-S & SFTP enabled flags.', schemaHighlights: ['protocols[0].https', 'ssh'], content: MSA_SYNTH_PROTOCOLS },
    { id: 'sf-msa-lic', fileName: 'license.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/license', description: 'Advanced Data Services (ADS) license flags.', schemaHighlights: ['license[].feature'], content: MSA_SYNTH_LICENSE },
    { id: 'sf-msa-alerts', fileName: 'alerts.json', method: 'msa_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/alerts', description: 'Array alerts.', schemaHighlights: ['alerts[].alert-id'], content: MSA_SYNTH_ALERTS },
    { id: 'sf-msa-repl', fileName: 'replication_sets.json', method: 'msa_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/replication-sets', description: 'Remote Snap replication sets.', schemaHighlights: ['replication-set[].sync-status'], content: MSA_SYNTH_REPL_SETS },
    { id: 'sf-msa-rem', fileName: 'remote_systems.json', method: 'msa_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/remote-systems', description: 'Remote Snap peer systems.', schemaHighlights: ['remote-systems[].address'], content: MSA_SYNTH_REMOTE_SYS },
    { id: 'sf-msa-cstats', fileName: 'controller_stats.json', method: 'msa_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/controller-statistics', description: 'Controller CPU load & IOPS.', schemaHighlights: ['controller-statistics[].cpu-load'], content: MSA_SYNTH_CTL_STATS },
    { id: 'sf-msa-vstats', fileName: 'volume_stats.json', method: 'msa_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/volume-statistics', description: 'Per-volume IOPS & cache hits.', schemaHighlights: ['volume-statistics[].iops'], content: MSA_SYNTH_VOL_STATS },
    { id: 'sf-msa-hstats', fileName: 'host_port_stats.json', method: 'msa_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/host-port-statistics', description: 'Host port IOPS & response time.', schemaHighlights: ['host-port-statistics[].avg-rsp-time'], content: MSA_SYNTH_PORT_STATS },
    { id: 'sf-msa-cdate', fileName: 'collection-date.json', method: 'msa_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'collector UTC timestamp', description: 'UTC timestamp written by collect_msa_api.py.', schemaHighlights: ['collected_at_utc'], content: MSA_SYNTH_COLLECTION_DATE },

    // SSH CLI Sample Outputs
    {
      id: 'sf-msa-cli-sys',
      fileName: 'show_system.txt',
      method: 'ssh_cli',
      minUseCase: 'infra',
      format: 'txt',
      sourceCommandOrPath: 'set cli-parameters pager off; show system',
      description: 'Read-only SSH show system text output.',
      schemaHighlights: ['System Name', 'Product ID', 'Midplane Serial Number'],
      content: `System Name: HPE-MSA-01\nVendor Name: HPE\nProduct ID: MSA 2070 FC\nMidplane Serial Number: 2S6650A001\nHealth: OK`,
    },
    {
      id: 'sf-msa-cli-dgs',
      fileName: 'show_disk_groups.txt',
      method: 'ssh_cli',
      minUseCase: 'infra',
      format: 'txt',
      sourceCommandOrPath: 'set cli-parameters pager off; show disk-groups',
      description: 'Read-only SSH show disk-groups text output showing MSA-DP+ & Performance tier.',
      schemaHighlights: ['Name', 'RAID', 'Tier', 'Pool'],
      content: `Name         Size    Free    Pool  Tier         RAID     Disks  Spares  Status\n-----------------------------------------------------------------------------\ndg_msadp_01  14.5TiB 6.2TiB  A     Performance  MSA-DP+  22     2       FTOL`,
    },
  ],

  reportTabs: [
    {
      reportName: 'System Summary',
      description: 'Array identity, midplane serial, Smart Assist firmware bundle, Controller A/B redundancy, ADS licenses, protocols & pool capacity hub.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'System Name',
      previewRows: [
        {
          'System Name': 'HPE-MSA-01',
          'Product Model': 'MSA 2070 FC',
          'Midplane Serial': '2S6650A001',
          'Firmware Bundle': 'IN320R001-4.0.1',
          'Controllers (A/B)': '192.0.2.98 / 192.0.2.99 (Redundant)',
          'ADS Suite & Protocols': 'ADS Licensed · HTTPS/SSH Enabled',
          'Pool Capacity vs Avail': '29.0 TiB / 18.0 TiB Free (Pools A & B)',
          'Overall Health': 'OK',
          'Pools & Disk Groups (Tiering)': '2 Pools / MSA-DP+ ->',
          'Volumes (Block)': '2 Volumes ->',
          Snapshots: '1 Snapshot ->',
          'Hosts, Initiators & LUN Maps': '1 Host Group / 2 Maps ->',
          'Target Ports (FC / iSCSI / SAS)': '3 Active Ports (A1..B4) ->',
          'Disks & Hardware FRUs': '24 Drives / HPD9 FRUs ->',
          'Performance, Remote Snap & Alerts': '27,000 IOPS / 1 Alert ->',
          'Vulnerabilities & EOL': 'EOSL Active (a00130838en_us) ->',
        },
      ],
    },
    {
      reportName: 'Pools & Disk Groups (Tiering)',
      description: 'Virtual Pools A & B and Disk Groups (MSA-DP+, RAID6/5/10/1) with Performance/Standard/Archive auto-tiering & 512B block conversion.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Pool / Disk Group',
      previewRows: [
        {
          'Pool / Disk Group': 'Pool A / dg_msadp_01',
          'Storage Type & Owner': 'Virtual (Controller A)',
          'RAID & Auto-Tier': 'MSA-DP+ · Performance Tier',
          'Total Size (512B Blocks -> GiB)': '14,884 GiB (31,214,174,208 blks)',
          'Available (GiB)': '6,364 GiB',
          'Overcommit & Thresholds': 'Disabled (50/75/90%)',
          'Drives & Spares': '22 + 2 Global Spares (FTOL)',
        },
      ],
    },
    {
      reportName: 'Volumes (Block)',
      description: 'Filtered on volume-type != "snapshot": base/standard block volumes, WWNs, 512-byte sector sizes, tier affinity & LUN mappings.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Volume Name',
      previewRows: [
        {
          'Volume Name': 'VOL-VMFS-01',
          WWN: '600c0ff00051a1b2c3d4e50000000001',
          'Owner Pool': 'Pool A',
          'Volume Type': 'base',
          'Provisioned (512B -> GiB)': '4,096 GiB (8,589,934,592 blks)',
          'Allocated (512B -> GiB)': '2,150 GiB',
          'Tier Affinity': 'Performance',
          'Mapped Host Group & LUN': 'HG-ESXI-PROD (LUN 0)',
        },
        {
          'Volume Name': 'VOL-SQL-01',
          WWN: '600c0ff00051a1b2c3d4e50000000002',
          'Owner Pool': 'Pool A',
          'Volume Type': 'standard',
          'Provisioned (512B -> GiB)': '2,048 GiB (4,294,967,296 blks)',
          'Allocated (512B -> GiB)': '1,229 GiB',
          'Tier Affinity': 'No Affinity',
          'Mapped Host Group & LUN': 'HG-ESXI-PROD (LUN 1)',
        },
      ],
    },
    {
      reportName: 'Snapshots',
      description: 'Volume point-in-time snapshots, master volume links, consumed snap data (512B blocks) & retention priority.',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Snapshot Name',
      previewRows: [
        {
          'Snapshot Name': 'SNAP-VMFS-01_Hourly',
          'Master Volume': 'VOL-VMFS-01',
          'Created UTC': '2026-12-02 04:00:00',
          'Snap Data (512B -> GiB)': '100 GiB (209,715,200 blks)',
          'Retention Priority': 'medium',
        },
      ],
    },
    {
      reportName: 'Hosts, Initiators & LUN Maps',
      description: 'Host groups, FC WWPN / iSCSI IQN / SAS initiators, discovered vs mapped flags & active LUN masking on ports A1–B4.',
      minUseCase: 'pre_migration',
      isGeneralSheet: true,
      keyColumn: 'Initiator ID',
      previewRows: [
        {
          'Host Group': 'HG-ESXI-PROD',
          'Initiator Nickname': 'ESXI-01-HBA0',
          'Initiator ID': '21000024ff31d001',
          'Interface & State': 'FC (Discovered/Mapped)',
          'Mapped Volume': 'VOL-VMFS-01',
          'LUN ID': 0,
          'Access & Ports': 'read-write (A1,A2,B1,B2)',
        },
        {
          'Host Group': 'HG-ESXI-PROD',
          'Initiator Nickname': 'ESXI-01-ISCSI',
          'Initiator ID': 'iqn.1998-01.com.vmware:esxi-01',
          'Interface & State': 'iSCSI (Discovered/Mapped)',
          'Mapped Volume': 'VOL-SQL-01',
          'LUN ID': 1,
          'Access & Ports': 'read-write (A3,B3)',
        },
      ],
    },
    {
      reportName: 'Target Ports (FC / iSCSI / SAS)',
      description: 'Controller A1–A4 / B1–B4 front-end ports, target WWPN / IQN, link status, actual vs configured speed & latency telemetry.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Port Label',
      previewRows: [
        {
          'Port Label': 'A1 (Controller A)',
          Protocol: 'FC',
          'Target WWPN / IQN': '207000c0ff510001',
          'Link Status': 'Up',
          'Speed (Actual / Config)': '32G / Auto',
          'Port IOPS & Avg Rsp': '9,120 IOPS (280 us)',
        },
        {
          'Port Label': 'A3 (Controller A)',
          Protocol: 'iSCSI',
          'Target WWPN / IQN': 'iqn.2015-11.com.hpe:storage.msa2070.2s6650a001',
          'Link Status': 'Up',
          'Speed (Actual / Config)': '25G / 25G',
          'Port IOPS & Avg Rsp': '—',
        },
      ],
    },
    {
      reportName: 'Disks & Hardware FRUs',
      description: 'Enclosures, physical drive bays, HPE drive firmware revision (flags critical SSD advisories), SSD life left %, FRUs & sensors/fans.',
      minUseCase: 'infra',
      isGeneralSheet: false,
      keyColumn: 'Slot / FRU',
      previewRows: [
        {
          'Slot / FRU': 'Encl 0 · Bay 0.1',
          'Model & FW Revision': 'HPE EG001920JWVKA (Rev: HPD9)',
          'Media & Interface': 'SSD · SAS',
          'Capacity / Role': '1,788 GiB (VIRTUAL POOL · dg_msadp_01)',
          'SSD Life Left / Sensor': '98% · OK (Temp 41 C · Fan 5250 RPM)',
        },
      ],
    },
    {
      reportName: 'Performance, Remote Snap & Alerts',
      description: 'Controller CPU load & IOPS, Volume/Port IOPS & throughput, Remote Snap Replication Sets, Remote Systems & active Alerts.',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Component / Entity',
      previewRows: [
        {
          'Component / Entity': 'Controller A / VOL-VMFS-01',
          'CPU Load %': '15%',
          'IOPS / Throughput': '15,800 IOPS · 584 MB/s (Vol: 17,400 IOPS)',
          'Remote Snap Replication': 'RSNAP-SQL-DR -> HPE-MSA-DR-02 (In Sync)',
          'Alert / Event': '#501 Informational (Tiering Scan Resolved)',
        },
      ],
    },
    {
      reportName: 'Vulnerabilities & EOL',
      description: 'External Master Lifecycle DB joined on MSA Product Model + Midplane Serial + Firmware Bundle Version (HPE Notice a00130838en_us).',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Product Model',
      previewRows: [
        {
          'Product Model': 'HPE MSA 2070 FC (2S6650A001)',
          'Running Firmware': 'IN320R001-4.0.1',
          'Firmware Support Track': 'Active Flagship (a00130838en_us)',
          'Drive / CVE Advisories': 'Join External HPE Advisory DB (Drive Rev HPD9)',
        },
      ],
    },
  ],

  reportHeaders: [
    // Sheet 1: System Summary
    { id: 'msa-s1-name', reportName: 'System Summary', mainColumnName: 'Identity', columnName: 'System Name', rawFieldPath: 'system[0].system-name', cliFieldPath: 'show system -> System Name', webUiFieldPath: 'SMU -> System Name', fileName: 'system.json', cliFileName: 'show_system.txt', metricUnitType: 'String', logicsIfAny: 'Synthetic hostname HPE-MSA-01', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s1-model', reportName: 'System Summary', mainColumnName: 'Identity', columnName: 'Product Model (Gen 5/6/7)', rawFieldPath: 'system[0].product-id', cliFieldPath: 'show system -> Product ID', webUiFieldPath: 'SMU -> Model', fileName: 'system.json', cliFileName: 'show_system.txt', metricUnitType: 'String', logicsIfAny: 'Joins External HPE Lifecycle DB', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s1-serial', reportName: 'System Summary', mainColumnName: 'Identity', columnName: 'Midplane Serial Number', rawFieldPath: 'system[0].midplane-serial-number', cliFieldPath: 'show system -> Midplane Serial Number', webUiFieldPath: 'SMU -> System Serial', fileName: 'system.json', cliFileName: 'show_system.txt', metricUnitType: 'String', logicsIfAny: 'Primary HPE hardware serial (no Service Tag)', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s1-fw', reportName: 'System Summary', mainColumnName: 'Firmware', columnName: 'Smart Assist Firmware Bundle', rawFieldPath: 'versions[].bundle-version', cliFieldPath: 'show versions -> Bundle Version', webUiFieldPath: 'SMU -> Maintenance -> Firmware', fileName: 'versions.json', cliFileName: 'show_versions.txt', metricUnitType: 'String', logicsIfAny: 'Matches HPE Notice a00130838en_us Active vs Inactive table', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s1-ctl', reportName: 'System Summary', mainColumnName: 'Controllers', columnName: 'Controller A & B Status / Part / Cache', rawFieldPath: 'controllers[].status / part-number / cache-memory-size', cliFieldPath: 'show controllers -> Status / Cache', webUiFieldPath: 'SMU -> Hardware -> Controllers', fileName: 'controllers.json', cliFileName: 'show_controllers.txt', metricUnitType: 'String', logicsIfAny: 'Verify redundancy-status == Redundant', clickable: 'Disks & Hardware FRUs', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s1-net', reportName: 'System Summary', mainColumnName: 'Management Network', columnName: 'Controller A & B Mgmt IPs', rawFieldPath: 'network-parameters[].ip-address', cliFieldPath: 'show network-parameters -> IP Address', webUiFieldPath: 'SMU -> Settings -> Network', fileName: 'network_parameters.json', cliFileName: 'show_network_parameters.txt', metricUnitType: 'String', logicsIfAny: 'Controller A & B management plane endpoints', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'msa-s1-ntp', reportName: 'System Summary', mainColumnName: 'Management Network', columnName: 'NTP Sync State', rawFieldPath: 'ntp-status[0].ntp-state', cliFieldPath: 'show ntp-status -> NTP State', webUiFieldPath: 'SMU -> Settings -> Date & Time', fileName: 'ntp_status.json', cliFileName: 'show_ntp_status.txt', metricUnitType: 'String', logicsIfAny: 'Clock drift verification', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'msa-s1-proto', reportName: 'System Summary', mainColumnName: 'Management Protocols', columnName: 'HTTPS (WBI) / SSH / SMI-S State', rawFieldPath: 'protocols[0].https / ssh / smis', cliFieldPath: 'show protocols -> HTTPS / SSH', webUiFieldPath: 'SMU -> Settings -> Network -> Services', fileName: 'protocols.json', cliFileName: 'show_protocols.txt', metricUnitType: 'Enum', logicsIfAny: 'Confirms HTTPS/WBI API listener enabled', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s1-lic', reportName: 'System Summary', mainColumnName: 'Entitlements', columnName: 'Advanced Data Services (ADS) Suite', rawFieldPath: 'license[].feature / status', cliFieldPath: 'show license -> Feature Status', webUiFieldPath: 'SMU -> Settings -> Licensing', fileName: 'license.json', cliFileName: 'show_license.txt', metricUnitType: 'String', logicsIfAny: 'Performance Tiering, 512 Snapshots & Remote Snap', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s1-cap', reportName: 'System Summary', mainColumnName: 'Capacity Hub', columnName: 'Total Pool Capacity vs Available', rawFieldPath: 'pools[].total-size-numeric / total-avail-numeric', cliFieldPath: 'show pools -> Total / Avail', webUiFieldPath: 'SMU -> Home -> Capacity', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: '512B Blocks', logicsIfAny: 'GiB = (blocks * 512) / 1024^3', clickable: 'Pools & Disk Groups (Tiering)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s1-health', reportName: 'System Summary', mainColumnName: 'Health', columnName: 'Overall Array Health', rawFieldPath: 'system[0].health', cliFieldPath: 'show system -> Health', webUiFieldPath: 'SMU -> Banner Health', fileName: 'system.json', cliFileName: 'show_system.txt', metricUnitType: 'Enum', logicsIfAny: 'Drills to alerts & sensors', clickable: 'Performance, Remote Snap & Alerts', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 2: Pools & Disk Groups (Tiering)
    { id: 'msa-s2-pool', reportName: 'Pools & Disk Groups (Tiering)', mainColumnName: 'Pool Identity', columnName: 'Pool Name (A / B) & Storage Type', rawFieldPath: 'pools[].name / storage-type', cliFieldPath: 'show pools -> Name / Type', webUiFieldPath: 'SMU -> Pools -> Name', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: 'String', logicsIfAny: 'Virtual Pool affinity per Controller A or B', clickable: 'System Summary', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s2-tot', reportName: 'Pools & Disk Groups (Tiering)', mainColumnName: 'Pool Space (512B)', columnName: 'Total Pool Size (512B Blocks)', rawFieldPath: 'pools[].total-size-numeric', cliFieldPath: 'show pools -> Total Size', webUiFieldPath: 'SMU -> Pools -> Total', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Multiply blocks * 512 / 1024^3 for GiB', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s2-avail', reportName: 'Pools & Disk Groups (Tiering)', mainColumnName: 'Pool Space (512B)', columnName: 'Available Space (512B Blocks)', rawFieldPath: 'pools[].total-avail-numeric', cliFieldPath: 'show pools -> Avail', webUiFieldPath: 'SMU -> Pools -> Available', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Multiply blocks * 512 / 1024^3 for GiB', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s2-over', reportName: 'Pools & Disk Groups (Tiering)', mainColumnName: 'Pool Policy', columnName: 'Overcommit & Thresholds (Low/Mid/High)', rawFieldPath: 'pools[].overcommit / low-threshold / high-threshold', cliFieldPath: 'show pools -> Overcommit / Thresholds', webUiFieldPath: 'SMU -> Pools -> Thresholds', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: 'String', logicsIfAny: 'Thin pool alert watermarks', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s2-dg', reportName: 'Pools & Disk Groups (Tiering)', mainColumnName: 'Disk Group & Tiering', columnName: 'Disk Group, RAID (MSA-DP+) & Auto-Tier', rawFieldPath: 'disk-groups[].name / raidtype / tier', cliFieldPath: 'show disk-groups -> Name / RAID / Tier', webUiFieldPath: 'SMU -> Pools -> Disk Groups', fileName: 'disk_groups.json', cliFileName: 'show_disk_groups.txt', metricUnitType: 'String', logicsIfAny: 'MSA-DP+ (Gen 6/7) vs RAID1/5/6/10; Performance / Standard / Archive tiers', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s2-cnt', reportName: 'Pools & Disk Groups (Tiering)', mainColumnName: 'Disk Group & Tiering', columnName: 'Disk Count, Spare Count & Health', rawFieldPath: 'disk-groups[].diskcount / sparecount / status', cliFieldPath: 'show disk-groups -> Disks / Spares / Status', webUiFieldPath: 'SMU -> Disk Groups -> Status', fileName: 'disk_groups.json', cliFileName: 'show_disk_groups.txt', metricUnitType: 'Count', logicsIfAny: 'Validates distributed spare / global spare redundancy', clickable: 'Disks & Hardware FRUs', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 3: Volumes (Block)
    { id: 'msa-s3-name', reportName: 'Volumes (Block)', mainColumnName: 'Volume Identity', columnName: 'Volume Name', rawFieldPath: 'volumes[?volume-type!=\'snapshot\'].volume-name', cliFieldPath: 'show volumes -> Name', webUiFieldPath: 'SMU -> Volumes -> Name', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: 'String', logicsIfAny: 'Exclude snapshots (volume-type != snapshot)', clickable: 'Hosts, Initiators & LUN Maps', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s3-wwn', reportName: 'Volumes (Block)', mainColumnName: 'Volume Identity', columnName: 'Volume SCSI WWN', rawFieldPath: 'volumes[].wwn', cliFieldPath: 'show volumes -> WWN', webUiFieldPath: 'SMU -> Volumes -> WWN', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: 'String', logicsIfAny: 'Matches VMware NAA (naa.<wwn>)', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s3-pool', reportName: 'Volumes (Block)', mainColumnName: 'Placement', columnName: 'Owner Pool (A / B)', rawFieldPath: 'volumes[].storage-pool-name', cliFieldPath: 'show volumes -> Pool', webUiFieldPath: 'SMU -> Volumes -> Pool', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: 'String', logicsIfAny: 'Joins to pools.json.name', clickable: 'Pools & Disk Groups (Tiering)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s3-prov', reportName: 'Volumes (Block)', mainColumnName: 'Capacity (512B)', columnName: 'Provisioned Size (512B Blocks)', rawFieldPath: 'volumes[].size-numeric', cliFieldPath: 'show volumes -> Total Size', webUiFieldPath: 'SMU -> Volumes -> Size', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: '512B Blocks', logicsIfAny: 'GiB = (size-numeric * 512) / 1024^3', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s3-alloc', reportName: 'Volumes (Block)', mainColumnName: 'Capacity (512B)', columnName: 'Allocated Size (512B Blocks)', rawFieldPath: 'volumes[].allocated-size-numeric', cliFieldPath: 'show volumes -> Alloc Size', webUiFieldPath: 'SMU -> Volumes -> Allocated', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Actual thin pages consumed', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s3-tier', reportName: 'Volumes (Block)', mainColumnName: 'Auto-Tiering', columnName: 'Tier Affinity (Perf / No Affinity / Archive)', rawFieldPath: 'volumes[].tier-affinity / health', cliFieldPath: 'show volumes -> Tier Affinity', webUiFieldPath: 'SMU -> Volumes -> Tier Affinity', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: 'String', logicsIfAny: 'Guides SSD vs Hybrid migration sizing', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s3-map', reportName: 'Volumes (Block)', mainColumnName: 'SAN Export', columnName: 'Mapped Host Group & LUN ID', rawFieldPath: 'volume-view[].host-group / lun', cliFieldPath: 'show maps -> Host / LUN', webUiFieldPath: 'SMU -> Volumes -> Mappings', fileName: 'maps.json', cliFileName: 'show_maps.txt', metricUnitType: 'String', logicsIfAny: 'Joined via maps.json on volume-name', clickable: 'Hosts, Initiators & LUN Maps', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 4: Snapshots
    { id: 'msa-s4-name', reportName: 'Snapshots', mainColumnName: 'Snapshot Identity', columnName: 'Snapshot Name', rawFieldPath: 'snapshots[].name', cliFieldPath: 'show snapshots -> Name', webUiFieldPath: 'SMU -> Volumes -> Snapshots', fileName: 'snapshots.json', cliFileName: 'show_snapshots.txt', metricUnitType: 'String', logicsIfAny: 'Snapshot name', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s4-master', reportName: 'Snapshots', mainColumnName: 'Snapshot Identity', columnName: 'Master Volume Name', rawFieldPath: 'snapshots[].master-volume-name', cliFieldPath: 'show snapshots -> Master Volume', webUiFieldPath: 'SMU -> Snapshots -> Base Volume', fileName: 'snapshots.json', cliFileName: 'show_snapshots.txt', metricUnitType: 'String', logicsIfAny: 'Links to Volumes (Block)', clickable: 'Volumes (Block)', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s4-size', reportName: 'Snapshots', mainColumnName: 'Delta Size (512B)', columnName: 'Snapshot Data Size (512B Blocks)', rawFieldPath: 'snapshots[].snap-data-numeric', cliFieldPath: 'show snapshots -> Snap Data', webUiFieldPath: 'SMU -> Snapshots -> Data', fileName: 'snapshots.json', cliFileName: 'show_snapshots.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Delta GiB = (blocks * 512) / 1024^3', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s4-time', reportName: 'Snapshots', mainColumnName: 'Retention', columnName: 'Creation Timestamp & Retention Priority', rawFieldPath: 'snapshots[].creation-date-time / retention-priority', cliFieldPath: 'show snapshots -> Created / Retention', webUiFieldPath: 'SMU -> Snapshots -> Retention', fileName: 'snapshots.json', cliFileName: 'show_snapshots.txt', metricUnitType: 'Date', logicsIfAny: 'Snapshot age review before cutover', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 5: Hosts, Initiators & LUN Maps
    { id: 'msa-s5-hg', reportName: 'Hosts, Initiators & LUN Maps', mainColumnName: 'Host Group', columnName: 'Host Group Name & Members', rawFieldPath: 'host-groups[].host-group-name / hosts', cliFieldPath: 'show host-groups -> Name / Hosts', webUiFieldPath: 'SMU -> Hosts -> Host Groups', fileName: 'host_groups.json', cliFileName: 'show_host_groups.txt', metricUnitType: 'String', logicsIfAny: 'Clustered host container', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s5-init', reportName: 'Hosts, Initiators & LUN Maps', mainColumnName: 'Initiator', columnName: 'Initiator ID (WWPN / IQN / SAS)', rawFieldPath: 'initiator[].id / nickname', cliFieldPath: 'show initiators -> ID / Nickname', webUiFieldPath: 'SMU -> Hosts -> Initiators', fileName: 'initiators.json', cliFileName: 'show_initiators.txt', metricUnitType: 'String', logicsIfAny: 'Matches FC FLOGI / ESXi HBA WWN', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s5-state', reportName: 'Hosts, Initiators & LUN Maps', mainColumnName: 'Initiator', columnName: 'Interface Type & Discovered/Mapped', rawFieldPath: 'initiator[].host-interface-type / discovered / mapped', cliFieldPath: 'show initiators -> Type / Discovered / Mapped', webUiFieldPath: 'SMU -> Hosts -> Status', fileName: 'initiators.json', cliFileName: 'show_initiators.txt', metricUnitType: 'String', logicsIfAny: 'Active fabric login verification', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s5-map', reportName: 'Hosts, Initiators & LUN Maps', mainColumnName: 'LUN Mapping', columnName: 'Mapped Volume, LUN ID & Ports (A1–B4)', rawFieldPath: 'volume-view[].volume / lun / access / ports', cliFieldPath: 'show maps -> Volume / LUN / Ports', webUiFieldPath: 'SMU -> Mappings', fileName: 'maps.json', cliFileName: 'show_maps.txt', metricUnitType: 'String', logicsIfAny: 'Exact SCSI LUN ID presentation per port', clickable: 'Volumes (Block)', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 6: Target Ports (FC / iSCSI / SAS)
    { id: 'msa-s6-port', reportName: 'Target Ports (FC / iSCSI / SAS)', mainColumnName: 'Port Identity', columnName: 'Port Label (A1–B4) & Controller', rawFieldPath: 'port[].port / controller', cliFieldPath: 'show ports -> Port / Controller', webUiFieldPath: 'SMU -> Hardware -> Ports', fileName: 'ports.json', cliFileName: 'show_ports.txt', metricUnitType: 'String', logicsIfAny: 'HPE MSA front-end ports A1–A4 / B1–B4', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s6-tid', reportName: 'Target Ports (FC / iSCSI / SAS)', mainColumnName: 'Port Identity', columnName: 'Protocol & Target WWPN / IQN', rawFieldPath: 'port[].port-type / target-id', cliFieldPath: 'show ports -> Type / Target ID', webUiFieldPath: 'SMU -> Ports -> Target ID', fileName: 'ports.json', cliFileName: 'show_ports.txt', metricUnitType: 'String', logicsIfAny: 'FC WWN or iSCSI IQN', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s6-spd', reportName: 'Target Ports (FC / iSCSI / SAS)', mainColumnName: 'Link & Speed', columnName: 'Link Status & Actual vs Config Speed', rawFieldPath: 'port[].status / actual-speed / configured-speed', cliFieldPath: 'show ports -> Status / Speed', webUiFieldPath: 'SMU -> Ports -> Speed', fileName: 'ports.json', cliFileName: 'show_ports.txt', metricUnitType: 'String', logicsIfAny: 'Catches SFP speed mismatches', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s6-stat', reportName: 'Target Ports (FC / iSCSI / SAS)', mainColumnName: 'Port Telemetry', columnName: 'Host Port IOPS & Avg Response Time', rawFieldPath: 'host-port-statistics[].iops / avg-rsp-time', cliFieldPath: 'show controller-statistics -> Host Port IOPS', webUiFieldPath: 'SMU -> Performance -> Ports', fileName: 'host_port_stats.json', cliFileName: 'show_statistics.txt', metricUnitType: 'Microseconds', logicsIfAny: 'Detects host port congestion', clickable: 'Performance, Remote Snap & Alerts', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 7: Disks & Hardware FRUs
    { id: 'msa-s7-encl', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Chassis & JBOD', columnName: 'Enclosure ID, Model & Midplane Serial', rawFieldPath: 'enclosures[].enclosure-id / model / midplane-serial-number', cliFieldPath: 'show enclosures -> ID / Model / Serial', webUiFieldPath: 'SMU -> Hardware -> Enclosures', fileName: 'enclosures.json', cliFileName: 'show_enclosures.txt', metricUnitType: 'String', logicsIfAny: 'Base array (0) + expansion enclosures', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s7-disk', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Physical Drives', columnName: 'Slot, Model, Firmware Revision & Size (512B)', rawFieldPath: 'disks[].location / model / revision / size-numeric', cliFieldPath: 'show disks -> Location / Model / Rev / Size', webUiFieldPath: 'SMU -> Hardware -> Disks', fileName: 'disks.json', cliFileName: 'show_disks.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Collect revision (e.g. HPD9) to catch critical SSD firmware alerts!', clickable: 'Vulnerabilities & EOL', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s7-wear', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Physical Drives', columnName: 'Drive Usage & SSD Life Remaining %', rawFieldPath: 'disks[].usage / ssd-life-left / health', cliFieldPath: 'show disks -> Usage / SSD Life Left', webUiFieldPath: 'SMU -> Disks -> Health', fileName: 'disks.json', cliFileName: 'show_disks.txt', metricUnitType: 'Percent', logicsIfAny: 'Pre-migration SSD endurance & global spare verification', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s7-fru', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Hardware FRUs', columnName: 'FRUs (Midplane, IOMs, PSUs & Status)', rawFieldPath: 'frus[].name / part-number / serial-number / fru-status', cliFieldPath: 'show frus -> Name / Part / Serial / Status', webUiFieldPath: 'SMU -> Hardware -> FRUs', fileName: 'frus.json', cliFileName: 'show_frus.txt', metricUnitType: 'String', logicsIfAny: 'Captures chassis midplane & replaceable part numbers', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s7-sens', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Environmental', columnName: 'Thermal & Voltage Sensors', rawFieldPath: 'sensors[].sensor-name / value / status', cliFieldPath: 'show sensor-status -> Sensors', webUiFieldPath: 'SMU -> Hardware -> Sensors', fileName: 'sensor_status.json', cliFileName: 'show_sensor_status.txt', metricUnitType: 'String', logicsIfAny: 'Temperature & voltage verification', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'msa-s7-fan', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Environmental', columnName: 'Cooling Fan RPMs & Health', rawFieldPath: 'fans[].name / speed / health', cliFieldPath: 'show sensor-status -> Fans RPM', webUiFieldPath: 'SMU -> Hardware -> Fans', fileName: 'fans.json', cliFileName: 'show_sensor_status.txt', metricUnitType: 'RPM', logicsIfAny: 'Redundant cooling verification', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 8: Performance, Remote Snap & Alerts
    { id: 'msa-s8-cperf', reportName: 'Performance, Remote Snap & Alerts', mainColumnName: 'Controller Perf', columnName: 'Controller CPU Load % & Total IOPS', rawFieldPath: 'controller-statistics[].cpu-load / iops / bytes-per-second-numeric', cliFieldPath: 'show controller-statistics -> CPU / IOPS', webUiFieldPath: 'SMU -> Performance', fileName: 'controller_stats.json', cliFileName: 'show_statistics.txt', metricUnitType: 'IOPS', logicsIfAny: 'Controller saturation & workload sizing', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s8-vperf', reportName: 'Performance, Remote Snap & Alerts', mainColumnName: 'Volume Perf', columnName: 'Per-Volume IOPS & Bytes/s Throughput', rawFieldPath: 'volume-statistics[].iops / bytes-per-second-numeric', cliFieldPath: 'show volume-statistics -> IOPS / Bps', webUiFieldPath: 'SMU -> Performance -> Volumes', fileName: 'volume_stats.json', cliFileName: 'show_statistics.txt', metricUnitType: 'Bytes/s', logicsIfAny: 'Target performance tier right-sizing', clickable: 'Volumes (Block)', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'msa-s8-repl', reportName: 'Performance, Remote Snap & Alerts', mainColumnName: 'Remote Snap DR', columnName: 'Replication Sets & Sync Status', rawFieldPath: 'replication-set[].name / sync-status', cliFieldPath: 'show replication-sets -> Name / Sync', webUiFieldPath: 'SMU -> Replication', fileName: 'replication_sets.json', cliFileName: 'show_replication_sets.txt', metricUnitType: 'String', logicsIfAny: 'Empty [] when Remote Snap is unused', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'msa-s8-rem', reportName: 'Performance, Remote Snap & Alerts', mainColumnName: 'Remote Snap DR', columnName: 'Peer Remote MSA Systems', rawFieldPath: 'remote-systems[].name / address / status', cliFieldPath: 'show replication-sets -> Peer', webUiFieldPath: 'SMU -> Remote Systems', fileName: 'remote_systems.json', cliFileName: 'show_replication_sets.txt', metricUnitType: 'String', logicsIfAny: 'DR peer IP/transport readiness', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'msa-s8-alerts', reportName: 'Performance, Remote Snap & Alerts', mainColumnName: 'Health Alerts', columnName: 'Active & Historical Array Alerts', rawFieldPath: 'alerts[].alert-id / severity / description', cliFieldPath: 'show alerts -> ID / Severity / Description', webUiFieldPath: 'SMU -> Maintenance -> Event Log', fileName: 'alerts.json', cliFileName: 'show_alerts.txt', metricUnitType: 'String', logicsIfAny: 'Pre-migration fault & tiering audit', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },

    // Sheet 9: Vulnerabilities & EOL
    { id: 'msa-s9-eosl', reportName: 'Vulnerabilities & EOL', mainColumnName: 'External Lifecycle DB', columnName: 'Hardware EOSL & Active vs Inactive Firmware (a00130838en_us)', rawFieldPath: 'External DB -> join(product-id + midplane-serial + bundle-version)', cliFieldPath: 'External DB -> join(Product ID + Bundle Version)', webUiFieldPath: 'External DB -> HPE Support Lookup', fileName: 'external_master_lifecycle_db', metricUnitType: 'Date', logicsIfAny: 'Flags Inactive firmware (e.g. VL270P007/IN210P001) per HPE a00130838en_us', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'Product Model + Midplane Serial + Firmware Bundle' },
    { id: 'msa-s9-cves', reportName: 'Vulnerabilities & EOL', mainColumnName: 'External Advisories', columnName: 'Drive Firmware Alerts & HPE Security Bulletin CVEs', rawFieldPath: 'External DB -> HPE MSA Bulletin / SSD Firmware Matrix (disks[].revision)', cliFieldPath: 'External DB -> HPE Advisory Feed', webUiFieldPath: 'External DB -> HPE Advisories', fileName: 'external_master_lifecycle_db', metricUnitType: 'Count', logicsIfAny: 'Matched on Bundle Version & individual Disk Revision (e.g. HPD9)', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'Firmware Bundle + Disk Revision' },
  ],

  traps: [
    {
      id: 'trap-msa-512b',
      number: 1,
      title: '*-numeric Capacities Are in 512-Byte Blocks (NOT Bytes!)',
      severity: 'critical',
      detail: 'Fields like size-numeric, allocated-size-numeric, and total-size-numeric return 512-byte sector counts — compute (blocks * 512) / 1024^3 for GiB.',
      affectedFiles: ['pools.json', 'disk_groups.json', 'disks.json', 'volumes.json', 'snapshots.json'],
      affectedTabs: ['System Summary', 'Pools & Disk Groups (Tiering)', 'Volumes (Block)', 'Snapshots', 'Disks & Hardware FRUs'],
    },
    {
      id: 'trap-msa-wbi-serial',
      number: 2,
      title: 'HPE MSA Uses wbi Interface & midplane-serial-number (NO Service Tag!)',
      severity: 'critical',
      detail: 'Unlike Dell PowerVault ME5, HPE MSA uses create user interfaces wbi,cli (not api) and exposes system hardware serials in midplane-serial-number (system.json / frus.json) — show service-tag-info does NOT exist on HPE MSA.',
      affectedFiles: ['system.json', 'frus.json', 'protocols.json'],
      affectedTabs: ['System Summary', 'Disks & Hardware FRUs', 'Vulnerabilities & EOL'],
    },
    {
      id: 'trap-msa-xml-default',
      number: 3,
      title: 'XML Is Returned Unless Both Accept: application/json & datatype: json Are Sent',
      severity: 'critical',
      detail: 'Omitting datatype: json causes MSA controllers to return XML even on /api/login/..., failing JSON parsers.',
      affectedFiles: ['login_session.json', 'system.json'],
      affectedTabs: ['System Summary'],
    },
    {
      id: 'trap-msa-exit-pacing',
      number: 4,
      title: 'Mandatory GET /api/exit + Single-Session Pacing (~0.3s)',
      severity: 'critical',
      detail: 'Reusing one sessionKey with ~0.3s pacing and calling GET /api/exit inside finally: prevents controller lockups and session table exhaustion.',
      affectedFiles: ['exit_session.json', 'system.json'],
      affectedTabs: ['System Summary'],
    },
    {
      id: 'trap-msa-sha256-ldap',
      number: 5,
      title: 'Local SHA256 ("user_pass") vs. LDAP Basic Auth',
      severity: 'warning',
      detail: 'Local monitor users hash "<username>_<password>" (underscore, lowercase hex) for GET /api/login/<hash>; AD/LDAP users must authenticate via Basic Auth on GET /api/login.',
      affectedFiles: ['login_session.json'],
      affectedTabs: ['System Summary'],
    },
    {
      id: 'trap-msa-smartassist',
      number: 6,
      title: 'Smart Assist Bundle Versioning & Critical Drive Firmware Checks',
      severity: 'warning',
      detail: 'Since April 2025, Gen 6/7 bundle versions append -<SmartAssist> (e.g. IN320R001-4.0.1, IN210P004-4.0.1). Always inspect disks.json revision to flag critical HPE SSD firmware advisories, and note Gen 5 omits Redfish & MSA-DP+.',
      affectedFiles: ['versions.json', 'disks.json'],
      affectedTabs: ['System Summary', 'Disks & Hardware FRUs', 'Vulnerabilities & EOL'],
    },
  ],

  objectModelNodes: [
    { id: 'msa-sys', reportName: 'System Summary', label: 'System Summary', sourceFile: 'system.json', isHub: true, primaryKey: 'midplane-serial-number', minUseCase: 'infra', defaultX: 430, defaultY: 40 },
    { id: 'msa-pools', reportName: 'Pools & Disk Groups (Tiering)', label: 'Pools & MSA-DP+ DGs', sourceFile: 'pools.json + disk_groups.json', primaryKey: 'Pool (A/B) / Disk Group', minUseCase: 'infra', defaultX: 110, defaultY: 205 },
    { id: 'msa-vols', reportName: 'Volumes (Block)', label: 'Volumes (Block)', sourceFile: 'volumes.json', primaryKey: 'WWN / Volume Name', minUseCase: 'infra', defaultX: 430, defaultY: 215 },
    { id: 'msa-snaps', reportName: 'Snapshots', label: 'Snapshots', sourceFile: 'snapshots.json', primaryKey: 'master-volume-name', minUseCase: 'pre_migration', defaultX: 760, defaultY: 205 },
    { id: 'msa-hosts', reportName: 'Hosts, Initiators & LUN Maps', label: 'Hosts & LUN Maps', sourceFile: 'maps.json + initiators.json', isBridge: true, primaryKey: 'Initiator ID / LUN', minUseCase: 'pre_migration', defaultX: 430, defaultY: 390 },
    { id: 'msa-ports', reportName: 'Target Ports (FC / iSCSI / SAS)', label: 'Ports A1..B4', sourceFile: 'ports.json', primaryKey: 'Target WWPN / IQN', minUseCase: 'infra', defaultX: 760, defaultY: 390 },
    { id: 'msa-hw', reportName: 'Disks & Hardware FRUs', label: 'Disks (Rev) & FRUs', sourceFile: 'disks.json + frus.json', primaryKey: 'Bay Location / FRU', minUseCase: 'infra', defaultX: 110, defaultY: 390 },
    { id: 'msa-perf', reportName: 'Performance, Remote Snap & Alerts', label: 'Perf, Remote Snap & Alerts', sourceFile: 'controller_stats.json', primaryKey: 'Controller / Alert ID', minUseCase: 'pre_migration', defaultX: 760, defaultY: 40 },
    { id: 'msa-eol', reportName: 'Vulnerabilities & EOL', label: 'Vulnerabilities & EOL', sourceFile: 'external_master_lifecycle_db', isExternal: true, primaryKey: 'Model + Midplane Serial', minUseCase: 'infra', defaultX: 110, defaultY: 40 },
  ],

  objectModelEdges: [
    { id: 'msa-e1', source: 'msa-sys', target: 'msa-pools', joinKey: 'pool / owner-controller', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'msa-e2', source: 'msa-sys', target: 'msa-vols', joinKey: 'midplane-serial', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'msa-e3', source: 'msa-sys', target: 'msa-ports', joinKey: 'controller (A/B)', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'msa-e4', source: 'msa-sys', target: 'msa-hw', joinKey: 'enclosure-id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'msa-e5', source: 'msa-sys', target: 'msa-perf', joinKey: 'controller-id / alert-id', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'msa-e6', source: 'msa-sys', target: 'msa-eol', joinKey: 'Model + Bundle + Disk Rev', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
    { id: 'msa-e7', source: 'msa-hw', target: 'msa-pools', joinKey: 'disk-group -> pool', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'msa-e8', source: 'msa-pools', target: 'msa-vols', joinKey: 'storage-pool-name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'msa-e9', source: 'msa-vols', target: 'msa-snaps', joinKey: 'master-volume-name', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'msa-e10', source: 'msa-vols', target: 'msa-hosts', joinKey: 'maps.volume + lun', cardinality: 'M:N', minUseCase: 'pre_migration' },
    { id: 'msa-e11', source: 'msa-hosts', target: 'msa-ports', joinKey: 'maps.ports -> port', cardinality: 'M:N', minUseCase: 'pre_migration' },
  ],
};

export default hpeMsaBlueprint;
