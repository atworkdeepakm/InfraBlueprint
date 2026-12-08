# Device Blueprint: Cisco Catalyst 9000 Series (IOS-XE 17.15 / 17.12 / 17.9 / 17.6)

> **Schema Version:** `1.0` | **Blueprint ID:** `cisco-catalyst-9000-iosxe` | **Domain:** `Network & SAN Switches`
>
> **Verification Status:** `official-verified` *(Cisco IOS-XE Programmability Configuration Guide — RESTCONF RFC 8040 & YANG Models, Cisco Catalyst 9000 Command Reference, Cisco IOS-XE Release & Lifecycle Matrix — exact late-2026 minor EOS dates flagged where live verification is required)*
>
> **Scope:** Single Catalyst Switch, StackWise Stack, or StackWise Virtual (SVL) Pair *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Network & SAN Switches`

* **Step 2 — Brand:** `Cisco Systems`

* **Step 3 — Device Model / Series:**

  1. **Catalyst 9300 / 9300X / 9200 Series (Enterprise Campus Access — StackWise):** `C9300-48P`, `C9300-24UX`, `C9300X-48HX`, `C9200-48P` *(High-volume enterprise PoE+/UPOE access switches stacked via StackWise-480/1T)*.

  2. **Catalyst 9500 / 9500X / 9600 Series (Campus Core & Distribution — StackWise Virtual):** `C9500-48Y4C`, `C9500-32C`, `C9606R` *(Fixed and modular 25G/40G/100G core switches supporting StackWise Virtual HA)*.

  3. **Catalyst 9400 Series (Modular Campus Access):** `C9407R`, `C9410R` *(Modular PoE chassis with Dual Supervisors and Line Cards)*.

  4. **Catalyst 3850 / 3650 Series (Legacy IOS-XE Migration Sources):** Legacy EOSL switches running IOS-XE 16.x — high-priority refresh targets.

* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | RESTCONF / YANG Support | Deployment Support | Version Delta / Lifecycle Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| **IOS-XE 17.15.x** *(Canonical Base)* | **Current Extended Maintenance** | RESTCONF (RFC 8040) + OpenConfig / Cisco YANG | Catalyst 9200 / 9300 / 9400 / 9500 / 9600 | Current extended maintenance release; full Cisco native & operational YANG parity (`Cisco-IOS-XE-*-oper`). *\[Needs Official Doc Verification for exact latest 17.15.x rebuild & EOS date\]* | 
| **IOS-XE 17.12.x** | **Recommended Enterprise Extended** | RESTCONF (RFC 8040) + Cisco YANG | Catalyst 9200 / 9300 / 9400 / 9500 / 9600 | Widely deployed enterprise extended maintenance baseline; identical core operational YANG URIs to 17.15. | 
| **IOS-XE 17.9.x** | **Aging Extended Maintenance** | RESTCONF (RFC 8040) + Cisco YANG | Catalyst 9200–9600 | **Amber Lifecycle Alert:** Older extended release; verify exact End of Software Maintenance / Vulnerability Support date against Cisco Lifecycle Matrix *\[Needs Official Doc Verification\]*. | 
| **IOS-XE 17.6.x / 16.12.x & Older** | **End of Support (EOS)** | Limited / Legacy YANG | Legacy 9000 / 3850 / 3650 | **Red Lifecycle Alert:** Past End of Support. High CVE exposure (WebUI / IOS-XE CVEs) and older YANG schema paths — **auto-recommend SSH CLI fallback**. | 

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 RESTCONF API (HTTPS TCP 443 — YANG JSON)`** — *Preferred when `restconf` is enabled; returns structured RFC 8040 JSON (`Accept: application/yang-data+json`) directly from IOS-XE operational YANG models.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 SSH CLI (TCP 22 — terminal length 0)`** — *Universal fallback when `restconf` is disabled (default out-of-the-box) or on legacy IOS-XE 16.x / 3850 switches.* -> `mode: two-file-script`, `language: bash` **ONLY**.

  3. **`#3 Cisco Catalyst Center (formerly DNA Center) / WebUI`** — *Manual visual verification & inventory CSV export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `cisco`

* **`cpeProduct`:** `ios_xe`

* **`endoflifeSlug`:** `null` *(Track via Master DB from Cisco IOS-XE Lifecycle & PSIRT Security Advisories)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `hostname`, `version` (IOS-XE release), `hw-inventory[].part-number` (PID: `C9300-48P`), `hw-inventory[].serial-number`, `smart-license` status.

  * *Joined from External Master DB:* Hardware Chassis/Switch EOSL (`3850`, `9300` generations), IOS-XE Release EOS Date, Cisco PSIRT CVE Advisories.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management & IOS-XE Linux Kernel — What We Query):**

  * **IOS-XE Control Plane (`Mgmt-vrf` / `GigabitEthernet0/0` or Management SVI):** Runs `iosd` inside a Linux host kernel, exposing **RESTCONF (`HTTPS TCP 443` via `nginx`/`confd`)**, **SSH CLI (`TCP 22`)**, **Smart Licensing**, and **StackWise / StackWise Virtual** control plane.

* **Data Plane (UADP ASICs & Front-Panel Ports — Never Touched Directly by Collector):**

  * **L2/L3 Forwarding Engine:** Handles VLANs, STP, EtherChannels (`Port-channel`), PoE+/UPOE power budgets, 802.1X/NAC access ports, SVIs, VRFs, and L3 routing (OSPF/BGP/EIGRP/Static).

  * **StackWise Stack:** Physically cabled stack of up to 8 access switches managed as one logical control plane (Active + Standby + Member switches, each with its own hardware serial number!).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & CONTROL PLANE ]
  Collector Jump Host (Python RESTCONF YANG / Bash SSH)
        │  HTTPS TCP 443 (/restconf/data/*)  OR  SSH TCP 22
        ▼
  Management Network (Mgmt-vrf -> GigabitEthernet0/0 or Mgmt SVI)
        │
        ▼
  Cisco Catalyst 9000 Switch / Stack (CAT9300-ACC-01 — IOS-XE 17.15)
    ├── RESTCONF Server (:443/restconf/data/*) & SSH CLI (:22)
    ├── StackWise Active / Standby / Member Switches (Individual Serials & PIDs)
    └── Smart Licensing, PSUs, Fans, Temp Sensors & VRF Routing Tables

[ MIDDLE — L2 / ACCESS / REDUNDANCY LAYER ]
  VLANs & STP ◄──► EtherChannels (Port-Channel / LACP) ◄──► CDP / LLDP Neighbors
                                       │
                             SVIs & L3 Routing (VRFs)
                                       │
[ BOTTOM — PHYSICAL PORTS, OPTICS & POE DATA PLANE ]
  Front-Panel Ports (Gi1/0/1..48, Te1/1/1..8) ──► SFP+/SFP28 Optics (DOM) & PoE+/UPOE
        ├──► Uplinks to Distribution / Core Switches (10G / 25G / 40G / 100G)
        └──► Downlinks to Access Points, IP Phones, Workstations & Servers

```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: RESTCONF API (Preferred — HTTPS TCP 443, RFC 8040 YANG JSON)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<Switch_Mgmt_IP>/restconf/data`

  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → Management IP)*

  * **Least-Privilege Role:** **Privilege 15** *(Required by Cisco IOS-XE RESTCONF by default unless explicit NACM read-only rules are configured — see Trap #2; collector script executes `GET` ONLY)*

  * **Auth Mechanism:** HTTP Basic Auth over HTTPS + mandatory header `Accept: application/yang-data+json` — stateless per request (no logout call required)

#### Client Onboarding Steps (IOS-XE CLI — \~2 Minutes)

1. SSH into `<Switch_Mgmt_IP>` as a privilege-15 administrator.

2. Enable HTTPS server and RESTCONF (disable plain HTTP):

   ```
   configure terminal
   ip http secure-server
   no ip http server
   ip http authentication local
   restconf
   username collector_ro privilege 15 secret <StrongPass>
   end
   write memory
   
   ```

   *(Security Note: Restrict `ip http access-class <ACL>` strictly to the Collector Jump Host IP, or use SSH CLI Method #2 with a read-only CLI Parser View if privilege-15 RESTCONF is not permitted by policy.)*

3. Verify RESTCONF is running: `show platform software yang-management process`.

#### 1-Minute Verification Test (`curl`)

```
curl -sk -u collector_ro:<PASS> \
  -H "Accept: application/yang-data+json" \
  "https://<Switch_IP>/restconf/data/Cisco-IOS-XE-device-hardware-oper:device-hardware-data/device-hardware/device-system-data"

```

*(Expects HTTP `200 OK` JSON with `software-version` and `boot-time`.)*

### Method #2: SSH CLI Fallback (TCP 22 — Universal)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `<Switch_Mgmt_IP>`

  * **Required Port:** `SSH TCP 22`

  * **Least-Privilege Role:** Read-Only CLI **Parser View** (or Privilege 1 / 5 scoped to `show` commands)

  * **Auth Mechanism:** SSH Key or Password (`terminal length 0` to disable `--More--` paging)

* **1-Minute Test:**
  `ssh collector_ro@<Switch_IP> "show version"`

### Method #3: Cisco Catalyst Center / WebUI (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<Catalyst_Center_IP>` (`TCP 443`)

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `OBSERVER-ROLE` (Read-Only in Catalyst Center)

  * **Auth Mechanism:** Browser Login

* **Manual Runbook Checklist:** Export Device Inventory CSV, PoE Utilization, Switch Stack Members, and License Compliance reports from Catalyst Center.

### Official Documentation Links

* **Cisco IOS-XE 17.x Programmability Configuration Guide (RESTCONF):** `https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/prog/configuration/1712/b_1712_programmability_cg/m_1712_prog_restconf.html`

* **Cisco Catalyst 9300 Command Reference:** `https://www.cisco.com/c/en/us/support/switches/catalyst-9300-series-switches/products-command-reference-list.html`

* **Cisco PSIRT Security Advisories:** `https://sec.cloudapps.cisco.com/security/center/publicationListing.x`

## 4. Verified RESTCONF YANG URIs, SSH CLI Commands & Unit Semantics

### Mandatory Header & Operational Model Rules (RESTCONF)

* **Mandatory `Accept` Header:** Always send `Accept: application/yang-data+json` on every `GET` — omitting it returns raw XML instead of JSON.

* **`-oper` vs. `native` Models:** Query `Cisco-IOS-XE-*-oper` models for **live operational state** (hardware serials, link up/down, speed, CRC errors, PoE watts, CDP/LLDP neighbors, stack members), and `Cisco-IOS-XE-native` only for configured hostname/VRFs.

### A. Verified RESTCONF `GET` Endpoints (14 Core Read-Only YANG URIs)

| \# | Output File | RESTCONF YANG URI (`/restconf/data/...`) | Feeds Report Sheet(s) | Scope / Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| 1 | `hostname_native.json` | `Cisco-IOS-XE-native:native/hostname` | Switch Summary | Configured switch hostname | 
| 2 | `device_hardware.json` | `Cisco-IOS-XE-device-hardware-oper:device-hardware-data/device-hardware` | Switch Summary, Hardware & Stack, Vulnerabilities & EOL | `device-system-data` (`software-version`, `boot-time`), `device-inventory[]` (Chassis, Stack Members, Modules, PSUs, SFPs with `part-number` & `serial-number`), `device-alarm[]` | 
| 3 | `stack_members.json` | `Cisco-IOS-XE-stack-mgr-oper:stack-oper-data` | Hardware & Stack | StackWise member `switch-number`, `role` (`active`/`standby`/`member`), `state` (`ready`), `mac-address`, `switch-priority` *(empty on non-stacked switches)* | 
| 4 | `environment_sensors.json` | `Cisco-IOS-XE-environment-oper:environment-sensors` | Hardware & Stack | PSU, Fan, and Temperature sensor readings & states | 
| 5 | `memory_stats.json` | `Cisco-IOS-XE-memory-oper:memory-statistics` | Switch Summary | Processor RAM total/used/free bytes | 
| 6 | `interfaces_oper.json` | `Cisco-IOS-XE-interfaces-oper:interfaces` | Interfaces, Errors & PoE | Per-port `name`, `description`, `admin-status`, `oper-status`, `speed` (**bps**), `mtu`, `phys-address` (MAC), `ipv4`, `statistics` (`in-crc-errors`, `in-errors`, `out-errors`, `in-discards`) | 
| 7 | `transceivers.json` | `Cisco-IOS-XE-transceiver-oper:transceiver-oper-data` | Interfaces, Errors & PoE | SFP/SFP+/QSFP vendor, part number, serial, optical Tx/Rx power (dBm) *(optional — handle 404 on older 17.6)* | 
| 8 | `poe_oper.json` | `Cisco-IOS-XE-poe-oper:poe-oper-data` | Interfaces, Errors & PoE | Per-switch PoE budget (available/used Watts) & per-port PoE power drawn *(empty on non-PoE core switches)* | 
| 9 | `vlans_oper.json` | `Cisco-IOS-XE-vlan-oper:vlans` | VLANs & L2 Topology | VLAN `id`, `name`, `status` (`active`/`suspend`), member interfaces | 
| 10 | `etherchannels.json` | `Cisco-IOS-XE-interfaces-oper:interfaces` *(filtered `Port-channel*`)* | VLANs & L2 Topology | Port-Channel operational state, speed, and member status | 
| 11 | `cdp_neighbors.json` | `Cisco-IOS-XE-cdp-oper:cdp-neighbor-details` | Neighbors (CDP / LLDP) | `device-name`, `local-intf-name`, `port-id`, `platform-name`, `mgmt-address`, `capability` | 
| 12 | `lldp_neighbors.json` | `Cisco-IOS-XE-lldp-oper:lldp-entries` | Neighbors (CDP / LLDP) | `device-id`, `local-interface`, `connecting-interface`, `capabilities` | 
| 13 | `vrf_native.json` | `Cisco-IOS-XE-native:native/vrf` | L3 Routing & VRFs | Configured VRFs (`definition[].name`, `rd`) | 
| 14 | `smart_license.json` | `Cisco-IOS-XE-smart-license-oper:smart-license-oper-data` | Switch Summary, Hardware & Stack | Smart Licensing registration status & active Network/DNA Advantage/Essentials entitlements *(optional — handle 404 on older builds)* | 

### B. Verified SSH CLI Fallback Commands (15 Read-Only Commands -> `.txt`, Always Prepend `terminal length 0`)

 1. `show version` -> `cli_version.txt`

 2. `show inventory` -> `cli_inventory.txt`

 3. `show switch detail` -> `cli_switch_stack.txt`

 4. `show environment all` -> `cli_environment.txt`

 5. `show license summary` -> `cli_license.txt`

 6. `show interfaces status` -> `cli_int_status.txt`

 7. `show interfaces` -> `cli_interfaces.txt`

 8. `show interfaces transceiver detail` -> `cli_transceivers.txt`

 9. `show power inline` -> `cli_poe.txt`

10. `show vlan brief` -> `cli_vlan.txt`

11. `show etherchannel summary` -> `cli_etherchannel.txt`

12. `show cdp neighbors detail` -> `cli_cdp.txt`

13. `show lldp neighbors detail` -> `cli_lldp.txt`

14. `show ip interface brief` -> `cli_ip_int_brief.txt`

15. `show vrf; show ip route summary` -> `cli_vrf_routes.txt`

### Unit Semantics Reference

* **Port Speed (`interfaces_oper.json`):** `speed` is returned in **bits per second (`bps`)** (e.g., `1000000000` = 1 Gbps, `10000000000` = 10 Gbps; divide by $10^9$ for Gbps).

* **PoE Power (`poe_oper.json`):** Returned in **Watts** (float/decimal).

* **Timestamps:** ISO-8601 UTC strings (`boot-time`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Cisco IOS-XE RESTCONF YANG (`17.15`) schemas using RFC 5737 test IP `192.0.2.252` and generic hostnames.

### `device_hardware.json` (`Cisco-IOS-XE-device-hardware-oper:device-hardware-data/device-hardware` — Excerpt)

```
{
  "Cisco-IOS-XE-device-hardware-oper:device-hardware": {
    "device-system-data": {
      "current-time": "2026-12-06T08:00:00+00:00",
      "boot-time": "2026-08-10T03:15:00+00:00",
      "software-version": "Cisco IOS Software [IOSXE], Catalyst L3 Switch Software (CAT9K_IOSXE), Version 17.15.2, RELEASE SOFTWARE"
    },
    "device-inventory": [
      {
        "hw-type": "hw-type-chassis",
        "hw-dev-index": 1000,
        "version": "V02",
        "part-number": "C9300-48P",
        "serial-number": "FCW26410099",
        "hw-description": "Cisco Catalyst 9300 48-Port PoE+ Switch"
      }
    ]
  }
}

```

### Edge Case — `error_404_restconf_disabled.json` (Expected HTTP `404` If `restconf` Feature Is Not Enabled or Optional YANG Model Absent)

```
{
  "errors": {
    "error": [
      {
        "error-type": "application",
        "error-tag": "invalid-value",
        "error-message": "uri keypath not found"
      }
    ]
  }
}

```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```
flowchart LR
    SW(("Switch Summary\n[PK: serial-number / hostname]\nhostname_native.json + device_hardware.json"))
    HW(("Hardware & Stack\n[PK: serial-number / switch-number]\ndevice_hardware.json + stack_members.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: part-number + software-version]"))

    INT(("Interfaces, Errors & PoE\n[PK: name]\ninterfaces_oper.json + poe_oper.json"))
    VLAN(("VLANs & L2\n[PK: id]\nvlans_oper.json"))
    NBR(("Neighbors CDP / LLDP\n[FK: local-interface]\ncdp_neighbors.json + lldp_neighbors.json"))
    VRF(("L3 Routing & VRFs\n[PK: name]\nvrf_native.json"))

    SW -->|hostname| HW
    SW -.->|PID + version| EOL
    SW -->|hostname| INT
    SW -->|hostname| VLAN
    SW -->|hostname| VRF
    INT -->|local-interface| NBR

```

**Core Join Keys:**

* `device_hardware.serial-number` (Active Chassis) / `hostname_native.hostname` → Root Hub Key across all sheets.

* `interfaces_oper.name` (`GigabitEthernet1/0/1`) ↔ `poe_oper.intf-name` ↔ `cdp_neighbors.local-intf-name` ↔ `lldp_neighbors.local-interface`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| Switch Summary | Identity | Switch Hostname | `Cisco-IOS-XE-native:hostname` | `hostname_native.json` | Text | `[WHAT]` Switch configured hostname `[WHY]` Primary network asset identifier `[RULE]` Direct string | — | 
| Switch Summary | Identity | IOS-XE Version | `device-hardware.device-system-data.software-version` | `device_hardware.json` | Text | `[WHAT]` Running IOS-XE software release `[WHY]` Lifecycle & PSIRT CVE correlation `[RULE]` Parse `Version <X.Y.Z>` | Vulnerabilities & EOL | 
| Hardware & Stack | Inventory | Chassis / Member PID | `device-hardware.device-inventory[].part-number` | `device_hardware.json` | Text | `[WHAT]` Cisco hardware SKU (`C9300-48P`, `C9500-48Y4C`) `[WHY]` Hardware refresh & EOSL lookup `[RULE]` Filter `hw-type == "hw-type-chassis"` | Vulnerabilities & EOL | 
| Hardware & Stack | Inventory | Chassis / Member Serial | `device-hardware.device-inventory[].serial-number` | `device_hardware.json` | Text | `[WHAT]` Unique serial per physical switch in stack `[WHY]` SmartNet contract & RMA tracking `[RULE]` Filter `hw-type == "hw-type-chassis"` (captures ALL stack members!) | — | 
| Hardware & Stack | StackWise | Stack Member Role | `stack-oper-data.stack-node[].role` | `stack_members.json` | Status | `[WHAT]` `active` / `standby` / `member` `[WHY]` Confirms stack HA redundancy `[RULE]` Direct enum (`N/A` on standalone) | — | 
| Interfaces, Errors & PoE | Port Identity | Interface Name | `interfaces.interface[].name` | `interfaces_oper.json` | Text | `[WHAT]` Physical/logical port (`GigabitEthernet1/0/1`) `[WHY]` Primary port join key `[RULE]` Direct string | Neighbors (CDP / LLDP) | 
| Interfaces, Errors & PoE | Port State | Operational Status | `interfaces.interface[].oper-status` | `interfaces_oper.json` | Status | `[WHAT]` `if-oper-state-ready` (up) vs `if-oper-state-no-pass` (down) `[WHY]` Active vs free port utilization `[RULE]` Direct enum | — | 
| Interfaces, Errors & PoE | Port State | Speed (bps) | `interfaces.interface[].speed` | `interfaces_oper.json` | bps (Raw) | `[WHAT]` Negotiated port speed `[WHY]` Bandwidth & 1G/10G bottleneck audit `[RULE]` Raw integer bps (`÷ 10^9 = Gbps`) | — | 
| Interfaces, Errors & PoE | Error Counters | Input CRC Errors | `interfaces.interface[].statistics.in-crc-errors` | `interfaces_oper.json` | Count | `[WHAT]` Layer-1/2 CRC frame errors `[WHY]` Detects bad cabling or failing optics `[RULE]` Direct integer; flag `> 0` | — | 
| Interfaces, Errors & PoE | PoE | PoE Power Drawn (Watts) | `poe-oper-data.poe-port-detail[].power-used` | `poe_oper.json` | Watts | `[WHAT]` Live PoE power delivered to AP/Phone `[WHY]` PoE budget capacity planning `[RULE]` Direct float Watts (`N/A` on non-PoE) | — | 
| VLANs & L2 Topology | VLAN | VLAN ID | `vlans.vlan[].id` | `vlans_oper.json` | Integer | `[WHAT]` 802.1Q VLAN ID (`1`–`4094`) `[WHY]` L2 segmentation & migration mapping `[RULE]` Direct integer | — | 
| Neighbors (CDP / LLDP) | Topology | Neighbor Device Name | `cdp-neighbor-details.cdp-neighbor-detail[].device-name` | `cdp_neighbors.json` | Text | `[WHAT]` Connected peer switch, AP, or IP phone `[WHY]` Builds automated physical topology map `[RULE]` Direct string | — | 
| L3 Routing & VRFs | VRF | VRF Name | `vrf.definition[].name` | `vrf_native.json` | Text | `[WHAT]` Configured VRF (`Mgmt-vrf`, tenant VRFs) `[WHY]` L3 segmentation map `[RULE]` Direct string | — | 
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Hardware / IOS-XE EOSL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Cisco End-of-Support date `[WHY]` Switch refresh & IOS-XE upgrade planning `[RULE]` Join on `part-number` + `software-version` | — | 

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: RESTCONF API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`iosxe_restconf_endpoints.txt`):** Dynamically synced to selected report sheets (`output_filename|yang_path|optional_bool`):

```
hostname_native.json|/restconf/data/Cisco-IOS-XE-native:native/hostname|false
device_hardware.json|/restconf/data/Cisco-IOS-XE-device-hardware-oper:device-hardware-data/device-hardware|false
stack_members.json|/restconf/data/Cisco-IOS-XE-stack-mgr-oper:stack-oper-data|true
environment_sensors.json|/restconf/data/Cisco-IOS-XE-environment-oper:environment-sensors|true
memory_stats.json|/restconf/data/Cisco-IOS-XE-memory-oper:memory-statistics|true
interfaces_oper.json|/restconf/data/Cisco-IOS-XE-interfaces-oper:interfaces|false
transceivers.json|/restconf/data/Cisco-IOS-XE-transceiver-oper:transceiver-oper-data|true
poe_oper.json|/restconf/data/Cisco-IOS-XE-poe-oper:poe-oper-data|true
vlans_oper.json|/restconf/data/Cisco-IOS-XE-vlan-oper:vlans|false
cdp_neighbors.json|/restconf/data/Cisco-IOS-XE-cdp-oper:cdp-neighbor-details|true
lldp_neighbors.json|/restconf/data/Cisco-IOS-XE-lldp-oper:lldp-entries|true
vrf_native.json|/restconf/data/Cisco-IOS-XE-native:native/vrf|true
smart_license.json|/restconf/data/Cisco-IOS-XE-smart-license-oper:smart-license-oper-data|true

```

* **File 2 (`collect_iosxe_restconf.py`):**

  * Python 3 stdlib only (`urllib.request`, `base64`, `ssl`, `json`, `zipfile`, `getpass`).

  * CLI flags: `--host <Switch_IP>`, `--port 443`, `--endpoints iosxe_restconf_endpoints.txt`, `--test` *(queries `device_hardware.json` only)*.

  * Sends `Accept: application/yang-data+json` on every `GET`, logs HTTP `404` on optional YANG models (e.g., `poe_oper.json` on non-PoE core switches or `stack_members.json` on standalone) cleanly into `collection_manifest.json`, writes UTC `collection-date.json`, and zips all outputs into `cisco_catalyst_raw_<host>_<timestamp>.zip`.

### Method #2: SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`iosxe_cli_commands.txt`):** `output_filename|iosxe_show_command`.

* **File 2 (`collect_iosxe_ssh.sh`):** Sends `terminal length 0` before looping File 1 over SSH, saving `.txt` outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail | 
| ----- | ----- | ----- | ----- | 
| **1** | **Type B** *(Service Disabled)* | **`restconf` Is Disabled by Default on Catalyst IOS-XE** | Fresh Catalyst switches return HTTP `404` on `/restconf/data/...` until `restconf` and `ip http secure-server` are enabled. Always probe with `--test` and fall back to SSH CLI (`terminal length 0`). | 
| **2** | **Type B** *(RBAC)* | **RESTCONF Requires Privilege 15 Unless NACM Rules Are Configured** | Unlike NX-OS (`network-operator`) or Aruba CX (`auditors`), IOS-XE RESTCONF requires a privilege-15 user by default. If client security policy prohibits privilege-15 API accounts, use **Method #2 (SSH CLI)** with a read-only CLI Parser View. | 
| **3** | **Type B** *(Header)* | **Omitting `Accept: application/yang-data+json` Returns Raw XML** | RFC 8040 defaults to XML unless `Accept: application/yang-data+json` is explicitly set in the request headers. | 
| **4** | **Type A** *(StackWise)* | **Counting a 4-Switch StackWise Stack as 1 Hardware Asset** | A StackWise stack has 1 management IP and 1 hostname, but **4 separate physical chassis serial numbers** in `device_hardware.json` (`hw-type-chassis`). Always count every member chassis for hardware refresh & SmartNet audits! | 
| **5** | **Type B** *(CLI Paging Hang)* | **SSH CLI Hangs at `--More--` Without `terminal length 0`** | Large outputs like `show interfaces` or `show power inline` will stall SSH automation unless `terminal length 0` is sent first. | 
| **6** | **Type D** *(Units)* | **`speed` in Decimal `bps`** | `interfaces_oper.json` returns `speed` in raw bits per second (`10000000000` = 10 Gbps; divide by $10^9$, not $1024^3$). | 
