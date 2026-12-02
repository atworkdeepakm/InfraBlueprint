import type { DeviceBlueprint } from '../../types/blueprint';

const ME_SYNTH_SYSTEM = JSON.stringify(
  {
    system: [
      {
        'system-name': 'PV-ME5-01',
        'system-contact': 'san-ops@corp.local',
        'system-location': 'DC-EAST-R04-U18',
        'system-information': 'Primary VMware & SQL SMB SAN',
        'vendor-name': 'Dell',
        'product-id': 'PowerVault ME5024',
        'product-brand': 'PowerVault',
        'scsi-vendor-id': 'DellEMC',
        'scsi-product-id': 'ME5',
        'enclosure-count': 1,
        'midplane-serial-number': 'CN0ME50240001',
        health: 'OK',
        'health-numeric': 0,
        'supported-locales': 'English (English)',
        'current-node-wwn': '208000c0ff620001',
      },
    ],
    status: [{ 'response-type': 'Success', 'response-type-numeric': 0, response: 'Command completed successfully.' }],
  },
  null,
  2,
);

const ME_SYNTH_SERVICE_TAG = JSON.stringify(
  {
    'service-tag-info': [
      { 'enclosure-id': 0, 'service-tag': 'ME50241', chassis: 'ME5024 2U24' },
    ],
    status: [{ 'response-type': 'Success', 'response-type-numeric': 0 }],
  },
  null,
  2,
);

const ME_SYNTH_VERSIONS = JSON.stringify(
  {
    versions: [
      {
        'object-name': 'versions',
        'controller-id': 'A',
        'bundle-version': 'ME5.1.2.2.2',
        'build-date': 'Tue Sep 08 14:22:10 UTC 2026',
        'sc-fw': 'GT512R022-02',
        'mc-fw': 'ME5.1.2.2.2',
        'hardware-version': '0200',
      },
      {
        'object-name': 'versions',
        'controller-id': 'B',
        'bundle-version': 'ME5.1.2.2.2',
        'build-date': 'Tue Sep 08 14:22:10 UTC 2026',
        'sc-fw': 'GT512R022-02',
        'mc-fw': 'ME5.1.2.2.2',
        'hardware-version': '0200',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_CONTROLLERS = JSON.stringify(
  {
    controllers: [
      {
        'controller-id': 'A',
        'serial-number': 'CN0CTLA0001',
        status: 'Operational',
        'redundancy-mode': 'Active-Active ULP',
        'redundancy-status': 'Redundant',
        'ip-address': '192.0.2.75',
        'cache-memory-size': 16384,
        'part-number': '0T9ME5A',
        health: 'OK',
      },
      {
        'object-name': 'controller',
        'controller-id': 'B',
        'serial-number': 'CN0CTLB0002',
        status: 'Operational',
        'redundancy-mode': 'Active-Active ULP',
        'redundancy-status': 'Redundant',
        'ip-address': '192.0.2.76',
        'cache-memory-size': 16384,
        'part-number': '0T9ME5A',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_ENCLOSURES = JSON.stringify(
  {
    enclosures: [
      {
        'enclosure-id': 0,
        model: 'ME5024',
        'serial-number': 'ME50241',
        'midplane-serial-number': 'CN0ME50240001',
        'number-of-disks': 24,
        status: 'Up',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_FRUS = JSON.stringify(
  {
    frus: [
      {
        name: 'IOM A',
        'enclosure-id': 0,
        description: 'ME5 Storage Controller Module A',
        'part-number': '0T9ME5A',
        'serial-number': 'CN0CTLA0001',
        'fru-status': 'OK',
        'fru-location': 'Controller Slot A',
      },
      {
        name: 'PSU 0',
        'enclosure-id': 0,
        description: '580W Redundant Power Supply',
        'part-number': '0R8PSU580',
        'serial-number': 'CN0PSU00011',
        'fru-status': 'OK',
        'fru-location': 'PSU Bay 0',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_SENSORS = JSON.stringify(
  {
    sensors: [
      {
        'sensor-name': 'CTL-A CPU Temp',
        'enclosure-id': 0,
        'sensor-type': 'Temperature',
        value: '42 C',
        status: 'OK',
      },
      {
        'sensor-name': 'PSU-0 Input Voltage',
        'enclosure-id': 0,
        'sensor-type': 'Voltage',
        value: '12.08 V',
        status: 'OK',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_FANS = JSON.stringify(
  {
    fans: [
      { name: 'Fan 0A (PSU 0)', 'enclosure-id': 0, speed: 5420, health: 'OK', status: 'Up' },
      { name: 'Fan 1A (PSU 1)', 'enclosure-id': 0, speed: 5380, health: 'OK', status: 'Up' },
    ],
  },
  null,
  2,
);

const ME_SYNTH_POOLS = JSON.stringify(
  {
    pools: [
      {
        name: 'A',
        'pool-alias': 'Pool_A_ADAPT',
        'serial-number': '00c0ff62000100001111aaaa01000000',
        'storage-type': 'Virtual',
        'owner-controller': 'A',
        'total-size': '14.5TiB',
        'total-size-numeric': 31214174208,
        'total-avail': '5.8TiB',
        'total-avail-numeric': 12485669683,
        'allocated-pages': 5242880,
        overcommit: 'Disabled',
        'over-committed': 'False',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_DISK_GROUPS = JSON.stringify(
  {
    'disk-groups': [
      {
        name: 'dg_ssd_01',
        pool: 'A',
        'pool-serial': '00c0ff62000100001111aaaa01000000',
        raidtype: 'ADAPT',
        'storage-type': 'Virtual',
        diskcount: 22,
        sparecount: 2,
        'size-numeric': 31214174208,
        'freespace-numeric': 12485669683,
        status: 'FTOL',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_DISKS = JSON.stringify(
  {
    disks: [
      {
        location: '0.0',
        'enclosure-id': 0,
        slot: 0,
        vendor: 'SAMSUNG',
        model: 'MZILT960HBHQ0D3',
        revision: 'DSF6',
        'serial-number': 'S640NE0T100001',
        architecture: 'SSD',
        interface: 'SAS',
        'size-numeric': 1875385008,
        usage: 'VIRTUAL POOL',
        'disk-group': 'dg_ssd_01',
        'ssd-life-left': 99,
        health: 'OK',
      },
      {
        location: '0.23',
        'enclosure-id': 0,
        slot: 23,
        vendor: 'SAMSUNG',
        model: 'MZILT960HBHQ0D3',
        revision: 'DSF6',
        'serial-number': 'S640NE0T100024',
        architecture: 'SSD',
        interface: 'SAS',
        'size-numeric': 1875385008,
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

const ME_SYNTH_VOLUMES = JSON.stringify(
  {
    volumes: [
      {
        'volume-name': 'VOL-VMFS-01',
        wwn: '600c0ff00062a1b2c3d4e50000000001',
        'serial-number': '00c0ff62a1b200000000000101000000',
        'storage-pool-name': 'A',
        'volume-type': 'base',
        'size-numeric': 8589934592,
        'allocated-size-numeric': 4724464025,
        'total-size': '4.0TiB',
        'tier-affinity': 'No Affinity',
        health: 'OK',
      },
      {
        'volume-name': 'VOL-SQL-01',
        wwn: '600c0ff00062a1b2c3d4e50000000002',
        'serial-number': '00c0ff62a1b200000000000201000000',
        'storage-pool-name': 'A',
        'volume-type': 'standard',
        'size-numeric': 4294967296,
        'allocated-size-numeric': 2576980377,
        'total-size': '2.0TiB',
        'tier-affinity': 'Performance',
        health: 'OK',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_SNAPSHOTS = JSON.stringify(
  {
    snapshots: [
      {
        name: 'SNAP-VMFS-01_Daily',
        'master-volume-name': 'VOL-VMFS-01',
        'creation-date-time': '2026-12-02 02:00:00',
        'snap-data-numeric': 268435456,
        'retention-priority': 'high',
        status: 'Available',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_MAPS = JSON.stringify(
  {
    'volume-view': [
      {
        volume: 'VOL-VMFS-01',
        'volume-serial': '00c0ff62a1b200000000000101000000',
        'initiator-id': '21000024ff31d001',
        'initiator-nickname': 'ESXI-01-HBA0',
        'host-group': 'HG-ESXI-PROD',
        lun: 0,
        access: 'read-write',
        ports: 'A0,A1,B0,B1',
      },
      {
        volume: 'VOL-SQL-01',
        'volume-serial': '00c0ff62a1b200000000000201000000',
        'initiator-id': 'iqn.1998-01.com.vmware:esxi-01',
        'initiator-nickname': 'ESXI-01-ISCSI',
        'host-group': 'HG-ESXI-PROD',
        lun: 1,
        access: 'read-write',
        ports: 'A2,B2',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_INITIATORS = JSON.stringify(
  {
    initiator: [
      {
        id: '21000024ff31d001',
        nickname: 'ESXI-01-HBA0',
        'host-interface-type': 'FC',
        discovered: 'Yes',
        mapped: 'Yes',
        profile: 'Standard',
        'host-id': 'ESXI-01',
      },
      {
        id: 'iqn.1998-01.com.vmware:esxi-01',
        nickname: 'ESXI-01-ISCSI',
        'host-interface-type': 'iSCSI',
        discovered: 'Yes',
        mapped: 'Yes',
        profile: 'Standard',
        'host-id': 'ESXI-01',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_HOST_GROUPS = JSON.stringify(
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

const ME_SYNTH_PORTS = JSON.stringify(
  {
    port: [
      {
        port: 'A0',
        controller: 'A',
        'port-type': 'FC',
        'target-id': '207000c0ff620001',
        status: 'Up',
        'actual-speed': '32G',
        'configured-speed': 'Auto',
        health: 'OK',
      },
      {
        port: 'B0',
        controller: 'B',
        'port-type': 'FC',
        'target-id': '217000c0ff620001',
        status: 'Up',
        'actual-speed': '32G',
        'configured-speed': 'Auto',
        health: 'OK',
      },
      {
        port: 'A2',
        controller: 'A',
        'port-type': 'iSCSI',
        'target-id': 'iqn.1988-11.com.dell:01.array.cn0me50240001',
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

const ME_SYNTH_NETWORK = JSON.stringify(
  {
    'network-parameters': [
      {
        controller: 'A',
        'ip-address': '192.0.2.75',
        subnet: '255.255.255.0',
        gateway: '192.0.2.1',
        'mac-address': '00:c0:ff:62:00:1a',
        'addressing-mode': 'Manual',
      },
      {
        controller: 'B',
        'ip-address': '192.0.2.76',
        subnet: '255.255.255.0',
        gateway: '192.0.2.1',
        'mac-address': '00:c0:ff:62:00:1b',
        'addressing-mode': 'Manual',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_NTP = JSON.stringify(
  {
    'ntp-status': [
      { 'ntp-enabled': 'Enabled', 'ntp-server-address': '192.0.2.254', 'ntp-state': 'Synchronized' },
    ],
  },
  null,
  2,
);

const ME_SYNTH_LICENSE = JSON.stringify(
  {
    license: [
      {
        feature: 'All-Inclusive Snapshots & Asynchronous Replication',
        status: 'Licensed',
        'volume-limit': '512',
        'thin-provisioning': 'Enabled',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_ALERTS = JSON.stringify(
  {
    alerts: [
      {
        'alert-id': 698,
        severity: 'Informational',
        description: 'Automatic DDR frequency check completed cleanly.',
        resolved: 'Yes',
        'time-stamp': '2026-12-01 10:15:00',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_REPL_SETS = JSON.stringify(
  {
    'replication-set': [
      {
        name: 'RS-SQL-DR',
        'primary-volume': 'VOL-SQL-01',
        'secondary-system': 'PV-ME5-DR-02',
        'sync-status': 'In Sync',
        'run-status': 'Scheduled',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_REMOTE_SYS = JSON.stringify(
  {
    'remote-systems': [
      {
        name: 'PV-ME5-DR-02',
        address: '192.0.2.175',
        status: 'Operational',
        transport: 'FC',
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_CTL_STATS = JSON.stringify(
  {
    'controller-statistics': [
      {
        'controller-id': 'A',
        'cpu-load': 18,
        iops: 14250,
        'bytes-per-second-numeric': 587202560,
        'number-of-reads': 98210441,
        'number-of-writes': 41102310,
      },
      {
        'controller-id': 'B',
        'cpu-load': 16,
        iops: 13800,
        'bytes-per-second-numeric': 566231040,
        'number-of-reads': 94210012,
        'number-of-writes': 39821400,
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_POOL_STATS = JSON.stringify(
  {
    'pool-statistics': [
      {
        name: 'A',
        iops: 28050,
        'bytes-per-second-numeric': 1153433600,
        'number-of-reads': 192420453,
        'number-of-writes': 80923710,
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_VOL_STATS = JSON.stringify(
  {
    'volume-statistics': [
      {
        'volume-name': 'VOL-VMFS-01',
        iops: 16400,
        'bytes-per-second-numeric': 681574400,
        'read-cache-hits': 42019401,
        'write-cache-hits': 19401200,
      },
      {
        'volume-name': 'VOL-SQL-01',
        iops: 11650,
        'bytes-per-second-numeric': 471859200,
        'read-cache-hits': 31029400,
        'write-cache-hits': 14201900,
      },
    ],
  },
  null,
  2,
);

const ME_SYNTH_PORT_STATS = JSON.stringify(
  {
    'host-port-statistics': [
      { port: 'A0', iops: 8420, 'bytes-per-second-numeric': 348966092, 'avg-rsp-time': 310 },
      { port: 'B0', iops: 8190, 'bytes-per-second-numeric': 339214336, 'avg-rsp-time': 295 },
    ],
  },
  null,
  2,
);

const ME_SYNTH_COLLECTION_DATE = JSON.stringify(
  {
    collected_at_utc: '2026-12-02T12:00:00Z',
    array_host: '192.0.2.75',
    system_name: 'PV-ME5-01',
    method: 'me_native_api',
  },
  null,
  2,
);

export const dellPowerVaultMeBlueprint: DeviceBlueprint = {
  id: 'dell-powervault-me',
  domainId: 'storage_san',
  brand: 'Dell Technologies',
  deviceFamily: 'PowerVault ME5 / ME4',
  architectureSummary:
    'Single-array Dell PowerVault ME52xx, ME50xx, and ME4xx US SMB entry SAN discovery over built-in HTTPS TCP 443 Native API (GET /api/login/<sha256("user_pass")>, Accept: application/json + datatype: json, 1:1 /api/show/* paths, mandatory GET /api/exit with 0.3s controller pacing) or read-only SSH TCP 22 CLI (set cli-parameters pager off) using the built-in monitor role.',
  lastVerifiedDate: '2026-12-02',
  verificationBadge: 'Dell KB 000525559 · KB 000523477 · KB 000515892 Verified (Oct 2026)',
  honestLimitations: [
    '*-numeric Capacity Fields Return 512-Byte Blocks (NOT Bytes!): Fields like size-numeric, allocated-size-numeric, and total-size-numeric return 512-byte sector counts. Always compute (blocks * 512) / 1024^3 for GiB — treating them as raw bytes under-reports capacity by 512x!',
    'datatype: json + Accept: application/json Required on Every Call: Without datatype: json, the PowerVault Native API returns XML by default (even on /api/login/...), breaking JSON collectors.',
    'Mandatory GET /api/exit + Request Pacing (~0.3s) (Dell KB 000523477): Opening per-call sessions, skipping /api/exit, or firing concurrent bursts can hang ME5 management controllers. Reuse one sessionKey, sleep ~0.3s between requests, and always call GET /api/exit inside finally:.',
    'Local SHA256 (username_password) vs LDAP Basic Auth: Local users hash "<username>_<password>" (underscore separator) with SHA256 on /api/login/<hash>, whereas AD/LDAP users MUST use HTTPS Basic Auth on GET /api/login.',
    'Dual-Controller Pool A / B Ownership & 3-Layer Separation: Never sum disks.json + disk_groups.json + pools.json + volumes.json across storage layers; note each Virtual Pool belongs to Controller A or Controller B.',
    'Runtime Schema Inspection via /api/help & /api/meta: Dell does not publish a static OpenAPI/Swagger JSON for ME5 — probe /api/help and /api/meta directly on a live controller when validating rare optional properties.',
  ],
  clientChecklistHeader: 'Dell PowerVault ME5 / ME4 — Pre-Collection Prerequisites',
  clientSetupStepsMarkdown: `Dell PowerVault ME5 / ME4 — Client Pre-Collection Onboarding Guide
==============================================================================

Target Endpoint: Controller A Management IP (or B): https://192.0.2.75 / PV-ME5-01
Required Ports:  HTTPS TCP 443 (Native API / Web UI) | SSH TCP 22 (SSH CLI)
Least-Privilege: monitor role (Read-Only — never manage!) with api / cli / wbi interfaces enabled
Auth Mechanism:  GET /api/login/<sha256("user_pass")> -> sessionKey + datatype: json + GET /api/exit
                 (Note: AD/LDAP accounts use HTTPS Basic Auth on GET /api/login)

Option 1: PowerVault Manager Web GUI (~2 mins)
  1. Log in to https://192.0.2.75 as manage.
  2. Navigate to Settings -> Users -> Create User.
  3. Enter Username = collector_ro, strong password, Role = monitor (Read-Only).
  4. Enable Interfaces: WBI / API (and CLI if using SSH CLI fallback), then save.

Option 2: PowerVault SSH CLI User Setup (~1 min)
  create user base 2 interfaces api,cli,wbi roles monitor password <StrongPass> collector_ro
  (Note: base 2 enforces binary GiB/TiB output consistency.)`,

  prerequisiteSummary: {
    targetLabel: 'Target Endpoint',
    targetValue: 'Controller A Mgmt IP (or B)',
    targetSub: 'Management IP of Controller A (e.g. 192.0.2.75) or Controller B (192.0.2.76) — PV-ME5-01.',
    roleLabel: 'Least-Privilege Role',
    roleValue: 'monitor',
    neverRolesLabel: 'Never manage role',
    roleSub: 'Read-only monitor role with base 2 binary units and api/cli/wbi interfaces enabled.',
    portSummaryByMethod: {
      me_native_api: {
        title: 'HTTPS TCP 443',
        sub: 'Controller A (or B) Native HTTPS API (/api/login/<sha256>, /api/show/*, /api/exit).',
      },
      ssh_cli: {
        title: 'SSH TCP 22',
        sub: 'Direct read-only SSH session on Controller A (192.0.2.75) using monitor role.',
      },
      web_ui: {
        title: 'HTTPS TCP 443 (PowerVault Manager)',
        sub: 'HTML5 PowerVault Manager console for visual checks & diagnostic bundle export.',
      },
    },
    authSummaryByMethod: {
      me_native_api: {
        title: 'SHA256 SessionKey + datatype: json',
        sub: 'GET /api/login/<sha256("user_pass")> -> sessionKey + datatype: json + GET /api/exit (LDAP uses Basic Auth GET /api/login).',
      },
      ssh_cli: {
        title: 'SSH Password / Key (monitor)',
        sub: 'Local monitor user (cli interface) running commands prefixed with set cli-parameters pager off.',
      },
      web_ui: {
        title: 'Browser Session (monitor · wbi)',
        sub: 'HTML5 PowerVault Manager login with read-only monitor user.',
      },
    },
  },

  onboardingGuide: {
    cliFirst: false,
    guiTabLabel: 'PowerVault Manager GUI (~2 mins)',
    guiSteps: [
      'Open https://192.0.2.75 in a browser and log in as manage.',
      'Navigate to Settings -> Users -> Create User -> username collector_ro, Role = monitor (Read-Only).',
      'Check Interfaces = WBI / API (and CLI if needed) and save.',
    ],
    cliTabLabel: 'SSH CLI User Creation (~1 min)',
    cliSteps: [
      'SSH into Controller A (192.0.2.75) as manage.',
      'Run create user base 2 interfaces api,cli,wbi roles monitor password <StrongPass> collector_ro.',
    ],
    cliCodeBlock: 'create user base 2 interfaces api,cli,wbi roles monitor password <StrongPass> collector_ro',
    verifyTabLabel: '1-Minute Verification Test (curl)',
    verifyProbes: [
      {
        label: '1. Hash user_password with SHA256 & login with datatype: json headers',
        command:
          'HASH=$(printf "collector_ro_<PASS>" | sha256sum | awk \'{print $1}\') && curl -sk -H "Accept: application/json" -H "datatype: json" https://192.0.2.75/api/login/$HASH',
      },
      {
        label: '2. Test /api/show/system & mandatory /api/exit logout',
        command:
          'curl -sk -H "sessionKey: <KEY>" -H "Accept: application/json" -H "datatype: json" https://192.0.2.75/api/show/system && curl -sk -H "sessionKey: <KEY>" https://192.0.2.75/api/exit',
      },
    ],
    plainTextGuide: 'Dell PowerVault ME5 / ME4 — monitor role setup via GUI or create user base 2.',
  },

  methodRequirements: {
    me_native_api: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Controller A Mgmt IP (or B)',
      targetSub: 'Controller A Mgmt IP (192.0.2.75) or Controller B (192.0.2.76) hosting built-in HTTPS Native API.',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Collector Jump Host -> Controller A/B HTTPS 443 (/api/login, /api/show/*, /api/exit).',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'monitor (api enabled)',
      neverRolesLabel: 'Never manage',
      roleSub: 'Built-in read-only monitor role with api interface enabled (base 2 binary units).',
      authTitle: 'SHA256 SessionKey + datatype: json',
      authSub: 'GET /api/login/<sha256("user_pass")> -> sessionKey header + datatype: json + GET /api/exit (LDAP uses Basic Auth GET /api/login).',
      setupSummary: 'Create a read-only monitor user with API interface enabled and verify SHA256 Native API login -> GET -> /api/exit.',
      setupOptions: [
        {
          id: 'me_api_gui',
          tabLabel: 'PowerVault Manager GUI (~2 mins)',
          kind: 'gui',
          codeBlockLabel: 'Auth Notes',
          steps: [
            'Log in to https://192.0.2.75 as manage.',
            'Navigate to Settings -> Users -> Create User -> enter username collector_ro and a strong password.',
            'Select Role = monitor (Read-Only), check Interfaces = WBI / API (and CLI if needed), and click Save.',
          ],
          codeBlock: `# Auth Method Summary:
# - Local user: SHA256("collector_ro_<PASS>") -> GET /api/login/<HASH>
# - LDAP user:  Authorization: Basic ...     -> GET /api/login
# - Required on EVERY call: Accept: application/json + datatype: json`,
        },
        {
          id: 'me_api_cli_user',
          tabLabel: 'SSH CLI User Creation',
          kind: 'cli',
          codeBlockLabel: 'Create monitor User (base 2)',
          steps: [
            'SSH into Controller A (192.0.2.75) as manage.',
            'Run create user with base 2 (enforces binary GiB/TiB output consistency), interfaces api,cli,wbi, and roles monitor.',
          ],
          codeBlock: `create user base 2 interfaces api,cli,wbi roles monitor password "<StrongPass>" collector_ro
show users`,
        },
      ],
      verifyTabLabel: '1-Minute Verification Test (curl)',
      verifyProbes: [
        {
          label: '1. Compute SHA256 of "collector_ro_<PASS>"',
          command: 'printf "collector_ro_<PASS>" | sha256sum',
        },
        {
          label: '2. Login & extract sessionKey from JSON status[0].response',
          command: 'curl -sk -H "Accept: application/json" -H "datatype: json" https://192.0.2.75/api/login/<HASH>',
        },
        {
          label: '3. Test GET /api/show/system & mandatory GET /api/exit cleanup',
          command:
            'curl -sk -H "sessionKey: <KEY>" -H "Accept: application/json" -H "datatype: json" https://192.0.2.75/api/show/system && curl -sk -H "sessionKey: <KEY>" https://192.0.2.75/api/exit',
        },
      ],
    },
    ssh_cli: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Controller A Mgmt IP',
      targetSub: 'Direct SSH TCP 22 session to Controller A management IP (192.0.2.75).',
      portTitle: 'SSH TCP 22',
      portSub: 'Collector Jump Host -> Controller A SSH TCP 22 running non-paged show* commands.',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'monitor (cli enabled)',
      neverRolesLabel: 'Never manage',
      roleSub: 'Built-in read-only monitor role with cli interface enabled and base 2 units.',
      authTitle: 'SSH Password / Key + Pager Off',
      authSub: 'Authenticate as collector_ro and prepend set cli-parameters pager off before show* commands.',
      setupSummary: 'Provision a read-only monitor SSH account and verify non-paged show* command output.',
      setupOptions: [
        {
          id: 'me_ssh_setup',
          tabLabel: 'Controller CLI User Setup (~1 min)',
          kind: 'cli',
          codeBlockLabel: 'Create monitor CLI User',
          steps: [
            'Log into PowerVault Controller A via SSH as manage (or Settings -> Users in PowerVault Manager).',
            'Create collector_ro with Role = monitor, interface = cli, and base 2 binary units.',
            'Always send set cli-parameters pager off so long volume/disk tables never pause mid-output.',
          ],
          codeBlock: `create user base 2 interfaces cli,wbi roles monitor password "<StrongPass>" collector_ro`,
        },
      ],
      verifyTabLabel: '1-Minute SSH CLI Verification',
      verifyProbes: [
        {
          label: '1. Verify non-paged read-only array system summary over SSH',
          command: 'ssh collector_ro@192.0.2.75 "set cli-parameters pager off; show system"',
        },
        {
          label: '2. Verify Service Tag & Storage Pools output over SSH',
          command: 'ssh collector_ro@192.0.2.75 "set cli-parameters pager off; show service-tag-info; show pools"',
        },
      ],
    },
    web_ui: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Controller A Mgmt IP',
      targetSub: 'PowerVault Manager HTML5 Web Console on https://192.0.2.75.',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Browser HTTPS TCP 443 session to Controller A or Controller B PowerVault Manager.',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'monitor (wbi enabled)',
      neverRolesLabel: 'Never manage',
      roleSub: 'Read-only monitor role with Web Browser Interface (wbi) enabled.',
      authTitle: 'Browser Session',
      authSub: 'Interactive PowerVault Manager HTML5 login as collector_ro for visual review & log bundle exports.',
      setupSummary: 'Enable WBI interface on the monitor user for PowerVault Manager inspection & diagnostic bundle downloads.',
      setupOptions: [
        {
          id: 'me_webui_setup',
          tabLabel: 'PowerVault Manager Web Setup (~2 mins)',
          kind: 'gui',
          steps: [
            'Sign into https://192.0.2.75 as manage -> Settings -> Users -> Create User.',
            'Set Username = collector_ro, Role = monitor (Read-Only), check WBI interface, and save.',
            'Sign in as collector_ro to inspect Pools, Volumes, Hosts, Hardware, and export Support Logs.',
          ],
        },
      ],
      verifyTabLabel: '1-Minute Web UI Check',
      verifyProbes: [
        {
          label: 'Verify PowerVault Manager HTTPS TCP 443 responds cleanly',
          command: 'curl -skI https://192.0.2.75/',
        },
      ],
    },
  },

  authFlowBannerByMethod: {
    me_native_api:
      'PowerVault Native API Flow: GET /api/login/<sha256("user_pass")> (or Basic Auth for LDAP) + datatype: json -> Reuse sessionKey with 0.3s pacing across GET /api/show/* -> Mandatory GET /api/exit in finally:.',
    ssh_cli:
      'PowerVault SSH CLI Flow: SSH TCP 22 (role: monitor, interface: cli) -> Always prepend set cli-parameters pager off -> Execute read-only show* commands.',
    web_ui:
      'PowerVault Manager (HTML5 UI) Runbook: HTTPS TCP 443 browser login (monitor role, wbi interface) -> Visual checks & diagnostic archive export.',
  },

  hardwareTiers: [
    {
      id: 'me52-series',
      name: 'PowerVault ME52 Series (ME5212 / ME5224 / ME5284)',
      shortName: 'PowerVault ME52xx',
      requiredVersionId: 'me5-2.0.x',
      tagline: 'Latest refreshed 2U / 5U SMB dual-controller SAN (ME5.2.0.x firmware — Oct 2026)',
      mediaType: '2U12 / 2U24 All-NVMe-Ready SAS SSD & Hybrid / 5U84 Dense HDD Expansion',
      targetWorkload: 'US SMB consolidation, VMware vSphere, Hyper-V CSVs, SQL Server, Veeam repositories',
      models: ['ME5212 (2U 12-Bay)', 'ME5224 (2U 24-Bay)', 'ME5284 (5U 84-Bay)'],
      rawCapacityRange: 'Up to 4+ PB Raw (with JBOD Expansion)',
      effectiveCapacityRange: 'ADAPT Distributed RAID / Linear & Virtual Pools',
      protocols: ['FC 32Gb', 'iSCSI 25/10GbE', 'SAS 12Gb Direct-Attach'],
      typicalLatency: '< 0.5 ms (All-Flash Pool)',
      controllerArchitecture: 'Active-Active Dual Controllers A & B running PowerVault ME5.2.0.x with Native HTTPS API + CLI parity.',
      supportStatus: 'Current Flagship Refreshed Series (Oct 2026)',
    },
    {
      id: 'me50-series',
      name: 'PowerVault ME50 Series (ME5012 / ME5024 / ME5084)',
      shortName: 'PowerVault ME50xx',
      requiredVersionId: 'me5-1.2.x',
      tagline: 'Core US SMB dual-controller FC / iSCSI / SAS SAN (ME5.1.2.x firmware)',
      mediaType: '2U12 / 2U24 SAS SSD & 10K HDD / 5U84 High-Density Arrays',
      targetWorkload: 'General virtualization clusters, ROBO branch SAN, backup target pools, direct-attached SAS hosts',
      models: ['ME5012 (2U 12-Bay)', 'ME5024 (2U 24-Bay)', 'ME5084 (5U 84-Bay)'],
      rawCapacityRange: 'Up to 4+ PB Raw',
      effectiveCapacityRange: 'Virtual Pools A / B (ADAPT / RAID-6 / RAID-10)',
      protocols: ['FC 32/16Gb', 'iSCSI 25/10GbE', 'SAS 12Gb'],
      typicalLatency: '0.5 – 2.0 ms',
      controllerArchitecture: 'Active-Active Dual-Controller Array (Controllers A & B) with Virtual Pools & Snapshot licensing included.',
      supportStatus: 'Current Active Enterprise Standard',
    },
    {
      id: 'me4-series',
      name: 'PowerVault ME4 Series (ME4012 / ME4024 / ME4084)',
      shortName: 'PowerVault ME4xx',
      requiredVersionId: 'me4-gt280',
      tagline: 'Previous-gen SMB SAN sharing identical /api/show/* & CLI schema (refresh candidates)',
      mediaType: '2U12 / 2U24 / 5U84 SAS SSD, 10K & NL-SAS Drives',
      targetWorkload: 'Legacy SMB VMware / Windows direct-attach & FC/iSCSI SAN migrations to ME5 / PowerStore',
      models: ['ME4012 (2U 12-Bay)', 'ME4024 (2U 24-Bay)', 'ME4084 (5U 84-Bay)'],
      rawCapacityRange: 'Up to 3+ PB Raw',
      effectiveCapacityRange: 'Virtual / Linear Pools (RAID-6 / ADAPT)',
      protocols: ['FC 16Gb', 'iSCSI 10GbE', 'SAS 12Gb'],
      typicalLatency: '1.0 – 4.0 ms',
      controllerArchitecture: 'Dual-controller ME4 architecture sharing identical Native API /api/show/* URIs and CLI commands.',
      supportStatus: 'Previous Generation (Migration / Refresh Track)',
    },
  ],

  versions: [
    {
      id: 'me5-2.0.x',
      label: 'ME5.2.0.x (ME52xx — ME5.2.0.2.0)',
      shortLabel: 'ME5.2.0.x',
      supportStatus: 'Current Flagship for ME5212/5224/5284 (Oct 2026)',
      restApiVersion: 'PowerVault Native HTTPS API (/api/show/* · SHA256)',
      methodSupport: {
        me_native_api: { status: 'preferred', badge: 'Preferred · Native HTTPS JSON API' },
        ssh_cli: { status: 'supported', badge: 'Supported · Non-Paged SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · PowerVault Manager UI' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'ME5.2.0.x Flagship Track (ME52xx — Oct 2026)',
        summary: 'All 27 Native API GET endpoints, SHA256 session auth, and 0.3s pacing (KB 000523477) verified cleanly (0 unmapped).',
        bullets: [
          'Remember all *-numeric fields use 512-byte blocks: multiply by 512 before converting to GiB.',
          'Always send datatype: json and Accept: application/json and execute GET /api/exit inside finally:.',
        ],
      },
    },
    {
      id: 'me5-1.2.x',
      label: 'ME5.1.2.x (ME50xx — ME5.1.2.2.2)',
      shortLabel: 'ME5.1.2.x',
      supportStatus: 'Current Recommended for ME5012/5024/5084 (Oct 2026)',
      restApiVersion: 'PowerVault Native HTTPS API (/api/show/* · SHA256)',
      methodSupport: {
        me_native_api: { status: 'preferred', badge: 'Preferred · Native HTTPS JSON API' },
        ssh_cli: { status: 'supported', badge: 'Supported · Non-Paged SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · PowerVault Manager UI' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'ME5.1.2.x Recommended Standard (Oct 2026)',
        summary: 'Includes ME5.1.2.1.1+ virtual pool over-provisioning fix and full Event 698 automatic DDR frequency telemetry (KB 000515892).',
        bullets: [
          'Monitor Event 698 entries cleanly in alerts.json without flagging false hardware faults.',
        ],
      },
    },
    {
      id: 'me5-1.0-1.1',
      label: 'ME5.1.0.x – ME5.1.1.x',
      shortLabel: 'ME5.1.0–1.1',
      supportStatus: 'Older ME5 Track · Upgrade to ME5.1.2.2.2+ Advisable',
      restApiVersion: 'PowerVault Native HTTPS API (/api/show/* · SHA256)',
      methodSupport: {
        me_native_api: { status: 'preferred', badge: 'Preferred · Native HTTPS JSON API' },
        ssh_cli: { status: 'supported', badge: 'Supported · Non-Paged SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · PowerVault Manager UI' },
      },
      deltaAlert: {
        severity: 'warning',
        title: 'Older ME5 Firmware Track Notice',
        summary: 'Virtual pool over-provisioning reporting bug was fixed in ME5.1.2.1.1+ — double-check overcommit and allocated-pages before capacity sizing.',
        bullets: [
          'Validate total-avail-numeric vs sum of volume allocated-size-numeric on pools running firmware prior to ME5.1.2.1.1.',
        ],
      },
    },
    {
      id: 'me4-gt280',
      label: 'ME4 Firmware (GT280R014+)',
      shortLabel: 'ME4 GT280+',
      supportStatus: 'ME4 Series Track · Refresh Candidate to ME52xx',
      restApiVersion: 'PowerVault Native HTTPS API (SHA256 Recommended)',
      methodSupport: {
        me_native_api: { status: 'preferred', badge: 'Preferred · Identical /api/show/* JSON Schema' },
        ssh_cli: { status: 'supported', badge: 'Supported · Identical CLI Syntax' },
        web_ui: { status: 'fallback', badge: 'Fallback · PowerVault Manager UI' },
      },
      deltaAlert: {
        severity: 'warning',
        title: 'ME4 Legacy Authentication & Refresh Notice',
        summary: 'ME4 GT280R014+ shares the same /api/show/* and CLI syntax as ME5; legacy MD5 login hashing is deprecated in favor of SHA256 (<user>_<pass>).',
        bullets: [
          'Use SHA256 ("username_password") on GET /api/login/<sha256> — never legacy MD5.',
        ],
      },
    },
  ],

  collectionMethods: [
    {
      id: 'me_native_api',
      label: 'PowerVault Native HTTPS API (JSON)',
      shortLabel: 'ME5 Native API',
      priorityRank: 1,
      transport: 'HTTPS TCP 443 -> /api/login/<sha256> + /api/show/* (sessionKey + datatype: json)',
      outputFormat: 'JSON Payloads (27 /api/show/* GETs + /api/login + /api/exit)',
      automationReadiness: 'Zero-Dependency Python 3 · --ldap, --pace 0.3s & /api/exit Cleanup',
      attributeCoverage: '100% Mapped (0 Unmapped across all 9 sheets · KB 000525559)',
      limitations: 'Must send datatype: json on every request (XML default) and always execute GET /api/exit with ~0.3s pacing.',
      bestWhenHint: 'Preferred · Built-in HTTPS 443 API (GET /api/login/<sha256> + Accept: application/json + datatype: json + /api/exit).',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote:
          'Python 3 Standard Library ONLY — SHA256(user_pass) or --ldap Basic Auth, datatype: json, 0.3s pacing (KB 000523477), and mandatory GET /api/exit in finally:.',
        supportedLanguages: ['python'],
        scriptPreset: 'me5_native_api_py',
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
      attributeCoverage: '100% Parity Across System, Pools, Volumes, Maps, Ports, Disks & Alerts',
      limitations: 'Requires cli interface enabled on monitor account and set cli-parameters pager off.',
      bestWhenHint: 'Fallback · Direct SSH TCP 22 read-only show commands (set cli-parameters pager off).',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote: 'Bash ONLY — SSH loop automatically sending set cli-parameters pager off before every read-only show command.',
        supportedLanguages: ['bash'],
        scriptPreset: 'me5_ssh_cli',
      },
    },
    {
      id: 'web_ui',
      label: 'PowerVault Manager (HTML5 Web UI)',
      shortLabel: 'Web UI Runbook',
      priorityRank: 3,
      transport: 'HTTPS TCP 443 Browser Console (PowerVault Manager)',
      outputFormat: 'Manual Visual Inspection & Support Log Archive Download',
      automationReadiness: 'Manual Runbook (Zero Scripts)',
      attributeCoverage: 'Summary Dashboards, Pool / Volume / Host Views & Diagnostic Bundle',
      limitations: 'No automated ZIP collection scripts; manual UI exports omit raw 512-byte sector fields and JSON statistics.',
      bestWhenHint: 'Best when only browser access (wbi interface) is permitted for quick health & diagnostic review.',
      scriptConfig: {
        mode: 'manual-runbook',
        preferredLanguageNote: 'Manual PowerVault Manager Runbook — zero automated collector scripts generated.',
        runbookSteps: [
          'Open https://192.0.2.75 in Chrome/Edge and log in with collector_ro (Role: monitor, wbi interface).',
          'Capture System Overview, Controller Status, Firmware Bundle Version, and Service Tag on Home / Maintenance.',
          'Review Storage -> Pools, Disk Groups, Volumes, Snapshots, and Hosts & Host Groups mappings.',
          'Under Maintenance -> Support, generate and download a diagnostic log bundle if requested for engineering review.',
        ],
      },
    },
  ],

  officialGuides: [
    {
      title: 'Dell KB 000525559 — PowerVault ME5 Native API Guide (Oct 2026)',
      url: 'https://www.dell.com/support/kbdoc/en-in/000525559/powervault-me5-using-the-native-api-to-provision-or-monitor-the-array',
      docVersionScope: 'ME5 / ME52 / ME4 Native HTTPS API Auth & /api/show/*',
      verificationBadge: 'Official Dell KB · Verified Oct 2026',
      lastVerifiedDate: '2026-12-02',
      description: 'Documents SHA256 <user>_<pass> /api/login, LDAP Basic Auth, datatype: json header, sessionKey, and /api/show/* URIs.',
    },
    {
      title: 'Dell KB 000523477 — PowerVault ME5 REST API Best Practices (Oct 2026)',
      url: 'https://www.dell.com/support/kbdoc/en-in/000523477/powervault-me5-rest-api-best-practices-and-operational-guidance',
      docVersionScope: 'Session Reuse, Pacing & Mandatory /api/exit Guidance',
      verificationBadge: 'Official Dell KB · Verified Oct 2026',
      lastVerifiedDate: '2026-12-02',
      description: 'Best practices preventing controller stalls: reuse one sessionKey, pace API calls (~0.3s), and always run GET /api/exit.',
    },
    {
      title: 'Dell PowerVault ME5 CLI Reference Guide',
      url: 'https://www.dell.com/support/manuals/en-us/powervault-me5024/me5_series_cli/using-a-script-to-access-the-cli',
      docVersionScope: 'ME52 / ME50 / ME4 SSH CLI Scripting & show* Syntax',
      verificationBadge: 'Official Dell Manual · Verified',
      lastVerifiedDate: '2026-12-02',
      description: 'Official SSH CLI scripting guide including set cli-parameters pager off, base 2 unit enforcement, and show* syntax.',
    },
    {
      title: 'Dell KB 000515892 — ME5 / ME52 Firmware Release Notes (Oct 2026)',
      url: 'https://www.dell.com/support/kbdoc/en-us/000515892/powervault-me5-me52-understanding-event-698-and-automatic-ddr-frequency-adjustment',
      docVersionScope: 'ME5.2.0.2.0 & ME5.1.2.2.2 Release Notes / Event 698',
      verificationBadge: 'Official Dell KB · Verified Oct 2026',
      lastVerifiedDate: '2026-12-02',
      description: 'Firmware notes covering ME52xx/ME50xx release levels, Event 698 DDR frequency behavior, and virtual pool fixes.',
    },
  ],

  networkRequirements: [
    {
      protocol: 'HTTPS',
      port: 'TCP 443',
      direction: 'Collector Host -> Controller A (192.0.2.75) / B (192.0.2.76)',
      methods: ['me_native_api', 'web_ui'],
      purpose: 'PowerVault Native HTTPS API (/api/login, /api/show/*, /api/exit) & PowerVault Manager HTML5 UI',
      notes: 'Always pass Accept: application/json and datatype: json headers.',
    },
    {
      protocol: 'SSH',
      port: 'TCP 22',
      direction: 'Collector Host -> Controller A Mgmt IP (192.0.2.75)',
      methods: ['ssh_cli'],
      purpose: 'Non-paged read-only CLI queries (set cli-parameters pager off; show *) using monitor role',
      notes: 'Ensure cli interface is enabled on collector_ro.',
    },
  ],

  authMethods: [
    {
      id: 'me-auth-native',
      method: 'me_native_api',
      title: 'SHA256 <user>_<pass> Login + sessionKey + /api/exit',
      roleRequired: 'monitor (api interface)',
      neverRequestRoles: ['manage'],
      endpointOrCommand: 'GET /api/login/<sha256("user_pass")> -> header sessionKey -> GET /api/exit',
      sessionHeaderOrMechanism: 'Headers: sessionKey, Accept: application/json, datatype: json (LDAP uses Basic Auth GET /api/login)',
      readOnlyGuarantee: 'monitor role cannot create, map, modify, or delete pools, volumes, hosts, or firmware.',
      steps: [
        'Hash "<username>_<password>" with SHA256 for local users (or pass Authorization: Basic for LDAP).',
        'Call GET /api/login/<sha256> with Accept: application/json and datatype: json.',
        'Attach returned sessionKey on all GET /api/show/* calls with 0.3s pacing, then call GET /api/exit.',
      ],
    },
    {
      id: 'me-auth-ssh',
      method: 'ssh_cli',
      title: 'SSH Read-Only Auth (monitor role · cli interface)',
      roleRequired: 'monitor (cli interface)',
      neverRequestRoles: ['manage'],
      endpointOrCommand: 'ssh collector_ro@192.0.2.75 "set cli-parameters pager off; show system"',
      sessionHeaderOrMechanism: 'SSH Password or Key with set cli-parameters pager off prepended to each command',
      readOnlyGuarantee: 'monitor CLI users are restricted strictly to show* / read-only inspection.',
      steps: [
        'Create collector_ro with base 2 interfaces api,cli,wbi roles monitor.',
        'Prepend set cli-parameters pager off before read-only show* commands.',
      ],
    },
    {
      id: 'me-auth-webui',
      method: 'web_ui',
      title: 'PowerVault Manager Browser Login (monitor · wbi)',
      roleRequired: 'monitor (wbi interface)',
      neverRequestRoles: ['manage'],
      endpointOrCommand: 'https://192.0.2.75',
      sessionHeaderOrMechanism: 'HTTPS TCP 443 browser session with wbi read-only interface',
      readOnlyGuarantee: 'Read-only browser session cannot modify array configuration.',
      steps: ['Sign into https://192.0.2.75 as collector_ro (monitor role).'],
    },
  ],

  commands: [
    // Auth & Session Lifecycle
    {
      id: 'cmd-me-auth-login',
      method: 'me_native_api',
      kind: 'auth',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/login/<sha256(user_pass)>',
      targetFileName: 'login_session.json',
      paginationNotes: 'Local users use SHA256("<user>_<pass>"); LDAP accounts use Basic Auth on GET /api/login. Always send Accept: application/json + datatype: json.',
      feedsTabs: ['System Summary'],
      description: 'Authenticate and obtain single sessionKey token from status[0].response.',
    },
    {
      id: 'cmd-me-auth-exit',
      method: 'me_native_api',
      kind: 'auth',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/exit',
      targetFileName: 'exit_session.json',
      paginationNotes: 'Mandatory session release in finally: per Dell KB 000523477.',
      feedsTabs: ['System Summary'],
      description: 'Close active Native API session cleanly immediately on completion or error.',
    },

    // 27 Verified GET /api/show/* Data Endpoints
    {
      id: 'cmd-me-system',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/system',
      apiPathSuffix: 'system',
      targetFileName: 'system.json',
      feedsTabs: ['System Summary', 'Vulnerabilities & EOL'],
      description: 'System name, product-id (PowerVault ME5024/ME5224), midplane-serial-number, vendor & overall health.',
    },
    {
      id: 'cmd-me-service-tag',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/service-tag-info',
      apiPathSuffix: 'service-tag-info',
      targetFileName: 'service_tag.json',
      feedsTabs: ['System Summary', 'Vulnerabilities & EOL'],
      description: 'Dell Service Tag per enclosure (essential for Dell warranty & EOSL join).',
    },
    {
      id: 'cmd-me-versions',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/versions',
      apiPathSuffix: 'versions',
      targetFileName: 'versions.json',
      feedsTabs: ['System Summary', 'Vulnerabilities & EOL'],
      description: 'Firmware bundle-version (ME5.1.2.2.2 / ME5.2.0.2.0), sc-fw, mc-fw & hardware-version per controller.',
    },
    {
      id: 'cmd-me-controllers',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/controllers',
      apiPathSuffix: 'controllers',
      targetFileName: 'controllers.json',
      feedsTabs: ['System Summary'],
      description: 'Controller A & B serial numbers, operational/redundancy status, management IPs & cache memory MB.',
    },
    {
      id: 'cmd-me-enclosures',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/enclosures',
      apiPathSuffix: 'enclosures',
      targetFileName: 'enclosures.json',
      feedsTabs: ['Disks & Hardware FRUs'],
      description: 'Base and JBOD enclosure IDs, models, serials, drive bay counts & health.',
    },
    {
      id: 'cmd-me-frus',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/frus',
      apiPathSuffix: 'frus',
      targetFileName: 'frus.json',
      feedsTabs: ['Disks & Hardware FRUs'],
      description: 'FRU inventory (controller IOMs, redundant PSUs, part-numbers, serials & statuses).',
    },
    {
      id: 'cmd-me-sensors',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/sensor-status',
      apiPathSuffix: 'sensor-status',
      targetFileName: 'sensor_status.json',
      feedsTabs: ['Disks & Hardware FRUs'],
      description: 'Temperature and voltage sensor readings & health status.',
    },
    {
      id: 'cmd-me-fans',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/fans',
      apiPathSuffix: 'fans',
      targetFileName: 'fans.json',
      feedsTabs: ['Disks & Hardware FRUs'],
      description: 'Cooling fan RPMs and health across controller/PSU modules.',
    },
    {
      id: 'cmd-me-pools',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/pools',
      apiPathSuffix: 'pools',
      targetFileName: 'pools.json',
      feedsTabs: ['System Summary', 'Pools & Disk Groups'],
      description: 'Storage Pools A & B (Virtual/Linear, owner controller, total-size-numeric [512B blocks!], overcommit & health).',
    },
    {
      id: 'cmd-me-disk-groups',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/disk-groups',
      apiPathSuffix: 'disk-groups',
      targetFileName: 'disk_groups.json',
      feedsTabs: ['Pools & Disk Groups'],
      description: 'Disk groups (ADAPT / RAID6 / RAID5 / RAID10, diskcount, sparecount, size-numeric [512B blocks!], FTOL health).',
    },
    {
      id: 'cmd-me-disks',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/disks',
      apiPathSuffix: 'disks',
      targetFileName: 'disks.json',
      feedsTabs: ['Disks & Hardware FRUs'],
      description: 'Physical drive bays, vendor/model/serial, SSD/HDD, SAS/NL-SAS, size-numeric [512B], usage & ssd-life-left %.',
    },
    {
      id: 'cmd-me-volumes',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/volumes',
      apiPathSuffix: 'volumes',
      targetFileName: 'volumes.json',
      feedsTabs: ['Volumes (Block)'],
      description: 'Volumes with WWN, serial, pool owner, volume-type (base/standard vs snapshot), size-numeric & allocated-size-numeric [512B].',
    },
    {
      id: 'cmd-me-snapshots',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/snapshots',
      apiPathSuffix: 'snapshots',
      targetFileName: 'snapshots.json',
      feedsTabs: ['Snapshots'],
      description: 'Snapshot inventory, master-volume-name, creation timestamp, snap-data-numeric [512B] & retention-priority.',
    },
    {
      id: 'cmd-me-maps',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/maps',
      apiPathSuffix: 'maps',
      targetFileName: 'maps.json',
      feedsTabs: ['Volumes (Block)', 'Hosts, Initiators & LUN Maps'],
      description: 'LUN masking mappings binding volumes, initiator WWPN/IQN IDs, host groups, LUN IDs & exposed ports.',
    },
    {
      id: 'cmd-me-initiators',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/initiators',
      apiPathSuffix: 'initiators',
      targetFileName: 'initiators.json',
      feedsTabs: ['Hosts, Initiators & LUN Maps'],
      description: 'Host initiators (FC WWPN, iSCSI IQN, SAS), nicknames, discovered/mapped flags & host profile.',
    },
    {
      id: 'cmd-me-host-groups',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/host-groups',
      apiPathSuffix: 'host-groups',
      targetFileName: 'host_groups.json',
      feedsTabs: ['Hosts, Initiators & LUN Maps'],
      description: 'Clustered host groups, member hosts, initiators & mapped volume sets.',
    },
    {
      id: 'cmd-me-ports',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/ports',
      apiPathSuffix: 'ports',
      targetFileName: 'ports.json',
      feedsTabs: ['Target Ports (FC / iSCSI / SAS)'],
      description: 'Front-end host ports A0–B3 (FC, iSCSI, SAS), target WWPN/IQN, link status, actual vs configured speed.',
    },
    {
      id: 'cmd-me-network',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/network-parameters',
      apiPathSuffix: 'network-parameters',
      targetFileName: 'network_parameters.json',
      feedsTabs: ['System Summary'],
      description: 'Controller A & B management IPv4 parameters, subnet mask, gateway & MAC addresses.',
    },
    {
      id: 'cmd-me-ntp',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/ntp-status',
      apiPathSuffix: 'ntp-status',
      targetFileName: 'ntp_status.json',
      feedsTabs: ['System Summary'],
      description: 'Array NTP time synchronization state & server address.',
    },
    {
      id: 'cmd-me-license',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/api/show/license',
      apiPathSuffix: 'license',
      targetFileName: 'license.json',
      feedsTabs: ['System Summary'],
      description: 'All-inclusive snapshot, replication, and thin-provisioning feature license flags.',
    },
    {
      id: 'cmd-me-alerts',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/alerts',
      apiPathSuffix: 'alerts',
      targetFileName: 'alerts.json',
      feedsTabs: ['Performance, Replication & Alerts'],
      description: 'Active and historical array alerts (including Event 698 DDR notices per KB 000515892).',
    },
    {
      id: 'cmd-me-repl-sets',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/replication-sets',
      apiPathSuffix: 'replication-sets',
      targetFileName: 'replication_sets.json',
      feedsTabs: ['Performance, Replication & Alerts'],
      description: 'Asynchronous replication sets, primary/secondary pairs & sync state (empty [] if replication unused).',
    },
    {
      id: 'cmd-me-remote-sys',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/remote-systems',
      apiPathSuffix: 'remote-systems',
      targetFileName: 'remote_systems.json',
      feedsTabs: ['Performance, Replication & Alerts'],
      description: 'Peer remote PowerVault systems registered for async replication.',
    },
    {
      id: 'cmd-me-ctl-stats',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/controller-statistics',
      apiPathSuffix: 'controller-statistics',
      targetFileName: 'controller_stats.json',
      feedsTabs: ['Performance, Replication & Alerts'],
      description: 'Controller A & B CPU load %, aggregate IOPS & throughput bytes/sec.',
    },
    {
      id: 'cmd-me-pool-stats',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/pool-statistics',
      apiPathSuffix: 'pool-statistics',
      targetFileName: 'pool_stats.json',
      feedsTabs: ['Pools & Disk Groups', 'Performance, Replication & Alerts'],
      description: 'Per-pool cumulative IOPS, throughput bytes/sec & read/write counts.',
    },
    {
      id: 'cmd-me-vol-stats',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/volume-statistics',
      apiPathSuffix: 'volume-statistics',
      targetFileName: 'volume_stats.json',
      feedsTabs: ['Performance, Replication & Alerts'],
      description: 'Per-volume IOPS, bytes/sec & read/write cache hits.',
    },
    {
      id: 'cmd-me-port-stats',
      method: 'me_native_api',
      kind: 'data',
      minUseCase: 'pre_migration',
      httpMethod: 'GET',
      commandOrPath: '/api/show/host-port-statistics',
      apiPathSuffix: 'host-port-statistics',
      targetFileName: 'host_port_stats.json',
      feedsTabs: ['Target Ports (FC / iSCSI / SAS)', 'Performance, Replication & Alerts'],
      description: 'Per-host-port IOPS, bandwidth bytes/sec & average response time.',
    },

    // SSH CLI Commands (19 Core show* + Parity Statistics)
    { id: 'cmd-me-cli-sys', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show system', targetFileName: 'show_system.txt', cliOutputFileName: 'show_system.txt', feedsTabs: ['System Summary'], description: 'System identity, vendor, product-id, midplane serial & health.' },
    { id: 'cmd-me-cli-tag', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show service-tag-info', targetFileName: 'show_service_tag.txt', cliOutputFileName: 'show_service_tag.txt', feedsTabs: ['System Summary'], description: 'Enclosure Dell Service Tag.' },
    { id: 'cmd-me-cli-ver', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show versions', targetFileName: 'show_versions.txt', cliOutputFileName: 'show_versions.txt', feedsTabs: ['System Summary'], description: 'Controller A & B firmware bundle versions.' },
    { id: 'cmd-me-cli-ctl', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show controllers', targetFileName: 'show_controllers.txt', cliOutputFileName: 'show_controllers.txt', feedsTabs: ['System Summary'], description: 'Controller status, redundancy, cache MB & management IP.' },
    { id: 'cmd-me-cli-encl', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show enclosures', targetFileName: 'show_enclosures.txt', cliOutputFileName: 'show_enclosures.txt', feedsTabs: ['Disks & Hardware FRUs'], description: 'Enclosure model, serial & drive slot count.' },
    { id: 'cmd-me-cli-frus', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show frus', targetFileName: 'show_frus.txt', cliOutputFileName: 'show_frus.txt', feedsTabs: ['Disks & Hardware FRUs'], description: 'FRU inventory (controllers, PSUs, part numbers, serials).' },
    { id: 'cmd-me-cli-sensors', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show sensor-status', targetFileName: 'show_sensor_status.txt', cliOutputFileName: 'show_sensor_status.txt', feedsTabs: ['Disks & Hardware FRUs'], description: 'Temperature/voltage sensor & cooling fan readings.' },
    { id: 'cmd-me-cli-pools', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show pools', targetFileName: 'show_pools.txt', cliOutputFileName: 'show_pools.txt', feedsTabs: ['System Summary', 'Pools & Disk Groups'], description: 'Storage Pool A/B capacity, available space & overcommit flag.' },
    { id: 'cmd-me-cli-dgs', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show disk-groups', targetFileName: 'show_disk_groups.txt', cliOutputFileName: 'show_disk_groups.txt', feedsTabs: ['Pools & Disk Groups'], description: 'Disk groups (ADAPT/RAID6/RAID5/RAID10), drive/spare count & health.' },
    { id: 'cmd-me-cli-disks', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show disks', targetFileName: 'show_disks.txt', cliOutputFileName: 'show_disks.txt', feedsTabs: ['Disks & Hardware FRUs'], description: 'Physical drive bays, media type, interface, serial & SSD life remaining.' },
    { id: 'cmd-me-cli-vols', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show volumes', targetFileName: 'show_volumes.txt', cliOutputFileName: 'show_volumes.txt', feedsTabs: ['Volumes (Block)'], description: 'Block volumes with WWN, owner pool, provisioned vs allocated size & tier affinity.' },
    { id: 'cmd-me-cli-snaps', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show snapshots', targetFileName: 'show_snapshots.txt', cliOutputFileName: 'show_snapshots.txt', feedsTabs: ['Snapshots'], description: 'Snapshots, master volume name, timestamp, consumed space & retention.' },
    { id: 'cmd-me-cli-maps', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show maps', targetFileName: 'show_maps.txt', cliOutputFileName: 'show_maps.txt', feedsTabs: ['Volumes (Block)', 'Hosts, Initiators & LUN Maps'], description: 'Volume-to-initiator/host-group LUN mappings & exposed ports.' },
    { id: 'cmd-me-cli-inits', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show initiators', targetFileName: 'show_initiators.txt', cliOutputFileName: 'show_initiators.txt', feedsTabs: ['Hosts, Initiators & LUN Maps'], description: 'Host initiator WWPN/IQN/SAS IDs, nicknames & discovered/mapped state.' },
    { id: 'cmd-me-cli-hgs', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show host-groups', targetFileName: 'show_host_groups.txt', cliOutputFileName: 'show_host_groups.txt', feedsTabs: ['Hosts, Initiators & LUN Maps'], description: 'Host group clusters, member hosts & mapped volumes.' },
    { id: 'cmd-me-cli-ports', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show ports', targetFileName: 'show_ports.txt', cliOutputFileName: 'show_ports.txt', feedsTabs: ['Target Ports (FC / iSCSI / SAS)'], description: 'Front-end ports A0–B3 target WWPN/IQN, link status & speed.' },
    { id: 'cmd-me-cli-net', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'show network-parameters', targetFileName: 'show_network_parameters.txt', cliOutputFileName: 'show_network_parameters.txt', feedsTabs: ['System Summary'], description: 'Management IP parameters & NTP status.' },
    { id: 'cmd-me-cli-ntp', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'show ntp-status', targetFileName: 'show_ntp_status.txt', cliOutputFileName: 'show_ntp_status.txt', feedsTabs: ['System Summary'], description: 'NTP time sync state & server.' },
    { id: 'cmd-me-cli-lic', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show license', targetFileName: 'show_license.txt', cliOutputFileName: 'show_license.txt', feedsTabs: ['System Summary'], description: 'Feature license entitlements.' },
    { id: 'cmd-me-cli-alerts', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'show alerts', targetFileName: 'show_alerts.txt', cliOutputFileName: 'show_alerts.txt', feedsTabs: ['Performance, Replication & Alerts'], description: 'Active & Event 698 alert log.' },
    { id: 'cmd-me-cli-prov', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show provisioning', targetFileName: 'show_provisioning.txt', cliOutputFileName: 'show_provisioning.txt', feedsTabs: ['Volumes (Block)'], description: 'Volume/pool thin provisioning & replication summary.' },
    { id: 'cmd-me-cli-repl', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'show replication-sets', targetFileName: 'show_replication_sets.txt', cliOutputFileName: 'show_replication_sets.txt', feedsTabs: ['Performance, Replication & Alerts'], description: 'Replication sets & remote systems.' },
    { id: 'cmd-me-cli-stats', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'show controller-statistics; show volume-statistics', targetFileName: 'show_statistics.txt', cliOutputFileName: 'show_statistics.txt', feedsTabs: ['Performance, Replication & Alerts'], description: 'Controller & volume IOPS/throughput counters.' },

    // Web UI Manual Captures
    { id: 'cmd-me-ui-home', method: 'web_ui', kind: 'data', minUseCase: 'infra', commandOrPath: 'PowerVault Manager -> Home & Maintenance -> System Overview', targetFileName: 'ui_system_overview.png', feedsTabs: ['System Summary', 'Pools & Disk Groups', 'Volumes (Block)', 'Snapshots', 'Hosts, Initiators & LUN Maps', 'Target Ports (FC / iSCSI / SAS)', 'Disks & Hardware FRUs', 'Performance, Replication & Alerts'], description: 'Visual capture of system overview, pools, volumes, hosts, ports, hardware & support bundle.' },
  ],

  syntheticFiles: [
    { id: 'sf-me-sys', fileName: 'system.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/system', description: 'Array identity, model & health.', schemaHighlights: ['system[0].system-name', 'product-id', 'midplane-serial-number'], content: ME_SYNTH_SYSTEM },
    { id: 'sf-me-tag', fileName: 'service_tag.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/service-tag-info', description: 'Enclosure Dell Service Tag.', schemaHighlights: ['service-tag-info[0].service-tag'], content: ME_SYNTH_SERVICE_TAG },
    { id: 'sf-me-ver', fileName: 'versions.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/versions', description: 'Controller A/B firmware bundle version.', schemaHighlights: ['versions[].bundle-version'], content: ME_SYNTH_VERSIONS },
    { id: 'sf-me-ctl', fileName: 'controllers.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/controllers', description: 'Controllers A & B status, IPs & cache.', schemaHighlights: ['controllers[].controller-id', 'ip-address'], content: ME_SYNTH_CONTROLLERS },
    { id: 'sf-me-encl', fileName: 'enclosures.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/enclosures', description: 'Drive chassis & JBOD enclosures.', schemaHighlights: ['enclosures[].model', 'serial-number'], content: ME_SYNTH_ENCLOSURES },
    { id: 'sf-me-frus', fileName: 'frus.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/frus', description: 'Controller IOM & PSU FRUs.', schemaHighlights: ['frus[].part-number', 'fru-status'], content: ME_SYNTH_FRUS },
    { id: 'sf-me-sensors', fileName: 'sensor_status.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/sensor-status', description: 'Temperature & voltage sensors.', schemaHighlights: ['sensors[].value', 'status'], content: ME_SYNTH_SENSORS },
    { id: 'sf-me-fans', fileName: 'fans.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/fans', description: 'Fan RPM & health.', schemaHighlights: ['fans[].speed', 'health'], content: ME_SYNTH_FANS },
    { id: 'sf-me-pools', fileName: 'pools.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/pools', description: 'Virtual/Linear Pools A & B (512B blocks).', schemaHighlights: ['pools[].total-size-numeric', 'overcommit'], content: ME_SYNTH_POOLS },
    { id: 'sf-me-dgs', fileName: 'disk_groups.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/disk-groups', description: 'Disk groups (ADAPT / RAID-6) in 512B blocks.', schemaHighlights: ['disk-groups[].raidtype', 'diskcount'], content: ME_SYNTH_DISK_GROUPS },
    { id: 'sf-me-disks', fileName: 'disks.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/disks', description: 'Physical SAS/SSD drives & wear life %.', schemaHighlights: ['disks[].size-numeric', 'ssd-life-left'], content: ME_SYNTH_DISKS },
    { id: 'sf-me-vols', fileName: 'volumes.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/volumes', description: 'Block volumes (size-numeric in 512B blocks).', schemaHighlights: ['volumes[].volume-type', 'wwn', 'size-numeric'], content: ME_SYNTH_VOLUMES },
    { id: 'sf-me-snaps', fileName: 'snapshots.json', method: 'me_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/snapshots', description: 'Snapshots linked to master-volume-name.', schemaHighlights: ['snapshots[].master-volume-name', 'snap-data-numeric'], content: ME_SYNTH_SNAPSHOTS },
    { id: 'sf-me-maps', fileName: 'maps.json', method: 'me_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/maps', description: 'Volume LUN mappings to initiators & host groups.', schemaHighlights: ['volume-view[].volume', 'initiator-id', 'lun'], content: ME_SYNTH_MAPS },
    { id: 'sf-me-inits', fileName: 'initiators.json', method: 'me_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/initiators', description: 'FC WWPN & iSCSI IQN initiators.', schemaHighlights: ['initiator[].id', 'host-interface-type'], content: ME_SYNTH_INITIATORS },
    { id: 'sf-me-hgs', fileName: 'host_groups.json', method: 'me_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/host-groups', description: 'Host group clusters & mapped volumes.', schemaHighlights: ['host-groups[].host-group-name'], content: ME_SYNTH_HOST_GROUPS },
    { id: 'sf-me-ports', fileName: 'ports.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/ports', description: 'Front-end ports A0–B3 target IDs & speeds.', schemaHighlights: ['port[].target-id', 'actual-speed'], content: ME_SYNTH_PORTS },
    { id: 'sf-me-net', fileName: 'network_parameters.json', method: 'me_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/network-parameters', description: 'Controller A & B management network config.', schemaHighlights: ['network-parameters[].ip-address'], content: ME_SYNTH_NETWORK },
    { id: 'sf-me-ntp', fileName: 'ntp_status.json', method: 'me_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/ntp-status', description: 'NTP sync status & address.', schemaHighlights: ['ntp-status[0].ntp-state'], content: ME_SYNTH_NTP },
    { id: 'sf-me-lic', fileName: 'license.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /api/show/license', description: 'Feature license entitlements.', schemaHighlights: ['license[].feature'], content: ME_SYNTH_LICENSE },
    { id: 'sf-me-alerts', fileName: 'alerts.json', method: 'me_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/alerts', description: 'Array alerts & Event 698 records.', schemaHighlights: ['alerts[].alert-id', 'severity'], content: ME_SYNTH_ALERTS },
    { id: 'sf-me-repl', fileName: 'replication_sets.json', method: 'me_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/replication-sets', description: 'Async replication sets.', schemaHighlights: ['replication-set[].sync-status'], content: ME_SYNTH_REPL_SETS },
    { id: 'sf-me-rem', fileName: 'remote_systems.json', method: 'me_native_api', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET /api/show/remote-systems', description: 'Replication peer systems.', schemaHighlights: ['remote-systems[].address'], content: ME_SYNTH_REMOTE_SYS },
    { id: 'sf-me-cstats', fileName: 'controller_stats.json', method: 'me_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/controller-statistics', description: 'Controller CPU load & IOPS.', schemaHighlights: ['controller-statistics[].cpu-load', 'iops'], content: ME_SYNTH_CTL_STATS },
    { id: 'sf-me-pstats', fileName: 'pool_stats.json', method: 'me_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/pool-statistics', description: 'Pool IOPS & throughput.', schemaHighlights: ['pool-statistics[].bytes-per-second-numeric'], content: ME_SYNTH_POOL_STATS },
    { id: 'sf-me-vstats', fileName: 'volume_stats.json', method: 'me_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/volume-statistics', description: 'Per-volume IOPS & cache hits.', schemaHighlights: ['volume-statistics[].iops'], content: ME_SYNTH_VOL_STATS },
    { id: 'sf-me-hstats', fileName: 'host_port_stats.json', method: 'me_native_api', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET /api/show/host-port-statistics', description: 'Host port IOPS & avg response time.', schemaHighlights: ['host-port-statistics[].avg-rsp-time'], content: ME_SYNTH_PORT_STATS },
    { id: 'sf-me-cdate', fileName: 'collection-date.json', method: 'me_native_api', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'collector UTC timestamp', description: 'UTC collection timestamp written by collect_me5_api.py.', schemaHighlights: ['collected_at_utc'], content: ME_SYNTH_COLLECTION_DATE },

    // SSH CLI Sample Output
    {
      id: 'sf-me-cli-sys',
      fileName: 'show_system.txt',
      method: 'ssh_cli',
      minUseCase: 'infra',
      format: 'txt',
      sourceCommandOrPath: 'set cli-parameters pager off; show system',
      description: 'Read-only SSH show system text output.',
      schemaHighlights: ['System Name', 'Product ID', 'Midplane Serial'],
      content: `System Name: PV-ME5-01\nVendor Name: Dell\nProduct ID: PowerVault ME5024\nMidplane Serial Number: CN0ME50240001\nHealth: OK`,
    },
    {
      id: 'sf-me-cli-vols',
      fileName: 'show_volumes.txt',
      method: 'ssh_cli',
      minUseCase: 'infra',
      format: 'txt',
      sourceCommandOrPath: 'set cli-parameters pager off; show volumes',
      description: 'Read-only SSH show volumes text output (base 2 binary GiB/TiB).',
      schemaHighlights: ['Name', 'Size', 'Pool', 'WWN'],
      content: `Pool  Name         Total Size  Alloc Size  Type      WWN\n-----------------------------------------------------------------------------\nA     VOL-VMFS-01  4.0TiB      2.2TiB      base      600c0ff00062a1b2c3d4e50000000001\nA     VOL-SQL-01   2.0TiB      1.2TiB      standard  600c0ff00062a1b2c3d4e50000000002`,
    },
  ],

  reportTabs: [
    {
      reportName: 'System Summary',
      description: 'Array identity, Service Tag, firmware bundle version, Controller A/B redundancy, management IPs, NTP & overall pool capacity hub.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'System Name',
      previewRows: [
        {
          'System Name': 'PV-ME5-01',
          'Product Model': 'PowerVault ME5024',
          'Service Tag': 'ME50241',
          'Firmware Bundle': 'ME5.1.2.2.2',
          'Controllers (A/B)': '192.0.2.75 / 192.0.2.76 (Redundant)',
          'Pool Capacity vs Avail': '14.5 TiB / 5.8 TiB Free',
          'Overall Health': 'OK',
          'Pools & Disk Groups': '1 Pool / 1 DG ->',
          'Volumes (Block)': '2 Volumes ->',
          Snapshots: '1 Snapshot ->',
          'Hosts, Initiators & LUN Maps': '1 Host Group / 2 Maps ->',
          'Target Ports (FC / iSCSI / SAS)': '3 Active Ports ->',
          'Disks & Hardware FRUs': '24 Drives / FRUs ->',
          'Performance, Replication & Alerts': '28,050 IOPS / 1 Alert ->',
          'Vulnerabilities & EOL': 'EOSL Active ->',
        },
      ],
    },
    {
      reportName: 'Pools & Disk Groups',
      description: 'Storage Pools A & B and ADAPT/RAID-6/RAID-10 Disk Groups with 512-byte sector conversions & overcommit check.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Pool / Disk Group',
      previewRows: [
        {
          'Pool / Disk Group': 'Pool A / dg_ssd_01',
          'Storage Type': 'Virtual (Controller A)',
          'RAID Level': 'ADAPT (22+2 Spares)',
          'Total Size (GiB from 512B Blocks)': '14,884 GiB (31,214,174,208 blks)',
          'Available (GiB)': '5,954 GiB',
          'Overcommit Flag': 'Disabled',
          'Pool IOPS': 28050,
          Health: 'OK',
        },
      ],
    },
    {
      reportName: 'Volumes (Block)',
      description: 'Filtered on volume-type != "snapshot": base/standard block volumes, WWNs, 512-byte block sizes & LUN export mappings.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Volume Name',
      previewRows: [
        {
          'Volume Name': 'VOL-VMFS-01',
          WWN: '600c0ff00062a1b2c3d4e50000000001',
          'Owner Pool': 'Pool A',
          'Volume Type': 'base',
          'Provisioned (512B Blocks -> GiB)': '4,096 GiB (8,589,934,592 blks)',
          'Allocated (512B Blocks -> GiB)': '2,253 GiB',
          'Thin Usage %': '55.0%',
          'Mapped Host Group & LUN': 'HG-ESXI-PROD (LUN 0)',
        },
        {
          'Volume Name': 'VOL-SQL-01',
          WWN: '600c0ff00062a1b2c3d4e50000000002',
          'Owner Pool': 'Pool A',
          'Volume Type': 'standard',
          'Provisioned (512B Blocks -> GiB)': '2,048 GiB (4,294,967,296 blks)',
          'Allocated (512B Blocks -> GiB)': '1,229 GiB',
          'Thin Usage %': '60.0%',
          'Mapped Host Group & LUN': 'HG-ESXI-PROD (LUN 1)',
        },
      ],
    },
    {
      reportName: 'Snapshots',
      description: 'Volume point-in-time snapshots, master volume links, consumed snapshot data (512B blocks) & retention priority.',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Snapshot Name',
      previewRows: [
        {
          'Snapshot Name': 'SNAP-VMFS-01_Daily',
          'Master Volume': 'VOL-VMFS-01',
          'Created UTC': '2026-12-02 02:00:00',
          'Snap Data (512B -> GiB)': '128 GiB (268,435,456 blks)',
          'Retention Priority': 'high',
        },
      ],
    },
    {
      reportName: 'Hosts, Initiators & LUN Maps',
      description: 'Host Groups, FC WWPN / iSCSI IQN / SAS initiators, discovered vs mapped flags & active LUN masking entries.',
      minUseCase: 'pre_migration',
      isGeneralSheet: true,
      keyColumn: 'Initiator ID',
      previewRows: [
        {
          'Host Group': 'HG-ESXI-PROD',
          'Initiator Nickname': 'ESXI-01-HBA0',
          'Initiator ID': '21000024ff31d001',
          'Interface Type': 'FC (Discovered/Mapped)',
          'Mapped Volume': 'VOL-VMFS-01',
          'LUN ID': 0,
          'Access & Ports': 'read-write (A0,A1,B0,B1)',
        },
        {
          'Host Group': 'HG-ESXI-PROD',
          'Initiator Nickname': 'ESXI-01-ISCSI',
          'Initiator ID': 'iqn.1998-01.com.vmware:esxi-01',
          'Interface Type': 'iSCSI (Discovered/Mapped)',
          'Mapped Volume': 'VOL-SQL-01',
          'LUN ID': 1,
          'Access & Ports': 'read-write (A2,B2)',
        },
      ],
    },
    {
      reportName: 'Target Ports (FC / iSCSI / SAS)',
      description: 'Controller A0–A3 / B0–B3 front-end host ports, Target WWPN / IQN IDs, link speed & latency telemetry.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Port Label',
      previewRows: [
        {
          'Port Label': 'A0 (Controller A)',
          Protocol: 'FC',
          'Target WWPN / IQN': '207000c0ff620001',
          'Link Status': 'Up',
          'Speed (Actual / Config)': '32G / Auto',
          'Port IOPS & Avg Rsp': '8,420 IOPS (310 us)',
        },
        {
          'Port Label': 'A2 (Controller A)',
          Protocol: 'iSCSI',
          'Target WWPN / IQN': 'iqn.1988-11.com.dell:01.array.cn0me50240001',
          'Link Status': 'Up',
          'Speed (Actual / Config)': '25G / 25G',
          'Port IOPS & Avg Rsp': '—',
        },
      ],
    },
    {
      reportName: 'Disks & Hardware FRUs',
      description: 'Enclosures, physical SAS/SSD drive slots, SSD wear life %, FRU power supplies/IOMs & environmental sensors/fans.',
      minUseCase: 'infra',
      isGeneralSheet: false,
      keyColumn: 'Slot / FRU',
      previewRows: [
        {
          'Slot / FRU': 'Encl 0 · Bay 0.0',
          'Model / Part': 'SAMSUNG MZILT960HBHQ0D3',
          'Media & Interface': 'SSD · SAS',
          'Capacity / Role': '894 GiB (VIRTUAL POOL · dg_ssd_01)',
          'SSD Life Left / Sensor': '99% · OK (Temp 42 C · Fan 5420 RPM)',
        },
      ],
    },
    {
      reportName: 'Performance, Replication & Alerts',
      description: 'Controller CPU load & IOPS, Volume IOPS/throughput, Async Replication Sets, Remote Systems & active Alerts (incl. Event 698).',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Component / Entity',
      previewRows: [
        {
          'Component / Entity': 'Controller A / VOL-VMFS-01',
          'CPU Load %': '18%',
          'IOPS / Throughput': '14,250 IOPS · 560 MB/s (Vol: 16,400 IOPS)',
          'Replication Target': 'RS-SQL-DR -> PV-ME5-DR-02 (In Sync)',
          'Alert / Event': '#698 Informational (Resolved)',
        },
      ],
    },
    {
      reportName: 'Vulnerabilities & EOL',
      description: 'External Master Lifecycle DB joined on PowerVault Model + Service Tag + Firmware Bundle Version.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Product Model',
      previewRows: [
        {
          'Product Model': 'PowerVault ME5024 (ME50241)',
          'Running Firmware': 'ME5.1.2.2.2',
          'Hardware EOSL': 'Current Active Standard',
          'DSA CVE Advisories': 'Join External Dell Advisory DB',
        },
      ],
    },
  ],

  reportHeaders: [
    // Sheet 1: System Summary
    { id: 'me-s1-name', reportName: 'System Summary', mainColumnName: 'Identity', columnName: 'System Name', rawFieldPath: 'system[0].system-name', cliFieldPath: 'show system -> System Name', webUiFieldPath: 'Home -> Array Name', fileName: 'system.json', cliFileName: 'show_system.txt', metricUnitType: 'String', logicsIfAny: 'Synthetic hostname PV-ME5-01', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s1-model', reportName: 'System Summary', mainColumnName: 'Identity', columnName: 'Product Model', rawFieldPath: 'system[0].product-id', cliFieldPath: 'show system -> Product ID', webUiFieldPath: 'Home -> Model', fileName: 'system.json', cliFileName: 'show_system.txt', metricUnitType: 'String', logicsIfAny: 'Joins External Dell Lifecycle DB', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s1-tag', reportName: 'System Summary', mainColumnName: 'Identity', columnName: 'Service Tag', rawFieldPath: 'service-tag-info[0].service-tag', cliFieldPath: 'show service-tag-info -> Service Tag', webUiFieldPath: 'Maintenance -> Service Tag', fileName: 'service_tag.json', cliFileName: 'show_service_tag.txt', metricUnitType: 'String', logicsIfAny: 'Primary Dell Warranty Lookup Key', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s1-midplane', reportName: 'System Summary', mainColumnName: 'Identity', columnName: 'Midplane Serial', rawFieldPath: 'system[0].midplane-serial-number', cliFieldPath: 'show system -> Midplane Serial Number', webUiFieldPath: 'System -> Serial Number', fileName: 'system.json', cliFileName: 'show_system.txt', metricUnitType: 'String', logicsIfAny: 'Unique chassis hardware anchor', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s1-fw', reportName: 'System Summary', mainColumnName: 'Firmware', columnName: 'Firmware Bundle', rawFieldPath: 'versions[].bundle-version', cliFieldPath: 'show versions -> Bundle Version', webUiFieldPath: 'Maintenance -> Firmware Version', fileName: 'versions.json', cliFileName: 'show_versions.txt', metricUnitType: 'String', logicsIfAny: 'Verify both Controllers A & B match', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s1-ctl', reportName: 'System Summary', mainColumnName: 'Controllers', columnName: 'Controller A & B Status / Cache', rawFieldPath: 'controllers[].status / redundancy-status / cache-memory-size', cliFieldPath: 'show controllers -> Status / Cache', webUiFieldPath: 'Hardware -> Controllers', fileName: 'controllers.json', cliFileName: 'show_controllers.txt', metricUnitType: 'String', logicsIfAny: 'Dual controller active-active ULP check', clickable: 'Disks & Hardware FRUs', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s1-net', reportName: 'System Summary', mainColumnName: 'Management Network', columnName: 'Controller Mgmt IPs & NTP', rawFieldPath: 'network-parameters[].ip-address / ntp-status[0].ntp-state', cliFieldPath: 'show network-parameters + show ntp-status', webUiFieldPath: 'Settings -> Network / Time', fileName: 'network_parameters.json', cliFileName: 'show_network_parameters.txt', metricUnitType: 'String', logicsIfAny: 'Includes ntp_status.json sync validation', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'me-s1-ntp', reportName: 'System Summary', mainColumnName: 'Management Network', columnName: 'NTP Sync State', rawFieldPath: 'ntp-status[0].ntp-state', cliFieldPath: 'show ntp-status -> NTP State', webUiFieldPath: 'Settings -> Time', fileName: 'ntp_status.json', cliFileName: 'show_ntp_status.txt', metricUnitType: 'String', logicsIfAny: 'Time drift check prior to migration', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'me-s1-lic', reportName: 'System Summary', mainColumnName: 'Entitlement', columnName: 'Snapshot / Replication Licenses', rawFieldPath: 'license[].feature', cliFieldPath: 'show license -> Feature Status', webUiFieldPath: 'Settings -> Licensing', fileName: 'license.json', cliFileName: 'show_license.txt', metricUnitType: 'String', logicsIfAny: 'ME5 includes all-inclusive software license', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s1-cap', reportName: 'System Summary', mainColumnName: 'Capacity Summary', columnName: 'Total Pool Capacity vs Available', rawFieldPath: 'pools[].total-size-numeric / total-avail-numeric', cliFieldPath: 'show pools -> Total Size / Avail', webUiFieldPath: 'Home -> Capacity Gauge', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Multiply blocks * 512 / 1024^3 for GiB', clickable: 'Pools & Disk Groups', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s1-health', reportName: 'System Summary', mainColumnName: 'Status', columnName: 'Overall Array Health', rawFieldPath: 'system[0].health', cliFieldPath: 'show system -> Health', webUiFieldPath: 'Top Banner Health Icon', fileName: 'system.json', cliFileName: 'show_system.txt', metricUnitType: 'Enum', logicsIfAny: 'Drill into active alerts & sensors', clickable: 'Performance, Replication & Alerts', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 2: Pools & Disk Groups
    { id: 'me-s2-pool', reportName: 'Pools & Disk Groups', mainColumnName: 'Pool Identity', columnName: 'Storage Pool Name (A/B)', rawFieldPath: 'pools[].name / pool-alias', cliFieldPath: 'show pools -> Name', webUiFieldPath: 'Storage -> Pools -> Name', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: 'String', logicsIfAny: 'Each pool owns controller A or B affinity', clickable: 'System Summary', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s2-type', reportName: 'Pools & Disk Groups', mainColumnName: 'Pool Identity', columnName: 'Storage Type (Virtual / Linear)', rawFieldPath: 'pools[].storage-type', cliFieldPath: 'show pools -> Type', webUiFieldPath: 'Storage -> Pools -> Type', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: 'Enum', logicsIfAny: 'Virtual required for ADAPT & Thin Volumes', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s2-tot', reportName: 'Pools & Disk Groups', mainColumnName: 'Pool Capacity (512B)', columnName: 'Total Pool Size (512B Blocks)', rawFieldPath: 'pools[].total-size-numeric', cliFieldPath: 'show pools -> Total Size', webUiFieldPath: 'Storage -> Pools -> Total', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: '512B Blocks', logicsIfAny: 'GiB = (total-size-numeric * 512) / 1024^3', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s2-avail', reportName: 'Pools & Disk Groups', mainColumnName: 'Pool Capacity (512B)', columnName: 'Available Pool Space (512B Blocks)', rawFieldPath: 'pools[].total-avail-numeric', cliFieldPath: 'show pools -> Avail', webUiFieldPath: 'Storage -> Pools -> Available', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Note virtual pool fix in ME5.1.2.1.1+', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s2-over', reportName: 'Pools & Disk Groups', mainColumnName: 'Thin Policy', columnName: 'Overcommit Flag', rawFieldPath: 'pools[].overcommit', cliFieldPath: 'show pools -> Overcommit', webUiFieldPath: 'Storage -> Pools -> Overcommit', fileName: 'pools.json', cliFileName: 'show_pools.txt', metricUnitType: 'Enum', logicsIfAny: 'Tracks thin pool oversubscription', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s2-dg', reportName: 'Pools & Disk Groups', mainColumnName: 'Disk Group', columnName: 'Disk Group Name & RAID Type', rawFieldPath: 'disk-groups[].name / raidtype', cliFieldPath: 'show disk-groups -> Name / RAID', webUiFieldPath: 'Storage -> Disk Groups', fileName: 'disk_groups.json', cliFileName: 'show_disk_groups.txt', metricUnitType: 'String', logicsIfAny: 'ADAPT, RAID6, RAID5, RAID10', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s2-cnt', reportName: 'Pools & Disk Groups', mainColumnName: 'Disk Group', columnName: 'Disk Count & Spare Count', rawFieldPath: 'disk-groups[].diskcount / sparecount', cliFieldPath: 'show disk-groups -> Disks / Spares', webUiFieldPath: 'Storage -> Disk Groups -> Disks', fileName: 'disk_groups.json', cliFileName: 'show_disk_groups.txt', metricUnitType: 'Count', logicsIfAny: 'Validate ADAPT distributed spare overhead', clickable: 'Disks & Hardware FRUs', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s2-pstats', reportName: 'Pools & Disk Groups', mainColumnName: 'Pool Telemetry', columnName: 'Pool Aggregate IOPS', rawFieldPath: 'pool-statistics[].iops', cliFieldPath: 'show controller-statistics -> Pool IOPS', webUiFieldPath: 'Monitoring -> Performance -> Pool', fileName: 'pool_stats.json', cliFileName: 'show_statistics.txt', metricUnitType: 'IOPS', logicsIfAny: 'Cumulative pool workload rate', clickable: 'Performance, Replication & Alerts', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 3: Volumes (Block)
    { id: 'me-s3-name', reportName: 'Volumes (Block)', mainColumnName: 'Volume Identity', columnName: 'Volume Name', rawFieldPath: 'volumes[?volume-type!=\'snapshot\'].volume-name', cliFieldPath: 'show volumes -> Name', webUiFieldPath: 'Storage -> Volumes -> Name', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: 'String', logicsIfAny: 'Exclude snapshots (volume-type != snapshot)', clickable: 'Hosts, Initiators & LUN Maps', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s3-wwn', reportName: 'Volumes (Block)', mainColumnName: 'Volume Identity', columnName: 'Volume SCSI WWN', rawFieldPath: 'volumes[].wwn', cliFieldPath: 'show volumes -> WWN', webUiFieldPath: 'Storage -> Volumes -> WWN', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: 'String', logicsIfAny: 'Matches VMware NAA (naa.<wwn>)', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s3-pool', reportName: 'Volumes (Block)', mainColumnName: 'Volume Placement', columnName: 'Owner Pool (A / B)', rawFieldPath: 'volumes[].storage-pool-name', cliFieldPath: 'show volumes -> Pool', webUiFieldPath: 'Storage -> Volumes -> Pool', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: 'String', logicsIfAny: 'Joins to pools.json.name', clickable: 'Pools & Disk Groups', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s3-prov', reportName: 'Volumes (Block)', mainColumnName: 'Capacity (512B)', columnName: 'Provisioned Size (512B Blocks)', rawFieldPath: 'volumes[].size-numeric', cliFieldPath: 'show volumes -> Total Size / show provisioning', webUiFieldPath: 'Storage -> Volumes -> Size', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: '512B Blocks', logicsIfAny: 'GiB = (size-numeric * 512) / 1024^3', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s3-alloc', reportName: 'Volumes (Block)', mainColumnName: 'Capacity (512B)', columnName: 'Allocated Size (512B Blocks)', rawFieldPath: 'volumes[].allocated-size-numeric', cliFieldPath: 'show volumes -> Alloc Size', webUiFieldPath: 'Storage -> Volumes -> Allocated', fileName: 'volumes.json', cliFileName: 'show_volumes.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Actual virtual pool pages consumed', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s3-tier', reportName: 'Volumes (Block)', mainColumnName: 'Tier & Health', columnName: 'Tier Affinity & Health', rawFieldPath: 'volumes[].tier-affinity / health', cliFieldPath: 'show provisioning -> Tier Affinity', webUiFieldPath: 'Storage -> Volumes -> Tier Affinity', fileName: 'volumes.json', cliFileName: 'show_provisioning.txt', metricUnitType: 'String', logicsIfAny: 'Performance / No Affinity / Archive', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s3-map', reportName: 'Volumes (Block)', mainColumnName: 'SAN Mapping', columnName: 'Mapped Host Group & LUN ID', rawFieldPath: 'volume-view[].host-group / lun', cliFieldPath: 'show maps -> Host / LUN', webUiFieldPath: 'Storage -> Volumes -> Mappings', fileName: 'maps.json', cliFileName: 'show_maps.txt', metricUnitType: 'String', logicsIfAny: 'Joined on volume == volumes.volume-name', clickable: 'Hosts, Initiators & LUN Maps', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 4: Snapshots
    { id: 'me-s4-name', reportName: 'Snapshots', mainColumnName: 'Snapshot Identity', columnName: 'Snapshot Name', rawFieldPath: 'snapshots[].name', cliFieldPath: 'show snapshots -> Name', webUiFieldPath: 'Storage -> Snapshots -> Name', fileName: 'snapshots.json', cliFileName: 'show_snapshots.txt', metricUnitType: 'String', logicsIfAny: 'Snapshot object name', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s4-master', reportName: 'Snapshots', mainColumnName: 'Snapshot Identity', columnName: 'Master Volume Name', rawFieldPath: 'snapshots[].master-volume-name', cliFieldPath: 'show snapshots -> Master Volume', webUiFieldPath: 'Storage -> Snapshots -> Base Volume', fileName: 'snapshots.json', cliFileName: 'show_snapshots.txt', metricUnitType: 'String', logicsIfAny: 'Joins back to Volumes (Block)', clickable: 'Volumes (Block)', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s4-size', reportName: 'Snapshots', mainColumnName: 'Delta Size (512B)', columnName: 'Snapshot Consumed Space (512B Blocks)', rawFieldPath: 'snapshots[].snap-data-numeric', cliFieldPath: 'show snapshots -> Snap Data', webUiFieldPath: 'Storage -> Snapshots -> Snap Data', fileName: 'snapshots.json', cliFileName: 'show_snapshots.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Unique snapshot delta = (blocks * 512) / 1024^3', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s4-time', reportName: 'Snapshots', mainColumnName: 'Schedule & Retention', columnName: 'Creation Timestamp & Retention Priority', rawFieldPath: 'snapshots[].creation-date-time / retention-priority', cliFieldPath: 'show snapshots -> Creation / Retention', webUiFieldPath: 'Storage -> Snapshots -> Created', fileName: 'snapshots.json', cliFileName: 'show_snapshots.txt', metricUnitType: 'Date', logicsIfAny: 'Identify stale snapshots before cutover', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 5: Hosts, Initiators & LUN Maps
    { id: 'me-s5-hg', reportName: 'Hosts, Initiators & LUN Maps', mainColumnName: 'Host Group', columnName: 'Host Group Name', rawFieldPath: 'host-groups[].host-group-name', cliFieldPath: 'show host-groups -> Name', webUiFieldPath: 'Hosts -> Host Groups', fileName: 'host_groups.json', cliFileName: 'show_host_groups.txt', metricUnitType: 'String', logicsIfAny: 'Clustered host group container', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s5-init', reportName: 'Hosts, Initiators & LUN Maps', mainColumnName: 'Initiator', columnName: 'Initiator ID (WWPN / IQN / SAS)', rawFieldPath: 'initiator[].id / nickname', cliFieldPath: 'show initiators -> ID / Nickname', webUiFieldPath: 'Hosts -> Initiators', fileName: 'initiators.json', cliFileName: 'show_initiators.txt', metricUnitType: 'String', logicsIfAny: 'Matches FC switch FLOGI / ESXi HBA', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s5-iface', reportName: 'Hosts, Initiators & LUN Maps', mainColumnName: 'Initiator', columnName: 'Interface Type & Discovered/Mapped', rawFieldPath: 'initiator[].host-interface-type / discovered / mapped', cliFieldPath: 'show initiators -> Type / Discovered / Mapped', webUiFieldPath: 'Hosts -> Discovered', fileName: 'initiators.json', cliFileName: 'show_initiators.txt', metricUnitType: 'String', logicsIfAny: 'FC / iSCSI / SAS fabric login check', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s5-map', reportName: 'Hosts, Initiators & LUN Maps', mainColumnName: 'LUN Mapping', columnName: 'Mapped Volume, LUN ID & Ports', rawFieldPath: 'volume-view[].volume / lun / access / ports', cliFieldPath: 'show maps -> Volume / LUN / Access / Ports', webUiFieldPath: 'Hosts -> Mappings', fileName: 'maps.json', cliFileName: 'show_maps.txt', metricUnitType: 'String', logicsIfAny: 'Exact SCSI LUN presentation per port', clickable: 'Volumes (Block)', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 6: Target Ports (FC / iSCSI / SAS)
    { id: 'me-s6-port', reportName: 'Target Ports (FC / iSCSI / SAS)', mainColumnName: 'Port Identity', columnName: 'Port Label & Controller', rawFieldPath: 'port[].port / controller', cliFieldPath: 'show ports -> Port / Ctrl', webUiFieldPath: 'System -> Front-End Ports', fileName: 'ports.json', cliFileName: 'show_ports.txt', metricUnitType: 'String', logicsIfAny: 'Ports A0–A3 & B0–B3', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s6-tid', reportName: 'Target Ports (FC / iSCSI / SAS)', mainColumnName: 'Port Identity', columnName: 'Protocol & Target WWPN / IQN', rawFieldPath: 'port[].port-type / target-id', cliFieldPath: 'show ports -> Type / Target ID', webUiFieldPath: 'System -> Target ID', fileName: 'ports.json', cliFileName: 'show_ports.txt', metricUnitType: 'String', logicsIfAny: 'FC target WWN or iSCSI IQN', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s6-spd', reportName: 'Target Ports (FC / iSCSI / SAS)', mainColumnName: 'Link & Speed', columnName: 'Link Status & Negotiated Speed', rawFieldPath: 'port[].status / actual-speed / configured-speed', cliFieldPath: 'show ports -> Status / Actual Speed', webUiFieldPath: 'System -> Link Speed', fileName: 'ports.json', cliFileName: 'show_ports.txt', metricUnitType: 'String', logicsIfAny: 'Detects speed mismatches (e.g. 16G on 32G SFP)', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s6-pstat', reportName: 'Target Ports (FC / iSCSI / SAS)', mainColumnName: 'Port Telemetry', columnName: 'Host Port IOPS & Avg Rsp Time', rawFieldPath: 'host-port-statistics[].iops / avg-rsp-time', cliFieldPath: 'show controller-statistics -> Host Port IOPS', webUiFieldPath: 'Monitoring -> Ports', fileName: 'host_port_stats.json', cliFileName: 'show_statistics.txt', metricUnitType: 'Microseconds', logicsIfAny: 'Identify saturated FC/iSCSI target ports', clickable: 'Performance, Replication & Alerts', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 7: Disks & Hardware FRUs
    { id: 'me-s7-encl', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Chassis & Bays', columnName: 'Enclosure ID, Model & Disk Count', rawFieldPath: 'enclosures[].enclosure-id / model / number-of-disks', cliFieldPath: 'show enclosures -> ID / Model / Disks', webUiFieldPath: 'Hardware -> Enclosures', fileName: 'enclosures.json', cliFileName: 'show_enclosures.txt', metricUnitType: 'String', logicsIfAny: 'Base chassis (0) + expansion JBODs', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s7-disk', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Physical Drives', columnName: 'Drive Location, Vendor/Model, Architecture & Size', rawFieldPath: 'disks[].location / model / architecture / interface / size-numeric', cliFieldPath: 'show disks -> Location / Model / Size / Interface', webUiFieldPath: 'Hardware -> Disks', fileName: 'disks.json', cliFileName: 'show_disks.txt', metricUnitType: '512B Blocks', logicsIfAny: 'Raw sector count: (size-numeric * 512) / 1024^3 GiB', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s7-wear', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Physical Drives', columnName: 'Drive Usage & SSD Life Remaining %', rawFieldPath: 'disks[].usage / ssd-life-left / health', cliFieldPath: 'show disks -> Usage / SSD Life Left', webUiFieldPath: 'Hardware -> Disk Health', fileName: 'disks.json', cliFileName: 'show_disks.txt', metricUnitType: 'Percent', logicsIfAny: 'Detects worn SSDs & global spares before migration', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s7-fru', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Hardware FRUs', columnName: 'FRU Part Numbers, PSUs, Sensors & Fan RPM', rawFieldPath: 'frus[].part-number / fru-status + sensors + fans', cliFieldPath: 'show frus + show sensor-status', webUiFieldPath: 'Hardware -> FRUs & Sensors', fileName: 'frus.json', cliFileName: 'show_frus.txt', metricUnitType: 'String', logicsIfAny: 'Combines frus.json, sensor_status.json & fans.json', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s7-sens', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Environmental', columnName: 'Thermal & Voltage Sensors', rawFieldPath: 'sensors[].sensor-name / value / status', cliFieldPath: 'show sensor-status -> Temp / Voltage', webUiFieldPath: 'Hardware -> Sensors', fileName: 'sensor_status.json', cliFileName: 'show_sensor_status.txt', metricUnitType: 'String', logicsIfAny: 'Thermal/voltage health verification', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'me-s7-fan', reportName: 'Disks & Hardware FRUs', mainColumnName: 'Environmental', columnName: 'Cooling Fan RPMs & State', rawFieldPath: 'fans[].name / speed / health', cliFieldPath: 'show sensor-status -> Fans RPM', webUiFieldPath: 'Hardware -> Cooling Fans', fileName: 'fans.json', cliFileName: 'show_sensor_status.txt', metricUnitType: 'RPM', logicsIfAny: 'Verifies redundant airflow RPM', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 8: Performance, Replication & Alerts
    { id: 'me-s8-ctlperf', reportName: 'Performance, Replication & Alerts', mainColumnName: 'Controller Perf', columnName: 'Controller CPU Load % & Total IOPS', rawFieldPath: 'controller-statistics[].cpu-load / iops / bytes-per-second-numeric', cliFieldPath: 'show controller-statistics -> CPU / IOPS', webUiFieldPath: 'Monitoring -> Performance', fileName: 'controller_stats.json', cliFileName: 'show_statistics.txt', metricUnitType: 'IOPS', logicsIfAny: 'Controller saturation & cache sizing input', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s8-volperf', reportName: 'Performance, Replication & Alerts', mainColumnName: 'Volume Perf', columnName: 'Per-Volume IOPS & Bytes/s Throughput', rawFieldPath: 'volume-statistics[].iops / bytes-per-second-numeric', cliFieldPath: 'show volume-statistics -> IOPS / Bps', webUiFieldPath: 'Monitoring -> Volume Perf', fileName: 'volume_stats.json', cliFileName: 'show_statistics.txt', metricUnitType: 'Bytes/s', logicsIfAny: 'Workload IOPS/MBps right-sizing', clickable: 'Volumes (Block)', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'me-s8-repl', reportName: 'Performance, Replication & Alerts', mainColumnName: 'Replication DR', columnName: 'Replication Sets & Remote Peer Systems', rawFieldPath: 'replication-set[].sync-status / remote-systems[].address', cliFieldPath: 'show replication-sets -> Sync Status', webUiFieldPath: 'Storage -> Replication', fileName: 'replication_sets.json', cliFileName: 'show_replication_sets.txt', metricUnitType: 'String', logicsIfAny: 'Empty [] when async replication is unused', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'me-s8-rem', reportName: 'Performance, Replication & Alerts', mainColumnName: 'Replication DR', columnName: 'Peer Remote Systems', rawFieldPath: 'remote-systems[].name / address / status', cliFieldPath: 'show replication-sets -> Remote System', webUiFieldPath: 'Storage -> Remote Systems', fileName: 'remote_systems.json', cliFileName: 'show_replication_sets.txt', metricUnitType: 'String', logicsIfAny: 'Peer DR target FQDN/IP & transport', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'me-s8-alerts', reportName: 'Performance, Replication & Alerts', mainColumnName: 'Health Alerts', columnName: 'Active Alerts & Event 698 Notices', rawFieldPath: 'alerts[].alert-id / severity / description', cliFieldPath: 'show alerts -> ID / Severity / Description', webUiFieldPath: 'Maintenance -> Notifications', fileName: 'alerts.json', cliFileName: 'show_alerts.txt', metricUnitType: 'String', logicsIfAny: 'Note Event 698 informational DDR log (KB 000515892)', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },

    // Sheet 9: Vulnerabilities & EOL
    { id: 'me-s9-eosl', reportName: 'Vulnerabilities & EOL', mainColumnName: 'External Lifecycle DB', columnName: 'Hardware EOSL & Firmware Support Dates', rawFieldPath: 'External DB -> join(product-id + service-tag + bundle-version)', cliFieldPath: 'External DB -> join(Product ID + Service Tag)', webUiFieldPath: 'External DB -> Dell Support Lookup', fileName: 'external_master_lifecycle_db', metricUnitType: 'Date', logicsIfAny: 'Enriched externally via Dell Product Model & Service Tag', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'Product Model + Service Tag + Firmware Bundle' },
    { id: 'me-s9-cves', reportName: 'Vulnerabilities & EOL', mainColumnName: 'External Security Advisories', columnName: 'Dell Security Advisory (DSA) CVEs', rawFieldPath: 'External DB -> Dell DSA CVE Feed', cliFieldPath: 'External DB -> Dell DSA CVE Feed', webUiFieldPath: 'External DB -> Dell Security Advisories', fileName: 'external_master_lifecycle_db', metricUnitType: 'Count', logicsIfAny: 'Matched against Firmware Bundle Version (never stored on array)', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'Firmware Bundle' },
  ],

  traps: [
    {
      id: 'trap-me-512b',
      number: 1,
      title: '*-numeric Capacities Are in 512-Byte Blocks (NOT Bytes!)',
      severity: 'critical',
      detail: 'Fields like size-numeric, allocated-size-numeric, and total-size-numeric return 512-byte sector counts — multiply by 512 before dividing by 1024^3 for GiB. Treating them as raw bytes under-reports storage by 512x.',
      affectedFiles: ['pools.json', 'disk_groups.json', 'disks.json', 'volumes.json', 'snapshots.json'],
      affectedTabs: ['System Summary', 'Pools & Disk Groups', 'Volumes (Block)', 'Snapshots', 'Disks & Hardware FRUs'],
    },
    {
      id: 'trap-me-xml-default',
      number: 2,
      title: 'XML Is Returned by Default Unless datatype: json Is Sent',
      severity: 'critical',
      detail: 'Omitting Accept: application/json and datatype: json causes the PowerVault Native API to return XML even on /api/login/..., failing JSON parsers immediately.',
      affectedFiles: ['login_session.json', 'system.json'],
      affectedTabs: ['System Summary'],
    },
    {
      id: 'trap-me-exit-pacing',
      number: 3,
      title: 'Mandatory GET /api/exit + Request Pacing (~0.3s) (Dell KB 000523477)',
      severity: 'critical',
      detail: 'Opening a new session per endpoint, skipping /api/exit, or firing concurrent bursts can stall ME5 management controllers. Reuse one sessionKey, sleep ~0.3s between GETs, and always run GET /api/exit in finally:.',
      affectedFiles: ['exit_session.json', 'system.json', 'volumes.json'],
      affectedTabs: ['System Summary', 'Volumes (Block)'],
    },
    {
      id: 'trap-me-sha256-ldap',
      number: 4,
      title: 'Local SHA256 ("user_pass") Fails for LDAP Accounts',
      severity: 'warning',
      detail: 'Local accounts hash "<username>_<password>" with SHA256 on GET /api/login/<hash>, while AD/LDAP users must pass HTTPS Basic Auth to GET /api/login (--ldap flag in collect_me5_api.py).',
      affectedFiles: ['login_session.json'],
      affectedTabs: ['System Summary'],
    },
    {
      id: 'trap-me-pool-layers',
      number: 5,
      title: 'Dual-Controller Pool A / B Ownership & 3-Layer Storage Separation',
      severity: 'warning',
      detail: 'Physical Disks -> Disk Groups (ADAPT/RAID) -> Pools (A/B) -> Volumes sit inside each other; never sum across layers. Also note each Virtual Pool belongs to Controller A or Controller B.',
      affectedFiles: ['pools.json', 'disk_groups.json', 'disks.json', 'volumes.json'],
      affectedTabs: ['Pools & Disk Groups', 'Volumes (Block)', 'Disks & Hardware FRUs'],
    },
    {
      id: 'trap-me-help-meta',
      number: 6,
      title: 'Zero-Dependency Runtime Schema Discovery (/api/help & /api/meta)',
      severity: 'info',
      detail: 'Dell does not publish a static OpenAPI/Swagger JSON file for ME5 Native API. Inspect exact live schemas directly on any controller via GET /api/help and GET /api/meta.',
      affectedFiles: ['system.json'],
      affectedTabs: ['System Summary'],
    },
  ],

  objectModelNodes: [
    { id: 'me-sys', reportName: 'System Summary', label: 'System Summary', sourceFile: 'system.json', isHub: true, primaryKey: 'Midplane Serial / Service Tag', minUseCase: 'infra', defaultX: 430, defaultY: 40 },
    { id: 'me-pools', reportName: 'Pools & Disk Groups', label: 'Pools & Disk Groups', sourceFile: 'pools.json + disk_groups.json', primaryKey: 'Pool (A/B) / Disk Group', minUseCase: 'infra', defaultX: 110, defaultY: 205 },
    { id: 'me-vols', reportName: 'Volumes (Block)', label: 'Volumes (Block)', sourceFile: 'volumes.json', primaryKey: 'WWN / Volume Name', minUseCase: 'infra', defaultX: 430, defaultY: 215 },
    { id: 'me-snaps', reportName: 'Snapshots', label: 'Snapshots', sourceFile: 'snapshots.json', primaryKey: 'master-volume-name', minUseCase: 'pre_migration', defaultX: 760, defaultY: 205 },
    { id: 'me-hosts', reportName: 'Hosts, Initiators & LUN Maps', label: 'Hosts & LUN Maps', sourceFile: 'maps.json + initiators.json', isBridge: true, primaryKey: 'Initiator ID / LUN', minUseCase: 'pre_migration', defaultX: 430, defaultY: 390 },
    { id: 'me-ports', reportName: 'Target Ports (FC / iSCSI / SAS)', label: 'Target Ports (A0..B3)', sourceFile: 'ports.json', primaryKey: 'Target WWPN / IQN', minUseCase: 'infra', defaultX: 760, defaultY: 390 },
    { id: 'me-hw', reportName: 'Disks & Hardware FRUs', label: 'Disks & Hardware FRUs', sourceFile: 'disks.json + frus.json', primaryKey: 'Encl / Bay Location', minUseCase: 'infra', defaultX: 110, defaultY: 390 },
    { id: 'me-perf', reportName: 'Performance, Replication & Alerts', label: 'Perf, Repl & Alerts', sourceFile: 'controller_stats.json', primaryKey: 'Controller / Alert ID', minUseCase: 'pre_migration', defaultX: 760, defaultY: 40 },
    { id: 'me-eol', reportName: 'Vulnerabilities & EOL', label: 'Vulnerabilities & EOL', sourceFile: 'external_master_lifecycle_db', isExternal: true, primaryKey: 'Model + Service Tag', minUseCase: 'infra', defaultX: 110, defaultY: 40 },
  ],

  objectModelEdges: [
    { id: 'me-e1', source: 'me-sys', target: 'me-pools', joinKey: 'pool / owner-controller', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'me-e2', source: 'me-sys', target: 'me-vols', joinKey: 'midplane-serial', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'me-e3', source: 'me-sys', target: 'me-ports', joinKey: 'controller (A/B)', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'me-e4', source: 'me-sys', target: 'me-hw', joinKey: 'enclosure-id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'me-e5', source: 'me-sys', target: 'me-perf', joinKey: 'controller-id / alert-id', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'me-e6', source: 'me-sys', target: 'me-eol', joinKey: 'Product Model + Service Tag + FW', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
    { id: 'me-e7', source: 'me-hw', target: 'me-pools', joinKey: 'disk-group -> pool', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'me-e8', source: 'me-pools', target: 'me-vols', joinKey: 'storage-pool-name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'me-e9', source: 'me-vols', target: 'me-snaps', joinKey: 'master-volume-name', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'me-e10', source: 'me-vols', target: 'me-hosts', joinKey: 'maps.volume + lun', cardinality: 'M:N', minUseCase: 'pre_migration' },
    { id: 'me-e11', source: 'me-hosts', target: 'me-ports', joinKey: 'maps.ports -> port', cardinality: 'M:N', minUseCase: 'pre_migration' },
  ],
};

export default dellPowerVaultMeBlueprint;
