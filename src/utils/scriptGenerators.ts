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

function buildCommandsFileContent(
  view: ResolvedBlueprintView,
  selection: SelectionState,
  effectiveMethod: CollectionMethodId,
  preset: ScriptPresetId,
): { fileName: string; content: string; count: number } {
  const bp = view.blueprint;
  const isRest = effectiveMethod === 'rest_v2' || effectiveMethod === 'rest_v3';
  const isNw = preset === 'nw_rest_v3' || preset === 'nw_ssh_cli';
  let lines: string[] = [];

  const formatLine = (cmd: CollectionCommand, pathStr: string) => {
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

  const fileName = isNw
    ? effectiveMethod === 'rest_v3'
      ? 'nw_endpoints.txt'
      : 'nw_cli_commands.txt'
    : effectiveMethod === 'rest_v2'
      ? 'pure_endpoints.txt'
      : 'pure_cli_commands.txt';

  const formatDesc =
    effectiveMethod === 'rest_v2'
      ? 'output_filename|rest_v2_endpoint_suffix'
      : effectiveMethod === 'rest_v3'
        ? 'output_filename|nwrestapi_v3_global_suffix'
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
    (view.blueprint.id === 'dell-networker'
      ? effectiveMethod === 'ssh_cli'
        ? 'nw_ssh_cli'
        : 'nw_rest_v3'
      : effectiveMethod === 'ssh_cli'
        ? 'pure_ssh_cli'
        : 'pure_rest_v2');

  const file1 = buildCommandsFileContent(view, selection, effectiveMethod, preset);
  const file2 =
    preset === 'nw_rest_v3'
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
        : `pwsh -File .\\${file2.fileName}`;

  const isNw = preset === 'nw_rest_v3' || preset === 'nw_ssh_cli';
  const howToRunCmd = isNw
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

  const readmeContent = isNw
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
