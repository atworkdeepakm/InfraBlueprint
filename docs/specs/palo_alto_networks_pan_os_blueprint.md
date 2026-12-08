# Device Blueprint: Palo Alto Networks Next-Generation Firewalls (PAN-OS 11.2 / 11.1 / 10.2)

> **Schema Version:** `1.0` | **Blueprint ID:** `palo-alto-panos` | **Domain:** `Firewalls & Load Balancers`
>
> **Verification Status:** `official-verified` *(Palo Alto Networks PAN-OS XML API & REST API Reference, PAN-OS CLI Quick Start, Palo Alto Networks End-of-Life Summary — exact late-2026 minor maintenance dates flagged where live verification is required)*
>
> **Scope:** Single NGFW Hardware Appliance (PA-Series) or Virtual Firewall (VM-Series) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Firewalls & Load Balancers`

* **Step 2 — Brand:** `Palo Alto Networks`

* **Step 3 — Device Model / Hardware Platform Tier:**

  1. **PA-5400 / PA-7500 Series (Data Center / Core Modular):** `PA-5410`, `PA-5420`, `PA-5430`, `PA-5440`, `PA-5445`, `PA-7500` *(High-throughput data center perimeter & segmentation firewalls)*.

  2. **PA-3400 / PA-1400 Series (Enterprise Campus / Mid-Market):** `PA-3410`, `PA-3420`, `PA-3430`, `PA-3440`, `PA-1410`, `PA-1420` *(Most common enterprise & mid-market HA pairs)*.

  3. **PA-400 Series (Branch / SMB):** `PA-410`, `PA-440`, `PA-450`, `PA-460` *(Compact branch/ROBO firewalls)*.

  4. **VM-Series & CN-Series (Virtual / Cloud / Container):** Software firewalls running on VMware ESXi, KVM, Hyper-V, AWS, Azure, or GCP.

  5. **Panorama (Centralized Manager — Optional Fleet Aggregator):** Manages multiple firewalls via Device Groups & Templates *(note: standalone firewall API collection captures both local and Panorama-pushed effective configuration)*.

* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | REST API Version Path | Deployment Support | Version Delta / Lifecycle Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| **PAN-OS 11.2.x** *(Canonical Base)* | **Current Feature** | `/restapi/v11.2/` + XML `/api/` | PA-400 / 1400 / 3400 / 5400 / 7500 / VM-Series | Current feature release; full XML API (`type=op`) + REST API parity. *\[Needs Official Doc Verification for exact latest 11.2.x minor build & EOL date\]* | 
| **PAN-OS 11.1.x** | **Recommended Active Enterprise** | `/restapi/v11.1/` + XML `/api/` | PA-400 / 1400 / 3400 / 5400 / VM-Series | Widely deployed enterprise baseline; identical XML API operational commands (`<show><system><info/></system></show>`) to 11.2. | 
| **PAN-OS 10.2.x** | **Extended / Aging LTS** | `/restapi/v10.2/` + XML `/api/` | PA-220 / 400 / 800 / 3200 / 5200 / VM-Series | **Amber Lifecycle Alert:** Legacy extended track (still common on older PA-3200/5200/800 hardware). REST URI uses `/restapi/v10.2/`; XML API `/api/` is 100% identical. *\[Needs Official Doc Verification for exact 10.2 EOL cutoff\]* | 
| **PAN-OS 10.1.x & Older** *(e.g. `10.0`, `9.1`)* | **End of Life (EOL)** | `/restapi/v10.1/` + XML `/api/` | Legacy PA-220 / 800 / 3000 / 5000 | **Red Lifecycle Alert:** Past End of Life. High CVE risk (GlobalProtect / Management Interface CVEs) — flag immediately for upgrade. | 

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 PAN-OS XML API + REST API (HTTPS TCP 443)`** — *Preferred & authoritative method; uses XML API (`/api/?type=op`) for live operational state (hardware, HA, licenses, sessions, interfaces, routes) and REST API (`/restapi/v11.x/...`) for structured JSON policy/object config.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 SSH CLI (TCP 22 — set cli pager off)`** — *Fallback when XML/REST API access is restricted by Admin Role profile.* -> `mode: two-file-script`, `language: bash` **ONLY**.

  3. **`#3 PAN-OS WebUI / Panorama GUI (HTTPS TCP 443)`** — *Manual visual verification & Tech Support File / CSV policy export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `paloaltonetworks`

* **`cpeProduct`:** `pan-os`

* **`endoflifeSlug`:** `pan-os` *(on `endoflife.date`)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `model`, `serial`, `sw-version`, `app-version`, `threat-version`, `wildfire-version`, `gp-client-package-version`, `licenses[]`.

  * *Joined from External Master DB:* Hardware Model End-of-Sale/EOL (`PA-220`, `PA-800`, `PA-3200`, `PA-5200`), PAN-OS Release EOL Date, Palo Alto Security Advisories (PAN-SA / CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management Plane — What We Query):**

  * **Dedicated Management CPU & `mgmt` Interface:** Completely physically/logically isolated from packet forwarding. Runs PAN-OS management daemon (`mgmtd`), **XML/REST API Server (`HTTPS TCP 443`)**, **SSH Daemon (`TCP 22`)**, RBAC Admin Roles, and Panorama connectivity.

* **Data Plane (Single-Pass Parallel Processing — Never Touched Directly by Collector):**

  * **Dedicated Data Plane CPUs / ASICs:** Executes L2/L3/VWire packet forwarding across front-panel ports (`ethernet1/1`..`1/N`), **Security Zones**, **Virtual Routers (`default`, etc.)**, **Security Policies (App-ID / User-ID / Content-ID)**, **NAT Policies**, **IPsec Site-to-Site VPN Tunnels**, and **GlobalProtect** remote access gateways.

  * **High Availability (HA):** Active/Passive or Active/Active pairs synchronized over dedicated `HA1` (Control) and `HA2` (Session Data) links.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & MANAGEMENT CONTROL PLANE ]
  Collector Jump Host (Python XML+REST API / Bash SSH)
        │  HTTPS TCP 443 (X-PAN-KEY Header)  OR  SSH TCP 22 (Custom Read-Only Role)
        ▼
  Out-of-Band Management VLAN (mgmt interface)
        │
        ▼
  Palo Alto NGFW (PA-3420-FW-01 — PAN-OS 11.2, Active/Passive HA)
    ├── XML API (/api/?type=op) -> Live Hardware, HA, Licenses, Interfaces, Routes, Sessions
    ├── REST API (/restapi/v11.x/*) -> Structured JSON Zones, Policies, NAT, Objects
    └── Content Signatures (App-ID, Threat, WildFire, URL Filtering, GlobalProtect)

[ MIDDLE — VIRTUAL SYSTEMS (vsys1) & POLICY ENGINE ]
  Virtual System (vsys1)
    ├── Security Zones (Untrust / Trust / DMZ / Corp)
    ├── Security Policies (Allow / Deny / Log / Profiles) & NAT Policies
    └── Virtual Routers (Routing Table, BGP/OSPF Peers) & IPsec VPN Tunnels

[ BOTTOM — PHYSICAL HARDWARE & DATA PLANE INTERFACES ]
  Dedicated Data Plane ASICs (Single-Pass Parallel Processing)
    ├── Front-Panel Ethernet / AE (LACP) Subinterfaces (ethernet1/1..1/24, ae1, tunnel.1)
    └── HA1 (Control) / HA2 (Data) Links ──► [ Passive Peer Firewall ]

```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: PAN-OS XML API + REST API (Preferred — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<Firewall_Mgmt_IP_or_FQDN>`

  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → `mgmt` interface)*

  * **Least-Privilege Role:** Custom **Read-Only Admin Role** (e.g., `CollectorRO`) with `XML API: Operational Requests + Configuration (Read-Only)` and `REST API: Read-Only` enabled *(built-in `Device Administrator (read-only)` works for WebUI/CLI, but a custom Admin Role explicitly scopes API read-only access)*

  * **Auth Mechanism:** **API Key Header** `X-PAN-KEY: <API_KEY>` *(Preferred — NEVER pass `?key=` in the URL query string where it leaks into proxy/webserver logs!)* — stateless per request (no logout call required)

#### Client Onboarding Steps (PAN-OS WebUI — \~3 Minutes)

1. Log into `https://<Firewall_Mgmt_IP>` as a `Superuser`.

2. Go to **Device → Admin Roles → Add** -> name it `CollectorRO`:

   * Under **Web UI / CLI:** Set read-only or disable interactive UI if API-only.

   * Under **XML API:** Enable **Operational Requests (`op`)** and **Configuration** (read-only).

   * Under **REST API:** Enable read-only on **Objects**, **Network**, **Policies**, and **Device**. Click **OK**.

3. Go to **Device → Administrators → Add** -> create `collector_ro`, set password, select **Role Based → `CollectorRO`**, and click **OK**.

4. Click **Commit** to activate the new role and administrator.

5. Generate the API Key once securely via `POST` (never `GET`):

   ```
   curl -sk -X POST "https://<FW_IP>/api/?type=keygen" \
     -d "user=collector_ro&password=<PASS>"
   
   ```

   *(Copy the `<key>...</key>` value into your secret manager.)*

#### 1-Minute Verification Test (`curl`)

```
# 1. Verify XML API Operational State (System Info — expects HTTP 200 & status="success")
curl -sk -H "X-PAN-KEY: <API_KEY>" \
  "https://<FW_IP>/api/?type=op&cmd=<show><system><info></info></system></show>"

# 2. Verify REST API Config Access (Security Zones — expects HTTP 200 JSON)
curl -sk -H "X-PAN-KEY: <API_KEY>" \
  "https://<FW_IP>/restapi/v11.1/Network/Zones?location=vsys&vsys=vsys1"

```

### Method #2: SSH CLI Fallback (TCP 22 — Universal)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `<Firewall_Mgmt_IP>`

  * **Required Port:** `SSH TCP 22`

  * **Least-Privilege Role:** `Device Administrator (read-only)` or `CollectorRO`

  * **Auth Mechanism:** SSH Key or Password (`set cli pager off` required!)

* **1-Minute Test:**
  `ssh collector_ro@<FW_IP> "show system info"`

### Method #3: PAN-OS WebUI / Panorama (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<Firewall_Mgmt_IP>` (`TCP 443`)

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `Device Administrator (read-only)`

  * **Auth Mechanism:** Browser Login

* **Manual Runbook Checklist:** Export **Policies → Security** (CSV), **Policies → NAT** (CSV), **Network → Interfaces**, **Device → Licenses**, and **Dashboard → High Availability** widget.

### Official Documentation Links

* **Palo Alto Networks PAN-OS XML API Reference:** `https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-panorama-api/pan-os-xml-api-request-types`

* **Palo Alto Networks PAN-OS REST API Reference:** `https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-panorama-api/get-started-with-the-pan-os-rest-api`

* **Palo Alto Networks End-of-Life Summary:** `https://www.paloaltonetworks.com/services/support/end-of-life-announcements/end-of-life-summary`

## 4. Verified Endpoints, Commands & Unit Semantics

### Hybrid XML + REST API Strategy (CRITICAL)

* **Why Both APIs Are Needed:** PAN-OS's **REST API (`/restapi/v11.x/...`)** ONLY exposes *configuration* objects (Policies, NAT, Zones, Addresses). It does **NOT** expose operational/runtime state (Serial Number, PAN-OS version, HA state, Licenses, Active Sessions, Routing Table, Hardware Fan/PSU health, or VPN tunnel status). Always use **XML API (`/api/?type=op`)** for operational state and **REST API** (or `type=config`) for structured policy/object inventory.

* **`vsys` Scoping:** REST API policy/zone/object calls require `?location=vsys&vsys=vsys1` (or loop each `vsys` if multi-vsys is enabled). Note that Panorama-pushed rules appear under `type=op` (`<show><running><security-policy/></running></show>`) even when local REST `SecurityRules` is empty!

### A. Verified PAN-OS XML API (`type=op`) & REST API Calls (16 Core Read-Only Calls)

| \# | Output File | API Type & Request | Feeds Report Sheet(s) | Scope / Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| 1 | `system_info.xml` | XML `op`: `<show><system><info/></system></show>` | Firewall Summary, Vulnerabilities & EOL | Hostname, `ip-address`, `model`, `serial`, `sw-version`, `uptime`, `app-version`, `threat-version`, `wildfire-version`, `multi-vsys` | 
| 2 | `system_resources.xml` | XML `op`: `<show><system><resources/></system></show>` | Firewall Summary | Management Plane CPU, Memory, Load Average | 
| 3 | `system_environmentals.xml` | XML `op`: `<show><system><environmentals/></system></show>` | Hardware & Licenses | Power supplies, fans, thermal sensors (Celsius), alarm status *(minimal/empty on VM-Series)* | 
| 4 | `licenses.xml` | XML `op`: `<request><license><info/></license></request>` | Hardware & Licenses | Active subscriptions (`Threat Prevention`, `WildFire`, `URL Filtering`, `GlobalProtect`, `Support`), expiration dates, `expired` flag | 
| 5 | `ha_state.xml` | XML `op`: `<show><high-availability><state/></high-availability></show>` | High Availability (HA) | HA enabled, mode (`Active-Passive`/`Active-Active`), local state (`active`/`passive`), peer state, config `synchronized` flag, HA1/HA2 link status | 
| 6 | `session_info.xml` | XML `op`: `<show><session><info/></session></show>` | Firewall Summary | `num-active` sessions, `num-max` session capacity, `cps` (connections/sec), `kbps` (throughput) | 
| 7 | `interfaces_all.xml` | XML `op`: `<show><interface>all</interface></show>` | Network Interfaces & Zones | Hardware (`hw`: name, speed, duplex, state, MAC) + Logical (`ifnet`: IP/CIDR, zone, virtual router, tag/VLAN) | 
| 8 | `routing_table.xml` | XML `op`: `<show><routing><route/></routing></show>` | Routing & VPN Tunnels | Active FIB/RIB routes per Virtual Router (`destination`, `nexthop`, `interface`, `flags`, `metric`) | 
| 9 | `vpn_ipsec_sa.xml` | XML `op`: `<show><vpn><ipsec-sa/></vpn></show>` & `<show><vpn><flow/></vpn></show>` | Routing & VPN Tunnels | Active Site-to-Site IPsec VPN tunnels (`name`, `gateway`, `state`, `local-ip`, `peer-ip`, `encap`/`decap` bytes) *(empty if no VPNs)* | 
| 10 | `gp_gateways.xml` | XML `op`: `<show><global-protect-gateway><current-user/></global-protect-gateway></show>` | Routing & VPN Tunnels | Active GlobalProtect remote VPN users count *(optional — empty if GP unused)* | 
| 11 | `zones.json` | REST `GET /restapi/v{ver}/Network/Zones?location=vsys&vsys=vsys1` | Network Interfaces & Zones | Configured Security Zones (`@name`, network type `layer3`/`layer2`/`virtual-wire`, member interfaces) | 
| 12 | `security_rules_local.json` | REST `GET /restapi/v{ver}/Policies/SecurityRules?location=vsys&vsys=vsys1` | Security & NAT Policies | Local Security Policy rules (`@name`, `from`, `to`, `source`, `destination`, `application`, `service`, `action`, `disabled`, `profile-setting`) | 
| 13 | `security_rules_effective.xml` | XML `op`: `<show><running><security-policy/></running></show>` | Security & NAT Policies | **Effective running Security Policy** — captures BOTH local AND Panorama-pushed Pre/Post rules! | 
| 14 | `nat_rules_local.json` | REST `GET /restapi/v{ver}/Policies/NATRules?location=vsys&vsys=vsys1` | Security & NAT Policies | Local NAT rules (`@name`, `from`, `to`, `source`, `destination`, `source-translation`, `destination-translation`, `disabled`) | 
| 15 | `address_objects.json` | REST `GET /restapi/v{ver}/Objects/Addresses?location=vsys&vsys=vsys1` | Security & NAT Policies | Address objects (`@name`, `ip-netmask`/`fqdn`/`ip-range`) | 
| 16 | `panorama_status.xml` | XML `op`: `<show><panorama-status/></show>` | Firewall Summary | Confirms whether firewall is standalone or managed by Panorama (and connected status) | 

### B. Verified SSH CLI Fallback Commands (12 Read-Only Commands -> `.txt`, Always Prepend `set cli pager off`)

1. `show system info` -> `cli_system_info.txt`

2. `show system environmentals` -> `cli_environmentals.txt`

3. `request license info` -> `cli_licenses.txt`

4. `show high-availability state` -> `cli_ha_state.txt`

5. `show session info` -> `cli_session_info.txt`

6. `show interface all` -> `cli_interfaces.txt`

7. `show routing route` -> `cli_routes.txt`

8. `show vpn ipsec-sa` -> `cli_vpn_ipsec.txt`

9. `show running security-policy` -> `cli_security_policy.txt`

10. `show running nat-policy` -> `cli_nat_policy.txt`

11. `show panorama-status` -> `cli_panorama_status.txt`

12. `show admins` -> `cli_admins.txt`

### Unit Semantics Reference

* **Throughput (`session_info.xml`):** `kbps` is in **Kilobits per second** (divide by $10^3$ for Mbps or $10^6$ for Gbps).

* **Session Counts:** `num-active` and `num-max` are raw integer session counts (`(num-active / num-max) * 100 = % Session Table Utilization`).

* **Dates (`licenses.xml`):** Human-readable date strings (`November 30, 2027` or `Never`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Palo Alto Networks PAN-OS XML & REST API schemas using RFC 5737 test IP `192.0.2.230` and generic hostnames.

### `system_info.xml` (`<show><system><info/></system></show>`)

```
<response status="success">
  <result>
    <system>
      <hostname>PA-3420-FW-01</hostname>
      <ip-address>192.0.2.230</ip-address>
      <model>PA-3420</model>
      <serial>021201009988</serial>
      <sw-version>11.2.4</sw-version>
      <app-version>8910-9120</app-version>
      <threat-version>8910-9120</threat-version>
      <wildfire-version>945012-948100</wildfire-version>
      <uptime>84 days, 11:22:05</uptime>
      <multi-vsys>off</multi-vsys>
    </system>
  </result>
</response>

```

### `security_rules_local.json` (`GET /restapi/v11.2/Policies/SecurityRules?location=vsys&vsys=vsys1`)

```
{
  "@status": "success",
  "@code": "19",
  "result": {
    "@total-count": "1",
    "@count": "1",
    "entry": [
      {
        "@name": "ALLOW-CORP-TO-WEB",
        "from": { "member": ["Trust"] },
        "to": { "member": ["Untrust"] },
        "source": { "member": ["NET-CORP-LAN"] },
        "destination": { "member": ["any"] },
        "application": { "member": ["ssl", "web-browsing"] },
        "service": { "member": ["application-default"] },
        "action": "allow",
        "disabled": "no"
      }
    ]
  }
}

```

### Edge Case — `error_403_api_key.xml` (Expected XML Response When Role Lacks API Operational Permission)

```
<response status="error" code="403">
  <result>
    <msg>Invalid Credential or Unauthorized API Request</msg>
  </result>
</response>

```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```
flowchart LR
    FW(("Firewall Summary\n[PK: serial / hostname]\nsystem_info.xml + session_info.xml"))
    HA(("High Availability\n[FK: serial]\nha_state.xml"))
    LIC(("Hardware & Licenses\n[FK: serial]\nlicenses.xml + system_environmentals.xml"))
    EOL(("Vulnerabilities & EOL\n[Master DB: model + sw-version]"))

    ZONE(("Security Zones\n[PK: @name]\nzones.json"))
    INT(("Network Interfaces\n[PK: name / FK: zone]\ninterfaces_all.xml"))
    POL(("Security & NAT Policies\n[PK: @name / FK: from/to zone]\nsecurity_rules_effective.xml + nat_rules_local.json"))
    RT(("Routing & VPN Tunnels\n[FK: interface]\nrouting_table.xml + vpn_ipsec_sa.xml"))

    FW -->|serial| HA
    FW -->|serial| LIC
    FW -.->|model + sw-version| EOL
    FW -->|serial| ZONE
    FW -->|serial| INT
    FW -->|serial| POL
    FW -->|serial| RT

    ZONE -->|zone| INT
    ZONE -->|from / to| POL
    INT -->|interface| RT

```

**Core Join Keys:**

* `system_info.serial` / `hostname` → Root Hub Key across all sheets.

* `zones.@name` ↔ `interfaces_all.ifnet.zone` ↔ `security_rules.from/to` & `nat_rules.from/to`.

* `interfaces_all.ifnet.name` ↔ `routing_table.interface` ↔ `vpn_ipsec_sa.interface`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| Firewall Summary | Identity | Hostname | `response.result.system.hostname` | `system_info.xml` | Text | `[WHAT]` Firewall configured hostname `[WHY]` Primary security appliance identifier `[RULE]` Direct string | — | 
| Firewall Summary | Identity | Hardware Model | `response.result.system.model` | `system_info.xml` | Text | `[WHAT]` PA-Series or VM-Series model (`PA-3420`) `[WHY]` Throughput sizing & hardware EOL lookup `[RULE]` Direct string | Vulnerabilities & EOL | 
| Firewall Summary | Identity | Serial Number | `response.result.system.serial` | `system_info.xml` | Text | `[WHAT]` Unique appliance serial number `[WHY]` Primary asset & support contract key `[RULE]` Direct string | — | 
| Firewall Summary | Identity | PAN-OS Version | `response.result.system.sw-version` | `system_info.xml` | Text | `[WHAT]` Running PAN-OS firmware version `[WHY]` Lifecycle & PAN-SA CVE correlation `[RULE]` Direct string | Vulnerabilities & EOL | 
| Firewall Summary | Capacity | Active Sessions | `response.result.num-active` | `session_info.xml` | Count | `[WHAT]` Live concurrent firewall sessions `[WHY]` Compare against `num-max` for capacity planning `[RULE]` Direct integer | — | 
| Firewall Summary | Capacity | Max Session Capacity | `response.result.num-max` | `session_info.xml` | Count | `[WHAT]` Hardware/VM session table ceiling `[WHY]` Denominator for `% Session Utilization` `[RULE]` Direct integer | — | 
| Firewall Summary | Capacity | Live Throughput (Kbps) | `response.result.kbps` | `session_info.xml` | Kbps (Raw) | `[WHAT]` Current data-plane throughput `[WHY]` Bandwidth sizing (`÷ 1000 = Mbps`) `[RULE]` Raw integer Kbps | — | 
| High Availability (HA) | HA Posture | HA Enabled | `response.result.enabled` | `ha_state.xml` | Text | `[WHAT]` `yes` / `no` `[WHY]` Confirms firewall redundancy `[RULE]` Direct string | — | 
| High Availability (HA) | HA Posture | Local HA State | `response.result.group.local-info.state` | `ha_state.xml` | Status | `[WHAT]` `active` / `passive` / `suspended` `[WHY]` Identifies primary traffic-passing node `[RULE]` Direct enum | — | 
| High Availability (HA) | HA Posture | Config Synchronized | `response.result.group.running-sync` | `ha_state.xml` | Status | `[WHAT]` `synchronized` vs `not synchronized` `[WHY]` Flags split-brain / failover risk `[RULE]` Direct enum | — | 
| Network Interfaces & Zones | Interface | Interface Name | `response.result.ifnet.entry[].name` | `interfaces_all.xml` | Text | `[WHAT]` Logical/physical interface (`ethernet1/1`, `ae1.10`, `tunnel.1`) `[WHY]` Primary interface join key `[RULE]` Direct string | Routing & VPN Tunnels | 
| Network Interfaces & Zones | Interface | IPv4 Address / CIDR | `response.result.ifnet.entry[].ip` | `interfaces_all.xml` | IPv4/CIDR | `[WHAT]` Configured L3 interface IP `[WHY]` Network & gateway discovery `[RULE]` Direct string | — | 
| Network Interfaces & Zones | Interface | Security Zone | `response.result.ifnet.entry[].zone` | `interfaces_all.xml` | Text | `[WHAT]` Assigned Security Zone (`Trust`/`Untrust`/`DMZ`) `[WHY]` Joins interface to Security & NAT policies `[RULE]` Join on `zones.@name` | Security & NAT Policies | 
| Security & NAT Policies | Policy | Rule Name | `result.entry[].@name` | `security_rules_local.json` | Text | `[WHAT]` Security policy rule name `[WHY]` Rulebase complexity & migration audit `[RULE]` Direct string (cross-check `security_rules_effective.xml` for Panorama rules!) | — | 
| Security & NAT Policies | Policy | Rule Action | `result.entry[].action` | `security_rules_local.json` | Status | `[WHAT]` `allow` / `deny` / `drop` / `reset-both` `[WHY]` Security posture review `[RULE]` Direct enum | — | 
| Security & NAT Policies | Policy | Rule Disabled | `result.entry[].disabled` | `security_rules_local.json` | Text | `[WHAT]` `yes` / `no` `[WHY]` Identifies unused/disabled rule bloat `[RULE]` Direct string | — | 
| Routing & VPN Tunnels | Routing | Route Destination | `response.result.entry[].destination` | `routing_table.xml` | CIDR | `[WHAT]` Active destination network prefix `[WHY]` Firewall routing & migration cutover map `[RULE]` Direct string | — | 
| Routing & VPN Tunnels | VPN | IPsec Tunnel Name | `response.result.entries.entry[].name` | `vpn_ipsec_sa.xml` | Text | `[WHAT]` Active Site-to-Site IPsec VPN tunnel `[WHY]` Identifies external partner/branch VPN dependencies `[RULE]` Direct string | — | 
| Hardware & Licenses | Licensing | Subscription Feature | `response.result.licenses.entry[].feature` | `licenses.xml` | Text | `[WHAT]` `Threat Prevention`, `WildFire`, `URL Filtering`, `GlobalProtect` `[WHY]` License renewal & security coverage audit `[RULE]` Direct string | — | 
| Hardware & Licenses | Licensing | License Expiration | `response.result.licenses.entry[].expires` | `licenses.xml` | Date | `[WHAT]` Subscription expiration date `[WHY]` Flags expired threat/support licenses `[RULE]` Direct string | — | 
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Hardware / PAN-OS EOL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Palo Alto End-of-Life date `[WHY]` Firewall refresh & upgrade planning `[RULE]` Join on `system_info.model` + `sw-version` | — | 
| Vulnerabilities & EOL | Security *(External DB)* | Critical / High PAN-SA Count | *External Master DB* | `External Master DB` | Count | `[WHAT]` Unpatched Palo Alto Security Advisories `[WHY]` Patch urgency `[RULE]` Join on `system_info.sw-version` | — | 

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: PAN-OS XML + REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`panos_endpoints.txt`):** Dynamically synced to selected report sheets (`api_type|output_filename|path_or_xml_cmd|optional_bool`):

```
xml_op|system_info.xml|<show><system><info/></system></show>|false
xml_op|system_resources.xml|<show><system><resources/></system></show>|false
xml_op|system_environmentals.xml|<show><system><environmentals/></system></show>|true
xml_op|licenses.xml|<request><license><info/></license></request>|false
xml_op|ha_state.xml|<show><high-availability><state/></high-availability></show>|false
xml_op|session_info.xml|<show><session><info/></session></show>|false
xml_op|interfaces_all.xml|<show><interface>all</interface></show>|false
xml_op|routing_table.xml|<show><routing><route/></routing></show>|false
xml_op|vpn_ipsec_sa.xml|<show><vpn><ipsec-sa/></vpn></show>|true
xml_op|gp_gateways.xml|<show><global-protect-gateway><current-user/></global-protect-gateway></show>|true
xml_op|panorama_status.xml|<show><panorama-status/></show>|false
xml_op|security_rules_effective.xml|<show><running><security-policy/></running></show>|false
rest|zones.json|/restapi/v{VER}/Network/Zones?location=vsys&vsys=vsys1|false
rest|security_rules_local.json|/restapi/v{VER}/Policies/SecurityRules?location=vsys&vsys=vsys1|true
rest|nat_rules_local.json|/restapi/v{VER}/Policies/NATRules?location=vsys&vsys=vsys1|true
rest|address_objects.json|/restapi/v{VER}/Objects/Addresses?location=vsys&vsys=vsys1|true

```

* **File 2 (`collect_panos_api.py`):**

  * Python 3 stdlib only (`urllib.request`, `urllib.parse`, `ssl`, `json`, `xml.etree.ElementTree`, `zipfile`, `getpass`).

  * CLI flags: `--host <FW_IP>`, `--port 443`, `--endpoints panos_endpoints.txt`, `--test` *(queries `system_info.xml` only)*.

  * Reads `PANOS_API_KEY` from env var or prompt and sends it strictly in the **`X-PAN-KEY`** HTTP header (never in the URL!).

  * Auto-detects `major.minor` from `system_info.xml` (`sw-version`, e.g., `11.2.4` → `11.2`) and substitutes `{VER}` dynamically into `/restapi/v{VER}/...` URLs!

  * Writes UTC `collection-date.json` and zips all raw `.xml` & `.json` outputs into `paloalto_panos_raw_<host>_<timestamp>.zip`.

### Method #2: SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`panos_cli_commands.txt`):** `output_filename|panos_show_command`.

* **File 2 (`collect_panos_ssh.sh`):** Sends `set cli pager off` before looping File 1 over SSH, saving `.txt` outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail | 
| ----- | ----- | ----- | ----- | 
| **1** | **Type A** *(API Split)* | **REST API Alone Cannot Collect Hardware, HA, Licenses, or Sessions** | PAN-OS REST API (`/restapi/v11.x/`) only covers *configuration* objects. Always pair it with XML API (`/api/?type=op`) for live operational state. | 
| **2** | **Type A** *(Panorama Push)* | **Local REST `SecurityRules` Appears Empty on Panorama-Managed Firewalls** | When policies are pushed from Panorama Device Groups, local `/Policies/SecurityRules` returns 0 rules. Always collect `security_rules_effective.xml` (`<show><running><security-policy/></running></show>`) to see the true effective rulebase. | 
| **3** | **Type B** *(Security)* | **Passing `?key=` in URL Query String Leaks Credentials** | Older PAN-OS scripts put `?key=<API_KEY>` in the URL, exposing admin keys in proxy/audit logs. Always pass the key in the **`X-PAN-KEY`** HTTP header. | 
| **4** | **Type B** *(Version Path)* | **Hardcoding `/restapi/v11.2/` Fails on PAN-OS 10.2 / 11.1 Firewalls** | PAN-OS REST API URLs require the exact `major.minor` version running on the firewall. Always read `sw-version` from `system_info.xml` first and inject `{VER}` dynamically. | 
| **5** | **Type A** *(Multi-VSYS)* | **Multi-VSYS Firewalls Hide Non-Default Virtual Systems** | Check `system_info.xml` (`<multi-vsys>on</multi-vsys>`). If `on`, loop `vsys1`, `vsys2`, etc. instead of querying `vsys1` only. | 
| **6** | **Type B** *(CLI Paging Hang)* | **SSH CLI Hangs at `lines 1-24` Without `set cli pager off`** | Large outputs like `show running security-policy` or `show routing route` will stall SSH automation unless `set cli pager off` is sent first. | 