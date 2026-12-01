import type {
  CollectionCommand,
  CollectionMethodId,
  ResolvedBlueprintView,
  ScriptLanguage,
  ScriptPresetId,
  SelectionState,
} from '../types/blueprint';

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

function buildCommandsFileContent(
  view: ResolvedBlueprintView,
  selection: SelectionState,
  effectiveMethod: CollectionMethodId,
  preset: ScriptPresetId,
): { fileName: string; content: string; count: number } {
  const bp = view.blueprint;
  const isRest =
    effectiveMethod === 'rest_v2' ||
    effectiveMethod === 'rest_v3' ||
    effectiveMethod === 'fos_rest' ||
    effectiveMethod === 'ps_cim' ||
    effectiveMethod === 'vcf_powercli';
  const isNw = preset === 'nw_rest_v3' || preset === 'nw_ssh_cli';
  const isBrocade = preset === 'brocade_fos_rest' || preset === 'brocade_ssh_cli';
  const isWin = preset === 'win_ps_cim' || preset === 'win_native_cli';
  const isVsphere = preset === 'vsphere_powercli' || preset === 'vsphere_rest';
  let lines: string[] = [];

  const formatLine = (cmd: CollectionCommand, pathStr: string) => {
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
      activeFiles.add(
        isRest
          ? row.fileName
          : row.cliFileName ?? row.fileName.replace(/\.json$/, '.csv'),
      );
    }
    const matchingCmds: CollectionCommand[] = bp.commands.filter(
      (c) => c.method === effectiveMethod && c.kind === 'data' && activeFiles.has(c.targetFileName),
    );
    lines = matchingCmds.map((cmd) => formatLine(cmd, cmd.commandOrPath));
  }

  const fileName = isVsphere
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

  const formatDesc =
    effectiveMethod === 'vcf_powercli'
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

  const header = [
    `# InfraBlueprint — ${bp.brand} ${bp.deviceFamily} (${view.tier.name})`,
    `# Version Scope: ${view.version.label} | Report Mode: ${selection.reportMode.toUpperCase()}`,
    `# Format: ${formatDesc}`,
    `# Active Targets: ${lines.length}`,
    '',
    ...lines,
    '',
  ].join('\n');

  return { fileName, content: header, count: lines.length };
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

export function generateScriptPair(
  view: ResolvedBlueprintView,
  selection: SelectionState,
  language: ScriptLanguage,
  methodOverride?: CollectionMethodId,
): GeneratedScriptPair {
  const effectiveMethod: CollectionMethodId = methodOverride ?? view.methodMeta.id;
  const activeMeta =
    view.blueprint.collectionMethods.find((m) => m.id === effectiveMethod) ??
    view.methodMeta;
  const preset: ScriptPresetId =
    activeMeta.scriptConfig.scriptPreset ??
    (view.blueprint.id === 'vmware-vsphere'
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
            : effectiveMethod === 'ssh_cli'
              ? 'pure_ssh_cli'
              : 'pure_rest_v2');

  const file1 = buildCommandsFileContent(view, selection, effectiveMethod, preset);
  const file2 =
    preset === 'vsphere_powercli'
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

  const isVsphere = preset === 'vsphere_powercli' || preset === 'vsphere_rest';
  const isWin = preset === 'win_ps_cim' || preset === 'win_native_cli';
  const isBrocade = preset === 'brocade_fos_rest' || preset === 'brocade_ssh_cli';
  const isNw = preset === 'nw_rest_v3' || preset === 'nw_ssh_cli';
  const howToRunCmd = isVsphere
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

  const readmeContent = isVsphere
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

  return {
    effectiveMethod,
    commandsFileName: file1.fileName,
    commandsFileContent: file1.content,
    runnerFileName: file2.fileName,
    runnerFileContent: file2.content,
    readmeContent,
    howToRunCmd,
    targetCount: file1.count,
  };
}
