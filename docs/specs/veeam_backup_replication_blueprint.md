# Device Blueprint: Veeam Backup & Replication (v12.3 / v13.x)

> **Schema Version:** `1.0` | **Blueprint ID:** `veeam-vbr` | **Domain:** `Backup & Data Protection`  
> **Verification Status:** `official-verified` *(Veeam Help Center REST API `1.3-rev2` & `1.2-rev1`, KB2053, Veeam Product Lifecycle Matrix)*  
> **Scope:** Single Backup Server (Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)

---

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping
* **Step 1 — Device Type:** `Backup & Data Protection`
* **Step 2 — Brand:** `Veeam Software`
* **Step 3 — Device Model / Deployment Tier:**
  1. **Veeam Software Appliance (VSA — Hardened Linux, v13+):** Hardened Linux-based VBR appliance introduced in v13; supports VBR High Availability (HA), Security Officer, and requires instance-based Veeam Universal Licenses (VUL). *Note: Does NOT run local Windows PowerShell — use REST API (`:9419`) as primary.*
  2. **Windows VBR Server (Standard / Enterprise / Enterprise Plus):** Traditional Windows Server deployment running VBR services and SQL/PostgreSQL configuration DB. Supports both REST API (`:9419`) and local `Veeam.Backup.PowerShell` module.
  3. **Veeam Data Platform (VBR + Veeam ONE / Enterprise Manager):** Multi-component deployment where VBR remains the authoritative single-server inventory target.
* **Step 4 — OS / Software Version (Canonical Base + Version Deltas):**

| Version Track | Status | REST API Revision (`x-api-version`) | Deployment Support | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- | :--- |
| **VBR 13.1 – 13.2+** *(Canonical Base)* | **Current Active** | `1.3-rev2` *(default)* / `1.3-rev1` | VSA (Linux) & Windows | Adds deduplication appliance capacity in `/repositories/states` (13.1+), VSA HA, Malware Detection, Unstructured Data, Entra ID, Proxmox VE / Nutanix AHV support. |
| **VBR 13.0.x** | **Active** | `1.3-rev0` | VSA (Linux) & Windows | Initial VSA release; deduplication appliances (ExaGrid/Data Domain) may omit capacity metrics in `/repositories/states` (upgrade to 13.1+ or fallback to PowerShell/appliance API). |
| **VBR 12.3.x** *(e.g. `12.3.2`)* | **Approaching EOS (Feb 2027)** | `1.2-rev1` | Windows Only | **Amber Lifecycle Alert:** VBR v12 reaches **End of Support & Security Fixes in February 2027**. Requires `x-api-version: 1.2-rev1` header; lacks v13-only endpoints (VSA HA, expanded dedupe repo states). |
| **VBR 12.0 – 12.2** | **Older 12.x (EOS Feb 2027)** | `1.1-rev1` / `1.1-rev2` | Windows Only | Older REST schema; several security analyzer & malware endpoints unavailable. |
| **VBR 11a & Older** | **End-of-Life (Sunsetted)** | `1.0-rev1` *(Deprecated)* | Windows Only | **Red Lifecycle Alert:** Sunsetted. REST API coverage is minimal; **auto-recommend PowerShell (`Veeam.Backup.PowerShell`) fallback**. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 VBR REST API (HTTPS TCP 9419)`** — *Preferred & universal across both Linux VSA and Windows VBR (v12.3 / v13.x).* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 PowerShell Module (Veeam.Backup.PowerShell)`** — *Fallback for Windows VBR servers, v11a legacy servers, or when REST API service (port 9419) is disabled.* -> `mode: two-file-script`, `language: powershell` **ONLY**.
  3. **`#3 VBR Console / Web UI`** — *Manual visual verification & configuration export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)
* **`cpeVendor`:** `veeam`
* **`cpeProduct`:** `backup_and_replication`
* **`endoflifeSlug`:** `null` *(Track via Master DB from Veeam Product Lifecycle Matrix)*
* **Device-Collected vs. External Master DB Separation:**
  * *Collected from Device:* `buildVersion`, `patches[]`, `databaseVendor`, `deploymentType` (Windows vs VSA), `license.edition`, `license.expirationDate`.
  * *Joined from External Master DB:* VBR Major Version EOS Date (`v12 -> Feb 2027`), Critical CVE Advisories (Veeam Security Bulletins), Upgrade Path Eligibility (`KB2053`).

---

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane
* **Control Plane (Management & Metadata — What We Query):**
  * **Veeam Backup Server (Windows or VSA Linux):** Coordinates jobs, schedules, retention, immutability metadata, configuration database (PostgreSQL / SQL Server), and hosts the **Veeam Backup & Replication REST API Service (`HTTPS TCP 9419`)**.
  * **Authentication Gatekeeper:** OAuth 2.0 Bearer token service (`/api/oauth2/token`) validating local/domain accounts against VBR RBAC roles (`Veeam Backup Viewer` vs `Veeam Backup Administrator`).
* **Data Plane (Heavy Backup Traffic — Never Touched Directly by Collector):**
  * **Managed Servers (Sources):** VMware vCenter/ESXi, Hyper-V, Nutanix AHV, Proxmox VE, Physical Windows/Linux Agents, NAS/Unstructured Data, Entra ID.
  * **Backup Proxies:** Data movers reading VM/agent blocks and compressing/deduplicating streams.
  * **Backup Repositories & Scale-Out Backup Repositories (SOBR):** Performance Tier (Windows/Linux Hardened Immutable XFS/Dedupe Appliances), Capacity Tier (S3/Azure Blob Object Storage), and Archive Tier (Glacier/Azure Archive).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)
```text
[ TOP — COLLECTION & CONTROL PLANE ]
  Collector Jump Host (Python 2-File REST / PS)
        │  HTTPS TCP 9419 (Bearer Token + x-api-version: 1.3-rev2)
        ▼
  Firewall / Management VLAN
        │
        ▼
  Veeam Backup Server (VBR-PROD-01 — Windows or VSA Linux)
    ├── REST API Service (:9419/api/v1/*)
    ├── Configuration Database (PostgreSQL / SQL)
    └── Security & Compliance Analyzer + Malware Detection

[ MIDDLE — ORCHESTRATION & INFRASTRUCTURE ]
  Managed Servers (vCenter / Hyper-V / AHV / Agents) ──► Backup Proxies (Data Movers)
                                                               │
                                                        Jobs & Sessions
                                                               │
[ BOTTOM — STORAGE & PROTECTION DATA PLANE ]                   ▼
  Scale-Out Backup Repositories (SOBR) & Standalone Repositories
    ├── Performance Tier (Hardened Linux XFS Immutable / Windows ReFS / Dedupe Appliance)
    ├── Capacity Tier (Object Storage S3 / Azure Blob — Object Lock Immutable)
    └── Archive Tier (Long-Term Cold Storage)
        │
        └──► Backups ──► Protected Objects ──► Restore Points (RPO & Immutability State)
```

---

## 3. Collection Methods & Method-Specific Requirements

### Method #1: VBR REST API (Preferred — HTTPS TCP 9419)
* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<VBR_Server_IP_or_FQDN>:9419`
  * **Required Port:** `HTTPS TCP 9419` *(Collector Jump Host → VBR Server)*
  * **Least-Privilege Role:** `Veeam Backup Viewer` *(Read-only for core inventory/jobs/sessions/repos; note security/license/config endpoints may require `Veeam Backup Administrator` — see Trap #2)*
  * **Auth Mechanism:** `POST /api/oauth2/token` (`grant_type=password`) → `Authorization: Bearer <access_token>` + mandatory `x-api-version` header on **every** call + `POST /api/oauth2/logout` in `finally:`

#### Client Onboarding Steps (VBR Console — ~3 Minutes)
1. Open the **Veeam Backup & Replication Console** as a `Veeam Backup Administrator`.
2. Confirm the REST API service is running: open **Main Menu (☰) → General Options** (or Windows Services / VSA Web UI) and verify **Veeam REST API Service** is listening on **TCP 9419**.
3. Open **Main Menu (☰) → Users and Roles**.
4. Click **Add...**, enter the dedicated service account (e.g., `CORP\svc_veeam_ro` or local VSA user `collector_ro`), assign Role = **`Veeam Backup Viewer`**, and click **OK**.
5. *(Optional — Full Compliance & License Scope)* If the client requires `/api/v1/license`, `/api/v1/configBackup`, or `/api/v1/securityAnalyzer/bestPractices`, confirm whether the client approves temporary **`Veeam Backup Administrator`** (or `Veeam Security Administrator`) scope, or accept those sheets as skipped/manual export.
6. Ensure **MFA is disabled** for the automated API service account (or use token-based auth workflow per policy).

#### 1-Minute Verification Test (`curl`)
```bash
# 1. Authenticate and capture access_token (use 1.3-rev2 for v13.2 or 1.2-rev1 for v12.3)
curl -sk -X POST "https://<VBR_IP>:9419/api/oauth2/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -H "x-api-version: 1.3-rev2" \
  -d "grant_type=password&username=<USER>&password=<PASS>"

# 2. Verify Server Info (expects HTTP 200 OK)
curl -sk "https://<VBR_IP>:9419/api/v1/serverInfo" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "x-api-version: 1.3-rev2"

# 3. Mandatory Token Revocation / Logout
curl -sk -X POST "https://<VBR_IP>:9419/api/oauth2/logout" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "x-api-version: 1.3-rev2"
```

---

### Method #2: PowerShell Module (`Veeam.Backup.PowerShell` — Windows VBR Fallback)
* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** Local Windows VBR Server *(or Remote Console Host)*
  * **Required Port:** `TCP 9392` *(VBR Mount/Console Service)* or `WinRM TCP 5985/5986`
  * **Least-Privilege Role:** `Veeam Backup Viewer` *(local/domain user in VBR Users & Roles)*
  * **Auth Mechanism:** Windows Integrated Auth (`Connect-VBRServer -Server localhost`) + `Disconnect-VBRServer`
* **Onboarding & 1-Minute Test:**
  1. Launch 64-bit PowerShell as the read-only VBR account on the VBR server (or a jump box with VBR Console installed).
  2. Run: `Import-Module Veeam.Backup.PowerShell; Connect-VBRServer -Server localhost; Get-VBRServer | Select Name, Type; Disconnect-VBRServer`.
* **Limitation:** Cannot run locally on the Linux-based **Veeam Software Appliance (VSA)**; must run from a Windows jump host with the VBR Remote Console installed or use Method #1 (REST API).

---

### Method #3: VBR Console / Enterprise Manager Web UI (Manual Runbook)
* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** VBR Console (`TCP 9392`) or Enterprise Manager (`HTTPS TCP 9443`)
  * **Required Port:** `TCP 9392` / `HTTPS TCP 9443`
  * **Least-Privilege Role:** `Veeam Backup Viewer`
  * **Auth Mechanism:** Interactive Console / Browser Session
* **Manual Runbook Checklist:** Export License Summary (`Main Menu → License`), Security & Compliance Analyzer HTML/CSV report, Job Summary (`Home → Jobs`), and Repository Capacity view (`Backup Infrastructure → Backup Repositories`).

---

### Official Documentation Links
* **VBR v13 REST API Reference (`1.3-rev2`):** `https://helpcenter.veeam.com/references/vbr/13/rest/1.3-rev2/`
* **VBR v12 REST API Reference (`1.2-rev1`):** `https://helpcenter.veeam.com/archive/backup/120/vbr_rest/reference/vbr-rest-v1-2-rev1.html`
* **Veeam Product Lifecycle Policy:** `https://www.veeam.com/product-lifecycle.html`
* **Veeam KB2053 (Upgrade Paths & Supported Releases):** `https://www.veeam.com/kb2053`
* **VBR PowerShell Reference:** `https://helpcenter.veeam.com/docs/backup/powershell/`

---

## 4. Verified Endpoints, Commands, Pagination & Unit Semantics

### Pagination & Token Refresh Rules (REST API)
* **Pagination:** Collection endpoints return `{ "data": [...], "pagination": { "total": 450, "count": 200, "skip": 0, "limit": 200 } }`. Loop with `?skip=<n>&limit=200` until `skip + count >= total`.
* **Token Expiry:** Access tokens expire rapidly (~15 minutes / `900` seconds). For large estates (e.g., `/restorePoints` or `/sessions`), refresh automatically via `POST /api/oauth2/token` (`grant_type=refresh_token&refresh_token=<REFRESH_TOKEN>`) whenever elapsed time > 600s or HTTP `401` is returned.
* **Mandatory Header:** Every request (`POST /api/oauth2/token`, all `GET /api/v1/*`, and `POST /api/oauth2/logout`) **MUST** include `x-api-version: 1.3-rev2` (v13.2) or `1.2-rev1` (v12.3).

### A. Verified VBR REST API `GET` Endpoints (19 Core Read-Only Endpoints)

| # | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `server_info.json` | `GET /api/v1/serverInfo` | Backup Server, Vulnerabilities & EOL | Server name, `vbrId`, `buildVersion`, `patches[]`, DB vendor, platform |
| 2 | `server_time.json` | `GET /api/v1/serverInfo/time` | Backup Server | Server UTC time & timezone *(check clock drift)* |
| 3 | `general_options.json` | `GET /api/v1/generalOptions` | Backup Server | Email/SNMP notifications, storage latency control settings |
| 4 | `license.json` | `GET /api/v1/license` | Licensing & Config Backup, Backup Server | Edition, status, `expirationDate`, VUL instance/socket summary *(May require Admin role — handle 403 gracefully)* |
| 5 | `license_workloads.json` | `GET /api/v1/license/instances/workloads` | Licensing & Config Backup | Per-workload VUL instance consumption (`VMs`, `Agents`, `NAS`, `Cloud`) *(Handle 403 gracefully)* |
| 6 | `config_backup.json` | `GET /api/v1/configBackup` | Licensing & Config Backup | Config DB backup enabled, target repository ID, encryption, restore points to keep |
| 7 | `managed_servers.json` | `GET /api/v1/backupInfrastructure/managedServers` | Proxies & Managed Servers | vCenter, ESXi, Hyper-V, Linux, Windows hosts (`id`, `name`, `type`, `status`) |
| 8 | `proxies.json` | `GET /api/v1/backupInfrastructure/proxies` | Proxies & Managed Servers | Proxy name, `type`, `hostId`, `transportMode`, `maxTaskCount` |
| 9 | `proxy_states.json` | `GET /api/v1/backupInfrastructure/proxies/states` | Proxies & Managed Servers | Online/Offline state, host name, disabled status |
| 10 | `repositories.json` | `GET /api/v1/backupInfrastructure/repositories` | Repositories & SOBR | Repo `id`, `name`, `type`, `hostId`, path, **immutability (`makeRecentBackupsImmutableDays`)**, `maxTaskCount` |
| 11 | `repository_states.json` | `GET /api/v1/backupInfrastructure/repositories/states` | Repositories & SOBR, Backup Server | **ONLY source of capacity metrics:** `capacityGB`, `freeGB`, `usedSpaceGB`, `isOnline`, `isOutOfDate` |
| 12 | `scale_out_repositories.json` | `GET /api/v1/backupInfrastructure/scaleOutRepositories` | Repositories & SOBR | SOBR name, Performance Tier extents, Capacity Tier (S3/Azure + immutability), Archive Tier, placement policy |
| 13 | `jobs.json` | `GET /api/v1/jobs` | Backup Jobs | Job `id`, `name`, `type`, `isDisabled`, `isHighPriority`, schedule, retention policy, target repository ID |
| 14 | `job_states.json` | `GET /api/v1/jobs/states` | Backup Jobs, Backup Server | Live `status`, `lastResult` (`Success`/`Warning`/`Failed`), `lastRun`, `nextRun`, `workload`, `repositoryId`, `objectsCount` |
| 15 | `backups.json` | `GET /api/v1/backups` | Protected Objects & Restore Points | Backup set `id`, `name`, `platformName`, `jobId`, `repositoryId`, `creationTime` |
| 16 | `backup_objects.json` | `GET /api/v1/backupObjects` | Protected Objects & Restore Points, Backup Server | Protected VM/Host/Share `id`, `name`, `type`, `platformName`, `objectId`, `restorePointsCount`, `lastRunFailed` |
| 17 | `restore_points.json` | `GET /api/v1/restorePoints` | Protected Objects & Restore Points, Security & Immutability | Per-point `id`, `backupId`, `objectId`, `creationTime`, `type`, **`allowedOperations` / `isCorrupted` / `malwareStatus`**, **`immutabilityExpirationDate`** *(Paginate carefully!)* |
| 18 | `sessions.json` | `GET /api/v1/sessions?createdAfterFilter=<ISO_UTC_7D_AGO>&limit=200` | Sessions & Tasks | Last 7–30 days job executions (`id`, `jobId`, `sessionType`, `state`, `result.result`, `result.message`, `creationTime`, `endTime`) |
| 19 | `security_best_practices.json` & `malware_events.json` | `GET /api/v1/securityAnalyzer/bestPractices` & `GET /api/v1/malwareDetection/events` | Security, Immutability & Malware | Best-practice compliance checks (`OK`/`Violation`/`Suppressed`) + Ransomware/Malware scan alerts *(v12.3/v13; handle 403 gracefully)* |

### B. Verified PowerShell Fallback Cmdlets (14 Read-Only Cmdlets -> `.json`)
Run via `Export` using `| ConvertTo-Json -Depth 4`:
1. `Get-VBRInstalledLicense` -> `ps_license.json`
2. `Get-VBRServer` -> `ps_managed_servers.json`
3. `Get-VBRViProxy; Get-VBRHvProxy; Get-VBRNASProxy` -> `ps_proxies.json`
4. `Get-VBRBackupRepository` (+ `.GetContainer().CachedTotalSpace` / `.CachedFreeSpace`) -> `ps_repositories.json`
5. `Get-VBRBackupRepository -ScaleOut` -> `ps_sobr.json`
6. `Get-VBRJob` -> `ps_jobs.json`
7. `Get-VBRBackup` -> `ps_backups.json`
8. `Get-VBRRestorePoint` -> `ps_restore_points.json`
9. `Get-VBRBackupSession | Where-Object {$_.CreationTime -ge (Get-Date).AddDays(-7)}` -> `ps_sessions.json`
10. `Get-VBRConfigurationBackupJob` -> `ps_config_backup.json`
11. `Get-VBRCredential` *(Metadata names/types only — NEVER secrets!)* -> `ps_credentials_meta.json`
12. `Get-VBRTapeLibrary; Get-VBRTapeDrive` -> `ps_tape_infra.json` *(Optional — empty if no tape)*
13. `Get-VBRSecurityComplianceAnalyzerResult` *(v12.3+)* -> `ps_security_analyzer.json`
14. `Get-VBRMalwareEvent` *(v12.3+)* -> `ps_malware_events.json`

### Unit Semantics Reference
* **Repository States (`repository_states.json`):** `capacityGB`, `freeGB`, `usedSpaceGB` are numeric decimal/float values labeled `GB` by Veeam (commonly binary GiB values formatted by VBR — keep raw numeric values in pre-parsing and validate against VBR Console UI before relabeling!).
* **Timestamps:** ISO-8601 UTC strings (`2026-12-05T02:15:44.123Z`).
* **Immutability Duration:** Integer days (`makeRecentBackupsImmutableDays`) or ISO-8601 timestamp (`immutabilityExpirationDate` on restore points).

---

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Veeam VBR REST API (`1.3-rev2`) schemas using RFC 5737 test IP `192.0.2.120` and generic hostnames. Never treat synthetic examples as real client evidence.

### `server_info.json` (`GET /api/v1/serverInfo`)
```json
{
  "vbrId": "a1b2c3d4-1111-4000-8000-000000000001",
  "name": "VBR-PROD-01.corp.local",
  "buildVersion": "13.2.0.1045",
  "patches": ["P20261110"],
  "databaseVendor": "PostgreSQL",
  "sqlServerEdition": null,
  "sqlServerVersion": null,
  "databaseSchemaVersion": "13.2.0",
  "databaseContentVersion": "13.2.0",
  "platform": "LinuxAppliance"
}
```

### `repository_states.json` (`GET /api/v1/backupInfrastructure/repositories/states`)
```json
{
  "data": [
    {
      "id": "e1000000-0000-4000-8000-000000000010",
      "name": "REPO-LINUX-IMMUTABLE-01",
      "type": "LinuxHardened",
      "description": "Primary XFS immutable backup repository",
      "hostId": "c1000000-0000-4000-8000-000000000005",
      "hostName": "192.0.2.125",
      "path": "/mnt/veeam_xfs_01/backups",
      "capacityGB": 81920.0,
      "freeGB": 24576.0,
      "usedSpaceGB": 57344.0,
      "isOnline": true,
      "isOutOfDate": false
    },
    {
      "id": "e1000000-0000-4000-8000-000000000011",
      "name": "REPO-S3-CAPTIER-01",
      "type": "S3Compatible",
      "description": "Offsite Object Lock capacity tier",
      "hostId": null,
      "hostName": null,
      "path": "s3-vault-prod/vbr-backups",
      "capacityGB": 0.0,
      "freeGB": 0.0,
      "usedSpaceGB": 31240.5,
      "isOnline": true,
      "isOutOfDate": false
    }
  ],
  "pagination": { "total": 2, "count": 2, "skip": 0, "limit": 200 }
}
```

### `job_states.json` (`GET /api/v1/jobs/states`)
```json
{
  "data": [
    {
      "id": "j1000000-0000-4000-8000-000000000101",
      "name": "JOB-VMWARE-TIER1-SQL",
      "type": "VSphereBackup",
      "status": "inactive",
      "lastResult": "Success",
      "lastRun": "2026-12-05T02:00:12.000Z",
      "nextRun": "2026-12-06T02:00:00.000Z",
      "workload": "VMware",
      "repositoryId": "e1000000-0000-4000-8000-000000000010",
      "repositoryName": "REPO-LINUX-IMMUTABLE-01",
      "objectsCount": 14,
      "sessionId": "s1000000-0000-4000-8000-000000009001"
    }
  ],
  "pagination": { "total": 1, "count": 1, "skip": 0, "limit": 200 }
}
```

### Edge Case #1 — `empty_data_normal.json` (Valid HTTP `200 OK` on Clean Environment — e.g. `malware_events.json`)
```json
{
  "data": [],
  "pagination": { "total": 0, "count": 0, "skip": 0, "limit": 200 }
}
```

### Edge Case #2 — `error_403_rbac.json` (Expected HTTP `403 Forbidden` Under `Veeam Backup Viewer` on Admin-Only Endpoints)
```json
{
  "errorCode": "AccessDenied",
  "message": "The current user does not have permissions to perform this operation.",
  "resourceId": "/api/v1/license"
}
```

---

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    SRV(("Backup Server\n[PK: vbrId]\nserver_info.json"))
    LIC(("Licensing & Config\n[FK: vbrId]\nlicense.json"))
    SEC(("Security & Malware\n[FK: vbrId]\nsecurity_best_practices.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: buildVersion]"))

    MSRV(("Managed Servers\n[PK: id]\nmanaged_servers.json"))
    PRX(("Backup Proxies\n[PK: id / FK: hostId]\nproxies.json"))
    REPO(("Repositories & SOBR\n[PK: id / FK: hostId]\nrepositories.json"))

    JOB(("Backup Jobs\n[PK: id / FK: repositoryId]\njobs.json + job_states.json"))
    SESS(("Sessions & Tasks\n[PK: id / FK: jobId]\nsessions.json"))
    BKP(("Backups\n[PK: id / FK: jobId, repositoryId]\nbackups.json"))
    OBJ(("Protected Objects\n[PK: id / objectId]\nbackup_objects.json"))
    RP(("Restore Points\n[PK: id / FK: backupId, objectId]\nrestore_points.json"))

    SRV -->|vbrId| LIC
    SRV -->|vbrId| SEC
    SRV -.->|buildVersion| EOL
    SRV -->|vbrId| MSRV
    SRV -->|vbrId| JOB
    SRV -->|vbrId| REPO

    MSRV -->|hostId| PRX
    MSRV -->|hostId| REPO
    JOB -->|repositoryId| REPO
    JOB -->|jobId| SESS
    JOB -->|jobId| BKP
    BKP -->|repositoryId| REPO
    BKP -->|backupId| RP
    OBJ -->|objectId| RP
```

**Core Join Keys:**
* `server_info.vbrId` → Root Hub Key across all sheets.
* `repositories.id` ↔ `repository_states.id` ↔ `jobs.storage.backupRepositoryId` / `job_states.repositoryId` ↔ `backups.repositoryId`.
* `managed_servers.id` ↔ `proxies.server.hostId` & `repositories.hostId`.
* `jobs.id` ↔ `job_states.id` ↔ `sessions.jobId` ↔ `backups.jobId`.
* `backup_objects.id` (`objectId`) ↔ `restore_points.objectId` and `backups.id` ↔ `restore_points.backupId`.

---

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic; External Master DB rows tagged clearly.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Backup Server | Server Identity | Backup Server Name | `name` | `server_info.json` | Text | `[WHAT]` VBR hostname/FQDN `[WHY]` Primary backup control plane identifier `[RULE]` Direct string | — |
| Backup Server | Server Identity | VBR Unique ID | `vbrId` | `server_info.json` | UUID | `[WHAT]` Unique VBR installation GUID `[WHY]` Primary join key across all sheets `[RULE]` Direct string | — |
| Backup Server | Server Identity | VBR Build Version | `buildVersion` | `server_info.json` | Text | `[WHAT]` Installed VBR version & build `[WHY]` Lifecycle & CVE correlation `[RULE]` Direct string; flag `< 13.0` for Feb 2027 EOS | Vulnerabilities & EOL |
| Backup Server | Server Identity | Deployment Platform | `platform` | `server_info.json` | Text | `[WHAT]` Windows vs LinuxAppliance (VSA) `[WHY]` Distinguishes hardened VSA from legacy Windows VBR `[RULE]` Direct string (default `Windows` if absent in v12.3) | — |
| Backup Server | Server Identity | Config DB Vendor | `databaseVendor` | `server_info.json` | Text | `[WHAT]` PostgreSQL vs Microsoft SQL `[WHY]` Identifies DB licensing & upgrade constraints `[RULE]` Direct string | — |
| Backup Server | Summary Counts | Total Backup Jobs | `pagination.total` | `job_states.json` | Count | `[WHAT]` Total configured backup/copy/replication jobs `[WHY]` Estate workload sizing `[RULE]` Direct integer count | Backup Jobs |
| Backup Server | Summary Counts | Total Protected Objects | `pagination.total` | `backup_objects.json` | Count | `[WHAT]` Unique VMs, servers, and shares with backups `[WHY]` Protection coverage KPI `[RULE]` Direct integer count | Protected Objects & Restore Points |
| Backup Server | Summary Counts | Total Repositories | `pagination.total` | `repository_states.json` | Count | `[WHAT]` Total backup storage repositories `[WHY]` Storage footprint overview `[RULE]` Direct integer count | Repositories & SOBR |
| Backup Server | Capacity Summary | Total Repo Capacity (GB) | `data[].capacityGB` | `repository_states.json` | GB (Raw) | `[WHAT]` Sum of standalone + performance tier capacity `[WHY]` Aggregate storage sizing `[RULE]` Sum across distinct `id` where `capacityGB > 0`; NEVER add SOBR parent + extents | Repositories & SOBR |
| Backup Server | Capacity Summary | Total Repo Used (GB) | `data[].usedSpaceGB` | `repository_states.json` | GB (Raw) | `[WHAT]` Sum of consumed backup repository space `[WHY]` Capacity exhaustion check `[RULE]` Sum across distinct `id`; watch Object Storage (`capacityGB == 0`) | Repositories & SOBR |
| Backup Jobs | Job Identity | Job Name | `data[].name` | `job_states.json` | Text | `[WHAT]` Backup job display name `[WHY]` Operational tracking `[RULE]` Direct string | — |
| Backup Jobs | Job Identity | Job Type | `data[].type` | `job_states.json` | Text | `[WHAT]` Workload job category (`VSphereBackup`, `BackupCopy`, etc.) `[WHY]` Separates primary backups from copies/replicas `[RULE]` Direct string | — |
| Backup Jobs | Execution Status | Last Result | `data[].lastResult` | `job_states.json` | Status | `[WHAT]` Latest job outcome (`Success`/`Warning`/`Failed`) `[WHY]` Immediate backup health SLA `[RULE]` Direct enum | Sessions & Tasks |
| Backup Jobs | Execution Status | Last Run (UTC) | `data[].lastRun` | `job_states.json` | ISO-8601 UTC | `[WHAT]` Timestamp of last execution `[WHY]` Detects stale/disabled jobs `[RULE]` Direct ISO timestamp | — |
| Backup Jobs | Execution Status | Protected Objects Count | `data[].objectsCount` | `job_states.json` | Count | `[WHAT]` Objects processed by this job `[WHY]` Job density audit `[RULE]` Direct integer | Protected Objects & Restore Points |
| Backup Jobs | Configuration | Job Disabled | `data[].isDisabled` | `jobs.json` | Boolean | `[WHAT]` Whether job schedule is disabled `[WHY]` Catches unprotected workloads `[RULE]` Join on `jobs.id == job_states.id` | — |
| Backup Jobs | Configuration | Target Repository Name | `data[].repositoryName` | `job_states.json` | Text | `[WHAT]` Destination repository `[WHY]` Maps workload to storage tier `[RULE]` Direct string | Repositories & SOBR |
| Protected Objects & Restore Points | Object Identity | Object Name | `data[].name` | `backup_objects.json` | Text | `[WHAT]` Protected VM, server, or file share name `[WHY]` Cross-reference with vCenter/CMDB inventory `[RULE]` Direct string | — |
| Protected Objects & Restore Points | Object Identity | Platform | `data[].platformName` | `backup_objects.json` | Text | `[WHAT]` Source platform (`VMware`, `HyperV`, `Physical`, `EntraID`) `[WHY]` Workload breakdown `[RULE]` Direct string | — |
| Protected Objects & Restore Points | Recovery Posture | Restore Points Count | `data[].restorePointsCount` | `backup_objects.json` | Count | `[WHAT]` Total available restore points for object `[WHY]` Verifies retention depth `[RULE]` Direct integer | — |
| Protected Objects & Restore Points | Recovery Posture | Latest Restore Point (UTC) | `data[].creationTime` | `restore_points.json` | ISO-8601 UTC | `[WHAT]` Most recent recovery point timestamp `[WHY]` Calculates actual RPO `[RULE]` `MAX(creationTime)` grouped by `objectId` | — |
| Protected Objects & Restore Points | Cyber Resilience | Immutability Expiry (UTC) | `data[].immutabilityExpirationDate` | `restore_points.json` | ISO-8601 UTC | `[WHAT]` Ransomware lock expiration date `[WHY]` Proves air-gap/immutable protection `[RULE]` `MAX(immutabilityExpirationDate)` by `objectId`; null = NOT immutable | Security, Immutability & Malware |
| Protected Objects & Restore Points | Cyber Resilience | Malware Status | `data[].malwareStatus` | `restore_points.json` | Status | `[WHAT]` Clean / Suspicious / Infected scan state `[WHY]` Ransomware recovery safety `[RULE]` Latest restore point `malwareStatus` | Security, Immutability & Malware |
| Repositories & SOBR | Repository Identity | Repository Name | `data[].name` | `repository_states.json` | Text | `[WHAT]` Storage repository label `[WHY]` Identifies backup target `[RULE]` Direct string | — |
| Repositories & SOBR | Repository Identity | Repository Type | `data[].type` | `repository_states.json` | Text | `[WHAT]` `LinuxHardened`, `WinLocal`, `S3Compatible`, `AzureBlob`, `DataDomain`, `ExaGrid` `[WHY]` Architecture & immutability tiering `[RULE]` Direct string | — |
| Repositories & SOBR | Health & Capacity | Online Status | `data[].isOnline` | `repository_states.json` | Boolean | `[WHAT]` Repository reachability `[WHY]` Detects offline storage targets `[RULE]` Direct boolean | — |
| Repositories & SOBR | Health & Capacity | Total Capacity (GB) | `data[].capacityGB` | `repository_states.json` | GB (Raw) | `[WHAT]` Raw total repository size `[WHY]` Sizing & growth `[RULE]` Direct float (`0` on unbounded cloud object storage) | — |
| Repositories & SOBR | Health & Capacity | Used Space (GB) | `data[].usedSpaceGB` | `repository_states.json` | GB (Raw) | `[WHAT]` Space consumed by backups `[WHY]` Utilization tracking `[RULE]` Direct float | — |
| Repositories & SOBR | Health & Capacity | Free Space (GB) | `data[].freeGB` | `repository_states.json` | GB (Raw) | `[WHAT]` Remaining free capacity `[WHY]` Alerts on `< 15%` headroom `[RULE]` Direct float | — |
| Repositories & SOBR | Security | Immutability Enabled | `data[].repository.makeRecentBackupsImmutableDays` | `repositories.json` | Days (Int) | `[WHAT]` Configured immutability window `[WHY]` Cyber insurance & ransomware audit `[RULE]` Join `repositories.id == repository_states.id`; `> 0` = Immutable | — |
| Proxies & Managed Servers | Managed Host | Server Name | `data[].name` | `managed_servers.json` | Text | `[WHAT]` Managed vCenter/ESXi/Linux/Windows server `[WHY]` Infrastructure dependency map `[RULE]` Direct string | — |
| Proxies & Managed Servers | Managed Host | Server Type | `data[].type` | `managed_servers.json` | Text | `[WHAT]` `ViHost`, `WindowsHost`, `LinuxHost`, `HvServer` `[WHY]` Role classification `[RULE]` Direct string | — |
| Proxies & Managed Servers | Proxy Details | Proxy Name | `data[].name` | `proxies.json` | Text | `[WHAT]` Backup proxy data mover name `[WHY]` Bottleneck & throughput audit `[RULE]` Direct string | — |
| Proxies & Managed Servers | Proxy Details | Max Concurrent Tasks | `data[].server.maxTaskCount` | `proxies.json` | Count | `[WHAT]` Configured parallel task slots `[WHY]` CPU-core-to-task sizing validation `[RULE]` Direct integer | — |
| Proxies & Managed Servers | Proxy Details | Proxy Online | `data[].isOnline` | `proxy_states.json` | Boolean | `[WHAT]` Live proxy connectivity `[WHY]` Flags offline data movers `[RULE]` Join on `proxies.id == proxy_states.id` | — |
| Sessions & Tasks | Execution | Session ID | `data[].id` | `sessions.json` | UUID | `[WHAT]` Unique job run identifier `[WHY]` Audit trail `[RULE]` Direct string | — |
| Sessions & Tasks | Execution | Job Name | `data[].name` | `sessions.json` | Text | `[WHAT]` Name of executed job `[WHY]` Links run to policy `[RULE]` Direct string | Backup Jobs |
| Sessions & Tasks | Execution | Session Result | `data[].result.result` | `sessions.json` | Status | `[WHAT]` `Success` / `Warning` / `Failed` `[WHY]` 7-day SLA failure rate `[RULE]` Direct enum | — |
| Sessions & Tasks | Execution | Failure / Warning Message | `data[].result.message` | `sessions.json` | Text | `[WHAT]` Root-cause diagnostic text `[WHY]` Troubleshooting failed runs `[RULE]` Direct string | — |
| Sessions & Tasks | Timing | Start Time (UTC) | `data[].creationTime` | `sessions.json` | ISO-8601 UTC | `[WHAT]` Session start timestamp `[WHY]` Backup window analysis `[RULE]` Direct ISO timestamp | — |
| Sessions & Tasks | Timing | End Time (UTC) | `data[].endTime` | `sessions.json` | ISO-8601 UTC | `[WHAT]` Session finish timestamp `[WHY]` Duration = `endTime - creationTime` `[RULE]` Direct ISO timestamp | — |
| Security, Immutability & Malware | Compliance | Best Practice Check | `data[].bestPractice` | `security_best_practices.json` | Text | `[WHAT]` Veeam Security & Compliance Analyzer rule `[WHY]` Hardening posture `[RULE]` Direct string (N/A if HTTP 403) | — |
| Security, Immutability & Malware | Compliance | Check Status | `data[].status` | `security_best_practices.json` | Status | `[WHAT]` `OK` / `Violation` / `Suppressed` `[WHY]` Identifies critical security gaps `[RULE]` Direct enum | — |
| Security, Immutability & Malware | Malware | Malware Event State | `data[].state` | `malware_events.json` | Status | `[WHAT]` Detected ransomware/encryption anomaly `[WHY]` Incident readiness `[RULE]` Empty array = Healthy | — |
| Licensing & Config Backup | Licensing | License Edition | `edition` | `license.json` | Text | `[WHAT]` Community / Standard / Enterprise / Enterprise Plus / VUL `[WHY]` Feature & FinOps audit `[RULE]` Direct string (N/A if HTTP 403) | — |
| Licensing & Config Backup | Licensing | License Expiration | `expirationDate` | `license.json` | ISO-8601 UTC | `[WHAT]` Subscription/support expiration date `[WHY]` Renewal risk alert `[RULE]` Direct ISO timestamp | — |
| Licensing & Config Backup | Config DR | Config Backup Enabled | `isEnabled` | `config_backup.json` | Boolean | `[WHAT]` Whether VBR Configuration DB backup is active `[WHY]` Single biggest VBR DR risk if false `[RULE]` Direct boolean | — |
| Licensing & Config Backup | Config DR | Config Backup Encrypted | `encryption.isEnabled` | `config_backup.json` | Boolean | `[WHAT]` Encryption on VBR Config DB backup `[WHY]` Required to recover stored credentials `[RULE]` Direct boolean | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | VBR Release EOS Date | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Veeam End of Support date `[WHY]` Upgrade planning (v12 = Feb 2027) `[RULE]` Join on `server_info.buildVersion` major.minor | — |
| Vulnerabilities & EOL | Security *(External DB)* | Critical / High CVE Count | *External Master DB* | `External Master DB` | Count | `[WHAT]` Unpatched Veeam Security Bulletins `[WHY]` Patch urgency `[RULE]` Join on `server_info.buildVersion` + `patches[]` | — |

---

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: REST API (`Python 3` ONLY — Zero Third-Party Dependencies)
* **File 1 (`veeam_endpoints.txt`):** Dynamically synced to `General` / `Detailed` / `Custom` report sheets (`output_filename|endpoint_path|paginated_bool|optional_403_bool`):
```text
server_info.json|/api/v1/serverInfo|false|false
server_time.json|/api/v1/serverInfo/time|false|false
general_options.json|/api/v1/generalOptions|false|true
license.json|/api/v1/license|false|true
license_workloads.json|/api/v1/license/instances/workloads|true|true
config_backup.json|/api/v1/configBackup|false|true
managed_servers.json|/api/v1/backupInfrastructure/managedServers|true|false
proxies.json|/api/v1/backupInfrastructure/proxies|true|false
proxy_states.json|/api/v1/backupInfrastructure/proxies/states|true|false
repositories.json|/api/v1/backupInfrastructure/repositories|true|false
repository_states.json|/api/v1/backupInfrastructure/repositories/states|true|false
scale_out_repositories.json|/api/v1/backupInfrastructure/scaleOutRepositories|true|false
jobs.json|/api/v1/jobs|true|false
job_states.json|/api/v1/jobs/states|true|false
backups.json|/api/v1/backups|true|false
backup_objects.json|/api/v1/backupObjects|true|false
restore_points.json|/api/v1/restorePoints|true|false
sessions.json|/api/v1/sessions?createdAfterFilter={DAYS_AGO_ISO}|true|false
security_best_practices.json|/api/v1/securityAnalyzer/bestPractices|false|true
malware_events.json|/api/v1/malwareDetection/events|true|true
```
* **File 2 (`collect_veeam_api.py`):**
  * Uses only Python 3 stdlib (`urllib.request`, `urllib.parse`, `ssl`, `json`, `datetime`, `zipfile`, `getpass`).
  * CLI flags: `--host <IP/FQDN>`, `--port 9419`, `--api-version 1.3-rev2` *(auto-fallback probe to `1.2-rev1` if `400` version unsupported)*, `--days 7`, `--endpoints veeam_endpoints.txt`, `--test` *(dry-run: authenticates, queries `/api/v1/serverInfo`, logs out)*.
  * Reads credentials interactively or via env vars (`VBR_USER`, `VBR_PASS`) — never hardcodes secrets.
  * Automatically refreshes Bearer token via `refresh_token` if elapsed session > 600s.
  * Handles pagination (`skip` / `limit=200`) and merges `data[]` cleanly into one JSON file per endpoint.
  * Logs HTTP `403` on `optional_403_bool=true` endpoints cleanly into `collection_manifest.json` (saving the raw `403` payload) instead of aborting.
  * **Mandatory `finally:` block** sends `POST /api/oauth2/logout` to revoke the OAuth token.
  * Writes UTC `collection-date.json` and zips all raw files into `veeam_vbr_raw_<host>_<timestamp>.zip`.

### Method #2: PowerShell Fallback (`PowerShell` ONLY — Windows VBR Only)
* **File 1 (`veeam_ps_commands.txt`):** Maps `output_filename|powershell_cmdlet` dynamically to selected sheets.
* **File 2 (`collect_veeam_ps.ps1`):** Imports `Veeam.Backup.PowerShell`, connects via `Connect-VBRServer`, loops File 1 exporting UTF-8 JSON (`-Depth 4`), calls `Disconnect-VBRServer` in `finally {}`, and runs `Compress-Archive`.

---

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| :---: | :---: | :--- | :--- |
| **1** | **Type B** *(Auth/Header)* | **Missing `x-api-version` Header Breaks Every Call** | Unlike most REST APIs, Veeam rejects even `POST /api/oauth2/token` and `POST /api/oauth2/logout` if `x-api-version` (`1.3-rev2` on v13.2; `1.2-rev1` on v12.3) is omitted or mismatched. |
| **2** | **Type B** *(Permissions)* | **`Veeam Backup Viewer` Returns HTTP 403 on Admin/Security Endpoints** | `Veeam Backup Viewer` cleanly reads jobs, sessions, backups, restore points, and repositories, but `/license`, `/configBackup`, and `/securityAnalyzer/bestPractices` may return `403 Forbidden`. Treat expected `403` gracefully and document RBAC scope rather than misreporting "no license" or "no config backup". |
| **3** | **Type D** *(Storage Math)* | **SOBR vs. Extent Capacity Double-Counting & Object Storage `0 GB`** | Never sum a Scale-Out Backup Repository (SOBR) parent capacity with its child Performance Tier extents. Also note S3/Azure Capacity Tier repositories report `capacityGB: 0` with real `usedSpaceGB` — avoid divide-by-zero when computing `% Used`. |
| **4** | **Type A / B** *(Version Delta)* | **Deduplication Appliance Capacity Missing Prior to v13.1** | On VBR v12.3 and v13.0, ExaGrid/Data Domain repositories may not expose capacity inside `/repositories/states` (added in v13.1+). Cross-validate against the deduplication appliance directly (e.g., Data Domain DDOS blueprint) because VBR sees approximate logical capacity, not physical deduplicated disk space. |
| **5** | **Type A** *(Pagination / Scope)* | **Unfiltered `/sessions` & `/restorePoints` Timeouts + 15-Min Token Expiry** | Pulling unbounded `/sessions` on busy VBR servers can return tens of thousands of historical rows and expire the 15-minute OAuth access token mid-run. Always apply `createdAfterFilter` (7–30 days) on `/sessions` and auto-refresh via `refresh_token`. |
| **6** | **Type D** *(Lifecycle / Arch)* | **VBR v12 EOS (Feb 2027) & VSA Linux PowerShell Trap** | VBR v12 reaches End of Support in **February 2027**. On v13+ **Veeam Software Appliance (VSA)** deployments, Windows PowerShell does not exist on the appliance OS — always verify `server_info.platform` and route VSA directly to REST API (`:9419`). |