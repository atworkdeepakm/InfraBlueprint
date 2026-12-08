# Device Blueprint: F5 BIG-IP (LTM / DNS — TMOS 17.5 / 17.1 / 16.1 / 15.1)

> **Schema Version:** `1.0` | **Blueprint ID:** `f5-bigip-tmos` | **Domain:** `Firewalls & Load Balancers`
>
> **Verification Status:** `official-verified` *(F5 CloudDocs — iControl REST API User Guide, TMSH Reference Guide, F5 BIG-IP Software Support Policy — exact late-2026 minor EOS dates flagged where live verification is required)*
>
> **Scope:** Single BIG-IP Hardware Appliance, VELOS/rSeries Tenant, or Virtual Edition (VE) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Firewalls & Load Balancers`

* **Step 2 — Brand:** `F5`

* **Step 3 — Device Model / Hardware Platform Tier:**

  1. **BIG-IP rSeries (Next-Gen Fixed Appliances):** `r2600`, `r2800`, `r4600`, `r4800`, `r5600`, `r5800`, `r5900`, `r10600`, `r10800`, `r10900` *(Runs F5OS-A host layer + BIG-IP TMOS tenant instances)*.

  2. **BIG-IP VELOS (Next-Gen Modular Chassis):** `CX410` / `CX1610` chassis with `BX110` / `BX520` blades *(Runs F5OS-C host layer + BIG-IP TMOS tenants)*.

  3. **BIG-IP iSeries (Legacy Fixed Appliances):** `i2600`–`i15800` *(High-volume migration source; verify hardware EOSL dates)*.

  4. **BIG-IP Virtual Edition (VE):** Software ADC running on VMware ESXi, KVM, Hyper-V, AWS, Azure, or GCP.

* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | REST API Support | Deployment Support | Version Delta / Lifecycle Notes |
| ----- | ----- | ----- | ----- | ----- |
| **TMOS 17.5.x** *(Canonical Base)* | **Current Flagship** | iControl REST (`/mgmt/tm/*`) | rSeries, VELOS, VE | Current flagship track; full iControl REST parity across LTM, DNS/GTM, HA Sync, SSL certs, and stats. *\[Needs Official Doc Verification for exact 17.5.x EoTS date\]* |
| **TMOS 17.1.x (Long-Term Stability)** | **Recommended Enterprise** | iControl REST (`/mgmt/tm/*`) | rSeries, VELOS, iSeries, VE | Widely deployed LTS baseline; identical `/mgmt/tm/ltm/*` and `/mgmt/tm/sys/*` schemas to 17.5. |
| **TMOS 16.1.x** | **Aging / Approaching EoTS** | iControl REST (`/mgmt/tm/*`) | iSeries, VE | **Amber Lifecycle Alert:** Older LTS track; verify exact End of Technical Support date against F5 K5903 *\[Needs Official Doc Verification\]*. |
| **TMOS 15.1.x & Older** *(e.g. `15.1`, `14.1`)* | **End of Technical Support (EoTS)** | iControl REST (`/mgmt/tm/*`) | Legacy iSeries / VIPRION / VE | **Red Lifecycle Alert:** Past EoTS. High CVE exposure (iControl REST / TMUI CVEs) — flag immediately for upgrade or rSeries/VE migration. |

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 iControl REST API (HTTPS TCP 443)`** — *Preferred & universal across all BIG-IP TMOS 15.x–17.x hardware, rSeries/VELOS tenants, and VE appliances.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 SSH CLI (tmsh — TCP 22)`** — *Fallback when HTTPS management iControl REST is restricted.* -> `mode: two-file-script`, `language: bash` **ONLY**.

  3. **`#3 TMUI Configuration Utility (Web UI — HTTPS TCP 443)`** — *Manual visual verification & UCS/QKView export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `f5`

* **`cpeProduct`:** `big-ip_local_traffic_manager` *(and `big-ip_dns`)*

* **`endoflifeSlug`:** `null` *(Track via Master DB from F5 K5903 Software Support Policy & Hardware EOSL Matrix)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `marketingName` (Model), `chassisId` (Serial Number), `version` (TMOS Version), `build`, `edition`, `provisionedModules[]` (`ltm`, `gtm`, `asm`, `apm`).

  * *Joined from External Master DB:* F5 Hardware EOSL (`iSeries`/`VIPRION`), TMOS Release EoTS Date (K5903), F5 Security Advisories (K-Articles / CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management Plane — What We Query):**

  * **Linux Management OS & `mgmt` Interface:** Runs the **iControl REST daemon (`restjavad` / `icrd`) on HTTPS TCP 443**, **TMUI Web Console (`TCP 443`)**, **SSH `tmsh` (`TCP 22`)**, RBAC (`Auditor` read-only role), and **HA Device Service Clustering (DSC)** config sync.

* **Data Plane (TMM — Traffic Management Microkernel — Never Touched Directly by Collector):**

  * **Full-Proxy Load Balancing Engine:** Processes client connections on **Virtual Servers (VIPs)**, terminates/re-encrypts **SSL/TLS Profiles (Certificates & Keys)**, executes **iRules**, and load-balances traffic to **Pools** containing **Pool Members (`Node IP:Port`)** monitored by **Health Monitors**.

  * **Network Layer:** **VLANs**, **Self IPs** (local & floating), **SNAT Pools**, **Route Domains**, and **Trunks (LACP)**.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & MANAGEMENT CONTROL PLANE ]
  Collector Jump Host (Python iControl REST / Bash SSH tmsh)
        │  HTTPS TCP 443 (X-F5-Auth-Token)  OR  SSH TCP 22 (Auditor Role)
        ▼
  Out-of-Band Management Network (mgmt interface)
        │
        ▼
  F5 BIG-IP Appliance / Tenant (F5-LTM-PROD-01 — TMOS 17.5, Active/Standby HA)
    ├── iControl REST API (:443/mgmt/tm/*) & tmsh CLI (:22)
    ├── System Hardware, Chassis Serial, Licenses & Provisioned Modules (LTM/DNS/ASM/APM)
    └── HA Device Group (DSC Sync State, Failover Status, Active/Standby Peer)

[ MIDDLE — APPLICATION DELIVERY & TRAFFIC CONTROL LAYER ]
  Virtual Servers (VIPs: IP:Port, Partition, SSL Client/Server Profiles, iRules)
        │
        ├──► SSL Certificates & Keys (Expiration Dates — Prevents Outages!)
        └──► Pools (Load-Balancing Method, Health Monitors)
               └──► Pool Members (Node IP:Port, Operational State: Up/Down/Disabled)

[ BOTTOM — NETWORK & TMM DATA PLANE ]
  Traffic Management Microkernel (TMM)
    └── VLANs ──► Self IPs (Local & Floating) ──► SNAT Pools & Routes ──► Backend App Servers
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: iControl REST API (Preferred — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<BIGIP_Mgmt_IP_or_FQDN>`

  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → `mgmt` interface)*

  * **Least-Privilege Role:** **`Auditor`** *(Built-in read-only TMOS RBAC role across `All` partitions — executes `GET` only; zero config/write privileges)*

  * **Auth Mechanism:** `POST /mgmt/shared/authn/login` (`loginProviderName: "tmos"`) → `X-F5-Auth-Token: <token>` header → mandatory `DELETE /mgmt/shared/authz/tokens/<token>` in `finally:` *(default token lifespan: 1200s / 20 min)*

#### Client Onboarding Steps (TMUI Web UI or `tmsh` — ~2 Minutes)

1. Log into `https://<BIGIP_Mgmt_IP>` as `admin` (or SSH via `tmsh`).

2. Create a read-only `Auditor` user with access to **`All`** partitions:

   ```bash
   tmsh create auth user collector_ro password <StrongPass> partition-access add { all-partitions { role auditor } } shell tmsh
   tmsh save sys config
   ```

   *(In TMUI: **System → Users → User List → Create** -> Role = **Auditor**, Partition Access = **All**, Terminal Access = **tmsh**.)*

3. Confirm firewall rules permit **HTTPS TCP 443** from the collector jump host to the BIG-IP management IP.

#### 1-Minute Verification Test (`curl`)

```bash
# 1. Authenticate and capture X-F5-Auth-Token
TOKEN=$(curl -sk -X POST "https://<BIGIP_IP>/mgmt/shared/authn/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"collector_ro","password":"<PASS>","loginProviderName":"tmos"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token']['token'])")

# 2. Verify System Version & Hardware (expects HTTP 200 OK)
curl -sk "https://<BIGIP_IP>/mgmt/tm/sys/version" \
  -H "X-F5-Auth-Token: ${TOKEN}"

# 3. Mandatory Token Cleanup
curl -sk -X DELETE "https://<BIGIP_IP>/mgmt/shared/authz/tokens/${TOKEN}" \
  -H "X-F5-Auth-Token: ${TOKEN}"
```

### Method #2: SSH CLI Fallback (`tmsh` — TCP 22)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `<BIGIP_Mgmt_IP>`

  * **Required Port:** `SSH TCP 22`

  * **Least-Privilege Role:** `Auditor` (`shell tmsh`)

  * **Auth Mechanism:** SSH Key or Password (`modify cli preference pager disabled` or `-q` / single-command `tmsh -c "..."`)

* **1-Minute Test:**
  `ssh collector_ro@<BIGIP_IP> "show sys version"`

### Method #3: TMUI Configuration Utility (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<BIGIP_Mgmt_IP>` (`TCP 443`)

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `Auditor`

  * **Auth Mechanism:** Browser Login

* **Manual Runbook Checklist:** Review **Local Traffic → Virtual Servers / Pools / Nodes**, **System → Certificate Management → Traffic Certificate Management**, **Device Management → Overview (HA Sync)**, and **System → License**.

### Official Documentation Links

* **F5 CloudDocs — iControl REST API User Guide:** `https://clouddocs.f5.com/api/icontrol-rest/`

* **F5 CloudDocs — TMSH Reference Guide:** `https://clouddocs.f5.com/cli/tmsh-reference/latest/`

* **F5 K5903 — BIG-IP Software Support Policy:** `https://my.f5.com/manage/s/article/K5903`

## 4. Verified Endpoints, Commands & Unit Semantics

### Subcollection & Partition Rules (iControl REST)

* **`expandSubcollections=true`:** Appending `?expandSubcollections=true` on `/mgmt/tm/ltm/pool` and `/mgmt/tm/ltm/virtual` returns nested `membersReference.items[]` (pool members) and `profilesReference.items[]` (SSL/HTTP profiles) in a single call instead of N+1 API calls!

* **Multi-Partition Visibility:** Assigning `all-partitions` to the `Auditor` role automatically returns objects from `/Common` and all custom administrative partitions (`partition` field) in one query.

* **Live Operational Stats (`/stats`):** Configuration endpoints (`/mgmt/tm/ltm/virtual`) show configured state (`enabled`/`disabled`), whereas `/stats` endpoints (`/mgmt/tm/ltm/virtual/stats`) show live availability (`available`/`offline`/`unknown`) and traffic counters.

### A. Verified iControl REST `GET` Endpoints (17 Core Read-Only Endpoints)

| # | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes |
| ----- | ----- | ----- | ----- | ----- |
| 1 | `sys_version.json` | `GET /mgmt/tm/sys/version` | Appliance Summary, Vulnerabilities & EOL | TMOS `Version`, `Build`, `Edition`, `Product` |
| 2 | `sys_hardware.json` | `GET /mgmt/tm/sys/hardware` | Appliance Summary, Hardware & Licenses | `marketingName` (Model), `chassisId` (Serial), platform CPU/RAM, PSU/Fan/Temp health |
| 3 | `sys_license.json` | `GET /mgmt/tm/sys/license` | Hardware & Licenses | Registration key, active modules, license expiration, service check date |
| 4 | `sys_provision.json` | `GET /mgmt/tm/sys/provision` | Appliance Summary, Hardware & Licenses | Provisioned modules & levels (`ltm`, `gtm`, `asm`, `apm`, `afm` -> `nominal`/`dedicated`/`none`) |
| 5 | `cm_devices.json` | `GET /mgmt/tm/cm/device` | HA & Device Sync | Cluster peer hostnames, `failoverState` (`active`/`standby`), `managementIp`, `chassisId`, `version` |
| 6 | `cm_sync_status.json` | `GET /mgmt/tm/cm/sync-status` | HA & Device Sync | Global HA sync status (`In Sync`/`Changes Pending`/`Disconnected`) |
| 7 | `ltm_virtuals.json` | `GET /mgmt/tm/ltm/virtual?expandSubcollections=true` | Virtual Servers (VIPs) | VIP `fullPath`, `partition`, `destination` (`IP:Port`), `ipProtocol`, `pool`, `enabled`/`disabled`, `rules[]` (iRules), `profilesReference` (SSL/HTTP profiles), `sourceAddressTranslation` |
| 8 | `ltm_virtual_stats.json` | `GET /mgmt/tm/ltm/virtual/stats` | Virtual Servers (VIPs) | Live `status.availabilityState` (`available`/`offline`/`unknown`), `clientside.curConns`, `clientside.totConns`, `clientside.bitsIn`/`bitsOut` |
| 9 | `ltm_pools.json` | `GET /mgmt/tm/ltm/pool?expandSubcollections=true` | Pools & Members | Pool `fullPath`, `loadBalancingMode`, `monitor`, nested `membersReference.items[]` (`address`, `fullPath`, `state` [`up`/`down`], `session` [`monitor-enabled`/`user-disabled`]) |
| 10 | `ltm_nodes.json` | `GET /mgmt/tm/ltm/node` | Pools & Members | Backend server nodes (`fullPath`, `address`, `state`, `monitor`) |
| 11 | `ltm_irules.json` | `GET /mgmt/tm/ltm/rule` | Virtual Servers (VIPs) | Custom Tcl iRules (`fullPath`, `apiAnonymous` — critical for cloud/ADC migration complexity!) |
| 12 | `ssl_certs.json` | `GET /mgmt/tm/sys/file/ssl-cert` | SSL Certificates | Installed SSL/TLS certs (`fullPath`, `commonName`, `issuer`, `expirationDate` [epoch], `expirationString`, `keyType`, `keySize`) |
| 13 | `net_vlans.json` | `GET /mgmt/tm/net/vlan` | Network (VLANs & Self IPs) | VLAN `fullPath`, `tag` (802.1Q ID), `mtu`, `interfacesReference` |
| 14 | `net_self_ips.json` | `GET /mgmt/tm/net/self` | Network (VLANs & Self IPs) | Self IP `fullPath`, `address` (IP/CIDR), `vlan`, `trafficGroup` (Local vs Floating), `allowService` |
| 15 | `net_routes.json` | `GET /mgmt/tm/net/route` | Network (VLANs & Self IPs) | Static TMM routes (`fullPath`, `network`, `gw`) |
| 16 | `gtm_wideips.json` | `GET /mgmt/tm/gtm/wideip/a` | DNS / GTM (Optional) | Wide IPs if BIG-IP DNS (GTM) is provisioned *(optional — handle 404/empty gracefully if LTM-only)* |
| 17 | `sys_failover.json` | `GET /mgmt/tm/sys/failover` | HA & Device Sync | Local unit failover state summary |

### B. Verified `tmsh` SSH CLI Fallback Commands (12 Read-Only Commands -> `.txt`)

1. `show sys version` -> `cli_sys_version.txt`
2. `show sys hardware` -> `cli_sys_hardware.txt`
3. `show sys license` -> `cli_sys_license.txt`
4. `list sys provision` -> `cli_sys_provision.txt`
5. `show cm sync-status; list cm device` -> `cli_cm_ha.txt`
6. `list ltm virtual` -> `cli_ltm_virtuals.txt`
7. `show ltm virtual` -> `cli_ltm_virtual_stats.txt`
8. `list ltm pool` -> `cli_ltm_pools.txt`
9. `show ltm pool members` -> `cli_ltm_pool_members.txt`
10. `list sys file ssl-cert` -> `cli_ssl_certs.txt`
11. `list net vlan; list net self; list net route` -> `cli_net.txt`
12. `list ltm rule` -> `cli_ltm_rules.txt`

### Unit Semantics Reference

* **SSL Certificate Expiration (`ssl_certs.json`):** `expirationDate` is Unix **epoch seconds** (`expirationString` provides human-readable UTC).

* **Traffic Stats (`ltm_virtual_stats.json`):** `clientside.bitsIn` / `bitsOut` are cumulative **bits** since last stats reset; `curConns` is live concurrent connections.

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official F5 BIG-IP iControl REST API schemas using RFC 5737 test IP `192.0.2.240` and generic VIP/Pool names.

### `ltm_virtuals.json` (`GET /mgmt/tm/ltm/virtual?expandSubcollections=true`)

```json
{
  "kind": "tm:ltm:virtual:virtualcollectionstate",
  "items": [
    {
      "name": "VIP-ERP-HTTPS-443",
      "partition": "Common",
      "fullPath": "/Common/VIP-ERP-HTTPS-443",
      "destination": "/Common/192.0.2.245:443",
      "ipProtocol": "tcp",
      "enabled": true,
      "pool": "/Common/POOL-ERP-WEB-8443",
      "rules": ["/Common/IRULE-HSTS-HEADER"],
      "sourceAddressTranslation": { "type": "automap" }
    }
  ]
}
```

### `ssl_certs.json` (`GET /mgmt/tm/sys/file/ssl-cert`)

```json
{
  "kind": "tm:sys:file:ssl-cert:ssl-certcollectionstate",
  "items": [
    {
      "name": "erp.corp.local.crt",
      "partition": "Common",
      "fullPath": "/Common/erp.corp.local.crt",
      "commonName": "erp.corp.local",
      "expirationDate": 1827878400,
      "expirationString": "Dec 05 00:00:00 2027 GMT",
      "keyType": "rsa-private",
      "keySize": 2048
    }
  ]
}
```

### Edge Case — `error_401_token_expired.json` (HTTP `401 Unauthorized` After 20-Minute Token Timeout)

```json
{
  "code": 401,
  "message": "Authentication failed: X-F5-Auth-Token has expired.",
  "errorStack": []
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    SYS(("Appliance Summary\n[PK: chassisId / hostname]\nsys_version.json + sys_hardware.json"))
    HA(("HA & Device Sync\n[FK: chassisId]\ncm_devices.json + cm_sync_status.json"))
    LIC(("Hardware & Licenses\n[FK: chassisId]\nsys_license.json + sys_provision.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: marketingName + Version]"))

    VIP(("Virtual Servers VIPs\n[PK: fullPath / FK: pool]\nltm_virtuals.json + ltm_virtual_stats.json"))
    POOL(("Pools & Members\n[PK: fullPath]\nltm_pools.json + ltm_nodes.json"))
    SSL(("SSL Certificates\n[PK: fullPath]\nssl_certs.json"))
    NET(("Network VLANs & Self IPs\n[PK: fullPath]\nnet_vlans.json + net_self_ips.json"))

    SYS -->|chassisId| HA
    SYS -->|chassisId| LIC
    SYS -.->|model + version| EOL
    SYS -->|hostname| VIP
    SYS -->|hostname| NET

    VIP -->|pool| POOL
    VIP -.->|SSL Profile| SSL
```

**Core Join Keys:**

* `sys_hardware.chassisId` / `cm_devices.hostname` → Root Hub Key across all sheets.

* `ltm_virtuals.fullPath` ↔ `ltm_virtual_stats` nested key.

* `ltm_virtuals.pool` ↔ `ltm_pools.fullPath`.

* `ltm_pools.membersReference.items[].address` ↔ `ltm_nodes.address`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| Appliance Summary | Identity | Model / Platform | `entries.*.nestedStats.entries.marketingName.description` | `sys_hardware.json` | Text | `[WHAT]` BIG-IP hardware/VE model (`r5800`, `i4800`, `VE`) `[WHY]` Throughput sizing & hardware EOSL lookup `[RULE]` Direct string | Vulnerabilities & EOL |
| Appliance Summary | Identity | Chassis Serial | `entries.*.nestedStats.entries.chassisId.description` | `sys_hardware.json` | Text | `[WHAT]` Unique appliance/tenant serial `[WHY]` Primary asset & support contract key `[RULE]` Direct string | — |
| Appliance Summary | Identity | TMOS Version | `entries.*.nestedStats.entries.Version.description` | `sys_version.json` | Text | `[WHAT]` Installed BIG-IP TMOS release (`17.5.1`) `[WHY]` Lifecycle & F5 CVE correlation `[RULE]` Direct string | Vulnerabilities & EOL |
| HA & Device Sync | Cluster | Failover State | `items[].failoverState` | `cm_devices.json` | Status | `[WHAT]` `active` vs `standby` `[WHY]` Identifies active traffic-handling unit `[RULE]` Direct enum | — |
| HA & Device Sync | Cluster | Config Sync Status | `entries.*.nestedStats.entries.status.description` | `cm_sync_status.json` | Status | `[WHAT]` `In Sync` / `Changes Pending` / `Disconnected` `[WHY]` Flags unsynchronized HA failover risk `[RULE]` Direct enum | — |
| Virtual Servers (VIPs) | Identity | Virtual Server Path | `items[].fullPath` | `ltm_virtuals.json` | Text | `[WHAT]` Partition + VIP name (`/Common/VIP-ERP-HTTPS-443`) `[WHY]` Primary application entry point `[RULE]` Direct string | — |
| Virtual Servers (VIPs) | Network | VIP Destination (IP:Port) | `items[].destination` | `ltm_virtuals.json` | IP:Port | `[WHAT]` Client-facing VIP IP and port `[WHY]` DNS & firewall migration mapping `[RULE]` Direct string | — |
| Virtual Servers (VIPs) | Routing | Default Pool | `items[].pool` | `ltm_virtuals.json` | Text | `[WHAT]` Backend server pool serving this VIP `[WHY]` Joins VIP to backend app servers `[RULE]` Join on `ltm_pools.fullPath` | Pools & Members |
| Virtual Servers (VIPs) | Complexity | Attached iRules | `items[].rules` | `ltm_virtuals.json` | Array | `[WHAT]` Custom Tcl iRules bound to VIP `[WHY]` #1 complexity driver when migrating off F5 `[RULE]` Join array as semicolon string | — |
| Virtual Servers (VIPs) | Health | Live Availability | `entries.*.nestedStats.entries."status.availabilityState".description` | `ltm_virtual_stats.json` | Status | `[WHAT]` `available` / `offline` / `unknown` `[WHY]` Distinguishes live apps from dead/unused VIPs `[RULE]` Join on `fullPath` | — |
| Pools & Members | Pool | Pool Path | `items[].fullPath` | `ltm_pools.json` | Text | `[WHAT]` Backend server pool name `[WHY]` Groups application servers `[RULE]` Direct string | — |
| Pools & Members | Member | Member IP Address | `items[].membersReference.items[].address` | `ltm_pools.json` | IPv4/IPv6 | `[WHAT]` Backend server IP `[WHY]` Maps VIPs directly to VM/server inventory `[RULE]` Direct string | — |
| Pools & Members | Member | Member State | `items[].membersReference.items[].state` | `ltm_pools.json` | Status | `[WHAT]` `up` / `down` / `unchecked` `[WHY]` Flags degraded backend pools `[RULE]` Direct enum | — |
| SSL Certificates | Identity | Certificate Common Name | `items[].commonName` | `ssl_certs.json` | Text | `[WHAT]` SSL/TLS certificate CN (`erp.corp.local`) `[WHY]` Application TLS inventory `[RULE]` Direct string | — |
| SSL Certificates | Hygiene | Expiration Date (UTC) | `items[].expirationString` | `ssl_certs.json` | Date | `[WHAT]` Certificate expiry timestamp `[WHY]` Flags expired or `< 30` day expiring certs `[RULE]` Direct string (or convert `expirationDate` epoch) | — |
| Network (VLANs & Self IPs) | L2/L3 | Self IP Address | `items[].address` | `net_self_ips.json` | IPv4/CIDR | `[WHAT]` BIG-IP Self IP (`local` or `floating`) `[WHY]` Subnet & gateway mapping `[RULE]` Direct string | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | TMOS / Hardware EOSL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official F5 End of Technical Support date (K5903) `[WHY]` Upgrade & rSeries refresh planning `[RULE]` Join on `marketingName` + `Version` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: iControl REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`f5_endpoints.txt`):** Dynamically synced to selected report sheets (`output_filename|endpoint_path|optional_bool`):

```text
sys_version.json|/mgmt/tm/sys/version|false
sys_hardware.json|/mgmt/tm/sys/hardware|false
sys_license.json|/mgmt/tm/sys/license|false
sys_provision.json|/mgmt/tm/sys/provision|false
cm_devices.json|/mgmt/tm/cm/device|false
cm_sync_status.json|/mgmt/tm/cm/sync-status|false
sys_failover.json|/mgmt/tm/sys/failover|false
ltm_virtuals.json|/mgmt/tm/ltm/virtual?expandSubcollections=true|false
ltm_virtual_stats.json|/mgmt/tm/ltm/virtual/stats|false
ltm_pools.json|/mgmt/tm/ltm/pool?expandSubcollections=true|false
ltm_nodes.json|/mgmt/tm/ltm/node|false
ltm_irules.json|/mgmt/tm/ltm/rule|true
ssl_certs.json|/mgmt/tm/sys/file/ssl-cert|false
net_vlans.json|/mgmt/tm/net/vlan|false
net_self_ips.json|/mgmt/tm/net/self|false
net_routes.json|/mgmt/tm/net/route|false
gtm_wideips.json|/mgmt/tm/gtm/wideip/a|true
```

* **File 2 (`collect_f5_api.py`):**

  * Python 3 stdlib only (`urllib.request`, `ssl`, `json`, `zipfile`, `getpass`).

  * CLI flags: `--host <BIGIP_IP>`, `--port 443`, `--endpoints f5_endpoints.txt`, `--test` *(logs in, queries `/mgmt/tm/sys/version`, deletes token)*.

  * Authenticates via `POST /mgmt/shared/authn/login` (`loginProviderName: "tmos"`), passes `X-F5-Auth-Token` on all `GET`s, logs HTTP `404` on optional `gtm_wideips.json` cleanly, **always calls `DELETE /mgmt/shared/authz/tokens/<token>` in `finally:`**, writes UTC `collection-date.json`, and zips all outputs into `f5_bigip_raw_<host>_<timestamp>.zip`.

### Method #2: SSH `tmsh` Fallback (`Bash` ONLY)

* **File 1 (`f5_tmsh_commands.txt`):** `output_filename|tmsh_command`.

* **File 2 (`collect_f5_tmsh.sh`):** Loops File 1 via non-interactive `ssh collector_ro@<host> "tmsh -q -c '<cmd>'"`, saving `.txt` outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| ----- | ----- | ----- | ----- |
| **1** | **Type B** *(Auth)* | **20-Minute `X-F5-Auth-Token` Timeout & Mandatory `DELETE` Cleanup** | iControl REST tokens default to 1200s and F5 caps active tokens per user. Always revoke the token via `DELETE /mgmt/shared/authz/tokens/<token>` in `finally:`. |
| **2** | **Type A** *(Partitions)* | **Default `/Common`-Only Access Hides Custom Tenant Partitions** | If the `Auditor` account is only granted access to `/Common`, all VIPs, pools, and SSL certs in custom partitions are silently omitted. Always grant `all-partitions`. |
| **3** | **Type A** *(Subcollections)* | **Omitting `?expandSubcollections=true` Hides Pool Members & Profiles** | `GET /mgmt/tm/ltm/pool` returns only a link to `membersReference` unless `?expandSubcollections=true` is appended. |
| **4** | **Type D** *(State vs. Config)* | **`enabled: true` Does NOT Mean the VIP Is Up & Serving Traffic** | A VIP can be administratively `enabled` while all backend pool members are `down` (`offline`). Always join `ltm_virtuals.json` with `ltm_virtual_stats.json` (`status.availabilityState`). |
| **5** | **Type C** *(Nested Stats)* | **`/stats` Endpoints Use Deeply Nested `entries.*.nestedStats.entries` Keys** | Unlike `/ltm/virtual` (`items[]`), `/stats`, `/sys/version`, and `/sys/hardware` return dictionary maps keyed by URLs under `entries`. Parse by iterating `.values()` rather than hardcoding URL keys. |
| **6** | **Type A** *(rSeries / VELOS)* | **BIG-IP Tenant vs. F5OS Host Layer Separation** | On rSeries and VELOS, querying the BIG-IP TMOS tenant collects LTM/DNS/SSL/VIPs, while physical chassis/blade/PSU hardware lives on the separate **F5OS** management IP. |