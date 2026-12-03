import type { DeviceBlueprint } from '../../types/blueprint';

const IBM_SYNTH_SYSTEM = JSON.stringify(
  {
    id: '0000020420406801',
    name: 'IBM-FS5300-01',
    code_level: '9.1.0.8 (build 181.26.2610150000000)',
    product_name: 'IBM FlashSystem 5300',
    console_IP: '192.0.2.85:443',
    time_zone: 'UTC',
    total_mdisk_capacity: '35184372088832',
    space_in_mdisk_grps: '35184372088832',
    total_used_capacity: '13194139533312',
    total_vdisk_capacity: '6597069766656',
    total_free_space: '21990232555520',
    compression_active: 'yes',
    dedupe_ratio: '2.10',
    total_reduction_ratio: '3.05',
  },
  null,
  2,
);

const IBM_SYNTH_NODES = JSON.stringify(
  [
    {
      id: '1',
      name: 'node1',
      status: 'online',
      IO_group_name: 'io_grp0',
      hardware: '4C4',
      product_mtm: '2072-4C4',
      serial_number: '7826N01',
      WWNN: '5005076810100001',
      config_node: 'yes',
      code_level: '9.1.0.8',
    },
    {
      id: '2',
      name: 'node2',
      status: 'online',
      IO_group_name: 'io_grp0',
      hardware: '4C4',
      product_mtm: '2072-4C4',
      serial_number: '7826N02',
      WWNN: '5005076810100002',
      config_node: 'no',
      code_level: '9.1.0.8',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_ENCLOSURES = JSON.stringify(
  [
    {
      id: '1',
      status: 'online',
      type: 'control',
      managed: 'yes',
      IO_group_id: '0',
      product_MTM: '2072-4C4',
      serial_number: '7826001',
      total_canisters: '2',
      online_canisters: '2',
      total_PSUs: '2',
      online_PSUs: '2',
      drive_slots: '12',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_CANISTERS = JSON.stringify(
  [
    {
      enclosure_id: '1',
      canister_id: '1',
      status: 'online',
      type: 'control',
      node_name: 'node1',
      firmware_level: '9.1.0.8',
    },
    {
      enclosure_id: '1',
      canister_id: '2',
      status: 'online',
      type: 'control',
      node_name: 'node2',
      firmware_level: '9.1.0.8',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_PSUS = JSON.stringify(
  [
    { enclosure_id: '1', PSU_id: '1', status: 'online', input_power: 'AC 240V' },
    { enclosure_id: '1', PSU_id: '2', status: 'online', input_power: 'AC 240V' },
  ],
  null,
  2,
);

const IBM_SYNTH_DRIVES = JSON.stringify(
  [
    {
      id: '0',
      status: 'online',
      use: 'member',
      tech_type: 'tier0_flash',
      capacity: '4800000000000',
      mdisk_id: '0',
      mdisk_name: 'mdisk0',
      enclosure_id: '1',
      slot_id: '1',
      vendor_id: 'IBM',
      product_id: 'FlashCore Module 4',
      firmware_level: '3120',
      serial_number: 'FCM260001',
    },
    {
      id: '1',
      status: 'online',
      use: 'spare',
      tech_type: 'tier0_flash',
      capacity: '4800000000000',
      mdisk_id: '',
      mdisk_name: '',
      enclosure_id: '1',
      slot_id: '2',
      vendor_id: 'IBM',
      product_id: 'FlashCore Module 4',
      firmware_level: '3120',
      serial_number: 'FCM260002',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_ARRAYS = JSON.stringify(
  [
    {
      mdisk_id: '0',
      mdisk_name: 'mdisk0',
      status: 'online',
      mdisk_grp_name: 'Pool_FCM_NVMe_01',
      capacity: '35184372088832',
      raid_status: 'online',
      raid_level: 'draid6',
      strip_size: '256',
      drive_count: '10',
      distributed: 'yes',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_MDISKS = JSON.stringify(
  [
    {
      id: '0',
      name: 'mdisk0',
      status: 'online',
      mode: 'array',
      mdisk_grp_id: '0',
      mdisk_grp_name: 'Pool_FCM_NVMe_01',
      capacity: '35184372088832',
      ctrl_name: '',
      tier: 'tier0_flash',
      encrypt: 'yes',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_POOLS = JSON.stringify(
  [
    {
      id: '0',
      name: 'Pool_FCM_NVMe_01',
      status: 'online',
      mdisk_count: '1',
      vdisk_count: '2',
      capacity: '35184372088832',
      free_capacity: '21990232555520',
      virtual_capacity: '6597069766656',
      used_capacity: '13194139533312',
      real_capacity: '13194139533312',
      overallocation: '18',
      warning: '80',
      parent_mdisk_grp_id: '',
      compression_active: 'yes',
      data_reduction: 'yes',
      deduplication_capacity_saving: '6250000000000',
      encryption: 'yes',
    },
    {
      id: '1',
      name: 'Pool_Child_SQL',
      status: 'online',
      mdisk_count: '0',
      vdisk_count: '1',
      capacity: '4398046511104',
      free_capacity: '2199023255552',
      virtual_capacity: '2199023255552',
      used_capacity: '2199023255552',
      real_capacity: '2199023255552',
      overallocation: '50',
      warning: '80',
      parent_mdisk_grp_id: '0',
      compression_active: 'yes',
      data_reduction: 'yes',
      deduplication_capacity_saving: '1099511627776',
      encryption: 'yes',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_VOLUMES = JSON.stringify(
  [
    {
      id: '0',
      name: 'VOL-VMFS-01',
      IO_group_name: 'io_grp0',
      status: 'online',
      mdisk_grp_name: 'Pool_FCM_NVMe_01',
      capacity: '4398046511104',
      type: 'many',
      vdisk_UID: '60050768108001234000000000000001',
      fc_map_count: '0',
      copy_count: '1',
      fast_write_state: 'not_empty',
      se_copy_count: '1',
      compressed_copy_count: '1',
      volume_group_name: 'VG-VMWARE-01',
      protocol: 'scsi',
    },
    {
      id: '1',
      name: 'VOL-SQL-01',
      IO_group_name: 'io_grp0',
      status: 'online',
      mdisk_grp_name: 'Pool_Child_SQL',
      capacity: '2199023255552',
      type: 'many',
      vdisk_UID: '60050768108001234000000000000002',
      fc_map_count: '1',
      copy_count: '2',
      fast_write_state: 'empty',
      se_copy_count: '2',
      compressed_copy_count: '2',
      volume_group_name: 'VG-SQL-01',
      protocol: 'scsi',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_VOLUME_COPIES = JSON.stringify(
  [
    {
      vdisk_id: '0',
      vdisk_name: 'VOL-VMFS-01',
      copy_id: '0',
      status: 'online',
      sync: 'yes',
      primary: 'yes',
      mdisk_grp_name: 'Pool_FCM_NVMe_01',
      capacity: '4398046511104',
      used_capacity: '1932735283200',
      real_capacity: '2199023255552',
      free_capacity: '266287972352',
      se_copy: 'yes',
      compressed_copy: 'yes',
      deduplicated_copy: 'yes',
    },
    {
      vdisk_id: '1',
      vdisk_name: 'VOL-SQL-01',
      copy_id: '0',
      status: 'online',
      sync: 'yes',
      primary: 'yes',
      mdisk_grp_name: 'Pool_Child_SQL',
      capacity: '2199023255552',
      used_capacity: '1099511627776',
      real_capacity: '1319413953331',
      free_capacity: '219902325555',
      se_copy: 'yes',
      compressed_copy: 'yes',
      deduplicated_copy: 'yes',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_VOLUME_GROUPS = JSON.stringify(
  [
    {
      id: '0',
      name: 'VG-VMWARE-01',
      volume_count: '1',
      snapshot_policy_name: 'POL-HOURLY-SAFEGUARDED',
      replication_policy_name: 'POL-ASYNC-DR',
      safeguarded: 'yes',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_VOLUME_SNAPS = JSON.stringify(
  [
    {
      snapshot_id: '1',
      snapshot_name: 'SNAP-VMFS-01-SG',
      volume_name: 'VOL-VMFS-01',
      volume_group_name: 'VG-VMWARE-01',
      time: '20261203030000',
      safeguarded: 'yes',
      state: 'active',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_FCMAPS = JSON.stringify(
  [
    {
      id: '0',
      name: 'fcmap_sql_01',
      source_vdisk_name: 'VOL-SQL-01',
      target_vdisk_name: 'VOL-SQL-01-CLONE',
      status: 'idle_or_copied',
      progress: '100',
      copy_rate: '50',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_HOSTS = JSON.stringify(
  [
    {
      id: '0',
      name: 'ESXI-PROD-01',
      port_count: '2',
      iogrp_count: '1',
      status: 'online',
      site_name: '',
      host_cluster_id: '0',
      host_cluster_name: 'HC-ESXI-PROD',
      protocol: 'scsi',
      type: 'generic',
    },
    {
      id: '1',
      name: 'SQL-PROD-01',
      port_count: '2',
      iogrp_count: '1',
      status: 'online',
      site_name: '',
      host_cluster_id: '',
      host_cluster_name: '',
      protocol: 'scsi',
      type: 'generic',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_HOST_CLUSTERS = JSON.stringify(
  [
    {
      id: '0',
      name: 'HC-ESXI-PROD',
      status: 'online',
      host_count: '1',
      mapping_count: '1',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_HOST_VDISK_MAPS = JSON.stringify(
  [
    {
      id: '0',
      name: 'ESXI-PROD-01',
      SCSI_id: '0',
      vdisk_id: '0',
      vdisk_name: 'VOL-VMFS-01',
      vdisk_UID: '60050768108001234000000000000001',
      IO_group_id: '0',
      mapping_type: 'shared',
      host_cluster_name: 'HC-ESXI-PROD',
    },
    {
      id: '1',
      name: 'SQL-PROD-01',
      SCSI_id: '1',
      vdisk_id: '1',
      vdisk_name: 'VOL-SQL-01',
      vdisk_UID: '60050768108001234000000000000002',
      IO_group_id: '0',
      mapping_type: 'private',
      host_cluster_name: '',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_FC_PORTS = JSON.stringify(
  [
    {
      id: '0',
      fc_io_port_id: '1',
      port_id: '1',
      type: 'fc',
      port_speed: '32Gb',
      node_name: 'node1',
      WWPN: '5005076810110001',
      nportid: '010200',
      status: 'active',
      attachment: 'switch',
      owner_name: 'node1',
    },
    {
      id: '4',
      fc_io_port_id: '1',
      port_id: '1',
      type: 'fc',
      port_speed: '32Gb',
      node_name: 'node2',
      WWPN: '5005076810120001',
      nportid: '010300',
      status: 'active',
      attachment: 'switch',
      owner_name: 'node2',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_IP_PORTS = JSON.stringify(
  [
    {
      node_name: 'node1',
      port_id: '1',
      IP_address: '192.0.2.185',
      mask: '255.255.255.0',
      gateway: '192.0.2.1',
      vlan: '110',
      state: 'configured',
      speed: '25Gb/s',
      failover: 'no',
      host: 'yes',
      storage_replication: 'no',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_FABRIC = JSON.stringify(
  [
    {
      remote_wwpn: '21000024FF31D001',
      remote_nportid: '010A00',
      local_wwpn: '5005076810110001',
      local_port: '1',
      node_name: 'node1',
      name: 'ESXI-PROD-01',
      state: 'active',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_REPLICATION = JSON.stringify(
  {
    lsrcrelationship: [
      {
        id: '0',
        name: 'rcrel_vmfs_01',
        master_vdisk_name: 'VOL-VMFS-01',
        aux_vdisk_name: 'VOL-VMFS-01-DR',
        aux_cluster_name: 'IBM-FS5300-DR02',
        state: 'consistent_synchronized',
        copy_type: 'global',
        progress: '100',
      },
    ],
    lsreplicationpolicy: [
      {
        id: '0',
        name: 'POL-ASYNC-DR',
        rpo_alert: '300',
      },
    ],
  },
  null,
  2,
);

const IBM_SYNTH_LICENSES = JSON.stringify(
  {
    lslicense: [
      { feature: 'FlashSystem 5300 Base + Compression / Safeguarded Copy', capacity_TB: '64' },
    ],
    lssystemstats: [
      { stat_name: 'compression_cpu_pc', stat_current: '18' },
      { stat_name: 'vdisk_r_io', stat_current: '22400' },
      { stat_name: 'vdisk_w_io', stat_current: '8150' },
      { stat_name: 'vdisk_r_mb', stat_current: '940' },
      { stat_name: 'vdisk_w_mb', stat_current: '320' },
      { stat_name: 'vdisk_r_ms', stat_current: '0.32' },
      { stat_name: 'vdisk_w_ms', stat_current: '0.45' },
    ],
  },
  null,
  2,
);

const IBM_SYNTH_EVENT_LOG = JSON.stringify(
  [
    {
      sequence_number: '4102',
      last_timestamp: '261203041000',
      object_type: 'drive',
      object_name: 'drive1',
      error_code: '1692',
      description: 'Sample informational event: Drive spare verification notice.',
    },
  ],
  null,
  2,
);

const IBM_SYNTH_COLLECTION_DATE = JSON.stringify(
  {
    collected_at_utc: '2026-12-03T04:30:00Z',
    cluster_host: '192.0.2.85',
    rest_port: 7443,
    cluster_name: 'IBM-FS5300-01',
    product_name: 'IBM FlashSystem 5300',
    code_level: '9.1.0.8',
    method: 'ibm_sv_rest',
  },
  null,
  2,
);

export const ibmFlashSystemBlueprint: DeviceBlueprint = {
  id: 'ibm-flashsystem',
  domainId: 'storage_san',
  brand: 'IBM',
  deviceFamily: 'FlashSystem & SAN Volume Controller (Storage Virtualize)',
  architectureSummary:
    'Single-cluster IBM FlashSystem & SAN Volume Controller (IBM Storage Virtualize 8.4–9.1.x) discovery over HTTP POST-only REST API on HTTPS TCP 7443 (X-Auth-Username/Password -> X-Auth-Token JWT with {"bytes": true}) or SSH TCP 22 svcinfo ls* -delim , commands using the least-privilege Monitor role.',
  lastVerifiedDate: '2026-12-03',
  verificationBadge: 'IBM Docs 9.1.2 · ssg1S1005283 · Redbook REDP-5736 Verified',
  honestLimitations: [
    'POST Is the ONLY HTTP Method & Port Is 7443 (NOT 443!): Sending HTTP GET to /rest/v1/lssystem fails. IBM Storage Virtualize requires HTTP POST on TCP 7443 for every REST query.',
    'Always Pass {"bytes": true} in JSON Body (or -bytes in CLI): Without {"bytes": true}, IBM returns mixed human-readable strings ("500.00GB", "1.20TB") causing conversion drift.',
    'Parent Pool vs. Child Pool Double-Counting: lsmdiskgrp returns both Parent Pools (parent_mdisk_grp_id == "") and Child Pools (parent_mdisk_grp_id != ""). Always filter parent_mdisk_grp_id == "" before summing cluster capacity!',
    'Volume Copies (copy_count == 2) & Real Used Space Live in lsvdiskcopy: lsvdisk shows provisioned capacity, whereas thin/compressed used_capacity & real_capacity come from lsvdiskcopy.',
    '1-Hour JWT Expiry & 40-Connection Cluster Limit: Re-authenticate automatically if HTTP 403 occurs on long runs, and reuse a single session token per run.',
    'External Virtualized Storage Behind SVC / FlashSystem (lsmdisk mode == "managed"): Filter lsmdisk mode == "array" vs "managed" (ctrl_name) so external backend arrays are never double-counted.',
  ],
  clientChecklistHeader: 'IBM FlashSystem / Storage Virtualize — Pre-Collection Prerequisites',
  clientSetupStepsMarkdown: `IBM FlashSystem & SAN Volume Controller — Monitor Role Onboarding
===============================================================================

1. Create Read-Only Monitor Group & Collector User:
   mkusergrp -name ReadOnly_API -role Monitor -disablerest no -disablecli no
   mkuser -name collector_ro -usergrp ReadOnly_API -password "<StrongPass>"
2. Ensure TCP 7443 (REST API) and/or TCP 22 (SSH CLI) are open to 192.0.2.85.`,

  prerequisiteSummary: {
    targetLabel: 'Target Endpoint',
    targetValue: 'Cluster Management IP (Config Node)',
    targetSub: 'Cluster IP (e.g., 192.0.2.85 / IBM-FS5300-01); live OpenAPI explorer at https://192.0.2.85:7443/rest/explorer/.',
    roleLabel: 'Least-Privilege Role',
    roleValue: 'Monitor',
    neverRolesLabel: 'Never Administrator / SecurityAdmin',
    roleSub: 'Built-in read-only Monitor role (-disablerest no -disablecli no).',
    portSummaryByMethod: {
      ibm_sv_rest: {
        title: 'HTTPS TCP 7443',
        sub: 'CRITICAL — Storage Virtualize REST API listens on TCP 7443 (NOT 443!).',
      },
      ssh_cli: {
        title: 'SSH TCP 22',
        sub: 'Collector Host -> Cluster Management IP SSH TCP 22.',
      },
      web_ui: {
        title: 'HTTPS TCP 443',
        sub: 'FlashSystem Management GUI & IBM Storage Insights portal.',
      },
    },
    authSummaryByMethod: {
      ibm_sv_rest: {
        title: 'POST /rest/v1/auth -> X-Auth-Token',
        sub: 'X-Auth-Username + X-Auth-Password -> 1-hour JWT token; ALL endpoints use HTTP POST!',
      },
      ssh_cli: {
        title: 'SSH Key / Password',
        sub: 'Non-interactive SSH authentication under Monitor role.',
      },
      web_ui: {
        title: 'Browser Session',
        sub: 'Management GUI login (Port 443) or IBM Storage Insights tenant access.',
      },
    },
  },

  methodRequirements: {
    ibm_sv_rest: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Cluster Management IP (Config Node)',
      targetSub: 'Config Node VIP (e.g., 192.0.2.85). Interactive API schema hosted at https://<Cluster_IP>:7443/rest/explorer/.',
      portTitle: 'HTTPS TCP 7443',
      portSub: 'CRITICAL — Storage Virtualize REST API listens on TCP 7443 (NOT 443!).',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'Monitor',
      neverRolesLabel: 'Never Administrator / SecurityAdmin',
      roleSub: 'Built-in read-only Monitor role with -disablerest no.',
      authTitle: 'POST /rest/v1/auth -> X-Auth-Token',
      authSub: 'X-Auth-Username + X-Auth-Password -> X-Auth-Token JWT (1-hr expiry; HTTP POST-only for ALL endpoints!).',
      setupSummary:
        'Create a Monitor user group with REST API enabled, allow HTTPS TCP 7443, and verify POST auth + POST lsvdisk.',
      setupOptions: [
        {
          id: 'ibm_gui_user',
          tabLabel: 'Management GUI — Create Read-Only User (~2 mins)',
          kind: 'gui',
          codeBlockLabel: 'Port 7443 & Live OpenAPI Explorer',
          steps: [
            'Open https://<Cluster_IP> (Port 443) as SecurityAdmin.',
            'Navigate to Access -> Users by Group -> + Create User Group -> name ReadOnly_API, assign Role = Monitor, confirm REST API (and CLI if needed) is enabled, and click Create.',
            'Click + Create User, enter collector_ro, assign group ReadOnly_API, set a strong password, and save.',
            'Confirm firewall allows HTTPS TCP 7443 from the collector jump host to Cluster Management IP.',
          ],
          codeBlock: `# REST API TCP Port: 7443 (NOT 443!)
# Live On-Box OpenAPI / Swagger Explorer:
https://192.0.2.85:7443/rest/explorer/`,
        },
        {
          id: 'ibm_cli_user',
          tabLabel: 'SSH CLI User Creation — Exact Syntax',
          kind: 'cli',
          codeBlockLabel: 'Create Monitor User Group & User',
          steps: [
            'Connect as SecurityAdmin and create the ReadOnly_API Monitor group with -disablerest no -disablecli no.',
            'Create collector_ro inside ReadOnly_API and verify live REST docs at https://<Cluster_IP>:7443/rest/explorer/.',
          ],
          codeBlock: `mkusergrp -name ReadOnly_API -role Monitor -disablerest no -disablecli no
mkuser -name collector_ro -usergrp ReadOnly_API -password <StrongPass>`,
        },
      ],
      verifyTabLabel: '1-Minute Verification Test — curl POST on Port 7443',
      verifyProbes: [
        {
          label: '1. Authenticate via POST /rest/v1/auth on Port 7443 and capture JWT token',
          command:
            'TOKEN=$(curl -sk -X POST https://<Cluster_IP>:7443/rest/v1/auth -H "Content-Type: application/json" -H "X-Auth-Username: collector_ro" -H "X-Auth-Password: <PASS>" | jq -r \'.token\')',
        },
        {
          label: '2. Test lssystem & lsvdisk using POST (NOT GET!) with {"bytes": true}',
          command:
            'curl -sk -X POST https://<Cluster_IP>:7443/rest/v1/lssystem -H "Content-Type: application/json" -H "X-Auth-Token: $TOKEN" -d \'{}\'\ncurl -sk -X POST https://<Cluster_IP>:7443/rest/v1/lsvdisk -H "Content-Type: application/json" -H "X-Auth-Token: $TOKEN" -d \'{"bytes": true}\'',
        },
      ],
    },
    ssh_cli: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Cluster Management IP',
      targetSub: 'Cluster Management VIP (e.g., 192.0.2.85) for direct SSH CLI collection.',
      portTitle: 'SSH TCP 22',
      portSub: 'Collector Jump Host -> Cluster Management IP over SSH TCP 22.',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'Monitor',
      neverRolesLabel: 'Never Administrator / SecurityAdmin',
      roleSub: 'Built-in read-only Monitor role with -disablecli no.',
      authTitle: 'SSH Key / Password',
      authSub: 'Authenticate as collector_ro via SSH key or password and execute read-only svcinfo ls* -delim , commands.',
      setupSummary:
        'Enable Monitor CLI access for collector_ro over SSH TCP 22 and verify svcinfo lssystem.',
      setupOptions: [
        {
          id: 'ibm_ssh_setup',
          tabLabel: 'SSH Monitor Access Setup (~2 mins)',
          kind: 'cli',
          codeBlockLabel: 'Provision Monitor User for svcinfo CLI',
          steps: [
            'Create Monitor group with CLI enabled (-disablecli no) and assign collector_ro.',
            'Optionally attach an SSH public key via chuser -keyfile /tmp/collector.pub collector_ro.',
            'Confirm SSH TCP 22 reachability from collector host to 192.0.2.85.',
          ],
          codeBlock: `mkusergrp -name ReadOnly_CLI -role Monitor -disablecli no
mkuser -name collector_ro -usergrp ReadOnly_CLI -keyfile /tmp/collector.pub`,
        },
      ],
      verifyTabLabel: '1-Minute SSH Verification',
      verifyProbes: [
        {
          label: 'Verify read-only svcinfo execution under Monitor role',
          command: 'ssh collector_ro@192.0.2.85 "svcinfo lssystem"',
        },
        {
          label: 'Verify CSV delimiter + raw byte flags (-bytes -delim ,)',
          command: 'ssh collector_ro@192.0.2.85 "svcinfo lsmdiskgrp -bytes -delim ,"',
        },
      ],
    },
    web_ui: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Cluster Management IP (Port 443) / IBM Storage Insights',
      targetSub: 'Open https://192.0.2.85 (Port 443) or IBM Storage Insights SaaS console.',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Browser session to FlashSystem Management GUI (Port 443) or IBM Storage Insights.',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'Monitor',
      neverRolesLabel: 'Never Administrator / SecurityAdmin',
      roleSub: 'Monitor role permits full dashboard viewing and CSV/Support exports.',
      authTitle: 'Browser Session',
      authSub: 'Sign in with Monitor user collector_ro or IBMid for Storage Insights.',
      setupSummary:
        'Verify read-only Monitor sign-in on Port 443 FlashSystem Management GUI or IBM Storage Insights.',
      setupOptions: [
        {
          id: 'ibm_webui_setup',
          tabLabel: 'Management GUI & Storage Insights (~2 mins)',
          kind: 'gui',
          steps: [
            'Sign into https://<Cluster_IP> (HTTPS TCP 443) as collector_ro (Monitor role).',
            'Review Dashboard, Pools, Volumes, Hosts, and Settings -> System -> Code Level.',
            'Alternatively export inventory/performance reports from IBM Storage Insights if Call Home telemetry is enabled.',
          ],
        },
      ],
      verifyTabLabel: '1-Minute Web UI Check',
      verifyProbes: [
        {
          label: 'Verify Port 443 Management GUI HTTPS response',
          command: 'curl -skI https://192.0.2.85/',
        },
      ],
    },
  },

  onboardingGuide: {
    cliFirst: true,
    guiTabLabel: 'Management GUI — Create Read-Only User (~2 mins)',
    guiSteps: [
      'Open https://<Cluster_IP> (Port 443) -> Access -> Users by Group -> Create Monitor group ReadOnly_API + user collector_ro.',
    ],
    cliTabLabel: 'SSH CLI User Creation — Exact Syntax',
    cliSteps: [
      'mkusergrp -name ReadOnly_API -role Monitor -disablerest no -disablecli no',
      'mkuser -name collector_ro -usergrp ReadOnly_API -password <StrongPass>',
    ],
    cliCodeBlock: `mkusergrp -name ReadOnly_API -role Monitor -disablerest no -disablecli no
mkuser -name collector_ro -usergrp ReadOnly_API -password <StrongPass>`,
    verifyTabLabel: '1-Minute Verification Test',
    verifyProbes: [
      {
        label: 'Test auth + lssystem',
        command: 'ssh collector_ro@192.0.2.85 "svcinfo lssystem"',
      },
    ],
    plainTextGuide: `IBM Storage Virtualize Monitor Onboarding:
mkusergrp -name ReadOnly_API -role Monitor -disablerest no -disablecli no
mkuser -name collector_ro -usergrp ReadOnly_API -password <StrongPass>`,
  },

  authFlowBannerByMethod: {
    ibm_sv_rest:
      'Storage Virtualize REST Flow (Port 7443): POST /rest/v1/auth (X-Auth-Username/Password) -> X-Auth-Token JWT -> HTTP POST-only /rest/v1/ls* with {"bytes": true} (auto-refresh on 403).',
    ssh_cli:
      'Storage Virtualize SSH CLI Flow (Port 22): SSH Monitor user -> svcinfo ls* -bytes -delim , -> CSV outputs.',
    web_ui:
      'FlashSystem Management GUI (Port 443) / IBM Storage Insights Runbook: Manual verification & CSV/Support table downloads.',
  },

  infraSwimlanes: [
    {
      title: 'Out-of-Band Control & Storage Virtualize Management Plane',
      accent: 'indigo',
      blocks: [
        {
          id: 'ibm_collector',
          title: 'Collector Script (Python POST 7443 / Bash SSH 22)',
          subtitle: 'ibm_sv_endpoints.txt + collect_ibm_sv_api.py',
          detail:
            'Authenticates once via POST /rest/v1/auth, passes X-Auth-Token + {"bytes": true} via HTTP POST, and refreshes on 403.',
          accent: 'indigo',
        },
        {
          id: 'ibm_cfg',
          title: 'Cluster Config Node IP',
          subtitle: '192.0.2.85 · Port 7443 REST / Port 22 SSH · Monitor Role',
          detail:
            'Cluster management IP floating to the active config node (node1). Interactive REST explorer at :7443/rest/explorer/.',
          accent: 'emerald',
        },
        {
          id: 'ibm_sv_engine',
          title: 'IBM Storage Virtualize 9.1 / 8.7 Engine',
          subtitle: 'REST /rest/v1/ls* & svcinfo CLI',
          detail:
            'Unified OS across FlashSystem 5015–9600, C200/C300, SAN Volume Controller (SVC), and Storwize V5000/V7000.',
          accent: 'indigo',
        },
      ],
    },
    {
      title: 'Virtualization & Pool Core (FCM/Drives -> DRAID/External MDisks -> Parent/Child Pools -> VDisks)',
      accent: 'slate',
      blocks: [
        {
          id: 'ibm_hw',
          title: 'Control/Expansion Enclosures & Node Canisters',
          subtitle: 'lsenclosure · lsenclosurecanister · lsnode (IO Groups)',
          detail:
            'Tracks control & expansion chassis, online canisters/PSUs, I/O groups, and node serials.',
          accent: 'slate',
        },
        {
          id: 'ibm_mdisk',
          title: 'FCM / SAS Drives -> DRAID Arrays & External MDisks',
          subtitle: 'lsdrive · lsarray (draid6) · lsmdisk (array vs managed)',
          detail:
            'Separates internal physical DRAID arrays (mode=array) from external virtualized arrays (mode=managed, ctrl_name).',
          accent: 'slate',
        },
        {
          id: 'ibm_pool',
          title: 'Parent Pools -> Child Pools (Data Reduction)',
          subtitle: 'lsmdiskgrp (filter parent_mdisk_grp_id == "")',
          detail:
            'Critical: Parent pools hold physical MDisk capacity; child pools carve logical slices—never add Child capacity to Parent totals!',
          accent: 'emerald',
        },
      ],
    },
    {
      title: 'Front-End Connectivity, Safeguarded Copies & Replication Plane',
      accent: 'cyan',
      blocks: [
        {
          id: 'ibm_vdisk',
          title: 'Volumes (VDisks), Copies & Safeguarded Snapshots',
          subtitle: 'lsvdisk · lsvdiskcopy · lsvolumesnapshot · lsfcmap',
          detail:
            'Correlates lsvdisk provisioned capacity with lsvdiskcopy actual compressed/deduped used space & mirror copies.',
          accent: 'cyan',
        },
        {
          id: 'ibm_front',
          title: 'LUN Maps (SCSI_id) -> FC/IP Ports -> Fabric & Hosts',
          subtitle: 'lshostvdiskmap · lsportfc · lsportip · lsfabric',
          detail:
            'Joins host_clusters & hosts to live active fabric logins (remote_wwpn) and FC/NVMe-oF/iSCSI target ports.',
          accent: 'cyan',
        },
        {
          id: 'ibm_repl',
          title: 'Policy / Metro-Global Mirror + Alerts + EOL DB',
          subtitle: 'lsrcrelationship · lseventlog (fixed=no) · External DB',
          detail:
            'Captures DR sync progress, unfixed hardware errors, performance stats (lssystemstats), and LTS/EOS status.',
          accent: 'indigo',
        },
      ],
    },
  ],

  hardwareTiers: [
    {
      id: 'fs-5015-5045',
      name: 'FlashSystem 5015 / 5045 (Entry SMB 2U SAS)',
      shortName: 'FlashSystem 5015 / 5045',
      tagline: 'US SMB / ROBO entry SAN (dual-controller SAS/SSD; same Storage Virtualize API & CLI)',
      mediaType: '2U Dual-Controller SAS SSD / 10K HDD / NL-SAS with DRAID',
      targetWorkload: 'ROBO, Entry SMB Virtualization, SQL & File/Block Consolidation',
      models: ['FlashSystem 5045 (2072-3N2)', 'FlashSystem 5015 (2072-2N2)'],
      rawCapacityRange: 'Up to 1.5+ PB raw with expansion',
      effectiveCapacityRange: 'Inline software compression & Easy Tier',
      protocols: ['FC (16G/32G)', 'iSCSI (25G/10G)', 'SAS (12G)'],
      typicalLatency: '< 0.5 ms (All-Flash)',
      controllerArchitecture: 'Dual Active-Active Node Canisters in 2U Control Enclosure',
      supportStatus: 'Active Entry SAN',
    },
    {
      id: 'fs-5200-5300-5600',
      name: 'FlashSystem 5200 / 5300 / 5600 (1U All-NVMe FCM)',
      shortName: 'FlashSystem 5200 / 5300 / 5600',
      tagline: 'Core US mid-market all-NVMe workhorse with IBM FlashCore Modules (5600 requires 9.1.3.x+)',
      mediaType: 'All-NVMe IBM FlashCore Modules (FCM4) with Hardware Compression & Ransomware Detection',
      targetWorkload: 'High-IOPS Enterprise Databases, VMware vSphere, Containers & Safeguarded Copy',
      models: ['FlashSystem 5300 (2072-4C4)', 'FlashSystem 5200', 'FlashSystem 5600 (9.1.3+)'],
      rawCapacityRange: 'Up to 1.8 PB+ raw in 1U FCM chassis',
      effectiveCapacityRange: 'Up to 3:1–4:1 inline hardware data reduction',
      protocols: ['FC (32G/64G)', 'FC-NVMe', 'iSCSI / NVMe-TCP (25G/100G)'],
      typicalLatency: '~70–150 us',
      controllerArchitecture: '1U High-Density Dual Active-Active NVMe Node Canisters',
      supportStatus: 'Active Flagship (5600 req. 9.1.3+)',
    },
    {
      id: 'fs-7300-7600-c200',
      name: 'FlashSystem 7300 / 7600 / C200 / C300 (Mid-to-Upper / QLC Capacity)',
      shortName: 'FlashSystem 7300 / 7600 / C200 / C300',
      tagline: 'Enterprise NVMe & high-density QLC capacity arrays (7600/C300 require 9.1.3.x+)',
      mediaType: 'Enterprise NVMe FCM / High-Density QLC Flash Enclosures (up to 4-way clustered)',
      targetWorkload: 'Tier-1 Enterprise Core Workloads & Multi-Petabyte QLC Consolidation',
      models: ['FlashSystem 7300', 'FlashSystem 7600 (9.1.3+)', 'FlashSystem C200 / C300'],
      rawCapacityRange: 'Multi-PB NVMe / QLC scale-out clusters',
      effectiveCapacityRange: 'Hardware Data Reduction Pools + Encryption',
      protocols: ['FC (32G/64G)', 'FC-NVMe', 'NVMe-TCP / iSCSI / RDMA'],
      typicalLatency: '< 0.2 ms',
      controllerArchitecture: 'Dual Active-Active Enterprise Node Canisters (Cluster Scale-Out)',
      supportStatus: 'Active Enterprise (7600/C300 req. 9.1.3+)',
    },
    {
      id: 'ibm-svc-storwize',
      name: 'SAN Volume Controller (SVC) & Legacy Storwize (V5000 / V7000)',
      shortName: 'SAN Volume Controller (SVC) & Storwize',
      tagline: 'Virtualization engines & legacy Storwize migration sources running the exact same Storage Virtualize commands',
      mediaType: 'External Virtualized Backend MDisks (mode=managed) + Legacy SAS/NVMe Storwize',
      targetWorkload: 'Multi-Vendor Storage Virtualization, Live Data Mobility & Legacy Refresh',
      models: ['SAN Volume Controller (SA2 / SV3)', 'Storwize V7000 Gen3 / Gen2+', 'Storwize V5010E / V5030E'],
      rawCapacityRange: 'Up to 32 PB virtualized per cluster',
      effectiveCapacityRange: 'Managed External Arrays + DRP Compression',
      protocols: ['FC', 'FC-NVMe', 'iSCSI', 'IP Replication'],
      typicalLatency: '0.2–2 ms (Backend dependent)',
      controllerArchitecture: '1–4 I/O Groups (2–8 Clustered Storage Virtualize Nodes)',
      supportStatus: 'SVC Active · Storwize Legacy Refresh',
    },
  ],

  versions: [
    {
      id: 'sv-9.1',
      label: 'Storage Virtualize 9.1.0.x (LTS) / 9.1.3.x (Non-LTS)',
      shortLabel: 'Storage Virtualize 9.1.x',
      supportStatus: 'Current Flagship (LTS + 9.1.3)',
      restApiVersion: 'REST v1 (HTTPS 7443 POST)',
      methodSupport: {
        ibm_sv_rest: { status: 'preferred', badge: 'Preferred · POST 7443' },
        ssh_cli: { status: 'fallback', badge: 'Fallback SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Visual / Insights' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Current Flagship Code Track (IBM Upgrade Matrix ssg1S1005283)',
        summary: '9.1.0.8 (Oct 2026 LTS) & 9.1.3.4 (Nov 2026 Non-LTS required for FlashSystem 5600/7600/9600/C300).',
        bullets: [
          'Supports modern Volume Groups, Safeguarded Volume Snapshots (lsvolumesnapshot), and Policy-Based Replication.',
          'FlashSystem 5600 / 7600 / 9600 / C300 require Storage Virtualize 9.1.3.x+ (Nov 2026 PTF 9.1.3.4).',
        ],
      },
    },
    {
      id: 'sv-8.7-lts',
      label: 'Storage Virtualize 8.7.0.x (LTS)',
      shortLabel: 'Storage Virtualize 8.7.0.x LTS',
      supportStatus: 'Active Enterprise LTS',
      restApiVersion: 'REST v1 (HTTPS 7443 POST)',
      methodSupport: {
        ibm_sv_rest: { status: 'preferred', badge: 'Preferred · POST 7443' },
        ssh_cli: { status: 'fallback', badge: 'Fallback SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Visual / Insights' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Active Enterprise LTS Standard Track',
        summary: '8.7.0.14 (Oct 2026 LTS maintenance) · IBM Recommended PTF 8.7.0.13.',
        bullets: [
          '100% compatible across all 23 REST POST endpoints and svcinfo ls* CLI commands.',
        ],
      },
    },
    {
      id: 'sv-8.6-lts',
      label: 'Storage Virtualize 8.6.0.x (LTS)',
      shortLabel: 'Storage Virtualize 8.6.0.x LTS',
      supportStatus: 'Supported Enterprise LTS',
      restApiVersion: 'REST v1 (HTTPS 7443 POST)',
      methodSupport: {
        ibm_sv_rest: { status: 'preferred', badge: 'Preferred · POST 7443' },
        ssh_cli: { status: 'fallback', badge: 'Fallback SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Visual / Insights' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Supported Enterprise LTS Release Track',
        summary: '8.6.0.11 (Jul 2026 PTF) remains supported; plan non-disruptive LTS jump to 8.7.0.x or 9.1.0.x.',
        bullets: ['Full REST v1 POST-only 7443 schema support across pools, VDisks, and FlashCopy/Snapshots.'],
      },
    },
    {
      id: 'sv-8.5-8.4-eos',
      label: 'Storage Virtualize 8.5.0.x (LTS) & 8.4.0.x (EOS)',
      shortLabel: 'Storage Virtualize 8.5 / 8.4 (EOS)',
      supportStatus: '8.4 EOS · 8.5 Legacy Cutoff',
      restApiVersion: 'REST v1 (HTTPS 7443 POST)',
      methodSupport: {
        ibm_sv_rest: { status: 'preferred', badge: 'Preferred · POST 7443' },
        ssh_cli: { status: 'fallback', badge: 'Fallback SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Visual / Insights' },
      },
      deltaAlert: {
        severity: 'warning',
        title: 'Lifecycle Notice — 8.4.0.x End of Service (EOS) & 8.5.0.x Hardware Cutoff',
        summary:
          '8.4.0.x is End of Service (EOS); 8.5.0.x is the final supported release for older FlashSystem 5010/5030/5100, Storwize V5010E/V5030E/V7000 G3, and SVC DH8/SV1.',
        bullets: [
          'Newer commands like lsvolumesnapshot or lsreplicationpolicy may return HTTP 400/404 on 8.4.x — the Python collector skips unavailable commands cleanly while retaining lsfcmap & lsrcrelationship.',
        ],
      },
    },
  ],

  collectionMethods: [
    {
      id: 'ibm_sv_rest',
      label: 'Storage Virtualize REST API (Port 7443 — POST-Only)',
      shortLabel: 'Storage Virtualize REST (7443)',
      priorityRank: 1,
      transport: 'HTTPS TCP 7443 (HTTP POST-Only · X-Auth-Token JWT)',
      outputFormat: 'Raw Byte JSON ({"bytes": true} across 23 POST endpoints)',
      automationReadiness: 'Full Automation · Python 2-File Bundle',
      attributeCoverage: '100% Cluster, Pools, VDisks, Copies, Hosts, Fabric & HW',
      limitations: 'Strict TCP 7443 (not 443), HTTP POST-only even for reads, 1-hour JWT expiry, and 40-session cluster limit.',
      bestWhenHint:
        'Best for direct API-native collection over HTTPS TCP 7443 — zero SSH/client binaries needed, exact JSON with {"bytes": true} and built-in /rest/explorer/.',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote: 'Python 3 standard library only (TCP 7443 POST-only with automatic 403 token refresh)',
        supportedLanguages: ['python'],
        scriptPreset: 'ibm_sv_rest_py',
      },
    },
    {
      id: 'ssh_cli',
      label: 'SSH CLI (svcinfo ls* Commands)',
      shortLabel: 'SSH CLI (svcinfo)',
      priorityRank: 2,
      transport: 'SSH TCP 22 (svcinfo ls* -bytes -delim ,)',
      outputFormat: 'Comma-Delimited CSV Streams (.csv)',
      automationReadiness: 'Full Automation · Bash 2-File Bundle',
      attributeCoverage: '100% Read-Only Parity with Storage Virtualize REST',
      limitations: 'Requires SSH TCP 22 connectivity to Cluster Config Node VIP and Monitor user CLI access.',
      bestWhenHint:
        'Best when firewall policies block TCP 7443 and only SSH TCP 22 is open from the jump host.',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote: 'Bash SSH wrapper only (passes -bytes and -delim , cleanly across 24 svcinfo commands)',
        supportedLanguages: ['bash'],
        scriptPreset: 'ibm_sv_ssh_cli',
      },
    },
    {
      id: 'web_ui',
      label: 'FlashSystem Management GUI / IBM Storage Insights',
      shortLabel: 'Management GUI / Insights',
      priorityRank: 3,
      transport: 'HTTPS TCP 443 (Web GUI / SaaS Insights)',
      outputFormat: 'Manual CSV Exports & Support Bundles',
      automationReadiness: 'Manual Runbook Only',
      attributeCoverage: 'Visual Monitoring & Basic CSV Tables',
      limitations: 'Manual per-view clicks; misses nested raw Byte precision across MDisk/Copy/Fabric tables.',
      bestWhenHint:
        'Best for quick visual inspection over HTTPS 443 or downloading IBM Storage Insights reports.',
      scriptConfig: {
        mode: 'manual-runbook',
        preferredLanguageNote: 'Manual Management GUI / Storage Insights runbook — zero scripts.',
        runbookSteps: [
          'Sign into FlashSystem Management GUI (https://192.0.2.85 on HTTPS TCP 443) using collector_ro (Monitor role).',
          'Capture Monitoring -> System, Pools -> Pools (note Parent vs Child Pools), Volumes -> Volumes & Volume Groups, and Hosts tables.',
          'Review Hardware -> Internal Storage / Enclosures & Ports -> Fibre Channel / Ethernet Ports for firmware and WWN details.',
          'If IBM Storage Insights is connected, download the Inventory & Capacity Summary CSV exports.',
        ],
      },
    },
  ],

  officialGuides: [
    {
      title: 'IBM Docs — Storage Virtualize RESTful API (9.1.x / Port 7443 / POST-Only)',
      url: 'https://www.ibm.com/docs/en/flashsystem-5x00/9.1.2?topic=interface-storage-virtualize-restful-api',
      docVersionScope: 'RESTful interface architecture, HTTP POST semantics, and authentication lifecycle',
      verificationBadge: 'Official IBM Docs · Verified',
      lastVerifiedDate: '2026-12-03',
      description: 'Documents mandatory HTTP POST semantics and auth flow for IBM Storage Virtualize REST v1.',
    },
    {
      title: 'IBM Redbook REDP-5736 — Automating IBM FlashSystem Tasks with REST APIs (Oct 2026)',
      url: 'https://www.redbooks.ibm.com/redpieces/pdfs/redp5736.pdf',
      docVersionScope: 'Python automation patterns, token management, and read-only reporting',
      verificationBadge: 'IBM Redbook · Oct 2026 Verified',
      lastVerifiedDate: '2026-12-03',
      description: 'Official IBM Redbook automation examples and REST query design guidance.',
    },
    {
      title: 'IBM Support — Storage Virtualize Recommended PTF & LTS Upgrade Matrix (ssg1S1005283)',
      url: 'https://www.ibm.com/support/pages/ibm-storage-virtualize-family-products-upgrade-planning',
      docVersionScope: 'LTS vs Non-LTS releases (9.1, 8.7, 8.6, 8.5, 8.4 EOS) and hardware matrices',
      verificationBadge: 'Official IBM Support Matrix · Verified',
      lastVerifiedDate: '2026-12-03',
      description: 'Latest recommended code levels, hardware support cutoffs, and EOS milestones.',
    },
    {
      title: 'IBM Docs — mkusergrp & Monitor Role Reference',
      url: 'https://www.ibm.com/docs/en/storagevirtualizecl/8.6.x?topic=commands-mkusergrp',
      docVersionScope: 'Monitor RBAC group flags (-disablerest, -disablecli)',
      verificationBadge: 'Official IBM CLI Docs · Verified',
      lastVerifiedDate: '2026-12-03',
      description: 'Least-privilege Monitor role configuration for REST API and CLI collection.',
    },
  ],

  networkRequirements: [
    {
      protocol: 'HTTPS',
      port: 'TCP 7443',
      direction: 'Collector Host -> Cluster Management IP (192.0.2.85)',
      methods: ['ibm_sv_rest'],
      purpose: 'IBM Storage Virtualize REST API v1 (/rest/v1/auth & /rest/v1/ls* POST endpoints + /rest/explorer/).',
      notes: 'CRITICAL: REST API uses TCP 7443, NOT TCP 443.',
    },
    {
      protocol: 'SSH',
      port: 'TCP 22',
      direction: 'Collector Host -> Cluster Management IP (192.0.2.85)',
      methods: ['ssh_cli'],
      purpose: 'Non-interactive read-only svcinfo ls* -bytes -delim , CLI collection.',
      notes: 'Uses built-in Monitor role with -disablecli no.',
    },
    {
      protocol: 'HTTPS',
      port: 'TCP 443',
      direction: 'Browser -> Cluster Management IP (192.0.2.85)',
      methods: ['web_ui'],
      purpose: 'FlashSystem Management GUI & IBM Storage Insights portal.',
      notes: 'Web GUI only — do not target TCP 443 in Storage Virtualize REST scripts.',
    },
  ],

  authMethods: [
    {
      id: 'auth-ibm-rest',
      method: 'ibm_sv_rest',
      title: 'POST :7443/rest/v1/auth -> X-Auth-Token JWT (POST-Only)',
      roleRequired: 'Monitor',
      neverRequestRoles: ['Administrator', 'SecurityAdmin', 'Superuser'],
      endpointOrCommand: 'POST https://192.0.2.85:7443/rest/v1/auth',
      sessionHeaderOrMechanism: 'Request Header X-Auth-Username/X-Auth-Password -> Header X-Auth-Token',
      readOnlyGuarantee: 'Monitor role permits all read-only ls* inventory queries while blocking mutations.',
      steps: [
        'Provision ReadOnly_API user group with Role = Monitor and -disablerest no.',
        'POST to https://<Cluster_IP>:7443/rest/v1/auth with X-Auth-Username and X-Auth-Password headers.',
        'Pass X-Auth-Token on all HTTP POST /rest/v1/ls* requests with {"bytes": true} where supported.',
      ],
    },
    {
      id: 'auth-ibm-ssh',
      method: 'ssh_cli',
      title: 'SSH Monitor User Auth (svcinfo ls*)',
      roleRequired: 'Monitor',
      neverRequestRoles: ['Administrator', 'SecurityAdmin'],
      endpointOrCommand: 'ssh collector_ro@192.0.2.85 "svcinfo lssystem"',
      sessionHeaderOrMechanism: 'SSH Public Key or Password',
      readOnlyGuarantee: 'Monitor role restricts CLI users to svcinfo read-only views.',
      steps: [
        'Create Monitor group with -disablecli no and assign SSH key/password.',
        'Execute svcinfo ls* -delim , commands cleanly without paging prompts.',
      ],
    },
    {
      id: 'auth-ibm-webui',
      method: 'web_ui',
      title: 'FlashSystem Management GUI (Port 443) / Storage Insights',
      roleRequired: 'Monitor',
      neverRequestRoles: ['Administrator', 'SecurityAdmin'],
      endpointOrCommand: 'https://192.0.2.85',
      sessionHeaderOrMechanism: 'HTTPS Web Session',
      readOnlyGuarantee: 'GUI hides provisioning/deletion wizards for Monitor accounts.',
      steps: ['Sign into https://192.0.2.85 as collector_ro (Monitor) and review/export CSVs.'],
    },
  ],

  commands: [
    // Auth
    {
      id: 'cmd-ibm-auth',
      method: 'ibm_sv_rest',
      kind: 'auth',
      minUseCase: 'infra',
      httpMethod: 'POST',
      commandOrPath: 'https://192.0.2.85:7443/rest/v1/auth',
      targetFileName: 'auth_token.json',
      feedsTabs: [],
      description: 'Authenticate Monitor user via HTTP POST (X-Auth-Username/X-Auth-Password) -> returns 1-hour X-Auth-Token JWT.',
    },

    // 23 Verified POST /rest/v1/* Inventory Endpoints (ALL HTTP POST!)
    { id: 'cmd-ibm-sys', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lssystem  body={}', apiPathSuffix: 'lssystem|{}', targetFileName: 'system.json', feedsTabs: ['Cluster & Node Summary', 'Storage Pools (MDisk Groups)', 'Vulnerabilities & EOL'], description: 'Cluster ID, name, code_level, product_name, capacity totals, dedupe_ratio & total_reduction_ratio.' },
    { id: 'cmd-ibm-node', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsnode  body={}', apiPathSuffix: 'lsnode|{}', targetFileName: 'nodes.json', feedsTabs: ['Cluster & Node Summary', 'Vulnerabilities & EOL'], description: 'FlashSystem node canisters / SVC engines, IO_group_name, product_mtm, serial_number, WWNN & config_node.' },
    { id: 'cmd-ibm-enc', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsenclosure  body={}', apiPathSuffix: 'lsenclosure|{}', targetFileName: 'enclosures.json', feedsTabs: ['MDisks, Arrays & Drives'], description: 'Control & expansion enclosures, MTM, serial_number, canisters, PSUs & drive slots.' },
    { id: 'cmd-ibm-can', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsenclosurecanister  body={}', apiPathSuffix: 'lsenclosurecanister|{}', targetFileName: 'enclosure_canisters.json', feedsTabs: ['MDisks, Arrays & Drives'], description: 'Node canister hardware status, enclosure/slot & firmware_level.' },
    { id: 'cmd-ibm-psu', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsenclosurepsu  body={}', apiPathSuffix: 'lsenclosurepsu|{}', targetFileName: 'enclosure_psus.json', feedsTabs: ['MDisks, Arrays & Drives'], description: 'Enclosure power supply unit health and input power.' },
    { id: 'cmd-ibm-drive', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsdrive  body={"bytes": true}', apiPathSuffix: 'lsdrive|{"bytes": true}', targetFileName: 'drives.json', feedsTabs: ['Cluster & Node Summary', 'MDisks, Arrays & Drives'], description: 'Physical FCM/SSD/HDD slots, use (member/spare/failed), tech_type, raw Bytes, serial & firmware_level.' },
    { id: 'cmd-ibm-array', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsarray  body={"bytes": true}', apiPathSuffix: 'lsarray|{"bytes": true}', targetFileName: 'arrays.json', feedsTabs: ['MDisks, Arrays & Drives'], description: 'RAID / Distributed RAID (draid6/raid6) array MDisks, strip size, drive count & Bytes capacity.' },
    { id: 'cmd-ibm-mdisk', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsmdisk  body={"bytes": true}', apiPathSuffix: 'lsmdisk|{"bytes": true}', targetFileName: 'mdisks.json', feedsTabs: ['MDisks, Arrays & Drives'], description: 'Managed Disks separating internal arrays (mode=array) vs external virtualized arrays (mode=managed, ctrl_name).' },
    { id: 'cmd-ibm-pool', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsmdiskgrp  body={"bytes": true}', apiPathSuffix: 'lsmdiskgrp|{"bytes": true}', targetFileName: 'pools.json', feedsTabs: ['Cluster & Node Summary', 'Storage Pools (MDisk Groups)'], description: 'Parent & Child pools (filter parent_mdisk_grp_id == "" to prevent double-counting!), Bytes, overallocation & DRP.' },
    { id: 'cmd-ibm-vdisk', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsvdisk  body={"bytes": true}', apiPathSuffix: 'lsvdisk|{"bytes": true}', targetFileName: 'volumes.json', feedsTabs: ['Cluster & Node Summary', 'Volumes (VDisks) & Copies'], description: 'Block VDisks, vdisk_UID (60050768...), Bytes provisioned, copy_count, volume_group_name & protocol (scsi/nvme).' },
    { id: 'cmd-ibm-vcopy', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsvdiskcopy  body={"bytes": true}', apiPathSuffix: 'lsvdiskcopy|{"bytes": true}', targetFileName: 'volume_copies.json', feedsTabs: ['Volumes (VDisks) & Copies'], description: 'VDisk copies exposing actual thin/compressed used_capacity & real_capacity Bytes and Volume Mirroring sync.' },
    { id: 'cmd-ibm-vg', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'POST', commandOrPath: '/rest/v1/lsvolumegroup  body={}', apiPathSuffix: 'lsvolumegroup|{}', targetFileName: 'volume_groups.json', feedsTabs: ['Volumes (VDisks) & Copies'], description: 'Volume Groups, snapshot/replication policies & Safeguarded Copy enablement.' },
    { id: 'cmd-ibm-snap', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'POST', commandOrPath: '/rest/v1/lsvolumesnapshot  body={}', apiPathSuffix: 'lsvolumesnapshot|{}', targetFileName: 'volume_snapshots.json', paginationNotes: 'Safeguarded/Volume Snapshots (8.5+/9.x); gracefully skips if older 8.4/8.5 code returns 400/404.', feedsTabs: ['Cluster & Node Summary', 'Snapshots & FlashCopy'], description: 'Volume Snapshots & Safeguarded immutable copies linked to volumes & volume groups.' },
    { id: 'cmd-ibm-fcmap', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'POST', commandOrPath: '/rest/v1/lsfcmap  body={}', apiPathSuffix: 'lsfcmap|{}', targetFileName: 'flashcopy_maps.json', feedsTabs: ['Snapshots & FlashCopy'], description: 'Legacy & classic FlashCopy source/target mappings, state & progress.' },
    { id: 'cmd-ibm-host', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lshost  body={}', apiPathSuffix: 'lshost|{}', targetFileName: 'hosts.json', feedsTabs: ['Cluster & Node Summary', 'Hosts, Clusters & LUN Maps'], description: 'Configured hosts, protocols (scsi/fc-nvme/rdma-nvme), port counts & host_cluster bindings.' },
    { id: 'cmd-ibm-hc', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lshostcluster  body={}', apiPathSuffix: 'lshostcluster|{}', targetFileName: 'host_clusters.json', feedsTabs: ['Hosts, Clusters & LUN Maps'], description: 'Host clusters sharing shared VDisk mappings.' },
    { id: 'cmd-ibm-map', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lshostvdiskmap  body={}', apiPathSuffix: 'lshostvdiskmap|{}', targetFileName: 'host_vdisk_maps.json', feedsTabs: ['Volumes (VDisks) & Copies', 'Hosts, Clusters & LUN Maps'], description: 'Host-to-VDisk LUN masking map (SCSI_id LUN number, private/shared mapping_type).' },
    { id: 'cmd-ibm-fcport', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsportfc  body={}', apiPathSuffix: 'lsportfc|{}', targetFileName: 'fc_ports.json', feedsTabs: ['Cluster & Node Summary', 'Target Ports (FC / IP) & Fabric'], description: 'Fibre Channel target ports (Target WWPN 50050768..., speed, nportid, switch attachment).' },
    { id: 'cmd-ibm-ipport', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsportip  body={}', apiPathSuffix: 'lsportip|{}', targetFileName: 'ip_ports.json', feedsTabs: ['Target Ports (FC / IP) & Fabric'], description: 'Ethernet IP ports (IPv4, mask, VLAN, speed, iSCSI/NVMe-TCP & replication flags).' },
    { id: 'cmd-ibm-fabric', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/rest/v1/lsfabric  body={}', apiPathSuffix: 'lsfabric|{}', targetFileName: 'fabric_logins.json', feedsTabs: ['Hosts, Clusters & LUN Maps', 'Target Ports (FC / IP) & Fabric'], description: 'Live SAN fabric logins showing active/inactive host remote_wwpn -> target local_wwpn.' },
    { id: 'cmd-ibm-repl', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'migration', httpMethod: 'POST', commandOrPath: '/rest/v1/lsrcrelationship & /rest/v1/lsreplicationpolicy  body={}', apiPathSuffix: 'lsrcrelationship+lsreplicationpolicy|{}', targetFileName: 'replication.json', feedsTabs: ['Cluster & Node Summary', 'Replication & Unfixed Alerts'], description: 'Metro Mirror / Global Mirror relationships & Policy-Based Replication policies.' },
    { id: 'cmd-ibm-lic', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'POST', commandOrPath: '/rest/v1/lslicense & /rest/v1/lssystemstats  body={}', apiPathSuffix: 'lslicense+lssystemstats|{}', targetFileName: 'licenses.json', feedsTabs: ['Cluster & Node Summary', 'Licenses & Performance'], description: 'Licensed capacity entitlements plus live CPU, IOPS, MB/s & latency performance counters.' },
    { id: 'cmd-ibm-evt', method: 'ibm_sv_rest', kind: 'data', minUseCase: 'migration', httpMethod: 'POST', commandOrPath: '/rest/v1/lseventlog  body={"filtervalue": "fixed=no"}', apiPathSuffix: 'lseventlog|{"filtervalue": "fixed=no"}', targetFileName: 'event_log.json', feedsTabs: ['Replication & Unfixed Alerts'], description: 'Unfixed cluster alerts and hardware error codes.' },

    // 24 SSH CLI Commands (Bash 2-File Collector -> -delim , & -bytes -> .csv)
    { id: 'cmd-ibm-cli-sys', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lssystem -delim ,', targetFileName: 'lssystem.csv', cliOutputFileName: 'lssystem.csv', feedsTabs: ['Cluster & Node Summary', 'Storage Pools (MDisk Groups)'], description: 'Cluster ID, name, code_level & global capacity summary CSV.' },
    { id: 'cmd-ibm-cli-node', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsnode -delim ,', targetFileName: 'lsnode.csv', cliOutputFileName: 'lsnode.csv', feedsTabs: ['Cluster & Node Summary'], description: 'Node canisters, MTM, serials, IO groups & status CSV.' },
    { id: 'cmd-ibm-cli-enc', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsenclosure -delim ,', targetFileName: 'lsenclosure.csv', cliOutputFileName: 'lsenclosure.csv', feedsTabs: ['MDisks, Arrays & Drives'], description: 'Control & expansion enclosures CSV.' },
    { id: 'cmd-ibm-cli-can', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsenclosurecanister -delim ,', targetFileName: 'lsenclosurecanister.csv', cliOutputFileName: 'lsenclosurecanister.csv', feedsTabs: ['MDisks, Arrays & Drives'], description: 'Node canisters & firmware level CSV.' },
    { id: 'cmd-ibm-cli-psu', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsenclosurepsu -delim ,', targetFileName: 'lsenclosurepsu.csv', cliOutputFileName: 'lsenclosurepsu.csv', feedsTabs: ['MDisks, Arrays & Drives'], description: 'Power supply units status CSV.' },
    { id: 'cmd-ibm-cli-drive', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsdrive -bytes -delim ,', targetFileName: 'lsdrive.csv', cliOutputFileName: 'lsdrive.csv', feedsTabs: ['Cluster & Node Summary', 'MDisks, Arrays & Drives'], description: 'Physical FCM/SSD/HDD drives in raw Bytes CSV.' },
    { id: 'cmd-ibm-cli-array', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsarray -bytes -delim ,', targetFileName: 'lsarray.csv', cliOutputFileName: 'lsarray.csv', feedsTabs: ['MDisks, Arrays & Drives'], description: 'DRAID/RAID array MDisks in raw Bytes CSV.' },
    { id: 'cmd-ibm-cli-mdisk', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsmdisk -bytes -delim ,', targetFileName: 'lsmdisk.csv', cliOutputFileName: 'lsmdisk.csv', feedsTabs: ['MDisks, Arrays & Drives'], description: 'Internal vs external managed MDisks in raw Bytes CSV.' },
    { id: 'cmd-ibm-cli-pool', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsmdiskgrp -bytes -delim ,', targetFileName: 'lsmdiskgrp.csv', cliOutputFileName: 'lsmdiskgrp.csv', feedsTabs: ['Cluster & Node Summary', 'Storage Pools (MDisk Groups)'], description: 'Parent & Child MDisk groups in raw Bytes CSV.' },
    { id: 'cmd-ibm-cli-vdisk', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsvdisk -bytes -delim ,', targetFileName: 'lsvdisk.csv', cliOutputFileName: 'lsvdisk.csv', feedsTabs: ['Cluster & Node Summary', 'Volumes (VDisks) & Copies'], description: 'VDisk volumes in raw Bytes CSV.' },
    { id: 'cmd-ibm-cli-vcopy', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsvdiskcopy -bytes -delim ,', targetFileName: 'lsvdiskcopy.csv', cliOutputFileName: 'lsvdiskcopy.csv', feedsTabs: ['Volumes (VDisks) & Copies'], description: 'VDisk copy thin/compressed usage in raw Bytes CSV.' },
    { id: 'cmd-ibm-cli-vg', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'svcinfo lsvolumegroup -delim ,', targetFileName: 'lsvolumegroup.csv', cliOutputFileName: 'lsvolumegroup.csv', feedsTabs: ['Volumes (VDisks) & Copies'], description: 'Volume groups & Safeguarded policies CSV.' },
    { id: 'cmd-ibm-cli-snap', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'svcinfo lsvolumesnapshot -delim ,', targetFileName: 'lsvolumesnapshot.csv', cliOutputFileName: 'lsvolumesnapshot.csv', feedsTabs: ['Cluster & Node Summary', 'Snapshots & FlashCopy'], description: 'Safeguarded & volume snapshots CSV.' },
    { id: 'cmd-ibm-cli-fcmap', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'svcinfo lsfcmap -delim ,', targetFileName: 'lsfcmap.csv', cliOutputFileName: 'lsfcmap.csv', feedsTabs: ['Snapshots & FlashCopy'], description: 'FlashCopy maps CSV.' },
    { id: 'cmd-ibm-cli-host', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lshost -delim ,', targetFileName: 'lshost.csv', cliOutputFileName: 'lshost.csv', feedsTabs: ['Cluster & Node Summary', 'Hosts, Clusters & LUN Maps'], description: 'SAN hosts CSV.' },
    { id: 'cmd-ibm-cli-hc', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lshostcluster -delim ,', targetFileName: 'lshostcluster.csv', cliOutputFileName: 'lshostcluster.csv', feedsTabs: ['Hosts, Clusters & LUN Maps'], description: 'Host clusters CSV.' },
    { id: 'cmd-ibm-cli-map', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lshostvdiskmap -delim ,', targetFileName: 'lshostvdiskmap.csv', cliOutputFileName: 'lshostvdiskmap.csv', feedsTabs: ['Volumes (VDisks) & Copies', 'Hosts, Clusters & LUN Maps'], description: 'Host-to-VDisk LUN mappings CSV.' },
    { id: 'cmd-ibm-cli-fcport', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsportfc -delim ,', targetFileName: 'lsportfc.csv', cliOutputFileName: 'lsportfc.csv', feedsTabs: ['Cluster & Node Summary', 'Target Ports (FC / IP) & Fabric'], description: 'FC target ports & Target WWPNs CSV.' },
    { id: 'cmd-ibm-cli-ipport', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsportip -delim ,', targetFileName: 'lsportip.csv', cliOutputFileName: 'lsportip.csv', feedsTabs: ['Target Ports (FC / IP) & Fabric'], description: 'Ethernet / iSCSI / NVMe-TCP IP ports CSV.' },
    { id: 'cmd-ibm-cli-fabric', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'svcinfo lsfabric -delim ,', targetFileName: 'lsfabric.csv', cliOutputFileName: 'lsfabric.csv', feedsTabs: ['Hosts, Clusters & LUN Maps', 'Target Ports (FC / IP) & Fabric'], description: 'Active/inactive SAN fabric logins CSV.' },
    { id: 'cmd-ibm-cli-rep', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'svcinfo lsrcrelationship -delim ,', targetFileName: 'lsrcrelationship.csv', cliOutputFileName: 'lsrcrelationship.csv', feedsTabs: ['Cluster & Node Summary', 'Replication & Unfixed Alerts'], description: 'Metro/Global Mirror replication CSV.' },
    { id: 'cmd-ibm-cli-lic', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'svcinfo lslicense -delim ,', targetFileName: 'lslicense.csv', cliOutputFileName: 'lslicense.csv', feedsTabs: ['Cluster & Node Summary', 'Licenses & Performance'], description: 'Cluster licensed features CSV.' },
    { id: 'cmd-ibm-cli-stats', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'svcinfo lssystemstats -delim ,', targetFileName: 'lssystemstats.csv', cliOutputFileName: 'lssystemstats.csv', feedsTabs: ['Licenses & Performance'], description: 'System IOPS, MB/s & CPU stats CSV.' },
    { id: 'cmd-ibm-cli-evt', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'svcinfo lseventlog -filtervalue fixed=no -delim ,', targetFileName: 'lseventlog.csv', cliOutputFileName: 'lseventlog.csv', feedsTabs: ['Replication & Unfixed Alerts'], description: 'Unfixed cluster alerts CSV.' },

    // Web UI / Insights Manual Export
    {
      id: 'cmd-ibm-webui',
      method: 'web_ui',
      kind: 'data',
      minUseCase: 'infra',
      commandOrPath: 'FlashSystem Management GUI (https://192.0.2.85) / IBM Storage Insights -> Export CSV',
      targetFileName: 'ibm_sv_webui_export.csv',
      feedsTabs: [
        'Cluster & Node Summary',
        'Storage Pools (MDisk Groups)',
        'Volumes (VDisks) & Copies',
        'Snapshots & FlashCopy',
        'Hosts, Clusters & LUN Maps',
        'Target Ports (FC / IP) & Fabric',
        'MDisks, Arrays & Drives',
        'Replication & Unfixed Alerts',
        'Licenses & Performance',
      ],
      description: 'Manual GUI / IBM Storage Insights inventory CSV capture under Monitor role.',
    },
  ],

  syntheticFiles: [
    { id: 'sf-ibm-sys', fileName: 'system.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lssystem', description: 'Cluster identity, code_level 9.1.0.8 & capacity totals.', schemaHighlights: ['code_level', 'total_reduction_ratio'], content: IBM_SYNTH_SYSTEM },
    { id: 'sf-ibm-node', fileName: 'nodes.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsnode', description: 'Node canisters / SVC nodes, MTM & serials.', schemaHighlights: ['product_mtm', 'config_node'], content: IBM_SYNTH_NODES },
    { id: 'sf-ibm-enc', fileName: 'enclosures.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsenclosure', description: 'Control & expansion enclosures.', schemaHighlights: ['product_MTM', 'serial_number'], content: IBM_SYNTH_ENCLOSURES },
    { id: 'sf-ibm-can', fileName: 'enclosure_canisters.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsenclosurecanister', description: 'Node canisters & firmware level.', schemaHighlights: ['canister_id', 'firmware_level'], content: IBM_SYNTH_CANISTERS },
    { id: 'sf-ibm-psu', fileName: 'enclosure_psus.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsenclosurepsu', description: 'Power supply units.', schemaHighlights: ['PSU_id', 'status'], content: IBM_SYNTH_PSUS },
    { id: 'sf-ibm-drv', fileName: 'drives.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsdrive {"bytes":true}', description: 'FlashCore Modules / SSDs / HDDs in raw Bytes.', schemaHighlights: ['tech_type', 'capacity', 'firmware_level'], content: IBM_SYNTH_DRIVES },
    { id: 'sf-ibm-arr', fileName: 'arrays.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsarray {"bytes":true}', description: 'DRAID-6 arrays in raw Bytes.', schemaHighlights: ['raid_level', 'drive_count'], content: IBM_SYNTH_ARRAYS },
    { id: 'sf-ibm-mdisk', fileName: 'mdisks.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsmdisk {"bytes":true}', description: 'Internal vs external managed MDisks.', schemaHighlights: ['mode', 'ctrl_name'], content: IBM_SYNTH_MDISKS },
    { id: 'sf-ibm-pool', fileName: 'pools.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsmdiskgrp {"bytes":true}', description: 'Parent Pool (0) & Child Pool (1) in raw Bytes.', schemaHighlights: ['parent_mdisk_grp_id', 'capacity'], content: IBM_SYNTH_POOLS },
    { id: 'sf-ibm-vol', fileName: 'volumes.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsvdisk {"bytes":true}', description: 'Block VDisks in raw Bytes.', schemaHighlights: ['vdisk_UID', 'copy_count'], content: IBM_SYNTH_VOLUMES },
    { id: 'sf-ibm-vcopy', fileName: 'volume_copies.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsvdiskcopy {"bytes":true}', description: 'Thin/compressed copy capacity & Volume Mirroring sync.', schemaHighlights: ['used_capacity', 'real_capacity'], content: IBM_SYNTH_VOLUME_COPIES },
    { id: 'sf-ibm-vg', fileName: 'volume_groups.json', method: 'ibm_sv_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsvolumegroup', description: 'Volume Groups & Safeguarded policies.', schemaHighlights: ['snapshot_policy_name', 'safeguarded'], content: IBM_SYNTH_VOLUME_GROUPS },
    { id: 'sf-ibm-snap', fileName: 'volume_snapshots.json', method: 'ibm_sv_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsvolumesnapshot', description: 'Volume & Safeguarded snapshots.', schemaHighlights: ['safeguarded', 'state'], content: IBM_SYNTH_VOLUME_SNAPS },
    { id: 'sf-ibm-fcmap', fileName: 'flashcopy_maps.json', method: 'ibm_sv_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsfcmap', description: 'FlashCopy maps.', schemaHighlights: ['source_vdisk_name', 'status'], content: IBM_SYNTH_FCMAPS },
    { id: 'sf-ibm-host', fileName: 'hosts.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lshost', description: 'Hosts & protocol modes.', schemaHighlights: ['host_cluster_name', 'protocol'], content: IBM_SYNTH_HOSTS },
    { id: 'sf-ibm-hc', fileName: 'host_clusters.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lshostcluster', description: 'Host clusters.', schemaHighlights: ['host_count', 'mapping_count'], content: IBM_SYNTH_HOST_CLUSTERS },
    { id: 'sf-ibm-map', fileName: 'host_vdisk_maps.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lshostvdiskmap', description: 'Host-to-VDisk SCSI LUN mappings.', schemaHighlights: ['SCSI_id', 'mapping_type'], content: IBM_SYNTH_HOST_VDISK_MAPS },
    { id: 'sf-ibm-fcport', fileName: 'fc_ports.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsportfc', description: 'Target FC ports & Target WWPNs.', schemaHighlights: ['WWPN', 'port_speed'], content: IBM_SYNTH_FC_PORTS },
    { id: 'sf-ibm-ipport', fileName: 'ip_ports.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsportip', description: 'Ethernet / iSCSI / NVMe-TCP IP ports.', schemaHighlights: ['IP_address', 'vlan'], content: IBM_SYNTH_IP_PORTS },
    { id: 'sf-ibm-fabric', fileName: 'fabric_logins.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsfabric', description: 'Live FC fabric initiator logins.', schemaHighlights: ['remote_wwpn', 'state'], content: IBM_SYNTH_FABRIC },
    { id: 'sf-ibm-repl', fileName: 'replication.json', method: 'ibm_sv_rest', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lsrcrelationship + lsreplicationpolicy', description: 'Metro/Global Mirror & policy-based replication.', schemaHighlights: ['aux_cluster_name', 'state'], content: IBM_SYNTH_REPLICATION },
    { id: 'sf-ibm-lic', fileName: 'licenses.json', method: 'ibm_sv_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lslicense + lssystemstats', description: 'Licensed capacity & cluster IOPS/MBps/CPU stats.', schemaHighlights: ['lslicense', 'lssystemstats'], content: IBM_SYNTH_LICENSES },
    { id: 'sf-ibm-evt', fileName: 'event_log.json', method: 'ibm_sv_rest', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'POST :7443/rest/v1/lseventlog {"filtervalue":"fixed=no"}', description: 'Unfixed system & hardware alerts.', schemaHighlights: ['error_code', 'object_name'], content: IBM_SYNTH_EVENT_LOG },
    { id: 'sf-ibm-cdate', fileName: 'collection-date.json', method: 'ibm_sv_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'Collector UTC Metadata', description: 'UTC collection timestamp written by collect_ibm_sv_api.py.', schemaHighlights: ['rest_port', 'code_level'], content: IBM_SYNTH_COLLECTION_DATE },
    {
      id: 'sf-ibm-cli-sys',
      fileName: 'lssystem.csv',
      method: 'ssh_cli',
      minUseCase: 'infra',
      format: 'csv',
      sourceCommandOrPath: 'svcinfo lssystem -delim ,',
      description: 'Read-only SSH svcinfo lssystem CSV output.',
      schemaHighlights: ['name', 'code_level', 'product_name'],
      content: `id,name,code_level,product_name,total_reduction_ratio\n0000020420406801,IBM-FS5300-01,9.1.0.8,IBM FlashSystem 5300,3.05`,
    },
    {
      id: 'sf-ibm-cli-pool',
      fileName: 'lsmdiskgrp.csv',
      method: 'ssh_cli',
      minUseCase: 'infra',
      format: 'csv',
      sourceCommandOrPath: 'svcinfo lsmdiskgrp -bytes -delim ,',
      description: 'Read-only SSH svcinfo lsmdiskgrp -bytes CSV showing Parent vs Child Pool.',
      schemaHighlights: ['id', 'name', 'parent_mdisk_grp_id', 'capacity'],
      content: `id,name,parent_mdisk_grp_id,capacity,used_capacity,free_capacity\n0,Pool_FCM_NVMe_01,,35184372088832,13194139533312,21990232555520\n1,Pool_Child_SQL,0,4398046511104,2199023255552,2199023255552`,
    },
  ],

  reportTabs: [
    {
      reportName: 'Cluster & Node Summary',
      description:
        'Cluster hub for IBM-FS5300-01 (FlashSystem 5300, MTM 2072-4C4), Storage Virtualize 9.1.0.8, Node Canisters 1 & 2, Compression/Dedupe ratios & clickable drill-downs.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Cluster Name & ID',
      previewRows: [
        {
          'Cluster Name & ID': 'IBM-FS5300-01 (0000020420406801)',
          'Console IP & Product Name': '192.0.2.85:443 · IBM FlashSystem 5300',
          'Storage Virtualize Code Level': '9.1.0.8 (build 181.26.2610150000000)',
          'Compression, Dedupe & Reduction Ratio': 'Compression: yes · Dedupe: 2.10:1 · Total: 3.05:1',
          'Node / Canister Name, MTM & Serial': 'node1 (2072-4C4, 7826N01) · node2 (2072-4C4, 7826N02)',
          'Node Status, Config Node & I/O Group': 'online / Config: yes (node1) · io_grp0',
          'Storage Pools Count': '1 Parent / 1 Child Pool ->',
          'Volumes (VDisks) Count': '2 Volumes (2.0 / 4.0 TiB) ->',
          'Snapshots & FlashCopy Count': '1 Safeguarded Snap / 1 FCMap ->',
          'Hosts & Clusters Count': '1 Cluster / 2 Hosts ->',
          'Target Ports Count': '2 FC / 1 IP Port ->',
          'MDisks, Arrays & Drives Count': '1 Enclosure / 1 DRAID Array / 2 Drives ->',
          'Replication & Alerts Count': '1 Repl Session / 1 Unfixed Event ->',
          'Licenses & Performance': 'Compression + SGC · 30,550 IOPS ->',
          'EOL & Advisory Status': '9.1.0.8 LTS Active ->',
        },
      ],
    },
    {
      reportName: 'Storage Pools (MDisk Groups)',
      description:
        'Parent vs Child Pool hierarchy (parent_mdisk_grp_id), raw Bytes capacities ({"bytes": true}), overallocation %, compression & encryption.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Pool ID & Name',
      previewRows: [
        {
          'Pool ID & Name': '0 · Pool_FCM_NVMe_01',
          'Pool Hierarchy (Parent vs Child — Dedupe Guard!)': 'Parent Pool (parent_mdisk_grp_id="") · Include in Physical Sum',
          'Status, MDisk & VDisk Count': 'online · 1 MDisk · 2 VDisks',
          'Total / Used / Free / Virtual (Bytes)': '35,184,372,088,832 B / 13,194,139,533,312 B / 21,990,232,555,520 B / 6,597,069,766,656 B',
          'Overallocation % & Data Reduction / Encryption': '18% · Data Reduction: yes · Encryption: yes',
          'Parent Cluster Hub': 'IBM-FS5300-01 ->',
        },
        {
          'Pool ID & Name': '1 · Pool_Child_SQL',
          'Pool Hierarchy (Parent vs Child — Dedupe Guard!)': 'Child Pool (parent_mdisk_grp_id="0") · EXCLUDE from Physical Sum!',
          'Status, MDisk & VDisk Count': 'online · 0 MDisks · 1 VDisk',
          'Total / Used / Free / Virtual (Bytes)': '4,398,046,511,104 B / 2,199,023,255,552 B / 2,199,023,255,552 B / 2,199,023,255,552 B',
          'Overallocation % & Data Reduction / Encryption': '50% · Data Reduction: yes · Encryption: yes',
          'Parent Cluster Hub': 'IBM-FS5300-01 ->',
        },
      ],
    },
    {
      reportName: 'Volumes (VDisks) & Copies',
      description:
        'VDisks, 32-hex vdisk_UID, Pool, Protocol, Provisioned Bytes, Actual Thin/Compressed Used & Real Bytes from lsvdiskcopy, Copy Count, Volume Group & Host LUN map.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Volume ID & Name',
      previewRows: [
        {
          'Volume ID & Name': '0 · VOL-VMFS-01',
          'vdisk_UID, I/O Group & Status': '60050768108001234000000000000001 · io_grp0 · online',
          'Pool Name & Protocol': 'Pool_FCM_NVMe_01 (scsi) ->',
          'Provisioned Capacity (Bytes)': '4,398,046,511,104 B (4.0 TiB)',
          'Copy Used & Real Capacity (Bytes from lsvdiskcopy)': 'Used: 1,932,735,283,200 B / Real: 2,199,023,255,552 B',
          'Copy Count & Thin/Compressed/Deduped Flags': '1 Copy · SE: yes · Comp: yes · Dedupe: yes',
          'Volume Group & Policy': 'VG-VMWARE-01 (Safeguarded: yes)',
          'Mapped Host / Cluster & SCSI_id (LUN ID)': 'HC-ESXI-PROD / ESXI-PROD-01 (SCSI_id 0) ->',
        },
        {
          'Volume ID & Name': '1 · VOL-SQL-01',
          'vdisk_UID, I/O Group & Status': '60050768108001234000000000000002 · io_grp0 · online',
          'Pool Name & Protocol': 'Pool_Child_SQL (scsi) ->',
          'Provisioned Capacity (Bytes)': '2,199,023,255,552 B (2.0 TiB)',
          'Copy Used & Real Capacity (Bytes from lsvdiskcopy)': 'Used: 1,099,511,627,776 B / Real: 1,319,413,953,331 B',
          'Copy Count & Thin/Compressed/Deduped Flags': '2 Copies (Mirrored) · SE: yes · Comp: yes · Dedupe: yes',
          'Volume Group & Policy': 'VG-SQL-01',
          'Mapped Host / Cluster & SCSI_id (LUN ID)': 'SQL-PROD-01 (SCSI_id 1) ->',
        },
      ],
    },
    {
      reportName: 'Snapshots & FlashCopy',
      description:
        'Modern Safeguarded / Volume Snapshots (lsvolumesnapshot) alongside classic FlashCopy maps (lsfcmap), source volumes, safeguarded state & copy progress.',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Snapshot / FCMap Name',
      previewRows: [
        {
          'Snapshot / FCMap Name': 'SNAP-VMFS-01-SG',
          'Type & Safeguarded Flag': 'Volume Snapshot · Safeguarded: yes',
          'Source Volume & Volume Group': 'VOL-VMFS-01 (VG-VMWARE-01) ->',
          'Created Timestamp': '2026-12-03 03:00:00',
          'State & FlashCopy Map Details': 'active | Classic FCMap: fcmap_sql_01 (VOL-SQL-01 -> idle_or_copied 100%)',
        },
      ],
    },
    {
      reportName: 'Hosts, Clusters & LUN Maps',
      description:
        'Host Clusters (HC-ESXI-PROD), Hosts (ESXI-PROD-01 / SQL-PROD-01), Protocols (SCSI/NVMe), Active lsfabric Initiator WWPNs & Mapped VDisk SCSI_id LUN IDs.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Host Name',
      previewRows: [
        {
          'Host Name': 'ESXI-PROD-01 (id 0)',
          'Host Cluster Name & Status': 'HC-ESXI-PROD · online',
          'Host Protocol & Port Count': 'scsi · 2 Ports',
          'Logged-In Initiator WWPN & Fabric State (lsfabric)': '21000024FF31D001 (active -> node1 port 1) ->',
          'Mapped Volume, SCSI_id (LUN) & Mapping Type': 'VOL-VMFS-01 (SCSI_id 0 · shared) ->',
        },
        {
          'Host Name': 'SQL-PROD-01 (id 1)',
          'Host Cluster Name & Status': 'Standalone Host · online',
          'Host Protocol & Port Count': 'scsi · 2 Ports',
          'Logged-In Initiator WWPN & Fabric State (lsfabric)': '21000024FF31D002 (active -> node2 port 1) ->',
          'Mapped Volume, SCSI_id (LUN) & Mapping Type': 'VOL-SQL-01 (SCSI_id 1 · private) ->',
        },
      ],
    },
    {
      reportName: 'Target Ports (FC / IP) & Fabric',
      description:
        'Node Target FC Ports (Target WWPN 50050768...), Ethernet / iSCSI / NVMe-TCP IP Ports, Speeds, VLAN IDs & Live SAN Fabric Initiator Logins.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Node & Port ID',
      previewRows: [
        {
          'Node & Port ID': 'node1 · FC Port 1',
          'Protocol & Target WWPN / IPv4 & VLAN': 'FC · 5005076810110001',
          'Link Status, Speed & Attachment': 'active · 32Gb · switch (nportid 010200)',
          'Logged-In Initiator WWPNs (lsfabric)': '1 active login (21000024FF31D001 -> ESXI-PROD-01)',
        },
        {
          'Node & Port ID': 'node1 · IP Port 1 (Eth)',
          'Protocol & Target WWPN / IPv4 & VLAN': 'iSCSI / Host IP · 192.0.2.185 /24 (VLAN 110)',
          'Link Status, Speed & Attachment': 'configured · 25Gb/s (GW 192.0.2.1)',
          'Logged-In Initiator WWPNs (lsfabric)': 'Host iSCSI / NVMe-TCP Target',
        },
      ],
    },
    {
      reportName: 'MDisks, Arrays & Drives',
      description:
        'Control/Expansion Enclosures, Canisters & PSUs, DRAID Arrays, Internal vs External Managed MDisks (mode=array vs managed!), and Physical FCM Drives.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Enclosure / Drive / MDisk ID',
      previewRows: [
        {
          'Enclosure / Drive / MDisk ID': 'Enc 1 · Slot 1 (drive 0)',
          'Enclosure MTM, Serial, Canisters & PSUs': '2072-4C4 (7826001) · 2/2 Canisters · 2/2 PSUs (AC 240V)',
          'Canister Status & Firmware Level': 'Canister 1 (node1): online · FW 9.1.0.8 / Canister 2 (node2): online · FW 9.1.0.8',
          'PSU Status & Input Power': 'PSU 1: online (AC 240V) · PSU 2: online (AC 240V)',
          'RAID Array & Level (lsarray)': 'mdisk0 · draid6 (10 drives, strip 256 KiB)',
          'MDisk Mode (Internal Array vs External Virtualized!)': 'mode=array (Internal · Pool_FCM_NVMe_01 · Encrypt: yes) ->',
          'Drive Tech Type, Raw Capacity (Bytes) & Use': 'tier0_flash · 4,800,000,000,000 B · member',
          'Drive Vendor, Product, Serial & Firmware': 'IBM FlashCore Module 4 (FCM260001 · FW 3120)',
        },
      ],
    },
    {
      reportName: 'Replication & Unfixed Alerts',
      description:
        'Metro/Global Mirror & Policy-Based Replication sessions (sync state & progress) alongside Unfixed Event Log Alerts (fixed=no).',
      minUseCase: 'migration',
      isGeneralSheet: false,
      keyColumn: 'Relationship / Event ID',
      previewRows: [
        {
          'Relationship / Event ID': 'rcrel_vmfs_01 (id 0)',
          'Master VDisk -> Aux Cluster & Aux VDisk': 'VOL-VMFS-01 -> IBM-FS5300-DR02 (VOL-VMFS-01-DR)',
          'Copy Type, State & Sync Progress %': 'global · consistent_synchronized (100% · Policy: POL-ASYNC-DR)',
          'Unfixed Alert Timestamp, Error Code & Object': '261203041000 · Code 1692 · drive1',
          'Unfixed Alert Description': 'Sample informational event: Drive spare verification notice.',
        },
      ],
    },
    {
      reportName: 'Licenses & Performance',
      description:
        'Licensed capacity entitlements (lslicense) and cluster-wide performance counters (CPU %, Read/Write IOPS, MB/s, Latency ms from lssystemstats).',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Feature / Stat Metric',
      previewRows: [
        {
          'Feature / Stat Metric': 'FlashSystem 5300 Base + Compression / Safeguarded Copy',
          'Licensed Capacity': '64 TB Licensed Entitlement',
          'CPU Utilization % (compression_cpu_pc)': '18%',
          'Read / Write IOPS (vdisk_r_io / vdisk_w_io)': '22,400 R / 8,150 W (30,550 Total IOPS)',
          'Read / Write Throughput (MB/s) & Avg Latency (ms)': '940 R / 320 W MB/s · 0.32 ms R / 0.45 ms W',
        },
      ],
    },
    {
      reportName: 'Vulnerabilities & EOL',
      description:
        'External Master DB joined on Product MTM (FlashSystem 5045/5300/5600/7300/SVC) + Storage Virtualize Code Level: LTS vs 8.4.0 EOS / 8.5.0 cutoff & PSIRT CVEs.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Product MTM & Code Level',
      previewRows: [
        {
          'Product MTM & Code Level': 'IBM FlashSystem 5300 (2072-4C4) · SV 9.1.0.8',
          'Hardware End of Support (EOS) Status': 'Active Flagship (Legacy 5010/V5010E/DH8 capped at 8.5)',
          'LTS vs Non-LTS Track Status (ssg1S1005283)': '9.1.0.8 Oct 2026 LTS · 8.7.0.14 Oct 2026 LTS · 8.4.0.x EOS Passed',
          'IBM PSIRT / CVE Severity Counts': 'External Master DB Lookup on MTM + code_level',
        },
      ],
    },
  ],

  reportHeaders: [
    // Sheet 1: Cluster & Node Summary
    { id: 'ibm-s1-clu', reportName: 'Cluster & Node Summary', mainColumnName: 'Cluster Identity', columnName: 'Cluster Name & ID', rawFieldPath: 'name + " (" + id + ")"', cliFieldPath: 'svcinfo lssystem -> name / id', webUiFieldPath: 'Monitoring -> System -> Name / ID', fileName: 'system.json', cliFileName: 'lssystem.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Cluster identifier.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s1-prod', reportName: 'Cluster & Node Summary', mainColumnName: 'Cluster Identity', columnName: 'Console IP & Product Name', rawFieldPath: 'console_IP + " · " + product_name', cliFieldPath: 'svcinfo lssystem -> console_IP / product_name', webUiFieldPath: 'Monitoring -> System -> IP / Product', fileName: 'system.json', cliFileName: 'lssystem.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Management IP (port 7443 for REST / 443 GUI).', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s1-code', reportName: 'Cluster & Node Summary', mainColumnName: 'Software & Efficiency', columnName: 'Storage Virtualize Code Level', rawFieldPath: 'code_level', cliFieldPath: 'svcinfo lssystem -> code_level', webUiFieldPath: 'Settings -> System -> Code Level', fileName: 'system.json', cliFileName: 'lssystem.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Joins External IBM Lifecycle DB (ssg1S1005283).', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s1-drr', reportName: 'Cluster & Node Summary', mainColumnName: 'Software & Efficiency', columnName: 'Compression, Dedupe & Reduction Ratio', rawFieldPath: 'compression_active + " / " + dedupe_ratio + " / " + total_reduction_ratio', cliFieldPath: 'svcinfo lssystem -> compression_active / dedupe_ratio / total_reduction_ratio', webUiFieldPath: 'Dashboard -> Capacity Savings', fileName: 'system.json', cliFileName: 'lssystem.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Ratio', logicsIfAny: 'Cluster-wide inline reduction ratios.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s1-node', reportName: 'Cluster & Node Summary', mainColumnName: 'Nodes / Canisters', columnName: 'Node / Canister Name, MTM & Serial', rawFieldPath: 'name + " (" + product_mtm + ", " + serial_number + ")"', cliFieldPath: 'svcinfo lsnode -> name / product_mtm / serial_number', webUiFieldPath: 'Monitoring -> System -> Nodes', fileName: 'nodes.json', cliFileName: 'lsnode.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'MTM joins External Hardware EOL DB.', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s1-nst', reportName: 'Cluster & Node Summary', mainColumnName: 'Nodes / Canisters', columnName: 'Node Status, Config Node & I/O Group', rawFieldPath: 'status + " / Config=" + config_node + " · " + IO_group_name', cliFieldPath: 'svcinfo lsnode -> status / config_node / IO_group_name', webUiFieldPath: 'Monitoring -> System -> Config Node / IO Group', fileName: 'nodes.json', cliFileName: 'lsnode.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Identifies active config node & I/O group pair.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s1-cnt-pool', reportName: 'Cluster & Node Summary', mainColumnName: 'Inventory Counts', columnName: 'Storage Pools Count', rawFieldPath: 'COUNT(pools where parent_mdisk_grp_id == "")', cliFieldPath: 'COUNT(lsmdiskgrp)', webUiFieldPath: 'Pools -> Pools count', fileName: 'pools.json', cliFileName: 'lsmdiskgrp.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Storage Pools (MDisk Groups).', clickable: 'Storage Pools (MDisk Groups)', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'ibm-s1-cnt-vol', reportName: 'Cluster & Node Summary', mainColumnName: 'Inventory Counts', columnName: 'Volumes (VDisks) Count', rawFieldPath: 'COUNT(volumes.json)', cliFieldPath: 'COUNT(lsvdisk)', webUiFieldPath: 'Volumes -> Volumes count', fileName: 'volumes.json', cliFileName: 'lsvdisk.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Volumes (VDisks) & Copies.', clickable: 'Volumes (VDisks) & Copies', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'ibm-s1-cnt-snap', reportName: 'Cluster & Node Summary', mainColumnName: 'Inventory Counts', columnName: 'Snapshots & FlashCopy Count', rawFieldPath: 'COUNT(volume_snapshots) + COUNT(flashcopy_maps)', cliFieldPath: 'COUNT(lsvolumesnapshot + lsfcmap)', webUiFieldPath: 'Volumes -> Snapshots & FlashCopy', fileName: 'volume_snapshots.json', cliFileName: 'lsvolumesnapshot.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Snapshots & FlashCopy.', clickable: 'Snapshots & FlashCopy', depth: 'full', minUseCase: 'pre_migration', sourceType: 'derived' },
    { id: 'ibm-s1-cnt-host', reportName: 'Cluster & Node Summary', mainColumnName: 'Inventory Counts', columnName: 'Hosts & Clusters Count', rawFieldPath: 'COUNT(hosts.json)', cliFieldPath: 'COUNT(lshost)', webUiFieldPath: 'Hosts -> Hosts count', fileName: 'hosts.json', cliFileName: 'lshost.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Hosts, Clusters & LUN Maps.', clickable: 'Hosts, Clusters & LUN Maps', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'ibm-s1-cnt-port', reportName: 'Cluster & Node Summary', mainColumnName: 'Inventory Counts', columnName: 'Target Ports Count', rawFieldPath: 'COUNT(fc_ports) + COUNT(ip_ports)', cliFieldPath: 'COUNT(lsportfc + lsportip)', webUiFieldPath: 'Ports count', fileName: 'fc_ports.json', cliFileName: 'lsportfc.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Target Ports (FC / IP) & Fabric.', clickable: 'Target Ports (FC / IP) & Fabric', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'ibm-s1-cnt-hw', reportName: 'Cluster & Node Summary', mainColumnName: 'Inventory Counts', columnName: 'MDisks, Arrays & Drives Count', rawFieldPath: 'COUNT(drives.json)', cliFieldPath: 'COUNT(lsdrive)', webUiFieldPath: 'Pools -> Internal Storage -> Drives', fileName: 'drives.json', cliFileName: 'lsdrive.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens MDisks, Arrays & Drives.', clickable: 'MDisks, Arrays & Drives', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },
    { id: 'ibm-s1-cnt-rep', reportName: 'Cluster & Node Summary', mainColumnName: 'Inventory Counts', columnName: 'Replication & Alerts Count', rawFieldPath: 'COUNT(replication.lsrcrelationship) + COUNT(event_log)', cliFieldPath: 'COUNT(lsrcrelationship + lseventlog)', webUiFieldPath: 'Copy Services & Events', fileName: 'replication.json', cliFileName: 'lsrcrelationship.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Opens Replication & Unfixed Alerts.', clickable: 'Replication & Unfixed Alerts', depth: 'full', minUseCase: 'migration', sourceType: 'derived' },
    { id: 'ibm-s1-cnt-lic', reportName: 'Cluster & Node Summary', mainColumnName: 'Entitlement & Perf', columnName: 'Licenses & Performance', rawFieldPath: 'lslicense + lssystemstats', cliFieldPath: 'svcinfo lslicense + lssystemstats', webUiFieldPath: 'Settings -> Licenses & Monitoring -> Perf', fileName: 'licenses.json', cliFileName: 'lslicense.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Licenses & Performance.', clickable: 'Licenses & Performance', depth: 'full', minUseCase: 'pre_migration', sourceType: 'derived' },
    { id: 'ibm-s1-cnt-eol', reportName: 'Cluster & Node Summary', mainColumnName: 'Lifecycle Status', columnName: 'EOL & Advisory Status', rawFieldPath: 'External Master DB (MTM + code_level)', cliFieldPath: 'External Master DB', webUiFieldPath: 'External Master DB', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'String', logicsIfAny: 'Opens Vulnerabilities & EOL.', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'external_db' },

    // Sheet 2: Storage Pools (MDisk Groups)
    { id: 'ibm-s2-id', reportName: 'Storage Pools (MDisk Groups)', mainColumnName: 'Pool Identity', columnName: 'Pool ID & Name', rawFieldPath: 'id + " · " + name', cliFieldPath: 'svcinfo lsmdiskgrp -bytes -> id / name', webUiFieldPath: 'Pools -> Name', fileName: 'pools.json', cliFileName: 'lsmdiskgrp.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Unique MDisk Group ID & Name.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s2-hier', reportName: 'Storage Pools (MDisk Groups)', mainColumnName: 'Deduplication Guard', columnName: 'Pool Hierarchy (Parent vs Child — Dedupe Guard!)', rawFieldPath: 'parent_mdisk_grp_id === "" ? "Parent Pool" : "Child of " + parent_mdisk_grp_id', cliFieldPath: 'svcinfo lsmdiskgrp -bytes -> parent_mdisk_grp_id', webUiFieldPath: 'Pools -> Parent Pool', fileName: 'pools.json', cliFileName: 'lsmdiskgrp.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'CRITICAL: Sum ONLY Parent Pools (parent_mdisk_grp_id == "")!', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s2-cnt', reportName: 'Storage Pools (MDisk Groups)', mainColumnName: 'Membership', columnName: 'Status, MDisk & VDisk Count', rawFieldPath: 'status + " · " + mdisk_count + " / " + vdisk_count', cliFieldPath: 'svcinfo lsmdiskgrp -bytes -> status / mdisk_count / vdisk_count', webUiFieldPath: 'Pools -> Status / Volumes', fileName: 'pools.json', cliFileName: 'lsmdiskgrp.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Child pools show 0 MDisks.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s2-cap', reportName: 'Storage Pools (MDisk Groups)', mainColumnName: 'Capacity (Bytes)', columnName: 'Total / Used / Free / Virtual (Bytes)', rawFieldPath: 'capacity / used_capacity / free_capacity / virtual_capacity', cliFieldPath: 'svcinfo lsmdiskgrp -bytes -> capacity / used / free / virtual', webUiFieldPath: 'Pools -> Capacity / Used / Free', fileName: 'pools.json', cliFileName: 'lsmdiskgrp.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Collected via {"bytes": true}; divide by 1024^3 = GiB.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s2-drr', reportName: 'Storage Pools (MDisk Groups)', mainColumnName: 'Savings & Encryption', columnName: 'Overallocation % & Data Reduction / Encryption', rawFieldPath: 'overallocation + "% · " + data_reduction + " / " + encryption', cliFieldPath: 'svcinfo lsmdiskgrp -bytes -> overallocation / data_reduction / encryption', webUiFieldPath: 'Pools -> Over-allocation / Encryption', fileName: 'pools.json', cliFileName: 'lsmdiskgrp.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Percent', logicsIfAny: 'Tracks DRP & encryption-at-rest state.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s2-hub', reportName: 'Storage Pools (MDisk Groups)', mainColumnName: 'Navigation', columnName: 'Parent Cluster Hub', rawFieldPath: 'system.json -> name', cliFieldPath: 'svcinfo lssystem -> name', webUiFieldPath: 'Monitoring -> System', fileName: 'system.json', cliFileName: 'lssystem.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Links back to Cluster & Node Summary.', clickable: 'Cluster & Node Summary', depth: 'general', minUseCase: 'infra', sourceType: 'derived' },

    // Sheet 3: Volumes (VDisks) & Copies
    { id: 'ibm-s3-id', reportName: 'Volumes (VDisks) & Copies', mainColumnName: 'Volume Identity', columnName: 'Volume ID & Name', rawFieldPath: 'id + " · " + name', cliFieldPath: 'svcinfo lsvdisk -bytes -> id / name', webUiFieldPath: 'Volumes -> Name', fileName: 'volumes.json', cliFileName: 'lsvdisk.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'VDisk identifier.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s3-uid', reportName: 'Volumes (VDisks) & Copies', mainColumnName: 'SCSI Identity', columnName: 'vdisk_UID, I/O Group & Status', rawFieldPath: 'vdisk_UID + " · " + IO_group_name + " · " + status', cliFieldPath: 'svcinfo lsvdisk -bytes -> vdisk_UID / IO_group_name / status', webUiFieldPath: 'Volumes -> UID / IO Group', fileName: 'volumes.json', cliFileName: 'lsvdisk.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: '60050768* NAA matches ESXi/OS multipathing.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s3-pool', reportName: 'Volumes (VDisks) & Copies', mainColumnName: 'Placement', columnName: 'Pool Name & Protocol', rawFieldPath: 'mdisk_grp_name + " (" + protocol + ")"', cliFieldPath: 'svcinfo lsvdisk -bytes -> mdisk_grp_name / protocol', webUiFieldPath: 'Volumes -> Pool / Protocol', fileName: 'volumes.json', cliFileName: 'lsvdisk.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Storage Pools (MDisk Groups).', clickable: 'Storage Pools (MDisk Groups)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s3-cap', reportName: 'Volumes (VDisks) & Copies', mainColumnName: 'Provisioned (Bytes)', columnName: 'Provisioned Capacity (Bytes)', rawFieldPath: 'capacity', cliFieldPath: 'svcinfo lsvdisk -bytes -> capacity', webUiFieldPath: 'Volumes -> Capacity', fileName: 'volumes.json', cliFileName: 'lsvdisk.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Requested via {"bytes": true}.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s3-copyused', reportName: 'Volumes (VDisks) & Copies', mainColumnName: 'Actual Copy Usage (Bytes)', columnName: 'Copy Used & Real Capacity (Bytes from lsvdiskcopy)', rawFieldPath: 'used_capacity + " / " + real_capacity', cliFieldPath: 'svcinfo lsvdiskcopy -bytes -> used_capacity / real_capacity', webUiFieldPath: 'Volumes -> Used Capacity', fileName: 'volume_copies.json', cliFileName: 'lsvdiskcopy.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Actual thin/compressed Bytes come from lsvdiskcopy.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s3-copyflags', reportName: 'Volumes (VDisks) & Copies', mainColumnName: 'Mirror & Reduction Flags', columnName: 'Copy Count & Thin/Compressed/Deduped Flags', rawFieldPath: 'copy_count + " · se=" + se_copy + " · comp=" + compressed_copy', cliFieldPath: 'svcinfo lsvdiskcopy -bytes -> se_copy / compressed_copy / deduplicated_copy', webUiFieldPath: 'Volumes -> Copies', fileName: 'volume_copies.json', cliFileName: 'lsvdiskcopy.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'copy_count == 2 indicates Volume Mirroring.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s3-vg', reportName: 'Volumes (VDisks) & Copies', mainColumnName: 'Volume Group', columnName: 'Volume Group & Policy', rawFieldPath: 'volume_groups.name + " (Safeguarded=" + safeguarded + ")"', cliFieldPath: 'svcinfo lsvolumegroup -> name / safeguarded', webUiFieldPath: 'Volumes -> Volume Groups', fileName: 'volume_groups.json', cliFileName: 'lsvolumegroup.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Links snapshot & replication policies.', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s3-map', reportName: 'Volumes (VDisks) & Copies', mainColumnName: 'Host Mapping', columnName: 'Mapped Host / Cluster & SCSI_id (LUN ID)', rawFieldPath: 'host_cluster_name + " / " + name + " (SCSI_id " + SCSI_id + ")"', cliFieldPath: 'svcinfo lshostvdiskmap -> name / SCSI_id', webUiFieldPath: 'Volumes -> Host Mappings', fileName: 'host_vdisk_maps.json', cliFileName: 'lshostvdiskmap.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Hosts, Clusters & LUN Maps.', clickable: 'Hosts, Clusters & LUN Maps', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 4: Snapshots & FlashCopy
    { id: 'ibm-s4-name', reportName: 'Snapshots & FlashCopy', mainColumnName: 'Snapshot Identity', columnName: 'Snapshot / FCMap Name', rawFieldPath: 'lsvolumesnapshot.snapshot_name || lsfcmap.name', cliFieldPath: 'svcinfo lsvolumesnapshot -> snapshot_name', webUiFieldPath: 'Volumes -> Snapshots / FlashCopy', fileName: 'volume_snapshots.json', cliFileName: 'lsvolumesnapshot.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Combines Volume Snapshots & FlashCopy Maps.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s4-sg', reportName: 'Snapshots & FlashCopy', mainColumnName: 'Protection Mode', columnName: 'Type & Safeguarded Flag', rawFieldPath: 'safeguarded', cliFieldPath: 'svcinfo lsvolumesnapshot -> safeguarded', webUiFieldPath: 'Volumes -> Safeguarded Copy', fileName: 'volume_snapshots.json', cliFileName: 'lsvolumesnapshot.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'Immutable Safeguarded Copy flag.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s4-src', reportName: 'Snapshots & FlashCopy', mainColumnName: 'Source Volume', columnName: 'Source Volume & Volume Group', rawFieldPath: 'volume_name + " (" + volume_group_name + ")"', cliFieldPath: 'svcinfo lsvolumesnapshot -> volume_name / volume_group_name', webUiFieldPath: 'Volumes -> Source', fileName: 'volume_snapshots.json', cliFileName: 'lsvolumesnapshot.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Volumes (VDisks) & Copies.', clickable: 'Volumes (VDisks) & Copies', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s4-time', reportName: 'Snapshots & FlashCopy', mainColumnName: 'Timestamp', columnName: 'Created Timestamp', rawFieldPath: 'time', cliFieldPath: 'svcinfo lsvolumesnapshot -> time', webUiFieldPath: 'Volumes -> Created Time', fileName: 'volume_snapshots.json', cliFileName: 'lsvolumesnapshot.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Date', logicsIfAny: 'YYMMDDHHMMSS formatted snapshot time.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s4-fcmap', reportName: 'Snapshots & FlashCopy', mainColumnName: 'FlashCopy Maps', columnName: 'State & FlashCopy Map Details', rawFieldPath: 'lsfcmap.name + " (" + status + ", " + progress + "%)"', cliFieldPath: 'svcinfo lsfcmap -> name / status / progress', webUiFieldPath: 'Copy Services -> FlashCopy Mappings', fileName: 'flashcopy_maps.json', cliFileName: 'lsfcmap.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Captures legacy clone/snapshot FlashCopy state.', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 5: Hosts, Clusters & LUN Maps
    { id: 'ibm-s5-host', reportName: 'Hosts, Clusters & LUN Maps', mainColumnName: 'Host Identity', columnName: 'Host Name', rawFieldPath: 'name + " (id " + id + ")"', cliFieldPath: 'svcinfo lshost -> name / id', webUiFieldPath: 'Hosts -> Name', fileName: 'hosts.json', cliFileName: 'lshost.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'SAN host entry.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s5-hc', reportName: 'Hosts, Clusters & LUN Maps', mainColumnName: 'Host Clustering', columnName: 'Host Cluster Name & Status', rawFieldPath: 'host_clusters.name + " · " + status', cliFieldPath: 'svcinfo lshostcluster -> name / status', webUiFieldPath: 'Hosts -> Host Clusters', fileName: 'host_clusters.json', cliFileName: 'lshostcluster.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Identifies shared cluster host mappings.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s5-proto', reportName: 'Hosts, Clusters & LUN Maps', mainColumnName: 'Protocol', columnName: 'Host Protocol & Port Count', rawFieldPath: 'protocol + " · " + port_count', cliFieldPath: 'svcinfo lshost -> protocol / port_count', webUiFieldPath: 'Hosts -> Protocol', fileName: 'hosts.json', cliFileName: 'lshost.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'scsi vs fc-nvme / rdma-nvme.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s5-fab', reportName: 'Hosts, Clusters & LUN Maps', mainColumnName: 'Fabric Logins', columnName: 'Logged-In Initiator WWPN & Fabric State (lsfabric)', rawFieldPath: 'remote_wwpn + " (" + state + " -> " + node_name + ")"', cliFieldPath: 'svcinfo lsfabric -> remote_wwpn / state / local_port', webUiFieldPath: 'Hosts -> Ports -> Logged In', fileName: 'fabric_logins.json', cliFileName: 'lsfabric.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Target Ports (FC / IP) & Fabric.', clickable: 'Target Ports (FC / IP) & Fabric', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s5-map', reportName: 'Hosts, Clusters & LUN Maps', mainColumnName: 'LUN Mapping', columnName: 'Mapped Volume, SCSI_id (LUN) & Mapping Type', rawFieldPath: 'vdisk_name + " (SCSI_id " + SCSI_id + " · " + mapping_type + ")"', cliFieldPath: 'svcinfo lshostvdiskmap -> vdisk_name / SCSI_id / mapping_type', webUiFieldPath: 'Hosts -> Volume Mappings', fileName: 'host_vdisk_maps.json', cliFileName: 'lshostvdiskmap.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Opens Volumes (VDisks) & Copies.', clickable: 'Volumes (VDisks) & Copies', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 6: Target Ports (FC / IP) & Fabric
    { id: 'ibm-s6-id', reportName: 'Target Ports (FC / IP) & Fabric', mainColumnName: 'Port Location', columnName: 'Node & Port ID', rawFieldPath: 'node_name + " · Port " + port_id', cliFieldPath: 'svcinfo lsportfc & lsportip -> node_name / port_id', webUiFieldPath: 'Ports -> FC / Ethernet Ports', fileName: 'fc_ports.json', cliFileName: 'lsportfc.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Node and port location.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s6-addr', reportName: 'Target Ports (FC / IP) & Fabric', mainColumnName: 'Target WWPN / IP', columnName: 'Protocol & Target WWPN / IPv4 & VLAN', rawFieldPath: 'fc_ports.WWPN || (ip_ports.IP_address + " VLAN " + vlan)', cliFieldPath: 'svcinfo lsportfc -> WWPN / lsportip -> IP_address / vlan', webUiFieldPath: 'Ports -> WWPN / IP Address', fileName: 'ip_ports.json', cliFileName: 'lsportip.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Target WWPN joins Brocade/Cisco zones & lsfabric.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s6-spd', reportName: 'Target Ports (FC / IP) & Fabric', mainColumnName: 'Link & Speed', columnName: 'Link Status, Speed & Attachment', rawFieldPath: 'status + " · " + port_speed + " · " + attachment', cliFieldPath: 'svcinfo lsportfc -> status / port_speed / attachment', webUiFieldPath: 'Ports -> Status / Speed', fileName: 'fc_ports.json', cliFileName: 'lsportfc.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Verifies 32Gb/64Gb switch attachment.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s6-log', reportName: 'Target Ports (FC / IP) & Fabric', mainColumnName: 'Active Logins', columnName: 'Logged-In Initiator WWPNs (lsfabric)', rawFieldPath: 'COUNT(lsfabric where local_wwpn == WWPN)', cliFieldPath: 'svcinfo lsfabric -> remote_wwpn', webUiFieldPath: 'Ports -> Active Logins', fileName: 'fabric_logins.json', cliFileName: 'lsfabric.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Count', logicsIfAny: 'Correlates remote_wwpn to target local_wwpn.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 7: MDisks, Arrays & Drives
    { id: 'ibm-s7-id', reportName: 'MDisks, Arrays & Drives', mainColumnName: 'Hardware Slot', columnName: 'Enclosure / Drive / MDisk ID', rawFieldPath: '"Enc " + enclosure_id + " · Slot " + slot_id', cliFieldPath: 'svcinfo lsdrive -bytes -> enclosure_id / slot_id / id', webUiFieldPath: 'Pools -> Internal Storage -> Drives', fileName: 'drives.json', cliFileName: 'lsdrive.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Enclosure and slot placement.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s7-enc', reportName: 'MDisks, Arrays & Drives', mainColumnName: 'Enclosures & Power', columnName: 'Enclosure MTM, Serial, Canisters & PSUs', rawFieldPath: 'enclosures + enclosure_canisters + enclosure_psus', cliFieldPath: 'svcinfo lsenclosure + lsenclosurecanister + lsenclosurepsu', webUiFieldPath: 'Monitoring -> Hardware -> Enclosures', fileName: 'enclosures.json', cliFileName: 'lsenclosure.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Ensures dual canisters & dual PSUs online.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s7-can', reportName: 'MDisks, Arrays & Drives', mainColumnName: 'Canister Health', columnName: 'Canister Status & Firmware Level', rawFieldPath: 'enclosure_canisters[].status + " · " + firmware_level', cliFieldPath: 'svcinfo lsenclosurecanister -> status / firmware_level', webUiFieldPath: 'Monitoring -> Canisters', fileName: 'enclosure_canisters.json', cliFileName: 'lsenclosurecanister.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Node canister firmware verification.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s7-psu', reportName: 'MDisks, Arrays & Drives', mainColumnName: 'Power Units', columnName: 'PSU Status & Input Power', rawFieldPath: 'enclosure_psus[].status + " · " + input_power', cliFieldPath: 'svcinfo lsenclosurepsu -> status / input_power', webUiFieldPath: 'Monitoring -> Power Supplies', fileName: 'enclosure_psus.json', cliFileName: 'lsenclosurepsu.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Redundant PSU power validation.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s7-arr', reportName: 'MDisks, Arrays & Drives', mainColumnName: 'RAID Geometry', columnName: 'RAID Array & Level (lsarray)', rawFieldPath: 'mdisk_name + " · " + raid_level + " (" + drive_count + " drives)"', cliFieldPath: 'svcinfo lsarray -bytes -> mdisk_name / raid_level / drive_count', webUiFieldPath: 'Pools -> Arrays', fileName: 'arrays.json', cliFileName: 'lsarray.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'DRAID-6 / DRAID-5 / RAID-6 protection layout.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s7-mode', reportName: 'MDisks, Arrays & Drives', mainColumnName: 'Backend Mode (SVC)', columnName: 'MDisk Mode (Internal Array vs External Virtualized!)', rawFieldPath: 'mode + " (" + ctrl_name + " -> " + mdisk_grp_name + ")"', cliFieldPath: 'svcinfo lsmdisk -bytes -> mode / ctrl_name / mdisk_grp_name', webUiFieldPath: 'Pools -> MDisks -> Mode', fileName: 'mdisks.json', cliFileName: 'lsmdisk.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Critical: distinguish mode=array (internal) vs mode=managed (external array ctrl_name).', clickable: 'Storage Pools (MDisk Groups)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s7-drv', reportName: 'MDisks, Arrays & Drives', mainColumnName: 'Drive Capacity (Bytes)', columnName: 'Drive Tech Type, Raw Capacity (Bytes) & Use', rawFieldPath: 'tech_type + " · " + capacity + " · " + use', cliFieldPath: 'svcinfo lsdrive -bytes -> tech_type / capacity / use', webUiFieldPath: 'Pools -> Internal Storage -> Capacity', fileName: 'drives.json', cliFileName: 'lsdrive.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Raw Bytes (do NOT add to Pool/VDisk totals).', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'ibm-s7-fw', reportName: 'MDisks, Arrays & Drives', mainColumnName: 'Drive Identity', columnName: 'Drive Vendor, Product, Serial & Firmware', rawFieldPath: 'vendor_id + " " + product_id + " (" + serial_number + " / " + firmware_level + ")"', cliFieldPath: 'svcinfo lsdrive -bytes -> vendor_id / product_id / firmware_level', webUiFieldPath: 'Pools -> Internal Storage -> Firmware', fileName: 'drives.json', cliFileName: 'lsdrive.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Tracks FCM/NVMe firmware levels.', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 8: Replication & Unfixed Alerts
    { id: 'ibm-s8-id', reportName: 'Replication & Unfixed Alerts', mainColumnName: 'Replication Session', columnName: 'Relationship / Event ID', rawFieldPath: 'lsrcrelationship[].name + " (id " + id + ")"', cliFieldPath: 'svcinfo lsrcrelationship -> name / id', webUiFieldPath: 'Copy Services -> Remote Copy', fileName: 'replication.json', cliFileName: 'lsrcrelationship.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Replication relationship or policy ID.', clickable: '', depth: 'general', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'ibm-s8-peer', reportName: 'Replication & Unfixed Alerts', mainColumnName: 'Endpoints', columnName: 'Master VDisk -> Aux Cluster & Aux VDisk', rawFieldPath: 'master_vdisk_name + " -> " + aux_cluster_name + " (" + aux_vdisk_name + ")"', cliFieldPath: 'svcinfo lsrcrelationship -> master_vdisk_name / aux_cluster_name / aux_vdisk_name', webUiFieldPath: 'Copy Services -> Aux Cluster', fileName: 'replication.json', cliFileName: 'lsrcrelationship.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Tracks DR peer cluster & replicated volume.', clickable: '', depth: 'general', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'ibm-s8-st', reportName: 'Replication & Unfixed Alerts', mainColumnName: 'Sync State', columnName: 'Copy Type, State & Sync Progress %', rawFieldPath: 'copy_type + " · " + state + " (" + progress + "%)"', cliFieldPath: 'svcinfo lsrcrelationship -> copy_type / state / progress', webUiFieldPath: 'Copy Services -> State / Progress', fileName: 'replication.json', cliFileName: 'lsrcrelationship.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Percent', logicsIfAny: 'Metro Mirror / Global Mirror / Policy sync progress.', clickable: '', depth: 'general', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'ibm-s8-evt', reportName: 'Replication & Unfixed Alerts', mainColumnName: 'Unfixed Event Log', columnName: 'Unfixed Alert Timestamp, Error Code & Object', rawFieldPath: 'last_timestamp + " · " + error_code + " · " + object_name', cliFieldPath: 'svcinfo lseventlog -filtervalue fixed=no -> last_timestamp / error_code / object_name', webUiFieldPath: 'Monitoring -> Events', fileName: 'event_log.json', cliFileName: 'lseventlog.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Filtered to unfixed alerts (fixed=no).', clickable: '', depth: 'general', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'ibm-s8-desc', reportName: 'Replication & Unfixed Alerts', mainColumnName: 'Event Description', columnName: 'Unfixed Alert Description', rawFieldPath: 'description', cliFieldPath: 'svcinfo lseventlog -> description', webUiFieldPath: 'Monitoring -> Events -> Description', fileName: 'event_log.json', cliFileName: 'lseventlog.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Actionable alert text before migration cutover.', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },

    // Sheet 9: Licenses & Performance
    { id: 'ibm-s9-feat', reportName: 'Licenses & Performance', mainColumnName: 'Entitlements', columnName: 'Feature / Stat Metric', rawFieldPath: 'lslicense[].feature', cliFieldPath: 'svcinfo lslicense -> feature', webUiFieldPath: 'Settings -> System -> Licensed Functions', fileName: 'licenses.json', cliFileName: 'lslicense.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Installed licensed capabilities.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s9-cap', reportName: 'Licenses & Performance', mainColumnName: 'Entitlements', columnName: 'Licensed Capacity', rawFieldPath: 'lslicense[].capacity_TB', cliFieldPath: 'svcinfo lslicense -> capacity', webUiFieldPath: 'Settings -> System -> License Capacity', fileName: 'licenses.json', cliFileName: 'lslicense.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'String', logicsIfAny: 'Licensed enclosure / TB entitlements.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s9-cpu', reportName: 'Licenses & Performance', mainColumnName: 'System CPU', columnName: 'CPU Utilization % (compression_cpu_pc)', rawFieldPath: 'lssystemstats[stat_name==compression_cpu_pc].stat_current', cliFieldPath: 'svcinfo lssystemstats -> compression_cpu_pc', webUiFieldPath: 'Monitoring -> Performance -> CPU', fileName: 'licenses.json', cliFileName: 'lssystemstats.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Percent', logicsIfAny: 'Node compression CPU headroom.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s9-iops', reportName: 'Licenses & Performance', mainColumnName: 'IOPS', columnName: 'Read / Write IOPS (vdisk_r_io / vdisk_w_io)', rawFieldPath: 'lssystemstats[vdisk_r_io] + " / " + lssystemstats[vdisk_w_io]', cliFieldPath: 'svcinfo lssystemstats -> vdisk_r_io / vdisk_w_io', webUiFieldPath: 'Monitoring -> Performance -> IOPS', fileName: 'licenses.json', cliFileName: 'lssystemstats.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'IOPS', logicsIfAny: 'Cluster-wide Read + Write IOPS.', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'ibm-s9-bw', reportName: 'Licenses & Performance', mainColumnName: 'Bandwidth & Latency', columnName: 'Read / Write Throughput (MB/s) & Avg Latency (ms)', rawFieldPath: 'lssystemstats[vdisk_r_mb / vdisk_w_mb / vdisk_r_ms / vdisk_w_ms]', cliFieldPath: 'svcinfo lssystemstats -> vdisk_r_mb / vdisk_w_mb / latency', webUiFieldPath: 'Monitoring -> Performance -> Bandwidth / Latency', fileName: 'licenses.json', cliFileName: 'lssystemstats.csv', webUiFileName: 'ibm_sv_webui_export.csv', metricUnitType: 'Mbps', logicsIfAny: 'Baseline MB/s throughput and millisecond latency.', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 10: Vulnerabilities & EOL (External Master DB)
    { id: 'ibm-s10-key', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Join Keys', columnName: 'Product MTM & Code Level', rawFieldPath: 'nodes[0].product_mtm + " · " + system.code_level', cliFieldPath: 'svcinfo lsnode (MTM) + lssystem (code_level)', webUiFieldPath: 'Settings -> System -> Code Level', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'String', logicsIfAny: 'External Master DB join key.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'product_mtm + code_level' },
    { id: 'ibm-s10-hw', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Hardware Lifecycle', columnName: 'Hardware End of Support (EOS) Status', rawFieldPath: 'External_DB.ibm_sv_hw_eos[product_mtm].eos_date', cliFieldPath: 'External_DB.ibm_sv_hw_eos[product_mtm].eos_date', webUiFieldPath: 'External Master DB', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'Date', logicsIfAny: 'Flags 5010/5030/5100, Storwize V5010E/V7000 G3, SVC DH8/SV1 legacy cutoff.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'product_mtm' },
    { id: 'ibm-s10-sw', reportName: 'Vulnerabilities & EOL', mainColumnName: 'LTS & PTF Matrix', columnName: 'LTS vs Non-LTS Track Status (ssg1S1005283)', rawFieldPath: 'External_DB.ibm_sv_code_matrix[code_level].lts_status', cliFieldPath: 'External_DB.ibm_sv_code_matrix[code_level].lts_status', webUiFieldPath: 'External Master DB', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'Date', logicsIfAny: '9.1.0.8 LTS / 9.1.3.4 / 8.7.0.14 LTS / 8.6.0.11 LTS / 8.4.0.x EOS.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'code_level' },
    { id: 'ibm-s10-cve', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Security Advisories', columnName: 'IBM PSIRT / CVE Severity Counts', rawFieldPath: 'External_DB.ibm_psirt_matrix[code_level].severity_summary', cliFieldPath: 'External_DB.ibm_psirt_matrix[code_level].severity_summary', webUiFieldPath: 'External Master DB', fileName: 'EXTERNAL_LIFECYCLE_DB', metricUnitType: 'String', logicsIfAny: 'Offline IBM PSIRT security bulletin correlation.', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'code_level' },
  ],

  traps: [
    {
      id: 'trap-ibm-1',
      number: 1,
      title: 'POST Is the ONLY HTTP Method & Port Is 7443 (NOT 443!)',
      severity: 'critical',
      detail:
        'Sending GET to /rest/v1/lssystem fails — IBM Storage Virtualize requires HTTP POST on TCP 7443 for every single command, even read-only ls* queries.',
      affectedFiles: ['system.json', 'volumes.json', 'pools.json'],
      affectedTabs: ['Cluster & Node Summary', 'Volumes (VDisks) & Copies', 'Storage Pools (MDisk Groups)'],
    },
    {
      id: 'trap-ibm-2',
      number: 2,
      title: 'Pass {"bytes": true} in JSON Body (or -bytes in CLI)',
      severity: 'critical',
      detail:
        'Without {"bytes": true}, IBM Storage Virtualize returns mixed human-readable unit strings ("500.00GB", "1.20TB") that break numeric capacity sums and cause rounding errors.',
      affectedFiles: ['pools.json', 'volumes.json', 'volume_copies.json', 'drives.json', 'arrays.json', 'mdisks.json'],
      affectedTabs: ['Storage Pools (MDisk Groups)', 'Volumes (VDisks) & Copies', 'MDisks, Arrays & Drives'],
    },
    {
      id: 'trap-ibm-3',
      number: 3,
      title: 'Parent Pool vs. Child Pool Double-Counting (CRITICAL)',
      severity: 'critical',
      detail:
        'lsmdiskgrp returns BOTH Parent Pools (parent_mdisk_grp_id == "") and Child Pools (parent_mdisk_grp_id != ""). Summing all rows double-counts physical pool capacity — always filter parent_mdisk_grp_id == "" for array totals.',
      affectedFiles: ['pools.json', 'lsmdiskgrp.csv'],
      affectedTabs: ['Storage Pools (MDisk Groups)', 'Cluster & Node Summary'],
    },
    {
      id: 'trap-ibm-4',
      number: 4,
      title: 'Volume Copies (copy_count == 2) & Actual Used Space Live in lsvdiskcopy',
      severity: 'warning',
      detail:
        'lsvdisk reports provisioned capacity only. Actual thin/compressed used_capacity, real_capacity, and Volume Mirroring copy sync live in lsvdiskcopy.',
      affectedFiles: ['volumes.json', 'volume_copies.json'],
      affectedTabs: ['Volumes (VDisks) & Copies'],
    },
    {
      id: 'trap-ibm-5',
      number: 5,
      title: '1-Hour JWT Expiry & 40-Connection Cluster Limit',
      severity: 'warning',
      detail:
        'Tokens expire after 1 hour by default (returning HTTP 403 -> refresh via POST /rest/v1/auth), and clusters enforce a hard 40 concurrent REST session ceiling — authenticate once per script run.',
      affectedFiles: ['auth_token.json'],
      affectedTabs: ['Cluster & Node Summary'],
    },
    {
      id: 'trap-ibm-6',
      number: 6,
      title: 'External Virtualized Storage Behind SVC / FlashSystem (lsmdisk mode == "managed")',
      severity: 'info',
      detail:
        'IBM Storage Virtualize can virtualize external Pure/Dell/NetApp arrays behind it. Always check lsmdisk mode ("array" = internal vs "managed" = external ctrl_name) so external capacity is never counted twice.',
      affectedFiles: ['mdisks.json', 'arrays.json', 'lsmdisk.csv'],
      affectedTabs: ['MDisks, Arrays & Drives', 'Storage Pools (MDisk Groups)'],
    },
  ],

  objectModelNodes: [
    { id: 'ibm-n-sys', reportName: 'Cluster & Node Summary', label: 'Cluster & Node Summary', sourceFile: 'system.json + nodes.json', isHub: true, primaryKey: 'id / serial_number', minUseCase: 'infra', defaultX: 600, defaultY: 75 },
    { id: 'ibm-n-eol', reportName: 'Vulnerabilities & EOL', label: 'Vulnerabilities & EOL', sourceFile: 'EXTERNAL_LIFECYCLE_DB', isExternal: true, primaryKey: 'product_mtm + code_level', minUseCase: 'infra', defaultX: 240, defaultY: 75 },
    { id: 'ibm-n-lic', reportName: 'Licenses & Performance', label: 'Licenses & Performance', sourceFile: 'licenses.json', primaryKey: 'feature / stat_name', minUseCase: 'pre_migration', defaultX: 960, defaultY: 75 },
    { id: 'ibm-n-mdk', reportName: 'MDisks, Arrays & Drives', label: 'MDisks, Arrays & Drives', sourceFile: 'drives + arrays + mdisks', primaryKey: 'id (mdisk_id)', minUseCase: 'infra', defaultX: 240, defaultY: 235 },
    { id: 'ibm-n-pool', reportName: 'Storage Pools (MDisk Groups)', label: 'Parent -> Child Pools', sourceFile: 'pools.json (lsmdiskgrp)', primaryKey: 'id (parent_mdisk_grp_id)', minUseCase: 'infra', defaultX: 560, defaultY: 235 },
    { id: 'ibm-n-repl', reportName: 'Replication & Unfixed Alerts', label: 'Replication & Alerts', sourceFile: 'replication.json + event_log.json', primaryKey: 'id / sequence_number', minUseCase: 'migration', defaultX: 960, defaultY: 235 },
    { id: 'ibm-n-vol', reportName: 'Volumes (VDisks) & Copies', label: 'VDisks & Volume Copies', sourceFile: 'volumes.json + volume_copies.json', primaryKey: 'id (vdisk_id / vdisk_UID)', minUseCase: 'infra', defaultX: 560, defaultY: 400 },
    { id: 'ibm-n-snap', reportName: 'Snapshots & FlashCopy', label: 'Snapshots & FlashCopy', sourceFile: 'volume_snapshots + flashcopy_maps', primaryKey: 'snapshot_id / name', minUseCase: 'pre_migration', defaultX: 240, defaultY: 400 },
    { id: 'ibm-n-host', reportName: 'Hosts, Clusters & LUN Maps', label: 'Hosts, Clusters & Maps', sourceFile: 'hosts + host_clusters + host_vdisk_maps', isBridge: true, primaryKey: 'host_id / SCSI_id', minUseCase: 'infra', defaultX: 560, defaultY: 560 },
    { id: 'ibm-n-port', reportName: 'Target Ports (FC / IP) & Fabric', label: 'Target Ports & Fabric', sourceFile: 'fc_ports + ip_ports + fabric_logins', primaryKey: 'WWPN / remote_wwpn', minUseCase: 'infra', defaultX: 960, defaultY: 480 },
  ],

  objectModelEdges: [
    { id: 'ibm-e-1', source: 'ibm-n-sys', target: 'ibm-n-pool', joinKey: 'cluster.id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ibm-e-2', source: 'ibm-n-sys', target: 'ibm-n-mdk', joinKey: 'enclosure_id / IO_group', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ibm-e-3', source: 'ibm-n-sys', target: 'ibm-n-port', joinKey: 'node_name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ibm-e-4', source: 'ibm-n-sys', target: 'ibm-n-repl', joinKey: 'cluster.id', cardinality: '1:N', minUseCase: 'migration' },
    { id: 'ibm-e-5', source: 'ibm-n-sys', target: 'ibm-n-lic', joinKey: 'cluster.id', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'ibm-e-6', source: 'ibm-n-sys', target: 'ibm-n-eol', joinKey: 'product_mtm + code_level', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
    { id: 'ibm-e-7', source: 'ibm-n-mdk', target: 'ibm-n-pool', joinKey: 'mdisk_grp_id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ibm-e-8', source: 'ibm-n-pool', target: 'ibm-n-vol', joinKey: 'mdisk_grp_name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ibm-e-9', source: 'ibm-n-vol', target: 'ibm-n-snap', joinKey: 'vdisk_name / volume_name', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'ibm-e-10', source: 'ibm-n-vol', target: 'ibm-n-host', joinKey: 'vdisk_id / host_id / SCSI_id', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'ibm-e-11', source: 'ibm-n-host', target: 'ibm-n-port', joinKey: 'remote_wwpn / local_wwpn', cardinality: 'M:N', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default ibmFlashSystemBlueprint;
