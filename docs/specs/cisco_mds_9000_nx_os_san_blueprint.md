# Device Blueprint: Cisco MDS 9000 Series (NX-OS 9.4 / 9.2 / 8.4 — SAN Switches)

> **Schema Version:** `1.0` | **Blueprint ID:** `cisco-mds-9000` | **Domain:** `Network & SAN Switches`
>
> **Verification Status:** `official-verified` *(Cisco MDS 9000 NX-OS Programmability Guide — NX-API CLI JSON-RPC, MDS 9000 Command Reference, Cisco MDS NX-OS Lifecycle Matrix)*
>
> **Scope:** Single MDS Fibre Channel SAN Switch / Director *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Network & SAN Switches`
* **Step 2 — Brand:** `Cisco Systems`
* **Step 3 — Device Model / Series:**
  1. **MDS 9700 Series Multilayer Directors (Modular Core):** `MDS 9706`, `MDS 9710`, `MDS 9718` *(Modular 32G/64G FC Directors with Dual Supervisors, Fabric Modules, and 48-port Line Cards)*.
  2. **MDS 9100 / 9300 Series Fabric Switches (Fixed-Port ToR):** `MDS 9148V` (64G), `MDS 9124V` (64G), `MDS 9396V` (64G), `MDS 9148T` (32G), `MDS 9132T` (32G), `MDS 9396T` (32G).
  3. **MDS 9200 Series Multiservice Switches (SAN Extension):** `MDS 9220i`, `MDS 9250i` *(FCIP / FCoE / WAN SAN extension switches)*.

* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | NX-API Support | Deployment Support | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- | :--- |
| **MDS NX-OS 9.4(x)** *(Canonical Base)* | **Current Recommended** | NX-API JSON-RPC (`cli`) + REST | MDS 9700 / 9100V / 9300V / 9100T / 9220i | Current flagship 64G/32G SAN release; full NX-API JSON-RPC parity, Smart Licensing, and NVMe/FC telemetry. |
| **MDS NX-OS 9.2(x) / 9.3(x)** | **Active Enterprise** | NX-API JSON-RPC (`cli`) | MDS 9700 / 9100T / 9396T / 9220i | Widely deployed 32G/64G baseline; identical core `show` JSON schemas (`flogi`, `fcns`, `zoneset`, `vsan`) to 9.4(x). |
| **MDS NX-OS 8.4(x)** | **Legacy / Extended Maintenance** | NX-API JSON-RPC (`cli`) | Legacy 16G/32G MDS 9700 / 9148S / 9250i | **Amber/Red Lifecycle Alert:** Legacy 8.x track; minor JSON key differences on older builds and limited newer telemetry. Verify exact EOSL against Cisco Lifecycle Matrix *[Needs Official Doc Verification for exact 8.4(2x) cutoff]*. |
| **MDS NX-OS 8.1 / 6.2 & Older** | **End of Service Life (EOSL)** | Limited / None | Legacy MDS 9500 / 9148 | **Red Lifecycle Alert:** EOSL. NX-API unavailable or incomplete — **auto-recommend SSH CLI fallback**. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 NX-API CLI (JSON-RPC over HTTPS TCP 443)`** — *Preferred when `feature nxapi` is enabled; runs read-only `show` commands and returns structured JSON.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 SSH CLI (TCP 22 — Native | json & Text)`** — *Universal fallback when `feature nxapi` is disabled (default out-of-the-box) or on legacy 8.x/6.x switches.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 Cisco Nexus Dashboard Fabric Controller (NDFC / DCNM)`** — *Manual visual verification & fabric report export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `cisco`
* **`cpeProduct`:** `mds_9000_nx-os`
* **`endoflifeSlug`:** `null` *(Track via Master DB from Cisco MDS End-of-Life & PSIRT Security Advisories)*
* **Device-Collected vs. External Master DB Separation:**
  * *Collected from Device:* `chassis_id` (Model), `proc_board_id` (Serial Number), `sys_ver_str` / `nxos_ver_str`, `bios_ver_str`, `module_type[]`.
  * *Joined from External Master DB:* Chassis/Line-Card Hardware EOSL, MDS NX-OS Release EOS Date, Cisco PSIRT CVE Advisories.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management & SAN Services — What We Query):**
  * **Supervisor / Management Interface (`mgmt0` in `vrf management`):** Runs MDS NX-OS, **NX-API HTTPS Server (`TCP 443`)**, **SSH Daemon (`TCP 22`)**, RBAC (`network-operator` read-only role), **VSAN** logical fabrics, **FC Domain Manager (`fcdomain`)**, **Name Server (`fcns`)**, **Zone Server (`zoneset`)**, and **Device-Alias** distribution.
* **Data Plane (Fibre Channel SAN Switching — Never Touched Directly by Collector):**
  * **FC Switching ASICs & Front-Panel Ports (`fc1/1`..`fc1/48`):** Hardware-switched 16G/32G/64G Fibre Channel frames carrying SCSI-FCP and NVMe/FC storage traffic.
  * **Optical Transceivers (SFP+/SFP28/SFP56) & Buffer-to-Buffer (BB) Credits:** Physical optics carrying DOM light telemetry (`Tx`/`Rx` dBm) and hardware flow control (`tx_wait` / BB-credit starvation counters).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & CONTROL PLANE ]
  Collector Jump Host (Python NX-API JSON-RPC / Bash SSH)
        │  HTTPS TCP 443 (/ins)  OR  SSH TCP 22 (network-operator)
        ▼
  Out-of-Band Management Network (vrf management -> mgmt0)
        │
        ▼
  Cisco MDS 9000 SAN Switch (MDS9148T-FAB-A — NX-OS 9.4)
    ├── NX-API JSON-RPC Engine (:443/ins) & SSH CLI (:22)
    ├── Chassis, Supervisors/Line Cards, PSUs, Fans & Port Licenses
    └── SAN Fabric Services (VSANs, fcdomain, Name Server / FCNS, Device-Alias)

[ MIDDLE — LOGICAL FABRIC & ZONING LAYER ]
  VSANs (Isolated Virtual SANs) ◄──► Active Zonesets & Zones (WWPN / fcalias / device-alias)
                                           │
                                  FLOGI & FCNS Database
                                           │
[ BOTTOM — PHYSICAL FC PORTS & SAN DATA PLANE ]
  FC Interfaces (fc1/1..fc1/48) + SFP28/SFP56 Optics (DOM & BB-Credit Counters)
        ├──► F-Ports: Server HBA Initiators (WWPN) & Storage Array Targets (Pure/Dell/NetApp/HPE)
        └──► E-Ports / Port-Channels (ISLs): Peer MDS Switches in Fabric A / Fabric B
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: NX-API CLI (JSON-RPC — Preferred, HTTPS TCP 443)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<MDS_Mgmt_IP>/ins`
  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → `mgmt0` interface)*
  * **Least-Privilege Role:** `network-operator` *(Built-in read-only NX-OS RBAC role — executes `show` commands only; zero zoning or config write privileges)*
  * **Auth Mechanism:** HTTP Basic Auth over HTTPS (`POST /ins`, `Content-Type: application/json-rpc`) — stateless per request (no logout required)

#### Client Onboarding Steps (MDS NX-OS CLI — ~2 Minutes)

1. SSH into `<MDS_Mgmt_IP>` as `admin` (`network-admin`).
2. Create a dedicated read-only user with role `network-operator`:
   ```
   configure terminal
   username collector_ro password <StrongPass> role network-operator
   ```
3. Enable NX-API over HTTPS (disable HTTP):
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
curl -sk -u collector_ro:<PASS> -X POST "https://<MDS_IP>/ins" \
  -H "Content-Type: application/json-rpc" \
  -d '[{"jsonrpc":"2.0","method":"cli","params":{"cmd":"show version","version":1},"id":1}]'
```
*(Expects HTTP `200 OK` with `"result": { "body": { "nxos_ver_str": "..." } }` or `"sys_ver_str"`.)*

### Method #2: SSH CLI Fallback (TCP 22 — Universal)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `<MDS_Mgmt_IP>`
  * **Required Port:** `SSH TCP 22`
  * **Least-Privilege Role:** `network-operator`
  * **Auth Mechanism:** SSH Key or Password (`terminal length 0` to disable paging)
* **1-Minute Test:**
  `ssh collector_ro@<MDS_IP> "show version | json"`

### Method #3: Cisco NDFC / Device Manager (Manual Runbook)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<NDFC_IP>` (`TCP 443`)
  * **Required Port:** `HTTPS TCP 443`
  * **Least-Privilege Role:** Read-Only / Network Operator
  * **Auth Mechanism:** Browser Login
* **Manual Runbook Checklist:** Export SAN Switch Inventory, VSANs, Active Zonesets, FLOGI/End-Device table, and Port/SFP utilization CSVs from NDFC.

### Official Documentation Links

* **Cisco MDS 9000 NX-OS Programmability Guide (9.x — NX-API):** `https://www.cisco.com/c/en/us/td/docs/dcn/mds9000/sw/9x/programmability/`
* **Cisco MDS 9000 Command Reference:** `https://www.cisco.com/c/en/us/support/storage-networking/mds-9000-nx-os-san-os-software/products-command-reference-list.html`
* **Cisco PSIRT Security Advisories:** `https://sec.cloudapps.cisco.com/security/center/publicationListing.x`

## 4. Verified Commands (NX-API JSON-RPC & SSH CLI) & Unit Semantics

### Verified Read-Only MDS NX-OS Commands (16 Core Commands — Identical for NX-API & SSH `| json`)

| # | Output File | MDS NX-OS `show` Command | Feeds Report Sheet(s) | Scope / Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `version.json` | `show version` | Switch Summary, Vulnerabilities & EOL | Hostname, `chassis_id` (Model), `proc_board_id` (Serial), `nxos_ver_str` / `sys_ver_str`, uptime, RAM |
| 2 | `inventory.json` | `show inventory` | Hardware & Licenses | Chassis, Supervisors, Line Cards, PSUs, Fans, and SFP PIDs & Serial Numbers (`TABLE_inv`) |
| 3 | `modules.json` | `show module` | Hardware & Licenses | Slot numbers, module type, model, operational status (`active`/`ok`), port count |
| 4 | `environment.json` | `show environment` | Hardware & Licenses | PSU status/wattage, fan status, temperature sensors (Celsius) |
| 5 | `licenses.json` | `show license usage` | Switch Summary, Hardware & Licenses | Enterprise Package, Port-on-Demand (POD) / Port Activation licenses, SAN Analytics |
| 6 | `vsans.json` | `show vsan` | VSANs & Fabric Domains | VSAN ID, name, state (`active`/`suspended`), operational state, interoperability mode |
| 7 | `vsan_membership.json` | `show vsan membership` | VSANs & Fabric Domains | Exact mapping of which FC ports (`fc1/1`..`fc1/48`, `port-channel1`) belong to each VSAN |
| 8 | `fcdomain.json` | `show fcdomain domain-list` | VSANs & Fabric Domains | Fabric-wide Domain IDs per VSAN, Principal Switch WWN, local switch WWN & domain ID |
| 9 | `fc_interface_brief.json` | `show interface brief` | FC Ports & Errors | Concise port table: `interface` (`fc1/1`), `vsan`, `admin_mode`, `status` (`up`/`down`/`sfpAbsent`), `oper_mode` (`F`/`E`/`TE`), `oper_speed` (`32G`/`64G`), `port_channel` |
| 10 | `fc_interfaces.json` | `show interface` | FC Ports & Errors | Deep counters per port: port WWN, speed, **CRC errors**, **loss of sync/signal**, **BB-credit zero (`tx_wait` / `b2b_credit_zero`)**, frames/bytes |
| 11 | `transceivers.json` | `show interface transceiver details` | SFP Optical Health (DOM) | SFP+/SFP28/SFP56 vendor, part number, serial, wavelength (nm), **Tx Power (dBm), Rx Power (dBm)**, temperature (C) |
| 12 | `flogi_database.json` | `show flogi database` | FLOGI & Name Server (FCNS) | Directly logged-in devices on this switch: `interface`, `vsan`, `fcid`, `pwwn` (Port WWPN), `nwwn` (Node WWNN) |
| 13 | `fcns_database.json` | `show fcns database` | FLOGI & Name Server (FCNS) | Fabric-wide Name Server entries: `vsan`, `fcid`, `pwwn`, `nwwn`, `type` (`N`), `vendor`/`symbolic_name`, `fc4_type` (`scsi-fcp`/`nvme`) |
| 14 | `zoneset_active.json` | `show zoneset active` | Active Zoning & Aliases | Active zoneset name per VSAN, active zones, member WWPNs / `fcalias` / `device-alias` |
| 15 | `device_alias.json` | `show device-alias database` | Active Zoning & Aliases | Fabric-wide human-readable alias names mapped to WWPNs (`device-alias` -> `pwwn`) |
| 16 | `port_channels.json` | `show port-channel database` | Port-Channels & ISLs | ISL Port-Channel bundles (`port-channel1`), operational status, member `fc` ports, trunking VSANs |

### Unit Semantics Reference

* **FC Port Speed:** Displayed as `16G`, `32G`, `64G` (or raw bps depending on field — decimal Gbps, divide by $10^9$ if bps).
* **Optical Power (`show interface transceiver details`):** `tx_pwr` and `rx_pwr` are in **dBm** (negative values like `-1.85 dBm` are normal).
* **Memory (`show version`):** `memory` is in **KB** (divide by $1024^2$ for GiB).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Cisco MDS 9000 NX-OS NX-API JSON-RPC schemas using RFC 5737 test IP `192.0.2.170` and generic WWNs.

### `version.json` (`show version` via NX-API JSON-RPC)

```
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "body": {
      "host_name": "MDS9148T-FAB-A",
      "chassis_id": "MDS 9148T 48-Port 32Gbps FC Switch Chassis",
      "proc_board_id": "JPG26410088",
      "nxos_ver_str": "9.4(2a)",
      "bios_ver_str": "3.12.0",
      "memory": 8154220,
      "mem_type": "kB",
      "kern_uptm_days": 210,
      "kern_uptm_hrs": 6,
      "kern_uptm_mins": 45
    }
  }
}
```

### `flogi_database.json` (`show flogi database` via NX-API JSON-RPC)

```
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "body": {
      "TABLE_flogi_entry": {
        "ROW_flogi_entry": [
          {
            "iface_id": "fc1/1",
            "vsan_id": 100,
            "fcid": "0x640001",
            "pwwn": "21:00:00:24:ff:31:d0:01",
            "nwwn": "20:00:00:24:ff:31:d0:01"
          },
          {
            "iface_id": "fc1/2",
            "vsan_id": 100,
            "fcid": "0x640002",
            "pwwn": "52:4a:93:71:04:20:00:01",
            "nwwn": "52:4a:93:71:04:20:00:00"
          }
        ]
      },
      "total_flogi": 2
    }
  }
}
```

### Edge Case — `empty_device_alias.json` (Valid Response When Only `fcalias` Is Used Instead of `device-alias`)

```
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": null
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```
flowchart LR
    SW(("Switch Summary\n[PK: proc_board_id / host_name]\nversion.json"))
    HW(("Hardware & Licenses\n[FK: proc_board_id]\ninventory.json + licenses.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: chassis_id + nxos_ver_str]"))

    VSAN(("VSANs & Domains\n[PK: vsan_id]\nvsans.json + fcdomain.json"))
    PORT(("FC Ports & Errors\n[PK: interface / FK: vsan_id]\nfc_interface_brief.json + fc_interfaces.json"))
    SFP(("SFP Optical Health\n[FK: interface]\ntransceivers.json"))
    PC(("Port-Channels & ISLs\n[PK: port_channel]\nport_channels.json"))

    FLOGI(("FLOGI & Name Server\n[PK: pwwn / FK: interface, vsan_id]\nflogi_database.json + fcns_database.json"))
    ZONE(("Active Zoning & Aliases\n[FK: vsan_id, pwwn]\nzoneset_active.json + device_alias.json"))

    SW -->|proc_board_id| HW
    SW -.->|chassis_id + nxos_ver_str| EOL
    SW -->|host_name| VSAN
    SW -->|host_name| PORT
    SW -->|host_name| PC

    VSAN -->|vsan_id| PORT
    VSAN -->|vsan_id| ZONE
    PORT -->|interface| SFP
    PORT -->|interface| FLOGI
    PORT -->|member_port| PC
    ZONE -.->|pwwn| FLOGI
```

**Core Join Keys:**

* `version.proc_board_id` (Serial) / `version.host_name` → Root Hub Key across all sheets.
* `fc_interface_brief.interface` ↔ `fc_interfaces.interface` ↔ `transceivers.interface` ↔ `flogi_database.iface_id`.
* `flogi_database.pwwn` ↔ `fcns_database.pwwn` ↔ `device_alias.pwwn` ↔ `zoneset_active.member_pwwn` (joins live logins to active zoning to flag **Stale/Dead Zones**).
* `vsans.vsan_id` ↔ `fc_interface_brief.vsan` ↔ `fcdomain.vsan_id` ↔ `zoneset_active.vsan_id`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Switch Summary | Identity | Switch Hostname | `result.body.host_name` | `version.json` | Text | `[WHAT]` MDS switch hostname `[WHY]` Primary SAN fabric switch identifier `[RULE]` Direct string | — |
| Switch Summary | Identity | Chassis Model | `result.body.chassis_id` | `version.json` | Text | `[WHAT]` MDS hardware model (`MDS 9148T`, `MDS 9710`) `[WHY]` Hardware refresh & EOSL lookup `[RULE]` Direct string | Vulnerabilities & EOL |
| Switch Summary | Identity | Chassis Serial Number | `result.body.proc_board_id` | `version.json` | Text | `[WHAT]` Unique chassis serial number `[WHY]` Primary asset & SmartNet contract key `[RULE]` Direct string | — |
| Switch Summary | Identity | MDS NX-OS Version | `result.body.nxos_ver_str` | `version.json` | Text | `[WHAT]` Installed MDS NX-OS version `[WHY]` Lifecycle & PSIRT CVE correlation `[RULE]` Direct string (fallback `sys_ver_str` on 8.x) | Vulnerabilities & EOL |
| Switch Summary | Summary Counts | Total Local FLOGI Logins | `result.body.total_flogi` | `flogi_database.json` | Count | `[WHAT]` Count of active HBA/array logins on this switch `[WHY]` Port density & migration sizing `[RULE]` Direct integer | FLOGI & Name Server (FCNS) |
| VSANs & Fabric Domains | VSAN Identity | VSAN ID | `result.body.TABLE_vsan.ROW_vsan[].vsan_id` | `vsans.json` | Integer | `[WHAT]` Virtual SAN identifier (`1`–`4093`) `[WHY]` Logical fabric isolation boundary `[RULE]` Direct integer | FC Ports & Errors |
| VSANs & Fabric Domains | VSAN Identity | VSAN Name | `result.body.TABLE_vsan.ROW_vsan[].vsan_name` | `vsans.json` | Text | `[WHAT]` Configured VSAN label (`FABRIC_A_PROD`) `[WHY]` Maps VSAN to fabric/environment `[RULE]` Direct string | — |
| VSANs & Fabric Domains | Fabric Domain | Domain ID | `result.body.TABLE_fcdomain_list.ROW_fcdomain_list[].domain_id` | `fcdomain.json` | Integer | `[WHAT]` FC Domain ID assigned in VSAN `[WHY]` Verifies unique fabric domain topology `[RULE]` Direct integer | — |
| FC Ports & Errors | Port Identity | FC Interface | `result.body.TABLE_interface_brief_fc.ROW_interface_brief_fc[].interface` | `fc_interface_brief.json` | Text | `[WHAT]` Physical FC port (`fc1/1`) `[WHY]` Primary port join key `[RULE]` Direct string | SFP Optical Health (DOM) |
| FC Ports & Errors | Port State | Operational Status | `result.body.TABLE_interface_brief_fc.ROW_interface_brief_fc[].status` | `fc_interface_brief.json` | Status | `[WHAT]` `up` / `down` / `sfpAbsent` / `trunking` `[WHY]` Calculates active vs available SAN ports `[RULE]` Direct enum | — |
| FC Ports & Errors | Port State | Operational Mode | `result.body.TABLE_interface_brief_fc.ROW_interface_brief_fc[].oper_mode` | `fc_interface_brief.json` | Text | `[WHAT]` `F` (Host/Array), `E`/`TE` (ISL Trunk), `NP` `[WHY]` Distinguishes edge ports from ISLs `[RULE]` Direct string | — |
| FC Ports & Errors | Port State | Operational Speed | `result.body.TABLE_interface_brief_fc.ROW_interface_brief_fc[].oper_speed` | `fc_interface_brief.json` | Text | `[WHAT]` Negotiated FC speed (`16G`/`32G`/`64G`) `[WHY]` Detects slow-drain or legacy 8G/16G links `[RULE]` Direct string | — |
| FC Ports & Errors | Error Counters | CRC Errors | `result.body.TABLE_interface.ROW_interface[].crc_errors` | `fc_interfaces.json` | Count | `[WHAT]` Layer-1/2 FC frame CRC errors `[WHY]` Detects dirty fiber or failing SFPs `[RULE]` Join on `interface`; flag `> 0` | — |
| FC Ports & Errors | Error Counters | BB-Credit Zero (TxWait) | `result.body.TABLE_interface.ROW_interface[].tx_wait` | `fc_interfaces.json` | Count | `[WHAT]` Buffer-to-buffer credit starvation counter `[WHY]` Primary indicator of SAN slow-drain devices `[RULE]` Join on `interface`; flag high/increasing values | — |
| SFP Optical Health (DOM) | Media Identity | SFP Part Number | `result.body.TABLE_interface.ROW_interface[].partnum` | `transceivers.json` | Text | `[WHAT]` Cisco FC SFP+/SFP28/SFP56 PID `[WHY]` Optics inventory & speed capability `[RULE]` Direct string | — |
| SFP Optical Health (DOM) | Optical Health | Tx Power (dBm) | `result.body.TABLE_interface.ROW_interface[].tx_pwr` | `transceivers.json` | dBm | `[WHAT]` Optical transmit power `[WHY]` Detects degrading SFP lasers `[RULE]` Float dBm (negative is normal) | — |
| SFP Optical Health (DOM) | Optical Health | Rx Power (dBm) | `result.body.TABLE_interface.ROW_interface[].rx_pwr` | `transceivers.json` | dBm | `[WHAT]` Optical receive power `[WHY]` Detects fiber attenuation before link drop `[RULE]` Float dBm | — |
| FLOGI & Name Server (FCNS) | Login Identity | Logged-In Port WWPN | `result.body.TABLE_flogi_entry.ROW_flogi_entry[].pwwn` | `flogi_database.json` | WWN | `[WHAT]` 64-bit Port WWN of connected HBA or storage target `[WHY]` Joins SAN switch to ESXi/Windows HBAs & storage arrays `[RULE]` Normalize lowercase colon-separated `xx:xx:...` | Active Zoning & Aliases |
| FLOGI & Name Server (FCNS) | Login Identity | Fibre Channel ID (FCID) | `result.body.TABLE_flogi_entry.ROW_flogi_entry[].fcid` | `flogi_database.json` | Hex | `[WHAT]` 24-bit fabric address (`0x640001`) `[WHY]` Fabric routing & troubleshooting `[RULE]` Direct hex string | — |
| FLOGI & Name Server (FCNS) | Name Server | FC4 Protocol Type | `result.body.TABLE_fcns_vsan.ROW_fcns_vsan[].fc4_type` | `fcns_database.json` | Text | `[WHAT]` `scsi-fcp` / `nvme` `[WHY]` Identifies NVMe/FC vs traditional SCSI-FCP workloads `[RULE]` Join on `pwwn` | — |
| Active Zoning & Aliases | Zoning | Active Zoneset Name | `result.body.TABLE_zoneset.ROW_zoneset[].zoneset_name` | `zoneset_active.json` | Text | `[WHAT]` Currently enforced zoneset per VSAN `[WHY]` Confirms active fabric security policy `[RULE]` Direct string | — |
| Active Zoning & Aliases | Zoning | Active Zone Name | `result.body.TABLE_zoneset.ROW_zoneset[].TABLE_zone.ROW_zone[].zone_name` | `zoneset_active.json` | Text | `[WHAT]` Active zone connecting initiator to target `[WHY]` Required for SAN migration & zoning cleanup `[RULE]` Direct string | — |
| Active Zoning & Aliases | Alias | Device-Alias Name | `result.body.TABLE_device_alias.ROW_device_alias[].dev_alias_name` | `device_alias.json` | Text | `[WHAT]` Human-readable host/array alias for WWPN `[WHY]` Makes zoning tables readable without manual WWN lookup `[RULE]` Join on `pwwn` | — |
| Port-Channels & ISLs | ISL Trunk | Port-Channel ID | `result.body.TABLE_port_channel.ROW_port_channel[].port_channel` | `port_channels.json` | Text | `[WHAT]` ISL Port-Channel bundle (`port-channel1`) `[WHY]` Inter-switch link redundancy & bandwidth map `[RULE]` Direct string | — |
| Hardware & Licenses | Licensing | License Feature | `result.body.TABLE_show_lic_usage.ROW_show_lic_usage[].feature_name` | `licenses.json` | Text | `[WHAT]` `ENTERPRISE_PKG`, `PORT_ACTIVATION_PKG`, etc. `[WHY]` Port activation & feature compliance audit `[RULE]` Direct string | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Switch Hardware EOSL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Cisco End-of-Support date `[WHY]` SAN hardware refresh planning `[RULE]` Join on `version.chassis_id` | — |
| Vulnerabilities & EOL | Security *(External DB)* | Critical / High CVE Count | *External Master DB* | `External Master DB` | Count | `[WHAT]` Unpatched Cisco PSIRT advisories `[WHY]` Security patch urgency `[RULE]` Join on `version.nxos_ver_str` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: NX-API CLI JSON-RPC (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`mds_commands.txt`):** Dynamically synced to selected report sheets (`output_filename|nxos_show_command|optional_bool`):

```
version.json|show version|false
inventory.json|show inventory|false
modules.json|show module|false
environment.json|show environment|false
licenses.json|show license usage|true
vsans.json|show vsan|false
vsan_membership.json|show vsan membership|false
fcdomain.json|show fcdomain domain-list|false
fc_interface_brief.json|show interface brief|false
fc_interfaces.json|show interface|false
transceivers.json|show interface transceiver details|true
flogi_database.json|show flogi database|false
fcns_database.json|show fcns database|false
zoneset_active.json|show zoneset active|false
device_alias.json|show device-alias database|true
port_channels.json|show port-channel database|true
```

* **File 2 (`collect_mds_nxapi.py`):**
  * Python 3 stdlib only (`urllib.request`, `base64`, `ssl`, `json`, `zipfile`, `getpass`).
  * CLI flags: `--host <IP/FQDN>`, `--port 443`, `--commands mds_commands.txt`, `--test` *(runs `show version` only)*.
  * Sends each command via `POST /ins` (`Content-Type: application/json-rpc`), handles optional empty/`null` results cleanly, writes `collection-date.json`, and zips into `cisco_mds_raw_<host>_<timestamp>.zip`.

### Method #2: SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`mds_cli_commands.txt`):** `output_filename|nxos_show_command`.
* **File 2 (`collect_mds_ssh.sh`):** Loops File 1 via SSH, prepends `terminal length 0`, appends `| json` (with raw text fallback), and zips the outputs.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| :--- | :--- | :--- | :--- |
| **1** | **Type B** *(Service Disabled)* | **`feature nxapi` Is Disabled by Default on MDS NX-OS** | Fresh MDS switches reject `/ins` until `feature nxapi` is enabled. Always probe with `--test` and fall back cleanly to SSH CLI (`\| json`). |
| **2** | **Type C** *(Schema Shape)* | **Single-Item Object `{}` vs. Array `[]` Normalization in NX-OS JSON** | Just like Nexus, MDS NX-OS JSON-RPC returns `ROW_*` as a **JSON object** when there is 1 item and as a **JSON array** when there are 2+ items. Always normalize single objects into a 1-element list. |
| **3** | **Type A / D** *(Zoning Scope)* | **Active Zoneset (`show zoneset active`) vs. Full Zoneset (`show zoneset`)** | `show zoneset` includes inactive/stale zonesets that are not enforced. Always use `show zoneset active` for live SAN connectivity, and join member WWPNs against `show fcns database` / `show flogi database` to flag **Stale/Dead Zones**. |
| **4** | **Type A** *(Alias Split)* | **`device-alias` (Fabric-Wide) vs. `fcalias` (VSAN-Scoped)** | Some Cisco MDS fabrics use `device-alias`, while others use `fcalias` (or raw WWPNs). If `device_alias.json` is empty, collect `show fcalias` before concluding aliases are missing. |
| **5** | **Type D** *(Identifier Format)* | **WWPN Normalization Across SAN Vendors** | MDS reports colon-separated lowercase WWPNs (`21:00:00:24:ff:31:d0:01`), while Windows/VMware/storage arrays may omit colons or use uppercase. Always normalize WWPNs to lowercase colon-separated format before joining across blueprints. |
| **6** | **Type B** *(CLI Paging Hang)* | **SSH CLI Hangs at `--More--` Without `terminal length 0`** | Large zoning or `show interface` outputs will stall SSH automation unless `terminal length 0` is sent first. |