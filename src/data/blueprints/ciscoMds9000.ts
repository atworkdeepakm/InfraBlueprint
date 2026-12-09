import type {
  CollectionCommand,
  DeviceBlueprint,
  ReportHeaderRow,
  ReportTabSpec,
  SyntheticFile,
} from '../../types/blueprint';

const json = (obj: unknown): string => JSON.stringify(obj, null, 2);

const MDS_NXAPI_COMMANDS: CollectionCommand[] = [
  { id: 'mds_version', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show version', apiPathSuffix: 'version.json|show version|false', targetFileName: 'version.json', feedsTabs: ['Switch Summary', 'Vulnerabilities & EOL'], unlocksSheets: ['Switch Summary', 'Vulnerabilities & EOL'], description: 'Hostname, chassis_id (Model), proc_board_id (Serial), nxos_ver_str / sys_ver_str, uptime, and RAM.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_inventory', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show inventory', apiPathSuffix: 'inventory.json|show inventory|false', targetFileName: 'inventory.json', feedsTabs: ['Hardware & Licenses'], unlocksSheets: ['Hardware & Licenses'], description: 'Chassis, Supervisors, Line Cards, PSUs, Fans, and SFP PIDs & serial numbers (TABLE_inv).', category: 'capacity_storage', purposes: ['infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_modules', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show module', apiPathSuffix: 'modules.json|show module|false', targetFileName: 'modules.json', feedsTabs: ['Hardware & Licenses'], unlocksSheets: ['Hardware & Licenses'], description: 'Slot numbers, module types, models, operational status (active/ok), and port counts.', category: 'capacity_storage', purposes: ['infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_environment', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show environment', apiPathSuffix: 'environment.json|show environment|false', targetFileName: 'environment.json', feedsTabs: ['Hardware & Licenses'], unlocksSheets: ['Hardware & Licenses'], description: 'PSU status/wattage, fan status, and temperature sensors (Celsius).', category: 'operations_jobs', purposes: ['infra_inventory', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_licenses', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show license usage', apiPathSuffix: 'licenses.json|show license usage|true', targetFileName: 'licenses.json', feedsTabs: ['Hardware & Licenses', 'Switch Summary'], unlocksSheets: ['Hardware & Licenses', 'Switch Summary'], description: 'Enterprise Package, Port-on-Demand (POD), and SAN Analytics feature licenses.', category: 'core_identity', purposes: ['infra_inventory', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_vsans', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show vsan', apiPathSuffix: 'vsans.json|show vsan|false', targetFileName: 'vsans.json', feedsTabs: ['VSANs & Fabric Domains'], unlocksSheets: ['VSANs & Fabric Domains'], description: 'VSAN ID, VSAN name, state (active/suspended), operational state, and interoperability mode.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_vsan_membership', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show vsan membership', apiPathSuffix: 'vsan_membership.json|show vsan membership|false', targetFileName: 'vsan_membership.json', feedsTabs: ['VSANs & Fabric Domains'], unlocksSheets: ['VSANs & Fabric Domains'], description: 'Maps FC ports (fc1/1..fc1/48, port-channel1) to each VSAN.', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_fcdomain', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show fcdomain domain-list', apiPathSuffix: 'fcdomain.json|show fcdomain domain-list|false', targetFileName: 'fcdomain.json', feedsTabs: ['VSANs & Fabric Domains'], unlocksSheets: ['VSANs & Fabric Domains'], description: 'Fabric-wide Domain IDs per VSAN, Principal Switch WWN, and local switch WWN.', category: 'network_connectivity', purposes: ['infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_fc_brief', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show interface brief', apiPathSuffix: 'fc_interface_brief.json|show interface brief|false', targetFileName: 'fc_interface_brief.json', feedsTabs: ['FC Ports & Errors'], unlocksSheets: ['FC Ports & Errors'], description: 'Concise FC port table: interface, vsan, admin_mode, status (up/down/sfpAbsent), oper_mode (F/E/TE), and oper_speed.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_fc_interfaces', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show interface', apiPathSuffix: 'fc_interfaces.json|show interface|false', targetFileName: 'fc_interfaces.json', feedsTabs: ['FC Ports & Errors'], unlocksSheets: ['FC Ports & Errors'], description: 'Deep counters per FC port: CRC errors, loss of sync/signal, and BB-credit zero (tx_wait) slow-drain counters.', category: 'network_connectivity', purposes: ['infra_inventory', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_transceivers', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show interface transceiver details', apiPathSuffix: 'transceivers.json|show interface transceiver details|true', targetFileName: 'transceivers.json', feedsTabs: ['SFP Optical Health (DOM)'], unlocksSheets: ['SFP Optical Health (DOM)'], description: 'SFP+/SFP28/SFP56 vendor, part number, serial, wavelength (nm), Tx/Rx Power (dBm), and temperature.', category: 'operations_jobs', purposes: ['infra_inventory', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_flogi', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show flogi database', apiPathSuffix: 'flogi_database.json|show flogi database|false', targetFileName: 'flogi_database.json', feedsTabs: ['FLOGI & Name Server (FCNS)', 'Switch Summary'], unlocksSheets: ['FLOGI & Name Server (FCNS)', 'Switch Summary'], description: 'Directly logged-in HBA & Storage Array devices on this switch: interface, vsan_id, fcid, pwwn, and nwwn.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_fcns', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show fcns database', apiPathSuffix: 'fcns_database.json|show fcns database|false', targetFileName: 'fcns_database.json', feedsTabs: ['FLOGI & Name Server (FCNS)'], unlocksSheets: ['FLOGI & Name Server (FCNS)'], description: 'Fabric-wide Name Server entries: pwwn, nwwn, symbolic_name, and fc4_type (scsi-fcp / nvme).', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_zoneset', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show zoneset active', apiPathSuffix: 'zoneset_active.json|show zoneset active|false', targetFileName: 'zoneset_active.json', feedsTabs: ['Active Zoning & Aliases'], unlocksSheets: ['Active Zoning & Aliases'], description: 'Enforced active zoneset per VSAN, active zones, and member WWPNs/aliases (excludes inactive zonesets).', category: 'security_audit', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_device_alias', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show device-alias database', apiPathSuffix: 'device_alias.json|show device-alias database|true', targetFileName: 'device_alias.json', feedsTabs: ['Active Zoning & Aliases'], unlocksSheets: ['Active Zoning & Aliases'], description: 'Fabric-wide human-readable device-alias -> pwwn mappings (check fcalias if empty).', category: 'security_audit', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
  { id: 'mds_port_channels', method: 'cisco_nxapi', kind: 'data', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: 'show port-channel database', apiPathSuffix: 'port_channels.json|show port-channel database|true', targetFileName: 'port_channels.json', feedsTabs: ['Port-Channels & ISLs'], unlocksSheets: ['Port-Channels & ISLs'], description: 'ISL Port-Channel bundles, operational state, member FC ports, and trunking VSANs.', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['network-operator'], isExtended: false },
];

const MDS_SSH_COMMANDS: CollectionCommand[] = MDS_NXAPI_COMMANDS.map((cmd) => ({
  ...cmd,
  id: `mds_ssh_${cmd.id.replace('mds_', '')}`,
  method: 'ssh_cli',
  httpMethod: undefined,
  apiPathSuffix: undefined,
  targetFileName: `cli_${cmd.targetFileName}`,
}));

const MDS_WEBUI_COMMANDS: CollectionCommand[] = [
  {
    id: 'mds_webui_ndfc',
    method: 'web_ui',
    kind: 'data',
    minUseCase: 'infra',
    commandOrPath: 'Cisco NDFC / Device Manager (https://<NDFC_IP>:443) -> SAN Inventory / VSANs / Zonesets / FLOGI / SFP',
    targetFileName: 'web_ui_manual_export.csv',
    feedsTabs: [
      'Switch Summary',
      'VSANs & Fabric Domains',
      'FC Ports & Errors',
      'SFP Optical Health (DOM)',
      'FLOGI & Name Server (FCNS)',
      'Active Zoning & Aliases',
      'Port-Channels & ISLs',
      'Hardware & Licenses',
      'Vulnerabilities & EOL',
    ],
    unlocksSheets: ['Switch Summary', 'VSANs & Fabric Domains', 'FLOGI & Name Server (FCNS)', 'Active Zoning & Aliases'],
    description: 'Manual NDFC / DCNM SAN report export fallback.',
    category: 'core_identity',
    purposes: ['infra_inventory'],
    permissionTier: 'least_readonly',
    requiredPermissions: ['network-operator'],
    isExtended: false,
  },
];

const MDS_RAW_DATA: Record<string, unknown> = {
  'version.json': {
    host_name: 'MDS9148T-FAB-A',
    chassis_id: 'MDS 9148T 48-Port 32Gbps FC Switch Chassis',
    proc_board_id: 'JPG26410088',
    nxos_ver_str: '9.4(2a)',
    bios_ver_str: '3.12.0',
    memory: 8154220,
    mem_type: 'kB',
    kern_uptm_days: 210,
    kern_uptm_hrs: 6,
    kern_uptm_mins: 45,
    mgmt_ip: '192.0.2.170',
  },
  'inventory.json': { TABLE_inv: { ROW_inv: [{ name: 'Chassis', productid: 'DS-C9148T-K9', serialnum: 'JPG26410088' }] } },
  'modules.json': { TABLE_modinfo: { ROW_modinfo: [{ mod: 1, ports: 48, modtype: '32 Gbps FC Supervisor/Fabric Module', model: 'DS-C9148T-K9', status: 'active' }] } },
  'environment.json': { TABLE_psinfo: { ROW_psinfo: [{ psnum: 1, psmodel: 'DS-CAC-650W', ps_status: 'ok' }] } },
  'licenses.json': { TABLE_show_lic_usage: { ROW_show_lic_usage: [{ feature_name: 'ENTERPRISE_PKG', lic_status: 'In Use', count: 1 }] } },
  'vsans.json': { TABLE_vsan: { ROW_vsan: [{ vsan_id: 100, vsan_name: 'FABRIC_A_PROD', state: 'active', oper_state: 'up' }] } },
  'vsan_membership.json': { TABLE_vsan_membership: { ROW_vsan_membership: [{ vsan_id: 100, interfaces: 'fc1/1, fc1/2, port-channel1' }] } },
  'fcdomain.json': { TABLE_fcdomain_list: { ROW_fcdomain_list: [{ vsan_id: 100, domain_id: 11, switch_wwn: '20:64:00:de:fb:12:00:01' }] } },
  'fc_interface_brief.json': {
    TABLE_interface_brief_fc: {
      ROW_interface_brief_fc: [
        { interface: 'fc1/1', vsan: 100, admin_mode: 'auto', status: 'up', oper_mode: 'F', oper_speed: '32G', port_channel: '--' },
        { interface: 'fc1/48', vsan: 100, admin_mode: 'E', status: 'trunking', oper_mode: 'TE', oper_speed: '32G', port_channel: 'port-channel1' },
      ],
    },
  },
  'fc_interfaces.json': {
    TABLE_interface: {
      ROW_interface: [
        { interface: 'fc1/1', pwwn: '20:01:00:de:fb:12:00:01', crc_errors: 0, tx_wait: 0 },
        { interface: 'fc1/48', pwwn: '20:30:00:de:fb:12:00:01', crc_errors: 0, tx_wait: 12 },
      ],
    },
  },
  'transceivers.json': {
    TABLE_interface: {
      ROW_interface: [{ interface: 'fc1/1', partnum: 'DS-SFP-FC32G-SW', serialnum: 'FNS26100170', temperature: '34.5', tx_pwr: -1.85, rx_pwr: -2.12 }],
    },
  },
  'flogi_database.json': {
    TABLE_flogi_entry: {
      ROW_flogi_entry: [
        { iface_id: 'fc1/1', vsan_id: 100, fcid: '0x640001', pwwn: '21:00:00:24:ff:31:d0:01', nwwn: '20:00:00:24:ff:31:d0:01' },
        { iface_id: 'fc1/2', vsan_id: 100, fcid: '0x640002', pwwn: '52:4a:93:71:04:20:00:01', nwwn: '52:4a:93:71:04:20:00:00' },
      ],
    },
    total_flogi: 2,
  },
  'fcns_database.json': {
    TABLE_fcns_vsan: {
      ROW_fcns_vsan: [{ vsan_id: 100, fcid: '0x640001', pwwn: '21:00:00:24:ff:31:d0:01', fc4_type: 'scsi-fcp', symbolic_name: 'esxi-prd-01_vmhba0' }],
    },
  },
  'zoneset_active.json': {
    TABLE_zoneset: {
      ROW_zoneset: [{ vsan_id: 100, zoneset_name: 'ZS_FAB_A_PROD', TABLE_zone: { ROW_zone: [{ zone_name: 'Z_ESXI01_PURE_CT0', member_pwwn: '21:00:00:24:ff:31:d0:01' }] } }],
    },
  },
  'device_alias.json': {
    TABLE_device_alias: { ROW_device_alias: [{ dev_alias_name: 'ESXI01_VMHBA0', pwwn: '21:00:00:24:ff:31:d0:01' }] },
  },
  'port_channels.json': {
    TABLE_port_channel: { ROW_port_channel: [{ port_channel: 'port-channel1', status: 'up', member_ports: 'fc1/48', trunk_vsans: '100' }] },
  },
};

const MDS_SYNTHETIC_FILES: SyntheticFile[] = [
  ...MDS_NXAPI_COMMANDS.map((cmd, idx) => ({
    id: `mds-sf-${idx + 1}`,
    fileName: cmd.targetFileName,
    method: 'cisco_nxapi' as const,
    minUseCase: 'infra' as const,
    format: 'json' as const,
    sourceCommandOrPath: `${cmd.commandOrPath} (NX-API POST /ins)`,
    description: cmd.description,
    schemaHighlights: ['jsonrpc: "2.0"', 'result.body'],
    content: json({ jsonrpc: '2.0', id: idx + 1, result: { body: MDS_RAW_DATA[cmd.targetFileName] } }),
  })),
  {
    id: 'mds-sf-empty-alias',
    fileName: 'empty_device_alias.json',
    method: 'cisco_nxapi',
    minUseCase: 'infra',
    format: 'json',
    sourceCommandOrPath: 'show device-alias database (When Only fcalias Is Configured)',
    description: 'Expected JSON-RPC response (result: null) when fabric uses VSAN-scoped fcalias instead of device-alias.',
    schemaHighlights: ['result: null'],
    content: json({ jsonrpc: '2.0', id: 99, result: null }),
  },
  {
    id: 'mds-sf-colldate',
    fileName: 'collection-date.json',
    method: 'cisco_nxapi',
    minUseCase: 'infra',
    format: 'json',
    sourceCommandOrPath: 'Collector UTC Timestamp',
    description: 'UTC collection timestamp recorded inside zip bundle.',
    schemaHighlights: ['collection_date_utc'],
    content: json({ collection_date_utc: '2026-12-08T18:50:00Z' }),
  },
  ...MDS_NXAPI_COMMANDS.map((cmd, idx) => ({
    id: `mds-sf-cli-${idx + 1}`,
    fileName: `cli_${cmd.targetFileName}`,
    method: 'ssh_cli' as const,
    minUseCase: 'infra' as const,
    format: 'json' as const,
    sourceCommandOrPath: `${cmd.commandOrPath} | json`,
    description: `SSH CLI | json output for ${cmd.commandOrPath}.`,
    schemaHighlights: ['Native NX-OS | json body'],
    content: json(MDS_RAW_DATA[cmd.targetFileName]),
  })),
  {
    id: 'mds-sf-webui-csv',
    fileName: 'web_ui_manual_export.csv',
    method: 'web_ui',
    minUseCase: 'infra',
    format: 'csv',
    sourceCommandOrPath: 'Cisco NDFC / Device Manager CSV Export',
    description: 'Manual SAN Fabric inventory export from Cisco NDFC.',
    schemaHighlights: ['SwitchName', 'Model', 'NXOS', 'VSAN', 'ActiveZoneset'],
    content: 'SwitchName,Model,Serial,NXOS,VSAN,ActiveZoneset\nMDS9148T-FAB-A,MDS 9148T,JPG26410088,9.4(2a),100,ZS_FAB_A_PROD\n',
  },
];

const MDS_REPORT_TABS: ReportTabSpec[] = [
  { reportName: 'Switch Summary', description: 'MDS hostname, hardware model, serial number, NX-OS version, and active FLOGI login counts.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 1, keyColumn: 'Switch Hostname', previewRows: [{ 'Switch Hostname': 'MDS9148T-FAB-A', 'Chassis Model': 'MDS 9148T 48-Port 32Gbps FC Switch Chassis', 'MDS NX-OS Version': '9.4(2a)', 'Total Local FLOGI Logins': 2 }] },
  { reportName: 'VSANs & Fabric Domains', description: 'VSAN IDs, VSAN names, port memberships, and FC Domain IDs.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 2, keyColumn: 'VSAN ID', previewRows: [{ 'VSAN ID': 100, 'VSAN Name': 'FABRIC_A_PROD', 'Domain ID': 11 }] },
  { reportName: 'FC Ports & Errors', description: 'Fibre Channel port status (up/down/sfpAbsent), F/E/TE mode, speed, CRC errors, and tx_wait BB-Credit zero starvation.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 3, keyColumn: 'FC Interface', previewRows: [{ 'FC Interface': 'fc1/1', 'Operational Status': 'up', 'Operational Mode': 'F', 'Operational Speed': '32G', 'CRC Errors': 0 }] },
  { reportName: 'SFP Optical Health (DOM)', description: 'FC SFP+/SFP28/SFP56 transceiver PIDs and Tx/Rx optical light levels in dBm.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 4, keyColumn: 'SFP Part Number', previewRows: [{ 'SFP Part Number': 'DS-SFP-FC32G-SW', 'Tx Power (dBm)': -1.85, 'Rx Power (dBm)': -2.12 }] },
  { reportName: 'FLOGI & Name Server (FCNS)', description: 'Logged-in server HBA & storage array WWPNs, FCIDs, and scsi-fcp vs nvme FC4 types.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 5, keyColumn: 'Logged-In Port WWPN', previewRows: [{ 'Logged-In Port WWPN': '21:00:00:24:ff:31:d0:01', 'Fibre Channel ID (FCID)': '0x640001', 'FC4 Protocol Type': 'scsi-fcp' }] },
  { reportName: 'Active Zoning & Aliases', description: 'Enforced active zonesets, active zone names, and fabric-wide device-alias mappings.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 6, keyColumn: 'Active Zone Name', previewRows: [{ 'Active Zoneset Name': 'ZS_FAB_A_PROD', 'Active Zone Name': 'Z_ESXI01_PURE_CT0', 'Device-Alias Name': 'ESXI01_VMHBA0' }] },
  { reportName: 'Port-Channels & ISLs', description: 'Inter-Switch Link (ISL) Port-Channel bundles and trunking VSANs.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 7, keyColumn: 'Port-Channel ID', previewRows: [{ 'Port-Channel ID': 'port-channel1' }] },
  { reportName: 'Hardware & Licenses', description: 'Chassis FRUs, line card modules, PSU health, and Port-on-Demand / Enterprise license usage.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 8, keyColumn: 'License Feature', previewRows: [{ 'License Feature': 'ENTERPRISE_PKG' }] },
  { reportName: 'Vulnerabilities & EOL', description: 'External Master Lifecycle DB join on MDS chassis_id + nxos_ver_str (flagging 8.4/8.1/6.2 EOSL).', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 9, keyColumn: 'Switch Hardware EOSL', previewRows: [{ 'Switch Hardware EOSL': 'Active Support (MDS 9148T)', 'Critical / High CVE Count': 0 }] },
];

const MDS_REPORT_HEADERS: ReportHeaderRow[] = [
  // Switch Summary
  { id: 'mds-h-host', reportName: 'Switch Summary', mainColumnName: 'Identity', columnName: 'Switch Hostname', rawFieldPath: 'result.body.host_name', fileName: 'version.json', cliFieldPath: 'host_name', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'MDS switch hostname', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-model', reportName: 'Switch Summary', mainColumnName: 'Identity', columnName: 'Chassis Model', rawFieldPath: 'result.body.chassis_id', fileName: 'version.json', cliFieldPath: 'chassis_id', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'MDS hardware model (joins EOSL DB)', baselineLogic: '', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-sn', reportName: 'Switch Summary', mainColumnName: 'Identity', columnName: 'Chassis Serial Number', rawFieldPath: 'result.body.proc_board_id', fileName: 'version.json', cliFieldPath: 'proc_board_id', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Unique chassis serial & SmartNet key', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-nxos', reportName: 'Switch Summary', mainColumnName: 'Identity', columnName: 'MDS NX-OS Version', rawFieldPath: 'result.body.nxos_ver_str', fileName: 'version.json', cliFieldPath: 'nxos_ver_str', cliFileName: 'cli_version.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'MDS NX-OS version (fallback sys_ver_str on 8.x)', baselineLogic: '', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-flogi-cnt', reportName: 'Switch Summary', mainColumnName: 'Summary Counts', columnName: 'Total Local FLOGI Logins', rawFieldPath: 'result.body.total_flogi', fileName: 'flogi_database.json', cliFieldPath: 'total_flogi', cliFileName: 'cli_flogi_database.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Active HBA/array FLOGI logins on this switch', baselineLogic: '', clickable: 'FLOGI & Name Server (FCNS)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // VSANs & Fabric Domains
  { id: 'mds-h-vsan-id', reportName: 'VSANs & Fabric Domains', mainColumnName: 'VSAN Identity', columnName: 'VSAN ID', rawFieldPath: 'result.body.TABLE_vsan.ROW_vsan[].vsan_id', fileName: 'vsans.json', cliFieldPath: 'TABLE_vsan.ROW_vsan[].vsan_id', cliFileName: 'cli_vsans.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Virtual SAN ID (1-4093)', baselineLogic: '', clickable: 'FC Ports & Errors', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-vsan-name', reportName: 'VSANs & Fabric Domains', mainColumnName: 'VSAN Identity', columnName: 'VSAN Name', rawFieldPath: 'result.body.TABLE_vsan.ROW_vsan[].vsan_name', fileName: 'vsans.json', cliFieldPath: 'TABLE_vsan.ROW_vsan[].vsan_name', cliFileName: 'cli_vsans.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Configured VSAN label (FABRIC_A_PROD)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-dom-id', reportName: 'VSANs & Fabric Domains', mainColumnName: 'Fabric Domain', columnName: 'Domain ID', rawFieldPath: 'result.body.TABLE_fcdomain_list.ROW_fcdomain_list[].domain_id', fileName: 'fcdomain.json', cliFieldPath: 'TABLE_fcdomain_list.ROW_fcdomain_list[].domain_id', cliFileName: 'cli_fcdomain.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Assigned FC Domain ID per VSAN', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-vsan-mem', reportName: 'VSANs & Fabric Domains', mainColumnName: 'Membership', columnName: 'VSAN Port Members', rawFieldPath: 'result.body.TABLE_vsan_membership.ROW_vsan_membership[].interfaces', fileName: 'vsan_membership.json', cliFieldPath: 'TABLE_vsan_membership.ROW_vsan_membership[].interfaces', cliFileName: 'cli_vsan_membership.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'FC ports assigned to VSAN', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // FC Ports & Errors
  { id: 'mds-h-fc-int', reportName: 'FC Ports & Errors', mainColumnName: 'Port Identity', columnName: 'FC Interface', rawFieldPath: 'result.body.TABLE_interface_brief_fc.ROW_interface_brief_fc[].interface', fileName: 'fc_interface_brief.json', cliFieldPath: 'TABLE_interface_brief_fc.ROW_interface_brief_fc[].interface', cliFileName: 'cli_fc_interface_brief.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Physical FC port (fc1/1)', baselineLogic: '', clickable: 'SFP Optical Health (DOM)', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-fc-stat', reportName: 'FC Ports & Errors', mainColumnName: 'Port State', columnName: 'Operational Status', rawFieldPath: 'result.body.TABLE_interface_brief_fc.ROW_interface_brief_fc[].status', fileName: 'fc_interface_brief.json', cliFieldPath: 'TABLE_interface_brief_fc.ROW_interface_brief_fc[].status', cliFileName: 'cli_fc_interface_brief.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'up / down / sfpAbsent / trunking', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-fc-mode', reportName: 'FC Ports & Errors', mainColumnName: 'Port State', columnName: 'Operational Mode', rawFieldPath: 'result.body.TABLE_interface_brief_fc.ROW_interface_brief_fc[].oper_mode', fileName: 'fc_interface_brief.json', cliFieldPath: 'TABLE_interface_brief_fc.ROW_interface_brief_fc[].oper_mode', cliFileName: 'cli_fc_interface_brief.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'F (Host/Array) vs E/TE (ISL Trunk) vs NP', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-fc-spd', reportName: 'FC Ports & Errors', mainColumnName: 'Port State', columnName: 'Operational Speed', rawFieldPath: 'result.body.TABLE_interface_brief_fc.ROW_interface_brief_fc[].oper_speed', fileName: 'fc_interface_brief.json', cliFieldPath: 'TABLE_interface_brief_fc.ROW_interface_brief_fc[].oper_speed', cliFileName: 'cli_fc_interface_brief.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Negotiated FC link speed (16G/32G/64G)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-fc-crc', reportName: 'FC Ports & Errors', mainColumnName: 'Error Counters', columnName: 'CRC Errors', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].crc_errors', fileName: 'fc_interfaces.json', cliFieldPath: 'TABLE_interface.ROW_interface[].crc_errors', cliFileName: 'cli_fc_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Frame CRC error count (flag > 0 for dirty fiber/SFP)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-fc-bb', reportName: 'FC Ports & Errors', mainColumnName: 'Error Counters', columnName: 'BB-Credit Zero (TxWait)', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].tx_wait', fileName: 'fc_interfaces.json', cliFieldPath: 'TABLE_interface.ROW_interface[].tx_wait', cliFileName: 'cli_fc_interfaces.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'BB-Credit starvation tx_wait counter (SAN slow-drain indicator)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // SFP Optical Health (DOM)
  { id: 'mds-h-sfp-pid', reportName: 'SFP Optical Health (DOM)', mainColumnName: 'Media Identity', columnName: 'SFP Part Number', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].partnum', fileName: 'transceivers.json', cliFieldPath: 'TABLE_interface.ROW_interface[].partnum', cliFileName: 'cli_transceivers.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Cisco FC SFP+/SFP28/SFP56 PID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-sfp-tx', reportName: 'SFP Optical Health (DOM)', mainColumnName: 'Optical Health', columnName: 'Tx Power (dBm)', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].tx_pwr', fileName: 'transceivers.json', cliFieldPath: 'TABLE_interface.ROW_interface[].tx_pwr', cliFileName: 'cli_transceivers.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'dBm', logicsIfAny: 'Optical transmit light level in dBm (negative is normal)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-sfp-rx', reportName: 'SFP Optical Health (DOM)', mainColumnName: 'Optical Health', columnName: 'Rx Power (dBm)', rawFieldPath: 'result.body.TABLE_interface.ROW_interface[].rx_pwr', fileName: 'transceivers.json', cliFieldPath: 'TABLE_interface.ROW_interface[].rx_pwr', cliFileName: 'cli_transceivers.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'dBm', logicsIfAny: 'Optical receive light level in dBm', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // FLOGI & Name Server (FCNS)
  { id: 'mds-h-flogi-wwpn', reportName: 'FLOGI & Name Server (FCNS)', mainColumnName: 'Login Identity', columnName: 'Logged-In Port WWPN', rawFieldPath: 'result.body.TABLE_flogi_entry.ROW_flogi_entry[].pwwn', fileName: 'flogi_database.json', cliFieldPath: 'TABLE_flogi_entry.ROW_flogi_entry[].pwwn', cliFileName: 'cli_flogi_database.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Normalize lowercase colon-separated aa:bb:... before cross-device SAN join', baselineLogic: 'Normalize lowercase colon-separated WWPN', clickable: 'Active Zoning & Aliases', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-flogi-fcid', reportName: 'FLOGI & Name Server (FCNS)', mainColumnName: 'Login Identity', columnName: 'Fibre Channel ID (FCID)', rawFieldPath: 'result.body.TABLE_flogi_entry.ROW_flogi_entry[].fcid', fileName: 'flogi_database.json', cliFieldPath: 'TABLE_flogi_entry.ROW_flogi_entry[].fcid', cliFileName: 'cli_flogi_database.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: '24-bit FCID fabric address (0x640001)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-fcns-fc4', reportName: 'FLOGI & Name Server (FCNS)', mainColumnName: 'Name Server', columnName: 'FC4 Protocol Type', rawFieldPath: 'result.body.TABLE_fcns_vsan.ROW_fcns_vsan[].fc4_type', fileName: 'fcns_database.json', cliFieldPath: 'TABLE_fcns_vsan.ROW_fcns_vsan[].fc4_type', cliFileName: 'cli_fcns_database.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'scsi-fcp vs nvme (NVMe/FC)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // Active Zoning & Aliases
  { id: 'mds-h-zs-name', reportName: 'Active Zoning & Aliases', mainColumnName: 'Zoning', columnName: 'Active Zoneset Name', rawFieldPath: 'result.body.TABLE_zoneset.ROW_zoneset[].zoneset_name', fileName: 'zoneset_active.json', cliFieldPath: 'TABLE_zoneset.ROW_zoneset[].zoneset_name', cliFileName: 'cli_zoneset_active.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Strictly active zoneset enforced per VSAN (ignores stale inactive sets)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-zn-name', reportName: 'Active Zoning & Aliases', mainColumnName: 'Zoning', columnName: 'Active Zone Name', rawFieldPath: 'result.body.TABLE_zoneset.ROW_zoneset[].TABLE_zone.ROW_zone[].zone_name', fileName: 'zoneset_active.json', cliFieldPath: 'TABLE_zoneset.ROW_zoneset[].TABLE_zone.ROW_zone[].zone_name', cliFileName: 'cli_zoneset_active.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Active zone linking HBA initiator to storage target', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-da-name', reportName: 'Active Zoning & Aliases', mainColumnName: 'Alias', columnName: 'Device-Alias Name', rawFieldPath: 'result.body.TABLE_device_alias.ROW_device_alias[].dev_alias_name', fileName: 'device_alias.json', cliFieldPath: 'TABLE_device_alias.ROW_device_alias[].dev_alias_name', cliFileName: 'cli_device_alias.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Fabric-wide device-alias mapped to WWPN (fall back to fcalias if empty)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // Port-Channels & ISLs
  { id: 'mds-h-pc-id', reportName: 'Port-Channels & ISLs', mainColumnName: 'ISL Trunk', columnName: 'Port-Channel ID', rawFieldPath: 'result.body.TABLE_port_channel.ROW_port_channel[].port_channel', fileName: 'port_channels.json', cliFieldPath: 'TABLE_port_channel.ROW_port_channel[].port_channel', cliFileName: 'cli_port_channels.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'ISL Port-Channel bundle (port-channel1)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // Hardware & Licenses
  { id: 'mds-h-lic-feat', reportName: 'Hardware & Licenses', mainColumnName: 'Licensing', columnName: 'License Feature', rawFieldPath: 'result.body.TABLE_show_lic_usage.ROW_show_lic_usage[].feature_name', fileName: 'licenses.json', cliFieldPath: 'TABLE_show_lic_usage.ROW_show_lic_usage[].feature_name', cliFileName: 'cli_licenses.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'ENTERPRISE_PKG / PORT_ACTIVATION_PKG feature license', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'mds-h-inv-sn', reportName: 'Hardware & Licenses', mainColumnName: 'FRU Inventory', columnName: 'FRU Serial Number', rawFieldPath: 'result.body.TABLE_inv.ROW_inv[].serialnum', fileName: 'inventory.json', cliFieldPath: 'TABLE_inv.ROW_inv[].serialnum', cliFileName: 'cli_inventory.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Physical FRU serial number', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },
  { id: 'mds-h-mod-type', reportName: 'Hardware & Licenses', mainColumnName: 'Modules & Env', columnName: 'Line Card Module Model', rawFieldPath: 'result.body.TABLE_modinfo.ROW_modinfo[].model', fileName: 'modules.json', cliFieldPath: 'TABLE_modinfo.ROW_modinfo[].model', cliFileName: 'cli_modules.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Supervisor / Line Card model PID', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },
  { id: 'mds-h-psu-stat', reportName: 'Hardware & Licenses', mainColumnName: 'Modules & Env', columnName: 'PSU Health State', rawFieldPath: 'result.body.TABLE_psinfo.ROW_psinfo[].ps_status', fileName: 'environment.json', cliFieldPath: 'TABLE_psinfo.ROW_psinfo[].ps_status', cliFileName: 'cli_environment.json', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'Power Supply operational status', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // Vulnerabilities & EOL
  { id: 'mds-h-eol-hw', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Lifecycle (External DB)', columnName: 'Switch Hardware EOSL', rawFieldPath: 'External DB (joined on version.json result.body.chassis_id)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on cli_version.json chassis_id)', cliFileName: 'External Master DB', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Date', logicsIfAny: 'Cisco MDS Chassis/Line-Card EOSL date', baselineLogic: 'Joins Cisco MDS Hardware EOSL DB', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
  { id: 'mds-h-eol-cve', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Security (External DB)', columnName: 'Critical / High CVE Count', rawFieldPath: 'External DB (joined on version.json result.body.nxos_ver_str)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on cli_version.json nxos_ver_str)', cliFileName: 'External Master DB', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Unpatched Cisco PSIRT advisories for MDS NX-OS', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
];

export const ciscoMds9000Blueprint: DeviceBlueprint = {
  id: 'cisco-mds-9000',
  domainId: 'network_san',
  brand: 'Cisco Systems',
  wizardBrandLabel: 'Cisco Systems',
  deviceFamily: 'MDS 9000 Series (NX-OS SAN)',
  architectureSummary:
    'Enterprise 32G/64G Fibre Channel SAN directors and fabric switches running MDS NX-OS over vrf management (mgmt0), exposing NX-API JSON-RPC (:443/ins) and SSH CLI (| json) with read-only network-operator RBAC across VSANs, fcdomain, FLOGI/FCNS, active zonesets, device-aliases, DOM optics, and BB-credit slow-drain telemetry.',
  lastVerifiedDate: '2026-12-08',
  verificationBadge: 'Cisco MDS NX-OS Programmability & Lifecycle Verified (9.4 / 9.2 / 8.4)',
  honestLimitations: [
    'feature nxapi is DISABLED by default on fresh MDS switches — probe POST /ins with --test first and fall back to SSH CLI (| json) when disabled.',
    'NX-OS JSON-RPC returns ROW_* as a single JSON object {} when 1 item exists and an array [] when 2+ items exist — always normalize single objects to a 1-element list.',
    'Always query show zoneset active (not show zoneset) and join WWPNs against flogi_database / fcns_database to isolate Stale/Dead Zones.',
    'Normalize MDS lowercase colon-separated WWPNs (21:00:00:24:ff:31:d0:01) consistently before joining across hosts and arrays.',
  ],
  clientChecklistHeader: 'Cisco MDS 9000 SAN — Read-Only NX-API & SSH Prerequisites',
  clientSetupStepsMarkdown:
    'Cisco MDS 9000 SAN Switch — Read-Only Onboarding\n' +
    'Target: https://<MDS_MGMT_IP>/ins  (HTTPS TCP 443)  OR  SSH TCP 22\n' +
    'Role:   network-operator (Built-in read-only NX-OS RBAC role)\n',
  prerequisiteSummary: {
    targetLabel: 'Target Endpoint',
    targetValue: 'https://<MDS_MGMT_IP>/ins (or SSH 22)',
    targetSub: 'Out-of-band mgmt0 interface in vrf management.',
    roleValue: 'network-operator',
    neverRolesLabel: 'Never network-admin',
    roleSub: 'Built-in network-operator executes show commands only with zero zoning or fabric write rights.',
    portSummaryByMethod: {
      cisco_nxapi: { title: 'HTTPS TCP 443 (/ins)', sub: 'Requires feature nxapi + nxapi https port 443.' },
      ssh_cli: { title: 'SSH TCP 22', sub: 'Universal fallback using terminal length 0 and | json.' },
      web_ui: { title: 'HTTPS TCP 443 (NDFC)', sub: 'Manual Cisco NDFC / DCNM export.' },
    },
    authSummaryByMethod: {
      cisco_nxapi: { title: 'HTTP Basic Auth (network-operator)', sub: 'Stateless JSON-RPC 2.0 POST /ins requests.' },
      ssh_cli: { title: 'SSH Key / Password (network-operator)', sub: 'Non-interactive show * | json queries.' },
      web_ui: { title: 'NDFC Browser Login', sub: 'Manual CSV/table export.' },
    },
  },
  permissionCatalog: [
    {
      tier: 'least_readonly',
      roleOrScope: 'network-operator',
      summary:
        'Built-in MDS NX-OS read-only RBAC role authorized to run all 16 show commands across VSANs, zoneset active, FLOGI/FCNS, transceivers, BB-credits, and hardware licenses without modify privileges.',
      setupSteps: [
        'SSH into MDS switch as network-admin.',
        'Run: configure terminal -> username collector_ro password <StrongPass> role network-operator.',
        'Enable NX-API over HTTPS: feature nxapi -> nxapi https port 443 -> no nxapi http -> copy running-config startup-config.',
      ],
    },
  ],
  methodRequirements: {
    cisco_nxapi: {
      portTitle: 'HTTPS TCP 443 (/ins)',
      portSub: 'Collector Jump Host -> MDS mgmt0 on HTTPS TCP 443.',
      authTitle: 'HTTP Basic Auth (network-operator)',
      authSub: 'JSON-RPC 2.0 POST /ins (stateless); falls back cleanly to SSH if feature nxapi is off.',
      setupSummary: 'Create collector_ro with role network-operator and enable feature nxapi HTTPS on port 443.',
      setupOptions: [
        {
          id: 'mds_nxapi_cfg',
          tabLabel: 'MDS CLI: Enable Read-Only NX-API (~2 mins)',
          kind: 'cli',
          steps: ['Create network-operator user and enable NX-API HTTPS only.'],
          codeBlock: 'configure terminal\nusername collector_ro password <StrongPass> role network-operator\nfeature nxapi\nnxapi https port 443\nno nxapi http\nend\ncopy running-config startup-config',
        },
      ],
      verifyTabLabel: '1-Minute NX-API Verification (/ins)',
      verifyProbes: [
        { label: 'Query show version via JSON-RPC POST /ins', command: 'curl -sk -u collector_ro:<PASS> -X POST "https://192.0.2.170/ins" -H "Content-Type: application/json-rpc" -d \'[{"jsonrpc":"2.0","method":"cli","params":{"cmd":"show version","version":1},"id":1}]\'' },
      ],
    },
    ssh_cli: {
      portTitle: 'SSH TCP 22 (mgmt0)',
      portSub: 'Universal fallback when feature nxapi is disabled or on legacy NX-OS 8.x/6.x.',
      authTitle: 'SSH (network-operator)',
      authSub: 'Always sends terminal length 0 to prevent --More-- hangs.',
      setupSummary: 'Verify network-operator SSH login and show version | json.',
      setupOptions: [
        { id: 'mds_ssh_cfg', tabLabel: 'SSH CLI Verification', kind: 'cli', steps: ['Verify terminal length 0 and show version | json.'], codeBlock: 'ssh collector_ro@192.0.2.170 "terminal length 0 ; show version | json"' },
      ],
      verifyTabLabel: '1-Minute SSH Probe',
      verifyProbes: [{ label: 'Test show version | json', command: 'ssh collector_ro@192.0.2.170 "show version | json"' }],
    },
    web_ui: {
      portTitle: 'HTTPS TCP 443 (NDFC)',
      portSub: 'Manual Cisco NDFC / DCNM SAN browser UI.',
      authTitle: 'NDFC Browser Login (Read-Only)',
      authSub: 'Manual CSV/table export only.',
      setupSummary: 'Log into Cisco NDFC and export SAN inventory, VSANs, Active Zonesets, and FLOGI tables.',
      setupOptions: [{ id: 'mds_ndfc_steps', tabLabel: 'NDFC Manual Checklist', kind: 'gui', steps: ['Export Switch Inventory, VSANs, Active Zonesets, and FLOGI from NDFC.'] }],
      verifyTabLabel: '1-Minute NDFC Port Check',
      verifyProbes: [{ label: 'Confirm NDFC HTTPS 443', command: 'curl -skI https://192.0.2.170/' }],
    },
  },
  authFlowBannerByMethod: {
    cisco_nxapi: 'Auth Flow (:443/ins): HTTP Basic (network-operator) -> JSON-RPC 2.0 cli POST /ins',
    ssh_cli: 'Auth Flow (TCP 22): SSH network-operator -> terminal length 0 -> show * | json',
    web_ui: 'Auth Flow (:443): NDFC / DCNM Web UI Manual Export',
  },
  hardwareTiers: [
    { id: 'mds-9700-dir', name: 'MDS 9700 Series Multilayer Directors (9706 / 9710 / 9718)', shortName: 'MDS 9700 Director', tagline: 'Modular Core 32G/64G Fibre Channel SAN Directors with Dual Supervisors', mediaType: 'Modular Fabric Modules + 48-Port 32G/64G FC Line Cards', targetWorkload: 'Enterprise multi-fabric SAN cores, mainframe FICON, and NVMe/FC', models: ['MDS 9706', 'MDS 9710', 'MDS 9718'], rawCapacityRange: 'Up to 768 FC Ports / Chassis', effectiveCapacityRange: 'Multi-Fabric VSAN & ISL Trunks', protocols: ['64G/32G Fibre Channel', 'NVMe/FC', 'FICON'], typicalLatency: '< 1 µs Cut-Through ASIC', controllerArchitecture: 'Dual Supervisors + Crossbar Fabric Modules + MDS NX-OS', supportStatus: 'Current Flagship SAN Core' },
    { id: 'mds-9100-9300', name: 'MDS 9100 / 9300 Series Fabric Switches (64G V / 32G T)', shortName: 'MDS 9100/9300', tagline: 'Fixed-Port Top-of-Rack / Edge 32G & 64G FC Fabric Switches', mediaType: '24/48/96-Port SFP28 (32G) & SFP56 (64G) FC Ports', targetWorkload: 'Server rack SAN access and dual-fabric A/B edge switches', models: ['MDS 9148V', 'MDS 9124V', 'MDS 9396V', 'MDS 9148T', 'MDS 9132T', 'MDS 9396T'], rawCapacityRange: '24–96 FC Ports', effectiveCapacityRange: 'Edge F-Ports + E/TE ISL Uplinks', protocols: ['64G/32G Fibre Channel', 'NVMe/FC', 'NP/NPIV'], typicalLatency: '< 1 µs Switching', controllerArchitecture: 'Single-U/2U Fixed MDS Chassis + NX-OS', supportStatus: 'Current Enterprise Edge' },
    { id: 'mds-9200-ext', name: 'MDS 9200 Series Multiservice Switches (9220i / 9250i)', shortName: 'MDS 9200 Extension', tagline: 'FCIP / FCoE / WAN SAN Extension Switches', mediaType: 'FC + 10G/25G/40G IP FCIP Extension Ports', targetWorkload: 'Cross-datacenter synchronous/asynchronous SAN extension', models: ['MDS 9220i', 'MDS 9250i'], rawCapacityRange: 'FC + FCIP WAN Tunnels', effectiveCapacityRange: 'IPsec-Encrypted SAN Extension', protocols: ['FCIP', '32G FC', 'FCoE'], typicalLatency: 'WAN-Buffered FCIP Write Acceleration', controllerArchitecture: 'Multiservice FC/IP Supervisor', supportStatus: 'Current SAN Extension' },
  ],
  versions: [
    { id: 'mds-9.4', label: 'MDS NX-OS 9.4(x) (Canonical Base)', shortLabel: 'NX-OS 9.4', supportStatus: 'Current Recommended (Canonical Base)', restApiVersion: 'NX-API JSON-RPC (:443/ins)', methodSupport: { cisco_nxapi: { status: 'preferred', badge: 'Preferred (NX-API)' }, ssh_cli: { status: 'supported', badge: 'SSH | json' }, web_ui: { status: 'fallback', badge: 'NDFC Runbook' } }, deltaAlert: { severity: 'info', title: 'MDS NX-OS 9.4 Canonical Base', summary: 'Full NX-API JSON-RPC parity, Smart Licensing, and 64G/NVMe-FC telemetry.', bullets: ['Enable feature nxapi HTTPS :443 or use SSH | json fallback.'] } },
    { id: 'mds-9.2-9.3', label: 'MDS NX-OS 9.2(x) / 9.3(x)', shortLabel: 'NX-OS 9.2/9.3', supportStatus: 'Active Enterprise', restApiVersion: 'NX-API JSON-RPC (:443/ins)', methodSupport: { cisco_nxapi: { status: 'preferred', badge: 'Preferred (NX-API)' }, ssh_cli: { status: 'supported', badge: 'SSH | json' }, web_ui: { status: 'fallback', badge: 'NDFC Runbook' } }, deltaAlert: { severity: 'info', title: 'MDS NX-OS 9.2 / 9.3 Active Parity', summary: 'Identical flogi, fcns, zoneset, and vsan JSON schemas to 9.4(x).', bullets: ['Remember to normalize single-object ROW_* responses to arrays.'] } },
    { id: 'mds-8.4', label: 'MDS NX-OS 8.4(x)', shortLabel: 'NX-OS 8.4', supportStatus: 'Legacy / Extended Maintenance', restApiVersion: 'NX-API JSON-RPC / sys_ver_str', methodSupport: { cisco_nxapi: { status: 'preferred', badge: 'NX-API (8.x)' }, ssh_cli: { status: 'supported', badge: 'SSH | json' }, web_ui: { status: 'fallback', badge: 'NDFC Runbook' } }, deltaAlert: { severity: 'warning', title: 'Legacy Track — MDS NX-OS 8.4(x)', summary: 'Older 8.4 builds may return sys_ver_str instead of nxos_ver_str and have approaching EOSL milestones.', bullets: ['Verify exact 8.4(2x) EOSL cutoff against Cisco Lifecycle Matrix.'] } },
    { id: 'mds-8.1-eosl', label: 'MDS NX-OS 8.1 / 6.2 & Older (EOSL)', shortLabel: 'NX-OS <=8.1 EOSL', supportStatus: 'End of Service Life (EOSL)', restApiVersion: 'SSH CLI Fallback Recommended', methodSupport: { cisco_nxapi: { status: 'fallback', badge: 'Limited / Legacy' }, ssh_cli: { status: 'preferred', badge: 'Recommended SSH CLI' }, web_ui: { status: 'fallback', badge: 'DCNM Runbook' } }, deltaAlert: { severity: 'critical', title: 'Red EOSL Alert — MDS NX-OS 8.1 / 6.2 & Older', summary: 'EOSL firmware/hardware (e.g., MDS 9500/9148). NX-API unavailable or incomplete — auto-route to SSH CLI fallback and plan hardware refresh.', recommendedMethod: 'ssh_cli', bullets: ['Use collect_mds_ssh.sh with terminal length 0.'] } },
  ],
  collectionMethods: [
    { id: 'cisco_nxapi', label: 'NX-API CLI (JSON-RPC over HTTPS 443)', shortLabel: 'NX-API /ins', priorityRank: 1, transport: 'HTTPS TCP 443', outputFormat: 'JSON-RPC 2.0', automationReadiness: 'High (Python 3 Stdlib — POST /ins)', attributeCoverage: 'Full 16-command SAN switch coverage (VSANs, FLOGI/FCNS, Active Zones, Aliases, DOM Optics, BB-Credits)', limitations: 'feature nxapi is disabled by default out-of-the-box; probe --test first.', bestWhenHint: 'Preferred when feature nxapi is enabled on MDS NX-OS.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Python 3 stdlib ONLY (POST /ins JSON-RPC, --test, collection_manifest.json).', supportedLanguages: ['python'], scriptPreset: 'cisco_mds_nxapi_py' } },
    { id: 'ssh_cli', label: 'SSH CLI Fallback (TCP 22 — Native | json & Text)', shortLabel: 'SSH CLI (| json)', priorityRank: 2, transport: 'SSH TCP 22', outputFormat: 'Structured | json / Text', automationReadiness: 'High (Bash SSH Loop)', attributeCoverage: 'Universal coverage across all MDS 9000 models and legacy 8.x/6.x switches', limitations: 'Must prepend terminal length 0 to prevent --More-- hangs.', bestWhenHint: 'Universal default when feature nxapi is disabled or on EOSL 8.x/6.x switches.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Bash ONLY (terminal length 0 + | json with text fallback).', supportedLanguages: ['bash'], scriptPreset: 'cisco_mds_ssh' } },
    { id: 'web_ui', label: 'Cisco NDFC / Device Manager (Manual Runbook)', shortLabel: 'NDFC Web UI', priorityRank: 3, transport: 'HTTPS TCP 443', outputFormat: 'Manual CSV Export', automationReadiness: 'Manual Verification Only', attributeCoverage: 'SAN Switch Inventory, VSANs, Zonesets & FLOGI', limitations: 'Zero scripts; manual fallback only.', scriptConfig: { mode: 'manual-runbook', preferredLanguageNote: 'Manual NDFC Web UI runbook (zero scripts).', runbookSteps: ['Log into NDFC/DCNM and export SAN Switch Inventory, VSANs, Active Zonesets, and FLOGI tables.'] } },
  ],
  officialGuides: [
    { title: 'Cisco MDS 9000 NX-OS Programmability Guide (NX-API)', url: 'https://www.cisco.com/c/en/us/td/docs/dcn/mds9000/sw/9x/programmability/', docVersionScope: 'MDS NX-OS 9.x / 8.x', verificationBadge: 'Official Vendor Reference', lastVerifiedDate: '2026-12-08', description: 'Official POST /ins JSON-RPC format, network-operator RBAC, and MDS CLI JSON schema reference.' },
  ],
  networkRequirements: [
    { protocol: 'HTTPS (NX-API JSON-RPC)', port: 'TCP 443', direction: 'Collector Jump Host -> MDS mgmt0', methods: ['cisco_nxapi', 'web_ui'], purpose: 'NX-API /ins & NDFC', notes: 'Requires feature nxapi on switch.' },
    { protocol: 'SSH (Native | json CLI)', port: 'TCP 22', direction: 'Collector Jump Host -> MDS mgmt0', methods: ['ssh_cli'], purpose: 'Universal CLI Fallback', notes: 'Works out-of-the-box without feature nxapi.' },
  ],
  authMethods: [
    { id: 'auth-mds-nxapi', method: 'cisco_nxapi', title: 'HTTP Basic Auth (network-operator — :443/ins)', roleRequired: 'network-operator', neverRequestRoles: ['network-admin'], endpointOrCommand: 'POST https://<MDS_IP>/ins', sessionHeaderOrMechanism: 'Authorization: Basic + Content-Type: application/json-rpc', readOnlyGuarantee: 'Built-in network-operator RBAC permits show queries only.', steps: ['username collector_ro password <PASS> role network-operator'] },
  ],
  commands: [...MDS_NXAPI_COMMANDS, ...MDS_SSH_COMMANDS, ...MDS_WEBUI_COMMANDS],
  syntheticFiles: MDS_SYNTHETIC_FILES,
  reportTabs: MDS_REPORT_TABS,
  reportHeaders: MDS_REPORT_HEADERS,
  traps: [
    { id: 'mds-trap-1', number: 1, title: 'feature nxapi Is Disabled by Default on MDS NX-OS', severity: 'critical', detail: 'Fresh MDS switches reject POST /ins until feature nxapi is enabled. Always run --test first and route to SSH CLI (| json) if disabled.', affectedFiles: ['version.json'], affectedTabs: ['Switch Summary'] },
    { id: 'mds-trap-2', number: 2, title: 'Single-Item Object {} vs Array [] Normalization in NX-OS JSON', severity: 'critical', detail: 'NX-OS JSON-RPC returns ROW_* as a dict {} when 1 item exists and as a list [] when 2+ items exist. Normalize single objects into a 1-element array during parsing.', affectedFiles: ['vsans.json', 'transceivers.json'], affectedTabs: ['VSANs & Fabric Domains', 'SFP Optical Health (DOM)'] },
    { id: 'mds-trap-3', number: 3, title: 'Active Zoneset (show zoneset active) vs Full Inactive Zonesets', severity: 'warning', detail: 'show zoneset dumps inactive/stale zonesets that are not enforced. Strictly use show zoneset active and cross-join WWPNs against FLOGI/FCNS to detect Stale/Dead Zones.', affectedFiles: ['zoneset_active.json', 'flogi_database.json'], affectedTabs: ['Active Zoning & Aliases', 'FLOGI & Name Server (FCNS)'] },
    { id: 'mds-trap-4', number: 4, title: 'device-alias (Fabric-Wide) vs fcalias (VSAN-Scoped)', severity: 'info', detail: 'Fabrics using VSAN-scoped fcalias return null for show device-alias database (empty_device_alias.json); collect show fcalias if empty.', affectedFiles: ['device_alias.json', 'empty_device_alias.json'], affectedTabs: ['Active Zoning & Aliases'] },
    { id: 'mds-trap-5', number: 5, title: 'WWPN Case & Colon Normalization Across Vendors', severity: 'warning', detail: 'MDS uses lowercase colon-separated WWPNs (21:00:00:24:ff:31:d0:01) while ESXi/Windows/arrays may omit colons or use uppercase. Always normalize.', affectedFiles: ['flogi_database.json'], affectedTabs: ['FLOGI & Name Server (FCNS)'] },
    { id: 'mds-trap-6', number: 6, title: 'SSH CLI Hangs at --More-- Without terminal length 0', severity: 'warning', detail: 'Large show zoneset active or show interface outputs hang SSH unless terminal length 0 precedes every command.', affectedFiles: ['cli_fc_interfaces.json'], affectedTabs: ['FC Ports & Errors'] },
  ],
  objectModelNodes: [
    { id: 'mds-sw', reportName: 'Switch Summary', label: 'MDS Switch (proc_board_id)', sourceFile: 'version.json', isHub: true, primaryKey: 'proc_board_id', minUseCase: 'infra', defaultX: 460, defaultY: 60 },
    { id: 'mds-hw', reportName: 'Hardware & Licenses', label: 'Hardware FRUs & Licenses', sourceFile: 'inventory.json', primaryKey: 'serialnum', minUseCase: 'infra', defaultX: 160, defaultY: 180 },
    { id: 'mds-vsan', reportName: 'VSANs & Fabric Domains', label: 'VSANs & FC Domains', sourceFile: 'vsans.json', primaryKey: 'vsan_id', minUseCase: 'infra', defaultX: 460, defaultY: 200 },
    { id: 'mds-port', reportName: 'FC Ports & Errors', label: 'FC Ports & BB-Credits', sourceFile: 'fc_interface_brief.json', isBridge: true, primaryKey: 'interface', minUseCase: 'infra', defaultX: 460, defaultY: 360 },
    { id: 'mds-sfp', reportName: 'SFP Optical Health (DOM)', label: 'SFP DOM Optics (dBm)', sourceFile: 'transceivers.json', primaryKey: 'interface', minUseCase: 'infra', defaultX: 160, defaultY: 360 },
    { id: 'mds-flogi', reportName: 'FLOGI & Name Server (FCNS)', label: 'FLOGI & FCNS WWPNs', sourceFile: 'flogi_database.json', primaryKey: 'pwwn', minUseCase: 'infra', defaultX: 780, defaultY: 360 },
    { id: 'mds-zone', reportName: 'Active Zoning & Aliases', label: 'Active Zoneset & Aliases', sourceFile: 'zoneset_active.json', primaryKey: 'zone_name', minUseCase: 'infra', defaultX: 780, defaultY: 200 },
    { id: 'mds-eol', reportName: 'Vulnerabilities & EOL', label: 'Cisco MDS EOSL & PSIRT', sourceFile: 'External Master DB', isExternal: true, primaryKey: 'chassis_id + nxos_ver', minUseCase: 'infra', defaultX: 840, defaultY: 60 },
  ],
  objectModelEdges: [
    { id: 'mds-e1', source: 'mds-sw', target: 'mds-hw', joinKey: 'proc_board_id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'mds-e2', source: 'mds-sw', target: 'mds-vsan', joinKey: 'host_name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'mds-e3', source: 'mds-vsan', target: 'mds-port', joinKey: 'vsan_id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'mds-e4', source: 'mds-vsan', target: 'mds-zone', joinKey: 'vsan_id', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'mds-e5', source: 'mds-port', target: 'mds-sfp', joinKey: 'interface', cardinality: '1:1', minUseCase: 'infra' },
    { id: 'mds-e6', source: 'mds-port', target: 'mds-flogi', joinKey: 'interface', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'mds-e7', source: 'mds-zone', target: 'mds-flogi', joinKey: 'pwwn', cardinality: 'M:N', style: 'dashed', minUseCase: 'infra' },
    { id: 'mds-e8', source: 'mds-sw', target: 'mds-eol', joinKey: 'chassis_id + nxos_ver_str', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default ciscoMds9000Blueprint;
