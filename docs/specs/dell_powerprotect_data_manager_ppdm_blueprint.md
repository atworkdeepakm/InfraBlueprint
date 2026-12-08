# Device Blueprint: Dell PowerProtect Data Manager (PPDM 20.x / 19.x)

> **Schema Version:** `1.0` | **Blueprint ID:** `dell-ppdm` | **Domain:** `Backup & Data Protection`
>
> **Verification Status:** `official-verified` *(Dell Developer Portal — PowerProtect Data Manager REST API v2, PPDM Administration & User Guide, Dell Lifecycle Matrix)*
>
> **Scope:** Single PPDM Control-Plane Appliance *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Backup & Data Protection`

* **Step 2 — Brand:** `Dell Technologies`

* **Step 3 — Device Model / Deployment Tier:**

  1. **PowerProtect Data Manager Virtual Appliance (OVA):** Standard single-appliance control plane deployed on VMware vSphere (or cloud marketplaces: AWS, Azure, GCP).

  2. **PowerProtect Data Manager Appliance (DM5500):** Integrated turnkey hardware appliance combining PPDM control plane + embedded Data Domain deduplication storage. *(Note: Collects control plane via PPDM REST API `:8443` and physical storage telemetry via embedded DD/appliance endpoints.)*

* **Step 4 — OS / Software Version (Canonical Base + Version Deltas):**

| Version Track | Status | REST API Base Path | Deployment Support | Version Delta / Lifecycle Notes |
| ----- | ----- | ----- | ----- | ----- |
| **PPDM 20.x** *(e.g. `20.3`)* *(Canonical Base)* | **Current Active** | `/api/v2/` *(+ selective `/api/v3/`)* | OVA & DM5500 | Current flagship track; expanded Cyber Recovery, Kubernetes/OpenShift, Nutanix AHV, and Transparent Snapshot Data Mover (TSDM) telemetry. |
| **PPDM 19.18 – 19.19.x** | **Active Enterprise** | `/api/v2/` | OVA & DM5500 | Full `/api/v2/` parity across assets, protection policies, activities, copies, storage systems, and Server DR. |
| **PPDM 19.16 – 19.17.x** | **Supported / Aging** | `/api/v2/` | OVA & DM5500 | Core `/api/v2/` inventory identical; some newer v20.x workload types (expanded AHV/cloud-native attributes) absent. |
| **PPDM 19.14 – 19.15 & Older** | **Approaching / Past EOS** | `/api/v2/` | Legacy OVA | **Amber/Red Lifecycle Alert:** Verify exact EOSS date against Dell Lifecycle Matrix *[Needs Official Doc Verification for exact 19.14/19.15 cutoff]*. Older 19.x builds may omit `copyMap` or newer `protection-engines` fields. |

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 PPDM REST API v2 (HTTPS TCP 8443)`** — *Preferred & ONLY automated method (PPDM is 100% API-first; there is no traditional read-only SSH inventory CLI).* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 PPDM HTML5 Web UI (HTTPS TCP 443)`** — *Manual visual verification & CSV report export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `dell`

* **`cpeProduct`:** `powerprotect_data_manager`

* **`endoflifeSlug`:** `null` *(Track via Master DB from Dell PowerProtect Data Manager Lifecycle Matrix)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `version` (PPDM release/build), `hostname`, `deploymentType` (OVA vs DM5500), `licenses[]`.

  * *Joined from External Master DB:* PPDM Release End-of-Standard-Support (EOSS) Date, Dell Security Advisories (DSAs / CVEs), Upgrade Path Eligibility.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management & Metadata — What We Query):**

  * **PPDM Appliance (`HTTPS TCP 8443` API / `TCP 443` UI):** Microservices-based orchestration plane managing Asset Sources, Protection Policies, SLAs, Schedules, Activity/Job Logs, Copy Catalogs, and Server Disaster Recovery (Server DR).

  * **Authentication Gatekeeper:** JWT Bearer token service (`POST /api/v2/login`) enforcing RBAC roles (`Read-Only` vs `Administrator` / `Security Officer`).

* **Data Plane (Heavy Backup Traffic — Never Touched Directly by Collector):**

  * **Inventory Sources (Protected Workloads):** VMware vCenter/ESXi, Kubernetes, Microsoft SQL, Oracle, SAP HANA, Exchange, NAS Shares, File Systems, Cloud Workloads.

  * **Protection Engines / Proxies:** VM Direct (vProxy / TSDM), NAS Protection Engines, and Application Direct Agents moving data directly from sources to storage.

  * **Protection Storage Targets:** Dell PowerProtect Data Domain (PE / DDVE) via DDBoost, Cloud Tier, and Cyber Recovery Vaults.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & CONTROL PLANE ]
  Collector Jump Host (Python 2-File REST)
        │  HTTPS TCP 8443 (Bearer JWT Token — Read-Only Role)
        ▼
  Firewall / Management VLAN
        │
        ▼
  Dell PowerProtect Data Manager (PPDM-PROD-01 — OVA or DM5500)
    ├── REST API Gateway (:8443/api/v2/*) + Web UI (:443)
    ├── Policy Engine, SLA Compliance & Activity Catalog
    └── Server DR Config, Licenses & Active Alerts

[ MIDDLE — ORCHESTRATION & DATA MOVERS ]
  Inventory Sources (vCenter / SQL / Oracle / K8s / NAS)
        │
        ▼
  Protected Assets ◄── Protection Policies ──► Protection Engines (vProxy / TSDM / NAS)
                                                       │
                                                Activities (Jobs)
                                                       │
[ BOTTOM — STORAGE & RECOVERY DATA PLANE ]             ▼
  Storage Systems (PowerProtect Data Domain PE / DDVE)
        └──► Storage Units (DDBoost) ──► Backup Copies (Retention & Lock State)

```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: PPDM REST API v2 (Preferred — HTTPS TCP 8443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<PPDM_IP_or_FQDN>:8443`

  * **Required Port:** `HTTPS TCP 8443` *(Collector Jump Host → PPDM Appliance — NOT port 443!)*

  * **Least-Privilege Role:** `Read-Only` *(Built-in PPDM RBAC role — sufficient for all `GET /api/v2/*` inventory, policy, activity, copy, storage, and alert endpoints)*

  * **Auth Mechanism:** `POST /api/v2/login` (JSON `username`/`password`) → `Authorization: Bearer <access_token>` → refresh via `POST /api/v2/token` if needed → mandatory `POST /api/v2/logout` in `finally:`

#### Client Onboarding Steps (PPDM Web UI — \~2 Minutes)

1. Open the **PowerProtect Data Manager Web UI** (`https://<PPDM_IP>`) as `admin` (or a `Security Administrator`).

2. Navigate to **Administration → Access Control → Users/Groups**.

3. Click **Add**, create a local user (e.g., `collector_ro`) or map an AD/LDAP account, and assign Role = **`Read-Only`**.

4. Click **Save**.

5. Confirm firewall rules permit **HTTPS TCP 8443** from the collector jump host to the PPDM appliance IP. *(Port 443 is the Web UI; port 8443 is the REST API gateway.)*

#### 1-Minute Verification Test (`curl`)

```bash
# 1. Authenticate and capture access_token (JWT)
TOKEN=$(curl -sk -X POST "https://<PPDM_IP>:8443/api/v2/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"collector_ro","password":"<PASS>"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 2. Verify PPDM Node / Version Info (expects HTTP 200 OK)
curl -sk "https://<PPDM_IP>:8443/api/v2/nodes" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Accept: application/json"

# 3. Mandatory Session Logout (revokes JWT)
curl -sk -X POST "https://<PPDM_IP>:8443/api/v2/logout" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d "{\"access_token\":\"${TOKEN}\"}"
```

### Method #2: PPDM HTML5 Web UI (Manual Runbook Fallback)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<PPDM_IP_or_FQDN>` (`TCP 443`)

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `Read-Only`

  * **Auth Mechanism:** Browser Session

* **Manual Runbook Checklist:** Export CSV views from **Infrastructure → Assets**, **Protection → Protection Policies**, **Jobs → Protection Jobs** (last 7 days), **Infrastructure → Storage**, **Alerts → Active Alerts**, and **System Settings → Licensing / Disaster Recovery**.

### Official Documentation Links

* **Dell Developer Portal — PowerProtect Data Manager REST API:** `https://developer.dell.com/apis/` *(Search: PowerProtect Data Manager)*

* **Dell PowerProtect Data Manager Documentation Hub:** `https://www.dell.com/support/home/` *(Product: PowerProtect Data Manager)*

## 4. Verified Endpoints, Pagination & Unit Semantics

### Pagination & Filtering Rules (REST API v2)

* **Pagination:** Collection endpoints use **1-indexed** `?page=1&pageSize=100` (max typically `100`–`500` depending on endpoint) and return:
  `{ "content": [...], "page": { "size": 100, "number": 1, "totalPages": 5, "totalElements": 482 } }`.
  Loop `page` from `1` to `totalPages`.

* **Filtering (`filter=`):** Essential on high-volume endpoints like `/api/v2/activities` (e.g., `?filter=createTime ge "2026-11-28T00:00:00Z" and classType eq "JOB_GROUP"`). URL-encode filter strings cleanly.

* **Token Expiry:** Access tokens expire in \~15 minutes (`expires_in: 900`). Refresh via `POST /api/v2/token` (`{"refresh_token": "<REFRESH_TOKEN>"}`) whenever elapsed time > 600s or HTTP `401` is returned.

### Verified PPDM REST API v2 `GET` Endpoints (16 Core Read-Only Endpoints)

| \# | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes |
| ----- | ----- | ----- | ----- | ----- |
| 1 | `nodes.json` | `GET /api/v2/nodes` | Appliance Overview, Vulnerabilities & EOL | PPDM appliance hostname, `id`, `version`, `type`, `ipAddress`, `status` |
| 2 | `licenses.json` | `GET /api/v2/licenses` | Appliance Overview, Alerts & Licensing | Installed PPDM license capacity (TB), type, expiration, status |
| 3 | `server_dr_config.json` | `GET /api/v2/server-disaster-recovery-configurations` | Appliance Overview, Alerts & Licensing | Whether PPDM Server DR backup is enabled, target storage system, schedule |
| 4 | `inventory_sources.json` | `GET /api/v2/inventory-sources` | Infrastructure & Sources | Registered vCenter, Kubernetes, SQL/Oracle, NAS, Cloud asset sources (`id`, `name`, `type`, `address`, `status`) |
| 5 | `protection_engines.json` | `GET /api/v2/protection-engines` | Infrastructure & Sources | vProxy / TSDM / NAS Protection Engines (`id`, `name`, `type`, `status`, `version`, `address`) |
| 6 | `storage_systems.json` | `GET /api/v2/storage-systems` | Storage Targets | Linked Data Domain / Cloud storage systems (`id`, `name`, `type`, `hostname`, `readiness`, `details.dataDomain.capacity`) |
| 7 | `storage_units.json` | `GET /api/v2/storage-systems/{id}/storage-units` *(or `GET /api/v2/dd-storage-units`)* | Storage Targets | DDBoost Storage Units per Data Domain (`id`, `name`, `storageSystemId`, `capacity`, `retentionLockMode`) *[Verify exact URI per minor release]* |
| 8 | `protection_policies.json` | `GET /api/v2/protection-policies` | Protection Policies | Policy `id`, `name`, `assetType`, `enabled`, `purpose` (`CENTRALIZED`/`SELF_SERVICE`), `stages[]` (primary backup, replication, Cloud Tier) |
| 9 | `sla_policies.json` | `GET /api/v2/slas` | Protection Policies | Defined RPO/SLA targets (`id`, `name`, `compliance`) |
| 10 | `assets.json` | `GET /api/v2/assets` | Protected Assets | Every discovered VM, DB, K8s namespace, NAS share (`id`, `name`, `type`, `protectionStatus` [`PROTECTED`/`UNPROTECTED`], `size`, `protectionPolicyId`, `lastAvailableCopyTime`) |
| 11 | `copies.json` | `GET /api/v2/copies?filter=createTime ge "{DAYS_AGO_ISO}"` | Copies & Immutability | Backup copies (`id`, `assetId`, `storageSystemId`, `createTime`, `retentionTime`, `retentionLockMode` [`GOVERNANCE`/`COMPLIANCE`/`NONE`], `size`, `state`) |
| 12 | `activities.json` | `GET /api/v2/activities?filter=createTime ge "{DAYS_AGO_ISO}" and classType eq "JOB_GROUP"` | Protection Activities (Jobs) | Last 7–30 days top-level job runs (`id`, `name`, `category`, `state`, `result.status` [`OK`/`OK_WITH_ERRORS`/`FAILED`], `startTime`, `endTime`, `stats.bytesTransferred`) |
| 13 | `alerts.json` | `GET /api/v2/alerts?filter=status eq "UNACKNOWLEDGED"` | Alerts & Licensing | Active unacknowledged alerts (`id`, `messageID`, `severity`, `category`, `message`, `postedTime`) |
| 14 | `hosts.json` | `GET /api/v2/hosts` | Infrastructure & Sources | Registered application/file agent hosts (`id`, `hostname`, `osType`, `agentVersion`, `connectionStatus`) |
| 15 | `protection_rules.json` | `GET /api/v2/protection-rules` | Protection Policies | Dynamic auto-assignment rules mapping assets to policies |
| 16 | `identities.json` | `GET /api/v2/users` | Alerts & Licensing | Configured PPDM user accounts & roles (metadata only; handle HTTP `403` gracefully under `Read-Only`) |

### Unit Semantics Reference

* **Size / Capacity Fields:** `assets[].size`, `copies[].size`, and `activities[].stats.bytesTransferred` are returned in **raw Bytes** (64-bit integers). Divide by $1024^3$ for **GiB** or $1024^4$ for **TiB**.

* **Timestamps:** ISO-8601 UTC strings (`2026-12-05T03:00:10.000Z`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Dell PPDM REST API v2 schemas using RFC 5737 test IP `192.0.2.150` and generic hostnames.

### `nodes.json` (`GET /api/v2/nodes`)

```json
{
  "content": [
    {
      "id": "ppdm-node-0001",
      "hostname": "ppdm-prod-01.corp.local",
      "ipAddress": "192.0.2.150",
      "version": "20.3.0-14",
      "type": "PPDM_OVA",
      "status": "READY"
    }
  ],
  "page": { "size": 100, "number": 1, "totalPages": 1, "totalElements": 1 }
}
```

### `assets.json` (`GET /api/v2/assets`)

```json
{
  "content": [
    {
      "id": "ast-00000001-4000-8000-000000000001",
      "name": "VM-ERP-PROD-01",
      "type": "VMWARE_VIRTUAL_MACHINE",
      "protectionStatus": "PROTECTED",
      "size": 536870912000,
      "protectionPolicyId": "pol-00000001-4000-8000-000000000010",
      "protectionPolicyName": "POL-TIER1-VMWARE-IMMUTABLE",
      "lastAvailableCopyTime": "2026-12-05T02:14:00.000Z",
      "inventorySourceId": "src-vcenter-01"
    },
    {
      "id": "ast-00000002-4000-8000-000000000002",
      "name": "VM-TEST-LEGACY-09",
      "type": "VMWARE_VIRTUAL_MACHINE",
      "protectionStatus": "UNPROTECTED",
      "size": 107374182400,
      "protectionPolicyId": null,
      "protectionPolicyName": null,
      "lastAvailableCopyTime": null,
      "inventorySourceId": "src-vcenter-01"
    }
  ],
  "page": { "size": 100, "number": 1, "totalPages": 1, "totalElements": 2 }
}
```

### `activities.json` (`GET /api/v2/activities?filter=classType eq "JOB_GROUP"`)

```json
{
  "content": [
    {
      "id": "act-00009001",
      "name": "POL-TIER1-VMWARE-IMMUTABLE - Protect",
      "category": "PROTECT",
      "classType": "JOB_GROUP",
      "state": "COMPLETED",
      "result": {
        "status": "OK",
        "summaries": ["Protected 18 of 18 assets successfully."]
      },
      "startTime": "2026-12-05T02:00:00.000Z",
      "endTime": "2026-12-05T02:24:30.000Z",
      "stats": {
        "bytesTransferred": 48318382080,
        "assetSizeInBytes": 4294967296000
      }
    }
  ],
  "page": { "size": 100, "number": 1, "totalPages": 1, "totalElements": 1 }
}
```

### Edge Case #1 — `empty_alerts.json` (Valid HTTP `200 OK` on Healthy Environment)

```json
{
  "content": [],
  "page": { "size": 100, "number": 1, "totalPages": 0, "totalElements": 0 }
}
```

### Edge Case #2 — `error_403_rbac.json` (Expected HTTP `403 Forbidden` on Admin-Only Endpoints Under `Read-Only`)

```json
{
  "code": 403,
  "reason": "Access is denied for the current user role.",
  "path": "/api/v2/users"
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    NODE(("PPDM Appliance\n[PK: id]\nnodes.json"))
    LIC(("Licensing & Server DR\n[FK: node.id]\nlicenses.json + server_dr_config.json"))
    ALR(("Active Alerts\n[PK: id / FK: node.id]\nalerts.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: version]"))

    SRC(("Inventory Sources\n[PK: id]\ninventory_sources.json"))
    ENG(("Protection Engines\n[PK: id]\nprotection_engines.json"))
    STG(("Storage Systems\n[PK: id]\nstorage_systems.json"))

    POL(("Protection Policies\n[PK: id]\nprotection_policies.json"))
    AST(("Protected Assets\n[PK: id / FK: protectionPolicyId, inventorySourceId]\nassets.json"))
    CPY(("Backup Copies\n[PK: id / FK: assetId, storageSystemId]\ncopies.json"))
    ACT(("Protection Activities\n[PK: id / FK: policyId]\nactivities.json"))

    NODE -->|id| LIC
    NODE -->|id| ALR
    NODE -.->|version| EOL
    NODE -->|id| SRC
    NODE -->|id| ENG
    NODE -->|id| STG
    NODE -->|id| POL

    SRC -->|inventorySourceId| AST
    POL -->|protectionPolicyId| AST
    POL -->|policyId| ACT
    AST -->|assetId| CPY
    STG -->|storageSystemId| CPY
```

**Core Join Keys:**

* `nodes.id` → Root Hub Key across all sheets.

* `inventory_sources.id` ↔ `assets.inventorySourceId`.

* `protection_policies.id` ↔ `assets.protectionPolicyId`.

* `assets.id` ↔ `copies.assetId` and `storage_systems.id` ↔ `copies.storageSystemId`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw Bytes preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| Appliance Overview | Identity | PPDM Hostname | `content[].hostname` | `nodes.json` | Text | `[WHAT]` PPDM appliance FQDN `[WHY]` Primary backup control-plane identifier `[RULE]` Direct string | — |
| Appliance Overview | Identity | PPDM Version | `content[].version` | `nodes.json` | Text | `[WHAT]` Installed PPDM release & build `[WHY]` Lifecycle & DSA security tracking `[RULE]` Direct string | Vulnerabilities & EOL |
| Appliance Overview | Identity | Deployment Type | `content[].type` | `nodes.json` | Text | `[WHAT]` `PPDM_OVA` vs `DM5500` appliance `[WHY]` Distinguishes virtual appliance from integrated hardware `[RULE]` Direct string | — |
| Appliance Overview | Summary Counts | Total Discovered Assets | `page.totalElements` | `assets.json` | Count | `[WHAT]` Total assets discovered across all sources `[WHY]` Estate coverage baseline `[RULE]` Direct integer | Protected Assets |
| Appliance Overview | Summary Counts | Total Protection Policies | `page.totalElements` | `protection_policies.json` | Count | `[WHAT]` Configured backup policies `[WHY]` Policy complexity overview `[RULE]` Direct integer | Protection Policies |
| Appliance Overview | Summary Counts | Total Storage Targets | `page.totalElements` | `storage_systems.json` | Count | `[WHAT]` Linked Data Domain / Cloud targets `[WHY]` Storage topology count `[RULE]` Direct integer | Storage Targets |
| Protected Assets | Asset Identity | Asset Name | `content[].name` | `assets.json` | Text | `[WHAT]` VM, database, K8s namespace, or NAS share name `[WHY]` Cross-reference with vCenter/CMDB `[RULE]` Direct string | — |
| Protected Assets | Asset Identity | Asset Type | `content[].type` | `assets.json` | Text | `[WHAT]` `VMWARE_VIRTUAL_MACHINE`, `MSSQL_DATABASE`, `ORACLE_DATABASE`, etc. `[WHY]` Workload breakdown `[RULE]` Direct string | — |
| Protected Assets | Protection Posture | Protection Status | `content[].protectionStatus` | `assets.json` | Status | `[WHAT]` `PROTECTED` vs `UNPROTECTED` `[WHY]` Identifies unprotected workloads immediately `[RULE]` Direct enum | — |
| Protected Assets | Protection Posture | Assigned Policy Name | `content[].protectionPolicyName` | `assets.json` | Text | `[WHAT]` Backup policy protecting this asset `[WHY]` Maps asset to retention & schedule `[RULE]` Direct string (null if unprotected) | Protection Policies |
| Protected Assets | Protection Posture | Asset Size (Bytes) | `content[].size` | `assets.json` | Bytes (Raw) | `[WHAT]` Frontend logical size of asset `[WHY]` Licensing & backup sizing `[RULE]` Raw integer bytes | — |
| Protected Assets | Protection Posture | Last Available Copy (UTC) | `content[].lastAvailableCopyTime` | `assets.json` | ISO-8601 UTC | `[WHAT]` Most recent recoverable backup timestamp `[WHY]` Calculates actual RPO `[RULE]` Direct ISO timestamp | Copies & Immutability |
| Protection Policies | Policy Config | Policy Name | `content[].name` | `protection_policies.json` | Text | `[WHAT]` Protection policy display name `[WHY]` Operational tracking `[RULE]` Direct string | — |
| Protection Policies | Policy Config | Workload Type | `content[].assetType` | `protection_policies.json` | Text | `[WHAT]` Target workload type for policy `[WHY]` Groups policies by platform `[RULE]` Direct string | — |
| Protection Policies | Policy Config | Policy Enabled | `content[].enabled` | `protection_policies.json` | Boolean | `[WHAT]` Whether policy schedule is active `[WHY]` Catches disabled protection policies `[RULE]` Direct boolean | — |
| Copies & Immutability | Copy Details | Copy Create Time (UTC) | `content[].createTime` | `copies.json` | ISO-8601 UTC | `[WHAT]` Timestamp when backup copy was created `[WHY]` Retention & RPO audit `[RULE]` Direct ISO timestamp | — |
| Copies & Immutability | Copy Details | Copy Size (Bytes) | `content[].size` | `copies.json` | Bytes (Raw) | `[WHAT]` Logical size of backup copy `[WHY]` Backup growth tracking `[RULE]` Raw integer bytes | — |
| Copies & Immutability | Cyber Resilience | Retention Lock Mode | `content[].retentionLockMode` | `copies.json` | Status | `[WHAT]` `NONE` / `GOVERNANCE` / `COMPLIANCE` `[WHY]` Proves ransomware immutability on Data Domain `[RULE]` Direct enum | — |
| Protection Activities (Jobs) | Execution | Activity Name | `content[].name` | `activities.json` | Text | `[WHAT]` Top-level job group name `[WHY]` Links run to protection policy `[RULE]` Direct string | — |
| Protection Activities (Jobs) | Execution | Job Result Status | `content[].result.status` | `activities.json` | Status | `[WHAT]` `OK` / `OK_WITH_ERRORS` / `FAILED` `[WHY]` 7-day backup SLA success rate `[RULE]` Direct enum | — |
| Protection Activities (Jobs) | Execution | Bytes Transferred (Bytes) | `content[].stats.bytesTransferred` | `activities.json` | Bytes (Raw) | `[WHAT]` Actual network bytes moved during job `[WHY]` Throughput & dedupe efficiency `[RULE]` Raw integer bytes | — |
| Protection Activities (Jobs) | Timing | Start Time (UTC) | `content[].startTime` | `activities.json` | ISO-8601 UTC | `[WHAT]` Job start timestamp `[WHY]` Backup window analysis `[RULE]` Direct ISO timestamp | — |
| Protection Activities (Jobs) | Timing | End Time (UTC) | `content[].endTime` | `activities.json` | ISO-8601 UTC | `[WHAT]` Job completion timestamp `[WHY]` Duration = `endTime - startTime` `[RULE]` Direct ISO timestamp | — |
| Storage Targets | Target Identity | Storage System Name | `content[].name` | `storage_systems.json` | Text | `[WHAT]` Linked Data Domain / Cloud target name `[WHY]` Maps PPDM to physical backup vault `[RULE]` Direct string | — |
| Storage Targets | Target Identity | Storage System Type | `content[].type` | `storage_systems.json` | Text | `[WHAT]` `DATA_DOMAIN_SYSTEM` / `CLOUD_TIER` `[WHY]` Target architecture classification `[RULE]` Direct string | — |
| Storage Targets | Health | Readiness State | `content[].readiness` | `storage_systems.json` | Status | `[WHAT]` `READY` / `UNAVAILABLE` `[WHY]` Flags offline backup targets `[RULE]` Direct enum | — |
| Infrastructure & Sources | Source | Inventory Source Name | `content[].name` | `inventory_sources.json` | Text | `[WHAT]` Connected vCenter / K8s / NAS server `[WHY]` Upstream dependency map `[RULE]` Direct string | — |
| Infrastructure & Sources | Data Mover | Protection Engine Name | `content[].name` | `protection_engines.json` | Text | `[WHAT]` vProxy / TSDM / NAS proxy name `[WHY]` Throughput & bottleneck sizing `[RULE]` Direct string | — |
| Alerts & Licensing | Alerts | Alert Severity | `content[].severity` | `alerts.json` | Status | `[WHAT]` `CRITICAL` / `WARNING` / `INFORMATIONAL` `[WHY]` Immediate appliance triage `[RULE]` Direct enum | — |
| Alerts & Licensing | Alerts | Alert Message | `content[].message` | `alerts.json` | Text | `[WHAT]` Diagnostic alert text `[WHY]` Root-cause visibility `[RULE]` Direct string | — |
| Alerts & Licensing | Config DR | Server DR Enabled | `content[].enabled` | `server_dr_config.json` | Boolean | `[WHAT]` Whether PPDM Server DR backup is active `[WHY]` Critical control-plane DR check `[RULE]` Direct boolean | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | PPDM EOSS Date | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Dell End of Standard Support date `[WHY]` Upgrade planning `[RULE]` Join on `nodes.version` major.minor | — |
| Vulnerabilities & EOL | Security *(External DB)* | Critical / High DSA Count | *External Master DB* | `External Master DB` | Count | `[WHAT]` Unpatched Dell Security Advisories `[WHY]` Patch urgency `[RULE]` Join on `nodes.version` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: PPDM REST API v2 (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`ppdm_endpoints.txt`):** Dynamically synced to selected report sheets (`output_filename|endpoint_path|paginated_bool|optional_403_bool`):

```text
nodes.json|/api/v2/nodes|true|false
licenses.json|/api/v2/licenses|true|true
server_dr_config.json|/api/v2/server-disaster-recovery-configurations|true|true
inventory_sources.json|/api/v2/inventory-sources|true|false
protection_engines.json|/api/v2/protection-engines|true|false
storage_systems.json|/api/v2/storage-systems|true|false
protection_policies.json|/api/v2/protection-policies|true|false
sla_policies.json|/api/v2/slas|true|true
assets.json|/api/v2/assets|true|false
copies.json|/api/v2/copies?filter=createTime ge "{DAYS_AGO_ISO}"|true|false
activities.json|/api/v2/activities?filter=createTime ge "{DAYS_AGO_ISO}" and classType eq "JOB_GROUP"|true|false
alerts.json|/api/v2/alerts?filter=status eq "UNACKNOWLEDGED"|true|false
hosts.json|/api/v2/hosts|true|false
protection_rules.json|/api/v2/protection-rules|true|true
identities.json|/api/v2/users|true|true
```

* **File 2 (`collect_ppdm_api.py`):**

  * Python 3 stdlib only (`urllib.request`, `urllib.parse`, `ssl`, `json`, `datetime`, `zipfile`, `getpass`).

  * CLI flags: `--host <IP/FQDN>`, `--port 8443`, `--days 7`, `--endpoints ppdm_endpoints.txt`, `--test` *(dry-run: logs in, queries `/api/v2/nodes`, logs out)*.

  * URL-encodes `filter=` query parameters properly (`urllib.parse.quote`).

  * Paginates 1-indexed `?page=1&pageSize=100` until `page >= totalPages`, merging `content[]` into a single JSON file per endpoint.

  * Auto-refreshes JWT Bearer token via `POST /api/v2/token` when elapsed session > 600s.

  * Logs HTTP `403` on `optional_403_bool=true` endpoints cleanly into `collection_manifest.json` without aborting.

  * **Mandatory `finally:` block** calls `POST /api/v2/logout` to revoke the JWT token.

  * Packages all JSON outputs + `collection-date.json` into `dell_ppdm_raw_<host>_<timestamp>.zip`.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| ----- | ----- | ----- | ----- |
| **1** | **Type B** *(Port)* | **Querying Port 443 Instead of Port 8443** | Port `443` serves the PPDM HTML5 Web UI; the REST API v2 gateway listens on **HTTPS TCP 8443**. |
| **2** | **Type A** *(Pagination / Scope)* | **Unfiltered `/activities` Returns Sub-Tasks & Explodes Row Counts** | PPDM breaks every job into `JOB_GROUP` → `JOB` → `TASK` rows. Always filter `classType eq "JOB_GROUP"` and `createTime ge "<7_DAYS_AGO>"` so you don't pull 100,000+ granular task rows and time out. |
| **3** | **Type B** *(Pagination Index)* | **1-Indexed Pagination (`page=1`, NOT `page=0`)** | Unlike Data Domain (`page=0`), PPDM REST API v2 is **1-indexed** (`page=1`). Passing `page=0` returns HTTP `400 Bad Request`. |
| **4** | **Type B** *(Auth / Token)* | **15-Minute JWT Expiry & Mandatory Logout** | PPDM access tokens expire after ~900 seconds. Large `/assets` or `/copies` pulls must refresh via `POST /api/v2/token` and always revoke via `POST /api/v2/logout` in `finally:`. |
| **5** | **Type D** *(Storage Math)* | **Logical Asset/Copy Sizes vs. Physical Data Domain Capacity** | PPDM `assets[].size` and `copies[].size` represent **pre-deduplication logical bytes**. Always cross-reference physical post-dedupe capacity directly against the linked **Dell PowerProtect Data Domain** blueprint. |
| **6** | **Type B** *(No SSH Inventory CLI)* | **Expecting an SSH CLI Fallback Like Data Domain or NetWorker** | PPDM is an API-first microservices appliance — SSH (`admin` shell) is strictly for troubleshooting/support, not read-only inventory collection. Always use **REST API v2 (`:8443`)**. |