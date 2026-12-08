# Device Blueprint: Fortinet FortiGate Next-Generation Firewalls (FortiOS 7.6 / 7.4 / 7.2 / 7.0)

> **Schema Version:** `1.0` | **Blueprint ID:** `fortinet-fortigate-fortios` | **Domain:** `Firewalls & Load Balancers`
>
> **Verification Status:** `official-verified` *(Fortinet Developer Network — FortiOS REST API v2 Reference, FortiOS Administration & CLI Reference Guide, Fortinet Product Life Cycle Matrix — exact late-2026 minor EOS dates flagged where live verification is required)*
>
> **Scope:** Single FortiGate Hardware Appliance or FortiGate-VM *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Firewalls & Load Balancers`

* **Step 2 — Brand:** `Fortinet`

* **Step 3 — Device Model / Hardware Platform Tier:**

  1. **FortiGate Data Center / High-End (1000F–6000F / 7000F Series):** `FG-1000F`, `FG-1800F`, `FG-2600F`, `FG-3000F`, `FG-4200F` *(NP7/CP9 ASIC-accelerated data center perimeter & internal segmentation firewalls)*.

  2. **FortiGate Mid-Range Enterprise (100F–900G Series):** `FG-100F`, `FG-120G`, `FG-200F`, `FG-200G`, `FG-400F`, `FG-600F`, `FG-900G` *(Most common US mid-market & enterprise HA pairs)*.

  3. **FortiGate Entry / Branch / SMB (40F–90G Series):** `FG-40F`, `FG-60F`, `FG-70F`, `FG-80F`, `FG-90G` *(High-volume SMB & SD-WAN branch appliances)*.

  4. **FortiGate-VM (Virtual / Cloud):** Software firewall running on VMware ESXi, KVM, Hyper-V, AWS, Azure, or GCP.

  5. **FortiManager (Centralized Manager — Optional Fleet Aggregator):** Manages fleets via ADOMs & Policy Packages *(note: standalone FortiGate REST API collection captures the live effective running configuration and operational state directly)*.

* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | REST API Support | Deployment Support | Version Delta / Lifecycle Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| **FortiOS 7.6.x** *(Canonical Base)* | **Current Feature / Mature** | REST API v2 (`/api/v2/monitor/*` & `/api/v2/cmdb/*`) | G-Series, F-Series, FortiGate-VM | Current flagship track; enforces `Authorization: Bearer <token>` header (deprecates `?access_token=` in URL) and full SD-WAN/ZTNA telemetry. *\[Needs Official Doc Verification for exact latest 7.6.x build & EOS date\]* | 
| **FortiOS 7.4.x (Mature)** | **Recommended Enterprise** | REST API v2 (`/api/v2/monitor/*` & `/api/v2/cmdb/*`) | G-Series, F-Series, FortiGate-VM | Widely deployed enterprise Mature track; identical `/api/v2/monitor/` and `/api/v2/cmdb/` schemas to 7.6. | 
| **FortiOS 7.2.x** | **Aging / Approaching EOS** | REST API v2 (`/api/v2/monitor/*` & `/api/v2/cmdb/*`) | F-Series, E-Series, FortiGate-VM | **Amber Lifecycle Alert:** Older Mature track; verify exact End of Engineering Support / End of Support against Fortinet Lifecycle Matrix *\[Needs Official Doc Verification\]*. | 
| **FortiOS 7.0.x & 6.4.x** | **End of Support (EOS)** | REST API v2 (`/api/v2/*`) | Legacy E-Series / D-Series / VM | **Red Lifecycle Alert:** Past End of Support. High CVE exposure (SSL-VPN / Management Interface CVEs) — flag immediately for upgrade. | 

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 FortiOS REST API v2 (HTTPS TCP 443)`** — *Preferred & authoritative method; separates live runtime state (`/api/v2/monitor/*`) from configuration objects (`/api/v2/cmdb/*`) using a dedicated Read-Only REST API Admin Bearer token.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 SSH CLI (TCP 22 — get / diagnose / show)`** — *Fallback when HTTPS management or REST API Admin creation is restricted.* -> `mode: two-file-script`, `language: bash` **ONLY**.

  3. **`#3 FortiGate Web GUI / FortiManager (HTTPS TCP 443)`** — *Manual visual verification & configuration backup export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `fortinet`

* **`cpeProduct`:** `fortios`

* **`endoflifeSlug`:** `fortios` *(on `endoflife.date`)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `results.model`, `serial`, `version` (FortiOS build), `build`, `licenses[]` (FortiGuard subscriptions).

  * *Joined from External Master DB:* Hardware Model End-of-Order / EOS (`FG-60E`, `FG-100E`, `FG-200E`), FortiOS Release EOS Date, Fortinet PSIRT Advisories (FG-IR / CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management Plane — What We Query):**

  * **FortiOS Management Engine (`mgmt` / Management Interface):** Hosts the **FortiOS REST API v2 (`/api/v2/monitor/*` & `/api/v2/cmdb/*` on HTTPS TCP 443)**, **Web GUI (`TCP 443`)**, **SSH CLI (`TCP 22`)**, **REST API Admin RBAC (`accprofile`)**, and **FGCP High Availability (HA)** cluster sync.

* **Data Plane (SPU — Security Processing Units: NP7 / CP9 / SoC4 — Never Touched Directly by Collector):**

  * **Hardware-Accelerated Inspection & Forwarding:** Processes traffic across physical/VLAN/aggregate/SD-WAN interfaces, **Virtual Domains (VDOMs — default `root`)**, **Firewall Policies**, **Central/Policy NAT**, **IPsec Site-to-Site VPNs**, **SSL-VPN / ZTNA**, and **Dynamic Routing (BGP/OSPF/Static)**.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & MANAGEMENT CONTROL PLANE ]
  Collector Jump Host (Python REST API v2 / Bash SSH)
        │  HTTPS TCP 443 (Authorization: Bearer <API_TOKEN>)  OR  SSH TCP 22
        ▼
  Trusted Host Subnet / Management VLAN (mgmt interface)
        │
        ▼
  Fortinet FortiGate NGFW (FG-400F-PROD-01 — FortiOS 7.6, Active-Passive FGCP HA)
    ├── /api/v2/monitor/* -> Live Hardware, HA, Licenses, Sessions, Routes, IPsec/SSL-VPN
    ├── /api/v2/cmdb/*    -> Structured Config: Interfaces, Zones, Policies, VIPs, Objects
    └── FortiGuard Services (IPS, Antivirus, Web Filtering, App Control, Support Contract)

[ MIDDLE — VIRTUAL DOMAINS (VDOMs) & POLICY ENGINE ]
  VDOM (root / VDOM_TenantA — scoped via ?vdom=* or ?vdom=root)
    ├── Firewall Policies (Src/Dst Interfaces, Addresses, Services, NAT, UTM Profiles)
    ├── Virtual IPs (DNAT) & IP Pools (SNAT)
    └── Routing Table (Static / BGP / OSPF / SD-WAN) & IPsec / SSL-VPN Tunnels

[ BOTTOM — SPU ASICs & PHYSICAL INTERFACE DATA PLANE ]
  NP7 / CP9 / SoC4 Security Processing Units
    ├── Physical / LACP / VLAN / SD-WAN Interfaces (port1..port24, wan1, internal)
    └── FGCP HA Heartbeat Links (ha1 / ha2) ──► [ Secondary HA Peer Unit ]

```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: FortiOS REST API v2 (Preferred — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<FortiGate_Mgmt_IP_or_FQDN>` *(confirm custom HTTPS port if changed from `443`, e.g., `8443`)*

  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → Management Interface; jump host IP MUST be in **Trusted Hosts**!)*

  * **Least-Privilege Role:** Dedicated **REST API Admin** bound to a custom **Read-Only Administrator Profile (`accprofile`)** with `read` on System, Network, Firewall, VPN, and Log *(zero `read-write` permissions; never `super_admin`)*

  * **Auth Mechanism:** Stateless API Token in **`Authorization: Bearer <API_TOKEN>`** header (no login/logout calls required)

#### Client Onboarding Steps (FortiGate Web GUI — \~3 Minutes)

1. Log into `https://<FortiGate_Mgmt_IP>` as `admin` (`super_admin`).

2. **Create Read-Only Admin Profile:**

   * Go to **System → Admin Profiles → Create New** -> Name: `CollectorRO_Profile`.

   * Set **Read** (never Read/Write) on: `System`, `Network`, `Firewall`, `VPN`, `Security Profiles`, and `Log & Report`. Click **OK**.

3. **Create REST API Admin & Capture Token:**

   * Go to **System → Administrators → Create New → REST API Admin**.

   * Username: `collector_api_ro`

   * Administrator Profile: **`CollectorRO_Profile`**

   * Virtual Domains (if multi-VDOM): Select **All VDOMs** (or `root`).

   * **Trusted Hosts:** Add the Collector Jump Host IP/CIDR (e.g., `192.0.2.10/32`). *(CRITICAL: FortiOS blocks API calls from unlisted IPs!)*

   * Click **OK** -> **Copy the generated API Key immediately** (it is shown only once).

#### 1-Minute Verification Test (`curl`)

```
# Verify System Status via Monitor API (expects HTTP 200 OK & "status": "success")
curl -sk "https://<FG_IP>/api/v2/monitor/system/status" \
  -H "Authorization: Bearer <API_TOKEN>" \
  -H "Accept: application/json"

```

### Method #2: SSH CLI Fallback (TCP 22 — Universal)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `<FortiGate_Mgmt_IP>`

  * **Required Port:** `SSH TCP 22`

  * **Least-Privilege Role:** Standard Admin bound to `CollectorRO_Profile` (Read-Only)

  * **Auth Mechanism:** SSH Key or Password (`config system console` -> `set output standard` to disable `--More--` paging!)

* **1-Minute Test:**
  `ssh collector_ro@<FG_IP> "get system status"`

### Method #3: FortiGate Web GUI / FortiManager (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<FortiGate_Mgmt_IP>` (`TCP 443`)

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `CollectorRO_Profile`

  * **Auth Mechanism:** Browser Login

* **Manual Runbook Checklist:** Export **Policy & Objects → Firewall Policy**, **Network → Interfaces**, **System → FortiGuard (Licenses)**, and **System → HA** status.

### Official Documentation Links

* **Fortinet Developer Network — FortiOS REST API Reference:** `https://fndn.fortinet.net/` *(Public overview: `https://docs.fortinet.com/document/fortigate/7.6.0/administration-guide/`)*

* **Fortinet Product Life Cycle Policy:** `https://support.fortinet.com/Information/ProductLifeCycle.aspx`

* **Fortinet PSIRT Security Advisories:** `https://www.fortiguard.com/psirt`

## 4. Verified Endpoints, Commands, VDOM Scoping & Unit Semantics

### Monitor vs. CMDB Split & VDOM Scoping Rules

* **Monitor (`/api/v2/monitor/*`) vs. CMDB (`/api/v2/cmdb/*`):**
  * `/api/v2/monitor/*` returns **live operational state** (Serial, FortiOS version, HA cluster sync, FortiGuard license expiry, live interface link up/down & bytes, active routing table, IPsec/SSL-VPN tunnel status, CPU/RAM/session counts).
  * `/api/v2/cmdb/*` returns **configured objects** (Firewall Policies, Interfaces, Zones, Virtual IPs, IP Pools, Address Objects, Static Routes).
* **Multi-VDOM Scoping (`?vdom=*`):** On single-VDOM firewalls, omitting `?vdom=` defaults to `root`. On **multi-VDOM** firewalls, append `?vdom=*` (or loop each VDOM from `GET /api/v2/cmdb/system/vdom`) so tenant VDOM policies, routes, and VPNs are never missed!

### A. Verified FortiOS REST API v2 `GET` Endpoints (17 Core Read-Only Endpoints)

| \# | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| 1 | `system_status.json` | `GET /api/v2/monitor/system/status` | Firewall Summary, Vulnerabilities & EOL | Hostname, `serial`, `version` (`v7.6.x`), `build`, `results.model`, `vdom` mode | 
| 2 | `system_resources.json` | `GET /api/v2/monitor/system/resource/usage?interval=1-min` | Firewall Summary | Live CPU %, Memory %, Session count (`session`), Setup rate | 
| 3 | `system_ha.json` | `GET /api/v2/monitor/system/ha-checksums` & `GET /api/v2/cmdb/system/ha` | High Availability (HA) | HA mode (`a-p` / `a-a` / `standalone`), cluster peers, `serial`, primary/secondary role, checksum sync state | 
| 4 | `licenses.json` | `GET /api/v2/monitor/license/status` | Hardware & Licenses | FortiCare Support, IPS, Antivirus, Web Filtering, App Control, FortiCloud status & expiration epoch | 
| 5 | `hardware_sensors.json` | `GET /api/v2/monitor/system/sensor-info` | Hardware & Licenses | PSU, Fan, and Thermal sensor health *(empty on FortiGate-VM)* | 
| 6 | `vdoms.json` | `GET /api/v2/cmdb/system/vdom` | Firewall Summary | List of all configured VDOMs (`name`) — drives multi-VDOM awareness | 
| 7 | `interfaces_monitor.json` | `GET /api/v2/monitor/system/interface?vdom=*` | Network Interfaces & Zones | Live `link` (`true`/`false`), `speed` (Mbps), `duplex`, `ip`, `mac`, `tx_bytes`, `rx_bytes`, `tx_errors`, `rx_errors` | 
| 8 | `interfaces_cmdb.json` | `GET /api/v2/cmdb/system/interface?vdom=*` | Network Interfaces & Zones | Configured `name`, `alias`, `type` (`physical`/`vlan`/`aggregate`/`tunnel`), `vdom`, `vlanid`, `ip`, `role` (`wan`/`lan`/`dmz`), `allowaccess` | 
| 9 | `zones.json` | `GET /api/v2/cmdb/system/zone?vdom=*` | Network Interfaces & Zones | Security Zones (`name`, `interface[]`) | 
| 10 | `firewall_policies.json` | `GET /api/v2/cmdb/firewall/policy?vdom=*` | Firewall & NAT Policies | Rule `policyid`, `name`, `status` (`enable`/`disable`), `srcintf[]`, `dstintf[]`, `srcaddr[]`, `dstaddr[]`, `service[]`, `action` (`accept`/`deny`), `nat`, `utm-status`, `logtraffic` | 
| 11 | `firewall_vips.json` | `GET /api/v2/cmdb/firewall/vip?vdom=*` | Firewall & NAT Policies | Destination NAT / Virtual IPs (`name`, `extip`, `mappedip[]`, `extintf`, `portforward`) | 
| 12 | `firewall_ippools.json` | `GET /api/v2/cmdb/firewall/ippool?vdom=*` | Firewall & NAT Policies | Source NAT IP Pools (`name`, `type`, `startip`, `endip`) | 
| 13 | `firewall_addresses.json` | `GET /api/v2/cmdb/firewall/address?vdom=*` | Firewall & NAT Policies | Address objects (`name`, `type`, `subnet`, `fqdn`) | 
| 14 | `routes_ipv4.json` | `GET /api/v2/monitor/router/ipv4?vdom=*` | Routing & VPN Tunnels | Active IPv4 routing table (`ip_mask`, `gateway`, `interface`, `type` \[`static`/`connected`/`bgp`/`ospf`\], `distance`, `metric`) | 
| 15 | `vpn_ipsec.json` | `GET /api/v2/monitor/vpn/ipsec?vdom=*` | Routing & VPN Tunnels | Live Site-to-Site IPsec tunnels (`name`, `rgwy` \[peer IP\], `proxyid[].status` \[`up`/`down`\], `incoming_bytes`, `outgoing_bytes`) *(empty if no IPsec)* | 
| 16 | `vpn_ssl.json` | `GET /api/v2/monitor/vpn/ssl?vdom=*` | Routing & VPN Tunnels | Active SSL-VPN remote user sessions *(optional — empty if SSL-VPN unused)* | 
| 17 | `sdwan_members.json` | `GET /api/v2/monitor/virtual-wan/members?vdom=*` | Routing & VPN Tunnels | SD-WAN uplink health, SLA latency/jitter/packet-loss *(optional — empty if SD-WAN unused)* | 

### B. Verified SSH CLI Fallback Commands (12 Read-Only Commands -> `.txt`)

 1. `get system status` -> `cli_system_status.txt`

 2. `get system performance status` -> `cli_system_perf.txt`

 3. `get system ha status` -> `cli_ha_status.txt`

 4. `diagnose hardware sysinfo memory; execute sensor list` -> `cli_hardware.txt`

 5. `diagnose debug rating` -> `cli_licenses.txt`

 6. `get system interface physical` -> `cli_interfaces_phys.txt`

 7. `show system interface` -> `cli_interfaces_cfg.txt`

 8. `get router info routing-table all` -> `cli_routes.txt`

 9. `get vpn ipsec tunnel summary` -> `cli_vpn_ipsec.txt`

10. `show firewall policy` -> `cli_firewall_policy.txt`

11. `show firewall vip` -> `cli_firewall_vip.txt`

12. `diagnose sys sdwan health-check` -> `cli_sdwan.txt`

### Unit Semantics Reference

* **Interface Counters (`interfaces_monitor.json`):** `tx_bytes` and `rx_bytes` are cumulative **Bytes**; `speed` is in **Mbps** (e.g., `10000` = 10 Gbps).

* **License Expiration (`licenses.json`):** Unix **epoch seconds** (`expires`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Fortinet FortiOS REST API v2 schemas using RFC 5737 test IP `192.0.2.250` and generic hostnames.

### `system_status.json` (`GET /api/v2/monitor/system/status`)

```
{
  "http_method": "GET",
  "status": "success",
  "serial": "FG400FTK26009988",
  "version": "v7.6.2",
  "build": 3462,
  "vdom": "root",
  "results": {
    "model_name": "FortiGate",
    "model_number": "400F",
    "model": "FGT40F",
    "hostname": "FG-400F-PROD-01",
    "log_disk_status": "available"
  }
}

```

### `firewall_policies.json` (`GET /api/v2/cmdb/firewall/policy?vdom=*`)

```
{
  "http_method": "GET",
  "status": "success",
  "vdom": "root",
  "results": [
    {
      "policyid": 10,
      "name": "ALLOW-CORP-INTERNET",
      "status": "enable",
      "srcintf": [{ "name": "internal" }],
      "dstintf": [{ "name": "wan1" }],
      "srcaddr": [{ "name": "NET-CORP-LAN" }],
      "dstaddr": [{ "name": "all" }],
      "service": [{ "name": "HTTPS" }, { "name": "DNS" }],
      "action": "accept",
      "nat": "enable",
      "utm-status": "enable",
      "logtraffic": "all"
    }
  ]
}

```

### Edge Case — `error_401_trusted_host.json` (HTTP `401 Unauthorized` If Jump Host IP Missing From Trusted Hosts)

```
{
  "http_status": 401,
  "status": "error",
  "message": "Unauthorized: invalid Bearer token or source IP not in REST API Admin Trusted Hosts."
}

```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```
flowchart LR
    FW(("Firewall Summary\n[PK: serial / hostname]\nsystem_status.json + system_resources.json"))
    HA(("High Availability\n[FK: serial]\nsystem_ha.json"))
    LIC(("Hardware & Licenses\n[FK: serial]\nlicenses.json + hardware_sensors.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: model + version]"))

    VDOM(("VDOMs\n[PK: name]\nvdoms.json"))
    INT(("Network Interfaces & Zones\n[PK: name / FK: vdom]\ninterfaces_monitor.json + interfaces_cmdb.json"))
    POL(("Firewall & NAT Policies\n[PK: policyid / FK: vdom, srcintf, dstintf]\nfirewall_policies.json + firewall_vips.json"))
    RT(("Routing & VPN Tunnels\n[FK: vdom, interface]\nroutes_ipv4.json + vpn_ipsec.json"))

    FW -->|serial| HA
    FW -->|serial| LIC
    FW -.->|model + version| EOL
    FW -->|serial| VDOM
    VDOM -->|vdom| INT
    VDOM -->|vdom| POL
    VDOM -->|vdom| RT
    INT -->|srcintf / dstintf| POL
    INT -->|interface| RT

```

**Core Join Keys:**

* `system_status.serial` / `results.hostname` → Root Hub Key across all sheets.

* `vdoms.name` ↔ `interfaces_cmdb.vdom` ↔ `firewall_policies.vdom` ↔ `routes_ipv4.vdom`.

* `interfaces_cmdb.name` ↔ `interfaces_monitor.name` ↔ `firewall_policies.srcintf/dstintf` ↔ `routes_ipv4.interface`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| Firewall Summary | Identity | Hostname | `results.hostname` | `system_status.json` | Text | `[WHAT]` FortiGate configured hostname `[WHY]` Primary firewall identifier `[RULE]` Direct string | — | 
| Firewall Summary | Identity | Hardware Model | `results.model_number` | `system_status.json` | Text | `[WHAT]` FortiGate model (`400F`, `200G`, `VM64`) `[WHY]` Throughput sizing & hardware EOS lookup `[RULE]` Direct string | Vulnerabilities & EOL | 
| Firewall Summary | Identity | Serial Number | `serial` | `system_status.json` | Text | `[WHAT]` Unique FortiGate serial (`FG400F...`) `[WHY]` Primary asset & FortiCare contract key `[RULE]` Direct string | — | 
| Firewall Summary | Identity | FortiOS Version | `version` | `system_status.json` | Text | `[WHAT]` Running FortiOS release (`v7.6.2`) `[WHY]` Lifecycle & Fortinet PSIRT CVE correlation `[RULE]` Direct string | Vulnerabilities & EOL | 
| High Availability (HA) | Cluster | HA Mode | `results.mode` | `system_ha.json` | Status | `[WHAT]` `a-p` (Active-Passive) / `a-a` / `standalone` `[WHY]` Confirms firewall redundancy posture `[RULE]` Direct enum | — | 
| Network Interfaces & Zones | Interface | Interface Name | `results[].name` | `interfaces_cmdb.json` | Text | `[WHAT]` Physical/VLAN/LACP/tunnel interface (`wan1`, `port1`) `[WHY]` Primary interface join key `[RULE]` Direct string | — | 
| Network Interfaces & Zones | Interface | IPv4 Address / Mask | `results[].ip` | `interfaces_cmdb.json` | IPv4/Mask | `[WHAT]` Configured L3 interface IP `[WHY]` Subnet & gateway discovery `[RULE]` Direct string | — | 
| Network Interfaces & Zones | Interface | Link Up State | `results.*.link` | `interfaces_monitor.json` | Boolean | `[WHAT]` Live physical/logical link status `[WHY]` Distinguishes active vs unused ports `[RULE]` Join on interface `name` | — | 
| Firewall & NAT Policies | Policy | Policy ID | `results[].policyid` | `firewall_policies.json` | Integer | `[WHAT]` Unique firewall rule ID `[WHY]` Rulebase audit & migration tracking `[RULE]` Direct integer | — | 
| Firewall & NAT Policies | Policy | Policy Name | `results[].name` | `firewall_policies.json` | Text | `[WHAT]` Human-readable policy label `[WHY]` Application rule mapping `[RULE]` Direct string | — | 
| Firewall & NAT Policies | Policy | Action | `results[].action` | `firewall_policies.json` | Status | `[WHAT]` `accept` / `deny` / `ipsec` `[WHY]` Security posture review `[RULE]` Direct enum | — | 
| Firewall & NAT Policies | Policy | Policy Status | `results[].status` | `firewall_policies.json` | Status | `[WHAT]` `enable` vs `disable` `[WHY]` Identifies disabled/stale rule bloat `[RULE]` Direct enum | — | 
| Firewall & NAT Policies | NAT | Virtual IP (DNAT) | `results[].extip` | `firewall_vips.json` | IPv4 | `[WHAT]` External published DNAT IP `[WHY]` Maps internet-facing services to internal servers `[RULE]` Direct string | — | 
| Routing & VPN Tunnels | Routing | Route Destination | `results[].ip_mask` | `routes_ipv4.json` | CIDR | `[WHAT]` Active IPv4 destination prefix `[WHY]` Routing & cutover map `[RULE]` Direct string | — | 
| Routing & VPN Tunnels | VPN | IPsec Tunnel Name | `results[].name` | `vpn_ipsec.json` | Text | `[WHAT]` Site-to-Site IPsec VPN name `[WHY]` Identifies branch/partner VPN dependencies `[RULE]` Direct string | — | 
| Routing & VPN Tunnels | VPN | Peer Gateway IP | `results[].rgwy` | `vpn_ipsec.json` | IPv4 | `[WHAT]` Remote VPN peer public IP `[WHY]` Cutover coordination with remote sites `[RULE]` Direct string | — | 
| Hardware & Licenses | Licensing | FortiCare / FortiGuard Status | `results.*.status` | `licenses.json` | Status | `[WHAT]` `valid` / `expired` / `unlicensed` `[WHY]` Flags expired support or UTM subscriptions `[RULE]` Direct enum | — | 
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Hardware / FortiOS EOS Date | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Fortinet End-of-Support date `[WHY]` Hardware refresh & OS upgrade planning `[RULE]` Join on `model_number` + `version` | — | 

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: FortiOS REST API v2 (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`fortigate_endpoints.txt`):** Dynamically synced to selected report sheets (`output_filename|api_v2_path|optional_bool`):

```
system_status.json|/api/v2/monitor/system/status|false
system_resources.json|/api/v2/monitor/system/resource/usage?interval=1-min|false
system_ha_cmdb.json|/api/v2/cmdb/system/ha|false
system_ha_checksums.json|/api/v2/monitor/system/ha-checksums|true
licenses.json|/api/v2/monitor/license/status|false
hardware_sensors.json|/api/v2/monitor/system/sensor-info|true
vdoms.json|/api/v2/cmdb/system/vdom|false
interfaces_monitor.json|/api/v2/monitor/system/interface?vdom=*|false
interfaces_cmdb.json|/api/v2/cmdb/system/interface?vdom=*|false
zones.json|/api/v2/cmdb/system/zone?vdom=*|true
firewall_policies.json|/api/v2/cmdb/firewall/policy?vdom=*|false
firewall_vips.json|/api/v2/cmdb/firewall/vip?vdom=*|true
firewall_ippools.json|/api/v2/cmdb/firewall/ippool?vdom=*|true
firewall_addresses.json|/api/v2/cmdb/firewall/address?vdom=*|true
routes_ipv4.json|/api/v2/monitor/router/ipv4?vdom=*|false
vpn_ipsec.json|/api/v2/monitor/vpn/ipsec?vdom=*|true
vpn_ssl.json|/api/v2/monitor/vpn/ssl?vdom=*|true
sdwan_members.json|/api/v2/monitor/virtual-wan/members?vdom=*|true

```

* **File 2 (`collect_fortigate_api.py`):**

  * Python 3 stdlib only (`urllib.request`, `ssl`, `json`, `zipfile`, `getpass`).

  * CLI flags: `--host <FG_IP>`, `--port 443`, `--endpoints fortigate_endpoints.txt`, `--test` *(queries `/api/v2/monitor/system/status` only)*.

  * Reads `FORTIGATE_API_TOKEN` from env var or prompt and passes it strictly in the **`Authorization: Bearer <TOKEN>`** HTTP header (never `?access_token=` in the URL!).

  * Logs optional HTTP `404`/`403` cleanly into `collection_manifest.json`, writes UTC `collection-date.json`, and zips all raw JSON outputs into `fortinet_fortigate_raw_<host>_<timestamp>.zip`.

### Method #2: SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`fortigate_cli_commands.txt`):** `output_filename|fortios_cli_command`.

* **File 2 (`collect_fortigate_ssh.sh`):** Loops File 1 via SSH, saving raw `.txt` outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail | 
| ----- | ----- | ----- | ----- | 
| **1** | **Type B** *(Auth Security)* | **Deprecated `?access_token=` URL Query Parameter Rejected on FortiOS 7.4+/7.6+** | Modern FortiOS disables URL-based API tokens by default for security. Always send the key in the **`Authorization: Bearer <TOKEN>`** HTTP header. | 
| **2** | **Type B** *(Firewall / Access)* | **Missing Jump Host IP in REST API Admin `Trusted Hosts`** | Even with a valid Bearer token, FortiGate returns HTTP `401` if the collector jump host IP is not explicitly listed in the REST API Admin's **Trusted Hosts** CIDR list. | 
| **3** | **Type A** *(VDOM Scope)* | **Omitting `?vdom=*` Silently Hides Non-Root Virtual Domains** | On multi-VDOM FortiGates, querying `/api/v2/cmdb/firewall/policy` without `?vdom=*` returns only the `root` VDOM. Always pass `?vdom=*`. | 
| **4** | **Type A** *(API Split)* | **Confusing `/api/v2/cmdb/` (Config) With `/api/v2/monitor/` (Live State)** | `/cmdb/system/interface` shows configured IPs, NOT whether the cable is plugged in (`link: true/false`). Always pair `/cmdb/` with `/monitor/`. | 
| **5** | **Type B** *(CLI Paging)* | **SSH CLI Hangs at `--More--` on Large Policy Tables** | Unless the admin console is set to `output standard` (or single-command non-interactive SSH is used), `show firewall policy` pauses at `--More--`. | 
| **6** | **Type A** *(Custom HTTPS Port)* | **Custom Admin HTTPS Port (e.g., `8443`)** | Many enterprises move FortiGate Web/API management off port `443` (to avoid conflicting with SSL-VPN on `443`). Always confirm `--port` before running. | 
