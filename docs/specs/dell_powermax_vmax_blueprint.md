# Device Blueprint: Dell PowerMax & VMAX All Flash (PowerMaxOS 10.x / 5978 / HYPERMAX 5977)

> **Schema Version:** `1.0` | **Blueprint ID:** `dell-powermax-vmax` | **Domain:** `Storage (SAN / Unified)`
>
> **Verification Status:** `partial-verified` *(Dell Solutions Enabler CLI Reference Guides [SYMCFG / SYMDEV / SYMACCESS / SYMRDF] are open; Unisphere for PowerMax REST API v10.x schemas verified against Dell Developer Portal & KB 000208328 — exact late-2026 Unisphere minor build paths flagged where live verification is required)*
>
> **Scope:** Single PowerMax / VMAX Symmetrix Array (`symmetrixId` 12-Digit SID) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs & Dummy SID `000197801234`)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Storage (SAN / Unified)`

* **Step 2 — Brand:** `Dell Technologies`

* **Step 3 — Device Model / Hardware Platform Tier:**

  1. **PowerMax 2500 / 8500 (Next-Gen NVMe / PowerMaxOS 10.x):** Current flagship Tier-0 enterprise SAN arrays with end-to-end NVMe, inline deduplication/compression, and embedded Unisphere (`eMgmt`).

  2. **PowerMax 2000 / 8000 (NVMe / PowerMaxOS 5978):** Widely deployed enterprise Tier-0 SAN arrays; full Unisphere REST API and Solutions Enabler parity.

  3. **VMAX All Flash (`250F` / `450F` / `850F` / `950F`) & VMAX3 (`100K` / `200K` / `400K`):** Legacy Tier-0 migration sources running HYPERMAX OS `5977` / `5978`.

* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | Unisphere REST Base Path | Hardware Support | Version Delta / Lifecycle Notes |
| ----- | ----- | ----- | ----- | ----- |
| **PowerMaxOS 10.1 / 10.2+** *(Canonical Base)* | **Current Flagship** | `/univmax/restapi/101/` *(or `/102/`)* | PowerMax 2500 / 8500 | Current flagship track; enhanced NVMe/TCP, 64-bit addressing, modern Unisphere 10.x REST endpoints. *\[Needs Official Doc Verification for exact latest Unisphere 10.x minor URI\]* |
| **PowerMaxOS 5978 (Q2/Q3 Releases)** | **Active Enterprise** | `/univmax/restapi/100/` *(or `/92/`)* | PowerMax 2000 / 8000 | Widely deployed enterprise baseline; identical core `/sloprovisioning/symmetrix/{sid}/*` resource paths. |
| **HYPERMAX OS 5977 (VMAX All Flash / VMAX3)** | **Approaching / Past EoSecS** | `/univmax/restapi/92/` *(or SYMAPI CLI)* | VMAX 250F / 450F / 850F / 950F | **Red Lifecycle Alert:** Per Dell KB `000208328`, **VMAX 250F reached End of Security Support (EoSecS) on Sept 30, 2026**, and **VMAX 950F reaches EoSecS on July 31, 2027**. High-priority migration source; SYMAPI CLI (`symcfg`/`symdev`/`symaccess`) works identically. |

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 Unisphere for PowerMax REST API (HTTPS TCP 8443)`** — *Preferred & modern remote JSON API across PowerMax 2000/8000/2500/8500 and VMAX All Flash managed by Unisphere.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 Solutions Enabler / SYMAPI CLI (symcfg / symdev / symaccess)`** — *Authoritative fallback when Unisphere REST is restricted or on legacy VMAX3/VMAX All Flash; runs on a Solutions Enabler management host with Gatekeeper LUNs (`-output xml_e`).* -> `mode: two-file-script`, `language: bash` **ONLY**.

  3. **`#3 Unisphere for PowerMax Web UI (HTTPS TCP 8443)`** — *Manual visual verification & CSV/PDF report export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `dell`

* **`cpeProduct`:** `powermaxos` *(and `vmax_all_flash`)*

* **`endoflifeSlug`:** `null` *(Track via Master DB from Dell KB 000208328 & PowerMax Lifecycle Matrix)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `symmetrixId` (12-digit SID), `model` (`PowerMax_2500`, `PowerMax_8000`, `VMAX250F`), `ucode` (PowerMaxOS/HYPERMAX version), `srp[]`, `storageGroups[]`, `devices[]`.

  * *Joined from External Master DB:* Hardware Model End-of-Service-Life / EoSecS (`VMAX 250F = Sep 30, 2026`; `VMAX 950F = Jul 31, 2027`), PowerMaxOS Release Support Dates, Dell Security Advisories (DSAs / CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Unisphere & Solutions Enabler — What We Query):**

  * **Unisphere for PowerMax (`HTTPS TCP 8443`):** Runs embedded inside PowerMax (`eMgmt` guest containers) or on a standalone management server, translating REST API calls into SYMAPI requests over internal Gatekeeper paths.

  * **Solutions Enabler (`storsrvd` / SYMAPI):** Core Dell CLI engine communicating with the array via in-band Fibre Channel **Gatekeeper LUNs** (small 3–10 MB LUNs) to query `symcfg`, `symdev`, `symaccess`, `symsnapvx`, and `symrdf`.

* **Data Plane (Enginuity / PowerMaxOS Virtual Matrix — Never Touched Directly by Collector):**

  * **Storage Resource Pool (`SRP_1`):** Unified flash pool aggregating all physical NVMe/Flash drives, enforcing **Service Levels (`Diamond`, `Platinum`, `Gold`, `Silver`, `Bronze`)** and inline Data Reduction (DRR).

  * **Thin Devices (`TDEV`s) & Storage Groups (SGs):** Logical LUNs (`device_id` hex, e.g., `000A1`) grouped into **Cascading Storage Groups** (Parent SG → Child SGs).

  * **Masking Views (Auto-Provisioning):** The 3-way glue binding **1 Storage Group** + **1 Port Group** (Front-End FA/OR/SE Directors) + **1 Initiator Group** (Host WWPNs / iSCSI IQNs).

  * **Data Protection:** **SnapVX** (pointer-based local snapshots) and **SRDF** (`SRDF/S` Sync, `SRDF/A` Async, `SRDF/Metro` Active-Active DR replication).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```text
[ TOP — COLLECTION & MANAGEMENT CONTROL PLANE ]
  Collector Jump Host (Python Unisphere REST :8443  OR  Solutions Enabler SYMAPI Host)
        │  HTTPS TCP 8443 (Basic Auth — Monitor Role)  OR  In-Band FC Gatekeeper LUNs
        ▼
  Unisphere for PowerMax (eMgmt / Standalone — /univmax/restapi/101/*)
    ├── System Identity (12-Digit SID: 000197801234, Model, uCode Version)
    └── Solutions Enabler SYMAPI Daemon (storsrvd)

[ MIDDLE — AUTO-PROVISIONING & MASKING VIEW LAYER ]
  Masking View (MV_ESXI_PROD_01)
    ├── Storage Group (Parent SG -> Child SGs -> Service Level: Diamond/Gold)
    ├── Port Group (Front-End Directors: FA-1D:4, FA-2D:4 — Target WWPNs)
    └── Initiator Group (Host / Cluster Initiators — HBA WWPNs / IQNs)

[ BOTTOM — SRP, TDEV & REPLICATION DATA PLANE ]
  Storage Resource Pool (SRP_1 — Effective Used, Subscribed, DRR)
    └── Thin Devices (TDEVs: 000A1..00FFF — WWN 60000970..., Capacity, Allocated %)
          ├── SnapVX Local Snapshots (TimeFinder)
          └── SRDF Replication Groups (R1 Source ◄──► R2 Remote DR Array)
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: Unisphere for PowerMax REST API (Preferred — HTTPS TCP 8443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<Unisphere_IP_or_FQDN>:8443/univmax/restapi`

  * **Required Port:** `HTTPS TCP 8443` *(Collector Jump Host → Unisphere Management IP — NOT port 443!)*

  * **Least-Privilege Role:** **`Monitor`** *(Built-in read-only Unisphere RBAC role — `GET` only; zero provisioning/delete permissions)*

  * **Auth Mechanism:** HTTP Basic Auth over HTTPS (`Authorization: Basic <base64>`) — stateless per request (no logout call required)

#### Client Onboarding Steps (Unisphere Web UI — \~2 Minutes)

1. Log into `https://<Unisphere_IP>:8443` as `smc` or a `SecurityAdmin` user.

2. Navigate to **Settings (Gear Icon) → Users and Groups → Local Users → Create**.

3. Create username `collector_ro` with a strong password and assign Role = **`Monitor`** (Read-Only) across the target Symmetrix ID(s). Click **OK**.

4. Confirm firewall rules permit **HTTPS TCP 8443** from the collector jump host to the Unisphere server IP.

#### 1-Minute Verification Test (`curl`)

```bash
# 1. Verify Unisphere Version (discovers API version track, e.g., 10.1 -> /101/)
curl -sk -u collector_ro:<PASS> -H "Accept: application/json" \
  "https://<Unisphere_IP>:8443/univmax/restapi/version"

# 2. List Managed Symmetrix IDs (expects HTTP 200 OK with symmetrixId[])
curl -sk -u collector_ro:<PASS> -H "Accept: application/json" \
  "https://<Unisphere_IP>:8443/univmax/restapi/101/system/symmetrix"
```

### Method #2: Solutions Enabler / SYMAPI CLI Fallback (`Bash` ONLY)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** Solutions Enabler Management Host (Linux/Windows with Gatekeeper LUNs or `SYMCLI_CONNECT` to `storsrvd`)

  * **Required Port:** Local execution or `SSH TCP 22` *(SYMAPI client-server: `TCP 2707`)*

  * **Least-Privilege Role:** `Monitor` (SYMAPI Auth / `symauth`) or read-only OS user permitted to run `/usr/symcli/bin/sym*`

  * **Auth Mechanism:** OS / SSH login (`-output xml_e` returns structured XML!)

* **1-Minute Test:**
  `symcfg list -output xml_e`

### Method #3: Unisphere for PowerMax Web UI (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<Unisphere_IP>:8443`

  * **Required Port:** `HTTPS TCP 8443`

  * **Least-Privilege Role:** `Monitor`

  * **Auth Mechanism:** Browser Login

* **Manual Runbook Checklist:** Export **System → Dashboard / Storage Resource Pools**, **Storage → Storage Groups / Volumes**, **Hosts → Masking Views / Hosts**, and **Data Protection → SRDF Groups**.

### Official Documentation Links

* **Dell Developer Portal — Unisphere for PowerMax REST API:** `https://developer.dell.com/apis/` *(Search: Unisphere for PowerMax)*

* **Dell Solutions Enabler CLI Reference Guide:** `https://www.dell.com/support/home/` *(Product: Solutions Enabler)*

* **Dell KB `000208328` — VMAX All Flash End of Security Support Dates:** `https://www.dell.com/support/kbdoc/en-us/000208328`

## 4. Verified Endpoints, SYMAPI Commands & Unit Semantics

### Unisphere API Version & Iterator Rules

* **Dynamic Version Path (`/101/`, `/100/`, `/92/`):** Always query `GET /univmax/restapi/version` first to detect the installed Unisphere version (`V10.1.x` → `/101/`, `V10.0.x` → `/100/`, `V9.2.x` → `/92/`).

* **Iterator Pagination (Volumes):** On arrays with 1,000+ TDEVs, `GET /sloprovisioning/symmetrix/{sid}/volume` returns an `id` (Iterator ID) and `count`. Fetch pages via `GET /common/Iterator/{iterator_id}/page?from=1&to=1000` until all volumes are retrieved.

### A. Verified Unisphere REST API `GET` Endpoints (16 Core Read-Only Endpoints)

| \# | Output File | HTTP Endpoint (`/univmax/restapi/{ver}/...`) | Feeds Report Sheet(s) | Scope / Notes |
| ----- | ----- | ----- | ----- | ----- |
| 1 | `unisphere_version.json` | `GET /univmax/restapi/version` | Array Summary | Unisphere version & API level |
| 2 | `symmetrix_list.json` | `GET /system/symmetrix` | Array Summary | All managed 12-digit `symmetrixId`s — drives `{sid}` loops |
| 3 | `symmetrix_detail.json` | `GET /system/symmetrix/{sid}` | Array Summary, Vulnerabilities & EOL | `symmetrixId`, `model`, `ucode`, `device_count`, `local`, `disk_count` |
| 4 | `srp_list.json` | `GET /sloprovisioning/symmetrix/{sid}/srp` + `/srp/{srpId}` | Storage Resource Pools (SRP) | `srpId` (`SRP_1`), `total_usable_cap_gb`, `total_subscribed_cap_gb`, `total_allocated_cap_gb`, `effective_used_capacity_percent`, `data_reduction_ratio_to_one`, `emulation` |
| 5 | `storage_groups.json` | `GET /sloprovisioning/symmetrix/{sid}/storagegroup` + `/{sgId}` | Storage Groups | `storageGroupId`, `slo` (Service Level), `srp`, `num_of_vols`, `cap_gb`, `num_of_masking_views`, `parent_storage_group[]`, `child_storage_group[]`, `compression` |
| 6 | `volumes.json` | `GET /sloprovisioning/symmetrix/{sid}/volume` *(+ Iterator pages)* | Volumes (TDEVs) | `volumeId` (hex `000A1`), `volume_identifier` (Name), `wwn` (`60000970...`), `cap_mb`, `cap_gb`, `allocated_percent`, `status`, `emulation`, `type` (`TDEV`), `storageGroupId[]`, `snapvx_source`, `rdfGroupId[]` |
| 7 | `masking_views.json` | `GET /sloprovisioning/symmetrix/{sid}/maskingview` + `/{mvId}` | Masking Views & Hosts | `maskingViewId`, `storageGroupId`, `hostId` / `hostGroupId`, `portGroupId` |
| 8 | `hosts.json` | `GET /sloprovisioning/symmetrix/{sid}/host` + `/{hostId}` | Masking Views & Hosts | `hostId`, `initiator[]` (WWPNs/IQNs), `num_of_masking_views`, `hostgroup[]`, `type` |
| 9 | `host_groups.json` | `GET /sloprovisioning/symmetrix/{sid}/hostgroup` + `/{hgId}` | Masking Views & Hosts | Cluster host groups (`hostGroupId`, `host[]`, `maskingview[]`) |
| 10 | `port_groups.json` | `GET /sloprovisioning/symmetrix/{sid}/portgroup` + `/{pgId}` | Front-End Ports & Directors | `portGroupId`, `symmetrixPortKey[]` (`directorId`, `portId`), `maskingview[]` |
| 11 | `directors_ports.json` | `GET /system/symmetrix/{sid}/director` + `/{dirId}/port` | Front-End Ports & Directors | Front-end FA/OR/SE director ports: `directorId`, `portId`, `identifier` (Target WWPN), `port_status` (`ON`/`OFF`), `negotiated_speed`, `type` |
| 12 | `initiators.json` | `GET /sloprovisioning/symmetrix/{sid}/initiator` + `/{initId}` | Masking Views & Hosts | `initiatorId` (Host WWPN), `logged_in` (`true`/`false`), `on_fabric`, `host`, `symmetrixPortKey[]` |
| 13 | `srdf_groups.json` | `GET /replication/symmetrix/{sid}/rdf_group` + `/{rdfg}` | Replication (SRDF) & SnapVX | `rdfgNumber`, `label`, `remoteSymmetrix`, `modes[]` (`Synchronous`/`Asynchronous`/`Active`), `numDevices`, `online` *(empty if SRDF unused)* |
| 14 | `snapvx_snapshots.json` | `GET /replication/symmetrix/{sid}/snapshot` | Replication (SRDF) & SnapVX | Active SnapVX snapshot names, source SGs, generation counts, expiration *(empty if SnapVX unused)* |
| 15 | `alerts.json` | `GET /system/symmetrix/{sid}/alert?acknowledged=false` | Alerts & Health | Unacknowledged active hardware/capacity alerts (`alertId`, `severity`, `description`, `created_date_milliseconds`) |
| 16 | `health.json` | `GET /system/symmetrix/{sid}/health` | Array Summary | Overall array health score & component status |

### B. Verified Solutions Enabler / SYMAPI CLI Fallback Commands (12 Read-Only Commands -> `.xml` via `-output xml_e`)

1. `symcfg list -v -output xml_e` -> `symcfg_list.xml`
2. `symcfg -sid <SID> list -srp -detail -output xml_e` -> `srp_pool_info.xml`
3. `symcfg -sid <SID> list -fa all -port -output xml_e` -> `fe_ports.xml`
4. `symdev -sid <SID> list -tdev -detail -output xml_e` -> `symdevice_info.xml`
5. `symsg -sid <SID> list -v -output xml_e` -> `storage_groups.xml`
6. `symaccess -sid <SID> list view -detail -output xml_e` -> `maskingview_info.xml`
7. `symaccess -sid <SID> list -type initiator -detail -output xml_e` -> `initiator_groups.xml`
8. `symaccess -sid <SID> list -type port -detail -output xml_e` -> `port_groups.xml`
9. `symaccess -sid <SID> list logins -output xml_e` -> `fc_logins.xml`
10. `symrdf -sid <SID> list -output xml_e` -> `srdf_info.xml`
11. `symsnapvx -sid <SID> list -output xml_e` -> `snapvx_info.xml`
12. `symdisk -sid <SID> list -output xml_e` -> `symdisk_info.xml`

### Unit Semantics Reference

* **Capacity (`cap_gb`, `cap_mb`, `total_usable_cap_gb`):** Unisphere and SYMAPI report capacities in **binary Base-2** (`GiB` / `MiB` labeled as `GB` / `MB` — divide `cap_mb` by `1024` for GiB, and `cap_gb` by `1024` for TiB).

* **Device IDs (`volumeId`):** Always treat hex device IDs (`000A1`, `001E4`) as **Text strings** so Excel never corrupts `001E4` into scientific notation (`10000`)!

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Dell Unisphere for PowerMax REST API schemas using dummy SID `000197801234` and RFC 5737 test IP `192.0.2.140`.

### `srp_detail.json` (`GET /univmax/restapi/101/sloprovisioning/symmetrix/000197801234/srp/SRP_1`)

```json
{
  "srpId": "SRP_1",
  "num_of_disk_groups": 2,
  "num_of_srp_sg_demands": 14,
  "emulation": "FBA",
  "srp_capacity": {
    "usable_total_terabytes": 120.5,
    "usable_used_terabytes": 58.2,
    "subscribed_total_terabytes": 185.0,
    "effective_used_capacity_percent": 48
  },
  "srp_efficiency": {
    "overall_efficiency_ratio_to_one": 3.4,
    "data_reduction_ratio_to_one": 2.9,
    "data_reduction_enabled_percent": 100
  }
}
```

### `storage_group_detail.json` (`GET /univmax/restapi/101/sloprovisioning/symmetrix/000197801234/storagegroup/SG_ERP_PROD`)

```json
{
  "storageGroupId": "SG_ERP_PROD",
  "slo": "Diamond",
  "srp": "SRP_1",
  "num_of_vols": 12,
  "cap_gb": 12288.0,
  "num_of_masking_views": 1,
  "maskingview": ["MV_ERP_PROD_01"],
  "parent_storage_group": ["SG_CORP_PARENT"],
  "child_storage_group": [],
  "compression": true
}
```

### Edge Case — `error_404_wrong_api_ver.json` (HTTP `404` If `/101/` Is Sent to an Older Unisphere 9.2 Server)

```json
{
  "message": "HTTP 404 Not Found: /univmax/restapi/101/system/symmetrix (Check /univmax/restapi/version)"
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    ARR(("Array Summary\n[PK: symmetrixId]\nsymmetrix_detail.json + health.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: model + ucode]"))
    SRP(("Storage Resource Pools\n[PK: srpId]\nsrp_list.json"))

    SG(("Storage Groups\n[PK: storageGroupId / FK: srp]\nstorage_groups.json"))
    VOL(("Volumes TDEVs\n[PK: volumeId (Hex) / WWN]\nvolumes.json"))
    MV(("Masking Views\n[PK: maskingViewId]\nmasking_views.json"))
    HST(("Hosts & Initiators\n[PK: hostId / initiatorId]\nhosts.json + initiators.json"))
    PRT(("Port Groups & FE Ports\n[PK: portGroupId / directorId:portId]\nport_groups.json + directors_ports.json"))
    DR(("SRDF & SnapVX\n[FK: rdfgNumber / volumeId]\nsrdf_groups.json + snapvx_snapshots.json"))

    ARR -->|symmetrixId| SRP
    ARR -.->|model + ucode| EOL
    SRP -->|srp| SG
    SG -->|storageGroupId| VOL
    MV -->|storageGroupId| SG
    MV -->|hostId| HST
    MV -->|portGroupId| PRT
    VOL -.->|rdfGroupId| DR
```

**Core Join Keys:**

* `symmetrixId` (12-digit string) → Root Hub Key across all sheets.

* `masking_views.storageGroupId` ↔ `storage_groups.storageGroupId` ↔ `volumes.storageGroupId[]`.

* `masking_views.hostId` ↔ `hosts.hostId` ↔ `initiators.host`.

* `masking_views.portGroupId` ↔ `port_groups.portGroupId` ↔ `directors_ports.directorId:portId`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw base-2 units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| Array Summary | Identity | Symmetrix ID (SID) | `symmetrixId` | `symmetrix_detail.json` | Text (12-Digit) | `[WHAT]` Unique 12-digit PowerMax/VMAX serial `[WHY]` Primary array hub identifier `[RULE]` Preserve leading zeros as Text! | — |
| Array Summary | Identity | Array Model | `model` | `symmetrix_detail.json` | Text | `[WHAT]` Hardware model (`PowerMax_2500`, `VMAX250F`) `[WHY]` Hardware EOSL & refresh planning `[RULE]` Direct string | Vulnerabilities & EOL |
| Array Summary | Identity | PowerMaxOS / uCode | `ucode` | `symmetrix_detail.json` | Text | `[WHAT]` Running PowerMaxOS / HYPERMAX version `[WHY]` Lifecycle & DSA CVE correlation `[RULE]` Direct string | Vulnerabilities & EOL |
| Storage Resource Pools (SRP) | Capacity | SRP Usable Total (TiB) | `srp_capacity.usable_total_terabytes` | `srp_list.json` | TiB (Base-2) | `[WHAT]` Total usable flash capacity in SRP `[WHY]` Authoritative array capacity baseline `[RULE]` Direct float TiB | — |
| Storage Resource Pools (SRP) | Capacity | SRP Effective Used % | `srp_capacity.effective_used_capacity_percent` | `srp_list.json` | Percent | `[WHAT]` Effective SRP utilization percentage `[WHY]` Capacity exhaustion alert (`> 80%`) `[RULE]` Direct integer % | — |
| Storage Resource Pools (SRP) | Efficiency | Data Reduction Ratio | `srp_efficiency.data_reduction_ratio_to_one` | `srp_list.json` | Ratio (`X:1`) | `[WHAT]` Inline dedupe + compression ratio `[WHY]` Validates effective vs raw migration target sizing `[RULE]` Direct float | — |
| Storage Groups | Identity | Storage Group Name | `storageGroupId` | `storage_groups.json` | Text | `[WHAT]` Application/host Storage Group label `[WHY]` Primary provisioning & migration unit `[RULE]` Flag whether `child_storage_group[]` is non-empty (Parent SG!) | Volumes (TDEVs) |
| Storage Groups | QoS | Service Level (SLO) | `slo` | `storage_groups.json` | Text | `[WHAT]` `Diamond` / `Platinum` / `Gold` / `Silver` / `Bronze` `[WHY]` Performance tiering for target array sizing `[RULE]` Direct string | — |
| Storage Groups | Capacity | SG Provisioned Capacity (GiB) | `cap_gb` | `storage_groups.json` | GiB (Base-2) | `[WHAT]` Sum of TDEV capacities in SG `[WHY]` Workload sizing `[RULE]` **NEVER sum Parent + Child SGs together!** | — |
| Volumes (TDEVs) | Identity | Device ID (Hex) | `volumeId` | `volumes.json` | Text (Hex) | `[WHAT]` 5-char hex Symmetrix device ID (`000A1`) `[WHY]` Primary volume join key `[RULE]` Store strictly as Text (prevents `001E4` scientific notation bug!) | — |
| Volumes (TDEVs) | Identity | Volume WWN | `wwn` | `volumes.json` | WWN | `[WHAT]` 64-bit/128-bit NAA/WWN (`60000970...`) `[WHY]` Joins TDEV directly to VMware/AIX/Linux/Windows disks `[RULE]` Normalize hex string | — |
| Volumes (TDEVs) | Capacity | Volume Size (GiB) | `cap_gb` | `volumes.json` | GiB (Base-2) | `[WHAT]` Provisioned TDEV size `[WHY]` LUN-level migration sizing `[RULE]` Direct float GiB | — |
| Volumes (TDEVs) | Capacity | Allocated % | `allocated_percent` | `volumes.json` | Percent | `[WHAT]` Thin-allocated percentage written to TDEV `[WHY]` Estimates actual consumed data `[RULE]` Direct integer % | — |
| Masking Views & Hosts | Masking | Masking View Name | `maskingViewId` | `masking_views.json` | Text | `[WHAT]` Auto-provisioning view binding SG + PG + IG `[WHY]` Proves which host/cluster sees which LUNs `[RULE]` Direct string | — |
| Masking Views & Hosts | Host | Initiator WWPN | `initiatorId` | `initiators.json` | WWPN | `[WHAT]` Host HBA WWPN `[WHY]` Cross-reference with Brocade/Cisco MDS SAN zoning `[RULE]` Direct hex string | — |
| Replication (SRDF) & SnapVX | DR | SRDF Mode | `modes[]` | `srdf_groups.json` | Status | `[WHAT]` `Synchronous` / `Asynchronous` / `Active` (Metro) `[WHY]` DR architecture & cutover planning `[RULE]` Join array as semicolon string | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Hardware / OS EoSecS | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Dell EoSecS (`VMAX 250F = Sep 30, 2026`) `[WHY]` Urgent refresh planning `[RULE]` Join on `model` + `ucode` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: Unisphere for PowerMax REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`powermax_endpoints.txt`):** Dynamically synced to selected report sheets (`scope|output_filename|endpoint_path|optional_bool`):

```text
global|unisphere_version.json|/univmax/restapi/version|false
global|symmetrix_list.json|/univmax/restapi/{VER}/system/symmetrix|false
per_sid|symmetrix_detail.json|/univmax/restapi/{VER}/system/symmetrix/{SID}|false
per_sid|health.json|/univmax/restapi/{VER}/system/symmetrix/{SID}/health|true
per_sid|srp_list.json|/univmax/restapi/{VER}/sloprovisioning/symmetrix/{SID}/srp|false
per_sid|storage_groups.json|/univmax/restapi/{VER}/sloprovisioning/symmetrix/{SID}/storagegroup|false
per_sid|volumes.json|/univmax/restapi/{VER}/sloprovisioning/symmetrix/{SID}/volume|false
per_sid|masking_views.json|/univmax/restapi/{VER}/sloprovisioning/symmetrix/{SID}/maskingview|false
per_sid|hosts.json|/univmax/restapi/{VER}/sloprovisioning/symmetrix/{SID}/host|false
per_sid|host_groups.json|/univmax/restapi/{VER}/sloprovisioning/symmetrix/{SID}/hostgroup|true
per_sid|port_groups.json|/univmax/restapi/{VER}/sloprovisioning/symmetrix/{SID}/portgroup|false
per_sid|initiators.json|/univmax/restapi/{VER}/sloprovisioning/symmetrix/{SID}/initiator|false
per_sid|directors.json|/univmax/restapi/{VER}/system/symmetrix/{SID}/director|false
per_sid|srdf_groups.json|/univmax/restapi/{VER}/replication/symmetrix/{SID}/rdf_group|true
per_sid|snapvx_snapshots.json|/univmax/restapi/{VER}/replication/symmetrix/{SID}/snapshot|true
per_sid|alerts.json|/univmax/restapi/{VER}/system/symmetrix/{SID}/alert?acknowledged=false|true
```

* **File 2 (`collect_powermax_api.py`):**

  * Python 3 stdlib only (`urllib.request`, `base64`, `ssl`, `json`, `zipfile`, `getpass`).

  * CLI flags: `--host <Unisphere_IP>`, `--port 8443`, `--endpoints powermax_endpoints.txt`, `--test` *(queries `/version` and `/system/symmetrix` only)*.

  * Auto-detects `{VER}` (`101`, `100`, `92`) from `/univmax/restapi/version`, loops every discovered 12-digit `{SID}`, handles Unisphere Iterator pagination on `/volume`, writes UTC `collection-date.json`, and zips all outputs into `dell_powermax_raw_<host>_<timestamp>.zip`.

### Method #2: Solutions Enabler / SYMAPI CLI Fallback (`Bash` ONLY)

* **File 1 (`symapi_commands.txt`):** `output_filename|symcli_command`.

* **File 2 (`collect_powermax_symcli.sh`):** Loops File 1 with `-sid <SID> -output xml_e`, saving structured `.xml` outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| ----- | ----- | ----- | ----- |
| **1** | **Type D** *(Storage Math)* | **Double-Counting Cascading Parent & Child Storage Groups** | PowerMax uses Cascading SGs (e.g., `SG_PARENT` contains `SG_CHILD_1` + `SG_CHILD_2`). Summing `cap_gb` across all rows in `storage_groups.json` doubles the capacity! Sum standalone + child SGs ONLY (exclude SGs with non-empty `child_storage_group[]`), or sum distinct `volumeId`s from `volumes.json`. |
| **2** | **Type B** *(Port & Version Path)* | **Querying Port `443` or Hardcoding `/101/`** | Unisphere for PowerMax listens on **HTTPS TCP 8443**, and its REST path changes per release (`/92/`, `/100/`, `/101/`). Always probe `/univmax/restapi/version` first. |
| **3** | **Type C** *(Excel Corruption)* | **Hex Device IDs (`001E4`) & 12-Digit SIDs (`000197801234`) Corrupted in Excel** | Opening CSV/XLSX files without forcing Text format turns `001E4` into `10000` and strips leading zeros from `000197801234`. Always store `symmetrixId` and `volumeId` as strict **Text strings**. |
| **4** | **Type A** *(Pagination)* | **Missing Volumes Without Unisphere Iterator Pagination** | Arrays with > 1,000 TDEVs return an `Iterator` ID on `/volume`. Always page through `/common/Iterator/{id}/page?from=X&to=Y` until all devices are fetched. |
| **5** | **Type D** *(Units)* | **Base-2 (`÷ 1024`) Capacity Math** | PowerMax/SYMAPI labels binary GiB/MiB as `GB`/`MB`. Divide `cap_mb` by `1024` for GiB and `cap_gb` by `1024` for TiB. |
| **6** | **Type D** *(Lifecycle)* | **VMAX All Flash EoSecS (`250F = Sep 30, 2026`; `950F = Jul 31, 2027`)** | Per Dell KB `000208328`, VMAX 250F is already past End of Security Support and VMAX 950F expires mid-2027 — flag immediately for PowerMax 2500/8500 or PowerStore migration. |