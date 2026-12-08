# Device Blueprint: Arista 7000 Series Switches (EOS 4.33 / 4.32 / 4.31 / 4.29)

> **Schema Version:** `1.0` | **Blueprint ID:** `arista-7000-eos` | **Domain:** `Network & SAN Switches`
>
> **Verification Status:** `official-verified` *(Arista EOS User Manual, Arista eAPI Command API Reference, Arista EOS Software Lifecycle Policy — exact late-2026 minor maintenance dates flagged where live verification is required)*
>
> **Scope:** Single Arista EOS Switch (Leaf / Spine / Campus) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Network & SAN Switches`
* **Step 2 — Brand:** `Arista Networks`
* **Step 3 — Device Model / Series:**
  1. **7050X / 7060X / 7280R3 Series (Data Center Leaf / Spine):** `DCS-7050SX3-48YC8`, `DCS-7060DX5-64S`, `DCS-7280SR3-48YC8` *(High-density 25G/100G/400G data center leaf/spine switches)*.
  2. **7500R3 / 7800R3 Series (Modular Core / Spine):** `DCS-7504R3`, `DCS-7508R3`, `DCS-7808R3` *(Modular chassis with Supervisors, Fabric Modules, and Line Cards)*.
  3. **720XP / 722XP Series (Enterprise Campus PoE Access):** `CCS-720XP-48Y6`, `CCS-720XP-48ZC2` *(Campus PoE+/UPoE access switches running identical EOS)*.
  4. **vEOS / cEOS (Virtual / Container EOS):** Lab and cloud-edge virtual switches running identical eAPI/CLI schemas.

* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | eAPI Support | Deployment Support | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- | :--- |
| **EOS 4.33.x / 4.34.x** *(Canonical Base)* | **Current Flagship** | eAPI JSON-RPC (`v1`) + gNMI | All 7000 / 720XP / vEOS | Single binary image across all platforms; full `show ... \| json` and eAPI `/command-api` parity. *[Needs Official Doc Verification for exact latest 4.3x minor train & EOS date]* |
| **EOS 4.32.x (M-Release)** | **Recommended Enterprise** | eAPI JSON-RPC (`v1`) + gNMI | All 7000 / 720XP / vEOS | Widely deployed maintenance release; identical core `show` JSON schemas to 4.33+. |
| **EOS 4.31.x / 4.30.x** | **Supported / Aging** | eAPI JSON-RPC (`v1`) | All 7000 / 720XP | Stable enterprise track; identical eAPI `/command-api` behavior. *[Needs Official Doc Verification for exact EOS date]* |
| **EOS 4.29.x & Older** *(e.g. `4.28`, `4.27`)* | **Approaching / Past EOS** | eAPI JSON-RPC (`v1`) | Legacy 7050X / 7280R | **Amber/Red Lifecycle Alert:** Verify exact End of Software Support against Arista Lifecycle Matrix; flag immediately for EOS upgrade. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 Arista eAPI (JSON-RPC over HTTPS TCP 443)`** — *Preferred & fastest method; executes read-only `show` commands over `POST /command-api` and returns clean, native structured JSON.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 SSH CLI (TCP 22 — Native | json)`** — *Universal fallback when `management api http-commands` is disabled (default out-of-the-box).* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 Arista CloudVision Portal (CVP Web UI)`** — *Manual visual verification & inventory CSV export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `arista`
* **`cpeProduct`:** `eos`
* **`endoflifeSlug`:** `null` *(Track via Master DB from Arista EOS Software Lifecycle & Hardware End-of-Sale Bulletins)*
* **Device-Collected vs. External Master DB Separation:**
  * *Collected from Device:* `modelName`, `serialNumber`, `systemMacAddress`, `version` (EOS build), `architecture`, `memTotal`.
  * *Joined from External Master DB:* Hardware Model End-of-Sale/EOSL (`DCS-7050SX`, etc.), EOS Release End-of-Support Date, Arista Security Advisories (CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Sysdb State Engine & Linux Management — What We Query):**
  * **Sysdb (Publish-Subscribe State Database):** Central in-memory database holding all switch configuration and live operational state. Both **eAPI (`HTTPS TCP 443 /command-api`)** and **SSH CLI (`TCP 22`)** read directly from Sysdb.
  * **Management Interface (`Management1` in `vrf MGMT`):** Out-of-band management interface enforcing RBAC (`network-operator` / `privilege 1` read-only role).
* **Data Plane (Merchant Silicon ASICs & Front-Panel Ports — Never Touched Directly by Collector):**
  * **L2/L3 Forwarding Engine:** Handles VLANs, LACP Port-Channels, **MLAG** (Multi-Chassis Link Aggregation active-active HA), **EVPN-VXLAN** fabric overlays, VRFs, and BGP/OSPF routing.
  * **Optical Transceivers (SFP28/QSFP28/QSFP-DD):** Physical optics reporting DOM Tx/Rx power and temperature directly into Sysdb.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```text
[ TOP — COLLECTION & CONTROL PLANE ]
  Collector Jump Host (Python eAPI JSON-RPC / Bash SSH)
        │  HTTPS TCP 443 (/command-api)  OR  SSH TCP 22 (Read-Only Role)
        ▼
  Out-of-Band Management Network (vrf MGMT -> Management1)
        │
        ▼
  Arista 7000 Switch (ARISTA-LEAF-01 — EOS 4.33)
    ├── Sysdb Real-Time State Engine
    ├── eAPI JSON-RPC Server (:443/command-api) & SSH CLI (:22)
    └── Hardware Inventory, PSUs, Fans, Temp Sensors & Licenses

[ MIDDLE — L2 / HA / FABRIC LAYER ]
  VLANs & Port-Channels (LACP) ◄──► MLAG Pair (Peer-Link / Heartbeat)
                                        │
                          LLDP Neighbors & VRFs (BGP / OSPF / VXLAN)
                                        │
[ BOTTOM — PHYSICAL PORTS & OPTICAL DATA PLANE ]
  Front-Panel Ports (Ethernet1..54) ──► SFP28 / QSFP28 Transceivers (DOM)
        ├──► Uplinks to Spine Switches (100G / 400G)
        └──► Downlinks to Servers, Hypervisors & Storage Arrays (10G / 25G)
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: Arista eAPI (JSON-RPC — Preferred, HTTPS TCP 443)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<Switch_Mgmt_IP>/command-api`
  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → `Management1` interface)*
  * **Least-Privilege Role:** **`network-operator`** *(Built-in read-only EOS role — executes `show` commands only; zero `configure` or write privileges)*
  * **Auth Mechanism:** HTTP Basic Auth over HTTPS (`POST /command-api`, `Content-Type: application/json-rpc`) — stateless per request (no logout required)

#### Client Onboarding Steps (EOS CLI — ~2 Minutes)

1. SSH into `<Switch_Mgmt_IP>` as `admin` (`network-admin`).
2. Create a dedicated read-only user with role `network-operator`:
   ```text
   configure terminal
   username collector_ro role network-operator secret <StrongPass>
   ```
3. Enable eAPI over HTTPS (in the management VRF if used; disable plain HTTP):
   ```text
   management api http-commands
      protocol https
      no protocol http
      vrf MGMT
         no shutdown
      no shutdown
   end
   write memory
   ```
4. Verify eAPI is running: `show management api http-commands`.

#### 1-Minute Verification Test (`curl`)

```bash
curl -sk -u collector_ro:<PASS> -X POST "https://<Switch_IP>/command-api" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"runCmds","params":{"version":1,"cmds":["show version"],"format":"json"},"id":1}'
```
*(Expects HTTP `200 OK` with `"result": [ { "modelName": "...", "serialNumber": "...", "version": "..." } ]`.)*

### Method #2: SSH CLI Fallback (TCP 22 — Universal)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `<Switch_Mgmt_IP>`
  * **Required Port:** `SSH TCP 22`
  * **Least-Privilege Role:** `network-operator`
  * **Auth Mechanism:** SSH Key or Password (`terminal length 0` to disable paging)
* **1-Minute Test:**
  `ssh collector_ro@<Switch_IP> "show version | json"`

### Method #3: Arista CloudVision Portal (CVP — Manual Runbook)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<CVP_IP>` (`TCP 443`)
  * **Required Port:** `HTTPS TCP 443`
  * **Least-Privilege Role:** `network-operator` (Read-Only in CVP)
  * **Auth Mechanism:** Browser Login
* **Manual Runbook Checklist:** Export **Devices → Inventory (CSV)**, **Interfaces**, **MLAG Status**, and **Software Compliance** reports from CloudVision.

### Official Documentation Links

* **Arista EOS User Manual & eAPI Guide:** `https://www.arista.com/en/um-eos`
* **Arista EOS Lifecycle & End-of-Support Policy:** `https://www.arista.com/en/support/advisories-notices/end-of-support`
* **Arista Security Advisories:** `https://www.arista.com/en/support/advisories-notices/security-advisories`

## 4. Verified Commands (eAPI JSON-RPC & SSH CLI) & Unit Semantics

### Batching & VRF Rules

* **eAPI Batching:** `runCmds` accepts an array of commands (`"cmds": ["show version", "show hostname"]`), returning a matching `"result": [...]` array. For large outputs (`show interfaces`, `show interfaces transceiver detail`), send 1 command per `POST` to avoid timeouts.
* **VRF Scoping:** Append `vrf all` to IP interface and routing summary commands (`show ip interface brief vrf all`, `show ip route vrf all summary`) so management and tenant VRFs are never missed.

### Verified Read-Only EOS Commands (16 Core Commands — Identical for eAPI & SSH `| json`)

| # | Output File | EOS `show` Command | Feeds Report Sheet(s) | Scope / Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `version.json` | `show version` | Switch Summary, Vulnerabilities & EOL | `modelName`, `serialNumber`, `systemMacAddress`, `version`, `architecture`, `memTotal` (KB), `uptime` (secs) |
| 2 | `hostname.json` | `show hostname` | Switch Summary | `hostname`, `fqdn` |
| 3 | `inventory.json` | `show inventory` | Hardware & FRUs | Chassis, Supervisors, Line Cards, PSUs, Fans, and Transceiver PIDs & Serial Numbers |
| 4 | `environment_all.json` | `show system environment all` | Hardware & FRUs | PSU status/wattage, Fan RPM/status, Temperature sensors (Celsius) |
| 5 | `interfaces_status.json` | `show interfaces status` | Interfaces & Errors | Concise port table: `interfaceStatuses` (`description`, `linkStatus`, `vlanInformation`, `bandwidth` [bps], `interfaceType`) |
| 6 | `interfaces_detail.json` | `show interfaces` | Interfaces & Errors | Deep counters: `interfaceStatus`, `lineProtocolStatus`, `bandwidth`, `mtu`, `physicalAddress`, `interfaceCounters` (`fcsErrors`, `inErrors`, `outErrors`, `inDiscards`, `outDiscards`) |
| 7 | `transceivers.json` | `show interfaces transceiver detail` | Optical Transceivers (DOM) | Per-port SFP/QSFP `vendorName`, `vendorPn`, `vendorSn`, `txPower` (dBm), `rxPower` (dBm), `temperature` (C) |
| 8 | `vlans.json` | `show vlan brief` | VLANs & L2 Topology | VLAN `id`, `name`, `status` (`active`/`suspended`), `interfaces` |
| 9 | `port_channels.json` | `show port-channel summary` | Port-Channels & MLAG | Port-Channel ID (`Port-Channel10`), protocol (`lacp`), active/inactive member ports |
| 10 | `mlag.json` | `show mlag` | Port-Channels & MLAG | `state` (`active`/`disabled`), `domainId`, `localInterface`, `peerLink`, `peerLinkStatus`, `peerAddress`, `configSanity` *(shows `disabled` if MLAG unused)* |
| 11 | `lldp_neighbors.json` | `show lldp neighbors detail` | Neighbors (LLDP) | Local interface, `systemName`, `neighborPortId`, `managementAddresses`, `systemDescription` |
| 12 | `ip_interfaces.json` | `show ip interface brief vrf all` | L3 Routing & VRFs | Interface (`Vlan10`, `Ethernet1`, `Loopback0`, `Management1`), `vrf`, `interfaceAddress.ipAddr.address`, `lineProtocolStatus` |
| 13 | `vrf_list.json` | `show vrf` | L3 Routing & VRFs | Configured VRFs (`name`, `routeDistinguisher`, `protocols`, `interfaces`) |
| 14 | `ip_route_summary.json` | `show ip route vrf all summary` | L3 Routing & VRFs | Route counts per protocol (connected/static/BGP/OSPF) per VRF |
| 15 | `bgp_summary.json` | `show ip bgp summary vrf all` | L3 Routing & VRFs | BGP ASN, Router ID, peer states (`Established`/`Idle`) *(optional — empty if BGP unused)* |
| 16 | `vxlan_vtep.json` | `show interfaces vxlan 1` | VLANs & L2 Topology | VXLAN VTEP source interface & VNI-to-VLAN mappings *(optional — empty if VXLAN unused)* |

### Unit Semantics Reference

* **Port Bandwidth (`interfaces_detail.json`):** `bandwidth` is in **bits per second (`bps`)** (e.g., `25000000000` = 25 Gbps; divide by $10^9$ for Gbps).
* **Memory (`version.json`):** `memTotal` is in **KB** (divide by $1024^2$ for GiB).
* **Optical Power (`transceivers.json`):** `txPower` / `rxPower` are in **dBm** (negative values like `-2.1 dBm` are normal).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Arista EOS eAPI JSON-RPC schemas using RFC 5737 test IP `192.0.2.254` and generic hostnames.

### `version.json` (`show version` via eAPI)

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": [
    {
      "modelName": "DCS-7050SX3-48YC8",
      "serialNumber": "JPE26410099",
      "systemMacAddress": "00:1c:73:10:20:01",
      "version": "4.33.1F",
      "architecture": "x86_64",
      "memTotal": 8154220,
      "uptime": 12441600.0
    }
  ]
}
```

### Edge Case — `mlag_disabled.json` (Valid HTTP `200 OK` When MLAG Is Not Configured)

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": [
    {
      "state": "disabled",
      "domainId": "",
      "peerLink": "",
      "peerLinkStatus": "down"
    }
  ]
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    SW(("Switch Summary\n[PK: serialNumber / hostname]\nversion.json + hostname.json"))
    HW(("Hardware & FRUs\n[FK: serialNumber]\ninventory.json + environment_all.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: modelName + version]"))

    INT(("Interfaces & Errors\n[PK: interface]\ninterfaces_status.json + interfaces_detail.json"))
    SFP(("Optical Transceivers\n[FK: interface]\ntransceivers.json"))
    NBR(("Neighbors LLDP\n[FK: local_interface]\nlldp_neighbors.json"))
    VLAN(("VLANs & VXLAN\n[PK: vlan_id]\nvlans.json + vxlan_vtep.json"))
    MLAG(("Port-Channels & MLAG\n[PK: port_channel]\nport_channels.json + mlag.json"))
    L3(("L3 Routing & VRFs\n[PK: vrf / interface]\nip_interfaces.json + vrf_list.json"))

    SW -->|serialNumber| HW
    SW -.->|modelName + version| EOL
    SW -->|hostname| INT
    SW -->|hostname| VLAN
    SW -->|hostname| MLAG
    SW -->|hostname| L3
    INT -->|interface| SFP
    INT -->|local_interface| NBR
    INT -->|member| MLAG
```

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Switch Summary | Identity | Switch Hostname | `result[0].hostname` | `hostname.json` | Text | `[WHAT]` Switch configured hostname `[WHY]` Primary network asset identifier `[RULE]` Direct string | — |
| Switch Summary | Identity | Hardware Model | `result[0].modelName` | `version.json` | Text | `[WHAT]` Arista hardware SKU (`DCS-7050SX3-48YC8`) `[WHY]` Hardware refresh & EOSL lookup `[RULE]` Direct string | Vulnerabilities & EOL |
| Switch Summary | Identity | Serial Number | `result[0].serialNumber` | `version.json` | Text | `[WHAT]` Unique chassis serial number `[WHY]` Primary asset & support contract key `[RULE]` Direct string | — |
| Switch Summary | Identity | EOS Version | `result[0].version` | `version.json` | Text | `[WHAT]` Running Arista EOS software release (`4.33.1F`) `[WHY]` Lifecycle & CVE correlation `[RULE]` Direct string | Vulnerabilities & EOL |
| Interfaces & Errors | Port Identity | Interface Name | `result[0].interfaces.*` (key) | `interfaces_detail.json` | Text | `[WHAT]` Port identifier (`Ethernet1`, `Port-Channel10`) `[WHY]` Primary port join key `[RULE]` Dictionary key | Optical Transceivers (DOM) |
| Interfaces & Errors | Port State | Link Status | `result[0].interfaces.*.interfaceStatus` | `interfaces_detail.json` | Status | `[WHAT]` `connected` / `notconnect` / `disabled` `[WHY]` Active vs available port utilization `[RULE]` Direct enum | — |
| Interfaces & Errors | Port State | Bandwidth (bps) | `result[0].interfaces.*.bandwidth` | `interfaces_detail.json` | bps (Raw) | `[WHAT]` Negotiated port speed in bps `[WHY]` Bandwidth & bottleneck audit `[RULE]` Raw integer bps (`÷ 10^9 = Gbps`) | — |
| Interfaces & Errors | Error Counters | FCS / CRC Errors | `result[0].interfaces.*.interfaceCounters.fcsErrors` | `interfaces_detail.json` | Count | `[WHAT]` Layer-1/2 frame CRC errors `[WHY]` Detects bad fiber cables or failing optics `[RULE]` Direct integer; flag `> 0` | — |
| Optical Transceivers (DOM) | Optical Health | Tx Power (dBm) | `result[0].interfaces.*.txPower` | `transceivers.json` | dBm | `[WHAT]` Optical transmit light level `[WHY]` Detects degrading SFP/QSFP lasers `[RULE]` Float dBm | — |
| Optical Transceivers (DOM) | Optical Health | Rx Power (dBm) | `result[0].interfaces.*.rxPower` | `transceivers.json` | dBm | `[WHAT]` Optical receive light level `[WHY]` Detects dirty/bent fiber before link drop `[RULE]` Float dBm | — |
| VLANs & L2 Topology | VLAN | VLAN ID | `result[0].vlans.*` (key) | `vlans.json` | Integer | `[WHAT]` 802.1Q VLAN ID (`1`–`4094`) `[WHY]` L2 segmentation & migration mapping `[RULE]` Dictionary key | — |
| Port-Channels & MLAG | MLAG | MLAG State | `result[0].state` | `mlag.json` | Status | `[WHAT]` `active` / `disabled` / `inactive` `[WHY]` Validates dual-switch active-active HA `[RULE]` Direct enum | — |
| Neighbors (LLDP) | Topology | Neighbor System Name | `result[0].lldpNeighbors.*.lldpNeighborInfo[].systemName` | `lldp_neighbors.json` | Text | `[WHAT]` Connected peer switch or server name `[WHY]` Automated physical topology mapping `[RULE]` Direct string | — |
| L3 Routing & VRFs | VRF | VRF Name | `result[0].vrfs.*` (key) | `vrf_list.json` | Text | `[WHAT]` Configured VRF (`default`, `MGMT`, tenant) `[WHY]` L3 routing segmentation map `[RULE]` Dictionary key | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | EOS / Hardware EOSL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Arista End-of-Support date `[WHY]` Switch refresh & EOS upgrade planning `[RULE]` Join on `modelName` + `version` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: Arista eAPI JSON-RPC (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`arista_commands.txt`):** Dynamically synced to selected report sheets (`output_filename|eos_show_command|optional_bool`):
```text
version.json|show version|false
hostname.json|show hostname|false
inventory.json|show inventory|false
environment_all.json|show system environment all|false
interfaces_status.json|show interfaces status|false
interfaces_detail.json|show interfaces|false
transceivers.json|show interfaces transceiver detail|true
vlans.json|show vlan brief|false
port_channels.json|show port-channel summary|true
mlag.json|show mlag|true
lldp_neighbors.json|show lldp neighbors detail|true
ip_interfaces.json|show ip interface brief vrf all|false
vrf_list.json|show vrf|false
ip_route_summary.json|show ip route vrf all summary|false
bgp_summary.json|show ip bgp summary vrf all|true
vxlan_vtep.json|show interfaces vxlan 1|true
```
* **File 2 (`collect_arista_eapi.py`):**
  * Python 3 stdlib only (`urllib.request`, `base64`, `ssl`, `json`, `zipfile`, `getpass`).
  * CLI flags: `--host <Switch_IP>`, `--port 443`, `--commands arista_commands.txt`, `--test` *(runs `show version` only)*.
  * Sends each command via `POST /command-api` (`jsonrpc: 2.0`, `method: runCmds`, `format: json`), logs optional command errors cleanly into `collection_manifest.json`, writes UTC `collection-date.json`, and zips all outputs into `arista_eos_raw_<host>_<timestamp>.zip`.

### Method #2: SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`arista_cli_commands.txt`):** `output_filename|eos_show_command`.
* **File 2 (`collect_arista_ssh.sh`):** Loops File 1 via SSH, prepends `terminal length 0`, appends `| json`, and zips the outputs.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| :--- | :--- | :--- | :--- |
| **1** | **Type B** *(Service Disabled)* | **eAPI (`management api http-commands`) Is Disabled by Default** | Fresh Arista switches reject `/command-api` until `management api http-commands` is enabled in the management VRF. Always probe with `--test` and fall back to SSH CLI (`\| json`). |
| **2** | **Type A** *(VRF Scope)* | **Omitting `vrf all` Silently Hides `MGMT` & Tenant VRFs** | `show ip interface brief` and `show ip route summary` default to `vrf default` only. Always append `vrf all`. |
| **3** | **Type C** *(Object Map Shape)* | **Interfaces & VLANs Are JSON Dictionaries (Not Arrays `[]`)** | Arista eAPI returns `interfaces` and `vlans` as JSON maps keyed by interface/VLAN name (`{"Ethernet1": {...}}`). Iterate `.items()` cleanly. |
| **4** | **Type B** *(CLI Paging Hang)* | **SSH CLI Hangs at `--More--` Without `terminal length 0`** | Large outputs like `show interfaces` will stall SSH automation unless `terminal length 0` is sent first. |
| **5** | **Type D** *(Units)* | **`bandwidth` in Decimal `bps` & `memTotal` in `KB`** | Divide `bandwidth` by $10^9$ for Gbps (not $1024^3$) and `memTotal` by $1024^2$ for GiB. |
| **6** | **Type B** *(Optional Features)* | **Unconfigured VXLAN / BGP Commands Return JSON-RPC Error** | Running `show interfaces vxlan 1` on a switch without VXLAN returns a JSON-RPC error object. Mark feature-specific commands as optional so the collector logs and continues. |