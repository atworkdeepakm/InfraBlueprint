# Device Blueprint: Cisco Nexus 9000 Series (NX-OS 10.6 / 10.5 / 10.3 / 9.3)

> **Schema Version:** `1.0` | **Blueprint ID:** `cisco-nexus-9000` | **Domain:** `Network & SAN Switches`
>
> **Verification Status:** `official-verified` *(Cisco Nexus 9000 NX-OS Programmability Guide — NX-API CLI JSON-RPC, NX-OS Command Reference, Cisco NX-OS Release & Lifecycle Matrix)*
>
> **Scope:** Single Nexus Switch — Standalone NX-OS Mode *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Network & SAN Switches`
* **Step 2 — Brand:** `Cisco Systems`
* **Step 3 — Device Model / Series:**
  1. **Nexus 9300 Series (Fixed Leaf / ToR):** `N9K-C93180YC-FX3`, `N9K-C9336C-FX2`, `N9K-C9364C-GX`, `N9K-C93240YC-FX2` *(10G/25G/40G/100G/400G Top-of-Rack leaf switches)*.
  2. **Nexus 9500 / 9800 Series (Modular Spine / Core):** `N9K-C9504`, `N9K-C9508`, `N9K-C9804`, `N9K-C9808` *(Modular chassis with Supervisors, Fabric Modules, and Line Cards)*.
  3. **Nexus 3000 Series (Legacy / Low-Latency ToR):** `N3K-C3172PQ`, `N3K-C3548P` *(Shares NX-OS CLI/NX-API mechanics; verify EOSL status)*.
* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | NX-API Support | Deployment Support | Version Delta / Lifecycle Notes |
| --- | --- | --- | --- | --- |
| **NX-OS 10.6(x)M** *(e.g. `10.6(4)M`)* *(Canonical Base)* | **Current Flagship** | NX-API JSON-RPC + REST (DME) | Nexus 9300 / 9500 / 9800 | Current flagship maintenance release; full JSON-RPC (`cli_show`) parity and modern Smart Licensing / telemetry. |
| **NX-OS 10.5(x)M** *(e.g. `10.5(6)M`)* | **Recommended Active** | NX-API JSON-RPC + REST (DME) | Nexus 9300 / 9500 / 9800 | Widely deployed enterprise maintenance track; identical `show` JSON schemas to 10.6. |
| **NX-OS 10.3(x)M / 10.4(x)M** | **Active Extended / LTS** | NX-API JSON-RPC + REST (DME) | Nexus 9300 / 9500 | Stable enterprise track; verify Cisco Security Advisories (including Oct 2026 NX-API CVEs) against exact build. |
| **NX-OS 9.3(x)** *(e.g. `9.3(16)`)* | **Legacy / Approaching EOSL** | NX-API JSON-RPC (`cli_show`) | Legacy 9300 / 9500 / 3000 | **Amber/Red Lifecycle Alert:** Legacy 32-bit/64-bit transition track; minor JSON key differences on older `9.3(x)` builds (e.g., `kickstart_ver_str` vs `nxos_ver_str`). |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 NX-API CLI (JSON-RPC over HTTPS TCP 443)`** — *Preferred when `feature nxapi` is enabled; executes standard read-only `show` commands and returns structured JSON natively.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 SSH CLI (TCP 22 — Native `| json` & Text)`** — *Universal fallback when `feature nxapi` is disabled (default out-of-the-box).* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 Cisco Nexus Dashboard / NX-API Sandbox (Web UI)`** — *Manual visual verification only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `cisco`
* **`cpeProduct`:** `nx-os`
* **`endoflifeSlug`:** `null` *(Track via Master DB from Cisco End-of-Life & PSIRT Security Advisories)*
* **Device-Collected vs. External Master DB Separation:**
  * *Collected from Device:* `chassis_id` (Model), `proc_board_id` (Serial Number), `nxos_ver_str`, `bios_ver_str`, `module_type[]`.
  * *Joined from External Master DB:* Hardware Chassis/Line-Card End-of-Sale/EOSL, NX-OS Release EOS Date, Cisco PSIRT CVE Advisories (e.g., NX-API / BGP / VXLAN CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management & Metadata — What We Query):**
  * **Supervisor / Management Plane (`mgmt0` in `vrf management`):** Runs NX-OS kernel, **NX-API HTTPS Server (`TCP 443`)**, **SSH Daemon (`TCP 22`)**, AAA/RBAC (`network-operator` read-only role), routing protocols (BGP/OSPF), and vPC control plane.
* **Data Plane (High-Speed Packet Forwarding — Never Touched Directly by Collector):**
  * **ASICs & Front-Panel Ports (`Ethernet1/1`..`1/54`):** Hardware-accelerated L2 switching (VLANs, MAC table, STP, Port-Channels, vPC) and L3 routing (SVIs, VRFs, VXLAN EVPN).
  * **Optical Transceivers (SFP+/SFP28/QSFP28/QSFP-DD):** Physical fiber/DAC links carrying Digital Optical Monitoring (DOM) Tx/Rx power and temperature telemetry.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & CONTROL PLANE ]
  Collector Jump Host (Python NX-API JSON-RPC / Bash SSH)
        │  HTTPS TCP 443 (/ins)  OR  SSH TCP 22 (network-operator)
        ▼
  Out-of-Band Management Network (vrf management -> mgmt0)
        │
        ▼
  Cisco Nexus 9000 Switch (NX9K-LEAF-01 — NX-OS 10.6)
    ├── NX-API JSON-RPC Engine (:443/ins) & SSH CLI (:22)
    ├── Chassis, Modules, PSUs, Fans, Smart Licenses & Features
    └── L3 Control Plane (VRFs, SVIs, Routing Tables, BGP/OSPF)

[ MIDDLE — L2 / FABRIC & REDUNDANCY LAYER ]
  VLANs & MAC Address Table ◄──► Port-Channels & vPC Domain (Peer-Link / Peer-Keepalive)
                                       │
                                  LLDP / CDP Neighbors
                                       │
[ BOTTOM — PHYSICAL HARDWARE & OPTICAL DATA PLANE ]
  Front-Panel Ethernet Ports (Ethernet1/1..1/54) ──► SFP28 / QSFP28 Optical Transceivers (DOM)
        ├──► Uplinks to Spine Switches (100G / 400G)
        └──► Downlinks to Bare-Metal Servers / ESXi / Storage Arrays (10G / 25G)
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: NX-API CLI (JSON-RPC — Preferred, HTTPS TCP 443)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<Switch_Mgmt_IP>/ins`
  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → `mgmt0` interface)*
  * **Least-Privilege Role:** `network-operator` *(Built-in read-only NX-OS RBAC role — executes `show` commands only; zero config/write privileges)*
  * **Auth Mechanism:** HTTP Basic Auth over HTTPS (`POST /ins`, `Content-Type: application/json-rpc`) — stateless per request (no logout required)

#### Client Onboarding Steps (NX-OS CLI — ~2 Minutes)

1. SSH into `<Switch_Mgmt_IP>` as `admin` (`network-admin`).
2. Create a dedicated read-only user with role `network-operator`:
   ```
   configure terminal
   username collector_ro password <StrongPass> role network-operator
   ```
3. Enable NX-API over HTTPS (disable HTTP if enabled):
   ```
   feature nxapi
   nxapi https port 443
   no nxapi http
   end
   copy running-config startup-config
   ```
4. Verify NX-API is listening: `show nxapi`.

#### 1-Minute Verification Test (`curl`)

```
curl -sk -u collector_ro:<PASS> -X POST "https://<Switch_IP>/ins" \
  -H "Content-Type: application/json-rpc" \
  -d '[{"jsonrpc":"2.0","method":"cli","params":{"cmd":"show version","version":1},"id":1}]'
```
*(Expects HTTP `200 OK` with `"result": { "body": { "nxos_ver_str": "..." } }`.)*

### Method #2: SSH CLI Fallback (TCP 22 — Universal)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `<Switch_Mgmt_IP>`
  * **Required Port:** `SSH TCP 22`
  * **Least-Privilege Role:** `network-operator`
  * **Auth Mechanism:** SSH Key or Password (`terminal length 0` to disable paging)
* **1-Minute Test:**
  `ssh collector_ro@<Switch_IP> "show version | json"`

### Method #3: Nexus Dashboard / NX-API Sandbox (Manual Runbook)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<Switch_Mgmt_IP>` (`TCP 443`)
  * **Required Port:** `HTTPS TCP 443`
  * **Least-Privilege Role:** `network-operator`
  * **Auth Mechanism:** Browser Login
* **Manual Runbook Checklist:** Enable sandbox only temporarily if needed, or export inventory/interface tables from Cisco Nexus Dashboard Fabric Controller (NDFC).

### Official Documentation Links

* **Cisco Nexus 9000 NX-OS Programmability Guide (10.x — NX-API):** `https://www.cisco.com/c/en/us/td/docs/dcn/nx-os/nexus9000/106x/programmability/`
* **Cisco Nexus 9000 Command Reference:** `https://www.cisco.com/c/en/us/support/switches/nexus-9000-series-switches/products-command-reference-list.html`
* **Cisco NX-OS Software Lifecycle & PSIRT Advisories:** `https://sec.cloudapps.cisco.com/security/center/publicationListing.x`

## 4. Verified Commands (NX-API JSON-RPC & SSH CLI) & Unit Semantics

### Batching & VRF Rules
* **JSON-RPC Batching:** You can send 1 command per `POST /ins` (safest for large outputs like `show interface` or `show mac address-table`) or small batches of 3–5 lightweight commands.
* **VRF Scoping:** Always append `vrf all` to IP interface and routing commands (`show ip interface brief vrf all`, `show ip route summary vrf all`) — otherwise NX-OS only returns the `default` VRF.

### Verified Read-Only NX-OS Commands (16 Core Commands — Identical for NX-API & SSH `| json`)

| # | Output File | NX-OS `show` Command | Feeds Report Sheet(s) | Scope / Notes |
| --- | --- | --- | --- | --- |
| 1 | `version.json` | `show version` | Switch Summary, Vulnerabilities & EOL | Hostname, `chassis_id` (Model), `proc_board_id` (Serial), `nxos_ver_str`, `bios_ver_str`, uptime, CPU/RAM |
| 2 | `inventory.json` | `show inventory` | Hardware & FRUs | Chassis, Supervisors, Line Cards, PSUs, Fans, and Transceiver PIDs & Serial Numbers (`TABLE_inv`) |
| 3 | `modules.json` | `show module` | Hardware & FRUs | Slot numbers, module type, model, operational status (`active`/`ok`), ports count |
| 4 | `environment.json` | `show environment` | Hardware & FRUs | Power supply status/wattage, fan status, temperature sensors (Celsius) |
| 5 | `licenses.json` | `show license usage` | Switch Summary, Hardware & FRUs | Installed NX-OS / Smart Licensing entitlements (`LAN_ENTERPRISE_SERVICES_PKG`, etc.) |
| 6 | `features.json` | `show feature` | Switch Summary | Enabled NX-OS features (`nxapi`, `vpc`, `lacp`, `bgp`, `ospf`, `nv overlay`, `lldp`) |
| 7 | `interfaces.json` | `show interface` | Interfaces & Errors | Admin/oper state, speed, MTU, MAC, duplex, input/output packets, **CRC / input / output errors**, discards |
| 8 | `interface_status.json` | `show interface status` | Interfaces & Errors | Concise port table: `interface`, `name` (description), `state` (`connected`/`notconnect`/`disabled`), `vlan`, `speed`, `type` |
| 9 | `transceivers.json` | `show interface transceiver details` | Optical Transceivers (DOM) | SFP/QSFP vendor, part number, serial, temperature (C), **Tx Power (dBm), Rx Power (dBm)**, alarm flags |
| 10 | `vlans.json` | `show vlan brief` | VLANs & L2 Topology | VLAN ID, name, status (`active`/`suspend`), member ports (`vlanshowplist`) |
| 11 | `port_channels.json` | `show port-channel summary` | Port-Channels & vPC | Port-channel ID (`Po10`), protocol (`LACP`/`NONE`), status (`SU`/`SD`), member Ethernet ports |
| 12 | `vpc.json` | `show vpc` | Port-Channels & vPC | vPC domain ID, peer-link status, peer-keepalive status, role (`primary`/`secondary`), consistency status, vPC member states *(empty if vPC not configured)* |
| 13 | `lldp_neighbors.json` | `show lldp neighbors detail` | Neighbors (LLDP / CDP) | Local port, neighbor chassis/system name, neighbor port ID, management IP, system description |
| 14 | `cdp_neighbors.json` | `show cdp neighbors detail` | Neighbors (LLDP / CDP) | Cisco neighbor device ID, platform, IP address, local/remote port *(complements LLDP)* |
| 15 | `ip_interfaces.json` | `show ip interface brief vrf all` | L3 Routing & VRFs | Interface (`Vlan10`, `Ethernet1/1`, `loopback0`, `mgmt0`), VRF name, IPv4 address, protocol/link status |
| 16 | `vrf_and_routes.json` | `show vrf` & `show ip route summary vrf all` | L3 Routing & VRFs | VRF names/IDs/states + route count summary per VRF (avoids dumping 100k+ BGP routes) |

### Unit Semantics Reference
* **Port Speed (`show interface`):** `eth_bw` is in **Kbps** (e.g., `25000000` = 25 Gbps; `100000000` = 100 Gbps; divide by $10^6$ for Gbps).
* **Optical Power (`show interface transceiver details`):** `tx_pwr` and `rx_pwr` are in **dBm** (logarithmic — negative values like `-2.45 dBm` are normal!).
* **Memory (`show version`):** `memory` is in **KB** (divide by $1024^2$ for GiB).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Cisco NX-OS NX-API JSON-RPC schemas using RFC 5737 test IP `192.0.2.160` and generic hostnames.

### `version.json` (`show version` via NX-API JSON-RPC)

```
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "body": {
      "host_name": "NX9K-LEAF-01",
      "chassis_id": "Nexus9000 C93180YC-FX3 Chassis",
      "proc_board_id": "FDO26410099",
      "nxos_ver_str": "10.6(4)M",
      "bios_ver_str": "05.51",
      "memory": 32826520,
      "mem_type": "kB",
      "kern_uptm_days": 118,
      "kern_uptm_hrs": 14,
      "kern_uptm_mins": 22
    }
  }
}
```

### `interface_status.json` (`show interface status` via NX-API JSON-RPC)

```
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "body": {
      "TABLE_interface": {
        "ROW_interface": [
          {
            "interface": "Ethernet1/1",
            "name": "ESXI-HOST-01_vmnic0",
            "state": "connected",
            "vlan": "trunk",
            "duplex": "full",
            "speed": "25G",
            "type": "SFP-H25GB-CU2M"
          },
          {
            "interface": "Ethernet1/49",
            "name": "UPLINK_SPINE_01",
            "state": "connected",
            "vlan": "routed",
            "duplex": "full",
            "speed": "100G",
            "type": "QSFP-100G-SR4-S"
          }
        ]
      }
    }
  }
}
```

### Edge Case — `vpc_not_configured.json` (Valid Response When `feature vpc` Is Disabled)

```
{
  "jsonrpc": "2.0",
  "id": 3,
  "error": {
    "code": -32602,
    "message": "Invalid params",
    "data": {
      "msg": "CLI execution error: % Invalid command at '^' marker (feature vpc not enabled)"
    }
  }
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```
flowchart LR
    SW(("Switch Summary\n[PK: proc_board_id / host_name]\nversion.json"))
    HW(("Hardware & FRUs\n[FK: proc_board_id]\ninventory.json + modules.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: chassis_id + nxos_ver_str]"))

    INT(("Interfaces & Errors\n[PK: interface]\ninterfaces.json + interface_status.json"))
    SFP(("Optical Transceivers\n[FK: interface]\ntransceivers.json"))
    NBR(("Neighbors LLDP/CDP\n[FK: local_interface]\nlldp_neighbors.json + cdp_neighbors.json"))

    VLAN(("VLANs\n[PK: vlanshowbr-vlanid]\nvlans.json"))
    PC(("Port-Channels & vPC\n[PK: port-channel]\nport_channels.json + vpc.json"))
    L3(("L3 Routing & VRFs\n[PK: vrf-name / intf-name]\nip_interfaces.json + vrf_and_routes.json"))

    SW -->|proc_board_id| HW
    SW -.->|chassis_id + nxos_ver_str| EOL
    SW -->|host_name| INT
    SW -->|host_name| VLAN
    SW -->|host_name| PC
    SW -->|host_name| L3

    INT -->|interface| SFP
    INT -->|local_interface| NBR
    INT -->|member_port| PC
    INT -->|vlan| VLAN
```

**Core Join Keys:**
* `version.proc_board_id` (Chassis Serial) / `version.host_name` → Root Hub Key across all sheets.
* `interfaces.interface` ↔ `interface_status.interface` ↔ `transceivers.interface` ↔ `lldp_neighbors.l_port_id`.
* `port_channels.port-channel` ↔ `vpc.vpc-ifindex`.
* `vrf.vrf_name` ↔ `ip_interfaces.vrf-name-out`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Switch Summary | Identity | Switch Hostname | `result.body.host_name` | `version.json` | Text | `[WHAT]` Switch configured hostname `[WHY]` Primary network asset identifier `[RULE]` Direct string | — |
| Switch Summary | Identity | Chassis Model | `result.body.chassis_id` | `version.json` | Text | `[WHAT]` Nexus hardware model (`C93180YC-FX3`) `[WHY]` Hardware refresh & EOSL lookup `[RULE]` Direct string | Vulnerabilities & EOL |
| Switch Summary | Identity | Chassis Serial Number | `result.body.proc_board_id` | `version.json` | Text | `[WHAT]` Unique switch serial number `[WHY]` Primary asset & SmartNet contract key `[RULE]` Direct string | — |
| Switch Summary | Identity | NX-OS Version | `result.body.nxos_ver_str` | `version.json` | Text | `[WHAT]` Running NX-OS software release `[WHY]` Lifecycle & PSIRT CVE correlation `[RULE]` Direct string; flag `9.3(x)` for EOSL | Vulnerabilities & EOL |
| Switch Summary | System Health | Total Memory (KB) | `result.body.memory` | `version.json` | KB (Raw) | `[WHAT]` Control-plane RAM installed `[WHY]` Upgrade eligibility check `[RULE]` Raw integer KB (`÷ 1048576 = GiB`) | — |
| Switch Summary | System Health | Uptime (Days) | `result.body.kern_uptm_days` | `version.json` | Days | `[WHAT]` Days since last reload `[WHY]` Detects recent crashes or unpatched long-running switches `[RULE]` Direct integer | — |
| Interfaces & Errors | Port Identity | Interface Name | `result.body.TABLE_interface.ROW_interface[].interface` | `interface_status.json` | Text | `[WHAT]` Physical/logical port (`Ethernet1/1`) `[WHY]` Primary port join key `[RULE]` Direct string | Optical Transceivers (DOM) |
| Interfaces & Errors | Port Identity | Port Description | `result.body.TABLE_interface.ROW_interface[].name` | `interface_status.json` | Text | `[WHAT]` Admin description (`ESXI-HOST-01`) `[WHY]` Maps port to connected server/storage `[RULE]` Direct string | — |
| Interfaces & Errors | Port State | Link State | `result.body.TABLE_interface.ROW_interface[].state` | `interface_status.json` | Status | `[WHAT]` `connected` / `notconnect` / `disabled` / `sfpAbsent` `[WHY]` Calculates active vs free port utilization `[RULE]` Direct enum | — |
| Interfaces & Errors | Port State | Speed | `result.body.TABLE_interface.ROW_interface[].speed` | `interface_status.json` | Text | `[WHAT]` Negotiated speed (`10G`/`25G`/`100G`) `[WHY]` Identifies 1G/10G bottlenecks `[RULE]` Direct string | — |
| Interfaces & Errors | Port State | VLAN / Mode | `result.body.TABLE_interface.ROW_interface[].vlan` | `interface_status.json` | Text | `[WHAT]` Access VLAN ID, `trunk`, or `routed` `[WHY]` Distinguishes L2 access/trunk vs L3 routed ports `[RULE]` Direct string | VLANs & L2 Topology |
| Interfaces & Errors | Error Counters | Input CRC Errors | `result.body.TABLE_interface.ROW_interface[].eth_crc` | `interfaces.json` | Count | `[WHAT]` Layer-1/2 CRC frame errors `[WHY]` Detects bad fiber cables or failing SFPs `[RULE]` Join on `interface`; flag `> 0` | — |
| Interfaces & Errors | Error Counters | Input / Output Discards | `result.body.TABLE_interface.ROW_interface[].eth_inerr` | `interfaces.json` | Count | `[WHAT]` Total input errors/drops `[WHY]` Detects microbursts or buffer exhaustion `[RULE]` Join on `interface` | — |
| Optical Transceivers (DOM) | Media Identity | Transceiver Part Number | `result.body.TABLE_interface.ROW_interface[].partnum` | `transceivers.json` | Text | `[WHAT]` Cisco/3rd-party SFP/QSFP PID `[WHY]` Hardware inventory & optics compatibility `[RULE]` Direct string | — |
| Optical Transceivers (DOM) | Optical Health | Tx Power (dBm) | `result.body.TABLE_interface.ROW_interface[].TABLE_lane.ROW_lane[].tx_pwr` | `transceivers.json` | dBm | `[WHAT]` Optical transmit light level `[WHY]` Detects dying lasers `[RULE]` Float dBm (negative is normal) | — |
| Optical Transceivers (DOM) | Optical Health | Rx Power (dBm) | `result.body.TABLE_interface.ROW_interface[].TABLE_lane.ROW_lane[].rx_pwr` | `transceivers.json` | dBm | `[WHAT]` Optical receive light level `[WHY]` Detects dirty/bent fiber before link drop `[RULE]` Float dBm | — |
| VLANs & L2 Topology | VLAN Details | VLAN ID | `result.body.TABLE_vlanbriefxbrief.ROW_vlanbriefxbrief[].vlanshowbr-vlanid` | `vlans.json` | Integer | `[WHAT]` 802.1Q VLAN identifier (`1`–`4094`) `[WHY]` L2 broadcast domain & migration mapping `[RULE]` Direct integer | — |
| VLANs & L2 Topology | VLAN Details | VLAN Name | `result.body.TABLE_vlanbriefxbrief.ROW_vlanbriefxbrief[].vlanshowbr-vlanname` | `vlans.json` | Text | `[WHAT]` Configured VLAN label `[WHY]` Maps VLAN to application tier `[RULE]` Direct string | — |
| Port-Channels & vPC | Aggregation | Port-Channel ID | `result.body.TABLE_channel.ROW_channel[].port-channel` | `port_channels.json` | Text | `[WHAT]` LACP/static bundle name (`Po10`) `[WHY]` Redundant uplink/server teaming map `[RULE]` Direct string | — |
| Port-Channels & vPC | vPC Health | vPC Peer-Link Status | `result.body.TABLE_peerlink.ROW_peerlink[].peerlink-port-state` | `vpc.json` | Status | `[WHAT]` vPC peer-link operational state `[WHY]` Critical dual-switch HA health check `[RULE]` Direct enum (`N/A` if vPC disabled) | — |
| Neighbors (LLDP / CDP) | Topology | Neighbor Device Name | `result.body.TABLE_nbor_detail.ROW_nbor_detail[].sys_name` | `lldp_neighbors.json` | Text | `[WHAT]` Connected peer switch/host name `[WHY]` Builds automated physical topology map `[RULE]` Direct string | — |
| Neighbors (LLDP / CDP) | Topology | Neighbor Remote Port | `result.body.TABLE_nbor_detail.ROW_nbor_detail[].port_id` | `lldp_neighbors.json` | Text | `[WHAT]` Remote port on peer device `[WHY]` Exact port-to-port cabling map `[RULE]` Direct string | — |
| L3 Routing & VRFs | Interface IP | VRF Name | `result.body.TABLE_intf.ROW_intf[].vrf-name-out` | `ip_interfaces.json` | Text | `[WHAT]` Virtual Routing and Forwarding instance `[WHY]` Separates management, prod, and tenant routing `[RULE]` Direct string | — |
| L3 Routing & VRFs | Interface IP | IPv4 Address | `result.body.TABLE_intf.ROW_intf[].prefix` | `ip_interfaces.json` | IPv4 | `[WHAT]` Configured L3 SVI/routed IP `[WHY]` Subnet & gateway discovery `[RULE]` Direct string | — |
| Hardware & FRUs | Inventory | FRU Name | `result.body.TABLE_inv.ROW_inv[].name` | `inventory.json` | Text | `[WHAT]` Chassis, PSU, Fan, or Module slot `[WHY]` Full physical BOM `[RULE]` Direct string | — |
| Hardware & FRUs | Inventory | FRU Serial Number | `result.body.TABLE_inv.ROW_inv[].serialnum` | `inventory.json` | Text | `[WHAT]` Individual FRU serial `[WHY]` RMA & warranty tracking `[RULE]` Direct string | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Switch Hardware EOSL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Cisco End-of-Support date `[WHY]` Hardware refresh planning `[RULE]` Join on `version.chassis_id` | — |
| Vulnerabilities & EOL | Security *(External DB)* | Critical / High CVE Count | *External Master DB* | `External Master DB` | Count | `[WHAT]` Unpatched Cisco PSIRT advisories `[WHY]` Security patch urgency `[RULE]` Join on `version.nxos_ver_str` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: NX-API CLI JSON-RPC (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`nexus_commands.txt`):** Dynamically synced to selected report sheets (`output_filename|nxos_show_command|optional_bool`):
```
version.json|show version|false
inventory.json|show inventory|false
modules.json|show module|false
environment.json|show environment|false
licenses.json|show license usage|true
features.json|show feature|false
interfaces.json|show interface|false
interface_status.json|show interface status|false
transceivers.json|show interface transceiver details|true
vlans.json|show vlan brief|false
port_channels.json|show port-channel summary|true
vpc.json|show vpc|true
lldp_neighbors.json|show lldp neighbors detail|true
cdp_neighbors.json|show cdp neighbors detail|true
ip_interfaces.json|show ip interface brief vrf all|false
vrf_list.json|show vrf|false
```
* **File 2 (`collect_nexus_nxapi.py`):**
  * Python 3 stdlib only (`urllib.request`, `base64`, `ssl`, `json`, `zipfile`, `getpass`).
  * CLI flags: `--host <IP/FQDN>`, `--port 443`, `--commands nexus_commands.txt`, `--test` *(runs `show version` only)*.
  * Sends each command as `POST /ins` with `Content-Type: application/json-rpc` and payload `[{"jsonrpc":"2.0","method":"cli","params":{"cmd":"<CMD>","version":1},"id":1}]`.
  * Gracefully logs JSON-RPC `-32602` errors on `optional_bool=true` commands (e.g., `show vpc` when `feature vpc` is off) into `collection_manifest.json` without aborting.
  * Writes UTC `collection-date.json` and zips all raw JSON outputs into `cisco_nexus_raw_<host>_<timestamp>.zip`.

### Method #2: SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`nexus_cli_commands.txt`):** `output_filename|nxos_show_command`.
* **File 2 (`collect_nexus_ssh.sh`):** Loops File 1 via SSH, prepends `terminal length 0`, appends `| json` (with raw text fallback if a command lacks JSON output), and zips the outputs.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| --- | --- | --- | --- |
| **1** | **Type B** *(Service Disabled)* | **`feature nxapi` Is Disabled by Default on NX-OS** | Fresh Nexus switches return connection refused / 404 on `/ins` until `feature nxapi` is enabled. Always probe `POST /ins` with `--test` first and fall back to **SSH CLI (`| json`)** if NX-API is disabled by client policy. |
| **2** | **Type A** *(Scope Omission)* | **Omitting `vrf all` Silently Drops Management & Tenant VRFs** | Running `show ip interface brief` or `show ip route summary` without `vrf all` only returns the `default` VRF, hiding `management` and all tenant VRFs. |
| **3** | **Type B** *(CLI Paging Hang)* | **SSH CLI Hangs at `--More--` Without `terminal length 0`** | Always send `terminal length 0` (or run single-command non-interactive SSH calls) so large outputs like `show interface` never stall the collector. |
| **4** | **Type C** *(Schema Shape)* | **Single-Item Object vs. Array Normalization in NX-OS JSON** | Cisco NX-OS JSON-RPC returns `ROW_interface` as a **JSON object `{}`** when there is only 1 item, and as a **JSON array `[]`** when there are 2+ items. Always normalize single objects to a 1-element list during parsing. |
| **5** | **Type D** *(Units)* | **`eth_bw` in Kbps & Optical DOM in Negative dBm** | `show interface` reports bandwidth in **Kbps** (`÷ 10^6 = Gbps`), and `show interface transceiver details` reports light levels in **dBm** (negative numbers like `-2.4 dBm` are healthy, not errors!). |
| **6** | **Type B** *(Optional Features)* | **Disabled Features (`vpc`, `lldp`, `bgp`) Return JSON-RPC Error `-32602`** | Querying `show vpc` or `show lldp neighbors detail` when the feature is off returns a CLI syntax error. Mark feature-dependent commands as optional so the collector logs them cleanly and continues. |