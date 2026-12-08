# Device Blueprint: HPE Aruba CX Switches (AOS-CX 10.15 / 10.14 / 10.13 / 10.10 LTS)

> **Schema Version:** `1.0` | **Blueprint ID:** `hpe-aruba-cx-aoscx` | **Domain:** `Network & SAN Switches`
>
> **Verification Status:** `official-verified` *(HPE Aruba Networking AOS-CX REST API Guide, AOS-CX CLI Reference Guide, HPE Aruba Networking Software Lifecycle Policy — exact late-2026 minor EOS dates flagged where live verification is required)*
>
> **Scope:** Single AOS-CX Switch, VSF Stack, or VSX Pair Node *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Network & SAN Switches`
* **Step 2 — Brand:** `HPE Aruba Networking`
* **Step 3 — Device Model / Series:**
  1. **CX 8000 / 9000 / 10000 Series (Data Center & Core — VSX):** `CX 8325`, `CX 8360`, `CX 8400`, `CX 9300`, `CX 10000` *(High-density 25G/100G/400G Data Center leaf/spine and campus core switches supporting VSX HA)*.
  2. **CX 6300 / 6400 Series (Enterprise Campus Access & Aggregation — VSF / Modular):** `CX 6300M`, `CX 6300F`, `CX 6405`, `CX 6410` *(Stackable VSF access switches and modular campus core)*.
  3. **CX 6200 / 6100 / 6000 Series (SMB / Branch Access):** `CX 6200F/M`, `CX 6100`, `CX 6000` *(Fixed-port PoE+ access switches; note CX 6000/6100 have reduced L3/VSX features)*.

* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | REST API Version Path | Deployment Support | Version Delta / Lifecycle Notes |
| ----- | ----- | ----- | ----- | ----- |
| **AOS-CX 10.15.x / 10.14.x** *(Canonical Base)* | **Current Feature / Active** | `/rest/v10.14/` *(+ backward-compatible `/rest/v10.09/`+)* | CX 6000–10000 | Current flagship track; full REST API parity across System, Subsystems/Hardware, Interfaces, VLANs, VRFs, VSX/VSF, LLDP, and PoE. *[Needs Official Doc Verification for exact latest 10.15.x minor build & EOS date]* |
| **AOS-CX 10.13.x (LSR)** | **Recommended Long-Support Release** | `/rest/v10.13/` *(+ `/rest/v10.09/`)* | CX 6000–10000 | Widely deployed enterprise Long-Support Release (LSR) baseline; identical core OVSDB-backed REST URIs to 10.14/10.15. |
| **AOS-CX 10.10.x (Legacy LSR)** | **Aging / Approaching EOS** | `/rest/v10.10/` *(+ `/rest/v10.09/`)* | CX 6000–10000 | **Amber Lifecycle Alert:** Older LSR track; core `/rest/v10.09/` URIs work identically. Verify exact EOS date against HPE Aruba Lifecycle Matrix *[Needs Official Doc Verification]*. |
| **AOS-CX 10.08.x & Older** *(e.g. `10.06`)* | **End of Support (EOS)** | `/rest/v10.04/` / `/rest/v1/` | Legacy CX Deployments | **Red Lifecycle Alert:** Past End of Support. Early `/rest/v1/` schema differs from `v10.09+` — **auto-recommend SSH CLI fallback**. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 AOS-CX REST API (HTTPS TCP 443)`** — *Preferred & OVSDB-native across all AOS-CX 10.09–10.15 switches; supports `depth=2` expansion and `auditors` read-only RBAC.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 SSH CLI (TCP 22 — no page)`** — *Universal fallback when `https-server rest access-mode` is disabled or on legacy 10.04/10.08 switches.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 AOS-CX Web UI / HPE Aruba Central (HTTPS TCP 443)`** — *Manual visual verification & CSV export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `arubanetworks` *(or `hpe`)*
* **`cpeProduct`:** `aos-cx`
* **`endoflifeSlug`:** `null` *(Track via Master DB from HPE Aruba Networking Software Lifecycle & PSIRT Advisories)*
* **Device-Collected vs. External Master DB Separation:**
  * *Collected from Device:* `hostname`, `software_version`, `subsystems[].product_info.product_name` (Model), `subsystems[].product_info.serial_number`, `platform_name`.
  * *Joined from External Master DB:* Switch Hardware End-of-Sale/EOSL, AOS-CX Release EOS Date, HPE Aruba PSIRT Security Advisories (CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (OVSDB State Database & Management — What We Query):**
  * **OVSDB (Open vSwitch Database) Core:** Unlike legacy CLI-wrapped switches, AOS-CX stores 100% of configuration and live operational state in a real-time **OVSDB** database. Both the **REST API (`HTTPS TCP 443`)** and **SSH CLI (`TCP 22`)** read directly from OVSDB tables (`System`, `Subsystem`, `Interface`, `VLAN`, `VRF`, `VSX`, `VSF_Member`).
  * **Management Interface (`mgmt` in `vrf mgmt`):** Isolated out-of-band management interface enforcing RBAC (`auditors` read-only group vs `administrators`).
* **Data Plane (Switching ASICs & Front-Panel Ports — Never Touched Directly by Collector):**
  * **L2/L3 Forwarding Engine:** Handles VLAN switching, LAG/LACP (`lag1`), **VSX** (Virtual Switching Extension active-active core HA), **VSF** (Virtual Switching Framework access stacking), PoE/PoE+ power delivery, and L3 VRF routing (OSPF/BGP/Static).
  * **Optical Transceivers (SFP+/SFP28/QSFP28/QSFP-DD):** Physical fiber/DAC optics reporting DOM Tx/Rx power and temperature directly into OVSDB `Interface` records.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```text
[ TOP — COLLECTION & CONTROL PLANE ]
  Collector Jump Host (Python REST API v10.x / Bash SSH)
        │  HTTPS TCP 443 (Cookie Session — auditors role)  OR  SSH TCP 22
        ▼
  Out-of-Band Management Network (vrf mgmt -> mgmt interface)
        │
        ▼
  HPE Aruba CX Switch (CX8325-LEAF-01 — AOS-CX 10.14)
    ├── OVSDB Real-Time State Database (Single Source of Truth)
    ├── REST API Server (:443/rest/v10.09/*) & SSH CLI (:22)
    └── Subsystems (Chassis, Management Modules, Line Cards, PSUs, Fans, Temp Sensors)

[ MIDDLE — L2 / HA / ROUTING LAYER ]
  VLANs & LAGs (LACP) ◄──► VSX (Core Active-Active HA) / VSF (Access Stack Members)
                                  │
                         LLDP Neighbors & VRFs (SVIs / Routing Tables)
                                  │
[ BOTTOM — PHYSICAL PORTS, OPTICS & POE DATA PLANE ]
  Front-Panel Ports (1/1/1..1/1/56) ──► SFP28 / QSFP28 Transceivers (DOM) & PoE Power
        ├──► Uplinks to Core / Spine Switches (100G / 400G)
        └──► Downlinks to Servers, Storage Arrays, or Campus Access Points
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: AOS-CX REST API (Preferred — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<Switch_Mgmt_IP>/rest/v10.09` *(auto-negotiates or uses `/rest/v10.09/` for universal compatibility across 10.10–10.15)*
  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → `mgmt` interface)*
  * **Least-Privilege Role:** **`auditors`** *(Built-in read-only AOS-CX RBAC group — `GET` only; zero config/write privileges)*
  * **Auth Mechanism:** `POST /rest/v10.09/login` (URL-encoded `username` & `password`) → returns `session_id` cookie (`Set-Cookie`) → pass cookie on every `GET` → mandatory `POST /rest/v10.09/logout` in `finally:`

#### Client Onboarding Steps (AOS-CX CLI — ~2 Minutes)

1. SSH into `<Switch_Mgmt_IP>` as `admin` (`administrators` group).
2. Create a dedicated read-only user in the built-in **`auditors`** group:
   ```text
   configure terminal
   user collector_ro group auditors password plaintext <StrongPass>
   ```
3. Confirm the HTTPS REST server is enabled on `vrf mgmt` in `read-only` (or `read-write`) mode:
   ```text
   https-server vrf mgmt
   https-server rest access-mode read-only
   end
   write memory
   ```
4. Verify HTTPS REST status: `show https-server`.

#### 1-Minute Verification Test (`curl`)

```bash
# 1. Authenticate and save session cookie
curl -sk -c aoscx_cookies.txt -X POST "https://<Switch_IP>/rest/v10.09/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=collector_ro&password=<PASS>"

# 2. Verify System Info (expects HTTP 200 OK JSON)
curl -sk -b aoscx_cookies.txt \
  "https://<Switch_IP>/rest/v10.09/system?attributes=hostname,software_version,platform_name,mgmt_intf_status"

# 3. Mandatory Session Logout
curl -sk -b aoscx_cookies.txt -X POST "https://<Switch_IP>/rest/v10.09/logout"
```

### Method #2: SSH CLI Fallback (TCP 22 — Universal)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `<Switch_Mgmt_IP>`
  * **Required Port:** `SSH TCP 22`
  * **Least-Privilege Role:** `auditors` *(Read-only `show` commands)*
  * **Auth Mechanism:** SSH Key or Password (`no page` to disable `--MORE--` paging)
* **1-Minute Test:**
  `ssh collector_ro@<Switch_IP> "show version"`

### Method #3: AOS-CX Web UI / HPE Aruba Central (Manual Runbook)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<Switch_Mgmt_IP>` (`TCP 443`) or Aruba Central
  * **Required Port:** `HTTPS TCP 443`
  * **Least-Privilege Role:** `auditors`
  * **Auth Mechanism:** Browser Login
* **Manual Runbook Checklist:** Export System Overview, Interfaces, VLANs, LLDP Neighbors, and Hardware/PoE status from the AOS-CX Web UI or Aruba Central.

### Official Documentation Links

* **HPE Aruba Networking AOS-CX REST API Guide:** `https://www.arubanetworks.com/techdocs/AOS-CX/10.13/HTML/rest_v10-09_api/`
* **HPE Aruba Networking AOS-CX CLI Reference:** `https://www.arubanetworks.com/techdocs/AOS-CX/`
* **HPE Aruba Networking PSIRT Security Advisories:** `https://www.arubanetworks.com/support-services/security-bulletins/`

## 4. Verified Endpoints, Commands, `depth` Expansion & Unit Semantics

### `depth` Parameter & Version Pinning Rules (AOS-CX REST API)

* **`depth=2` Expansion (CRITICAL):** Calling `GET /rest/v10.09/system/interfaces` without `?depth=` returns ONLY a dictionary of URI strings (`{"1/1/1": "/rest/v10.09/system/interfaces/1%2F1%2F1"}`) with zero attributes! Always append **`?depth=2`** (or `?depth=3` for nested sub-tables) to retrieve full object payloads in a single request.
* **Stable Version Pinning (`/rest/v10.09/`):** AOS-CX `10.10` through `10.15` all maintain backward compatibility with `/rest/v10.09/`, allowing one script to run cleanly across mixed-version estates.
* **Session Limit:** Always call `POST /rest/v10.09/logout` in `finally:` — AOS-CX caps concurrent HTTPS REST sessions per switch.

### A. Verified AOS-CX REST API `GET` Endpoints (15 Core Read-Only Endpoints)

| # | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes |
| ----- | ----- | ----- | ----- | ----- |
| 1 | `system.json` | `GET /rest/v10.09/system?depth=1` | Switch Summary, Vulnerabilities & EOL | `hostname`, `software_version`, `platform_name`, `mgmt_intf_status`, `system_mac`, `boot_time`, `status` |
| 2 | `subsystems.json` | `GET /rest/v10.09/system/subsystems?depth=2` | Hardware & FRUs, Vulnerabilities & EOL | Chassis, Line Cards, Management Modules (`product_info.product_name`, `serial_number`, `part_number`, `state`), PSUs, Fans, Temp Sensors |
| 3 | `interfaces.json` | `GET /rest/v10.09/system/interfaces?depth=2` | Interfaces, Errors & Optics | Physical/LAG/VLAN ports: `name`, `description`, `admin_state`, `link_state`, `link_speed` (**bps**), `mtu`, `mac_in_use`, `vlan_mode`, `vlan_tag`, `statistics` (CRC/errors/drops), `pm_info` (SFP vendor/part/serial/DOM) |
| 4 | `vlans.json` | `GET /rest/v10.09/system/vlans?depth=2` | VLANs & L2 Topology | VLAN `id`, `name`, `admin`, `oper_state`, `type` (`static`/`dynamic`) |
| 5 | `vrfs.json` | `GET /rest/v10.09/system/vrfs?depth=2` | L3 Routing & VRFs | VRF `name`, `type`, `vrf_address_families`, `routes` count / BGP / OSPF presence |
| 6 | `lldp_neighbors.json` | `GET /rest/v10.09/system/interfaces/*/lldp_neighbors?depth=2` *(or via `interfaces`)* | Neighbors (LLDP) | Local interface, neighbor `chassis_id`, `neighbor_info.chassis_name`, `port_id`, `mgmt_ip_list` *(handle wildcard/404 gracefully via per-interface or CLI)* |
| 7 | `vsx.json` | `GET /rest/v10.09/system/vsx?depth=2` | HA (VSX / VSF) | VSX `device_role` (`primary`/`secondary`), `isl_port`, `keepalive_peer_ip`, `oper_status` (`vsx_operational_state`, `config_sync_status`) *(empty/404 on non-VSX switches)* |
| 8 | `vsf_members.json` | `GET /rest/v10.09/system/vsf_members?depth=2` | HA (VSX / VSF) | VSF access stack members (`id`, `role` [`conductor`/`standby`/`member`], `status`, `part_number`, `serial_number`) *(empty on non-VSF switches)* |
| 9 | `poe_interfaces.json` | `GET /rest/v10.09/system/interfaces/*/poe_interface?depth=2` | Interfaces, Errors & Optics | Per-port PoE enabled, status (`delivering`/`searching`), `measurements.power_drawn` (mW) *(empty on non-PoE Data Center switches)* |
| 10 | `ntp_servers.json` | `GET /rest/v10.09/system/ntp_servers?depth=2` | Switch Summary | Configured NTP servers & sync state |
| 11 | `dns_config.json` | `GET /rest/v10.09/system/dns_servers?depth=2` | Switch Summary | Configured DNS servers |
| 12 | `bgp_routers.json` | `GET /rest/v10.09/system/vrfs/default/bgp_routers?depth=2` | L3 Routing & VRFs | BGP ASN & peer status *(optional — empty if BGP unused)* |
| 13 | `ospf_routers.json` | `GET /rest/v10.09/system/vrfs/default/ospf_routers?depth=2` | L3 Routing & VRFs | OSPF router ID & areas *(optional — empty if OSPF unused)* |
| 14 | `stp_status.json` | `GET /rest/v10.09/system/bridge/stp_instances?depth=2` | VLANs & L2 Topology | Spanning-Tree mode & root bridge status |
| 15 | `firmware_info.json` | `GET /rest/v10.09/firmware` | Switch Summary | Primary & secondary flash image versions (`primary_version`, `secondary_version`, `default_image`) |

### B. Verified SSH CLI Fallback Commands (14 Read-Only Commands -> `.txt`, Always Prepend `no page`)

1. `show version` -> `cli_version.txt`
2. `show system` -> `cli_system.txt`
3. `show module` -> `cli_module.txt`
4. `show environment power-supply; show environment fan; show environment temperature` -> `cli_environment.txt`
5. `show interface brief` -> `cli_interface_brief.txt`
6. `show interface` -> `cli_interface_detail.txt`
7. `show interface transceiver detail` -> `cli_transceivers.txt`
8. `show vlan` -> `cli_vlan.txt`
9. `show lacp aggregates` -> `cli_lag.txt`
10. `show vsx status` -> `cli_vsx.txt`
11. `show vsf` -> `cli_vsf.txt`
12. `show lldp neighbor-info detail` -> `cli_lldp.txt`
13. `show ip interface brief` -> `cli_ip_interface.txt`
14. `show vrf; show ip route all-vrfs summary` -> `cli_vrf_routes.txt`

### Unit Semantics Reference

* **Port Speed (`interfaces.json`):** `link_speed` is returned in **bits per second (`bps`)** (e.g., `25000000000` = 25 Gbps; divide by $10^9$ for Gbps).
* **PoE Power (`poe_interfaces.json`):** `power_drawn` is in **milliwatts (mW)** (divide by $1000$ for Watts).
* **Timestamps:** Unix epoch seconds (`boot_time`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official HPE Aruba AOS-CX REST API (`v10.09+`) schemas using RFC 5737 test IP `192.0.2.250` and generic hostnames.

### `system.json` (`GET /rest/v10.09/system?depth=1`)

```json
{
  "hostname": "CX8325-LEAF-01",
  "software_version": "GL.10.14.1020",
  "platform_name": "8325",
  "system_mac": "94:f1:28:10:20:01",
  "boot_time": 1786000000,
  "mgmt_intf_status": {
    "ip": "192.0.2.250/24",
    "link_state": "up"
  }
}
```

### `interfaces.json` (`GET /rest/v10.09/system/interfaces?depth=2` — Excerpt)

```json
{
  "1/1/1": {
    "name": "1/1/1",
    "description": "ESXI-HOST-01_NIC0",
    "admin_state": "up",
    "link_state": "up",
    "link_speed": 25000000000,
    "mtu": 9198,
    "vlan_mode": "native-untagged",
    "statistics": {
      "rx_crc_err": 0,
      "rx_dropped": 0,
      "tx_dropped": 0
    }
  }
}
```

### Edge Case — `empty_vsx.json` (HTTP `404 Not Found` or `{}` on Standalone / VSF Access Switches)

```json
{
  "code": 404,
  "message": "Resource /rest/v10.09/system/vsx not found (VSX not configured on this platform)."
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    SW(("Switch Summary\n[PK: system_mac / hostname]\nsystem.json + firmware_info.json"))
    HW(("Hardware & FRUs\n[PK: serial_number]\nsubsystems.json"))
    HA(("HA VSX / VSF\n[FK: hostname]\nvsx.json + vsf_members.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: product_name + software_version]"))

    INT(("Interfaces, Errors & Optics\n[PK: name]\ninterfaces.json + poe_interfaces.json"))
    VLAN(("VLANs & L2\n[PK: id]\nvlans.json + stp_status.json"))
    VRF(("L3 Routing & VRFs\n[PK: name]\nvrfs.json + bgp_routers.json"))
    NBR(("LLDP Neighbors\n[FK: interface]\nlldp_neighbors.json"))

    SW -->|hostname| HW
    SW -->|hostname| HA
    SW -.->|model + version| EOL
    SW -->|hostname| INT
    SW -->|hostname| VLAN
    SW -->|hostname| VRF
    INT -->|interface| NBR
    INT -->|vlan_tag| VLAN
```

**Core Join Keys:**
* `system.system_mac` / `hostname` + `subsystems.serial_number` → Root Hub Key across all sheets.
* `interfaces.name` (`1/1/1`, `lag1`, `vlan10`) ↔ `lldp_neighbors` ↔ `poe_interfaces`.
* `vlans.id` ↔ `interfaces.vlan_tag` / `vlan_trunks[]`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| Switch Summary | Identity | Switch Hostname | `hostname` | `system.json` | Text | `[WHAT]` Switch configured hostname `[WHY]` Primary network asset identifier `[RULE]` Direct string | — |
| Switch Summary | Identity | Platform / Model | `platform_name` | `system.json` | Text | `[WHAT]` Aruba CX model family (`8325`, `6300`) `[WHY]` Hardware refresh & EOSL lookup `[RULE]` Direct string (cross-check `subsystems.product_info.product_name`) | Vulnerabilities & EOL |
| Switch Summary | Identity | AOS-CX Version | `software_version` | `system.json` | Text | `[WHAT]` Running AOS-CX firmware build (`GL.10.14.1020`) `[WHY]` Lifecycle & PSIRT CVE correlation `[RULE]` Direct string | Vulnerabilities & EOL |
| Switch Summary | Identity | System MAC | `system_mac` | `system.json` | MAC | `[WHAT]` Base chassis MAC address `[WHY]` Unique switch identity & LLDP join key `[RULE]` Direct string | — |
| Hardware & FRUs | Inventory | Chassis Serial Number | `*.product_info.serial_number` | `subsystems.json` | Text | `[WHAT]` Unique chassis/member serial `[WHY]` Primary asset & HPE support contract key `[RULE]` Filter subsystem type `chassis` | — |
| Hardware & FRUs | Inventory | Product Part Number | `*.product_info.part_number` | `subsystems.json` | Text | `[WHAT]` HPE SKU (`JL627A`, `JL661A`) `[WHY]` Exact BOM & hardware EOSL lookup `[RULE]` Direct string | Vulnerabilities & EOL |
| Interfaces, Errors & Optics | Port Identity | Interface Name | `*.name` | `interfaces.json` | Text | `[WHAT]` Port identifier (`1/1/1`, `lag1`, `vlan10`) `[WHY]` Primary port join key `[RULE]` Direct string | Neighbors (LLDP) |
| Interfaces, Errors & Optics | Port State | Link State | `*.link_state` | `interfaces.json` | Status | `[WHAT]` `up` vs `down` `[WHY]` Active vs available port utilization `[RULE]` Direct enum | — |
| Interfaces, Errors & Optics | Port State | Link Speed (bps) | `*.link_speed` | `interfaces.json` | bps (Raw) | `[WHAT]` Negotiated port speed in bits/sec `[WHY]` Bandwidth & bottleneck audit `[RULE]` Raw integer bps (`÷ 10^9 = Gbps`) | — |
| Interfaces, Errors & Optics | Error Counters | RX CRC Errors | `*.statistics.rx_crc_err` | `interfaces.json` | Count | `[WHAT]` Layer-1/2 CRC frame errors `[WHY]` Detects bad fiber cables or failing optics `[RULE]` Direct integer; flag `> 0` | — |
| VLANs & L2 Topology | VLAN | VLAN ID | `*.id` | `vlans.json` | Integer | `[WHAT]` 802.1Q VLAN ID (`1`–`4094`) `[WHY]` L2 segmentation & migration mapping `[RULE]` Direct integer | — |
| VLANs & L2 Topology | VLAN | VLAN Name | `*.name` | `vlans.json` | Text | `[WHAT]` Configured VLAN label `[WHY]` Maps VLAN to application tier `[RULE]` Direct string | — |
| HA (VSX / VSF) | VSX | VSX Device Role | `device_role` | `vsx.json` | Status | `[WHAT]` `primary` vs `secondary` `[WHY]` Core active-active HA posture `[RULE]` Direct enum (`N/A` if non-VSX) | — |
| HA (VSX / VSF) | VSF | VSF Member Role | `*.role` | `vsf_members.json` | Status | `[WHAT]` `conductor` / `standby` / `member` `[WHY]` Access stack redundancy audit `[RULE]` Direct enum (`N/A` if non-VSF) | — |
| L3 Routing & VRFs | VRF | VRF Name | `*.name` | `vrfs.json` | Text | `[WHAT]` Virtual Routing & Forwarding table (`default`, `mgmt`, tenant) `[WHY]` L3 segmentation map `[RULE]` Direct string | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | AOS-CX / Hardware EOSL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official HPE Aruba End-of-Support date `[WHY]` Switch refresh & firmware upgrade planning `[RULE]` Join on `product_name` + `software_version` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: AOS-CX REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`aoscx_endpoints.txt`):** Dynamically synced to selected report sheets (`output_filename|rest_path|optional_bool`):

```text
system.json|/rest/v10.09/system?depth=1|false
firmware_info.json|/rest/v10.09/firmware|false
subsystems.json|/rest/v10.09/system/subsystems?depth=2|false
interfaces.json|/rest/v10.09/system/interfaces?depth=2|false
vlans.json|/rest/v10.09/system/vlans?depth=2|false
vrfs.json|/rest/v10.09/system/vrfs?depth=2|false
vsx.json|/rest/v10.09/system/vsx?depth=2|true
vsf_members.json|/rest/v10.09/system/vsf_members?depth=2|true
ntp_servers.json|/rest/v10.09/system/ntp_servers?depth=2|true
dns_config.json|/rest/v10.09/system/dns_servers?depth=2|true
bgp_routers.json|/rest/v10.09/system/vrfs/default/bgp_routers?depth=2|true
ospf_routers.json|/rest/v10.09/system/vrfs/default/ospf_routers?depth=2|true
stp_status.json|/rest/v10.09/system/bridge/stp_instances?depth=2|true
```

* **File 2 (`collect_aoscx_api.py`):**
  * Python 3 stdlib only (`urllib.request`, `http.cookiejar`, `urllib.parse`, `ssl`, `json`, `zipfile`, `getpass`).
  * CLI flags: `--host <Switch_IP>`, `--port 443`, `--endpoints aoscx_endpoints.txt`, `--test` *(logs in, queries `/rest/v10.09/system?depth=1`, logs out)*.
  * Authenticates via `POST /rest/v10.09/login`, stores session cookie in `CookieJar`, logs HTTP `404` on optional endpoints (`vsx.json` on access switches, `vsf_members.json` on core switches) cleanly into `collection_manifest.json`, **always calls `POST /rest/v10.09/logout` in `finally:`**, writes UTC `collection-date.json`, and zips all outputs into `hpe_aruba_cx_raw_<host>_<timestamp>.zip`.

### Method #2: SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`aoscx_cli_commands.txt`):** `output_filename|aoscx_show_command`.
* **File 2 (`collect_aoscx_ssh.sh`):** Sends `no page` before looping File 1 via SSH, saving `.txt` outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| ----- | ----- | ----- | ----- |
| **1** | **Type A** *(API Depth)* | **Omitting `?depth=2` Returns Only URI Links Instead of Data** | AOS-CX REST API defaults to `depth=0`, returning only a map of child URIs. Always pass `?depth=2` on collection endpoints to retrieve full attributes in one call. |
| **2** | **Type B** *(Session Limit)* | **Skipping `POST /rest/v10.09/logout` Exhausts Switch REST Sessions** | AOS-CX enforces a strict cap on concurrent HTTPS REST sessions. Always call `POST /rest/v10.09/logout` inside `finally:`. |
| **3** | **Type C** *(Object Map Shape)* | **Collections Are JSON Dictionaries Keyed by ID (Not Arrays `[]`)** | Unlike most REST APIs, AOS-CX returns `interfaces.json` and `vlans.json` as JSON objects (`{"1/1/1": {...}, "1/1/2": {...}}`). Iterate `.values()` rather than expecting a top-level list. |
| **4** | **Type B** *(URL Encoding)* | **Slashes in Port Names (`1/1/1`) Must Be URL-Encoded (`1%2F1%2F1`)** | When querying a single interface URI directly, `/` must be encoded as `%2F`, otherwise the switch returns HTTP `404`. |
| **5** | **Type D** *(Units)* | **`link_speed` in Decimal `bps` & PoE in `mW`** | Divide `link_speed` by $10^9$ for Gbps (never $1024^3$), and divide PoE `power_drawn` by $1000$ for Watts. |
| **6** | **Type A** *(HA Platform Split)* | **VSX (Core 8xxx/9xxx/10xxx) vs. VSF (Access 6200/6300)** | VSX and VSF are mutually exclusive HA architectures. Expect HTTP `404` on `/system/vsx` for access switches and on `/system/vsf_members` for data center switches. |