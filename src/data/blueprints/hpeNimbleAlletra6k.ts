import type { DeviceBlueprint } from '../../types/blueprint';

const NIMBLE_SYNTH_ARRAYS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '0900000000000004d3000000000000000000000001',
        name: 'NMB-AF40-01',
        full_name: 'NMB-AF40-01',
        serial: 'AF-20260001',
        model: 'AF40',
        model_sub_type: 'AF40-4F-23T-1',
        version: '6.1.3.200-1129400-opt',
        status: 'reachable',
        role: 'group_leader',
        pool_name: 'default',
        pool_id: '0a00000000000004d3000000000000000000000001',
        usable_capacity_bytes: 21990232555520,
        raw_capacity_bytes: 28147497671065,
        usage: 9663676416000,
        vol_usage_bytes: 8246337208320,
        snap_usage_bytes: 1417339207680,
        all_flash: true,
        dedupe_capacity_bytes: 5497558138880,
        ctrlr_a_support_ip: '192.0.2.98',
        ctrlr_b_support_ip: '192.0.2.99',
        nic_list: [
          { name: 'eth1', ip: '192.0.2.99', subnet_label: 'mgmt-net', tagged: false },
          { name: 'eth2', ip: '192.0.2.100', subnet_label: 'iscsi-data-a', tagged: false },
        ],
        upgrade_state: 'idle',
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_CONTROLLERS = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '1300000000000004d3000000000000000000000001',
        name: 'A',
        array_name: 'NMB-AF40-01',
        serial: 'AC-2026A001',
        model: 'CS-CTRL-AF40',
        role: 'active',
        state: 'okay',
        power_status: 'ok',
        fan_status: 'ok',
        temperature_status: 'ok',
        ctrlr_side: 'A',
        support_address: '192.0.2.98',
        hostname: 'nmb-af40-01-a.corp.local',
        nvme_cards_enabled: 2,
        asup_time: 1733140800,
      },
      {
        id: '1300000000000004d3000000000000000000000002',
        name: 'B',
        array_name: 'NMB-AF40-01',
        serial: 'AC-2026B002',
        model: 'CS-CTRL-AF40',
        role: 'standby',
        state: 'okay',
        power_status: 'ok',
        fan_status: 'ok',
        temperature_status: 'ok',
        ctrlr_side: 'B',
        support_address: '192.0.2.99',
        hostname: 'nmb-af40-01-b.corp.local',
        nvme_cards_enabled: 2,
        asup_time: 1733140800,
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_SW_VERSIONS = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        version: '6.1.3.200-1129400-opt',
        status: 'current',
        signature_status: 'valid',
        release_date: 1759276800,
        is_manually_downloaded: false,
        blacklist_reason: '',
        no_partial_response: false,
      },
      {
        version: '6.1.2.900-1084320-opt',
        status: 'available',
        signature_status: 'valid',
        release_date: 1730419200,
        is_manually_downloaded: false,
        blacklist_reason: '',
        no_partial_response: false,
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_USERS = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '1200000000000004d3000000000000000000000001',
        name: 'admin',
        full_name: 'Built-in Group Admin',
        role: 'administrator',
        disabled: false,
        last_login: 1764676200,
      },
      {
        id: '1200000000000004d3000000000000000000000002',
        name: 'collector_ro',
        full_name: 'Read Only Collector',
        role: 'guest',
        disabled: false,
        last_login: 1764676800,
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_POOLS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '0a00000000000004d3000000000000000000000001',
        name: 'default',
        full_name: 'default',
        capacity: 21990232555520,
        free_space: 12326556139520,
        usage: 9663676416000,
        vol_usage: 8246337208320,
        snap_usage: 1417339207680,
        dedupe_ratio: 2.34,
        compression_ratio: 1.68,
        data_reduction_ratio: 3.93,
        savings_data_reduction: 14510283200000,
        array_count: 1,
        vol_count: 24,
        folder_list: [{ id: '2f00000000000004d3000000000000000000000001', fqn: '/FLD-VMWARE' }],
        all_flash: true,
        is_default: true,
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_FOLDERS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '2f00000000000004d3000000000000000000000001',
        name: 'FLD-VMWARE',
        fqn: '/FLD-VMWARE',
        pool_id: '0a00000000000004d3000000000000000000000001',
        pool_name: 'default',
        limit_bytes: 10995116277760,
        usage_bytes: 4294967296000,
        compressed_vol_usage_bytes: 1610612736000,
        compressed_snap_usage_bytes: 214748364800,
        agent_type: 'vvol',
        overdraft_limit_pct: 0,
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_VOLUMES = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '0600000000000004d3000000000000000000000001',
        name: 'VOL-VMFS-01',
        full_name: 'default:/FLD-VMWARE/VOL-VMFS-01',
        serial_number: '5596fd1da1c87b8d6c9ce900d3040001',
        target_name: 'iqn.2007-11.com.nimblestorage:vol-vmfs-01',
        pool_name: 'default',
        folder_name: 'FLD-VMWARE',
        size: 4194304,
        reserve: 0,
        warn_level: 80,
        limit: 100,
        online: true,
        vol_state: 'online',
        owned_by_group: 'GRP-NIMBLE-01',
        perfpolicy_name: 'VMware ESX 5/6/7',
        volcoll_name: 'VC-VMWARE-HOURLY',
        dedupe_enabled: true,
        thinly_provisioned: true,
        vol_usage_compressed_bytes: 1610612736000,
        vol_usage_uncompressed_bytes: 3435973836800,
        snap_usage_compressed_bytes: 128849018880,
        total_usage_bytes: 1739461754880,
        num_fc_connections: 4,
        num_iscsi_connections: 2,
        avg_stats_last_5mins: {
          read_iops: 14250,
          write_iops: 5180,
          combined_iops: 19430,
          read_latency: 290,
          write_latency: 410,
          combined_latency: 322,
          read_throughput: 466944000,
          write_throughput: 169738240,
          combined_throughput: 636682240,
        },
      },
      {
        id: '0600000000000004d3000000000000000000000002',
        name: 'VOL-SQL-DATA01',
        full_name: 'default:/VOL-SQL-DATA01',
        serial_number: '5596fd1da1c87b8d6c9ce900d3040002',
        target_name: 'iqn.2007-11.com.nimblestorage:vol-sql-data01',
        pool_name: 'default',
        folder_name: '',
        size: 2097152,
        reserve: 0,
        warn_level: 80,
        limit: 100,
        online: true,
        vol_state: 'online',
        owned_by_group: 'GRP-NIMBLE-01',
        perfpolicy_name: 'SQL Server',
        volcoll_name: 'VC-SQL-DAILY',
        dedupe_enabled: true,
        thinly_provisioned: true,
        vol_usage_compressed_bytes: 858993459200,
        vol_usage_uncompressed_bytes: 1717986918400,
        snap_usage_compressed_bytes: 85899345920,
        total_usage_bytes: 944892805120,
        num_fc_connections: 4,
        num_iscsi_connections: 0,
        avg_stats_last_5mins: {
          read_iops: 6820,
          write_iops: 3910,
          combined_iops: 10730,
          read_latency: 310,
          write_latency: 440,
          combined_latency: 357,
          read_throughput: 223477760,
          write_throughput: 128122880,
          combined_throughput: 351600640,
        },
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_SNAPSHOTS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '0400000000000004d3000000000000000000000001',
        name: 'VC-VMWARE-HOURLY-2026-12-02::12:00:00.000',
        vol_name: 'VOL-VMFS-01',
        vol_id: '0600000000000004d3000000000000000000000001',
        vol_coll_name: 'VC-VMWARE-HOURLY',
        schedule_name: 'Hourly-Snap',
        size: 4194304,
        new_data_valid: true,
        new_data_compressed_bytes: 128849018880,
        new_data_uncompressed_bytes: 274877906944,
        online: false,
        writable: false,
        creation_time: 1764676800,
        expiry_time: 1764936000,
        replication_status: 'complete',
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_VOLCOLLS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '0700000000000004d3000000000000000000000001',
        name: 'VC-VMWARE-HOURLY',
        full_name: 'VC-VMWARE-HOURLY',
        app_sync: 'vss',
        agent_hostname: 'vcenter-01.corp.local',
        replication_type: 'periodic_snapshot',
        prottmpl_id: '1600000000000004d3000000000000000000000001',
        total_repl_bytes: 128849018880,
        repl_bytes_transferred: 128849018880,
        volume_list: [{ id: '0600000000000004d3000000000000000000000001', name: 'VOL-VMFS-01' }],
        schedule_list: [
          {
            name: 'Hourly-Snap',
            period: 1,
            period_unit: 'hours',
            num_retain: 24,
            num_retain_replica: 48,
            downstream_partner: 'NMB-DR-02',
            replicate_every: 1,
          },
        ],
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_IGROUPS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '0200000000000004d3000000000000000000000001',
        name: 'IG-ESXI-PROD',
        full_name: 'IG-ESXI-PROD',
        access_protocol: 'fc',
        host_type: 'VMware',
        fc_initiators: [
          { id: '0300000000000004d3000000000000000000000001', wwpn: '21:00:00:24:ff:31:d0:01', alias: 'ESXI-01-HBA0' },
          { id: '0300000000000004d3000000000000000000000002', wwpn: '21:00:00:24:ff:31:d0:02', alias: 'ESXI-02-HBA0' },
        ],
        iscsi_initiators: [
          { id: '0300000000000004d3000000000000000000000003', iqn: 'iqn.1998-01.com.vmware:esxi-01', ip_address: '*' },
        ],
        target_subnets: [{ id: '1800000000000004d3000000000000000000000002', label: 'iscsi-data-a' }],
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_ACRS = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '2400000000000004d3000000000000000000000001',
        vol_name: 'VOL-VMFS-01',
        vol_id: '0600000000000004d3000000000000000000000001',
        initiator_group_name: 'IG-ESXI-PROD',
        initiator_group_id: '0200000000000004d3000000000000000000000001',
        lun: 0,
        apply_to: 'both',
        access_protocol: 'fc',
      },
      {
        id: '2400000000000004d3000000000000000000000002',
        vol_name: 'VOL-SQL-DATA01',
        vol_id: '0600000000000004d3000000000000000000000002',
        initiator_group_name: 'IG-ESXI-PROD',
        initiator_group_id: '0200000000000004d3000000000000000000000001',
        lun: 1,
        apply_to: 'volume',
        access_protocol: 'fc',
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_FC_PORTS = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '2a00000000000004d3000000000000000000000001',
        array_name: 'NMB-AF40-01',
        controller_name: 'A',
        bus_location: '0000:18:00.0',
        fc_port_name: 'fc1a',
        link_info: {
          operational_status: 'linkup',
          max_link_speed: '32G',
          link_speed: '32G',
          fabric_switch_name: 'BRCD-FAB-A-01',
          fabric_switch_port: 12,
        },
      },
      {
        id: '2a00000000000004d3000000000000000000000002',
        array_name: 'NMB-AF40-01',
        controller_name: 'B',
        bus_location: '0000:18:00.1',
        fc_port_name: 'fc1b',
        link_info: {
          operational_status: 'linkup',
          max_link_speed: '32G',
          link_speed: '32G',
          fabric_switch_name: 'BRCD-FAB-B-01',
          fabric_switch_port: 12,
        },
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_FC_INTERFACES = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '2b00000000000004d3000000000000000000000001',
        name: 'fc1a.1',
        array_name: 'NMB-AF40-01',
        controller_name: 'A',
        wwnn: '56:c9:ce:90:5d:ba:40:00',
        wwpn: '56:c9:ce:90:5d:ba:40:01',
        online: true,
        fc_port_name: 'fc1a',
      },
      {
        id: '2b00000000000004d3000000000000000000000002',
        name: 'fc1b.1',
        array_name: 'NMB-AF40-01',
        controller_name: 'B',
        wwnn: '56:c9:ce:90:5d:ba:40:00',
        wwpn: '56:c9:ce:90:5d:ba:40:02',
        online: true,
        fc_port_name: 'fc1b',
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_FC_SESSIONS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '2c00000000000004d3000000000000000000000001',
        initiator_wwpn: '21:00:00:24:ff:31:d0:01',
        initiator_alias: 'ESXI-01-HBA0',
        target_wwpn: '56:c9:ce:90:5d:ba:40:01',
        target_fc_interface_name: 'fc1a.1',
        target_port_array_name: 'NMB-AF40-01',
        target_port_ctrlr_name: 'A',
        prli_established: true,
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_NICS = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '1900000000000004d3000000000000000000000001',
        name: 'eth1',
        array_name: 'NMB-AF40-01',
        controller_name: 'A',
        mac: '00:50:56:a1:b2:01',
        link_status: 'link_status_up',
        link_speed: '1G',
        mtu: 1500,
        ip_list: [{ ip: '192.0.2.99', subnet_label: 'mgmt-net' }],
      },
      {
        id: '1900000000000004d3000000000000000000000002',
        name: 'eth2',
        array_name: 'NMB-AF40-01',
        controller_name: 'A',
        mac: '00:50:56:a1:b2:02',
        link_status: 'link_status_up',
        link_speed: '25G',
        mtu: 9000,
        ip_list: [{ ip: '192.0.2.100', subnet_label: 'iscsi-data-a' }],
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_SUBNETS = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '1800000000000004d3000000000000000000000001',
        name: 'mgmt-net',
        label: 'mgmt-net',
        network: '192.0.2.0',
        netmask: '255.255.255.0',
        type: 'mgmt',
        vlan_id: 0,
        mtu: 1500,
        discovery_ip: '192.0.2.99',
      },
      {
        id: '1800000000000004d3000000000000000000000002',
        name: 'iscsi-data-a',
        label: 'iscsi-data-a',
        network: '192.0.2.0',
        netmask: '255.255.255.0',
        type: 'data',
        vlan_id: 110,
        mtu: 9000,
        discovery_ip: '192.0.2.101',
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_SHELVES = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '1400000000000004d3000000000000000000000001',
        array_name: 'NMB-AF40-01',
        serial: 'SH-20260001',
        model: 'CS-AFS2-HEAD',
        model_ext: 'AF40 Head Shelf',
        shelf_type: 'head',
        psu_overall_status: 'OK',
        fan_overall_status: 'OK',
        temp_overall_status: 'OK',
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_DISKS = JSON.stringify(
  {
    startRow: 0,
    endRow: 2,
    totalRows: 2,
    data: [
      {
        id: '1500000000000004d3000000000000000000000001',
        array_name: 'NMB-AF40-01',
        shelf_serial: 'SH-20260001',
        slot: 0,
        type: 'ssd',
        model: 'SAMSUNG MZILS1T9HCHP',
        vendor: 'SAMSUNG',
        firmware_version: 'GPJA0H3Q',
        size: 1920383410176,
        state: 'valid',
        raid_state: 'okay',
        smart_attribute_list: [],
      },
      {
        id: '1500000000000004d3000000000000000000000002',
        array_name: 'NMB-AF40-01',
        shelf_serial: 'SH-20260001',
        slot: 1,
        type: 'ssd',
        model: 'SAMSUNG MZILS1T9HCHP',
        vendor: 'SAMSUNG',
        firmware_version: 'GPJA0H3Q',
        size: 1920383410176,
        state: 'valid',
        raid_state: 'okay',
        smart_attribute_list: [],
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_PERFPOLICIES = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '0300000000000004d3000000000000000000000001',
        name: 'VMware ESX 5/6/7',
        full_name: 'VMware ESX 5/6/7',
        block_size: 4096,
        compress: true,
        dedupe_enabled: true,
        cache: true,
        cache_policy: 'normal',
        space_policy: 'offline',
        app_category: 'Virtualization',
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_PROTTMPLS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '1600000000000004d3000000000000000000000001',
        name: 'TMPL-VMWARE-DR',
        full_name: 'TMPL-VMWARE-DR',
        app_sync: 'vss',
        schedule_list: [{ name: 'Hourly-Snap', period: 1, period_unit: 'hours', num_retain: 24, replicate_every: 1 }],
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_PARTNERS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '0c00000000000004d3000000000000000000000001',
        name: 'NMB-DR-02',
        alias: 'DR-WEST-NIMBLE',
        hostname: '192.0.2.201',
        partner_type: 'group',
        is_alive: true,
        control_port: 4213,
        data_port: 4214,
        subnet_label: 'iscsi-data-a',
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_ALARMS = JSON.stringify(
  {
    startRow: 0,
    endRow: 1,
    totalRows: 1,
    data: [
      {
        id: '0e00000000000004d3000000000000000000000001',
        severity: 'warning',
        category: 'hardware',
        status: 'acknowledged',
        array: 'NMB-AF40-01',
        object_name: 'eth2',
        activity: 'Subnet MTU 9000 path verification notice logged prior to DR cutover.',
        onset_time: 1764673200,
      },
    ],
  },
  null,
  2,
);

const NIMBLE_SYNTH_COLLECTION_DATE = JSON.stringify(
  {
    collected_at_utc: '2026-12-02T12:30:00Z',
    group_mgmt_ip: '192.0.2.99',
    rest_port: 5392,
    group_name: 'GRP-NIMBLE-01',
    method: 'nimble_rest',
  },
  null,
  2,
);

export const hpeNimbleAlletra6kBlueprint: DeviceBlueprint = {
  id: 'hpe-nimble-alletra6k',
  domainId: 'storage_san',
  brand: 'HPE',
  deviceFamily: 'Nimble Storage / Alletra 5000 & 6000',
  architectureSummary:
    'Single-group HPE Nimble Storage and HPE Alletra 5000 / 6000 (shared NimbleOS / Array OS 6.x — completely separate from Primera / Alletra 9000 / MP WSAPI 443) collected over HTTPS TCP 5392 REST API v1 (POST /v1/tokens -> X-Auth-Token -> paginated /v1/*/detail?startRow=0&pageSize=500 -> mandatory DELETE /v1/tokens/{id}) or SSH TCP 22 CLI using the read-only guest role.',
  lastVerifiedDate: '2026-12-02',
  verificationBadge: 'HPE NimbleOS / Array OS 6.x REST v1 (dp00006504en_us · sd00005051en_us · nmsceol-0007en_us) Verified (2026)',
  honestLimitations: [
    'Architecture Boundary — Shares NimbleOS (TCP 5392), NOT WSAPI (TCP 443): HPE Alletra 5000 / 6000 and HPE Nimble Storage use the NimbleOS REST API on TCP 5392; HPE Alletra Storage MP B10000, Alletra 9000, and Primera use WSAPI on TCP 443 and belong to the separate Primera/Alletra blueprint.',
    'Mixed Capacity Units — volumes.size Is MiB While vol_usage_* & pools/arrays/disks Are Bytes: Always compute provisioned GiB = volumes.size / 1024, whereas consumed GiB and pool/array/disk GiB = bytes / 1024^3.',
    'REST API Runs on HTTPS TCP 5392 (NOT TCP 443!): The browser GUI listens on TCP 443, but all /v1/tokens and /v1/*/detail API endpoints listen exclusively on HTTPS TCP 5392 on the Group Management IP.',
    'Dual Token Fields in POST /v1/tokens (session_token vs id): Pass data.session_token in X-Auth-Token header for GET calls, and pass data.id (token UUID) to DELETE /v1/tokens/<token_id> inside finally: to clean up active sessions.',
    'Pagination Envelope (startRow / endRow / totalRows) & guest 403 Handling: Iterate /v1/*/detail with startRow=0&pageSize=500 while endRow + 1 < totalRows; catch HTTP 403 cleanly on /v1/users/detail when guest RBAC restricts local account listing.',
    'Lifecycle Alerts — Array OS 6.0.x EOSS (Jul 31, 2024) & NimbleOS 5.x EOS: Compare software_versions/detail and array serials against HPE nmsceol-0007en_us and a00141307en_us; volume serial_number is 32 hex chars derived from WWN.',
  ],
  clientChecklistHeader: 'HPE Nimble Storage / Alletra 5000 & 6000 — Pre-Collection Prerequisites',
  clientSetupStepsMarkdown: `HPE Nimble Storage / Alletra 5000 & 6000 — Client Pre-Collection Onboarding Guide
===============================================================================

Target Endpoint: Group Management IP (Group Leader): https://192.0.2.99:5392 (GRP-NIMBLE-01)
Required Ports:  HTTPS TCP 5392 (NimbleOS REST API v1) | SSH TCP 22 (NimbleOS CLI) | HTTPS TCP 443 (Web UI)
Least-Privilege: guest role (Strictly Read-Only — never administrator / poweruser / operator)
Auth Mechanism:  POST /v1/tokens -> data.session_token (X-Auth-Token) + data.id -> DELETE /v1/tokens/{id}

Option 1: NimbleOS CLI User Creation (~1 min, as administrator)
  useradmin --add collector_ro --full_name "Read Only Collector" --role guest --description "InfraBlueprint read-only collection"

Option 2: NimbleOS Web UI (HTTPS TCP 443)
  Administration -> Security -> Users & Roles -> Create User -> collector_ro -> Role: guest`,

  prerequisiteSummary: {
    targetLabel: 'Target Endpoint',
    targetValue: 'Group Mgmt IP :5392',
    targetSub: 'Group Management IP (Group Leader 192.0.2.99) — NOT individual standby controller IPs or Alletra 9000 WSAPI 443.',
    roleLabel: 'Least-Privilege Role',
    roleValue: 'guest',
    neverRolesLabel: 'Never administrator / poweruser / operator',
    roleSub: 'Built-in NimbleOS read-only role. Note: locked-down arrays may return HTTP 403 on /v1/users/detail, which the collector skips gracefully.',
    portSummaryByMethod: {
      nimble_rest: {
        title: 'HTTPS TCP 5392',
        sub: 'NimbleOS REST API v1 (/v1/tokens, /v1/*/detail) on Group Management IP — separate from Web UI TCP 443.',
      },
      ssh_cli: {
        title: 'SSH TCP 22',
        sub: 'Direct read-only SSH session on Group Management IP (192.0.2.99) running non-interactive NimbleOS CLI commands.',
      },
      web_ui: {
        title: 'HTTPS TCP 443 (GUI / InfoSight)',
        sub: 'Browser Web UI on Group Management IP (443) & HPE InfoSight cloud portal read-only telemetry.',
      },
    },
    authSummaryByMethod: {
      nimble_rest: {
        title: 'X-Auth-Token (TCP 5392)',
        sub: 'POST /v1/tokens returns data.session_token (X-Auth-Token header) and data.id (deleted in finally: via DELETE /v1/tokens/<id>).',
      },
      ssh_cli: {
        title: 'SSH Password / Key (guest)',
        sub: 'Local or AD/LDAP guest account running read-only array/pool/vol/initiatorgrp/fc/stats CLI commands.',
      },
      web_ui: {
        title: 'Browser Session + InfoSight',
        sub: 'NimbleOS HTML5 Web UI (TCP 443) + HPE InfoSight portal review & support diagnostic bundle export.',
      },
    },
  },

  onboardingGuide: {
    cliFirst: true,
    guiTabLabel: 'NimbleOS Web UI (~2 mins)',
    guiSteps: [
      'Open https://192.0.2.99 (TCP 443) as administrator -> Administration -> Security -> Users & Roles.',
      'Click Create User -> Username: collector_ro -> Role: guest (read-only).',
      'Confirm Collector Jump Host firewall allows TCP 5392 (REST API) in addition to TCP 443 (GUI).',
    ],
    cliTabLabel: 'NimbleOS CLI User Creation (~1 min)',
    cliSteps: [
      'SSH to the Group Management IP (192.0.2.99) as an administrator.',
      'Create the read-only guest collector account with useradmin --add.',
      'Confirm existing group/array identity with group --info and array --list.',
    ],
    cliCodeBlock: `useradmin --add collector_ro --full_name "Read Only Collector" --role guest --description "InfraBlueprint read-only collection"
group --info
array --list`,
    verifyTabLabel: '1-Minute Verification Test (curl TCP 5392)',
    verifyProbes: [
      {
        label: '1. Authenticate on TCP 5392 to obtain data.session_token & data.id',
        command:
          'curl -sk -X POST -H "Content-Type: application/json" -d \'{"data":{"username":"collector_ro","password":"<PASS>"}}\' https://192.0.2.99:5392/v1/tokens',
      },
      {
        label: '2. Query /v1/arrays/detail & close token with DELETE /v1/tokens/<TOKEN_ID>',
        command:
          'curl -sk -H "X-Auth-Token: <SESSION_TOKEN>" "https://192.0.2.99:5392/v1/arrays/detail?startRow=0&pageSize=500" && curl -sk -X DELETE -H "X-Auth-Token: <SESSION_TOKEN>" https://192.0.2.99:5392/v1/tokens/<TOKEN_ID>',
      },
    ],
    plainTextGuide: 'HPE Nimble / Alletra 5000 & 6000 — guest role via useradmin --add and REST API v1 on HTTPS TCP 5392.',
  },

  methodRequirements: {
    nimble_rest: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Group Mgmt IP :5392',
      targetSub: 'Group Management IP (192.0.2.99) listening on HTTPS TCP 5392 (REST API v1).',
      portTitle: 'HTTPS TCP 5392',
      portSub: 'Collector Jump Host -> Group Management IP TCP 5392 (REST API v1 — distinct from TCP 443 GUI!).',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'guest',
      neverRolesLabel: 'Never administrator / poweruser / operator',
      roleSub: 'NimbleOS read-only guest role. Graceful HTTP 403 skip is built in if /v1/users/detail is restricted.',
      authTitle: 'X-Auth-Token Session Lifecycle',
      authSub: 'POST /v1/tokens -> data.session_token (header) & data.id (used by mandatory DELETE /v1/tokens/{id} in finally:).',
      setupSummary: 'Create a read-only guest user and verify HTTPS TCP 5392 token issuance, detail GET, and DELETE logout.',
      setupOptions: [
        {
          id: 'nimble_rest_cli',
          tabLabel: 'NimbleOS CLI Setup (~1 min)',
          kind: 'cli',
          codeBlockLabel: 'NimbleOS CLI (as administrator)',
          steps: [
            'SSH into the Group Management IP (192.0.2.99) as administrator.',
            'Create collector_ro with --role guest (never administrator/poweruser/operator).',
            'Ensure network ACLs open TCP 5392 (not just TCP 443).',
          ],
          codeBlock: `useradmin --add collector_ro --full_name "Read Only Collector" --role guest --description "InfraBlueprint read-only collection"
group --info`,
        },
        {
          id: 'nimble_rest_gui',
          tabLabel: 'NimbleOS Web UI (~2 mins)',
          kind: 'gui',
          steps: [
            'Sign in to https://192.0.2.99 (TCP 443) -> Administration -> Security -> Users & Roles.',
            'Create collector_ro and assign Role = guest.',
          ],
        },
      ],
      verifyTabLabel: '1-Minute Verification Test (curl TCP 5392)',
      verifyProbes: [
        {
          label: '1. POST /v1/tokens on port 5392 -> capture session_token & id',
          command:
            'curl -sk -X POST -H "Content-Type: application/json" -d \'{"data":{"username":"collector_ro","password":"<PASS>"}}\' https://192.0.2.99:5392/v1/tokens',
        },
        {
          label: '2. GET /v1/arrays/detail + DELETE /v1/tokens/<TOKEN_ID>',
          command:
            'curl -sk -H "X-Auth-Token: <SESSION_TOKEN>" "https://192.0.2.99:5392/v1/arrays/detail?startRow=0&pageSize=500" && curl -sk -X DELETE -H "X-Auth-Token: <SESSION_TOKEN>" https://192.0.2.99:5392/v1/tokens/<TOKEN_ID>',
        },
      ],
    },
    ssh_cli: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Group Mgmt IP :22',
      targetSub: 'Direct SSH TCP 22 access to Group Management IP (192.0.2.99).',
      portTitle: 'SSH TCP 22',
      portSub: 'Collector Jump Host -> Group Management IP SSH TCP 22 running read-only NimbleOS CLI commands.',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'guest',
      neverRolesLabel: 'Never administrator / poweruser / operator',
      roleSub: 'Built-in NimbleOS read-only guest role for --info / --list / stats inspection.',
      authTitle: 'SSH Password / Key (guest)',
      authSub: 'Single-command non-interactive SSH loop executing group, array, pool, vol, initiatorgrp, fc, nic, shelf, disk & stats.',
      setupSummary: 'Create a read-only guest account and verify read-only SSH access to group --info and vol --list.',
      setupOptions: [
        {
          id: 'nimble_ssh_setup',
          tabLabel: 'NimbleOS CLI User Setup (~1 min)',
          kind: 'cli',
          codeBlockLabel: 'NimbleOS CLI (as administrator)',
          steps: [
            'Log into the Group Management IP over SSH as administrator.',
            'Create collector_ro with --role guest.',
            'Verify SSH reachability from the Collector Jump Host.',
          ],
          codeBlock: `useradmin --add collector_ro --full_name "Read Only Collector" --role guest --description "InfraBlueprint read-only collection"`,
        },
      ],
      verifyTabLabel: '1-Minute SSH CLI Verification',
      verifyProbes: [
        {
          label: '1. Verify group, array & running NimbleOS / Array OS version',
          command: 'ssh collector_ro@192.0.2.99 "group --info; array --list; version"',
        },
        {
          label: '2. Verify pools (Bytes) vs volumes (MiB size & compressed bytes)',
          command: 'ssh collector_ro@192.0.2.99 "pool --list; vol --list"',
        },
      ],
    },
    web_ui: {
      targetLabel: 'Target Endpoint',
      targetValue: 'Web UI :443 / InfoSight',
      targetSub: 'NimbleOS HTML5 UI on https://192.0.2.99 (TCP 443) + HPE InfoSight cloud portal.',
      portTitle: 'HTTPS TCP 443',
      portSub: 'Browser HTTPS TCP 443 to Group Management IP GUI (note REST API uses TCP 5392 instead).',
      roleLabel: 'Least-Privilege Role',
      roleValue: 'guest',
      neverRolesLabel: 'Never administrator / poweruser',
      roleSub: 'Read-only guest login in NimbleOS GUI and Read-Only Organization viewer in HPE InfoSight.',
      authTitle: 'Browser Session + InfoSight',
      authSub: 'Manual GUI walkthrough & support diagnostics / InfoSight Cross-Stack Analytics review.',
      setupSummary: 'Verify guest Web UI access on HTTPS TCP 443 or HPE InfoSight telemetry visibility.',
      setupOptions: [
        {
          id: 'nimble_ui_runbook',
          tabLabel: 'Web UI & HPE InfoSight Runbook (~2 mins)',
          kind: 'gui',
          steps: [
            'Open https://192.0.2.99 (TCP 443) and log in as collector_ro (Role: guest).',
            'Review Manage -> Data Storage (Pools/Folders/Volumes), Data Protection (VolColls/Partners), Hardware, and Monitor -> Alarms.',
            'Optionally export HPE InfoSight Array Capacity, Performance, and Recommendation views for pre-migration sign-off.',
          ],
        },
      ],
      verifyTabLabel: '1-Minute Web UI Reachability Check',
      verifyProbes: [
        {
          label: 'Verify NimbleOS / Array OS GUI HTTPS TCP 443 responds',
          command: 'curl -skI https://192.0.2.99/',
        },
      ],
    },
  },

  authFlowBannerByMethod: {
    nimble_rest:
      'HPE NimbleOS REST API Flow (TCP 5392): POST :5392/v1/tokens -> data.session_token (X-Auth-Token header) & data.id -> Paginated GET /v1/*/detail (startRow/pageSize=500, graceful 403 on users/detail) -> Mandatory DELETE /v1/tokens/{id} in finally:.',
    ssh_cli:
      'HPE NimbleOS SSH CLI Flow (TCP 22 · guest role): Non-interactive SSH loop running array/ctrlr/pool/folder/vol/snap/volcoll/initiatorgrp/fc/nic/subnet/shelf/disk/stats commands.',
    web_ui:
      'HPE NimbleOS Web UI (TCP 443) & HPE InfoSight Runbook: Read-only guest browser inspection and InfoSight cross-stack review.',
  },

  hardwareTiers: [
    {
      id: 'alletra-6000',
      name: 'HPE Alletra 6000 (NVMe All-Flash)',
      shortName: 'Alletra 6000',
      requiredVersionId: 'nimble-6.1.3',
      tagline: 'End-to-end NVMe All-Flash successor to Nimble AF-series (Array OS 6.1.3.x · REST TCP 5392)',
      mediaType: '2U Dual-Controller Chassis · PCIe Gen4 NVMe SSDs + SCM Cache',
      targetWorkload: 'Mission-critical VMware vSphere/vVols, SQL/Oracle DBs, low-latency Tier-1 SAN',
      models: ['HPE Alletra 6010', 'HPE Alletra 6030', 'HPE Alletra 6050', 'HPE Alletra 6070', 'HPE Alletra 6090'],
      rawCapacityRange: 'Up to 3+ PB Effective (Inline Dedupe + Compression)',
      effectiveCapacityRange: 'Triple+ Parity RAID pools with Variable Block Inline Deduplication & Compression',
      protocols: ['FC 32Gb', 'iSCSI 100/25/10GbE'],
      typicalLatency: '< 0.35 ms (Sub-ms NVMe)',
      controllerArchitecture: 'Active-Standby HA Dual Controllers (A/B) sharing Group Mgmt IP (:5392 REST API).',
      supportStatus: 'Current Active Series',
    },
    {
      id: 'alletra-5000',
      name: 'HPE Alletra 5000 (Adaptive Flash Hybrid)',
      shortName: 'Alletra 5000',
      requiredVersionId: 'nimble-6.1.3',
      tagline: 'CASL Adaptive Flash hybrid successor to Nimble HF-series (Array OS 6.1.3.x · REST TCP 5392)',
      mediaType: '4U Dual-Controller Chassis · SAS/NVMe Flash Cache + High-Capacity NL-SAS HDDs',
      targetWorkload: 'General VM virtualization, secondary repositories, mixed SMB/Mid-market I/O',
      models: ['HPE Alletra 5010', 'HPE Alletra 5010H', 'HPE Alletra 5030', 'HPE Alletra 5050'],
      rawCapacityRange: 'Up to 1.2+ PB Effective',
      effectiveCapacityRange: 'CASL Sequential Write Optimization + Triple+ Parity RAID + Inline Compression',
      protocols: ['FC 32/16Gb', 'iSCSI 25/10GbE'],
      typicalLatency: '0.5 – 2.0 ms (Cache Hit < 0.5 ms)',
      controllerArchitecture: 'Active-Standby HA Controllers running identical NimbleOS / Array OS 6.x schema.',
      supportStatus: 'Current Active Adaptive Series',
    },
    {
      id: 'nimble-gen5',
      name: 'HPE Nimble Storage Gen5 (AF / HF / SF)',
      shortName: 'Nimble Gen5 (AF/HF)',
      requiredVersionId: 'nimble-6.1.2',
      tagline: 'Widely deployed Nimble AF / HF / SF install base (major 2026–2027 refresh target · nmsceol-0007en_us)',
      mediaType: 'All-Flash (AF20–AF80), Adaptive Flash (HF20–HF80) & Secondary Flash (SF)',
      targetWorkload: 'Active brownfield enterprise SAN arrays slated for Alletra 6000 / Alletra MP migration',
      models: ['Nimble AF20 / AF40 / AF60 / AF80', 'Nimble HF20 / HF40 / HF60 / HF80', 'Nimble SF100 / SF300 / SF500'],
      rawCapacityRange: 'Up to 2+ PB Effective',
      effectiveCapacityRange: 'Triple+ Parity RAID Pools with Inline Dedupe & Variable Block Compression',
      protocols: ['FC 32/16Gb', 'iSCSI 25/10GbE'],
      typicalLatency: '0.3 – 2.5 ms',
      controllerArchitecture: 'Active-Standby Controllers on Group Management IP (:5392 REST API v1).',
      supportStatus: 'Active / Maintenance (Check nmsceol-0007en_us)',
    },
  ],

  versions: [
    {
      id: 'nimble-6.1.3',
      label: 'Array OS 6.1.3.x (Alletra 5000/6000 & Nimble)',
      shortLabel: 'Array OS 6.1.3.x',
      supportStatus: 'Current Recommended Release (Active)',
      restApiVersion: 'NimbleOS REST API v1 (HTTPS TCP 5392)',
      methodSupport: {
        nimble_rest: { status: 'preferred', badge: 'Preferred · REST API v1 (TCP 5392)' },
        ssh_cli: { status: 'supported', badge: 'Supported · NimbleOS SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · GUI (443) & InfoSight' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Current Array OS 6.1.3.x Track',
        summary: 'All 22 /v1/*/detail endpoints, startRow/pageSize pagination, avg_stats_last_5mins, and NVMe/SAS drive telemetry map cleanly.',
        bullets: [
          'Remember volumes.size is in MiB (/ 1024 = GiB) while vol_usage_compressed_bytes & pool capacity are in Bytes (/ 1024^3 = GiB).',
          'Send DELETE /v1/tokens/{data.id} in finally: using the token UUID returned in POST /v1/tokens.',
        ],
      },
    },
    {
      id: 'nimble-6.1.2',
      label: 'Array OS 6.1.2.x (Nimble Gen5 / Alletra)',
      shortLabel: 'Array OS 6.1.2.x',
      supportStatus: 'Active Maintenance Release',
      restApiVersion: 'NimbleOS REST API v1 (HTTPS TCP 5392)',
      methodSupport: {
        nimble_rest: { status: 'preferred', badge: 'Preferred · REST API v1 (TCP 5392)' },
        ssh_cli: { status: 'supported', badge: 'Supported · NimbleOS SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · GUI (443) & InfoSight' },
      },
      deltaAlert: {
        severity: 'info',
        title: 'Array OS 6.1.2.x Maintenance Release',
        summary: 'Full 1:1 /v1/*/detail REST & CLI schema parity with 6.1.3.x; check a00141307en_us for latest maintenance patch advisories.',
        bullets: [
          'Validate FC Initiator Group WWPNs & ACR LUN mappings alongside avg_stats_last_5mins for migration planning.',
        ],
      },
    },
    {
      id: 'nimble-6.0',
      label: 'Array OS 6.0.x (EOSS Jul 31, 2024)',
      shortLabel: '6.0.x (EOSS Jul 2024)',
      supportStatus: 'End of Software Support (Jul 31, 2024)',
      restApiVersion: 'NimbleOS REST API v1 (HTTPS TCP 5392)',
      methodSupport: {
        nimble_rest: { status: 'preferred', badge: 'Preferred · REST API v1 (TCP 5392)' },
        ssh_cli: { status: 'supported', badge: 'Supported · NimbleOS SSH CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · GUI (443) & InfoSight' },
      },
      deltaAlert: {
        severity: 'warning',
        title: 'EOSS Reached — Array OS 6.0.x (Jul 31, 2024)',
        summary: 'Array OS 6.0.x reached End of Software Support on July 31, 2024. API/CLI collection works identically, but flag urgent upgrade/refresh in Vulnerabilities & EOL.',
        bullets: [
          'Check HPE Support notice nmsceol-0007en_us before performing any live LUN cutover or OS upgrade.',
        ],
      },
    },
    {
      id: 'nimble-5.x',
      label: 'NimbleOS 5.x (Gen5 Legacy / End of Support)',
      shortLabel: 'NimbleOS 5.x (EOS)',
      supportStatus: 'End of Support (Legacy Migration Candidate)',
      restApiVersion: 'NimbleOS REST API v1 (HTTPS TCP 5392)',
      methodSupport: {
        nimble_rest: { status: 'preferred', badge: 'Preferred · REST v1 (TCP 5392)' },
        ssh_cli: { status: 'supported', badge: 'Supported · NimbleOS CLI' },
        web_ui: { status: 'fallback', badge: 'Fallback · GUI (443)' },
      },
      deltaAlert: {
        severity: 'critical',
        title: 'End of Support Track — NimbleOS 5.x',
        summary: 'Legacy 5.x code is End of Support. Collection succeeds on /v1/*/detail (:5392), though some newer Alletra-only NVMe fields are absent or null.',
        bullets: [
          'Flag software version status prominently in Vulnerabilities & EOL and capture complete ACR + Initiator Group maps for replacement.',
        ],
      },
    },
  ],

  collectionMethods: [
    {
      id: 'nimble_rest',
      label: 'NimbleOS REST API v1 (HTTPS TCP 5392)',
      shortLabel: 'REST API (5392)',
      priorityRank: 1,
      transport: 'HTTPS TCP 5392 -> POST /v1/tokens -> GET /v1/*/detail?startRow=0&pageSize=500 -> DELETE /v1/tokens/{id}',
      outputFormat: 'Paginated JSON Payloads (startRow / endRow / totalRows envelope)',
      automationReadiness: 'Zero-Dependency Python · Full 22-Endpoint Detail Coverage',
      attributeCoverage: '100% Coverage Across Group/Arrays, Pools/Folders, Volumes, Snapshots, VolColls, Initiators/ACLs, FC/Eth Ports, Shelves/Disks, Policies & Alarms',
      limitations: 'Requires firewall TCP 5392 open (not just 443); guest RBAC may return 403 on /v1/users/detail (gracefully skipped).',
      bestWhenHint: 'Recommended · Direct read-only HTTPS TCP 5392 REST v1 API using POST /v1/tokens, startRow pagination, and mandatory DELETE logout.',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote:
          'Python 3 Standard Library ONLY — POST :5392/v1/tokens, X-Auth-Token header, startRow/pageSize=500 pagination, 403 skip on users/detail, DELETE /v1/tokens/{id} in finally:.',
        supportedLanguages: ['python'],
        scriptPreset: 'nimble_rest_py',
      },
    },
    {
      id: 'ssh_cli',
      label: 'NimbleOS SSH CLI',
      shortLabel: 'SSH CLI',
      priorityRank: 2,
      transport: 'SSH TCP 22 -> group / array / pool / vol / snap / volcoll / initiatorgrp / fc / nic / shelf / disk / stats',
      outputFormat: 'Structured Plain-Text CLI Archives (.txt via guest role)',
      automationReadiness: 'Zero-Dependency Bash · Full 21-Command CLI Coverage',
      attributeCoverage: 'Complete Coverage of Group, Controllers, Pools, Folders, Volumes, Snapshots, VolColls, Initiators, FC/Eth, Shelves, Disks & Stats',
      limitations: 'Tabular text output requires downstream parsing vs native REST JSON envelope.',
      bestWhenHint: 'Fallback when TCP 5392 is blocked by firewall · Non-interactive read-only SSH TCP 22 queries using guest role.',
      scriptConfig: {
        mode: 'two-file-script',
        preferredLanguageNote: 'Bash ONLY — SSH loop executing read-only NimbleOS CLI commands over TCP 22 as guest.',
        supportedLanguages: ['bash'],
        scriptPreset: 'nimble_ssh_cli',
      },
    },
    {
      id: 'web_ui',
      label: 'NimbleOS Web UI (443) & HPE InfoSight',
      shortLabel: 'Web UI / InfoSight',
      priorityRank: 3,
      transport: 'HTTPS TCP 443 Browser Console + HPE InfoSight Portal',
      outputFormat: 'Manual Visual Inspection & Support Bundle / CSV Export',
      automationReadiness: 'Manual Runbook (Zero Scripts)',
      attributeCoverage: 'NimbleOS Web Console & InfoSight Cross-Stack Telemetry',
      limitations: 'Not scriptable; requires manual export if API TCP 5392 and SSH TCP 22 are both unavailable.',
      bestWhenHint: 'Manual visual review & HPE InfoSight telemetry export only.',
      scriptConfig: {
        mode: 'manual-runbook',
        preferredLanguageNote: 'Manual NimbleOS Web UI (TCP 443) & HPE InfoSight portal runbook — zero automated scripts.',
        runbookSteps: [
          'Open https://192.0.2.99 (TCP 443) and log in as collector_ro (guest role).',
          'Capture Group Summary, Running Array OS Version, Array Serial (AF-20260001), Pools & Inline Dedupe/Compression Ratios.',
          'Export Volume list, Initiator Groups / ACRs, and FC/iSCSI Target Port WWPN/IQNs, and check Monitor -> Alarms.',
          'Review HPE InfoSight portal (if telemetry is connected) for cross-stack VMware latency and predictive EOL alerts.',
        ],
      },
    },
  ],

  officialGuides: [
    {
      title: 'HPE Alletra 5000 / 6000 & Nimble Storage REST API Reference (dp00006504en_us)',
      url: 'https://support.hpe.com/hpesc/public/docDisplay?docId=dp00006504en_us&docLocale=en_US',
      docVersionScope: 'Array OS 6.x / NimbleOS REST v1 (TCP 5392 · /v1/tokens & /v1/*/detail)',
      verificationBadge: 'Official HPE API Guide · Verified',
      lastVerifiedDate: '2026-12-02',
      description: 'Official documentation for HTTPS port 5392, /v1/tokens, X-Auth-Token, startRow/pageSize pagination, and MiB vs Byte schemas.',
    },
    {
      title: 'HPE NimbleOS / Array OS CLI Administration Reference (sd00005051en_us)',
      url: 'https://support.hpe.com/hpesc/public/docDisplay?docId=sd00005051en_us&docLocale=en_US',
      docVersionScope: 'useradmin, group, array, ctrlr, pool, vol, initiatorgrp, fc & stats CLI',
      verificationBadge: 'Official HPE CLI Guide · Verified',
      lastVerifiedDate: '2026-12-02',
      description: 'Documents read-only guest RBAC user creation (useradmin --add) and every operational CLI inspection command.',
    },
    {
      title: 'HPE Nimble Storage Hardware & Software Lifecycle Matrix (nmsceol-0007en_us)',
      url: 'https://support.hpe.com/hpesc/public/docDisplay?docId=nmsceol-0007en_us&docLocale=en_US',
      docVersionScope: 'Nimble AF / HF / SF EOSL & Array OS 6.0.x EOSS (Jul 31, 2024)',
      verificationBadge: 'Official HPE Lifecycle Notice · Verified',
      lastVerifiedDate: '2026-12-02',
      description: 'Authoritative End-of-Sale and End-of-Support timeline for Nimble Gen4/Gen5 hardware and NimbleOS 5.x / 6.0.x software.',
    },
    {
      title: 'HPE Alletra 5000/6000 & NimbleOS 6.x Support & Release Notice (a00141307en_us)',
      url: 'https://support.hpe.com/hpesc/public/docDisplay?docId=a00141307en_us&docLocale=en_US',
      docVersionScope: 'Array OS 6.1.3.x / 6.1.2.x Release & Security Matrix',
      verificationBadge: 'Official HPE Notice · Verified',
      lastVerifiedDate: '2026-12-02',
      description: 'Active Array OS release tracks, maintenance patches, and hardware compatibility guidance.',
    },
  ],

  networkRequirements: [
    {
      protocol: 'HTTPS',
      port: 'TCP 5392',
      direction: 'Collector Host -> Group Management IP (192.0.2.99)',
      methods: ['nimble_rest'],
      purpose: 'NimbleOS / Array OS REST API v1 (/v1/tokens & /v1/*/detail paginated endpoints)',
      notes: 'Critical: REST API listens on TCP 5392, NOT TCP 443!',
    },
    {
      protocol: 'SSH',
      port: 'TCP 22',
      direction: 'Collector Host -> Group Management IP (192.0.2.99)',
      methods: ['ssh_cli'],
      purpose: 'Non-interactive read-only NimbleOS CLI execution (group, array, vol, initiatorgrp, fc, stats)',
      notes: 'Uses built-in read-only guest role.',
    },
    {
      protocol: 'HTTPS',
      port: 'TCP 443',
      direction: 'Admin Browser -> Group Management IP (192.0.2.99)',
      methods: ['web_ui'],
      purpose: 'NimbleOS Web Console browser session and HPE InfoSight outbound HTTPS review',
      notes: 'Web UI only — do not target TCP 443 in REST collector scripts.',
    },
  ],

  authMethods: [
    {
      id: 'nimble-auth-rest',
      method: 'nimble_rest',
      title: 'Token Exchange via POST :5392/v1/tokens + X-Auth-Token + DELETE Logout',
      roleRequired: 'guest (read-only)',
      neverRequestRoles: ['administrator', 'poweruser', 'operator'],
      endpointOrCommand: 'POST https://192.0.2.99:5392/v1/tokens -> X-Auth-Token -> DELETE /v1/tokens/{id}',
      sessionHeaderOrMechanism: 'Header: X-Auth-Token: <data.session_token> | Logout uses data.id in URL',
      readOnlyGuarantee: 'guest role permits read-only GET queries and blocks configuration changes or provisioning.',
      steps: [
        'Create user collector_ro with --role guest.',
        'POST username/password JSON to :5392/v1/tokens and capture both data.session_token and data.id.',
        'Pass X-Auth-Token on all GET /v1/*/detail?startRow=0&pageSize=500 requests, handle 403 cleanly on users/detail, and call DELETE /v1/tokens/{data.id} in finally:.',
      ],
    },
    {
      id: 'nimble-auth-ssh',
      method: 'ssh_cli',
      title: 'SSH Read-Only Auth (guest Role)',
      roleRequired: 'guest',
      neverRequestRoles: ['administrator', 'poweruser', 'operator'],
      endpointOrCommand: 'ssh collector_ro@192.0.2.99 "group --info"',
      sessionHeaderOrMechanism: 'SSH Password or Public Key',
      readOnlyGuarantee: 'guest role restricts SSH commands strictly to read-only state/statistics display.',
      steps: [
        'Provision collector_ro with --role guest via useradmin --add.',
        'Execute single-line SSH queries over TCP 22.',
      ],
    },
    {
      id: 'nimble-auth-webui',
      method: 'web_ui',
      title: 'Web UI Login (TCP 443) + HPE InfoSight',
      roleRequired: 'guest',
      neverRequestRoles: ['administrator', 'poweruser'],
      endpointOrCommand: 'https://192.0.2.99',
      sessionHeaderOrMechanism: 'Browser HTTPS TCP 443 Session',
      readOnlyGuarantee: 'Guest browser access cannot create volumes, schedules, or initiator groups.',
      steps: ['Sign into https://192.0.2.99 as collector_ro (TCP 443 GUI).'],
    },
  ],

  commands: [
    // Auth & Session Lifecycle (TCP 5392)
    { id: 'cmd-nmb-auth-post', method: 'nimble_rest', kind: 'auth', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/v1/tokens', targetFileName: 'tokens_post.json', paginationNotes: 'Port 5392. Body: {"data":{"username","password"}}. Capture data.session_token (X-Auth-Token) AND data.id (DELETE target).', feedsTabs: ['Group & Array Summary'], description: 'Authenticate to NimbleOS REST v1 on TCP 5392 and issue session token.' },
    { id: 'cmd-nmb-auth-del', method: 'nimble_rest', kind: 'auth', minUseCase: 'infra', httpMethod: 'DELETE', commandOrPath: '/v1/tokens/{token_id}', targetFileName: 'tokens_delete.json', paginationNotes: 'Mandatory cleanup in finally: using data.id UUID (NOT session_token).', feedsTabs: ['Group & Array Summary'], description: 'Terminate active REST session token cleanly in finally block.' },

    // 22 Verified Paginated GET /v1/*/detail Endpoints (TCP 5392)
    { id: 'cmd-nmb-arrays', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/arrays/detail', targetFileName: 'arrays.json', paginationNotes: 'startRow/pageSize=500. usable_capacity_bytes/raw/usage in Bytes.', feedsTabs: ['Group & Array Summary', 'Hardware, Shelves & Disks', 'Performance Metrics', 'Vulnerabilities & EOL'], description: 'Array identity, serial (AF-20260001), model, Array OS version, usable/raw Bytes & NIC list.' },
    { id: 'cmd-nmb-ctrlrs', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/controllers/detail', targetFileName: 'controllers.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Group & Array Summary', 'Hardware, Shelves & Disks'], description: 'Controller A & B role (active/standby), state, support IPs, PSU/fan/temp status & NVMe cards.' },
    { id: 'cmd-nmb-sw', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/software_versions/detail', targetFileName: 'software_versions.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Group & Array Summary', 'Vulnerabilities & EOL'], description: 'Installed & available NimbleOS / Array OS builds and signature/release dates for EOSL matching.' },
    { id: 'cmd-nmb-users', method: 'nimble_rest', kind: 'data', minUseCase: 'migration', httpMethod: 'GET', commandOrPath: '/v1/users/detail', targetFileName: 'users.json', paginationNotes: 'Optional endpoint: gracefully skip if guest RBAC returns HTTP 403.', feedsTabs: ['Group & Array Summary'], description: 'Configured management accounts and RBAC roles (handles 403 gracefully under strict guest ACLs).' },
    { id: 'cmd-nmb-pools', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/pools/detail', targetFileName: 'pools.json', paginationNotes: 'capacity, free_space, usage in Bytes (/ 1024^3 = GiB).', feedsTabs: ['Group & Array Summary', 'Storage Pools & Folders'], description: 'Storage pools, capacity/free Bytes, inline dedupe/compression/DRR ratios & volume counts.' },
    { id: 'cmd-nmb-folders', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/folders/detail', targetFileName: 'folders.json', paginationNotes: 'limit_bytes & usage_bytes in Bytes.', feedsTabs: ['Storage Pools & Folders'], description: 'Folder FQN quotas, vVol agent types, compressed vol/snap usage & pool bindings.' },
    { id: 'cmd-nmb-vols', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/volumes/detail', targetFileName: 'volumes.json', paginationNotes: 'MIXED UNITS: size is in MiB (/ 1024 = GiB), while vol_usage_compressed_bytes is in Bytes! Includes avg_stats_last_5mins.', feedsTabs: ['Volumes (Block)', 'Performance Metrics'], description: 'Block volumes, 32-hex serial_number, iSCSI IQN, size [MiB!], compressed usage [Bytes!], perf policy & 5-min IOPS/latency.' },
    { id: 'cmd-nmb-snaps', method: 'nimble_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/v1/snapshots/detail', targetFileName: 'snapshots.json', paginationNotes: 'new_data_compressed_bytes in Bytes; vol_size in MiB.', feedsTabs: ['Snapshots & VolColls'], description: 'Snapshots linked to parent vol_name, schedule, replication_status & delta compressed Bytes.' },
    { id: 'cmd-nmb-volcolls', method: 'nimble_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/v1/volume_collections/detail', targetFileName: 'volume_collections.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Snapshots & VolColls', 'Replication & Alarms'], description: 'Volume collections, app sync (vss/vmware), schedules, member volumes & downstream DR partners.' },
    { id: 'cmd-nmb-igrps', method: 'nimble_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/v1/initiator_groups/detail', targetFileName: 'initiator_groups.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Initiator Groups & ACLs'], description: 'Host initiator groups, access_protocol (fc/iscsi), host_type, WWPNs, IQNs & target subnets.' },
    { id: 'cmd-nmb-acrs', method: 'nimble_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/v1/access_control_records/detail', targetFileName: 'access_control_records.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Volumes (Block)', 'Initiator Groups & ACLs'], description: 'Access Control Records (ACRs) binding volumes, initiator groups, apply_to (volume/snapshot/both) & LUN IDs.' },
    { id: 'cmd-nmb-fcports', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/fibre_channel_ports/detail', targetFileName: 'fibre_channel_ports.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Target Ports (FC / Eth / Subnets)'], description: 'Physical FC HBA ports (fc1a/fc1b), link status, negotiated/max speed (32G) & connected fabric switch/port.' },
    { id: 'cmd-nmb-fcif', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/fibre_channel_interfaces/detail', targetFileName: 'fibre_channel_interfaces.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Target Ports (FC / Eth / Subnets)'], description: 'FC target interfaces mapping fc_port_name to Target WWNN and WWPN.' },
    { id: 'cmd-nmb-fcsess', method: 'nimble_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/v1/fibre_channel_sessions/detail', targetFileName: 'fibre_channel_sessions.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Target Ports (FC / Eth / Subnets)'], description: 'Active FC PRLI fabric sessions connecting host initiator WWPNs to controller target WWPNs.' },
    { id: 'cmd-nmb-nics', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/network_interfaces/detail', targetFileName: 'network_interfaces.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Target Ports (FC / Eth / Subnets)'], description: 'Management and iSCSI data NICs (eth1/eth2), MACs, speeds, MTUs (1500/9000) & assigned IPs.' },
    { id: 'cmd-nmb-subnets', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/subnets/detail', targetFileName: 'subnets.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Target Ports (FC / Eth / Subnets)'], description: 'Network subnets (mgmt/data), VLAN IDs, netmasks, MTU 9000 jumbo verification & iSCSI discovery IPs.' },
    { id: 'cmd-nmb-shelves', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/shelves/detail', targetFileName: 'shelves.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Hardware, Shelves & Disks'], description: 'Head and expansion shelves, serials, models & overall PSU/fan/temp sensor health.' },
    { id: 'cmd-nmb-disks', method: 'nimble_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1/disks/detail', targetFileName: 'disks.json', paginationNotes: 'disk.size in Bytes (/ 1024^3 = GiB).', feedsTabs: ['Hardware, Shelves & Disks', 'Vulnerabilities & EOL'], description: 'Drive slots, vendor/model, firmware_version (advisory match), media type (ssd/hdd), byte size & RAID state.' },
    { id: 'cmd-nmb-perfpol', method: 'nimble_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/v1/performance_policies/detail', targetFileName: 'performance_policies.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Replication & Alarms'], description: 'Performance policies (VMware ESX, SQL, Oracle): block_size, compress, dedupe & cache flags.' },
    { id: 'cmd-nmb-prottmpl', method: 'nimble_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: '/v1/protection_templates/detail', targetFileName: 'protection_templates.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Replication & Alarms'], description: 'Reusable snapshot & replication protection templates applied to volume collections.' },
    { id: 'cmd-nmb-partners', method: 'nimble_rest', kind: 'data', minUseCase: 'migration', httpMethod: 'GET', commandOrPath: '/v1/replication_partners/detail', targetFileName: 'replication_partners.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Replication & Alarms'], description: 'Downstream/upstream DR replication partners, peer IPs, ports (4213/4214) & liveness.' },
    { id: 'cmd-nmb-alarms', method: 'nimble_rest', kind: 'data', minUseCase: 'migration', httpMethod: 'GET', commandOrPath: '/v1/alarms/detail', targetFileName: 'alarms.json', paginationNotes: 'startRow/pageSize=500.', feedsTabs: ['Replication & Alarms'], description: 'Active and acknowledged hardware, network & replication alarms.' },

    // 21 SSH CLI Commands (1:1 Read-Only Parity via guest Role)
    { id: 'cmd-nmb-cli-group', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'group --info', targetFileName: 'group_info.txt', cliOutputFileName: 'group_info.txt', feedsTabs: ['Group & Array Summary'], description: 'Group name, management IP, DNS/NTP & version summary.' },
    { id: 'cmd-nmb-cli-array', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'array --list', targetFileName: 'array_list.txt', cliOutputFileName: 'array_list.txt', feedsTabs: ['Group & Array Summary', 'Hardware, Shelves & Disks'], description: 'Arrays in group, serial numbers, models, OS versions & status.' },
    { id: 'cmd-nmb-cli-ctrlr', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'ctrlr --list', targetFileName: 'ctrlr_list.txt', cliOutputFileName: 'ctrlr_list.txt', feedsTabs: ['Group & Array Summary', 'Hardware, Shelves & Disks'], description: 'Controller A & B role, state, hardware health & support IPs.' },
    { id: 'cmd-nmb-cli-ver', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'version', targetFileName: 'version.txt', cliOutputFileName: 'version.txt', feedsTabs: ['Group & Array Summary', 'Vulnerabilities & EOL'], description: 'Active NimbleOS / Array OS version string.' },
    { id: 'cmd-nmb-cli-users', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'useradmin --list', targetFileName: 'useradmin_list.txt', cliOutputFileName: 'useradmin_list.txt', feedsTabs: ['Group & Array Summary'], description: 'Configured user accounts & RBAC roles.' },
    { id: 'cmd-nmb-cli-pool', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'pool --list', targetFileName: 'pool_list.txt', cliOutputFileName: 'pool_list.txt', feedsTabs: ['Group & Array Summary', 'Storage Pools & Folders'], description: 'Storage pools, capacities, usage & dedupe/compression ratios.' },
    { id: 'cmd-nmb-cli-folder', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'folder --list', targetFileName: 'folder_list.txt', cliOutputFileName: 'folder_list.txt', feedsTabs: ['Storage Pools & Folders'], description: 'Folders, pool bindings, usage & quota limits.' },
    { id: 'cmd-nmb-cli-vol', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'vol --list', targetFileName: 'vol_list.txt', cliOutputFileName: 'vol_list.txt', feedsTabs: ['Volumes (Block)'], description: 'Volumes, provisioned MiB size, compressed usage, online state & perf policy.' },
    { id: 'cmd-nmb-cli-snap', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'snap --list', targetFileName: 'snap_list.txt', cliOutputFileName: 'snap_list.txt', feedsTabs: ['Snapshots & VolColls'], description: 'Volume snapshots, creation timestamps & delta space.' },
    { id: 'cmd-nmb-cli-volcoll', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'volcoll --list', targetFileName: 'volcoll_list.txt', cliOutputFileName: 'volcoll_list.txt', feedsTabs: ['Snapshots & VolColls', 'Replication & Alarms'], description: 'Volume collections, schedules & replication partner associations.' },
    { id: 'cmd-nmb-cli-igrp', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'initiatorgrp --list', targetFileName: 'initiatorgrp_list.txt', cliOutputFileName: 'initiatorgrp_list.txt', feedsTabs: ['Initiator Groups & ACLs'], description: 'Initiator groups, FC WWPNs & iSCSI IQNs.' },
    { id: 'cmd-nmb-cli-fc', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'fc --list', targetFileName: 'fc_list.txt', cliOutputFileName: 'fc_list.txt', feedsTabs: ['Target Ports (FC / Eth / Subnets)'], description: 'FC ports, target WWNN/WWPN, speeds & fabric connectivity.' },
    { id: 'cmd-nmb-cli-nic', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'nic --list', targetFileName: 'nic_list.txt', cliOutputFileName: 'nic_list.txt', feedsTabs: ['Target Ports (FC / Eth / Subnets)'], description: 'Ethernet mgmt & iSCSI interfaces, speeds, MTUs & links.' },
    { id: 'cmd-nmb-cli-subnet', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'subnet --list', targetFileName: 'subnet_list.txt', cliOutputFileName: 'subnet_list.txt', feedsTabs: ['Target Ports (FC / Eth / Subnets)'], description: 'Mgmt and data subnets, VLAN IDs, MTUs & discovery IPs.' },
    { id: 'cmd-nmb-cli-shelf', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'shelf --list', targetFileName: 'shelf_list.txt', cliOutputFileName: 'shelf_list.txt', feedsTabs: ['Hardware, Shelves & Disks'], description: 'Head & expansion shelves, models, serials & sensor states.' },
    { id: 'cmd-nmb-cli-disk', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'disk --list', targetFileName: 'disk_list.txt', cliOutputFileName: 'disk_list.txt', feedsTabs: ['Hardware, Shelves & Disks', 'Vulnerabilities & EOL'], description: 'Physical drive bays, vendor/model, firmware & RAID state.' },
    { id: 'cmd-nmb-cli-perf', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'perfpolicy --list', targetFileName: 'perfpolicy_list.txt', cliOutputFileName: 'perfpolicy_list.txt', feedsTabs: ['Replication & Alarms'], description: 'Application performance policies (block size, dedupe, compression).' },
    { id: 'cmd-nmb-cli-prot', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'prottmpl --list', targetFileName: 'prottmpl_list.txt', cliOutputFileName: 'prottmpl_list.txt', feedsTabs: ['Replication & Alarms'], description: 'Snapshot & replication protection templates.' },
    { id: 'cmd-nmb-cli-partner', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'partner --list', targetFileName: 'partner_list.txt', cliOutputFileName: 'partner_list.txt', feedsTabs: ['Replication & Alarms'], description: 'Replication partners & liveness state.' },
    { id: 'cmd-nmb-cli-alarm', method: 'ssh_cli', kind: 'data', minUseCase: 'migration', commandOrPath: 'alarm --list', targetFileName: 'alarm_list.txt', cliOutputFileName: 'alarm_list.txt', feedsTabs: ['Replication & Alarms'], description: 'Active & acknowledged system alarms.' },
    { id: 'cmd-nmb-cli-stats', method: 'ssh_cli', kind: 'data', minUseCase: 'pre_migration', commandOrPath: 'stats --array NMB-AF40-01', targetFileName: 'stats_array.txt', cliOutputFileName: 'stats_array.txt', feedsTabs: ['Performance Metrics'], description: 'Array & volume IOPS, throughput and latency counters.' },

    // Web UI Manual Captures
    { id: 'cmd-nmb-ui-gui', method: 'web_ui', kind: 'data', minUseCase: 'infra', commandOrPath: 'Web UI (443) & HPE InfoSight -> Group / Pools / Volumes / Alarms', targetFileName: 'nimble_infosight_export.zip', feedsTabs: ['Group & Array Summary', 'Storage Pools & Folders', 'Volumes (Block)', 'Snapshots & VolColls', 'Initiator Groups & ACLs', 'Target Ports (FC / Eth / Subnets)', 'Hardware, Shelves & Disks', 'Replication & Alarms', 'Performance Metrics'], description: 'Manual NimbleOS GUI and HPE InfoSight portal inventory/telemetry capture.' },
  ],

  syntheticFiles: [
    { id: 'sf-nmb-arrays', fileName: 'arrays.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/arrays/detail', description: 'Array identity, serial, model & capacity Bytes.', schemaHighlights: ['data[0].serial', 'version', 'usable_capacity_bytes'], content: NIMBLE_SYNTH_ARRAYS },
    { id: 'sf-nmb-ctrlrs', fileName: 'controllers.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/controllers/detail', description: 'Controller A (active) & B (standby) status.', schemaHighlights: ['data[].role', 'state'], content: NIMBLE_SYNTH_CONTROLLERS },
    { id: 'sf-nmb-sw', fileName: 'software_versions.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/software_versions/detail', description: 'Current & available Array OS versions.', schemaHighlights: ['data[].version', 'status'], content: NIMBLE_SYNTH_SW_VERSIONS },
    { id: 'sf-nmb-users', fileName: 'users.json', method: 'nimble_rest', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/users/detail', description: 'Configured group accounts & RBAC roles (or 403 skip).', schemaHighlights: ['data[].role'], content: NIMBLE_SYNTH_USERS },
    { id: 'sf-nmb-pools', fileName: 'pools.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/pools/detail', description: 'Storage pools (Bytes) & inline data reduction ratios.', schemaHighlights: ['data[0].capacity', 'data_reduction_ratio'], content: NIMBLE_SYNTH_POOLS },
    { id: 'sf-nmb-folders', fileName: 'folders.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/folders/detail', description: 'Folders, FQN quotas & compressed usage Bytes.', schemaHighlights: ['data[].fqn', 'agent_type'], content: NIMBLE_SYNTH_FOLDERS },
    { id: 'sf-nmb-vols', fileName: 'volumes.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/volumes/detail', description: 'Volumes (size in MiB; vol_usage in Bytes) & 5-min perf.', schemaHighlights: ['data[].size', 'vol_usage_compressed_bytes', 'avg_stats_last_5mins'], content: NIMBLE_SYNTH_VOLUMES },
    { id: 'sf-nmb-snaps', fileName: 'snapshots.json', method: 'nimble_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/snapshots/detail', description: 'Snapshots linked to vol_name & vol_coll_name.', schemaHighlights: ['data[].vol_name', 'new_data_compressed_bytes'], content: NIMBLE_SYNTH_SNAPSHOTS },
    { id: 'sf-nmb-volcolls', fileName: 'volume_collections.json', method: 'nimble_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/volume_collections/detail', description: 'Volume collection schedules & DR replication partners.', schemaHighlights: ['data[].app_sync', 'schedule_list'], content: NIMBLE_SYNTH_VOLCOLLS },
    { id: 'sf-nmb-igrps', fileName: 'initiator_groups.json', method: 'nimble_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/initiator_groups/detail', description: 'Initiator groups with FC WWPNs & iSCSI IQNs.', schemaHighlights: ['data[].fc_initiators', 'host_type'], content: NIMBLE_SYNTH_IGROUPS },
    { id: 'sf-nmb-acrs', fileName: 'access_control_records.json', method: 'nimble_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/access_control_records/detail', description: 'ACR mappings binding volumes, initiator groups & LUNs.', schemaHighlights: ['data[].vol_name', 'lun'], content: NIMBLE_SYNTH_ACRS },
    { id: 'sf-nmb-fcports', fileName: 'fibre_channel_ports.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/fibre_channel_ports/detail', description: 'Physical FC ports, 32G speeds & fabric switch links.', schemaHighlights: ['data[].fc_port_name', 'link_info'], content: NIMBLE_SYNTH_FC_PORTS },
    { id: 'sf-nmb-fcif', fileName: 'fibre_channel_interfaces.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/fibre_channel_interfaces/detail', description: 'Target FC WWNN & WWPN bindings.', schemaHighlights: ['data[].wwpn'], content: NIMBLE_SYNTH_FC_INTERFACES },
    { id: 'sf-nmb-fcsess', fileName: 'fibre_channel_sessions.json', method: 'nimble_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/fibre_channel_sessions/detail', description: 'Active FC PRLI initiator-to-target sessions.', schemaHighlights: ['data[].initiator_wwpn', 'target_wwpn'], content: NIMBLE_SYNTH_FC_SESSIONS },
    { id: 'sf-nmb-nics', fileName: 'network_interfaces.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/network_interfaces/detail', description: 'Ethernet mgmt & iSCSI data NICs.', schemaHighlights: ['data[].link_speed', 'mtu'], content: NIMBLE_SYNTH_NICS },
    { id: 'sf-nmb-subnets', fileName: 'subnets.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/subnets/detail', description: 'Mgmt/data subnets, VLANs & discovery IPs.', schemaHighlights: ['data[].type', 'vlan_id'], content: NIMBLE_SYNTH_SUBNETS },
    { id: 'sf-nmb-shelves', fileName: 'shelves.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/shelves/detail', description: 'Chassis shelves & PSU/fan/temp health.', schemaHighlights: ['data[].serial', 'psu_overall_status'], content: NIMBLE_SYNTH_SHELVES },
    { id: 'sf-nmb-disks', fileName: 'disks.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :5392/v1/disks/detail', description: 'Drives, firmware revisions & byte capacities.', schemaHighlights: ['data[].firmware_version', 'size'], content: NIMBLE_SYNTH_DISKS },
    { id: 'sf-nmb-perfpol', fileName: 'performance_policies.json', method: 'nimble_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/performance_policies/detail', description: 'Volume performance policies.', schemaHighlights: ['data[].block_size', 'dedupe_enabled'], content: NIMBLE_SYNTH_PERFPOLICIES },
    { id: 'sf-nmb-prottmpl', fileName: 'protection_templates.json', method: 'nimble_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/protection_templates/detail', description: 'Snapshot/DR protection templates.', schemaHighlights: ['data[].schedule_list'], content: NIMBLE_SYNTH_PROTTMPLS },
    { id: 'sf-nmb-partners', fileName: 'replication_partners.json', method: 'nimble_rest', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/replication_partners/detail', description: 'Peer DR replication partners.', schemaHighlights: ['data[].hostname', 'is_alive'], content: NIMBLE_SYNTH_PARTNERS },
    { id: 'sf-nmb-alarms', fileName: 'alarms.json', method: 'nimble_rest', minUseCase: 'migration', format: 'json', sourceCommandOrPath: 'GET :5392/v1/alarms/detail', description: 'Active & acknowledged alarms.', schemaHighlights: ['data[].severity', 'activity'], content: NIMBLE_SYNTH_ALARMS },
    { id: 'sf-nmb-cdate', fileName: 'collection-date.json', method: 'nimble_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'collector UTC timestamp', description: 'UTC timestamp written by collect_nimble_api.py.', schemaHighlights: ['collected_at_utc', 'rest_port'], content: NIMBLE_SYNTH_COLLECTION_DATE },

    // SSH CLI Sample Outputs
    {
      id: 'sf-nmb-cli-array',
      fileName: 'array_list.txt',
      method: 'ssh_cli',
      minUseCase: 'infra',
      format: 'txt',
      sourceCommandOrPath: 'array --list',
      description: 'Read-only SSH array --list text output.',
      schemaHighlights: ['Name', 'Serial', 'Model', 'Version'],
      content: `Name         Serial       Model  Version              Status\n------------------------------------------------------------\nNMB-AF40-01  AF-20260001  AF40   6.1.3.200-1129400    reachable`,
    },
    {
      id: 'sf-nmb-cli-vol',
      fileName: 'vol_list.txt',
      method: 'ssh_cli',
      minUseCase: 'infra',
      format: 'txt',
      sourceCommandOrPath: 'vol --list',
      description: 'Read-only SSH vol --list output showing MiB size vs compressed MB/GiB.',
      schemaHighlights: ['Name', 'Size (MB)', 'Usage', 'Online'],
      content: `Name            Size (MB)   Usage    Pool     Perf Policy      Online\n----------------------------------------------------------------------\nVOL-VMFS-01     4194304     1.46 TiB default  VMware ESX 5/6/7 Yes\nVOL-SQL-DATA01  2097152     800 GiB  default  SQL Server       Yes`,
    },
  ],

  reportTabs: [
    {
      reportName: 'Group & Array Summary',
      description: 'Group GRP-NIMBLE-01 identity, Array serial AF-20260001, Array OS 6.1.3.x build, Active/Standby Controllers A & B & pool capacity hub.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Array Name',
      previewRows: [
        {
          'Array Name': 'NMB-AF40-01',
          'Group Name': 'GRP-NIMBLE-01',
          'Model & Serial': 'AF40 (AF-20260001)',
          'Array OS Build': '6.1.3.200-1129400-opt',
          'Controllers (A / B)': 'active / standby (192.0.2.98 / 192.0.2.99)',
          'Usable Capacity (Bytes -> TiB)': '20.0 TiB (21,990,232,555,520 B)',
          'Data Reduction Ratio': '3.93x (Dedupe 2.34x · Comp 1.68x)',
          'Storage Pools & Folders': '1 Pool / 1 Folder ->',
          'Volumes (Block)': '2 Volumes ->',
          'Snapshots & VolColls': '1 Snap / 1 VolColl ->',
          'Initiator Groups & ACLs': '1 IGrp / 2 ACRs ->',
          'Target Ports (FC / Eth / Subnets)': '2 FC + 2 Eth ->',
          'Hardware, Shelves & Disks': '1 Shelf / 24 SSDs ->',
          'Replication & Alarms': '1 Partner / 1 Alarm ->',
          'Performance Metrics': '30,160 Combined IOPS ->',
          'Vulnerabilities & EOL': 'EOSL Check (nmsceol-0007en_us) ->',
        },
      ],
    },
    {
      reportName: 'Storage Pools & Folders',
      description: 'Storage pools (capacity/free_space/usage in Bytes!), inline dedupe/compression data reduction & folder FQN quota/agent bindings.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Pool / Folder',
      previewRows: [
        {
          'Pool / Folder': 'default (/FLD-VMWARE)',
          'Capacity (Bytes -> TiB)': '20.0 TiB (21,990,232,555,520 B)',
          'Used / Free (TiB)': '8.79 TiB Used / 11.21 TiB Free',
          'Dedupe / Compression / DRR': '2.34x / 1.68x / 3.93x Overall',
          'Folder Agent & Quota': 'vvol · 10.0 TiB Limit (1.46 TiB Comp Used)',
        },
      ],
    },
    {
      reportName: 'Volumes (Block)',
      description: 'Normalized mixed units: size (MiB / 1024 = GiB) vs vol_usage_compressed_bytes (Bytes / 1024^3 = GiB), 32-hex serials, perf policies & ACRs.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Volume Name',
      previewRows: [
        {
          'Volume Name': 'VOL-VMFS-01',
          'Serial (32-Hex) / IQN Tail': '5596fd1da1c87b8d6c9ce900d3040001',
          'Pool / Folder': 'default / FLD-VMWARE',
          'Provisioned (MiB -> GiB)': '4,096 GiB (4,194,304 MiB)',
          'Compressed Used (Bytes -> GiB)': '1,500 GiB (1,610,612,736,000 B)',
          'Perf Policy & VolColl': 'VMware ESX 5/6/7 · VC-VMWARE-HOURLY',
          'Mapped Initiator Group & LUN': 'IG-ESXI-PROD (LUN 0 · FC/iSCSI)',
        },
        {
          'Volume Name': 'VOL-SQL-DATA01',
          'Serial (32-Hex) / IQN Tail': '5596fd1da1c87b8d6c9ce900d3040002',
          'Pool / Folder': 'default / Root',
          'Provisioned (MiB -> GiB)': '2,048 GiB (2,097,152 MiB)',
          'Compressed Used (Bytes -> GiB)': '800 GiB (858,993,459,200 B)',
          'Perf Policy & VolColl': 'SQL Server · VC-SQL-DAILY',
          'Mapped Initiator Group & LUN': 'IG-ESXI-PROD (LUN 1 · FC)',
        },
      ],
    },
    {
      reportName: 'Snapshots & VolColls',
      description: 'Volume Collections (app sync, hourly/daily schedules, DR partners) and Snapshots with delta new_data_compressed_bytes.',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Snapshot / VolColl',
      previewRows: [
        {
          'Snapshot / VolColl': 'VC-VMWARE-HOURLY -> ...::12:00:00',
          'Parent Volume': 'VOL-VMFS-01',
          'App Sync & Schedule': 'vss (vcenter-01.corp.local) · Hourly (Retain 24 / DR 48)',
          'Delta Compressed (Bytes -> GiB)': '120 GiB (128,849,018,880 B)',
          'Replication Status': 'complete -> NMB-DR-02',
        },
      ],
    },
    {
      reportName: 'Initiator Groups & ACLs',
      description: 'Initiator Groups (FC WWPNs & iSCSI IQNs), host OS profiles & Access Control Records (ACR) binding volumes to LUN IDs.',
      minUseCase: 'pre_migration',
      isGeneralSheet: true,
      keyColumn: 'Initiator Group',
      previewRows: [
        {
          'Initiator Group': 'IG-ESXI-PROD',
          'Host Type & Protocol': 'VMware · FC + iSCSI',
          'FC WWPNs / iSCSI IQNs': '21:00:00:24:ff:31:d0:01, ...d0:02 | iqn.1998-01.com.vmware:esxi-01',
          'Mapped Volume & LUN (ACR)': 'VOL-VMFS-01 (LUN 0, apply_to=both) · VOL-SQL-DATA01 (LUN 1)',
        },
      ],
    },
    {
      reportName: 'Target Ports (FC / Eth / Subnets)',
      description: 'FC ports (fc1a/fc1b), Target WWNN/WWPNs, active FC PRLI sessions, Ethernet iSCSI NICs, VLANs, MTU 9000 & discovery subnets.',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Port / Interface',
      previewRows: [
        {
          'Port / Interface': 'fc1a.1 (Controller A)',
          Protocol: 'FC (32G Up)',
          'Target WWPN / IP & VLAN': '56:c9:ce:90:5d:ba:40:01 (Switch BRCD-FAB-A-01 Port 12)',
          'MTU / PRLI Session': 'PRLI Active <- 21:00:00:24:ff:31:d0:01 (ESXI-01-HBA0)',
        },
        {
          'Port / Interface': 'eth2 (Controller A)',
          Protocol: 'iSCSI (25G Up)',
          'Target WWPN / IP & VLAN': '192.0.2.100 (Subnet iscsi-data-a · VLAN 110 · Disc 192.0.2.101)',
          'MTU / PRLI Session': 'MTU 9000 Jumbo Frames Verified',
        },
      ],
    },
    {
      reportName: 'Hardware, Shelves & Disks',
      description: 'Controller A & B hardware sensors (PSU/Fan/Temp/NVMe), head & expansion shelf serials, drive slots, SSD firmware revisions & RAID status.',
      minUseCase: 'infra',
      isGeneralSheet: false,
      keyColumn: 'Component / Slot',
      previewRows: [
        {
          'Component / Slot': 'Shelf SH-20260001 · Slot 0',
          'Model & FW Revision': 'SAMSUNG MZILS1T9HCHP (FW: GPJA0H3Q)',
          'Capacity (Bytes -> GiB)': '1,788 GiB (SSD · RAID okay)',
          'Shelf Sensors (PSU/Fan/Temp)': 'Controller A/B Active-Standby · OK / OK / OK',
        },
      ],
    },
    {
      reportName: 'Replication & Alarms',
      description: 'Replication Partners (liveness & control/data ports 4213/4214), Performance Policies, Protection Templates & system Alarms.',
      minUseCase: 'migration',
      isGeneralSheet: false,
      keyColumn: 'Partner / Policy / Alarm',
      previewRows: [
        {
          'Partner / Policy / Alarm': 'NMB-DR-02 (DR-WEST-NIMBLE)',
          Category: 'Replication Partner',
          'Config / Endpoint': '192.0.2.201 (Ports 4213 / 4214 · is_alive=true)',
          'Perf Policies & Templates': 'VMware ESX 5/6/7 (4K · Dedupe) · TMPL-VMWARE-DR',
          'Active Alarms': '1 Warning Acknowledged (eth2 MTU notice)',
        },
      ],
    },
    {
      reportName: 'Performance Metrics',
      description: '5-minute trailing telemetry from volumes/detail avg_stats_last_5mins (read/write IOPS, latency microseconds, throughput bytes/s).',
      minUseCase: 'pre_migration',
      isGeneralSheet: false,
      keyColumn: 'Volume Name',
      previewRows: [
        {
          'Volume Name': 'VOL-VMFS-01',
          'Read / Write / Combined IOPS': '14,250 R / 5,180 W (19,430 Combined IOPS)',
          'Read / Write Avg Latency (us)': '290 us Read / 410 us Write (322 us Combined)',
          'Throughput (MB/s)': '607.2 MB/s Combined (445.3 R / 161.9 W)',
        },
      ],
    },
    {
      reportName: 'Vulnerabilities & EOL',
      description: 'External Master Lifecycle DB joined on Array Model + Serial + Array OS Build (flags 6.0.x EOSS Jul 31, 2024 & NimbleOS 5.x EOS per nmsceol-0007en_us).',
      minUseCase: 'infra',
      isGeneralSheet: true,
      keyColumn: 'Array Model & Serial',
      previewRows: [
        {
          'Array Model & Serial': 'AF40 (AF-20260001)',
          'Running OS Track': '6.1.3.200-1129400-opt (Active Recommended)',
          'EOSL / EOSS Notice': 'nmsceol-0007en_us (6.0.x EOSS Jul 31 2024 · 5.x EOS)',
          'Drive / Security Advisories': 'Join External HPE Advisory DB (Drive FW: GPJA0H3Q)',
        },
      ],
    },
  ],

  reportHeaders: [
    // Sheet 1: Group & Array Summary
    { id: 'nmb-s1-name', reportName: 'Group & Array Summary', mainColumnName: 'Identity', columnName: 'Array Name & Group', rawFieldPath: 'data[].name + volume.owned_by_group', cliFieldPath: 'group --info + array --list -> Name', webUiFieldPath: 'Web UI -> Hardware -> Array Name', fileName: 'arrays.json', cliFileName: 'array_list.txt', metricUnitType: 'String', logicsIfAny: 'Synthetic GRP-NIMBLE-01 / NMB-AF40-01', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s1-serial', reportName: 'Group & Array Summary', mainColumnName: 'Identity', columnName: 'Array Serial & Hardware Model', rawFieldPath: 'data[].serial / model / model_sub_type', cliFieldPath: 'array --list -> Serial / Model', webUiFieldPath: 'Web UI -> Array Serial', fileName: 'arrays.json', cliFileName: 'array_list.txt', metricUnitType: 'String', logicsIfAny: 'Joins External HPE Lifecycle DB (nmsceol-0007en_us)', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s1-ver', reportName: 'Group & Array Summary', mainColumnName: 'OS Track', columnName: 'Running NimbleOS / Array OS Build', rawFieldPath: 'data[].version / status / release_date', cliFieldPath: 'version -> Running Release', webUiFieldPath: 'Web UI -> Software Versions', fileName: 'software_versions.json', cliFileName: 'version.txt', metricUnitType: 'String', logicsIfAny: 'Flags Array OS 6.0.x EOSS (Jul 31 2024) & 5.x EOS', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s1-ctl', reportName: 'Group & Array Summary', mainColumnName: 'High Availability', columnName: 'Controller A & B Role / Support IPs', rawFieldPath: 'data[].name / role / state / support_address', cliFieldPath: 'ctrlr --list -> Role / State', webUiFieldPath: 'Web UI -> Controllers', fileName: 'controllers.json', cliFileName: 'ctrlr_list.txt', metricUnitType: 'String', logicsIfAny: 'Verify active + standby HA pair on TCP 5392 leader', clickable: 'Hardware, Shelves & Disks', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s1-users', reportName: 'Group & Array Summary', mainColumnName: 'RBAC Audit', columnName: 'Local Users & RBAC Roles', rawFieldPath: 'data[].name / role / disabled', cliFieldPath: 'useradmin --list -> Users / Roles', webUiFieldPath: 'Administration -> Security -> Users', fileName: 'users.json', cliFileName: 'useradmin_list.txt', metricUnitType: 'String', logicsIfAny: 'Gracefully skipped if guest role returns HTTP 403', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'nmb-s1-cap', reportName: 'Group & Array Summary', mainColumnName: 'Capacity Hub', columnName: 'Pool Capacity, Free Space & DRR', rawFieldPath: 'data[].capacity / free_space / data_reduction_ratio', cliFieldPath: 'pool --list -> Capacity / Savings', webUiFieldPath: 'Web UI -> Pools -> Summary', fileName: 'pools.json', cliFileName: 'pool_list.txt', metricUnitType: 'Bytes', logicsIfAny: 'pool capacity/free in Bytes -> / 1024^3 = GiB', clickable: 'Storage Pools & Folders', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 2: Storage Pools & Folders
    { id: 'nmb-s2-pool', reportName: 'Storage Pools & Folders', mainColumnName: 'Pool Capacity (Bytes)', columnName: 'Pool Name, Total Bytes & Free Bytes', rawFieldPath: 'data[].name / capacity / free_space / usage', cliFieldPath: 'pool --list -> Name / Size / Free', webUiFieldPath: 'Web UI -> Data Storage -> Pools', fileName: 'pools.json', cliFileName: 'pool_list.txt', metricUnitType: 'Bytes', logicsIfAny: 'Divide pool bytes by 1024^3 for GiB', clickable: 'Group & Array Summary', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s2-drr', reportName: 'Storage Pools & Folders', mainColumnName: 'Efficiency', columnName: 'Dedupe, Compression & Data Reduction Ratio', rawFieldPath: 'data[].dedupe_ratio / compression_ratio / data_reduction_ratio', cliFieldPath: 'pool --list -> Dedupe / Comp', webUiFieldPath: 'Web UI -> Pools -> Savings', fileName: 'pools.json', cliFileName: 'pool_list.txt', metricUnitType: 'Ratio', logicsIfAny: 'True hardware savings multiplier before target sizing', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s2-fld', reportName: 'Storage Pools & Folders', mainColumnName: 'Folders & vVols', columnName: 'Folder FQN, Limit Bytes & Agent Type', rawFieldPath: 'data[].fqn / pool_name / limit_bytes / compressed_vol_usage_bytes / agent_type', cliFieldPath: 'folder --list -> FQN / Pool / Usage', webUiFieldPath: 'Web UI -> Folders', fileName: 'folders.json', cliFileName: 'folder_list.txt', metricUnitType: 'Bytes', logicsIfAny: 'vVol / tenant logical containers inside pools', clickable: 'Volumes (Block)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 3: Volumes (Block)
    { id: 'nmb-s3-name', reportName: 'Volumes (Block)', mainColumnName: 'Volume Identity', columnName: 'Volume Name & 32-Hex Serial / IQN', rawFieldPath: 'data[].name / serial_number / target_name', cliFieldPath: 'vol --list -> Name / Serial / Target', webUiFieldPath: 'Web UI -> Data Storage -> Volumes', fileName: 'volumes.json', cliFileName: 'vol_list.txt', metricUnitType: 'String', logicsIfAny: 'serial_number (32 hex) correlates to host SCSI NAA', clickable: 'Initiator Groups & ACLs', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s3-size', reportName: 'Volumes (Block)', mainColumnName: 'Mixed Units (MiB vs Bytes)', columnName: 'Provisioned Size (MiB -> GiB)', rawFieldPath: 'data[].size', cliFieldPath: 'vol --list -> Size (MB/MiB)', webUiFieldPath: 'Web UI -> Volumes -> Size', fileName: 'volumes.json', cliFileName: 'vol_list.txt', metricUnitType: 'MiB', logicsIfAny: 'CRITICAL UNIT RULE: volumes.size is in MiB (/ 1024 = GiB)!', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s3-used', reportName: 'Volumes (Block)', mainColumnName: 'Mixed Units (MiB vs Bytes)', columnName: 'Compressed Used Space (Bytes -> GiB)', rawFieldPath: 'data[].vol_usage_compressed_bytes / snap_usage_compressed_bytes', cliFieldPath: 'vol --list -> Vol Usage', webUiFieldPath: 'Web UI -> Volumes -> Usage', fileName: 'volumes.json', cliFileName: 'vol_list.txt', metricUnitType: 'Bytes', logicsIfAny: 'vol_usage_compressed_bytes is in Bytes (/ 1024^3 = GiB)!', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s3-pol', reportName: 'Volumes (Block)', mainColumnName: 'Policy & Placement', columnName: 'Pool, Folder, Perf Policy & VolColl', rawFieldPath: 'data[].pool_name / folder_name / perfpolicy_name / volcoll_name', cliFieldPath: 'vol --list -> Pool / Perf Policy', webUiFieldPath: 'Web UI -> Volumes -> Properties', fileName: 'volumes.json', cliFileName: 'vol_list.txt', metricUnitType: 'String', logicsIfAny: 'Links to Performance Policies & Snapshot VolColls', clickable: 'Snapshots & VolColls', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s3-acr', reportName: 'Volumes (Block)', mainColumnName: 'SAN Mapping', columnName: 'Mapped Initiator Group & LUN ID (ACR)', rawFieldPath: 'data[].initiator_group_name / lun / access_protocol', cliFieldPath: 'initiatorgrp --list -> Mapped Vols', webUiFieldPath: 'Web UI -> Volumes -> Access', fileName: 'access_control_records.json', cliFileName: 'initiatorgrp_list.txt', metricUnitType: 'String', logicsIfAny: 'Joined on vol_id / vol_name', clickable: 'Initiator Groups & ACLs', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 4: Snapshots & VolColls
    { id: 'nmb-s4-snap', reportName: 'Snapshots & VolColls', mainColumnName: 'Snapshots', columnName: 'Snapshot Name, Parent Volume & Creation Epoch', rawFieldPath: 'data[].name / vol_name / creation_time / replication_status', cliFieldPath: 'snap --list -> Name / Vol / Status', webUiFieldPath: 'Web UI -> Snapshots', fileName: 'snapshots.json', cliFileName: 'snap_list.txt', metricUnitType: 'Epoch s', logicsIfAny: 'Convert Unix epoch creation_time to UTC', clickable: 'Volumes (Block)', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s4-delta', reportName: 'Snapshots & VolColls', mainColumnName: 'Snapshots', columnName: 'Snapshot Delta Compressed Space (Bytes)', rawFieldPath: 'data[].new_data_compressed_bytes', cliFieldPath: 'snap --list -> Delta Usage', webUiFieldPath: 'Web UI -> Snapshots -> Size', fileName: 'snapshots.json', cliFileName: 'snap_list.txt', metricUnitType: 'Bytes', logicsIfAny: 'Delta Bytes / 1024^3 = GiB', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s4-vc', reportName: 'Snapshots & VolColls', mainColumnName: 'Volume Collections', columnName: 'VolColl Name, App Sync, Schedules & DR Partner', rawFieldPath: 'data[].name / app_sync / schedule_list[].period / downstream_partner', cliFieldPath: 'volcoll --list -> Name / App Sync / Partner', webUiFieldPath: 'Web UI -> Data Protection -> VolColls', fileName: 'volume_collections.json', cliFileName: 'volcoll_list.txt', metricUnitType: 'String', logicsIfAny: 'Defines crash vs VSS/VMware quiesce schedules', clickable: 'Replication & Alarms', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 5: Initiator Groups & ACLs
    { id: 'nmb-s5-ig', reportName: 'Initiator Groups & ACLs', mainColumnName: 'Initiator Groups', columnName: 'Group Name, Host OS Type & Protocol', rawFieldPath: 'data[].name / host_type / access_protocol', cliFieldPath: 'initiatorgrp --list -> Name / Host / Proto', webUiFieldPath: 'Web UI -> Access -> Initiator Groups', fileName: 'initiator_groups.json', cliFileName: 'initiatorgrp_list.txt', metricUnitType: 'String', logicsIfAny: 'Host initiator container + ALUA host OS profile', clickable: '', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s5-wwpn', reportName: 'Initiator Groups & ACLs', mainColumnName: 'Host Identifiers', columnName: 'FC Initiator WWPNs & iSCSI IQNs', rawFieldPath: 'data[].fc_initiators[].wwpn / iscsi_initiators[].iqn', cliFieldPath: 'initiatorgrp --list -> WWPN / IQN', webUiFieldPath: 'Web UI -> Initiator Groups -> Initiators', fileName: 'initiator_groups.json', cliFileName: 'initiatorgrp_list.txt', metricUnitType: 'String', logicsIfAny: 'Reconciles against SAN fabric zones & ESXi VMHBA/iSCSI', clickable: 'Target Ports (FC / Eth / Subnets)', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s5-acr', reportName: 'Initiator Groups & ACLs', mainColumnName: 'Access Control Records', columnName: 'Mapped Volume, LUN ID & Apply-To Scope', rawFieldPath: 'data[].vol_name / initiator_group_name / lun / apply_to', cliFieldPath: 'vol --list + initiatorgrp --list -> ACR/LUN', webUiFieldPath: 'Web UI -> Initiator Groups -> Associated Volumes', fileName: 'access_control_records.json', cliFileName: 'initiatorgrp_list.txt', metricUnitType: 'String', logicsIfAny: 'apply_to = volume | snapshot | both', clickable: 'Volumes (Block)', depth: 'general', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 6: Target Ports (FC / Eth / Subnets)
    { id: 'nmb-s6-fcport', reportName: 'Target Ports (FC / Eth / Subnets)', mainColumnName: 'Fibre Channel', columnName: 'FC Port, Link Speed & Connected Switch/Port', rawFieldPath: 'data[].fc_port_name / link_info.operational_status / link_speed / fabric_switch_name', cliFieldPath: 'fc --list -> Port / Speed / Fabric', webUiFieldPath: 'Web UI -> Hardware -> FC Ports', fileName: 'fibre_channel_ports.json', cliFileName: 'fc_list.txt', metricUnitType: 'String', logicsIfAny: 'Verifies physical 32G linkup & upstream switch', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s6-fcif', reportName: 'Target Ports (FC / Eth / Subnets)', mainColumnName: 'Fibre Channel', columnName: 'Target FC WWNN & WWPN', rawFieldPath: 'data[].name / wwnn / wwpn / online', cliFieldPath: 'fc --list -> Target WWNN / WWPN', webUiFieldPath: 'Web UI -> FC Interfaces', fileName: 'fibre_channel_interfaces.json', cliFileName: 'fc_list.txt', metricUnitType: 'String', logicsIfAny: 'Target WWPNs zoned to ESXi initiators', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s6-fcsess', reportName: 'Target Ports (FC / Eth / Subnets)', mainColumnName: 'FC Sessions', columnName: 'Active PRLI Fabric Sessions (Init -> Target)', rawFieldPath: 'data[].initiator_wwpn / target_wwpn / prli_established', cliFieldPath: 'fc --list -> Active Sessions', webUiFieldPath: 'Web UI -> FC Sessions', fileName: 'fibre_channel_sessions.json', cliFileName: 'fc_list.txt', metricUnitType: 'Boolean', logicsIfAny: 'Confirms live end-to-end FC login (prli_established=true)', clickable: 'Initiator Groups & ACLs', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s6-nic', reportName: 'Target Ports (FC / Eth / Subnets)', mainColumnName: 'Ethernet / iSCSI', columnName: 'NIC Interfaces (Mgmt/Data), Speed, MTU & IPs', rawFieldPath: 'data[].name / link_speed / mtu / ip_list[].ip', cliFieldPath: 'nic --list -> Name / Speed / MTU / IP', webUiFieldPath: 'Web UI -> Network -> Interfaces', fileName: 'network_interfaces.json', cliFileName: 'nic_list.txt', metricUnitType: 'String', logicsIfAny: 'Verifies MTU 9000 jumbo frames on iSCSI links', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s6-sub', reportName: 'Target Ports (FC / Eth / Subnets)', mainColumnName: 'Subnets', columnName: 'Subnets, VLAN IDs, Netmask & iSCSI Discovery IP', rawFieldPath: 'data[].name / type / vlan_id / mtu / discovery_ip', cliFieldPath: 'subnet --list -> Name / VLAN / Discovery IP', webUiFieldPath: 'Web UI -> Network -> Subnets', fileName: 'subnets.json', cliFileName: 'subnet_list.txt', metricUnitType: 'String', logicsIfAny: 'Target iSCSI discovery IP per data subnet', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 7: Hardware, Shelves & Disks
    { id: 'nmb-s7-shelf', reportName: 'Hardware, Shelves & Disks', mainColumnName: 'Shelves & Sensors', columnName: 'Shelf Serial, Model & PSU/Fan/Temp Status', rawFieldPath: 'data[].serial / model / psu_overall_status / fan_overall_status / temp_overall_status', cliFieldPath: 'shelf --list -> Serial / Model / Status', webUiFieldPath: 'Web UI -> Hardware -> Shelves', fileName: 'shelves.json', cliFileName: 'shelf_list.txt', metricUnitType: 'String', logicsIfAny: 'Base chassis & expansion enclosure environmental health', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },
    { id: 'nmb-s7-disk', reportName: 'Hardware, Shelves & Disks', mainColumnName: 'Physical Drives', columnName: 'Slot, Vendor, Model, Firmware & Capacity (Bytes)', rawFieldPath: 'data[].slot / vendor / model / firmware_version / size / raid_state', cliFieldPath: 'disk --list -> Slot / Model / FW / Size', webUiFieldPath: 'Web UI -> Hardware -> Disks', fileName: 'disks.json', cliFileName: 'disk_list.txt', metricUnitType: 'Bytes', logicsIfAny: 'Disk capacity in Bytes (/ 1024^3); firmware checked for advisories', clickable: 'Vulnerabilities & EOL', depth: 'full', minUseCase: 'infra', sourceType: 'on_device' },

    // Sheet 8: Replication & Alarms
    { id: 'nmb-s8-partner', reportName: 'Replication & Alarms', mainColumnName: 'DR Partners', columnName: 'Replication Partner, Peer Host & Liveness', rawFieldPath: 'data[].name / hostname / is_alive / control_port / data_port', cliFieldPath: 'partner --list -> Name / Host / Alive', webUiFieldPath: 'Web UI -> Data Protection -> Partners', fileName: 'replication_partners.json', cliFileName: 'partner_list.txt', metricUnitType: 'Boolean', logicsIfAny: 'Validates peer DR replication link (TCP 4213/4214)', clickable: 'Snapshots & VolColls', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },
    { id: 'nmb-s8-ppol', reportName: 'Replication & Alarms', mainColumnName: 'Policies', columnName: 'Performance Policies (Block Size / Dedupe / Cache)', rawFieldPath: 'data[].name / block_size / dedupe_enabled / compress', cliFieldPath: 'perfpolicy --list -> Name / Block / Dedupe', webUiFieldPath: 'Web UI -> Perf Policies', fileName: 'performance_policies.json', cliFileName: 'perfpolicy_list.txt', metricUnitType: 'Bytes', logicsIfAny: 'Maps source application block alignment (4K/8K/16K/32K)', clickable: 'Volumes (Block)', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s8-tmpl', reportName: 'Replication & Alarms', mainColumnName: 'Policies', columnName: 'Protection Templates & Retention Rules', rawFieldPath: 'data[].name / app_sync / schedule_list', cliFieldPath: 'prottmpl --list -> Name / Schedules', webUiFieldPath: 'Web UI -> Protection Templates', fileName: 'protection_templates.json', cliFileName: 'prottmpl_list.txt', metricUnitType: 'String', logicsIfAny: 'Reusable RPO / snapshot template audit', clickable: 'Snapshots & VolColls', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s8-alarm', reportName: 'Replication & Alarms', mainColumnName: 'Health Alarms', columnName: 'Active & Acknowledged Alarms', rawFieldPath: 'data[].severity / category / status / activity', cliFieldPath: 'alarm --list -> Severity / Status / Activity', webUiFieldPath: 'Web UI -> Monitor -> Alarms', fileName: 'alarms.json', cliFileName: 'alarm_list.txt', metricUnitType: 'String', logicsIfAny: 'Flags pre-existing hardware/MTU warnings before migration', clickable: '', depth: 'full', minUseCase: 'migration', sourceType: 'on_device' },

    // Sheet 9: Performance Metrics
    { id: 'nmb-s9-iops', reportName: 'Performance Metrics', mainColumnName: '5-Min Volume Telemetry', columnName: 'Read / Write / Combined IOPS', rawFieldPath: 'data[].avg_stats_last_5mins.read_iops / write_iops / combined_iops', cliFieldPath: 'stats --array NMB-AF40-01 -> IOPS', webUiFieldPath: 'Web UI -> Performance / InfoSight', fileName: 'volumes.json', cliFileName: 'stats_array.txt', metricUnitType: 'IOPS', logicsIfAny: 'Captured directly inside volumes/detail avg_stats_last_5mins', clickable: 'Volumes (Block)', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s9-lat', reportName: 'Performance Metrics', mainColumnName: '5-Min Volume Telemetry', columnName: 'Read / Write / Combined Avg Latency (us)', rawFieldPath: 'data[].avg_stats_last_5mins.read_latency / write_latency / combined_latency', cliFieldPath: 'stats --array NMB-AF40-01 -> Latency (ms/us)', webUiFieldPath: 'Web UI -> Performance -> Latency', fileName: 'volumes.json', cliFileName: 'stats_array.txt', metricUnitType: 'Microseconds', logicsIfAny: 'Sub-ms latency SLA baseline', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },
    { id: 'nmb-s9-tput', reportName: 'Performance Metrics', mainColumnName: '5-Min Volume Telemetry', columnName: 'Read / Write / Combined Throughput (Bytes/s)', rawFieldPath: 'data[].avg_stats_last_5mins.read_throughput / write_throughput / combined_throughput', cliFieldPath: 'stats --array NMB-AF40-01 -> MB/s', webUiFieldPath: 'Web UI -> Performance -> Throughput', fileName: 'volumes.json', cliFileName: 'stats_array.txt', metricUnitType: 'Bytes/s', logicsIfAny: 'Divide by 1048576 for MiB/s bandwidth sizing', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device' },

    // Sheet 10: Vulnerabilities & EOL
    { id: 'nmb-s10-eosl', reportName: 'Vulnerabilities & EOL', mainColumnName: 'External Lifecycle DB', columnName: 'Hardware EOSL & Array OS 6.0.x / 5.x EOS Status', rawFieldPath: 'External DB -> join(arrays[].model + arrays[].serial + arrays[].version)', cliFieldPath: 'External DB -> join(Model + Serial + version)', webUiFieldPath: 'External DB -> HPE nmsceol-0007en_us', fileName: 'external_master_lifecycle_db', metricUnitType: 'Date', logicsIfAny: 'Flags 6.0.x EOSS (Jul 31 2024) & NimbleOS 5.x EOS (nmsceol-0007en_us)', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'Array Model + Serial + Array OS Build' },
    { id: 'nmb-s10-cves', reportName: 'Vulnerabilities & EOL', mainColumnName: 'External Advisories', columnName: 'Array OS Security Bulletins & Drive FW Advisories', rawFieldPath: 'External DB -> HPE a00141307en_us + disks[].firmware_version', cliFieldPath: 'External DB -> HPE Advisory Feed', webUiFieldPath: 'External DB -> HPE InfoSight Advisories', fileName: 'external_master_lifecycle_db', metricUnitType: 'Count', logicsIfAny: 'Joined on OS version & SSD model/firmware_version', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', externalJoinKey: 'Array OS Build + Drive Firmware Version' },
  ],

  traps: [
    {
      id: 'trap-nmb-mixed-units',
      number: 1,
      title: 'Mixed Capacity Units: volumes.size Is MiB While vol_usage_* & pools/disks Are Bytes!',
      severity: 'critical',
      detail: 'volumes/detail returns provisioned size in MiB (divide by 1024 for GiB), whereas vol_usage_compressed_bytes, pools.capacity, folders.usage_bytes, arrays.usable_capacity_bytes, and disks.size return raw Bytes (divide by 1024^3 for GiB).',
      affectedFiles: ['volumes.json', 'pools.json', 'folders.json', 'arrays.json', 'disks.json'],
      affectedTabs: ['Group & Array Summary', 'Storage Pools & Folders', 'Volumes (Block)', 'Hardware, Shelves & Disks'],
    },
    {
      id: 'trap-nmb-port-5392',
      number: 2,
      title: 'REST API Listens Exclusively on HTTPS TCP 5392 (NOT TCP 443 GUI)',
      severity: 'critical',
      detail: 'Sending /v1/tokens requests to HTTPS port 443 hits the NimbleOS Web GUI instead of the REST API daemon. Always target https://<GroupMgmtIP>:5392/v1/... and verify firewall rules allow TCP 5392.',
      affectedFiles: ['tokens_post.json', 'arrays.json'],
      affectedTabs: ['Group & Array Summary'],
    },
    {
      id: 'trap-nmb-token-id',
      number: 3,
      title: 'Dual Token Rule: X-Auth-Token Uses data.session_token, While DELETE Uses data.id',
      severity: 'critical',
      detail: 'POST :5392/v1/tokens returns both data.session_token (header X-Auth-Token) and data.id (UUID). Always call DELETE /v1/tokens/<data.id> in finally: to avoid exhausting controller API sessions.',
      affectedFiles: ['tokens_post.json', 'tokens_delete.json'],
      affectedTabs: ['Group & Array Summary'],
    },
    {
      id: 'trap-nmb-pagination',
      number: 4,
      title: 'startRow & pageSize Pagination Envelope (endRow + 1 < totalRows)',
      severity: 'warning',
      detail: 'Query paginated detail endpoints with ?startRow=0&pageSize=500 and advance startRow += len(batch) until endRow + 1 >= totalRows so large volume or snapshot inventories are never truncated.',
      affectedFiles: ['volumes.json', 'snapshots.json', 'access_control_records.json'],
      affectedTabs: ['Volumes (Block)', 'Snapshots & VolColls', 'Initiator Groups & ACLs'],
    },
    {
      id: 'trap-nmb-guest-403-wsapi',
      number: 5,
      title: 'guest HTTP 403 on /v1/users/detail & Separate Architecture From Alletra 9000/MP',
      severity: 'warning',
      detail: 'Hardened NimbleOS groups may deny /v1/users/detail (403) for guest users — treat it as optional rather than aborting. Also note Alletra 9000 / MP B10000 / Primera use WSAPI on TCP 443, completely separate from Nimble/Alletra 5000/6000.',
      affectedFiles: ['users.json', 'arrays.json'],
      affectedTabs: ['Group & Array Summary'],
    },
    {
      id: 'trap-nmb-eosl-serial',
      number: 6,
      title: 'Array OS 6.0.x EOSS (Jul 31, 2024), NimbleOS 5.x EOS & 32-Hex Volume Serial Format',
      severity: 'warning',
      detail: 'Cross-check running OS builds against HPE nmsceol-0007en_us (6.0.x EOSS Jul 31 2024; 5.x EOS), and preserve the 32-hex volume serial_number + target_name IQN for host VMFS/RDM path reconciliation.',
      affectedFiles: ['software_versions.json', 'arrays.json', 'volumes.json'],
      affectedTabs: ['Volumes (Block)', 'Vulnerabilities & EOL'],
    },
  ],

  objectModelNodes: [
    { id: 'nmb-sys', reportName: 'Group & Array Summary', label: 'Group & Array Summary', sourceFile: 'arrays.json + controllers.json', isHub: true, primaryKey: 'Array Serial / Group', minUseCase: 'infra', defaultX: 430, defaultY: 40 },
    { id: 'nmb-pools', reportName: 'Storage Pools & Folders', label: 'Pools & Folders', sourceFile: 'pools.json + folders.json', primaryKey: 'Pool / Folder FQN', minUseCase: 'infra', defaultX: 110, defaultY: 205 },
    { id: 'nmb-vols', reportName: 'Volumes (Block)', label: 'Volumes (MiB/Bytes)', sourceFile: 'volumes.json', primaryKey: 'serial_number (32-hex)', minUseCase: 'infra', defaultX: 430, defaultY: 205 },
    { id: 'nmb-snaps', reportName: 'Snapshots & VolColls', label: 'Snapshots & VolColls', sourceFile: 'snapshots.json + volume_collections.json', primaryKey: 'vol_name / VolColl', minUseCase: 'pre_migration', defaultX: 760, defaultY: 205 },
    { id: 'nmb-igrps', reportName: 'Initiator Groups & ACLs', label: 'Initiator Groups & ACRs', sourceFile: 'initiator_groups.json + access_control_records.json', isBridge: true, primaryKey: 'WWPN / IQN / LUN', minUseCase: 'pre_migration', defaultX: 430, defaultY: 380 },
    { id: 'nmb-ports', reportName: 'Target Ports (FC / Eth / Subnets)', label: 'FC / Eth & Subnets', sourceFile: 'fibre_channel_ports.json + subnets.json', primaryKey: 'Target WWPN / IP', minUseCase: 'infra', defaultX: 760, defaultY: 380 },
    { id: 'nmb-hw', reportName: 'Hardware, Shelves & Disks', label: 'Shelves & SSD/HDDs', sourceFile: 'shelves.json + disks.json', primaryKey: 'Shelf Serial / Slot', minUseCase: 'infra', defaultX: 110, defaultY: 380 },
    { id: 'nmb-repl', reportName: 'Replication & Alarms', label: 'Partners, Policies & Alarms', sourceFile: 'replication_partners.json + alarms.json', primaryKey: 'Partner / Alarm ID', minUseCase: 'migration', defaultX: 760, defaultY: 40 },
    { id: 'nmb-perf', reportName: 'Performance Metrics', label: '5-Min Perf Telemetry', sourceFile: 'volumes.json (avg_stats_last_5mins)', primaryKey: 'IOPS / Latency / Bps', minUseCase: 'pre_migration', defaultX: 1030, defaultY: 205 },
    { id: 'nmb-eol', reportName: 'Vulnerabilities & EOL', label: 'Vulnerabilities & EOL', sourceFile: 'external_master_lifecycle_db', isExternal: true, primaryKey: 'Model + Serial + OS', minUseCase: 'infra', defaultX: 110, defaultY: 40 },
  ],

  objectModelEdges: [
    { id: 'nmb-e1', source: 'nmb-sys', target: 'nmb-pools', joinKey: 'pool_id / folder_list', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'nmb-e2', source: 'nmb-pools', target: 'nmb-vols', joinKey: 'pool_name / folder_name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'nmb-e3', source: 'nmb-vols', target: 'nmb-snaps', joinKey: 'vol_name / volcoll_name', cardinality: '1:N', minUseCase: 'pre_migration' },
    { id: 'nmb-e4', source: 'nmb-vols', target: 'nmb-igrps', joinKey: 'ACR vol_id + lun', cardinality: 'M:N', minUseCase: 'pre_migration' },
    { id: 'nmb-e5', source: 'nmb-igrps', target: 'nmb-ports', joinKey: 'FC Sessions / Target Subnets', cardinality: 'M:N', minUseCase: 'pre_migration' },
    { id: 'nmb-e6', source: 'nmb-sys', target: 'nmb-ports', joinKey: 'array_name / controller_name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'nmb-e7', source: 'nmb-sys', target: 'nmb-hw', joinKey: 'array_name -> shelf_serial -> disks', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'nmb-e8', source: 'nmb-hw', target: 'nmb-pools', joinKey: 'drives -> RAID pool capacity', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'nmb-e9', source: 'nmb-sys', target: 'nmb-repl', joinKey: 'group / alarms / policies', cardinality: '1:N', minUseCase: 'migration' },
    { id: 'nmb-e10', source: 'nmb-snaps', target: 'nmb-repl', joinKey: 'downstream_partner', cardinality: 'M:N', minUseCase: 'migration' },
    { id: 'nmb-e11', source: 'nmb-vols', target: 'nmb-perf', joinKey: 'avg_stats_last_5mins', cardinality: '1:1', minUseCase: 'pre_migration' },
    { id: 'nmb-e12', source: 'nmb-sys', target: 'nmb-eol', joinKey: 'Model + Serial + OS + Disk FW', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default hpeNimbleAlletra6kBlueprint;
