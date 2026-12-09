import type {
  CollectionCommand,
  DeviceBlueprint,
  ReportHeaderRow,
  ReportTabSpec,
  SyntheticFile,
} from '../../types/blueprint';

const json = (obj: unknown): string => JSON.stringify(obj, null, 2);

const CAT_RESTCONF_COMMANDS: CollectionCommand[] = [
  { id: 'cat9k_hostname', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-native:native/hostname', apiPathSuffix: 'hostname_native.json|/restconf/data/Cisco-IOS-XE-native:native/hostname|false', targetFileName: 'hostname_native.json', feedsTabs: ['Switch Summary'], unlocksSheets: ['Switch Summary'], description: 'Switch hostname from native IOS-XE YANG configuration tree.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_hw', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-device-hardware-oper:device-hardware-data/device-hardware', apiPathSuffix: 'device_hardware.json|/restconf/data/Cisco-IOS-XE-device-hardware-oper:device-hardware-data/device-hardware|false', targetFileName: 'device_hardware.json', feedsTabs: ['Switch Summary', 'Hardware & Stack', 'Vulnerabilities & EOL'], unlocksSheets: ['Switch Summary', 'Hardware & Stack', 'Vulnerabilities & EOL'], description: 'Software version, boot timestamp, and full hardware FRU inventory (chassis, supervisors, PSUs, SFP PIDs/serials).', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_stack', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-stack-mgr-oper:stack-oper-data', apiPathSuffix: 'stack_members.json|/restconf/data/Cisco-IOS-XE-stack-mgr-oper:stack-oper-data|true', targetFileName: 'stack_members.json', feedsTabs: ['Hardware & Stack', 'Switch Summary'], unlocksSheets: ['Hardware & Stack', 'Switch Summary'], description: 'StackWise / StackWise Virtual member numbers, Active/Standby/Member roles, priorities, MACs, and per-member serials.', category: 'capacity_storage', purposes: ['least_core', 'infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_env', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-environment-oper:environment-sensors', apiPathSuffix: 'environment_sensors.json|/restconf/data/Cisco-IOS-XE-environment-oper:environment-sensors|false', targetFileName: 'environment_sensors.json', feedsTabs: ['Hardware & Stack'], unlocksSheets: ['Hardware & Stack'], description: 'PSU thermal/voltage sensors, fan states, and inlet/hotspot temperatures in Celsius.', category: 'operations_jobs', purposes: ['infra_inventory', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_mem', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-memory-oper:memory-statistics', apiPathSuffix: 'memory_stats.json|/restconf/data/Cisco-IOS-XE-memory-oper:memory-statistics|true', targetFileName: 'memory_stats.json', feedsTabs: ['Hardware & Stack'], unlocksSheets: ['Hardware & Stack'], description: 'Processor and I/O memory total/used/free statistics.', category: 'operations_jobs', purposes: ['health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: true },
  { id: 'cat9k_ifaces', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-interfaces-oper:interfaces', apiPathSuffix: 'interfaces_oper.json|/restconf/data/Cisco-IOS-XE-interfaces-oper:interfaces|false', targetFileName: 'interfaces_oper.json', feedsTabs: ['Interfaces, Errors & PoE'], unlocksSheets: ['Interfaces, Errors & PoE'], description: 'Operational Ethernet/SVI/Port-channel state, speed (decimal bps), MAC, CRC/input errors, and tx/rx kbps.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'health_sla', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_sfp', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-transceiver-oper:transceiver-oper-data', apiPathSuffix: 'transceivers.json|/restconf/data/Cisco-IOS-XE-transceiver-oper:transceiver-oper-data|true', targetFileName: 'transceivers.json', feedsTabs: ['Interfaces, Errors & PoE'], unlocksSheets: ['Interfaces, Errors & PoE'], description: 'SFP/SFP+/SFP28/QSFP28 vendor PIDs, serial numbers, temperature, and DOM Tx/Rx optical power (dBm).', category: 'operations_jobs', purposes: ['infra_inventory', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_poe', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-poe-oper:poe-oper-data', apiPathSuffix: 'poe_oper.json|/restconf/data/Cisco-IOS-XE-poe-oper:poe-oper-data|true', targetFileName: 'poe_oper.json', feedsTabs: ['Interfaces, Errors & PoE', 'Hardware & Stack'], unlocksSheets: ['Interfaces, Errors & PoE', 'Hardware & Stack'], description: 'Per-port IEEE 802.3af/at/bt PoE draw (Watts), PD class, and per-switch chassis PoE power budget.', category: 'capacity_storage', purposes: ['infra_inventory', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_vlans', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-vlan-oper:vlans', apiPathSuffix: 'vlans_oper.json|/restconf/data/Cisco-IOS-XE-vlan-oper:vlans|false', targetFileName: 'vlans_oper.json', feedsTabs: ['VLANs & L2 Topology'], unlocksSheets: ['VLANs & L2 Topology'], description: 'Active L2 VLAN IDs, names, status, and member Ethernet/Port-channel interfaces.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_etherchannels', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-interfaces-oper:interfaces?content=nonconfig', apiPathSuffix: 'etherchannels.json|/restconf/data/Cisco-IOS-XE-interfaces-oper:interfaces|false', targetFileName: 'etherchannels.json', feedsTabs: ['VLANs & L2 Topology'], unlocksSheets: ['VLANs & L2 Topology'], description: 'EtherChannel (Port-channel / LACP) operational bundles filtered from interfaces-oper (iana-iftype-ieee8023adLag).', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_cdp', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-cdp-oper:cdp-neighbor-details', apiPathSuffix: 'cdp_neighbors.json|/restconf/data/Cisco-IOS-XE-cdp-oper:cdp-neighbor-details|false', targetFileName: 'cdp_neighbors.json', feedsTabs: ['Neighbors (CDP / LLDP)'], unlocksSheets: ['Neighbors (CDP / LLDP)'], description: 'Cisco Discovery Protocol neighbors (IP phones, APs, core/distribution uplinks, platform, mgmt IP).', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_lldp', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-lldp-oper:lldp-entries', apiPathSuffix: 'lldp_neighbors.json|/restconf/data/Cisco-IOS-XE-lldp-oper:lldp-entries|true', targetFileName: 'lldp_neighbors.json', feedsTabs: ['Neighbors (CDP / LLDP)'], unlocksSheets: ['Neighbors (CDP / LLDP)'], description: 'IEEE 802.1AB LLDP neighbor entries for multi-vendor AP, switch, and endpoint discovery.', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_vrf', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-native:native/vrf', apiPathSuffix: 'vrf_native.json|/restconf/data/Cisco-IOS-XE-native:native/vrf|true', targetFileName: 'vrf_native.json', feedsTabs: ['L3 Routing & VRFs'], unlocksSheets: ['L3 Routing & VRFs'], description: 'Configured VRF instances (Mgmt-vrf, campus/SDA tenant VRFs) and Route Distinguishers.', category: 'network_connectivity', purposes: ['infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: false },
  { id: 'cat9k_license', method: 'cisco_restconf', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/restconf/data/Cisco-IOS-XE-smart-license-oper:smart-license-oper-data', apiPathSuffix: 'smart_license.json|/restconf/data/Cisco-IOS-XE-smart-license-oper:smart-license-oper-data|true', targetFileName: 'smart_license.json', feedsTabs: ['Switch Summary'], unlocksSheets: ['Switch Summary'], description: 'Smart Licensing Using Policy (SLP) registration/compliance status and DNA Advantage/Essentials entitlement.', category: 'core_identity', purposes: ['capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['NACM Read-Only (or Privilege 15 RESTCONF)'], isExtended: true },
];

const CAT_SSH_COMMANDS: CollectionCommand[] = [
  { id: 'cat9k_ssh_ver', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show version', targetFileName: 'cli_version.txt', feedsTabs: ['Switch Summary', 'Vulnerabilities & EOL'], unlocksSheets: ['Switch Summary'], description: 'IOS-XE version, chassis PIDs, StackWise switch serials, and uptime.', category: 'core_identity', purposes: ['least_core', 'infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_inv', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show inventory', targetFileName: 'cli_inventory.txt', feedsTabs: ['Hardware & Stack'], unlocksSheets: ['Hardware & Stack'], description: 'Chassis, StackWise modules, PSUs, and SFP optic PIDs & serials.', category: 'capacity_storage', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_sw', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show switch detail', targetFileName: 'cli_switch_detail.txt', feedsTabs: ['Hardware & Stack'], unlocksSheets: ['Hardware & Stack'], description: 'StackWise member numbers, roles, StackPort status, and MAC addresses.', category: 'capacity_storage', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_env', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show environment all', targetFileName: 'cli_env_all.txt', feedsTabs: ['Hardware & Stack'], unlocksSheets: ['Hardware & Stack'], description: 'PSUs, fans, and temperature sensor states.', category: 'operations_jobs', purposes: ['health_sla'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_mem', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show memory statistics', targetFileName: 'cli_memory_stats.txt', feedsTabs: ['Hardware & Stack'], unlocksSheets: ['Hardware & Stack'], description: 'Processor and I/O memory pools.', category: 'operations_jobs', purposes: ['health_sla'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: true },
  { id: 'cat9k_ssh_int', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show interfaces', targetFileName: 'cli_interfaces.txt', feedsTabs: ['Interfaces, Errors & PoE'], unlocksSheets: ['Interfaces, Errors & PoE'], description: 'Detailed interface counters, CRC errors, and bit rates.', category: 'network_connectivity', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_stat', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show interfaces status', targetFileName: 'cli_interfaces_status.txt', feedsTabs: ['Interfaces, Errors & PoE'], unlocksSheets: ['Interfaces, Errors & PoE'], description: 'Port name, link status, VLAN/trunk, duplex, speed, and transceiver type.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_sfp', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show interfaces transceiver detail', targetFileName: 'cli_transceivers.txt', feedsTabs: ['Interfaces, Errors & PoE'], unlocksSheets: ['Interfaces, Errors & PoE'], description: 'Optical DOM Tx/Rx power and temperature.', category: 'operations_jobs', purposes: ['health_sla'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_poe', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show power inline', targetFileName: 'cli_power_inline.txt', feedsTabs: ['Interfaces, Errors & PoE'], unlocksSheets: ['Interfaces, Errors & PoE'], description: 'PoE budget available/used and per-port PD power class.', category: 'capacity_storage', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_vlan', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show vlan brief', targetFileName: 'cli_vlan_brief.txt', feedsTabs: ['VLANs & L2 Topology'], unlocksSheets: ['VLANs & L2 Topology'], description: 'VLAN IDs, names, status, and assigned access/trunk ports.', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_ec', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show etherchannel summary', targetFileName: 'cli_etherchannel_summary.txt', feedsTabs: ['VLANs & L2 Topology'], unlocksSheets: ['VLANs & L2 Topology'], description: 'LACP / PAgP Port-channel bundles and member port states.', category: 'network_connectivity', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_cdp', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show cdp neighbors detail', targetFileName: 'cli_cdp_neighbors.txt', feedsTabs: ['Neighbors (CDP / LLDP)'], unlocksSheets: ['Neighbors (CDP / LLDP)'], description: 'Detailed CDP neighbor inventory (IPs, platforms, local/remote ports).', category: 'network_connectivity', purposes: ['least_core', 'infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_lldp', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show lldp neighbors detail', targetFileName: 'cli_lldp_neighbors.txt', feedsTabs: ['Neighbors (CDP / LLDP)'], unlocksSheets: ['Neighbors (CDP / LLDP)'], description: 'IEEE 802.1AB LLDP neighbor table.', category: 'network_connectivity', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_vrf', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show ip interface brief && show vrf', targetFileName: 'cli_vrf_routes.txt', feedsTabs: ['L3 Routing & VRFs'], unlocksSheets: ['L3 Routing & VRFs'], description: 'L3 SVI/routed IPs and configured VRF instances.', category: 'network_connectivity', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: false },
  { id: 'cat9k_ssh_lic', method: 'ssh_cli', kind: 'data', minUseCase: 'infra', commandOrPath: 'show license summary', targetFileName: 'cli_license_summary.txt', feedsTabs: ['Switch Summary'], unlocksSheets: ['Switch Summary'], description: 'Smart Licensing compliance and DNA entitlement summary.', category: 'core_identity', purposes: ['capacity_finops'], permissionTier: 'least_readonly', requiredPermissions: ['CLI Parser View COLLECTOR-RO'], isExtended: true },
];

const CAT_WEBUI_COMMANDS: CollectionCommand[] = [
  {
    id: 'cat9k_webui_catc',
    method: 'web_ui',
    kind: 'data',
    minUseCase: 'infra',
    commandOrPath: 'Cisco Catalyst Center (DNA Center https://<CATC_IP>:443) -> Provision / Inventory / Export Devices CSV',
    targetFileName: 'web_ui_manual_export.csv',
    feedsTabs: [
      'Switch Summary',
      'Hardware & Stack',
      'Interfaces, Errors & PoE',
      'VLANs & L2 Topology',
      'Neighbors (CDP / LLDP)',
      'L3 Routing & VRFs',
      'Vulnerabilities & EOL',
    ],
    unlocksSheets: ['Switch Summary', 'Hardware & Stack', 'Interfaces, Errors & PoE'],
    description: 'Manual Catalyst Center OBSERVER-ROLE CSV inventory export fallback.',
    category: 'core_identity',
    purposes: ['infra_inventory'],
    permissionTier: 'least_readonly',
    requiredPermissions: ['OBSERVER-ROLE'],
    isExtended: false,
  },
];

const CAT_RAW_DATA: Record<string, unknown> = {
  'hostname_native.json': { 'Cisco-IOS-XE-native:hostname': 'CAT9300-DIST-01' },
  'device_hardware.json': {
    'Cisco-IOS-XE-device-hardware-oper:device-hardware': {
      'device-system-data': {
        'software-version': 'IOS-XE Software (cat9k_iosxe), Version 17.15.01',
        'boot-time': '2026-06-15T04:12:00Z',
        'mgmt-ip': '192.0.2.252',
      },
      'device-inventory': [
        { 'hw-type': 'hw-type-chassis', 'hw-dev-index': 1, version: 'V02', 'part-number': 'C9300-48UXM-A', 'serial-number': 'FCW2648L0AA', 'hw-description': 'Cisco Catalyst C9300-48UXM' },
        { 'hw-type': 'hw-type-chassis', 'hw-dev-index': 2, version: 'V02', 'part-number': 'C9300-48UXM-A', 'serial-number': 'FCW2648L0BB', 'hw-description': 'Cisco Catalyst C9300-48UXM Member 2' },
      ],
    },
  },
  'stack_members.json': {
    'Cisco-IOS-XE-stack-mgr-oper:stack-oper-data': {
      'stack-node': [
        { 'chassis-number': 1, 'serial-number': 'FCW2648L0AA', role: 'role-active', 'node-state': 'state-ready', 'mac-address': '00:de:fb:90:01:00', 'switch-priority': 15 },
        { 'chassis-number': 2, 'serial-number': 'FCW2648L0BB', role: 'role-standby', 'node-state': 'state-ready', 'mac-address': '00:de:fb:90:02:00', 'switch-priority': 10 },
      ],
    },
  },
  'environment_sensors.json': {
    'Cisco-IOS-XE-environment-oper:environment-sensors': {
      'environment-sensor': [{ name: 'Temp: Inlt', location: 'Switch 1', state: 'Normal', 'current-reading': 31, 'sensor-units': 'Celsius' }],
    },
  },
  'memory_stats.json': {
    'Cisco-IOS-XE-memory-oper:memory-statistics': {
      'memory-statistic': [{ name: 'Processor', 'total-memory': 8246337208, 'used-memory': 3412084112, 'free-memory': 4834253096 }],
    },
  },
  'interfaces_oper.json': {
    'Cisco-IOS-XE-interfaces-oper:interfaces': {
      interface: [
        {
          name: 'TwoGigabitEthernet1/0/1',
          description: 'ACCESS-FL1-AP01',
          'admin-status': 'if-state-up',
          'oper-status': 'if-oper-state-ready',
          speed: 2500000000,
          'phys-address': '00:de:fb:90:01:01',
          statistics: { 'in-discards': 0, 'in-errors': 0, 'in-crc-errors': 0, 'tx-kbps': 142000, 'rx-kbps': 88500 },
        },
        {
          name: 'TwentyFiveGigE1/1/1',
          description: 'UPLINK-C9500-CORE',
          'admin-status': 'if-state-up',
          'oper-status': 'if-oper-state-ready',
          speed: 25000000000,
          'phys-address': '00:de:fb:90:01:31',
          statistics: { 'in-discards': 0, 'in-errors': 0, 'in-crc-errors': 0, 'tx-kbps': 2410000, 'rx-kbps': 1980000 },
        },
      ],
    },
  },
  'transceivers.json': {
    'Cisco-IOS-XE-transceiver-oper:transceiver-oper-data': {
      transceiver: [
        { name: 'TwentyFiveGigE1/1/1', enabled: true, present: true, connector: 'LC', vendor: 'CISCO-FINISAR', 'vendor-part': 'SFP-25G-SR-S', 'serial-no': 'FNS264209AA', 'internal-temp': 35.4, 'output-power': { current: -1.65 }, 'input-power': { current: -2.04 } },
      ],
    },
  },
  'poe_oper.json': {
    'Cisco-IOS-XE-poe-oper:poe-oper-data': {
      'poe-port': [{ 'intf-name': 'TwoGigabitEthernet1/0/1', 'poe-intf-enabled': true, 'power-used': '22.4', 'pd-class': 'Class 4', 'poe-intf-power-state': 'on' }],
      'poe-module': [{ module: 1, 'available-power': '1440.0', 'used-power': '412.5', 'remaining-power': '1027.5' }],
    },
  },
  'vlans_oper.json': {
    'Cisco-IOS-XE-vlan-oper:vlans': {
      vlan: [
        { id: 100, name: 'CORP_USER_DATA', status: 'active', 'vlan-interfaces': [{ interface: 'Port-channel1' }] },
        { id: 210, name: 'WIFI_CORP_AP', status: 'active', 'vlan-interfaces': [{ interface: 'TwoGigabitEthernet1/0/1' }] },
      ],
    },
  },
  'etherchannels.json': {
    'Cisco-IOS-XE-interfaces-oper:interfaces': {
      interface: [{ name: 'Port-channel1', 'interface-type': 'iana-iftype-ieee8023adLag', 'oper-status': 'if-oper-state-ready', speed: 50000000000, description: 'LACP-UPLINK-CORE' }],
    },
  },
  'cdp_neighbors.json': {
    'Cisco-IOS-XE-cdp-oper:cdp-neighbor-details': {
      'cdp-neighbor-detail': [{ 'device-name': 'CAT9500-CORE-01.corp.local', 'local-intf-name': 'TwentyFiveGigE1/1/1', 'port-id': 'TwentyFiveGigE1/0/1', 'platform-name': 'cisco C9500-48Y4C', 'mgmt-address': '192.0.2.250' }],
    },
  },
  'lldp_neighbors.json': {
    'Cisco-IOS-XE-lldp-oper:lldp-entries': {
      'lldp-entry': [{ 'device-id': 'AP-FL1-WEST-01', 'local-interface': 'TwoGigabitEthernet1/0/1', 'connecting-interface': 'GigabitEthernet0', ttl: 120 }],
    },
  },
  'vrf_native.json': {
    'Cisco-IOS-XE-native:vrf': {
      definition: [
        { name: 'Mgmt-vrf', rd: '65001:1' },
        { name: 'CORP-DATA', rd: '65001:100' },
      ],
    },
  },
  'smart_license.json': {
    'Cisco-IOS-XE-smart-license-oper:smart-license-oper-data': {
      state: { 'smart-enabled': true, 'registration-status': 'Registered', 'authorization-status': 'In Compliance', entitlement: 'network-advantage' },
    },
  },
};

const CAT_SYNTHETIC_FILES: SyntheticFile[] = [
  ...CAT_RESTCONF_COMMANDS.map((cmd, idx) => ({
    id: `cat9k-sf-${idx + 1}`,
    fileName: cmd.targetFileName,
    method: 'cisco_restconf' as const,
    minUseCase: 'infra' as const,
    format: 'json' as const,
    sourceCommandOrPath: cmd.commandOrPath,
    description: cmd.description,
    schemaHighlights: ['YANG / application/yang-data+json'],
    content: json(CAT_RAW_DATA[cmd.targetFileName]),
  })),
  {
    id: 'cat9k-sf-404',
    fileName: 'error_404_restconf_disabled.json',
    method: 'cisco_restconf',
    minUseCase: 'infra',
    format: 'json',
    sourceCommandOrPath: 'GET /restconf/data/... (When restconf Feature Is Disabled)',
    description: 'Expected HTTP 404 JSON payload when IOS-XE switch lacks "restconf" global config; route cleanly to SSH CLI fallback.',
    schemaHighlights: ['errors.error[0].error-tag: unknown-element'],
    content: json({ errors: { error: [{ 'error-type': 'application', 'error-tag': 'unknown-element', 'error-message': 'HTTP 404 Not Found: RESTCONF subsystem is disabled' }] } }),
  },
  {
    id: 'cat9k-sf-colldate',
    fileName: 'collection-date.json',
    method: 'cisco_restconf',
    minUseCase: 'infra',
    format: 'json',
    sourceCommandOrPath: 'Collector UTC Timestamp',
    description: 'UTC collection timestamp recorded inside zip bundle.',
    schemaHighlights: ['collection_date_utc'],
    content: json({ collection_date_utc: '2026-12-09T00:30:00Z' }),
  },
  ...CAT_SSH_COMMANDS.map((cmd, idx) => ({
    id: `cat9k-sf-cli-${idx + 1}`,
    fileName: cmd.targetFileName,
    method: 'ssh_cli' as const,
    minUseCase: 'infra' as const,
    format: 'txt' as const,
    sourceCommandOrPath: cmd.commandOrPath,
    description: `IOS-XE SSH CLI text capture for "${cmd.commandOrPath}".`,
    schemaHighlights: ['IOS-XE CLI Output (terminal length 0)'],
    content: `! Command: ${cmd.commandOrPath}\n! Target: CAT9300-DIST-01 (192.0.2.252)\n! Sample captured under CLI Parser View COLLECTOR-RO\nCisco IOS-XE Software, Version 17.15.01\nC9300-48UXM-A FCW2648L0AA\n`,
  })),
  {
    id: 'cat9k-sf-webui-csv',
    fileName: 'web_ui_manual_export.csv',
    method: 'web_ui',
    minUseCase: 'infra',
    format: 'csv',
    sourceCommandOrPath: 'Cisco Catalyst Center Inventory CSV Export',
    description: 'Manual Catalyst Center switch inventory export fallback.',
    schemaHighlights: ['Hostname', 'Model', 'SerialNumber', 'IOSXE', 'StackCount', 'License'],
    content: 'Hostname,Model,SerialNumber,IOSXE,StackCount,License\nCAT9300-DIST-01,C9300-48UXM-A,FCW2648L0AA,17.15.01,2,network-advantage\n',
  },
];

const CAT_REPORT_TABS: ReportTabSpec[] = [
  { reportName: 'Switch Summary', description: 'Catalyst hostname, chassis/stack lead PID & serial, IOS-XE version, Smart Licensing compliance, and uptime.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 1, keyColumn: 'Switch Hostname', previewRows: [{ 'Switch Hostname': 'CAT9300-DIST-01', 'Chassis Model': 'C9300-48UXM-A', 'IOS-XE Version': 'IOS-XE Software (cat9k_iosxe), Version 17.15.01', 'Smart License Compliance': 'In Compliance' }] },
  { reportName: 'Hardware & Stack', description: 'Per-member StackWise switch numbers, Active/Standby roles, per-chassis serials, PSU/thermal sensors, and memory pools.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 2, keyColumn: 'Stack Serial Number', previewRows: [{ 'Stack Switch #': 1, 'Stack Serial Number': 'FCW2648L0AA', 'Stack Role': 'role-active', 'Sensor State': 'Normal' }] },
  { reportName: 'Interfaces, Errors & PoE', description: 'Interface status, speed (Gbps), CRC errors, SFP DOM Rx power (dBm), and per-port / chassis PoE power draw.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 3, keyColumn: 'Interface', previewRows: [{ Interface: 'TwoGigabitEthernet1/0/1', 'Operational Status': 'if-oper-state-ready', 'Speed (Gbps)': 2.5, 'PoE Draw (Watts)': '22.4' }] },
  { reportName: 'VLANs & L2 Topology', description: 'Active L2 VLAN IDs, names, status, and LACP / PAgP EtherChannel Port-channels.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 4, keyColumn: 'VLAN ID', previewRows: [{ 'VLAN ID': 100, 'VLAN Name': 'CORP_USER_DATA', 'EtherChannel Bundle': 'Port-channel1' }] },
  { reportName: 'Neighbors (CDP / LLDP)', description: 'CDP (IP phones, APs, Catalyst uplinks) and IEEE 802.1AB LLDP neighbor mappings.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 5, keyColumn: 'CDP Neighbor Hostname', previewRows: [{ 'Local Port': 'TwentyFiveGigE1/1/1', 'CDP Neighbor Hostname': 'CAT9500-CORE-01.corp.local', 'LLDP Neighbor ID': 'AP-FL1-WEST-01' }] },
  { reportName: 'L3 Routing & VRFs', description: 'Configured IOS-XE VRF instances and Route Distinguishers.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 6, keyColumn: 'VRF Name', previewRows: [{ 'VRF Name': 'CORP-DATA', 'Route Distinguisher': '65001:100' }] },
  { reportName: 'Vulnerabilities & EOL', description: 'External Master DB join for Catalyst 9000/3850 hardware EOSL and IOS-XE PSIRT advisories.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 7, keyColumn: 'Switch Hardware EOSL', previewRows: [{ 'Switch Hardware EOSL': 'Active Support', 'Critical / High CVE Count': 0 }] },
];

const CAT_REPORT_HEADERS: ReportHeaderRow[] = [
  // Switch Summary
  { id: 'cat9k-h-host', reportName: 'Switch Summary', mainColumnName: 'Identity', columnName: 'Switch Hostname', rawFieldPath: 'Cisco-IOS-XE-native:hostname', fileName: 'hostname_native.json', cliFieldPath: 'hostname line from show running-config / prompt', cliFileName: 'cli_version.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'IOS-XE configured hostname', baselineLogic: '', clickable: 'Hardware & Stack', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-model', reportName: 'Switch Summary', mainColumnName: 'Hardware', columnName: 'Chassis Model', rawFieldPath: 'Cisco-IOS-XE-device-hardware-oper:device-hardware.device-inventory[].part-number', fileName: 'device_hardware.json', cliFieldPath: 'Model number line from show version', cliFileName: 'cli_version.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Primary chassis hardware PID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-ver', reportName: 'Switch Summary', mainColumnName: 'Firmware', columnName: 'IOS-XE Version', rawFieldPath: 'Cisco-IOS-XE-device-hardware-oper:device-hardware.device-system-data.software-version', fileName: 'device_hardware.json', cliFieldPath: 'Cisco IOS-XE Software Version line', cliFileName: 'cli_version.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Running IOS-XE software image release', baselineLogic: '', clickable: 'Vulnerabilities & EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-lic', reportName: 'Switch Summary', mainColumnName: 'Licensing', columnName: 'Smart License Compliance', rawFieldPath: 'Cisco-IOS-XE-smart-license-oper:smart-license-oper-data.state.authorization-status', fileName: 'smart_license.json', cliFieldPath: 'Authorization Status in show license summary', cliFileName: 'cli_license_summary.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'Smart Licensing Using Policy compliance status', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // Hardware & Stack
  { id: 'cat9k-h-stk-num', reportName: 'Hardware & Stack', mainColumnName: 'StackWise Member', columnName: 'Stack Switch #', rawFieldPath: 'Cisco-IOS-XE-stack-mgr-oper:stack-oper-data.stack-node[].chassis-number', fileName: 'stack_members.json', cliFieldPath: 'Switch# column in show switch detail', cliFileName: 'cli_switch_detail.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Physical stack switch index (1..9)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-stk-sn', reportName: 'Hardware & Stack', mainColumnName: 'StackWise Member', columnName: 'Stack Serial Number', rawFieldPath: 'Cisco-IOS-XE-stack-mgr-oper:stack-oper-data.stack-node[].serial-number', fileName: 'stack_members.json', cliFieldPath: 'System Serial Number per switch in show version', cliFileName: 'cli_inventory.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Individual switch serial (count 1 per StackWise member, not 1 per stack)', baselineLogic: 'Emit 1 row per physical switch serial in stack', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-stk-role', reportName: 'Hardware & Stack', mainColumnName: 'StackWise Member', columnName: 'Stack Role', rawFieldPath: 'Cisco-IOS-XE-stack-mgr-oper:stack-oper-data.stack-node[].role', fileName: 'stack_members.json', cliFieldPath: 'Role column in show switch detail', cliFileName: 'cli_switch_detail.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'role-active / role-standby / role-member', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-fru-sn', reportName: 'Hardware & Stack', mainColumnName: 'FRU Inventory', columnName: 'Chassis FRU Serial', rawFieldPath: 'Cisco-IOS-XE-device-hardware-oper:device-hardware.device-inventory[].serial-number', fileName: 'device_hardware.json', cliFieldPath: 'SN field from show inventory', cliFileName: 'cli_inventory.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'FRU serial number from device-inventory', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },
  { id: 'cat9k-h-env-st', reportName: 'Hardware & Stack', mainColumnName: 'Power & Thermal', columnName: 'Sensor State', rawFieldPath: 'Cisco-IOS-XE-environment-oper:environment-sensors.environment-sensor[].state', fileName: 'environment_sensors.json', cliFieldPath: 'Status column from show environment all', cliFileName: 'cli_env_all.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'Thermal/PSU/Fan sensor health', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-env-temp', reportName: 'Hardware & Stack', mainColumnName: 'Power & Thermal', columnName: 'Chassis Temp (C)', rawFieldPath: 'Cisco-IOS-XE-environment-oper:environment-sensors.environment-sensor[].current-reading', fileName: 'environment_sensors.json', cliFieldPath: 'Temp value in show environment all', cliFileName: 'cli_env_all.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Celsius', logicsIfAny: 'Inlet temperature reading (Celsius)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-poe-bud', reportName: 'Hardware & Stack', mainColumnName: 'PoE Chassis Budget', columnName: 'Chassis PoE Available (W)', rawFieldPath: 'Cisco-IOS-XE-poe-oper:poe-oper-data.poe-module[].available-power', fileName: 'poe_oper.json', cliFieldPath: 'Available(W) header in show power inline', cliFileName: 'cli_power_inline.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Watts', logicsIfAny: 'Total stack/switch PoE power budget in Watts', baselineLogic: '', clickable: 'Interfaces, Errors & PoE', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-mem-tot', reportName: 'Hardware & Stack', mainColumnName: 'Memory Utilization', columnName: 'Processor RAM Used (Bytes)', rawFieldPath: 'Cisco-IOS-XE-memory-oper:memory-statistics.memory-statistic[].used-memory', fileName: 'memory_stats.json', cliFieldPath: 'Used(b) in show memory statistics', cliFileName: 'cli_memory_stats.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Bytes', logicsIfAny: 'Used control-plane processor memory', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', inBaseline: false },

  // Interfaces, Errors & PoE
  { id: 'cat9k-h-if-name', reportName: 'Interfaces, Errors & PoE', mainColumnName: 'Port Identity', columnName: 'Interface', rawFieldPath: 'Cisco-IOS-XE-interfaces-oper:interfaces.interface[].name', fileName: 'interfaces_oper.json', cliFieldPath: 'Port column in show interfaces status', cliFileName: 'cli_interfaces_status.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Physical Ethernet / TwoGigabitEthernet / TwentyFiveGigE / Port-channel', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-if-desc', reportName: 'Interfaces, Errors & PoE', mainColumnName: 'Port Identity', columnName: 'Description', rawFieldPath: 'Cisco-IOS-XE-interfaces-oper:interfaces.interface[].description', fileName: 'interfaces_oper.json', cliFieldPath: 'Name column in show interfaces status', cliFileName: 'cli_interfaces_status.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Port description label', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-if-stat', reportName: 'Interfaces, Errors & PoE', mainColumnName: 'Link State', columnName: 'Operational Status', rawFieldPath: 'Cisco-IOS-XE-interfaces-oper:interfaces.interface[].oper-status', fileName: 'interfaces_oper.json', cliFieldPath: 'Status in show interfaces status', cliFileName: 'cli_interfaces_status.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Enum', logicsIfAny: 'if-oper-state-ready (Up) vs if-oper-state-no-pass', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-if-spd', reportName: 'Interfaces, Errors & PoE', mainColumnName: 'Link State', columnName: 'Speed (Gbps)', rawFieldPath: 'Cisco-IOS-XE-interfaces-oper:interfaces.interface[].speed', fileName: 'interfaces_oper.json', cliFieldPath: 'Speed column in show interfaces status', cliFileName: 'cli_interfaces.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Gbps', logicsIfAny: 'speed / 1000000000 (decimal bps -> Gbps, NOT 1024^3)', baselineLogic: 'Divide decimal bps by 1,000,000,000 for Gbps', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'derived', inBaseline: true },
  { id: 'cat9k-h-if-crc', reportName: 'Interfaces, Errors & PoE', mainColumnName: 'Errors', columnName: 'CRC Errors', rawFieldPath: 'Cisco-IOS-XE-interfaces-oper:interfaces.interface[].statistics.in-crc-errors', fileName: 'interfaces_oper.json', cliFieldPath: 'CRC counter in show interfaces', cliFileName: 'cli_interfaces.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Physical CRC / frame errors', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-sfp-pid', reportName: 'Interfaces, Errors & PoE', mainColumnName: 'Optics (DOM)', columnName: 'SFP Part Number', rawFieldPath: 'Cisco-IOS-XE-transceiver-oper:transceiver-oper-data.transceiver[].vendor-part', fileName: 'transceivers.json', cliFieldPath: 'Transceiver PID in show inventory', cliFileName: 'cli_transceivers.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Cisco SFP/SFP28/QSFP28 optic PID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-sfp-rx', reportName: 'Interfaces, Errors & PoE', mainColumnName: 'Optics (DOM)', columnName: 'Optical Rx Power (dBm)', rawFieldPath: 'Cisco-IOS-XE-transceiver-oper:transceiver-oper-data.transceiver[].input-power.current', fileName: 'transceivers.json', cliFieldPath: 'Optical Rx Power (dBm) in show interfaces transceiver detail', cliFileName: 'cli_transceivers.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'dBm', logicsIfAny: 'Receive light power (negative dBm is normal)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-poe-draw', reportName: 'Interfaces, Errors & PoE', mainColumnName: 'Power over Ethernet', columnName: 'PoE Draw (Watts)', rawFieldPath: 'Cisco-IOS-XE-poe-oper:poe-oper-data.poe-port[].power-used', fileName: 'poe_oper.json', cliFieldPath: 'Power(Watts) column in show power inline', cliFileName: 'cli_power_inline.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Watts', logicsIfAny: 'Active PD power consumption in Watts', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // VLANs & L2 Topology
  { id: 'cat9k-h-vlan-id', reportName: 'VLANs & L2 Topology', mainColumnName: 'VLAN Table', columnName: 'VLAN ID', rawFieldPath: 'Cisco-IOS-XE-vlan-oper:vlans.vlan[].id', fileName: 'vlans_oper.json', cliFieldPath: 'VLAN column in show vlan brief', cliFileName: 'cli_vlan_brief.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: '802.1Q VLAN ID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-vlan-name', reportName: 'VLANs & L2 Topology', mainColumnName: 'VLAN Table', columnName: 'VLAN Name', rawFieldPath: 'Cisco-IOS-XE-vlan-oper:vlans.vlan[].name', fileName: 'vlans_oper.json', cliFieldPath: 'Name column in show vlan brief', cliFileName: 'cli_vlan_brief.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'VLAN name label', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-ec-name', reportName: 'VLANs & L2 Topology', mainColumnName: 'EtherChannel', columnName: 'EtherChannel Bundle', rawFieldPath: 'Cisco-IOS-XE-interfaces-oper:interfaces.interface[].name', fileName: 'etherchannels.json', cliFieldPath: 'Port-channel group in show etherchannel summary', cliFileName: 'cli_etherchannel_summary.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'LACP / PAgP Port-channel logical bundle', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // Neighbors (CDP / LLDP)
  { id: 'cat9k-h-cdp-loc', reportName: 'Neighbors (CDP / LLDP)', mainColumnName: 'Local Endpoint', columnName: 'Local Port', rawFieldPath: 'Cisco-IOS-XE-cdp-oper:cdp-neighbor-details.cdp-neighbor-detail[].local-intf-name', fileName: 'cdp_neighbors.json', cliFieldPath: 'Interface in show cdp neighbors detail', cliFileName: 'cli_cdp_neighbors.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Local Catalyst port connected to neighbor', baselineLogic: '', clickable: 'Interfaces, Errors & PoE', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-cdp-dev', reportName: 'Neighbors (CDP / LLDP)', mainColumnName: 'CDP Discovery', columnName: 'CDP Neighbor Hostname', rawFieldPath: 'Cisco-IOS-XE-cdp-oper:cdp-neighbor-details.cdp-neighbor-detail[].device-name', fileName: 'cdp_neighbors.json', cliFieldPath: 'Device ID in show cdp neighbors detail', cliFileName: 'cli_cdp_neighbors.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Cisco neighbor device name', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-cdp-plat', reportName: 'Neighbors (CDP / LLDP)', mainColumnName: 'CDP Discovery', columnName: 'CDP Neighbor Platform', rawFieldPath: 'Cisco-IOS-XE-cdp-oper:cdp-neighbor-details.cdp-neighbor-detail[].platform-name', fileName: 'cdp_neighbors.json', cliFieldPath: 'Platform field in show cdp neighbors detail', cliFileName: 'cli_cdp_neighbors.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Cisco AP / Phone / Catalyst model', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-lldp-dev', reportName: 'Neighbors (CDP / LLDP)', mainColumnName: 'LLDP Discovery', columnName: 'LLDP Neighbor ID', rawFieldPath: 'Cisco-IOS-XE-lldp-oper:lldp-entries.lldp-entry[].device-id', fileName: 'lldp_neighbors.json', cliFieldPath: 'System Name in show lldp neighbors detail', cliFileName: 'cli_lldp_neighbors.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'Multi-vendor LLDP system ID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // L3 Routing & VRFs
  { id: 'cat9k-h-vrf-name', reportName: 'L3 Routing & VRFs', mainColumnName: 'VRF Definition', columnName: 'VRF Name', rawFieldPath: 'Cisco-IOS-XE-native:vrf.definition[].name', fileName: 'vrf_native.json', cliFieldPath: 'Name column in show vrf', cliFileName: 'cli_vrf_routes.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'VRF routing instance (Mgmt-vrf / SD-Access VN)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'cat9k-h-vrf-rd', reportName: 'L3 Routing & VRFs', mainColumnName: 'VRF Definition', columnName: 'Route Distinguisher', rawFieldPath: 'Cisco-IOS-XE-native:vrf.definition[].rd', fileName: 'vrf_native.json', cliFieldPath: 'Default RD column in show vrf', cliFileName: 'cli_vrf_routes.txt', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'String', logicsIfAny: 'BGP/MPLS VRF Route Distinguisher', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },

  // Vulnerabilities & EOL
  { id: 'cat9k-h-eol-hw', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Lifecycle (External DB)', columnName: 'Switch Hardware EOSL', rawFieldPath: 'External DB (joined on device_hardware.json Cisco-IOS-XE-device-hardware-oper:device-hardware.device-inventory[].part-number)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on cli_inventory.txt PID)', cliFileName: 'External Master DB', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Date', logicsIfAny: 'Catalyst 9000 / 3850 / 2960-X hardware EOSL date', baselineLogic: 'Joins Cisco Catalyst Hardware EOSL DB', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
  { id: 'cat9k-h-eol-cve', reportName: 'Vulnerabilities & EOL', mainColumnName: 'Security (External DB)', columnName: 'Critical / High CVE Count', rawFieldPath: 'External DB (joined on device_hardware.json Cisco-IOS-XE-device-hardware-oper:device-hardware.device-system-data.software-version)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on cli_version.txt IOS-XE version)', cliFileName: 'External Master DB', webUiFileName: 'web_ui_manual_export.csv', metricUnitType: 'Count', logicsIfAny: 'Unpatched Cisco PSIRT advisories for IOS-XE version', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
];

export const ciscoCatalyst9000Blueprint: DeviceBlueprint = {
  id: 'cisco-catalyst-9000-iosxe',
  domainId: 'network_san',
  brand: 'Cisco Systems',
  wizardBrandLabel: 'Cisco Systems',
  deviceFamily: 'Catalyst 9000 Series (IOS-XE)',
  architectureSummary:
    'Enterprise campus, distribution, and core access switches running Cisco IOS-XE 17.x over YANG/RESTCONF (/restconf/data, HTTPS TCP 443) or SSH CLI Parser View across StackWise/StackWise Virtual members, UPOE/802.3bt PoE budgets, SFP DOM optics, L2 VLANs/EtherChannels, CDP/LLDP endpoints, multi-VRF routing, and Smart Licensing.',
  lastVerifiedDate: '2026-12-09',
  verificationBadge: 'Cisco IOS-XE YANG/RESTCONF & Catalyst Lifecycle Verified (17.15 / 17.12 / 17.9 / 17.6)',
  honestLimitations: [
    'restconf is DISABLED by default on Catalyst IOS-XE — probe with --test first; HTTP 404 routes cleanly to collect_catalyst_ssh.sh.',
    'IOS-XE RESTCONF natively requires Privilege 15 unless custom NACM (NETCONF Access Control Model) read-only rules are configured; SSH CLI supports a zero-write CLI Parser View.',
    'Every RESTCONF request MUST send Accept: application/yang-data+json, otherwise IOS-XE returns XML.',
    'Always inventory every member of a StackWise stack (stack-mgr-oper) — a 4-switch stack represents 4 chassis serial numbers, not 1.',
  ],
  clientChecklistHeader: 'Cisco Catalyst 9000 (IOS-XE) — Read-Only RESTCONF & SSH Parser View Prerequisites',
  clientSetupStepsMarkdown:
    'Cisco Catalyst 9000 IOS-XE — Onboarding Prerequisites\n' +
    'Target: https://<CATALYST_MGMT_IP>/restconf/data  (HTTPS TCP 443)  OR  SSH TCP 22\n' +
    'SSH Least-Privilege: parser view COLLECTOR-RO (read-only show commands only)\n' +
    'RESTCONF Access: Privilege 15 (default) OR NACM read-only group rule\n',
  prerequisiteSummary: {
    targetLabel: 'Target Endpoint',
    targetValue: 'https://<CATALYST_IP>/restconf/data (or SSH 22)',
    targetSub: 'Management interface or loopback reachable over HTTPS 443 / SSH 22.',
    roleValue: 'NACM Read-Only / Parser View (or Priv 15)',
    neverRolesLabel: 'Prefer NACM / Parser View over raw Priv 15',
    roleSub: 'Use SSH CLI Parser View or RESTCONF NACM read-only rules when strict zero-config RBAC is required.',
    portSummaryByMethod: {
      cisco_restconf: { title: 'HTTPS TCP 443 (/restconf/data)', sub: 'Requires ip http secure-server + restconf.' },
      ssh_cli: { title: 'SSH TCP 22 (Parser View)', sub: 'Universal fallback using terminal length 0.' },
      web_ui: { title: 'HTTPS TCP 443 (Catalyst Center)', sub: 'OBSERVER-ROLE read-only CSV export.' },
    },
    authSummaryByMethod: {
      cisco_restconf: { title: 'HTTP Basic Auth + yang-data+json', sub: 'GET-only queries against Cisco-IOS-XE-*-oper YANG modules.' },
      ssh_cli: { title: 'SSH CLI Parser View (COLLECTOR-RO)', sub: 'Zero write privileges; show commands only.' },
      web_ui: { title: 'Catalyst Center OBSERVER-ROLE', sub: 'Read-only UI CSV export.' },
    },
  },
  permissionCatalog: [
    {
      tier: 'least_readonly',
      roleOrScope: 'NACM Read-Only Group / SSH CLI Parser View (COLLECTOR-RO)',
      summary:
        'Strict read-only access covering operational *-oper YANG telemetry (interfaces, PoE, optics, VLANs, CDP/LLDP, hardware) or read-only IOS-XE CLI show commands with zero write capability.',
      setupSteps: [
        'For SSH least-privilege: enable aaa new-model -> parser view COLLECTOR-RO -> commands exec include all show -> username collector_ro view COLLECTOR-RO secret <StrongPass>.',
        'For RESTCONF with NACM: bind collector_ro group to read-only permit rule on Cisco-IOS-XE-*-oper modules.',
      ],
    },
    {
      tier: 'elevated_optional',
      roleOrScope: 'Privilege 15 RESTCONF Account (IOS-XE Default)',
      summary:
        'Standard IOS-XE RESTCONF requirement when custom NACM rules are not deployed; collector executes GET queries only.',
      setupSteps: [
        'ip http secure-server -> restconf -> ip http authentication local',
        'username collector_ro privilege 15 secret <StrongPass>',
      ],
    },
  ],
  methodRequirements: {
    cisco_restconf: {
      portTitle: 'HTTPS TCP 443 (/restconf/data)',
      portSub: 'Collector Jump Host -> Catalyst Management IP on HTTPS TCP 443.',
      authTitle: 'HTTP Basic Auth (Accept: application/yang-data+json)',
      authSub: 'Stateless GET queries against YANG operational modules; probe --test first.',
      setupSummary: 'Enable ip http secure-server + restconf on IOS-XE (with NACM read-only rules or Priv 15 fallback).',
      setupOptions: [
        {
          id: 'cat9k_restconf_cfg',
          tabLabel: 'IOS-XE CLI: Enable RESTCONF (~2 mins)',
          kind: 'cli',
          steps: ['Enable HTTPS server + restconf and create collector_ro account.'],
          codeBlock: 'configure terminal\nip http secure-server\nip http authentication local\nrestconf\nusername collector_ro privilege 15 secret <StrongPass>\nend\nwrite memory',
        },
      ],
      verifyTabLabel: '1-Minute RESTCONF Verification',
      verifyProbes: [
        { label: 'Probe hostname via RESTCONF GET', command: 'curl -sk -u collector_ro:<PASS> -H "Accept: application/yang-data+json" "https://192.0.2.252/restconf/data/Cisco-IOS-XE-native:native/hostname"' },
      ],
    },
    ssh_cli: {
      portTitle: 'SSH TCP 22 (CLI Parser View)',
      portSub: 'Universal fallback for switches without restconf or legacy IOS-XE 16.x / IOS 15.2.',
      authTitle: 'SSH CLI Parser View (COLLECTOR-RO)',
      authSub: 'Zero config privileges; prepends terminal length 0.',
      setupSummary: 'Configure parser view COLLECTOR-RO and verify SSH show version.',
      setupOptions: [
        { id: 'cat9k_ssh_cfg', tabLabel: 'IOS-XE CLI Parser View', kind: 'cli', steps: ['Create read-only parser view COLLECTOR-RO.'], codeBlock: 'aaa new-model\nparser view COLLECTOR-RO\n secret <ViewPass>\n commands exec include all show\n exit\nusername collector_ro view COLLECTOR-RO secret <StrongPass>' },
      ],
      verifyTabLabel: '1-Minute SSH Probe',
      verifyProbes: [{ label: 'Test show version over SSH', command: 'ssh collector_ro@192.0.2.252 "show version | include IOS-XE|Cisco"' }],
    },
    web_ui: {
      portTitle: 'HTTPS TCP 443 (Catalyst Center)',
      portSub: 'Manual Cisco Catalyst Center (DNA Center) GUI export.',
      authTitle: 'OBSERVER-ROLE (Read-Only)',
      authSub: 'Manual CSV/PDF inventory export only.',
      setupSummary: 'Log into Catalyst Center with OBSERVER-ROLE and export Inventory -> Devices CSV.',
      setupOptions: [{ id: 'cat9k_catc_steps', tabLabel: 'Catalyst Center Checklist', kind: 'gui', steps: ['Open Provision -> Inventory and click Export Selected -> CSV.'] }],
      verifyTabLabel: '1-Minute Catalyst Center Check',
      verifyProbes: [{ label: 'Confirm HTTPS 443', command: 'curl -skI https://192.0.2.252/' }],
    },
  },
  authFlowBannerByMethod: {
    cisco_restconf: 'Auth Flow (:443/restconf/data): HTTP Basic + Accept: application/yang-data+json -> GET YANG Oper',
    ssh_cli: 'Auth Flow (TCP 22): SSH Parser View (COLLECTOR-RO) -> terminal length 0 -> show *',
    web_ui: 'Auth Flow (:443): Cisco Catalyst Center OBSERVER-ROLE Manual CSV Export',
  },
  hardwareTiers: [
    { id: 'cat-9300-9200', name: 'Catalyst 9300 / 9200 StackWise Access & Distribution', shortName: 'Cat 9300 / 9200', tagline: 'Enterprise StackWise Access Switches (mGig, 90W UPOE+, Fiber)', mediaType: '1G/2.5G/5G/10G Copper mGig + 10G/25G/40G Uplink Modules', targetWorkload: 'Campus access closets, Wi-Fi 6E/7 APs, PoE endpoints, StackWise-480/1T', models: ['C9300-48UXM-A', 'C9300X-48HX', 'C9300-24P', 'C9200-48P', 'C9200L-48P-4G'], rawCapacityRange: '160–2000 Gbps Switch + Stack', effectiveCapacityRange: 'Up to 8–9 Stacked Switches', protocols: ['IEEE 802.3bt UPOE+', 'StackWise', 'LACP', 'OSPF/BGP'], typicalLatency: 'Low Campus Access', controllerArchitecture: 'UADP 2.0/3.0 ASIC + IOS-XE Polar', supportStatus: 'Current Flagship Access' },
    { id: 'cat-9500-9600', name: 'Catalyst 9500 / 9600 Campus Core & Aggregation', shortName: 'Cat 9500 / 9600', tagline: 'High-Speed 10/25/40/100G Fixed & Modular Campus Core (StackWise Virtual)', mediaType: 'SFP28 (25G) + QSFP28 (100G) + 400G Line Cards', targetWorkload: 'Campus distribution/core routers, SD-Access Border/Control Plane', models: ['C9500-48Y4C', 'C9500X-28C8D', 'C9606R', 'C9500-32QC'], rawCapacityRange: '3.2–25.6 Tbps Core', effectiveCapacityRange: 'StackWise Virtual (Dual-Chassis HA)', protocols: ['10/25/40/100GbE', 'BGP EVPN', 'VRF-Lite', 'SVL'], typicalLatency: 'Hardware Cut-Through', controllerArchitecture: 'UADP 3.0 / Silicon One ASIC', supportStatus: 'Current Flagship Core' },
    { id: 'cat-9400', name: 'Catalyst 9400 Modular Campus Chassis (4/7/10 Slots)', shortName: 'Catalyst 9400', tagline: 'Modular High-Density UPOE+ Access & Aggregation Chassis', mediaType: 'Modular Copper PoE+ / UPOE+ & 10G/25G/40G Fiber Blades', targetWorkload: 'Large IDF/MDF closets with dual supervisors (SSO)', models: ['C9404R', 'C9407R', 'C9410R'], rawCapacityRange: 'Up to 9 Tbps Chassis', effectiveCapacityRange: 'Up to 384 UPOE+ Ports / Chassis', protocols: ['802.3bt UPOE+', 'NSF/SSO', 'MPLS/EVPN'], typicalLatency: 'Hardware Forwarding', controllerArchitecture: 'Dual SUP-1XL/2XL + Line Cards', supportStatus: 'Current Modular Access' },
    { id: 'cat-3850-legacy', name: 'Catalyst 3850 / 3650 / 2960-X Legacy Switches (EOSL)', shortName: 'Cat 3850 / 2960-X', tagline: 'Older IOS-XE 16.x / Classic IOS 15.2 Access Switches Scheduled for Refresh', mediaType: '1G Copper PoE+ & SFP/SFP+', targetWorkload: 'Legacy edge switches migrating to Catalyst 9200/9300', models: ['WS-C3850-48P', 'WS-C3650-48FD', 'WS-C2960X-48FPD-L'], rawCapacityRange: '88–480 Gbps Stack', effectiveCapacityRange: 'IOS-XE 16.x / IOS 15.2', protocols: ['1G/10GbE', 'PoE+'], typicalLatency: 'Legacy Access', controllerArchitecture: 'Early UADP / Classic IOS', supportStatus: 'EOSL / Refresh Target' },
  ],
  versions: [
    { id: 'iosxe-17.15', label: 'IOS-XE 17.15 LTS / 17.14 (Canonical Base)', shortLabel: 'IOS-XE 17.15', supportStatus: 'Current Recommended Extended Support', restApiVersion: 'YANG RESTCONF (/restconf/data)', methodSupport: { cisco_restconf: { status: 'preferred', badge: 'Preferred RESTCONF' }, ssh_cli: { status: 'supported', badge: 'SSH Parser View' }, web_ui: { status: 'fallback', badge: 'Catalyst Center' } }, deltaAlert: { severity: 'info', title: 'IOS-XE 17.15 Canonical Base', summary: 'Full Cisco-IOS-XE-*-oper YANG coverage across StackWise, UPOE+, DOM optics, CDP/LLDP, and Smart Licensing.', bullets: ['Send Accept: application/yang-data+json on every GET.'] } },
    { id: 'iosxe-17.12', label: 'IOS-XE 17.12 LTS (Amsterdam/Bengaluru-Successor)', shortLabel: 'IOS-XE 17.12 LTS', supportStatus: 'Active Enterprise LTS', restApiVersion: 'YANG RESTCONF (/restconf/data)', methodSupport: { cisco_restconf: { status: 'preferred', badge: 'Preferred RESTCONF' }, ssh_cli: { status: 'supported', badge: 'SSH Parser View' }, web_ui: { status: 'fallback', badge: 'Catalyst Center' } }, deltaAlert: { severity: 'info', title: 'IOS-XE 17.12 LTS Parity', summary: 'Identical YANG operational schemas to 17.15; widely deployed across Catalyst 9200/9300/9500.', bullets: ['Verify restconf is enabled before running automated collection.'] } },
    { id: 'iosxe-17.9', label: 'IOS-XE 17.9 LTS', shortLabel: 'IOS-XE 17.9', supportStatus: 'Maintenance / Approaching EOL', restApiVersion: 'YANG RESTCONF / SSH', methodSupport: { cisco_restconf: { status: 'preferred', badge: 'RESTCONF (17.9)' }, ssh_cli: { status: 'supported', badge: 'SSH Parser View' }, web_ui: { status: 'fallback', badge: 'Catalyst Center' } }, deltaAlert: { severity: 'warning', title: 'Track Planning — IOS-XE 17.9', summary: 'Minor YANG leaf naming deltas on older SLP licensing nodes; schedule upgrade to 17.12 LTS or 17.15 LTS.', bullets: ['Use smart_license.json with optional=true.'] } },
    { id: 'iosxe-17.6-eos', label: 'IOS-XE 17.6 / 16.12 / IOS 15.2 (EOS)', shortLabel: '<= 17.6 / IOS 15 EOS', supportStatus: 'End of SW Maintenance / EOSL', restApiVersion: 'SSH CLI Recommended', methodSupport: { cisco_restconf: { status: 'fallback', badge: 'Limited / Missing' }, ssh_cli: { status: 'preferred', badge: 'Recommended SSH CLI' }, web_ui: { status: 'fallback', badge: 'Catalyst Center' } }, deltaAlert: { severity: 'critical', title: 'Red EOS Alert — Legacy IOS-XE <=17.6 & IOS 15.2', summary: 'Classic Catalyst 2960-X / 3850 lack modern *-oper YANG models and have reached End of SW Maintenance — auto-route to SSH CLI fallback.', recommendedMethod: 'ssh_cli', bullets: ['Use collect_catalyst_ssh.sh with terminal length 0.'] } },
  ],
  collectionMethods: [
    { id: 'cisco_restconf', label: 'IOS-XE YANG / RESTCONF (HTTPS TCP 443)', shortLabel: 'RESTCONF /data', priorityRank: 1, transport: 'HTTPS TCP 443', outputFormat: 'application/yang-data+json', automationReadiness: 'High (Python 3 Stdlib — GET /restconf/data)', attributeCoverage: 'Full 14-URI YANG telemetry (StackWise, PoE, Optics, VLANs, CDP/LLDP, VRFs, Smart License)', limitations: 'restconf is disabled by default; HTTP 404 triggers SSH fallback recommendation.', bestWhenHint: 'Preferred when restconf + HTTPS 443 are enabled on Catalyst 9000.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Python 3 stdlib ONLY (Accept: application/yang-data+json, --test, collection_manifest.json).', supportedLanguages: ['python'], scriptPreset: 'cisco_iosxe_restconf_py' } },
    { id: 'ssh_cli', label: 'SSH CLI Fallback (TCP 22 — CLI Parser View)', shortLabel: 'SSH CLI', priorityRank: 2, transport: 'SSH TCP 22', outputFormat: 'Structured CLI Text', automationReadiness: 'High (Bash SSH Loop)', attributeCoverage: 'Universal coverage across Catalyst 9000, 3850, and 2960-X', limitations: 'Must send terminal length 0; requires CLI text parsing.', bestWhenHint: 'Universal default when restconf is disabled or strict Parser View RBAC is required.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Bash ONLY (terminal length 0 + CLI Parser View safe).', supportedLanguages: ['bash'], scriptPreset: 'cisco_iosxe_ssh' } },
    { id: 'web_ui', label: 'Cisco Catalyst Center (Manual OBSERVER-ROLE Runbook)', shortLabel: 'Catalyst Center', priorityRank: 3, transport: 'HTTPS TCP 443', outputFormat: 'Manual CSV Export', automationReadiness: 'Manual Verification Only', attributeCoverage: 'Fleet Inventory, Stacks, Interfaces & Licensing', limitations: 'Zero scripts; manual fallback only.', scriptConfig: { mode: 'manual-runbook', preferredLanguageNote: 'Manual Catalyst Center Web UI runbook (zero scripts).', runbookSteps: ['Log into Catalyst Center (OBSERVER-ROLE) and export Inventory -> Devices CSV.'] } },
  ],
  officialGuides: [
    { title: 'Cisco Catalyst 9000 IOS-XE Programmability Configuration Guide (RESTCONF)', url: 'https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-15/configuration_guide/prog/b_1715_prog_9300_cg.html', docVersionScope: 'IOS-XE 17.15 / 17.12', verificationBadge: 'Official Vendor Reference', lastVerifiedDate: '2026-12-09', description: 'Official IOS-XE RESTCONF YANG models, Accept header requirements, and NACM / CLI Parser View configuration.' },
  ],
  networkRequirements: [
    { protocol: 'HTTPS (YANG / RESTCONF)', port: 'TCP 443', direction: 'Collector Jump Host -> Catalyst Mgmt IP', methods: ['cisco_restconf', 'web_ui'], purpose: 'RESTCONF /restconf/data & Catalyst Center', notes: 'Requires ip http secure-server + restconf.' },
    { protocol: 'SSH (CLI Parser View)', port: 'TCP 22', direction: 'Collector Jump Host -> Catalyst Mgmt IP', methods: ['ssh_cli'], purpose: 'Universal CLI Fallback', notes: 'Works without enabling RESTCONF subsystem.' },
  ],
  authMethods: [
    { id: 'auth-cat9k-restconf', method: 'cisco_restconf', title: 'HTTP Basic Auth + Accept: application/yang-data+json (:443)', roleRequired: 'NACM Read-Only Group (or Privilege 15)', neverRequestRoles: ['Unscoped read-write without audit'], endpointOrCommand: 'GET https://<CATALYST_IP>/restconf/data/*', sessionHeaderOrMechanism: 'Authorization: Basic + Accept: application/yang-data+json', readOnlyGuarantee: 'Collector runs GET-only YANG operational requests.', steps: ['ip http secure-server -> restconf -> configure NACM read-only or Priv 15'] },
  ],
  commands: [...CAT_RESTCONF_COMMANDS, ...CAT_SSH_COMMANDS, ...CAT_WEBUI_COMMANDS],
  syntheticFiles: CAT_SYNTHETIC_FILES,
  reportTabs: CAT_REPORT_TABS,
  reportHeaders: CAT_REPORT_HEADERS,
  traps: [
    { id: 'cat9k-trap-1', number: 1, title: 'RESTCONF Feature Is Disabled by Default on IOS-XE', severity: 'critical', detail: 'Switches without "ip http secure-server" + "restconf" return HTTP 404 (error_404_restconf_disabled.json). Always probe --test first and route to SSH CLI if 404.', affectedFiles: ['hostname_native.json', 'error_404_restconf_disabled.json'], affectedTabs: ['Switch Summary'] },
    { id: 'cat9k-trap-2', number: 2, title: 'Privilege 15 Requirement Without Custom NACM Rules vs SSH Parser View', severity: 'warning', detail: 'Out-of-the-box IOS-XE RESTCONF requires Privilege 15 unless NACM rules are added. When security policy forbids Priv 15, use SSH CLI Parser View (COLLECTOR-RO).', affectedFiles: ['hostname_native.json', 'cli_version.txt'], affectedTabs: ['Switch Summary'] },
    { id: 'cat9k-trap-3', number: 3, title: 'Omitting Accept: application/yang-data+json Returns XML', severity: 'critical', detail: 'Default RESTCONF responses serialize as XML if Accept: application/yang-data+json is omitted.', affectedFiles: ['interfaces_oper.json'], affectedTabs: ['Interfaces, Errors & PoE'] },
    { id: 'cat9k-trap-4', number: 4, title: 'Counting a 4-Switch StackWise Stack as 1 Hardware Asset', severity: 'warning', detail: 'A StackWise virtual/physical stack shares 1 management IP but contains multiple physical switch serials in stack-mgr-oper and device-inventory.', affectedFiles: ['stack_members.json', 'device_hardware.json'], affectedTabs: ['Hardware & Stack'] },
    { id: 'cat9k-trap-5', number: 5, title: 'SSH CLI Hangs at --More-- Without terminal length 0', severity: 'warning', detail: 'show interfaces and show cdp neighbors detail exceed 24 lines and hang SSH scripts without terminal length 0.', affectedFiles: ['cli_interfaces.txt'], affectedTabs: ['Interfaces, Errors & PoE'] },
    { id: 'cat9k-trap-6', number: 6, title: 'YANG speed Leaf Is Decimal bps (/ 1e9 = Gbps, Not 1024^3)', severity: 'info', detail: 'Cisco-IOS-XE-interfaces-oper reports speed in decimal bps (e.g., 2500000000 = 2.5G, 25000000000 = 25G). Divide by 1,000,000,000.', affectedFiles: ['interfaces_oper.json'], affectedTabs: ['Interfaces, Errors & PoE'] },
  ],
  objectModelNodes: [
    { id: 'cat9k-sw', reportName: 'Switch Summary', label: 'Catalyst Switch (hostname)', sourceFile: 'hostname_native.json', isHub: true, primaryKey: 'hostname', minUseCase: 'infra', defaultX: 460, defaultY: 60 },
    { id: 'cat9k-hw', reportName: 'Hardware & Stack', label: 'StackWise Members & FRUs', sourceFile: 'stack_members.json', primaryKey: 'serial-number', minUseCase: 'infra', defaultX: 160, defaultY: 180 },
    { id: 'cat9k-if', reportName: 'Interfaces, Errors & PoE', label: 'Interfaces, Optics & PoE', sourceFile: 'interfaces_oper.json', isBridge: true, primaryKey: 'name', minUseCase: 'infra', defaultX: 460, defaultY: 220 },
    { id: 'cat9k-vlan', reportName: 'VLANs & L2 Topology', label: 'VLANs & EtherChannels', sourceFile: 'vlans_oper.json', primaryKey: 'id', minUseCase: 'infra', defaultX: 160, defaultY: 360 },
    { id: 'cat9k-nbr', reportName: 'Neighbors (CDP / LLDP)', label: 'CDP / LLDP Neighbors', sourceFile: 'cdp_neighbors.json', primaryKey: 'local-intf-name', minUseCase: 'infra', defaultX: 760, defaultY: 220 },
    { id: 'cat9k-vrf', reportName: 'L3 Routing & VRFs', label: 'VRFs & L3 Definitions', sourceFile: 'vrf_native.json', primaryKey: 'name', minUseCase: 'infra', defaultX: 760, defaultY: 360 },
    { id: 'cat9k-eol', reportName: 'Vulnerabilities & EOL', label: 'Cisco Catalyst EOSL & PSIRT', sourceFile: 'External Master DB', isExternal: true, primaryKey: 'part-number + software-version', minUseCase: 'infra', defaultX: 820, defaultY: 60 },
  ],
  objectModelEdges: [
    { id: 'cat9k-e1', source: 'cat9k-sw', target: 'cat9k-hw', joinKey: 'serial-number', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'cat9k-e2', source: 'cat9k-sw', target: 'cat9k-if', joinKey: 'hostname', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'cat9k-e3', source: 'cat9k-if', target: 'cat9k-vlan', joinKey: 'interface', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'cat9k-e4', source: 'cat9k-if', target: 'cat9k-nbr', joinKey: 'local-intf-name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'cat9k-e5', source: 'cat9k-sw', target: 'cat9k-vrf', joinKey: 'name', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'cat9k-e6', source: 'cat9k-sw', target: 'cat9k-eol', joinKey: 'part-number + software-version', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default ciscoCatalyst9000Blueprint;
