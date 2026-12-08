# Device Blueprint: Commvault Cloud / CommCell (Platform Release 11.36 / 11.32 LTS / 11.28)

> **Schema Version:** `1.0` | **Blueprint ID:** `commvault-commcell` | **Domain:** `Backup & Data Protection`
>
> **Verification Status:** `official-verified` *(Commvault Documentation — Commvault REST API Reference, Command Center & WebServer APIs, Commvault Platform Release Lifecycle — exact late-2026 maintenance release build numbers flagged where live verification is required)*
>
> **Scope:** Single CommCell Environment (CommServe + MediaAgents + Storage Pools) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Backup & Data Protection`

* **Step 2 — Brand:** `Commvault`

* **Step 3 — Deployment / Architecture Tier:**

  1. **Commvault Cloud / Complete Data Protection (On-Premises CommServe + MediaAgents):** Classic enterprise CommCell with Windows/Linux CommServe, distributed MediaAgents, Disk/Cloud Storage Pools, and Deduplication Databases (DDBs).

  2. **Commvault HyperScale X (Appliance / Reference Architecture):** Scale-out HCI backup appliance running MediaAgent nodes on Red Hat/Rocky Linux with integrated distributed storage *(queried through the exact same CommServe REST API)*.

  3. **Commvault Cloud SaaS (formerly Metallic):** SaaS-hosted backup control plane *(uses identical REST API patterns with OAuth/Access Token authentication)*.

* **Step 4 — Platform Release Version (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | REST API Base Path | Deployment Support | Version Delta / Lifecycle Notes |
| ----- | ----- | ----- | ----- | ----- |
| **Platform Release 11.36 / 11.38+** *(Canonical Base)* | **Current Flagship** | `/commandcenter/api/` *(or `/webconsole/api/`)* | CommServe, HyperScale X, Cloud | Current flagship track; modern v4 REST endpoints alongside full backward-compatible v2 endpoints, enhanced Cyber Recovery / Threat Scan telemetry. *\[Needs Official Doc Verification for exact latest 11.3x build & EOS date\]* |
| **Platform Release 11.32 (LTS)** | **Active Enterprise LTS** | `/commandcenter/api/` *(or `/webconsole/api/`)* | CommServe, HyperScale X | Widely deployed Long-Term Support enterprise baseline; full REST parity across Clients, Subclients, Plans, Storage Pools, MediaAgents, Jobs, and Alerts. |
| **Platform Release 11.28 (Legacy LTS)** | **Aging / Approaching EOS** | `/webconsole/api/` | Legacy CommServe | **Amber Lifecycle Alert:** Older LTS track; verify exact End of Support cutoff against Commvault Lifecycle Matrix *\[Needs Official Doc Verification\]*. Core `/webconsole/api/` endpoints match 11.32+. |
| **Feature Release 11.24 & Older** | **End of Support (EOS)** | `/webconsole/api/` | Legacy CommServe | **Red Lifecycle Alert:** Past End of Support. Flag immediately for CommServe upgrade to 11.32 LTS or 11.36+. |

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 Commvault REST API (HTTPS TCP 443)`** — *Preferred & universal headless method across all CommCell 11.28–11.38+ environments; supports stateless Access Tokens (`Authtoken`) and built-in read-only `View` RBAC.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 CommCell QCommand CLI (qlogin / qlist — Local / SSH)`** — *Fallback when Command Center / WebServer REST API is firewalled.* -> `mode: two-file-script`, `language: bash` *(or PowerShell on Windows CommServe)* **ONLY**.

  3. **`#3 Commvault Command Center (Web UI — HTTPS TCP 443)`** — *Manual visual verification & built-in License/Health/Job Summary CSV/PDF export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `commvault`

* **`cpeProduct`:** `commvault_complete_backup_and_recovery`

* **`endoflifeSlug`:** `null` *(Track via Master DB from Commvault Platform Release Lifecycle & Security Advisories)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `commserv.version` (Platform Release & Maintenance Release), `commserv.osInfo`, `mediaAgents[].version`, `clients[].version`, `licenseSummary`.

  * *Joined from External Master DB:* Commvault Platform Release End-of-Support Dates, Commvault Security Advisories (CVEs), MediaAgent OS EOL Dates.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (CommServe & Command Center — What We Query):**

  * **CommServe Server (CSDB):** Central SQL Server metadata brain of the CommCell storing all Client definitions, Backup Plans / Storage Policies, Schedules, Retention Rules, Job History, Licensing, and RBAC.

  * **WebServer / Command Center (`HTTPS TCP 443`):** Exposes the **Commvault REST API (`/commandcenter/api/*` & `/webconsole/api/*`)**, authenticating via `POST /Login` (`Authtoken: QSDK <token>`) or modern **Access Tokens**.

* **Data Plane (MediaAgents & Storage Pools — Never Touched Directly by Collector):**

  * **MediaAgents (MAs):** High-throughput data movers handling client-side/media-side deduplication (via **Deduplication Databases — DDBs**), compression, and encryption.

  * **Storage Pools & Libraries:** Disk Libraries, **HyperScale X** scale-out pools, Cloud Object targets (AWS S3 / Azure Blob / Dell ECS), and Tape Libraries storing deduplicated backup blocks.

  * **Protected Clients & Subclients:** Physical servers, VMware/Hyper-V/Nutanix VMs, SQL/Oracle/SAP databases, NAS shares, and M365 workloads protected by **Backup Plans** (modern) or **Storage Policies** (legacy).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```text
[ TOP — COLLECTION & MANAGEMENT CONTROL PLANE ]
  Collector Jump Host (Python REST API / CLI Fallback)
        │  HTTPS TCP 443 (Authtoken Header — View Read-Only Role)
        ▼
  Commvault CommServe & Command Center (CV-CS-PROD-01 — Platform Release 11.36)
    ├── CommServe Database (CSDB) — Single Source of Truth
    ├── REST API (/commandcenter/api/* & /webconsole/api/*)
    └── License Summary, Backup Plans, Storage Policies, Job History & Alerts

[ MIDDLE — PROTECTED WORKLOADS & POLICIES ]
  Clients (Servers / Hypervisors / DBs / M365) ──► Subclients (Backup Sets)
        │
        ▼  Governed by Backup Plans (RPO, Retention, Primary + Aux Copy)
  Active & Historical Backup Jobs (Full / Incremental / SynthFull — Status & Size)

[ BOTTOM — DATA MOVERS & DEDUPLICATED STORAGE DATA PLANE ]
  MediaAgents (MA-01, MA-02 — Deduplication Databases [DDBs])
        └──► Storage Pools (Disk / HyperScale X / Cloud S3-Blob / Tape — Physical vs Logical Size)
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: Commvault REST API (Preferred — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<CommandCenter_or_WebServer_FQDN>/commandcenter/api` *(or `/webconsole/api`)*

  * **Required Port:** `HTTPS TCP 443` *(Collector Jump Host → Command Center / WebServer IP)*

  * **Least-Privilege Role:** Built-in **`View`** role assigned at the **CommCell** entity level *(Read-only across Clients, MediaAgents, Storage Pools, Plans, Jobs, Reports — zero backup/restore/delete permissions)*

  * **Auth Mechanism:** **Access Token** (`Authtoken: <Access_Token>`) *(Preferred on 11.32+)* OR `POST /Login` (`username` + Base64-encoded `password`) → returns `token` (`QSDK ...`) → mandatory `POST /Logout` in `finally:`

#### Client Onboarding Steps (Commvault Command Center — \~3 Minutes)

1. Log into **Commvault Command Center** (`https://<CommandCenter_FQDN>/commandcenter`) as a `Master` administrator.

2. Navigate to **Manage → Security → Users → Add user**:
   * Create user `collector_ro` with a strong password.

3. Navigate to **Manage → Security → Roles** (confirm built-in **`View`** role exists) → open user `collector_ro` → **Security associations → Add**:
   * Entity: **`<CommCell_Name>`** (top-level CommCell) | Role: **`View`**. Save.

4. *(Optional — Preferred)* Log in briefly as `collector_ro` → **Profile → Access tokens → Add token** to generate a time-bound read-only Access Token (avoids storing passwords in scripts).

#### 1-Minute Verification Test (`curl`)

```bash
# 1. Authenticate via /Login (password must be Base64 encoded!)
B64_PASS=$(printf '%s' '<PASS>' | base64)
TOKEN=$(curl -sk -X POST "https://<CC_FQDN>/commandcenter/api/Login" \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d "{\"username\":\"collector_ro\",\"password\":\"${B64_PASS}\"}" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['token'])")

# 2. Verify CommServe Info (expects HTTP 200 OK JSON)
curl -sk "https://<CC_FQDN>/commandcenter/api/CommServ" \
  -H "Authtoken: ${TOKEN}" -H "Accept: application/json"

# 3. Mandatory Session Logout
curl -sk -X POST "https://<CC_FQDN>/commandcenter/api/Logout" \
  -H "Authtoken: ${TOKEN}"
```

### Method #2: QCommand CLI Fallback (`qlogin` / `qlist` — Local / SSH)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** CommServe Server (Local or SSH/WinRM)

  * **Required Port:** Local execution or `SSH TCP 22` / `WinRM 5985`

  * **Least-Privilege Role:** `View` role user

  * **Auth Mechanism:** `qlogin -cs <CommServe> -u collector_ro` → `qlist ...` → `qlogout`

* **1-Minute Test:** `qlist client -cs <CommServe>`

### Method #3: Commvault Command Center Web UI (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<CommandCenter_FQDN>/commandcenter`

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `View`

  * **Auth Mechanism:** Browser Login

* **Manual Runbook Checklist:** Export **Reports → Backup Job Summary**, **License Summary**, **Storage Utilization**, **Client List**, and **SLA Report** as CSV.

### Official Documentation Links

* **Commvault Documentation — REST API Reference:** `https://documentation.commvault.com/2024e/essential/rest_api_overview.html` *(and `https://api.commvault.com/`)*

* **Commvault Platform Release Lifecycle:** `https://documentation.commvault.com/2024e/expert/commvault_platform_release_lifecycle.html`

## 4. Verified REST API Endpoints, Pagination & Unit Semantics

### Pagination & Header Rules (Commvault REST API)

* **Mandatory `Accept: application/json`:** Commvault REST endpoints return **XML by default** unless `Accept: application/json` is sent on every request!

* **Pagination (`limit` / `offset` or `pageInfo`):** Large endpoints like `/Job` and `/Client` support query parameters (e.g., `?completedJobLookupTime=604800` for last 7 days of jobs, `limit=500&offset=0`). Always scope `/Job` by time window so you do not pull 5 years of job history!

### Verified Commvault REST API `GET` Endpoints (15 Core Read-Only Endpoints)

| \# | Output File | HTTP Endpoint (`/commandcenter/api/...`) | Feeds Report Sheet(s) | Scope / Notes |
| ----- | ----- | ----- | ----- | ----- |
| 1 | `commserv.json` | `GET /CommServ` | CommCell Summary, Vulnerabilities & EOL | CommServe `commservName`, `version`, `osInfo`, `commcellId` |
| 2 | `license_summary.json` | `GET /LicenseDetails` | CommCell Summary, Licensing | Licensed capacity (Front-End Terabytes — FETB / VMs / Users), consumed capacity, expiration dates |
| 3 | `clients.json` | `GET /Client` | Protected Clients | All clients (`clientId`, `clientName`, `hostName`, `osInfo.OsDisplayInfo`, `versionInfo.version`, `clientProps.isDeconfigured`) |
| 4 | `vm_clients.json` | `GET /VM` | Protected Clients | Discovered & protected Virtual Machines (`strGUID`, `name`, `vmStatus`, `bkpEndTime`, `vmSize`, `vmUsedSpace`, `plan`) |
| 5 | `media_agents.json` | `GET /MediaAgent` | MediaAgents & Storage Pools | MediaAgent `id`, `name`, `osInfo`, `version`, `status` (`ONLINE`/`OFFLINE`), `isDDB` |
| 6 | `storage_pools.json` | `GET /StoragePool` | MediaAgents & Storage Pools | Disk, HyperScale X, & Cloud Storage Pools (`storagePoolEntity.storagePoolId`, `storagePoolName`, `storagePoolType`, `totalCapacity` \[MB/Bytes\], `totalFreeSpace`, `sizeOnDisk`, `dedupeEnabled`) |
| 7 | `libraries.json` | `GET /Library` | MediaAgents & Storage Pools | Underlying Disk, Cloud, and Tape libraries (`libraryId`, `libraryName`, `libraryType`, `mountPathCount`) |
| 8 | `plans.json` | `GET /V2/Plan` *(or `/v4/Plan`)* | Backup Plans & Policies | Modern Backup Plans (`planId`, `planName`, `rpo`, `retention`, `storagePool`, `subtype`) |
| 9 | `storage_policies.json` | `GET /StoragePolicy` | Backup Plans & Policies | Legacy/Core Storage Policies & Copies (`storagePolicyId`, `storagePolicyName`, `copyPrecedence`, `retentionDays`) |
| 10 | `subclients.json` | `GET /Subclient` | Protected Clients | Protected subclients mapped to clients & plans (`subclientId`, `subclientName`, `appName`, `planName`, `backupEnable`) |
| 11 | `jobs_7d.json` | `GET /Job?completedJobLookupTime=604800&jobCategory=Finished` | Backup Jobs (Last 7 Days) | Completed jobs (`jobId`, `jobType`, `status`, `clientName`, `subclientName`, `jobStartTime`, `jobEndTime`, `sizeOfApplication` \[Bytes\], `sizeOfMediaOnDisk` \[Bytes\], `percentSavings`) |
| 12 | `jobs_active.json` | `GET /Job?jobCategory=Active` | Backup Jobs (Last 7 Days) | Currently running/queued/suspended jobs |
| 13 | `alerts.json` | `GET /Alert` | Alerts & SLA | Configured & triggered CommCell alerts (`alertId`, `alertName`, `severity`, `status`) |
| 14 | `schedules.json` | `GET /Schedules` | Backup Plans & Policies | Active backup & aux-copy schedules |
| 15 | `sla_summary.json` | `GET /V4/SLA` *(optional — fallback if 11.32+)* | CommCell Summary, Alerts & SLA | Protected vs. Missed SLA counts & SLA compliance % *(handle 404 gracefully on older 11.28)* |

### Unit Semantics Reference

* **Job Sizes (`jobs_7d.json`):** `sizeOfApplication` (logical/front-end data) and `sizeOfMediaOnDisk` (physical deduplicated bytes written) are in **raw Bytes** (64-bit integers). Divide by $1024^4$ for **TiB**.

* **Storage Pool Capacity (`storage_pools.json`):** Verify unit suffix/field — `totalCapacity` and `totalFreeSpace` are typically in **MB** on `/StoragePool` (divide by $1024$ for GiB, $1024^2$ for TiB) — always cross-check against `sizeOnDisk`.

* **Timestamps:** Unix **epoch seconds** (`jobStartTime`, `jobEndTime`, `bkpEndTime`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Commvault REST API schemas using RFC 5737 test IP `192.0.2.170` and generic CommCell names.

### `storage_pools.json` (`GET /commandcenter/api/StoragePool` — Excerpt)

```json
{
  "storagePoolList": [
    {
      "storagePoolEntity": { "storagePoolId": 12, "storagePoolName": "SP-HSX-PROD-01" },
      "storagePoolType": "Disk",
      "totalCapacity": 104857600,
      "totalFreeSpace": 41943040,
      "sizeOnDisk": 62914560,
      "dedupeEnabled": true,
      "status": "Online"
    }
  ]
}
```

### `jobs_7d.json` (`GET /commandcenter/api/Job?completedJobLookupTime=604800` — Excerpt)

```json
{
  "totalRecordsWithoutPaging": 1,
  "jobs": [
    {
      "jobSummary": {
        "jobId": 984512,
        "jobType": "Backup",
        "backupLevelName": "Incremental",
        "status": "Completed",
        "subclient": { "clientName": "SQL-PROD-01", "appName": "SQL Server", "subclientName": "default" },
        "jobStartTime": 1796515200,
        "jobEndTime": 1796516100,
        "sizeOfApplication": 536870912000,
        "sizeOfMediaOnDisk": 42949672960,
        "percentSavings": 92.0
      }
    }
  ]
}
```

### Edge Case — `error_401_xml_default.json` (HTTP `401` When `Authtoken` Missing or Password Not Base64-Encoded)

```json
{
  "errorMessage": "Invalid username or password (confirm password was Base64 encoded in /Login).",
  "errorCode": 5
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    CS(("CommCell Summary\n[PK: commcellId / commservName]\ncommserv.json + license_summary.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: version + osInfo]"))
    ALR(("Alerts & SLA\n[FK: commcellId]\nalerts.json + sla_summary.json"))

    MA(("MediaAgents\n[PK: id / name]\nmedia_agents.json"))
    SP(("Storage Pools & Libraries\n[PK: storagePoolId]\nstorage_pools.json + libraries.json"))
    PLN(("Backup Plans & Policies\n[PK: planId / storagePolicyId]\nplans.json + storage_policies.json"))
    CLI(("Protected Clients & VMs\n[PK: clientId / strGUID]\nclients.json + vm_clients.json + subclients.json"))
    JOB(("Backup Jobs 7d\n[PK: jobId / FK: clientName]\njobs_7d.json + jobs_active.json"))

    CS -->|commcellId| MA
    CS -->|commcellId| SP
    CS -->|commcellId| PLN
    CS -->|commcellId| CLI
    CS -->|commcellId| ALR
    CS -.->|version| EOL

    MA -->|hosts DDB / Pool| SP
    PLN -->|writes to| SP
    CLI -->|assigned| PLN
    CLI -->|clientName| JOB
```

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| CommCell Summary | Identity | CommServe Name | `commserv.commservName` | `commserv.json` | Text | `[WHAT]` CommCell server hostname `[WHY]` Primary backup control-plane identifier `[RULE]` Direct string | — |
| CommCell Summary | Identity | Platform Release | `commserv.version` | `commserv.json` | Text | `[WHAT]` Installed Commvault version (`11.36.x`) `[WHY]` Lifecycle & CVE correlation `[RULE]` Direct string | Vulnerabilities & EOL |
| MediaAgents & Storage Pools | Storage | Storage Pool Name | `storagePoolList[].storagePoolEntity.storagePoolName` | `storage_pools.json` | Text | `[WHAT]` Disk / HyperScale X / Cloud pool label `[WHY]` Backup target capacity tracking `[RULE]` Direct string | — |
| MediaAgents & Storage Pools | Capacity | Pool Total Capacity (MB) | `storagePoolList[].totalCapacity` | `storage_pools.json` | MB (Raw) | `[WHAT]` Usable pool capacity `[WHY]` Backup target sizing (`÷ 1048576 = TiB`) `[RULE]` Raw integer MB | — |
| MediaAgents & Storage Pools | Capacity | Pool Free Space (MB) | `storagePoolList[].totalFreeSpace` | `storage_pools.json` | MB (Raw) | `[WHAT]` Remaining free pool space `[WHY]` Alerts on `< 15%` headroom `[RULE]` Raw integer MB | — |
| Protected Clients | Client | Client Name | `clientProperties[].client.clientEntity.clientName` | `clients.json` | Text | `[WHAT]` Protected server or VM host name `[WHY]` Cross-reference with vCenter/Hyper-V/CMDB `[RULE]` Direct string | Backup Jobs (Last 7 Days) |
| Protected Clients | Client | Deconfigured Flag | `clientProperties[].clientProps.isDeconfigured` | `clients.json` | Boolean | `[WHAT]` Whether client license was released `[WHY]` Separates actively protected clients from retired/historical clients `[RULE]` Direct boolean | — |
| Backup Plans & Policies | Governance | Plan Name | `plans[].plan.planName` | `plans.json` | Text | `[WHAT]` Backup Plan name (RPO + Retention) `[WHY]` Maps SLA & immutability tiers `[RULE]` Direct string | — |
| Backup Jobs (Last 7 Days) | Execution | Job Status | `jobs[].jobSummary.status` | `jobs_7d.json` | Status | `[WHAT]` `Completed` / `Failed` / `Completed w/ one or more errors` `[WHY]` Backup health & SLA compliance audit `[RULE]` Direct enum | — |
| Backup Jobs (Last 7 Days) | Capacity | Application Size (Bytes) | `jobs[].jobSummary.sizeOfApplication` | `jobs_7d.json` | Bytes (Raw) | `[WHAT]` Logical front-end data backed up `[WHY]` Front-End Terabyte (FETB) licensing & cloud sizing `[RULE]` Raw integer bytes | — |
| Backup Jobs (Last 7 Days) | Capacity | Media Size on Disk (Bytes) | `jobs[].jobSummary.sizeOfMediaOnDisk` | `jobs_7d.json` | Bytes (Raw) | `[WHAT]` Physical deduplicated bytes written `[WHY]` Measures true dedupe/compression efficiency (`percentSavings`) `[RULE]` Raw integer bytes | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Commvault Release EOS | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Commvault Platform Release End of Support `[WHY]` Upgrade planning `[RULE]` Join on `commserv.version` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: Commvault REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`commvault_endpoints.txt`):** Dynamically synced to selected report sheets (`output_filename|api_path|optional_bool`):

```text
commserv.json|/CommServ|false
license_summary.json|/LicenseDetails|false
clients.json|/Client|false
vm_clients.json|/VM|true
media_agents.json|/MediaAgent|false
storage_pools.json|/StoragePool|false
libraries.json|/Library|false
plans.json|/V2/Plan|false
storage_policies.json|/StoragePolicy|true
subclients.json|/Subclient|false
jobs_7d.json|/Job?completedJobLookupTime=604800&jobCategory=Finished|false
jobs_active.json|/Job?jobCategory=Active|true
alerts.json|/Alert|true
schedules.json|/Schedules|true
sla_summary.json|/V4/SLA|true
```

* **File 2 (`collect_commvault_api.py`):**

  * Python 3 stdlib only (`urllib.request`, `base64`, `ssl`, `json`, `zipfile`, `getpass`).

  * CLI flags: `--host <CC_FQDN>`, `--base-path /commandcenter/api`, `--access-token` *(optional)*, `--endpoints commvault_endpoints.txt`, `--test` *(logs in, queries `/CommServ`, logs out)*.

  * Base64-encodes password automatically for `POST /Login`, always sends `Accept: application/json`, passes `Authtoken` header, **always calls `POST /Logout` in `finally:`** when using `/Login`, writes UTC `collection-date.json`, and zips all outputs into `commvault_raw_<host>_<timestamp>.zip`.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| ----- | ----- | ----- | ----- |
| **1** | **Type B** *(Auth Encoding)* | **Plaintext Password in `POST /Login` Fails With Error Code 5** | Commvault's `/Login` endpoint requires the password string to be **Base64-encoded** inside the JSON body. Sending plaintext fails even with valid credentials. |
| **2** | **Type B** *(Format)* | **Omitting `Accept: application/json` Returns Raw XML** | Commvault REST API defaults to XML unless `Accept: application/json` is explicitly set in every request header. |
| **3** | **Type A / B** *(Job History)* | **Querying `/Job` Without `completedJobLookupTime` Overloads CommServe** | Always scope `/Job` to a bounded window (e.g., `completedJobLookupTime=604800` for 7 days) so you don't trigger CSDB timeouts or multi-GB responses. |
| **4** | **Type D** *(Client Count)* | **Counting `isDeconfigured: true` Clients as Active Protected Workloads** | Commvault retains deconfigured/retired client records for historical restore lookup. Filter `isDeconfigured == false` when counting active protected servers. |
| **5** | **Type D** *(Storage Math)* | **Mixing Logical `sizeOfApplication` (FETB) With Physical `sizeOfMediaOnDisk`** | `sizeOfApplication` is uncompressed front-end data (used for licensing), while `sizeOfMediaOnDisk` is deduplicated physical storage. Never mix or sum them together. |
| **6** | **Type B** *(URL Base Path)* | **`/commandcenter/api` vs. `/webconsole/api` Across Versions** | Newer 11.32+/11.36+ deployments expose `/commandcenter/api`, while older 11.28 environments use `/webconsole/api`. Make `--base-path` configurable. |