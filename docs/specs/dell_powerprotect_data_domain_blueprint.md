# Device Blueprint: Dell PowerProtect Data Domain (DDOS 8.6 LTS / 8.3 LTS / 7.13 LTS)

> **Schema Version:** `1.0` | **Blueprint ID:** `dell-data-domain` | **Domain:** `Backup & Data Protection`
>
> **Verification Status:** `official-verified` *(Dell PowerProtect DDOS REST API Reference, DDOS Command Reference Guide, Dell DDOS LTS Lifecycle Matrix)*
>
> **Scope:** Single Data Domain Appliance — Physical (PE) or Virtual Edition (DDVE) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Backup & Data Protection`
* **Step 2 — Brand:** `Dell Technologies`
* **Step 3 — Device Model / Deployment Tier:**
  1. **PowerProtect DD Physical Appliances (PE):** `DD9910`, `DD9410`, `DD6900`, `DD6400`, `DD3300` (and legacy `DD9900`, `DD9400`, `DD6800`, `DD6300`). Includes physical disk enclosures (ES40/DS60), physical NICs/HBAs, and full hardware health telemetry.
  2. **PowerProtect DD Virtual Edition (DDVE):** Software-defined appliance running on VMware ESXi, Hyper-V, KVM, AWS, Azure, or GCP. *Note: Physical enclosure/chassis/shelf hardware endpoints return empty or virtualized metadata.*
  3. **Data Domain Management Center (DDMC):** Multi-appliance centralized manager *(optional fleet aggregator; single-appliance collection remains the authoritative deep-inventory target)*.
* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status | REST API Base Path | Deployment Support | Version Delta / Lifecycle Notes |
| --- | --- | --- | --- | --- |
| **DDOS 8.10.x / 8.7+** *(Current Feature)* | **Current Feature** | `/rest/v1.0`, `/rest/v2.0`, `/rest/v3.0` | PE & DDVE | Latest feature track; full REST v1/v2/v3 parity including expanded Cyber Recovery / Retention Lock and Cloud Tier telemetry. |
| **DDOS 8.6.x (LTS2026)** *(Canonical Base)* | **Recommended LTS** | `/rest/v1.0`, `/rest/v2.0`, `/rest/v3.0` | PE & DDVE | Primary enterprise LTS baseline; stable REST API on `HTTPS TCP 3009` and full SSH CLI parity. |
| **DDOS 8.3.x (LTS2025)** | **Active LTS** | `/rest/v1.0`, `/rest/v2.0` | PE & DDVE | Active LTS track; core system, filesystem, MTree, DDBoost, and replication endpoints identical to 8.6 LTS. |
| **DDOS 7.13.x (LTS2024)** | **Approaching / At EOSS (Dec 31, 2026)** | `/rest/v1.0`, `/rest/v2.0` | PE & DDVE | **Amber/Red Lifecycle Alert:** Reaches End of Standard Support **Dec 31, 2026**. Some `v3.0` REST endpoints are absent — pin collector to `/rest/v1.0` & `/rest/v2.0`. |
| **DDOS 7.10 / 7.7 & Older** | **End of Service Life (EOSL)** | `/rest/v1.0` *(Limited)* | Legacy PE / DDVE | **Red Lifecycle Alert:** EOSL. Missing modern `v2.0` MTree/DDBoost fields — **auto-recommend SSH CLI fallback** alongside REST v1.0. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 DDOS Embedded REST API (HTTPS TCP 3009)`** — *Preferred & universal across Physical (PE) and Virtual (DDVE) appliances.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 SSH CLI (TCP 22 — DDOS Shell)`** — *Fallback when port `3009` is blocked or on legacy EOSL DDOS 7.x appliances.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 Data Domain System Manager (DDSM Web UI — HTTPS TCP 443)`** — *Manual visual verification & AutoSupport/CSV export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `dell`
* **`cpeProduct`:** `powerprotect_ddos`
* **`endoflifeSlug`:** `null` *(Track via Master DB from Dell PowerProtect DDOS Lifecycle Matrix)*
* **Device-Collected vs. External Master DB Separation:**
  * *Collected from Device:* `model`, `serialno`, `version` (DDOS build), `uptime`, `license_scheme`, `is_ddve`.
  * *Joined from External Master DB:* Hardware Model End-of-Service-Life (EOSL), DDOS Release EOSS Date (`7.13 -> Dec 2026`), Dell Security Advisories (DSAs / CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management & Metadata — What We Query):**
  * **DDOS Management Services:** Hosts the embedded **REST API (`HTTPS TCP 3009`)**, **DDSM Web UI (`HTTPS TCP 443`)**, and **SSH CLI (`TCP 22`)**.
  * **Authentication & RBAC:** Validates local or AD/LDAP users against DDOS roles (`user` = read-only, `backup-operator`, `security`, `admin`).
* **Data Plane (Deduplicated Backup Streams — Never Touched Directly by Collector):**
  * **Backup Applications (Clients):** Veeam, Dell NetWorker, Dell PPDM, Dell Avamar, Veritas NetBackup, Commvault, Oracle RMAN writing via **DDBoost** (IP/FC), **NFS**, **CIFS/SMB**, or **VTL (Virtual Tape)**.
  * **Logical Containers (MTrees & Storage Units):** Isolated logical file systems inside the Data Domain filesystem where Retention Lock (Governance / Compliance) and Replication contexts are applied.
  * **Storage Tiers:**
    * **Active Tier:** Local physical disks (RAID-6 shelves on PE) or virtual disks (on DDVE) holding deduplicated, compressed backup blocks.
    * **Cloud Tier (Optional):** Long-term retention (LTR) object storage (AWS S3, Azure Blob, Dell ECS) storing aged backup data.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & CONTROL PLANE ]
  Collector Jump Host (Python 2-File REST / SSH)
        │  HTTPS TCP 3009 (X-DD-AUTH-TOKEN)  OR  SSH TCP 22
        ▼
  Firewall / Management VLAN
        │
        ▼
  Dell PowerProtect Data Domain (DD-PROD-01 — PE or DDVE)
    ├── Embedded REST API (:3009/rest/v1.0 & v2.0) + DDSM UI (:443)
    ├── System Identity, Licenses (eLicense) & Active Alerts
    └── Network Interfaces (Eth/LACP/VLAN) & Replication Contexts

[ MIDDLE — LOGICAL PROTECTION & ACCESS LAYER ]
  Backup Servers (Veeam / NetWorker / PPDM / NetBackup)
        │  DDBoost (IP/FC) / NFS / SMB / VTL
        ▼
  DDBoost Storage Units ──► MTrees (/data/col1/<name>)
                              ├── Retention Lock (Governance / Compliance)
                              └── Replication Contexts ──► [ Remote DR Data Domain ]

[ BOTTOM — PHYSICAL / VIRTUAL STORAGE DATA PLANE ]
  DDOS Filesystem (SISL Inline Deduplication & Compression)
    ├── Active Tier (Physical Disk Enclosures / RAID-6 on PE | Virtual Disks on DDVE)
    └── Cloud Tier (Optional LTR — AWS S3 / Azure Blob / Dell ECS)
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: DDOS Embedded REST API (Preferred — HTTPS TCP 3009)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<DD_Management_IP_or_FQDN>:3009`
  * **Required Port:** `HTTPS TCP 3009` *(Collector Jump Host → Data Domain Management Interface — NOT port 443!)*
  * **Least-Privilege Role:** `user` *(Built-in read-only DDOS role — sufficient for all `GET` inventory, capacity, MTree, DDBoost, replication, hardware, and alert endpoints)*
  * **Auth Mechanism:** `POST /rest/v1.0/auth` (JSON `username`/`password`) → returns `X-DD-AUTH-TOKEN` response header → pass `X-DD-AUTH-TOKEN` on every `GET` → mandatory `DELETE /rest/v1.0/auth` in `finally:`

#### Client Onboarding Steps (DDOS SSH CLI or DDSM UI — ~2 Minutes)

1. Log into the Data Domain appliance via SSH or DDSM Web UI (`https://<DD_IP>`) as `sysadmin` (or an `admin` role account).
2. Create a dedicated read-only user with role `user`:
   ```
   user add collector_ro role user
   ```
   *(Enter a strong password when prompted.)*
3. Confirm the REST API service is enabled and listening on TCP 3009:
   ```
   adminaccess show
   ```
   *(Verify `https` is enabled; REST API runs on port `3009` alongside DDSM on `443`.)*
4. Ensure firewall rules permit **TCP 3009** from the collector jump host to the Data Domain management IP.

#### 1-Minute Verification Test (`curl`)

```bash
# 1. Authenticate and extract X-DD-AUTH-TOKEN from response headers (-i / -D -)
TOKEN=$(curl -sk -D - -o /dev/null -X POST "https://<DD_IP>:3009/rest/v1.0/auth" \
  -H "Content-Type: application/json" \
  -d '{"username":"collector_ro","password":"<PASS>"}' \
  | grep -i '^X-DD-AUTH-TOKEN:' | awk '{print $2}' | tr -d '\r')

# 2. Verify System Info (expects HTTP 200 OK)
curl -sk "https://<DD_IP>:3009/rest/v1.0/system" \
  -H "X-DD-AUTH-TOKEN: ${TOKEN}" \
  -H "Accept: application/json"

# 3. Mandatory Session Logout (revokes token)
curl -sk -X DELETE "https://<DD_IP>:3009/rest/v1.0/auth" \
  -H "X-DD-AUTH-TOKEN: ${TOKEN}"
```

### Method #2: SSH CLI Fallback (TCP 22 — DDOS Shell)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `<DD_Management_IP_or_FQDN>`
  * **Required Port:** `SSH TCP 22`
  * **Least-Privilege Role:** `user` *(Read-only DDOS CLI account)*
  * **Auth Mechanism:** SSH Key or Interactive Password (`ssh collector_ro@<DD_IP> "<command>"`)
* **1-Minute Test:**
  `ssh collector_ro@<DD_IP> "system show modelno; system show serialno; system show version"`

### Method #3: Data Domain System Manager (DDSM Web UI — Manual Runbook)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<DD_Management_IP_or_FQDN>` (`TCP 443`)
  * **Required Port:** `HTTPS TCP 443`
  * **Least-Privilege Role:** `user`
  * **Auth Mechanism:** Browser Login
* **Manual Runbook Checklist:** Navigate to **Dashboard** (Active/Cloud Tier capacity & compression), **Data Management → File System**, **Data Management → MTrees**, **Protocols → DD Boost → Storage Units**, **Replication → Contexts**, **Hardware → Storage / Enclosures**, and **Administration → Licenses**.

### Official Documentation Links

* **Dell PowerProtect DDOS REST API Reference:** `https://developer.dell.com/apis/` *(Search: PowerProtect DD)*
* **Dell PowerProtect DDOS Command Reference Guide:** `https://www.dell.com/support/home/` *(Product: PowerProtect DD Series Appliances)*
* **Dell DDOS Release & LTS Support Matrix:** `https://www.dell.com/support/kbdoc/000081611` *[Needs Official Doc Verification for exact KB redirect]*

## 4. Verified Endpoints, Commands, Pagination & Unit Semantics

### Pagination & Session Rules (REST API)

* **Pagination:** Collection endpoints accept `?page=0&size=100` (0-indexed page) and return `paging_info: { "page": 0, "size": 100, "total_entries": 24, "total_pages": 1 }`. Loop `page` from `0` to `total_pages - 1`.
* **System UUID Prefix:** Many `/rest/v1.0/dd-systems/{SYSTEM_ID}/...` and `/rest/v2.0/dd-systems/{SYSTEM_ID}/...` endpoints accept `0` as `{SYSTEM_ID}` for the local appliance (or the `uuid` returned by `GET /rest/v1.0/system`). Using `0` works reliably on single appliances.
* **Session Limit:** Always call `DELETE /rest/v1.0/auth` in `finally:` — Data Domain enforces a strict concurrent REST session cap.

### A. Verified DDOS REST API `GET` Endpoints (16 Core Read-Only Endpoints)

| # | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes |
| --- | --- | --- | --- | --- |
| 1 | `system_info.json` | `GET /rest/v1.0/system` | Appliance Overview, Vulnerabilities & EOL | Hostname, `uuid`, `model`, `serialno`, `version`, `uptime_secs`, `physical_capacity`, `logical_capacity`, `compression_factor` |
| 2 | `dd_systems.json` | `GET /rest/v1.0/dd-systems/0` | Appliance Overview | Detailed system summary, Active Tier & Cloud Tier rollups, `is_ddve` / platform attributes |
| 3 | `filesystem_info.json` | `GET /rest/v1.0/dd-systems/0/file-systems` | Filesystem & Capacity | Filesystem status (`enabled`/`running`), Active Tier vs Cloud Tier pre-comp/post-comp bytes, cleanable bytes, compression ratio |
| 4 | `mtrees.json` | `GET /rest/v2.0/dd-systems/0/mtrees` *(fallback `v1.0`)* | MTrees & Immutability | MTree `name`, `id`, `status`, `pre_comp_bytes`, `post_comp_bytes`, `rl_mode` (**Retention Lock: None / Governance / Compliance**), `tenant_unit`, `quota_config` |
| 5 | `ddboost_storage_units.json` | `GET /rest/v2.0/dd-systems/0/protocols/ddboost/storage-units` *(fallback `v1.0`)* | DDBoost & Protocols | Storage unit `name`, `mtree_name`, `pre_comp_bytes`, `user`, `status`, `tenant_unit` |
| 6 | `ddboost_clients.json` | `GET /rest/v1.0/dd-systems/0/protocols/ddboost/clients` | DDBoost & Protocols | Registered backup servers/clients (`name`, `encryption`, `encryption_strength`, `connection_type`) |
| 7 | `nfs_exports.json` | `GET /rest/v1.0/dd-systems/0/protocols/nfs/exports` | DDBoost & Protocols | NFS export paths, allowed clients, mount options *(empty if NFS unused)* |
| 8 | `cifs_shares.json` | `GET /rest/v1.0/dd-systems/0/protocols/cifs/shares` | DDBoost & Protocols | CIFS/SMB share names, MTree paths, status *(empty if SMB unused)* |
| 9 | `replication_contexts.json` | `GET /rest/v1.0/dd-systems/0/replications` | Replication & DR | Context `id`, `mode` (`source`/`destination`), `source_host`, `source_mtree`, `destination_host`, `destination_mtree`, `state`, `synced_as_of_time`, `lag_secs` |
| 10 | `cloud_units.json` | `GET /rest/v1.0/dd-systems/0/cloud/units` | Filesystem & Capacity | Cloud Tier units (AWS/Azure/ECS), provider, bucket, status, post-comp bytes *(empty if no Cloud Tier)* |
| 11 | `enclosures.json` | `GET /rest/v1.0/dd-systems/0/hardware/storage/enclosures` | Hardware & Disks | Physical chassis & disk shelves (`id`, `model`, `serial_no`, `capacity`, `number_of_disks`) *(empty on DDVE)* |
| 12 | `disks.json` | `GET /rest/v1.0/dd-systems/0/hardware/storage/disks` | Hardware & Disks | Individual disk slots, state (`In Use`/`Spare`/`Failed`), capacity, tier (`Active`/`Cache`), firmware *(virtual disks or empty on DDVE)* |
| 13 | `network_interfaces.json` | `GET /rest/v1.0/dd-systems/0/networks/interfaces` | Network & Interfaces | Interface name (`ethMa`, `ethV0`, `veth0`), link status, speed, IPv4/IPv6, netmask, VLAN, MTU |
| 14 | `alerts_current.json` | `GET /rest/v1.0/dd-systems/0/alerts` | Alerts & Licensing | Active alerts (`id`, `severity`, `class`, `msg`, `alert_gen_epoch`, `state`) |
| 15 | `licenses.json` | `GET /rest/v1.0/dd-systems/0/licenses` | Alerts & Licensing | Installed eLicenses (`feature`, `model`, `capacity`, `expiration_date`, `status` — Active Tier, Cloud Tier, DDBoost, Replication, Retention Lock) |
| 16 | `users.json` | `GET /rest/v1.0/dd-systems/0/users` | Alerts & Licensing | Configured DDOS accounts (`name`, `role`, `status`, `last_login_time`) — metadata only, zero passwords |

### B. Verified SSH CLI Fallback Commands (14 Read-Only Commands -> `.txt`)

1. `system show all` -> `cli_system_show_all.txt`
2. `filesys show space` -> `cli_filesys_space.txt`
3. `filesys show compression` -> `cli_filesys_compression.txt`
4. `mtree list` -> `cli_mtree_list.txt`
5. `mtree show compression` -> `cli_mtree_compression.txt`
6. `mtree retention-lock show status all` -> `cli_retention_lock.txt`
7. `ddboost storage-unit show` -> `cli_ddboost_su.txt`
8. `ddboost clients show config` -> `cli_ddboost_clients.txt`
9. `replication show config` -> `cli_replication_config.txt`
10. `replication status` -> `cli_replication_status.txt`
11. `cloud unit list` -> `cli_cloud_units.txt`
12. `enclosure show summary; disk show state` -> `cli_hardware_disks.txt`
13. `net show settings` -> `cli_net_settings.txt`
14. `elicense show; alerts show current` -> `cli_licenses_alerts.txt`

### Unit Semantics Reference

* **Capacity Fields (REST API):** All capacity fields (`physical_capacity.total`, `physical_capacity.used`, `physical_capacity.available`, `logical_capacity.total`, `pre_comp_bytes`, `post_comp_bytes`) are returned in **raw Bytes** (64-bit integers). Divide by $1024^4$ for **TiB** (matches DDSM UI) or $10^{12}$ for decimal TB.
* **Compression Factor:** Float ratio (e.g., `14.6` = `14.6x` overall deduplication + compression savings).
* **Timestamps:** Unix epoch seconds (`alert_gen_epoch`, `synced_as_of_time`) or integer seconds (`uptime_secs`, `lag_secs`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Dell PowerProtect DDOS REST API schemas using RFC 5737 test IP `192.0.2.140` and generic hostnames.

### `system_info.json` (`GET /rest/v1.0/system`)

```json
{
  "name": "dd-prod-01.corp.local",
  "uuid": "dd000001-2222-4000-8000-000000000001",
  "version": "Data Domain OS 8.6.1.30-1184002",
  "serialno": "APM00264100991",
  "model": "DD6900",
  "uptime": "142 days, 08:14:22",
  "uptime_secs": 12298462,
  "state": "Active",
  "status": "OK",
  "physical_capacity": {
    "total": 109951162777600,
    "used": 60473139527680,
    "available": 49478023249920
  },
  "logical_capacity": {
    "total": 882907837104128
  },
  "compression_factor": 14.6
}
```

### `mtrees.json` (`GET /rest/v2.0/dd-systems/0/mtrees`)

```json
{
  "mtree": [
    {
      "id": "/data/col1/veeam_prod_su01",
      "name": "/data/col1/veeam_prod_su01",
      "status": "RW",
      "pre_comp_bytes": 549755813888000,
      "post_comp_bytes": 38482906972160,
      "rl_mode": "Compliance",
      "rl_min_retention_secs": 1209600,
      "rl_max_retention_secs": 2592000,
      "tenant_unit": "none"
    },
    {
      "id": "/data/col1/networker_gold_lsu",
      "name": "/data/col1/networker_gold_lsu",
      "status": "RW",
      "pre_comp_bytes": 333152023216128,
      "post_comp_bytes": 21990232555520,
      "rl_mode": "Governance",
      "rl_min_retention_secs": 604800,
      "rl_max_retention_secs": 2592000,
      "tenant_unit": "none"
    }
  ],
  "paging_info": { "page": 0, "size": 100, "total_entries": 2, "total_pages": 1 }
}
```

### `replication_contexts.json` (`GET /rest/v1.0/dd-systems/0/replications`)

```json
{
  "contexts": [
    {
      "id": "1",
      "mode": "source",
      "type": "mtree",
      "source_host": "dd-prod-01.corp.local",
      "source_mtree": "/data/col1/veeam_prod_su01",
      "destination_host": "dd-dr-01.corp.local",
      "destination_mtree": "/data/col1/veeam_prod_su01_dr",
      "state": "Connected",
      "enabled": true,
      "synced_as_of_time": 1796452200,
      "lag_secs": 420
    }
  ],
  "paging_info": { "page": 0, "size": 100, "total_entries": 1, "total_pages": 1 }
}
```

### Edge Case — `empty_cloud_units.json` (Valid HTTP `200 OK` When No Cloud Tier Configured)

```json
{
  "cloud_units": [],
  "paging_info": { "page": 0, "size": 100, "total_entries": 0, "total_pages": 0 }
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    SYS(("Data Domain Appliance\n[PK: serialno / uuid]\nsystem_info.json"))
    FS(("Filesystem & Capacity\n[FK: uuid]\nfilesystem_info.json"))
    CLD(("Cloud Tier Units\n[PK: name / FK: uuid]\ncloud_units.json"))
    MT(("MTrees & Immutability\n[PK: name / FK: uuid]\nmtrees.json"))
    DDB(("DDBoost Storage Units\n[PK: name / FK: mtree_name]\nddboost_storage_units.json"))
    REP(("Replication Contexts\n[PK: id / FK: source_mtree]\nreplication_contexts.json"))
    HW(("Hardware & Disks\n[PK: id / FK: serialno]\nenclosures.json + disks.json"))
    NET(("Network Interfaces\n[PK: name / FK: uuid]\nnetwork_interfaces.json"))
    ALR(("Alerts & Licensing\n[FK: uuid]\nalerts_current.json + licenses.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: model + version]"))

    SYS -->|uuid| FS
    SYS -->|uuid| CLD
    SYS -->|uuid| MT
    SYS -->|serialno| HW
    SYS -->|uuid| NET
    SYS -->|uuid| ALR
    SYS -.->|model + version| EOL
    MT -->|mtree_name| DDB
    MT -->|source_mtree| REP
```

**Core Join Keys:**
* `system_info.serialno` / `system_info.uuid` → Root Hub Key across all sheets.
* `mtrees.name` ↔ `ddboost_storage_units.mtree_name` ↔ `replication_contexts.source_mtree` (or `destination_mtree`).
* `enclosures.id` ↔ `disks.enclosure_id`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw Bytes preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Appliance Overview | Identity | Appliance Hostname | `name` | `system_info.json` | Text | `[WHAT]` Data Domain FQDN `[WHY]` Primary backup vault identifier `[RULE]` Direct string | — |
| Appliance Overview | Identity | Model | `model` | `system_info.json` | Text | `[WHAT]` Hardware model (`DD6900`) or `DDVE` `[WHY]` Hardware sizing & EOSL lookup `[RULE]` Direct string | Vulnerabilities & EOL |
| Appliance Overview | Identity | Serial Number | `serialno` | `system_info.json` | Text | `[WHAT]` Unique chassis/appliance serial `[WHY]` Primary asset & support contract key `[RULE]` Direct string | — |
| Appliance Overview | Identity | DDOS Version | `version` | `system_info.json` | Text | `[WHAT]` Installed DDOS firmware string `[WHY]` Lifecycle & DSA security tracking `[RULE]` Direct string; flag `7.13` for Dec 2026 EOSS | Vulnerabilities & EOL |
| Appliance Overview | Capacity Summary | Physical Total (Bytes) | `physical_capacity.total` | `system_info.json` | Bytes (Raw) | `[WHAT]` Total Active Tier usable physical capacity `[WHY]` Hardware expansion planning `[RULE]` Raw integer bytes; NEVER add logical capacity | Filesystem & Capacity |
| Appliance Overview | Capacity Summary | Physical Used (Bytes) | `physical_capacity.used` | `system_info.json` | Bytes (Raw) | `[WHAT]` Post-dedupe physical disk space consumed `[WHY]` Runway & >80% capacity alert `[RULE]` Raw integer bytes | Filesystem & Capacity |
| Appliance Overview | Capacity Summary | Physical Available (Bytes) | `physical_capacity.available` | `system_info.json` | Bytes (Raw) | `[WHAT]` Remaining free physical disk space `[WHY]` Immediate storage headroom `[RULE]` Raw integer bytes | Filesystem & Capacity |
| Appliance Overview | Capacity Summary | Logical Pre-Comp Used (Bytes) | `logical_capacity.total` | `system_info.json` | Bytes (Raw) | `[WHAT]` Total pre-deduplication backup data protected `[WHY]` Measures frontend workload footprint `[RULE]` Raw integer bytes; keep strictly separate from physical | Filesystem & Capacity |
| Appliance Overview | Efficiency | Overall Compression Factor | `compression_factor` | `system_info.json` | Ratio (`x`) | `[WHAT]` Global deduplication + compression multiplier `[WHY]` Validates storage ROI (typically 8x–20x) `[RULE]` Direct float | — |
| MTrees & Immutability | MTree Identity | MTree Path | `mtree[].name` | `mtrees.json` | Text | `[WHAT]` Logical MTree path (`/data/col1/...`) `[WHY]` Primary container key for DDBoost & Replication `[RULE]` Direct string | DDBoost & Protocols |
| MTrees & Immutability | MTree Identity | MTree Status | `mtree[].status` | `mtrees.json` | Status | `[WHAT]` `RW` (Read/Write) vs `RO` (Read-Only Replica) `[WHY]` Distinguishes primary vs DR target MTrees `[RULE]` Direct string | — |
| MTrees & Immutability | Capacity | Pre-Comp Logical (Bytes) | `mtree[].pre_comp_bytes` | `mtrees.json` | Bytes (Raw) | `[WHAT]` Uncompressed logical bytes in MTree `[WHY]` Workload chargeback & sizing `[RULE]` Raw integer bytes | — |
| MTrees & Immutability | Capacity | Post-Comp Physical (Bytes) | `mtree[].post_comp_bytes` | `mtrees.json` | Bytes (Raw) | `[WHAT]` Deduplicated physical bytes consumed `[WHY]` Identifies top physical space consumers `[RULE]` Raw integer bytes | — |
| MTrees & Immutability | Cyber Resilience | Retention Lock Mode | `mtree[].rl_mode` | `mtrees.json` | Status | `[WHAT]` `None` / `Governance` / `Compliance` `[WHY]` Proves ransomware immutability posture `[RULE]` Direct enum (`None` = Not immutable) | — |
| MTrees & Immutability | Cyber Resilience | Min Retention Lock (Secs) | `mtree[].rl_min_retention_secs` | `mtrees.json` | Seconds | `[WHAT]` Minimum immutable lock duration `[WHY]` Audit compliance check `[RULE]` Raw integer seconds (`÷ 86400 = Days`) | — |
| DDBoost & Protocols | Storage Unit | Storage Unit Name | `storage_unit[].name` | `ddboost_storage_units.json` | Text | `[WHAT]` DDBoost target LSU name `[WHY]` Maps directly to Veeam/NetWorker/PPDM device paths `[RULE]` Direct string | — |
| DDBoost & Protocols | Storage Unit | Backing MTree | `storage_unit[].mtree_name` | `ddboost_storage_units.json` | Text | `[WHAT]` Parent MTree path `[WHY]` Joins DDBoost LSU to Retention Lock & Replication `[RULE]` Join on `mtrees.name` | MTrees & Immutability |
| DDBoost & Protocols | Storage Unit | DDBoost User | `storage_unit[].user` | `ddboost_storage_units.json` | Text | `[WHAT]` Dedicated DDBoost service account `[WHY]` Security & credential isolation audit `[RULE]` Direct string | — |
| DDBoost & Protocols | Storage Unit | Pre-Comp Size (Bytes) | `storage_unit[].pre_comp_bytes` | `ddboost_storage_units.json` | Bytes (Raw) | `[WHAT]` Logical backup data written to this LSU `[WHY]` Per-application backup growth `[RULE]` Raw integer bytes | — |
| Replication & DR | Topology | Replication Mode | `contexts[].mode` | `replication_contexts.json` | Status | `[WHAT]` `source` vs `destination` `[WHY]` Identifies DR direction `[RULE]` Direct enum | — |
| Replication & DR | Topology | Source MTree | `contexts[].source_mtree` | `replication_contexts.json` | Text | `[WHAT]` Replicated primary MTree `[WHY]` Confirms critical MTrees have off-site DR `[RULE]` Join on `mtrees.name` | MTrees & Immutability |
| Replication & DR | Topology | Destination Host | `contexts[].destination_host` | `replication_contexts.json` | Text | `[WHAT]` Remote DR Data Domain FQDN `[WHY]` Maps cross-site DR dependency `[RULE]` Direct string | — |
| Replication & DR | Health | Replication State | `contexts[].state` | `replication_contexts.json` | Status | `[WHAT]` `Connected` / `Disconnected` / `Uninitialized` `[WHY]` Flags broken DR replication `[RULE]` Direct enum | — |
| Replication & DR | Health | Replication Lag (Secs) | `contexts[].lag_secs` | `replication_contexts.json` | Seconds | `[WHAT]` Seconds behind primary MTree `[WHY]` Measures actual DR RPO `[RULE]` Raw integer seconds | — |
| Hardware & Disks | Enclosure | Enclosure Model | `enclosures[].model` | `enclosures.json` | Text | `[WHAT]` Chassis / shelf model (`ES40`, `DS60`) `[WHY]` Physical rack & hardware inventory `[RULE]` Direct string (N/A on DDVE) | — |
| Hardware & Disks | Disk | Disk State | `disks[].state` | `disks.json` | Status | `[WHAT]` `In Use` / `Spare` / `Failed` / `Absent` `[WHY]` Flags failed drives or exhausted spares `[RULE]` Direct enum | — |
| Network & Interfaces | Interface | Interface Name | `interfaces[].name` | `network_interfaces.json` | Text | `[WHAT]` Physical/bonded interface (`ethMa`, `veth0`) `[WHY]` Management vs backup data plane audit `[RULE]` Direct string | — |
| Network & Interfaces | Interface | IPv4 Address | `interfaces[].ip_address` | `network_interfaces.json` | IPv4 | `[WHAT]` Configured IP address `[WHY]` Network & firewall mapping `[RULE]` Direct string | — |
| Alerts & Licensing | Alerts | Alert Severity | `alerts[].severity` | `alerts_current.json` | Status | `[WHAT]` `CRITICAL` / `WARNING` / `INFO` `[WHY]` Immediate appliance health triage `[RULE]` Direct enum | — |
| Alerts & Licensing | Alerts | Alert Message | `alerts[].msg` | `alerts_current.json` | Text | `[WHAT]` Diagnostic alert description `[WHY]` Root-cause visibility `[RULE]` Direct string | — |
| Alerts & Licensing | Licensing | Licensed Feature | `licenses[].feature` | `licenses.json` | Text | `[WHAT]` `CAPACITY-ACTIVE`, `DDBOOST`, `REPLICATION`, `RETENTION-LOCK-COMPLIANCE` `[WHY]` Feature & capacity entitlement audit `[RULE]` Direct string | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | DDOS EOSS Date | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Dell End of Standard Support date `[WHY]` Upgrade planning (`7.13 = Dec 2026`) `[RULE]` Join on `system_info.version` major.minor | — |
| Vulnerabilities & EOL | Security *(External DB)* | Critical / High DSA Count | *External Master DB* | `External Master DB` | Count | `[WHAT]` Unpatched Dell Security Advisories `[WHY]` Patch urgency `[RULE]` Join on `system_info.version` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: DDOS REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`dd_endpoints.txt`):** Dynamically synced to selected report sheets (`output_filename|endpoint_path|paginated_bool|optional_bool`):

```text
system_info.json|/rest/v1.0/system|false|false
dd_systems.json|/rest/v1.0/dd-systems/0|false|false
filesystem_info.json|/rest/v1.0/dd-systems/0/file-systems|false|false
mtrees.json|/rest/v2.0/dd-systems/0/mtrees|true|false
ddboost_storage_units.json|/rest/v2.0/dd-systems/0/protocols/ddboost/storage-units|true|true
ddboost_clients.json|/rest/v1.0/dd-systems/0/protocols/ddboost/clients|true|true
nfs_exports.json|/rest/v1.0/dd-systems/0/protocols/nfs/exports|true|true
cifs_shares.json|/rest/v1.0/dd-systems/0/protocols/cifs/shares|true|true
replication_contexts.json|/rest/v1.0/dd-systems/0/replications|true|true
cloud_units.json|/rest/v1.0/dd-systems/0/cloud/units|true|true
enclosures.json|/rest/v1.0/dd-systems/0/hardware/storage/enclosures|false|true
disks.json|/rest/v1.0/dd-systems/0/hardware/storage/disks|true|true
network_interfaces.json|/rest/v1.0/dd-systems/0/networks/interfaces|false|false
alerts_current.json|/rest/v1.0/dd-systems/0/alerts|true|false
licenses.json|/rest/v1.0/dd-systems/0/licenses|false|false
users.json|/rest/v1.0/dd-systems/0/users|true|true
```

* **File 2 (`collect_dd_api.py`):**
  * Python 3 stdlib only (`urllib.request`, `ssl`, `json`, `zipfile`, `getpass`).
  * CLI flags: `--host <IP/FQDN>`, `--port 3009`, `--endpoints dd_endpoints.txt`, `--test` *(authenticates, queries `/rest/v1.0/system`, revokes token)*.
  * Auto-fallback: if a `/rest/v2.0/` endpoint returns HTTP `404` on older DDOS 7.x, retries `/rest/v1.0/` automatically and logs the fallback in `collection_manifest.json`.
  * Paginates via `?page=0&size=100` until `page + 1 >= total_pages`.
  * **Mandatory `finally:` block** sends `DELETE /rest/v1.0/auth` to release the `X-DD-AUTH-TOKEN` session.
  * Packages all JSON outputs + `collection-date.json` into `dell_dd_raw_<host>_<timestamp>.zip`.

### Method #2: SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`dd_cli_commands.txt`):** `output_filename|ddos_cli_command`.
* **File 2 (`collect_dd_ssh.sh`):** Loops File 1 via non-interactive `ssh -o BatchMode=yes` (or SSH key), writes `.txt` files, and archives them into a `.tar.gz`/`.zip`.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| --- | --- | --- | --- |
| **1** | **Type B** *(Port)* | **Querying Port 443 Instead of Port 3009** | Port `443` serves the DDSM Web UI; the DDOS REST API listens on **TCP 3009**. Pointing the script at `:443` returns HTML or HTTP 404. |
| **2** | **Type D** *(Storage Math)* | **Mixing Pre-Comp (Logical) vs. Post-Comp (Physical) Capacity** | `logical_capacity.total` (Pre-Comp) can be 10x–20x larger than `physical_capacity.used` (Post-Comp). Never sum them, and never compare MTree `pre_comp_bytes` directly against physical disk size without noting the deduplication ratio. |
| **3** | **Type D** *(Storage Math)* | **Active Tier vs. Cloud Tier Capacity Separation** | When Cloud Tier (LTR) is enabled, data aged to S3/Azure/ECS lives in `cloud_units.json`, NOT on local physical disks. Keep Active Tier and Cloud Tier capacities in separate columns. |
| **4** | **Type B** *(Session Leak)* | **Skipping `DELETE /rest/v1.0/auth` Exhausts REST Sessions** | Data Domain caps concurrent REST sessions. Always revoke `X-DD-AUTH-TOKEN` in a `finally:` block so repeated collections never lock out DDSM or other monitoring tools. |
| **5** | **Type A** *(Platform Delta)* | **Empty Hardware / Enclosure Endpoints on DDVE** | Virtual Edition (`DDVE`) has no physical chassis or ES40/DS60 disk shelves. Empty `enclosures.json` on a DDVE is normal — check `model` before flagging a Type A missing-data error. |
| **6** | **Type D** *(Lifecycle)* | **DDOS 7.13 LTS2024 EOSS (Dec 31, 2026)** | DDOS 7.13 reaches End of Standard Support on **December 31, 2026** and lacks some `v3.0` REST endpoints. Flag any `7.x` appliance for upgrade to **DDOS 8.6 LTS2026**. |