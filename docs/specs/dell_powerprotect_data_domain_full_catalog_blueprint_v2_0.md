# Device Blueprint: Dell PowerProtect Data Domain — Full Read-Only Catalog (DDOS 8.6 / 8.3 / 7.13 LTS — DDPE & DDVE)

> **Schema Version:** `2.0` *(Full Read-Only Catalog + 3-Tier Permission Engine + Baseline vs. Extended Fields)* | **Blueprint ID:** `dell-data-domain` | **Domain:** `Backup & Data Protection` *(Purpose-Built Backup Appliance — PBBA; supports DD Boost, VTL, NFS, CIFS)*
>
> **Verification Status:** `official-verified` *(Dell PowerProtect DDOS 8.x / 7.13 Administration Guide, DDOS Command Reference Guide, PowerProtect DD REST API Reference `:3009/rest/v1.0` & `/v2.0` & `/v3.0`, DDOS RBAC Roles `user` / `backup-operator` / `limited-admin` / `admin` — verified Dec 2026)*
>
> **Scope:** Single Data Domain Appliance (Physical `DDPE` OR Virtual `DDVE`) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IP `192.0.2.80`)*

---

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping
* **Step 1 — Device Type:** `Backup & Data Protection`
* **Step 2 — Brand:** `Dell Technologies`
* **Step 3 — Device Model / Hardware Platform Tiers:**
  1. **PowerProtect DD Physical Edition (`DDPE` — `DD6400`, `DD6410`, `DD6900`, `DD9400`, `DD9410`, `DD9900`, `DD9910`):** Dedicated hardware appliance with SAS disk enclosures, physical drives, NVRAM, and FC/Ethernet ports.
  2. **PowerProtect DD Virtual Edition (`DDVE`):** Software-defined Data Domain running on VMware, Hyper-V, KVM, AWS, Azure, or GCP *(physical enclosure/shelf/spare-disk endpoints return empty/N/A — normal behavior!)*.
  3. **Legacy Data Domain (`DD6300`, `DD6800`, `DD9300`, `DD9800`):** Older physical appliances running DDOS 7.x; identical core CLI/REST schemas, flagged for hardware EOSL.
* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | REST API Base (`:3009`) | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- |
| **DDOS 8.3 – 8.6+** *(Canonical Base)* | **Current Flagship** | `/rest/v1.0/` & `/rest/v2.0/` & `/rest/v3.0/` | Full modern REST API parity across System, Filesystem/Tiers, MTrees, DD Boost, Replication, Alerts, Hardware, Network, Security/Retention Lock, and Cloud Tier. |
| **DDOS 7.13 LTS** | **Active Enterprise LTS** | `/rest/v1.0/` & `/rest/v2.0/` | Widely deployed Long-Term Support track; identical core `/rest/v1.0/dd-systems/0/*` and `/rest/v2.0/dd-systems/0/*` endpoints. |
| **DDOS 7.7 / 7.10 & Older** | **Approaching / Past EOS** | `/rest/v1.0/` *(Partial v2)* | **Red/Amber Lifecycle Alert:** Flag for DDOS upgrade to 7.13 LTS or 8.x. Use DDOS SSH CLI fallback if specific `/v2.0/` endpoints return HTTP `404`. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 PowerProtect DD REST API (HTTPS TCP 3009)`** — *Preferred & structured JSON; zero indentation/parsing fragility.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 DDOS SSH CLI (TCP 22)`** — *Universal fallback across all DDOS 6.x–8.x versions; required for legacy `DD-ReportHeaders` parity on granular FC port/CIFS counters.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 DD System Manager (Web UI — HTTPS TCP 443)`** — *Manual visual verification & CSV/PDF export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)
* **`cpeVendor`:** `dell`
* **`cpeProduct`:** `powerprotect_dd_os`
* **`endoflifeSlug`:** `null` *(Track via Master DB from Dell PowerProtect DDOS Release Lifecycle & Hardware EOSL)*

---

## 2. Permission Catalog (3-Tier Dynamic RBAC Model)

| Tier | Role / Scope (`roleOrScope`) | Summary | Dynamic Client Setup Steps (`setupSteps` — Shown on `Requirements` Only When Active) |
| :--- | :--- | :--- | :--- |
| **Tier 1 (`least_readonly`)** | `user` | Built-in read-only DDOS role. Can view system info, capacity, MTrees, DD Boost storage units, replication, enclosures, disks, network, and alerts; zero write/delete privileges. | 1. SSH or Web UI (`Administration -> Access -> Local Users -> Create`).<br>2. CLI: `user add collector_ro role user` (enter strong password).<br>3. Verify REST TCP `3009` is reachable from Collector Jump Host. |
| **Tier 2 (`multi_readonly`)** | `limited-admin` *(or `backup-operator`)* | Expanded operational visibility for DD Boost active client connections, cloud profiles, and extended protocol stats where `user` is restricted. | CLI: `user change role collector_ro limited-admin` *(only if `user` returns HTTP `403` on extended DD Boost/Cloud endpoints)*. |
| **Tier 3 (`elevated_optional`)** | `security` / `admin` *(May Be Required)* | Security Officer / Admin roles. **Avoid unless strictly required**—only needed for deep Security/Retention Lock compliance policies, KMIP/encryption key status, or full user/audit configs that return HTTP `403` under `user`. | **Warning:** `admin` grants full write/delete control. Prefer unchecking Tier 3 endpoints in `API & Scope` to stay 100% read-only. |

---

## 3. Full Categorized Read-Only Catalog (REST API `:3009` & SSH CLI Fallback)

> **REST Auth Flow (`:3009`):** `POST /rest/v1.0/auth` (`{"username":"collector_ro","password":"..."}`) -> capture **`X-DD-AUTH-TOKEN`** response header -> send `X-DD-AUTH-TOKEN` on all `GET` calls -> mandatory `DELETE /rest/v1.0/auth` in `finally:`!
> **Pagination:** Pass `?page=0&size=100` and loop while `paging_info.current_page < paging_info.total_pages - 1`.

### Category 1: `core_identity` (System, Hardware, Enclosures, Disks & Licenses — 6 Endpoints)
| # | ID | REST Endpoint (`GET :3009/...`) | SSH CLI Fallback | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 1 | `dd_system` | `/rest/v1.0/system` | `system show all` | `system.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `user` | `System Info`, `Vulnerabilities` |
| 2 | `dd_enclosures` | `/rest/v1.0/dd-systems/0/hardware/enclosures` | `enclosure show summary` | `enclosures.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `user` | `Enclosure` |
| 3 | `dd_disks` | `/rest/v1.0/dd-systems/0/hardware/disks` | `disk show state; disk show hardware` | `disks.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `user` | `Disk` |
| 4 | `dd_licenses` | `/rest/v1.0/dd-systems/0/licenses` | `elicense show all` | `licenses.json` | `Core` | `Yes` | `least_core`, `capacity_finops`, `all_readonly` | `least_readonly` | `user` | `System Info` |
| 5 | `dd_nvram` | `/rest/v1.0/dd-systems/0/hardware/nvram` | `system show nvram` | `nvram.json` | `Extended` | `No` | `health_sla`, `all_readonly` | `least_readonly` | `user` | `System Info` |
| 6 | `dd_autosupport` | `/rest/v1.0/dd-systems/0/support` | `autosupport show all` | `support.json` | `Extended` | `No` | `health_sla`, `security_audit`, `all_readonly` | `least_readonly` | `user` | `System Info` |

### Category 2: `capacity_storage` (Filesystem, Active/Cloud Tiers, MTrees & Cleaning — 6 Endpoints)
| # | ID | REST Endpoint (`GET :3009/...`) | SSH CLI Fallback | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 7 | `dd_fs_space` | `/rest/v1.0/dd-systems/0/file-systems` | `filesys show space; filesys show compression` | `filesystems.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `user` | `Filesystem_Info`, `System Info` |
| 8 | `dd_mtrees` | `/rest/v2.0/dd-systems/0/mtrees` | `mtree list; mtree show compression` | `mtrees.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `security_audit`, `all_readonly` | `least_readonly` | `user` | `Mtree` |
| 9 | `dd_cleaning` | `/rest/v1.0/dd-systems/0/file-systems/clean` | `filesys clean status; filesys clean show schedule` | `fs_clean.json` | `Extended` | `No` | `capacity_finops`, `health_sla`, `all_readonly` | `least_readonly` | `user` | `Filesystem_Info` |
| 10 | `dd_cloud_units` | `/rest/v1.0/dd-systems/0/cloud/units` | `cloud unit list` | `cloud_units.json` | `Extended` | `No` | `capacity_finops`, `migration_sizing`, `all_readonly` | `multi_readonly` | `limited-admin` | `Filesystem_Info` |
| 11 | `dd_snapshots` | `/rest/v1.0/dd-systems/0/snapshots` | `snapshot list mtree *` | `snapshots.json` | `Extended` | `No` | `capacity_finops`, `security_audit`, `all_readonly` | `least_readonly` | `user` | `Mtree` |
| 12 | `dd_quotas` | `/rest/v1.0/dd-systems/0/mtrees/quotas` | `quota capacity show all` | `mtree_quotas.json` | `Extended` | `No` | `capacity_finops`, `all_readonly` | `least_readonly` | `user` | `Mtree` |

### Category 3: `protection_backup` (DD Boost, NFS/CIFS Clients, VTL & Replication — 7 Endpoints)
| # | ID | REST Endpoint (`GET :3009/...`) | SSH CLI Fallback | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 13 | `dd_boost_su` | `/rest/v1.0/dd-systems/0/protocols/ddboost/storage-units` | `ddboost storage-unit show` | `ddboost_storage_units.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `user` | `Client`, `Mtree` |
| 14 | `dd_boost_clients` | `/rest/v1.0/dd-systems/0/protocols/ddboost/clients` | `ddboost clients show config; ddboost show connections` | `ddboost_clients.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `all_readonly` | `multi_readonly` | `limited-admin` | `Client` |
| 15 | `dd_repl_contexts` | `/rest/v2.0/dd-systems/0/replications` | `replication show config; replication show status` | `replications.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `user` | `Replication` |
| 16 | `dd_nfs_exports` | `/rest/v1.0/dd-systems/0/protocols/nfs/exports` | `nfs show clients; nfs show active` | `nfs_exports.json` | `Extended` | `No` | `migration_sizing`, `all_readonly` | `least_readonly` | `user` | `Client` |
| 17 | `dd_cifs_shares` | `/rest/v1.0/dd-systems/0/protocols/cifs/shares` | `cifs share show; cifs show config` | `cifs_shares.json` | `Extended` | `No` | `migration_sizing`, `all_readonly` | `least_readonly` | `user` | `Client` |
| 18 | `dd_vtl_pools` | `/rest/v1.0/dd-systems/0/protocols/vtl/pools` | `vtl show config` | `vtl_pools.json` | `Extended` | `No` | `migration_sizing`, `all_readonly` | `least_readonly` | `user` | `Client` |
| 19 | `dd_ifgroups` | `/rest/v1.0/dd-systems/0/protocols/ddboost/ifgroups` | `ddboost ifgroup show config all` | `ddboost_ifgroups.json` | `Extended` | `No` | `migration_sizing`, `all_readonly` | `least_readonly` | `user` | `Network details` |

### Category 4: `network_connectivity` & `operations_jobs` (Network, FC Ports, Alerts & Stats — 5 Endpoints)
| # | ID | REST Endpoint (`GET :3009/...`) | SSH CLI Fallback | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 20 | `dd_net_ifaces` | `/rest/v1.0/dd-systems/0/networks` | `net show config; net route show table` | `networks.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `user` | `Network details` |
| 21 | `dd_fc_ports` | `/rest/v1.0/dd-systems/0/hardware/ports` | `scsitarget endpoint show list; ddboost fc show` | `ports.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `user` | `Port details` |
| 22 | `dd_alerts` | `/rest/v1.0/dd-systems/0/alerts?filter=status=active` | `alerts show current` | `alerts.json` | `Core` | `Yes` | `least_core`, `health_sla`, `security_audit`, `all_readonly` | `least_readonly` | `user` | `Alerts & Health` |
| 23 | `dd_sys_stats` | `/rest/v1.0/dd-systems/0/stats/system` | `system show stats` | `system_stats.json` | `Extended` | `No` | `health_sla`, `all_readonly` | `least_readonly` | `user` | `System Info` |
| 24 | `dd_ntp_dns` | `/rest/v1.0/dd-systems/0/networks/dns` | `net show dns; ntp show config` | `dns_ntp.json` | `Extended` | `No` | `infra_inventory`, `security_audit`, `all_readonly` | `least_readonly` | `user` | `Network details` |

### Category 5: `security_audit` & `extended_config` (Users, Retention Lock, Encryption, Syslog — 4 Endpoints)
| # | ID | REST Endpoint (`GET :3009/...`) | SSH CLI Fallback | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Permission Note | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| 25 | `dd_users` | `/rest/v1.0/dd-systems/0/users` | `user show list` | `users.json` | `Core` | `Yes` | `least_core`, `security_audit`, `all_readonly` | `least_readonly` | `user` | Lists local DDOS accounts & roles. | `User details` |
| 26 | `dd_encryption` | `/rest/v1.0/dd-systems/0/file-systems/encryption` | `filesys encryption show` | `encryption.json` | `Extended` | `No` | `security_audit`, `all_readonly` | `elevated_optional` | `security` / `admin` | Data-at-rest encryption & KMIP key manager details may return `403` under `user`. | `Security & Compliance` |
| 27 | `dd_ret_lock` | `/rest/v1.0/dd-systems/0/mtrees/retention-lock` | `mtree retention-lock status` | `retention_lock.json` | `Extended` | `No` | `security_audit`, `all_readonly` | `elevated_optional` | `security` / `admin` | Verifies WORM Governance vs. Compliance immutability per MTree. | `Security & Compliance` |
| 28 | `dd_syslog` | `/rest/v1.0/dd-systems/0/logs/syslog` | `log host show` | `syslog.json` | `Extended` | `No` | `security_audit`, `all_readonly` | `least_readonly` | `user` | Verifies external SIEM log forwarding. | `Security & Compliance` |

---

## 4. 8-Column Pre-Parsing Report Header Specification (`Baseline` vs. `Extended`)

> **Strict Standards:** 1 raw field per row; raw Bytes preserved; `Baseline = Yes` matches your production `DD-ReportHeaders` job layout.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | Baseline |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `System Info` | Identity | Appliance Hostname | `name` | `system.json` | Text | Direct 1:1 pull | — | `Yes` |
| `System Info` | Identity | Model (`DDPE` / `DDVE`) | `model` | `system.json` | Text | Direct 1:1 pull (`DD9400`, `DDVE`) | `Vulnerabilities` | `Yes` |
| `System Info` | Identity | Serial Number | `serialno` | `system.json` | Text | Primary appliance join key | — | `Yes` |
| `System Info` | OS | DDOS Version | `version` | `system.json` | Text | Correlates against DDOS EOL / CVE DB | `Vulnerabilities` | `Yes` |
| `Filesystem_Info` | Active Tier | Active Tier Total (Bytes) | `physical_capacity.total` | `filesystems.json` | Bytes (Raw) | Raw Bytes (`÷ 1024^3 = GiB`, `÷ 1024^4 = TiB`) | — | `Yes` |
| `Filesystem_Info` | Active Tier | Active Tier Used (Bytes) | `physical_capacity.used` | `filesystems.json` | Bytes (Raw) | **Post-Comp physical used** — NEVER sum with Pre-Comp! | — | `Yes` |
| `Filesystem_Info` | Active Tier | Cleanable Space (Bytes) | `cleanable_size` | `filesystems.json` | Bytes (Raw) | Expired backup blocks awaiting weekly Cleaning job | — | `Yes` |
| `Filesystem_Info` | Efficiency | Total Compression Factor | `compression_factor` | `filesystems.json` | Ratio (`X:1`) | Overall dedupe × local compression ratio | — | `Yes` |
| `Mtree` | Identity | MTree Path | `mtree[].name` | `mtrees.json` | Text | `/data/col1/<name>` | `Replication` | `Yes` |
| `Mtree` | State | MTree Status (`RW` / `RO`) | `mtree[].status` | `mtrees.json` | Status | Separate `RW` primary from `RO` DR targets to prevent double-counting! | — | `Yes` |
| `Mtree` | Capacity | Pre-Comp Logical Size (Bytes) | `mtree[].logical_capacity.used` | `mtrees.json` | Bytes (Raw) | Logical backup size before dedupe | — | `Yes` |
| `Mtree` | Security *(Ext)* | Retention Lock Mode | `mtree[].retention_lock_mode` | `mtrees.json` | Status | `none` / `governance` / `compliance` (WORM ransomware lock) | — | `No` |
| `Replication` | Topology | Source / Destination MTree | `contexts[].destination_host` | `replications.json` | Text | Remote DR Data Domain appliance | — | `Yes` |
| `Replication` | Health | Replication State | `contexts[].state` | `replications.json` | Status | `normal` / `initializing` / `disconnected` | — | `Yes` |
| `Enclosure` | Hardware | Enclosure Model & Serial | `enclosures[].serialno` | `enclosures.json` | Text | Blank/empty on `DDVE` virtual appliances (expected) | — | `Yes` |
| `Disk` | Hardware | Physical Drive State | `disks[].state` | `disks.json` | Status | `in_use` / `spare` / `failed` | — | `Yes` |
| `Security & Compliance` | Encryption *(Ext)* | Data-at-Rest Encryption State | `encryption_state` | `encryption.json` | Status | `enabled` / `disabled` | — | `No` |

---

## 5. Zero-Access Synthetic Payload Contract

### `system.json` (`GET :3009/rest/v1.0/system`)
```json
{
  "name": "dd9400-prod-01.corp.local",
  "version": "Data Domain OS 8.3.0.10-1142000",
  "serialno": "APM00264100999",
  "model": "DD9400",
  "uptime": "142 days, 08:15",
  "uptime_secs": 12298500,
  "physical_capacity": {
    "total": 439804651110400,
    "used": 175921860444160,
    "available": 263882790666240
  },
  "logical_capacity": {
    "used": 2638827906662400
  },
  "compression_factor": 15.0
}
```

### `mtrees.json` (`GET :3009/rest/v2.0/dd-systems/0/mtrees`)
```json
{
  "mtree": [
    {
      "id": "/data/col1/nw_prod_lsu",
      "name": "/data/col1/nw_prod_lsu",
      "status": "RW",
      "protocol_config": ["ddboost"],
      "logical_capacity": { "used": 1979120929996800 },
      "retention_lock_mode": "governance"
    },
    {
      "id": "/data/col1/dr_replica_site2",
      "name": "/data/col1/dr_replica_site2",
      "status": "RO",
      "protocol_config": ["ddboost"],
      "logical_capacity": { "used": 659706976665600 },
      "retention_lock_mode": "compliance"
    }
  ]
}
```

---

## 6. Critical Data Domain Validation Traps (Types A–D)

| Trap # | Type | Title | Root Cause & Validation Guardrail |
| :---: | :---: | :--- | :--- |
| **1** | **Type D** | **Summing Pre-Comp (Logical) + Post-Comp (Physical)** | Pre-Comp is the original backup size before deduplication; Post-Comp is actual disk used. Never sum them together. |
| **2** | **Type D** | **Double-Counting `RW` Primary + `RO` DR MTrees** | Replicated destination MTrees have `status: "RO"`. Always filter `RW` vs `RO` when summing fleet-wide logical capacity. |
| **3** | **Type B** | **Missing Enclosures / Spare Disks on `DDVE`** | Virtual Data Domain (`DDVE`) runs on hypervisor virtual disks—empty `enclosures.json` and zero spare drives are normal, not a collection failure. |
| **4** | **Type D** | **"Deleted Backups Didn't Free Space" (`cleanable_size`)** | Expired backups sit in `cleanable_size` until Data Domain's weekly **Filesystem Cleaning** job runs. |
| **5** | **Type B** | **Port `3009` vs. `443` & Mandatory `DELETE /auth`** | DD REST API listens on **TCP `3009`** (not `443`), and forgetting `DELETE /rest/v1.0/auth` exhausts session slots on the appliance. |