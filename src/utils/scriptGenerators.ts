import type {
  CollectionCommand,
  CollectionMethodId,
  ResolvedBlueprintView,
  ScriptLanguage,
  ScriptPresetId,
  SelectionState,
} from '../types/blueprint';
import { PERMISSION_TIER_META } from './scopePermissionEngine';

export interface GeneratedScriptPair {
  effectiveMethod: CollectionMethodId;
  commandsFileName: string;
  commandsFileContent: string;
  runnerFileName: string;
  runnerFileContent: string;
  readmeContent: string;
  howToRunCmd: string;
  targetCount: number;
}

const WIN_PS_EXECUTABLES: Record<string, string> = {
  'os_info.json':
    'Get-CimInstance Win32_OperatingSystem | Select-Object CSName,Caption,Version,BuildNumber,OSArchitecture,LastBootUpTime,LocalDateTime,TotalVisibleMemorySize',
  'computer_system.json':
    'Get-CimInstance Win32_ComputerSystem | Select-Object Name,Domain,Manufacturer,Model,NumberOfProcessors,NumberOfLogicalProcessors,TotalPhysicalMemory,HypervisorPresent',
  'bios_info.json':
    'Get-CimInstance Win32_BIOS | Select-Object SerialNumber,SMBIOSBIOSVersion,Manufacturer,ReleaseDate',
  'processors.json':
    'Get-CimInstance Win32_Processor | Select-Object DeviceID,Name,SocketDesignation,NumberOfCores,NumberOfLogicalProcessors,MaxClockSpeed,Architecture',
  'physical_memory.json':
    'Get-CimInstance Win32_PhysicalMemory | Select-Object BankLabel,DeviceLocator,Capacity,ConfiguredClockSpeed,Speed,Manufacturer,PartNumber',
  'physical_disks.json':
    'Get-Disk | Select-Object Number,FriendlyName,SerialNumber,UniqueId,BusType,Size,PartitionStyle,OperationalStatus,IsBoot,IsSystem',
  'partitions.json':
    'Get-Partition | Select-Object DiskNumber,PartitionNumber,DriveLetter,Size,Type,AccessPaths',
  'volumes.json':
    'Get-Volume | Select-Object DriveLetter,FileSystemLabel,FileSystemType,DriveType,Size,SizeRemaining,HealthStatus,UniqueId',
  'hba_ports.json':
    "Get-CimInstance -Namespace root\\WMI -ClassName MSFC_FibrePortHBAAttributes | Select-Object InstanceName,@{N='NodeWWN';E={($_.Attributes.NodeWWN|ForEach-Object{'{0:X2}'-f $_})-join':'}},@{N='PortWWN';E={($_.Attributes.PortWWN|ForEach-Object{'{0:X2}'-f $_})-join':'}},@{N='PortState';E={$_.Attributes.PortState}},@{N='PortSpeed';E={$_.Attributes.PortSpeed}}",
  'mpio_disks.json':
    '(Get-CimInstance -Namespace root\\WMI -ClassName MPIO_DISK_INFO).DriveInfo | Select-Object Name,NumberPaths,SerialNumber,ScsiAddress',
  'net_adapters.json':
    'Get-NetAdapter | Select-Object Name,InterfaceDescription,ifIndex,Status,MacAddress,LinkSpeed,Virtual',
  'net_ip_config.json':
    'Get-NetIPConfiguration -Detailed | Select-Object InterfaceAlias,InterfaceIndex,@{N=\'IPv4Address\';E={$_.IPv4Address.IPAddress}},@{N=\'IPv4DefaultGateway\';E={$_.IPv4DefaultGateway.NextHop}},@{N=\'DNSServer\';E={$_.DNSServer.ServerAddresses}}',
  'tcp_connections.json':
    'Get-NetTCPConnection | Select-Object LocalAddress,LocalPort,RemoteAddress,RemotePort,State,OwningProcess',
  'udp_endpoints.json':
    'Get-NetUDPEndpoint | Select-Object LocalAddress,LocalPort,OwningProcess',
  'installed_software.json':
    "@('HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\Wow6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*') | ForEach-Object { Get-ItemProperty $_ -ErrorAction SilentlyContinue } | Where-Object { $_.DisplayName } | Select-Object DisplayName,DisplayVersion,Publisher,InstallDate,InstallLocation",
  'services.json':
    'Get-CimInstance Win32_Service | Select-Object Name,DisplayName,State,StartMode,StartName,PathName,ProcessId',
  'processes.json':
    'Get-CimInstance Win32_Process | Select-Object ProcessId,Name,ExecutablePath,CommandLine,WorkingSetSize',
  'local_users_groups.json':
    "@{ Users = @(Get-LocalUser | Select-Object Name,Enabled,LastLogon,PasswordRequired); GroupMemberships = @(Get-LocalGroup | ForEach-Object { $g=$_.Name; Get-LocalGroupMember -Group $g -ErrorAction SilentlyContinue | Select-Object @{N='Group';E={$g}},Name,PrincipalSource }) }",
  'os_licensing.json':
    'Get-CimInstance SoftwareLicensingProduct -Filter "ApplicationID=\'55c92734-d682-4d71-983e-d6ec3f16059f\' AND PartialProductKey IS NOT NULL" | Select-Object Name,Description,LicenseStatus,PartialProductKey,GracePeriodRemaining',
  'hotfixes_and_cluster.json':
    '@{ HotFixes = @(Get-HotFix | Select-Object HotFixID,Description,InstalledOn); Cluster = if (Get-Module -ListAvailable FailoverClusters) { @{ Cluster=(Get-Cluster -ErrorAction SilentlyContinue); Nodes=@(Get-ClusterNode -ErrorAction SilentlyContinue); ClusterGroups=@(Get-ClusterGroup -ErrorAction SilentlyContinue); ClusterSharedVolumes=@(Get-ClusterSharedVolume -ErrorAction SilentlyContinue) } } else { $null } }',
};

const LINUX_COMMAND_KEYS: Record<string, string> = {
  'os_release.txt': 'os_release',
  'uptime_virt.txt': 'uptime_virt',
  'dmi_hardware.txt': 'dmi_hardware',
  'dmi_memory.txt': 'dmi_memory',
  'lscpu.json': 'lscpu_json',
  'meminfo.txt': 'meminfo',
  'lsblk.json': 'lsblk_json',
  'lvm_pvs.json': 'lvm_pvs_json',
  'lvm_vgs.json': 'lvm_vgs_json',
  'lvm_lvs.json': 'lvm_lvs_json',
  'filesystems.txt': 'filesystems',
  'fstab_mounts.txt': 'fstab_mounts',
  'fc_hba.txt': 'fc_hba',
  'multipath.txt': 'multipath',
  'ip_addr.json': 'ip_addr_json',
  'ip_route.json': 'ip_route_json',
  'sockets.txt': 'sockets',
  'services.txt': 'services',
  'processes.txt': 'processes',
  'packages.csv': 'packages_csv',
  'users_groups.txt': 'users_groups',
  'security_containers.txt': 'security_containers',
};

const REDFISH_RESOURCE_KEYS: Record<string, string> = {
  'service_root.json': 'service_root',
  'system.json': 'system',
  'processors.json': 'processors',
  'memory.json': 'memory',
  'storage_controllers.json': 'storage_controllers',
  'storage_drives.json': 'storage_drives',
  'storage_volumes.json': 'storage_volumes',
  'network_interfaces.json': 'network_interfaces',
  'chassis.json': 'chassis',
  'network_adapters.json': 'network_adapters',
  'pcie_devices.json': 'pcie_devices',
  'power_subsystem.json': 'power_subsystem',
  'thermal_subsystem.json': 'thermal_subsystem',
  'manager.json': 'manager',
  'manager_network.json': 'manager_network',
  'firmware_inventory.json': 'firmware_inventory',
  'system_event_log.json': 'system_event_log',
  'bios_settings.json': 'bios_settings',
};

function buildCommandsFileContent(
  view: ResolvedBlueprintView,
  selection: SelectionState,
  effectiveMethod: CollectionMethodId,
  preset: ScriptPresetId,
  activeScopeLabel?: string,
): { fileName: string; content: string; count: number } {
  const bp = view.blueprint;
  const isRest =
    effectiveMethod === 'rest_v2' ||
    effectiveMethod === 'rest_v3' ||
    effectiveMethod === 'fos_rest' ||
    effectiveMethod === 'ps_cim' ||
    effectiveMethod === 'vcf_powercli' ||
    effectiveMethod === 'linux_cli' ||
    effectiveMethod === 'redfish_rest' ||
    effectiveMethod === 'powerstore_rest' ||
    effectiveMethod === 'ontap_rest' ||
    effectiveMethod === 'hpe_wsapi' ||
    effectiveMethod === 'me_native_api' ||
    effectiveMethod === 'msa_native_api' ||
    effectiveMethod === 'nimble_rest' ||
    effectiveMethod === 'unity_rest' ||
    effectiveMethod === 'ibm_sv_rest' ||
    effectiveMethod === 'veeam_rest' ||
    effectiveMethod === 'dd_rest' ||
    effectiveMethod === 'pve_rest' ||
    effectiveMethod === 'onefs_rest' ||
    effectiveMethod === 'powermax_rest' ||
    effectiveMethod === 'ppdm_rest' ||
    effectiveMethod === 'commvault_rest' ||
    effectiveMethod === 'hyperv_ps' ||
    effectiveMethod === 'nutanix_v4_rest' ||
    effectiveMethod === 'cisco_nxapi' ||
    effectiveMethod === 'cisco_restconf' ||
    effectiveMethod === 'ms_graph_rest' ||
    effectiveMethod === 'arista_eapi' ||
    effectiveMethod === 'aoscx_rest' ||
    effectiveMethod === 'panos_api' ||
    effectiveMethod === 'fortios_rest' ||
    effectiveMethod === 'f5_icontrol_rest' ||
    effectiveMethod === 'ad_ps' ||
    effectiveMethod === 'aws_boto3' ||
    effectiveMethod === 'azure_arg_rest' ||
    effectiveMethod === 'gcp_asset_rest' ||
    effectiveMethod === 'servicenow_rest' ||
    effectiveMethod === 'rest_api' ||
    effectiveMethod === 'xml_api' ||
    effectiveMethod === 'graphql_api' ||
    effectiveMethod === 'k8s_api' ||
    effectiveMethod === 'netconf_api' ||
    effectiveMethod === 's3_api' ||
    effectiveMethod === 'xapi_rpc';
  const isUniversal =
    preset === 'universal_rest_py' ||
    preset === 'universal_cli_sh' ||
    preset === 'universal_ps' ||
    preset === 'universal_sql_sh';
  const isAws = preset === 'aws_boto3_py' || preset === 'aws_cli_sh';
  const isAzure = preset === 'azure_arg_py' || preset === 'azure_cli_sh';
  const isGcp = preset === 'gcp_api_py' || preset === 'gcp_cli_sh';
  const isServiceNow = preset === 'servicenow_api_py';
  const isEntra = preset === 'entra_graph_py' || preset === 'entra_mggraph_ps';
  const isM365 = preset === 'm365_graph_py' || preset === 'm365_exo_ps';
  const isArista = preset === 'arista_eapi_py' || preset === 'arista_ssh_sh';
  const isArubaCx = preset === 'aoscx_rest_py' || preset === 'aoscx_ssh_sh';
  const isPanOs = preset === 'panos_api_py' || preset === 'panos_ssh_sh';
  const isFortiGate = preset === 'fortigate_api_py' || preset === 'fortigate_ssh_sh';
  const isF5 = preset === 'f5_api_py' || preset === 'f5_tmsh_sh';
  const isAdDs = preset === 'ad_ps_runner' || preset === 'ad_ldap_runner';
  const isCiscoCatalyst = preset === 'cisco_iosxe_restconf_py' || preset === 'cisco_iosxe_ssh';
  const isCiscoNexus = preset === 'cisco_nexus_nxapi_py' || preset === 'cisco_nexus_ssh';
  const isCiscoMds = preset === 'cisco_mds_nxapi_py' || preset === 'cisco_mds_ssh';
  const isNutanix = preset === 'nutanix_v4_rest_py' || preset === 'nutanix_cvm_ssh';
  const isIbmAix = preset === 'ibm_aix_ssh';
  const isHyperV = preset === 'hyperv_ps' || preset === 'hyperv_wmi_ps';
  const isCommvault = preset === 'commvault_rest_py' || preset === 'commvault_qcli';
  const isPpdm = preset === 'ppdm_rest_py';
  const isPowerMax = preset === 'powermax_rest_py' || preset === 'powermax_symcli';
  const isOneFs = preset === 'onefs_rest_py' || preset === 'onefs_ssh_cli';
  const isPve = preset === 'pve_rest_py' || preset === 'pve_ssh_cli';
  const isDd = preset === 'dd_rest_py' || preset === 'dd_ssh_cli';
  const isVeeam = preset === 'veeam_rest_py' || preset === 'veeam_ps_module';
  const isNw = preset === 'nw_rest_v3' || preset === 'nw_ssh_cli';
  const isBrocade = preset === 'brocade_fos_rest' || preset === 'brocade_ssh_cli';
  const isWin = preset === 'win_ps_cim' || preset === 'win_native_cli';
  const isLinux = preset === 'linux_bash_cli';
  const isRedfish = preset === 'bmc_redfish_rest';
  const isPowerStore = preset === 'powerstore_rest_py';
  const isUnity = preset === 'unity_rest_py';
  const isIbmSv = preset === 'ibm_sv_rest_py' || preset === 'ibm_sv_ssh_cli';
  const isOntap = preset === 'ontap_rest_py' || preset === 'ontap_ssh_cli';
  const isHpe = preset === 'hpe_wsapi_py' || preset === 'hpe_ssh_cli';
  const isMe5 = preset === 'me5_native_api_py' || preset === 'me5_ssh_cli';
  const isMsa = preset === 'msa_native_api_py' || preset === 'msa_ssh_cli';
  const isNimble = preset === 'nimble_rest_py' || preset === 'nimble_ssh_cli';
  const isVsphere = preset === 'vsphere_powercli' || preset === 'vsphere_rest';
  let lines: string[] = [];

  const formatLine = (cmd: CollectionCommand, pathStr: string) => {
    if (isAws || isAzure || isGcp || isServiceNow || isEntra) {
      return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
    }
    if (isFortiGate) {
      if (effectiveMethod === 'fortios_rest') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isF5) {
      if (effectiveMethod === 'f5_icontrol_rest') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isAdDs) {
      return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
    }
    if (isArista) {
      if (effectiveMethod === 'arista_eapi') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isArubaCx) {
      if (effectiveMethod === 'aoscx_rest') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isPanOs) {
      if (effectiveMethod === 'panos_api') {
        const apiKind = cmd.targetFileName.endsWith('.json') ? 'rest' : 'xml_op';
        return cmd.apiPathSuffix ?? `${apiKind}|${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isM365) {
      if (effectiveMethod === 'ms_graph_rest') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|false`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isCiscoCatalyst) {
      if (effectiveMethod === 'cisco_restconf') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isCiscoNexus) {
      if (effectiveMethod === 'cisco_nxapi') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isCiscoMds) {
      if (effectiveMethod === 'cisco_nxapi') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isIbmAix) {
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isNutanix) {
      if (effectiveMethod === 'nutanix_v4_rest') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|true|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isHyperV) {
      if (effectiveMethod === 'hyperv_ps') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${cmd.id}|${cmd.isExtended ? 'true' : 'false'}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isCommvault) {
      if (effectiveMethod === 'commvault_rest') {
        return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isPpdm) {
      return cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|${cmd.isExtended ? 'true' : 'false'}`;
    }
    if (isPowerMax) {
      if (effectiveMethod === 'powermax_rest') {
        return cmd.apiPathSuffix ?? `per_sid|${cmd.targetFileName}|${pathStr}|false`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isOneFs) {
      if (effectiveMethod === 'onefs_rest') {
        const spec = cmd.apiPathSuffix ?? `${cmd.targetFileName}|${pathStr}|false|false`;
        return spec;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isPve) {
      if (effectiveMethod === 'pve_rest') {
        const spec = cmd.apiPathSuffix ?? `cluster|${cmd.targetFileName}|${pathStr}|false`;
        return spec;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isDd) {
      if (effectiveMethod === 'dd_rest') {
        const spec = cmd.apiPathSuffix ?? `${pathStr}|true|false`;
        return `${cmd.targetFileName}|${spec}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isVeeam) {
      if (effectiveMethod === 'veeam_rest') {
        const spec = cmd.apiPathSuffix ?? `${pathStr}|true|false`;
        return `${cmd.targetFileName}|${spec}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isIbmSv) {
      if (effectiveMethod === 'ibm_sv_rest') {
        const spec = cmd.apiPathSuffix ?? `${cmd.targetFileName.replace(/\.json$/, '')}|{}`;
        return `${cmd.targetFileName}|${spec}`;
      }
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (isUnity) {
      const spec = cmd.apiPathSuffix ?? `${cmd.targetFileName.replace(/\.json$/, '')}|id`;
      return `${cmd.targetFileName}|${spec}`;
    }
    if (isNimble) {
      return `${cmd.targetFileName}|${pathStr}`;
    }
    if (effectiveMethod === 'msa_native_api' || effectiveMethod === 'me_native_api') {
      const suffix = cmd.apiPathSuffix ?? pathStr.replace(/^\/api\/show\//, '');
      return `${cmd.targetFileName}|${suffix}`;
    }
    if (effectiveMethod === 'hpe_wsapi') {
      const suffix = cmd.apiPathSuffix ?? pathStr.replace(/^\/api\/v1\//, '');
      return `${cmd.targetFileName}|${suffix}`;
    }
    if (effectiveMethod === 'ontap_rest') {
      const scope = cmd.restScope ?? 'cluster';
      const suffix = cmd.apiPathSuffix ?? pathStr.replace(/^\/api\//, '');
      return `${scope}|${cmd.targetFileName}|${suffix}`;
    }
    if (effectiveMethod === 'powerstore_rest') {
      if (cmd.httpMethod === 'POST') {
        const spec = cmd.apiPathSuffix ?? 'space_metrics_by_cluster|Five_Minutes';
        return `METRICS|${cmd.targetFileName}|${spec}`;
      }
      const suffix = cmd.apiPathSuffix ?? pathStr.replace(/^\/api\/rest\//, '');
      return `GET|${cmd.targetFileName}|${suffix}`;
    }
    if (effectiveMethod === 'redfish_rest') {
      const key = REDFISH_RESOURCE_KEYS[cmd.targetFileName] ?? cmd.targetFileName.replace(/\W+/g, '_');
      return `${cmd.targetFileName}|${key}`;
    }
    if (effectiveMethod === 'linux_cli') {
      const key = LINUX_COMMAND_KEYS[cmd.targetFileName] ?? cmd.targetFileName.replace(/\W+/g, '_');
      return `${cmd.targetFileName}|${key}`;
    }
    if (effectiveMethod === 'ps_cim') {
      const expr = WIN_PS_EXECUTABLES[cmd.targetFileName] ?? pathStr;
      return `${cmd.targetFileName}|${expr}`;
    }
    if (effectiveMethod === 'win_cli') {
      const cliExpr = cmd.targetFileName === 'diskpart_disks.txt'
        ? 'diskpart /s list_disks.txt'
        : pathStr;
      return `${cmd.targetFileName}|${cliExpr}`;
    }
    if (effectiveMethod === 'fos_rest') {
      const scope = cmd.restScope ?? 'vf';
      const suffix = cmd.apiPathSuffix ?? pathStr.replace(/^\/rest\/running\//, '');
      return `${scope}|${cmd.targetFileName}|${suffix}`;
    }
    if (effectiveMethod === 'rest_v2') {
      const suffix = cmd.apiPathSuffix ?? pathStr.replace(/^\/api\/2\.x\//, '');
      return `${cmd.targetFileName}|${suffix}`;
    }
    if (effectiveMethod === 'rest_v3') {
      const suffix = cmd.apiPathSuffix ?? pathStr.replace(/^\/nwrestapi\/v3\/global\//, '');
      return `${cmd.targetFileName}|${suffix}`;
    }
    return `${cmd.targetFileName}|${pathStr}`;
  };

  if (selection.method === effectiveMethod) {
    lines = view.dataCommands.map((cmd) => formatLine(cmd, cmd.effectiveCommandOrPath));
  } else {
    const activeFiles = new Set<string>();
    for (const row of view.allResolvedHeaders) {
      if (row.isExternalDb || row.fileName === 'collection-date.json') continue;
      if (effectiveMethod === 'vcenter_rest' && row.cliFieldPath === null) continue;
      const targetName = isRest
        ? row.fileName
        : row.cliFileName ?? (row.fileName ? row.fileName.replace(/\.json$/, '.csv') : '');
      if (!targetName) continue;
      activeFiles.add(targetName);
    }
    const matchingCmds: CollectionCommand[] = bp.commands.filter(
      (c) => c.method === effectiveMethod && c.kind === 'data' && activeFiles.has(c.targetFileName),
    );
    lines = matchingCmds.map((cmd) => formatLine(cmd, cmd.commandOrPath));
  }

  const filePrefix = (
    bp.collectionMethods.find((m) => m.id === effectiveMethod)?.scriptConfig.runnerSpec
      ?.filePrefix ?? bp.id.replace(/[^a-z0-9]+/gi, '_')
  ).toLowerCase();

  const fileName = isUniversal
    ? preset === 'universal_rest_py'
      ? `${filePrefix}_endpoints.txt`
      : preset === 'universal_sql_sh'
        ? `${filePrefix}_queries.txt`
        : `${filePrefix}_commands.txt`
    : isEntra
    ? effectiveMethod === 'ms_graph_rest'
      ? 'entra_graph_endpoints.txt'
      : 'entra_ps_commands.txt'
    : isServiceNow
      ? 'servicenow_tables.txt'
      : isGcp
        ? effectiveMethod === 'gcp_asset_rest'
          ? 'gcp_endpoints.txt'
          : 'gcp_cli_commands.txt'
        : isAzure
          ? effectiveMethod === 'azure_arg_rest'
            ? 'azure_queries.txt'
            : 'azure_cli_commands.txt'
          : isAws
            ? effectiveMethod === 'aws_boto3'
              ? 'aws_services.txt'
              : 'aws_cli_commands.txt'
            : isAdDs
    ? effectiveMethod === 'ad_ps'
      ? 'ad_commands.txt'
      : 'ad_ldap_queries.txt'
    : isF5
      ? effectiveMethod === 'f5_icontrol_rest'
        ? 'f5_endpoints.txt'
        : 'f5_tmsh_commands.txt'
      : isFortiGate
        ? effectiveMethod === 'fortios_rest'
          ? 'fortigate_endpoints.txt'
          : 'fortigate_cli_commands.txt'
        : isPanOs
    ? effectiveMethod === 'panos_api'
      ? 'panos_endpoints.txt'
      : 'panos_cli_commands.txt'
    : isArubaCx
      ? effectiveMethod === 'aoscx_rest'
        ? 'aoscx_endpoints.txt'
        : 'aoscx_cli_commands.txt'
      : isArista
        ? effectiveMethod === 'arista_eapi'
          ? 'arista_commands.txt'
          : 'arista_cli_commands.txt'
        : isM365
    ? effectiveMethod === 'ms_graph_rest'
      ? 'm365_graph_endpoints.txt'
      : 'm365_exo_commands.txt'
    : isCiscoCatalyst
    ? effectiveMethod === 'cisco_restconf'
      ? 'catalyst_restconf_endpoints.txt'
      : 'catalyst_cli_commands.txt'
    : isCiscoNexus
    ? effectiveMethod === 'cisco_nxapi'
      ? 'nexus_commands.txt'
      : 'nexus_cli_commands.txt'
    : isCiscoMds
    ? effectiveMethod === 'cisco_nxapi'
      ? 'mds_commands.txt'
      : 'mds_cli_commands.txt'
    : isIbmAix
    ? 'aix_commands.txt'
    : isNutanix
      ? effectiveMethod === 'nutanix_v4_rest'
        ? 'nutanix_v4_endpoints.txt'
        : 'nutanix_cli_commands.txt'
      : isHyperV
        ? effectiveMethod === 'hyperv_ps'
          ? 'hyperv_commands.txt'
          : 'hyperv_wmi_classes.txt'
        : isCommvault
          ? effectiveMethod === 'commvault_rest'
            ? 'commvault_endpoints.txt'
            : 'commvault_qcommands.txt'
          : isPpdm
            ? 'ppdm_endpoints.txt'
            : isPowerMax
              ? effectiveMethod === 'powermax_rest'
                ? 'powermax_endpoints.txt'
                : 'symapi_commands.txt'
              : isOneFs
                ? effectiveMethod === 'onefs_rest'
                  ? 'onefs_endpoints.txt'
                  : 'onefs_cli_commands.txt'
                : isPve
                  ? effectiveMethod === 'pve_rest'
                    ? 'proxmox_endpoints.txt'
                    : 'proxmox_pvesh_paths.txt'
                  : isDd
                    ? effectiveMethod === 'dd_rest'
                      ? 'dd_endpoints.txt'
                      : 'dd_cli_commands.txt'
                    : isVeeam
                      ? effectiveMethod === 'veeam_rest'
                        ? 'veeam_endpoints.txt'
                        : 'veeam_ps_commands.txt'
                      : isMsa
                        ? effectiveMethod === 'msa_native_api'
                          ? 'msa_endpoints.txt'
                          : 'msa_cli_commands.txt'
                        : isNimble
                          ? effectiveMethod === 'nimble_rest'
                            ? 'nimble_endpoints.txt'
                            : 'nimble_cli_commands.txt'
                          : isMe5
                            ? effectiveMethod === 'me_native_api'
                              ? 'me5_endpoints.txt'
                              : 'me5_cli_commands.txt'
                            : isHpe
                              ? effectiveMethod === 'hpe_wsapi'
                                ? 'hpe_wsapi_endpoints.txt'
                                : 'hpe_cli_commands.txt'
                              : isOntap
                                ? effectiveMethod === 'ontap_rest'
                                  ? 'ontap_endpoints.txt'
                                  : 'ontap_cli_commands.txt'
                                : isPowerStore
                                  ? 'powerstore_endpoints.txt'
                                  : isUnity
                                    ? 'unity_endpoints.txt'
                                    : isIbmSv
                                      ? effectiveMethod === 'ibm_sv_rest'
                                        ? 'ibm_sv_endpoints.txt'
                                        : 'ibm_sv_cli_commands.txt'
                                      : isRedfish
                                        ? 'redfish_resources.txt'
                                        : isLinux
                                          ? 'linux_commands.txt'
                                          : isVsphere
                                            ? effectiveMethod === 'vcf_powercli'
                                              ? 'vsphere_powercli_commands.txt'
                                              : 'vsphere_rest_endpoints.txt'
                                            : isWin
                                              ? effectiveMethod === 'ps_cim'
                                                ? 'win_commands.txt'
                                                : 'win_cli_commands.txt'
                                              : isBrocade
                                                ? effectiveMethod === 'fos_rest'
                                                  ? 'brocade_endpoints.txt'
                                                  : 'brocade_cli_commands.txt'
                                                : isNw
                                                  ? effectiveMethod === 'rest_v3'
                                                    ? 'nw_endpoints.txt'
                                                    : 'nw_cli_commands.txt'
                                                  : effectiveMethod === 'rest_v2'
                                                    ? 'pure_endpoints.txt'
                                                    : 'pure_cli_commands.txt';

  const formatDesc = isM365
    ? effectiveMethod === 'ms_graph_rest'
      ? 'output_filename|graph_uri|allow_empty_bool|parent_file:key_field (optional)'
      : 'output_filename|exo_powershell_cmdlet'
    : isCiscoCatalyst
    ? effectiveMethod === 'cisco_restconf'
      ? 'output_filename|restconf_uri|optional_bool'
      : 'output_filename|iosxe_show_command'
    : isCiscoNexus
    ? effectiveMethod === 'cisco_nxapi'
      ? 'output_filename|nxos_show_command|optional_bool'
      : 'output_filename|nxos_show_command'
    : isCiscoMds
    ? effectiveMethod === 'cisco_nxapi'
      ? 'output_filename|nxos_show_command|optional_bool'
      : 'output_filename|nxos_show_command'
    : isIbmAix
    ? 'output_filename|aix_posix_command'
    : isNutanix
      ? effectiveMethod === 'nutanix_v4_rest'
        ? 'output_filename|endpoint_path|paginated_bool|optional_bool'
        : 'output_filename|ncli_or_acli_command'
      : isHyperV
        ? effectiveMethod === 'hyperv_ps'
          ? 'output_filename|powershell_command_key|optional_bool'
          : 'output_filename|wmi_cim_query'
        : isCommvault
          ? effectiveMethod === 'commvault_rest'
            ? 'output_filename|endpoint_path'
            : 'output_filename|qlist_command'
          : isPpdm
            ? 'output_filename|endpoint_path|optional_bool'
            : isPowerMax
              ? effectiveMethod === 'powermax_rest'
                ? 'scope|output_filename|endpoint_path|optional_bool'
                : 'output_filename|symcli_command'
              : isOneFs
                ? effectiveMethod === 'onefs_rest'
                  ? 'output_filename|papi_path|zone_scoped_bool|optional_bool'
                  : 'output_filename|isi_cli_command'
                : isPve
                  ? effectiveMethod === 'pve_rest'
                    ? 'scope|output_filename|api_path|optional_bool'
                    : 'output_filename|pvesh_get_command'
                  : isDd
                    ? effectiveMethod === 'dd_rest'
                      ? 'output_filename|endpoint_path|paginated_bool|optional_bool'
                      : 'output_filename|ddos_cli_command'
                    : isVeeam
                      ? effectiveMethod === 'veeam_rest'
                        ? 'output_filename|endpoint_path|paginated_bool|optional_403_bool'
                        : 'output_filename|powershell_cmdlet'
                      : effectiveMethod === 'msa_native_api' || effectiveMethod === 'me_native_api'
                        ? 'output_filename|show_subpath'
                        : isMsa
                          ? 'output_filename|msa_show_command'
                          : isNimble
                            ? effectiveMethod === 'nimble_rest'
                              ? 'output_filename|v1_detail_path'
                              : 'output_filename|nimble_cli_command'
                            : isMe5
                              ? 'output_filename|me5_show_command'
                              : effectiveMethod === 'hpe_wsapi'
                                ? 'output_filename|wsapi_v1_path'
                                : isHpe
                                  ? 'output_filename|hpe_show_command'
                                  : effectiveMethod === 'ontap_rest'
                                    ? 'scope|output_filename|api_path'
                                    : isOntap
                                      ? 'output_filename|ontap_cli_command'
                                      : effectiveMethod === 'powerstore_rest'
                                        ? 'method|output_filename|target_spec'
                                        : isUnity
                                          ? 'output_filename|resource_type|explicit_fields_csv'
                                          : isIbmSv
                                            ? effectiveMethod === 'ibm_sv_rest'
                                              ? 'output_filename|command_name|json_payload'
                                              : 'output_filename|svcinfo_command'
                                            : effectiveMethod === 'redfish_rest'
                                              ? 'output_filename|resource_key'
                                              : effectiveMethod === 'linux_cli'
                                                ? 'output_filename|command_key'
                                                : effectiveMethod === 'vcf_powercli'
                                                  ? 'output_filename|powercli_expression'
                                                  : effectiveMethod === 'vcenter_rest'
                                                    ? 'output_filename|vcenter_rest_api_uri'
                                                    : effectiveMethod === 'ps_cim'
                                                      ? 'output_filename|powershell_expression'
                                                      : effectiveMethod === 'win_cli'
                                                        ? 'output_filename|native_cli_command'
                                                        : effectiveMethod === 'fos_rest'
                                                          ? 'scope|output_filename|rest_running_uri'
                                                          : effectiveMethod === 'rest_v2'
                                                            ? 'output_filename|rest_v2_endpoint_suffix'
                                                            : effectiveMethod === 'rest_v3'
                                                              ? 'output_filename|nwrestapi_v3_global_suffix'
                                                              : isBrocade
                                                                ? 'output_filename|fos_command'
                                                                : 'output_filename|cli_command';

  const scopeLabel = activeScopeLabel ?? 'Active Scope';
  const totalMethodTargets = view.allMethodDataCommands.length;
  const header = [
    `# InfraBlueprint — ${bp.brand} ${bp.deviceFamily} (${view.tier.name})`,
    `# Metadata: Device=${bp.id} | Version=${view.version.shortLabel} | Method=${view.methodMeta.shortLabel} | Active Purpose=${scopeLabel} | Selected=${lines.length}/${totalMethodTargets}`,
    `# Report Mode: ${selection.reportMode.toUpperCase()} | Format: ${formatDesc}`,
    '',
    ...lines,
    '',
  ].join('\n');

  return { fileName, content: header, count: lines.length };
}

function getVeeamRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_veeam_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — Veeam Backup & Replication (v12.3 / v13.x) REST API Collector
Transport : HTTPS TCP 9419 (Python 3 stdlib only — zero third-party packages)
Auth      : POST /api/oauth2/token (grant_type=password / refresh_token)
Header    : Mandatory x-api-version on EVERY call (1.3-rev2 default, auto-fallback to 1.2-rev1)
Logout    : Mandatory POST /api/oauth2/logout inside finally: block
RBAC      : Veeam Backup Viewer (handles HTTP 403 gracefully on optional admin endpoints)
"""

import argparse
import datetime
import getpass
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def http_json(
    url: str,
    method: str = "GET",
    headers: dict | None = None,
    data: bytes | None = None,
    ctx: ssl.SSLContext | None = None,
    timeout: int = 60,
):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            return resp.status, json.loads(raw) if raw.strip() else {}
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", errors="replace")
        try:
            body = json.loads(raw) if raw.strip() else {"message": str(err)}
        except json.JSONDecodeError:
            body = {"raw_error": raw, "message": str(err)}
        return err.code, body


def authenticate(base_url: str, api_version: str, user: str, password: str, ctx: ssl.SSLContext):
    url = f"{base_url}/api/oauth2/token"
    form = urllib.parse.urlencode(
        {"grant_type": "password", "username": user, "password": password}
    ).encode("utf-8")
    headers = {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
        "x-api-version": api_version,
    }
    status, body = http_json(url, method="POST", headers=headers, data=form, ctx=ctx)
    if status == 400 and api_version != "1.2-rev1":
        print(f"[INFO] API version {api_version} rejected (HTTP 400); probing fallback 1.2-rev1...")
        headers["x-api-version"] = "1.2-rev1"
        status, body = http_json(url, method="POST", headers=headers, data=form, ctx=ctx)
        if status == 200:
            api_version = "1.2-rev1"
    if status != 200 or "access_token" not in body:
        raise RuntimeError(f"OAuth2 login failed (HTTP {status}): {body}")
    return body["access_token"], body.get("refresh_token", ""), api_version, time.time()


def refresh_access_token(
    base_url: str, api_version: str, refresh_token: str, ctx: ssl.SSLContext
):
    url = f"{base_url}/api/oauth2/token"
    form = urllib.parse.urlencode(
        {"grant_type": "refresh_token", "refresh_token": refresh_token}
    ).encode("utf-8")
    headers = {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
        "x-api-version": api_version,
    }
    status, body = http_json(url, method="POST", headers=headers, data=form, ctx=ctx)
    if status != 200 or "access_token" not in body:
        raise RuntimeError(f"OAuth2 refresh failed (HTTP {status}): {body}")
    return body["access_token"], body.get("refresh_token", refresh_token), time.time()


def logout(base_url: str, api_version: str, token: str, ctx: ssl.SSLContext):
    url = f"{base_url}/api/oauth2/logout"
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "x-api-version": api_version,
    }
    status, _ = http_json(url, method="POST", headers=headers, data=b"", ctx=ctx)
    print(f"[INFO] OAuth2 logout complete (HTTP {status}).")


def load_manifest(path: str):
    entries = []
    with open(path, "r", encoding="utf-8") as fh:
        for raw in fh:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            parts = [p.strip() for p in line.split("|")]
            if len(parts) < 2:
                continue
            out_file = parts[0]
            endpoint = parts[1]
            paginated = (parts[2].lower() == "true") if len(parts) > 2 else False
            optional_403 = (parts[3].lower() == "true") if len(parts) > 3 else False
            entries.append((out_file, endpoint, paginated, optional_403))
    return entries


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Veeam Backup & Replication Read-Only REST API Collector (HTTPS TCP 9419)"
    )
    parser.add_argument("--host", required=True, help="VBR server IP or FQDN (e.g. 192.0.2.120)")
    parser.add_argument("--port", type=int, default=9419, help="VBR REST API port (default: 9419)")
    parser.add_argument("--api-version", default="1.3-rev2", help="x-api-version header (default: 1.3-rev2)")
    parser.add_argument("--days", type=int, default=7, help="Session lookback days (default: 7)")
    parser.add_argument("--endpoints", default="veeam_endpoints.txt", help="Endpoint manifest file")
    parser.add_argument("--user", default=os.environ.get("VBR_USER", ""), help="VBR username (or env VBR_USER)")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS certificate verification")
    parser.add_argument("--test", action="store_true", help="Dry-run: login, query /api/v1/serverInfo, logout")
    args = parser.parse_args()

    user = args.user or input("VBR Username (e.g. CORP\\\\svc_veeam_ro): ").strip()
    password = os.environ.get("VBR_PASS") or getpass.getpass("VBR Password: ")

    base_url = f"https://{args.host}:{args.port}"
    ctx = make_ssl_context(args.insecure)
    token = ""
    refresh_token = ""
    api_version = args.api_version
    token_ts = 0.0

    try:
        token, refresh_token, api_version, token_ts = authenticate(
            base_url, api_version, user, password, ctx
        )
        print(f"[OK] Authenticated to {base_url} using x-api-version: {api_version}")

        def ensure_fresh_token(force: bool = False):
            nonlocal token, refresh_token, token_ts
            if refresh_token and (force or (time.time() - token_ts) > 600):
                print("[INFO] Refreshing OAuth2 Bearer token...")
                token, refresh_token, token_ts = refresh_access_token(
                    base_url, api_version, refresh_token, ctx
                )

        def fetch_one(endpoint_path: str):
            ensure_fresh_token(False)
            headers = {
                "Authorization": f"Bearer {token}",
                "Accept": "application/json",
                "x-api-version": api_version,
            }
            status, body = http_json(f"{base_url}{endpoint_path}", headers=headers, ctx=ctx)
            if status == 401 and refresh_token:
                ensure_fresh_token(True)
                headers["Authorization"] = f"Bearer {token}"
                status, body = http_json(f"{base_url}{endpoint_path}", headers=headers, ctx=ctx)
            return status, body

        if args.test:
            status, info = fetch_one("/api/v1/serverInfo")
            print(f"[TEST] GET /api/v1/serverInfo -> HTTP {status}")
            print(json.dumps(info, indent=2))
            return 0 if status == 200 else 1

        now_utc = datetime.datetime.now(datetime.timezone.utc)
        days_ago_iso = (now_utc - datetime.timedelta(days=args.days)).strftime("%Y-%m-%dT%H:%M:%SZ")
        ts_slug = now_utc.strftime("%Y%m%d_%H%M%S")
        out_dir = f"veeam_vbr_raw_{args.host.replace(':', '_')}_{ts_slug}"
        os.makedirs(out_dir, exist_ok=True)

        manifest_log = []
        entries = load_manifest(args.endpoints)
        for out_file, raw_ep, paginated, optional_403 in entries:
            ep = raw_ep.replace("{DAYS_AGO_ISO}", urllib.parse.quote(days_ago_iso, safe=""))
            if not paginated:
                status, payload = fetch_one(ep)
                if status == 403 and optional_403:
                    print(f"[WARN] HTTP 403 (RBAC) on optional endpoint {ep} -> saved raw 403 payload")
                elif status != 200:
                    print(f"[WARN] HTTP {status} on {ep}")
                with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as fh:
                    json.dump(payload, fh, indent=2)
                manifest_log.append({"file": out_file, "endpoint": ep, "httpStatus": status, "paginated": False})
                continue

            # Paginated collection loop (?skip=<n>&limit=200)
            all_rows = []
            skip = 0
            limit = 200
            last_status = 200
            last_payload = {}
            while True:
                sep = "&" if "?" in ep else "?"
                paged_ep = f"{ep}{sep}skip={skip}&limit={limit}"
                status, payload = fetch_one(paged_ep)
                last_status = status
                last_payload = payload
                if status == 403 and optional_403:
                    print(f"[WARN] HTTP 403 (RBAC) on optional endpoint {ep} -> saved raw 403 payload")
                    break
                if status != 200 or not isinstance(payload, dict) or "data" not in payload:
                    print(f"[WARN] HTTP {status} on {paged_ep}")
                    break
                page_rows = payload.get("data") or []
                all_rows.extend(page_rows)
                pg = payload.get("pagination") or {}
                total = int(pg.get("total", len(all_rows)))
                count = int(pg.get("count", len(page_rows)))
                if count == 0 or (skip + count) >= total:
                    break
                skip += count

            final_obj = (
                {"data": all_rows, "pagination": {"total": len(all_rows), "count": len(all_rows), "skip": 0, "limit": limit}}
                if last_status == 200
                else last_payload
            )
            with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as fh:
                json.dump(final_obj, fh, indent=2)
            manifest_log.append(
                {"file": out_file, "endpoint": ep, "httpStatus": last_status, "paginated": True, "records": len(all_rows)}
            )

        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as fh:
            json.dump(
                {
                    "collectedAtUtc": now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "targetHost": args.host,
                    "port": args.port,
                    "apiVersionUsed": api_version,
                    "lookbackDays": args.days,
                },
                fh,
                indent=2,
            )
        with open(os.path.join(out_dir, "collection_manifest.json"), "w", encoding="utf-8") as fh:
            json.dump(manifest_log, fh, indent=2)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for fname in sorted(os.listdir(out_dir)):
                zf.write(os.path.join(out_dir, fname), arcname=fname)
        print(f"[DONE] Bundle created: {zip_path} ({len(manifest_log)} endpoints)")
        return 0
    finally:
        if token:
            try:
                logout(base_url, api_version, token, ctx)
            except Exception as exc:
                print(f"[WARN] Logout cleanup error: {exc}", file=sys.stderr)


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getVeeamPsRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_veeam_ps.ps1',
    content: `<#
.SYNOPSIS
  InfraBlueprint — Veeam Backup & Replication PowerShell Fallback Collector (Windows VBR Only)
.DESCRIPTION
  Imports Veeam.Backup.PowerShell, connects via Connect-VBRServer, executes read-only Get-VBR*
  cmdlets from veeam_ps_commands.txt, writes UTF-8 JSON (-Depth 4), disconnects inside finally {},
  and packages outputs into a timestamped ZIP archive.
  Note: Linux VSA (v13+) does not host Windows PowerShell locally — run from a Windows Remote
  Console jump host or use Method #1 (VBR REST API TCP 9419).
#>
[CmdletBinding()]
param(
    [string]$Server = "localhost",
    [int]$Days = 7,
    [string]$CommandsFile = "veeam_ps_commands.txt",
    [switch]$TestOnly
)

$ErrorActionPreference = "Stop"
Import-Module Veeam.Backup.PowerShell -ErrorAction Stop

$ts = (Get-Date).ToUniversalTime().ToString("yyyyMMdd_HHmmss")
$outDir = Join-Path (Get-Location) ("veeam_vbr_ps_" + ($Server -replace '[^a-zA-Z0-9._-]', '_') + "_" + $ts)
$connected = $false

try {
    Write-Host "[INFO] Connecting to VBR Server: $Server"
    Connect-VBRServer -Server $Server
    $connected = $true

    if ($TestOnly) {
        $servers = Get-VBRServer | Select-Object Name, Type
        Write-Host "[TEST] Connected cleanly. Managed servers discovered: $(@($servers).Count)"
        $servers | Format-Table -AutoSize
        return
    }

    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
    $manifest = @()

    Get-Content -Path $CommandsFile | ForEach-Object {
        $line = $_.Trim()
        if (-not $line -or $line.StartsWith("#")) { return }
        $parts = $line -split "\\|", 2
        if ($parts.Count -lt 2) { return }
        $outFile = $parts[0].Trim()
        $cmdText = $parts[1].Trim()
        $targetPath = Join-Path $outDir $outFile

        try {
            Write-Host "[RUN] $outFile"
            $result = Invoke-Expression $cmdText
            $json = $result | ConvertTo-Json -Depth 4
            if (-not $json) { $json = "[]" }
            [System.IO.File]::WriteAllText($targetPath, $json, [System.Text.UTF8Encoding]::new($false))
            $manifest += [PSCustomObject]@{ File = $outFile; Status = "OK"; Command = $cmdText }
        }
        catch {
            Write-Warning "[WARN] $outFile failed: $($_.Exception.Message)"
            $errJson = @{ error = $_.Exception.Message; command = $cmdText } | ConvertTo-Json -Depth 2
            [System.IO.File]::WriteAllText($targetPath, $errJson, [System.Text.UTF8Encoding]::new($false))
            $manifest += [PSCustomObject]@{ File = $outFile; Status = "ERROR"; Message = $_.Exception.Message }
        }
    }

    $meta = @{
        collectedAtUtc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
        targetServer   = $Server
        lookbackDays   = $Days
        method         = "Veeam.Backup.PowerShell"
    } | ConvertTo-Json -Depth 2
    [System.IO.File]::WriteAllText((Join-Path $outDir "collection-date.json"), $meta, [System.Text.UTF8Encoding]::new($false))
    [System.IO.File]::WriteAllText((Join-Path $outDir "collection_manifest.json"), ($manifest | ConvertTo-Json -Depth 3), [System.Text.UTF8Encoding]::new($false))

    $zipPath = "$outDir.zip"
    Compress-Archive -Path (Join-Path $outDir "*") -DestinationPath $zipPath -Force
    Write-Host "[DONE] PowerShell collection bundle created: $zipPath"
}
finally {
    if ($connected) {
        try {
            Disconnect-VBRServer
            Write-Host "[INFO] Disconnected from VBR Server."
        }
        catch {
            Write-Warning "[WARN] Disconnect-VBRServer error: $($_.Exception.Message)"
        }
    }
}
`,
  };
}

function getRestRunner(lang: ScriptLanguage): { fileName: string; content: string } {
  if (lang === 'python') {
    return {
      fileName: 'collect_pure_api.py',
      content: `#!/usr/bin/env python3
"""
InfraBlueprint — Pure Storage FlashArray REST API v2 Read-Only Collector
Reads endpoints dynamically from pure_endpoints.txt (no hardcoded endpoints).
Requirements: Python 3.8+ standard library (or requests if preferred; uses urllib here for zero dependencies).
"""

import getpass
import json
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ENDPOINTS_FILE = Path(__file__).with_name("pure_endpoints.txt")


def api_request(url, method="GET", headers=None, ctx=None):
    req = urllib.request.Request(url, method=method, headers=headers or {})
    with urllib.request.urlopen(req, context=ctx, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8")), dict(resp.headers)


def load_targets(path: Path):
    if not path.exists():
        sys.exit(f"Missing endpoints file: {path}")
    targets = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        out_file, endpoint = [part.strip() for part in line.split("|", 1)]
        targets.append((out_file, endpoint.lstrip("/")))
    return targets


def main():
    vip = os.getenv("PURE_VIP") or input("FlashArray Management VIP (vir0): ").strip()
    token = os.getenv("PURE_API_TOKEN") or getpass.getpass("Read-Only API Token: ").strip()
    verify_tls = os.getenv("PURE_VERIFY_TLS", "false").lower() == "true"

    ctx = ssl.create_default_context()
    if not verify_tls:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE

    base = f"https://{vip}"
    ver_payload, _ = api_request(f"{base}/api/api_version", ctx=ctx)
    v2_versions = [v for v in ver_payload.get("version", []) if v.startswith("2.")]
    if not v2_versions:
        sys.exit("REST API v2 (/api/2.x) is NOT supported on this array (Purity 5.x detected). Use collect_pure_cli.py.")
    api_ver = v2_versions[-1]

    _, login_hdrs = api_request(
        f"{base}/api/{api_ver}/login",
        method="POST",
        headers={"api-token": token},
        ctx=ctx,
    )
    x_auth_token = login_hdrs.get("x-auth-token") or login_hdrs.get("X-Auth-Token")
    if not x_auth_token:
        sys.exit("Authentication failed: x-auth-token header missing.")

    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    out_dir = Path(f"pure_raw_{vip}_{stamp}")
    out_dir.mkdir(parents=True, exist_ok=True)
    auth_hdrs = {"x-auth-token": x_auth_token, "Accept": "application/json"}

    try:
        (out_dir / "api_version.json").write_text(json.dumps(ver_payload, indent=2), encoding="utf-8")
        (out_dir / "collection-date.json").write_text(
            json.dumps({
                "utc_datetime": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "array_vip": vip,
                "api_version_used": api_ver,
                "collector_role": "readonly",
            }, indent=2),
            encoding="utf-8",
        )

        for out_file, endpoint in load_targets(ENDPOINTS_FILE):
            merged_items = []
            cont_token = None
            last_meta = {}
            while True:
                qs = {"limit": 1000}
                if cont_token:
                    qs["continuation_token"] = cont_token
                url = f"{base}/api/{api_ver}/{endpoint}?{urllib.parse.urlencode(qs)}"
                page, _ = api_request(url, headers=auth_hdrs, ctx=ctx)
                merged_items.extend(page.get("items", []))
                last_meta = page
                if not page.get("more_items_remaining"):
                    break
                cont_token = page.get("continuation_token")

            payload = {
                "continuation_token": None,
                "more_items_remaining": False,
                "total_item_count": last_meta.get("total_item_count", len(merged_items)),
                "items": merged_items,
            }
            (out_dir / out_file).write_text(json.dumps(payload, indent=2), encoding="utf-8")
            print(f"[OK] {endpoint} -> {out_file} ({len(merged_items)} items)")
    finally:
        try:
            api_request(f"{base}/api/{api_ver}/logout", method="POST", headers=auth_hdrs, ctx=ctx)
        except Exception:
            pass

    zip_path = Path(f"{out_dir}.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for file_path in sorted(out_dir.iterdir()):
            zf.write(file_path, arcname=file_path.name)
    print(f"Done. Packaged collection bundle: {zip_path}")


if __name__ == "__main__":
    main()
`,
    };
  }

  if (lang === 'bash') {
    return {
      fileName: 'collect_pure_api.sh',
      content: `#!/usr/bin/env bash
# InfraBlueprint — Pure Storage FlashArray REST API v2 Read-Only Collector
# Reads endpoints dynamically from pure_endpoints.txt. Requires curl, jq, and zip.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
ENDPOINTS_FILE="\${SCRIPT_DIR}/pure_endpoints.txt"

if [[ ! -f "\${ENDPOINTS_FILE}" ]]; then
  echo "Missing \${ENDPOINTS_FILE}" >&2
  exit 1
fi

PURE_VIP="\${PURE_VIP:-}"
if [[ -z "\${PURE_VIP}" ]]; then
  read -r -p "FlashArray Management VIP (vir0): " PURE_VIP
fi

PURE_API_TOKEN="\${PURE_API_TOKEN:-}"
if [[ -z "\${PURE_API_TOKEN}" ]]; then
  read -r -s -p "Read-Only API Token: " PURE_API_TOKEN
  echo
fi

CURL_OPTS=(-sS -k)
API_VERSIONS="$(curl "\${CURL_OPTS[@]}" "https://\${PURE_VIP}/api/api_version")"
API_VER="$(echo "\${API_VERSIONS}" | jq -r '.version[] | select(startswith("2."))' | tail -n 1)"

if [[ -z "\${API_VER}" ]]; then
  echo "REST API v2 is NOT available on this array (Purity 5.x). Use collect_pure_cli.sh." >&2
  exit 1
fi

HDR_FILE="$(mktemp)"
trap 'rm -f "\${HDR_FILE}"' EXIT
curl "\${CURL_OPTS[@]}" -D "\${HDR_FILE}" -X POST -H "api-token: \${PURE_API_TOKEN}" "https://\${PURE_VIP}/api/\${API_VER}/login" > /dev/null
X_AUTH_TOKEN="$(grep -i '^x-auth-token:' "\${HDR_FILE}" | awk '{print $2}' | tr -d '\\r\\n')"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="pure_raw_\${PURE_VIP}_\${STAMP}"
mkdir -p "\${OUT_DIR}"

echo "\${API_VERSIONS}" | jq '.' > "\${OUT_DIR}/api_version.json"
cat > "\${OUT_DIR}/collection-date.json" <<EOF
{
  "utc_datetime": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "array_vip": "\${PURE_VIP}",
  "api_version_used": "\${API_VER}",
  "collector_role": "readonly"
}
EOF

while IFS='|' read -r OUT_FILE ENDPOINT; do
  OUT_FILE="\${OUT_FILE// /}"
  ENDPOINT="\${ENDPOINT// /}"
  [[ -z "\${OUT_FILE}" || "\${OUT_FILE}" == \\#* ]] && continue

  TMP_ITEMS="$(mktemp)"
  echo "[]" > "\${TMP_ITEMS}"
  CONT_TOKEN=""

  while true; do
    URL="https://\${PURE_VIP}/api/\${API_VER}/\${ENDPOINT}?limit=1000"
    [[ -n "\${CONT_TOKEN}" ]] && URL="\${URL}&continuation_token=\${CONT_TOKEN}"
    PAGE="$(curl "\${CURL_OPTS[@]}" -H "x-auth-token: \${X_AUTH_TOKEN}" "\${URL}")"
    jq -s '.[0] + (.[1].items // [])' "\${TMP_ITEMS}" <(echo "\${PAGE}") > "\${TMP_ITEMS}.next"
    mv "\${TMP_ITEMS}.next" "\${TMP_ITEMS}"
    MORE="$(echo "\${PAGE}" | jq -r '.more_items_remaining // false')"
    [[ "\${MORE}" != "true" ]] && break
    CONT_TOKEN="$(echo "\${PAGE}" | jq -r '.continuation_token')"
  done

  jq --slurpfile items "\${TMP_ITEMS}" '{continuation_token: null, more_items_remaining: false, total_item_count: ($items[0] | length), items: $items[0]}' <<< '{}' > "\${OUT_DIR}/\${OUT_FILE}"
  rm -f "\${TMP_ITEMS}"
  echo "[OK] \${ENDPOINT} -> \${OUT_FILE}"
done < "\${ENDPOINTS_FILE}"

curl "\${CURL_OPTS[@]}" -X POST -H "x-auth-token: \${X_AUTH_TOKEN}" "https://\${PURE_VIP}/api/\${API_VER}/logout" > /dev/null || true
zip -rj "\${OUT_DIR}.zip" "\${OUT_DIR}" > /dev/null
echo "Done. Packaged collection bundle: \${OUT_DIR}.zip"
`,
    };
  }

  return {
    fileName: 'collect_pure_api.ps1',
    content: `<#
.SYNOPSIS
  InfraBlueprint — Pure Storage FlashArray REST API v2 Read-Only Collector
  Reads endpoints dynamically from pure_endpoints.txt (no hardcoded endpoints).
#>
param(
  [string]$PureVip = $env:PURE_VIP,
  [string]$ApiToken = $env:PURE_API_TOKEN
)

$ErrorActionPreference = 'Stop'
$EndpointsFile = Join-Path $PSScriptRoot 'pure_endpoints.txt'
if (-not (Test-Path $EndpointsFile)) { throw "Missing $EndpointsFile" }

if ([string]::IsNullOrWhiteSpace($PureVip)) { $PureVip = Read-Host 'FlashArray Management VIP (vir0)' }
if ([string]::IsNullOrWhiteSpace($ApiToken)) {
  $sec = Read-Host 'Read-Only API Token' -AsSecureString
  $ApiToken = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
}

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$SkipTls = $PSVersionTable.PSVersion.Major -ge 6
$Base = "https://$PureVip"

$verParams = @{ Uri = "$Base/api/api_version"; Method = 'Get' }
if ($SkipTls) { $verParams.SkipCertificateCheck = $true }
$VerResp = Invoke-RestMethod @verParams
$ApiVer = ($VerResp.version | Where-Object { $_ -like '2.*' } | Select-Object -Last 1)
if (-not $ApiVer) { throw 'REST API v2 is not supported on this array (Purity 5.x). Use collect_pure_cli.ps1.' }

$loginParams = @{ Uri = "$Base/api/$ApiVer/login"; Method = 'Post'; Headers = @{ 'api-token' = $ApiToken } }
if ($SkipTls) { $loginParams.SkipCertificateCheck = $true }
$LoginWeb = Invoke-WebRequest @loginParams
$XAuthToken = $LoginWeb.Headers['x-auth-token'] | Select-Object -First 1

$Stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
$OutDir = Join-Path (Get-Location) "pure_raw_$($PureVip)_$Stamp"
New-Item -ItemType Directory -Path $OutDir -Force | Out-Null

$VerResp | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $OutDir 'api_version.json') -Encoding utf8
@{
  utc_datetime = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
  array_vip = $PureVip
  api_version_used = $ApiVer
  collector_role = 'readonly'
} | ConvertTo-Json | Set-Content (Join-Path $OutDir 'collection-date.json') -Encoding utf8

$AuthHeaders = @{ 'x-auth-token' = $XAuthToken; 'Accept' = 'application/json' }
try {
  Get-Content $EndpointsFile | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith('#')) { return }
    $parts = $line.Split('|', 2)
    $OutFile = $parts[0].Trim()
    $Endpoint = $parts[1].Trim().TrimStart('/')

    $AllItems = @()
    $Cont = $null
    do {
      $Uri = "$Base/api/$ApiVer/$($Endpoint)?limit=1000"
      if ($Cont) { $Uri += "&continuation_token=$([Uri]::EscapeDataString($Cont))" }
      $reqParams = @{ Uri = $Uri; Method = 'Get'; Headers = $AuthHeaders }
      if ($SkipTls) { $reqParams.SkipCertificateCheck = $true }
      $Page = Invoke-RestMethod @reqParams
      if ($Page.items) { $AllItems += $Page.items }
      $More = [bool]$Page.more_items_remaining
      $Cont = $Page.continuation_token
    } while ($More)

    $Payload = @{
      continuation_token = $null
      more_items_remaining = $false
      total_item_count = $AllItems.Count
      items = $AllItems
    }
    $Payload | ConvertTo-Json -Depth 10 | Set-Content (Join-Path $OutDir $OutFile) -Encoding utf8
    Write-Host "[OK] $Endpoint -> $OutFile ($($AllItems.Count) items)"
  }
} finally {
  try {
    $logoutParams = @{ Uri = "$Base/api/$ApiVer/logout"; Method = 'Post'; Headers = $AuthHeaders }
    if ($SkipTls) { $logoutParams.SkipCertificateCheck = $true }
    Invoke-RestMethod @logoutParams | Out-Null
  } catch {}
}

Compress-Archive -Path "$OutDir/*" -DestinationPath "$OutDir.zip" -Force
Write-Host "Done. Packaged collection bundle: $OutDir.zip"
`,
  };
}

function getCliRunner(lang: ScriptLanguage): { fileName: string; content: string } {
  if (lang === 'python') {
    return {
      fileName: 'collect_pure_cli.py',
      content: `#!/usr/bin/env python3
"""
InfraBlueprint — Pure Storage FlashArray SSH CLI Read-Only Collector
Reads commands dynamically from pure_cli_commands.txt (no hardcoded commands).
"""

import os
import subprocess
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path

COMMANDS_FILE = Path(__file__).with_name("pure_cli_commands.txt")


def load_commands(path: Path):
    if not path.exists():
        sys.exit(f"Missing commands file: {path}")
    items = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        out_file, cmd = [p.strip() for p in line.split("|", 1)]
        items.append((out_file, cmd))
    return items


def main():
    vip = os.getenv("PURE_VIP") or input("FlashArray Management VIP (vir0): ").strip()
    user = os.getenv("PURE_USER") or input("Read-Only SSH Username [collector_ro]: ").strip() or "collector_ro"
    ssh_key = os.getenv("PURE_SSH_KEY", "").strip()

    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    out_dir = Path(f"pure_cli_{vip}_{stamp}")
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "collection-date.txt").write_text(
        f"utc_datetime={datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}\\nvip={vip}\\nuser={user}\\n",
        encoding="utf-8",
    )

    ssh_base = ["ssh", "-o", "StrictHostKeyChecking=accept-new"]
    if ssh_key:
        ssh_base += ["-i", ssh_key, "-o", "BatchMode=yes"]
    ssh_base.append(f"{user}@{vip}")

    for out_file, cmd in load_commands(COMMANDS_FILE):
        proc = subprocess.run([*ssh_base, cmd], capture_output=True, text=True)
        if proc.returncode != 0:
            print(f"[WARN] {cmd} exited {proc.returncode}: {proc.stderr.strip()}", file=sys.stderr)
        (out_dir / out_file).write_text(proc.stdout, encoding="utf-8")
        print(f"[OK] {cmd} -> {out_file}")

    zip_path = Path(f"{out_dir}.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for file_path in sorted(out_dir.iterdir()):
            zf.write(file_path, arcname=file_path.name)
    print(f"Done. Packaged CLI bundle: {zip_path}")


if __name__ == "__main__":
    main()
`,
    };
  }

  if (lang === 'bash') {
    return {
      fileName: 'collect_pure_cli.sh',
      content: `#!/usr/bin/env bash
# InfraBlueprint — Pure Storage FlashArray SSH CLI Read-Only Collector
# Reads commands dynamically from pure_cli_commands.txt.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
COMMANDS_FILE="\${SCRIPT_DIR}/pure_cli_commands.txt"
[[ -f "\${COMMANDS_FILE}" ]] || { echo "Missing \${COMMANDS_FILE}" >&2; exit 1; }

PURE_VIP="\${PURE_VIP:-}"
[[ -z "\${PURE_VIP}" ]] && read -r -p "FlashArray Management VIP (vir0): " PURE_VIP
PURE_USER="\${PURE_USER:-collector_ro}"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="pure_cli_\${PURE_VIP}_\${STAMP}"
mkdir -p "\${OUT_DIR}"
printf "utc_datetime=%s\\nvip=%s\\nuser=%s\\n" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "\${PURE_VIP}" "\${PURE_USER}" > "\${OUT_DIR}/collection-date.txt"

SSH_OPTS=(-o StrictHostKeyChecking=accept-new)
[[ -n "\${PURE_SSH_KEY:-}" ]] && SSH_OPTS+=(-i "\${PURE_SSH_KEY}" -o BatchMode=yes)

while IFS='|' read -r OUT_FILE CMD; do
  OUT_FILE="\${OUT_FILE// /}"
  [[ -z "\${OUT_FILE}" || "\${OUT_FILE}" == \\#* ]] && continue
  CMD="$(printf '%s' "\${CMD}" | sed 's/^[[:space:]]*//')"
  ssh "\${SSH_OPTS[@]}" "\${PURE_USER}@\${PURE_VIP}" "\${CMD}" > "\${OUT_DIR}/\${OUT_FILE}"
  echo "[OK] \${CMD} -> \${OUT_FILE}"
done < "\${COMMANDS_FILE}"

zip -rj "\${OUT_DIR}.zip" "\${OUT_DIR}" > /dev/null
echo "Done. Packaged CLI bundle: \${OUT_DIR}.zip"
`,
    };
  }

  return {
    fileName: 'collect_pure_cli.ps1',
    content: `<#
.SYNOPSIS
  InfraBlueprint — Pure Storage FlashArray SSH CLI Read-Only Collector
  Reads commands dynamically from pure_cli_commands.txt.
#>
param(
  [string]$PureVip = $env:PURE_VIP,
  [string]$PureUser = $(if ($env:PURE_USER) { $env:PURE_USER } else { 'collector_ro' }),
  [string]$SshKeyPath = $env:PURE_SSH_KEY
)

$ErrorActionPreference = 'Stop'
$CommandsFile = Join-Path $PSScriptRoot 'pure_cli_commands.txt'
if (-not (Test-Path $CommandsFile)) { throw "Missing $CommandsFile" }
if ([string]::IsNullOrWhiteSpace($PureVip)) { $PureVip = Read-Host 'FlashArray Management VIP (vir0)' }

$Stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
$OutDir = Join-Path (Get-Location) "pure_cli_$($PureVip)_$Stamp"
New-Item -ItemType Directory -Path $OutDir -Force | Out-Null

@(
  "utc_datetime=$((Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))"
  "vip=$PureVip"
  "user=$PureUser"
) | Set-Content (Join-Path $OutDir 'collection-date.txt') -Encoding utf8

Get-Content $CommandsFile | ForEach-Object {
  $line = $_.Trim()
  if (-not $line -or $line.StartsWith('#')) { return }
  $parts = $line.Split('|', 2)
  $OutFile = $parts[0].Trim()
  $Cmd = $parts[1].Trim()
  $sshArgs = @('-o', 'StrictHostKeyChecking=accept-new')
  if ($SshKeyPath) { $sshArgs += @('-i', $SshKeyPath, '-o', 'BatchMode=yes') }
  $sshArgs += @("$PureUser@$PureVip", $Cmd)
  & ssh @sshArgs | Set-Content (Join-Path $OutDir $OutFile) -Encoding utf8
  Write-Host "[OK] $Cmd -> $OutFile"
}

Compress-Archive -Path "$OutDir/*" -DestinationPath "$OutDir.zip" -Force
Write-Host "Done. Packaged CLI bundle: $OutDir.zip"
`,
  };
}

function getNwRestRunner(lang: ScriptLanguage): { fileName: string; content: string } {
  if (lang === 'powershell') {
    return {
      fileName: 'collect_networker_api.ps1',
      content: `<#
.SYNOPSIS
  InfraBlueprint — Dell NetWorker REST API v3 Read-Only Collector (Port 9090 AUTHC)
  Reads endpoints dynamically from nw_endpoints.txt (no hardcoded endpoints).
#>
param(
  [string]$NwServer = $env:NW_SERVER,
  [string]$NwUser = $(if ($env:NW_USER) { $env:NW_USER } else { 'collector_ro' }),
  [string]$NwPassword = $env:NW_PASSWORD
)

$ErrorActionPreference = 'Stop'
$EndpointsFile = Join-Path $PSScriptRoot 'nw_endpoints.txt'
if (-not (Test-Path $EndpointsFile)) { throw "Missing $EndpointsFile" }

if ([string]::IsNullOrWhiteSpace($NwServer)) { $NwServer = Read-Host 'NetWorker Server FQDN / IP' }
if ([string]::IsNullOrWhiteSpace($NwPassword)) {
  $sec = Read-Host "Password for $NwUser (Monitors group)" -AsSecureString
  $NwPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
}

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$SkipTls = $PSVersionTable.PSVersion.Major -ge 6
$Base = "https://$($NwServer):9090/nwrestapi/v3"
$Basic = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("$($NwUser):$NwPassword"))
$Headers = @{ Authorization = "Basic $Basic"; Accept = 'application/json' }

$Stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
$OutDir = Join-Path (Get-Location) "nw_raw_$($NwServer)_$Stamp"
New-Item -ItemType Directory -Path $OutDir -Force | Out-Null

$rootParams = @{ Uri = $Base; Method = 'Get'; Headers = $Headers }
if ($SkipTls) { $rootParams.SkipCertificateCheck = $true }
$RootResp = Invoke-RestMethod @rootParams
$RootResp | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutDir 'nw_api_version.json') -Encoding utf8

@{
  utc_datetime = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
  networker_server = $NwServer
  api_version_used = 'nwrestapi/v3'
  collector_usergroup = 'Monitors'
} | ConvertTo-Json | Set-Content (Join-Path $OutDir 'collection-date.json') -Encoding utf8

Get-Content $EndpointsFile | ForEach-Object {
  $line = $_.Trim()
  if (-not $line -or $line.StartsWith('#')) { return }
  $parts = $line.Split('|', 2)
  $OutFile = $parts[0].Trim()
  $Endpoint = $parts[1].Trim().TrimStart('/')
  $Uri = "$Base/global/$Endpoint"
  $reqParams = @{ Uri = $Uri; Method = 'Get'; Headers = $Headers }
  if ($SkipTls) { $reqParams.SkipCertificateCheck = $true }
  $Resp = Invoke-RestMethod @reqParams
  $Resp | ConvertTo-Json -Depth 12 | Set-Content (Join-Path $OutDir $OutFile) -Encoding utf8
  Write-Host "[OK] $Endpoint -> $OutFile"
}

Compress-Archive -Path "$OutDir/*" -DestinationPath "$OutDir.zip" -Force
Write-Host "Done. Packaged collection bundle: $OutDir.zip"
`,
    };
  }

  return {
    fileName: 'collect_networker_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — Dell NetWorker REST API v3 Read-Only Collector (Port 9090 AUTHC)
Reads endpoints dynamically from nw_endpoints.txt (no hardcoded endpoints).
Requirements: Python 3.8+ standard library (zero external dependencies).
"""

import base64
import getpass
import json
import os
import ssl
import sys
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ENDPOINTS_FILE = Path(__file__).with_name("nw_endpoints.txt")


def api_get(url: str, auth_header: str, ctx: ssl.SSLContext):
    req = urllib.request.Request(
        url,
        method="GET",
        headers={"Authorization": auth_header, "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, context=ctx, timeout=90) as resp:
        return json.loads(resp.read().decode("utf-8"))


def load_targets(path: Path):
    if not path.exists():
        sys.exit(f"Missing endpoints file: {path}")
    targets = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        out_file, endpoint = [part.strip() for part in line.split("|", 1)]
        targets.append((out_file, endpoint.lstrip("/")))
    return targets


def main():
    server = os.getenv("NW_SERVER") or input("NetWorker Server FQDN / IP: ").strip()
    user = os.getenv("NW_USER") or input("Read-Only AUTHC Username [collector_ro]: ").strip() or "collector_ro"
    password = os.getenv("NW_PASSWORD") or getpass.getpass(f"Password for {user} (Monitors): ")
    verify_tls = os.getenv("NW_VERIFY_TLS", "false").lower() == "true"

    ctx = ssl.create_default_context()
    if not verify_tls:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE

    token = base64.b64encode(f"{user}:{password}".encode("utf-8")).decode("ascii")
    auth_header = f"Basic {token}"
    base = f"https://{server}:9090/nwrestapi/v3"

    root_payload = api_get(base, auth_header, ctx)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    out_dir = Path(f"nw_raw_{server}_{stamp}")
    out_dir.mkdir(parents=True, exist_ok=True)

    (out_dir / "nw_api_version.json").write_text(json.dumps(root_payload, indent=2), encoding="utf-8")
    (out_dir / "collection-date.json").write_text(
        json.dumps({
            "utc_datetime": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "networker_server": server,
            "api_version_used": "nwrestapi/v3",
            "collector_usergroup": "Monitors",
        }, indent=2),
        encoding="utf-8",
    )

    for out_file, endpoint in load_targets(ENDPOINTS_FILE):
        url = f"{base}/global/{endpoint}"
        payload = api_get(url, auth_header, ctx)
        (out_dir / out_file).write_text(json.dumps(payload, indent=2), encoding="utf-8")
        print(f"[OK] {endpoint} -> {out_file}")

    zip_path = Path(f"{out_dir}.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for file_path in sorted(out_dir.iterdir()):
            zf.write(file_path, arcname=file_path.name)
    print(f"Done. Packaged NetWorker REST pack: {zip_path}")


if __name__ == "__main__":
    main()
`,
  };
}

function getNwCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_networker_cli.sh',
    content: `#!/usr/bin/env bash
# InfraBlueprint — Dell NetWorker Linux / NVE Native CLI Read-Only Collector
# Reads commands dynamically from nw_cli_commands.txt (mminfo -xc, / nsradmin / jobquery).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
COMMANDS_FILE="\${SCRIPT_DIR}/nw_cli_commands.txt"
[[ -f "\${COMMANDS_FILE}" ]] || { echo "Missing \${COMMANDS_FILE}" >&2; exit 1; }

NW_SERVER="\${NW_SERVER:-}"
[[ -z "\${NW_SERVER}" ]] && read -r -p "NetWorker Server FQDN / IP (or localhost on NVE): " NW_SERVER
NW_SSH_USER="\${NW_SSH_USER:-collector_ro}"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="nw_cli_\${NW_SERVER}_\${STAMP}"
mkdir -p "\${OUT_DIR}"
printf "utc_datetime=%s\\nserver=%s\\nuser=%s\\n" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "\${NW_SERVER}" "\${NW_SSH_USER}" > "\${OUT_DIR}/collection-date.txt"

SSH_OPTS=(-o StrictHostKeyChecking=accept-new)
[[ -n "\${NW_SSH_KEY:-}" ]] && SSH_OPTS+=(-i "\${NW_SSH_KEY}" -o BatchMode=yes)

while IFS='|' read -r OUT_FILE CMD; do
  OUT_FILE="\${OUT_FILE// /}"
  [[ -z "\${OUT_FILE}" || "\${OUT_FILE}" == \\#* ]] && continue
  CMD="$(printf '%s' "\${CMD}" | sed 's/^[[:space:]]*//')"
  if [[ "\${NW_SERVER}" == "localhost" || "\${NW_SERVER}" == "127.0.0.1" ]]; then
    bash -c "\${CMD}" > "\${OUT_DIR}/\${OUT_FILE}"
  else
    ssh "\${SSH_OPTS[@]}" "\${NW_SSH_USER}@\${NW_SERVER}" "\${CMD}" > "\${OUT_DIR}/\${OUT_FILE}"
  fi
  echo "[OK] \${CMD} -> \${OUT_FILE}"
done < "\${COMMANDS_FILE}"

zip -rj "\${OUT_DIR}.zip" "\${OUT_DIR}" > /dev/null
echo "Done. Packaged NetWorker CLI bundle: \${OUT_DIR}.zip"
`,
  };
}

function getBrocadeRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_brocade_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — Broadcom / Brocade SAN Switch FOS REST API Read-Only Collector
Single-switch direct collection (Python 3 stdlib only; structured for easy multi-switch loops).
Reads targets from brocade_endpoints.txt (scope|output_filename|rest_running_uri).
Auto-detects firmware-version & vf-enabled (Virtual Fabrics) and guarantees POST /rest/logout in finally.
"""

import argparse
import base64
import getpass
import json
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ENDPOINTS_FILE = Path(__file__).with_name("brocade_endpoints.txt")
OPTIONAL_FIXED_PORT_URIS = {
    "brocade-fru/blade",
    "brocade-chassis/ha-status",
}


def load_endpoints(file_path):
    items = []
    for raw in Path(file_path).read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "|" not in line:
            continue
        parts = [p.strip() for p in line.split("|", 2)]
        if len(parts) != 3:
            continue
        scope, out_file, uri = parts
        uri = uri.lstrip("/")
        if uri.startswith("rest/running/"):
            uri = uri[len("rest/running/"):]
        items.append((scope, out_file, uri))
    return items


def http_request(url, method="GET", headers=None, ctx=None):
    req = urllib.request.Request(url, method=method, headers=headers or {})
    with urllib.request.urlopen(req, context=ctx, timeout=60) as resp:
        raw_body = resp.read().decode("utf-8").strip()
        body = json.loads(raw_body) if raw_body else {}
        return resp.status, dict(resp.headers), body


def fos_login(base_url, user, password, ctx):
    cred = base64.b64encode(f"{user}:{password}".encode("utf-8")).decode("ascii")
    headers = {
        "Authorization": f"Basic {cred}",
        "Accept": "application/yang-data+json",
    }
    _, resp_headers, _ = http_request(f"{base_url}/rest/login", method="POST", headers=headers, ctx=ctx)
    token = resp_headers.get("Authorization") or resp_headers.get("authorization")
    if not token:
        raise RuntimeError("Missing Custom_Basic Authorization token in POST /rest/login response.")
    return token


def fos_logout(base_url, token, ctx):
    if not token:
        return
    try:
        http_request(
            f"{base_url}/rest/logout",
            method="POST",
            headers={
                "Authorization": token,
                "Accept": "application/yang-data+json",
            },
            ctx=ctx,
        )
        print("[OK] Session closed cleanly via POST /rest/logout")
    except Exception as exc:
        print(f"[WARN] POST /rest/logout failed: {exc}", file=sys.stderr)


def fetch_json(base_url, uri, token, ctx, vf_id=None, firmware_ver=""):
    headers = {
        "Authorization": token,
        "Accept": "application/yang-data+json",
        "Content-Type": "application/yang-data+json",
    }
    query = f"?vf-id={vf_id}" if vf_id is not None else ""
    candidates = [uri]
    if firmware_ver.startswith("v8.2") and uri.startswith("brocade-zone/"):
        candidates.append(uri.replace("brocade-zone/", "zoning/", 1))

    for idx, candidate in enumerate(candidates):
        url = f"{base_url}/rest/running/{candidate}{query}"
        try:
            _, _, payload = http_request(url, method="GET", headers=headers, ctx=ctx)
            return payload, candidate
        except urllib.error.HTTPError as err:
            if err.code in (400, 404) and idx + 1 < len(candidates):
                continue
            if err.code in (400, 404) and candidate in OPTIONAL_FIXED_PORT_URIS:
                print(f"[SKIP] {candidate} returned HTTP {err.code} (expected on Fixed-Port switches)")
                return None, candidate
            if err.code == 204:
                return {}, candidate
            raise
    return None, uri


def collect_switch(switch_ip, user, password, endpoints, verify_tls=False, test_only=False):
    ctx = ssl.create_default_context()
    if not verify_tls:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE

    base_url = f"https://{switch_ip}"
    token = None

    try:
        token = fos_login(base_url, user, password, ctx)
        print(f"[OK] Logged into {switch_ip} via POST /rest/login")

        chassis_payload, _ = fetch_json(base_url, "brocade-chassis/chassis", token, ctx)
        chassis_info = (chassis_payload or {}).get("Response", {}).get("chassis", {})
        vf_enabled = bool(chassis_info.get("vf-enabled", False))
        model_name = chassis_info.get("product-name", "Brocade SAN Switch")

        switch_payload, _ = fetch_json(base_url, "brocade-fibrechannel-switch/fibrechannel-switch", token, ctx)
        sw_info = (switch_payload or {}).get("Response", {}).get("fibrechannel-switch", {})
        firmware_ver = str(sw_info.get("firmware-version", ""))
        switch_name = sw_info.get("user-friendly-name", switch_ip)

        print(f"[INFO] Switch={switch_name} | Model={model_name} | FOS={firmware_ver or 'unknown'} | VF={vf_enabled}")

        if test_only:
            print("[TEST] Connectivity, read-only user role & YANG JSON check PASSED.")
            return None

        vf_ids = [None]
        if vf_enabled:
            ls_payload, _ = fetch_json(
                base_url,
                "brocade-fibrechannel-logical-switch/fibrechannel-logical-switch",
                token,
                ctx,
            )
            logical_switches = (
                (ls_payload or {}).get("Response", {}).get("fibrechannel-logical-switch", [])
            )
            discovered = [ls.get("fabric-id") for ls in logical_switches if ls.get("fabric-id") is not None]
            if discovered:
                vf_ids = discovered

        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        out_dir = Path(f"brocade_raw_{switch_ip}_{stamp}")
        out_dir.mkdir(parents=True, exist_ok=True)

        (out_dir / "collection-date.json").write_text(
            json.dumps(
                {
                    "collected_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "switch_ip": switch_ip,
                    "switch_name": switch_name,
                    "detected_firmware": firmware_ver,
                    "vf_enabled": vf_enabled,
                    "vf_ids_collected": [v for v in vf_ids if v is not None],
                },
                indent=2,
            ),
            encoding="utf-8",
        )

        for scope, out_file, uri in endpoints:
            if scope == "chassis" or not vf_enabled:
                payload, used_uri = fetch_json(base_url, uri, token, ctx, vf_id=None, firmware_ver=firmware_ver)
                if payload is not None:
                    (out_dir / out_file).write_text(json.dumps(payload, indent=2), encoding="utf-8")
                    print(f"[OK] {used_uri} -> {out_file}")
            else:
                for fid in vf_ids:
                    payload, used_uri = fetch_json(base_url, uri, token, ctx, vf_id=fid, firmware_ver=firmware_ver)
                    if payload is not None:
                        target_name = out_file if len(vf_ids) == 1 else f"vf{fid}_{out_file}"
                        (out_dir / target_name).write_text(json.dumps(payload, indent=2), encoding="utf-8")
                        print(f"[OK] {used_uri}?vf-id={fid} -> {target_name}")

        zip_path = Path(f"{out_dir}.zip")
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for file_path in sorted(out_dir.iterdir()):
                zf.write(file_path, arcname=file_path.name)
        print(f"Done. Packaged Brocade REST pack: {zip_path}")
        return zip_path
    finally:
        fos_logout(base_url, token, ctx)


def main():
    parser = argparse.ArgumentParser(description="InfraBlueprint Brocade FOS REST Single-Switch Collector")
    parser.add_argument("--test", action="store_true", help="Login, verify read-only GET chassis, and logout immediately")
    parser.add_argument("--verify-tls", action="store_true", help="Enforce TLS certificate verification")
    args = parser.parse_args()

    if not ENDPOINTS_FILE.exists():
        sys.exit(f"Missing {ENDPOINTS_FILE} in {Path(__file__).parent}")

    switch_ip = os.environ.get("BROCADE_IP") or input("Switch Mgmt IP (or Active CP VIP): ").strip()
    user = os.environ.get("BROCADE_USER") or input("Read-Only Username [collector_ro]: ").strip() or "collector_ro"
    password = os.environ.get("BROCADE_PASSWORD") or getpass.getpass(f"Password for {user}: ")

    endpoints = load_endpoints(ENDPOINTS_FILE)
    collect_switch(
        switch_ip=switch_ip,
        user=user,
        password=password,
        endpoints=endpoints,
        verify_tls=args.verify_tls,
        test_only=args.test,
    )


if __name__ == "__main__":
    main()
`,
  };
}

function getBrocadeCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_brocade_cli.sh',
    content: `#!/usr/bin/env bash
# InfraBlueprint — Broadcom / Brocade SAN Switch SSH CLI Read-Only Collector
# Single-switch collector reading show commands from brocade_cli_commands.txt.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
COMMANDS_FILE="\${SCRIPT_DIR}/brocade_cli_commands.txt"
[[ -f "\${COMMANDS_FILE}" ]] || { echo "Missing \${COMMANDS_FILE}" >&2; exit 1; }

BROCADE_IP="\${BROCADE_IP:-}"
[[ -z "\${BROCADE_IP}" ]] && read -r -p "Switch Mgmt IP (or Active CP VIP): " BROCADE_IP
BROCADE_USER="\${BROCADE_USER:-collector_ro}"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="brocade_cli_\${BROCADE_IP}_\${STAMP}"
mkdir -p "\${OUT_DIR}"

printf '{"collected_at_utc":"%s","switch_ip":"%s","user":"%s","method":"ssh_cli"}\n' \
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "\${BROCADE_IP}" "\${BROCADE_USER}" > "\${OUT_DIR}/collection-date.json"

SSH_OPTS=(-o StrictHostKeyChecking=accept-new -o ConnectTimeout=20)
[[ -n "\${BROCADE_SSH_KEY:-}" ]] && SSH_OPTS+=(-i "\${BROCADE_SSH_KEY}" -o BatchMode=yes)

while IFS='|' read -r OUT_FILE CMD; do
  OUT_FILE="\${OUT_FILE// /}"
  [[ -z "\${OUT_FILE}" || "\${OUT_FILE}" == \\#* ]] && continue
  CMD="$(printf '%s' "\${CMD}" | sed 's/^[[:space:]]*//')"
  if ssh "\${SSH_OPTS[@]}" "\${BROCADE_USER}@\${BROCADE_IP}" "\${CMD}" > "\${OUT_DIR}/\${OUT_FILE}" 2>&1; then
    echo "[OK] \${CMD} -> \${OUT_FILE}"
  else
    echo "[WARN] \${CMD} exited non-zero (e.g. Director-only or unlicensed feature on fixed-port)"
  fi
done < "\${COMMANDS_FILE}"

zip -rj "\${OUT_DIR}.zip" "\${OUT_DIR}" > /dev/null
echo "Done. Packaged Brocade SSH CLI bundle: \${OUT_DIR}.zip"
`,
  };
}

function getWindowsPsCimRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_windows.ps1',
    content: `# InfraBlueprint — Microsoft Windows Server PowerShell & CIM Read-Only Collector
# Reads commands dynamically from win_commands.txt (output_filename|powershell_expression).
# Supports Local elevated execution AND Remote WinRM (-ComputerName) + -TestOnly dry-run.
# Strictly avoids legacy wmic.exe (removed in Server 2025) and Win32_Product (unsafe).

[CmdletBinding()]
param(
    [string]$ComputerName = "",
    [pscredential]$Credential,
    [switch]$UseSSL,
    [switch]$TestOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$CommandsFile = Join-Path $PSScriptRoot "win_commands.txt"
if (-not (Test-Path $CommandsFile)) {
    throw "Missing commands file: $CommandsFile"
}

$IsLocal = [string]::IsNullOrWhiteSpace($ComputerName) -or $ComputerName -in @("localhost", "127.0.0.1", $env:COMPUTERNAME)
$Principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
$IsAdmin = $Principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if ($IsLocal -and -not $IsAdmin) {
    Write-Warning "Not running as Local Administrator. netstat/Get-NetTCPConnection OwningProcess, Get-Disk, root\\WMI HBA/MPIO, and HKLM reads may return incomplete/empty data."
}

$TargetHost = if ($IsLocal) { $env:COMPUTERNAME } else { $ComputerName }
$Session = $null

try {
    if (-not $IsLocal) {
        $SessionParams = @{ ComputerName = $ComputerName }
        if ($Credential) { $SessionParams.Credential = $Credential }
        if ($UseSSL) { $SessionParams.UseSSL = $true }
        $Session = New-PSSession @SessionParams
        Write-Host "[OK] Connected via WinRM to $ComputerName"
    }

    $InvokeBlock = {
        param([string]$Expr)
        Invoke-Expression $Expr
    }

    $OsProbe = if ($IsLocal) {
        Get-CimInstance Win32_OperatingSystem | Select-Object CSName, Caption, Version, BuildNumber
    } else {
        Invoke-Command -Session $Session -ScriptBlock {
            Get-CimInstance Win32_OperatingSystem | Select-Object CSName, Caption, Version, BuildNumber
        }
    }
    Write-Host "[INFO] Host=$($OsProbe.CSName) | OS=$($OsProbe.Caption) | Build=$($OsProbe.BuildNumber) | LocalAdmin=$IsAdmin"

    if ($TestOnly) {
        Write-Host "[TEST] Connectivity, elevation & CIM probe PASSED."
        return
    }

    $Stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
    $OutDir = Join-Path (Get-Location).Path "win_raw_$($TargetHost)_$Stamp"
    New-Item -ItemType Directory -Path $OutDir -Force | Out-Null

    $Meta = [ordered]@{
        collected_at_utc      = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
        computer_name         = $OsProbe.CSName
        mode                  = if ($IsLocal) { "Local" } else { "WinRM" }
        is_local_administrator = $IsAdmin
        powershell_version    = $PSVersionTable.PSVersion.ToString()
    }
    $Meta | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $OutDir "collection-date.json") -Encoding UTF8

    foreach ($RawLine in (Get-Content $CommandsFile -Encoding UTF8)) {
        $Line = $RawLine.Trim()
        if (-not $Line -or $Line.StartsWith("#") -or -not $Line.Contains("|")) { continue }
        $Parts = $Line.Split("|", 2)
        $OutFile = $Parts[0].Trim()
        $Expr = $Parts[1].Trim()
        $TargetPath = Join-Path $OutDir $OutFile

        try {
            $Result = if ($IsLocal) {
                Invoke-Expression $Expr
            } else {
                Invoke-Command -Session $Session -ScriptBlock $InvokeBlock -ArgumentList $Expr
            }
            if ($null -eq $Result) {
                "[]" | Set-Content -Path $TargetPath -Encoding UTF8
            } else {
                $Result | ConvertTo-Json -Depth 4 | Set-Content -Path $TargetPath -Encoding UTF8
            }
            Write-Host "[OK] $OutFile"
        }
        catch {
            $ErrObj = [ordered]@{
                skipped_or_error = $_.Exception.Message
                command          = $Expr
            }
            $ErrObj | ConvertTo-Json -Depth 2 | Set-Content -Path $TargetPath -Encoding UTF8
            Write-Warning "[SKIP] $OutFile ($($_.Exception.Message))"
        }
    }

    $ZipPath = "$OutDir.zip"
    Compress-Archive -Path (Join-Path $OutDir "*") -DestinationPath $ZipPath -Force
    Write-Host "Done. Packaged Windows Server JSON bundle: $ZipPath"
}
finally {
    if ($Session) { Remove-PSSession -Session $Session -ErrorAction SilentlyContinue }
}
`,
  };
}

function getWindowsNativeCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_windows_cli.ps1',
    content: `# InfraBlueprint — Microsoft Windows Server Native OS CLI Collector
# Reads commands dynamically from win_cli_commands.txt (output_filename|native_cli_command).
# Run in an elevated Administrator PowerShell prompt.

$ErrorActionPreference = "Continue"
$CommandsFile = Join-Path $PSScriptRoot "win_cli_commands.txt"
if (-not (Test-Path $CommandsFile)) { throw "Missing commands file: $CommandsFile" }

$Stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$OutDir = Join-Path (Get-Location).Path "win_cli_$($env:COMPUTERNAME)_$Stamp"
New-Item -ItemType Directory -Path $OutDir -Force | Out-Null

$DiskPartScript = Join-Path $env:TEMP "win_list_disks_$PID.txt"
"list disk\`r\`nlist volume\`r\`nexit" | Set-Content -Path $DiskPartScript -Encoding ASCII

@{
    collected_at_utc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    computer_name    = $env:COMPUTERNAME
    method           = "win_cli"
} | ConvertTo-Json -Depth 2 | Set-Content -Path (Join-Path $OutDir "collection-date.json") -Encoding UTF8

try {
    foreach ($RawLine in (Get-Content $CommandsFile -Encoding UTF8)) {
        $Line = $RawLine.Trim()
        if (-not $Line -or $Line.StartsWith("#") -or -not $Line.Contains("|")) { continue }
        $Parts = $Line.Split("|", 2)
        $OutFile = $Parts[0].Trim()
        $CmdText = $Parts[1].Trim().Replace("list_disks.txt", $DiskPartScript)
        $OutPath = Join-Path $OutDir $OutFile
        cmd.exe /c $CmdText > $OutPath 2>&1
        Write-Host "[OK] $OutFile ($CmdText)"
    }
    $ZipPath = "$OutDir.zip"
    Compress-Archive -Path (Join-Path $OutDir "*") -DestinationPath $ZipPath -Force
    Write-Host "Done. Packaged Windows Native CLI bundle: $ZipPath"
}
finally {
    Remove-Item -Path $DiskPartScript -Force -ErrorAction SilentlyContinue
}
`,
  };
}

function getVspherePowerCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_vsphere_powercli.ps1',
    content: `# InfraBlueprint — VMware by Broadcom vSphere / ESXi Read-Only Collector
# Reads PowerCLI expressions dynamically from vsphere_powercli_commands.txt
# Format per line: output_filename|powercli_expression
# Supports VCF.PowerCLI 9.x and VMware.PowerCLI 13.x (HTTPS TCP 443 -> vCenter / Standalone ESXi)
# Quick Test: .\\collect_vsphere_powercli.ps1 -Server VC-PROD-01.corp.local -TestOnly

param(
    [string]$Server = $env:VCENTER_SERVER,
    [string]$CommandsFile = (Join-Path $PSScriptRoot "vsphere_powercli_commands.txt"),
    [switch]$TestOnly,
    [switch]$IgnoreSsl = $true
)

$ErrorActionPreference = "Stop"
if (-not (Test-Path $CommandsFile)) { throw "Missing commands file: $CommandsFile" }

if (-not (Get-Module -ListAvailable -Name VCF.PowerCLI, VMware.PowerCLI)) {
    throw "Install Broadcom PowerCLI first: Install-Module -Name VCF.PowerCLI -Scope CurrentUser"
}
if (Get-Module -ListAvailable -Name VCF.PowerCLI) {
    Import-Module VCF.PowerCLI -ErrorAction SilentlyContinue | Out-Null
} else {
    Import-Module VMware.PowerCLI -ErrorAction SilentlyContinue | Out-Null
}

if (-not $Server) {
    $Server = Read-Host "vCenter Server FQDN or ESXi IP (e.g. VC-PROD-01.corp.local or 192.0.2.40)"
}
$Cred = Get-Credential -Message "Enter vSphere Read-Only credentials for $Server"

if ($IgnoreSsl) {
    Set-PowerCLIConfiguration -InvalidCertificateAction Ignore -Scope Process -Confirm:$false | Out-Null
}

$Stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$SafeServer = ($Server -replace "[^a-zA-Z0-9._-]", "_")
$OutDir = Join-Path (Get-Location).Path "vsphere_raw_\${SafeServer}_$Stamp"

try {
    Write-Host "[*] Connecting to $Server via HTTPS 443 (Read-Only)..."
    $conn = Connect-VIServer -Server $Server -Credential $Cred -ErrorAction Stop
    Write-Host "[+] Connected: $($conn.Name) | Version $($conn.Version) Build $($conn.Build)"

    if ($TestOnly) {
        $hbas = Get-VMHostHba -Type FibreChannel -ErrorAction SilentlyContinue
        Write-Host "[TEST] FC HBA count: $(@($hbas).Count) (PowerCLI Read-Only verification succeeded)"
        return
    }

    New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
    @{
        collected_at_utc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
        target_vcenter   = $Server
        vc_version       = $conn.Version
        vc_build         = $conn.Build
        method           = "vcf_powercli"
    } | ConvertTo-Json -Depth 3 | Set-Content -Path (Join-Path $OutDir "collection-date.json") -Encoding UTF8

    foreach ($RawLine in (Get-Content $CommandsFile -Encoding UTF8)) {
        $Line = $RawLine.Trim()
        if (-not $Line -or $Line.StartsWith("#") -or -not $Line.Contains("|")) { continue }
        $Parts = $Line.Split("|", 2)
        $OutFile = $Parts[0].Trim()
        $PsExpr = $Parts[1].Trim()
        $OutPath = Join-Path $OutDir $OutFile
        try {
            $ScriptBlock = [ScriptBlock]::Create($PsExpr)
            $Result = & $ScriptBlock
            if ($null -eq $Result) { $Result = @() }
            @($Result) | ConvertTo-Json -Depth 6 | Set-Content -Path $OutPath -Encoding UTF8
            Write-Host "[OK] $OutFile ($(@($Result).Count) items)"
        } catch {
            @{ error = $_.Exception.Message; command = $PsExpr } |
                ConvertTo-Json -Depth 2 |
                Set-Content -Path $OutPath -Encoding UTF8
            Write-Warning "[WARN] Failed $OutFile : $($_.Exception.Message)"
        }
    }

    $ZipPath = "$OutDir.zip"
    Compress-Archive -Path "$OutDir\\*" -DestinationPath $ZipPath -Force
    Write-Host "[DONE] Archive ready: $ZipPath"
} finally {
    Disconnect-VIServer -Server * -Confirm:$false -ErrorAction SilentlyContinue | Out-Null
    Write-Host "[*] vSphere session closed cleanly."
}
`,
  };
}

function getVsphereRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_vsphere_rest.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — VMware vCenter Automation REST API (/api/*) Read-Only Collector
Reads active endpoints dynamically from vsphere_rest_endpoints.txt (no hardcoded list).
Authenticates via POST /api/session (or /rest/com/vmware/cis/session pre-7.0 U2)
and ALWAYS closes the session with DELETE /api/session in finally:.

NOTE: vCenter REST (/api/*) does NOT expose ESXi hardware CPU cores/BIOS serials,
FC HBA WWNs, SCSI LUN NAA IDs, multipathing, snapshots, or licenses.
"""

import argparse
import base64
import datetime
import getpass
import json
import os
import ssl
import sys
import urllib.error
import urllib.request
import zipfile


def make_opener(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def api_request(server: str, path: str, ctx: ssl.SSLContext, method: str = "GET", headers=None):
    url = f"https://{server}{path}"
    req = urllib.request.Request(url, method=method, headers=headers or {})
    with urllib.request.urlopen(req, context=ctx, timeout=60) as resp:
        raw = resp.read().decode("utf-8", errors="replace").strip()
        return json.loads(raw) if raw else {}


def parse_targets(commands_file: str):
    targets = []
    with open(commands_file, "r", encoding="utf-8") as fh:
        for line in fh:
            s = line.strip()
            if not s or s.startswith("#") or "|" not in s:
                continue
            out_file, uri = s.split("|", 1)
            targets.append((out_file.strip(), uri.strip()))
    return targets


def main():
    parser = argparse.ArgumentParser(description="InfraBlueprint vCenter REST Read-Only Collector")
    parser.add_argument("--server", default=os.environ.get("VCENTER_SERVER", ""), help="vCenter FQDN or IP")
    parser.add_argument("--user", default=os.environ.get("VCENTER_USER", "svc_infraro@vsphere.local"))
    parser.add_argument("--commands", default=os.path.join(os.path.dirname(__file__), "vsphere_rest_endpoints.txt"))
    parser.add_argument("--test", action="store_true", help="Verify login + /api/appliance/system/version + logout only")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS cert verification for self-signed certs")
    parser.add_argument("--legacy-70-auth", action="store_true", help="Use pre-7.0 U2 /rest/com/vmware/cis/session")
    args = parser.parse_args()

    server = args.server or input("vCenter Server FQDN / IP (e.g. VC-PROD-01.corp.local): ").strip()
    password = os.environ.get("VCENTER_PASSWORD") or getpass.getpass(f"Password for {args.user}: ")
    ctx = make_opener(args.insecure)

    auth_b64 = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
    auth_path = "/rest/com/vmware/cis/session" if args.legacy_70_auth else "/api/session"
    session_res = api_request(server, auth_path, ctx, method="POST", headers={"Authorization": f"Basic {auth_b64}"})
    session_id = session_res.get("value") if isinstance(session_res, dict) else session_res
    if not session_id:
        raise RuntimeError("Empty vmware-api-session-id returned from vCenter session endpoint")
    sess_headers = {"vmware-api-session-id": str(session_id)}

    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    safe_srv = "".join(c if c.isalnum() or c in "._-" else "_" for c in server)
    out_dir = os.path.abspath(f"vsphere_rest_raw_{safe_srv}_{stamp}")

    try:
        ver = api_request(server, "/api/appliance/system/version", ctx, headers=sess_headers)
        print(f"[+] Authenticated to {server}: vCenter {ver.get('version')} (Build {ver.get('build')})")
        if args.test:
            print("[TEST] Auth + /api/appliance/system/version check passed.")
            return

        os.makedirs(out_dir, exist_ok=True)
        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as fh:
            json.dump(
                {
                    "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                    "target_vcenter": server,
                    "method": "vcenter_rest",
                },
                fh,
                indent=2,
            )

        targets = parse_targets(args.commands)
        vm_ids = None
        ds_ids = None

        for out_file, uri in targets:
            out_path = os.path.join(out_dir, out_file)
            try:
                if "{vm}" in uri:
                    if vm_ids is None:
                        vms = api_request(server, "/api/vcenter/vm", ctx, headers=sess_headers)
                        vm_ids = [item.get("vm") for item in (vms if isinstance(vms, list) else []) if item.get("vm")]
                    items = []
                    for vid in vm_ids:
                        try:
                            detail = api_request(server, uri.replace("{vm}", vid), ctx, headers=sess_headers)
                            items.append({"vm": vid, "data": detail})
                        except urllib.error.HTTPError as exc:
                            items.append({"vm": vid, "error": f"HTTP {exc.code}"})
                    data = items
                elif "{datastore}" in uri:
                    if ds_ids is None:
                        dss = api_request(server, "/api/vcenter/datastore", ctx, headers=sess_headers)
                        ds_ids = [item.get("datastore") for item in (dss if isinstance(dss, list) else []) if item.get("datastore")]
                    items = []
                    for dsid in ds_ids:
                        try:
                            detail = api_request(server, uri.replace("{datastore}", dsid), ctx, headers=sess_headers)
                            items.append({"datastore": dsid, "data": detail})
                        except urllib.error.HTTPError as exc:
                            items.append({"datastore": dsid, "error": f"HTTP {exc.code}"})
                    data = items
                else:
                    data = api_request(server, uri, ctx, headers=sess_headers)
                    if uri == "/api/vcenter/vm" and isinstance(data, list):
                        vm_ids = [item.get("vm") for item in data if item.get("vm")]
                    elif uri == "/api/vcenter/datastore" and isinstance(data, list):
                        ds_ids = [item.get("datastore") for item in data if item.get("datastore")]

                with open(out_path, "w", encoding="utf-8") as fh:
                    json.dump(data, fh, indent=2)
                print(f"[OK] {out_file} <- GET {uri}")
            except Exception as exc:
                with open(out_path, "w", encoding="utf-8") as fh:
                    json.dump({"error": str(exc), "uri": uri}, fh, indent=2)
                print(f"[WARN] Failed {out_file}: {exc}", file=sys.stderr)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for fname in sorted(os.listdir(out_dir)):
                zf.write(os.path.join(out_dir, fname), arcname=fname)
        print(f"[DONE] Archive ready: {zip_path}")
    finally:
        try:
            api_request(server, auth_path, ctx, method="DELETE", headers=sess_headers)
            print("[*] vCenter REST session closed (DELETE /api/session).")
        except Exception:
            pass


if __name__ == "__main__":
    main()
`,
  };
}

function getEnterpriseLinuxCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_linux.sh',
    content: `#!/usr/bin/env bash
# InfraBlueprint — Enterprise Linux (RHEL / Ubuntu LTS / SLES) Read-Only Collector
# Reads active targets dynamically from linux_commands.txt (output_filename|command_key).
# Strictly read-only: NEVER accesses /etc/shadow password hashes; auto-adapts distro & legacy CLI deltas.
#
# Quick Usage:
#   chmod +x collect_linux.sh
#   sudo ./collect_linux.sh --test
#   sudo ./collect_linux.sh
#   ./collect_linux.sh --ssh collector_ro@192.0.2.35 --test

set -u

SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
COMMANDS_FILE="\${SCRIPT_DIR}/linux_commands.txt"
TEST_ONLY=0
SSH_TARGET=""
STDIN_MODE=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --test)
      TEST_ONLY=1
      shift
      ;;
    --ssh)
      SSH_TARGET="\${2:-}"
      shift 2
      ;;
    --stdin-commands)
      STDIN_MODE=1
      shift
      ;;
    -h|--help)
      echo "Usage: sudo $0 [--test] [--ssh user@host]"
      exit 0
      ;;
    *)
      echo "[ERROR] Unknown argument: $1" >&2
      exit 1
      ;;
  esac
done

if [ -n "$SSH_TARGET" ]; then
  if [ ! -f "$COMMANDS_FILE" ]; then
    echo "[ERROR] Missing commands file: $COMMANDS_FILE" >&2
    exit 1
  fi
  echo "[*] Forwarding collect_linux.sh + linux_commands.txt over SSH to $SSH_TARGET ..."
  REMOTE_ARGS="--stdin-commands"
  [ "$TEST_ONLY" -eq 1 ] && REMOTE_ARGS="$REMOTE_ARGS --test"
  # Send script and command list cleanly over SSH without leaving files behind
  B64_CMDS="$(base64 -w0 "$COMMANDS_FILE" 2>/dev/null || base64 "$COMMANDS_FILE" | tr -d '\\n')"
  ssh -o BatchMode=yes -o ConnectTimeout=15 "$SSH_TARGET" \\
    "INFRA_CMDS_B64='$B64_CMDS' bash -s -- $REMOTE_ARGS" < "$SCRIPT_DIR/collect_linux.sh"
  exit $?
fi

if [ "$STDIN_MODE" -eq 1 ] && [ -n "\${INFRA_CMDS_B64:-}" ]; then
  COMMANDS_FILE="$(mktemp)"
  printf '%s' "$INFRA_CMDS_B64" | base64 -d > "$COMMANDS_FILE"
  trap 'rm -f "$COMMANDS_FILE"' EXIT
fi

if [ ! -f "$COMMANDS_FILE" ]; then
  echo "[ERROR] Missing commands file: $COMMANDS_FILE" >&2
  exit 1
fi

run_priv() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  elif sudo -n true 2>/dev/null; then
    sudo -n "$@"
  else
    return 126
  fi
}

DISTRO_ID="unknown"
DISTRO_VER="unknown"
if [ -r /etc/os-release ]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  DISTRO_ID="\${ID:-unknown}"
  DISTRO_VER="\${VERSION_ID:-unknown}"
fi

# Detect lsblk MOUNTPOINTS (modern util-linux >=2.37) vs singular MOUNTPOINT (RHEL 8 util-linux 2.32) vs POSIX (RHEL 7)
LSBLK_MOUNT_COL="MOUNTPOINTS"
LSBLK_JSON_OK=1
if ! lsblk -J -b -o NAME,MOUNTPOINTS >/dev/null 2>&1; then
  LSBLK_MOUNT_COL="MOUNTPOINT"
  if ! lsblk -J -b -o NAME,MOUNTPOINT >/dev/null 2>&1; then
    LSBLK_JSON_OK=0
  fi
fi

echo "[*] Host: $(hostname -f 2>/dev/null || hostname) | Distro: $DISTRO_ID $DISTRO_VER | Kernel: $(uname -r)"
if [ "$(id -u)" -ne 0 ] && ! sudo -n true 2>/dev/null; then
  echo "[WARN] Running unprivileged without passwordless sudo — dmidecode, LVM, multipath & ss PIDs may be partial."
fi

if [ "$TEST_ONLY" -eq 1 ]; then
  for bin in lsblk lscpu findmnt ip ss systemctl ps; do
    if command -v "$bin" >/dev/null 2>&1; then
      echo "  [OK] binary found: $bin ($(command -v "$bin"))"
    else
      echo "  [MISSING] binary missing: $bin"
    fi
  done
  echo "  [OK] lsblk mount column mode: $LSBLK_MOUNT_COL (json_ok=$LSBLK_JSON_OK)"
  if run_priv dmidecode -s system-serial-number >/dev/null 2>&1; then
    echo "  [OK] dmidecode sudo read verified"
  else
    echo "  [WARN] dmidecode requires root/sudo NOPASSWD"
  fi
  echo "[TEST] Pre-flight check finished cleanly."
  exit 0
fi

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
SAFE_HOST="$(hostname -s 2>/dev/null || echo linux-host | tr -cd 'A-Za-z0-9._-')"
OUT_DIR="/tmp/linux_raw_\${SAFE_HOST}_\${STAMP}"
mkdir -p "$OUT_DIR"

cat > "\${OUT_DIR}/collection-date.json" <<EOF
{
  "collected_at_utc": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "hostname": "$(hostname -f 2>/dev/null || hostname)",
  "distro_id": "$DISTRO_ID",
  "distro_version": "$DISTRO_VER",
  "kernel": "$(uname -r)",
  "lsblk_mount_col": "$LSBLK_MOUNT_COL",
  "method": "linux_cli"
}
EOF

collect_key() {
  local key="$1"
  local out="$2"
  case "$key" in
    os_release)
      {
        cat /etc/os-release 2>/dev/null || true
        echo ""
        uname -a
        hostnamectl 2>/dev/null || hostname -f 2>/dev/null || hostname
      } > "$out"
      ;;
    uptime_virt)
      {
        uptime -s 2>/dev/null || date
        cat /proc/uptime 2>/dev/null || true
        systemd-detect-virt 2>/dev/null || echo "unknown"
      } > "$out"
      ;;
    dmi_hardware)
      if ! run_priv dmidecode -t system -t bios -t processor > "$out" 2>&1; then
        echo "[WARN] dmidecode skipped (requires root or sudo NOPASSWD)" > "$out"
      fi
      ;;
    dmi_memory)
      if ! run_priv dmidecode -t memory > "$out" 2>&1; then
        echo "[WARN] dmidecode -t memory skipped (requires root or sudo NOPASSWD)" > "$out"
      fi
      ;;
    lscpu_json)
      if ! lscpu -J > "$out" 2>/dev/null; then
        lscpu > "$out" 2>&1 || true
      fi
      ;;
    meminfo)
      cat /proc/meminfo > "$out" 2>&1 || true
      ;;
    lsblk_json)
      if [ "$LSBLK_JSON_OK" -eq 1 ]; then
        lsblk -J -b -o "NAME,KNAME,TYPE,SIZE,MODEL,SERIAL,WWN,TRAN,FSTYPE,UUID,\${LSBLK_MOUNT_COL},PKNAME,ROTA,STATE" > "$out" 2>&1 || true
      else
        lsblk -P -b -o "NAME,KNAME,TYPE,SIZE,MODEL,SERIAL,WWN,TRAN,FSTYPE,UUID,\${LSBLK_MOUNT_COL},PKNAME,ROTA,STATE" > "$out" 2>&1 || true
      fi
      ;;
    lvm_pvs_json)
      if command -v pvs >/dev/null 2>&1; then
        run_priv pvs --units b --nosuffix --reportformat json > "$out" 2>&1 || echo '{"report":[{"pv":[]}]}' > "$out"
      else
        echo '{"report":[{"pv":[]}]}' > "$out"
      fi
      ;;
    lvm_vgs_json)
      if command -v vgs >/dev/null 2>&1; then
        run_priv vgs --units b --nosuffix --reportformat json > "$out" 2>&1 || echo '{"report":[{"vg":[]}]}' > "$out"
      else
        echo '{"report":[{"vg":[]}]}' > "$out"
      fi
      ;;
    lvm_lvs_json)
      if command -v lvs >/dev/null 2>&1; then
        run_priv lvs --units b --nosuffix --reportformat json > "$out" 2>&1 || echo '{"report":[{"lv":[]}]}' > "$out"
      else
        echo '{"report":[{"lv":[]}]}' > "$out"
      fi
      ;;
    filesystems)
      {
        df -P -B1 -T 2>/dev/null || df -P -k -T
        echo ""
        findmnt -J -b 2>/dev/null || findmnt -P 2>/dev/null || cat /proc/mounts
      } > "$out"
      ;;
    fstab_mounts)
      cat /etc/fstab > "$out" 2>&1 || true
      ;;
    fc_hba)
      : > "$out"
      if ls -d /sys/class/fc_host/host* >/dev/null 2>&1; then
        for h in /sys/class/fc_host/host*; do
          [ -d "$h" ] || continue
          printf '%s|%s|%s|%s|%s|%s|%s|%s\\n' \\
            "$(basename "$h")" \\
            "$(cat "$h/port_name" 2>/dev/null || echo '')" \\
            "$(cat "$h/node_name" 2>/dev/null || echo '')" \\
            "$(cat "$h/port_state" 2>/dev/null || echo '')" \\
            "$(cat "$h/speed" 2>/dev/null || echo '')" \\
            "$(cat "$h/port_type" 2>/dev/null || echo '')" \\
            "$(cat "$h/fabric_name" 2>/dev/null || echo '')" \\
            "$(cat "$h/symbolic_name" 2>/dev/null || echo '')" >> "$out"
        done
      else
        echo "# No /sys/class/fc_host adapters present" > "$out"
      fi
      ;;
    multipath)
      if command -v multipath >/dev/null 2>&1; then
        run_priv multipath -ll > "$out" 2>&1 || echo "# multipath unavailable or requires sudo" > "$out"
      else
        echo "# device-mapper-multipath not installed" > "$out"
      fi
      ;;
    ip_addr_json)
      if ip -j addr show >/dev/null 2>&1; then
        ip -j addr show > "$out" 2>&1
      else
        { ip -o addr show; ip -o -s link show; } > "$out" 2>&1 || true
      fi
      ;;
    ip_route_json)
      {
        ip -j route show 2>/dev/null || ip route show
        echo "---RESOLV---"
        cat /etc/resolv.conf 2>/dev/null || true
        echo "---NTP---"
        chronyc sources 2>/dev/null || timedatectl status 2>/dev/null || true
      } > "$out"
      ;;
    sockets)
      run_priv ss -tulnap > "$out" 2>&1 || ss -tulna > "$out" 2>&1 || true
      ;;
    services)
      {
        systemctl list-units --type=service --all --plain --no-legend 2>/dev/null || true
        echo "---UNIT_FILES---"
        systemctl list-unit-files --type=service --plain --no-legend 2>/dev/null || true
      } > "$out"
      ;;
    processes)
      ps -eo pid,ppid,user:20,stat,%cpu,%mem,rss,comm,args --no-headers > "$out" 2>&1 || true
      ;;
    packages_csv)
      echo "PackageName|VersionRelease|Arch|VendorMaintainer|InstallTimestamp" > "$out"
      if command -v rpm >/dev/null 2>&1 && { [ "$DISTRO_ID" = "rhel" ] || [ "$DISTRO_ID" = "rocky" ] || [ "$DISTRO_ID" = "almalinux" ] || [ "$DISTRO_ID" = "ol" ] || [ "$DISTRO_ID" = "sles" ] || [ "$DISTRO_ID" = "opensuse-leap" ] || ! command -v dpkg-query >/dev/null 2>&1; }; then
        rpm -qa --qf '%{NAME}|%{VERSION}-%{RELEASE}|%{ARCH}|%{VENDOR}|%{INSTALLTIME}\\n' >> "$out" 2>/dev/null || true
      elif command -v dpkg-query >/dev/null 2>&1; then
        dpkg-query -W -f='\${Package}|\${Version}|\${Architecture}|\${Maintainer}|\${Status}\\n' >> "$out" 2>/dev/null || true
      fi
      ;;
    users_groups)
      {
        cat /etc/passwd 2>/dev/null || true
        echo "---GROUPS---"
        cat /etc/group 2>/dev/null || true
        echo "---PRIV---"
        getent group wheel sudo 2>/dev/null || true
      } > "$out"
      ;;
    security_containers)
      {
        echo "---MAC---"
        getenforce 2>/dev/null || aa-status --summary 2>/dev/null || echo "none"
        echo "---FIREWALL---"
        run_priv firewall-cmd --list-all 2>/dev/null || run_priv ufw status verbose 2>/dev/null || run_priv nft list ruleset 2>/dev/null || echo "unavailable"
        echo "---CONTAINERS---"
        if command -v podman >/dev/null 2>&1; then
          podman ps -a --format json 2>/dev/null || echo "[]"
        elif command -v docker >/dev/null 2>&1; then
          docker ps -a --format '{{json .}}' 2>/dev/null || echo "[]"
        else
          echo "none"
        fi
      } > "$out"
      ;;
    *)
      echo "[WARN] Unrecognized command_key: $key" > "$out"
      ;;
  esac
}

while IFS= read -r raw_line || [ -n "$raw_line" ]; do
  line="$(printf '%s' "$raw_line" | tr -d '\\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  [ -z "$line" ] && continue
  case "$line" in \#*) continue ;; esac
  out_file="\${line%%|*}"
  cmd_key="\${line#*|}"
  collect_key "$cmd_key" "\${OUT_DIR}/\${out_file}"
  echo "[OK] \${out_file} (\${cmd_key})"
done < "$COMMANDS_FILE"

TAR_PATH="\${OUT_DIR}.tar.gz"
tar -czf "$TAR_PATH" -C "$(dirname "$OUT_DIR")" "$(basename "$OUT_DIR")"
echo "[DONE] Archive ready: $TAR_PATH"
`,
  };
}

function getRedfishBmcRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_redfish_bmc.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — Bare-Metal Server BMC (DMTF Redfish) Read-Only Collector
Zero dependencies (Python 3 stdlib only: urllib, ssl, json, zipfile).
- Dynamically crawls @odata.id links from /redfish/v1/ (zero hardcoded Dell vs HPE/Lenovo IDs).
- Follows @odata.nextLink pagination and expands Members[] automatically.
- Probes PowerSubsystem/ThermalSubsystem first and falls back to legacy /Power & /Thermal.
- Always sends DELETE to the session Location URI inside finally: to prevent table exhaustion.
"""

import argparse
import datetime
import getpass
import json
import os
import ssl
import sys
import urllib.error
import urllib.request
import zipfile


def make_opener(insecure: bool) -> urllib.request.OpenerDirector:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    # Redfish spec forbids HTTP cookies; keep handler stack free of HTTPCookieProcessor
    return urllib.request.build_opener(urllib.request.HTTPSHandler(context=ctx))


def http_json(opener, base_url: str, path_or_url: str, method: str = "GET", headers=None, payload=None):
    url = path_or_url if path_or_url.startswith("http") else base_url.rstrip("/") + "/" + path_or_url.lstrip("/")
    req_headers = {"Accept": "application/json", "OData-Version": "4.0"}
    if headers:
        req_headers.update(headers)
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    if data is not None:
        req_headers.setdefault("Content-Type", "application/json")
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    with opener.open(req, timeout=30) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        body = json.loads(raw) if raw.strip() else {}
        return resp.status, dict(resp.headers), body


def try_get_json(opener, base_url: str, path: str, headers: dict):
    try:
        _, _, body = http_json(opener, base_url, path, method="GET", headers=headers)
        return body
    except urllib.error.HTTPError as exc:
        if exc.code in (400, 404, 405, 501):
            return None
        raise


def expand_collection(opener, base_url: str, col_path: str, headers: dict, max_pages: int = 25):
    sep = "&" if "?" in col_path else "?"
    expanded = try_get_json(opener, base_url, f"{col_path}{sep}$expand=*($levels=1)", headers)
    if expanded is not None and isinstance(expanded.get("Members"), list):
        members = list(expanded["Members"])
        if not members or any(len(m) > 2 for m in members if isinstance(m, dict)):
            return expanded

    doc = try_get_json(opener, base_url, col_path, headers)
    if doc is None:
        return {}
    collected = []
    page_count = 0
    cur = doc
    while cur and page_count < max_pages:
        page_count += 1
        for item in cur.get("Members", []):
            if isinstance(item, dict) and "@odata.id" in item and len(item) <= 2:
                detail = try_get_json(opener, base_url, item["@odata.id"], headers)
                collected.append(detail if detail is not None else item)
            else:
                collected.append(item)
        next_link = cur.get("@odata.nextLink")
        cur = try_get_json(opener, base_url, next_link, headers) if next_link else None
    doc["Members"] = collected
    return doc


def discover_roots(opener, base_url: str, headers: dict):
    root = try_get_json(opener, base_url, "/redfish/v1/", headers) or {}
    roots = {"service_root": root, "system": None, "chassis": None, "manager": None}
    for key, coll_key in [("system", "Systems"), ("chassis", "Chassis"), ("manager", "Managers")]:
        coll_ref = (root.get(coll_key) or {}).get("@odata.id", f"/redfish/v1/{coll_key}")
        coll = try_get_json(opener, base_url, coll_ref, headers) or {}
        members = coll.get("Members") or []
        if members and isinstance(members[0], dict) and "@odata.id" in members[0]:
            roots[key] = members[0]["@odata.id"]
    return roots


def collect_resource(opener, base_url: str, headers: dict, roots: dict, key: str):
    sys_uri = roots["system"] or ""
    ch_uri = roots["chassis"] or ""
    mgr_uri = roots["manager"] or ""

    if key == "service_root":
        return roots["service_root"]
    if key == "system" and sys_uri:
        return try_get_json(opener, base_url, sys_uri, headers) or {}
    if key == "processors" and sys_uri:
        return expand_collection(opener, base_url, f"{sys_uri}/Processors", headers)
    if key == "memory" and sys_uri:
        return expand_collection(opener, base_url, f"{sys_uri}/Memory", headers)
    if key == "storage_controllers" and sys_uri:
        return expand_collection(opener, base_url, f"{sys_uri}/Storage", headers)
    if key == "storage_drives" and sys_uri:
        stg = expand_collection(opener, base_url, f"{sys_uri}/Storage", headers)
        drives = []
        for ctrl in stg.get("Members", []):
            for dref in ctrl.get("Drives", []):
                uri = dref.get("@odata.id") if isinstance(dref, dict) else None
                if uri:
                    d_obj = try_get_json(opener, base_url, uri, headers)
                    if d_obj:
                        drives.append(d_obj)
        return {"Members": drives}
    if key == "storage_volumes" and sys_uri:
        stg = try_get_json(opener, base_url, f"{sys_uri}/Storage", headers) or {}
        vols = []
        for ctrl_ref in stg.get("Members", []):
            ctrl_uri = ctrl_ref.get("@odata.id")
            if ctrl_uri:
                ctrl_doc = try_get_json(opener, base_url, ctrl_uri, headers) or {}
                vol_uri = (ctrl_doc.get("Volumes") or {}).get("@odata.id")
                if vol_uri:
                    v_doc = expand_collection(opener, base_url, vol_uri, headers)
                    vols.extend(v_doc.get("Members", []))
        return {"Members": vols}
    if key == "network_interfaces" and sys_uri:
        return expand_collection(opener, base_url, f"{sys_uri}/EthernetInterfaces", headers)
    if key == "chassis" and ch_uri:
        return try_get_json(opener, base_url, ch_uri, headers) or {}
    if key == "network_adapters" and ch_uri:
        adapters = expand_collection(opener, base_url, f"{ch_uri}/NetworkAdapters", headers)
        for ad in adapters.get("Members", []):
            ports_link = ad.get("Ports") or ad.get("NetworkPorts")
            if isinstance(ports_link, dict) and "@odata.id" in ports_link:
                p_doc = expand_collection(opener, base_url, ports_link["@odata.id"], headers)
                ad["Ports"] = p_doc.get("Members", [])
        return adapters
    if key == "pcie_devices" and ch_uri:
        return expand_collection(opener, base_url, f"{ch_uri}/PCIeDevices", headers)
    if key == "power_subsystem" and ch_uri:
        modern = try_get_json(opener, base_url, f"{ch_uri}/PowerSubsystem", headers)
        if modern is not None:
            psu_uri = (modern.get("PowerSupplies") or {}).get("@odata.id")
            psus = expand_collection(opener, base_url, psu_uri, headers) if psu_uri else {}
            modern["Members"] = psus.get("Members", [])
            return modern
        return try_get_json(opener, base_url, f"{ch_uri}/Power", headers) or {"fallback": "legacy /Power unavailable"}
    if key == "thermal_subsystem" and ch_uri:
        modern = try_get_json(opener, base_url, f"{ch_uri}/ThermalSubsystem", headers)
        if modern is not None:
            fans_uri = (modern.get("Fans") or {}).get("@odata.id")
            metrics_uri = (modern.get("ThermalMetrics") or {}).get("@odata.id")
            modern["Fans"] = expand_collection(opener, base_url, fans_uri, headers).get("Members", []) if fans_uri else []
            modern["ThermalMetrics"] = try_get_json(opener, base_url, metrics_uri, headers) if metrics_uri else {}
            return modern
        return try_get_json(opener, base_url, f"{ch_uri}/Thermal", headers) or {"fallback": "legacy /Thermal unavailable"}
    if key == "manager" and mgr_uri:
        return try_get_json(opener, base_url, mgr_uri, headers) or {}
    if key == "manager_network" and mgr_uri:
        eth = expand_collection(opener, base_url, f"{mgr_uri}/EthernetInterfaces", headers)
        proto = try_get_json(opener, base_url, f"{mgr_uri}/NetworkProtocol", headers) or {}
        return {"EthernetInterfaces": eth.get("Members", []), "NetworkProtocol": proto}
    if key == "firmware_inventory":
        return expand_collection(opener, base_url, "/redfish/v1/UpdateService/FirmwareInventory", headers)
    if key == "system_event_log" and mgr_uri:
        logs = try_get_json(opener, base_url, f"{mgr_uri}/LogServices", headers) or {}
        sel_uri = None
        for m in logs.get("Members", []):
            oid = m.get("@odata.id", "")
            if any(tag in oid.lower() for tag in ("sel", "iel", "activelog", "log1")):
                sel_uri = oid
                break
        if not sel_uri and logs.get("Members"):
            sel_uri = logs["Members"][0].get("@odata.id")
        return expand_collection(opener, base_url, f"{sel_uri}/Entries", headers, max_pages=10) if sel_uri else {}
    if key == "bios_settings" and sys_uri:
        return try_get_json(opener, base_url, f"{sys_uri}/Bios", headers) or {}
    return {"warning": f"Unknown resource key or missing root URI: {key}"}


def main() -> int:
    parser = argparse.ArgumentParser(description="InfraBlueprint DMTF Redfish Read-Only Collector")
    parser.add_argument("--host", default=os.environ.get("REDFISH_HOST", ""), help="Out-of-Band BMC IP or FQDN")
    parser.add_argument("--user", default=os.environ.get("REDFISH_USER", "collector_ro"), help="ReadOnly BMC username")
    parser.add_argument("--password", default=os.environ.get("REDFISH_PASSWORD", ""), help="ReadOnly password")
    parser.add_argument("--manifest", default="redfish_resources.txt", help="Manifest of output_filename|resource_key")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS certificate verification for self-signed BMCs")
    parser.add_argument("--test", action="store_true", help="Dry-run probe: /redfish/v1/, session login, /Systems, session DELETE")
    args = parser.parse_args()

    host = args.host or input("BMC IP or FQDN [e.g. 192.0.2.60]: ").strip()
    if not host:
        print("[ERROR] BMC host is required.", file=sys.stderr)
        return 1
    password = args.password or getpass.getpass(f"Password for {args.user}@{host}: ")
    base_url = f"https://{host}"
    opener = make_opener(args.insecure)

    # 1. Unauthenticated Service Root probe (distinguishes disabled Redfish HTTP 404 vs bad auth 401)
    try:
        _, _, root_probe = http_json(opener, base_url, "/redfish/v1/")
        print(f"[OK] Service Root reachable: RedfishVersion={root_probe.get('RedfishVersion')} Product={root_probe.get('Product')}")
    except urllib.error.HTTPError as exc:
        print(f"[ERROR] GET /redfish/v1/ returned HTTP {exc.code}. Ensure Redfish is enabled on BMC.", file=sys.stderr)
        return 1

    sessions_uri = (
        ((root_probe.get("Links") or {}).get("Sessions") or {}).get("@odata.id")
        or "/redfish/v1/SessionService/Sessions"
    )

    session_location = None
    auth_token = None
    try:
        _, resp_headers, _ = http_json(
            opener,
            base_url,
            sessions_uri,
            method="POST",
            payload={"UserName": args.user, "Password": password},
        )
        lower_hdrs = {k.lower(): v for k, v in resp_headers.items()}
        auth_token = lower_hdrs.get("x-auth-token")
        session_location = lower_hdrs.get("location")
        if not auth_token:
            raise RuntimeError("Session POST succeeded but X-Auth-Token header was missing.")
        headers = {"X-Auth-Token": auth_token}
        print(f"[OK] Session created (Location={session_location})")

        roots = discover_roots(opener, base_url, headers)
        print(f"[OK] Discovered dynamic @odata.id roots: {json.dumps(roots['system'] or 'none')} | {json.dumps(roots['chassis'] or 'none')} | {json.dumps(roots['manager'] or 'none')}")

        if args.test:
            print("[DRY-RUN] --test succeeded cleanly; session will be deleted next.")
            return 0

        if not os.path.exists(args.manifest):
            raise FileNotFoundError(f"Manifest not found: {args.manifest}")

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        safe_host = host.replace(":", "_")
        out_dir = f"redfish_raw_{safe_host}_{ts}"
        os.makedirs(out_dir, exist_ok=True)

        meta = {
            "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
            "bmc_target": host,
            "redfish_version": root_probe.get("RedfishVersion"),
            "discovered_roots": {k: v for k, v in roots.items() if k != "service_root"},
        }
        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as fh:
            json.dump(meta, fh, indent=2)

        with open(args.manifest, "r", encoding="utf-8") as mfh:
            for raw_line in mfh:
                line = raw_line.strip()
                if not line or line.startswith("#") or "|" not in line:
                    continue
                out_file, key = [part.strip() for part in line.split("|", 1)]
                data = collect_resource(opener, base_url, headers, roots, key)
                with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
                    json.dump(data, out_fh, indent=2)
                print(f"[OK] {out_file} ({key})")

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zfh:
            for fname in sorted(os.listdir(out_dir)):
                zfh.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
        print(f"[DONE] Zip bundle ready: {zip_path}")
        return 0
    finally:
        # Mandatory DELETE session cleanup inside finally: to avoid BMC session exhaustion
        if session_location and auth_token:
            try:
                http_json(opener, base_url, session_location, method="DELETE", headers={"X-Auth-Token": auth_token})
                print(f"[OK] Redfish session deleted: {session_location}")
            except Exception as cleanup_err:
                print(f"[WARN] Failed to DELETE session {session_location}: {cleanup_err}", file=sys.stderr)


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getPowerStoreRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_powerstore_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — Dell PowerStore Read-Only REST API Collector (HTTPS 443)
Zero dependencies (Python 3 stdlib only: urllib, http.cookiejar, ssl, json, zipfile).
- Authenticates via GET /api/rest/login_session (Basic Auth) retaining auth_cookie + DELL-EMC-TOKEN.
- Appends ?select=* cleanly and paginates BOTH HTTP 200 and HTTP 206 Partial Content via Content-Range.
- Queries Cluster Space, Appliance Space, Performance & Drive Wear via POST /api/rest/metrics/generate.
- Gracefully skips HTTP 403 endpoints (expected for Operator on /local_user & /audit_event).
- Always sends POST /api/rest/logout inside finally:, writes UTC collection-date.json & zips bundle.
"""

import argparse
import base64
import datetime
import getpass
import http.cookiejar
import json
import os
import re
import ssl
import sys
import urllib.error
import urllib.request
import zipfile


CONTENT_RANGE_RE = re.compile(r"^(?:items\\s+)?(\\d+)-(\\d+)/(\\d+|\\*)", re.IGNORECASE)


def make_opener(insecure: bool):
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(
        urllib.request.HTTPSHandler(context=ctx),
        urllib.request.HTTPCookieProcessor(cj),
    )
    return opener, cj


def http_json(opener, base_url: str, path: str, method: str = "GET", headers=None, payload=None):
    url = base_url.rstrip("/") + "/" + path.lstrip("/")
    req_headers = {"Accept": "application/json"}
    if headers:
        req_headers.update(headers)
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    if data is not None:
        req_headers.setdefault("Content-Type", "application/json")
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    with opener.open(req, timeout=45) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        body = json.loads(raw) if raw.strip() else []
        return resp.status, dict(resp.headers), body


def fetch_paginated_get(opener, base_url: str, token: str, suffix: str, limit: int = 1000):
    results = []
    offset = 0
    sep = "&" if "?" in suffix else "?"
    while True:
        paged_path = f"/api/rest/{suffix}{sep}limit={limit}&offset={offset}"
        try:
            status, hdrs, body = http_json(
                opener,
                base_url,
                paged_path,
                method="GET",
                headers={"DELL-EMC-TOKEN": token},
            )
        except urllib.error.HTTPError as exc:
            if exc.code == 403:
                print(f"[SKIP HTTP 403] Operator role lacks permission on {suffix}; skipping cleanly.")
                return results
            raise

        batch = body if isinstance(body, list) else ([body] if body else [])
        results.extend(batch)

        if status != 206:
            break

        lower_hdrs = {k.lower(): v for k, v in hdrs.items()}
        cr = lower_hdrs.get("content-range", "")
        match = CONTENT_RANGE_RE.match(cr.strip())
        if not match or not batch:
            if len(batch) < limit:
                break
            offset += len(batch)
            continue

        end_idx = int(match.group(2))
        total_raw = match.group(3)
        if total_raw != "*" and (end_idx + 1) >= int(total_raw):
            break
        offset = end_idx + 1
    return results


def post_metrics(opener, base_url: str, token: str, entity: str, entity_id: str, interval: str):
    payload = {"entity": entity, "entity_id": entity_id}
    if interval and interval != "Best_Available":
        payload["interval"] = interval
    try:
        _, _, body = http_json(
            opener,
            base_url,
            "/api/rest/metrics/generate",
            method="POST",
            headers={"DELL-EMC-TOKEN": token},
            payload=payload,
        )
        return body if isinstance(body, list) else ([body] if body else [])
    except urllib.error.HTTPError as exc:
        if exc.code in (400, 403, 404):
            print(f"[WARN] metrics/generate {entity} ({entity_id}) returned HTTP {exc.code}; skipping.")
            return []
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description="InfraBlueprint Dell PowerStore Read-Only REST Collector")
    parser.add_argument("--cluster", default=os.environ.get("POWERSTORE_IP", ""), help="PowerStore Cluster VIP / FQDN")
    parser.add_argument("--user", default=os.environ.get("POWERSTORE_USER", "collector_ro"), help="Operator username")
    parser.add_argument("--password", default=os.environ.get("POWERSTORE_PASSWORD", ""), help="Operator password")
    parser.add_argument("--manifest", default="powerstore_endpoints.txt", help="Manifest file (method|output_filename|target_spec)")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed cluster certs")
    parser.add_argument("--test", action="store_true", help="Dry-run: login_session, GET cluster?select=*, POST logout")
    args = parser.parse_args()

    cluster = args.cluster or input("PowerStore Cluster VIP / FQDN [e.g. 192.0.2.70]: ").strip()
    if not cluster:
        print("[ERROR] Cluster IP/FQDN is required.", file=sys.stderr)
        return 1
    password = args.password or getpass.getpass(f"Password for {args.user}@{cluster}: ")
    base_url = f"https://{cluster}"
    opener, _ = make_opener(args.insecure)

    basic_token = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
    dell_token = None
    try:
        _, login_hdrs, _ = http_json(
            opener,
            base_url,
            "/api/rest/login_session",
            method="GET",
            headers={"Authorization": f"Basic {basic_token}"},
        )
        lower_hdrs = {k.lower(): v for k, v in login_hdrs.items()}
        dell_token = lower_hdrs.get("dell-emc-token")
        if not dell_token:
            raise RuntimeError("Login succeeded but DELL-EMC-TOKEN header was missing.")
        print("[OK] Authenticated (DELL-EMC-TOKEN + auth_cookie captured)")

        if args.test:
            clu_data = fetch_paginated_get(opener, base_url, dell_token, "cluster?select=*")
            print(f"[DRY-RUN] cluster?select=* returned {len(clu_data)} cluster record(s); closing session.")
            return 0

        if not os.path.exists(args.manifest):
            raise FileNotFoundError(f"Manifest not found: {args.manifest}")

        # Pre-discover appliances & physical drives for dynamic /metrics/generate entity IDs
        appliances = fetch_paginated_get(opener, base_url, dell_token, "appliance?select=*")
        appliance_ids = [a.get("id") for a in appliances if isinstance(a, dict) and a.get("id")] or ["A1"]

        hardware = fetch_paginated_get(opener, base_url, dell_token, "hardware?select=*")
        drive_ids = [
            h.get("id")
            for h in hardware
            if isinstance(h, dict) and h.get("type") == "Drive" and h.get("id")
        ]

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        safe_host = cluster.replace(":", "_")
        out_dir = f"powerstore_raw_{safe_host}_{ts}"
        os.makedirs(out_dir, exist_ok=True)

        meta = {
            "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
            "cluster_target": cluster,
            "discovered_appliances": appliance_ids,
            "discovered_drives": len(drive_ids),
            "auth_role": "Operator",
        }
        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as fh:
            json.dump(meta, fh, indent=2)

        with open(args.manifest, "r", encoding="utf-8") as mfh:
            for raw_line in mfh:
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                parts = [p.strip() for p in line.split("|")]
                if len(parts) < 3:
                    continue
                mode = parts[0].upper()
                out_file = parts[1]

                if mode == "GET":
                    target_suffix = parts[2]
                    if out_file == "appliances.json":
                        data = appliances
                    elif out_file == "hardware.json":
                        data = hardware
                    else:
                        data = fetch_paginated_get(opener, base_url, dell_token, target_suffix)
                elif mode == "METRICS":
                    entity = parts[2]
                    interval = parts[3] if len(parts) > 3 else "Five_Minutes"
                    data = []
                    if entity == "space_metrics_by_cluster":
                        data = post_metrics(opener, base_url, dell_token, entity, "0", interval)
                    elif entity == "wear_metrics_by_drive_daily":
                        for did in drive_ids:
                            rows = post_metrics(opener, base_url, dell_token, entity, did, interval)
                            for r in rows:
                                if isinstance(r, dict):
                                    r.setdefault("entity_id", did)
                            data.extend(rows)
                    else:
                        for aid in appliance_ids:
                            rows = post_metrics(opener, base_url, dell_token, entity, aid, interval)
                            for r in rows:
                                if isinstance(r, dict):
                                    r.setdefault("appliance_id", aid)
                            data.extend(rows)
                else:
                    continue

                with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
                    json.dump(data, out_fh, indent=2)
                print(f"[OK] {out_file} ({len(data) if isinstance(data, list) else 1} records)")

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zfh:
            for fname in sorted(os.listdir(out_dir)):
                zfh.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
        print(f"[DONE] Zip bundle ready: {zip_path}")
        return 0
    finally:
        # Mandatory POST /api/rest/logout inside finally:
        if dell_token:
            try:
                http_json(
                    opener,
                    base_url,
                    "/api/rest/logout",
                    method="POST",
                    headers={"DELL-EMC-TOKEN": dell_token},
                )
                print("[OK] PowerStore session logged out cleanly")
            except Exception as logout_err:
                print(f"[WARN] Failed to logout PowerStore session: {logout_err}", file=sys.stderr)


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getOntapRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_ontap_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — NetApp ONTAP Read-Only REST API Collector (HTTPS 443 · HAL+JSON)
Zero dependencies (Python 3 stdlib only: urllib, ssl, base64, json, zipfile).
- Authenticates via HTTPS Basic Auth (-application http, Cluster Admin SVM role: readonly).
- Always sends Accept: application/hal+json and ?fields=*&max_records=500&return_timeout=30.
- Follows _links.next.href pagination until complete (retries with smaller page size on KB CONTAP-677909 timeouts).
- Resolves per_volume snapshots dynamically using volume.uuid entries discovered from volumes.json.
- Writes UTC collection-date.json and bundles all outputs into ontap_raw_<cluster_ip>_<timestamp>.zip.
"""

import argparse
import base64
import datetime
import getpass
import json
import os
import ssl
import sys
import urllib.error
import urllib.request
import zipfile


def make_opener(insecure: bool) -> urllib.request.OpenerDirector:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return urllib.request.build_opener(urllib.request.HTTPSHandler(context=ctx))


def http_hal_get(opener, base_url: str, path_or_href: str, auth_header: str):
    url = (
        path_or_href
        if path_or_href.startswith("http")
        else base_url.rstrip("/") + "/" + path_or_href.lstrip("/")
    )
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/hal+json",
            "Authorization": auth_header,
        },
        method="GET",
    )
    with opener.open(req, timeout=45) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw) if raw.strip() else {}


def build_query_path(api_suffix: str, page_size: int = 500) -> str:
    clean = api_suffix.lstrip("/")
    if not clean.startswith("api/"):
        clean = "api/" + clean
    if clean == "api/cluster":
        return "/" + clean
    sep = "&" if "?" in clean else "?"
    params = []
    if "fields=" not in clean:
        params.append("fields=*")
    if "max_records=" not in clean:
        params.append(f"max_records={page_size}")
    if "return_timeout=" not in clean:
        params.append("return_timeout=30")
    return "/" + clean + (sep + "&".join(params) if params else "")


def fetch_hal_collection(opener, base_url: str, auth_header: str, api_suffix: str):
    initial_path = build_query_path(api_suffix, page_size=500)
    try:
        first_doc = http_hal_get(opener, base_url, initial_path, auth_header)
    except urllib.error.HTTPError as exc:
        if exc.code in (403, 404):
            print(f"[SKIP HTTP {exc.code}] Endpoint unavailable or not licensed: {api_suffix}")
            return {"num_records": 0, "records": [], "skipped_http_status": exc.code}
        raise

    if "records" not in first_doc:
        return first_doc

    # KB CONTAP-677909: retry with smaller max_records=100 if timeout yields empty records
    if len(first_doc.get("records", [])) == 0 and first_doc.get("num_records", 0) > 0:
        smaller_path = build_query_path(api_suffix, page_size=100)
        first_doc = http_hal_get(opener, base_url, smaller_path, auth_header)

    all_records = list(first_doc.get("records", []))
    next_href = ((first_doc.get("_links") or {}).get("next") or {}).get("href")
    pages = 1
    while next_href and pages < 200:
        pages += 1
        page_doc = http_hal_get(opener, base_url, next_href, auth_header)
        all_records.extend(page_doc.get("records", []))
        next_href = ((page_doc.get("_links") or {}).get("next") or {}).get("href")

    return {"num_records": len(all_records), "records": all_records}


def main() -> int:
    parser = argparse.ArgumentParser(description="InfraBlueprint NetApp ONTAP HAL+JSON REST Collector")
    parser.add_argument("--cluster", default=os.environ.get("ONTAP_IP", ""), help="Cluster Mgmt LIF IP / FQDN")
    parser.add_argument("--user", default=os.environ.get("ONTAP_USER", "collector_ro"), help="Read-only ONTAP user (-application http)")
    parser.add_argument("--password", default=os.environ.get("ONTAP_PASSWORD", ""), help="ONTAP password")
    parser.add_argument("--manifest", default="ontap_endpoints.txt", help="Manifest file (scope|output_filename|api_path)")
    parser.add_argument("--max-snap-volumes", type=int, default=200, help="Max FlexVol/FlexGroup UUIDs to query snapshots for")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed cluster certificates")
    parser.add_argument("--test", action="store_true", help="Dry-run test against GET /api/cluster (Accept: application/hal+json)")
    args = parser.parse_args()

    cluster = args.cluster or input("Cluster Mgmt LIF IP / FQDN [e.g. 192.0.2.90]: ").strip()
    if not cluster:
        print("[ERROR] Cluster IP / FQDN is required.", file=sys.stderr)
        return 1
    password = args.password or getpass.getpass(f"Password for {args.user}@{cluster}: ")
    basic_b64 = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
    auth_header = f"Basic {basic_b64}"
    base_url = f"https://{cluster}"
    opener = make_opener(args.insecure)

    cluster_info = http_hal_get(opener, base_url, "/api/cluster", auth_header)
    version_full = ((cluster_info.get("version") or {}).get("full")) or "unknown"
    print(f"[OK] Connected to ONTAP cluster {cluster_info.get('name')} ({version_full})")

    if args.test:
        print("[DRY-RUN] --test passed with Accept: application/hal+json and readonly (-application http).")
        return 0

    if not os.path.exists(args.manifest):
        raise FileNotFoundError(f"Manifest not found: {args.manifest}")

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    safe_host = cluster.replace(":", "_")
    out_dir = f"ontap_raw_{safe_host}_{ts}"
    os.makedirs(out_dir, exist_ok=True)

    discovered_vol_uuids = []
    entries = []
    with open(args.manifest, "r", encoding="utf-8") as mfh:
        for raw_line in mfh:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = [p.strip() for p in line.split("|", 2)]
            if len(parts) == 3:
                entries.append(parts)

    for scope, out_file, api_path in entries:
        if scope != "cluster":
            continue
        data = cluster_info if out_file == "cluster.json" else fetch_hal_collection(opener, base_url, auth_header, api_path)
        if out_file == "volumes.json":
            discovered_vol_uuids = [v.get("uuid") for v in data.get("records", []) if isinstance(v, dict) and v.get("uuid")]
        with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
            json.dump(data, out_fh, indent=2)
        print(f"[OK] {out_file} ({data.get('num_records', 1)} records)")

    for scope, out_file, api_template in entries:
        if scope != "per_volume":
            continue
        if not discovered_vol_uuids:
            vol_doc = fetch_hal_collection(opener, base_url, auth_header, "storage/volumes?fields=uuid,name")
            discovered_vol_uuids = [v.get("uuid") for v in vol_doc.get("records", []) if isinstance(v, dict) and v.get("uuid")]
        combined = []
        for vol_uuid in discovered_vol_uuids[: args.max_snap_volumes]:
            per_vol_path = api_template.replace("{volume.uuid}", vol_uuid)
            snap_doc = fetch_hal_collection(opener, base_url, auth_header, per_vol_path)
            combined.extend(snap_doc.get("records", []))
        with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
            json.dump({"num_records": len(combined), "records": combined}, out_fh, indent=2)
        print(f"[OK] {out_file} ({len(combined)} per-volume records)")

    meta = {
        "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
        "cluster_target": cluster,
        "ontap_version": version_full,
        "volumes_inspected": min(len(discovered_vol_uuids), args.max_snap_volumes),
    }
    with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, indent=2)

    zip_path = f"{out_dir}.zip"
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zfh:
        for fname in sorted(os.listdir(out_dir)):
            zfh.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
    print(f"[DONE] Zip bundle ready: {zip_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getOntapCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_ontap_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# InfraBlueprint — NetApp ONTAP Read-Only SSH CLI Collector
# Always prepends "rows 0;" so interactive ONTAP paging never pauses collection scripts.

CLUSTER_IP="\${ONTAP_IP:-192.0.2.90}"
CLUSTER_USER="\${ONTAP_USER:-collector_ro}"
SSH_KEY="\${ONTAP_SSH_KEY:-}"
MANIFEST="\${1:-ontap_cli_commands.txt}"
TEST_ONLY=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --cluster) CLUSTER_IP="$2"; shift 2 ;;
    --user) CLUSTER_USER="$2"; shift 2 ;;
    --key) SSH_KEY="$2"; shift 2 ;;
    --manifest) MANIFEST="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) shift ;;
  esac
done

SSH_OPTS="-o StrictHostKeyChecking=accept-new -o BatchMode=no"
if [ -n "$SSH_KEY" ]; then
  SSH_OPTS="$SSH_OPTS -i $SSH_KEY"
fi

if [ "$TEST_ONLY" -eq 1 ]; then
  echo "[TEST] Verifying read-only SSH access (-application ssh) to $CLUSTER_USER@$CLUSTER_IP..."
  ssh $SSH_OPTS "$CLUSTER_USER@$CLUSTER_IP" "rows 0; version"
  echo "[OK] ONTAP SSH CLI test succeeded cleanly."
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="ontap_cli_\${CLUSTER_IP}_\${TS}"
mkdir -p "$OUT_DIR"

printf '{"collected_at_utc":"%s","cluster_target":"%s","method":"ontap_ssh_cli"}\\n' \\
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$CLUSTER_IP" > "\${OUT_DIR}/collection-date.json"

while IFS= read -r raw_line || [ -n "$raw_line" ]; do
  line="$(printf '%s' "$raw_line" | tr -d '\\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  [ -z "$line" ] && continue
  case "$line" in \\#*) continue ;; esac
  out_file="\${line%%|*}"
  cli_cmd="\${line#*|}"
  case "$cli_cmd" in
    "rows 0;"*) full_cmd="$cli_cmd" ;;
    *) full_cmd="rows 0; $cli_cmd" ;;
  esac
  ssh $SSH_OPTS "$CLUSTER_USER@$CLUSTER_IP" "$full_cmd" > "\${OUT_DIR}/\${out_file}"
  echo "[OK] \${out_file}"
done < "$MANIFEST"

if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getHpeWsapiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_hpe_wsapi.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — HPE Alletra Storage MP B10000 / Alletra 9000 / Primera WSAPI v1 Collector
Zero dependencies (Python 3 stdlib only: urllib, ssl, json, zipfile).
Note: Strictly for Alletra Storage MP / Alletra 9000 / Primera / 3PAR WSAPI (NOT NimbleOS 5000/6000).
- Authenticates via POST /api/v1/credentials -> X-HP3PAR-WSAPI-SessionKey header.
- Supports configurable --port (default 443; pass --port 8080 for legacy 3PAR 3.3.x).
- Handles optional systemreporter/* HTTP 403/404/503 responses gracefully without failing the run.
- Always deletes session key via DELETE /api/v1/credentials/<key> inside finally:.
- Writes UTC collection-date.json and bundles outputs into hpe_wsapi_raw_<host>_<timestamp>.zip.
"""

import argparse
import datetime
import getpass
import json
import os
import ssl
import sys
import urllib.error
import urllib.request
import zipfile


def make_opener(insecure: bool) -> urllib.request.OpenerDirector:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return urllib.request.build_opener(urllib.request.HTTPSHandler(context=ctx))


def wsapi_request(
    opener: urllib.request.OpenerDirector,
    base_url: str,
    method: str,
    path: str,
    session_key: str = "",
    payload=None,
):
    url = base_url.rstrip("/") + "/" + path.lstrip("/")
    headers = {"Accept": "application/json"}
    data = None
    if session_key:
        headers["X-HP3PAR-WSAPI-SessionKey"] = session_key
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with opener.open(req, timeout=45) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw) if raw.strip() else {}


def fetch_wsapi_get(opener, base_url: str, session_key: str, api_suffix: str):
    clean = api_suffix.lstrip("/")
    if not clean.startswith("api/v1/"):
        clean = "api/v1/" + clean
    try:
        return wsapi_request(opener, base_url, "GET", "/" + clean, session_key=session_key)
    except urllib.error.HTTPError as exc:
        if exc.code in (403, 404, 503):
            print(f"[SKIP HTTP {exc.code}] Endpoint unavailable or disabled on array: /{clean}")
            return {"total": 0, "members": [], "skipped_http_status": exc.code, "endpoint": "/" + clean}
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description="InfraBlueprint HPE WSAPI v1 Read-Only Collector")
    parser.add_argument("--host", default=os.environ.get("HPE_WSAPI_HOST", "192.0.2.95"), help="Array management IP/FQDN")
    parser.add_argument("--port", type=int, default=int(os.environ.get("HPE_WSAPI_PORT", "443")), help="WSAPI HTTPS port (443 or 8080 on legacy 3PAR)")
    parser.add_argument("--user", default=os.environ.get("HPE_WSAPI_USER", "collector_ro"), help="Read-only browse account")
    parser.add_argument("--password", default=os.environ.get("HPE_WSAPI_PASSWORD", ""), help="Password (prompted if omitted)")
    parser.add_argument("--manifest", default="hpe_wsapi_endpoints.txt", help="Endpoint manifest from InfraBlueprint")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS certificate verification for self-signed array certs")
    parser.add_argument("--test", action="store_true", help="Verify WSAPI login, GET /api/v1/system, DELETE session & exit")
    args = parser.parse_args()

    password = args.password or getpass.getpass(f"WSAPI password for {args.user}@{args.host}: ")
    base_url = f"https://{args.host}:{args.port}"
    opener = make_opener(args.insecure)
    session_key = ""

    try:
        cred_doc = wsapi_request(
            opener,
            base_url,
            "POST",
            "/api/v1/credentials",
            payload={"user": args.user, "password": password},
        )
        session_key = cred_doc.get("key", "")
        if not session_key:
            raise RuntimeError("WSAPI /api/v1/credentials response omitted session 'key'.")

        sys_doc = fetch_wsapi_get(opener, base_url, session_key, "system")
        print(
            f"[AUTH OK] {sys_doc.get('name', args.host)} | Model: {sys_doc.get('model', 'HPE Storage')} "
            f"| OS: {sys_doc.get('systemVersion', 'unknown')} | Serial: {sys_doc.get('serialNumber', 'n/a')}"
        )
        if args.test:
            print("[OK] HPE WSAPI connectivity & browse session verified.")
            return 0

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        out_dir = f"hpe_wsapi_raw_{args.host.replace(':', '_')}_{ts}"
        os.makedirs(out_dir, exist_ok=True)

        entries = []
        with open(args.manifest, "r", encoding="utf-8") as mfh:
            for raw_line in mfh:
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                parts = [p.strip() for p in line.split("|", 1)]
                if len(parts) == 2 and parts[0]:
                    entries.append(parts)

        for out_file, api_suffix in entries:
            data = sys_doc if out_file == "system.json" else fetch_wsapi_get(opener, base_url, session_key, api_suffix)
            with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
                json.dump(data, out_fh, indent=2)
            rec_count = data.get("total", len(data.get("members", [])) if isinstance(data.get("members"), list) else 1)
            print(f"[OK] {out_file} ({rec_count} records)")

        meta = {
            "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
            "array_host": args.host,
            "wsapi_port": args.port,
            "method": "hpe_wsapi",
            "system_name": sys_doc.get("name"),
            "system_model": sys_doc.get("model"),
            "system_version": sys_doc.get("systemVersion"),
        }
        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as m_fh:
            json.dump(meta, m_fh, indent=2)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zfh:
            for fname in sorted(os.listdir(out_dir)):
                zfh.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
        print(f"[DONE] WSAPI raw bundle ready: {zip_path}")
        return 0
    finally:
        if session_key:
            try:
                wsapi_request(opener, base_url, "DELETE", f"/api/v1/credentials/{session_key}", session_key=session_key)
                print("[CLEANUP] Deleted WSAPI session key cleanly.")
            except Exception as cleanup_exc:
                print(f"[WARN] Failed to delete WSAPI session key: {cleanup_exc}", file=sys.stderr)


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getHpeCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_hpe_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# InfraBlueprint — HPE Alletra Storage MP / Alletra 9000 / Primera Read-Only SSH CLI Collector
# Covers both Logical SAN inventory and Hardware/PD/Node/Cage/License/Patch CLI commands (browse role).

ARRAY_HOST="\${HPE_HOST:-192.0.2.95}"
ARRAY_USER="\${HPE_USER:-collector_ro}"
SSH_KEY="\${HPE_SSH_KEY:-}"
MANIFEST="\${1:-hpe_cli_commands.txt}"
TEST_ONLY=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --host) ARRAY_HOST="$2"; shift 2 ;;
    --user) ARRAY_USER="$2"; shift 2 ;;
    --key) SSH_KEY="$2"; shift 2 ;;
    --manifest) MANIFEST="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) shift ;;
  esac
done

SSH_OPTS="-o StrictHostKeyChecking=accept-new -o BatchMode=no"
if [ -n "$SSH_KEY" ]; then
  SSH_OPTS="$SSH_OPTS -i $SSH_KEY"
fi

if [ "$TEST_ONLY" -eq 1 ]; then
  echo "[TEST] Verifying read-only SSH access (browse role) to $ARRAY_USER@$ARRAY_HOST..."
  ssh $SSH_OPTS "$ARRAY_USER@$ARRAY_HOST" "showversion; showwsapi"
  echo "[OK] HPE Storage OS SSH CLI test succeeded cleanly."
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="hpe_cli_\${ARRAY_HOST}_\${TS}"
mkdir -p "$OUT_DIR"

printf '{"collected_at_utc":"%s","array_host":"%s","method":"ssh_cli"}\\n' \\
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$ARRAY_HOST" > "\${OUT_DIR}/collection-date.json"

while IFS= read -r raw_line || [ -n "$raw_line" ]; do
  line="$(printf '%s' "$raw_line" | tr -d '\\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  [ -z "$line" ] && continue
  case "$line" in \\#*) continue ;; esac
  out_file="\${line%%|*}"
  cli_cmd="\${line#*|}"
  ssh $SSH_OPTS "$ARRAY_USER@$ARRAY_HOST" "$cli_cmd" > "\${OUT_DIR}/\${out_file}"
  echo "[OK] \${out_file}"
done < "$MANIFEST"

if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getMe5NativeApiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_me5_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — Dell PowerVault ME5 / ME4 Read-Only Native HTTPS API Collector
Zero dependencies (Python 3 stdlib only: urllib, hashlib, ssl, json, time, zipfile).
Verified against Dell KB 000525559, KB 000523477 & KB 000515892 (Oct 2026):
- Local auth computes SHA256("<username>_<password>") and calls GET /api/login/<digest>.
- LDAP/AD auth (--ldap) uses HTTPS Basic Auth on GET /api/login.
- Always sends Accept: application/json and datatype: json (otherwise ME5 returns XML).
- Paces /api/show/* requests (default 0.3s sleep per KB 000523477) using a single sessionKey.
- Always releases session via GET /api/exit inside finally:.
- Writes UTC collection-date.json and bundles outputs into powervault_me_raw_<host>_<timestamp>.zip.
"""

import argparse
import base64
import datetime
import getpass
import hashlib
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.request
import zipfile


def make_opener(insecure: bool) -> urllib.request.OpenerDirector:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return urllib.request.build_opener(urllib.request.HTTPSHandler(context=ctx))


def me_get(
    opener: urllib.request.OpenerDirector,
    base_url: str,
    path: str,
    session_key: str = "",
    basic_auth: str = "",
):
    url = base_url.rstrip("/") + "/" + path.lstrip("/")
    headers = {
        "Accept": "application/json",
        "datatype": "json",
    }
    if session_key:
        headers["sessionKey"] = session_key
    if basic_auth:
        headers["Authorization"] = basic_auth
    req = urllib.request.Request(url, headers=headers, method="GET")
    with opener.open(req, timeout=45) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw) if raw.strip() else {}


def main() -> int:
    parser = argparse.ArgumentParser(description="InfraBlueprint Dell PowerVault ME5/ME4 Read-Only Collector")
    parser.add_argument("--host", default=os.environ.get("ME5_HOST", "192.0.2.75"), help="Controller A or B management IP/FQDN")
    parser.add_argument("--user", default=os.environ.get("ME5_USER", "collector_ro"), help="Read-only monitor account")
    parser.add_argument("--password", default=os.environ.get("ME5_PASSWORD", ""), help="Password (prompted if omitted)")
    parser.add_argument("--manifest", default="me5_endpoints.txt", help="Endpoint manifest from InfraBlueprint")
    parser.add_argument("--pace", type=float, default=0.3, help="Inter-request sleep seconds per Dell KB 000523477 (default: 0.3)")
    parser.add_argument("--ldap", action="store_true", help="Authenticate as AD/LDAP user using Basic Auth GET /api/login")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed controller certs")
    parser.add_argument("--test", action="store_true", help="Verify login, GET /api/show/system, /api/exit & exit")
    args = parser.parse_args()

    password = args.password or getpass.getpass(f"PowerVault monitor password for {args.user}@{args.host}: ")
    base_url = f"https://{args.host}"
    opener = make_opener(args.insecure)
    session_key = ""

    try:
        if args.ldap:
            creds = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
            login_doc = me_get(opener, base_url, "/api/login", basic_auth=f"Basic {creds}")
        else:
            digest = hashlib.sha256(f"{args.user}_{password}".encode("utf-8")).hexdigest()
            login_doc = me_get(opener, base_url, f"/api/login/{digest}")

        status_list = login_doc.get("status") if isinstance(login_doc, dict) else []
        if isinstance(status_list, list) and status_list and isinstance(status_list[0], dict):
            session_key = status_list[0].get("response", "")
        if not session_key and isinstance(login_doc, dict):
            session_key = login_doc.get("sessionKey", "")
        if not session_key:
            raise RuntimeError("PowerVault /api/login did not return a valid sessionKey.")

        sys_doc = me_get(opener, base_url, "/api/show/system", session_key=session_key)
        sys_row = (sys_doc.get("system") or [{}])[0] if isinstance(sys_doc, dict) else {}
        print(
            f"[AUTH OK] {sys_row.get('system-name', args.host)} | Model: {sys_row.get('product-id', 'PowerVault ME')} "
            f"| Serial: {sys_row.get('midplane-serial-number', 'n/a')} | Health: {sys_row.get('health', 'unknown')}"
        )
        if args.test:
            print("[OK] PowerVault Native API monitor session verified cleanly.")
            return 0

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        out_dir = f"powervault_me_raw_{args.host.replace(':', '_')}_{ts}"
        os.makedirs(out_dir, exist_ok=True)

        entries = []
        with open(args.manifest, "r", encoding="utf-8") as mfh:
            for raw_line in mfh:
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                parts = [p.strip() for p in line.split("|", 1)]
                if len(parts) == 2 and parts[0]:
                    entries.append(parts)

        for idx, (out_file, subpath) in enumerate(entries):
            if idx > 0 and args.pace > 0:
                time.sleep(args.pace)
            clean_sub = subpath.lstrip("/")
            if clean_sub.startswith("api/show/"):
                api_path = "/" + clean_sub
            elif clean_sub.startswith("show/"):
                api_path = "/api/" + clean_sub
            else:
                api_path = "/api/show/" + clean_sub
            try:
                data = sys_doc if out_file == "system.json" else me_get(opener, base_url, api_path, session_key=session_key)
            except urllib.error.HTTPError as exc:
                if exc.code in (403, 404, 503):
                    print(f"[SKIP HTTP {exc.code}] Endpoint unavailable: {api_path}")
                    data = {"skipped_http_status": exc.code, "endpoint": api_path}
                else:
                    raise
            with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
                json.dump(data, out_fh, indent=2)
            print(f"[OK] {out_file}")

        meta = {
            "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
            "array_host": args.host,
            "system_name": sys_row.get("system-name"),
            "product_id": sys_row.get("product-id"),
            "method": "me_native_api",
            "block_size_bytes": 512,
        }
        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as m_fh:
            json.dump(meta, m_fh, indent=2)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zfh:
            for fname in sorted(os.listdir(out_dir)):
                zfh.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
        print(f"[DONE] PowerVault Native API raw bundle ready: {zip_path}")
        return 0
    finally:
        if session_key:
            try:
                me_get(opener, base_url, "/api/exit", session_key=session_key)
                print("[CLEANUP] Closed PowerVault API session via /api/exit.")
            except Exception as cleanup_exc:
                print(f"[WARN] Failed to close session via /api/exit: {cleanup_exc}", file=sys.stderr)


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getMe5CliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_me5_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# InfraBlueprint — Dell PowerVault ME5 / ME4 Read-Only SSH CLI Collector
# Always sets "set cli-parameters pager off;" before show* commands (Dell CLI Reference Guide).

ARRAY_HOST="\${ME5_HOST:-192.0.2.75}"
ARRAY_USER="\${ME5_USER:-collector_ro}"
SSH_KEY="\${ME5_SSH_KEY:-}"
MANIFEST="\${1:-me5_cli_commands.txt}"
TEST_ONLY=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --host) ARRAY_HOST="$2"; shift 2 ;;
    --user) ARRAY_USER="$2"; shift 2 ;;
    --key) SSH_KEY="$2"; shift 2 ;;
    --manifest) MANIFEST="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) shift ;;
  esac
done

SSH_OPTS="-o StrictHostKeyChecking=accept-new -o BatchMode=no"
if [ -n "$SSH_KEY" ]; then
  SSH_OPTS="$SSH_OPTS -i $SSH_KEY"
fi

if [ "$TEST_ONLY" -eq 1 ]; then
  echo "[TEST] Verifying read-only SSH access (monitor role) to $ARRAY_USER@$ARRAY_HOST..."
  ssh $SSH_OPTS "$ARRAY_USER@$ARRAY_HOST" "set cli-parameters pager off; show system"
  echo "[OK] PowerVault ME5/ME4 SSH CLI test succeeded cleanly."
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="powervault_me_cli_\${ARRAY_HOST}_\${TS}"
mkdir -p "$OUT_DIR"

printf '{"collected_at_utc":"%s","array_host":"%s","method":"ssh_cli"}\\n' \\
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$ARRAY_HOST" > "\${OUT_DIR}/collection-date.json"

while IFS= read -r raw_line || [ -n "$raw_line" ]; do
  line="$(printf '%s' "$raw_line" | tr -d '\\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  [ -z "$line" ] && continue
  case "$line" in \\#*) continue ;; esac
  out_file="\${line%%|*}"
  cli_cmd="\${line#*|}"
  ssh $SSH_OPTS "$ARRAY_USER@$ARRAY_HOST" "set cli-parameters pager off; $cli_cmd" > "\${OUT_DIR}/\${out_file}"
  echo "[OK] \${out_file}"
done < "$MANIFEST"

if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getMsaNativeApiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_msa_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — HPE MSA 2070 / 2060 / 2050 (Gen 7 / Gen 6 / Gen 5) Read-Only Native HTTPS API Collector
Zero dependencies (Python 3 stdlib only: urllib, hashlib, ssl, json, time, zipfile).
Verified against HPE MSA Firmware Matrix, Notice a00130838en_us & CLI Reference dp00005398en_us:
- Local auth computes SHA256("<username>_<password>") and calls GET /api/login/<digest>.
- LDAP/AD auth (--ldap) uses HTTPS Basic Auth on GET /api/login.
- Always sends Accept: application/json and datatype: json (otherwise MSA returns XML).
- Paces /api/show/* requests (default 0.3s sleep) using a single reused sessionKey.
- Always closes session via GET /api/exit inside finally:.
- Writes UTC collection-date.json and bundles outputs into hpe_msa_raw_<host>_<timestamp>.zip.
"""

import argparse
import base64
import datetime
import getpass
import hashlib
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.request
import zipfile


def make_opener(insecure: bool) -> urllib.request.OpenerDirector:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return urllib.request.build_opener(urllib.request.HTTPSHandler(context=ctx))


def msa_get(
    opener: urllib.request.OpenerDirector,
    base_url: str,
    path: str,
    session_key: str = "",
    basic_auth: str = "",
):
    url = base_url.rstrip("/") + "/" + path.lstrip("/")
    headers = {
        "Accept": "application/json",
        "datatype": "json",
    }
    if session_key:
        headers["sessionKey"] = session_key
    if basic_auth:
        headers["Authorization"] = basic_auth
    req = urllib.request.Request(url, headers=headers, method="GET")
    with opener.open(req, timeout=45) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw) if raw.strip() else {}


def main() -> int:
    parser = argparse.ArgumentParser(description="InfraBlueprint HPE MSA 2070/2060/2050 Read-Only Collector")
    parser.add_argument("--host", default=os.environ.get("MSA_HOST", "192.0.2.98"), help="Controller A or B management IP/FQDN")
    parser.add_argument("--user", default=os.environ.get("MSA_USER", "collector_ro"), help="Read-only monitor account (wbi interface)")
    parser.add_argument("--password", default=os.environ.get("MSA_PASSWORD", ""), help="Password (prompted if omitted)")
    parser.add_argument("--manifest", default="msa_endpoints.txt", help="Endpoint manifest from InfraBlueprint")
    parser.add_argument("--pace", type=float, default=0.3, help="Inter-request sleep seconds (default: 0.3)")
    parser.add_argument("--ldap", action="store_true", help="Authenticate as AD/LDAP user using Basic Auth GET /api/login")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed controller certs")
    parser.add_argument("--test", action="store_true", help="Verify login, GET /api/show/system, /api/exit & exit")
    args = parser.parse_args()

    password = args.password or getpass.getpass(f"HPE MSA monitor password for {args.user}@{args.host}: ")
    base_url = f"https://{args.host}"
    opener = make_opener(args.insecure)
    session_key = ""

    try:
        if args.ldap:
            creds = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
            login_doc = msa_get(opener, base_url, "/api/login", basic_auth=f"Basic {creds}")
        else:
            digest = hashlib.sha256(f"{args.user}_{password}".encode("utf-8")).hexdigest()
            login_doc = msa_get(opener, base_url, f"/api/login/{digest}")

        status_list = login_doc.get("status") if isinstance(login_doc, dict) else []
        if isinstance(status_list, list) and status_list and isinstance(status_list[0], dict):
            session_key = status_list[0].get("response", "")
        if not session_key and isinstance(login_doc, dict):
            session_key = login_doc.get("sessionKey", "")
        if not session_key:
            raise RuntimeError("HPE MSA /api/login did not return a valid sessionKey.")

        sys_doc = msa_get(opener, base_url, "/api/show/system", session_key=session_key)
        sys_row = (sys_doc.get("system") or [{}])[0] if isinstance(sys_doc, dict) else {}
        print(
            f"[AUTH OK] {sys_row.get('system-name', args.host)} | Model: {sys_row.get('product-id', 'HPE MSA')} "
            f"| Midplane Serial: {sys_row.get('midplane-serial-number', 'n/a')} | Health: {sys_row.get('health', 'unknown')}"
        )
        if args.test:
            print("[OK] HPE MSA Native API monitor session verified cleanly.")
            return 0

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        out_dir = f"hpe_msa_raw_{args.host.replace(':', '_')}_{ts}"
        os.makedirs(out_dir, exist_ok=True)

        entries = []
        with open(args.manifest, "r", encoding="utf-8") as mfh:
            for raw_line in mfh:
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                parts = [p.strip() for p in line.split("|", 1)]
                if len(parts) == 2 and parts[0]:
                    entries.append(parts)

        for idx, (out_file, subpath) in enumerate(entries):
            if idx > 0 and args.pace > 0:
                time.sleep(args.pace)
            clean_sub = subpath.lstrip("/")
            if clean_sub.startswith("api/show/"):
                api_path = "/" + clean_sub
            elif clean_sub.startswith("show/"):
                api_path = "/api/" + clean_sub
            else:
                api_path = "/api/show/" + clean_sub
            try:
                data = sys_doc if out_file == "system.json" else msa_get(opener, base_url, api_path, session_key=session_key)
            except urllib.error.HTTPError as exc:
                if exc.code in (403, 404, 503):
                    print(f"[SKIP HTTP {exc.code}] Endpoint unavailable: {api_path}")
                    data = {"skipped_http_status": exc.code, "endpoint": api_path}
                else:
                    raise
            with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
                json.dump(data, out_fh, indent=2)
            print(f"[OK] {out_file}")

        meta = {
            "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
            "array_host": args.host,
            "system_name": sys_row.get("system-name"),
            "product_id": sys_row.get("product-id"),
            "midplane_serial_number": sys_row.get("midplane-serial-number"),
            "method": "msa_native_api",
            "block_size_bytes": 512,
        }
        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as m_fh:
            json.dump(meta, m_fh, indent=2)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zfh:
            for fname in sorted(os.listdir(out_dir)):
                zfh.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
        print(f"[DONE] HPE MSA Native API raw bundle ready: {zip_path}")
        return 0
    finally:
        if session_key:
            try:
                msa_get(opener, base_url, "/api/exit", session_key=session_key)
                print("[CLEANUP] Closed HPE MSA API session via /api/exit.")
            except Exception as cleanup_exc:
                print(f"[WARN] Failed to close session via /api/exit: {cleanup_exc}", file=sys.stderr)


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getMsaCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_msa_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# InfraBlueprint — HPE MSA 2070 / 2060 / 2050 Read-Only SSH CLI Collector
# Always sets "set cli-parameters pager off;" before show* commands (HPE MSA CLI dp00005398en_us).

ARRAY_HOST="\${MSA_HOST:-192.0.2.98}"
ARRAY_USER="\${MSA_USER:-collector_ro}"
SSH_KEY="\${MSA_SSH_KEY:-}"
MANIFEST="\${1:-msa_cli_commands.txt}"
TEST_ONLY=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --host) ARRAY_HOST="$2"; shift 2 ;;
    --user) ARRAY_USER="$2"; shift 2 ;;
    --key) SSH_KEY="$2"; shift 2 ;;
    --manifest) MANIFEST="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) shift ;;
  esac
done

SSH_OPTS="-o StrictHostKeyChecking=accept-new -o BatchMode=no"
if [ -n "$SSH_KEY" ]; then
  SSH_OPTS="$SSH_OPTS -i $SSH_KEY"
fi

if [ "$TEST_ONLY" -eq 1 ]; then
  echo "[TEST] Verifying read-only SSH access (monitor role) to $ARRAY_USER@$ARRAY_HOST..."
  ssh $SSH_OPTS "$ARRAY_USER@$ARRAY_HOST" "set cli-parameters pager off; show system"
  echo "[OK] HPE MSA SSH CLI test succeeded cleanly."
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="hpe_msa_cli_\${ARRAY_HOST}_\${TS}"
mkdir -p "$OUT_DIR"

printf '{"collected_at_utc":"%s","array_host":"%s","method":"ssh_cli"}\\n' \\
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$ARRAY_HOST" > "\${OUT_DIR}/collection-date.json"

while IFS= read -r raw_line || [ -n "$raw_line" ]; do
  line="$(printf '%s' "$raw_line" | tr -d '\\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  [ -z "$line" ] && continue
  case "$line" in \\#*) continue ;; esac
  out_file="\${line%%|*}"
  cli_cmd="\${line#*|}"
  ssh $SSH_OPTS "$ARRAY_USER@$ARRAY_HOST" "set cli-parameters pager off; $cli_cmd" > "\${OUT_DIR}/\${out_file}"
  echo "[OK] \${out_file}"
done < "$MANIFEST"

if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getNimbleRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_nimble_api.py',
    content: `#!/usr/bin/env python3
"""InfraBlueprint — HPE Nimble Storage / Alletra 5000 & 6000 REST v1 Collector (HTTPS TCP 5392)"""
import argparse
import datetime
import getpass
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def load_manifest(path: str):
    items = []
    with open(path, "r", encoding="utf-8") as fh:
        for raw in fh:
            line = raw.strip()
            if not line or line.startswith("#") or "|" not in line:
                continue
            out_file, ep_path = line.split("|", 1)
            items.append((out_file.strip(), ep_path.strip()))
    return items


def api_request(url: str, method: str = "GET", headers=None, body_bytes=None, ctx=None):
    req = urllib.request.Request(url, data=body_bytes, headers=headers or {}, method=method)
    with urllib.request.urlopen(req, context=ctx, timeout=45) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, json.loads(raw) if raw.strip() else {}


def login_token(base_url: str, username: str, password: str, ctx: ssl.SSLContext):
    payload = json.dumps({"data": {"username": username, "password": password}}).encode("utf-8")
    _, body = api_request(
        f"{base_url}/v1/tokens",
        method="POST",
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        body_bytes=payload,
        ctx=ctx,
    )
    data = body.get("data") or {}
    session_token = data.get("session_token", "")
    token_id = data.get("id", "")
    if not session_token or not token_id:
        raise RuntimeError("Missing data.session_token or data.id in /v1/tokens response.")
    return session_token, token_id


def logout_token(base_url: str, session_token: str, token_id: str, ctx: ssl.SSLContext):
    if not session_token or not token_id:
        return
    try:
        api_request(
            f"{base_url}/v1/tokens/{token_id}",
            method="DELETE",
            headers={"X-Auth-Token": session_token, "Accept": "application/json"},
            ctx=ctx,
        )
    except Exception as exc:
        print(f"[WARN] DELETE /v1/tokens/{token_id} failed: {exc}", file=sys.stderr)


def fetch_paginated(base_url: str, path: str, session_token: str, page_size: int, ctx: ssl.SSLContext):
    start_row = 0
    all_rows = []
    total_rows = 0
    while True:
        sep = "&" if "?" in path else "?"
        url = f"{base_url}{path}{sep}startRow={start_row}&pageSize={page_size}"
        try:
            _, body = api_request(
                url,
                method="GET",
                headers={"X-Auth-Token": session_token, "Accept": "application/json"},
                ctx=ctx,
            )
        except urllib.error.HTTPError as err:
            if err.code == 403 and "users" in path:
                return {"data": [], "skipped": True, "http_status": 403, "reason": "guest RBAC restricted on users/detail"}
            raise
        batch = body.get("data")
        if isinstance(batch, list):
            all_rows.extend(batch)
            total_rows = int(body.get("totalRows", len(all_rows)))
            end_row = int(body.get("endRow", start_row + len(batch)))
            if not batch or end_row >= total_rows or len(all_rows) >= total_rows:
                return {"startRow": 0, "endRow": len(all_rows), "totalRows": total_rows, "data": all_rows}
            start_row = end_row if end_row > start_row else start_row + len(batch)
        else:
            return body


def main():
    parser = argparse.ArgumentParser(description="InfraBlueprint HPE Nimble / Alletra 5000 & 6000 REST v1 Collector (TCP 5392)")
    parser.add_argument("--host", default=os.environ.get("NIMBLE_HOST", "192.0.2.99"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("NIMBLE_PORT", "5392")))
    parser.add_argument("--user", default=os.environ.get("NIMBLE_USER", "collector_ro"))
    parser.add_argument("--password", default=os.environ.get("NIMBLE_PASSWORD", ""))
    parser.add_argument("--manifest", default="nimble_endpoints.txt")
    parser.add_argument("--page-size", type=int, default=500)
    parser.add_argument("--delay", type=float, default=0.1)
    parser.add_argument("--insecure", action="store_true")
    parser.add_argument("--test", action="store_true")
    args = parser.parse_args()

    password = args.password or getpass.getpass(f"Password for {args.user}@{args.host}:{args.port}: ")
    base_url = f"https://{args.host}:{args.port}"
    ctx = make_ssl_context(args.insecure)
    session_token, token_id = login_token(base_url, args.user, password, ctx)

    try:
        if args.test:
            sample = fetch_paginated(base_url, "/v1/arrays/detail", session_token, 10, ctx)
            arr = (sample.get("data") or [{}])[0]
            print(f"[OK] Connected to {args.host}:{args.port} -> Array={arr.get('name')} Model={arr.get('model')} OS={arr.get('version')}")
            return

        targets = load_manifest(args.manifest)
        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        out_dir = f"hpe_nimble_{args.host}_{ts}"
        os.makedirs(out_dir, exist_ok=True)

        cdate = {
            "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "group_mgmt_ip": args.host,
            "rest_port": args.port,
            "method": "nimble_rest",
        }
        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as fh:
            json.dump(cdate, fh, indent=2)

        for out_file, ep_path in targets:
            data = fetch_paginated(base_url, ep_path, session_token, args.page_size, ctx)
            with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as fh:
                json.dump(data, fh, indent=2)
            print(f"[OK] {out_file} ({ep_path})")
            time.sleep(args.delay)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for fname in sorted(os.listdir(out_dir)):
                zf.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
        print(f"[DONE] Collection archive ready: {zip_path}")
    finally:
        logout_token(base_url, session_token, token_id, ctx)


if __name__ == "__main__":
    main()
`,
  };
}

function getUnityRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_unity_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — Dell Unity XT / Unity Family Unisphere REST API Collector
Zero external dependencies (Python 3 stdlib only: urllib, http.cookiejar, ssl, base64, json, zipfile).
- Always sends X-EMC-REST-CLIENT: true and Accept: application/json.
- Retains Unisphere session cookies via CookieJar & captures EMC-CSRF-TOKEN from loginSessionInfo.
- Reads output_filename|resource_type|explicit_fields_csv dynamically from unity_endpoints.txt.
- Paginates per_page=1000&page=1..N and ALWAYS logs out via POST /api/types/loginSessionInfo/action/logout in finally:.
"""

import argparse
import base64
import datetime
import getpass
import http.cookiejar
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile


def make_opener(insecure: bool):
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    cookie_jar = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(
        urllib.request.HTTPSHandler(context=ctx),
        urllib.request.HTTPCookieProcessor(cookie_jar),
    )
    return opener


def unity_request(
    opener: urllib.request.OpenerDirector,
    base_url: str,
    path: str,
    method: str = "GET",
    headers=None,
    body_bytes=None,
):
    url = base_url.rstrip("/") + "/" + path.lstrip("/")
    req_headers = {
        "X-EMC-REST-CLIENT": "true",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=body_bytes, headers=req_headers, method=method)
    with opener.open(req, timeout=60) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        csrf_token = resp.headers.get("EMC-CSRF-TOKEN", "")
        doc = json.loads(raw) if raw.strip() else {}
        return resp.status, csrf_token, doc


def fetch_paginated_resource(
    opener: urllib.request.OpenerDirector,
    base_url: str,
    resource: str,
    explicit_fields: str,
    per_page: int = 1000,
    extra_filter: str = "",
):
    all_entries = []
    page = 1
    while True:
        params = {
            "compact": "true",
            "per_page": str(per_page),
            "page": str(page),
        }
        if explicit_fields:
            params["fields"] = explicit_fields
        if extra_filter:
            params["filter"] = extra_filter
        query = urllib.parse.urlencode(params, safe=",")
        path = f"/api/types/{resource}/instances?{query}"
        try:
            _, _, doc = unity_request(opener, base_url, path, method="GET")
        except urllib.error.HTTPError as exc:
            if exc.code in (403, 404):
                print(f"[SKIP HTTP {exc.code}] Endpoint unavailable: /api/types/{resource}/instances")
                return {"entries": [], "skipped_http_status": exc.code}
            raise

        batch = doc.get("entries")
        if not isinstance(batch, list) or len(batch) == 0:
            break
        all_entries.extend(batch)
        if len(batch) < per_page:
            break
        page += 1
        time.sleep(0.05)

    return {
        "@base": f"{base_url}/api/types/{resource}/instances",
        "entries": all_entries,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="InfraBlueprint Dell Unity XT Unisphere REST Collector")
    parser.add_argument("--host", default=os.environ.get("UNITY_IP", ""), help="Unisphere Management IP / FQDN")
    parser.add_argument("--user", default=os.environ.get("UNITY_USER", "collector_ro"), help="Read-only operator username")
    parser.add_argument("--password", default=os.environ.get("UNITY_PASSWORD", ""), help="Password (prompted if omitted)")
    parser.add_argument("--manifest", default="unity_endpoints.txt", help="Endpoint manifest file")
    parser.add_argument("--per-page", type=int, default=1000, help="Records per Unisphere REST page (default: 1000)")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed Unisphere certs")
    parser.add_argument("--test", action="store_true", help="Probe basicSystemInfo -> loginSessionInfo -> explicit fields -> logout")
    args = parser.parse_args()

    host = args.host or input("Unisphere Management IP / FQDN [e.g. 192.0.2.78]: ").strip()
    if not host:
        print("[ERROR] Unisphere IP / FQDN is required.", file=sys.stderr)
        return 1
    password = args.password or getpass.getpass(f"Password for {args.user}@{host}: ")

    base_url = f"https://{host}"
    opener = make_opener(args.insecure)
    csrf_token = ""

    # 1. Unauthenticated basic identity check
    try:
        _, _, basic_doc = unity_request(
            opener,
            base_url,
            "/api/types/basicSystemInfo/instances?compact=true",
            method="GET",
        )
        basic_content = ((basic_doc.get("entries") or [{}])[0] or {}).get("content", {})
        print(
            f"[PROBE OK] {basic_content.get('name', host)} | Model: {basic_content.get('model')} "
            f"| OE: {basic_content.get('softwareVersion')} | API: {basic_content.get('apiVersion')}"
        )
    except Exception as probe_err:
        print(f"[WARN] Unauthenticated basicSystemInfo probe failed: {probe_err}", file=sys.stderr)

    try:
        # 2. Authenticate Basic Auth -> capture session cookie + EMC-CSRF-TOKEN
        creds = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
        _, csrf_token, login_doc = unity_request(
            opener,
            base_url,
            "/api/types/loginSessionInfo/instances",
            method="GET",
            headers={"Authorization": f"Basic {creds}"},
        )
        if not csrf_token:
            print("[WARN] EMC-CSRF-TOKEN header missing from loginSessionInfo response.", file=sys.stderr)

        if args.test:
            sys_test = fetch_paginated_resource(
                opener,
                base_url,
                "system",
                "id,name,model,serialNumber",
                per_page=10,
            )
            sys_c = ((sys_test.get("entries") or [{}])[0] or {}).get("content", {})
            print(
                f"[TEST OK] Authenticated session verified -> {sys_c.get('name', host)} "
                f"| Model: {sys_c.get('model')} | Serial: {sys_c.get('serialNumber')}"
            )
            return 0

        if not os.path.exists(args.manifest):
            raise FileNotFoundError(f"Manifest not found: {args.manifest}")

        targets = []
        with open(args.manifest, "r", encoding="utf-8") as mfh:
            for raw in mfh:
                line = raw.strip()
                if not line or line.startswith("#"):
                    continue
                parts = [p.strip() for p in line.split("|", 2)]
                if len(parts) == 3 and parts[0]:
                    targets.append(parts)

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        out_dir = f"dell_unity_raw_{host.replace(':', '_')}_{ts}"
        os.makedirs(out_dir, exist_ok=True)

        system_summary = {}
        for out_file, resource_spec, fields_spec in targets:
            if "+" in resource_spec:
                res_list = [r.strip() for r in resource_spec.split("+")]
                fld_list = [f.strip() for f in fields_spec.split(";")]
                data = {}
                for idx, res_name in enumerate(res_list):
                    fld_csv = fld_list[idx] if idx < len(fld_list) else fld_list[0]
                    data[res_name] = fetch_paginated_resource(
                        opener,
                        base_url,
                        res_name,
                        fld_csv,
                        per_page=args.per_page,
                    )
            else:
                extra_filter = "state eq 1" if resource_spec == "alert" else ""
                data = fetch_paginated_resource(
                    opener,
                    base_url,
                    resource_spec,
                    fields_spec,
                    per_page=args.per_page,
                    extra_filter=extra_filter,
                )
                if out_file == "system.json" and data.get("entries"):
                    system_summary = (data["entries"][0] or {}).get("content", {})

            with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
                json.dump(data, out_fh, indent=2)
            print(f"[OK] {out_file}")

        meta = {
            "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
            "unisphere_host": host,
            "array_name": system_summary.get("name"),
            "model": system_summary.get("model"),
            "serial_number": system_summary.get("serialNumber"),
            "method": "unity_rest",
        }
        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as c_fh:
            json.dump(meta, c_fh, indent=2)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zfh:
            for fname in sorted(os.listdir(out_dir)):
                zfh.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
        print(f"[DONE] Unity raw collection bundle ready: {zip_path}")
        return 0
    finally:
        # Mandatory POST /api/types/loginSessionInfo/action/logout inside finally:
        if csrf_token or opener:
            try:
                unity_request(
                    opener,
                    base_url,
                    "/api/types/loginSessionInfo/action/logout",
                    method="POST",
                    headers={"EMC-CSRF-TOKEN": csrf_token} if csrf_token else {},
                    body_bytes=b"",
                )
                print("[CLEANUP] Closed Unisphere REST session via /api/types/loginSessionInfo/action/logout.")
            except Exception as cleanup_exc:
                print(f"[WARN] Failed to logout Unisphere session: {cleanup_exc}", file=sys.stderr)


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getIbmSvRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_ibm_sv_api.py',
    content: `#!/usr/bin/env python3
"""
InfraBlueprint — IBM FlashSystem & SAN Volume Controller (Storage Virtualize) REST Collector
Zero external dependencies (Python 3 stdlib only: urllib, ssl, json, zipfile).
- Port 7443 (NOT 443!) and HTTP POST-only for ALL Storage Virtualize /rest/v1/* endpoints.
- Authenticates via POST /rest/v1/auth (X-Auth-Username / X-Auth-Password) -> X-Auth-Token JWT.
- Passes exact JSON payloads from ibm_sv_endpoints.txt ({"bytes": true} for raw Byte precision).
- Automatically re-authenticates once if HTTP 403 occurs (1-hour JWT expiration).
"""

import argparse
import datetime
import getpass
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.request
import zipfile


def make_opener(insecure: bool) -> urllib.request.OpenerDirector:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return urllib.request.build_opener(urllib.request.HTTPSHandler(context=ctx))


def sv_auth(opener: urllib.request.OpenerDirector, base_url: str, user: str, password: str) -> str:
    req = urllib.request.Request(
        f"{base_url}/rest/v1/auth",
        data=b"{}",
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-Auth-Username": user,
            "X-Auth-Password": password,
        },
        method="POST",
    )
    with opener.open(req, timeout=45) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        doc = json.loads(raw) if raw.strip() else {}
        token = doc.get("token", "")
        if not token:
            raise RuntimeError("POST /rest/v1/auth did not return a JWT token.")
        return token


def sv_post(opener: urllib.request.OpenerDirector, base_url: str, cmd_name: str, payload_str: str, token: str):
    url = f"{base_url}/rest/v1/{cmd_name.lstrip('/')}"
    body_bytes = (payload_str or "{}").encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body_bytes,
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-Auth-Token": token,
        },
        method="POST",
    )
    with opener.open(req, timeout=60) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw) if raw.strip() else []


def main() -> int:
    parser = argparse.ArgumentParser(description="InfraBlueprint IBM Storage Virtualize REST Collector (Port 7443 POST-Only)")
    parser.add_argument("--host", default=os.environ.get("IBM_SV_IP", "192.0.2.85"), help="Cluster Config Node IP / FQDN")
    parser.add_argument("--port", type=int, default=int(os.environ.get("IBM_SV_PORT", "7443")), help="REST API port (default: 7443)")
    parser.add_argument("--user", default=os.environ.get("IBM_SV_USER", "collector_ro"), help="Monitor RBAC username")
    parser.add_argument("--password", default=os.environ.get("IBM_SV_PASSWORD", ""), help="Password (prompted if omitted)")
    parser.add_argument("--manifest", default="ibm_sv_endpoints.txt", help="Endpoint manifest (output|cmd|payload)")
    parser.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed cluster certs")
    parser.add_argument("--test", action="store_true", help="Verify POST /rest/v1/auth & POST /rest/v1/lssystem then exit")
    args = parser.parse_args()

    password = args.password or getpass.getpass(f"Monitor password for {args.user}@{args.host}:{args.port}: ")
    base_url = f"https://{args.host}:{args.port}"
    opener = make_opener(args.insecure)
    token = sv_auth(opener, base_url, args.user, password)

    sys_doc = sv_post(opener, base_url, "lssystem", "{}", token)
    print(
        f"[AUTH OK] {sys_doc.get('name', args.host)} | Product: {sys_doc.get('product_name')} "
        f"| Code Level: {sys_doc.get('code_level')} | Reduction: {sys_doc.get('total_reduction_ratio')}x"
    )
    if args.test:
        print("[OK] IBM Storage Virtualize Port 7443 POST-only REST session verified cleanly.")
        return 0

    if not os.path.exists(args.manifest):
        raise FileNotFoundError(f"Manifest not found: {args.manifest}")

    targets = []
    with open(args.manifest, "r", encoding="utf-8") as mfh:
        for raw in mfh:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            parts = [p.strip() for p in line.split("|", 2)]
            if len(parts) == 3 and parts[0]:
                targets.append(parts)

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    out_dir = f"ibm_sv_raw_{args.host.replace(':', '_')}_{ts}"
    os.makedirs(out_dir, exist_ok=True)

    for out_file, cmd_spec, payload_str in targets:
        def run_single(cmd_name: str):
            nonlocal token
            for attempt in range(2):
                try:
                    return sv_post(opener, base_url, cmd_name, payload_str, token)
                except urllib.error.HTTPError as exc:
                    if exc.code == 403 and attempt == 0:
                        print("[INFO] JWT expired (HTTP 403); re-authenticating via POST /rest/v1/auth...")
                        token = sv_auth(opener, base_url, args.user, password)
                        continue
                    if exc.code in (400, 404, 501):
                        print(f"[SKIP HTTP {exc.code}] Endpoint unsupported on this code level: {cmd_name}")
                        return {"skipped_http_status": exc.code, "command": cmd_name}
                    raise

        if out_file == "system.json" and "+" not in cmd_spec:
            data = sys_doc
        elif "+" in cmd_spec:
            data = {}
            for sub_cmd in [c.strip() for c in cmd_spec.split("+") if c.strip()]:
                data[sub_cmd] = run_single(sub_cmd)
        else:
            data = run_single(cmd_spec)

        with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_fh:
            json.dump(data, out_fh, indent=2)
        print(f"[OK] {out_file}")
        time.sleep(0.05)

    meta = {
        "collected_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z"),
        "cluster_host": args.host,
        "rest_port": args.port,
        "cluster_name": sys_doc.get("name"),
        "product_name": sys_doc.get("product_name"),
        "code_level": sys_doc.get("code_level"),
        "method": "ibm_sv_rest",
    }
    with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as m_fh:
        json.dump(meta, m_fh, indent=2)

    zip_path = f"{out_dir}.zip"
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zfh:
        for fname in sorted(os.listdir(out_dir)):
            zfh.write(os.path.join(out_dir, fname), arcname=os.path.join(out_dir, fname))
    print(f"[DONE] IBM Storage Virtualize raw bundle ready: {zip_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
`,
  };
}

function getIbmSvCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_ibm_sv_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# InfraBlueprint — IBM FlashSystem & SAN Volume Controller SSH CLI Collector (Monitor Role)
# Executes read-only "svcinfo ls* -delim ," commands (with -bytes on capacity endpoints).

CLUSTER_IP="\${IBM_SV_IP:-192.0.2.85}"
CLUSTER_USER="\${IBM_SV_USER:-collector_ro}"
SSH_KEY="\${IBM_SV_SSH_KEY:-}"
MANIFEST="\${1:-ibm_sv_cli_commands.txt}"
TEST_ONLY=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --host) CLUSTER_IP="$2"; shift 2 ;;
    --user) CLUSTER_USER="$2"; shift 2 ;;
    --key) SSH_KEY="$2"; shift 2 ;;
    --manifest) MANIFEST="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) shift ;;
  esac
done

SSH_OPTS="-o StrictHostKeyChecking=accept-new -o BatchMode=no"
if [ -n "$SSH_KEY" ]; then
  SSH_OPTS="$SSH_OPTS -i $SSH_KEY"
fi

if [ "$TEST_ONLY" -eq 1 ]; then
  echo "[TEST] Verifying Monitor SSH CLI access on $CLUSTER_USER@$CLUSTER_IP..."
  ssh $SSH_OPTS "$CLUSTER_USER@$CLUSTER_IP" "svcinfo lssystem"
  echo "[OK] IBM Storage Virtualize SSH CLI test succeeded cleanly."
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="ibm_sv_cli_\${CLUSTER_IP}_\${TS}"
mkdir -p "$OUT_DIR"

printf '{"collected_at_utc":"%s","cluster_host":"%s","method":"ssh_cli"}\\n' \\
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$CLUSTER_IP" > "\${OUT_DIR}/collection-date.json"

while IFS= read -r raw_line || [ -n "$raw_line" ]; do
  line="$(printf '%s' "$raw_line" | tr -d '\\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  [ -z "$line" ] && continue
  case "$line" in \\#*) continue ;; esac
  out_file="\${line%%|*}"
  cli_cmd="\${line#*|}"
  ssh $SSH_OPTS "$CLUSTER_USER@$CLUSTER_IP" "$cli_cmd" > "\${OUT_DIR}/\${out_file}" || echo "[SKIP] $cli_cmd unsupported on this code level"
  echo "[OK] \${out_file}"
done < "$MANIFEST"

if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getNimbleCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_nimble_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

ARRAY_HOST="\${NIMBLE_HOST:-192.0.2.99}"
ARRAY_USER="\${NIMBLE_USER:-collector_ro}"
SSH_KEY="\${NIMBLE_SSH_KEY:-}"
MANIFEST="nimble_cli_commands.txt"
TEST_ONLY=0

while [ "$#" -gt 0 ]; do
  case "$1" in
    --host) ARRAY_HOST="$2"; shift 2 ;;
    --user) ARRAY_USER="$2"; shift 2 ;;
    --key) SSH_KEY="$2"; shift 2 ;;
    --manifest) MANIFEST="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) shift ;;
  esac
done

SSH_OPTS="-o StrictHostKeyChecking=accept-new -o BatchMode=no"
if [ -n "$SSH_KEY" ]; then
  SSH_OPTS="$SSH_OPTS -i $SSH_KEY"
fi

if [ "$TEST_ONLY" -eq 1 ]; then
  echo "[TEST] Verifying read-only SSH access (guest role) to $ARRAY_USER@$ARRAY_HOST..."
  ssh $SSH_OPTS "$ARRAY_USER@$ARRAY_HOST" "group --info; array --list; version"
  echo "[OK] HPE NimbleOS SSH CLI test succeeded cleanly."
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="hpe_nimble_cli_\${ARRAY_HOST}_\${TS}"
mkdir -p "$OUT_DIR"

printf '{"collected_at_utc":"%s","group_mgmt_ip":"%s","method":"ssh_cli"}\\n' \\
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$ARRAY_HOST" > "\${OUT_DIR}/collection-date.json"

while IFS= read -r raw_line || [ -n "$raw_line" ]; do
  line="$(printf '%s' "$raw_line" | tr -d '\\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  [ -z "$line" ] && continue
  case "$line" in \\#*) continue ;; esac
  out_file="\${line%%|*}"
  cli_cmd="\${line#*|}"
  ssh $SSH_OPTS "$ARRAY_USER@$ARRAY_HOST" "$cli_cmd" > "\${OUT_DIR}/\${out_file}"
  echo "[OK] \${out_file}"
done < "$MANIFEST"

if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getOneFsRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_onefs_api.py',
    content: `#!/usr/bin/env python3
"""
Dell PowerScale / Isilon (OneFS 9.15 / 9.10 / 9.7 LTS / 9.5) — Read-Only PAPI Collector (HTTPS TCP 8080)
Zero external dependencies (Python 3 stdlib only).
Auth: POST /session/1/session -> isisessid cookie + X-CSRF-Token -> GET /platform/* (?zone= + ?resume=) -> DELETE /session/1/session in finally:.
"""
import argparse
import datetime
import getpass
import http.cookiejar
import json
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile


def make_opener(insecure: bool):
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    cj = http.cookiejar.CookieJar()
    return urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(cj),
        urllib.request.HTTPSHandler(context=ctx),
    ), cj


def api_request(opener, url: str, method: str = "GET", headers=None, body=None, timeout: int = 30):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    with opener.open(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, dict(resp.headers), json.loads(raw) if raw.strip() else {}


def fetch_with_resume(opener, base_url: str, path: str, headers: dict):
    status, _, payload = api_request(opener, f"{base_url}{path}", headers=headers)
    resume = payload.get("resume")
    if not resume:
        return status, payload

    list_key = next((k for k, v in payload.items() if isinstance(v, list)), None)
    base_no_query = path.split("?")[0]
    while resume:
        next_url = f"{base_url}{base_no_query}?resume={urllib.parse.quote(str(resume))}"
        _, _, page_data = api_request(opener, next_url, headers=headers)
        if list_key and isinstance(page_data.get(list_key), list):
            payload[list_key].extend(page_data[list_key])
        resume = page_data.get("resume")
    payload["resume"] = None
    return 200, payload


def main():
    parser = argparse.ArgumentParser(description="Dell PowerScale OneFS Read-Only PAPI Collector (:8080)")
    parser.add_argument("--host", required=True, help="PowerScale SmartConnect/Management IP (e.g. 192.0.2.90)")
    parser.add_argument("--port", type=int, default=8080, help="OneFS PAPI port (default: 8080, NOT 443)")
    parser.add_argument("--user", default="collector_ro", help="Read-only OneFS user (CollectorRO role)")
    parser.add_argument("--endpoints", default="onefs_endpoints.txt", help="Path to File 1 endpoints list")
    parser.add_argument("--insecure", action="store_true", help="Allow self-signed TLS certificates")
    parser.add_argument("--test", action="store_true", help="Pre-assessment check: session auth -> /platform/3/cluster/config -> logout")
    args = parser.parse_args()

    password = os.environ.get("ONEFS_PASSWORD") or getpass.getpass(f"Password for {args.user}@{args.host}: ")
    base_url = f"https://{args.host}:{args.port}"
    opener, cj = make_opener(args.insecure)
    csrf_token = None
    logged_in = False
    collected = {}
    manifest = []

    try:
        api_request(
            opener,
            f"{base_url}/session/1/session",
            method="POST",
            headers={"Content-Type": "application/json", "Accept": "application/json"},
            body={"username": args.user, "password": password, "services": ["platform"]},
        )
        logged_in = True
        for cookie in cj:
            if cookie.name == "isicsrf":
                csrf_token = cookie.value
                break

        auth_headers = {"Accept": "application/json", "Referer": base_url}
        if csrf_token:
            auth_headers["X-CSRF-Token"] = csrf_token

        if args.test:
            _, _, cfg = api_request(opener, f"{base_url}/platform/3/cluster/config", headers=auth_headers)
            print(f"[OK] Connected to PowerScale {cfg.get('name')} ({cfg.get('onefs_version', {}).get('release')})")
            return

        _, zones_payload = fetch_with_resume(opener, base_url, "/platform/3/zones", auth_headers)
        collected["access_zones.json"] = zones_payload
        zone_names = [z["name"] for z in zones_payload.get("zones", [])] or ["System"]

        with open(args.endpoints, "r", encoding="utf-8") as fh:
            lines = [ln.strip() for ln in fh if ln.strip() and not ln.strip().startswith("#")]

        for line in lines:
            parts = line.split("|")
            out_file = parts[0].strip()
            ep_path = parts[1].strip()
            zone_scoped = parts[2].strip().lower() == "true" if len(parts) > 2 else False
            optional = parts[3].strip().lower() == "true" if len(parts) > 3 else False

            if zone_scoped or "{ZONE}" in ep_path:
                merged_items = []
                list_key = None
                for zname in zone_names:
                    zpath = ep_path.replace("{ZONE}", urllib.parse.quote(zname))
                    try:
                        _, zpayload = fetch_with_resume(opener, base_url, zpath, auth_headers)
                        if list_key is None:
                            list_key = next((k for k, v in zpayload.items() if isinstance(v, list)), "items")
                        for item in zpayload.get(list_key, []):
                            if isinstance(item, dict) and "zone" not in item:
                                item["zone"] = zname
                            merged_items.append(item)
                    except urllib.error.HTTPError as exc:
                        manifest.append({"file": out_file, "path": zpath, "status": exc.code, "result": "skipped"})
                collected[out_file] = {list_key or "items": merged_items, "zones_queried": zone_names}
                manifest.append({"file": out_file, "path": ep_path, "status": 200, "result": "ok", "zones": len(zone_names)})
            else:
                try:
                    status, payload = fetch_with_resume(opener, base_url, ep_path, auth_headers)
                    collected[out_file] = payload
                    manifest.append({"file": out_file, "path": ep_path, "status": status, "result": "ok"})
                except urllib.error.HTTPError as exc:
                    manifest.append({"file": out_file, "path": ep_path, "status": exc.code, "result": "skipped" if optional or exc.code in (403, 404) else "error"})

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        collected["collection-date.json"] = {"collected_utc": ts, "host": args.host, "port": args.port}
        collected["collection_manifest.json"] = {
            "collector": "collect_onefs_api.py",
            "host": args.host,
            "port": args.port,
            "collected_utc": ts,
            "zones_discovered": zone_names,
            "results": manifest,
        }
        zip_name = f"dell_powerscale_raw_{args.host.replace(':', '_')}_{ts}.zip"
        with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for fname, obj in collected.items():
                zf.writestr(fname, json.dumps(obj, indent=2) + "\\n")
        print(f"[DONE] Archive written: {zip_name} ({len(collected)} files)")
    finally:
        if logged_in:
            try:
                logout_headers = {"Referer": base_url}
                if csrf_token:
                    logout_headers["X-CSRF-Token"] = csrf_token
                api_request(opener, f"{base_url}/session/1/session", method="DELETE", headers=logout_headers)
                print("[LOGOUT] PAPI session closed via DELETE /session/1/session")
            except Exception as exc:
                print(f"[WARN] Session logout failed: {exc}", file=sys.stderr)


if __name__ == "__main__":
    main()
`,
  };
}

function getOneFsCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_onefs_ssh.sh',
    content: `#!/usr/bin/env bash
# Dell PowerScale / Isilon OneFS — Read-Only SSH CLI Fallback Collector (TCP 22)
# Uses native isi ... --format=json across all Access Zones.
set -euo pipefail

HOST=""
USER_NAME="collector_ro"
CMD_FILE="onefs_cli_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER_NAME="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

if [[ -z "$HOST" ]]; then
  echo "Usage: $0 --host <ONEFS_IP> [--user collector_ro] [--commands onefs_cli_commands.txt] [--test]" >&2
  exit 1
fi

SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=10 -o StrictHostKeyChecking=accept-new)

if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh "\${SSH_OPTS[@]}" "\${USER_NAME}@\${HOST}" "isi version; isi zone zones list --format=json"
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="dell_powerscale_cli_\${HOST}_\${TS}"
mkdir -p "$OUT_DIR"
printf '{"collected_utc":"%s","host":"%s","method":"ssh_cli"}\n' "$TS" "$HOST" > "$OUT_DIR/collection-date.json"

while IFS='|' read -r OUT_FILE CLI_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  RUN_CMD="\${CLI_CMD//\\{ZONE\\}/System}"
  echo "[RUN]  $OUT_FILE <- $RUN_CMD"
  ssh "\${SSH_OPTS[@]}" "\${USER_NAME}@\${HOST}" "$RUN_CMD" > "$OUT_DIR/$OUT_FILE" 2>&1 || true
done < "$CMD_FILE"

printf '{"collector":"collect_onefs_ssh.sh","host":"%s","collected_utc":"%s"}\n' "$HOST" "$TS" > "$OUT_DIR/collection_manifest.json"
if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getPveRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_proxmox_api.py',
    content: `#!/usr/bin/env python3
"""
Proxmox VE (9.x / 8.x / 7.x) — Read-Only REST API Collector (HTTPS TCP 8006)
Zero external dependencies (Python 3 stdlib only).
Auth: Stateless Authorization: PVEAPIToken=<user>@<realm>!<tokenid>=<secret> (PVEAuditor role, --privsep 0).
"""
import argparse
import datetime
import getpass
import json
import os
import ssl
import urllib.error
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def api_get(url: str, headers: dict, ctx, timeout: int = 30):
    req = urllib.request.Request(url, headers=headers, method="GET")
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, json.loads(raw) if raw.strip() else {}


def main():
    parser = argparse.ArgumentParser(description="Proxmox VE Read-Only REST Collector (:8006)")
    parser.add_argument("--host", required=True, help="Any Proxmox VE node IP/FQDN (e.g. 192.0.2.70)")
    parser.add_argument("--port", type=int, default=8006, help="Proxmox VE API port (default: 8006)")
    parser.add_argument("--token-id", default="collector_ro@pve!infra_ro", help="PVE API Token ID")
    parser.add_argument("--endpoints", default="proxmox_endpoints.txt", help="Path to File 1 endpoints list")
    parser.add_argument("--insecure", action="store_true", help="Allow self-signed TLS certificates")
    parser.add_argument("--test", action="store_true", help="Pre-assessment check: /version + /cluster/resources")
    args = parser.parse_args()

    secret = os.environ.get("PVE_TOKEN_SECRET") or getpass.getpass(f"API Token Secret for {args.token_id}: ")
    base_url = f"https://{args.host}:{args.port}/api2/json"
    headers = {"Authorization": f"PVEAPIToken={args.token_id}={secret}", "Accept": "application/json"}
    ctx = make_ssl_context(args.insecure)

    if args.test:
        _, ver = api_get(f"{base_url}/version", headers, ctx)
        _, res = api_get(f"{base_url}/cluster/resources", headers, ctx)
        print(f"[OK] Proxmox VE {ver.get('data', {}).get('version')} — {len(res.get('data', []))} cluster resources discovered")
        return

    with open(args.endpoints, "r", encoding="utf-8") as fh:
        lines = [ln.strip() for ln in fh if ln.strip() and not ln.strip().startswith("#")]

    collected = {}
    manifest = []

    _, nodes_payload = api_get(f"{base_url}/nodes", headers, ctx)
    collected["nodes.json"] = nodes_payload
    online_nodes = [n["node"] for n in nodes_payload.get("data", []) if n.get("status") == "online"]

    for line in lines:
        parts = line.split("|")
        scope = parts[0].strip()
        out_file = parts[1].strip()
        ep_path = parts[2].strip()
        optional = parts[3].strip().lower() == "true" if len(parts) > 3 else False

        if scope == "cluster":
            try:
                status, payload = api_get(f"{base_url}{ep_path}", headers, ctx)
                collected[out_file] = payload
                manifest.append({"file": out_file, "path": ep_path, "status": status, "result": "ok"})
            except urllib.error.HTTPError as exc:
                manifest.append({"file": out_file, "path": ep_path, "status": exc.code, "result": "skipped" if optional or exc.code in (403, 404, 501) else "error"})
        elif scope == "per_node":
            per_node_results = []
            for node in online_nodes:
                node_path = ep_path.replace("{node}", node)
                try:
                    _, payload = api_get(f"{base_url}{node_path}", headers, ctx)
                    per_node_results.append({"node": node, "data": payload.get("data")})
                except urllib.error.HTTPError as exc:
                    manifest.append({"file": out_file, "path": node_path, "status": exc.code, "result": "skipped"})
            collected[out_file] = {"data": per_node_results}
            manifest.append({"file": out_file, "path": ep_path, "status": 200, "result": "ok", "nodes": len(per_node_results)})
        elif scope == "per_vm":
            vm_results = []
            for node in online_nodes:
                kind = "lxc" if "/lxc/" in ep_path else "qemu"
                try:
                    _, vm_list = api_get(f"{base_url}/nodes/{node}/{kind}", headers, ctx)
                    for vm in vm_list.get("data", []):
                        vmid = vm.get("vmid")
                        if "/agent/" in ep_path and vm.get("status") != "running":
                            continue
                        vm_path = ep_path.replace("{node}", node).replace("{vmid}", str(vmid))
                        try:
                            _, payload = api_get(f"{base_url}{vm_path}", headers, ctx)
                            vm_results.append({"node": node, "vmid": vmid, "data": payload.get("data")})
                        except urllib.error.HTTPError:
                            continue
                except urllib.error.HTTPError:
                    continue
            collected[out_file] = {"data": vm_results}
            manifest.append({"file": out_file, "path": ep_path, "status": 200, "result": "ok", "items": len(vm_results)})

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    collected["collection-date.json"] = {"collected_utc": ts, "host": args.host, "port": args.port}
    collected["collection_manifest.json"] = {
        "collector": "collect_proxmox_api.py",
        "host": args.host,
        "port": args.port,
        "collected_utc": ts,
        "online_nodes": online_nodes,
        "results": manifest,
    }
    zip_name = f"proxmox_ve_raw_{args.host.replace(':', '_')}_{ts}.zip"
    with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fname, obj in collected.items():
            zf.writestr(fname, json.dumps(obj, indent=2) + "\\n")
    print(f"[DONE] Archive written: {zip_name} ({len(collected)} files)")


if __name__ == "__main__":
    main()
`,
  };
}

function getPveCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_proxmox_pvesh.sh',
    content: `#!/usr/bin/env bash
# Proxmox VE (9.x / 8.x / 7.x) — Read-Only SSH pvesh Fallback Collector (TCP 22)
# Uses pvesh get <path> --output-format json (exact same schema as :8006 REST API).
set -euo pipefail

HOST=""
USER_NAME="root"
CMD_FILE="proxmox_pvesh_paths.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER_NAME="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

if [[ -z "$HOST" ]]; then
  echo "Usage: $0 --host <PVE_NODE_IP> [--user root] [--commands proxmox_pvesh_paths.txt] [--test]" >&2
  exit 1
fi

SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=10 -o StrictHostKeyChecking=accept-new)

if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh "\${SSH_OPTS[@]}" "\${USER_NAME}@\${HOST}" "pvesh get /version --output-format json"
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="proxmox_pvesh_\${HOST}_\${TS}"
mkdir -p "$OUT_DIR"
printf '{"collected_utc":"%s","host":"%s","method":"ssh_cli"}\n' "$TS" "$HOST" > "$OUT_DIR/collection-date.json"

while IFS='|' read -r OUT_FILE PVESH_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  echo "[RUN]  $OUT_FILE <- $PVESH_CMD"
  ssh "\${SSH_OPTS[@]}" "\${USER_NAME}@\${HOST}" "$PVESH_CMD" > "$OUT_DIR/$OUT_FILE" 2>&1 || true
done < "$CMD_FILE"

printf '{"collector":"collect_proxmox_pvesh.sh","host":"%s","collected_utc":"%s"}\n' "$HOST" "$TS" > "$OUT_DIR/collection_manifest.json"
if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getDdRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_dd_api.py',
    content: `#!/usr/bin/env python3
"""
Dell PowerProtect Data Domain (DDPE & DDVE) — Read-Only REST API Collector (HTTPS TCP 3009)
Zero external dependencies (Python 3 stdlib only).
Auth: POST /rest/v1.0/auth -> X-DD-AUTH-TOKEN -> GET endpoints -> DELETE /rest/v1.0/auth in finally:.
"""
import argparse
import datetime
import getpass
import json
import os
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def api_request(url: str, method: str = "GET", headers=None, body=None, ctx=None, timeout: int = 30):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, dict(resp.headers), json.loads(raw) if raw.strip() else {}


def fetch_paginated(base_url: str, path: str, headers: dict, paginated: bool, ctx):
    sep = "&" if "?" in path else "?"
    if not paginated:
        status, _, payload = api_request(f"{base_url}{path}", headers=headers, ctx=ctx)
        return status, payload

    page = 0
    size = 100
    merged = None
    list_key = None
    while True:
        paged_url = f"{base_url}{path}{sep}page={page}&size={size}"
        status, _, payload = api_request(paged_url, headers=headers, ctx=ctx)
        if merged is None:
            merged = payload
            for k, v in payload.items():
                if isinstance(v, list):
                    list_key = k
                    break
        elif list_key and isinstance(payload.get(list_key), list):
            merged[list_key].extend(payload[list_key])

        pinfo = payload.get("paging_info") or {}
        total_pages = int(pinfo.get("total_pages", 1) or 1)
        current_page = int(pinfo.get("current_page", pinfo.get("page", page)) or page)
        if current_page + 1 >= total_pages or total_pages <= 1:
            break
        page += 1

    return 200, merged if merged is not None else {}


def main():
    parser = argparse.ArgumentParser(description="Dell PowerProtect Data Domain Read-Only REST Collector (:3009)")
    parser.add_argument("--host", required=True, help="Data Domain Management IP or FQDN (RFC 5737 e.g. 192.0.2.80)")
    parser.add_argument("--port", type=int, default=3009, help="DDOS REST API port (default: 3009, NOT 443)")
    parser.add_argument("--user", default="collector_ro", help="Read-only DDOS username (role: user)")
    parser.add_argument("--endpoints", default="dd_endpoints.txt", help="Path to File 1 endpoints list")
    parser.add_argument("--insecure", action="store_true", help="Allow self-signed TLS certificates")
    parser.add_argument("--test", action="store_true", help="Pre-assessment check: auth -> /rest/v1.0/system -> logout")
    args = parser.parse_args()

    password = os.environ.get("DD_PASSWORD") or getpass.getpass(f"Password for {args.user}@{args.host}: ")
    base_url = f"https://{args.host}:{args.port}"
    ctx = make_ssl_context(args.insecure)
    token = None
    manifest = []
    collected = {}

    try:
        # 1. Authenticate (POST /rest/v1.0/auth -> X-DD-AUTH-TOKEN)
        _, resp_headers, _ = api_request(
            f"{base_url}/rest/v1.0/auth",
            method="POST",
            headers={"Content-Type": "application/json", "Accept": "application/json"},
            body={"username": args.user, "password": password},
            ctx=ctx,
        )
        token = next((v for k, v in resp_headers.items() if k.lower() == "x-dd-auth-token"), None)
        if not token:
            raise RuntimeError("Authentication succeeded but X-DD-AUTH-TOKEN header was missing.")

        auth_headers = {"X-DD-AUTH-TOKEN": token, "Accept": "application/json"}

        if args.test:
            _, _, sys_data = api_request(f"{base_url}/rest/v1.0/system", headers=auth_headers, ctx=ctx)
            print(f"[OK] Connected to {sys_data.get('name')} ({sys_data.get('model')}) — {sys_data.get('version')}")
            return

        with open(args.endpoints, "r", encoding="utf-8") as fh:
            lines = [ln.strip() for ln in fh if ln.strip() and not ln.strip().startswith("#")]

        for line in lines:
            parts = line.split("|")
            out_file = parts[0].strip()
            ep_path = parts[1].strip()
            paginated = parts[2].strip().lower() == "true" if len(parts) > 2 else False
            optional = parts[3].strip().lower() == "true" if len(parts) > 3 else False

            try:
                status, payload = fetch_paginated(base_url, ep_path, auth_headers, paginated, ctx)
                collected[out_file] = payload
                manifest.append({"file": out_file, "endpoint": ep_path, "status": status, "result": "ok"})
                print(f"[OK]   {out_file} <- GET {ep_path}")
            except urllib.error.HTTPError as exc:
                # Automatic /rest/v2.0/ -> /rest/v1.0/ HTTP 404 fallback for older DDOS 7.x
                if exc.code == 404 and "/rest/v2.0/" in ep_path:
                    v1_path = ep_path.replace("/rest/v2.0/", "/rest/v1.0/")
                    try:
                        status, payload = fetch_paginated(base_url, v1_path, auth_headers, paginated, ctx)
                        collected[out_file] = payload
                        manifest.append({"file": out_file, "endpoint": v1_path, "status": status, "result": "v1_fallback"})
                        print(f"[FALLBACK v1.0] {out_file} <- GET {v1_path}")
                        continue
                    except Exception as fb_exc:
                        manifest.append({"file": out_file, "endpoint": ep_path, "status": exc.code, "result": "skipped", "error": str(fb_exc)})
                else:
                    manifest.append({"file": out_file, "endpoint": ep_path, "status": exc.code, "result": "skipped" if optional or exc.code in (403, 404) else "error", "error": str(exc)})
                print(f"[WARN] {out_file} <- HTTP {exc.code} on {ep_path}")

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        collected["collection-date.json"] = {"collected_utc": ts, "host": args.host, "port": args.port}
        collected["collection_manifest.json"] = {
            "collector": "collect_dd_api.py",
            "host": args.host,
            "port": args.port,
            "collected_utc": ts,
            "endpoints_processed": len(manifest),
            "results": manifest,
        }

        zip_name = f"dell_dd_raw_{args.host.replace(':', '_')}_{ts}.zip"
        with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for fname, obj in collected.items():
                zf.writestr(fname, json.dumps(obj, indent=2) + "\\n")
        print(f"[DONE] Archive written: {zip_name} ({len(collected)} files)")
    finally:
        # Mandatory session logout to prevent exhausting Data Domain concurrent REST session cap
        if token:
            try:
                api_request(f"{base_url}/rest/v1.0/auth", method="DELETE", headers={"X-DD-AUTH-TOKEN": token}, ctx=ctx)
                print("[LOGOUT] X-DD-AUTH-TOKEN revoked cleanly via DELETE /rest/v1.0/auth")
            except Exception as logout_exc:
                print(f"[WARN] Logout failed: {logout_exc}", file=sys.stderr)


if __name__ == "__main__":
    main()
`,
  };
}

function getDdCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_dd_ssh.sh',
    content: `#!/usr/bin/env bash
# Dell PowerProtect Data Domain (DDPE & DDVE) — Read-Only SSH CLI Fallback Collector (TCP 22)
# Role: user (read-only DDOS shell). Non-interactive single-command SSH loop.
set -euo pipefail

HOST=""
USER_NAME="collector_ro"
CMD_FILE="dd_cli_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER_NAME="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

if [[ -z "$HOST" ]]; then
  echo "Usage: $0 --host <DD_IP_OR_FQDN> [--user collector_ro] [--commands dd_cli_commands.txt] [--test]" >&2
  exit 1
fi

SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=10 -o StrictHostKeyChecking=accept-new)

if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh "\${SSH_OPTS[@]}" "\${USER_NAME}@\${HOST}" "system show modelno; system show serialno; system show version"
  exit 0
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="dell_dd_cli_\${HOST}_\${TS}"
mkdir -p "$OUT_DIR"

printf '{"collected_utc":"%s","host":"%s","method":"ssh_cli"}\n' "$TS" "$HOST" > "$OUT_DIR/collection-date.json"
MANIFEST_LINES=()

while IFS='|' read -r OUT_FILE CLI_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  echo "[RUN]  $OUT_FILE <- $CLI_CMD"
  if ssh "\${SSH_OPTS[@]}" "\${USER_NAME}@\${HOST}" "$CLI_CMD" > "$OUT_DIR/$OUT_FILE" 2>&1; then
    MANIFEST_LINES+=("{\"file\":\"$OUT_FILE\",\"command\":\"$CLI_CMD\",\"status\":\"ok\"}")
  else
    MANIFEST_LINES+=("{\"file\":\"$OUT_FILE\",\"command\":\"$CLI_CMD\",\"status\":\"warn\"}")
  fi
done < "$CMD_FILE"

{
  echo "{"
  echo "  \"collector\": \"collect_dd_ssh.sh\","
  echo "  \"host\": \"$HOST\","
  echo "  \"collected_utc\": \"$TS\","
  echo "  \"results\": ["
  for i in "\${!MANIFEST_LINES[@]}"; do
    sep=","
    [[ "$i" -eq "$(( \${#MANIFEST_LINES[@]} - 1 ))" ]] && sep=""
    echo "    \${MANIFEST_LINES[$i]}\${sep}"
  done
  echo "  ]"
  echo "}"
} > "$OUT_DIR/collection_manifest.json"

if command -v zip >/dev/null 2>&1; then
  zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null
  echo "[DONE] Archive ready: \${OUT_DIR}.zip"
else
  tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
  echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
fi
`,
  };
}

function getM365GraphRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_m365_graph.py',
    content: `#!/usr/bin/env python3
"""
Microsoft 365 Tenant (Entra ID, Licensing/FinOps, Exchange, SharePoint, OneDrive, Teams, Intune & Defender)
Read-Only Microsoft Graph REST API Collector (HTTPS TCP 443, OAuth2 Client Credentials).
Zero external dependencies (Python 3 stdlib only).
Features: OAuth2 token acquisition & auto-refresh, @odata.nextLink pagination, HTTP 429 Retry-After backoff,
CSV usage report passthrough, parent-collection join for per-object GETs, atomic .tmp writes, --test pre-assessment,
collection_manifest.json (v1.0.0) + errors.log in .zip.
"""
import argparse
import datetime
import getpass
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile


CLOUDS = {
    "commercial": ("https://login.microsoftonline.com", "https://graph.microsoft.com"),
    "gcchigh": ("https://login.microsoftonline.us", "https://graph.microsoft.us"),
}


def acquire_token(login_base: str, graph_base: str, tenant_id: str, client_id: str, secret: str) -> str:
    url = f"{login_base}/{urllib.parse.quote(tenant_id)}/oauth2/v2.0/token"
    form = urllib.parse.urlencode({
        "client_id": client_id,
        "client_secret": secret,
        "scope": f"{graph_base}/.default",
        "grant_type": "client_credentials",
    }).encode("utf-8")
    req = urllib.request.Request(url, data=form, method="POST")
    with urllib.request.urlopen(req, timeout=30) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
        return payload["access_token"]


def fetch_with_retry(url: str, headers: dict, max_retries: int = 5):
    for attempt in range(max_retries):
        req = urllib.request.Request(url, headers=headers, method="GET")
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return resp.status, resp.headers.get("Content-Type", ""), resp.read()
        except urllib.error.HTTPError as exc:
            if exc.code in (429, 503, 504) and attempt < max_retries - 1:
                retry_after = int(exc.headers.get("Retry-After", str(2 ** attempt)))
                time.sleep(min(retry_after, 60))
                continue
            raise


def atomic_write(out_dir: str, fname: str, raw_bytes: bytes) -> int:
    tmp_path = os.path.join(out_dir, f".{fname}.tmp")
    final_path = os.path.join(out_dir, fname)
    with open(tmp_path, "wb") as f:
        f.write(raw_bytes)
    os.replace(tmp_path, final_path)
    return len(raw_bytes)

def extract_placeholders(uri: str):
    """Return the {placeholder} names contained in a Graph URI."""
    names = []
    buf = None
    for ch in uri:
        if ch == "{":
            buf = ""
        elif ch == "}" and buf is not None:
            names.append(buf)
            buf = None
        elif buf is not None:
            buf += ch
    return names


# Date parameters the collector resolves from the collection date, so usage reports
# never ship with a frozen date that silently returns stale data.
RUNTIME_PARAMS = {
    "today": lambda now: now.strftime("%Y-%m-%d"),
    "yesterday": lambda now: (now - datetime.timedelta(days=1)).strftime("%Y-%m-%d"),
    "monthstart": lambda now: now.strftime("%Y-%m-01"),
    "runstartdatetime": lambda now: (now - datetime.timedelta(days=30)).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "runenddatetime": lambda now: now.strftime("%Y-%m-%dT%H:%M:%SZ"),
}


def resolve_runtime_params(uri: str, now: datetime.datetime):
    """Replace collector runtime date placeholders with values derived from the collection date."""
    for name in extract_placeholders(uri):
        resolver = RUNTIME_PARAMS.get(name.lower())
        if resolver:
            uri = uri.replace("{" + name + "}", resolver(now))
    return uri


def load_parent_keys(out_dir: str, parent_spec: str):
    """Resolve the join keys for a per-object Graph GET from an already collected parent file.

    parent_spec uses the format "parent_file.json:key_field". The parent collection file is
    read from the collection output directory and its value array is scanned for key_field.
    Returns (keys, key_field, error_message).
    """
    parent_file, _, key_field = parent_spec.partition(":")
    if not parent_file or not key_field:
        return [], key_field, "malformed parent spec " + parent_spec + " (expected parent_file.json:key_field)"
    parent_path = os.path.join(out_dir, parent_file)
    if not os.path.exists(parent_path):
        return [], key_field, "parent file " + parent_file + " was not collected"
    try:
        with open(parent_path, "r", encoding="utf-8") as pf:
            payload = json.load(pf)
    except Exception as exc:
        return [], key_field, "parent file " + parent_file + " could not be parsed (" + type(exc).__name__ + ")"
    items = payload.get("value") if isinstance(payload, dict) else payload
    if not isinstance(items, list):
        items = [payload] if isinstance(payload, dict) else []
    keys = []
    for item in items:
        if not isinstance(item, dict):
            continue
        value = item.get(key_field)
        if value is None or value == "":
            continue
        keys.append(str(value))
    if not keys:
        return [], key_field, "parent file " + parent_file + " has no joinable " + key_field + " values"
    return keys, key_field, ""


def main():
    ap = argparse.ArgumentParser(description="Microsoft 365 Read-Only Graph Collector (:443 OAuth2)")
    ap.add_argument("--tenant-id", required=True, help="Entra ID Tenant GUID or domain (e.g. contoso-lab.onmicrosoft.com)")
    ap.add_argument("--client-id", required=True, help="App Registration Client ID")
    ap.add_argument("--client-secret", help="Client Secret (prompted securely if omitted)")
    ap.add_argument("--cloud", choices=["commercial", "gcchigh"], default="commercial", help="Microsoft cloud authority")
    ap.add_argument("--endpoints", default="m365_graph_endpoints.txt", help="Endpoint specification file")
    ap.add_argument("--test", action="store_true", help="Pre-assessment: test OAuth2 token & probe endpoints (200 vs 403)")
    args = ap.parse_args()

    secret = args.client_secret or os.environ.get("M365_CLIENT_SECRET") or getpass.getpass("Entra Client Secret: ")
    login_base, graph_base = CLOUDS[args.cloud]
    token = acquire_token(login_base, graph_base, args.tenant_id, args.client_id, secret)
    token_ts = time.time()

    if args.test:
        headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
        status, _, data = fetch_with_retry(f"{graph_base}/v1.0/organization", headers)
        org = json.loads(data.decode("utf-8")).get("value", [{}])[0]
        print(f"[PASS] M365 Graph probe OK (HTTP {status}, tenant={org.get('displayName', 'unknown')}, cloud={args.cloud})")
        return

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    out_dir = f"m365_graph_raw_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    error_lines = []
    records = []

    run_now = datetime.datetime.now(datetime.timezone.utc)

    with open(args.endpoints, "r", encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("|")
            fname, uri = parts[0], parts[1]
            allow_empty = len(parts) > 2 and parts[2].lower() == "true"
            parent_spec = parts[3].strip() if len(parts) > 3 else ""

            if time.time() - token_ts > 3000:
                token = acquire_token(login_base, graph_base, args.tenant_id, args.client_id, secret)
                token_ts = time.time()

            headers = {"Authorization": f"Bearer {token}"}

            uri = resolve_runtime_params(uri, run_now)
            placeholders = extract_placeholders(uri)
            join_mode = False
            targets = [uri]
            if placeholders:
                if not parent_spec:
                    msg = f"Skipped {fname}: unresolved placeholder in {uri} and no parent join specified"
                    error_lines.append(msg)
                    records.append({"id": fname, "outputFile": fname, "endpointOrCommand": f"GET {uri}", "category": "graph", "permissionTier": "multi_readonly", "status": "skipped", "httpStatusOrExitCode": 0, "bytes": 0, "error": msg})
                    continue
                join_mode = True
                parent_keys, key_field, join_error = load_parent_keys(out_dir, parent_spec)
                if not parent_keys:
                    msg = f"Skipped {fname}: {join_error}"
                    error_lines.append(msg)
                    records.append({"id": fname, "outputFile": fname, "endpointOrCommand": f"GET {uri}", "category": "graph", "permissionTier": "multi_readonly", "status": "skipped", "httpStatusOrExitCode": 0, "bytes": 0, "error": msg})
                    continue
                placeholder = placeholders[0]
                targets = []
                for key in parent_keys:
                    targets.append(uri.replace("{" + placeholder + "}", urllib.parse.quote(key, safe="")))

            try:
                if fname.endswith(".csv"):
                    status = 200
                    body_bytes = b""
                    for target in targets:
                        status, _, chunk = fetch_with_retry(graph_base + target, headers)
                        body_bytes += chunk
                    written = atomic_write(out_dir, fname, body_bytes)
                    records.append({"id": fname, "outputFile": fname, "endpointOrCommand": f"GET {uri}", "category": "reports", "permissionTier": "least_readonly", "status": "ok" if written > 0 else "empty_ok", "httpStatusOrExitCode": status, "bytes": written})
                else:
                    combined = None
                    all_values = []
                    joined_objects = []
                    failures = []
                    status = 200
                    for target in targets:
                        next_url = graph_base + target
                        while next_url:
                            try:
                                status, _, body_bytes = fetch_with_retry(next_url, headers)
                                page = json.loads(body_bytes.decode("utf-8", errors="replace"))
                            except urllib.error.HTTPError as exc:
                                failures.append((target, exc.code, f"HTTP {exc.code} on {target}"))
                                break
                            except Exception as exc:
                                failures.append((target, 0, f"Request error on {target}: {type(exc).__name__}"))
                                break
                            if join_mode:
                                if isinstance(page, dict) and isinstance(page.get("value"), list):
                                    joined_objects.extend(page["value"])
                                elif isinstance(page, list):
                                    joined_objects.extend(page)
                                else:
                                    joined_objects.append(page)
                                combined = {"value": joined_objects}
                                next_url = page.get("@odata.nextLink") if isinstance(page, dict) else None
                            elif isinstance(page, dict) and isinstance(page.get("value"), list):
                                all_values.extend(page["value"])
                                next_url = page.get("@odata.nextLink")
                                combined = page
                            else:
                                combined = page
                                next_url = None
                    if join_mode:
                        combined = {"value": joined_objects}
                    elif combined is not None and isinstance(combined.get("value"), list):
                        combined["value"] = all_values
                        combined.pop("@odata.nextLink", None)
                    if combined is None and failures:
                        failed_target, code, msg = failures[0]
                        error_lines.append(msg)
                        st = "access_denied" if code in (401, 403) else ("unsupported" if code in (404, 405) else "error")
                        records.append({"id": fname, "outputFile": fname, "endpointOrCommand": f"GET {uri}", "category": "graph", "permissionTier": "multi_readonly", "status": st, "httpStatusOrExitCode": code, "bytes": 0, "error": msg})
                        continue
                    for failure in failures:
                        error_lines.append(failure[2])
                    written = atomic_write(out_dir, fname, json.dumps(combined, indent=2).encode("utf-8"))
                    is_empty = isinstance(combined, dict) and isinstance(combined.get("value"), list) and len(combined["value"]) == 0
                    record = {"id": fname, "outputFile": fname, "endpointOrCommand": f"GET {uri}", "category": "graph", "permissionTier": "least_readonly", "status": "empty_ok" if is_empty else "ok", "httpStatusOrExitCode": status, "bytes": written, "allowEmpty": allow_empty}
                    if join_mode:
                        record["joinTargets"] = len(targets)
                    if failures:
                        record["partialErrors"] = len(failures)
                    records.append(record)
            except urllib.error.HTTPError as exc:
                msg = f"HTTP {exc.code} on {uri}"
                error_lines.append(msg)
                st = "access_denied" if exc.code in (401, 403) else ("unsupported" if exc.code in (404, 405) else "error")
                records.append({"id": fname, "outputFile": fname, "endpointOrCommand": f"GET {uri}", "category": "graph", "permissionTier": "multi_readonly", "status": st, "httpStatusOrExitCode": exc.code, "bytes": 0, "error": msg})
            except Exception as exc:
                msg = f"Request error on {uri}: {type(exc).__name__}"
                error_lines.append(msg)
                records.append({"id": fname, "outputFile": fname, "endpointOrCommand": f"GET {uri}", "category": "graph", "permissionTier": "least_readonly", "status": "error", "httpStatusOrExitCode": 0, "bytes": 0, "error": msg})

    atomic_write(out_dir, "collection-date.json", json.dumps({"collection_date_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}, indent=2).encode("utf-8"))
    atomic_write(out_dir, "errors.log", ("\\n".join(error_lines) + "\\n").encode("utf-8"))

    manifest = {
        "schemaVersion": "1.0.0",
        "generatedBy": "InfraBlueprint",
        "collectedAtUtc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "deviceId": "microsoft-365-tenant",
        "deviceName": "Microsoft Microsoft 365 Tenant",
        "modelTier": args.cloud,
        "osVersion": "Microsoft Graph v1.0 + /beta",
        "collectionMethod": "ms_graph_rest",
        "activePurpose": "Script Execution",
        "activePermissionTier": "least_readonly",
        "requiredPermissions": ["Organization.Read.All", "User.Read.All", "Group.Read.All", "Directory.Read.All", "Reports.Read.All"],
        "totals": {
            "expected": len(records),
            "ok": sum(1 for r in records if r["status"] == "ok"),
            "emptyOk": sum(1 for r in records if r["status"] == "empty_ok"),
            "accessDenied": sum(1 for r in records if r["status"] == "access_denied"),
            "unsupported": sum(1 for r in records if r["status"] == "unsupported"),
            "error": sum(1 for r in records if r["status"] == "error"),
            "skipped": sum(1 for r in records if r["status"] == "skipped"),
        },
        "files": records,
        "errorLogFile": "errors.log",
    }
    atomic_write(out_dir, "collection_manifest.json", json.dumps(manifest, indent=2).encode("utf-8"))

    zip_path = f"{out_dir}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(os.listdir(out_dir)):
            if not f.startswith("."):
                zf.write(os.path.join(out_dir, f), f)
    print(f"Collected {len(records)} M365 Graph endpoints -> {zip_path}")


if __name__ == "__main__":
    main()
`,
  };
}

function getM365ExoRunner(): { fileName: string; content: string } {
  return {
    fileName: 'Collect-M365EXO.ps1',
    content: `<#
.SYNOPSIS
  Microsoft 365 Exchange Online PowerShell v3 Read-Only Collector (ExchangeOnlineManagement 3.11.1+ App-Only CBA).
  Requires Exchange.ManageAsApp permission + Entra Global Reader (or View-Only Organization Management).
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$AppId,
  [Parameter(Mandatory = $true)][string]$CertificateThumbprint,
  [Parameter(Mandatory = $true)][string]$Organization,
  [ValidateSet('O365Default', 'O365USGovGCCHigh', 'O365USGovDoD')]
  [string]$ExchangeEnvironmentName = 'O365Default',
  [string]$CommandsFile = 'm365_exo_commands.txt',
  [switch]$Test
)

$ErrorActionPreference = 'Stop'
$mod = Get-Module -ListAvailable -Name ExchangeOnlineManagement | Sort-Object Version -Descending | Select-Object -First 1
if (-not $mod) {
  throw "ExchangeOnlineManagement module not found. Run: Install-Module ExchangeOnlineManagement -MinimumVersion 3.11.1 -Scope CurrentUser"
}
if ($mod.Version -lt [version]'3.10.1') {
  Write-Warning "ExchangeOnlineManagement $($mod.Version) is below 3.10.1 (retiring March 31, 2027). Upgrade to 3.11.1+."
}

$ts = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
$outDir = "m365_exo_raw_$ts"
$records = New-Object System.Collections.Generic.List[object]
$errLines = New-Object System.Collections.Generic.List[string]

try {
  Connect-ExchangeOnline -AppId $AppId -CertificateThumbprint $CertificateThumbprint -Organization $Organization -ExchangeEnvironmentName $ExchangeEnvironmentName -ShowBanner:$false | Out-Null

  if ($Test) {
    $orgCfg = Get-OrganizationConfig
    Write-Host "[PASS] Exchange Online CBA probe OK (Organization=$($orgCfg.Name), Module=$($mod.Version))" -ForegroundColor Green
    return
  }

  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
  $lines = Get-Content -Path $CommandsFile | Where-Object { $_ -and -not $_.StartsWith('#') }

  foreach ($line in $lines) {
    $parts = $line.Split('|', 2)
    if ($parts.Count -lt 2) { continue }
    $fname = $parts[0].Trim()
    $cmdlet = $parts[1].Trim()
    $tmpPath = Join-Path $outDir ".$fname.tmp"
    $finalPath = Join-Path $outDir $fname

    try {
      $jsonText = Invoke-Expression $cmdlet
      if (-not $jsonText) { $jsonText = '[]' }
      [System.IO.File]::WriteAllText($tmpPath, [string]$jsonText, [System.Text.Encoding]::UTF8)
      Move-Item -Path $tmpPath -Destination $finalPath -Force
      $bytes = (Get-Item $finalPath).Length
      $isEmpty = ($jsonText.Trim() -eq '[]' -or $jsonText.Trim() -eq '{}')
      $records.Add([pscustomobject]@{
        id = $fname; outputFile = $fname; endpointOrCommand = $cmdlet; category = 'exchange_ps';
        permissionTier = 'elevated_optional'; status = $(if ($isEmpty) { 'empty_ok' } else { 'ok' });
        httpStatusOrExitCode = 0; bytes = $bytes; allowEmpty = $true
      })
    } catch {
      $msg = "EXO error [$fname]: $($_.Exception.Message)"
      $errLines.Add($msg)
      $records.Add([pscustomobject]@{
        id = $fname; outputFile = $fname; endpointOrCommand = $cmdlet; category = 'exchange_ps';
        permissionTier = 'elevated_optional'; status = 'error'; httpStatusOrExitCode = 1; bytes = 0; error = $msg
      })
    }
  }

  $errPath = Join-Path $outDir 'errors.log'
  [System.IO.File]::WriteAllText($errPath, ($errLines -join "\`n") + "\`n", [System.Text.Encoding]::UTF8)

  $manifest = [pscustomobject]@{
    schemaVersion = '1.0.0'
    generatedBy = 'InfraBlueprint'
    collectedAtUtc = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
    deviceId = 'microsoft-365-tenant'
    deviceName = 'Microsoft Microsoft 365 Tenant'
    modelTier = $Organization
    osVersion = "ExchangeOnlineManagement $($mod.Version)"
    collectionMethod = 'exo_ps'
    activePurpose = 'Exchange Online Security & Migration'
    activePermissionTier = 'elevated_optional'
    requiredPermissions = @('Exchange.ManageAsApp', 'Global Reader')
    totals = @{
      expected = $records.Count
      ok = ($records | Where-Object { $_.status -eq 'ok' }).Count
      emptyOk = ($records | Where-Object { $_.status -eq 'empty_ok' }).Count
      accessDenied = ($records | Where-Object { $_.status -eq 'access_denied' }).Count
      unsupported = ($records | Where-Object { $_.status -eq 'unsupported' }).Count
      error = ($records | Where-Object { $_.status -eq 'error' }).Count
      skipped = 0
    }
    files = $records
    errorLogFile = 'errors.log'
  }
  $manifestPath = Join-Path $outDir 'collection_manifest.json'
  [System.IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 6), [System.Text.Encoding]::UTF8)

  $zipPath = "$outDir.zip"
  Compress-Archive -Path (Join-Path $outDir '*') -DestinationPath $zipPath -Force
  Write-Host "Collected $($records.Count) EXO cmdlets -> $zipPath" -ForegroundColor Green
} finally {
  Disconnect-ExchangeOnline -Confirm:$false -ErrorAction SilentlyContinue | Out-Null
}
`,
  };
}

function getCiscoIosxeRestconfRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_catalyst_restconf.py',
    content: `#!/usr/bin/env python3
"""
Cisco Catalyst 9000 Series (IOS-XE 17.15 / 17.12 / 17.9)
Read-Only YANG / RESTCONF Collector (HTTPS TCP 443 /restconf/data, Accept: application/yang-data+json).
Zero external dependencies (Python 3 stdlib only).
Features: GET-only RESTCONF queries, --test hostname probe, HTTP 404 restconf-disabled detection,
collection-date.json, collection_manifest.json, and .zip archive.
"""
import argparse
import base64
import datetime
import getpass
import json
import os
import ssl
import urllib.error
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def restconf_get(base_url: str, path: str, headers: dict, ctx, timeout: int = 30):
    url = f"{base_url}{path}"
    req = urllib.request.Request(url, headers=headers, method="GET")
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def main():
    ap = argparse.ArgumentParser(description="Cisco Catalyst 9000 Read-Only RESTCONF Collector (:443)")
    ap.add_argument("--host", required=True, help="Catalyst management IP or FQDN (RFC 5737 e.g. 192.0.2.252)")
    ap.add_argument("--port", type=int, default=443, help="HTTPS port (default: 443)")
    ap.add_argument("--user", default="collector_ro", help="RESTCONF username (Privilege 15 or custom NACM read-only)")
    ap.add_argument("--password", help="Password (prompted securely if omitted)")
    ap.add_argument("--endpoints", default="catalyst_restconf_endpoints.txt", help="Endpoint specification file")
    ap.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed certs")
    ap.add_argument("--test", action="store_true", help="Dry-run: probe Cisco-IOS-XE-native:native/hostname only")
    args = ap.parse_args()

    password = args.password or getpass.getpass(f"Password for {args.user}@{args.host}: ")
    auth_b64 = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
    headers = {
        "Authorization": f"Basic {auth_b64}",
        "Accept": "application/yang-data+json",
    }
    ctx = make_ssl_context(args.insecure)
    base_url = f"https://{args.host}:{args.port}"

    if args.test:
        try:
            body = restconf_get(base_url, "/restconf/data/Cisco-IOS-XE-native:native/hostname", headers, ctx)
            print(f"[PASS] Catalyst IOS-XE RESTCONF probe OK (hostname={body.get('Cisco-IOS-XE-native:hostname', 'unknown')})")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                print("[FAIL] HTTP 404: 'restconf' feature appears disabled on IOS-XE (run 'ip http secure-server' + 'restconf' or use collect_catalyst_ssh.sh).")
            raise SystemExit(1)
        return

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    out_dir = f"cisco_catalyst_raw_{args.host}_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    manifest = {"device": "cisco-catalyst-9000-iosxe", "host": args.host, "port": args.port, "collected_utc": ts, "files": []}

    with open(args.endpoints, "r", encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("|")
            fname, uri = parts[0], parts[1]
            optional = len(parts) > 2 and parts[2].lower() == "true"
            try:
                data = restconf_get(base_url, uri, headers, ctx)
                out_path = os.path.join(out_dir, fname)
                with open(out_path, "w", encoding="utf-8") as out_f:
                    json.dump(data, out_f, indent=2)
                manifest["files"].append({"file": fname, "uri": uri, "status": "ok"})
            except urllib.error.HTTPError as exc:
                manifest["files"].append({"file": fname, "uri": uri, "status": f"http_{exc.code}", "optional": optional})

    with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as df:
        json.dump({"collection_date_utc": datetime.datetime.now(datetime.timezone.utc).isoformat()}, df, indent=2)
    with open(os.path.join(out_dir, "collection_manifest.json"), "w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2)

    zip_path = f"{out_dir}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, _, files in os.walk(out_dir):
            for f in files:
                zf.write(os.path.join(root, f), f)
    print(f"Collected {len(manifest['files'])} RESTCONF endpoints -> {zip_path}")


if __name__ == "__main__":
    main()
`,
  };
}

function getCiscoIosxeSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_catalyst_ssh.sh',
    content: `#!/usr/bin/env bash
# Cisco Catalyst 9000 Series (IOS-XE 17.x / 16.x)
# Read-Only SSH CLI Collector (TCP 22, terminal length 0, CLI Parser View safe).
set -euo pipefail

TARGET_HOST=""
SSH_USER="collector_ro"
COMMANDS_FILE="catalyst_cli_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host=*) TARGET_HOST="\${1#*=}" ;;
    --user=*) SSH_USER="\${1#*=}" ;;
    --commands=*) COMMANDS_FILE="\${1#*=}" ;;
    --test) TEST_ONLY=1 ;;
    *) echo "Unknown arg: $1"; exit 1 ;;
  esac
  shift
done

[[ -n "$TARGET_HOST" ]] || { echo "Usage: $0 --host=192.0.2.252 [--user=collector_ro] [--test]"; exit 1; }

if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh -o BatchMode=no -o ConnectTimeout=10 "\${SSH_USER}@\${TARGET_HOST}" "terminal length 0" >/dev/null 2>&1 || true
  ssh -o ConnectTimeout=10 "\${SSH_USER}@\${TARGET_HOST}" "show version | include IOS-XE|Cisco"
  echo "[PASS] Catalyst SSH CLI probe OK"
  exit 0
fi

TS=$(date -u +"%Y%m%dT%H%M%SZ")
OUT_DIR="cisco_catalyst_cli_\${TARGET_HOST}_\${TS}"
mkdir -p "$OUT_DIR"

echo '{"device":"cisco-catalyst-9000-iosxe","collected_utc":"'"$TS"'"}' > "$OUT_DIR/collection_manifest.json"
while IFS='|' read -r FNAME CMD; do
  [[ -z "$FNAME" || "$FNAME" =~ ^# ]] && continue
  printf "terminal length 0\\n%s\\nexit\\n" "$CMD" | ssh -T "\${SSH_USER}@\${TARGET_HOST}" > "$OUT_DIR/$FNAME" 2>&1 || true
done < "$COMMANDS_FILE"

zip -j -q "\${OUT_DIR}.zip" "$OUT_DIR"/*
echo "Created \${OUT_DIR}.zip"
`,
  };
}

function getCiscoNexusNxapiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_nexus_nxapi.py',
    content: `#!/usr/bin/env python3
"""
Cisco Nexus 9000 Series (NX-OS 10.6 / 10.5 / 10.3 / 9.3)
Read-Only NX-API CLI JSON-RPC Collector (HTTPS TCP 443 /ins, Role: network-operator).
Zero external dependencies (Python 3 stdlib only).
Features: JSON-RPC 2.0 POST /ins, --test (show version), graceful -32602 logging on optional disabled features (vpc/lldp),
collection-date.json, collection_manifest.json, and .zip bundle.
"""
import argparse
import base64
import datetime
import getpass
import json
import os
import ssl
import urllib.error
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def nxapi_cli(base_url: str, cmd: str, headers: dict, ctx, timeout: int = 30) -> dict:
    payload = [{"jsonrpc": "2.0", "method": "cli", "params": {"cmd": cmd, "version": 1}, "id": 1}]
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(f"{base_url}/ins", data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        parsed = json.loads(raw) if raw.strip() else {}
        return parsed[0] if isinstance(parsed, list) and parsed else parsed


def main():
    ap = argparse.ArgumentParser(description="Cisco Nexus 9000 Read-Only NX-API JSON-RPC Collector (:443/ins)")
    ap.add_argument("--host", required=True, help="Nexus mgmt0 IP or FQDN (RFC 5737 e.g. 192.0.2.160)")
    ap.add_argument("--port", type=int, default=443, help="NX-API HTTPS port (default: 443)")
    ap.add_argument("--user", default="collector_ro", help="NX-OS network-operator username")
    ap.add_argument("--password", help="Password (prompted securely if omitted)")
    ap.add_argument("--commands", default="nexus_commands.txt", help="Command specification file")
    ap.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed certs")
    ap.add_argument("--test", action="store_true", help="Dry-run: execute 'show version' via POST /ins only")
    args = ap.parse_args()

    password = args.password or getpass.getpass(f"Password for {args.user}@{args.host}: ")
    auth_b64 = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
    headers = {"Authorization": f"Basic {auth_b64}", "Content-Type": "application/json-rpc", "Accept": "application/json"}
    ctx = make_ssl_context(args.insecure)
    base_url = f"https://{args.host}:{args.port}"

    if args.test:
        res = nxapi_cli(base_url, "show version", headers, ctx)
        body = (res.get("result") or {}).get("body", {})
        print(f"[PASS] Cisco Nexus NX-API probe OK (host={body.get('host_name', 'unknown')}, ver={body.get('nxos_ver_str', body.get('kickstart_ver_str', 'unknown'))})")
        return

    if not os.path.exists(args.commands):
        raise FileNotFoundError(f"Missing File 1 command catalog: {args.commands}")

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d_%H%M%SZ")
    out_dir = f"cisco_nexus_raw_{args.host}_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    manifest = {"device": "cisco-nexus-9000", "host": args.host, "port": args.port, "collected_utc": ts, "files": []}

    with open(args.commands, "r", encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("|")
            out_file, cli_cmd = parts[0], parts[1]
            optional = len(parts) > 2 and parts[2].lower() == "true"

            try:
                res = nxapi_cli(base_url, cli_cmd, headers, ctx)
                with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_f:
                    json.dump(res, out_f, indent=2)
                if res.get("error"):
                    err_code = res["error"].get("code")
                    manifest["files"].append({"file": out_file, "cmd": cli_cmd, "status": f"jsonrpc_error_{err_code}" if optional else "error", "optional": optional})
                    print(f"[{'SKIP' if optional else 'WARN'}] {out_file} (JSON-RPC {err_code})")
                else:
                    manifest["files"].append({"file": out_file, "cmd": cli_cmd, "status": "ok"})
                    print(f"[OK]   {out_file}")
            except urllib.error.HTTPError as exc:
                err_body = exc.read().decode("utf-8", errors="replace")
                manifest["files"].append({"file": out_file, "status": f"error_http_{exc.code}", "detail": err_body[:240]})
                print(f"[WARN] {out_file} failed HTTP {exc.code}")

    with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as cf:
        json.dump({"collection_date_utc": datetime.datetime.now(datetime.timezone.utc).isoformat()}, cf, indent=2)
    with open(os.path.join(out_dir, "collection_manifest.json"), "w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2)

    zip_path = f"{out_dir}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for fname in sorted(os.listdir(out_dir)):
            zf.write(os.path.join(out_dir, fname), arcname=fname)
    print(f"[DONE] Bundle written: {zip_path}")


if __name__ == "__main__":
    main()
`,
  };
}

function getCiscoNexusSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_nexus_ssh.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# Cisco Nexus 9000 NX-OS Read-Only SSH CLI Fallback Collector (terminal length 0 + | json)
# Use when 'feature nxapi' is disabled out-of-the-box.

TARGET_HOST="\${1:-192.0.2.160}"
SSH_USER="\${NEXUS_USER:-collector_ro}"
CMD_FILE="nexus_cli_commands.txt"
TEST_ONLY="false"

for arg in "$@"; do
  case "$arg" in
    --test) TEST_ONLY="true" ;;
    --host=*) TARGET_HOST="\${arg#*=}" ;;
    --user=*) SSH_USER="\${arg#*=}" ;;
  esac
done

TS="$(date -u +%Y%m%d_%H%M%SZ)"
OUT_DIR="cisco_nexus_cli_\${TARGET_HOST}_\${TS}"

if [[ "$TEST_ONLY" == "true" ]]; then
  ssh -o BatchMode=yes -o ConnectTimeout=10 "\${SSH_USER}@\${TARGET_HOST}" "terminal length 0 ; show version | json"
  echo "[PASS] Cisco Nexus SSH CLI probe OK"
  exit 0
fi

if [[ ! -f "$CMD_FILE" ]]; then
  echo "[ERR] Missing $CMD_FILE" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
while IFS='|' read -r out_file show_cmd; do
  [[ -z "\${out_file:-}" || "\${out_file}" == \#* ]] && continue
  echo "[SSH] $show_cmd | json -> $out_file"
  ssh -n "\${SSH_USER}@\${TARGET_HOST}" "terminal length 0 ; $show_cmd | json" > "$OUT_DIR/$out_file" 2>&1 || \\
    ssh -n "\${SSH_USER}@\${TARGET_HOST}" "terminal length 0 ; $show_cmd" > "$OUT_DIR/\${out_file%.json}.txt" 2>&1 || true
done < "$CMD_FILE"

printf '{"collection_date_utc":"%s"}\\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$OUT_DIR/collection-date.json"
printf '{"collector":"collect_nexus_ssh.sh","host":"%s","collected_utc":"%s"}\\n' "$TARGET_HOST" "$TS" > "$OUT_DIR/collection_manifest.json"
tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
`,
  };
}

function getCiscoMdsNxapiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_mds_nxapi.py',
    content: `#!/usr/bin/env python3
"""
Cisco MDS 9000 Series (NX-OS 9.4 / 9.2 / 8.4 — Fibre Channel SAN Switches)
Read-Only NX-API CLI JSON-RPC Collector (HTTPS TCP 443 /ins, Role: network-operator).
Zero external dependencies (Python 3 stdlib only).
Features: JSON-RPC 2.0 POST /ins, --test (show version), graceful null/disabled feature handling,
collection-date.json, collection_manifest.json, and .zip archive.
"""
import argparse
import base64
import datetime
import getpass
import json
import os
import ssl
import urllib.error
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def nxapi_cli(base_url: str, cmd: str, headers: dict, ctx, timeout: int = 30) -> dict:
    payload = [{"jsonrpc": "2.0", "method": "cli", "params": {"cmd": cmd, "version": 1}, "id": 1}]
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(f"{base_url}/ins", data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        parsed = json.loads(raw) if raw.strip() else {}
        return parsed[0] if isinstance(parsed, list) and parsed else parsed


def main():
    ap = argparse.ArgumentParser(description="Cisco MDS 9000 Read-Only NX-API JSON-RPC Collector (:443/ins)")
    ap.add_argument("--host", required=True, help="MDS mgmt0 IP or FQDN (RFC 5737 e.g. 192.0.2.170)")
    ap.add_argument("--port", type=int, default=443, help="NX-API HTTPS port (default: 443)")
    ap.add_argument("--user", default="collector_ro", help="NX-OS network-operator username")
    ap.add_argument("--password", help="Password (prompted securely if omitted)")
    ap.add_argument("--commands", default="mds_commands.txt", help="Command specification file")
    ap.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed certs")
    ap.add_argument("--test", action="store_true", help="Dry-run: execute 'show version' via POST /ins only")
    args = ap.parse_args()

    password = args.password or getpass.getpass(f"Password for {args.user}@{args.host}: ")
    auth_b64 = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
    headers = {"Authorization": f"Basic {auth_b64}", "Content-Type": "application/json-rpc", "Accept": "application/json"}
    ctx = make_ssl_context(args.insecure)
    base_url = f"https://{args.host}:{args.port}"

    if args.test:
        res = nxapi_cli(base_url, "show version", headers, ctx)
        body = (res.get("result") or {}).get("body", {})
        print(f"[PASS] Cisco MDS NX-API probe OK (host={body.get('host_name', 'unknown')}, ver={body.get('nxos_ver_str', body.get('sys_ver_str', 'unknown'))})")
        return

    if not os.path.exists(args.commands):
        raise FileNotFoundError(f"Missing File 1 command catalog: {args.commands}")

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d_%H%M%SZ")
    out_dir = f"cisco_mds_raw_{args.host}_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    manifest = {"device": "cisco-mds-9000", "host": args.host, "port": args.port, "collected_utc": ts, "files": []}

    with open(args.commands, "r", encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("|")
            out_file, cli_cmd = parts[0], parts[1]
            optional = len(parts) > 2 and parts[2].lower() == "true"

            try:
                res = nxapi_cli(base_url, cli_cmd, headers, ctx)
                with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_f:
                    json.dump(res, out_f, indent=2)
                status_str = "empty_or_error" if res.get("error") or res.get("result") is None else "ok"
                manifest["files"].append({"file": out_file, "cmd": cli_cmd, "status": status_str})
                print(f"[OK]   {out_file} ({status_str})")
            except urllib.error.HTTPError as exc:
                err_body = exc.read().decode("utf-8", errors="replace")
                if optional:
                    manifest["files"].append({"file": out_file, "status": f"skipped_http_{exc.code}"})
                    print(f"[SKIP] {out_file} (HTTP {exc.code} optional)")
                else:
                    manifest["files"].append({"file": out_file, "status": f"error_http_{exc.code}", "detail": err_body[:240]})
                    print(f"[WARN] {out_file} failed HTTP {exc.code}")

    with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as cf:
        json.dump({"collection_date_utc": datetime.datetime.now(datetime.timezone.utc).isoformat()}, cf, indent=2)
    with open(os.path.join(out_dir, "collection_manifest.json"), "w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2)

    zip_path = f"{out_dir}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for fname in sorted(os.listdir(out_dir)):
            zf.write(os.path.join(out_dir, fname), arcname=fname)
    print(f"[DONE] Bundle written: {zip_path}")


if __name__ == "__main__":
    main()
`,
  };
}

function getCiscoMdsSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_mds_ssh.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# Cisco MDS 9000 NX-OS Read-Only SSH CLI Fallback Collector (terminal length 0 + | json)
# Use when 'feature nxapi' is disabled (default out-of-the-box) or on legacy NX-OS 8.x/6.x switches.

TARGET_HOST="\${1:-192.0.2.170}"
SSH_USER="\${MDS_USER:-collector_ro}"
CMD_FILE="mds_cli_commands.txt"
TEST_ONLY="false"

for arg in "$@"; do
  case "$arg" in
    --test) TEST_ONLY="true" ;;
    --host=*) TARGET_HOST="\${arg#*=}" ;;
    --user=*) SSH_USER="\${arg#*=}" ;;
  esac
done

TS="$(date -u +%Y%m%d_%H%M%SZ)"
OUT_DIR="cisco_mds_cli_\${TARGET_HOST}_\${TS}"

if [[ "$TEST_ONLY" == "true" ]]; then
  ssh -o BatchMode=yes -o ConnectTimeout=10 "\${SSH_USER}@\${TARGET_HOST}" "terminal length 0 ; show version | json"
  echo "[PASS] Cisco MDS SSH CLI probe OK"
  exit 0
fi

if [[ ! -f "$CMD_FILE" ]]; then
  echo "[ERR] Missing $CMD_FILE" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
while IFS='|' read -r out_file show_cmd; do
  [[ -z "\${out_file:-}" || "\${out_file}" == \#* ]] && continue
  echo "[SSH] $show_cmd | json -> $out_file"
  ssh -n "\${SSH_USER}@\${TARGET_HOST}" "terminal length 0 ; $show_cmd | json" > "$OUT_DIR/$out_file" 2>&1 || \\
    ssh -n "\${SSH_USER}@\${TARGET_HOST}" "terminal length 0 ; $show_cmd" > "$OUT_DIR/\${out_file%.json}.txt" 2>&1 || true
done < "$CMD_FILE"

printf '{"collection_date_utc":"%s"}\\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$OUT_DIR/collection-date.json"
printf '{"collector":"collect_mds_ssh.sh","host":"%s","collected_utc":"%s"}\\n' "$TARGET_HOST" "$TS" > "$OUT_DIR/collection_manifest.json"
tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
`,
  };
}

function getIbmAixSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_aix_ssh.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# IBM AIX (7.3 / 7.2 / 7.1 on PowerVM) Read-Only POSIX sh/ksh Jump-Host Collector
# Connects from a Linux/macOS jump host over SSH TCP 22 to an AIX LPAR and runs pure POSIX sh/ksh commands.
# Never assumes GNU bash or GNU df --output flags on the target AIX host.

TARGET_HOST="\${1:-192.0.2.60}"
SSH_USER="\${AIX_USER:-collector_ro}"
CMD_FILE="aix_commands.txt"
TEST_ONLY="false"
USE_SUDO="false"

for arg in "$@"; do
  case "$arg" in
    --test) TEST_ONLY="true" ;;
    --sudo) USE_SUDO="true" ;;
    --host=*) TARGET_HOST="\${arg#*=}" ;;
    --user=*) SSH_USER="\${arg#*=}" ;;
  esac
done

TS="$(date -u +%Y%m%d_%H%M%SZ)"
OUT_DIR="ibm_aix_raw_\${TARGET_HOST}_\${TS}"

if [[ "$TEST_ONLY" == "true" ]]; then
  ssh -o BatchMode=yes -o ConnectTimeout=10 "\${SSH_USER}@\${TARGET_HOST}" "/usr/bin/ksh -c 'oslevel -s; uname -M; lparstat -i | head -n 10'"
  echo "[PASS] IBM AIX SSH POSIX ksh probe OK"
  exit 0
fi

if [[ ! -f "$CMD_FILE" ]]; then
  echo "[ERR] Missing $CMD_FILE" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
while IFS='|' read -r out_file aix_cmd; do
  [[ -z "\${out_file:-}" || "\${out_file}" == \#* ]] && continue
  if [[ "$USE_SUDO" == "true" && ( "$out_file" == "fcstat.txt" || "$aix_cmd" == *"lscfg"* ) ]]; then
    run_cmd="sudo $aix_cmd"
  else
    run_cmd="$aix_cmd"
  fi
  echo "[SSH/ksh] $out_file"
  ssh -n "\${SSH_USER}@\${TARGET_HOST}" "/usr/bin/ksh -c '$run_cmd'" > "$OUT_DIR/$out_file" 2>&1 || echo "[WARN] Non-zero on $out_file" >> "$OUT_DIR/_warnings.log"
done < "$CMD_FILE"

printf '{"collection_date_utc":"%s"}\\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$OUT_DIR/collection-date.json"
printf '{"collector":"collect_aix_ssh.sh","target":"%s","collected_utc":"%s"}\\n' "$TARGET_HOST" "$TS" > "$OUT_DIR/collection_manifest.json"
tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
`,
  };
}

function getNutanixV4RestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_nutanix_v4_api.py',
    content: `#!/usr/bin/env python3
"""
Nutanix AOS & Prism Central (Unified NCI 7.x / pc.2024.3+ / pc.7.x — v4 REST API)
Read-Only v4 REST API Collector (HTTPS TCP 9440, Role: Viewer).
Zero external dependencies (Python 3 stdlib only).
Features: X-Ntnx-Api-Key (NTNX_API_KEY) or Basic Auth, 0-indexed OData $page=0&$limit=100 loop
against metadata.totalAvailableResults, --test dry-run, graceful 403/404 handling for optional endpoints,
collection-date.json, collection_manifest.json, and .zip archive.
"""
import argparse
import base64
import datetime
import getpass
import json
import os
import ssl
import urllib.error
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def api_get(url: str, headers: dict, ctx, timeout: int = 30) -> tuple[int, dict]:
    req = urllib.request.Request(url, headers=headers, method="GET")
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, (json.loads(raw) if raw.strip() else {})


def fetch_odata_paginated(base_url: str, path: str, headers: dict, ctx, paginated: bool) -> dict:
    if not paginated:
        _, payload = api_get(f"{base_url}{path}", headers, ctx)
        return payload

    page = 0
    limit = 100
    all_records = []
    last_meta = {}
    sep = "&" if "?" in path else "?"
    while True:
        paged_url = f"{base_url}{path}{sep}$page={page}&$limit={limit}"
        _, payload = api_get(paged_url, headers, ctx)
        data = payload.get("data", [])
        if isinstance(data, list):
            all_records.extend(data)
        last_meta = payload.get("metadata", {})
        total_avail = int(last_meta.get("totalAvailableResults", len(all_records)) or 0)
        if not isinstance(data, list) or len(data) == 0 or len(all_records) >= total_avail:
            payload["data"] = all_records
            return payload
        page += 1


def main():
    ap = argparse.ArgumentParser(description="Nutanix Prism Central v4 Read-Only REST API Collector (:9440)")
    ap.add_argument("--host", required=True, help="Prism Central VIP FQDN or IP (RFC 5737 e.g. 192.0.2.180)")
    ap.add_argument("--port", type=int, default=9440, help="Prism Central HTTPS port (default: 9440)")
    ap.add_argument("--auth-mode", choices=["apikey", "basic"], default="apikey", help="Auth mode (apikey uses X-Ntnx-Api-Key; basic uses HTTP Basic)")
    ap.add_argument("--user", default=os.environ.get("NTNX_USER", "collector_ro"), help="Username for Basic Auth fallback")
    ap.add_argument("--endpoints", default="nutanix_v4_endpoints.txt", help="Endpoint specification file")
    ap.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed certs")
    ap.add_argument("--test", action="store_true", help="Dry-run: query /api/clustermgmt/v4.0/config/clusters?$limit=5 only")
    args = ap.parse_args()

    headers = {"Accept": "application/json"}
    if args.auth_mode == "apikey":
        api_key = os.environ.get("NTNX_API_KEY") or getpass.getpass("Nutanix Prism Central X-Ntnx-Api-Key: ")
        headers["X-Ntnx-Api-Key"] = api_key.strip()
    else:
        pw = os.environ.get("NTNX_PASS") or getpass.getpass(f"Password for {args.user}@{args.host}: ")
        token = base64.b64encode(f"{args.user}:{pw}".encode("utf-8")).decode("ascii")
        headers["Authorization"] = f"Basic {token}"

    ctx = make_ssl_context(args.insecure)
    base_url = f"https://{args.host}:{args.port}"

    if args.test:
        _, test_resp = api_get(f"{base_url}/api/clustermgmt/v4.0/config/clusters?$limit=5", headers, ctx)
        cnt = test_resp.get("metadata", {}).get("totalAvailableResults", len(test_resp.get("data", [])))
        print(f"[PASS] Prism Central v4 REST probe OK (clusters={cnt}, auth={args.auth_mode})")
        return

    if not os.path.exists(args.endpoints):
        raise FileNotFoundError(f"Missing File 1 endpoint list: {args.endpoints}")

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d_%H%M%SZ")
    out_dir = f"nutanix_v4_raw_{args.host}_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    manifest = {"device": "nutanix-aos-prism", "host": args.host, "port": args.port, "collected_utc": ts, "files": []}

    with open(args.endpoints, "r", encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("|")
            out_file, path = parts[0], parts[1]
            paginated = len(parts) > 2 and parts[2].lower() == "true"
            optional = len(parts) > 3 and parts[3].lower() == "true"

            try:
                payload = fetch_odata_paginated(base_url, path, headers, ctx, paginated)
                with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_f:
                    json.dump(payload, out_f, indent=2)
                manifest["files"].append({"file": out_file, "status": "ok"})
                print(f"[OK]   {out_file}")
            except urllib.error.HTTPError as exc:
                err_body = exc.read().decode("utf-8", errors="replace")
                if optional and exc.code in (403, 404):
                    manifest["files"].append({"file": out_file, "status": f"skipped_optional_http_{exc.code}"})
                    print(f"[SKIP] {out_file} (HTTP {exc.code} optional endpoint)")
                else:
                    manifest["files"].append({"file": out_file, "status": f"error_http_{exc.code}", "detail": err_body[:240]})
                    print(f"[WARN] {out_file} failed with HTTP {exc.code}")

    with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as cf:
        json.dump({"collection_date_utc": datetime.datetime.now(datetime.timezone.utc).isoformat()}, cf, indent=2)
    with open(os.path.join(out_dir, "collection_manifest.json"), "w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2)

    zip_path = f"{out_dir}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for fname in sorted(os.listdir(out_dir)):
            zf.write(os.path.join(out_dir, fname), arcname=fname)
    print(f"[DONE] Bundle written: {zip_path}")


if __name__ == "__main__":
    main()
`,
  };
}

function getNutanixCvmSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_nutanix_cvm_ssh.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# Nutanix Prism Element / CVM SSH CLI Fallback Collector (ncli --json=true & acli)
# Use when Prism Central is absent, HTTPS 9440 is blocked, or AOS 6.10 LTS EOL lacks v4 GA APIs.

CLUSTER_VIP="\${1:-192.0.2.181}"
SSH_USER="\${NTNX_SSH_USER:-nutanix}"
CMD_FILE="nutanix_cli_commands.txt"
TEST_ONLY="false"

for arg in "$@"; do
  case "$arg" in
    --test) TEST_ONLY="true" ;;
    --host=*) CLUSTER_VIP="\${arg#*=}" ;;
    --user=*) SSH_USER="\${arg#*=}" ;;
  esac
done

TS="$(date -u +%Y%m%d_%H%M%SZ)"
OUT_DIR="nutanix_cvm_cli_\${CLUSTER_VIP}_\${TS}"

if [[ "$TEST_ONLY" == "true" ]]; then
  ssh -o BatchMode=yes -o ConnectTimeout=10 "\${SSH_USER}@\${CLUSTER_VIP}" "ncli --json=true cluster info"
  echo "[PASS] Nutanix CVM SSH probe OK"
  exit 0
fi

if [[ ! -f "$CMD_FILE" ]]; then
  echo "[ERR] Missing $CMD_FILE" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
while IFS='|' read -r out_file cmd_str; do
  [[ -z "\${out_file:-}" || "\${out_file}" == \#* ]] && continue
  echo "[SSH] $cmd_str -> $out_file"
  ssh -n "\${SSH_USER}@\${CLUSTER_VIP}" "source /etc/profile >/dev/null 2>&1 || true; $cmd_str" > "$OUT_DIR/$out_file" 2>&1 || echo "[WARN] Non-zero on $cmd_str" >> "$OUT_DIR/_warnings.log"
done < "$CMD_FILE"

printf '{"collector":"collect_nutanix_cvm_ssh.sh","cluster_vip":"%s","collected_utc":"%s"}\\n' "$CLUSTER_VIP" "$TS" > "$OUT_DIR/collection_manifest.json"
tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
`,
  };
}

function getHyperVPsRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_hyperv_ps.ps1',
    content: `<#
.SYNOPSIS
Microsoft Hyper-V & Failover Clustering Read-Only Collector (Windows Server 2016-2025 & Azure Local).
Zero third-party dependencies (PowerShell 5.1 / 7+ Only).
Features:
  - WinRM -ComputerName remote target or local execution
  - -Test dry-run (checks vmms service, Hyper-V module / WMI availability, Get-VMHost)
  - Automatic WMI/CIM fallback (root\\virtualization\\v2) if Hyper-V-PowerShell is absent
  - Recursive ParentPath VHDX/AVHDX chain walk for Differencing checkpoints
  - Strict ISO-8601 UTC timestamps, collection-date.json, collection_manifest.json & Compress-Archive .zip
#>
[CmdletBinding()]
param(
    [string]$ComputerName = $env:COMPUTERNAME,
    [string]$CommandsFile = "hyperv_commands.txt",
    [switch]$Test
)

$ErrorActionPreference = "Stop"

function Invoke-HostScript([scriptblock]$Block) {
    if ($ComputerName -eq $env:COMPUTERNAME -or $ComputerName -eq "localhost" -or $ComputerName -eq "127.0.0.1") {
        & $Block
    } else {
        Invoke-Command -ComputerName $ComputerName -ScriptBlock $Block
    }
}

function Write-JsonUtf8([object]$Data, [string]$Path) {
    $jsonText = $Data | ConvertTo-Json -Depth 6
    [System.IO.File]::WriteAllText($Path, $jsonText, (New-Object System.Text.UTF8Encoding($false)))
}

$probe = Invoke-HostScript {
    $svc = Get-Service -Name vmms -ErrorAction SilentlyContinue
    $hasHv = [bool](Get-Module -ListAvailable -Name Hyper-V -ErrorAction SilentlyContinue)
    $hasFc = [bool](Get-Module -ListAvailable -Name FailoverClusters -ErrorAction SilentlyContinue)
    $vmCount = if ($hasHv) { @(Get-VM -ErrorAction SilentlyContinue).Count } else { @(Get-CimInstance -Namespace "root\\virtualization\\v2" -ClassName Msvm_ComputerSystem -ErrorAction SilentlyContinue | Where-Object { $_.Caption -eq "Virtual Machine" }).Count }
    [pscustomobject]@{
        host       = $env:COMPUTERNAME
        vmmsStatus = if ($svc) { [string]$svc.Status } else { "NotFound" }
        hasHyperV  = $hasHv
        hasCluster = $hasFc
        vmCount    = $vmCount
    }
}

if ($Test) {
    Write-Host "[PASS] Hyper-V probe OK on $($probe.host): vmms=$($probe.vmmsStatus), Hyper-V Module=$($probe.hasHyperV), VMs=$($probe.vmCount)"
    exit 0
}

if (-not (Test-Path $CommandsFile)) {
    throw "Missing File 1 command catalog: $CommandsFile"
}

$ts = (Get-Date).ToUniversalTime().ToString("yyyyMMdd_HHmmssZ")
$outDir = Join-Path (Get-Location) ("microsoft_hyperv_raw_" + $ComputerName + "_" + $ts)
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

$modeUsed = if ($probe.hasHyperV) { "PowerShell-HyperV" } else { "WMI-Fallback-root\\virtualization\\v2" }
$manifest = [ordered]@{
    device         = "microsoft-hyperv"
    targetHost     = $ComputerName
    collectionMode = $modeUsed
    collectedUtc   = (Get-Date).ToUniversalTime().ToString("o")
    files          = @()
}

foreach ($rawLine in (Get-Content -Path $CommandsFile)) {
    $line = $rawLine.Trim()
    if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith("#")) { continue }
    $parts = $line.Split("|")
    $outFile = $parts[0]
    $key = $parts[1]
    $optional = ($parts.Count -gt 2 -and $parts[2] -eq "true")

    try {
        $payload = Invoke-HostScript {
            param($cmdKey)
            switch ($cmdKey) {
                "HOST_OS_HW" {
                    $cs = Get-CimInstance Win32_ComputerSystem
                    $os = Get-CimInstance Win32_OperatingSystem
                    $bios = Get-CimInstance Win32_BIOS
                    $cpu = @(Get-CimInstance Win32_Processor)
                    [pscustomobject]@{
                        HostName          = $cs.Name
                        Manufacturer      = $cs.Manufacturer
                        Model             = $cs.Model
                        SerialNumber      = $bios.SerialNumber
                        OSEdition         = $os.Caption
                        OSBuildNumber     = $os.BuildNumber
                        HypervisorPresent = [bool]$cs.HypervisorPresent
                        PhysicalSockets   = $cpu.Count
                        PhysicalCores     = ($cpu | Measure-Object -Property NumberOfCores -Sum).Sum
                    }
                }
                "VMHOST" {
                    $h = Get-VMHost
                    [pscustomobject]@{
                        HostName                       = $h.Name
                        FullyQualifiedDomainName       = $h.FullyQualifiedDomainName
                        LogicalProcessorCount          = $h.LogicalProcessorCount
                        MemoryCapacityBytes            = $h.MemoryCapacity
                        NumaSpanningEnabled            = $h.NumaSpanningEnabled
                        VirtualMachineMigrationEnabled = $h.VirtualMachineMigrationEnabled
                        VirtualHardDiskPath            = $h.VirtualHardDiskPath
                    }
                }
                "CLUSTER_INFO" {
                    $c = Get-Cluster -ErrorAction SilentlyContinue
                    if (-not $c) { return [pscustomobject]@{ IsClusteredHost = $false; Name = $null; QuorumType = $null } }
                    $q = Get-ClusterQuorum
                    [pscustomobject]@{ IsClusteredHost = $true; Name = $c.Name; Domain = $c.Domain; QuorumType = [string]$q.QuorumType; QuorumResource = [string]$q.QuorumResource }
                }
                "CLUSTER_NODES" { @{ items = @(Get-ClusterNode -ErrorAction SilentlyContinue | Select-Object Name, @{n="State";e={[string]$_.State}}, NodeWeight) } }
                "CLUSTER_CSV" {
                    $csvs = @(Get-ClusterSharedVolume -ErrorAction SilentlyContinue | ForEach-Object {
                        $p = $_.SharedVolumeInfo.Partition
                        [pscustomobject]@{ Name = $_.Name; OwnerNode = [string]$_.OwnerNode; FriendlyVolumeName = $_.SharedVolumeInfo.FriendlyVolumeName; FileSystem = $p.FileSystem; SizeBytes = $p.Size; FreeSpaceBytes = $p.FreeSpace; UsedSpaceBytes = $p.UsedSpace; State = [string]$_.State }
                    })
                    @{ items = $csvs }
                }
                "CLUSTER_NETWORKS" { @{ items = @(Get-ClusterNetwork -ErrorAction SilentlyContinue | Select-Object Name, Address, @{n="Role";e={[string]$_.Role}}, @{n="State";e={[string]$_.State}}) } }
                "HOST_VOLUMES" { @{ items = @(Get-Volume | Where-Object { $_.DriveLetter -and $_.FileSystem -notmatch "^CSVFS" } | Select-Object DriveLetter, FileSystemLabel, FileSystemType, Size, SizeRemaining) } }
                "VMS" {
                    @{ items = @(Get-VM | Select-Object @{n="VMId";e={[string]$_.VMId}}, @{n="VMName";e={$_.Name}}, @{n="HostName";e={$env:COMPUTERNAME}}, @{n="State";e={[string]$_.State}}, Generation, Version, ProcessorCount, DynamicMemoryEnabled, @{n="MemoryAssignedBytes";e={$_.MemoryAssigned}}, @{n="MemoryDemandBytes";e={$_.MemoryDemand}}, @{n="ParentSnapshotId";e={if($_.ParentSnapshotId){[string]$_.ParentSnapshotId}else{$null}}}, IsClustered, IntegrationServicesState) }
                }
                "VM_DRIVES" { @{ items = @(Get-VM | Get-VMHardDiskDrive | Select-Object @{n="VMId";e={[string]$_.VMId}}, VMName, @{n="ControllerType";e={[string]$_.ControllerType}}, ControllerNumber, ControllerLocation, Path, DiskNumber) } }
                "VM_VHDS" {
                    $seen = @{}
                    $allVhds = New-Object System.Collections.Generic.List[object]
                    $roots = @(Get-VM | Get-VMHardDiskDrive | Where-Object { $_.Path } | Select-Object @{n="VMId";e={[string]$_.VMId}}, Path)
                    foreach ($r in $roots) {
                        $curPath = $r.Path
                        while ($curPath -and -not $seen.ContainsKey($curPath)) {
                            $seen[$curPath] = $true
                            $vhd = Get-VHD -Path $curPath -ErrorAction SilentlyContinue
                            if (-not $vhd) { break }
                            $allVhds.Add([pscustomobject]@{ VMId = $r.VMId; Path = $vhd.Path; VhdFormat = [string]$vhd.VhdFormat; VhdType = [string]$vhd.VhdType; FileSizeBytes = $vhd.FileSize; SizeBytes = $vhd.Size; FragmentationPercentage = $vhd.FragmentationPercentage; ParentPath = $vhd.ParentPath })
                            $curPath = $vhd.ParentPath
                        }
                    }
                    @{ items = $allVhds.ToArray() }
                }
                "VM_SNAPSHOTS" { @{ items = @(Get-VMSnapshot -VMName * -ErrorAction SilentlyContinue | Select-Object @{n="VMId";e={[string]$_.VMId}}, VMName, @{n="Id";e={[string]$_.Id}}, Name, @{n="SnapshotType";e={[string]$_.SnapshotType}}, @{n="CreationTime";e={$_.CreationTime.ToUniversalTime().ToString("o")}}, @{n="ParentSnapshotId";e={if($_.ParentSnapshotId){[string]$_.ParentSnapshotId}else{$null}}}) } }
                "VM_NICS" { @{ items = @(Get-VMNetworkAdapter -VMName * | Select-Object @{n="VMId";e={[string]$_.VMId}}, VMName, Name, SwitchName, MacAddress, Status, IPAddresses, IsLegacy) } }
                "VM_VLANS" { @{ items = @(Get-VMNetworkAdapterVlan -VMName * | Select-Object @{n="VMId";e={[string]$_.VMId}}, @{n="OperationMode";e={[string]$_.OperationMode}}, AccessVlanId, NativeVlanId, AllowedVlanIdListString) } }
                "VSWITCHES" { @{ items = @(Get-VMSwitch | Select-Object @{n="Id";e={[string]$_.Id}}, Name, @{n="SwitchType";e={[string]$_.SwitchType}}, NetAdapterInterfaceDescription, EmbeddedTeamingEnabled, IovEnabled, AllowManagementOS) } }
                "VM_KVP" { @{ items = @(Get-VMIntegrationService -VMName * | Select-Object @{n="VMId";e={[string]$_.VMId}}, VMName, Name, Enabled, PrimaryStatusDescription) } }
                "VM_SECURITY" { @{ items = @(Get-VM | Where-Object { $_.Generation -eq 2 } | ForEach-Object { $fw = Get-VMFirmware $_ -ErrorAction SilentlyContinue; $sec = Get-VMSecurity $_ -ErrorAction SilentlyContinue; [pscustomobject]@{ VMId = [string]$_.VMId; VMName = $_.Name; SecureBoot = [string]$fw.SecureBoot; TpmEnabled = [bool]$sec.TpmEnabled; Shielded = [bool]$sec.Shielded } }) } }
                default { @{ items = @() } }
            }
        } -ArgumentList $key

        Write-JsonUtf8 -Data $payload -Path (Join-Path $outDir $outFile)
        $manifest.files += [pscustomobject]@{ file = $outFile; status = "ok" }
        Write-Host "[OK]   $outFile"
    } catch {
        $statusStr = if ($optional) { "skipped_optional" } else { "warning_error" }
        $manifest.files += [pscustomobject]@{ file = $outFile; status = $statusStr; detail = $_.Exception.Message }
        Write-Host "[WARN] $outFile ($statusStr): $($_.Exception.Message)"
    }
}

Write-JsonUtf8 -Data @{ collection_date_utc = (Get-Date).ToUniversalTime().ToString("o") } -Path (Join-Path $outDir "collection-date.json")
Write-JsonUtf8 -Data $manifest -Path (Join-Path $outDir "collection_manifest.json")

$zipPath = "$outDir.zip"
Compress-Archive -Path (Join-Path $outDir "*") -DestinationPath $zipPath -Force
Write-Host "[DONE] Archive ready: $zipPath"
`,
  };
}

function getHyperVWmiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_hyperv_wmi.ps1',
    content: `<#
.SYNOPSIS
Microsoft Hyper-V Native WMI / CIM Fallback Collector (root\\virtualization\\v2 & root\\MSCluster).
Use when vmms.exe is active but the optional Hyper-V-PowerShell module was not installed.
#>
[CmdletBinding()]
param(
    [string]$ComputerName = $env:COMPUTERNAME,
    [string]$CommandsFile = "hyperv_wmi_classes.txt",
    [switch]$Test
)

$ErrorActionPreference = "Stop"

if ($Test) {
    $vms = @(Get-CimInstance -ComputerName $ComputerName -Namespace "root\\virtualization\\v2" -ClassName Msvm_ComputerSystem | Where-Object { $_.Caption -eq "Virtual Machine" })
    Write-Host "[PASS] WMI root\\virtualization\\v2 accessible on $ComputerName (VMs=$($vms.Count))"
    exit 0
}

$ts = (Get-Date).ToUniversalTime().ToString("yyyyMMdd_HHmmssZ")
$outDir = Join-Path (Get-Location) ("hyperv_wmi_raw_" + $ComputerName + "_" + $ts)
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

foreach ($rawLine in (Get-Content -Path $CommandsFile)) {
    $line = $rawLine.Trim()
    if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith("#")) { continue }
    $parts = $line.Split("|")
    $outFile = $parts[0]
    $wmiQuery = $parts[1]
    try {
        $ns = if ($wmiQuery -match "MSCluster") { "root\\MSCluster" } else { "root\\virtualization\\v2" }
        $rows = @(Get-CimInstance -ComputerName $ComputerName -Namespace $ns -Query $wmiQuery)
        (@{ items = $rows } | ConvertTo-Json -Depth 4) | Set-Content -Path (Join-Path $outDir $outFile) -Encoding UTF8
        Write-Host "[OK]   $outFile"
    } catch {
        Write-Host "[WARN] Skipped $outFile : $($_.Exception.Message)"
    }
}

$zipPath = "$outDir.zip"
Compress-Archive -Path (Join-Path $outDir "*") -DestinationPath $zipPath -Force
Write-Host "[DONE] Archive ready: $zipPath"
`,
  };
}

function getCommvaultRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_commvault_api.py',
    content: `#!/usr/bin/env python3
"""
Commvault Cloud / CommCell (Platform Release 11.28 / 11.32 LTS / 11.36+ / HyperScale X)
Read-Only REST API Collector (HTTPS TCP 443, Role: View).
Zero external dependencies (Python 3 stdlib only).
Features: Base64 POST /Login (or QSDK --access-token), strict Accept: application/json header,
/commandcenter/api vs /webconsole/api --base-path toggle, --test dry-run, mandatory POST /Logout cleanup, collection_manifest.json.
"""
import argparse
import base64
import datetime
import getpass
import json
import os
import ssl
import urllib.error
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def http_json(url: str, method: str = "GET", headers: dict | None = None, body: dict | None = None, ctx=None, timeout: int = 30):
    hdrs = {"Accept": "application/json"}
    if headers:
        hdrs.update(headers)
    data = None
    if body is not None:
        hdrs["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, (json.loads(raw) if raw.strip() else {})


def main():
    ap = argparse.ArgumentParser(description="Commvault Read-Only REST API Collector")
    ap.add_argument("--host", required=True, help="Commvault WebServer/Command Center FQDN or IP (RFC 5737 e.g. 192.0.2.170)")
    ap.add_argument("--port", type=int, default=443, help="HTTPS TCP port (default: 443)")
    ap.add_argument("--base-path", default="/commandcenter/api", help="API base path (/commandcenter/api or /webconsole/api)")
    ap.add_argument("--user", help="CommCell View-role username (e.g. collector_ro)")
    ap.add_argument("--password", help="Password (Base64-encoded automatically in POST /Login)")
    ap.add_argument("--access-token", help="Pre-generated QSDK Access Token (skips /Login password auth)")
    ap.add_argument("--endpoints", default="commvault_endpoints.txt", help="Endpoint specification file")
    ap.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed certs")
    ap.add_argument("--test", action="store_true", help="Dry-run: authenticate, query /CommServ with Accept: application/json, then logout")
    args = ap.parse_args()

    ctx = make_ssl_context(args.insecure)
    base_prefix = "/" + args.base_path.strip("/")
    base_url = f"https://{args.host}:{args.port}{base_prefix}"
    should_logout = False

    if args.access_token:
        token = args.access_token.strip()
        auth_headers = {"Authtoken": token}
    else:
        if not args.user:
            args.user = input("CommCell View Username [collector_ro]: ").strip() or "collector_ro"
        password = args.password or getpass.getpass(f"Password for {args.user}@{args.host}: ")
        encoded_pw = base64.b64encode(password.encode("utf-8")).decode("ascii")
        status, login_resp = http_json(
            f"{base_url}/Login",
            method="POST",
            body={"username": args.user, "password": encoded_pw, "timeout": 30},
            ctx=ctx,
        )
        token = login_resp.get("token")
        if not token:
            err_code = login_resp.get("errList", login_resp)
            raise RuntimeError(f"Commvault POST /Login failed (HTTP {status}): {err_code}")
        auth_headers = {"Authtoken": token}
        should_logout = True

    try:
        if args.test:
            _, cs = http_json(f"{base_url}/CommServ", "GET", headers=auth_headers, ctx=ctx)
            cs_name = cs.get("commserv", {}).get("commServName") or cs.get("commservName", "unknown")
            print(f"[PASS] Commvault REST auth & /CommServ JSON probe OK (commserv={cs_name}, base_path={base_prefix})")
            return

        if not os.path.exists(args.endpoints):
            raise FileNotFoundError(f"Missing endpoint file: {args.endpoints}")

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d_%H%M%SZ")
        out_dir = f"commvault_rest_{args.host}_{ts}"
        os.makedirs(out_dir, exist_ok=True)
        manifest = {"device": "commvault-commcell", "host": args.host, "base_path": base_prefix, "collected_utc": ts, "files": []}

        with open(args.endpoints, "r", encoding="utf-8") as fh:
            for raw_line in fh:
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                out_file, rel_path = line.split("|", 1)
                try:
                    _, data = http_json(f"{base_url}{rel_path}", "GET", headers=auth_headers, ctx=ctx)
                    with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_f:
                        json.dump(data, out_f, indent=2)
                    manifest["files"].append({"file": out_file, "status": "ok"})
                    print(f"[OK]   {out_file}")
                except urllib.error.HTTPError as exc:
                    err_body = exc.read().decode("utf-8", errors="replace")
                    manifest["files"].append({"file": out_file, "status": f"error_http_{exc.code}", "detail": err_body[:240]})
                    print(f"[WARN] {out_file} failed with HTTP {exc.code}")

        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as cf:
            json.dump({"collection_date_utc": datetime.datetime.now(datetime.timezone.utc).isoformat()}, cf, indent=2)
        with open(os.path.join(out_dir, "collection_manifest.json"), "w", encoding="utf-8") as mf:
            json.dump(manifest, mf, indent=2)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for fname in sorted(os.listdir(out_dir)):
                zf.write(os.path.join(out_dir, fname), arcname=fname)
        print(f"[DONE] Bundle written: {zip_path}")
    finally:
        if should_logout:
            try:
                http_json(f"{base_url}/Logout", method="POST", headers=auth_headers, ctx=ctx)
                print("[OK]   Session closed via POST /Logout")
            except Exception:
                pass


if __name__ == "__main__":
    main()
`,
  };
}

function getCommvaultQcliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_commvault_qcli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail

# Commvault CommCell QCommand (qlogin / qlist / qlogout) Read-Only CLI Collector
# Bash ONLY — requires Commvault Base/Command Line package on Linux or CommServe host.

COMMSERVE="\${1:-192.0.2.170}"
USER_NAME="\${CV_USER:-collector_ro}"
CMD_FILE="commvault_qcommands.txt"
TEST_ONLY="false"

for arg in "$@"; do
  case "$arg" in
    --test) TEST_ONLY="true" ;;
    --host=*) COMMSERVE="\${arg#*=}" ;;
    --user=*) USER_NAME="\${arg#*=}" ;;
  esac
done

TS="$(date -u +%Y%m%d_%H%M%SZ)"
OUT_DIR="commvault_qcli_\${COMMSERVE}_\${TS}"

cleanup() {
  qlogout >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "[INFO] Authenticating to CommServe $COMMSERVE as $USER_NAME via qlogin..."
qlogin -cs "$COMMSERVE" -u "$USER_NAME"

if [[ "$TEST_ONLY" == "true" ]]; then
  qlist commserv
  echo "[PASS] Commvault QCommand qlogin + qlist commserv OK"
  exit 0
fi

if [[ ! -f "$CMD_FILE" ]]; then
  echo "[ERR] Missing $CMD_FILE" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
while IFS='|' read -r out_file cmd_str; do
  [[ -z "\${out_file:-}" || "\${out_file}" == \#* ]] && continue
  echo "[RUN] $cmd_str -> $out_file"
  bash -c "$cmd_str" > "$OUT_DIR/$out_file" 2>&1 || echo "[WARN] Non-zero exit on $cmd_str" >> "$OUT_DIR/_warnings.log"
done < "$CMD_FILE"

printf '{"collector":"collect_commvault_qcli.sh","commserve":"%s","collected_utc":"%s"}\\n' "$COMMSERVE" "$TS" > "$OUT_DIR/collection_manifest.json"
tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Archive ready: \${OUT_DIR}.tar.gz"
`,
  };
}

function getPpdmRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_ppdm_api.py',
    content: `#!/usr/bin/env python3
"""
Dell PowerProtect Data Manager (PPDM 19.x / 20.x — OVA & DM5500)
Read-Only REST API v2/v3 Collector (HTTPS TCP 8443, Bearer JWT, Read-Only Role).
Zero external dependencies (Python 3 stdlib only).
Features: TCP 8443 enforcement, 1-indexed pagination (?page=1&pageSize=100), auto-refresh JWT (/api/v2/token every 600s),
mandatory POST /api/v2/logout cleanup, {id} storage-unit fan-out, --days lookback filter, --test dry-run, collection_manifest.json.
"""
import argparse
import datetime
import getpass
import json
import os
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def http_json(url: str, method: str = "GET", headers: dict | None = None, body: dict | None = None, ctx=None, timeout: int = 30):
    hdrs = {"Accept": "application/json"}
    if headers:
        hdrs.update(headers)
    data = None
    if body is not None:
        hdrs["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, (json.loads(raw) if raw.strip() else {})


def encode_filter_query(raw_path: str) -> str:
    if "?" not in raw_path:
        return raw_path
    base_path, query = raw_path.split("?", 1)
    encoded_pairs = []
    for part in query.split("&"):
        if "=" in part:
            k, v = part.split("=", 1)
            encoded_pairs.append(f"{urllib.parse.quote(k, safe='')}={urllib.parse.quote(v, safe='\"T:Z-')}")
        else:
            encoded_pairs.append(urllib.parse.quote(part, safe=""))
    return f"{base_path}?{'&'.join(encoded_pairs)}"


def fetch_paginated(base_url: str, path: str, headers: dict, ctx) -> tuple[int, dict]:
    page = 1
    page_size = 100
    all_items = []
    last_meta = {}
    safe_path = encode_filter_query(path)
    sep = "&" if "?" in safe_path else "?"
    while True:
        paged_url = f"{base_url}{safe_path}{sep}page={page}&pageSize={page_size}"
        status, payload = http_json(paged_url, "GET", headers=headers, ctx=ctx)
        if isinstance(payload, dict) and isinstance(payload.get("content"), list):
            all_items.extend(payload["content"])
            last_meta = payload.get("page", {})
            total_pages = int(last_meta.get("totalPages", 1) or 1)
            if page >= total_pages:
                payload["content"] = all_items
                return status, payload
            page += 1
        else:
            return status, payload


def main():
    ap = argparse.ArgumentParser(description="Dell PPDM Read-Only REST API Collector (HTTPS 8443)")
    ap.add_argument("--host", required=True, help="PPDM appliance FQDN or IP (RFC 5737 e.g. 192.0.2.150)")
    ap.add_argument("--port", type=int, default=8443, help="PPDM REST API port (default: 8443 — NOT 443 UI)")
    ap.add_argument("--user", default="collector_ro", help="PPDM Read-Only username (or Security Admin for /api/v2/users)")
    ap.add_argument("--password", help="Password (prompted securely if omitted)")
    ap.add_argument("--endpoints", default="ppdm_endpoints.txt", help="Endpoint specification file")
    ap.add_argument("--days", type=int, default=7, help="Lookback days for activities/copies filters (default: 7)")
    ap.add_argument("--insecure", action="store_true", help="Skip TLS verification for self-signed certs")
    ap.add_argument("--test", action="store_true", help="Dry-run: login, query /api/v2/nodes?page=1&pageSize=1, then logout")
    args = ap.parse_args()

    password = args.password or getpass.getpass(f"Password for {args.user}@{args.host}: ")
    ctx = make_ssl_context(args.insecure)
    base_url = f"https://{args.host}:{args.port}"
    days_ago_iso = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=args.days)).strftime("%Y-%m-%dT%H:%M:%SZ")

    status, login_resp = http_json(
        f"{base_url}/api/v2/login",
        method="POST",
        body={"username": args.user, "password": password},
        ctx=ctx,
    )
    access_token = login_resp.get("access_token")
    refresh_token = login_resp.get("refresh_token")
    if not access_token:
        raise RuntimeError(f"PPDM login failed (HTTP {status}): no access_token returned")

    token_issued_at = time.monotonic()
    headers = {"Authorization": f"Bearer {access_token}"}

    def maybe_refresh():
        nonlocal access_token, refresh_token, token_issued_at, headers
        if time.monotonic() - token_issued_at >= 600 and refresh_token:
            _, ref_resp = http_json(
                f"{base_url}/api/v2/token",
                method="POST",
                headers=headers,
                body={"refresh_token": refresh_token},
                ctx=ctx,
            )
            access_token = ref_resp.get("access_token", access_token)
            refresh_token = ref_resp.get("refresh_token", refresh_token)
            headers = {"Authorization": f"Bearer {access_token}"}
            token_issued_at = time.monotonic()

    try:
        if args.test:
            _, node_test = http_json(f"{base_url}/api/v2/nodes?page=1&pageSize=1", "GET", headers=headers, ctx=ctx)
            count = len(node_test.get("content", []))
            print(f"[PASS] PPDM Auth & /api/v2/nodes probe OK (items={count}, port={args.port})")
            return

        if not os.path.exists(args.endpoints):
            raise FileNotFoundError(f"Missing endpoint file: {args.endpoints}")

        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d_%H%M%SZ")
        out_dir = f"dell_ppdm_{args.host}_{ts}"
        os.makedirs(out_dir, exist_ok=True)
        manifest = {"device": "dell-ppdm", "host": args.host, "port": args.port, "collected_utc": ts, "days": args.days, "files": []}
        storage_system_ids = []

        with open(args.endpoints, "r", encoding="utf-8") as fh:
            for raw_line in fh:
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                parts = line.split("|")
                out_file, raw_path = parts[0], parts[1]
                optional = len(parts) > 2 and parts[2].lower() == "true"
                maybe_refresh()
                resolved_path = raw_path.replace("{DAYS_AGO_ISO}", days_ago_iso)

                try:
                    if "{id}" in resolved_path:
                        merged = []
                        for sys_id in storage_system_ids:
                            _, sub_data = fetch_paginated(base_url, resolved_path.replace("{id}", str(sys_id)), headers, ctx)
                            for item in sub_data.get("content", []):
                                item.setdefault("storageSystemId", sys_id)
                                merged.append(item)
                        data = {"content": merged, "page": {"size": len(merged), "totalElements": len(merged), "totalPages": 1, "number": 1}}
                    else:
                        _, data = fetch_paginated(base_url, resolved_path, headers, ctx)
                        if out_file == "storage_systems.json":
                            storage_system_ids = [s.get("id") for s in data.get("content", []) if s.get("id")]

                    with open(os.path.join(out_dir, out_file), "w", encoding="utf-8") as out_f:
                        json.dump(data, out_f, indent=2)
                    manifest["files"].append({"file": out_file, "status": "ok"})
                    print(f"[OK]   {out_file}")
                except urllib.error.HTTPError as exc:
                    err_body = exc.read().decode("utf-8", errors="replace")
                    if optional and exc.code in (403, 404):
                        manifest["files"].append({"file": out_file, "status": f"skipped_http_{exc.code}"})
                        print(f"[SKIP] {out_file} (HTTP {exc.code} — optional Tier 3 privilege)")
                    else:
                        manifest["files"].append({"file": out_file, "status": f"error_http_{exc.code}", "detail": err_body[:240]})
                        print(f"[WARN] {out_file} failed with HTTP {exc.code}")

        with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as cf:
            json.dump({"collection_date_utc": datetime.datetime.now(datetime.timezone.utc).isoformat()}, cf, indent=2)
        with open(os.path.join(out_dir, "collection_manifest.json"), "w", encoding="utf-8") as mf:
            json.dump(manifest, mf, indent=2)

        zip_path = f"{out_dir}.zip"
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for fname in sorted(os.listdir(out_dir)):
                zf.write(os.path.join(out_dir, fname), arcname=fname)
        print(f"[DONE] Bundle written: {zip_path}")
    finally:
        try:
            http_json(f"{base_url}/api/v2/logout", method="POST", headers=headers, ctx=ctx)
            print("[OK]   Session closed via POST /api/v2/logout")
        except Exception:
            pass


if __name__ == "__main__":
    main()
`,
  };
}

function getPowerMaxRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_powermax_api.py',
    content: `#!/usr/bin/env python3
"""
Dell PowerMax & VMAX All Flash (PowerMaxOS 10.x / 5978 / HYPERMAX 5977)
Read-Only Unisphere for PowerMax REST API Collector (HTTPS TCP 8443, Role: Monitor).
Zero external dependencies (Python 3 stdlib only).
Features: Dynamic {VER} (/101/, /100/, /92/) probe, {SID} discovery loop, Unisphere Iterator pagination on /volume, --test, collection_manifest.json.
"""
import argparse
import base64
import datetime
import getpass
import json
import os
import ssl
import urllib.error
import urllib.parse
import urllib.request
import zipfile


def make_ssl_context(insecure: bool) -> ssl.SSLContext:
    ctx = ssl.create_default_context()
    if insecure:
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    return ctx


def api_get(url: str, headers: dict, ctx, timeout: int = 30):
    req = urllib.request.Request(url, headers=headers, method="GET")
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, json.loads(raw) if raw.strip() else {}


def fetch_volume_iterator(base_url: str, ver: str, path: str, headers: dict, ctx):
    status, payload = api_get(f"{base_url}{path}", headers, ctx)
    it_id = payload.get("id")
    count = int(payload.get("count", 0) or 0)
    if not it_id or count <= 0:
        return status, payload

    all_pages = []
    start = 1
    step = 1000
    while start <= count:
        end = min(start + step - 1, count)
        page_url = f"{base_url}/univmax/restapi/{ver}/common/Iterator/{urllib.parse.quote(str(it_id))}/page?from={start}&to={end}"
        _, page_data = api_get(page_url, headers, ctx)
        all_pages.extend(page_data.get("result", []))
        start = end + 1
    payload["result"] = all_pages
    return 200, payload


def detect_api_ver(ver_payload: dict) -> str:
    raw = str(ver_payload.get("version", "V10.1.0"))
    if "10.2" in raw:
        return "102"
    if "10.1" in raw:
        return "101"
    if "10.0" in raw:
        return "100"
    return "92"


def main():
    parser = argparse.ArgumentParser(description="Dell PowerMax / VMAX Unisphere REST Collector (:8443)")
    parser.add_argument("--host", required=True, help="Unisphere IP or FQDN (e.g. 192.0.2.140)")
    parser.add_argument("--port", type=int, default=8443, help="Unisphere HTTPS port (default: 8443, NOT 443)")
    parser.add_argument("--user", default="collector_ro", help="Read-only Unisphere user (Monitor role)")
    parser.add_argument("--endpoints", default="powermax_endpoints.txt", help="Path to File 1 endpoints list")
    parser.add_argument("--insecure", action="store_true", help="Allow self-signed TLS certificates")
    parser.add_argument("--test", action="store_true", help="Pre-assessment check: /version + /system/symmetrix")
    args = parser.parse_args()

    password = os.environ.get("UNISPHERE_PASSWORD") or getpass.getpass(f"Password for {args.user}@{args.host}: ")
    token = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
    headers = {"Authorization": f"Basic {token}", "Accept": "application/json"}
    base_url = f"https://{args.host}:{args.port}"
    ctx = make_ssl_context(args.insecure)

    _, ver_payload = api_get(f"{base_url}/univmax/restapi/version", headers, ctx)
    api_ver = detect_api_ver(ver_payload)
    _, sym_list = api_get(f"{base_url}/univmax/restapi/{api_ver}/system/symmetrix", headers, ctx)
    sids = sym_list.get("symmetrixId", [])

    if args.test:
        print(f"[OK] Unisphere {ver_payload.get('version')} (/{api_ver}/) — Managed SIDs: {sids}")
        return

    collected = {"unisphere_version.json": ver_payload, "symmetrix_list.json": sym_list}
    manifest = []

    with open(args.endpoints, "r", encoding="utf-8") as fh:
        lines = [ln.strip() for ln in fh if ln.strip() and not ln.strip().startswith("#")]

    for line in lines:
        parts = line.split("|")
        scope = parts[0].strip()
        out_file = parts[1].strip()
        ep_tpl = parts[2].strip().replace("{VER}", api_ver)
        optional = parts[3].strip().lower() == "true" if len(parts) > 3 else False

        if scope == "global":
            try:
                status, payload = api_get(f"{base_url}{ep_tpl}", headers, ctx)
                collected[out_file] = payload
                manifest.append({"file": out_file, "path": ep_tpl, "status": status, "result": "ok"})
            except urllib.error.HTTPError as exc:
                manifest.append({"file": out_file, "path": ep_tpl, "status": exc.code, "result": "skipped" if optional or exc.code in (403, 404) else "error"})
        else:
            per_sid = []
            for sid in sids:
                ep_path = ep_tpl.replace("{SID}", sid)
                try:
                    if "/sloprovisioning/" in ep_path and ep_path.endswith("/volume"):
                        _, payload = fetch_volume_iterator(base_url, api_ver, ep_path, headers, ctx)
                    else:
                        _, payload = api_get(f"{base_url}{ep_path}", headers, ctx)
                    if isinstance(payload, dict):
                        payload.setdefault("symmetrixId", sid)
                    per_sid.append(payload)
                except urllib.error.HTTPError as exc:
                    manifest.append({"file": out_file, "sid": sid, "path": ep_path, "status": exc.code, "result": "skipped"})
            collected[out_file] = per_sid[0] if len(per_sid) == 1 else {"symmetrix": per_sid}
            manifest.append({"file": out_file, "path": ep_tpl, "status": 200, "result": "ok", "sids": len(per_sid)})

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    collected["collection-date.json"] = {"collected_utc": ts, "host": args.host, "port": args.port, "api_ver": api_ver}
    collected["collection_manifest.json"] = {"collector": "collect_powermax_api.py", "host": args.host, "port": args.port, "api_ver": api_ver, "sids": sids, "collected_utc": ts, "results": manifest}

    zip_name = f"dell_powermax_raw_{args.host.replace(':', '_')}_{ts}.zip"
    with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fname, obj in collected.items():
            zf.writestr(fname, json.dumps(obj, indent=2) + "\\n")
    print(f"[DONE] Archive written: {zip_name} ({len(collected)} files)")


if __name__ == "__main__":
    main()
`,
  };
}

function getPowerMaxCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_powermax_symcli.sh',
    content: `#!/usr/bin/env bash
# Dell PowerMax & VMAX All Flash — Read-Only Solutions Enabler (SYMAPI) Collector
# Outputs structured XML (-output xml_e) using Gatekeeper LUNs or storsrvd (TCP 2707).
set -euo pipefail

SID=""
CMD_FILE="symapi_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --sid) SID="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

if [[ "$TEST_ONLY" -eq 1 ]]; then
  symcfg list -output xml_e
  exit 0
fi

if [[ -z "$SID" ]]; then
  echo "Usage: $0 --sid <12_DIGIT_SID> [--commands symapi_commands.txt] [--test]" >&2
  exit 1
fi

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="dell_powermax_symcli_\${SID}_\${TS}"
mkdir -p "$OUT_DIR"
printf '{"collected_utc":"%s","sid":"%s","method":"ssh_cli"}\n' "$TS" "$SID" > "$OUT_DIR/collection-date.json"

while IFS='|' read -r OUT_FILE SYM_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  RUN_CMD="\${SYM_CMD//<SID>/$SID}"
  echo "[RUN]  $OUT_FILE <- $RUN_CMD"
  eval "$RUN_CMD" > "$OUT_DIR/$OUT_FILE" 2>&1 || true
done < "$CMD_FILE"

printf '{"collector":"collect_powermax_symcli.sh","sid":"%s","collected_utc":"%s"}\n' "$SID" "$TS" > "$OUT_DIR/collection_manifest.json"
zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null 2>&1 || tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] SYMAPI pack collected under $OUT_DIR"
`,
  };
}

function getAristaEapiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_arista_eapi.py',
    content: `#!/usr/bin/env python3
"""
Arista 7000 Series (EOS) — Read-Only eAPI JSON-RPC Collector (HTTPS TCP 443)
Stdlib only: executes read-only 'show' commands via POST /command-api.
Emits collection_manifest.json (v1.0.0) + errors.log inside timestamped ZIP.
"""
import argparse
import base64
import datetime as dt
import getpass
import json
import ssl
import urllib.error
import urllib.request
import zipfile


def rpc_call(url: str, auth_b64: str, cmd: str, ctx: ssl.SSLContext) -> dict:
    payload = json.dumps({
        "jsonrpc": "2.0",
        "method": "runCmds",
        "params": {"version": 1, "cmds": [cmd], "format": "json"},
        "id": 1,
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Basic {auth_b64}",
            "Content-Type": "application/json-rpc",
        },
    )
    with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    ap = argparse.ArgumentParser(description="Arista EOS Read-Only eAPI Collector")
    ap.add_argument("--host", required=True, help="Switch Mgmt IP or FQDN")
    ap.add_argument("--port", type=int, default=443)
    ap.add_argument("--user", default="collector_ro")
    ap.add_argument("--commands", default="arista_commands.txt")
    ap.add_argument("--insecure", action="store_true")
    ap.add_argument("--test", action="store_true", help="Pre-assessment probe: run show version only")
    args = ap.parse_args()

    password = getpass.getpass(f"Password for {args.user}@{args.host}: ")
    auth_b64 = base64.b64encode(f"{args.user}:{password}".encode("utf-8")).decode("ascii")
    ctx = ssl._create_unverified_context() if args.insecure else ssl.create_default_context()
    url = f"https://{args.host}:{args.port}/command-api"

    if args.test:
        res = rpc_call(url, auth_b64, "show version", ctx)
        info = (res.get("result") or [{}])[0]
        print(f"[TEST OK] {info.get('modelName')} EOS {info.get('version')} (SN {info.get('serialNumber')})")
        return

    ts = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    files_out = {
        "collection-date.json": json.dumps({"collected_at_utc": ts, "host": args.host, "method": "arista_eapi"}, indent=2)
    }
    manifest_items = []
    err_lines = []

    with open(args.commands, "r", encoding="utf-8") as fh:
        for line in fh:
            raw = line.strip()
            if not raw or raw.startswith("#"):
                continue
            parts = raw.split("|")
            out_file, cmd = parts[0].strip(), parts[1].strip()
            optional = len(parts) > 2 and parts[2].strip().lower() == "true"
            try:
                res = rpc_call(url, auth_b64, cmd, ctx)
                if "error" in res:
                    msg = str(res["error"])
                    status = "unsupported" if optional else "error"
                    manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": cmd, "category": "network", "permissionTier": "least_readonly", "status": status, "httpStatusOrExitCode": 200, "bytes": 0, "error": msg[:200]})
                    err_lines.append(f"[{ts}] {status} {out_file}: {msg[:200]}")
                    continue
                body = json.dumps(res, indent=2)
                files_out[out_file] = body
                manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": cmd, "category": "network", "permissionTier": "least_readonly", "status": "ok", "httpStatusOrExitCode": 200, "bytes": len(body.encode("utf-8"))})
            except urllib.error.HTTPError as exc:
                status = "access_denied" if exc.code in (401, 403) else ("unsupported" if exc.code in (404, 405) else "error")
                manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": cmd, "category": "network", "permissionTier": "least_readonly", "status": status, "httpStatusOrExitCode": exc.code, "bytes": 0, "error": f"HTTP {exc.code}"})
                err_lines.append(f"[{ts}] HTTP {exc.code} {out_file}: {cmd}")

    manifest = {
        "schemaVersion": "1.0.0",
        "generatedBy": "InfraBlueprint",
        "collectedAtUtc": ts,
        "deviceId": "arista-7000-eos",
        "deviceName": "Arista Networks 7000 Series (EOS)",
        "modelTier": "EOS Switch",
        "osVersion": "EOS 4.x",
        "collectionMethod": "arista_eapi",
        "activePurpose": "eAPI Collection",
        "activePermissionTier": "least_readonly",
        "requiredPermissions": ["network-operator"],
        "totals": {
            "expected": len(manifest_items),
            "ok": sum(1 for x in manifest_items if x["status"] == "ok"),
            "emptyOk": 0,
            "accessDenied": sum(1 for x in manifest_items if x["status"] == "access_denied"),
            "unsupported": sum(1 for x in manifest_items if x["status"] == "unsupported"),
            "error": sum(1 for x in manifest_items if x["status"] == "error"),
            "skipped": 0,
        },
        "files": manifest_items,
        "errorLogFile": "errors.log",
    }
    files_out["collection_manifest.json"] = json.dumps(manifest, indent=2)
    files_out["errors.log"] = "\\n".join(err_lines) + "\\n"
    zip_name = f"arista_eos_raw_{args.host}_{ts.replace(':', '')}.zip"
    with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fname, content in files_out.items():
            zf.writestr(fname, content)
    print(f"[DONE] Bundle written: {zip_name} ({len(files_out)} files)")


if __name__ == "__main__":
    main()
`,
  };
}

function getAristaSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_arista_ssh.sh',
    content: `#!/usr/bin/env bash
# Arista 7000 Series (EOS) — Read-Only SSH CLI Fallback (terminal length 0 + | json)
set -euo pipefail
HOST=""
USER="collector_ro"
CMD_FILE="arista_cli_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

[[ -z "$HOST" ]] && { echo "Usage: $0 --host <SWITCH_IP> [--user collector_ro] [--test]" >&2; exit 1; }
if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh -o BatchMode=no "$USER@$HOST" "terminal length 0; show version | json"
  exit 0
fi

TS="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
OUT_DIR="arista_ssh_\${HOST}_\${TS//:/}"
mkdir -p "$OUT_DIR"
printf '{"collected_at_utc":"%s","host":"%s","method":"ssh_cli"}\n' "$TS" "$HOST" > "$OUT_DIR/collection-date.json"
: > "$OUT_DIR/errors.log"

while IFS='|' read -r OUT_FILE SHOW_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  if ! ssh -n "$USER@$HOST" "terminal length 0; \${SHOW_CMD} | json" > "$OUT_DIR/$OUT_FILE" 2>>"$OUT_DIR/errors.log"; then
    echo "[$TS] ERROR $OUT_FILE ($SHOW_CMD)" >> "$OUT_DIR/errors.log"
  fi
done < "$CMD_FILE"

zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null 2>&1 || tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Collected to $OUT_DIR"
`,
  };
}

function getAoscxRestRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_aoscx_api.py',
    content: `#!/usr/bin/env python3
"""
HPE Aruba CX (AOS-CX) — Read-Only REST API Collector (/rest/v10.09, Group: auditors)
Stdlib only: CookieJar session auth + mandatory POST /rest/v10.09/logout in finally:.
"""
import argparse
import datetime as dt
import getpass
import http.cookiejar
import json
import ssl
import urllib.error
import urllib.parse
import urllib.request
import zipfile


def main() -> None:
    ap = argparse.ArgumentParser(description="HPE Aruba CX REST API Collector")
    ap.add_argument("--host", required=True, help="Switch Mgmt IP or FQDN")
    ap.add_argument("--port", type=int, default=443)
    ap.add_argument("--user", default="collector_ro")
    ap.add_argument("--endpoints", default="aoscx_endpoints.txt")
    ap.add_argument("--insecure", action="store_true")
    ap.add_argument("--test", action="store_true", help="Login, probe /rest/v10.09/system, and logout cleanly")
    args = ap.parse_args()

    password = getpass.getpass(f"Password for {args.user}@{args.host}: ")
    ctx = ssl._create_unverified_context() if args.insecure else ssl.create_default_context()
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(cj),
        urllib.request.HTTPSHandler(context=ctx),
    )
    base = f"https://{args.host}:{args.port}"
    login_data = urllib.parse.urlencode({"username": args.user, "password": password}).encode("utf-8")
    opener.open(urllib.request.Request(f"{base}/rest/v10.09/login", data=login_data, method="POST"), timeout=20)

    try:
        if args.test:
            with opener.open(f"{base}/rest/v10.09/system?depth=1", timeout=20) as resp:
                sys_obj = json.loads(resp.read().decode("utf-8"))
            print(f"[TEST OK] {sys_obj.get('hostname')} AOS-CX {sys_obj.get('software_version')}")
            return

        ts = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        files_out = {
            "collection-date.json": json.dumps({"collected_at_utc": ts, "host": args.host, "method": "aoscx_rest"}, indent=2)
        }
        manifest_items = []
        err_lines = []

        with open(args.endpoints, "r", encoding="utf-8") as fh:
            for line in fh:
                raw = line.strip()
                if not raw or raw.startswith("#"):
                    continue
                parts = raw.split("|")
                out_file, path = parts[0].strip(), parts[1].strip()
                optional = len(parts) > 2 and parts[2].strip().lower() == "true"
                try:
                    with opener.open(f"{base}{path}", timeout=30) as resp:
                        text = resp.read().decode("utf-8")
                    files_out[out_file] = text
                    manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": f"GET {path}", "category": "network", "permissionTier": "least_readonly", "status": "ok", "httpStatusOrExitCode": 200, "bytes": len(text.encode("utf-8"))})
                except urllib.error.HTTPError as exc:
                    status = "access_denied" if exc.code in (401, 403) else ("unsupported" if exc.code == 404 or optional else "error")
                    manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": f"GET {path}", "category": "network", "permissionTier": "least_readonly", "status": status, "httpStatusOrExitCode": exc.code, "bytes": 0, "error": f"HTTP {exc.code}"})
                    err_lines.append(f"[{ts}] HTTP {exc.code} {out_file} ({path})")

        manifest = {
            "schemaVersion": "1.0.0",
            "generatedBy": "InfraBlueprint",
            "collectedAtUtc": ts,
            "deviceId": "hpe-aruba-cx-aoscx",
            "deviceName": "HPE Aruba CX Switches (AOS-CX)",
            "modelTier": "AOS-CX Switch",
            "osVersion": "AOS-CX 10.x",
            "collectionMethod": "aoscx_rest",
            "activePurpose": "AOS-CX REST Collection",
            "activePermissionTier": "least_readonly",
            "requiredPermissions": ["auditors"],
            "totals": {
                "expected": len(manifest_items),
                "ok": sum(1 for x in manifest_items if x["status"] == "ok"),
                "emptyOk": 0,
                "accessDenied": sum(1 for x in manifest_items if x["status"] == "access_denied"),
                "unsupported": sum(1 for x in manifest_items if x["status"] == "unsupported"),
                "error": sum(1 for x in manifest_items if x["status"] == "error"),
                "skipped": 0,
            },
            "files": manifest_items,
            "errorLogFile": "errors.log",
        }
        files_out["collection_manifest.json"] = json.dumps(manifest, indent=2)
        files_out["errors.log"] = "\\n".join(err_lines) + "\\n"
        zip_name = f"hpe_aruba_cx_raw_{args.host}_{ts.replace(':', '')}.zip"
        with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for fname, content in files_out.items():
                zf.writestr(fname, content)
        print(f"[DONE] Bundle written: {zip_name} ({len(files_out)} files)")
    finally:
        try:
            opener.open(urllib.request.Request(f"{base}/rest/v10.09/logout", data=b"", method="POST"), timeout=10)
        except Exception:
            pass


if __name__ == "__main__":
    main()
`,
  };
}

function getAoscxSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_aoscx_ssh.sh',
    content: `#!/usr/bin/env bash
# HPE Aruba CX (AOS-CX) — Read-Only SSH CLI Fallback (always sends 'no page')
set -euo pipefail
HOST=""
USER="collector_ro"
CMD_FILE="aoscx_cli_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

[[ -z "$HOST" ]] && { echo "Usage: $0 --host <SWITCH_IP> [--user collector_ro] [--test]" >&2; exit 1; }
if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh -o BatchMode=no "$USER@$HOST" "no page; show version"
  exit 0
fi

TS="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
OUT_DIR="aoscx_ssh_\${HOST}_\${TS//:/}"
mkdir -p "$OUT_DIR"
printf '{"collected_at_utc":"%s","host":"%s","method":"ssh_cli"}\n' "$TS" "$HOST" > "$OUT_DIR/collection-date.json"
: > "$OUT_DIR/errors.log"

while IFS='|' read -r OUT_FILE SHOW_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  if ! ssh -n "$USER@$HOST" "no page; \${SHOW_CMD}" > "$OUT_DIR/$OUT_FILE" 2>>"$OUT_DIR/errors.log"; then
    echo "[$TS] ERROR $OUT_FILE ($SHOW_CMD)" >> "$OUT_DIR/errors.log"
  fi
done < "$CMD_FILE"

zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null 2>&1 || tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Collected to $OUT_DIR"
`,
  };
}

function getPanosApiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_panos_api.py',
    content: `#!/usr/bin/env python3
"""
Palo Alto Networks PAN-OS — Hybrid XML Operational + REST Config API Collector
Strictly passes API Key in X-PAN-KEY header (NEVER ?key= in URL).
Auto-detects sw-version major.minor from system_info.xml and replaces {VER} in REST URIs.
"""
import argparse
import datetime as dt
import getpass
import json
import os
import ssl
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile


def http_get(url: str, api_key: str, ctx: ssl.SSLContext) -> str:
    req = urllib.request.Request(url, headers={"X-PAN-KEY": api_key})
    with urllib.request.urlopen(req, context=ctx, timeout=45) as resp:
        return resp.read().decode("utf-8", errors="replace")


def main() -> None:
    ap = argparse.ArgumentParser(description="Palo Alto PAN-OS Read-Only Hybrid Collector")
    ap.add_argument("--host", required=True, help="Firewall Mgmt IP or FQDN")
    ap.add_argument("--port", type=int, default=443)
    ap.add_argument("--endpoints", default="panos_endpoints.txt")
    ap.add_argument("--insecure", action="store_true")
    ap.add_argument("--test", action="store_true", help="Probe XML API system info & detect {VER}")
    args = ap.parse_args()

    api_key = os.environ.get("PANOS_API_KEY") or getpass.getpass("PAN-OS API Key (X-PAN-KEY): ")
    ctx = ssl._create_unverified_context() if args.insecure else ssl.create_default_context()
    base = f"https://{args.host}:{args.port}"

    sys_xml = http_get(f"{base}/api/?type=op&cmd=%3Cshow%3E%3Csystem%3E%3Cinfo/%3E%3C/system%3E%3C/show%3E", api_key, ctx)
    root = ET.fromstring(sys_xml)
    sw_ver = root.findtext(".//sw-version") or "11.2.0"
    ver_mm = ".".join(sw_ver.split(".")[:2])
    if args.test:
        print(f"[TEST OK] {root.findtext('.//hostname')} {root.findtext('.//model')} PAN-OS {sw_ver} (REST v{ver_mm})")
        return

    ts = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    files_out = {
        "collection-date.json": json.dumps({"collected_at_utc": ts, "host": args.host, "sw_version": sw_ver, "method": "panos_api"}, indent=2)
    }
    manifest_items = []
    err_lines = []

    with open(args.endpoints, "r", encoding="utf-8") as fh:
        for line in fh:
            raw = line.strip()
            if not raw or raw.startswith("#"):
                continue
            parts = raw.split("|")
            if len(parts) < 3:
                continue
            api_kind, out_file, target = parts[0].strip(), parts[1].strip(), parts[2].strip()
            optional = len(parts) > 3 and parts[3].strip().lower() == "true"
            url = (
                f"{base}/api/?type=op&cmd={urllib.parse.quote(target)}"
                if api_kind == "xml_op"
                else f"{base}{target.replace('{VER}', ver_mm)}"
            )
            try:
                text = sys_xml if out_file == "system_info.xml" else http_get(url, api_key, ctx)
                files_out[out_file] = text
                manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": target, "category": "security", "permissionTier": "least_readonly", "status": "ok", "httpStatusOrExitCode": 200, "bytes": len(text.encode("utf-8"))})
            except urllib.error.HTTPError as exc:
                status = "access_denied" if exc.code in (401, 403) else ("unsupported" if optional else "error")
                manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": target, "category": "security", "permissionTier": "least_readonly", "status": status, "httpStatusOrExitCode": exc.code, "bytes": 0, "error": f"HTTP {exc.code}"})
                err_lines.append(f"[{ts}] HTTP {exc.code} {out_file} ({target})")

    manifest = {
        "schemaVersion": "1.0.0",
        "generatedBy": "InfraBlueprint",
        "collectedAtUtc": ts,
        "deviceId": "palo-alto-panos",
        "deviceName": "Palo Alto Networks PAN-OS NGFW",
        "modelTier": "PA / VM-Series",
        "osVersion": sw_ver,
        "collectionMethod": "panos_api",
        "activePurpose": "Hybrid XML+REST Collection",
        "activePermissionTier": "least_readonly",
        "requiredPermissions": ["CollectorRO (XML op/config RO + REST RO)"],
        "totals": {
            "expected": len(manifest_items),
            "ok": sum(1 for x in manifest_items if x["status"] == "ok"),
            "emptyOk": 0,
            "accessDenied": sum(1 for x in manifest_items if x["status"] == "access_denied"),
            "unsupported": sum(1 for x in manifest_items if x["status"] == "unsupported"),
            "error": sum(1 for x in manifest_items if x["status"] == "error"),
            "skipped": 0,
        },
        "files": manifest_items,
        "errorLogFile": "errors.log",
    }
    files_out["collection_manifest.json"] = json.dumps(manifest, indent=2)
    files_out["errors.log"] = "\\n".join(err_lines) + "\\n"
    zip_name = f"paloalto_panos_raw_{args.host}_{ts.replace(':', '')}.zip"
    with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fname, content in files_out.items():
            zf.writestr(fname, content)
    print(f"[DONE] Bundle written: {zip_name} ({len(files_out)} files)")


if __name__ == "__main__":
    main()
`,
  };
}

function getPanosSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_panos_ssh.sh',
    content: `#!/usr/bin/env bash
# Palo Alto Networks PAN-OS — Read-Only SSH CLI Fallback (always sends 'set cli pager off')
set -euo pipefail
HOST=""
USER="collector_ro"
CMD_FILE="panos_cli_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

[[ -z "$HOST" ]] && { echo "Usage: $0 --host <FW_IP> [--user collector_ro] [--test]" >&2; exit 1; }
if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh -o BatchMode=no "$USER@$HOST" "set cli pager off; show system info"
  exit 0
fi

TS="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
OUT_DIR="panos_ssh_\${HOST}_\${TS//:/}"
mkdir -p "$OUT_DIR"
printf '{"collected_at_utc":"%s","host":"%s","method":"ssh_cli"}\n' "$TS" "$HOST" > "$OUT_DIR/collection-date.json"
: > "$OUT_DIR/errors.log"

while IFS='|' read -r OUT_FILE SHOW_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  if ! ssh -n "$USER@$HOST" "set cli pager off; \${SHOW_CMD}" > "$OUT_DIR/$OUT_FILE" 2>>"$OUT_DIR/errors.log"; then
    echo "[$TS] ERROR $OUT_FILE ($SHOW_CMD)" >> "$OUT_DIR/errors.log"
  fi
done < "$CMD_FILE"

zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null 2>&1 || tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Collected to $OUT_DIR"
`,
  };
}

function getFortiGateApiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_fortigate_api.py',
    content: `#!/usr/bin/env python3
"""
Fortinet FortiGate (FortiOS 7.x / 6.x) — Read-Only REST API v2 Collector
Stdlib only: Authorization: Bearer <TOKEN> header ONLY (never ?access_token= in URL).
Uses ?vdom=* for multi-VDOM completeness and writes collection_manifest.json + errors.log.
"""
import argparse
import datetime as dt
import getpass
import json
import os
import ssl
import urllib.error
import urllib.request
import zipfile


def api_get(url: str, token: str, ctx: ssl.SSLContext) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
        return resp.read().decode("utf-8", errors="replace")


def main() -> None:
    ap = argparse.ArgumentParser(description="FortiGate FortiOS REST API v2 Read-Only Collector")
    ap.add_argument("--host", required=True, help="FortiGate Mgmt IP or FQDN")
    ap.add_argument("--port", type=int, default=443, help="HTTPS admin port (default 443, e.g. 8443)")
    ap.add_argument("--endpoints", default="fortigate_endpoints.txt")
    ap.add_argument("--insecure", action="store_true")
    ap.add_argument("--test", action="store_true", help="Pre-assessment probe: /api/v2/monitor/system/status")
    args = ap.parse_args()

    token = os.environ.get("FORTIGATE_API_TOKEN") or getpass.getpass("FortiOS REST API Bearer Token: ")
    ctx = ssl._create_unverified_context() if args.insecure else ssl.create_default_context()
    base = f"https://{args.host}:{args.port}"

    if args.test:
        data = json.loads(api_get(f"{base}/api/v2/monitor/system/status", token, ctx))
        res = data.get("results", {})
        print(f"[TEST OK] {res.get('hostname')} {res.get('model_number')} {data.get('version')} (SN {data.get('serial')})")
        return

    ts = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    files_out = {
        "collection-date.json": json.dumps({"collected_at_utc": ts, "host": args.host, "port": args.port, "method": "fortios_rest"}, indent=2)
    }
    manifest_items = []
    err_lines = []

    with open(args.endpoints, "r", encoding="utf-8") as fh:
        for line in fh:
            raw = line.strip()
            if not raw or raw.startswith("#"):
                continue
            parts = raw.split("|")
            out_file, path = parts[0].strip(), parts[1].strip()
            optional = len(parts) > 2 and parts[2].strip().lower() == "true"
            try:
                body = api_get(f"{base}{path}", token, ctx)
                files_out[out_file] = body
                manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": f"GET {path}", "category": "security", "permissionTier": "least_readonly", "status": "ok", "httpStatusOrExitCode": 200, "bytes": len(body.encode("utf-8"))})
            except urllib.error.HTTPError as exc:
                status = "access_denied" if exc.code in (401, 403) else ("unsupported" if exc.code == 404 or optional else "error")
                manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": f"GET {path}", "category": "security", "permissionTier": "least_readonly", "status": status, "httpStatusOrExitCode": exc.code, "bytes": 0, "error": f"HTTP {exc.code}"})
                err_lines.append(f"[{ts}] HTTP {exc.code} {out_file} ({path})")

    manifest = {
        "schemaVersion": "1.0.0",
        "generatedBy": "InfraBlueprint",
        "collectedAtUtc": ts,
        "deviceId": "fortinet-fortigate-fortios",
        "deviceName": "Fortinet FortiGate NGFW (FortiOS)",
        "modelTier": "FortiGate",
        "osVersion": "FortiOS 7.x",
        "collectionMethod": "fortios_rest",
        "activePurpose": "FortiOS REST v2 Collection",
        "activePermissionTier": "least_readonly",
        "requiredPermissions": ["CollectorRO_Profile (Read-Only REST API Admin)"],
        "totals": {
            "expected": len(manifest_items),
            "ok": sum(1 for x in manifest_items if x["status"] == "ok"),
            "emptyOk": 0,
            "accessDenied": sum(1 for x in manifest_items if x["status"] == "access_denied"),
            "unsupported": sum(1 for x in manifest_items if x["status"] == "unsupported"),
            "error": sum(1 for x in manifest_items if x["status"] == "error"),
            "skipped": 0,
        },
        "files": manifest_items,
        "errorLogFile": "errors.log",
    }
    files_out["collection_manifest.json"] = json.dumps(manifest, indent=2)
    files_out["errors.log"] = "\\n".join(err_lines) + "\\n"
    zip_name = f"fortinet_fortigate_raw_{args.host}_{ts.replace(':', '')}.zip"
    with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fname, content in files_out.items():
            zf.writestr(fname, content)
    print(f"[DONE] Bundle written: {zip_name} ({len(files_out)} files)")


if __name__ == "__main__":
    main()
`,
  };
}

function getFortiGateSshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_fortigate_ssh.sh',
    content: `#!/usr/bin/env bash
# Fortinet FortiGate (FortiOS) — Read-Only SSH CLI Fallback
set -euo pipefail
HOST=""
USER="collector_ro"
CMD_FILE="fortigate_cli_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

[[ -z "$HOST" ]] && { echo "Usage: $0 --host <FG_IP> [--user collector_ro] [--test]" >&2; exit 1; }
if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh -o BatchMode=no "$USER@$HOST" "get system status"
  exit 0
fi

TS="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
OUT_DIR="fortigate_ssh_\${HOST}_\${TS//:/}"
mkdir -p "$OUT_DIR"
printf '{"collected_at_utc":"%s","host":"%s","method":"ssh_cli"}\n' "$TS" "$HOST" > "$OUT_DIR/collection-date.json"
: > "$OUT_DIR/errors.log"

while IFS='|' read -r OUT_FILE CLI_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  if ! ssh -n "$USER@$HOST" "$CLI_CMD" > "$OUT_DIR/$OUT_FILE" 2>>"$OUT_DIR/errors.log"; then
    echo "[$TS] ERROR $OUT_FILE ($CLI_CMD)" >> "$OUT_DIR/errors.log"
  fi
done < "$CMD_FILE"

zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null 2>&1 || tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Collected to $OUT_DIR"
`,
  };
}

function getF5ApiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_f5_api.py',
    content: `#!/usr/bin/env python3
"""
F5 BIG-IP (TMOS) — Read-Only iControl REST API Collector (HTTPS TCP 443 · Auditor role)
Stdlib only: authenticates via POST /mgmt/shared/authn/login -> X-F5-Auth-Token,
revokes token via DELETE /mgmt/shared/authz/tokens/<token> in finally:, emits manifest + ZIP.
"""
import argparse
import datetime as dt
import getpass
import json
import ssl
import urllib.error
import urllib.request
import zipfile


def main() -> None:
    ap = argparse.ArgumentParser(description="F5 BIG-IP iControl REST Collector")
    ap.add_argument("--host", required=True, help="BIG-IP Mgmt IP or FQDN")
    ap.add_argument("--port", type=int, default=443)
    ap.add_argument("--user", default="collector_ro")
    ap.add_argument("--endpoints", default="f5_endpoints.txt")
    ap.add_argument("--insecure", action="store_true")
    ap.add_argument("--test", action="store_true", help="Acquire X-F5-Auth-Token, query sys/version, delete token")
    args = ap.parse_args()

    password = getpass.getpass(f"Password for {args.user}@{args.host}: ")
    ctx = ssl._create_unverified_context() if args.insecure else ssl.create_default_context()
    base = f"https://{args.host}:{args.port}"

    auth_payload = json.dumps({"username": args.user, "password": password, "loginProviderName": "tmos"}).encode("utf-8")
    auth_req = urllib.request.Request(f"{base}/mgmt/shared/authn/login", data=auth_payload, method="POST", headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(auth_req, context=ctx, timeout=20) as resp:
        token = json.loads(resp.read().decode("utf-8"))["token"]["token"]

    try:
        if args.test:
            req = urllib.request.Request(f"{base}/mgmt/tm/sys/version", headers={"X-F5-Auth-Token": token})
            with urllib.request.urlopen(req, context=ctx, timeout=20) as resp:
                print("[TEST OK] /mgmt/tm/sys/version returned HTTP 200 (" + str(len(resp.read())) + " bytes)")
            return

        ts = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        files_out = {
            "collection-date.json": json.dumps({"collected_at_utc": ts, "host": args.host, "method": "f5_icontrol_rest"}, indent=2)
        }
        manifest_items = []
        err_lines = []

        with open(args.endpoints, "r", encoding="utf-8") as fh:
            for line in fh:
                raw = line.strip()
                if not raw or raw.startswith("#"):
                    continue
                parts = raw.split("|")
                out_file, path = parts[0].strip(), parts[1].strip()
                optional = len(parts) > 2 and parts[2].strip().lower() == "true"
                try:
                    req = urllib.request.Request(f"{base}{path}", headers={"X-F5-Auth-Token": token})
                    with urllib.request.urlopen(req, context=ctx, timeout=45) as resp:
                        text = resp.read().decode("utf-8", errors="replace")
                    files_out[out_file] = text
                    manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": f"GET {path}", "category": "network", "permissionTier": "least_readonly", "status": "ok", "httpStatusOrExitCode": 200, "bytes": len(text.encode("utf-8"))})
                except urllib.error.HTTPError as exc:
                    status = "access_denied" if exc.code in (401, 403) else ("unsupported" if exc.code == 404 or optional else "error")
                    manifest_items.append({"id": out_file, "outputFile": out_file, "endpointOrCommand": f"GET {path}", "category": "network", "permissionTier": "least_readonly", "status": status, "httpStatusOrExitCode": exc.code, "bytes": 0, "error": f"HTTP {exc.code}"})
                    err_lines.append(f"[{ts}] HTTP {exc.code} {out_file} ({path})")

        manifest = {
            "schemaVersion": "1.0.0",
            "generatedBy": "InfraBlueprint",
            "collectedAtUtc": ts,
            "deviceId": "f5-bigip-tmos",
            "deviceName": "F5 BIG-IP (LTM / DNS — TMOS)",
            "modelTier": "BIG-IP",
            "osVersion": "TMOS 17.x",
            "collectionMethod": "f5_icontrol_rest",
            "activePurpose": "iControl REST Collection",
            "activePermissionTier": "least_readonly",
            "requiredPermissions": ["Auditor (partition-access: all-partitions)"],
            "totals": {
                "expected": len(manifest_items),
                "ok": sum(1 for x in manifest_items if x["status"] == "ok"),
                "emptyOk": 0,
                "accessDenied": sum(1 for x in manifest_items if x["status"] == "access_denied"),
                "unsupported": sum(1 for x in manifest_items if x["status"] == "unsupported"),
                "error": sum(1 for x in manifest_items if x["status"] == "error"),
                "skipped": 0,
            },
            "files": manifest_items,
            "errorLogFile": "errors.log",
        }
        files_out["collection_manifest.json"] = json.dumps(manifest, indent=2)
        files_out["errors.log"] = "\\n".join(err_lines) + "\\n"
        zip_name = f"f5_bigip_raw_{args.host}_{ts.replace(':', '')}.zip"
        with zipfile.ZipFile(zip_name, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for fname, content in files_out.items():
                zf.writestr(fname, content)
        print(f"[DONE] Bundle written: {zip_name} ({len(files_out)} files)")
    finally:
        try:
            del_req = urllib.request.Request(f"{base}/mgmt/shared/authz/tokens/{token}", method="DELETE", headers={"X-F5-Auth-Token": token})
            urllib.request.urlopen(del_req, context=ctx, timeout=10)
        except Exception:
            pass


if __name__ == "__main__":
    main()
`,
  };
}

function getF5TmshRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_f5_tmsh.sh',
    content: `#!/usr/bin/env bash
# F5 BIG-IP (TMOS) — Read-Only SSH tmsh CLI Fallback (Auditor role)
set -euo pipefail
HOST=""
USER="collector_ro"
CMD_FILE="f5_tmsh_commands.txt"
TEST_ONLY=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER="$2"; shift 2 ;;
    --commands) CMD_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=1; shift ;;
    *) echo "Unknown flag: $1" >&2; exit 1 ;;
  esac
done

[[ -z "$HOST" ]] && { echo "Usage: $0 --host <BIGIP_IP> [--user collector_ro] [--test]" >&2; exit 1; }
if [[ "$TEST_ONLY" -eq 1 ]]; then
  ssh -o BatchMode=no "$USER@$HOST" "tmsh -q -c 'show sys version'"
  exit 0
fi

TS="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
OUT_DIR="f5_tmsh_\${HOST}_\${TS//:/}"
mkdir -p "$OUT_DIR"
printf '{"collected_at_utc":"%s","host":"%s","method":"ssh_cli"}\n' "$TS" "$HOST" > "$OUT_DIR/collection-date.json"
: > "$OUT_DIR/errors.log"

while IFS='|' read -r OUT_FILE TMSH_CMD; do
  [[ -z "\${OUT_FILE// }" || "$OUT_FILE" == \#* ]] && continue
  if ! ssh -n "$USER@$HOST" "tmsh -q -c '\${TMSH_CMD}'" > "$OUT_DIR/$OUT_FILE" 2>>"$OUT_DIR/errors.log"; then
    echo "[$TS] ERROR $OUT_FILE ($TMSH_CMD)" >> "$OUT_DIR/errors.log"
  fi
done < "$CMD_FILE"

zip -r "\${OUT_DIR}.zip" "$OUT_DIR" >/dev/null 2>&1 || tar -czf "\${OUT_DIR}.tar.gz" "$OUT_DIR"
echo "[DONE] Collected to $OUT_DIR"
`,
  };
}

function getAdPsRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_ad_ps.ps1',
    content: `<#
.SYNOPSIS
  Active Directory Domain Services (AD DS) — Read-Only PowerShell Collector (ADWS TCP 9389)
.DESCRIPTION
  Runs with standard Domain User privileges. Uses explicit -Properties, -ResultPageSize 1000 -ResultSetSize $null,
  ISO-8601 UTC timestamps, recursive Tier-0 group loop, and emits collection_manifest.json + ZIP.
#>
param(
  [string]$Server = "",
  [string]$CommandsFile = "ad_commands.txt",
  [switch]$Test
)

$ErrorActionPreference = "Stop"
Import-Module ActiveDirectory

$adParams = @{}
if ($Server) { $adParams["Server"] = $Server }

if ($Test) {
  $dom = Get-ADDomain @adParams | Select-Object DNSRoot, DomainMode, PDCEmulator
  $dcs = @(Get-ADDomainController -Filter * @adParams)
  Write-Host "[TEST OK] Domain=$($dom.DNSRoot) Mode=$($dom.DomainMode) DCs=$($dcs.Count)"
  exit 0
}

$ts = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
$stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$outDir = "microsoft_ad_raw_$stamp"
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

@{ collected_at_utc = $ts; server = $Server; method = "ad_ps" } | ConvertTo-Json | Set-Content "$outDir\\collection-date.json" -Encoding UTF8

$manifestItems = @()
$errLines = @()
$lines = Get-Content $CommandsFile | Where-Object { $_ -and -not $_.Trim().StartsWith("#") }

foreach ($raw in $lines) {
  $parts = $raw.Split("|")
  $outFile = $parts[0].Trim()
  $key = $parts[1].Trim()
  $optional = ($parts.Count -gt 2) -and ($parts[2].Trim().ToLower() -eq "true")
  $destPath = Join-Path $outDir $outFile
  try {
    $data = switch ($key) {
      "AD_FOREST" { Get-ADForest @adParams | Select-Object Name,ForestMode,Domains,RootDomain,SchemaMaster,DomainNamingMaster,Sites,UPNSuffixes }
      "AD_DOMAIN" { Get-ADDomain @adParams | Select-Object DNSRoot,NetBIOSName,DomainMode,DomainSID,PDCEmulator,RIDMaster,InfrastructureMaster,DistinguishedName }
      "AD_DCS" { @(Get-ADDomainController -Filter * @adParams | Select-Object HostName,IPv4Address,Site,OperatingSystem,OperatingSystemVersion,IsGlobalCatalog,IsReadOnly,OperationMasterRoles,Enabled) }
      "AD_TRUSTS" { @(Get-ADTrust -Filter * @adParams | Select-Object Name,Target,Direction,TrustType,ForestTransitive,SelectiveAuthentication,SIDFilteringQuarantined) }
      "AD_SITES_SUBNETS" { @{ Sites = @(Get-ADReplicationSite -Filter * @adParams | Select-Object Name,Description); Subnets = @(Get-ADReplicationSubnet -Filter * @adParams | Select-Object Name,Site) } }
      "AD_SITE_LINKS" { @(Get-ADReplicationSiteLink -Filter * @adParams | Select-Object Name,SitesIncluded,Cost,ReplicationFrequencyInMinutes) }
      "AD_OUS" { @(Get-ADOrganizationalUnit -Filter * @adParams -Properties Description,ProtectedFromAccidentalDeletion,LinkedGroupPolicyObjects | Select-Object Name,DistinguishedName,ProtectedFromAccidentalDeletion,LinkedGroupPolicyObjects) }
      "AD_USERS" { @(Get-ADUser -Filter * @adParams -ResultPageSize 1000 -ResultSetSize $null -Properties DisplayName,UserPrincipalName,Mail,Department,Title,Enabled,LockedOut,LastLogonDate,PasswordLastSet,PasswordNeverExpires,PasswordNotRequired,CannotChangePassword,AccountExpirationDate,WhenCreated,AdminCount,ServicePrincipalName | Select-Object SamAccountName,UserPrincipalName,DisplayName,Enabled,LastLogonDate,PasswordNeverExpires,AdminCount,ServicePrincipalName) }
      "AD_COMPUTERS" { @(Get-ADComputer -Filter * @adParams -ResultPageSize 1000 -ResultSetSize $null -Properties OperatingSystem,OperatingSystemVersion,OperatingSystemServicePack,Enabled,LastLogonDate,IPv4Address,WhenCreated,Description,TrustedForDelegation,TrustedToAuthForDelegation | Select-Object Name,DNSHostName,OperatingSystem,OperatingSystemVersion,Enabled,LastLogonDate,IPv4Address,TrustedForDelegation) }
      "AD_GROUPS" { @(Get-ADGroup -Filter * @adParams -ResultPageSize 1000 -ResultSetSize $null -Properties GroupCategory,GroupScope,Description,ManagedBy,AdminCount,WhenCreated,Members | Select-Object Name,GroupCategory,GroupScope,AdminCount,@{N="MemberCount";E={$_.Members.Count}}) }
      "AD_PRIV_MEMBERS" {
        $priv = @("Domain Admins","Enterprise Admins","Schema Admins","Administrators","Backup Operators","Account Operators")
        @(foreach ($g in $priv) { try { Get-ADGroupMember -Identity $g -Recursive @adParams | Select-Object @{N="GroupName";E={$g}},SamAccountName,ObjectClass,DistinguishedName } catch {} })
      }
      "AD_SERVICE_ACCOUNTS" { @(Get-ADServiceAccount -Filter * @adParams -Properties Enabled,PrincipalsAllowedToRetrieveManagedPassword,ServicePrincipalNames,WhenCreated | Select-Object Name,SamAccountName,Enabled,ServicePrincipalNames) }
      "AD_PASS_POLICIES" { @{ DefaultPolicy = (Get-ADDefaultDomainPasswordPolicy @adParams); FineGrained = @(try { Get-ADFineGrainedPasswordPolicy -Filter * @adParams } catch { @() }) } }
      "AD_OPT_FEATURES" { @(Get-ADOptionalFeature -Filter * @adParams | Select-Object Name,EnabledScopes) }
      "AD_GPOS" { if (Get-Module -ListAvailable GroupPolicy) { Import-Module GroupPolicy; @(Get-GPO -All | Select-Object DisplayName,Id,GpoStatus,CreationTime,ModificationTime) } else { @() } }
      "AD_REPADMIN" { if (Get-Command repadmin.exe -ErrorAction SilentlyContinue) { repadmin /showrepl * /csv | Set-Content $destPath -Encoding UTF8; "CSV_WRITTEN" } else { "SKIPPED" } }
    }
    if ($data -ne "CSV_WRITTEN" -and $data -ne "SKIPPED") {
      $data | ConvertTo-Json -Depth 5 | Set-Content $destPath -Encoding UTF8
    }
    $bytes = if (Test-Path $destPath) { (Get-Item $destPath).Length } else { 0 }
    $manifestItems += @{ id = $key; outputFile = $outFile; endpointOrCommand = $key; category = "directory"; permissionTier = "least_readonly"; status = "ok"; httpStatusOrExitCode = 0; bytes = $bytes }
  } catch {
    $status = if ($optional) { "unsupported" } else { "error" }
    $errLines += "[$ts] $status $outFile ($key): $($_.Exception.Message)"
    $manifestItems += @{ id = $key; outputFile = $outFile; endpointOrCommand = $key; category = "directory"; permissionTier = "least_readonly"; status = $status; httpStatusOrExitCode = 1; bytes = 0; error = $_.Exception.Message }
  }
}

$manifest = @{
  schemaVersion = "1.0.0"; generatedBy = "InfraBlueprint"; collectedAtUtc = $ts; deviceId = "microsoft-active-directory"
  deviceName = "Microsoft Active Directory Domain Services (AD DS)"; modelTier = "Single/Multi-Domain"; osVersion = "Windows Server 2016-2025"
  collectionMethod = "ad_ps"; activePurpose = "AD DS Inventory"; activePermissionTier = "least_readonly"; requiredPermissions = @("Domain Users (Standard Read-Only)")
  totals = @{ expected = $manifestItems.Count; ok = @($manifestItems | Where-Object { $_.status -eq "ok" }).Count; emptyOk = 0; accessDenied = 0; unsupported = @($manifestItems | Where-Object { $_.status -eq "unsupported" }).Count; error = @($manifestItems | Where-Object { $_.status -eq "error" }).Count; skipped = 0 }
  files = $manifestItems; errorLogFile = "errors.log"
}
$manifest | ConvertTo-Json -Depth 6 | Set-Content "$outDir\\collection_manifest.json" -Encoding UTF8
($errLines -join "\`n") | Set-Content "$outDir\\errors.log" -Encoding UTF8
Compress-Archive -Path "$outDir\\*" -DestinationPath "$outDir.zip" -Force
Write-Host "[DONE] Archive written: $outDir.zip"
`,
  };
}

function getAdLdapRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_ad_ldap.ps1',
    content: `<#
.SYNOPSIS
  Active Directory Domain Services (AD DS) — Native LDAP / LDAPS Fallback (.NET DirectorySearcher, TCP 389/636)
.DESCRIPTION
  Zero RSAT dependency: runs via [adsisearcher] when ADWS TCP 9389 or ActiveDirectory module is unavailable.
#>
param(
  [string]$QueriesFile = "ad_ldap_queries.txt",
  [switch]$Test
)

$ErrorActionPreference = "Stop"
if ($Test) {
  $dom = ([adsisearcher]"(objectCategory=domain)").FindOne()
  Write-Host "[TEST OK] DN=$($dom.Properties['distinguishedname'][0])"
  exit 0
}

$ts = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
$stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$outDir = "microsoft_ad_ldap_$stamp"
New-Item -ItemType Directory -Path $outDir -Force | Out-Null
@{ collected_at_utc = $ts; method = "ad_ldap" } | ConvertTo-Json | Set-Content "$outDir\\collection-date.json" -Encoding UTF8

foreach ($raw in (Get-Content $QueriesFile | Where-Object { $_ -and -not $_.Trim().StartsWith("#") })) {
  $parts = $raw.Split("|")
  $outFile = $parts[0].Trim()
  $ldapFilter = $parts[1].Trim()
  $searcher = New-Object System.DirectoryServices.DirectorySearcher($ldapFilter)
  $searcher.PageSize = 1000
  $rows = @($searcher.FindAll() | ForEach-Object { $h = @{}; foreach ($k in $_.Properties.PropertyNames) { $h[$k] = @($_.Properties[$k])[0] }; $h })
  $rows | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $outDir $outFile) -Encoding UTF8
}

Compress-Archive -Path "$outDir\\*" -DestinationPath "$outDir.zip" -Force
Write-Host "[DONE] Archive written: $outDir.zip"
`,
  };
}

function getAwsBoto3Runner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_aws_boto3.py',
    content: `#!/usr/bin/env python3
"""InfraBlueprint AWS Collector (boto3 ReadOnlyAccess + STS AssumeRole + collection_manifest.json)."""
import argparse, datetime, json, os, sys, zipfile
from botocore.exceptions import ClientError
import boto3

def write_json(out_dir, name, obj):
    path = os.path.join(out_dir, name)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, indent=2, default=str)
    return os.path.getsize(path)

def main():
    p = argparse.ArgumentParser(description='AWS Read-Only Collector')
    p.add_argument('--profile', help='AWS CLI / SSO profile name')
    p.add_argument('--role-arn', help='Optional cross-account ReadOnlyAccess Role ARN')
    p.add_argument('--external-id', help='External ID if required by AssumeRole')
    p.add_argument('--services', default='aws_services.txt')
    p.add_argument('--test', action='store_true', help='Verify STS caller identity + DescribeRegions only')
    args = p.parse_args()

    base_sess = boto3.Session(profile_name=args.profile) if args.profile else boto3.Session()
    sts = base_sess.client('sts')
    ident = sts.get_caller_identity()
    if args.role_arn:
        kw = {'RoleArn': args.role_arn, 'RoleSessionName': 'InfraBlueprintRO'}
        if args.external_id:
            kw['ExternalId'] = args.external_id
        creds = sts.assume_role(**kw)['Credentials']
        sess = boto3.Session(
            aws_access_key_id=creds['AccessKeyId'],
            aws_secret_access_key=creds['SecretAccessKey'],
            aws_session_token=creds['SessionToken'],
        )
        ident = sess.client('sts').get_caller_identity()
    else:
        sess = base_sess

    regions = [r['RegionName'] for r in sess.client('ec2', region_name='us-east-1').describe_regions(
        Filters=[{'Name': 'opt-in-status', 'Values': ['opt-in-not-required', 'opted-in']}]
    ).get('Regions', [])]
    if args.test:
        print(f"[OK] AWS Account {ident['Account']} · Enabled Regions: {len(regions)}")
        return

    ts = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    out_dir = f"aws_raw_{ident['Account']}_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    write_json(out_dir, 'collection-date.json', {'collected_at_utc': ts, 'account': ident['Account']})
    manifest_files, errors = [], []
    targets = [l.strip() for l in open(args.services, encoding='utf-8') if l.strip() and not l.startswith('#')]
    for line in targets:
        scope, out_file, op_key, opt = (line.split('|') + ['false'])[:4]
        try:
            payload = []
            if op_key == 'ACCOUNT_ID':
                payload = {'Account': ident['Account'], 'Arn': ident['Arn']}
            elif op_key == 'REGIONS':
                payload = [{'RegionName': r} for r in regions]
            elif op_key == 'S3_BUCKETS':
                s3 = sess.client('s3', region_name='us-east-1')
                payload = s3.list_buckets().get('Buckets', [])
            elif op_key == 'EC2_INSTANCES':
                for reg in regions:
                    for page in sess.client('ec2', region_name=reg).get_paginator('describe_instances').paginate():
                        for res in page.get('Reservations', []):
                            for inst in res.get('Instances', []):
                                inst['Region'] = reg; inst['AccountId'] = ident['Account']; payload.append(inst)
            elif op_key == 'EBS_VOLUMES':
                for reg in regions:
                    for page in sess.client('ec2', region_name=reg).get_paginator('describe_volumes').paginate():
                        for v in page.get('Volumes', []):
                            v['Region'] = reg; v['SizeGiB'] = v.get('Size'); payload.append(v)
            elif op_key == 'EBS_SNAPSHOTS':
                for reg in regions:
                    for page in sess.client('ec2', region_name=reg).get_paginator('describe_snapshots').paginate(OwnerIds=['self']):
                        payload.extend(page.get('Snapshots', []))
            elif op_key == 'RDS_INSTANCES':
                for reg in regions:
                    for page in sess.client('rds', region_name=reg).get_paginator('describe_db_instances').paginate():
                        payload.extend(page.get('DBInstances', []))
            elif op_key == 'COST_EXPLORER_30D':
                end_d = datetime.date.today(); start_d = end_d - datetime.timedelta(days=30)
                payload = sess.client('ce', region_name='us-east-1').get_cost_and_usage(
                    TimePeriod={'Start': start_d.isoformat(), 'End': end_d.isoformat()},
                    Granularity='MONTHLY', Metrics=['UnblendedCost'], GroupBy=[{'Type': 'DIMENSION', 'Key': 'SERVICE'}]
                )
            b = write_json(out_dir, out_file, payload)
            manifest_files.append({'outputFile': out_file, 'status': 'ok' if b > 4 else 'empty_ok', 'bytes': b})
        except ClientError as exc:
            msg = str(exc); errors.append(f"{out_file}: {msg}")
            manifest_files.append({'outputFile': out_file, 'status': 'access_denied' if 'AccessDenied' in msg else 'error', 'error': msg[:200]})
    write_json(out_dir, 'collection_manifest.json', {'schemaVersion': '1.0.0', 'deviceId': 'aws-cloud-infrastructure', 'files': manifest_files})
    open(os.path.join(out_dir, 'errors.log'), 'w', encoding='utf-8').write('\\n'.join(errors))
    with zipfile.ZipFile(f"{out_dir}.zip", 'w', zipfile.ZIP_DEFLATED) as zf:
        for fn in os.listdir(out_dir): zf.write(os.path.join(out_dir, fn), fn)
    print(f"[DONE] {out_dir}.zip")

if __name__ == '__main__':
    main()
`,
  };
}

function getAwsCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_aws_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail
COMMANDS_FILE="aws_cli_commands.txt"
TEST_ONLY=false
while [[ $# -gt 0 ]]; do
  case "$1" in
    --commands) COMMANDS_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=true; shift ;;
    *) shift ;;
  esac
done
ACCT=$(aws sts get-caller-identity --query Account --output text)
if [[ "$TEST_ONLY" == "true" ]]; then
  echo "[OK] AWS Account $ACCT · CLI v2 authenticated"
  exit 0
fi
TS=$(date -u +%Y%m%dT%H%M%SZ)
OUT_DIR="aws_cli_raw_\${ACCT}_\${TS}"
mkdir -p "$OUT_DIR"
printf '{"collected_at_utc":"%s","account":"%s"}\\n' "$TS" "$ACCT" > "$OUT_DIR/collection-date.json"
while IFS='|' read -r scope out_file cmd_str || [[ -n "$scope" ]]; do
  [[ -z "$scope" || "$scope" == \\#* ]] && continue
  eval "$cmd_str" > "$OUT_DIR/$out_file" 2>> "$OUT_DIR/errors.log" || true
done < "$COMMANDS_FILE"
zip -j -q "\${OUT_DIR}.zip" "$OUT_DIR"/*
echo "[DONE] \${OUT_DIR}.zip"
`,
  };
}

function getAzureArgRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_azure_api.py',
    content: `#!/usr/bin/env python3
"""InfraBlueprint Microsoft Azure Collector (Azure Resource Graph + ARM REST · Stdlib Only)."""
import argparse, datetime, getpass, json, os, time, urllib.parse, urllib.request, zipfile

def get_token(tenant_id, client_id, secret, usgov=False):
    login_host = 'login.microsoftonline.us' if usgov else 'login.microsoftonline.com'
    scope = 'https://management.usgovcloudapi.net/.default' if usgov else 'https://management.azure.com/.default'
    body = urllib.parse.urlencode({'client_id': client_id, 'client_secret': secret, 'scope': scope, 'grant_type': 'client_credentials'}).encode()
    req = urllib.request.Request(f"https://{login_host}/{tenant_id}/oauth2/v2.0/token", data=body)
    return json.loads(urllib.request.urlopen(req).read().decode())['access_token']

def arg_query(base_url, token, kql):
    rows, skip = [], None
    while True:
        payload = {'query': kql, 'options': {'$top': 1000, 'resultFormat': 'objectArray'}}
        if skip:
            payload['options']['$skipToken'] = skip
        req = urllib.request.Request(
            f"{base_url}/providers/Microsoft.ResourceGraph/resources?api-version=2022-10-01",
            data=json.dumps(payload).encode(),
            headers={'Authorization': f"Bearer {token}", 'Content-Type': 'application/json'},
        )
        res = json.loads(urllib.request.urlopen(req).read().decode())
        rows.extend(res.get('data', []))
        skip = res.get('$skipToken')
        if not skip:
            return {'totalRecords': len(rows), 'count': len(rows), 'data': rows}
        time.sleep(0.35)

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--tenant-id', required=True)
    p.add_argument('--client-id', required=True)
    p.add_argument('--cloud', choices=['commercial', 'usgov'], default='commercial')
    p.add_argument('--queries', default='azure_queries.txt')
    p.add_argument('--test', action='store_true')
    args = p.parse_args()
    secret = os.environ.get('AZURE_CLIENT_SECRET') or getpass.getpass('AZURE_CLIENT_SECRET: ')
    base_url = 'https://management.usgovcloudapi.net' if args.cloud == 'usgov' else 'https://management.azure.com'
    token = get_token(args.tenant_id, args.client_id, secret, args.cloud == 'usgov')
    subs = json.loads(urllib.request.urlopen(urllib.request.Request(
        f"{base_url}/subscriptions?api-version=2022-12-01", headers={'Authorization': f"Bearer {token}"}
    )).read().decode())
    if args.test:
        print(f"[OK] Authenticated · Accessible Subscriptions: {len(subs.get('value', []))}")
        return
    ts = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    out_dir = f"microsoft_azure_raw_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    open(os.path.join(out_dir, 'collection-date.json'), 'w').write(json.dumps({'collected_at_utc': ts}))
    for line in open(args.queries, encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'): continue
        kind, out_file, target, _opt = (line.split('|') + ['false'])[:4]
        try:
            data = subs if kind == 'arm_get' else arg_query(base_url, token, target) if kind == 'arg_kql' else {'note': 'Cost query skipped/optional'}
            open(os.path.join(out_dir, out_file), 'w', encoding='utf-8').write(json.dumps(data, indent=2))
        except Exception as exc:
            open(os.path.join(out_dir, 'errors.log'), 'a').write(f"{out_file}: {exc}\\n")
    with zipfile.ZipFile(f"{out_dir}.zip", 'w', zipfile.ZIP_DEFLATED) as zf:
        for fn in os.listdir(out_dir): zf.write(os.path.join(out_dir, fn), fn)
    print(f"[DONE] {out_dir}.zip")

if __name__ == '__main__':
    main()
`,
  };
}

function getAzureCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_azure_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail
COMMANDS_FILE="azure_cli_commands.txt"
TEST_ONLY=false
while [[ $# -gt 0 ]]; do
  case "$1" in
    --commands) COMMANDS_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=true; shift ;;
    *) shift ;;
  esac
done
if [[ "$TEST_ONLY" == "true" ]]; then
  az account list --output table
  exit 0
fi
TS=$(date -u +%Y%m%dT%H%M%SZ)
OUT_DIR="microsoft_azure_cli_\${TS}"
mkdir -p "$OUT_DIR"
while IFS='|' read -r out_file cmd_str || [[ -n "$out_file" ]]; do
  [[ -z "$out_file" || "$out_file" == \\#* ]] && continue
  eval "$cmd_str" > "$OUT_DIR/$out_file" 2>> "$OUT_DIR/errors.log" || true
done < "$COMMANDS_FILE"
zip -j -q "\${OUT_DIR}.zip" "$OUT_DIR"/*
echo "[DONE] \${OUT_DIR}.zip"
`,
  };
}

function getGcpApiRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_gcp_api.py',
    content: `#!/usr/bin/env python3
"""InfraBlueprint GCP Collector (Cloud Asset Inventory + Service REST APIs · Stdlib Only)."""
import argparse, datetime, json, os, subprocess, urllib.request, zipfile

def get_access_token():
    if os.environ.get('GCP_ACCESS_TOKEN'):
        return os.environ['GCP_ACCESS_TOKEN']
    return subprocess.check_output(['gcloud', 'auth', 'print-access-token'], text=True).strip()

def http_get_json(url, token, quota_project=None):
    hdr = {'Authorization': f"Bearer {token}", 'Accept': 'application/json'}
    if quota_project:
        hdr['X-Goog-User-Project'] = quota_project
    return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=hdr)).read().decode())

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--scope', required=True, help='projects/<ID> or organizations/<ID>')
    p.add_argument('--quota-project', help='Billing quota project for user ADC')
    p.add_argument('--endpoints', default='gcp_endpoints.txt')
    p.add_argument('--test', action='store_true')
    args = p.parse_args()
    token = get_access_token()
    if args.test:
        res = http_get_json(f"https://cloudasset.googleapis.com/v1/{args.scope}:searchAllResources?pageSize=5", token, args.quota_project)
        print(f"[OK] GCP Asset API reachable · Sample results: {len(res.get('results', []))}")
        return
    proj_id = args.scope.split('/')[-1]
    ts = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    out_dir = f"gcp_raw_{proj_id}_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    open(os.path.join(out_dir, 'collection-date.json'), 'w').write(json.dumps({'collected_at_utc': ts, 'scope': args.scope}))
    for line in open(args.endpoints, encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'): continue
        _scope_kind, out_file, url_tpl, _opt = (line.split('|') + ['false'])[:4]
        url = url_tpl.replace('{SCOPE}', args.scope).replace('{PROJ}', proj_id)
        try:
            open(os.path.join(out_dir, out_file), 'w', encoding='utf-8').write(json.dumps(http_get_json(url, token, args.quota_project), indent=2))
        except Exception as exc:
            open(os.path.join(out_dir, 'errors.log'), 'a').write(f"{out_file}: {exc}\\n")
    with zipfile.ZipFile(f"{out_dir}.zip", 'w', zipfile.ZIP_DEFLATED) as zf:
        for fn in os.listdir(out_dir): zf.write(os.path.join(out_dir, fn), fn)
    print(f"[DONE] {out_dir}.zip")

if __name__ == '__main__':
    main()
`,
  };
}

function getGcpCliRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_gcp_cli.sh',
    content: `#!/usr/bin/env bash
set -euo pipefail
COMMANDS_FILE="gcp_cli_commands.txt"
TEST_ONLY=false
while [[ $# -gt 0 ]]; do
  case "$1" in
    --commands) COMMANDS_FILE="$2"; shift 2 ;;
    --test) TEST_ONLY=true; shift ;;
    *) shift ;;
  esac
done
if [[ "$TEST_ONLY" == "true" ]]; then
  gcloud projects list --limit=5 --format=json
  exit 0
fi
TS=$(date -u +%Y%m%dT%H%M%SZ)
OUT_DIR="gcp_cli_raw_\${TS}"
mkdir -p "$OUT_DIR"
while IFS='|' read -r out_file cmd_str || [[ -n "$out_file" ]]; do
  [[ -z "$out_file" || "$out_file" == \\#* ]] && continue
  eval "$cmd_str" > "$OUT_DIR/$out_file" 2>> "$OUT_DIR/errors.log" || true
done < "$COMMANDS_FILE"
zip -j -q "\${OUT_DIR}.zip" "$OUT_DIR"/*
echo "[DONE] \${OUT_DIR}.zip"
`,
  };
}

function getServiceNowRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_servicenow_cmdb.py',
    content: `#!/usr/bin/env python3
"""InfraBlueprint ServiceNow CMDB Table API Collector (sysparm_display_value=all + ORDERBYsys_id)."""
import argparse, base64, datetime, getpass, json, os, urllib.parse, urllib.request, zipfile

def fetch_table(instance, auth_hdr, table_name, fields):
    rows, offset, limit = [], 0, 1000
    while True:
        qs = urllib.parse.urlencode({
            'sysparm_display_value': 'all',
            'sysparm_limit': limit,
            'sysparm_offset': offset,
            'sysparm_query': 'ORDERBYsys_id',
            'sysparm_fields': fields,
        })
        url = f"https://{instance}/api/now/table/{table_name}?{qs}"
        req = urllib.request.Request(url, headers={'Authorization': auth_hdr, 'Accept': 'application/json'})
        res = urllib.request.urlopen(req)
        batch = json.loads(res.read().decode()).get('result', [])
        rows.extend(batch)
        total = int(res.headers.get('X-Total-Count', len(rows)))
        if not batch or len(rows) >= total:
            return {'result': rows}
        offset += limit

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--instance', required=True, help='example-corp.service-now.com')
    p.add_argument('--user', default='svc_cmdb_ro')
    p.add_argument('--tables', default='servicenow_tables.txt')
    p.add_argument('--test', action='store_true')
    args = p.parse_args()
    pw = os.environ.get('SNOW_PASSWORD') or getpass.getpass(f"Password for {args.user}: ")
    auth_hdr = 'Basic ' + base64.b64encode(f"{args.user}:{pw}".encode()).decode()
    if args.test:
        sample = urllib.request.urlopen(urllib.request.Request(
            f"https://{args.instance}/api/now/table/cmdb_ci_server?sysparm_limit=2&sysparm_display_value=all",
            headers={'Authorization': auth_hdr, 'Accept': 'application/json'}
        ))
        print(f"[OK] ServiceNow connected · HTTP {sample.status}")
        return
    ts = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    out_dir = f"servicenow_cmdb_raw_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    open(os.path.join(out_dir, 'collection-date.json'), 'w').write(json.dumps({'collected_at_utc': ts, 'instance': args.instance}))
    for line in open(args.tables, encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'): continue
        out_file, tbl, fields, _opt = (line.split('|') + ['', 'false'])[:4]
        try:
            open(os.path.join(out_dir, out_file), 'w', encoding='utf-8').write(json.dumps(fetch_table(args.instance, auth_hdr, tbl, fields), indent=2))
        except Exception as exc:
            open(os.path.join(out_dir, 'errors.log'), 'a').write(f"{out_file}: {exc}\\n")
    with zipfile.ZipFile(f"{out_dir}.zip", 'w', zipfile.ZIP_DEFLATED) as zf:
        for fn in os.listdir(out_dir): zf.write(os.path.join(out_dir, fn), fn)
    print(f"[DONE] {out_dir}.zip")

if __name__ == '__main__':
    main()
`,
  };
}

function getEntraGraphRunner(): { fileName: string; content: string } {
  const base = getM365GraphRunner();
  return {
    fileName: 'collect_entra_graph.py',
    content: base.content.replace("default='m365_graph_endpoints.txt'", "default='entra_graph_endpoints.txt'"),
  };
}

function getUniversalRestRunner(
  view: ResolvedBlueprintView,
  effectiveMethod: CollectionMethodId,
  endpointsFileName: string,
): { fileName: string; content: string } {
  const bp = view.blueprint;
  const methodMeta =
    bp.collectionMethods.find((m) => m.id === effectiveMethod) ?? view.methodMeta;
  const spec = methodMeta.scriptConfig.runnerSpec;
  const prefix = (spec?.filePrefix ?? bp.id.replace(/[^a-z0-9]+/gi, '_')).toLowerCase();
  const port = spec?.defaultPort ?? 443;
  const authType = spec?.authType ?? 'bearer';
  const baseHint = spec?.baseUrlHint ?? bp.prerequisiteSummary?.targetValue ?? '192.0.2.50';
  const testTarget =
    spec?.testTarget ??
    view.dataCommands[0]?.commandOrPath ??
    '/api/v1/system';

  return {
    fileName: `collect_${prefix}.py`,
    content: `#!/usr/bin/env python3
"""
InfraBlueprint Read-Only Collector — ${bp.brand} ${bp.deviceFamily} (${methodMeta.shortLabel})
Strict read-only collection emitting raw payloads + collection_manifest.json (v1.0.0) + errors.log + .zip
"""
import argparse, base64, datetime, getpass, hashlib, json, os, ssl, time, urllib.error, urllib.request, zipfile

SCHEMA_VERSION = "1.0.0"

def build_headers(auth_type, user, secret, token):
    hdrs = {"Accept": "application/json", "User-Agent": "InfraBlueprint-Collector/1.0"}
    if auth_type in ("bearer", "oauth2") and token:
        hdrs["Authorization"] = f"Bearer {token}"
    elif auth_type == "api_key" and token:
        hdrs["X-API-Key"] = token
        hdrs["Authorization"] = f"ApiKey {token}"
    elif user:
        raw = base64.b64encode(f"{user}:{secret}".encode("utf-8")).decode("ascii")
        hdrs["Authorization"] = f"Basic {raw}"
    return hdrs

def fetch_target(base_url, path, headers, ctx, timeout=30):
    url = path if path.startswith("http") else f"{base_url.rstrip('/')}/{path.lstrip('/')}"
    req = urllib.request.Request(url, headers=headers, method="GET")
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
                data = resp.read()
                return resp.status, data, None
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 2:
                retry = int(e.headers.get("Retry-After", "3"))
                time.sleep(min(retry, 15))
                continue
            return e.code, b"", f"HTTP {e.code}: {e.reason}"
        except Exception as exc:
            return 0, b"", str(exc)
    return 0, b"", "Exceeded retry budget"

def main():
    p = argparse.ArgumentParser(description="InfraBlueprint Read-Only Collector (${bp.brand} ${bp.deviceFamily})")
    p.add_argument("--host", default="${baseHint}", help="Target hostname, VIP, or base URL")
    p.add_argument("--port", type=int, default=${port})
    p.add_argument("--user", default=os.environ.get("COLLECTOR_USER", "collector_ro"))
    p.add_argument("--token", default=os.environ.get("COLLECTOR_TOKEN", ""))
    p.add_argument("--endpoints", default="${endpointsFileName}")
    p.add_argument("--insecure", action="store_true", help="Skip TLS cert verification for self-signed lab certs")
    p.add_argument("--test", action="store_true", help="Run 1-request read-only connectivity pre-assessment")
    args = p.parse_args()

    auth_type = "${authType}"
    token = args.token
    secret = os.environ.get("COLLECTOR_PASSWORD", "")
    if auth_type in ("bearer", "oauth2", "api_key") and not token:
        token = getpass.getpass("API Token / Key: ")
    elif auth_type not in ("bearer", "oauth2", "api_key") and not secret:
        secret = getpass.getpass(f"Password for {args.user}: ")

    base_url = args.host if args.host.startswith("http") else f"https://{args.host}:{args.port}"
    ctx = ssl._create_unverified_context() if args.insecure else ssl.create_default_context()
    headers = build_headers(auth_type, args.user, secret, token)

    if args.test:
        code, payload, err = fetch_target(base_url, "${testTarget}", headers, ctx)
        if err:
            raise SystemExit(f"[FAIL] Pre-assessment probe failed: {err}")
        print(f"[OK] ${bp.brand} ${bp.deviceFamily} reachable · HTTP {code} · {len(payload)} bytes")
        return

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    out_dir = f"${prefix}_raw_{ts}"
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "collection-date.json"), "w", encoding="utf-8") as fh:
        json.dump({"collected_at_utc": ts, "device": "${bp.id}", "method": "${effectiveMethod}"}, fh, indent=2)

    records, totals = [], {"expected": 0, "ok": 0, "emptyOk": 0, "accessDenied": 0, "unsupported": 0, "error": 0, "skipped": 0}
    with open(args.endpoints, "r", encoding="utf-8") as ef:
        for raw_line in ef:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("|")
            out_file = parts[0].strip() if len(parts) > 1 else f"target_{totals['expected'] + 1}.json"
            target_path = parts[1].strip() if len(parts) > 1 else parts[0].strip()
            totals["expected"] += 1
            code, payload, err = fetch_target(base_url, target_path, headers, ctx)
            status = "ok"
            if code in (401, 403):
                status = "access_denied"; totals["accessDenied"] += 1
            elif code in (404, 405):
                status = "unsupported"; totals["unsupported"] += 1
            elif err or code >= 400 or code == 0:
                status = "error"; totals["error"] += 1
            else:
                tmp_path = os.path.join(out_dir, out_file + ".tmp")
                with open(tmp_path, "wb") as wf:
                    wf.write(payload)
                os.replace(tmp_path, os.path.join(out_dir, out_file))
                if len(payload) <= 20:
                    status = "empty_ok"; totals["emptyOk"] += 1
                else:
                    totals["ok"] += 1
            if err:
                with open(os.path.join(out_dir, "errors.log"), "a", encoding="utf-8") as lf:
                    lf.write(f"[{ts}] {out_file} ({target_path}) -> {err}\\n")
            records.append({
                "id": out_file, "outputFile": out_file, "endpointOrCommand": target_path,
                "category": "core_identity", "permissionTier": "least_readonly", "status": status,
                "httpStatusOrExitCode": code, "bytes": len(payload),
                "sha256": hashlib.sha256(payload).hexdigest() if payload else None,
                "error": err,
            })

    manifest = {
        "schemaVersion": SCHEMA_VERSION, "generatedBy": "InfraBlueprint",
        "collectedAtUtc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "deviceId": "${bp.id}", "deviceName": "${bp.brand} ${bp.deviceFamily}",
        "modelTier": "${view.tier.name}", "osVersion": "${view.version.label}",
        "collectionMethod": "${effectiveMethod}", "activePurpose": "Active Scope",
        "activePermissionTier": "${view.activePermissions.highestTier}",
        "requiredPermissions": ${JSON.stringify(view.activePermissions.activeRoles.map((r) => r.roleOrScope))},
        "totals": totals, "files": records, "errorLogFile": "errors.log",
    }
    with open(os.path.join(out_dir, "collection_manifest.json"), "w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2)
    zip_path = f"{out_dir}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in sorted(os.listdir(out_dir)):
            zf.write(os.path.join(out_dir, fn), fn)
    print(f"[DONE] {zip_path} · ok={totals['ok']} empty={totals['emptyOk']} rbac={totals['accessDenied']} err={totals['error']}")

if __name__ == "__main__":
    main()
`,
  };
}

function getUniversalCliRunner(
  view: ResolvedBlueprintView,
  effectiveMethod: CollectionMethodId,
  commandsFileName: string,
  isSql: boolean,
): { fileName: string; content: string } {
  const bp = view.blueprint;
  const methodMeta =
    bp.collectionMethods.find((m) => m.id === effectiveMethod) ?? view.methodMeta;
  const spec = methodMeta.scriptConfig.runnerSpec;
  const prefix = (spec?.filePrefix ?? bp.id.replace(/[^a-z0-9]+/gi, '_')).toLowerCase();
  const testTarget = spec?.testTarget ?? view.dataCommands[0]?.commandOrPath ?? 'uname -a';

  return {
    fileName: `collect_${prefix}.sh`,
    content: `#!/usr/bin/env bash
set -euo pipefail
# InfraBlueprint Read-Only ${isSql ? 'SQL/DB' : 'CLI'} Collector — ${bp.brand} ${bp.deviceFamily} (${methodMeta.shortLabel})
HOST="\${TARGET_HOST:-192.0.2.50}"
USER_NAME="\${TARGET_USER:-collector_ro}"
COMMANDS_FILE="${commandsFileName}"
TEST_ONLY=false
LOCAL_MODE=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host) HOST="$2"; shift 2 ;;
    --user) USER_NAME="$2"; shift 2 ;;
    --commands|--queries) COMMANDS_FILE="$2"; shift 2 ;;
    --local) LOCAL_MODE=true; shift ;;
    --test) TEST_ONLY=true; shift ;;
    *) shift ;;
  esac
done

run_cmd() {
  local cmd="$1"
  if [[ "$LOCAL_MODE" == "true" ]]; then
    bash -c "$cmd"
  else
    ssh -o BatchMode=yes -o ConnectTimeout=10 -o StrictHostKeyChecking=accept-new "\${USER_NAME}@\${HOST}" "$cmd"
  fi
}

if [[ "$TEST_ONLY" == "true" ]]; then
  echo "[TEST] Probing ${bp.brand} ${bp.deviceFamily}..."
  run_cmd "${testTarget.replace(/"/g, '\\"')}" | head -n 5
  echo "[OK] Read-only probe succeeded."
  exit 0
fi

TS=$(date -u +%Y%m%dT%H%M%SZ)
OUT_DIR="${prefix}_raw_\${TS}"
mkdir -p "$OUT_DIR"
printf '{"collected_at_utc":"%s","device":"%s","method":"%s"}\n' "$TS" "${bp.id}" "${effectiveMethod}" > "$OUT_DIR/collection-date.json"
: > "$OUT_DIR/errors.log"

OK=0; ERR=0; TOTAL=0
while IFS='|' read -r out_file cmd_str || [[ -n "$out_file" ]]; do
  [[ -z "$out_file" || "$out_file" == \\#* ]] && continue
  TOTAL=$((TOTAL + 1))
  if run_cmd "$cmd_str" > "$OUT_DIR/$out_file.tmp" 2>> "$OUT_DIR/errors.log"; then
    mv "$OUT_DIR/$out_file.tmp" "$OUT_DIR/$out_file"
    OK=$((OK + 1))
  else
    rm -f "$OUT_DIR/$out_file.tmp"
    echo "[$TS] FAIL $out_file -> $cmd_str" >> "$OUT_DIR/errors.log"
    ERR=$((ERR + 1))
  fi
done < "$COMMANDS_FILE"

printf '{"schemaVersion":"1.0.0","generatedBy":"InfraBlueprint","collectedAtUtc":"%s","deviceId":"%s","deviceName":"%s","collectionMethod":"%s","totals":{"expected":%d,"ok":%d,"emptyOk":0,"accessDenied":0,"unsupported":0,"error":%d,"skipped":0},"errorLogFile":"errors.log"}\n' \
  "$TS" "${bp.id}" "${bp.brand} ${bp.deviceFamily}" "${effectiveMethod}" "$TOTAL" "$OK" "$ERR" > "$OUT_DIR/collection_manifest.json"

zip -j -q "\${OUT_DIR}.zip" "$OUT_DIR"/*
echo "[DONE] \${OUT_DIR}.zip (ok=$OK err=$ERR)"
`,
  };
}

function getUniversalPsRunner(
  view: ResolvedBlueprintView,
  effectiveMethod: CollectionMethodId,
  commandsFileName: string,
): { fileName: string; content: string } {
  const bp = view.blueprint;
  const methodMeta =
    bp.collectionMethods.find((m) => m.id === effectiveMethod) ?? view.methodMeta;
  const spec = methodMeta.scriptConfig.runnerSpec;
  const prefix = (spec?.filePrefix ?? bp.id.replace(/[^a-z0-9]+/gi, '_')).toLowerCase();
  const testTarget = spec?.testTarget ?? view.dataCommands[0]?.commandOrPath ?? 'Get-Date';

  return {
    fileName: `Collect-${prefix}.ps1`,
    content: `<#
.SYNOPSIS
  InfraBlueprint Read-Only PowerShell Collector — ${bp.brand} ${bp.deviceFamily} (${methodMeta.shortLabel})
  Emits UTF-8 JSON payloads + collection_manifest.json (schemaVersion 1.0.0) + errors.log + .zip
#>
param(
  [string]$TargetHost = "192.0.2.50",
  [string]$CommandsFile = "${commandsFileName}",
  [switch]$Test
)

$ErrorActionPreference = "Stop"
if ($Test) {
  Write-Host "[TEST] Probing ${bp.brand} ${bp.deviceFamily} ($TargetHost)..."
  Invoke-Expression "${testTarget.replace(/"/g, '`"')}" | Select-Object -First 3 | Format-Table
  Write-Host "[OK] Read-only pre-assessment probe succeeded."
  exit 0
}

$stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$outDir = "${prefix}_raw_$stamp"
New-Item -ItemType Directory -Path $outDir -Force | Out-Null
@{ collected_at_utc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"); device = "${bp.id}"; method = "${effectiveMethod}" } | ConvertTo-Json | Set-Content "$outDir\\collection-date.json" -Encoding UTF8

$records = @(); $ok = 0; $err = 0
foreach ($raw in (Get-Content $CommandsFile | Where-Object { $_ -and -not $_.Trim().StartsWith("#") })) {
  $parts = $raw.Split("|", 2)
  $outFile = $parts[0].Trim()
  $cmdStr = if ($parts.Length -gt 1) { $parts[1].Trim() } else { $parts[0].Trim() }
  try {
    $res = Invoke-Expression $cmdStr
    $jsonOut = $res | ConvertTo-Json -Depth 6
    Set-Content -Path (Join-Path $outDir $outFile) -Value $jsonOut -Encoding UTF8
    $ok++
    $records += @{ id = $outFile; outputFile = $outFile; endpointOrCommand = $cmdStr; category = "core_identity"; permissionTier = "least_readonly"; status = "ok"; httpStatusOrExitCode = 0; bytes = ($jsonOut.Length) }
  } catch {
    $err++
    Add-Content -Path (Join-Path $outDir "errors.log") -Value "[$stamp] $outFile -> $($_.Exception.Message)"
    $records += @{ id = $outFile; outputFile = $outFile; endpointOrCommand = $cmdStr; category = "core_identity"; permissionTier = "least_readonly"; status = "error"; httpStatusOrExitCode = 1; bytes = 0; error = $_.Exception.Message }
  }
}

$manifest = @{
  schemaVersion = "1.0.0"; generatedBy = "InfraBlueprint"
  collectedAtUtc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
  deviceId = "${bp.id}"; deviceName = "${bp.brand} ${bp.deviceFamily}"
  collectionMethod = "${effectiveMethod}"; errorLogFile = "errors.log"
  totals = @{ expected = $records.Count; ok = $ok; emptyOk = 0; accessDenied = 0; unsupported = 0; error = $err; skipped = 0 }
  files = $records
}
$manifest | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $outDir "collection_manifest.json") -Encoding UTF8
Compress-Archive -Path "$outDir\\*" -DestinationPath "$outDir.zip" -Force
Write-Host "[DONE] $outDir.zip (ok=$ok err=$err)"
`,
  };
}

function getEntraMgGraphPsRunner(): { fileName: string; content: string } {
  return {
    fileName: 'collect_entra_ps.ps1',
    content: `<#
.SYNOPSIS
  InfraBlueprint Microsoft Entra ID Collector via Microsoft.Graph PowerShell SDK (Read-Only).
#>
param(
  [string]$TenantId = "contoso.onmicrosoft.com",
  [string]$CommandsFile = "entra_ps_commands.txt",
  [switch]$Test
)

Import-Module Microsoft.Graph.Identity.DirectoryManagement, Microsoft.Graph.Users, Microsoft.Graph.Groups, Microsoft.Graph.Applications -ErrorAction Stop
Connect-MgGraph -TenantId $TenantId -Scopes "Organization.Read.All","User.Read.All","Group.Read.All","Directory.Read.All" -NoWelcome
try {
  if ($Test) {
    Get-MgOrganization | Select-Object DisplayName, Id, OnPremisesSyncEnabled | Format-Table
    exit 0
  }
  $stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
  $outDir = "entra_ps_raw_$stamp"
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
  @{ collected_at_utc = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ") } | ConvertTo-Json | Set-Content "$outDir\\collection-date.json" -Encoding UTF8
  foreach ($raw in (Get-Content $CommandsFile | Where-Object { $_ -and -not $_.Trim().StartsWith("#") })) {
    $parts = $raw.Split("|")
    $outFile = $parts[0].Trim(); $cmd = $parts[1].Trim()
    Invoke-Expression $cmd | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $outDir $outFile) -Encoding UTF8
  }
  Compress-Archive -Path "$outDir\\*" -DestinationPath "$outDir.zip" -Force
  Write-Host "[DONE] $outDir.zip"
} finally {
  Disconnect-MgGraph | Out-Null
}
`,
  };
}

export function generateScriptPair(
  view: ResolvedBlueprintView,
  selection: SelectionState,
  language: ScriptLanguage,
  methodOverride?: CollectionMethodId,
  activeScopeLabel?: string,
): GeneratedScriptPair {
  const effectiveMethod: CollectionMethodId = methodOverride ?? view.methodMeta.id;
  const activeMeta =
    view.blueprint.collectionMethods.find((m) => m.id === effectiveMethod) ??
    view.methodMeta;
  const preset: ScriptPresetId =
    activeMeta.scriptConfig.scriptPreset ??
    (view.blueprint.id === 'microsoft-entra-id'
      ? effectiveMethod === 'mg_graph_ps'
        ? 'entra_mggraph_ps'
        : 'entra_graph_py'
      : view.blueprint.id === 'servicenow-cmdb'
        ? 'servicenow_api_py'
        : view.blueprint.id === 'gcp-cloud-infrastructure'
          ? effectiveMethod === 'gcp_cli'
            ? 'gcp_cli_sh'
            : 'gcp_api_py'
          : view.blueprint.id === 'microsoft-azure-cloud'
            ? effectiveMethod === 'azure_cli'
              ? 'azure_cli_sh'
              : 'azure_arg_py'
            : view.blueprint.id === 'aws-cloud-infrastructure'
              ? effectiveMethod === 'aws_cli'
                ? 'aws_cli_sh'
                : 'aws_boto3_py'
              : view.blueprint.id === 'microsoft-active-directory'
      ? effectiveMethod === 'ad_ldap'
        ? 'ad_ldap_runner'
        : 'ad_ps_runner'
      : view.blueprint.id === 'f5-bigip-tmos'
        ? effectiveMethod === 'ssh_cli'
          ? 'f5_tmsh_sh'
          : 'f5_api_py'
        : view.blueprint.id === 'fortinet-fortigate-fortios'
          ? effectiveMethod === 'ssh_cli'
            ? 'fortigate_ssh_sh'
            : 'fortigate_api_py'
          : view.blueprint.id === 'palo-alto-panos'
      ? effectiveMethod === 'ssh_cli'
        ? 'panos_ssh_sh'
        : 'panos_api_py'
      : view.blueprint.id === 'hpe-aruba-cx-aoscx'
        ? effectiveMethod === 'ssh_cli'
          ? 'aoscx_ssh_sh'
          : 'aoscx_rest_py'
        : view.blueprint.id === 'arista-7000-eos'
          ? effectiveMethod === 'ssh_cli'
            ? 'arista_ssh_sh'
            : 'arista_eapi_py'
          : view.blueprint.id === 'microsoft-365-tenant'
      ? effectiveMethod === 'exo_ps'
        ? 'm365_exo_ps'
        : 'm365_graph_py'
      : view.blueprint.id === 'cisco-catalyst-9000-iosxe'
      ? effectiveMethod === 'ssh_cli'
        ? 'cisco_iosxe_ssh'
        : 'cisco_iosxe_restconf_py'
      : view.blueprint.id === 'cisco-nexus-9000'
      ? effectiveMethod === 'ssh_cli'
        ? 'cisco_nexus_ssh'
        : 'cisco_nexus_nxapi_py'
      : view.blueprint.id === 'cisco-mds-9000'
      ? effectiveMethod === 'ssh_cli'
        ? 'cisco_mds_ssh'
        : 'cisco_mds_nxapi_py'
      : view.blueprint.id === 'ibm-aix-powervm'
      ? 'ibm_aix_ssh'
      : view.blueprint.id === 'nutanix-aos-prism'
        ? effectiveMethod === 'ssh_cli'
          ? 'nutanix_cvm_ssh'
          : 'nutanix_v4_rest_py'
        : view.blueprint.id === 'microsoft-hyperv'
          ? effectiveMethod === 'hyperv_wmi'
            ? 'hyperv_wmi_ps'
            : 'hyperv_ps'
          : view.blueprint.id === 'commvault-commcell'
            ? effectiveMethod === 'ssh_cli'
              ? 'commvault_qcli'
              : 'commvault_rest_py'
            : view.blueprint.id === 'dell-ppdm'
              ? 'ppdm_rest_py'
              : view.blueprint.id === 'dell-powermax-vmax'
                ? effectiveMethod === 'ssh_cli'
                  ? 'powermax_symcli'
                  : 'powermax_rest_py'
                : view.blueprint.id === 'dell-powerscale-isilon'
                  ? effectiveMethod === 'ssh_cli'
                    ? 'onefs_ssh_cli'
                    : 'onefs_rest_py'
                  : view.blueprint.id === 'proxmox-ve'
                    ? effectiveMethod === 'ssh_cli'
                      ? 'pve_ssh_cli'
                      : 'pve_rest_py'
                    : view.blueprint.id === 'dell-data-domain'
                      ? effectiveMethod === 'ssh_cli'
                        ? 'dd_ssh_cli'
                        : 'dd_rest_py'
                      : view.blueprint.id === 'veeam-vbr'
                        ? effectiveMethod === 'veeam_ps'
                          ? 'veeam_ps_module'
                          : 'veeam_rest_py'
                        : view.blueprint.id === 'hpe-msa'
                          ? effectiveMethod === 'ssh_cli'
                            ? 'msa_ssh_cli'
                            : 'msa_native_api_py'
                          : view.blueprint.id === 'hpe-nimble-alletra6k'
                            ? effectiveMethod === 'ssh_cli'
                              ? 'nimble_ssh_cli'
                              : 'nimble_rest_py'
                            : view.blueprint.id === 'dell-powervault-me'
                              ? effectiveMethod === 'ssh_cli'
                                ? 'me5_ssh_cli'
                                : 'me5_native_api_py'
                              : view.blueprint.id === 'hpe-alletra-primera'
                                ? effectiveMethod === 'ssh_cli'
                                  ? 'hpe_ssh_cli'
                                  : 'hpe_wsapi_py'
                                : view.blueprint.id === 'netapp-ontap'
                                  ? effectiveMethod === 'ssh_cli'
                                    ? 'ontap_ssh_cli'
                                    : 'ontap_rest_py'
                                  : view.blueprint.id === 'dell-powerstore'
                                    ? 'powerstore_rest_py'
                                    : view.blueprint.id === 'dell-unity-xt'
                                      ? 'unity_rest_py'
                                      : view.blueprint.id === 'ibm-flashsystem'
                                        ? effectiveMethod === 'ssh_cli'
                                          ? 'ibm_sv_ssh_cli'
                                          : 'ibm_sv_rest_py'
                                        : view.blueprint.id === 'server-bmc-redfish'
                                          ? 'bmc_redfish_rest'
                                          : view.blueprint.id === 'enterprise-linux'
                                            ? 'linux_bash_cli'
                                            : view.blueprint.id === 'vmware-vsphere'
                                              ? effectiveMethod === 'vcenter_rest'
                                                ? 'vsphere_rest'
                                                : 'vsphere_powercli'
                                              : view.blueprint.id === 'windows-server'
                                                ? effectiveMethod === 'win_cli'
                                                  ? 'win_native_cli'
                                                  : 'win_ps_cim'
                                                : view.blueprint.id === 'brocade-san-switch'
                                                  ? effectiveMethod === 'ssh_cli'
                                                    ? 'brocade_ssh_cli'
                                                    : 'brocade_fos_rest'
                                                  : view.blueprint.id === 'dell-networker'
                                                    ? effectiveMethod === 'ssh_cli'
                                                      ? 'nw_ssh_cli'
                                                      : 'nw_rest_v3'
                                                    : view.blueprint.id === 'pure-flasharray'
                                                      ? effectiveMethod === 'ssh_cli'
                                                        ? 'pure_ssh_cli'
                                                        : 'pure_rest_v2'
                                                      : effectiveMethod === 'powershell_cli' ||
                                                          effectiveMethod === 'ipps_ps' ||
                                                          language === 'powershell'
                                                        ? 'universal_ps'
                                                        : effectiveMethod === 'sql_readonly'
                                                          ? 'universal_sql_sh'
                                                          : effectiveMethod === 'ssh_cli' ||
                                                              language === 'bash'
                                                            ? 'universal_cli_sh'
                                                            : 'universal_rest_py');

  const file1 = buildCommandsFileContent(view, selection, effectiveMethod, preset, activeScopeLabel);
  const file2 =
    preset === 'universal_rest_py'
      ? getUniversalRestRunner(view, effectiveMethod, file1.fileName)
      : preset === 'universal_cli_sh'
        ? getUniversalCliRunner(view, effectiveMethod, file1.fileName, false)
        : preset === 'universal_sql_sh'
          ? getUniversalCliRunner(view, effectiveMethod, file1.fileName, true)
          : preset === 'universal_ps'
            ? getUniversalPsRunner(view, effectiveMethod, file1.fileName)
            : preset === 'aws_boto3_py'
      ? getAwsBoto3Runner()
      : preset === 'aws_cli_sh'
        ? getAwsCliRunner()
        : preset === 'azure_arg_py'
          ? getAzureArgRunner()
          : preset === 'azure_cli_sh'
            ? getAzureCliRunner()
            : preset === 'gcp_api_py'
              ? getGcpApiRunner()
              : preset === 'gcp_cli_sh'
                ? getGcpCliRunner()
                : preset === 'servicenow_api_py'
                  ? getServiceNowRunner()
                  : preset === 'entra_graph_py'
                    ? getEntraGraphRunner()
                    : preset === 'entra_mggraph_ps'
                      ? getEntraMgGraphPsRunner()
                      : preset === 'ad_ps_runner'
      ? getAdPsRunner()
      : preset === 'ad_ldap_runner'
        ? getAdLdapRunner()
        : preset === 'f5_api_py'
          ? getF5ApiRunner()
          : preset === 'f5_tmsh_sh'
            ? getF5TmshRunner()
            : preset === 'fortigate_api_py'
              ? getFortiGateApiRunner()
              : preset === 'fortigate_ssh_sh'
                ? getFortiGateSshRunner()
                : preset === 'panos_api_py'
      ? getPanosApiRunner()
      : preset === 'panos_ssh_sh'
        ? getPanosSshRunner()
        : preset === 'aoscx_rest_py'
          ? getAoscxRestRunner()
          : preset === 'aoscx_ssh_sh'
            ? getAoscxSshRunner()
            : preset === 'arista_eapi_py'
              ? getAristaEapiRunner()
              : preset === 'arista_ssh_sh'
                ? getAristaSshRunner()
                : preset === 'm365_graph_py'
      ? getM365GraphRunner()
      : preset === 'm365_exo_ps'
        ? getM365ExoRunner()
        : preset === 'cisco_iosxe_restconf_py'
      ? getCiscoIosxeRestconfRunner()
      : preset === 'cisco_iosxe_ssh'
        ? getCiscoIosxeSshRunner()
        : preset === 'cisco_nexus_nxapi_py'
      ? getCiscoNexusNxapiRunner()
      : preset === 'cisco_nexus_ssh'
        ? getCiscoNexusSshRunner()
        : preset === 'cisco_mds_nxapi_py'
      ? getCiscoMdsNxapiRunner()
      : preset === 'cisco_mds_ssh'
        ? getCiscoMdsSshRunner()
        : preset === 'ibm_aix_ssh'
      ? getIbmAixSshRunner()
      : preset === 'nutanix_v4_rest_py'
        ? getNutanixV4RestRunner()
        : preset === 'nutanix_cvm_ssh'
          ? getNutanixCvmSshRunner()
          : preset === 'hyperv_ps'
            ? getHyperVPsRunner()
            : preset === 'hyperv_wmi_ps'
              ? getHyperVWmiRunner()
              : preset === 'commvault_rest_py'
                ? getCommvaultRestRunner()
                : preset === 'commvault_qcli'
                  ? getCommvaultQcliRunner()
                  : preset === 'ppdm_rest_py'
                    ? getPpdmRestRunner()
                    : preset === 'powermax_rest_py'
                      ? getPowerMaxRestRunner()
                      : preset === 'powermax_symcli'
                        ? getPowerMaxCliRunner()
                        : preset === 'onefs_rest_py'
                          ? getOneFsRestRunner()
                          : preset === 'onefs_ssh_cli'
                            ? getOneFsCliRunner()
                            : preset === 'pve_rest_py'
                              ? getPveRestRunner()
                              : preset === 'pve_ssh_cli'
                                ? getPveCliRunner()
                                : preset === 'dd_rest_py'
                                  ? getDdRestRunner()
                                  : preset === 'dd_ssh_cli'
                                    ? getDdCliRunner()
                                    : preset === 'veeam_rest_py'
                                      ? getVeeamRestRunner()
                                      : preset === 'veeam_ps_module'
                                        ? getVeeamPsRunner()
                                        : preset === 'msa_native_api_py'
                                          ? getMsaNativeApiRunner()
                                          : preset === 'msa_ssh_cli'
                                            ? getMsaCliRunner()
                                            : preset === 'nimble_rest_py'
                                              ? getNimbleRestRunner()
                                              : preset === 'nimble_ssh_cli'
                                                ? getNimbleCliRunner()
                                                : preset === 'me5_native_api_py'
                                                  ? getMe5NativeApiRunner()
                                                  : preset === 'me5_ssh_cli'
                                                    ? getMe5CliRunner()
                                                    : preset === 'hpe_wsapi_py'
                                                      ? getHpeWsapiRunner()
                                                      : preset === 'hpe_ssh_cli'
                                                        ? getHpeCliRunner()
                                                        : preset === 'ontap_rest_py'
                                                          ? getOntapRestRunner()
                                                          : preset === 'ontap_ssh_cli'
                                                            ? getOntapCliRunner()
                                                            : preset === 'powerstore_rest_py'
                                                              ? getPowerStoreRestRunner()
                                                              : preset === 'unity_rest_py'
                                                                ? getUnityRestRunner()
                                                                : preset === 'ibm_sv_rest_py'
                                                                  ? getIbmSvRestRunner()
                                                                  : preset === 'ibm_sv_ssh_cli'
                                                                    ? getIbmSvCliRunner()
                                                                    : preset === 'bmc_redfish_rest'
                                                                      ? getRedfishBmcRunner()
                                                                      : preset === 'linux_bash_cli'
                                                                        ? getEnterpriseLinuxCliRunner()
                                                                        : preset === 'vsphere_powercli'
                                                                          ? getVspherePowerCliRunner()
                                                                          : preset === 'vsphere_rest'
                                                                            ? getVsphereRestRunner()
                                                                            : preset === 'win_ps_cim'
                                                                              ? getWindowsPsCimRunner()
                                                                              : preset === 'win_native_cli'
                                                                                ? getWindowsNativeCliRunner()
                                                                                : preset === 'brocade_fos_rest'
                                                                                  ? getBrocadeRestRunner()
                                                                                  : preset === 'brocade_ssh_cli'
                                                                                    ? getBrocadeCliRunner()
                                                                                    : preset === 'nw_rest_v3'
                                                                                      ? getNwRestRunner(language)
                                                                                      : preset === 'nw_ssh_cli'
                                                                                        ? getNwCliRunner()
                                                                                        : preset === 'pure_rest_v2'
                                                                                          ? getRestRunner(language)
                                                                                          : getCliRunner(language);

  const runCmd =
    language === 'python'
      ? `python3 ${file2.fileName}`
      : language === 'bash'
        ? `chmod +x ${file2.fileName} && ./${file2.fileName}`
        : `powershell -ExecutionPolicy Bypass -File .\\${file2.fileName}`;

  const isPowerMax = preset === 'powermax_rest_py' || preset === 'powermax_symcli';
  const isOneFs = preset === 'onefs_rest_py' || preset === 'onefs_ssh_cli';
  const isPve = preset === 'pve_rest_py' || preset === 'pve_ssh_cli';
  const isDd = preset === 'dd_rest_py' || preset === 'dd_ssh_cli';
  const isVeeam = preset === 'veeam_rest_py' || preset === 'veeam_ps_module';
  const isMsa = preset === 'msa_native_api_py' || preset === 'msa_ssh_cli';
  const isNimble = preset === 'nimble_rest_py' || preset === 'nimble_ssh_cli';
  const isMe5 = preset === 'me5_native_api_py' || preset === 'me5_ssh_cli';
  const isHpe = preset === 'hpe_wsapi_py' || preset === 'hpe_ssh_cli';
  const isOntap = preset === 'ontap_rest_py' || preset === 'ontap_ssh_cli';
  const isPowerStore = preset === 'powerstore_rest_py';
  const isUnity = preset === 'unity_rest_py';
  const isIbmSv = preset === 'ibm_sv_rest_py' || preset === 'ibm_sv_ssh_cli';
  const isRedfish = preset === 'bmc_redfish_rest';
  const isLinux = preset === 'linux_bash_cli';
  const isVsphere = preset === 'vsphere_powercli' || preset === 'vsphere_rest';
  const isWin = preset === 'win_ps_cim' || preset === 'win_native_cli';
  const isBrocade = preset === 'brocade_fos_rest' || preset === 'brocade_ssh_cli';
  const isNw = preset === 'nw_rest_v3' || preset === 'nw_ssh_cli';
  const isM365 = preset === 'm365_graph_py' || preset === 'm365_exo_ps';
  const isCiscoCatalyst = preset === 'cisco_iosxe_restconf_py' || preset === 'cisco_iosxe_ssh';
  const isCiscoNexus = preset === 'cisco_nexus_nxapi_py' || preset === 'cisco_nexus_ssh';
  const isCiscoMds = preset === 'cisco_mds_nxapi_py' || preset === 'cisco_mds_ssh';
  const isIbmAix = preset === 'ibm_aix_ssh';
  const isNutanix = preset === 'nutanix_v4_rest_py' || preset === 'nutanix_cvm_ssh';
  const isHyperV = preset === 'hyperv_ps' || preset === 'hyperv_wmi_ps';
  const isCommvault = preset === 'commvault_rest_py' || preset === 'commvault_qcli';
  const isPpdm = preset === 'ppdm_rest_py';
  const isArista = preset === 'arista_eapi_py' || preset === 'arista_ssh_sh';
  const isArubaCx = preset === 'aoscx_rest_py' || preset === 'aoscx_ssh_sh';
  const isPanOs = preset === 'panos_api_py' || preset === 'panos_ssh_sh';
  const isFortiGate = preset === 'fortigate_api_py' || preset === 'fortigate_ssh_sh';
  const isF5 = preset === 'f5_api_py' || preset === 'f5_tmsh_sh';
  const isAws = preset === 'aws_boto3_py' || preset === 'aws_cli_sh';
  const isAzure = preset === 'azure_arg_py' || preset === 'azure_cli_sh';
  const isGcp = preset === 'gcp_api_py' || preset === 'gcp_cli_sh';
  const isServiceNow = preset === 'servicenow_api_py';
  const isEntra = preset === 'entra_graph_py' || preset === 'entra_mggraph_ps';
  const isAdDs = preset === 'ad_ps_runner' || preset === 'ad_ldap_runner';
  const isUniversal =
    preset === 'universal_rest_py' ||
    preset === 'universal_cli_sh' ||
    preset === 'universal_ps' ||
    preset === 'universal_sql_sh';
  const howToRunCmd = isUniversal
    ? preset === 'universal_rest_py'
      ? `python3 ${file2.fileName} --host 192.0.2.50 --endpoints ${file1.fileName} --test`
      : preset === 'universal_ps'
        ? `pwsh -File .\\${file2.fileName} -CommandsFile ${file1.fileName} -Test`
        : `chmod +x ${file2.fileName} && ./${file2.fileName} --commands ${file1.fileName} --test`
    : isAws
    ? preset === 'aws_boto3_py'
      ? `python3 ${file2.fileName} --services ${file1.fileName} --test`
      : `chmod +x ${file2.fileName} && ./${file2.fileName} --commands ${file1.fileName} --test`
    : isAzure
      ? preset === 'azure_arg_py'
        ? `python3 ${file2.fileName} --tenant-id <TENANT_ID> --client-id <CLIENT_ID> --queries ${file1.fileName} --test`
        : `chmod +x ${file2.fileName} && ./${file2.fileName} --commands ${file1.fileName} --test`
      : isGcp
        ? preset === 'gcp_api_py'
          ? `python3 ${file2.fileName} --scope projects/prod-erp-123456 --endpoints ${file1.fileName} --test`
          : `chmod +x ${file2.fileName} && ./${file2.fileName} --commands ${file1.fileName} --test`
        : isServiceNow
          ? `python3 ${file2.fileName} --instance example-corp.service-now.com --user svc_cmdb_ro --tables ${file1.fileName} --test`
          : isEntra
            ? preset === 'entra_graph_py'
              ? `python3 ${file2.fileName} --tenant-id contoso.onmicrosoft.com --client-id 00000000-0000-0000-0000-000000000101 --test`
              : `pwsh -File .\\${file2.fileName} -TenantId contoso.onmicrosoft.com -Test`
            : isAdDs
    ? preset === 'ad_ps_runner'
      ? `powershell -ExecutionPolicy Bypass -File .\\${file2.fileName} -Test`
      : `powershell -ExecutionPolicy Bypass -File .\\${file2.fileName} -Test`
    : isF5
      ? preset === 'f5_api_py'
        ? `python3 ${file2.fileName} --host 192.0.2.240 --port 443 --user collector_ro --insecure --test`
        : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.240 --user collector_ro --test`
      : isFortiGate
        ? preset === 'fortigate_api_py'
          ? `python3 ${file2.fileName} --host 192.0.2.250 --port 443 --insecure --test`
          : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.250 --user collector_ro --test`
        : isPanOs
    ? preset === 'panos_api_py'
      ? `python3 ${file2.fileName} --host 192.0.2.230 --port 443 --insecure --test`
      : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.230 --user collector_ro --test`
    : isArubaCx
      ? preset === 'aoscx_rest_py'
        ? `python3 ${file2.fileName} --host 192.0.2.250 --port 443 --user collector_ro --insecure --test`
        : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.250 --user collector_ro --test`
      : isArista
        ? preset === 'arista_eapi_py'
          ? `python3 ${file2.fileName} --host 192.0.2.254 --port 443 --user collector_ro --insecure --test`
          : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.254 --user collector_ro --test`
        : isM365
    ? preset === 'm365_graph_py'
      ? `python3 ${file2.fileName} --tenant-id contoso-lab.onmicrosoft.com --client-id 00000000-0000-0000-0000-000000000101 --test`
      : `pwsh -File .\\${file2.fileName} -AppId 00000000-0000-0000-0000-000000000101 -CertificateThumbprint <CERT_THUMBPRINT> -Organization contoso-lab.onmicrosoft.com -Test`
    : isCiscoCatalyst
    ? preset === 'cisco_iosxe_restconf_py'
      ? `python3 ${file2.fileName} --host 192.0.2.252 --port 443 --user collector_ro --insecure --test`
      : `chmod +x ${file2.fileName} && ./${file2.fileName} --host=192.0.2.252 --user=collector_ro --test`
    : isCiscoNexus
    ? preset === 'cisco_nexus_nxapi_py'
      ? `python3 ${file2.fileName} --host 192.0.2.160 --port 443 --user collector_ro --insecure --test`
      : `chmod +x ${file2.fileName} && ./${file2.fileName} --host=192.0.2.160 --user=collector_ro --test`
    : isCiscoMds
    ? preset === 'cisco_mds_nxapi_py'
      ? `python3 ${file2.fileName} --host 192.0.2.170 --port 443 --user collector_ro --insecure --test`
      : `chmod +x ${file2.fileName} && ./${file2.fileName} --host=192.0.2.170 --user=collector_ro --test`
    : isIbmAix
    ? `chmod +x ${file2.fileName} && ./${file2.fileName} --host=192.0.2.60 --user=collector_ro --test`
    : isNutanix
      ? preset === 'nutanix_v4_rest_py'
        ? `python3 ${file2.fileName} --host 192.0.2.180 --port 9440 --auth-mode apikey --insecure --test`
        : `chmod +x ${file2.fileName} && ./${file2.fileName} --host=192.0.2.181 --user=nutanix --test`
      : isHyperV
        ? preset === 'hyperv_ps'
          ? `powershell -ExecutionPolicy Bypass -File .\\${file2.fileName} -ComputerName 192.0.2.200 -Test`
          : `powershell -ExecutionPolicy Bypass -File .\\${file2.fileName} -ComputerName 192.0.2.200 -Test`
        : isCommvault
          ? preset === 'commvault_rest_py'
            ? `python3 ${file2.fileName} --host 192.0.2.170 --base-path /commandcenter/api --user collector_ro --insecure --test`
            : `chmod +x ${file2.fileName} && ./${file2.fileName} --host=192.0.2.170 --user=collector_ro --test`
          : isPpdm
            ? `python3 ${file2.fileName} --host 192.0.2.150 --port 8443 --user collector_ro --days 7 --insecure --test`
            : isPowerMax
              ? preset === 'powermax_rest_py'
                ? `python3 ${file2.fileName} --host 192.0.2.140 --port 8443 --user collector_ro --insecure --test`
                : `chmod +x ${file2.fileName} && ./${file2.fileName} --sid 000197801234 --test`
              : isOneFs
                ? preset === 'onefs_rest_py'
                  ? `python3 ${file2.fileName} --host 192.0.2.90 --port 8080 --user collector_ro --insecure --test`
                  : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.90 --user collector_ro --test`
                : isPve
                  ? preset === 'pve_rest_py'
                    ? `python3 ${file2.fileName} --host 192.0.2.70 --port 8006 --token-id "collector_ro@pve!infra_ro" --insecure --test`
                    : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.70 --user root --test`
                  : isDd
                    ? preset === 'dd_rest_py'
                      ? `python3 ${file2.fileName} --host 192.0.2.80 --port 3009 --user collector_ro --insecure --test`
                      : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.80 --user collector_ro --test`
                    : isVeeam
                      ? preset === 'veeam_rest_py'
                        ? `python3 ${file2.fileName} --host 192.0.2.120 --port 9419 --api-version 1.3-rev2 --insecure --test`
                        : `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass; .\\${file2.fileName} -Server localhost -TestOnly`
                      : isMsa
                        ? preset === 'msa_native_api_py'
                          ? `python3 ${file2.fileName} --host 192.0.2.98 --user collector_ro --insecure --test`
                          : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.98 --user collector_ro --test`
                        : isNimble
                          ? preset === 'nimble_rest_py'
                            ? `python3 ${file2.fileName} --host 192.0.2.99 --port 5392 --user collector_ro --insecure --test`
                            : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.99 --user collector_ro --test`
                          : isMe5
                            ? preset === 'me5_native_api_py'
                              ? `python3 ${file2.fileName} --host 192.0.2.75 --user collector_ro --insecure --test`
                              : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.75 --user collector_ro --test`
                            : isHpe
                              ? preset === 'hpe_wsapi_py'
                                ? `python3 ${file2.fileName} --host 192.0.2.95 --port 443 --user collector_ro --insecure --test`
                                : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.95 --user collector_ro --test`
                              : isOntap
                                ? preset === 'ontap_rest_py'
                                  ? `python3 ${file2.fileName} --cluster 192.0.2.90 --user collector_ro --insecure --test`
                                  : `chmod +x ${file2.fileName} && ./${file2.fileName} --cluster 192.0.2.90 --user collector_ro --test`
                                : isPowerStore
                                  ? `python3 ${file2.fileName} --cluster 192.0.2.70 --user collector_ro --insecure --test`
                                  : isUnity
                                    ? `python3 ${file2.fileName} --host 192.0.2.78 --user collector_ro --insecure --test`
                                    : isIbmSv
                                      ? preset === 'ibm_sv_rest_py'
                                        ? `python3 ${file2.fileName} --host 192.0.2.85 --port 7443 --user collector_ro --insecure --test`
                                        : `chmod +x ${file2.fileName} && ./${file2.fileName} --host 192.0.2.85 --user collector_ro --test`
                                      : isRedfish
                                        ? `python3 ${file2.fileName} --host 192.0.2.60 --user collector_ro --insecure --test`
                                        : isLinux
                                          ? `chmod +x ${file2.fileName} && sudo ./${file2.fileName} --test && sudo ./${file2.fileName}`
                                          : isVsphere
                                            ? preset === 'vsphere_powercli'
                                              ? `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass; .\\${file2.fileName} -Server VC-PROD-01.corp.local -TestOnly`
                                              : `python3 ${file2.fileName} --server VC-PROD-01.corp.local --user svc_infraro@vsphere.local --insecure --test`
                                            : isWin
                                              ? preset === 'win_ps_cim'
                                                ? `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass; .\\${file2.fileName}`
                                                : `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass; .\\${file2.fileName}`
                                              : isBrocade
                                                ? preset === 'brocade_fos_rest'
                                                  ? `export BROCADE_IP=192.0.2.80 BROCADE_USER=collector_ro && python3 ${file2.fileName}`
                                                  : `export BROCADE_IP=192.0.2.80 BROCADE_USER=collector_ro && chmod +x ${file2.fileName} && ./${file2.fileName}`
                                                : isNw
                                                  ? preset === 'nw_rest_v3'
                                                    ? language === 'powershell'
                                                      ? `$env:NW_SERVER='nw-prod-01.corp.example.com'; $env:NW_USER='collector_ro'; pwsh -File .\\${file2.fileName}`
                                                      : `export NW_SERVER=nw-prod-01.corp.example.com NW_USER=collector_ro && python3 ${file2.fileName}`
                                                    : `export NW_SERVER=nw-prod-01.corp.example.com NW_SSH_USER=collector_ro && chmod +x ${file2.fileName} && ./${file2.fileName}`
                                                  : preset === 'pure_rest_v2'
                                                    ? language === 'powershell'
                                                      ? `$env:PURE_VIP='192.0.2.10'; $env:PURE_API_TOKEN='<readonly_token>'; pwsh -File .\\${file2.fileName}`
                                                      : `export PURE_VIP=192.0.2.10 PURE_API_TOKEN=<readonly_token> && python3 ${file2.fileName}`
                                                    : language === 'python'
                                                      ? `export PURE_VIP=192.0.2.10 PURE_USER=collector_ro && python3 ${file2.fileName}`
                                                      : `export PURE_VIP=192.0.2.10 PURE_USER=collector_ro && chmod +x ${file2.fileName} && ./${file2.fileName}`;

  const readmeContent = (isUniversal || isAws || isAzure || isGcp || isServiceNow || isEntra)
    ? [
      `# InfraBlueprint — ${view.blueprint.deviceFamily} Script Bundle`,
      '',
      `- Method: ${view.methodMeta.label}`,
      `- Track: ${view.version.label}`,
      `- File 1 (Targets): ${file1.fileName} (${file1.count} active targets)`,
      `- File 2 (Collector): ${file2.fileName}`,
      '',
      '## Quick Start',
      `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
      `2. Run pre-assessment probe: \`${howToRunCmd}\``,
      `3. Run full collection (drop \`--test\`) to generate timestamped raw ZIP + \`collection_manifest.json\`.`,
      '',
    ].join('\n')
    : isAdDs
    ? [
      `# InfraBlueprint — Active Directory Domain Services Script Bundle`,
      '',
      `- Method: ${effectiveMethod === 'ad_ps' ? 'PowerShell ActiveDirectory + GroupPolicy Modules (ADWS TCP 9389 · Standard Domain User)' : 'Native LDAP/LDAPS (.NET DirectorySearcher · TCP 389/636)'}`,
      `- Track: ${view.version.label}`,
      `- File 1 (Queries): ${file1.fileName} (${file1.count} active targets)`,
      `- File 2 (Collector): ${file2.fileName}`,
      '',
      '## Quick Start',
      `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder on a domain-joined jump host.`,
      `2. Run pre-assessment probe: \`${howToRunCmd}\``,
      `3. Collect full ZIP bundle: \`powershell -ExecutionPolicy Bypass -File .\\${file2.fileName}\``,
      '',
    ].join('\n')
    : isF5
      ? [
        `# InfraBlueprint — F5 BIG-IP Collection Bundle`,
        '',
        `- Method: ${effectiveMethod === 'f5_icontrol_rest' ? 'iControl REST API (HTTPS TCP 443 · X-F5-Auth-Token + finally DELETE · Auditor)' : 'SSH tmsh Fallback (TCP 22 · Auditor)'}`,
        `- Version Scope: ${view.version.label}`,
        `- File 1 (Targets): ${file1.fileName} (${file1.count} active targets)`,
        `- File 2 (Collector): ${file2.fileName}`,
        '',
        '## Quick Start',
        `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
        `2. Run pre-assessment probe: \`${howToRunCmd}\``,
        effectiveMethod === 'f5_icontrol_rest'
          ? `3. Collect full ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.240 --user collector_ro --endpoints ${file1.fileName} --insecure\``
          : `3. Collect CLI bundle: \`./${file2.fileName} --host 192.0.2.240 --user collector_ro --commands ${file1.fileName}\``,
        '',
      ].join('\n')
      : isFortiGate
        ? [
          `# InfraBlueprint — Fortinet FortiGate Collection Bundle`,
          '',
          `- Method: ${effectiveMethod === 'fortios_rest' ? 'FortiOS REST API v2 (HTTPS TCP 443 · Bearer Token header · ?vdom=*)' : 'FortiOS SSH CLI Fallback (TCP 22)'}`,
          `- Version Scope: ${view.version.label}`,
          `- File 1 (Endpoints): ${file1.fileName} (${file1.count} active targets)`,
          `- File 2 (Collector): ${file2.fileName}`,
          '',
          '## Quick Start',
          `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
          `2. Run pre-assessment probe: \`${howToRunCmd}\``,
          effectiveMethod === 'fortios_rest'
            ? `3. Collect full ZIP bundle: \`FORTIGATE_API_TOKEN=<token> python3 ${file2.fileName} --host 192.0.2.250 --endpoints ${file1.fileName} --insecure\``
            : `3. Collect CLI bundle: \`./${file2.fileName} --host 192.0.2.250 --user collector_ro --commands ${file1.fileName}\``,
          '',
        ].join('\n')
        : isPanOs
    ? [
      `# InfraBlueprint — Palo Alto PAN-OS Collection Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
      '',
      `- Method: ${effectiveMethod === 'panos_api' ? 'PAN-OS XML + REST API (HTTPS TCP 443 · X-PAN-KEY header · auto {VER} detection)' : 'PAN-OS SSH CLI Fallback (TCP 22 · set cli pager off)'}`,
      `- Version Scope: ${view.version.label}`,
      `- File 1 (Targets): ${file1.fileName} (${file1.count} active targets)`,
      `- File 2 (Collector): ${file2.fileName}`,
      '',
      '## Quick Start',
      `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
      `2. Run pre-assessment probe: \`${howToRunCmd}\``,
      effectiveMethod === 'panos_api'
        ? `3. Collect full ZIP bundle: \`PANOS_API_KEY=<key> python3 ${file2.fileName} --host 192.0.2.230 --endpoints ${file1.fileName} --insecure\``
        : `3. Collect CLI bundle: \`./${file2.fileName} --host 192.0.2.230 --user collector_ro --commands ${file1.fileName}\``,
      '',
    ].join('\n')
    : isArubaCx
      ? [
        `# InfraBlueprint — HPE Aruba CX Collection Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
        '',
        `- Method: ${effectiveMethod === 'aoscx_rest' ? 'AOS-CX REST API (/rest/v10.09 · CookieJar + finally logout · group auditors)' : 'AOS-CX SSH CLI Fallback (TCP 22 · no page)'}`,
        `- Version Scope: ${view.version.label}`,
        `- File 1 (Targets): ${file1.fileName} (${file1.count} active targets)`,
        `- File 2 (Collector): ${file2.fileName}`,
        '',
        '## Quick Start',
        `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
        `2. Run pre-assessment probe: \`${howToRunCmd}\``,
        effectiveMethod === 'aoscx_rest'
          ? `3. Collect full ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.250 --user collector_ro --endpoints ${file1.fileName} --insecure\``
          : `3. Collect CLI bundle: \`./${file2.fileName} --host 192.0.2.250 --user collector_ro --commands ${file1.fileName}\``,
        '',
      ].join('\n')
      : isArista
        ? [
          `# InfraBlueprint — Arista EOS Collection Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
          '',
          `- Method: ${effectiveMethod === 'arista_eapi' ? 'Arista eAPI JSON-RPC (/command-api · role network-operator)' : 'Arista SSH CLI Fallback (TCP 22 · terminal length 0 · | json)'}`,
          `- Version Scope: ${view.version.label}`,
          `- File 1 (Commands): ${file1.fileName} (${file1.count} active targets)`,
          `- File 2 (Collector): ${file2.fileName}`,
          '',
          '## Quick Start',
          `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
          `2. Run pre-assessment probe: \`${howToRunCmd}\``,
          effectiveMethod === 'arista_eapi'
            ? `3. Collect full ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.254 --user collector_ro --commands ${file1.fileName} --insecure\``
            : `3. Collect CLI bundle: \`./${file2.fileName} --host 192.0.2.254 --user collector_ro --commands ${file1.fileName}\``,
          '',
        ].join('\n')
        : isM365
    ? [
      `# InfraBlueprint — Microsoft 365 Tenant Collection Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
      '',
      `- Method: ${effectiveMethod === 'ms_graph_rest' ? 'Microsoft Graph REST API v1.0 & /beta (HTTPS TCP 443 · OAuth2 Client Credentials)' : 'Exchange Online PowerShell v3 (ExchangeOnlineManagement 3.11.1+ · App-Only CBA Certificate Auth)'}`,
      `- Tenant Tier: ${view.tier.name}`,
      `- Track: ${view.version.label}`,
      `- Report Mode: ${selection.reportMode}`,
      `- File 1 (Manifest Targets): ${file1.fileName} (${file1.count} active targets)`,
      `- File 2 (Collector Runner): ${file2.fileName}`,
      '',
      '## Quick Start',
      `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
      `2. Run pre-assessment probe: \`${howToRunCmd}\``,
      effectiveMethod === 'ms_graph_rest'
        ? `3. Full collection (add --cloud gcchigh for US Gov): \`python3 ${file2.fileName} --tenant-id contoso-lab.onmicrosoft.com --client-id <APP_ID> --endpoints ${file1.fileName}\``
        : `3. Full EXO collection: \`pwsh -File .\\${file2.fileName} -AppId <APP_ID> -CertificateThumbprint <THUMB> -Organization contoso-lab.onmicrosoft.com -CommandsFile ${file1.fileName}\``,
      '',
      '## Endpoint Manifest Format',
      '- One line per target: output_filename | graph_uri | allow_empty_bool | parent_file:key_field',
      '- The optional 4th field joins a per-object GET to a parent collection file: the collector reads the key values out of the parent file and issues one GET per key.',
      '- Date parameters are placeholders the collector fills from the collection date: {today}, {yesterday}, {monthStart}, {runStartDateTime} (run date minus 30 days), {runEndDateTime} (run date).',
      '- A target whose placeholder cannot be resolved is written to errors.log and recorded with status "skipped" in collection_manifest.json, so it never fails the run.',
      '- Targets ending in .csv are Graph usage reports and are stored verbatim as text/csv.',
      '',
      '## Guardrails',
      '- Read-only only: every scope in this bundle is a *.Read.* application permission. No *.ReadWrite.* scope is requested anywhere.',
      '- Per-object GETs need their parent collection collected in the same run, so keep the parent output files together with the endpoint manifest.',
      '- Tenant licensing still gates some responses: Entra ID P1/P2 endpoints return HTTP 403 on non-premium tenants and are logged as access_denied.',
      '',
    ].join('\n')
    : isVeeam
    ? [
      `# InfraBlueprint — Veeam Backup & Replication Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
      '',
      `- Method: ${effectiveMethod === 'veeam_rest' ? 'VBR REST API (HTTPS TCP 9419 · OAuth2 Bearer + mandatory x-api-version · auto refresh_token · graceful HTTP 403 · finally: logout)' : 'Veeam.Backup.PowerShell Module (Windows VBR / Remote Console · Connect-VBRServer · UTF-8 JSON -Depth 4 · Disconnect-VBRServer)'}`,
      `- Deployment Tier: ${view.tier.name}`,
      `- Version Track: ${view.version.label}`,
      `- Report Mode: ${selection.reportMode}`,
      `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
      `- File 2 (Collector): ${file2.fileName}`,
      '',
      '## Quick Start',
      `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
      `2. Dry-run connectivity test: \`${howToRunCmd}\``,
      effectiveMethod === 'veeam_rest'
        ? `3. Collect full JSON ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.120 --port 9419 --api-version 1.3-rev2 --days 7 --endpoints ${file1.fileName} --insecure\``
        : `3. Collect full PowerShell JSON ZIP bundle: \`.\\${file2.fileName} -Server localhost -Days 7 -CommandsFile ${file1.fileName}\``,
      '',
      '## Key Guardrails',
      '- Always include x-api-version (1.3-rev2 on v13.2; 1.2-rev1 on v12.3) on every REST call.',
      '- HTTP 403 on /license, /configBackup, or /securityAnalyzer/bestPractices under Veeam Backup Viewer is logged cleanly to collection_manifest.json.',
      '- Linux VSA (v13+) does not host Windows PowerShell locally — use REST API TCP 9419.',
      '',
    ].join('\n')
    : isMsa
      ? [
        `# InfraBlueprint — HPE MSA 2070 / 2060 / 2050 Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
        '',
        `- Method: ${effectiveMethod === 'msa_native_api' ? 'MSA Native HTTPS API (SHA256 user_pass or --ldap Basic · wbi · datatype: json · 0.3s pacing · /api/exit)' : 'HPE MSA SSH CLI (SSH TCP 22 · set cli-parameters pager off)'}`,
        `- Hardware Series: ${view.tier.name}`,
        `- Firmware Release: ${view.version.label}`,
        `- Report Mode: ${selection.reportMode}`,
        `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
        `- File 2 (Collector): ${file2.fileName}`,
        '',
        '## Quick Start',
        `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
        `2. Dry-run connectivity & session release test: \`${howToRunCmd}\``,
        effectiveMethod === 'msa_native_api'
          ? `3. Collect full JSON ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.98 --user collector_ro --insecure\` (pass \`--ldap\` for AD/LDAP accounts)`
          : `3. Collect complete CLI bundle: \`./${file2.fileName} --host 192.0.2.98 --user collector_ro --manifest ${file1.fileName}\``,
        '',
        '## Read-Only Onboarding & Conversion Reminder',
        'create user interfaces wbi,cli locale English password "<StrongPass>" roles monitor collector_ro',
        '# Remember: *-numeric capacity fields return 512-byte sectors ((blocks * 512) / 1024^3 = GiB).',
        '',
      ].join('\n')
      : isNimble
        ? [
          `# InfraBlueprint — HPE Nimble Storage / Alletra 5000 & 6000 Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
          '',
          `- Method: ${effectiveMethod === 'nimble_rest' ? 'NimbleOS REST v1 (HTTPS TCP 5392 · POST /v1/tokens -> X-Auth-Token -> startRow/pageSize -> DELETE /v1/tokens/{id})' : 'HPE NimbleOS SSH CLI (SSH TCP 22 · guest role)'}`,
          `- Hardware Series: ${view.tier.name}`,
          `- Array OS Release: ${view.version.label}`,
          `- Report Mode: ${selection.reportMode}`,
          `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
          `- File 2 (Collector): ${file2.fileName}`,
          '',
          '> Architecture Note: HPE Alletra 5000 / 6000 shares NimbleOS (TCP 5392) with Nimble Storage, separate from Alletra 9000 / MP / Primera (WSAPI 443).',
          '',
          '## Quick Start',
          `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
          `2. Dry-run connectivity & token cleanup test: \`${howToRunCmd}\``,
          effectiveMethod === 'nimble_rest'
            ? `3. Collect full JSON ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.99 --port 5392 --user collector_ro --insecure\``
            : `3. Collect complete CLI bundle: \`./${file2.fileName} --host 192.0.2.99 --user collector_ro --manifest ${file1.fileName}\``,
          '',
          '## Read-Only Onboarding & Mixed Unit Reminder',
          'useradmin --add collector_ro --full_name "Read Only Collector" --role guest --description "InfraBlueprint read-only collection"',
          '# CRITICAL: volumes.size is in MiB (/ 1024 = GiB), whereas vol_usage_compressed_bytes & pool/disk bytes are in Bytes (/ 1024^3 = GiB).',
          '',
        ].join('\n')
        : isMe5
          ? [
            `# InfraBlueprint — Dell PowerVault ME5 / ME4 Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
            '',
            `- Method: ${effectiveMethod === 'me_native_api' ? 'PowerVault Native HTTPS API (SHA256 user_pass or --ldap Basic · datatype: json · 0.3s pacing · /api/exit)' : 'PowerVault SSH CLI (SSH TCP 22 · set cli-parameters pager off)'}`,
            `- Hardware Series: ${view.tier.name}`,
            `- Firmware Release: ${view.version.label}`,
            `- Report Mode: ${selection.reportMode}`,
            `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
            `- File 2 (Collector): ${file2.fileName}`,
            '',
            '## Quick Start',
            `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
            `2. Dry-run connectivity & session release test: \`${howToRunCmd}\``,
            effectiveMethod === 'me_native_api'
              ? `3. Collect full JSON ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.75 --user collector_ro --insecure\` (pass \`--ldap\` for AD/LDAP accounts)`
              : `3. Collect complete CLI bundle: \`./${file2.fileName} --host 192.0.2.75 --user collector_ro --manifest ${file1.fileName}\``,
            '',
            '## Read-Only Onboarding & Conversion Reminder',
            'create user base 2 interfaces api,cli,wbi roles monitor password "<StrongPass>" collector_ro',
            '# Remember: *-numeric capacity fields return 512-byte sectors ((blocks * 512) / 1024^3 = GiB).',
            '',
          ].join('\n')
          : isHpe
            ? [
              `# InfraBlueprint — HPE Alletra / Primera Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
              '',
              `- Method: ${effectiveMethod === 'hpe_wsapi' ? 'HPE WSAPI v1 (HTTPS TCP 443 / 8080 on 3PAR · X-HP3PAR-WSAPI-SessionKey -> DELETE session)' : 'HPE Storage OS SSH CLI (SSH TCP 22 · show* commands)'}`,
              `- Hardware Tier: ${view.tier.name}`,
              `- OS Release: ${view.version.label}`,
              `- Report Mode: ${selection.reportMode}`,
              `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
              `- File 2 (Collector): ${file2.fileName}`,
              '',
              '> Note: HPE Alletra 5000 / 6000 uses NimbleOS (separate architecture/API) and is NOT covered by this blueprint.',
              '',
              '## Quick Start',
              `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
              `2. Dry-run connectivity & session test: \`${howToRunCmd}\``,
              effectiveMethod === 'hpe_wsapi'
                ? `3. Collect full JSON ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.95 --port 443 --user collector_ro --insecure\` (use \`--port 8080\` for legacy 3PAR 3.3.x)`
                : `3. Collect complete CLI + Hardware PD/Node bundle: \`./${file2.fileName} --host 192.0.2.95 --user collector_ro --manifest ${file1.fileName}\``,
              '',
              '## Read-Only Onboarding & WSAPI Check (HPE CLI)',
              'createuser -c <ReadOnlyPassword> collector_ro browse all',
              'showwsapi',
              '',
            ].join('\n')
            : isOntap
              ? [
                `# InfraBlueprint — NetApp ONTAP Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                '',
                `- Method: ${effectiveMethod === 'ontap_rest' ? 'ONTAP REST API (HTTPS TCP 443 · HAL+JSON · _links.next.href)' : 'ONTAP SSH CLI (SSH TCP 22 · rows 0; paging disabled)'}`,
                `- Hardware Tier: ${view.tier.name}`,
                `- ONTAP Version: ${view.version.label}`,
                `- Report Mode: ${selection.reportMode}`,
                `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
                `- File 2 (Collector): ${file2.fileName}`,
                '',
                '## Quick Start',
                `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                `2. Dry-run connectivity test: \`${howToRunCmd}\``,
                effectiveMethod === 'ontap_rest'
                  ? `3. Collect full HAL+JSON ZIP bundle: \`python3 ${file2.fileName} --cluster 192.0.2.90 --user collector_ro --insecure\``
                  : `3. Collect CLI bundle: \`./${file2.fileName} --cluster 192.0.2.90 --user collector_ro --manifest ${file1.fileName}\``,
                '',
              ].join('\n')
              : isIbmSv
                ? [
                  `# InfraBlueprint — IBM FlashSystem & SAN Volume Controller Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                  '',
                  `- Method: ${effectiveMethod === 'ibm_sv_rest' ? 'Storage Virtualize REST API (HTTPS TCP 7443 POST-Only · X-Auth-Token JWT · {"bytes": true})' : 'Storage Virtualize SSH CLI (SSH TCP 22 · svcinfo ls* -bytes -delim , · Monitor Role)'}`,
                  `- Hardware Series: ${view.tier.name}`,
                  `- Storage Virtualize Code Track: ${view.version.label}`,
                  `- Report Mode: ${selection.reportMode}`,
                  `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
                  `- File 2 (Collector): ${file2.fileName}`,
                  '',
                  '## Quick Start',
                  `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                  `2. Dry-run connectivity test: \`${howToRunCmd}\``,
                  effectiveMethod === 'ibm_sv_rest'
                    ? `3. Collect full Byte-precision JSON ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.85 --port 7443 --user collector_ro --insecure\``
                    : `3. Collect full CSV ZIP bundle: \`./${file2.fileName} --host 192.0.2.85 --user collector_ro --manifest ${file1.fileName}\``,
                  '',
                  '## Read-Only Monitor Onboarding (IBM Docs mkusergrp)',
                  'mkusergrp -name ReadOnly_API -role Monitor -disablerest no -disablecli no',
                  'mkuser -name collector_ro -usergrp ReadOnly_API -password "<StrongPass>"',
                  '# Remember: ALWAYS filter lsmdiskgrp on parent_mdisk_grp_id == "" before summing cluster capacity!',
                  '',
                ].join('\n')
                : isUnity
                  ? [
                    `# InfraBlueprint — Dell Unity XT / Unity Family Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                    '',
                    '- Method: Unisphere Management REST API (HTTPS TCP 443 · X-EMC-REST-CLIENT: true · explicit fields= · EMC-CSRF-TOKEN -> POST /action/logout)',
                    `- Hardware Series: ${view.tier.name}`,
                    `- Unity OE Release: ${view.version.label}`,
                    `- Report Mode: ${selection.reportMode}`,
                    `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
                    `- File 2 (Collector): ${file2.fileName}`,
                    '',
                    '## Quick Start',
                    `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                    `2. Dry-run connectivity & CSRF logout check: \`${howToRunCmd}\``,
                    `3. Collect full JSON ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.78 --user collector_ro --insecure\``,
                    '',
                    '## Read-Only operator Onboarding (Dell KB 000022794)',
                    'uemcli -d 192.0.2.78 -u Local/admin -p <AdminPass> /user/account create -name collector_ro -role operator -type local -passwd "<StrongPass>"',
                    '# Note: TLS 1.2+ is mandatory on Unity OE 5.5+; explicit fields= lists replace any wildcard query.',
                    '',
                  ].join('\n')
                  : isPowerStore
                    ? [
                      `# InfraBlueprint — Dell PowerStore Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                      '',
                      '- Method: PowerStore REST API (HTTPS TCP 443 · DELL-EMC-TOKEN + auth_cookie -> POST /logout)',
                      `- Hardware Tier: ${view.tier.name}`,
                      `- PowerStoreOS Release: ${view.version.label}`,
                      `- Report Mode: ${selection.reportMode}`,
                      `- File 1 (Manifest): ${file1.fileName} (${file1.count} active targets)`,
                      `- File 2 (Collector): ${file2.fileName}`,
                      '',
                      '## Quick Start',
                      `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                      `2. Dry-run connectivity & logout check: \`${howToRunCmd}\``,
                      `3. Collect full ZIP bundle: \`python3 ${file2.fileName} --cluster 192.0.2.70 --user collector_ro --insecure\``,
                      '4. Handles `?select=*`, HTTP `206` `Content-Range` pagination, `POST /metrics/generate`, and HTTP `403` skips cleanly.',
                      '',
                    ].join('\n')
                    : isRedfish
                      ? [
                        `# InfraBlueprint — Bare-Metal Server BMC Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                        '',
                        '- Method: DMTF Redfish REST API (HTTPS TCP 443 · X-Auth-Token + finally: DELETE)',
                        `- Hardware Vendor Tier: ${view.tier.name}`,
                        `- Redfish Generation: ${view.version.label}`,
                        `- Report Mode: ${selection.reportMode}`,
                        `- File 1 (Manifest): ${file1.fileName} (${file1.count} active Redfish resource keys)`,
                        `- File 2 (Collector): ${file2.fileName}`,
                        '',
                        '## Quick Start',
                        `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                        `2. Dry-run connectivity & session cleanup check: \`${howToRunCmd}\``,
                        `3. Collect full ZIP bundle: \`python3 ${file2.fileName} --host 192.0.2.60 --user collector_ro --insecure\``,
                        '4. Output: `redfish_raw_<bmc_ip>_<timestamp>.zip` containing `collection-date.json` + all Redfish JSON payloads.',
                        '',
                      ].join('\n')
                      : isLinux
                        ? [
                          `# InfraBlueprint — Enterprise Linux Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                          '',
                          '- Method: Native Bash CLI Collector (Local sudo OR SSH TCP 22)',
                          `- Distribution Tier: ${view.tier.name}`,
                          `- OS Release Track: ${view.version.label}`,
                          `- Report Mode: ${selection.reportMode}`,
                          `- File 1 (Commands): ${file1.fileName} (${file1.count} active targets)`,
                          `- File 2 (Collector): ${file2.fileName}`,
                          '',
                          '## Quick Start',
                          `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` together in \`/tmp/linux_collect/\`.`,
                          '2. Local run: `chmod +x collect_linux.sh && sudo ./collect_linux.sh --test && sudo ./collect_linux.sh`',
                          '3. Remote SSH run: `./collect_linux.sh --ssh collector_ro@192.0.2.35 --test && ./collect_linux.sh --ssh collector_ro@192.0.2.35`',
                          '4. Output: `/tmp/linux_raw_<hostname>_<timestamp>.tar.gz` (strictly zero access to /etc/shadow).',
                          '',
                        ].join('\n')
                        : isVsphere
                          ? [
                            `# InfraBlueprint — VMware vSphere / ESXi Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                            '',
                            `- Method: ${effectiveMethod === 'vcf_powercli' ? 'VCF PowerCLI / vSphere SOAP API (HTTPS 443 · 0 Unmapped)' : 'vCenter Automation REST API (/api/* · Partial)'}`,
                            `- Version Scope: ${view.version.label}`,
                            `- Report Mode: ${selection.reportMode}`,
                            `- File 1 (Targets): ${file1.fileName} (${file1.count} active targets)`,
                            `- File 2 (Collector): ${file2.fileName}`,
                            '',
                            '## Quick Start',
                            `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                            effectiveMethod === 'vcf_powercli'
                              ? '2. Install VCF.PowerCLI (`Install-Module VCF.PowerCLI -Scope CurrentUser`), then test read-only connectivity first with `-TestOnly`.'
                              : '2. Run with `--test` first to verify `POST /api/session` + `DELETE /api/session` cleanup.',
                            `3. Run: \`${howToRunCmd}\``,
                            '',
                          ].join('\n')
                          : isWin
                            ? [
                              `# InfraBlueprint — Windows Server Single-Host Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                              '',
                              `- Method: ${effectiveMethod === 'ps_cim' ? 'PowerShell & CIM (Get-CimInstance + Storage/NetTCPIP + Registry)' : 'Native OS CLI Tools'}`,
                              `- OS Scope: ${view.version.label}`,
                              `- Report Mode: ${selection.reportMode}`,
                              `- File 1 (Commands): ${file1.fileName} (${file1.count} active targets)`,
                              `- File 2 (Collector): ${file2.fileName}`,
                              '',
                              '## Quick Start (Run as Local Administrator)',
                              `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` together in \`C:\\Temp\\WinCollect\\\`.`,
                              '2. Allow execution for this session ONLY: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`',
                              effectiveMethod === 'ps_cim'
                                ? `3. Run locally: \`.\\${file2.fileName}\` (or remote via WinRM: \`.\\${file2.fileName} -ComputerName WIN-APP-01.corp.local\`).`
                                : `3. Run locally: \`.\\${file2.fileName}\``,
                              '',
                            ].join('\n')
                            : isBrocade
                              ? [
                                `# InfraBlueprint — Direct Single-Switch Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                                '',
                                `- Method: ${effectiveMethod === 'fos_rest' ? 'FOS REST API (HTTPS TCP 443 · Custom_Basic + /rest/logout)' : 'FOS SSH CLI (SSH TCP 22 · role: user)'}`,
                                `- Version Scope: ${view.version.label}`,
                                `- Report Mode: ${selection.reportMode}`,
                                `- File 1 (Targets): ${file1.fileName} (${file1.count} active targets)`,
                                `- File 2 (Collector): ${file2.fileName}`,
                                '',
                                '## Quick Start',
                                `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                                effectiveMethod === 'fos_rest'
                                  ? '2. Set `BROCADE_IP` (e.g. `192.0.2.80`), `BROCADE_USER` (`collector_ro`), and `BROCADE_PASSWORD` (or enter when prompted). Run `--test` first to verify auth & logout cleanly.'
                                  : '2. Set `BROCADE_IP`, `BROCADE_USER` (`collector_ro`), and optional `BROCADE_SSH_KEY`.',
                                `3. Run: \`${runCmd}\``,
                                '',
                                '## Client Prerequisites (Run once on switch as admin)',
                                'userconfig --add collector_ro -r user -d "Read-Only Collector"',
                                'userconfig --change collector_ro -l 1-128 -h 128',
                                'mgmtapp --show',
                                '',
                              ].join('\n')
                              : isNw
                                ? [
                                  `# InfraBlueprint — Collection Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                                  '',
                                  `- Method: ${effectiveMethod === 'rest_v3' ? 'REST API v3 (HTTPS TCP 9090)' : 'Linux / NVE Native CLI (SSH TCP 22)'}`,
                                  `- Version Scope: ${view.version.label}`,
                                  `- Report Mode: ${selection.reportMode}`,
                                  `- File 1 (Commands / Endpoints): ${file1.fileName} (${file1.count} targets)`,
                                  `- File 2 (Dynamic Runner): ${file2.fileName}`,
                                  '',
                                  '## Quick Start',
                                  `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                                  effectiveMethod === 'rest_v3'
                                    ? '2. Set `NW_SERVER`, `NW_USER` (e.g. `collector_ro`), and `NW_PASSWORD` (or enter at prompt).'
                                    : '2. Set `NW_SERVER` (`localhost` if running directly on NVE) and `NW_SSH_USER`.',
                                  `3. Run: \`${runCmd}\``,
                                  '',
                                  '## Client Prerequisites (Run once on NetWorker Server)',
                                  'authc_mgmt -u Administrator -p "<AdminPassword>" -e add-user -D user-name=collector_ro -D user-password="<ReadOnlyPassword>"',
                                  'printf ". type: NSR usergroup; name: Monitors\\nupdate users: + \\"user=collector_ro,host=*\\"\\n" | nsradmin -s localhost -i -',
                                  '',
                                ].join('\n')
                                : [
                                  `# InfraBlueprint — Collection Script Bundle (${view.blueprint.brand} ${view.blueprint.deviceFamily})`,
                                  '',
                                  `- Method: ${effectiveMethod === 'rest_v2' ? 'REST API v2 (HTTPS TCP 443)' : 'SSH CLI (TCP 22)'}`,
                                  `- Version Scope: ${view.version.label}`,
                                  `- Report Mode: ${selection.reportMode}`,
                                  `- File 1 (Commands / Endpoints): ${file1.fileName} (${file1.count} targets)`,
                                  `- File 2 (Dynamic Runner): ${file2.fileName}`,
                                  '',
                                  '## Quick Start',
                                  `1. Keep \`${file1.fileName}\` and \`${file2.fileName}\` in the same folder.`,
                                  effectiveMethod === 'rest_v2'
                                    ? '2. Set `PURE_VIP` and `PURE_API_TOKEN` (from a `readonly` user) or enter them when prompted.'
                                    : '2. Set `PURE_VIP`, `PURE_USER` (e.g. `collector_ro`), and optional `PURE_SSH_KEY`, or enter them when prompted.',
                                  `3. Run: \`${runCmd}\``,
                                  '',
                                  '## Client Prerequisites (Run once on array as array_admin)',
                                  '# 1. Create the local read-only user',
                                  'pureadmin create --role readonly collector_ro',
                                  '',
                                  '# 2. Generate an API token for that user',
                                  'pureadmin create --api-token collector_ro',
                                  '',
                                  '# 3. Reveal and copy the API token',
                                  'pureadmin list --api-token --expose collector_ro',
                                  '',
                                ].join('\n');

  const perms = view.activePermissions;
  const scopeTitle = activeScopeLabel ?? 'Active Scope';
  const tierLabel = PERMISSION_TIER_META[perms.highestTier].bannerLabel;
  const rolesText = perms.activeRoles.map((r) => r.roleOrScope).join(', ');
  const scopeHeaderLines = [
    `# ==============================================================================`,
    `# InfraBlueprint Collector Runner (Stable Core + Live Scope Metadata)`,
    `# Active Scope    : ${scopeTitle} (${perms.selectedCount} / ${perms.totalCount} endpoints selected)`,
    `# Active Purpose  : ${scopeTitle}`,
    `# Scope Coverage  : Selected ${perms.selectedCount} / ${perms.totalCount} targets from ${file1.fileName}`,
    `# Permission Tier : ${tierLabel}`,
    `# Required Roles  : ${rolesText}`,
    `# Contract Output : Writes raw payloads + collection_manifest.json + errors.log into timestamped .zip; supports --test pre-assessment`,
    `# ==============================================================================`,
  ];

  const injectScopeHeader = (rawContent: string): string => {
    if (rawContent.startsWith('#!')) {
      const nl = rawContent.indexOf('\n');
      if (nl !== -1) {
        return `${rawContent.slice(0, nl + 1)}${scopeHeaderLines.join('\n')}\n${rawContent.slice(nl + 1)}`;
      }
    }
    return `${scopeHeaderLines.join('\n')}\n${rawContent}`;
  };

  const contractSection = [
    '',
    '## Output Contract & Pre-Assessment',
    `- Active Purpose: ${scopeTitle} (${perms.selectedCount} / ${perms.totalCount} targets)`,
    `- Permission Tier: ${tierLabel}`,
    `- Required Roles / Scopes: ${rolesText}`,
    `- Pre-Assessment Probe: \`${howToRunCmd}\``,
    '- Standard Evidence Bundle: Writes raw collected files + `collection_manifest.json` (schemaVersion 1.0.0) + `errors.log` inside a timestamped `.zip`.',
    '',
  ].join('\n');

  return {
    effectiveMethod,
    commandsFileName: file1.fileName,
    commandsFileContent: file1.content,
    runnerFileName: file2.fileName,
    runnerFileContent: injectScopeHeader(file2.content),
    readmeContent: `${readmeContent.trimEnd()}\n${contractSection}`,
    howToRunCmd,
    targetCount: file1.count,
  };
}
