# Device Blueprint: Microsoft Azure (Azure Resource Graph & ARM REST API)

> **Schema Version:** `1.0` | **Blueprint ID:** `microsoft-azure-cloud` | **Domain:** `Cloud, Identity & CMDB`
>
> **Verification Status:** `official-verified` *(Microsoft Learn — Azure Resource Manager (ARM) REST API, Azure Resource Graph (ARG) REST API `2022-10-01`, Azure Built-in RBAC `Reader` Role, Azure Cost Management Query API — verified Dec 2026)*
>
> **Scope:** Single Azure Subscription OR Multi-Subscription Management Group *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using Dummy Subscription GUID `00000000-0000-0000-0000-000000000001` & RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Cloud, Identity & CMDB`

* **Step 2 — Brand:** `Microsoft`

* **Step 3 — Deployment / Governance Topology:**

  1. **Single Azure Subscription:** Individual production or dev/test subscription queried via a Service Principal (`Reader` role).

  2. **Multi-Subscription Management Group (Enterprise Landing Zone):** Tenant Root Group or child Management Group where one `Reader` role assignment inherits read-only visibility across all child subscriptions automatically.

  3. **Azure Government (US Gov) / Azure China (Sovereign Clouds):** Isolated sovereign clouds using distinct ARM and Entra ID authority endpoints.

* **Step 4 — Cloud Environment / API Track (Canonical Base + Version Deltas):**

| Cloud / API Track | Status (Dec 2026) | ARM / ARG Base URL | Auth Endpoint | Version Delta / Lifecycle Notes |
| ----- | ----- | ----- | ----- | ----- |
| **Azure Commercial Cloud** *(Canonical Base)* | **Current GA Evergreen** | `https://management.azure.com` | `https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token` | Full parity across Azure Resource Graph (`2022-10-01`), ARM Subscriptions, Compute, Storage, Networking, SQL, AKS, and Cost Management. |
| **Azure US Government** | **Active Sovereign** | `https://management.usgovcloudapi.net` | `https://login.microsoftonline.us/{tenantId}/oauth2/v2.0/token` | Identical ARG/ARM KQL & JSON schemas; swap ARM base URL, token authority, and OAuth scope (`https://management.usgovcloudapi.net/.default`). |
| **Legacy Azure Service Management (ASM / Classic)** | **Retired / Deprecated** | *N/A (Retired)* | *N/A* | **Red Lifecycle Alert:** Classic ASM deployments are retired. All modern inventory uses Azure Resource Manager (ARM) and Azure Resource Graph (ARG). |

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 Azure Resource Graph (ARG) + ARM REST API (HTTPS TCP 443)`** — *Preferred & fastest method; queries 100% of resources across all authorized subscriptions in seconds via KQL over REST (`POST /providers/Microsoft.ResourceGraph/resources`) with zero SDK bloat.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 Azure CLI (az graph / az resource — Bash)`** — *Universal fallback when `az` CLI is already authenticated on a jump host (`az extension add --name resource-graph`).* -> `mode: two-file-script`, `language: bash` **ONLY**.

  3. **`#3 Azure Portal / Resource Graph Explorer (Web UI)`** — *Manual visual verification & CSV export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `microsoft`

* **`cpeProduct`:** `azure_cloud` *(Track managed service versions: `aks_kubernetes`, `azure_sql`, `azure_postgresql`, `azure_mysql`, `azure_vm_sku`)*

* **`endoflifeSlug`:** `azure-kubernetes-service` *(on `endoflife.date`)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Azure:* `subscriptions[].subscriptionId`, `vms[].hardwareProfile.vmSize`, `vms[].osType`, `disks[].sku.name`, `aks[].kubernetesVersion`, `sql[].version`, `storageAccounts[].minimumTlsVersion`.

  * *Joined from External Master DB:* AKS Kubernetes Standard vs. **Long-Term Support (LTS)** dates, Azure VM Series Retirement dates (e.g., `Dv2`/`Av2`/`B1s` retirements), Azure Database Engine EOL dates.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (ARM & Azure Resource Graph — What We Query):**

  * **Microsoft Entra ID (Tenant Root):** Authenticates the Collector Service Principal (`client_id` + `client_secret` / certificate) and issues an OAuth 2.0 Bearer JWT for `https://management.azure.com/.default`.

  * **Azure Resource Manager (ARM) & Resource Graph (ARG):** Centralized control plane indexing every resource across **Management Groups → Subscriptions → Resource Groups → Resources** in real time, plus **Cost Management** billing rollups.

* **Data Plane (Customer Workloads & Data — Never Touched by Collector):**

  * Guest OS inside Azure VMs, blobs/files inside Storage Accounts, rows inside Azure SQL / Cosmos DB, and application packets traversing VNets, Load Balancers, and Azure Firewalls.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & ENTRA ID AUTHENTICATION PLANE ]
  Collector Jump Host (Python ARG+ARM REST / Bash Azure CLI)
        │  1. POST /oauth2/v2.0/token (scope: management.azure.com/.default)
        │  2. POST /providers/Microsoft.ResourceGraph/resources (HTTPS TCP 443)
        ▼
  Microsoft Entra ID Service Principal (RBAC: Reader + Cost Management Reader)

[ MIDDLE — GOVERNANCE HIERARCHY & NETWORKING PLANE ]
  Management Group ──► Subscriptions (1..N) ──► Resource Groups
    ├── Virtual Networks (VNets) ──► Subnets, Peerings, ExpressRoute / VPN Gateways
    ├── Network Security Groups (NSGs — Any/Internet 22/3389 Audit)
    └── Public IPs (Attached vs Orphaned), Load Balancers & App Gateways

[ BOTTOM — COMPUTE, STORAGE & PAAS DATA PLANE ]
  Compute & Containers                    |   Storage & Databases
    ├── Azure VMs (SKU, OS, PowerState)   |     ├── Managed Disks (Attached vs Unattached Zombie)
    ├── AKS Clusters (K8s Version)        |     ├── Storage Accounts (TLS, Public Blob Access, Redundancy)
    └── App Services & Function Apps      |     └── Azure SQL, PostgreSQL, MySQL & Key Vaults
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: Azure Resource Graph (ARG) + ARM REST API (Preferred — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://management.azure.com` *(Auth: `https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token`)*

  * **Required Port:** `HTTPS TCP 443` *(Outbound only from Collector Jump Host — zero inbound ports!)*

  * **Least-Privilege Role:** Built-in **`Reader`** (`acdd72a7-3385-48ef-bd42-f606fba81ae7`) at Management Group or Subscription scope *(+ **`Cost Management Reader`** if 30-day billing summary is in scope; zero `Contributor` or data-plane keys)*

  * **Auth Mechanism:** OAuth 2.0 Client Credentials (`grant_type=client_credentials`, `scope=https://management.azure.com/.default`) → stateless Bearer JWT (`~60 min` expiry; auto-refresh if elapsed > 45 min)

#### Client Onboarding Steps (Azure Portal — \~3 Minutes)

1. Sign into the **Azure Portal** (`https://portal.azure.com`) as a `User Access Administrator` / `Owner` (and Entra `Application Administrator`).

2. Navigate to **Microsoft Entra ID → App registrations → + New registration** -> name it `InfraCollector-Azure-RO` -> click **Register**.

3. Copy the **Application (client) ID** and **Directory (tenant) ID**.

4. Go to **Certificates & secrets → + New client secret**, create a time-bound secret (e.g., 90 days), and copy the secret **Value** immediately.

5. Navigate to **Subscriptions** (or **Management Groups** for multi-subscription scope) -> select the target scope -> **Access control (IAM) → + Add → Add role assignment**.

6. Assign Role = **`Reader`** to `InfraCollector-Azure-RO`. *(Optional: Repeat to assign **`Cost Management Reader`** for FinOps spend summary.)*

#### 1-Minute Verification Test (`curl`)

```bash
# 1. Request OAuth 2.0 Bearer Token for ARM
TOKEN=$(curl -s -X POST "https://login.microsoftonline.com/<TENANT_ID>/oauth2/v2.0/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=<CLIENT_ID>&client_secret=<CLIENT_SECRET>&scope=https%3A%2F%2Fmanagement.azure.com%2F.default&grant_type=client_credentials" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 2. Verify Accessible Subscriptions (expects HTTP 200 OK)
curl -s "https://management.azure.com/subscriptions?api-version=2022-12-01" \
  -H "Authorization: Bearer ${TOKEN}"

# 3. Verify Azure Resource Graph KQL Query (expects HTTP 200 OK)
curl -s -X POST "https://management.azure.com/providers/Microsoft.ResourceGraph/resources?api-version=2022-10-01" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"query":"Resources | summarize count() by type | limit 5"}'
```

### Method #2: Azure CLI Fallback (`az` — `Bash` ONLY)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://management.azure.com`

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `Reader`

  * **Auth Mechanism:** `az login --service-principal` or interactive `az login`

* **1-Minute Test:** `az account list --output table && az graph query -q "Resources | summarize count() by type" --first 5`

### Method #3: Azure Portal / Resource Graph Explorer (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://portal.azure.com`

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `Reader`

  * **Auth Mechanism:** Browser SSO / MFA Login

* **Manual Runbook Checklist:** Open **Resource Graph Explorer**, run the KQL queries from Section 4, and click **Download as CSV**; export **Cost Analysis** 30-day service breakdown.

### Official Documentation Links

* **Microsoft Learn — Azure Resource Graph REST API (`2022-10-01`):** `https://learn.microsoft.com/en-us/rest/api/azureresourcegraph/resourcegraph/resources/resources`

* **Microsoft Learn — Azure Resource Manager (ARM) REST API:** `https://learn.microsoft.com/en-us/rest/api/resources/`

* **Microsoft Learn — Azure Built-in Roles (`Reader` & `Cost Management Reader`):** `https://learn.microsoft.com/en-us/azure/role-based-access-control/built-in-roles`

* **Microsoft Learn — AKS Kubernetes Supported Versions:** `https://learn.microsoft.com/en-us/azure/aks/supported-kubernetes-versions`

## 4. Verified API Operations, Pagination & Unit Semantics

### Pagination & Throttling Rules (ARG & ARM)

* **Azure Resource Graph (`$skipToken`):** ARG returns a maximum of **1,000 rows per request** (`options: { "$top": 1000, "resultFormat": "objectArray" }`). If `$skipToken` is present in the response, pass `"$skipToken": "<token>"` inside `options` on the next `POST` until `$skipToken` is absent.

* **ARG Quota Throttling:** ARG enforces a burst quota (typically 15 requests per 5 seconds per tenant/user). Inspect `x-ms-user-quota-remaining` and `x-ms-user-quota-resets-after` headers, and sleep `Retry-After` seconds on HTTP `429`.

* **ARM `nextLink`:** Standard ARM `GET` endpoints (like `/subscriptions`) paginate via `nextLink` URLs.

### Verified ARG KQL Queries & ARM Endpoints (15 Core Read-Only Queries)

| \# | API Type | Output File | Endpoint / ARG KQL Query | Feeds Report Sheet(s) | Scope / Notes |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | ARM `GET` | `subscriptions.json` | `GET /subscriptions?api-version=2022-12-01` | Subscription Summary | `subscriptionId`, `displayName`, `state`, `tenantId`, `subscriptionPolicies.spendingLimit` |
| 2 | ARG KQL | `resource_groups.json` | `ResourceContainers \| where type == 'microsoft.resources/subscriptions/resourcegroups'` | Subscription Summary | `id`, `name`, `subscriptionId`, `location`, `tags` |
| 3 | ARG KQL | `virtual_machines.json` | `Resources \| where type == 'microsoft.compute/virtualmachines'` | Virtual Machines | `id`, `name`, `subscriptionId`, `resourceGroup`, `location`, `properties.hardwareProfile.vmSize`, `properties.storageProfile.osDisk.osType`, **`properties.extended.instanceView.powerState.displayStatus`**, `properties.licenseType` (AHB!) |
| 4 | ARG KQL | `managed_disks.json` | `Resources \| where type == 'microsoft.compute/disks'` | Managed Disks & Storage | `id`, `name`, `sku.name` (`Premium_LRS`/`StandardSSD_LRS`), `properties.diskSizeGB`, **`properties.diskState`** (`Attached`/`Unattached`), `managedBy` (VM ID), `properties.encryption.type` |
| 5 | ARG KQL | `storage_accounts.json` | `Resources \| where type == 'microsoft.storage/storageaccounts'` | Managed Disks & Storage | `id`, `name`, `kind`, `sku.name` (`Standard_LRS`/`GRS`/`ZRS`), `properties.minimumTlsVersion`, `properties.allowBlobPublicAccess`, `properties.supportsHttpsTrafficOnly` |
| 6 | ARG KQL | `vnets_subnets.json` | `Resources \| where type == 'microsoft.network/virtualnetworks'` | Networking & NSGs | `id`, `name`, `location`, `properties.addressSpace.addressPrefixes[]`, `properties.subnets[]`, `properties.virtualNetworkPeerings[]` |
| 7 | ARG KQL | `public_ips.json` | `Resources \| where type == 'microsoft.network/publicipaddresses'` | Networking & NSGs | `id`, `name`, `sku.name` (`Basic`/`Standard` — flag `Basic` retirement!), `properties.ipAddress`, **`properties.ipConfiguration.id`** (null = Orphaned Public IP!) |
| 8 | ARG KQL | `nsgs.json` | `Resources \| where type == 'microsoft.network/networksecuritygroups'` | Networking & NSGs | `id`, `name`, `properties.securityRules[]` (flags `Allow` from `*`/`Internet` on `22`/`3389`!) |
| 9 | ARG KQL | `load_balancers.json` | `Resources \| where type in~ ('microsoft.network/loadbalancers', 'microsoft.network/applicationgateways')` | Networking & NSGs | `id`, `name`, `type`, `sku.name`, `location`, `properties.frontendIPConfigurations[]` |
| 10 | ARG KQL | `gateways_vpn_er.json` | `Resources \| where type in~ ('microsoft.network/virtualnetworkgateways', 'microsoft.network/azurefirewalls')` | Networking & NSGs | VPN Gateways, ExpressRoute Gateways, and Azure Firewalls (`sku`, `gatewayType`, `vpnType`) |
| 11 | ARG KQL | `sql_databases.json` | `Resources \| where type in~ ('microsoft.sql/servers/databases', 'microsoft.dbforpostgresql/flexibleservers', 'microsoft.dbformysql/flexibleservers')` | Databases (PaaS) | `id`, `name`, `type`, `sku.name`, `sku.tier`, `properties.version`, `properties.maxSizeBytes`, `properties.status` |
| 12 | ARG KQL | `aks_clusters.json` | `Resources \| where type == 'microsoft.containerservice/managedclusters'` | Containers & App Services | `id`, `name`, `location`, `properties.kubernetesVersion`, `properties.agentPoolProfiles[]`, `properties.provisioningState` |
| 13 | ARG KQL | `app_services.json` | `Resources \| where type in~ ('microsoft.web/sites', 'microsoft.web/serverfarms')` | Containers & App Services | Web Apps, Function Apps, and App Service Plans (`kind`, `sku`, `properties.state`, `properties.httpsOnly`) |
| 14 | ARG KQL | `key_vaults.json` | `Resources \| where type == 'microsoft.keyvault/vaults'` | Security & Governance | `id`, `name`, `properties.enableSoftDelete`, `properties.enablePurgeProtection`, `properties.enableRbacAuthorization` |
| 15 | ARM `POST` | `cost_summary_30d.json` | `POST /subscriptions/{subId}/providers/Microsoft.CostManagement/query?api-version=2023-11-01` | FinOps & Cost *(Optional)* | 30-day actual cost grouped by `ServiceName` — handle HTTP `403` gracefully if `Cost Management Reader` is not assigned |

### Unit Semantics Reference

* **Managed Disks (`managed_disks.json`):** `properties.diskSizeGB` is returned in **GiB** (integer).

* **Azure SQL (`sql_databases.json`):** `properties.maxSizeBytes` is returned in raw **Bytes** (divide by $1024^3$ for GiB).

* **Timestamps:** ISO-8601 UTC strings (`2026-12-05T10:15:00Z`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Azure Resource Graph (`resultFormat: "objectArray"`) schemas using dummy Subscription ID `00000000-0000-0000-0000-000000000001`.

### `virtual_machines.json` (ARG `POST /providers/Microsoft.ResourceGraph/resources`)

```json
{
  "totalRecords": 1,
  "count": 1,
  "resultTruncated": "false",
  "data": [
    {
      "id": "/subscriptions/00000000-0000-0000-0000-000000000001/resourceGroups/rg-prod-erp/providers/Microsoft.Compute/virtualMachines/vm-erp-app-01",
      "name": "vm-erp-app-01",
      "subscriptionId": "00000000-0000-0000-0000-000000000001",
      "resourceGroup": "rg-prod-erp",
      "location": "eastus2",
      "properties": {
        "hardwareProfile": { "vmSize": "Standard_D4s_v5" },
        "storageProfile": { "osDisk": { "osType": "Windows" } },
        "licenseType": "Windows_Server",
        "extended": {
          "instanceView": {
            "powerState": { "code": "PowerState/running", "displayStatus": "VM running" }
          }
        }
      }
    }
  ]
}
```

### `managed_disks.json` (ARG — Showing Attached + Unattached Zombie Disk)

```json
{
  "totalRecords": 2,
  "count": 2,
  "resultTruncated": "false",
  "data": [
    {
      "id": "/subscriptions/00000000-0000-0000-0000-000000000001/resourceGroups/rg-prod-erp/providers/Microsoft.Compute/disks/vm-erp-app-01_OsDisk",
      "name": "vm-erp-app-01_OsDisk",
      "subscriptionId": "00000000-0000-0000-0000-000000000001",
      "sku": { "name": "Premium_LRS" },
      "managedBy": "/subscriptions/00000000-0000-0000-0000-000000000001/resourceGroups/rg-prod-erp/providers/Microsoft.Compute/virtualMachines/vm-erp-app-01",
      "properties": { "diskSizeGB": 128, "diskState": "Attached" }
    },
    {
      "id": "/subscriptions/00000000-0000-0000-0000-000000000001/resourceGroups/rg-prod-erp/providers/Microsoft.Compute/disks/old-data-disk-orphan",
      "name": "old-data-disk-orphan",
      "subscriptionId": "00000000-0000-0000-0000-000000000001",
      "sku": { "name": "Premium_LRS" },
      "managedBy": null,
      "properties": { "diskSizeGB": 1024, "diskState": "Unattached" }
    }
  ]
}
```

### Edge Case — `error_429_arg_quota.json` (HTTP `429 Too Many Requests` — Must Honor `x-ms-user-quota-resets-after` / `Retry-After`)

```json
{
  "error": {
    "code": "RateLimiting",
    "message": "The request has been throttled. Retry after the duration specified in the Retry-After header."
  }
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    SUB(("Subscription Summary\n[PK: subscriptionId]\nsubscriptions.json + resource_groups.json"))
    FIN(("FinOps & Cost\n[FK: subscriptionId]\ncost_summary_30d.json"))
    SEC(("Security & Key Vaults\n[PK: id / FK: subscriptionId]\nkey_vaults.json"))
    EOL(("SKU & Engine EOL\n[Master DB: vmSize + kubernetesVersion]"))

    VNET(("Networking & NSGs\n[PK: id / FK: subscriptionId]\nvnets_subnets.json + public_ips.json + nsgs.json"))
    VM(("Virtual Machines\n[PK: id / FK: subscriptionId]\nvirtual_machines.json"))
    DSK(("Managed Disks\n[PK: id / FK: managedBy]\nmanaged_disks.json"))
    STG(("Storage Accounts\n[PK: id / FK: subscriptionId]\nstorage_accounts.json"))
    DB(("Databases PaaS\n[PK: id / FK: subscriptionId]\nsql_databases.json"))
    AKS(("Containers & App Services\n[PK: id / FK: subscriptionId]\naks_clusters.json + app_services.json"))

    SUB -->|subscriptionId| FIN
    SUB -->|subscriptionId| SEC
    SUB -->|subscriptionId| VNET
    SUB -->|subscriptionId| VM
    SUB -->|subscriptionId| STG
    SUB -->|subscriptionId| DB
    SUB -->|subscriptionId| AKS

    VM -->|managedBy| DSK
    VM -.->|vmSize| EOL
    AKS -.->|kubernetesVersion| EOL
```

**Core Join Keys:**

* `subscriptions.subscriptionId` → Root Hub Key across all sheets.

* `virtual_machines.id` ↔ `managed_disks.managedBy` *(case-insensitive — always lowercase Azure Resource IDs before joining!)*.

* `resource_groups.name` + `subscriptionId` → Groups resources by application/environment.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| Subscription Summary | Identity | Subscription Name | `value[].displayName` | `subscriptions.json` | Text | `[WHAT]` Azure subscription display name `[WHY]` Primary billing & governance boundary `[RULE]` Direct string | — |
| Subscription Summary | Identity | Subscription ID | `value[].subscriptionId` | `subscriptions.json` | UUID | `[WHAT]` Unique subscription GUID `[WHY]` Primary join key across all sheets `[RULE]` Direct string | — |
| Subscription Summary | Summary Counts | Total Azure VMs | `totalRecords` | `virtual_machines.json` | Count | `[WHAT]` Total VMs across all authorized subscriptions `[WHY]` Cloud compute footprint `[RULE]` Direct integer | Virtual Machines |
| Virtual Machines | Identity | VM Name | `data[].name` | `virtual_machines.json` | Text | `[WHAT]` Azure VM name `[WHY]` Workload & migration tracking `[RULE]` Direct string | Managed Disks & Storage |
| Virtual Machines | Sizing | VM Size (SKU) | `data[].properties.hardwareProfile.vmSize` | `virtual_machines.json` | Text | `[WHAT]` Azure VM SKU (`Standard_D4s_v5`) `[WHY]` FinOps modernization (flag retiring `Dv2`/`Av2` SKUs) `[RULE]` Direct string | SKU & Engine EOL |
| Virtual Machines | State | Power State | `data[].properties.extended.instanceView.powerState.displayStatus` | `virtual_machines.json` | Status | `[WHAT]` `VM running` / `VM deallocated` / `VM stopped` `[WHY]` Distinguishes active vs stopped VMs still billing for disks `[RULE]` Direct string | — |
| Virtual Machines | FinOps | Hybrid Benefit (AHB) | `data[].properties.licenseType` | `virtual_machines.json` | Text | `[WHAT]` `Windows_Server` / `RHEL_BYOS` / `null` `[WHY]` Tracks Azure Hybrid Benefit licensing savings `[RULE]` Direct string | — |
| Managed Disks & Storage | Disk | Disk SKU | `data[].sku.name` | `managed_disks.json` | Text | `[WHAT]` `Premium_LRS` / `StandardSSD_LRS` / `UltraSSD_LRS` `[WHY]` Storage performance tier & cost audit `[RULE]` Direct string | — |
| Managed Disks & Storage | Capacity | Disk Size (GiB) | `data[].properties.diskSizeGB` | `managed_disks.json` | GiB (Raw) | `[WHAT]` Provisioned managed disk capacity `[WHY]` Cloud block storage sizing `[RULE]` Direct integer GiB | — |
| Managed Disks & Storage | FinOps | Disk State | `data[].properties.diskState` | `managed_disks.json` | Status | `[WHAT]` `Attached` vs `Unattached` `[WHY]` `Unattached` = Orphaned "Zombie" disk wasting monthly spend `[RULE]` Direct enum | — |
| Managed Disks & Storage | Security | Public Blob Access | `data[].properties.allowBlobPublicAccess` | `storage_accounts.json` | Boolean | `[WHAT]` Whether anonymous public blob access is allowed `[WHY]` #1 Azure storage data-leak check `[RULE]` Direct boolean | — |
| Managed Disks & Storage | Security | Minimum TLS Version | `data[].properties.minimumTlsVersion` | `storage_accounts.json` | Text | `[WHAT]` `TLS1_2` vs `TLS1_0`/`TLS1_1` `[WHY]` Flags insecure legacy TLS on storage accounts `[RULE]` Direct string | — |
| Networking & NSGs | Network | VNet Address Space | `data[].properties.addressSpace.addressPrefixes[]` | `vnets_subnets.json` | CIDR | `[WHAT]` VNet IPv4 CIDR ranges `[WHY]` Hybrid VPN / ExpressRoute IP overlap check `[RULE]` Join array as semicolon string | — |
| Networking & NSGs | FinOps / EOL | Public IP SKU | `data[].sku.name` | `public_ips.json` | Text | `[WHAT]` `Standard` vs `Basic` `[WHY]` Flags retiring `Basic` Public IPs & orphaned IPs (`ipConfiguration == null`) `[RULE]` Direct string | — |
| Containers & App Services | AKS | Kubernetes Version | `data[].properties.kubernetesVersion` | `aks_clusters.json` | Text | `[WHAT]` Running AKS K8s version (`1.31.x`) `[WHY]` Flags AKS EOL / LTS upgrade urgency `[RULE]` Direct string | SKU & Engine EOL |
| Databases (PaaS) | Database | Engine Version | `data[].properties.version` | `sql_databases.json` | Text | `[WHAT]` SQL / PostgreSQL / MySQL engine version `[WHY]` Managed database EOL tracking `[RULE]` Direct string | SKU & Engine EOL |
| Security & Governance | Key Vault | Purge Protection | `data[].properties.enablePurgeProtection` | `key_vaults.json` | Boolean | `[WHAT]` Prevents permanent deletion of encryption keys `[WHY]` Ransomware & CMK recovery safeguard `[RULE]` Direct boolean | — |
| SKU & Engine EOL | Lifecycle *(External DB)* | AKS / VM SKU Retirement | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Microsoft retirement date `[WHY]` Prevents forced outages on retiring SKUs/K8s versions `[RULE]` Join on `vmSize` / `kubernetesVersion` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: Azure Resource Graph + ARM REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`azure_queries.txt`):** Dynamically synced to selected report sheets (`api_type|output_filename|path_or_kql|optional_bool`):

```text
arm_get|subscriptions.json|/subscriptions?api-version=2022-12-01|false
arg_kql|resource_groups.json|ResourceContainers | where type == 'microsoft.resources/subscriptions/resourcegroups'|false
arg_kql|virtual_machines.json|Resources | where type == 'microsoft.compute/virtualmachines'|false
arg_kql|managed_disks.json|Resources | where type == 'microsoft.compute/disks'|false
arg_kql|storage_accounts.json|Resources | where type == 'microsoft.storage/storageaccounts'|false
arg_kql|vnets_subnets.json|Resources | where type == 'microsoft.network/virtualnetworks'|false
arg_kql|public_ips.json|Resources | where type == 'microsoft.network/publicipaddresses'|false
arg_kql|nsgs.json|Resources | where type == 'microsoft.network/networksecuritygroups'|false
arg_kql|load_balancers.json|Resources | where type in~ ('microsoft.network/loadbalancers', 'microsoft.network/applicationgateways')|true
arg_kql|gateways_vpn_er.json|Resources | where type in~ ('microsoft.network/virtualnetworkgateways', 'microsoft.network/azurefirewalls')|true
arg_kql|sql_databases.json|Resources | where type in~ ('microsoft.sql/servers/databases', 'microsoft.dbforpostgresql/flexibleservers', 'microsoft.dbformysql/flexibleservers')|true
arg_kql|aks_clusters.json|Resources | where type == 'microsoft.containerservice/managedclusters'|true
arg_kql|app_services.json|Resources | where type in~ ('microsoft.web/sites', 'microsoft.web/serverfarms')|true
arg_kql|key_vaults.json|Resources | where type == 'microsoft.keyvault/vaults'|true
cost_post|cost_summary_30d.json|COST_30D_BY_SERVICE|true
```

* **File 2 (`collect_azure_api.py`):**

  * Python 3 stdlib only (`urllib.request`, `urllib.parse`, `ssl`, `json`, `time`, `zipfile`, `getpass`).

  * CLI flags: `--tenant-id <TID>`, `--client-id <CID>`, `--cloud commercial|usgov`, `--queries azure_queries.txt`, `--test` *(authenticates & queries `/subscriptions` only)*.

  * Reads `AZURE_CLIENT_SECRET` from env var or prompt — never hardcodes secrets.

  * Auto-paginates ARG via `$skipToken` (`$top: 1000`, `resultFormat: "objectArray"`), respects `429 Retry-After` backoff and ARG quota headers, logs HTTP `403` on optional Cost Management cleanly into `collection_manifest.json`, writes UTC `collection-date.json`, and zips all outputs into `microsoft_azure_raw_<tenant>_<timestamp>.zip`.

### Method #2: Azure CLI Fallback (`Bash` ONLY)

* **File 1 (`azure_cli_commands.txt`):** `output_filename|az_command`.

* **File 2 (`collect_azure_cli.sh`):** Loops File 1 via `az graph query --first 1000` (with `--skip-token` loop) and `az account list`, saving JSON outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| ----- | ----- | ----- | ----- |
| **1** | **Type A** *(Pagination)* | **Silent 1,000-Row Truncation Without `$skipToken` Loop** | Azure Resource Graph caps every `POST` response at 1,000 records. Always loop `$skipToken` until absent and verify `len(data) == totalRecords`. |
| **2** | **Type C** *(Case Sensitivity)* | **Azure Resource ID Case Mismatches Break Joins** | ARM/ARG returns mixed-case Resource Group names in some fields (`rg-Prod` vs `rg-prod`) when joining `virtual_machines.id` to `managed_disks.managedBy`. Always lowercase Azure Resource IDs before joining! |
| **3** | **Type B** *(Permissions)* | **`Reader` Role Does Not Always Grant Cost Management Access** | Standard `Reader` covers 100% of ARG/ARM infrastructure inventory, but billing endpoints (`/providers/Microsoft.CostManagement/query`) often require **`Cost Management Reader`**. Catch HTTP `403` gracefully. |
| **4** | **Type A** *(VM PowerState)* | **Standard ARM `GET /virtualMachines` Omits Power State** | Querying ARM directly without `?$expand=instanceView` omits whether a VM is running or deallocated. Using **Azure Resource Graph (`properties.extended.instanceView.powerState.displayStatus`)** solves this in one fast query. |
| **5** | **Type D** *(FinOps)* | **Unattached Managed Disks & Orphaned `Basic` Public IPs** | Deleting an Azure VM leaves its OS/Data Managed Disks (`diskState == 'Unattached'`) and Public IPs (`ipConfiguration == null`) billing monthly. Always surface both for instant FinOps savings. |
| **6** | **Type B** *(Throttling)* | **ARG 15-Requests-Per-5-Seconds Burst Quota (`429`)** | Firing rapid back-to-back ARG queries triggers HTTP `429`. Pace requests (`~0.4s`) and honor `Retry-After` / `x-ms-user-quota-resets-after`. |