import type {
  CollectionCommand,
  DeviceBlueprint,
  ReportHeaderRow,
  ReportTabSpec,
  SyntheticFile,
} from '../../types/blueprint';

const json = (obj: unknown): string => JSON.stringify(obj, null, 2);

const NX_API_COMMANDS: CollectionCommand[] = [
  { id: 'nx9k_version', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show version', apiPathSuffix: 'version.json|show version|false', targetFileName: 'version.json', feedsTabs: ['Switch Summary', 'Vulnerabilities & EOL'], unlocksSheets: ['Switch Summary', 'Vulnerabilities & EOL'], description: 'Hostname, chassis_id, proc_board_id (Chassis Serial), nxos_ver_str / kick_file_name_ver, RAM, and uptime.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_inventory', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show inventory', apiPathSuffix: 'inventory.json|show inventory|false', targetFileName: 'inventory.json', feedsTabs: ['Hardware & FRUs'], unlocksSheets: ['Hardware & FRUs'], description: 'Chassis, Supervisors, Line Cards, Fabric Modules, PSUs, Fans, and Optics PIDs/serials (TABLE_inv).', category: 'capacity_storage', purposes: ['infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_modules', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show module', apiPathSuffix: 'modules.json|show module|false', targetFileName: 'modules.json', feedsTabs: ['Hardware & FRUs'], unlocksSheets: ['Hardware & FRUs'], description: 'Slot numbers, module types, hardware/software versions, and active/ok status (TABLE_modinfo).', category: 'capacity_storage', purposes: ['infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_environment', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show environment', apiPathSuffix: 'environment.json|show environment|false', targetFileName: 'environment.json', feedsTabs: ['Hardware & FRUs'], unlocksSheets: ['Hardware & FRUs'], description: 'Power supply status, wattage draw, fan tray status, and temperature sensors (Celsius).', category: 'operations_jobs', purposes: ['infra_inventory', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_licenses', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show license usage', apiPathSuffix: 'licenses.json|show license usage|true', targetFileName: 'licenses.json', feedsTabs: ['Hardware & FRUs', 'Switch Summary'], unlocksSheets: ['Hardware & FRUs', 'Switch Summary'], description: 'Installed Smart/NX-OS feature licenses (LAN_ENTERPRISE_SERVICES_PKG, NXOS_ADV_PKG).', category: 'core_identity', purposes: ['infra_inventory', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_features', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show feature', apiPathSuffix: 'features.json|show feature|false', targetFileName: 'features.json', feedsTabs: ['Switch Summary'], unlocksSheets: ['Switch Summary'], description: 'Enabled NX-OS control-plane features (vpc, lacp, bgp, ospf, lldp, interface-vlan, nv overlay).', category: 'extended_config', purposes: ['infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: true },
  { id: 'nx9k_interfaces', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show interface', apiPathSuffix: 'interfaces.json|show interface|false', targetFileName: 'interfaces.json', feedsTabs: ['Interfaces & Errors'], unlocksSheets: ['Interfaces & Errors'], description: 'Full Ethernet/Po/Vlan interface counters: oper_state, eth_bw (Kbps), CRC/FCS errors, drops, and bit/packet rates.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_iface_status', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show interface status', apiPathSuffix: 'interface_status.json|show interface status|false', targetFileName: 'interface_status.json', feedsTabs: ['Interfaces & Errors'], unlocksSheets: ['Interfaces & Errors'], description: 'Compact port table: interface, description, state (connected/notconnect), vlan/trunk, duplex, speed, and SFP type.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_transceivers', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show interface transceiver details', apiPathSuffix: 'transceivers.json|show interface transceiver details|true', targetFileName: 'transceivers.json', feedsTabs: ['Optical Transceivers (DOM)'], unlocksSheets: ['Optical Transceivers (DOM)'], description: 'SFP/SFP28/QSFP28/QSFP-DD DOM optics: type, partnum, serialnum, temperature, and Tx/Rx power (dBm).', category: 'operations_jobs', purposes: ['infra_inventory', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_vlans', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show vlan brief', apiPathSuffix: 'vlans.json|show vlan brief|false', targetFileName: 'vlans.json', feedsTabs: ['VLANs & L2 Topology'], unlocksSheets: ['VLANs & L2 Topology'], description: 'Active L2 VLAN IDs, VLAN names, operational states, and member switchports/port-channels.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_port_channels', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show port-channel summary', apiPathSuffix: 'port_channels.json|show port-channel summary|false', targetFileName: 'port_channels.json', feedsTabs: ['Port-Channels & vPC'], unlocksSheets: ['Port-Channels & vPC'], description: 'LACP / static Port-Channel groups, protocol, status (SU/SD/RU), and individual member ports (P/D/H).', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_vpc', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show vpc', apiPathSuffix: 'vpc.json|show vpc|true', targetFileName: 'vpc.json', feedsTabs: ['Port-Channels & vPC', 'Switch Summary'], unlocksSheets: ['Port-Channels & vPC', 'Switch Summary'], description: 'vPC Domain ID, peer-link status, peer keepalive status, role (primary/secondary), and per-vPC consistency.', category: 'network_connectivity', purposes: ['infra_inventory', 'health_sla', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_lldp', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show lldp neighbors detail', apiPathSuffix: 'lldp_neighbors.json|show lldp neighbors detail|true', targetFileName: 'lldp_neighbors.json', feedsTabs: ['Neighbors (LLDP / CDP)'], unlocksSheets: ['Neighbors (LLDP / CDP)'], description: 'Standard IEEE 802.1AB neighbor discovery: local_port_id, chassis_id (sys_name), remote port_id, and mgmt_addr.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_cdp', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show cdp neighbors detail', apiPathSuffix: 'cdp_neighbors.json|show cdp neighbors detail|true', targetFileName: 'cdp_neighbors.json', feedsTabs: ['Neighbors (LLDP / CDP)'], unlocksSheets: ['Neighbors (LLDP / CDP)'], description: 'Cisco Discovery Protocol neighbors: device_id, platform_id, intf_id, port_id, and v4addr.', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: true },
  { id: 'nx9k_ip_int', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show ip interface brief vrf all', apiPathSuffix: 'ip_interfaces.json|show ip interface brief vrf all|false', targetFileName: 'ip_interfaces.json', feedsTabs: ['L3 Routing & VRFs', 'Switch Summary'], unlocksSheets: ['L3 Routing & VRFs', 'Switch Summary'], description: 'L3 SVI, routed port, loopback, and mgmt0 IPv4 addresses across ALL VRFs (always specify vrf all).', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'nx9k_vrfs', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show vrf', apiPathSuffix: 'vrf_list.json|show vrf|false', targetFileName: 'vrf_list.json', feedsTabs: ['L3 Routing & VRFs'], unlocksSheets: ['L3 Routing & VRFs'], description: 'Configured VRFs (default, management, tenant VRFs), VRF IDs, and operational state (Up/Down).', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
];

const NX_SSH_COMMANDS: CollectionCommand[] = NX_API_COMMANDS.map((cmd) => ({
  ...cmd,
  id: `nx9k_ssh_${cmd.id.replace('nx9k_', '')}`,
  method: 'ssh_cli',
  httpMethod: undefined,
  apiPathSuffix: undefined,
  targetFileName: `cli_${cmd.targetFileName}`,
}));

const NX_WEBUI_COMMANDS: CollectionCommand[] = [
  {
    id: 'nx9k_webui_ndfc',
    method: 'web_ui',
    kind: 'data',
    minUseCase: 'infra',
    commandOrPath: 'Cisco Nexus Dashboard Fabric Controller (NDFC https://<NDFC_IP>:443) -> Switches / Interfaces / vPC / VLANs',
    targetFileName: 'web_ui_manual_export.csv',
    feedsTabs: [
      'Switch Summary',
      'Interfaces & Errors',
      'Optical Transceivers (DOM)',
      'VLANs & L2 Topology',
      'Port-Channels & vPC',
      'Neighbors (LLDP / CDP)',
      'L3 Routing & VRFs',
      'Hardware & FRUs',
      'Vulnerabilities & EOL',
    ],
    unlocksSheets: ['Switch Summary', 'Interfaces & Errors', 'VLANs & L2 Topology', 'Port-Channels & vPC'],
    description: 'Manual NDFC / NX-API Sandbox report export fallback.',
    category: 'core_identity',
    purposes: ['infra_inventory'],
    permissionTier: 'least_readonly',
    requiredPermissions: ['network-operator'],
    isExtended: false,
  },
];

const NX_RAW_DATA: Record<string, unknown> = {
  'version.json': {
    host_name: 'N9K-LEAF-01',
    chassis_id: 'Nexus9000 C93180YC-FX3 Chassis',
    proc_board_id: 'FDO264809AB',
    nxos_ver_str: '10.6(1)F',
    bios_ver_str: '05.53',
    memory: 32849920,
    mem_type: 'kB',
    kern_uptm_days: 142,
    kern_uptm_hrs: 11,
    kern_uptm_mins: 24,
    mgmt_ip: '192.0.2.160',
  },
  'inventory.json': {
    TABLE_inv: {
      ROW_inv: [
        { name: 'Chassis', descr: 'Nexus9000 C93180YC-FX3 Chassis', productid: 'N9K-C93180YC-FX3', serialnum: 'FDO264809AB' },
        { name: 'Power Supply 1', descr: 'Nexus9000 C9300 650W AC PS', productid: 'NXA-PAC-650W-PI', serialnum: 'LIT263201XY' },
      ],
    },
  },
  'modules.json': {
    TABLE_modinfo: {
      ROW_modinfo: [{ mod: 1, ports: 54, modtype: '48x25G + 6x100G QSFP28 Switch', model: 'N9K-C93180YC-FX3', status: 'active' }],
    },
  },
  'environment.json': {
    TABLE_psinfo: { ROW_psinfo: [{ psnum: 1, psmodel: 'NXA-PAC-650W-PI', watts: 215, ps_status: 'ok' }] },
  },
  'licenses.json': {
    TABLE_show_lic_usage: { ROW_show_lic_usage: [{ feature_name: 'NXOS_ADV_PKG', lic_status: 'In Use', count: 1 }] },
  },
  'features.json': {
    TABLE_cfcFeatureCtrlTable: {
      ROW_cfcFeatureCtrlTable: [
        { cfcFeatureCtrlName2: 'vpc', cfcFeatureCtrlOpStatus2: 'enabled' },
        { cfcFeatureCtrlName2: 'lacp', cfcFeatureCtrlOpStatus2: 'enabled' },
        { cfcFeatureCtrlName2: 'lldp', cfcFeatureCtrlOpStatus2: 'enabled' },
      ],
    },
  },
  'interfaces.json': {
    TABLE_interface: {
      ROW_interface: [
        { interface: 'Ethernet1/1', state: 'up', eth_bw: 25000000, eth_inerr: 0, eth_crc: 0, eth_inrate1_bits: 4280000000 },
        { interface: 'Ethernet1/49', state: 'up', eth_bw: 100000000, eth_inerr: 0, eth_crc: 0, eth_inrate1_bits: 18500000000 },
      ],
    },
  },
  'interface_status.json': {
    TABLE_interface: {
      ROW_interface: [
        { interface: 'Ethernet1/1', name: 'ESXI-PRD-01_VMNIC0', state: 'connected', vlan: 'trunk', duplex: 'full', speed: '25G', type: 'SFP-H25G-AOC3M' },
        { interface: 'Ethernet1/49', name: 'UPLINK-SPINE-01', state: 'connected', vlan: 'routed', duplex: 'full', speed: '100G', type: 'QSFP-100G-SR4-S' },
      ],
    },
  },
  'transceivers.json': {
    TABLE_interface: {
      ROW_interface: [
        { interface: 'Ethernet1/49', partnum: 'QSFP-100G-SR4-S', serialnum: 'FNS25480011', temperature: '36.2', tx_pwr: -1.42, rx_pwr: -1.89 },
      ],
    },
  },
  'vlans.json': {
    TABLE_vlanbriefxbrief: {
      ROW_vlanbriefxbrief: [
        { vlanshowbr_vlanid: 100, vlanshowbr_vlanname: 'PROD_APP_TIER', vlanshowbr_vlanstate: 'active', vlanshowplist_ifidx: 'Eth1/1, Po10' },
        { vlanshowbr_vlanid: 200, vlanshowbr_vlanname: 'VMOTION_NET', vlanshowbr_vlanstate: 'active', vlanshowplist_ifidx: 'Eth1/1, Po10' },
      ],
    },
  },
  'port_channels.json': {
    TABLE_channel: {
      ROW_channel: [{ group: 10, port_channel: 'port-channel10', status: 'SU', protocol: 'lacp', type: 'eth', TABLE_member: { ROW_member: [{ port: 'Ethernet1/1', status: 'P' }] } }],
    },
  },
  'vpc.json': {
    vpc_domain_id: 10,
    vpc_peer_status: 'peer-ok',
    vpc_peer_keepalive_status: 'peer-alive',
    vpc_role: 'primary',
    TABLE_vpc: { ROW_vpc: [{ vpc_id: 10, vpc_ifindex: 'Po10', vpc_port_state: 'up', vpc_consistency: 'success', vpc_vlan_list: '100,200' }] },
  },
  'lldp_neighbors.json': {
    TABLE_nbor_detail: {
      ROW_nbor_detail: [
        { l_port_id: 'Eth1/49', chassis_id: 'N9K-SPINE-01', sys_name: 'N9K-SPINE-01', port_id: 'Ethernet1/1', mgmt_addr: '192.0.2.161' },
      ],
    },
  },
  'cdp_neighbors.json': {
    TABLE_cdp_neighbor_detail_info: {
      ROW_cdp_neighbor_detail_info: [
        { device_id: 'N9K-SPINE-01(FDO26480001)', platform_id: 'N9K-C9364C', intf_id: 'Ethernet1/49', port_id: 'Ethernet1/1', v4addr: '192.0.2.161' },
      ],
    },
  },
  'ip_interfaces.json': {
    TABLE_intf: {
      ROW_intf: [
        { intf_name: 'Vlan100', vrf_name_out: 'PROD-VRF', prefix: '198.51.100.1', masklen: 24, proto_state: 'up' },
        { intf_name: 'mgmt0', vrf_name_out: 'management', prefix: '192.0.2.160', masklen: 24, proto_state: 'up' },
      ],
    },
  },
  'vrf_list.json': {
    TABLE_vrf: {
      ROW_vrf: [
        { vrf_name: 'PROD-VRF', vrf_id: 3, vrf_state: 'Up' },
        { vrf_name: 'management', vrf_id: 2, vrf_state: 'Up' },
      ],
    },
  },
};

const NX_SYNTHETIC_FILES: SyntheticFile[] = [
  ...NX_API_COMMANDS.map((cmd, idx) => ({
    id: `nx9k-sf-${idx + 1}`,
    fileName: cmd.targetFileName,
    method: 'cisco_nxapi' as const,
    minUseCase: 'infra' as const,
    format: 'json' as const,
    sourceCommandOrPath: `${cmd.commandOrPath} (NX-API POST /ins)`,
    description: cmd.description,
    schemaHighlights: ['jsonrpc: "2.0"', 'result.body'],
    content: json({ jsonrpc: '2.0', id: idx + 1, result: { body: NX_RAW_DATA[cmd.targetFileName] } }),
  })),
  {
    id: 'nx9k-sf-vpc-unconfigured',
    fileName: 'vpc_not_configured.json',
    method: 'cisco_nxapi',
    minUseCase: 'infra',
    format: 'json',
    sourceCommandOrPath: 'show vpc (When feature vpc Is Disabled)',
    description: 'Expected JSON-RPC error -32602 when querying show vpc on a standalone/non-vPC switch.',
    schemaHighlights: ['error.code: -32602'],
    content: json({ jsonrpc: '2.0', id: 12, error: { code: -32602, message: 'Invalid params: feature vpc not enabled' } }),
  },
  {
    id: 'nx9k-sf-colldate',
    fileName: 'collection-date.json',
    method: 'cisco_nxapi',
    minUseCase: 'infra',
    format: 'json',
    sourceCommandOrPath: 'Collector UTC Timestamp',
    description: 'UTC collection timestamp recorded inside zip bundle.',
    schemaHighlights: ['collection_date_utc'],
    content: json({ collection_date_utc: '2026-12-09T00:15:00Z' }),
  },
  ...NX_API_COMMANDS.map((cmd, idx) => ({
    id: `nx9k-sf-cli-${idx + 1}`,
    fileName: `cli_${cmd.targetFileName}`,
    method: 'ssh_cli' as const,
    minUseCase: 'infra' as const,
    format: 'json' as const,
    sourceCommandOrPath: `${cmd.commandOrPath} | json`,
    description: `SSH CLI | json output for ${cmd.commandOrPath}.`,
    schemaHighlights: ['Native NX-OS | json body'],
    content: json(NX_RAW_DATA[cmd.targetFileName]),
  })),
  {
    id: 'nx9k-sf-webui-csv',
    fileName: 'web_ui_manual_export.csv',
    method: 'web_ui',
    minUseCase: 'infra',
    format: 'csv',
    sourceCommandOrPath: 'Cisco NDFC Switches / Interfaces Export',
    description: 'Manual Cisco NDFC switch & L2/L3 inventory CSV export.',
    schemaHighlights: ['SwitchName', 'Model', 'Serial', 'NXOS', 'vPCDomain', 'Role'],
    content: 'SwitchName,Model,Serial,NXOS,vPCDomain,Role\nN9K-LEAF-01,Nexus9000 C93180YC-FX3 Chassis,FDO264809AB,10.6(1)F,10,Leaf\n',
  },
];

const NX_REPORT_TABS: ReportTabSpec[] = [
  { reportName: 'Switch Summary', description: 'Nexus hostname, chassis model, serial, NX-OS version, uptime, vPC domain, and enabled features.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 1, keyColumn: 'Switch Hostname', previewRows: [{ 'Switch Hostname': 'N9K-LEAF-01', 'Chassis Model': 'Nexus9000 C93180YC-FX3 Chassis', 'NX-OS Version': '10.6(1)F', 'vPC Domain ID': 10 }] },
  { reportName: 'Interfaces & Errors', description: 'Ethernet & Po operational status, bandwidth (Gbps), descriptions, VLANs, and CRC/input drops.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 2, keyColumn: 'Interface', previewRows: [{ Interface: 'Ethernet1/1', 'Operational Status': 'connected', 'Configured Speed (Gbps)': 25, 'CRC Errors': 0 }] },
  { reportName: 'Optical Transceivers (DOM)', description: 'SFP+/SFP28/QSFP28/QSFP-DD DOM part numbers, serials, temperature, and Tx/Rx power in dBm.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 3, keyColumn: 'SFP Part Number', previewRows: [{ 'SFP Part Number': 'QSFP-100G-SR4-S', 'Tx Power (dBm)': -1.42, 'Rx Power (dBm)': -1.89 }] },
  { reportName: 'VLANs & L2 Topology', description: 'Active L2 VLAN IDs, names, operational state, and assigned switchports.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 4, keyColumn: 'VLAN ID', previewRows: [{ 'VLAN ID': 100, 'VLAN Name': 'PROD_APP_TIER', 'VLAN State': 'active' }] },
  { reportName: 'Port-Channels & vPC', description: 'LACP Port-Channel groups, peer-link health, vPC Domain ID, role, and consistency status.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 5, keyColumn: 'Port-Channel', previewRows: [{ 'Port-Channel': 'port-channel10', 'Bundle Status': 'SU', 'vPC Consistency': 'success' }] },
  { reportName: 'Neighbors (LLDP / CDP)', description: 'Upstream spine and downstream server/switch LLDP & CDP neighbor mappings.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 6, keyColumn: 'Remote System Name', previewRows: [{ 'Local Port': 'Eth1/49', 'Remote System Name': 'N9K-SPINE-01', 'Remote Port': 'Ethernet1/1' }] },
  { reportName: 'L3 Routing & VRFs', description: 'L3 SVI, routed port, loopback, and mgmt0 IPs joined across all VRFs via vrf all.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 7, keyColumn: 'L3 Interface', previewRows: [{ 'L3 Interface': 'Vlan100', 'VRF Name': 'PROD-VRF', 'IPv4 Address': '198.51.100.1' }] },
  { reportName: 'Hardware & FRUs', description: 'Chassis, line cards, PSUs, fans, and Smart License feature usage.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 8, keyColumn: 'FRU Serial Number', previewRows: [{ 'FRU Product ID': 'N9K-C93180YC-FX3', 'FRU Serial Number': 'FDO264809AB', 'PSU Health State': 'ok' }] },
  { reportName: 'Vulnerabilities & EOL', description: 'External Master DB join for Nexus 9000 hardware EOSL and NX-OS PSIRT advisories.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 9, keyColumn: 'Switch Hardware EOSL', previewRows: [{ 'Switch Hardware EOSL': 'Active Support', 'Critical / High CVE Count': 0 }] },
];

const NX_REPORT_HEADERS: ReportHeaderRow[] = [
  // Switch Summary
  { id: 'nx9k-h-host', reportName: 'Switch Summary', mainColumnName: 'Identity', columnName: 'Switch Hostname', rawFieldPath: 'result.body.host_name', fileName: 'version.json', cliFieldPath: 'host_name', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Nexus NX-OS hostname', baselineLogic: '', clickable: 'Interfaces & Errors', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-model', reportName: 'Switch Summary', mainColumnName: 'Hardware', columnName: 'Chassis Model', rawFieldPath: 'result.body.chassis_id', fileName: 'version.json', cliFieldPath: 'chassis_id', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Chassis platform model string', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-serial', reportName: 'Switch Summary', mainColumnName: 'Hardware', columnName: 'Chassis Serial Number', rawFieldPath: 'result.body.proc_board_id', fileName: 'version.json', cliFieldPath: 'proc_board_id', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Chassis processor board serial ID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-ver', reportName: 'Switch Summary', mainColumnName: 'Firmware', columnName: 'NX-OS Version', rawFieldPath: 'result.body.nxos_ver_str', fileName: 'version.json', cliFieldPath: 'nxos_ver_str', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Running NX-OS release string', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-uptime', reportName: 'Switch Summary', mainColumnName: 'Firmware', columnName: 'Uptime Days', rawFieldPath: 'result.body.kern_uptm_days', fileName: 'version.json', cliFieldPath: 'kern_uptm_days', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Days', logicsIfAny: 'Kernel uptime in days', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-vpc-dom', reportName: 'Switch Summary', mainColumnName: 'vPC Topology', columnName: 'vPC Domain ID', rawFieldPath: 'result.body.vpc_domain_id', fileName: 'vpc.json', cliFieldPath: 'vpc_domain_id', cliFileName: 'cli_vpc.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Active vPC domain ID (null if standalone)', baselineLogic: '', clickable: 'Port-Channels & vPC', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-mgmt-ip', reportName: 'Switch Summary', mainColumnName: 'Identity', columnName: 'Management IP (mgmt0)', rawFieldPath: 'result.body.TABLE_intf.ROW_intf[].prefix', fileName: 'ip_interfaces.json', cliFieldPath: 'TABLE_intf.ROW_intf[].prefix', cliFileName: 'cli_ip_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'mgmt0 out-of-band IPv4 from vrf management', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },
  { id: 'nx9k-h-feat', reportName: 'Switch Summary', mainColumnName: 'Control Plane', columnName: 'Enabled NX-OS Features', rawFieldPath: 'result.body.TABLE_cfcFeatureCtrlTable.ROW_cfcFeatureCtrlTable[].cfcFeatureCtrlName2', fileName: 'features.json', cliFieldPath: 'TABLE_cfcFeatureCtrlTable.ROW_cfcFeatureCtrlTable[].cfcFeatureCtrlName2', cliFileName: 'cli_features.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Enabled features (vpc, lacp, lldp, bgp)', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // Interfaces & Errors
  { id: 'nx9k-h-if-name', reportName: 'Interfaces & Errors', mainColumnName: 'Port Identity', columnName: 'Interface', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].interface', fileName: 'interface_status.json', cliFieldPath: 'TABLE_interface.ROW_interface[].interface', cliFileName: 'cli_interface_status.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Physical Ethernet or Port-Channel name', baselineLogic: '', clickable: 'Optical Transceivers (DOM)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-if-desc', reportName: 'Interfaces & Errors', mainColumnName: 'Port Identity', columnName: 'Port Description', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].name', fileName: 'interface_status.json', cliFieldPath: 'TABLE_interface.ROW_interface[].name', cliFileName: 'cli_interface_status.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Interface description label', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-if-state', reportName: 'Interfaces & Errors', mainColumnName: 'Link State', columnName: 'Operational Status', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].state', fileName: 'interface_status.json', cliFieldPath: 'TABLE_interface.ROW_interface[].state', cliFileName: 'cli_interface_status.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'connected / notconnect / sfpAbsent / err-disabled', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-if-bw', reportName: 'Interfaces & Errors', mainColumnName: 'Link State', columnName: 'Configured Speed (Gbps)', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].eth_bw', fileName: 'interfaces.json', cliFieldPath: 'TABLE_interface.ROW_interface[].eth_bw', cliFileName: 'cli_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Gbps', logicsIfAny: 'eth_bw / 1000000 (Kbps to Gbps)', baselineLogic: 'Divide eth_bw by 1,000,000 for Gbps', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'derived', inBaseline: true },
  { id: 'nx9k-h-if-crc', reportName: 'Interfaces & Errors', mainColumnName: 'Error Counters', columnName: 'CRC Errors', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].eth_crc', fileName: 'interfaces.json', cliFieldPath: 'TABLE_interface.ROW_interface[].eth_crc', cliFileName: 'cli_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Physical layer CRC / FCS errors (> 0 indicates bad fiber/optic)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-if-inrate', reportName: 'Interfaces & Errors', mainColumnName: 'Throughput', columnName: 'Ingress Rate (bps)', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].eth_inrate1_bits', fileName: 'interfaces.json', cliFieldPath: 'TABLE_interface.ROW_interface[].eth_inrate1_bits', cliFileName: 'cli_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'bps', logicsIfAny: '30-sec/5-min ingress bit rate', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // Optical Transceivers (DOM)
  { id: 'nx9k-h-sfp-pid', reportName: 'Optical Transceivers (DOM)', mainColumnName: 'Optic Identity', columnName: 'SFP Part Number', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].partnum', fileName: 'transceivers.json', cliFieldPath: 'TABLE_interface.ROW_interface[].partnum', cliFileName: 'cli_transceivers.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Cisco optic PID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-sfp-tx', reportName: 'Optical Transceivers (DOM)', mainColumnName: 'DOM Light Levels', columnName: 'Tx Power (dBm)', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].tx_pwr', fileName: 'transceivers.json', cliFieldPath: 'TABLE_interface.ROW_interface[].tx_pwr', cliFileName: 'cli_transceivers.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'dBm', logicsIfAny: 'Transmit optical power (dBm)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-sfp-rx', reportName: 'Optical Transceivers (DOM)', mainColumnName: 'DOM Light Levels', columnName: 'Rx Power (dBm)', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].rx_pwr', fileName: 'transceivers.json', cliFieldPath: 'TABLE_interface.ROW_interface[].rx_pwr', cliFileName: 'cli_transceivers.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'dBm', logicsIfAny: 'Receive optical power (negative dBm is normal; < -12 dBm signals attenuation)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // VLANs & L2 Topology
  { id: 'nx9k-h-vlan-id', reportName: 'VLANs & L2 Topology', mainColumnName: 'VLAN Definition', columnName: 'VLAN ID', rawFieldPath: 'result.body.TABLE_vlanbriefxbrief.ROW_vlanbriefxbrief[].vlanshowbr_vlanid', fileName: 'vlans.json', cliFieldPath: 'TABLE_vlanbriefxbrief.ROW_vlanbriefxbrief[].vlanshowbr_vlanid', cliFileName: 'cli_vlans.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: '802.1Q VLAN ID (1–4094)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-vlan-name', reportName: 'VLANs & L2 Topology', mainColumnName: 'VLAN Definition', columnName: 'VLAN Name', rawFieldPath: 'result.body.TABLE_vlanbriefxbrief.ROW_vlanbriefxbrief[].vlanshowbr_vlanname', fileName: 'vlans.json', cliFieldPath: 'TABLE_vlanbriefxbrief.ROW_vlanbriefxbrief[].vlanshowbr_vlanname', cliFileName: 'cli_vlans.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'VLAN descriptive label', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-vlan-state', reportName: 'VLANs & L2 Topology', mainColumnName: 'VLAN Definition', columnName: 'VLAN State', rawFieldPath: 'result.body.TABLE_vlanbriefxbrief.ROW_vlanbriefxbrief[].vlanshowbr_vlanstate', fileName: 'vlans.json', cliFieldPath: 'TABLE_vlanbriefxbrief.ROW_vlanbriefxbrief[].vlanshowbr_vlanstate', cliFileName: 'cli_vlans.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'active / suspend / shutdown', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // Port-Channels & vPC
  { id: 'nx9k-h-pc-name', reportName: 'Port-Channels & vPC', mainColumnName: 'Link Aggregation', columnName: 'Port-Channel', rawFieldPath: 'result.body.TABLE_channel.ROW_channel[].port_channel', fileName: 'port_channels.json', cliFieldPath: 'TABLE_channel.ROW_channel[].port_channel', cliFileName: 'cli_port_channels.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Port-Channel interface name', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-pc-stat', reportName: 'Port-Channels & vPC', mainColumnName: 'Link Aggregation', columnName: 'Bundle Status', rawFieldPath: 'result.body.TABLE_channel.ROW_channel[].status', fileName: 'port_channels.json', cliFieldPath: 'TABLE_channel.ROW_channel[].status', cliFileName: 'cli_port_channels.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'SU (Layer2 Up), RU (Routed Up), SD (Down)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-vpc-cons', reportName: 'Port-Channels & vPC', mainColumnName: 'vPC Health', columnName: 'vPC Consistency', rawFieldPath: 'result.body.TABLE_vpc.ROW_vpc[].vpc_consistency', fileName: 'vpc.json', cliFieldPath: 'TABLE_vpc.ROW_vpc[].vpc_consistency', cliFileName: 'cli_vpc.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'success vs failed (failed indicates Type-1/2 mismatch)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // Neighbors (LLDP / CDP)
  { id: 'nx9k-h-lldp-loc', reportName: 'Neighbors (LLDP / CDP)', mainColumnName: 'Local Endpoint', columnName: 'Local Port', rawFieldPath: 'result.body.TABLE_nbor_detail.ROW_nbor_detail[].l_port_id', fileName: 'lldp_neighbors.json', cliFieldPath: 'TABLE_nbor_detail.ROW_nbor_detail[].l_port_id', cliFileName: 'cli_lldp_neighbors.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Local switchport connected to neighbor', baselineLogic: '', clickable: 'Interfaces & Errors', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-lldp-sys', reportName: 'Neighbors (LLDP / CDP)', mainColumnName: 'Remote Neighbor', columnName: 'Remote System Name', rawFieldPath: 'result.body.TABLE_nbor_detail.ROW_nbor_detail[].sys_name', fileName: 'lldp_neighbors.json', cliFieldPath: 'TABLE_nbor_detail.ROW_nbor_detail[].sys_name', cliFileName: 'cli_lldp_neighbors.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Upstream/downstream neighbor hostname', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-lldp-port', reportName: 'Neighbors (LLDP / CDP)', mainColumnName: 'Remote Neighbor', columnName: 'Remote Port', rawFieldPath: 'result.body.TABLE_nbor_detail.ROW_nbor_detail[].port_id', fileName: 'lldp_neighbors.json', cliFieldPath: 'TABLE_nbor_detail.ROW_nbor_detail[].port_id', cliFileName: 'cli_lldp_neighbors.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Remote neighbor port identifier', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-cdp-plat', reportName: 'Neighbors (LLDP / CDP)', mainColumnName: 'CDP Discovery', columnName: 'CDP Neighbor Platform', rawFieldPath: 'result.body.TABLE_cdp_neighbor_detail_info.ROW_cdp_neighbor_detail_info[].platform_id', fileName: 'cdp_neighbors.json', cliFieldPath: 'TABLE_cdp_neighbor_detail_info.ROW_cdp_neighbor_detail_info[].platform_id', cliFileName: 'cli_cdp_neighbors.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Cisco CDP platform string', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // L3 Routing & VRFs
  { id: 'nx9k-h-l3-intf', reportName: 'L3 Routing & VRFs', mainColumnName: 'L3 Interface', columnName: 'L3 Interface', rawFieldPath: 'result.body.TABLE_intf.ROW_intf[].intf_name', fileName: 'ip_interfaces.json', cliFieldPath: 'TABLE_intf.ROW_intf[].intf_name', cliFileName: 'cli_ip_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'SVI, routed port, loopback, or mgmt0', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-l3-vrf', reportName: 'L3 Routing & VRFs', mainColumnName: 'VRF Context', columnName: 'VRF Name', rawFieldPath: 'result.body.TABLE_intf.ROW_intf[].vrf_name_out', fileName: 'ip_interfaces.json', cliFieldPath: 'TABLE_intf.ROW_intf[].vrf_name_out', cliFileName: 'cli_ip_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'VRF instance (requires vrf all flag)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-l3-ip', reportName: 'L3 Routing & VRFs', mainColumnName: 'Addressing', columnName: 'IPv4 Address', rawFieldPath: 'result.body.TABLE_intf.ROW_intf[].prefix', fileName: 'ip_interfaces.json', cliFieldPath: 'TABLE_intf.ROW_intf[].prefix', cliFileName: 'cli_ip_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Configured IPv4 address', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-vrf-state', reportName: 'L3 Routing & VRFs', mainColumnName: 'VRF Table', columnName: 'VRF Operational State', rawFieldPath: 'result.body.TABLE_vrf.ROW_vrf[].vrf_state', fileName: 'vrf_list.json', cliFieldPath: 'TABLE_vrf.ROW_vrf[].vrf_state', cliFileName: 'cli_vrf_list.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'VRF state from show vrf', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // Hardware & FRUs
  { id: 'nx9k-h-fru-pid', reportName: 'Hardware & FRUs', mainColumnName: 'FRU Inventory', columnName: 'FRU Product ID', rawFieldPath: 'result.body.TABLE_inv.ROW_inv[].productid', fileName: 'inventory.json', cliFieldPath: 'TABLE_inv.ROW_inv[].productid', cliFileName: 'cli_inventory.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Chassis / Supervisor / PSU / SFP PID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-fru-sn', reportName: 'Hardware & FRUs', mainColumnName: 'FRU Inventory', columnName: 'FRU Serial Number', rawFieldPath: 'result.body.TABLE_inv.ROW_inv[].serialnum', fileName: 'inventory.json', cliFieldPath: 'TABLE_inv.ROW_inv[].serialnum', cliFileName: 'cli_inventory.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Physical FRU serial number', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-psu-stat', reportName: 'Hardware & FRUs', mainColumnName: 'Power & Thermal', columnName: 'PSU Health State', rawFieldPath: 'result.body.TABLE_psinfo.ROW_psinfo[].ps_status', fileName: 'environment.json', cliFieldPath: 'TABLE_psinfo.ROW_psinfo[].ps_status', cliFileName: 'cli_environment.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'Power Supply operational state', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'nx9k-h-mod-type', reportName: 'Hardware & FRUs', mainColumnName: 'Modules', columnName: 'Module Architecture', rawFieldPath: 'result.body.TABLE_modinfo.ROW_modinfo[].modtype', fileName: 'modules.json', cliFieldPath: 'TABLE_modinfo.ROW_modinfo[].modtype', cliFileName: 'cli_modules.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Line card / fabric module description', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },
  { id: 'nx9k-h-lic-feat', reportName: 'Hardware & FRUs', mainColumnName: 'Licensing', columnName: 'License Package', rawFieldPath: 'result.body.TABLE_show_lic_usage.ROW_show_lic_usage[].feature_name', fileName: 'licenses.json', cliFieldPath: 'TABLE_show_lic_usage.ROW_show_lic_usage[].feature_name', cliFileName: 'cli_licenses.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Installed NX-OS Smart/Honor license feature', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // Vulnerabilities & EOL
  { id: 'nx9k-h-eol-hw', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Lifecycle (External DB)', columnName: 'Switch Hardware EOSL', rawFieldPath: 'External DB (joined on version.json result.body.chassis_id)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on cli_version.json chassis_id)', cliFileName: 'External Master DB', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Date', logicsIfAny: 'Cisco Nexus 9000/3000 Hardware EOSL lookup', baselineLogic: 'Joins Cisco Nexus Hardware EOSL DB', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
  { id: 'nx9k-h-eol-cve', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Security (External DB)', columnName: 'Critical / High CVE Count', rawFieldPath: 'External DB (joined on version.json result.body.nxos_ver_str)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on cli_version.json nxos_ver_str)', cliFileName: 'External Master DB', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Unpatched Cisco PSIRT advisories for NX-OS release', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
];

export const ciscoNexus9000Blueprint: DeviceBlueprint = {
  id: 'cisco-nexus-9000',
  domainId: 'network_san',
  brand: 'Cisco Systems',
  wizardBrandLabel: 'Cisco Systems',
  deviceFamily: 'Nexus 9000 Series (NX-OS)',
  architectureSummary:
    'Data center 10/25/40/100/400G Ethernet switches running Cisco NX-OS over vrf management (mgmt0), exposing NX-API JSON-RPC (:443/ins) and SSH CLI (| json) with read-only network-operator RBAC across interfaces, DOM transceivers, VLANs, LACP/vPC peer topology, LLDP/CDP neighbors, multi-VRF L3 interfaces, and hardware FRUs.',
  lastVerifiedDate: '2026-12-09',
  verificationBadge: 'Cisco Nexus NX-OS Programmability & Lifecycle Verified (10.6 / 10.5 / 10.3 / 9.3)',
  honestLimitations: [
    'feature nxapi is DISABLED by default on fresh Nexus switches — always run --test first and route to SSH CLI (| json) if HTTPS /ins refuses.',
    'Always pass "vrf all" to L3 queries (show ip interface brief vrf all); omitting it queries ONLY the default VRF and misses mgmt0 and tenant VRFs.',
    'NX-OS JSON-RPC returns ROW_* as a dict {} when 1 row exists and a list [] when 2+ rows exist — always wrap single objects in a list.',
    'If feature vpc or feature lldp is not enabled, NX-API returns JSON-RPC error -32602 (gracefully handled, not a collector failure).',
  ],
  clientChecklistHeader: 'Cisco Nexus 9000 NX-OS — Read-Only NX-API & SSH Prerequisites',
  clientSetupStepsMarkdown:
    'Cisco Nexus 9000 Data Center Switch — Read-Only Onboarding\n' +
    'Target: https://<NEXUS_MGMT_IP>/ins  (HTTPS TCP 443)  OR  SSH TCP 22\n' +
    'Role:   network-operator (Built-in read-only NX-OS RBAC role)\n',
  prerequisiteSummary: {
    targetLabel: 'Target Endpoint',
    targetValue: 'https://<NEXUS_MGMT_IP>/ins (or SSH 22)',
    targetSub: 'Out-of-band mgmt0 interface in vrf management.',
    roleValue: 'network-operator',
    neverRolesLabel: 'Never network-admin',
    roleSub: 'Built-in network-operator RBAC executes read-only show queries with zero configuration rights.',
    portSummaryByMethod: {
      cisco_nxapi: { title: 'HTTPS TCP 443 (/ins)', sub: 'Requires feature nxapi + nxapi https port 443.' },
      ssh_cli: { title: 'SSH TCP 22', sub: 'Universal fallback using terminal length 0 and | json.' },
      web_ui: { title: 'HTTPS TCP 443 (NDFC)', sub: 'Manual Cisco NDFC Web UI export.' },
    },
    authSummaryByMethod: {
      cisco_nxapi: { title: 'HTTP Basic Auth (network-operator)', sub: 'Stateless JSON-RPC 2.0 POST /ins.' },
      ssh_cli: { title: 'SSH Key / Password (network-operator)', sub: 'Non-interactive show * | json queries.' },
      web_ui: { title: 'NDFC Browser Login', sub: 'Manual CSV/table export.' },
    },
  },
  permissionCatalog: [
    {
      tier: 'least_readonly',
      roleOrScope: 'network-operator',
      summary:
        'Built-in Nexus NX-OS read-only RBAC role authorized to execute all 16 show commands across interfaces, DOM optics, VLANs, Port-Channels, vPC, LLDP/CDP, VRFs, and FRUs.',
      setupSteps: [
        'SSH into Nexus switch as network-admin.',
        'Run: configure terminal -> username collector_ro password <StrongPass> role network-operator.',
        'Enable NX-API HTTPS only: feature nxapi -> nxapi https port 443 -> no nxapi http -> copy running-config startup-config.',
      ],
    },
  ],
  methodRequirements: {
    cisco_nxapi: {
      portTitle: 'HTTPS TCP 443 (/ins)',
      portSub: 'Collector Jump Host -> Nexus mgmt0 on HTTPS TCP 443.',
      authTitle: 'HTTP Basic Auth (network-operator)',
      authSub: 'JSON-RPC 2.0 POST /ins (stateless); falls back cleanly to SSH if feature nxapi is disabled.',
      setupSummary: 'Create collector_ro with role network-operator and enable feature nxapi HTTPS on port 443.',
      setupOptions: [
        {
          id: 'nx9k_nxapi_cfg',
          tabLabel: 'NX-OS CLI: Enable Read-Only NX-API (~2 mins)',
          kind: 'cli',
          steps: ['Create network-operator user and enable HTTPS NX-API.'],
          codeBlock: 'configure terminal\nusername collector_ro password <StrongPass> role network-operator\nfeature nxapi\nnxapi https port 443\nno nxapi http\nend\ncopy running-config startup-config',
        },
      ],
      verifyTabLabel: '1-Minute NX-API Verification (/ins)',
      verifyProbes: [
        { label: 'Query show version via JSON-RPC POST /ins', command: 'curl -sk -u collector_ro:<PASS> -X POST "https://192.0.2.160/ins" -H "Content-Type: application/json-rpc" -d \'[{"jsonrpc":"2.0","method":"cli","params":{"cmd":"show version","version":1},"id":1}]\'' },
      ],
    },
    ssh_cli: {
      portTitle: 'SSH TCP 22 (mgmt0)',
      portSub: 'Universal fallback when feature nxapi is disabled.',
      authTitle: 'SSH (network-operator)',
      authSub: 'Prepends terminal length 0 to prevent --More-- prompt hangs.',
      setupSummary: 'Verify network-operator SSH login and show version | json.',
      setupOptions: [
        { id: 'nx9k_ssh_cfg', tabLabel: 'SSH CLI Verification', kind: 'cli', steps: ['Verify terminal length 0 and show version | json.'], codeBlock: 'ssh collector_ro@192.0.2.160 "terminal length 0 ; show version | json"' },
      ],
      verifyTabLabel: '1-Minute SSH Probe',
      verifyProbes: [{ label: 'Test show version | json', command: 'ssh collector_ro@192.0.2.160 "show version | json"' }],
    },
    web_ui: {
      portTitle: 'HTTPS TCP 443 (NDFC)',
      portSub: 'Manual Cisco NDFC browser UI.',
      authTitle: 'NDFC Browser Login (Read-Only)',
      authSub: 'Manual CSV/table export only.',
      setupSummary: 'Log into Cisco NDFC and export Switch Inventory, Interfaces, VLANs, and vPC tables.',
      setupOptions: [{ id: 'nx9k_ndfc_steps', tabLabel: 'NDFC Manual Checklist', kind: 'gui', steps: ['Export Switches, Interfaces, VLANs, and vPC tables from NDFC.'] }],
      verifyTabLabel: '1-Minute NDFC Port Check',
      verifyProbes: [{ label: 'Confirm NDFC HTTPS 443', command: 'curl -skI https://192.0.2.160/' }],
    },
  },
  authFlowBannerByMethod: {
    cisco_nxapi: 'Auth Flow (:443/ins): HTTP Basic (network-operator) -> JSON-RPC 2.0 cli POST /ins',
    ssh_cli: 'Auth Flow (TCP 22): SSH network-operator -> terminal length 0 -> show * | json',
    web_ui: 'Auth Flow (:443): Cisco NDFC Web UI Manual Export',
  },
  hardwareTiers: [
    { id: 'nx9k-9300', name: 'Nexus 9300 Top-of-Rack / Leaf Series (FX3 / GX2B)', shortName: 'Nexus 9300', tagline: 'Cloud-Scale 10/25/100/400G ToR & Spine Fixed-Form Switches', mediaType: 'SFP28 (25G) + QSFP28 (100G) + QSFP-DD (400G)', targetWorkload: 'Server rack ToR, VXLAN EVPN leaf/border, and iSCSI/RoCEv2 fabrics', models: ['N9K-C93180YC-FX3', 'N9K-C9336C-FX2', 'N9K-C9364C-GX2A', 'N9K-C9348GC-FXP'], rawCapacityRange: '3.6–51.2 Tbps Switching', effectiveCapacityRange: '48–64 High-Speed Ports / 1U–2U', protocols: ['10/25/40/100/400GbE', 'vPC', 'VXLAN EVPN', 'RoCEv2'], typicalLatency: '< 1.2 µs Cut-Through', controllerArchitecture: 'Cloud-Scale ASIC + x86 Control Plane + NX-OS', supportStatus: 'Current Flagship ToR' },
    { id: 'nx9k-9500-9800', name: 'Nexus 9500 / 9800 Modular Spine Directors', shortName: 'Nexus 9500/9800', tagline: 'High-Density Modular Core / Spine Chassis (4/8/16 Slots)', mediaType: 'Modular 100G / 400G / 800G Line Cards + Dual Supervisors', targetWorkload: 'Enterprise spine, DCI core, and AI/ML fabric aggregations', models: ['N9K-C9504', 'N9K-C9508', 'N9K-C9804', 'N9K-C9808'], rawCapacityRange: 'Up to 230+ Tbps Chassis', effectiveCapacityRange: 'Multi-Slot Redundant Fabric', protocols: ['100GbE', '400GbE', '800GbE', 'BGP EVPN'], typicalLatency: '< 2 µs Modular', controllerArchitecture: 'Dual Supervisors + Fabric Modules + Line Cards', supportStatus: 'Current Modular Spine' },
    { id: 'nx3k-legacy', name: 'Nexus 3000 / Early 9300PX Legacy Fixed Switches', shortName: 'Nexus 3000 / Legacy', tagline: 'Older Fixed-Port 10/40G Data Center Switches', mediaType: 'SFP+ (10G) + QSFP+ (40G)', targetWorkload: 'Legacy racks transitioning to Nexus 9300-FX3/GX2', models: ['N3K-C3172PQ', 'N3K-C3548P', 'N9K-C9396PX'], rawCapacityRange: '1.44 Tbps', effectiveCapacityRange: '48x10G + 6x40G', protocols: ['10/40GbE', 'vPC', 'LACP'], typicalLatency: '1–2 µs', controllerArchitecture: 'Merchant Silicon / Early N9K NX-OS 9.3', supportStatus: 'Legacy Refresh Target' },
  ],
  versions: [
    { id: 'nxos-10.6', label: 'NX-OS 10.6(x)M (Canonical Base)', shortLabel: 'NX-OS 10.6', supportStatus: 'Current Recommended (Canonical Base)', restApiVersion: 'NX-API JSON-RPC (:443/ins)', methodSupport: { cisco_nxapi: { status: 'preferred', badge: 'Preferred (NX-API)' }, ssh_cli: { status: 'supported', badge: 'SSH | json' }, web_ui: { status: 'fallback', badge: 'NDFC Runbook' } }, deltaAlert: { severity: 'info', title: 'NX-OS 10.6 Canonical Base', summary: 'Unified single-image NX-OS with full JSON-RPC /ins and | json parity.', bullets: ['Enable feature nxapi HTTPS :443 or use SSH | json fallback.'] } },
    { id: 'nxos-10.5', label: 'NX-OS 10.5(x)M / 10.4(x)', shortLabel: 'NX-OS 10.5/10.4', supportStatus: 'Active Long-Term Maintenance', restApiVersion: 'NX-API JSON-RPC (:443/ins)', methodSupport: { cisco_nxapi: { status: 'preferred', badge: 'Preferred (NX-API)' }, ssh_cli: { status: 'supported', badge: 'SSH | json' }, web_ui: { status: 'fallback', badge: 'NDFC Runbook' } }, deltaAlert: { severity: 'info', title: 'NX-OS 10.5 / 10.4 Parity', summary: 'Identical TABLE_* JSON schemas across interfaces, vPC, VLANs, and transceivers.', bullets: ['Always use show ip interface brief vrf all.'] } },
    { id: 'nxos-10.3-10.4', label: 'NX-OS 10.3(x) / 10.2(x)', shortLabel: 'NX-OS 10.3/10.2', supportStatus: 'Legacy / Maintenance', restApiVersion: 'NX-API JSON-RPC (:443/ins)', methodSupport: { cisco_nxapi: { status: 'preferred', badge: 'NX-API' }, ssh_cli: { status: 'supported', badge: 'SSH | json' }, web_ui: { status: 'fallback', badge: 'NDFC Runbook' } }, deltaAlert: { severity: 'warning', title: 'Track Planning — NX-OS 10.2 / 10.3', summary: 'Approaching End of Software Maintenance; verify upgrade path to 10.5/10.6.', bullets: ['Check single-object ROW_* array normalization.'] } },
    { id: 'nxos-9.3', label: 'NX-OS 9.3(x) & Older (Legacy / EOS)', shortLabel: 'NX-OS 9.3 EOS', supportStatus: 'End of Software Maintenance', restApiVersion: 'kick_file_name_ver / SSH Fallback', methodSupport: { cisco_nxapi: { status: 'fallback', badge: 'Older Schema' }, ssh_cli: { status: 'preferred', badge: 'Recommended SSH CLI' }, web_ui: { status: 'fallback', badge: 'DCNM Runbook' } }, deltaAlert: { severity: 'warning', title: 'Legacy Warning — NX-OS 9.3(x)', summary: 'Separate kickstart/system strings may appear in show version; inspect nxos_ver_str vs kick_file_name_ver.', recommendedMethod: 'ssh_cli', bullets: ['Use collect_nexus_ssh.sh on older switches without HTTPS NX-API.'] } },
  ],
  collectionMethods: [
    { id: 'cisco_nxapi', label: 'NX-API CLI (JSON-RPC over HTTPS 443)', shortLabel: 'NX-API /ins', priorityRank: 1, transport: 'HTTPS TCP 443', outputFormat: 'JSON-RPC 2.0', automationReadiness: 'High (Python 3 Stdlib — POST /ins)', attributeCoverage: 'Full 16-command Nexus inventory (Interfaces, DOM, VLANs, vPC, LLDP/CDP, Multi-VRF L3, FRUs)', limitations: 'feature nxapi is disabled by default; probe --test first.', bestWhenHint: 'Preferred when feature nxapi HTTPS is enabled.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Python 3 stdlib ONLY (POST /ins JSON-RPC, --test, collection_manifest.json).', supportedLanguages: ['python'], scriptPreset: 'cisco_nexus_nxapi_py' } },
    { id: 'ssh_cli', label: 'SSH CLI Fallback (TCP 22 — Native | json)', shortLabel: 'SSH CLI (| json)', priorityRank: 2, transport: 'SSH TCP 22', outputFormat: 'Structured | json', automationReadiness: 'High (Bash SSH Loop)', attributeCoverage: 'Universal coverage across all Nexus 9000 and 3000 models', limitations: 'Must prepend terminal length 0 to prevent --More-- hangs.', bestWhenHint: 'Universal default when feature nxapi is disabled.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Bash ONLY (terminal length 0 + | json).', supportedLanguages: ['bash'], scriptPreset: 'cisco_nexus_ssh' } },
    { id: 'web_ui', label: 'Cisco NDFC / NX-OS Web UI (Manual Runbook)', shortLabel: 'NDFC Web UI', priorityRank: 3, transport: 'HTTPS TCP 443', outputFormat: 'Manual CSV Export', automationReadiness: 'Manual Verification Only', attributeCoverage: 'Switches, Interfaces, VLANs & vPC', limitations: 'Zero scripts; manual fallback only.', scriptConfig: { mode: 'manual-runbook', preferredLanguageNote: 'Manual Cisco NDFC Web UI runbook (zero scripts).', runbookSteps: ['Log into NDFC and export Switch Inventory, Interfaces, VLANs, and vPC tables.'] } },
  ],
  officialGuides: [
    { title: 'Cisco Nexus 9000 Series NX-OS Programmability Guide (NX-API CLI)', url: 'https://www.cisco.com/c/en/us/td/docs/dcn/nx-os/nexus9000/106x/programmability/cisco-nexus-9000-series-nx-os-programmability-guide-release-106x.html', docVersionScope: 'NX-OS 10.6(x) / 10.x', verificationBadge: 'Official Vendor Reference', lastVerifiedDate: '2026-12-09', description: 'Official POST /ins JSON-RPC schema, network-operator RBAC, and multi-VRF NX-OS query guide.' },
  ],
  networkRequirements: [
    { protocol: 'HTTPS (NX-API JSON-RPC)', port: 'TCP 443', direction: 'Collector Jump Host -> Nexus mgmt0', methods: ['cisco_nxapi', 'web_ui'], purpose: 'NX-API /ins & NDFC', notes: 'Requires feature nxapi on switch.' },
    { protocol: 'SSH (Native | json CLI)', port: 'TCP 22', direction: 'Collector Jump Host -> Nexus mgmt0', methods: ['ssh_cli'], purpose: 'Universal CLI Fallback', notes: 'Works out-of-the-box without feature nxapi.' },
  ],
  authMethods: [
    { id: 'auth-nx9k-nxapi', method: 'cisco_nxapi', title: 'HTTP Basic Auth (network-operator — :443/ins)', roleRequired: 'network-operator', neverRequestRoles: ['network-admin'], endpointOrCommand: 'POST https://<NEXUS_IP>/ins', sessionHeaderOrMechanism: 'Authorization: Basic + Content-Type: application/json-rpc', readOnlyGuarantee: 'Built-in network-operator RBAC permits show queries only.', steps: ['username collector_ro password <PASS> role network-operator'] },
  ],
  commands: [...NX_API_COMMANDS, ...NX_SSH_COMMANDS, ...NX_WEBUI_COMMANDS],
  syntheticFiles: NX_SYNTHETIC_FILES,
  reportTabs: NX_REPORT_TABS,
  reportHeaders: NX_REPORT_HEADERS,
  traps: [
    { id: 'nx9k-trap-1', number: 1, title: 'feature nxapi Is Disabled by Default on Nexus Switches', severity: 'critical', detail: 'Out-of-the-box NX-OS switches reject POST /ins until feature nxapi is enabled. Run --test first and use SSH | json fallback if closed.', affectedFiles: ['version.json'], affectedTabs: ['Switch Summary'] },
    { id: 'nx9k-trap-2', number: 2, title: 'Omitting "vrf all" Drops management (mgmt0) & Tenant VRFs', severity: 'critical', detail: 'show ip interface brief alone queries only the default VRF. Always use show ip interface brief vrf all to capture mgmt0 and tenant SVIs.', affectedFiles: ['ip_interfaces.json', 'vrf_list.json'], affectedTabs: ['L3 Routing & VRFs', 'Switch Summary'] },
    { id: 'nx9k-trap-3', number: 3, title: 'SSH CLI Hangs at --More-- Without terminal length 0', severity: 'warning', detail: 'Large show interface or show vlan outputs pause interactively unless terminal length 0 is prepended.', affectedFiles: ['cli_interfaces.json'], affectedTabs: ['Interfaces & Errors'] },
    { id: 'nx9k-trap-4', number: 4, title: 'NX-OS Object {} vs Array [] ROW_* Normalization', severity: 'critical', detail: 'Single-row tables return ROW_* as a dict {} while multi-row tables return a list []. Normalize dicts to 1-item lists in Python/parser.', affectedFiles: ['transceivers.json', 'lldp_neighbors.json'], affectedTabs: ['Optical Transceivers (DOM)', 'Neighbors (LLDP / CDP)'] },
    { id: 'nx9k-trap-5', number: 5, title: 'eth_bw Is Reported in Kbps and Negative dBm Is Healthy', severity: 'info', detail: 'Divide eth_bw by 1,000,000 (not 1,024^2) for Gbps. Optical Rx power like -1.89 dBm is healthy; do not alert simply for negative values.', affectedFiles: ['interfaces.json', 'transceivers.json'], affectedTabs: ['Interfaces & Errors', 'Optical Transceivers (DOM)'] },
    { id: 'nx9k-trap-6', number: 6, title: 'Disabled feature vpc / lldp Returns JSON-RPC -32602', severity: 'warning', detail: 'Standalone switches without vPC return vpc_not_configured.json (code -32602). Treat -32602 cleanly as "feature not enabled".', affectedFiles: ['vpc.json', 'vpc_not_configured.json'], affectedTabs: ['Port-Channels & vPC'] },
  ],
  objectModelNodes: [
    { id: 'nx9k-sw', reportName: 'Switch Summary', label: 'Nexus Switch (proc_board_id)', sourceFile: 'version.json', isHub: true, primaryKey: 'proc_board_id', minUseCase: 'infra', defaultX: 460, defaultY: 60 },
    { id: 'nx9k-if', reportName: 'Interfaces & Errors', label: 'Interfaces (Ethernet / Po)', sourceFile: 'interface_status.json', isBridge: true, primaryKey: 'interface', minUseCase: 'infra', defaultX: 460, defaultY: 220 },
    { id: 'nx9k-sfp', reportName: 'Optical Transceivers (DOM)', label: 'SFP/QSFP Optics (DOM)', sourceFile: 'transceivers.json', primaryKey: 'interface', minUseCase: 'infra', defaultX: 160, defaultY: 220 },
    { id: 'nx9k-vlan', reportName: 'VLANs & L2 Topology', label: 'VLANs (802.1Q)', sourceFile: 'vlans.json', primaryKey: 'vlanshowbr_vlanid', minUseCase: 'infra', defaultX: 160, defaultY: 360 },
    { id: 'nx9k-vpc', reportName: 'Port-Channels & vPC', label: 'Port-Channels & vPC', sourceFile: 'vpc.json', primaryKey: 'vpc_id', minUseCase: 'infra', defaultX: 460, defaultY: 360 },
    { id: 'nx9k-nbr', reportName: 'Neighbors (LLDP / CDP)', label: 'LLDP / CDP Neighbors', sourceFile: 'lldp_neighbors.json', primaryKey: 'l_port_id', minUseCase: 'infra', defaultX: 780, defaultY: 220 },
    { id: 'nx9k-l3', reportName: 'L3 Routing & VRFs', label: 'L3 SVIs & VRFs (vrf all)', sourceFile: 'ip_interfaces.json', primaryKey: 'intf_name', minUseCase: 'infra', defaultX: 780, defaultY: 360 },
    { id: 'nx9k-hw', reportName: 'Hardware & FRUs', label: 'FRUs, PSUs & Licenses', sourceFile: 'inventory.json', primaryKey: 'serialnum', minUseCase: 'infra', defaultX: 160, defaultY: 60 },
    { id: 'nx9k-eol', reportName: 'Vulnerabilities & EOL', label: 'Cisco Nexus EOSL & PSIRT', sourceFile: 'External Master DB', isExternal: true, primaryKey: 'chassis_id + nxos_ver', minUseCase: 'infra', defaultX: 820, defaultY: 60 },
  ],
  objectModelEdges: [
    { id: 'nx9k-e1', source: 'nx9k-sw', target: 'nx9k-hw', joinKey: 'proc_board_id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'nx9k-e2', source: 'nx9k-sw', target: 'nx9k-if', joinKey: 'host_name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'nx9k-e3', source: 'nx9k-if', target: 'nx9k-sfp', joinKey: 'interface', cardinality: '1:1', minUseCase: 'infra' },
    { id: 'nx9k-e4', source: 'nx9k-if', target: 'nx9k-vlan', joinKey: 'interface', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'nx9k-e5', source: 'nx9k-if', target: 'nx9k-vpc', joinKey: 'port_channel', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'nx9k-e6', source: 'nx9k-if', target: 'nx9k-nbr', joinKey: 'l_port_id', cardinality: '1:1', minUseCase: 'infra' },
    { id: 'nx9k-e7', source: 'nx9k-sw', target: 'nx9k-l3', joinKey: 'vrf_name_out', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'nx9k-e8', source: 'nx9k-sw', target: 'nx9k-eol', joinKey: 'chassis_id + nxos_ver_str', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default ciscoNexus9000Blueprint;
