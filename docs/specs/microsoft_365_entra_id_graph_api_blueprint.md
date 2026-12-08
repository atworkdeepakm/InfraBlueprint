# Device Blueprint: Microsoft 365 & Microsoft Entra ID (Microsoft Graph API v1.0 / beta)

> **Schema Version:** `1.0` | **Blueprint ID:** `microsoft-365-entra-id` | **Domain:** `Identity & SaaS`
>
> **Verification Status:** `official-verified` *(Microsoft Learn — Microsoft Graph REST API v1.0 & beta Reference, Microsoft Entra ID Permissions Reference, Microsoft Graph Throttling & Paging Guidance — verified Dec 2026)*
>
> **Scope:** Single Microsoft 365 / Microsoft Entra ID Tenant *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 / Example.com Domains)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Identity & SaaS`

* **Step 2 — Brand:** `Microsoft`

* **Step 3 — Service / Tenant Tier:**

  1. **Microsoft 365 Enterprise (`E3` / `E5` + Entra ID `P1` / `P2`):** Full enterprise SaaS suite including Exchange Online, SharePoint Online, OneDrive, Teams, Intune, Conditional Access, and `signInActivity` audit telemetry.

  2. **Microsoft 365 Business (`Basic` / `Standard` / `Premium`):** SMB/Mid-Market SaaS suite *(Business Premium includes Entra ID P1 & Intune; Basic/Standard run Entra ID Free without `signInActivity` or Conditional Access)*.

  3. **Microsoft Entra ID Standalone (Cloud-Only or Hybrid with Entra Connect):** Identity-only tenant managing users, groups, SSO Enterprise Apps, and hybrid AD sync.

* **Step 4 — API / Cloud Environment Track (Canonical Base + Version Deltas):**

| API / Cloud Track | Status (Dec 2026) | Graph Base URL | Auth Endpoint | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Microsoft Graph `v1.0` (Commercial Cloud)** *(Canonical Base)* | **Current GA Standard** | `https://graph.microsoft.com/v1.0` | `https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token` | Production-stable GA schema; covers Organization, Users, Groups, SKUs/Licenses, Domains, Conditional Access, Apps, Intune Devices, and M365 Usage Reports. |
| **Microsoft Graph `/beta` (Selective Delta)** | **Preview / Extended** | `https://graph.microsoft.com/beta` | Same as `v1.0` | Required only for selective preview attributes (e.g., deeper MFA registration details or extended Intune hardware fields) — never use `/beta` for core endpoints already in `v1.0`. |
| **Microsoft 365 GCC High / DoD (US Gov)** | **Sovereign Cloud** | `https://graph.microsoft.us/v1.0` | `https://login.microsoftonline.us/{tenantId}/oauth2/v2.0/token` | Identical Graph schemas; swap base URL and OAuth authority to `.us` endpoints. |
| **Legacy AzureAD / MSOnline PowerShell Modules** | **Retired / Deprecated** | *N/A (Retired)* | *N/A* | **Red Lifecycle Alert:** `MSOnline` and `AzureAD` PowerShell modules are retired. Always use **Microsoft Graph REST API** or **`Microsoft.Graph` PowerShell SDK**. |

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 Microsoft Graph REST API (HTTPS TCP 443 — OAuth 2.0 Client Credentials)`** — *Preferred & universal headless method; zero SDK bloat, full control over `@odata.nextLink` pagination, `429 Retry-After` backoff, and CSV report redirects.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 Microsoft.Graph PowerShell SDK`** — *Fallback for Windows-centric teams already running `Connect-MgGraph`.* -> `mode: two-file-script`, `language: powershell` **ONLY**.

  3. **`#3 Microsoft 365 Admin Center & Entra Admin Center (Web UI)`** — *Manual visual verification & CSV report export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `microsoft`

* **`cpeProduct`:** `microsoft_365` *(SaaS — Evergreen; track SKU/Plan retirements & Graph API deprecations)*

* **`endoflifeSlug`:** `null` *(Track via Master DB: Microsoft 365 SKU GUID-to-Friendly-Name Mapping CSV & Entra Connect EOL)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Tenant:* `organization.id`, `subscribedSkus[].skuId`, `subscribedSkus[].skuPartNumber`, `users[].assignedLicenses[]`, `domains[]`, `managedDevices[].osVersion`.

  * *Joined from External Master DB:* Official Microsoft SKU GUID / `skuPartNumber` to Friendly Product Name & List Price (FinOps license optimization), Intune Endpoint OS EOL Dates.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Identity, Licensing & Graph API — What We Query):**

  * **Microsoft Entra ID (Tenant Root):** Authoritative cloud directory holding Verified Domains, Users, Security/M365 Groups, Directory Roles, App Registrations, Enterprise Applications (SSO), and Conditional Access Policies.

  * **Microsoft Graph API Gateway (`graph.microsoft.com`):** Single unified REST endpoint enforcing OAuth 2.0 Bearer JWT tokens, **Application Permissions** (daemon/headless read-only), and tenant-level throttling limits.

* **Data Plane (SaaS Workloads & Endpoints — Metadata Collected via Graph Reports/Intune):**

  * **Exchange Online, SharePoint Online, OneDrive for Business, Microsoft Teams:** Mailbox sizes, SharePoint site storage, OneDrive usage, and active user counts exposed via **M365 Usage Reports (`/v1.0/reports/get*`)**.

  * **Microsoft Intune (MDM/MAM):** Enrolled Windows, macOS, iOS, and Android devices, OS versions, compliance states, and encryption posture.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```text
[ TOP — COLLECTION & AUTHENTICATION PLANE ]
  Collector Jump Host (Python Graph REST / Microsoft.Graph PS SDK)
        │  1. POST /oauth2/v2.0/token (client_id + client_secret/cert -> Bearer JWT)
        │  2. GET https://graph.microsoft.com/v1.0/* (HTTPS TCP 443)
        ▼
  Microsoft Entra ID App Registration (Read-Only Application Permissions + Admin Consent)

[ MIDDLE — TENANT IDENTITY, LICENSING & SECURITY PLANE ]
  Microsoft Entra ID Tenant (contoso.onmicrosoft.com / contoso.com)
    ├── Organization, Verified Domains & Hybrid Sync Status (Entra Connect)
    ├── Users (Active / Guest / Stale signInActivity) & Groups (Security / M365 / Dynamic)
    ├── Subscribed SKUs (Purchased vs Consumed Licenses & Service Plans)
    └── Security Posture (Directory Roles, Conditional Access Policies, Enterprise Apps)

[ BOTTOM — M365 WORKLOADS & ENDPOINT DATA PLANE ]
  M365 Usage Reports (/v1.0/reports/get* -> CSV)     |     Microsoft Intune (/v1.0/deviceManagement/*)
    ├── Exchange Online Mailboxes (Storage & Activity)      ├── Managed Devices (Windows/macOS/iOS/Android)
    ├── SharePoint Sites & OneDrive Usage                   └── Compliance State & OS Version Inventory
    └── Microsoft Teams & Active User Counts
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: Microsoft Graph REST API (Preferred — OAuth 2.0 Client Credentials, HTTPS TCP 443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://graph.microsoft.com/v1.0` *(Auth: `https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token`)*

  * **Required Port:** `HTTPS TCP 443` *(Outbound only from Collector Jump Host — zero inbound ports!)*

  * **Least-Privilege Role:** **App Registration with Read-Only Application Permissions** *(Admin Consented once by Global Admin / Privileged Role Admin — zero `*.ReadWrite.*` permissions)*:
    * `Organization.Read.All`, `Domain.Read.All`, `User.Read.All`, `Group.Read.All`, `Directory.Read.All`, `AuditLog.Read.All` *(for `signInActivity`)*, `Reports.Read.All` *(for M365 Usage CSVs)*, `Policy.Read.All` *(for Conditional Access)*, `Application.Read.All`, `DeviceManagementManagedDevices.Read.All` *(for Intune)*

  * **Auth Mechanism:** OAuth 2.0 Client Credentials (`grant_type=client_credentials`, `scope=https://graph.microsoft.com/.default`) → stateless Bearer JWT (`~60 min` expiry; auto-refresh if elapsed > 45 min)

#### Client Onboarding Steps (Microsoft Entra Admin Center — ~4 Minutes)

1. Sign into **Microsoft Entra Admin Center** (`https://entra.microsoft.com`) as a `Global Administrator` or `Application Administrator` + `Privileged Role Administrator`.
2. Navigate to **Identity → Applications → App registrations → + New registration**:
   * Name: `InfraCollector-ReadOnly`
   * Supported account types: **Accounts in this organizational directory only (Single tenant)**. Click **Register**.
3. Copy the **Application (client) ID** and **Directory (tenant) ID** from the Overview page.
4. Go to **Certificates & secrets → + New client secret** (or upload a public `.cer` certificate), set an expiration (e.g., 90 days), and copy the secret **Value** immediately.
5. Go to **API permissions → + Add a permission → Microsoft Graph → Application permissions** (NOT Delegated!), and add the read-only permissions listed above.
6. Click **Grant admin consent for `<Tenant>`** and verify every permission shows a green **Granted** checkmark.
7. *(Optional — Unmask Usage Report Names)* In **M365 Admin Center → Settings → Org settings → Reports**, confirm whether the client wants **"Display concealed user, group, and site names in all reports"** unchecked so Exchange/OneDrive/SharePoint CSVs show real UPNs instead of MD5 hashes.

#### 1-Minute Verification Test (`curl`)

```bash
# 1. Request OAuth 2.0 Bearer Token (Client Credentials)
TOKEN=$(curl -s -X POST "https://login.microsoftonline.com/<TENANT_ID>/oauth2/v2.0/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=<CLIENT_ID>&client_secret=<CLIENT_SECRET>&scope=https%3A%2F%2Fgraph.microsoft.com%2F.default&grant_type=client_credentials" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 2. Verify Tenant Organization Info (expects HTTP 200 OK)
curl -s "https://graph.microsoft.com/v1.0/organization" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Accept: application/json"
```

### Method #2: `Microsoft.Graph` PowerShell SDK Fallback

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://graph.microsoft.com/v1.0`

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** Same Read-Only App Registration (or Delegated `Global Reader` for interactive runs)

  * **Auth Mechanism:** `Connect-MgGraph -TenantId <TID> -ClientId <CID> -CertificateThumbprint <THUMB>`

* **1-Minute Test:**
  `Get-MgOrganization | Select-Object DisplayName, Id, OnPremisesSyncEnabled`

### Method #3: M365 & Entra Admin Centers (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://admin.microsoft.com` & `https://entra.microsoft.com`

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `Global Reader` + `Reports Reader`

  * **Auth Mechanism:** Interactive Browser Login (with MFA)

* **Manual Runbook Checklist:** Export **Users → Active users (CSV)**, **Billing → Licenses**, **Reports → Usage (Exchange, OneDrive, SharePoint, Teams CSVs)**, and **Entra ID → Devices / Conditional Access**.

### Official Documentation Links

* **Microsoft Learn — Microsoft Graph REST API v1.0 Reference:** `https://learn.microsoft.com/en-us/graph/api/overview?view=graph-rest-1.0`

* **Microsoft Learn — Microsoft Graph Permissions Reference:** `https://learn.microsoft.com/en-us/graph/permissions-reference`

* **Microsoft Learn — Product Names & Service Plan Identifiers (SKU CSV):** `https://learn.microsoft.com/en-us/entra/identity/users/licensing-service-plan-reference`

* **Microsoft Learn — Microsoft Graph Throttling & Paging:** `https://learn.microsoft.com/en-us/graph/throttling`

## 4. Verified Endpoints, Pagination, Throttling & Unit Semantics

### Pagination, Throttling & Report Redirect Rules (Graph API)

* **Pagination (`@odata.nextLink`):** Collection endpoints return 100–999 items per page (`$top=999` supported on `/users` and `/groups`). Loop by following the exact opaque URL in **`@odata.nextLink`** until it is absent.
* **Throttling (`429 Too Many Requests` / `503`):** Respect the `Retry-After` response header (seconds) and sleep before retrying.
* **Usage Reports (`302 Found` → CSV):** Endpoints under `/v1.0/reports/get*` return **CSV** (not JSON) and often respond with an HTTP `302` redirect to an Azure Storage SAS URL. Follow redirects and drop the `Authorization` header on the redirected blob URL.

### Verified Microsoft Graph v1.0 `GET` Endpoints (17 Core Read-Only Endpoints)

| # | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `organization.json` | `GET /v1.0/organization` | Tenant Summary | Tenant `id`, `displayName`, `verifiedDomains[]`, `onPremisesSyncEnabled`, `onPremisesLastSyncDateTime`, `technicalNotificationMails` |
| 2 | `domains.json` | `GET /v1.0/domains` | Tenant Summary | Custom & `.onmicrosoft.com` domains (`id`, `isVerified`, `isDefault`, `authenticationType` [`Managed`/`Federated`]) |
| 3 | `subscribed_skus.json` | `GET /v1.0/subscribedSkus` | Licenses & FinOps | Purchased SKUs (`skuId`, `skuPartNumber`, `capabilityStatus`, `prepaidUnits.enabled`, `consumedUnits`, `servicePlans[]`) |
| 4 | `users.json` | `GET /v1.0/users?$top=999&$select=id,displayName,userPrincipalName,mail,accountEnabled,userType,department,jobTitle,createdDateTime,onPremisesSyncEnabled,assignedLicenses,signInActivity` | Users & Stale Accounts | Full user inventory + license assignments + last sign-in *(Note: if tenant lacks Entra ID P1/P2 or `AuditLog.Read.All`, retry without `signInActivity`!)* |
| 5 | `groups.json` | `GET /v1.0/groups?$top=999&$select=id,displayName,mail,groupTypes,securityEnabled,mailEnabled,membershipRule,onPremisesSyncEnabled,createdDateTime` | Groups & Directory Roles | Security, M365 (`Unified`), Distribution, and Dynamic groups |
| 6 | `directory_roles.json` | `GET /v1.0/directoryRoles?$expand=members($select=id,displayName,userPrincipalName)` | Groups & Directory Roles | Active privileged Entra ID roles (`Global Administrator`, `Exchange Administrator`, etc.) and their assigned members |
| 7 | `conditional_access_policies.json` | `GET /v1.0/identity/conditionalAccess/policies` | Security & Conditional Access | Policy `id`, `displayName`, `state` (`enabled`/`disabled`/`enabledForReportingButNotEnforced`), `conditions`, `grantControls` *(requires `Policy.Read.All`)* |
| 8 | `applications.json` | `GET /v1.0/applications?$top=999&$select=id,appId,displayName,createdDateTime,signInAudience,passwordCredentials,keyCredentials` | Enterprise Apps & Credentials | App Registrations + **expiring client secrets/certificates** (`passwordCredentials[].endDateTime`) |
| 9 | `service_principals.json` | `GET /v1.0/servicePrincipals?$top=999&$select=id,appId,displayName,servicePrincipalType,accountEnabled,appOwnerOrganizationId` | Enterprise Apps & Credentials | Enterprise Applications (SSO / SaaS integrations) |
| 10 | `managed_devices.json` | `GET /v1.0/deviceManagement/managedDevices?$top=500` | Intune Managed Devices, Vulnerabilities & EOL | Intune-enrolled devices (`id`, `deviceName`, `operatingSystem`, `osVersion`, `complianceState`, `isEncrypted`, `userPrincipalName`, `lastSyncDateTime`, `model`, `serialNumber`) *(empty if Intune unused)* |
| 11 | `secure_scores.json` | `GET /v1.0/security/secureScores?$top=1` | Security & Conditional Access | Microsoft Secure Score (`currentScore`, `maxScore`, `createdDateTime`) *(requires `SecurityEvents.Read.All` — optional)* |
| 12 | `report_active_users.csv` | `GET /v1.0/reports/getOffice365ActiveUserDetail(period='D30')` | M365 Workload Usage | Per-user 30-day activity across Exchange, OneDrive, SharePoint, Teams, Yammer (CSV) |
| 13 | `report_mailbox_usage.csv` | `GET /v1.0/reports/getMailboxUsageDetail(period='D30')` | M365 Workload Usage | Exchange Online mailbox `Storage Used (Byte)`, `Prohibit Send/Receive Quota (Byte)`, `Item Count`, `Last Activity Date` (CSV) |
| 14 | `report_onedrive_usage.csv` | `GET /v1.0/reports/getOneDriveUsageAccountDetail(period='D30')` | M365 Workload Usage | OneDrive `Storage Used (Byte)`, `Storage Allocated (Byte)`, `File Count`, `Last Activity Date` (CSV) |
| 15 | `report_sharepoint_usage.csv` | `GET /v1.0/reports/getSharePointSiteUsageDetail(period='D30')` | M365 Workload Usage | SharePoint site `Site URL`, `Storage Used (Byte)`, `Storage Allocated (Byte)`, `File Count`, `Last Activity Date` (CSV) |
| 16 | `report_teams_usage.csv` | `GET /v1.0/reports/getTeamsUserActivityUserDetail(period='D30')` | M365 Workload Usage | Teams chat, call, and meeting activity per user (CSV) |
| 17 | `mfa_registration.json` | `GET /v1.0/reports/authenticationMethods/userRegistrationDetails` | Security & Conditional Access | Per-user `isMfaRegistered`, `isMfaCapable`, `isPasswordlessCapable`, `methodsRegistered[]` *(requires `UserAuthenticationMethod.Read.All`)* |

### Unit Semantics Reference

* **Usage Report Storage (`report_mailbox_usage.csv`, `report_onedrive_usage.csv`, `report_sharepoint_usage.csv`):** All `Storage Used (Byte)` and `Storage Allocated (Byte)` columns are in **raw Bytes** (64-bit integers). Divide by $1024^3$ for **GiB**.
* **Timestamps:** ISO-8601 UTC strings (`2026-12-05T14:22:10Z`) in JSON; `YYYY-MM-DD` date strings in CSV Usage Reports.

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Microsoft Graph API v1.0 schemas using `contoso.com` / `contoso.onmicrosoft.com`.

### `subscribed_skus.json` (`GET /v1.0/subscribedSkus`)

```json
{
  "@odata.context": "https://graph.microsoft.com/v1.0/$metadata#subscribedSkus",
  "value": [
    {
      "id": "11111111-2222-3333-4444-555555555555_06ebc4ee-1bb5-47dd-8120-11324bc54e06",
      "skuId": "06ebc4ee-1bb5-47dd-8120-11324bc54e06",
      "skuPartNumber": "SPE_E5",
      "capabilityStatus": "Enabled",
      "consumedUnits": 215,
      "prepaidUnits": { "enabled": 250, "suspended": 0, "warning": 0 }
    },
    {
      "id": "11111111-2222-3333-4444-555555555555_05e9a617-0261-4cee-bb44-138d3ef5d965",
      "skuId": "05e9a617-0261-4cee-bb44-138d3ef5d965",
      "skuPartNumber": "SPE_E3",
      "capabilityStatus": "Enabled",
      "consumedUnits": 480,
      "prepaidUnits": { "enabled": 500, "suspended": 0, "warning": 0 }
    }
  ]
}
```

### `users.json` (`GET /v1.0/users?$select=...`)

```json
{
  "@odata.context": "https://graph.microsoft.com/v1.0/$metadata#users",
  "@odata.nextLink": "https://graph.microsoft.com/v1.0/users?$skiptoken=synthetic_page_2",
  "value": [
    {
      "id": "u0000001-0000-4000-8000-000000000001",
      "displayName": "Alex Morgan",
      "userPrincipalName": "alex.morgan@contoso.com",
      "accountEnabled": true,
      "userType": "Member",
      "department": "Engineering",
      "onPremisesSyncEnabled": true,
      "assignedLicenses": [
        { "skuId": "06ebc4ee-1bb5-47dd-8120-11324bc54e06", "disabledPlans": [] }
      ],
      "signInActivity": {
        "lastSignInDateTime": "2026-12-05T09:14:22Z",
        "lastNonInteractiveSignInDateTime": "2026-12-05T11:45:00Z"
      }
    }
  ]
}
```

### Edge Case #1 — `error_429_throttled.json` (HTTP `429 Too Many Requests` — Must Honor `Retry-After` Header)

```json
{
  "error": {
    "code": "TooManyRequests",
    "message": "Too many requests. Please retry after the duration specified in the Retry-After header."
  }
}
```

### Edge Case #2 — `error_403_missing_consent.json` (HTTP `403 Forbidden` When Admin Consent Missing or P1/P2 Absent for `signInActivity`)

```json
{
  "error": {
    "code": "Authorization_RequestDenied",
    "message": "Insufficient privileges to complete the operation (or tenant lacks Entra ID P1/P2 for signInActivity)."
  }
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    ORG(("Tenant Summary\n[PK: organization.id]\norganization.json + domains.json"))
    SKU(("Licenses & FinOps\n[PK: skuId]\nsubscribed_skus.json"))
    USR(("Users & Stale Accounts\n[PK: id / userPrincipalName]\nusers.json"))
    GRP(("Groups & Directory Roles\n[PK: id]\ngroups.json + directory_roles.json"))
    SEC(("Security & Conditional Access\n[PK: id]\nconditional_access_policies.json + mfa_registration.json"))
    APP(("Enterprise Apps & Secrets\n[PK: appId]\napplications.json + service_principals.json"))
    DEV(("Intune Managed Devices\n[PK: id / serialNumber]\nmanaged_devices.json"))
    USG(("M365 Workload Usage\n[FK: User Principal Name]\nreport_*_usage.csv"))
    EOL(("SKU Map & Device OS EOL\n[Master DB: skuId + osVersion]"))

    ORG -->|tenantId| SKU
    ORG -->|tenantId| USR
    ORG -->|tenantId| GRP
    ORG -->|tenantId| SEC
    ORG -->|tenantId| APP
    ORG -->|tenantId| DEV

    USR -->|assignedLicenses.skuId| SKU
    USR -->|userPrincipalName| USG
    USR -->|userPrincipalName| DEV
    USR -->|id| SEC
    GRP -->|members.id| USR
    SKU -.->|skuId| EOL
    DEV -.->|osVersion| EOL
```

**Core Join Keys:**

* `organization.id` (Tenant ID) → Root Hub Key across all sheets.
* `users.id` ↔ `directory_roles.members[].id` ↔ `mfa_registration.id`.
* `users.userPrincipalName` ↔ `managed_devices.userPrincipalName` ↔ `report_*_usage.csv` (`User Principal Name`, when unmasked).
* `subscribed_skus.skuId` ↔ `users.assignedLicenses[].skuId`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw Bytes preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Tenant Summary | Identity | Tenant Name | `value[].displayName` | `organization.json` | Text | `[WHAT]` Organization display name `[WHY]` Primary M365 tenant identifier `[RULE]` Direct string | — |
| Tenant Summary | Identity | Tenant ID | `value[].id` | `organization.json` | UUID | `[WHAT]` Unique Entra ID Tenant GUID `[WHY]` Primary join key across all sheets `[RULE]` Direct string | — |
| Tenant Summary | Hybrid Identity | On-Premises Sync Enabled | `value[].onPremisesSyncEnabled` | `organization.json` | Boolean | `[WHAT]` Whether Entra Connect syncs from on-prem AD `[WHY]` Identifies Hybrid vs Cloud-Only identity architecture `[RULE]` Direct boolean | — |
| Licenses & FinOps | SKU Identity | SKU Part Number | `value[].skuPartNumber` | `subscribed_skus.json` | Text | `[WHAT]` Microsoft internal SKU code (`SPE_E5`, `SPE_E3`) `[WHY]` Joins to Master DB for friendly name & list price `[RULE]` Direct string | SKU Map & Device OS EOL |
| Licenses & FinOps | Entitlement | Purchased Units | `value[].prepaidUnits.enabled` | `subscribed_skus.json` | Count | `[WHAT]` Total paid active license seats `[WHY]` Core FinOps spend baseline `[RULE]` Direct integer | — |
| Licenses & FinOps | Entitlement | Consumed Units | `value[].consumedUnits` | `subscribed_skus.json` | Count | `[WHAT]` Currently assigned license seats `[WHY]` `prepaidUnits.enabled - consumedUnits` = Unused shelfware `[RULE]` Direct integer | Users & Stale Accounts |
| Users & Stale Accounts | Identity | User Principal Name | `value[].userPrincipalName` | `users.json` | Text | `[WHAT]` Primary cloud login UPN `[WHY]` Cross-sheet join key to Usage Reports & Intune `[RULE]` Direct string | M365 Workload Usage |
| Users & Stale Accounts | Hygiene | Account Enabled | `value[].accountEnabled` | `users.json` | Boolean | `[WHAT]` Whether user can sign in `[WHY]` Flags **Disabled Users Still Holding Paid Licenses** (instant FinOps savings!) `[RULE]` Direct boolean | Licenses & FinOps |
| Users & Stale Accounts | Hygiene | User Type | `value[].userType` | `users.json` | Status | `[WHAT]` `Member` vs `Guest` (B2B external) `[WHY]` Separates employees from external guests `[RULE]` Direct enum | — |
| Users & Stale Accounts | Activity | Last Interactive Sign-In (UTC) | `value[].signInActivity.lastSignInDateTime` | `users.json` | ISO-8601 UTC | `[WHAT]` Most recent interactive login timestamp `[WHY]` Identifies inactive licensed users (`> 90` days) `[RULE]` Direct ISO timestamp (requires Entra P1/P2 + `AuditLog.Read.All`) | — |
| Groups & Directory Roles | Privileged Access | Directory Role Name | `value[].displayName` | `directory_roles.json` | Text | `[WHAT]` Privileged Entra role (`Global Administrator`) `[WHY]` Zero-Trust & cyber insurance audit (target `< 5` Global Admins) `[RULE]` Direct string | — |
| Security & Conditional Access | MFA | MFA Registered | `value[].isMfaRegistered` | `mfa_registration.json` | Boolean | `[WHAT]` Whether user has registered an MFA method `[WHY]` Measures MFA adoption % across tenant `[RULE]` Direct boolean | — |
| Security & Conditional Access | Policy | CA Policy State | `value[].state` | `conditional_access_policies.json` | Status | `[WHAT]` `enabled` / `disabled` / `enabledForReportingButNotEnforced` `[WHY]` Confirms active Zero-Trust enforcement `[RULE]` Direct enum | — |
| Enterprise Apps & Credentials | Credential Hygiene | Secret Expiry Date (UTC) | `value[].passwordCredentials[].endDateTime` | `applications.json` | ISO-8601 UTC | `[WHAT]` App Registration client secret expiration `[WHY]` Prevents surprise SSO/API outages from expired secrets `[RULE]` Direct ISO timestamp | — |
| M365 Workload Usage | Exchange | Mailbox Storage Used (Bytes) | `Storage Used (Byte)` | `report_mailbox_usage.csv` | Bytes (Raw) | `[WHAT]` Exchange Online mailbox size `[WHY]` Tenant-to-tenant migration & archive sizing `[RULE]` Raw integer bytes (`÷ 1024^3 = GiB`) | — |
| M365 Workload Usage | OneDrive | OneDrive Storage Used (Bytes) | `Storage Used (Byte)` | `report_onedrive_usage.csv` | Bytes (Raw) | `[WHAT]` User OneDrive storage consumed `[WHY]` Cloud storage growth & migration sizing `[RULE]` Raw integer bytes | — |
| M365 Workload Usage | SharePoint | SharePoint Site Used (Bytes) | `Storage Used (Byte)` | `report_sharepoint_usage.csv` | Bytes (Raw) | `[WHAT]` SharePoint site storage consumed `[WHY]` Detects tenant SharePoint overage charges `[RULE]` Raw integer bytes | — |
| Intune Managed Devices | Endpoint | Operating System | `value[].operatingSystem` | `managed_devices.json` | Text | `[WHAT]` `Windows` / `macOS` / `iOS` / `Android` `[WHY]` Endpoint fleet breakdown `[RULE]` Direct string | — |
| Intune Managed Devices | Compliance | Compliance State | `value[].complianceState` | `managed_devices.json` | Status | `[WHAT]` `compliant` / `noncompliant` / `unknown` `[WHY]` Endpoint security compliance KPI `[RULE]` Direct enum | — |
| SKU Map & Device OS EOL | FinOps *(External DB)* | Friendly License Name | *External Master DB* | `External Master DB` | Text | `[WHAT]` Human-readable M365 plan name (`Microsoft 365 E5`) `[WHY]` Translates `SPE_E5` / GUID for executive reports `[RULE]` Join on `subscribed_skus.skuId` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: Microsoft Graph REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`m365_graph_endpoints.txt`):** Dynamically synced to selected report sheets (`format|output_filename|graph_path|optional_bool`):

```text
json|organization.json|/v1.0/organization|false
json|domains.json|/v1.0/domains|false
json|subscribed_skus.json|/v1.0/subscribedSkus|false
json|users.json|/v1.0/users?$top=999&$select=id,displayName,userPrincipalName,mail,accountEnabled,userType,department,jobTitle,createdDateTime,onPremisesSyncEnabled,assignedLicenses,signInActivity|false
json|groups.json|/v1.0/groups?$top=999&$select=id,displayName,mail,groupTypes,securityEnabled,mailEnabled,membershipRule,onPremisesSyncEnabled,createdDateTime|false
json|directory_roles.json|/v1.0/directoryRoles?$expand=members($select=id,displayName,userPrincipalName)|false
json|conditional_access_policies.json|/v1.0/identity/conditionalAccess/policies|true
json|applications.json|/v1.0/applications?$top=999&$select=id,appId,displayName,createdDateTime,signInAudience,passwordCredentials,keyCredentials|true
json|service_principals.json|/v1.0/servicePrincipals?$top=999&$select=id,appId,displayName,servicePrincipalType,accountEnabled,appOwnerOrganizationId|true
json|managed_devices.json|/v1.0/deviceManagement/managedDevices?$top=500|true
json|mfa_registration.json|/v1.0/reports/authenticationMethods/userRegistrationDetails|true
csv|report_active_users.csv|/v1.0/reports/getOffice365ActiveUserDetail(period='D30')|true
csv|report_mailbox_usage.csv|/v1.0/reports/getMailboxUsageDetail(period='D30')|true
csv|report_onedrive_usage.csv|/v1.0/reports/getOneDriveUsageAccountDetail(period='D30')|true
csv|report_sharepoint_usage.csv|/v1.0/reports/getSharePointSiteUsageDetail(period='D30')|true
csv|report_teams_usage.csv|/v1.0/reports/getTeamsUserActivityUserDetail(period='D30')|true
```

* **File 2 (`collect_m365_graph.py`):**
  * Python 3 stdlib only (`urllib.request`, `urllib.parse`, `ssl`, `json`, `time`, `zipfile`, `getpass`).
  * CLI flags: `--tenant-id <TID>`, `--client-id <CID>`, `--cloud commercial|usgov`, `--endpoints m365_graph_endpoints.txt`, `--test` *(authenticates & queries `/v1.0/organization` only)*.
  * Reads `M365_CLIENT_SECRET` from env var or prompt — never hardcodes secrets.
  * Auto-refreshes Bearer token if elapsed time > 2700s (45 min).
  * Follows `@odata.nextLink` across all paginated JSON endpoints, respects `429 Retry-After` backoff, retries `/users` without `signInActivity` if HTTP `403` occurs on Entra ID Free tenants, and handles `302` redirects cleanly for CSV Usage Reports.
  * Writes UTC `collection-date.json` and zips all outputs into `microsoft_365_raw_<tenant>_<timestamp>.zip`.

### Method #2: `Microsoft.Graph` PowerShell SDK (`PowerShell` ONLY)

* **File 1 (`m365_ps_commands.txt`):** `output_filename|mg_cmdlet`.
* **File 2 (`collect_m365_ps.ps1`):** Connects via `Connect-MgGraph`, loops File 1 with `-All` pagination, exports UTF-8 JSON/CSV, calls `Disconnect-MgGraph` in `finally {}`, and zips the bundle.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| :--- | :--- | :--- | :--- |
| **1** | **Type A** *(Pagination)* | **Silent 100-Record Truncation Without `@odata.nextLink`** | `/v1.0/users`, `/v1.0/groups`, and `/v1.0/deviceManagement/managedDevices` paginate by default. Always follow `@odata.nextLink` until null. |
| **2** | **Type B** *(License / RBAC)* | **`signInActivity` Fails With HTTP 403 on Entra ID Free Tenants** | Querying `$select=...,signInActivity` requires both `AuditLog.Read.All` AND an **Entra ID P1 or P2** license. Always catch `403` on `/users` and retry automatically without `signInActivity`. |
| **3** | **Type A** *(Privacy Setting)* | **Anonymized MD5 Hashes in M365 Usage Reports (`report_*_usage.csv`)** | By default, Microsoft conceals user/site names in Graph Usage Reports (replacing `alex.morgan@contoso.com` with `A1B2C3...`). Confirm with the client whether to disable concealment in M365 Admin Center before joining CSVs to `users.json`. |
| **4** | **Type B** *(Format / Redirect)* | **Usage Reports Return CSV via HTTP `302` Redirect (Not JSON)** | `/v1.0/reports/get*` endpoints return CSV files via a `302` redirect to Azure Blob Storage. Do not parse them as JSON, and strip the `Authorization: Bearer` header when following the redirected SAS URL. |
| **5** | **Type B** *(Throttling)* | **HTTP `429 Too Many Requests` Without `Retry-After` Backoff** | Large tenants (10,000+ users/devices) trigger Graph throttling. Always parse the `Retry-After` header and sleep before retrying. |
| **6** | **Type D** *(FinOps Math)* | **Disabled Users Holding Paid Licenses & Overlapping Group-Based Licensing** | Cross-joining `users.json` (`accountEnabled == false` AND `assignedLicenses.length > 0`) against `subscribed_skus.json` immediately surfaces wasted license spend — never assume `consumedUnits` equals active employees. |