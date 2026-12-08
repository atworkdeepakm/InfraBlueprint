# Device Blueprint: ServiceNow CMDB (Table API & CMDB Instance API)

> **Schema Version:** `1.0` | **Blueprint ID:** `servicenow-cmdb` | **Domain:** `Cloud, Identity & CMDB`
>
> **Verification Status:** `official-verified` *(ServiceNow Product Documentation — Table API `/api/now/table/{tableName}`, CMDB Instance API `/api/now/cmdb/instance/{className}`, Common Service Data Model (CSDM), ServiceNow Release Lifecycle — verified Dec 2026)*
>
> **Scope:** Single ServiceNow SaaS Instance (`https://<instance>.service-now.com`) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using `example-corp.service-now.com` & RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Cloud, Identity & CMDB`

* **Step 2 — Brand:** `ServiceNow`

* **Step 3 — Instance / Deployment Tier:**

  1. **ServiceNow Production Instance (`*.service-now.com`):** Primary enterprise SaaS instance hosting ITOM Discovery, Service Mapping, ITSM, and the authoritative CMDB.

  2. **ServiceNow Sub-Production / Clone (`dev` / `test` / `uat`):** Recommended for initial `--test` dry-runs and custom `u_*` field discovery before querying Production.

  3. **ServiceNow GCC / FedRAMP / Sovereign Cloud:** Regulated SaaS instances using identical Table API schemas on government-scoped domains.

* **Step 4 — Release Family Track (Canonical Base + Version Deltas):**

| Release Family | Status (Dec 2026) | REST API Path | Auth Mechanism | Version Delta / Lifecycle Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| **Australia / Zurich (2025–2026)** *(Canonical Base)* | **Current Flagship** | `/api/now/table/{tableName}` & `/api/now/cmdb/instance/{className}` | OAuth 2.0 Client Credentials / Basic Auth | Current enterprise releases; full Table API `v1`/`v2` parity, CSDM 4.0/5.0 alignment, and strict ACL enforcement on `cmdb_ci_*` tables. | 
| **Yokohama / Xanadu (2024–2025)** | **Active / Aging** | `/api/now/table/{tableName}` | OAuth 2.0 / Basic Auth | Widely deployed enterprise baseline; identical Table API query parameters (`sysparm_query`, `sysparm_fields`, `sysparm_display_value`, `sysparm_limit`, `sysparm_offset`). | 
| **Washington DC & Older** | **Approaching / Past EOS** | `/api/now/table/{tableName}` | Basic Auth / OAuth 2.0 | **Amber/Red Lifecycle Alert:** ServiceNow supports N and N-1 release families; flag instances 2+ families behind for platform upgrade. | 

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 ServiceNow Table REST API (HTTPS TCP 443)`** — *Preferred & universal headless method; pulls paginated JSON from `cmdb_ci_*`, `cmdb_rel_ci`, `cmn_location`, and `sys_user` with `sysparm_display_value=all`.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 ServiceNow Web UI List Export (CSV / Excel)`** — *Fallback when client security policy blocks API credentials; export filtered list views directly from `cmdb_ci_server.list` and `cmdb_rel_ci.list`.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `servicenow`

* **`cpeProduct`:** `servicenow` *(SaaS — track N / N-1 Release Family Support)*

* **`endoflifeSlug`:** `null` *(Track via ServiceNow Release & Upgrade Support Policy)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from ServiceNow:* `cmdb_ci_server` (hostname, FQDN, serial, IP, owner, app, criticality, environment, location, install_status), `cmdb_rel_ci` (app-to-server dependencies), `cmdb_ci_appl` (business applications).

  * *Joined Against Real Infrastructure Scans:* Cross-join ServiceNow CMDB against Windows, Linux, VMware, Nutanix, Hyper-V, AWS, Azure, and SAN scans to detect **Shadow IT** (live servers missing from CMDB) and **Stale / Zombie CIs** (retired servers still marked `Installed` in CMDB).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (ServiceNow SaaS Platform — What We Query):**

  * **REST Table API (`/api/now/table/{tableName}`):** Exposes read-only JSON access to any table permitted by the user's **Access Control Lists (ACLs)** and **`cmdb_read`** role.

  * **CMDB Class Hierarchy (`cmdb_ci` Inheritance):** `cmdb_ci` (base) → `cmdb_ci_hardware` → `cmdb_ci_computer` → `cmdb_ci_server` (which automatically includes `cmdb_ci_win_server`, `cmdb_ci_linux_server`, `cmdb_ci_esx_server`, `cmdb_ci_unix_server`!).

* **Business Context & Reconciliation Layer (Why We Collect It):**

  * **Reference Tables:** `sys_user` (Owners), `sys_user_group` (Support Groups), `cmn_location` (Sites/Datacenters), `cmn_department` / `cmn_cost_center` (FinOps chargeback).

  * **Dependency Graph (`cmdb_rel_ci`):** Links Business Applications (`cmdb_ci_appl` / `cmdb_ci_service`) to underlying Servers, Databases, and Storage (`Runs on::Runs`, `Depends on::Used by`).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & SAAS AUTHENTICATION PLANE ]
  Collector Jump Host (Python Table REST API — HTTPS TCP 443)
        │  HTTPS TCP 443 (OAuth 2.0 Bearer OR Basic Auth — cmdb_read + snc_read_only)
        ▼
  ServiceNow SaaS Instance (example-corp.service-now.com)
    ├── Table REST API (/api/now/table/*) with sysparm_display_value=all
    └── ACL & Role Engine (Web Service Access Only + Read-Only Roles)

[ MIDDLE — CMDB CLASS HIERARCHY & RELATIONSHIPS ]
  cmdb_ci (Base Configuration Item — PK: sys_id)
    ├── cmdb_ci_server (Windows, Linux, UNIX, ESXi — Serial, FQDN, IP, Environment, Criticality)
    ├── cmdb_ci_vm_instance (Cloud VMs: AWS, Azure, GCP)
    ├── cmdb_ci_db_instance & cmdb_ci_storage_server & cmdb_ci_netgear (DBs, Storage, Network)
    ├── cmdb_ci_appl & cmdb_ci_service (Business Applications & Services)
    └── cmdb_rel_ci (Parent CI ──[Type: Runs on / Depends on]──► Child CI)

[ BOTTOM — REFERENCE TABLES & RECONCILIATION TARGET ]
  Reference Tables (cmn_location, sys_user, sys_user_group, cmn_cost_center)
        │
        ▼  Joined via Hostname / FQDN / Serial Number / IP Address
  [ Real Infrastructure Discovery Scans (Windows / Linux / VMware / Cloud) -> Drift & Shadow IT Audit ]
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: ServiceNow Table REST API (Preferred — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<instance>.service-now.com/api/now/table`

  * **Required Port:** `HTTPS TCP 443` *(Outbound only from Collector Jump Host)*

  * **Least-Privilege Role:** **`cmdb_read`** + **`snc_read_only`** *(+ `itil` or table-specific read ACL if `cmn_location` / `sys_user` / `cmdb_rel_ci` are restricted; mark account **`Web service access only`** so it cannot log into the interactive UI)*

  * **Auth Mechanism:** **OAuth 2.0 (`POST /oauth_token.do`)** *(Preferred)* OR **HTTP Basic Auth** (`Authorization: Basic`) — stateless per request

#### Client Onboarding Steps (ServiceNow Admin UI — \~3 Minutes)

1. Log into `https://<instance>.service-now.com` as `admin`.

2. Navigate to **User Administration → Users → New**:
   * User ID: `svc_cmdb_ro`
   * Check **`Web service access only`** and **`Active`**. Set a strong password and click **Submit**.

3. Open the new user → **Roles tab → Edit** → assign **`cmdb_read`** and **`snc_read_only`** (guarantees zero write/update/delete capability across the entire instance).

4. *(Optional — Preferred OAuth 2.0)* Navigate to **System OAuth → Application Registry → New → Create an OAuth API endpoint for external clients** to generate a `client_id` and `client_secret`.

5. Confirm with the ServiceNow admin if the instance uses **custom `u_*` fields** on `cmdb_ci_server` (e.g., `u_application`, `u_business_criticality`, `u_environment`) so they can be included in `sysparm_fields`.

#### 1-Minute Verification Test (`curl`)

```bash
# Verify Table API read access on cmdb_ci_server (expects HTTP 200 OK JSON)
curl -s -u "svc_cmdb_ro:<PASS>" \
  "https://<instance>.service-now.com/api/now/table/cmdb_ci_server?sysparm_limit=2&sysparm_display_value=all&sysparm_fields=sys_id,name,sys_class_name,serial_number,ip_address,install_status,location,assigned_to" \
  -H "Accept: application/json"
```

### Method #2: ServiceNow Web UI List Export (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<instance>.service-now.com`

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `cmdb_read`

  * **Auth Mechanism:** Interactive Browser / SSO Login

* **Manual Runbook Checklist:** Navigate to `cmdb_ci_server.list`, `cmdb_ci_appl.list`, and `cmdb_rel_ci.list`, filter out retired/duplicate records as needed, right-click any column header → **Export → CSV** (or **Excel**).

### Official Documentation Links

* **ServiceNow Docs — Table API Reference:** `https://developer.servicenow.com/dev.do#!/reference/api/latest/rest/c_TableAPI`

* **ServiceNow Docs — CMDB Instance API Reference:** `https://developer.servicenow.com/dev.do#!/reference/api/latest/rest/cmdb-instance-api`

* **ServiceNow Docs — Common Service Data Model (CSDM):** `https://www.servicenow.com/docs/` *(Search: CSDM)*

## 4. Verified Table API Endpoints, Pagination & Query Semantics

### Pagination, Display Values & Performance Rules (CRITICAL)

* **`sysparm_display_value=all`:** Without this parameter, reference fields like `assigned_to`, `location`, `support_group`, and `install_status` return raw 32-char `sys_id`s or integer codes (`"1"` instead of `"Installed"`). Passing `sysparm_display_value=all` returns **both** `value` (exact `sys_id` for joins) AND `display_value` (human-readable name for reports)!

* **Pagination (`sysparm_limit` + `sysparm_offset` + `X-Total-Count`):** Always set `sysparm_limit=1000` (or `500`), check the HTTP response header **`X-Total-Count`**, and increment `sysparm_offset=0, 1000, 2000...` (with `ORDERBYsys_id` in `sysparm_query` to prevent skipped/duplicated rows during pagination!).

* **Explicit `sysparm_fields`:** Never pull all 150+ columns on a 50,000-row `cmdb_ci_server` table without `sysparm_fields` — it slows down the instance and bloats JSON payloads.

### Verified ServiceNow Table API `GET` Endpoints (12 Core Read-Only Tables)

| \# | Output File | Table API Endpoint (`/api/now/table/...`) | Feeds Report Sheet(s) | Scope / Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| 1 | `cmdb_ci_server.json` | `GET /cmdb_ci_server?sysparm_display_value=all` | Servers (CMDB), Drift & Reconciliation | All physical & virtual servers (Windows, Linux, UNIX, ESXi): `sys_id`, `name`, `fqdn`, `sys_class_name`, `serial_number`, `ip_address`, `os`, `os_version`, `cpu_count`, `ram`, `environment`, `install_status`, `operational_status`, `location`, `assigned_to`, `support_group`, `cost_center` | 
| 2 | `cmdb_ci_vm_instance.json` | `GET /cmdb_ci_vm_instance?sysparm_display_value=all` | Cloud & Virtual CIs | Cloud VMs (AWS EC2, Azure VMs, GCP) tracked in CMDB: `sys_id`, `name`, `object_id`, `state`, `location`, `install_status` | 
| 3 | `cmdb_ci_appl.json` | `GET /cmdb_ci_appl?sysparm_display_value=all` | Business Applications | Applications (`sys_id`, `name`, `version`, `install_status`, `owned_by`, `support_group`, `used_for`) | 
| 4 | `cmdb_ci_service.json` | `GET /cmdb_ci_service?sysparm_display_value=all` | Business Applications | Business Services (`sys_id`, `name`, `busines_criticality`, `owned_by`, `support_group`, `operational_status`) | 
| 5 | `cmdb_ci_db_instance.json` | `GET /cmdb_ci_db_instance?sysparm_display_value=all` | Databases & Storage CIs | Database instances (`sys_id`, `name`, `sys_class_name`, `version`, `install_status`, `support_group`) | 
| 6 | `cmdb_ci_storage_server.json` | `GET /cmdb_ci_storage_server?sysparm_display_value=all` | Databases & Storage CIs | Storage arrays / SAN / NAS CIs (`sys_id`, `name`, `manufacturer`, `model_id`, `serial_number`, `ip_address`, `location`) | 
| 7 | `cmdb_ci_netgear.json` | `GET /cmdb_ci_netgear?sysparm_display_value=all` | Network & Security CIs | Switches, routers, firewalls, load balancers (`sys_id`, `name`, `sys_class_name`, `manufacturer`, `model_id`, `serial_number`, `ip_address`, `firmware_version`, `location`) | 
| 8 | `cmdb_rel_ci.json` | `GET /cmdb_rel_ci?sysparm_display_value=all` | App-to-Infra Dependencies | **CI Relationship Graph:** `sys_id`, `parent` (App/Service), `type` (`Runs on::Runs`, `Depends on::Used by`), `child` (Server/DB/Storage) | 
| 9 | `cmn_location.json` | `GET /cmn_location?sysparm_display_value=all` | Reference (Sites & Groups) | Datacenter / office sites (`sys_id`, `name`, `city`, `state`, `country`) | 
| 10 | `sys_user_group.json` | `GET /sys_user_group?sysparm_display_value=all` | Reference (Sites & Groups) | Support & ownership groups (`sys_id`, `name`, `manager`, `email`, `active`) | 
| 11 | `cmn_cost_center.json` | `GET /cmn_cost_center?sysparm_display_value=all` | Reference (Sites & Groups) | FinOps cost centers (`sys_id`, `name`, `code`, `manager`) *(optional)* | 
| 12 | `sys_dictionary_custom.json` | `GET /sys_dictionary?sysparm_query=name=cmdb_ci_server^elementSTARTSWITHu_` | CMDB Schema Discovery | Auto-discovers client-specific custom `u_*` columns on `cmdb_ci_server`! *(optional — may require `personalize_dictionary` or admin confirmation)* | 

### Unit Semantics Reference

* **RAM (`cmdb_ci_server.ram`):** Stored in **MB** (integer) in standard ServiceNow CMDB schemas (divide by $1024$ for GiB).

* **Timestamps (`sys_updated_on`, `last_discovered`):** UTC strings (`YYYY-MM-DD HH:MM:SS`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official ServiceNow Table API (`sysparm_display_value=all`) schemas using RFC 5737 test IP `192.0.2.15`.

### `cmdb_ci_server.json` (`GET /api/now/table/cmdb_ci_server?sysparm_display_value=all`)

```json
{
  "result": [
    {
      "sys_id": { "display_value": "a1b2c3d4e5f600000000000000000001", "value": "a1b2c3d4e5f600000000000000000001" },
      "name": { "display_value": "APP-PAYMENTS-01", "value": "APP-PAYMENTS-01" },
      "fqdn": { "display_value": "app-payments-01.corp.local", "value": "app-payments-01.corp.local" },
      "sys_class_name": { "display_value": "Linux Server", "value": "cmdb_ci_linux_server" },
      "serial_number": { "display_value": "VMware-42 10 a1 b2 c3 d4", "value": "VMware-42 10 a1 b2 c3 d4" },
      "ip_address": { "display_value": "192.0.2.15", "value": "192.0.2.15" },
      "install_status": { "display_value": "Installed", "value": "1" },
      "environment": { "display_value": "Production", "value": "Production" },
      "location": { "display_value": "Chicago-DC1", "value": "loc00000000000000000000000000001" },
      "assigned_to": { "display_value": "Alice Nguyen", "value": "usr00000000000000000000000000001" },
      "support_group": { "display_value": "Core-Payments-Ops", "value": "grp00000000000000000000000000001" },
      "ram": { "display_value": "32768", "value": "32768" }
    }
  ]
}
```

### Edge Case — `error_403_acl.json` (Expected HTTP `403 Forbidden` If Table ACL Blocks `sys_dictionary` or `cmn_cost_center`)

```json
{
  "error": {
    "message": "User Not Authorized",
    "detail": "Failed API level ACL Validation on table sys_dictionary"
  },
  "status": "failure"
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    SVC(("Business Applications\n[PK: sys_id]\ncmdb_ci_appl.json + cmdb_ci_service.json"))
    REL(("App-to-Infra Dependencies\n[FK: parent.value, child.value]\ncmdb_rel_ci.json"))
    SRV(("Servers CMDB\n[PK: sys_id / Join: fqdn, serial, ip]\ncmdb_ci_server.json + cmdb_ci_vm_instance.json"))
    DB(("Databases & Storage CIs\n[PK: sys_id]\ncmdb_ci_db_instance.json + cmdb_ci_storage_server.json"))
    NET(("Network & Security CIs\n[PK: sys_id]\ncmdb_ci_netgear.json"))
    REF(("Sites, Groups & Cost Centers\n[PK: sys_id]\ncmn_location.json + sys_user_group.json"))
    SCAN(("Real Discovery Scans\n[External Join: Hostname / Serial / IP]\nWindows / Linux / VMware / Cloud"))

    SVC -->|parent.value| REL
    REL -->|child.value| SRV
    REL -->|child.value| DB
    REL -->|child.value| NET
    REF -->|location / support_group| SRV
    SRV <-.->|Drift & Shadow IT Audit| SCAN
```

**Core Join Keys:**

* `sys_id` (32-char hex) → Authoritative internal ServiceNow Primary Key across all tables (`cmdb_rel_ci.parent.value` / `child.value`, `location.value`, `support_group.value`).

* `fqdn` / `name` / `serial_number` / `ip_address` → External reconciliation keys joining ServiceNow CMDB to real Windows, Linux, VMware, Nutanix, and Cloud scans.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| Servers (CMDB) | Identity | CI Sys ID | `result[].sys_id.value` | `cmdb_ci_server.json` | Text (32-Hex) | `[WHAT]` Immutable ServiceNow record ID `[WHY]` Primary internal join key to `cmdb_rel_ci` `[RULE]` Direct string | App-to-Infra Dependencies | 
| Servers (CMDB) | Identity | Server Name | `result[].name.display_value` | `cmdb_ci_server.json` | Text | `[WHAT]` CI display hostname `[WHY]` Primary human-readable join key to live scans `[RULE]` Direct string | — | 
| Servers (CMDB) | Identity | CI Class | `result[].sys_class_name.display_value` | `cmdb_ci_server.json` | Text | `[WHAT]` `Windows Server` / `Linux Server` / `ESX Server` `[WHY]` Separates OS & hypervisor classes `[RULE]` Direct string | — | 
| Servers (CMDB) | Identity | Serial Number | `result[].serial_number.display_value` | `cmdb_ci_server.json` | Text | `[WHAT]` Hardware or VM UUID serial `[WHY]` Highest-confidence reconciliation key against live scans `[RULE]` Direct string | — | 
| Servers (CMDB) | Business Context | Environment | `result[].environment.display_value` | `cmdb_ci_server.json` | Text | `[WHAT]` `Production` / `DR` / `Staging` / `Dev` `[WHY]` Critical for migration wave planning `[RULE]` Direct string | — | 
| Servers (CMDB) | Business Context | Install Status | `result[].install_status.display_value` | `cmdb_ci_server.json` | Status | `[WHAT]` `Installed` / `Retired` / `In Maintenance` `[WHY]` Detects stale/zombie CIs vs live scans `[RULE]` Direct enum | — | 
| Servers (CMDB) | Ownership | Assigned Owner | `result[].assigned_to.display_value` | `cmdb_ci_server.json` | Text | `[WHAT]` Named IT/business owner `[WHY]` Identifies who approves maintenance & migration `[RULE]` Direct string | — | 
| Servers (CMDB) | Ownership | Support Group | `result[].support_group.display_value` | `cmdb_ci_server.json` | Text | `[WHAT]` Responsible operations team `[WHY]` Escalation & migration coordination `[RULE]` Direct string | — | 
| Servers (CMDB) | Location | Datacenter / Site | `result[].location.display_value` | `cmdb_ci_server.json` | Text | `[WHAT]` Physical site or cloud region `[WHY]` Datacenter exit & colocation planning `[RULE]` Direct string | — | 
| Business Applications | Identity | Application / Service Name | `result[].name.display_value` | `cmdb_ci_service.json` | Text | `[WHAT]` Business service or application name `[WHY]` Maps infrastructure to business impact `[RULE]` Direct string | App-to-Infra Dependencies | 
| Business Applications | Criticality | Business Criticality | `result[].busines_criticality.display_value` | `cmdb_ci_service.json` | Status | `[WHAT]` `1 - most critical` .. `4 - not critical` `[WHY]` Drives DR tiering & migration priority `[RULE]` Direct string *(note ServiceNow's historical single-`s` typo `busines_criticality`!)* | — | 
| App-to-Infra Dependencies | Graph | Parent CI | `result[].parent.display_value` | `cmdb_rel_ci.json` | Text | `[WHAT]` Upstream application or service `[WHY]` Identifies what breaks if a server goes down `[RULE]` Join on `parent.value` | — | 
| App-to-Infra Dependencies | Graph | Relationship Type | `result[].type.display_value` | `cmdb_rel_ci.json` | Text | `[WHAT]` `Runs on::Runs` / `Depends on::Used by` `[WHY]` Defines dependency direction `[RULE]` Direct string | — | 
| App-to-Infra Dependencies | Graph | Child CI | `result[].child.display_value` | `cmdb_rel_ci.json` | Text | `[WHAT]` Downstream server, DB, or storage CI `[WHY]` Links app to physical/virtual infra `[RULE]` Join on `child.value` | Servers (CMDB) | 

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: ServiceNow Table REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`servicenow_tables.txt`):** Dynamically synced to selected report sheets (`output_filename|table_name|sysparm_fields|optional_bool`):

```text
cmdb_ci_server.json|cmdb_ci_server|sys_id,name,fqdn,sys_class_name,serial_number,ip_address,os,os_version,cpu_count,ram,environment,install_status,operational_status,location,assigned_to,support_group,cost_center,last_discovered,sys_updated_on|false
cmdb_ci_vm_instance.json|cmdb_ci_vm_instance|sys_id,name,object_id,state,location,install_status,sys_updated_on|true
cmdb_ci_appl.json|cmdb_ci_appl|sys_id,name,version,install_status,owned_by,support_group,used_for|false
cmdb_ci_service.json|cmdb_ci_service|sys_id,name,busines_criticality,owned_by,support_group,operational_status|true
cmdb_ci_db_instance.json|cmdb_ci_db_instance|sys_id,name,sys_class_name,version,install_status,support_group|true
cmdb_ci_storage_server.json|cmdb_ci_storage_server|sys_id,name,manufacturer,model_id,serial_number,ip_address,location,install_status|true
cmdb_ci_netgear.json|cmdb_ci_netgear|sys_id,name,sys_class_name,manufacturer,model_id,serial_number,ip_address,firmware_version,location,install_status|true
cmdb_rel_ci.json|cmdb_rel_ci|sys_id,parent,type,child|false
cmn_location.json|cmn_location|sys_id,name,city,state,country|true
sys_user_group.json|sys_user_group|sys_id,name,manager,email,active|true
cmn_cost_center.json|cmn_cost_center|sys_id,name,code,manager|true
```

* **File 2 (`collect_servicenow_cmdb.py`):**

  * Python 3 stdlib only (`urllib.request`, `urllib.parse`, `base64`, `ssl`, `json`, `zipfile`, `getpass`).

  * CLI flags: `--instance <name.service-now.com>`, `--auth-mode basic|oauth`, `--tables servicenow_tables.txt`, `--extra-server-fields "u_application,u_business_criticality"`, `--test` *(queries `cmdb_ci_server` with `sysparm_limit=2` only)*.

  * Always passes `sysparm_display_value=all`, `sysparm_limit=1000`, and `sysparm_query=ORDERBYsys_id`, paginating `sysparm_offset` until `len(records) >= X-Total-Count` (or empty `result[]`).

  * Logs HTTP `403` ACL denials on optional tables cleanly into `collection_manifest.json`, writes UTC `collection-date.json`, and zips all outputs into `servicenow_cmdb_raw_<instance>_<timestamp>.zip`.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail | 
| ----- | ----- | ----- | ----- | 
| **1** | **Type C** *(Reference IDs)* | **Omitting `sysparm_display_value=all` Returns Raw 32-Char `sys_id`s** | By default, ServiceNow returns `location: "loc0001..."` and `install_status: "1"`. Always pass `sysparm_display_value=all` to get both `value` (for joins) and `display_value` (for human reports). | 
| **2** | **Type A** *(Custom Fields)* | **Client-Specific `u_*` Columns Are Invisible Unless Explicitly Requested** | Most enterprises store Application Name or Criticality in custom `u_*` fields (e.g., `u_application`, `u_business_criticality`). Always confirm custom column names with the client or pass `--extra-server-fields`. | 
| **3** | **Type A** *(Pagination Drift)* | **Paginating `sysparm_offset` Without `ORDERBYsys_id` Skips or Duplicates Rows** | If records are updated while paginating a 50,000-row table, default ordering shifts. Always include `sysparm_query=ORDERBYsys_id` and validate final row count against `X-Total-Count`. | 
| **4** | **Type D** *(CMDB Drift)* | **CMDB Is Business Context — NOT Live Technical Truth** | Never treat CMDB as a replacement for live server/cloud scans. Servers marked `Installed` in CMDB may be powered off/decommissioned, and live VMs may be missing from CMDB ("Shadow IT"). Reconcile both! | 
| **5** | **Type C** *(Schema Typo)* | **ServiceNow's Native `busines_criticality` Single-`s` Field Name** | On `cmdb_ci_service`, ServiceNow's out-of-the-box column name is literally spelled `busines_criticality` (one `s`). Typing `business_criticality` silently returns blank! | 
| **6** | **Type D** *(Units)* | **`ram` Is Stored in `MB` (Not Bytes or GiB)** | Standard `cmdb_ci_server.ram` is in Megabytes (`32768` = 32 GiB). Divide by `1024` for GiB. | 