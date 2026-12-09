# Device Blueprint: Microsoft 365 Tenant — Full Read-Only Catalog (Entra ID, Licensing, Exchange, SharePoint, OneDrive, Teams, Intune & Defender)

> **Schema Version:** `2.0` *(Full Read-Only Catalog + 3-Tier Permission Engine + Baseline vs. Extended Fields + Purpose Insights + Manifest Contract)* | **Blueprint ID:** `microsoft-365-tenant` | **Domain:** `Identity & SaaS`
>
> **Verification Status:** `official-verified` *(Microsoft Graph REST API `v1.0` & `/beta` Reference, ExchangeOnlineManagement `3.11.1` GA [Nov 2026], Microsoft Entra ID RBAC & App Registration Docs, Microsoft Intune Graph API Reference — verified Dec 2026)*
>
> **Scope:** Single Microsoft 365 Cloud Tenant (Commercial, GCC, GCC High, or DoD) — Full Read-Only Identity, Licensing/FinOps, Productivity/Migration, Endpoint Management (Intune), and Security/Compliance Surface *(Zero ETL/SQL; 100% Generic Synthetic Data using `corp.local` / `contoso.com` and RFC 5737 IPs `192.0.2.x`)*

---

## 1. Tool Selection Metadata (5-Step Flow, Editions & Version Lifecycle)

### 5-Step Wizard Mapping
* **Step 1 — Device Type:** `Identity & SaaS`
* **Step 2 — Brand:** `Microsoft`
* **Step 3 — Device Model / Tenant License Tiers:**
  1. **Microsoft 365 Enterprise (`E5` / `E3` + Entra ID P1/P2 + Intune):** Full enterprise feature set; unlocks Conditional Access, Sign-in Activity, Risky Users/Sign-ins, Defender Secure Score, and Intune MDM.
  2. **Microsoft 365 Business (`Business Premium` / `Business Standard` / `Business Basic`):** SMB tier (≤300 users); Business Premium includes Entra ID P1 & Intune, while Business Basic/Standard lack P1/P2 (sign-in/risky-user endpoints return HTTP `403 NonPremiumTenant`).
  3. **Microsoft 365 Sovereign / Government (`GCC` / `GCC High` / `DoD`):** Requires swapping Graph & Auth base URLs (e.g., `graph.microsoft.us` + `login.microsoftonline.us` for GCC High / DoD).
* **Step 4 — API / Module Version Tracks (Canonical Base + Version Deltas):**

| Version / Cloud Track | Status (Dec 2026) | Base Endpoint / Module | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- |
| **Microsoft Graph `v1.0` + `/beta` (Commercial)** *(Canonical Base)* | **Current Flagship** | `https://graph.microsoft.com/v1.0` & `/beta` | Full 32-endpoint read-only REST catalog. `/beta` is used selectively for Intune hardware/compliance details and Auth Method registration reports not yet promoted to `v1.0`. |
| **Exchange Online PowerShell v3 (`3.11.1` GA)** | **Current Companion** | `ExchangeOnlineManagement 3.11.1` (Nov 2026) | Required for Shared Mailbox ACLs (`FullAccess`/`SendAs`), `ForwardingSmtpAddress`, Inbox Rules, and Transport Rules. Requires PowerShell 7.6+ (on PS7) or Windows PowerShell 5.1; uses App-Only Certificate Auth (`Exchange.ManageAsApp`). |
| **Sovereign Clouds (`GCC High` / `DoD`)** | **Active Gov** | `https://graph.microsoft.us/v1.0` | Requires `-ExchangeEnvironmentName O365USGovGCCHigh` / `O365USGovDoD` in EXO PowerShell and `login.microsoftonline.us` for OAuth 2.0 token acquisition. |

* **Documentation Readiness:** `open-docs`
  * [Microsoft Graph REST API v1.0 Reference](https://learn.microsoft.com/en-us/graph/api/overview?view=graph-rest-1.0)
  * [Microsoft Graph Permissions Reference](https://learn.microsoft.com/en-us/graph/permissions-reference)
  * [Microsoft Intune ManagedDevice API](https://learn.microsoft.com/en-us/graph/api/resources/intune-devices-manageddevice?view=graph-rest-1.0)
  * [Exchange Online PowerShell v3 App-Only Auth](https://learn.microsoft.com/en-us/powershell/exchange/app-only-auth-powershell-v2)
  * [Microsoft Graph Explorer (Free Sample Tenant)](https://developer.microsoft.com/en-us/graph/graph-explorer)

### External Lifecycle Lookup Keys (`lifecycleKeys`)
* **`cpeVendor`:** `microsoft`
* **`cpeProduct`:** `microsoft_365`
* **`endoflifeSlug`:** `null` *(SaaS evergreen platform; track OS/App EOSL for Intune-managed endpoints via External Master DB joined on `operatingSystem` + `osVersion`)*

---

## 2. Ranked Collection Methods & Companion Method Hints

1. **`#1 Microsoft Graph REST API (HTTPS TCP 443 — OAuth 2.0 Client Credentials)`** — *Preferred & cross-platform; zero-dependency Python (`urllib`) avoids Graph PowerShell SDK v3.0 / Windows PowerShell 5.1 retirement and MSAL assembly conflicts.* -> `mode: two-file-script`, `language: python` **ONLY**.
   * **Target:** `https://graph.microsoft.com/v1.0` (and `/beta` where flagged) | **Port:** `TCP 443`
   * **Auth:** `POST https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token` (`grant_type=client_credentials`, `scope=https://graph.microsoft.com/.default`). Stateless bearer token (expires ~3600s; auto-refresh if elapsed > 3000s; no logout endpoint required).
   * **Pagination & Throttling:** Follow `@odata.nextLink` until exhausted; honor `HTTP 429` / `503` `Retry-After` header with exponential backoff.
   * **1-Minute Verification Test:**
     ```bash
     curl -s -X POST "https://login.microsoftonline.com/<TENANT_ID>/oauth2/v2.0/token" \
       -d "client_id=<CLIENT_ID>&client_secret=<SECRET>&scope=https://graph.microsoft.com/.default&grant_type=client_credentials" | grep access_token
     ```
2. **`#2 Exchange Online PowerShell v3 (`ExchangeOnlineManagement 3.11.1` — HTTPS TCP 443)`** — *Required companion for deep Exchange security & migration attributes unavailable in Graph REST.* -> `mode: two-file-script`, `language: powershell` **ONLY**.
   * **Auth:** App-Only Certificate-Based Authentication (`Connect-ExchangeOnline -AppId <AppId> -CertificateThumbprint <Thumb> -Organization <tenant.onmicrosoft.com>`) with `Exchange.ManageAsApp` + `Global Reader` (or `View-Only Organization Management`). Always call `Disconnect-ExchangeOnline -Confirm:$false` in `finally:`.
3. **`#3 M365 / Entra / Intune Admin Centers (Web UI — HTTPS TCP 443)`** — *Manual visual verification & CSV export fallback.* -> `mode: manual-runbook` *(zero scripts)*.

### Companion Method Hints (`companionMethodHints`)
* **When `security_audit` or `migration_sizing` is selected under Graph REST API:** *"Microsoft Graph REST cannot read Shared Mailbox ACLs (`FullAccess`/`SendAs`), `ForwardingSmtpAddress`, or Exchange Transport Rules. Switch to **Exchange Online PowerShell v3** to collect these security and migration attributes."* -> `targetMethodId: 'exo-powershell-v3'`

---

## 3. 3-Tier Permission Catalog (`permissionCatalog`)

| Tier | Role / Scope (`roleOrScope`) | Summary | Dynamic Client Setup Steps (`setupSteps` — Shown on `Requirements` Only When Active) |
| :--- | :--- | :--- | :--- |
| **Tier 1 (`least_readonly`)** | `Organization.Read.All`, `User.Read.All`, `Group.Read.All`, `Directory.Read.All`, `Reports.Read.All` | Core read-only Microsoft Graph Application permissions covering Tenant, Domains, Users, Groups, Licenses/SKUs, Directory Roles, App Registrations, and M365 Usage Reports. | 1. Entra Admin Center (`entra.microsoft.com`) -> `App registrations -> New registration` (`InfraBlueprint-Collector-RO`).<br>2. `Certificates & secrets -> New client secret` (record Value, Client ID, Tenant ID).<br>3. `API permissions -> Add a permission -> Microsoft Graph -> Application permissions` -> add Tier 1 scopes -> click **Grant admin consent**. |
| **Tier 2 (`multi_readonly`)** | `DeviceManagementManagedDevices.Read.All`, `DeviceManagementConfiguration.Read.All`, `DeviceManagementApps.Read.All`, `Team.ReadBasic.All`, `TeamMember.Read.All`, `Policy.Read.All`, `UserAuthenticationMethod.Read.All`, `AuditLog.Read.All`, `SecurityEvents.Read.All` | Additional strictly read-only Graph Application scopes unlocked modularly when Intune, Teams, Conditional Access, MFA, Sign-in Activity, or Defender Security endpoints are checked. | In the same App Registration -> `API permissions -> Add a permission -> Microsoft Graph -> Application permissions` -> add ONLY the Tier 2 scopes listed in the top Permission Bar -> click **Grant admin consent**. |
| **Tier 3 (`elevated_optional`)** | `Exchange.ManageAsApp` + `Global Reader` *(EXO Cert Auth)* / `IdentityRiskyUser.Read.All` *(P2)* | Companion Exchange Online App-Only Certificate auth (for Shared Mailbox ACLs, Forwarding & Transport Rules) or Entra ID P2 Identity Protection endpoints (returns `403` on non-P2 tenants). | 1. Upload self-signed `.cer` public key to the Entra App Registration.<br>2. Add Office 365 Exchange Online API permission **`Exchange.ManageAsApp`** -> Grant admin consent.<br>3. Assign the Enterprise App to Entra ID **`Global Reader`** (or Exchange `View-Only Organization Management`). |

---

## 4. Purpose Insights (`purposeInsights`)

| Purpose | Headline | Actionable Client Outcomes (`clientOutcomes`) |
| :--- | :--- | :--- |
| **`infra_inventory`** | Tenant, Identity & Endpoint CMDB | • Complete inventory of verified domains, Entra users/groups, Teams, SharePoint sites, and Intune-managed devices.<br>• Identifies hybrid AD-synced vs. cloud-only identities and Co-Managed (SCCM + Intune) endpoints. |
| **`migration_sizing`** | Tenant-to-Tenant & Workload Sizing | • Measures exact Exchange mailbox sizes, SharePoint site storage, OneDrive consumption, and Teams counts.<br>• Maps Shared Mailboxes, Distribution Lists, and External Forwarding rules before cutover. |
| **`capacity_finops`** | License & Shelfware Reclamation | • Detects paid M365 E3/E5/Copilot licenses still assigned to **disabled** or inactive (>90d) accounts.<br>• Calculates unassigned SKU shelfware (`prepaidUnits.enabled - consumedUnits`) and overlapping add-on SKUs. |
| **`security_audit`** | Zero-Trust, MFA & Exfiltration Posture | • Flags Global Admin sprawl, users without MFA, expiring App Registration client secrets, and Defender Secure Score gaps.<br>• Surfaces hidden external email forwarding (`ForwardingSmtpAddress`) and non-compliant/unencrypted Intune endpoints. |
| **`health_sla`** | Device Sync & Service Hygiene | • Identifies stale Intune devices (>60 days since `lastSyncDateTime`), non-compliant endpoints, and disabled/suspended SKU states.<br>• Tracks active Defender security alerts and Conditional Access policy coverage. |

---

## 5. Full Categorized Endpoint & Command Matrix (`API & Scope`)

### Method #1: Microsoft Graph REST API (`v1.0` & `/beta` — 28 Read-Only `GET` Endpoints)

| ID | Method | Endpoint (`GET https://graph.microsoft.com/...`) | Output File | Category | Purposes | Permission Tier | Required Permissions | Is Extended | Schema Status | Allow Empty | Unlocks Sheets | Permission Note / Caveat |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :---: | :--- | :--- |
| `m365_org` | `GET` | `/v1.0/organization` | `organization.json` | `core_identity` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `Organization.Read.All` | `false` | `verified_payload` | `false` | `Tenant & Domains` | Core tenant anchor (Tenant ID, Verified Domains, Sync status). |
| `m365_domains` | `GET` | `/v1.0/domains` | `domains.json` | `core_identity` | `least_core`, `infra_inventory`, `migration_sizing`, `security_audit`, `all_readonly` | `least_readonly` | `Directory.Read.All` | `false` | `verified_payload` | `false` | `Tenant & Domains` | Lists federated vs. managed domains and default domain. |
| `m365_skus` | `GET` | `/v1.0/subscribedSkus` | `subscribed_skus.json` | `capacity_storage` | `least_core`, `infra_inventory`, `capacity_finops`, `all_readonly` | `least_readonly` | `Organization.Read.All` | `false` | `verified_payload` | `false` | `License Summary (FinOps)` | Primary FinOps license pool (`prepaidUnits` vs `consumedUnits`). |
| `m365_users` | `GET` | `/v1.0/users?$select=id,displayName,userPrincipalName,userType,accountEnabled,createdDateTime,department,jobTitle,onPremisesSyncEnabled,assignedLicenses,assignedPlans&$top=999` | `users.json` | `core_identity` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `security_audit`, `all_readonly` | `least_readonly` | `User.Read.All` | `false` | `verified_payload` | `false` | `Users & Licenses` | Paginate via `@odata.nextLink`. Join `assignedLicenses[].skuId` to `subscribed_skus.json`. |
| `m365_groups` | `GET` | `/v1.0/groups?$select=id,displayName,mail,groupTypes,securityEnabled,mailEnabled,visibility,onPremisesSyncEnabled,createdDateTime&$top=999` | `groups.json` | `core_identity` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `Group.Read.All` | `false` | `verified_payload` | `false` | `Groups & Teams` | Distinguishes M365 Unified Groups, Security Groups, and Distribution Lists. |
| `m365_dir_roles` | `GET` | `/v1.0/directoryRoles?$expand=members($select=id,displayName,userPrincipalName)` | `directory_roles.json` | `security_audit` | `least_core`, `security_audit`, `all_readonly` | `least_readonly` | `Directory.Read.All` | `false` | `verified_payload` | `false` | `Security & Identity` | Audits Global Administrator and privileged role sprawl. |
| `m365_apps` | `GET` | `/v1.0/applications?$select=id,appId,displayName,createdDateTime,passwordCredentials,keyCredentials&$top=999` | `applications.json` | `security_audit` | `infra_inventory`, `security_audit`, `all_readonly` | `least_readonly` | `Directory.Read.All` | `false` | `verified_payload` | `true` | `Security & Identity` | Surfaces expiring App Registration client secrets & certificates. |
| `m365_rpt_active` | `GET` | `/v1.0/reports/getOffice365ActiveUserDetail(period='D30')` | `report_o365_active_users.csv` | `capacity_storage` | `least_core`, `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `Reports.Read.All` | `false` | `verified_payload` | `false` | `Users & Licenses` | Returns **CSV**. Watch for anonymized hashes if `displayConcealedNames: true`! |
| `m365_rpt_mbx` | `GET` | `/v1.0/reports/getMailboxUsageDetail(period='D30')` | `report_mailbox_usage.csv` | `capacity_storage` | `least_core`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `Reports.Read.All` | `false` | `verified_payload` | `false` | `Exchange Mailboxes` | Returns **CSV** with mailbox storage used (Bytes), item count, and quota. |
| `m365_rpt_spo` | `GET` | `/v1.0/reports/getSharePointSiteUsageDetail(period='D30')` | `report_sharepoint_sites.csv` | `capacity_storage` | `least_core`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `Reports.Read.All` | `false` | `verified_payload` | `false` | `SharePoint & OneDrive` | Returns **CSV** with Site URL, Storage Used (Bytes), File Count, and Template. |
| `m365_rpt_od` | `GET` | `/v1.0/reports/getOneDriveUsageAccountDetail(period='D30')` | `report_onedrive_usage.csv` | `capacity_storage` | `least_core`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `Reports.Read.All` | `false` | `verified_payload` | `false` | `SharePoint & OneDrive` | Returns **CSV** with per-user OneDrive storage used & allocated (Bytes). |
| `m365_rpt_teams` | `GET` | `/v1.0/reports/getTeamsUserActivityUserDetail(period='D30')` | `report_teams_activity.csv` | `operations_jobs` | `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `Reports.Read.All` | `true` | `verified_payload` | `false` | `Groups & Teams` | Returns **CSV** showing active Teams chat/meeting users over 30 days. |
| `m365_teams` | `GET` | `/v1.0/groups?$filter=resourceProvisioningOptions/Any(x:x eq 'Team')&$select=id,displayName,mail,visibility,createdDateTime` | `teams.json` | `workloads_compute` | `infra_inventory`, `migration_sizing`, `all_readonly` | `multi_readonly` | `Team.ReadBasic.All`, `Group.Read.All` | `false` | `verified_payload` | `true` | `Groups & Teams` | Lists all Microsoft Teams and their underlying M365 Group GUIDs. |
| `m365_intune_dev` | `GET` | `/v1.0/deviceManagement/managedDevices?$top=999` | `intune_managed_devices.json` | `workloads_compute` | `infra_inventory`, `migration_sizing`, `security_audit`, `health_sla`, `all_readonly` | `multi_readonly` | `DeviceManagementManagedDevices.Read.All` | `false` | `verified_payload` | `true` | `Intune Endpoints` | Core Intune MDM inventory (Serial, OS, Storage, Encryption, Compliance, Last Sync). |
| `m365_intune_comp` | `GET` | `/v1.0/deviceManagement/deviceCompliancePolicies` | `intune_compliance_policies.json` | `security_audit` | `security_audit`, `health_sla`, `all_readonly` | `multi_readonly` | `DeviceManagementConfiguration.Read.All` | `true` | `verified_payload` | `true` | `Intune Endpoints` | Lists Intune compliance policies applied across Windows/macOS/iOS/Android. |
| `m365_intune_apps` | `GET` | `/v1.0/deviceManagement/detectedApps?$top=999` | `intune_detected_apps.json` | `workloads_compute` | `infra_inventory`, `security_audit`, `all_readonly` | `multi_readonly` | `DeviceManagementApps.Read.All` | `true` | `verified_payload` | `true` | `Intune Endpoints` | Discovered software applications & device counts across Intune endpoints. |
| `m365_ca_policies` | `GET` | `/v1.0/identity/conditionalAccess/policies` | `conditional_access_policies.json` | `security_audit` | `security_audit`, `all_readonly` | `multi_readonly` | `Policy.Read.All` | `true` | `verified_payload` | `true` | `Security & Identity` | Returns `403 NonPremiumTenant` on Entra ID Free; requires Entra ID P1/P2. |
| `m365_mfa_reg` | `GET` | `/v1.0/reports/authenticationMethods/userRegistrationDetails` | `mfa_registration_details.json` | `security_audit` | `security_audit`, `all_readonly` | `multi_readonly` | `UserAuthenticationMethod.Read.All`, `AuditLog.Read.All` | `true` | `verified_payload` | `false` | `Security & Identity` | Shows `isMfaRegistered`, `isSsprRegistered`, and registered methods per user. |
| `m365_signin_act` | `GET` | `/v1.0/users?$select=id,userPrincipalName,signInActivity&$top=999` | `users_signin_activity.json` | `operations_jobs` | `capacity_finops`, `security_audit`, `all_readonly` | `multi_readonly` | `AuditLog.Read.All`, `User.Read.All` | `true` | `verified_payload` | `false` | `Users & Licenses` | Requires Entra ID P1/P2 (`403` on Free); identifies >90d inactive licensed accounts. |
| `m365_sec_score` | `GET` | `/v1.0/security/secureScores?$top=1` | `defender_secure_score.json` | `security_audit` | `security_audit`, `health_sla`, `all_readonly` | `multi_readonly` | `SecurityEvents.Read.All` | `true` | `verified_payload` | `true` | `Security & Identity` | Latest Microsoft Secure Score (`currentScore` vs `maxScore`). |
| `m365_sec_alerts` | `GET` | `/v1.0/security/alerts_v2?$top=200` | `defender_alerts.json` | `operations_jobs` | `security_audit`, `health_sla`, `all_readonly` | `multi_readonly` | `SecurityEvents.Read.All` | `true` | `endpoint_verified` | `true` | `Security & Identity` | Active Defender security alerts across M365 workloads. |
| `m365_risky_users` | `GET` | `/v1.0/identityProtection/riskyUsers` | `risky_users.json` | `security_audit` | `security_audit`, `all_readonly` | `elevated_optional` | `IdentityRiskyUser.Read.All` | `true` | `endpoint_verified` | `true` | `Security & Identity` | **Requires Entra ID P2**; returns HTTP `403` on Free / P1 tenants. |
| `m365_sp_svc` | `GET` | `/v1.0/servicePrincipals?$select=id,appId,displayName,accountEnabled,servicePrincipalType&$top=999` | `service_principals.json` | `extended_config` | `security_audit`, `all_readonly` | `least_readonly` | `Directory.Read.All` | `true` | `endpoint_verified` | `false` | `Security & Identity` | Enterprise SSO apps & service principals registered in the tenant. |
| `m365_devices_aad` | `GET` | `/v1.0/devices?$select=id,deviceId,displayName,operatingSystem,operatingSystemVersion,trustType,approximateLastSignInDateTime&$top=999` | `entra_devices.json` | `workloads_compute` | `infra_inventory`, `security_audit`, `all_readonly` | `least_readonly` | `Directory.Read.All` | `true` | `endpoint_verified` | `true` | `Intune Endpoints` | All Entra-joined / Hybrid-joined devices (catches unmanaged devices missing from Intune). |

### Method #2: Exchange Online PowerShell v3 (`ExchangeOnlineManagement 3.11.1` — 8 Read-Only Cmdlets)

| ID | Method | PowerShell Cmdlet (`ExchangeOnlineManagement 3.11.1`) | Output File | Category | Purposes | Permission Tier | Required Permissions | Is Extended | Schema Status | Allow Empty | Unlocks Sheets | Permission Note / Caveat |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :---: | :--- | :--- |
| `exo_org` | `PS` | `Get-OrganizationConfig \| ConvertTo-Json -Depth 4` | `exo_org_config.json` | `core_identity` | `least_core`, `infra_inventory`, `all_readonly` | `elevated_optional` | `Exchange.ManageAsApp` + `Global Reader` | `false` | `verified_payload` | `false` | `Exchange Mailboxes` | Tenant-wide Exchange settings & default retention/modern auth posture. |
| `exo_mbx` | `PS` | `Get-EXOMailbox -ResultSize Unlimited -Properties ForwardingAddress,ForwardingSmtpAddress,DeliverToMailboxAndForward,RecipientTypeDetails,LitigationHoldEnabled \| ConvertTo-Json -Depth 4` | `exo_mailboxes.json` | `protection_backup` | `migration_sizing`, `security_audit`, `all_readonly` | `elevated_optional` | `Exchange.ManageAsApp` + `Global Reader` | `false` | `verified_payload` | `false` | `Exchange Mailboxes` | Captures Shared Mailboxes, Litigation Hold, and external `ForwardingSmtpAddress` (exfiltration check). |
| `exo_mbx_perm` | `PS` | `Get-EXOMailbox -RecipientTypeDetails SharedMailbox -ResultSize Unlimited \| Get-EXOMailboxPermission \| Where-Object {$_.User -ne 'NT AUTHORITY\SELF'} \| ConvertTo-Json -Depth 4` | `exo_shared_mbx_permissions.json` | `security_audit` | `migration_sizing`, `security_audit`, `all_readonly` | `elevated_optional` | `Exchange.ManageAsApp` + `Global Reader` | `false` | `verified_payload` | `true` | `Exchange Mailboxes` | **Only source** for Shared Mailbox `FullAccess` delegation ACLs. |
| `exo_transport` | `PS` | `Get-TransportRule \| ConvertTo-Json -Depth 4` | `exo_transport_rules.json` | `security_audit` | `migration_sizing`, `security_audit`, `all_readonly` | `elevated_optional` | `Exchange.ManageAsApp` + `Global Reader` | `true` | `verified_payload` | `true` | `Security & Identity` | Audits mail-flow rules (external redirects, disclaimer, bypass-spam rules). |
| `exo_domains` | `PS` | `Get-AcceptedDomain \| ConvertTo-Json -Depth 3` | `exo_accepted_domains.json` | `network_connectivity` | `migration_sizing`, `all_readonly` | `elevated_optional` | `Exchange.ManageAsApp` + `Global Reader` | `true` | `verified_payload` | `false` | `Tenant & Domains` | Authoritative vs. Internal Relay mail domains. |
| `exo_connectors` | `PS` | `Get-InboundConnector; Get-OutboundConnector` *(exported to JSON)* | `exo_connectors.json` | `network_connectivity` | `migration_sizing`, `security_audit`, `all_readonly` | `elevated_optional` | `Exchange.ManageAsApp` + `Global Reader` | `true` | `endpoint_verified` | `true` | `Exchange Mailboxes` | Hybrid mail-routing connectors to on-prem Exchange / SMTP relays. |

---

## 6. Complete Report Header Mapping (`Baseline` vs. `Detailed` / `Extended`)

> **Strict Standards:** 1 atomic raw field per row; raw Bytes preserved; `inBaseline = true` defines the lean job-standard report (`baselineLogic` blank `""` on direct 1:1 pulls).

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any (`[WHAT]` / `[WHY]` / `[RULE]`) | Clickable | inBaseline | isExtendedField | baselineLogic |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `Tenant & Domains` | Identity | Tenant Display Name | `value[0].displayName` | `organization.json` | Text | `[WHAT]:` Organization name `[WHY]:` Top-level tenant anchor `[RULE]:` Direct 1:1 string | — | `true` | `false` | |
| `Tenant & Domains` | Identity | Tenant ID (GUID) | `value[0].id` | `organization.json` | GUID | `[WHAT]:` Unique Entra Tenant GUID `[WHY]:` Primary key across all M365 sheets `[RULE]:` Direct 1:1 GUID | — | `true` | `false` | |
| `Tenant & Domains` | Identity | Verified Domain Name | `value[].id` | `domains.json` | Text | `[WHAT]:` Registered DNS domain `[WHY]:` Migration & mail-routing scope `[RULE]:` Direct 1:1 string | — | `true` | `false` | |
| `Tenant & Domains` | Hybrid | On-Premises AD Sync Enabled | `value[0].onPremisesSyncEnabled` | `organization.json` | Boolean | `[WHAT]:` Entra Connect Sync state `[WHY]:` Identifies hybrid AD vs. cloud-only tenant `[RULE]:` Treat `null` as `false` | — | `true` | `false` | Treat null as false |
| `License Summary (FinOps)` | SKU | License SKU Name | `value[].skuPartNumber` | `subscribed_skus.json` | Text | `[WHAT]:` Product SKU code (e.g. `SPE_E5`) `[WHY]:` Maps to commercial license cost `[RULE]:` Join to `Users & Licenses` via `skuId` | `Users & Licenses` | `true` | `false` | |
| `License Summary (FinOps)` | Capacity | Purchased Licenses | `value[].prepaidUnits.enabled` | `subscribed_skus.json` | Count | `[WHAT]:` Active paid seats `[WHY]:` Baseline for FinOps utilization `[RULE]:` Direct integer | — | `true` | `false` | |
| `License Summary (FinOps)` | Capacity | Assigned Licenses | `value[].consumedUnits` | `subscribed_skus.json` | Count | `[WHAT]:` Seats currently assigned `[WHY]:` Unused shelfware = `prepaidUnits.enabled - consumedUnits` `[RULE]:` Direct integer | — | `true` | `false` | |
| `Users & Licenses` | Identity | User Principal Name (UPN) | `value[].userPrincipalName` | `users.json` | Text | `[WHAT]:` User login email `[WHY]:` Primary join key across Usage CSVs, Intune & EXO `[RULE]:` Normalize lowercase | — | `true` | `false` | |
| `Users & Licenses` | State | Account Enabled | `value[].accountEnabled` | `users.json` | Boolean | `[WHAT]:` Active vs. blocked sign-in `[WHY]:` `false` + non-empty `assignedLicenses` = immediate FinOps waste `[RULE]:` Direct boolean | — | `true` | `false` | |
| `Users & Licenses` | Licensing | Assigned License SKU IDs | `value[].assignedLicenses[].skuId` | `users.json` | GUID (List) | `[WHAT]:` SKUs assigned to user `[WHY]:` Cost allocation per department `[RULE]:` Join `skuId` to `subscribed_skus.json` | `License Summary (FinOps)` | `true` | `false` | Join skuId to subscribed_skus.json |
| `Users & Licenses` | Activity *(Ext)* | Last Interactive Sign-In | `value[].signInActivity.lastSignInDateTime` | `users_signin_activity.json` | ISO-8601 | `[WHAT]:` Last login timestamp `[WHY]:` Flags >90d inactive licensed users `[RULE]:` Requires Entra ID P1/P2 | — | `false` | `true` | |
| `Exchange Mailboxes` | Usage | Mailbox Storage Used (Bytes) | `Storage Used (Byte)` | `report_mailbox_usage.csv` | Bytes (Raw) | `[WHAT]:` Current mailbox size `[WHY]:` Migration sizing & quota risk `[RULE]:` Raw Bytes (`÷ 1024^3 = GiB`) | — | `true` | `false` | |
| `Exchange Mailboxes` | Security *(Ext)* | External Forwarding SMTP | `[].ForwardingSmtpAddress` | `exo_mailboxes.json` | Text | `[WHAT]:` Auto-forward target address `[WHY]:` Detects silent email exfiltration `[RULE]:` Requires EXO PowerShell v3 (Unmapped in Graph-only) | — | `false` | `true` | |
| `SharePoint & OneDrive` | SharePoint | Site Storage Used (Bytes) | `Storage Used (Byte)` | `report_sharepoint_sites.csv` | Bytes (Raw) | `[WHAT]:` SharePoint site consumption `[WHY]:` Tenant storage overage & migration sizing `[RULE]:` Raw Bytes (`÷ 1024^3 = GiB`) | — | `true` | `false` | |
| `SharePoint & OneDrive` | OneDrive | OneDrive Storage Used (Bytes) | `Storage Used (Byte)` | `report_onedrive_usage.csv` | Bytes (Raw) | `[WHAT]:` User OneDrive consumption `[WHY]:` Migration data volume `[RULE]:` Raw Bytes (`÷ 1024^3 = GiB`) | — | `true` | `false` | |
| `Groups & Teams` | Teams | Team / Group Name | `value[].displayName` | `teams.json` | Text | `[WHAT]:` Microsoft Team name `[WHY]:` Collaboration inventory `[RULE]:` Direct 1:1 string | — | `true` | `false` | |
| `Intune Endpoints` | Hardware | Device Serial Number | `value[].serialNumber` | `intune_managed_devices.json` | Text | `[WHAT]:` BIOS/Hardware serial `[WHY]:` Deduplication join key against on-prem SCCM `[RULE]:` Trim & uppercase | — | `true` | `false` | |
| `Intune Endpoints` | OS | OS & Version | `value[].osVersion` | `intune_managed_devices.json` | Text | `[WHAT]:` OS build string `[WHY]:` Joins External Master DB for OS EOSL/CVE `[RULE]:` Pair with `operatingSystem` | — | `true` | `false` | |
| `Intune Endpoints` | Security | Compliance State | `value[].complianceState` | `intune_managed_devices.json` | Status | `[WHAT]:` Intune compliance verdict `[WHY]:` SecOps posture (`compliant` vs `noncompliant`) `[RULE]:` Direct enum | — | `true` | `false` | |
| `Intune Endpoints` | Security | Disk Encrypted | `value[].isEncrypted` | `intune_managed_devices.json` | Boolean | `[WHAT]:` BitLocker/FileVault state `[WHY]:` Flags unencrypted corporate laptops `[RULE]:` Direct boolean | — | `true` | `false` | |
| `Security & Identity` | Posture *(Ext)* | Microsoft Secure Score | `value[0].currentScore` | `defender_secure_score.json` | Number | `[WHAT]:` Tenant security posture score `[WHY]:` Executive SecOps benchmark vs `maxScore` `[RULE]:` Direct float | — | `false` | `true` | |
| `Security & Identity` | MFA *(Ext)* | User MFA Registered | `value[].isMfaRegistered` | `mfa_registration_details.json` | Boolean | `[WHAT]:` Whether user enrolled MFA `[WHY]:` Flags unprotected accounts `[RULE]:` Direct boolean | — | `false` | `true` | |

---

## 7. 2D Architecture & Minimal Relational Object Model

* **2D Architecture Flow:** `[Collector (Python / EXO PS)]` --(`HTTPS 443 OAuth2 / Cert`)--> `[Microsoft Entra ID Auth Gatekeeper]` -> `[Microsoft Graph API v1.0 / beta]` & `[Exchange Online Management Endpoint]` -> `[6 M365 Pillars: Entra ID | Licensing | Exchange | SharePoint/OneDrive | Teams | Intune & Defender]` -> `[Raw .json + .csv + collection_manifest.json -> .zip]`.

| Parent Entity | Child Entity | Cardinality | Exact Join Key(s) | Source Files |
| :--- | :--- | :---: | :--- | :--- |
| `M365 Tenant` | `Subscribed SKU` | `1:N` | `tenantId` | `organization.json`, `subscribed_skus.json` |
| `M365 Tenant` | `Entra ID User` | `1:N` | `tenantId` | `organization.json`, `users.json` |
| `Entra ID User` | `Subscribed SKU` | `M:N` | `assignedLicenses[].skuId == skuId` | `users.json`, `subscribed_skus.json` |
| `Entra ID User` | `Exchange / OneDrive Usage` | `1:1` | `userPrincipalName` (lowercase) | `users.json`, `report_mailbox_usage.csv`, `report_onedrive_usage.csv` |
| `Entra ID User` | `Intune Managed Device` | `1:N` | `userPrincipalName` / `userId` | `users.json`, `intune_managed_devices.json` |
| `M365 Tenant` | `Group / Team` | `1:N` | `id` (Team GUID == Unified Group GUID) | `groups.json`, `teams.json` |

---

## 8. Synthetic Raw Output Pack & Required Edge Cases (RFC 5737 / Generic Only)

### `subscribed_skus.json` (`GET /v1.0/subscribedSkus`)
```json
{
  "value": [
    {
      "skuId": "06ebc4ee-1bb5-47dd-8120-11324bc54e06",
      "skuPartNumber": "SPE_E5",
      "capabilityStatus": "Enabled",
      "consumedUnits": 420,
      "prepaidUnits": { "enabled": 500, "suspended": 0, "warning": 0 }
    }
  ]
}
```

### `intune_managed_devices.json` (`GET /v1.0/deviceManagement/managedDevices`)
```json
{
  "value": [
    {
      "id": "d1e2f3a4-1111-2222-3333-444455556666",
      "deviceName": "CORP-LT-042",
      "userPrincipalName": "alex.morgan@contoso.com",
      "operatingSystem": "Windows",
      "osVersion": "10.0.22631.4317",
      "serialNumber": "5CG2149XYZ",
      "complianceState": "compliant",
      "isEncrypted": true,
      "totalStorageSpaceInBytes": 512110190592,
      "freeStorageSpaceInBytes": 214748364800,
      "lastSyncDateTime": "2026-12-08T18:30:00Z"
    }
  ]
}
```

### Edge Case 1 — `empty_items_normal.json` (Valid Empty Response)
```json
{ "@odata.context": "https://graph.microsoft.com/v1.0/$metadata#deviceManagement/managedDevices", "value": [] }
```

### Edge Case 2 — `error_403_nonpremium.json` (Tier 2/3 License or Permission Blocker)
```json
{
  "error": {
    "code": "Authorization_RequestDenied",
    "message": "Neither tenant is B2C or tenant doesn't have premium license (Entra ID P1/P2 required)."
  }
}
```

### Edge Case 3 — `collection_manifest.json` (`schemaVersion: "1.0.0"`)
```json
{
  "schemaVersion": "1.0.0",
  "generatedBy": "InfraBlueprint",
  "collectedAtUtc": "2026-12-09T00:00:00Z",
  "deviceId": "microsoft-365-tenant",
  "deviceName": "Microsoft 365 Tenant",
  "modelTier": "Microsoft 365 Enterprise (E5 / E3)",
  "osVersion": "Microsoft Graph v1.0 + /beta",
  "collectionMethod": "Microsoft Graph REST API (HTTPS 443)",
  "activePurpose": "least_core",
  "activePermissionTier": "least_readonly",
  "requiredPermissions": ["Organization.Read.All", "User.Read.All", "Group.Read.All", "Directory.Read.All", "Reports.Read.All"],
  "totals": { "expected": 11, "ok": 11, "emptyOk": 0, "accessDenied": 0, "unsupported": 0, "error": 0, "skipped": 13 },
  "files": [
    {
      "id": "m365_skus",
      "outputFile": "subscribed_skus.json",
      "endpointOrCommand": "GET /v1.0/subscribedSkus",
      "category": "capacity_storage",
      "permissionTier": "least_readonly",
      "status": "ok",
      "httpStatusOrExitCode": 200,
      "bytes": 248,
      "allowEmpty": false
    }
  ],
  "errorLogFile": "errors.log"
}
```

---

## 9. 2-File Decoupled Collector Script Contract
* **File 1 (`m365_graph_endpoints.txt` — Dynamic):** One target per line (`output_file|graph_uri`), regenerated live from `API & Scope`.
* **File 2 (`collect_m365_graph.py` — Stable Python 3 Runner):** Zero third-party dependencies (`urllib`, `json`, `csv`, `zipfile`). Supports `--test` pre-assessment (verifies OAuth2 token + tests selected endpoints for `200` vs `403`), follows `@odata.nextLink`, handles `HTTP 429` `Retry-After`, saves CSV report endpoints verbatim without JSON-wrapping, writes atomic `.tmp` files, and packages all outputs + `collection_manifest.json` + `errors.log` into a timestamped `.zip`.

---

## 10. Top Collection, Parsing & Validation Traps (Types A / B / C / D)

| Trap # | Type | Title | Root Cause & Validation Guardrail |
| :---: | :---: | :--- | :--- |
| **1** | **Type B** | **Anonymized Usage Reports (`displayConcealedNames: true`)** | M365 defaults to hashing UPNs/Site URLs in `/reports/*` CSVs unless the admin disables *"Display concealed user, group, and site names in all reports"* in M365 Admin Center -> Org Settings -> Reports. |
| **2** | **Type B** | **`HTTP 403 NonPremiumTenant` on Sign-In / CA / Risky Users** | `signInActivity` and Conditional Access require **Entra ID P1**, and `riskyUsers` requires **Entra ID P2**. Catch `403` cleanly in `collection_manifest.json` rather than crashing. |
| **3** | **Type A** | **Graph-Only Blind Spot for Shared Mailbox ACLs & Forwarding** | Microsoft Graph REST cannot read `FullAccess`/`SendAs` or `ForwardingSmtpAddress`. Flag these as `Unmapped` in Graph-only mode and require **EXO PowerShell v3**. |
| **4** | **Type C** | **Truncated User/Device Lists (Missing `@odata.nextLink`)** | Graph caps pages at `100`–`999` items. Failing to loop `@odata.nextLink` silently drops the rest of the tenant. |
| **5** | **Type D** | **Co-Managed Endpoint Double-Counting (Intune + SCCM)** | In hybrid environments, the same laptop appears in both Intune and SCCM. Deduplicate strictly on normalized `serialNumber` + `azureADDeviceId`. |
| **6** | **Type D** | **Disabled Users Holding Paid Licenses** | Always cross-check `accountEnabled == false` against non-empty `assignedLicenses[]`—never assume disabled accounts are unlicensed. |