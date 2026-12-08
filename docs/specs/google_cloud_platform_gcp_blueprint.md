# Device Blueprint: Google Cloud Platform (GCP — Cloud Asset Inventory & REST API)

> **Schema Version:** `1.0` | **Blueprint ID:** `gcp-cloud-infrastructure` | **Domain:** `Cloud, Identity & CMDB`
>
> **Verification Status:** `official-verified` *(Google Cloud Documentation — Cloud Asset Inventory REST API `v1`, Compute Engine / GKE / Cloud SQL / Storage REST APIs, GCP IAM Predefined Roles `roles/cloudasset.viewer` & `roles/viewer`, GKE Release Schedule — verified Dec 2026)*
>
> **Scope:** Single GCP Project OR Organization / Folder Hierarchy *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using Dummy Project `prod-erp-123456`, Org `123456789012`, & RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Cloud, Identity & CMDB`

* **Step 2 — Brand:** `Google Cloud`

* **Step 3 — Deployment / Governance Topology:**

  1. **GCP Organization / Folder Hierarchy (Enterprise Landing Zone):** Organization node (`organizations/123456789012`) containing Folders and Projects. Granting `roles/cloudasset.viewer` at the Organization or Folder level inventories every child project in one API scope.

  2. **Single Standalone GCP Project:** Individual project (`projects/prod-erp-123456`) without an Organization node, queried directly via Service Account or `gcloud` ADC.

  3. **Assured Workloads / Sovereign Controls:** Regulated GCP folders (FedRAMP, IL4, EU Sovereign) using regionalized endpoints and strict VPC Service Controls.

* **Step 4 — Cloud Environment / API Track (Canonical Base + Version Deltas):**

| Cloud / API Track | Status (Dec 2026) | Primary API Endpoints | Auth Mechanism | Version Delta / Lifecycle Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| **GCP Commercial (`googleapis.com`)** *(Canonical Base)* | **Current GA Evergreen** | `https://cloudasset.googleapis.com/v1` + Service APIs (`compute`, `container`, `sqladmin`, `storage`) | OAuth 2.0 Bearer (Workload Identity Federation / Service Account JWT / ADC) | Unified `v1` GA parity across Cloud Asset Inventory, Compute Engine, Persistent Disks, GCS, Cloud SQL, GKE, VPCs, Firewalls, and IAM. | 
| **Assured Workloads / Regionalized Endpoints** | **Active Regulated** | Regionalized `*.rep.googleapis.com` *(where enforced)* | Workload Identity Federation / VPC-SC Authorized SA | Identical JSON schemas; collector must run from a VPC-SC authorized perimeter or regional endpoint. | 
| **Legacy Static Service Account JSON Keys** | **Discouraged Security Pattern** | Same as Commercial | Downloaded `.json` private key | **Amber Security Alert:** Avoid long-lived downloaded SA JSON keys when possible; prefer **Service Account Impersonation** (`--impersonate-service-account`) or **Workload Identity Federation**. | 

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 GCP Cloud Asset Inventory + Service REST APIs (HTTPS TCP 443)`** — *Preferred & fastest method; queries 100% of resources across an Organization, Folder, or Project via `cloudasset.googleapis.com/v1` + targeted Compute/SQL/GKE details.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 Google Cloud CLI (`gcloud` — Bash)`** — *Universal fallback for quick runs on jump hosts or Cloud Shell where `gcloud auth login` / ADC is already active.* -> `mode: two-file-script`, `language: bash` **ONLY**.

  3. **`#3 Google Cloud Console / Cloud Asset Inventory UI (Web UI)`** — *Manual visual verification & CSV/BigQuery export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `google`

* **`cpeProduct`:** `google_cloud_platform` *(Track managed service versions: `gke_kubernetes`, `cloud_sql_postgres`, `cloud_sql_mysql`, `cloud_sql_sqlserver`, `cloud_run_runtime`)*

* **`endoflifeSlug`:** `google-kubernetes-engine` *(on `endoflife.date`)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from GCP:* `projects[].projectId`, `compute[].machineType`, `disks[].type`, `gke[].currentMasterVersion`, `gke[].releaseChannel.channel`, `sql[].databaseVersion`, `buckets[].iamConfiguration`.

  * *Joined from External Master DB:* GKE Standard vs. Extended Support EOL dates, Cloud SQL Database Engine EOL dates, Legacy Compute Machine Family (`n1`/`f1-micro`) modernization flags.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (GCP Global & Regional APIs — What We Query):**

  * **Resource Manager & Cloud Asset Inventory (`cloudasset.googleapis.com`):** Centralized control plane indexing every resource, IAM policy, and metadata record across **Organization → Folders → Projects**.

  * **Service APIs (`compute`, `container`, `sqladmin`, `storage`, `cloudbilling`):** Deep service-specific inventory (Compute Engine `aggregatedList` across all zones in 1 call, GKE node pools, Cloud SQL flags, GCS public-access prevention).

* **Data Plane (Customer Workloads & Data — Never Touched by Collector):**

  * Guest OS inside Compute Engine VMs, objects inside Cloud Storage buckets, rows inside Cloud SQL / Spanner / BigQuery tables, and live packets traversing VPCs and Cloud Load Balancers.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & IAM AUTHENTICATION PLANE ]
  Collector Jump Host (Python REST / Bash gcloud CLI)
        │  HTTPS TCP 443 (OAuth 2.0 Bearer Token — roles/cloudasset.viewer + roles/viewer)
        ▼
  GCP IAM & Resource Manager (Organization -> Folders -> Projects)
    ├── Cloud Asset Inventory API (v1 — Cross-Project Search & Asset List)
    └── IAM Policies (Project/Org Bindings, Service Accounts & Keys)

[ MIDDLE — GLOBAL VPC NETWORKING & COMPUTE PLANE ]
  Global VPC Networks ──► Regional Subnets, Cloud Routers, Cloud NAT, Interconnect / VPN
    ├── VPC Firewall Rules (0.0.0.0/0 Ingress on 22/3389 Audit) & External Static IPs
    └── Compute: Compute Engine VMs (Zone, Machine Type, Status) | GKE Clusters | Cloud Run

[ BOTTOM — STORAGE & MANAGED DATABASE DATA PLANE ]
  Block & Object Storage                              |   Managed Databases
    ├── Persistent Disks (pd-balanced/pd-ssd — Zombie)|     ├── Cloud SQL (Postgres/MySQL/SQL Server)
    ├── Disk Snapshots (Age & Bloat)                  |     └── BigQuery Datasets & Cloud Spanner
    └── Cloud Storage (GCS Buckets — Public Access)

```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: GCP Cloud Asset Inventory + Service REST APIs (Preferred — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://cloudasset.googleapis.com/v1` + `https://compute.googleapis.com/compute/v1` *(Outbound HTTPS only)*

  * **Required Port:** `HTTPS TCP 443` *(Outbound only from Collector Jump Host — zero inbound ports!)*

  * **Least-Privilege Role:** **`roles/cloudasset.viewer`** *(Cloud Asset Viewer)* + **`roles/viewer`** *(Project/Folder Read-Only — or `roles/browser` + service-specific `*.viewer` roles if zero GCS object-read is required)* + optional **`roles/billing.viewer`**

  * **Auth Mechanism:** OAuth 2.0 Bearer Token (`Authorization: Bearer <access_token>`) via **Application Default Credentials (ADC)**, **Service Account Impersonation**, or **Workload Identity Federation**

#### Client Onboarding Steps (Google Cloud Console / `gcloud` — \~3 Minutes)

1. Confirm the **Cloud Asset API** (`cloudasset.googleapis.com`) is enabled on the billing/collector project:
   `gcloud services enable cloudasset.googleapis.com --project=<COLLECTOR_PROJECT_ID>`

2. Create a dedicated read-only Service Account (e.g., `infra-collector-ro@<PROJECT>.iam.gserviceaccount.com`):
   `gcloud iam service-accounts create infra-collector-ro --display-name="InfraCollector Read-Only"`

3. Grant least-privilege read-only roles at the **Organization**, **Folder**, or **Project** scope:

   ```
   gcloud projects add-iam-policy-binding <TARGET_PROJECT_ID> \
     --member="serviceAccount:infra-collector-ro@<PROJECT>.iam.gserviceaccount.com" \
     --role="roles/cloudasset.viewer"
   gcloud projects add-iam-policy-binding <TARGET_PROJECT_ID> \
     --member="serviceAccount:infra-collector-ro@<PROJECT>.iam.gserviceaccount.com" \
     --role="roles/viewer"
   
   ```

   *(Security Note: If the client requires zero read access to Cloud Storage object data, replace `roles/viewer` with `roles/compute.viewer`, `roles/container.viewer`, `roles/cloudsql.viewer`, and `roles/storage.insightsCollectorService` / `cloudasset.viewer`.)*

#### 1-Minute Verification Test (`curl` with `gcloud` Token)

```
# 1. Obtain short-lived OAuth 2.0 Bearer Token via ADC / gcloud
TOKEN=$(gcloud auth print-access-token)

# 2. Verify Cloud Asset Inventory Access (expects HTTP 200 OK JSON)
curl -s -H "Authorization: Bearer ${TOKEN}" \
  "https://cloudasset.googleapis.com/v1/projects/<PROJECT_ID>:searchAllResources?pageSize=5"

```

### Method #2: Google Cloud CLI Fallback (`gcloud` — `Bash` ONLY)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `*.googleapis.com`

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `roles/cloudasset.viewer` + `roles/viewer`

  * **Auth Mechanism:** `gcloud auth login` or `gcloud auth activate-service-account` / `--impersonate-service-account`

* **1-Minute Test:** `gcloud projects list --limit=5 && gcloud asset search-all-resources --scope=projects/<PROJECT_ID> --page-size=5 --format=json`

### Method #3: Google Cloud Console (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://console.cloud.google.com`

  * **Required Port:** `HTTPS TCP 443`

  * **Least-Privilege Role:** `roles/cloudasset.viewer` + `roles/viewer`

  * **Auth Mechanism:** Browser SSO / MFA Login

* **Manual Runbook Checklist:** Open **IAM & Admin → Asset Inventory** (export CSV), **Compute Engine → VM Instances / Disks**, **Cloud SQL**, **Kubernetes Engine**, and **Billing → Reports**.

### Official Documentation Links

* **Google Cloud — Cloud Asset Inventory REST API (`v1`):** `https://cloud.google.com/asset-inventory/docs/reference/rest`

* **Google Cloud — Compute Engine REST API (`aggregatedList`):** `https://cloud.google.com/compute/docs/reference/rest/v1`

* **Google Cloud — IAM Predefined Roles (`cloudasset.viewer`):** `https://cloud.google.com/iam/docs/understanding-roles`

* **Google Cloud — GKE Release Schedule & EOL:** `https://cloud.google.com/kubernetes-engine/docs/release-schedule`

## 4. Verified API Operations, Pagination & Unit Semantics

### Pagination & AggregatedList Rules

* **Pagination (`nextPageToken`):** All GCP `v1` list/search endpoints return `nextPageToken` when more records exist. Loop with `?pageToken=<token>&pageSize=500` until `nextPageToken` is absent.

* **Compute Engine `aggregatedList`:** Unlike AWS (which requires looping every region), GCP Compute Engine supports `/aggregated/instances`, `/aggregated/disks`, and `/aggregated/addresses` — returning **all zones/regions in a project in a single paginated call**!

* **Quota Project Header:** When using user ADC (`gcloud auth application-default login`), include `X-Goog-User-Project: <BILLING_PROJECT_ID>` so Cloud Asset API quota bills cleanly.

### Verified GCP REST API `GET` Endpoints (15 Core Read-Only Endpoints)

| \# | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| 1 | `projects.json` | `GET https://cloudresourcemanager.googleapis.com/v3/projects:search` | Project Summary | `projectId`, `displayName`, `parent` (Org/Folder), `state` (`ACTIVE`), `createTime` | 
| 2 | `asset_inventory_all.json` | `GET https://cloudasset.googleapis.com/v1/{scope}:searchAllResources?pageSize=500` | Project Summary, Cross-Service Index | Unified cross-project inventory (`name`, `assetType`, `project`, `location`, `state`, `labels`, `networkTags`) | 
| 3 | `iam_policies.json` | `GET https://cloudasset.googleapis.com/v1/{scope}:searchAllIamPolicies?pageSize=500` | IAM & Security | Org/Folder/Project IAM bindings (`resource`, `policy.bindings[].role`, `members[]`) | 
| 4 | `compute_instances.json` | `GET https://compute.googleapis.com/compute/v1/projects/{proj}/aggregated/instances` | Compute Engine VMs | `id`, `name`, `zone`, `machineType`, `status` (`RUNNING`/`TERMINATED`), `networkInterfaces[]` (Internal/External IP), `disks[]`, `labels`, `creationTimestamp` | 
| 5 | `persistent_disks.json` | `GET https://compute.googleapis.com/compute/v1/projects/{proj}/aggregated/disks` | Persistent Disks & GCS | `id`, `name`, `zone`, `type` (`pd-balanced`/`pd-ssd`/`hyperdisk-balanced`), **`sizeGb` (String!)**, `status`, **`users[]` (empty = Unattached Zombie Disk!)**, `diskEncryptionKey` | 
| 6 | `disk_snapshots.json` | `GET https://compute.googleapis.com/compute/v1/projects/{proj}/global/snapshots` | Persistent Disks & GCS | `id`, `name`, `sourceDisk`, `diskSizeGb`, `storageBytes` (**Bytes String!**), `creationTimestamp`, `status` | 
| 7 | `gcs_buckets.json` | `GET https://storage.googleapis.com/storage/v1/b?project={proj}` | Persistent Disks & GCS | `name`, `location`, `locationType`, `storageClass`, `iamConfiguration.publicAccessPrevention`, `iamConfiguration.uniformBucketLevelAccess.enabled`, `versioning.enabled` | 
| 8 | `gke_clusters.json` | `GET https://container.googleapis.com/v1/projects/{proj}/locations/-/clusters` | GKE & Serverless | `name`, `location`, `currentMasterVersion`, `releaseChannel.channel`, `status`, `currentNodeCount`, `network`, `subnetwork`, `privateClusterConfig` | 
| 9 | `cloud_sql.json` | `GET https://sqladmin.googleapis.com/v1/projects/{proj}/instances` | Cloud SQL Databases | `name`, `region`, `databaseVersion` (`POSTGRES_15`, `MYSQL_8_0`), `state`, `settings.tier`, `settings.availabilityType` (`REGIONAL`/`ZONAL`), `settings.dataDiskSizeGb`, `settings.ipConfiguration.ipv4Enabled` | 
| 10 | `vpcs.json` | `GET https://compute.googleapis.com/compute/v1/projects/{proj}/global/networks` | VPC Networking & Firewalls | `id`, `name`, `autoCreateSubnetworks`, `routingConfig.routingMode`, `peerings[]` | 
| 11 | `subnets.json` | `GET https://compute.googleapis.com/compute/v1/projects/{proj}/aggregated/subnetworks` | VPC Networking & Firewalls | `name`, `region`, `network`, `ipCidrRange`, `privateIpGoogleAccess` | 
| 12 | `firewalls.json` | `GET https://compute.googleapis.com/compute/v1/projects/{proj}/global/firewalls` | VPC Networking & Firewalls | `name`, `network`, `direction` (`INGRESS`/`EGRESS`), `disabled`, `sourceRanges[]` (flags `0.0.0.0/0` on `22`/`3389`!), `allowed[]`, `targetTags[]` | 
| 13 | `external_addresses.json` | `GET https://compute.googleapis.com/compute/v1/projects/{proj}/aggregated/addresses` | VPC Networking & Firewalls | Static IPs (`name`, `address`, `addressType` \[`EXTERNAL`/`INTERNAL`\], **`status` \[`RESERVED` = Unused Static IP billing hourly! vs `IN_USE`\]**) | 
| 14 | `service_accounts.json` | `GET https://iam.googleapis.com/v1/projects/{proj}/serviceAccounts` | IAM & Security | `email`, `uniqueId`, `displayName`, `disabled` | 
| 15 | `billing_info.json` | `GET https://cloudbilling.googleapis.com/v1/projects/{proj}/billingInfo` | Project Summary | `billingAccountName`, `billingEnabled` *(handle HTTP 403 gracefully if `roles/billing.viewer` absent)* | 

### Unit Semantics Reference

* **GCP 64-Bit Integer Strings:** GCP JSON APIs serialize 64-bit numbers (`sizeGb`, `storageBytes`, `id`) as **JSON strings** (`"500"`, `"107374182400"`). Always cast to integer before math!

* **Disks & Cloud SQL (`sizeGb`, `dataDiskSizeGb`):** Returned in **GB** (string).

* **Snapshots (`storageBytes`):** Returned in raw **Bytes** (string; divide by $1024^3$ for GiB).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Google Cloud REST API `v1` schemas using dummy Project `prod-erp-123456` and RFC 5737 test IP `192.0.2.65`.

### `persistent_disks.json` (Compute `aggregated/disks` — Showing Attached + Zombie Unattached Disk)

```json
{
  "items": {
    "zones/us-central1-a": {
      "disks": [
        {
          "id": "1000000000000000001",
          "name": "vm-erp-app-01-boot",
          "zone": "https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a",
          "type": "https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a/diskTypes/pd-balanced",
          "sizeGb": "200",
          "status": "READY",
          "users": [
            "https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a/instances/vm-erp-app-01"
          ]
        },
        {
          "id": "1000000000000000009",
          "name": "old-data-disk-orphan",
          "zone": "https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a",
          "type": "https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a/diskTypes/pd-ssd",
          "sizeGb": "500",
          "status": "READY"
        }
      ]
    }
  }
}
```

### Edge Case — `error_403_api_disabled.json` (Expected HTTP `403` When a Service API Like `sqladmin` or `container` Is Not Enabled in a Project)

```json
{
  "error": {
    "code": 403,
    "message": "Cloud SQL Admin API has not been used in project prod-erp-123456 before or it is disabled.",
    "status": "PERMISSION_DENIED"
  }
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    PRJ(("Project Summary\n[PK: projectId]\nprojects.json + billing_info.json"))
    CAI(("Cloud Asset Index\n[FK: project]\nasset_inventory_all.json"))
    IAM(("IAM & Security\n[FK: project]\niam_policies.json + service_accounts.json"))
    EOL(("GKE & SQL EOL\n[Master DB: currentMasterVersion + databaseVersion]"))

    VPC(("VPC Networking & Firewalls\n[PK: name / FK: project]\nvpcs.json + subnets.json + firewalls.json + external_addresses.json"))
    VM(("Compute Engine VMs\n[PK: id / FK: project, network]\ncompute_instances.json"))
    DSK(("Persistent Disks & GCS\n[PK: id / name / FK: users[]]\npersistent_disks.json + disk_snapshots.json + gcs_buckets.json"))
    GKE(("GKE Clusters\n[PK: name / FK: network]\ngke_clusters.json"))
    SQL(("Cloud SQL Databases\n[PK: name / FK: project]\ncloud_sql.json"))

    PRJ -->|projectId| CAI
    PRJ -->|projectId| IAM
    PRJ -->|projectId| VPC
    PRJ -->|projectId| VM
    PRJ -->|projectId| DSK
    PRJ -->|projectId| GKE
    PRJ -->|projectId| SQL

    VPC -->|network| VM
    VPC -->|network| GKE
    VM -->|users[]| DSK
    GKE -.->|currentMasterVersion| EOL
    SQL -.->|databaseVersion| EOL
```

**Core Join Keys:**

* `projects.projectId` → Root Hub Key across all sheets.

* `compute_instances.selfLink` ↔ `persistent_disks.users[]`.

* `vpcs.selfLink` ↔ `subnets.network` ↔ `firewalls.network` ↔ `compute_instances.networkInterfaces[].network`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| Project Summary | Identity | Project ID | `projects[].projectId` | `projects.json` | Text | `[WHAT]` Unique GCP project identifier `[WHY]` Primary cloud root & billing boundary `[RULE]` Direct string | — | 
| Project Summary | Billing | Billing Enabled | `billingEnabled` | `billing_info.json` | Boolean | `[WHAT]` Whether project is linked to an active billing account `[WHY]` Identifies active vs dormant projects `[RULE]` Direct boolean | — | 
| Compute Engine VMs | Identity | VM Name | `items.*.instances[].name` | `compute_instances.json` | Text | `[WHAT]` Compute Engine VM name `[WHY]` Workload & migration tracking `[RULE]` Direct string | Persistent Disks & GCS | 
| Compute Engine VMs | Sizing | Machine Type | `items.*.instances[].machineType` | `compute_instances.json` | Text | `[WHAT]` GCP SKU (`n2-standard-4`, `e2-medium`) `[WHY]` FinOps modernization (flag legacy `n1`/`f1`) `[RULE]` Extract trailing segment after `/machineTypes/` | — | 
| Compute Engine VMs | State | VM Status | `items.*.instances[].status` | `compute_instances.json` | Status | `[WHAT]` `RUNNING` / `TERMINATED` / `SUSPENDED` `[WHY]` Identifies stopped VMs still paying for disks `[RULE]` Direct enum | — | 
| Persistent Disks & GCS | Disk | Disk Type | `items.*.disks[].type` | `persistent_disks.json` | Text | `[WHAT]` `pd-balanced` / `pd-ssd` / `pd-standard` / `hyperdisk-balanced` `[WHY]` Storage tier & cost audit `[RULE]` Extract trailing segment after `/diskTypes/` | — | 
| Persistent Disks & GCS | Capacity | Disk Size (GB) | `items.*.disks[].sizeGb` | `persistent_disks.json` | GB (String->Int) | `[WHAT]` Provisioned persistent disk size `[WHY]` Cloud block storage sizing `[RULE]` Cast numeric string to integer GB | — | 
| Persistent Disks & GCS | FinOps | Attached Users | `items.*.disks[].users` | `persistent_disks.json` | Array | `[WHAT]` VMs currently mounting this disk `[WHY]` Null/empty `users` = Orphaned "Zombie" disk wasting spend `[RULE]` Empty/absent = Unattached | — | 
| Persistent Disks & GCS | GCS Security | Public Access Prevention | `items[].iamConfiguration.publicAccessPrevention` | `gcs_buckets.json` | Status | `[WHAT]` `enforced` vs `inherited` `[WHY]` #1 GCS data-leak security check `[RULE]` Direct enum | — | 
| GKE & Serverless | GKE | Kubernetes Version | `clusters[].currentMasterVersion` | `gke_clusters.json` | Text | `[WHAT]` Running GKE control-plane version `[WHY]` Flags GKE Standard/Extended Support EOL `[RULE]` Direct string | GKE & SQL EOL | 
| Cloud SQL Databases | Database | Engine Version | `items[].databaseVersion` | `cloud_sql.json` | Text | `[WHAT]` `POSTGRES_15`, `MYSQL_8_0`, `SQLSERVER_2022_STANDARD` `[WHY]` Managed database EOL tracking `[RULE]` Direct string | GKE & SQL EOL | 
| Cloud SQL Databases | Security | Public IPv4 Enabled | `items[].settings.ipConfiguration.ipv4Enabled` | `cloud_sql.json` | Boolean | `[WHAT]` Whether Cloud SQL has a public IPv4 address `[WHY]` High-severity security finding if `true` `[RULE]` Direct boolean | — | 
| VPC Networking & Firewalls | FinOps | Static IP Status | `items.*.addresses[].status` | `external_addresses.json` | Status | `[WHAT]` `IN_USE` vs `RESERVED` `[WHY]` `RESERVED` external IP = Unused static IP incurring hourly GCP charges `[RULE]` Direct enum | — | 
| GKE & SQL EOL | Lifecycle *(External DB)* | GKE / Cloud SQL EOL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Google Cloud EOL date `[WHY]` Prevents forced upgrades or Extended Support fees `[RULE]` Join on `currentMasterVersion` / `databaseVersion` | — | 

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: GCP Cloud Asset Inventory + Service REST APIs (`Python 3` ONLY)

* **File 1 (`gcp_endpoints.txt`):** Dynamically synced to selected report sheets (`scope|output_filename|url_template|optional_bool`):

```text
global|projects.json|https://cloudresourcemanager.googleapis.com/v3/projects:search|false
scope|asset_inventory_all.json|https://cloudasset.googleapis.com/v1/{SCOPE}:searchAllResources?pageSize=500|false
scope|iam_policies.json|https://cloudasset.googleapis.com/v1/{SCOPE}:searchAllIamPolicies?pageSize=500|true
project|compute_instances.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/aggregated/instances|true
project|persistent_disks.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/aggregated/disks|true
project|disk_snapshots.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/global/snapshots|true
project|gcs_buckets.json|https://storage.googleapis.com/storage/v1/b?project={PROJ}|true
project|gke_clusters.json|https://container.googleapis.com/v1/projects/{PROJ}/locations/-/clusters|true
project|cloud_sql.json|https://sqladmin.googleapis.com/v1/projects/{PROJ}/instances|true
project|vpcs.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/global/networks|true
project|subnets.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/aggregated/subnetworks|true
project|firewalls.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/global/firewalls|true
project|external_addresses.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/aggregated/addresses|true
project|service_accounts.json|https://iam.googleapis.com/v1/projects/{PROJ}/serviceAccounts|true
project|billing_info.json|https://cloudbilling.googleapis.com/v1/projects/{PROJ}/billingInfo|true
```

* **File 2 (`collect_gcp_api.py`):**

  * Uses Python 3 stdlib (`urllib.request`, `json`, `zipfile`, `subprocess` for `gcloud auth print-access-token` or `google.auth` ADC).

  * CLI flags: `--scope projects/<ID>|organizations/<ID>`, `--quota-project <ID>`, `--endpoints gcp_endpoints.txt`, `--test` *(queries `projects:search` + 5-item `searchAllResources` only)*.

  * Auto-paginates `nextPageToken`, gracefully logs HTTP `403` (`API not enabled in project`) into `collection_manifest.json` without aborting, writes UTC `collection-date.json`, and zips all outputs into `gcp_raw_<scope>_<timestamp>.zip`.

### Method #2: Google Cloud CLI Fallback (`Bash` ONLY)

* **File 1 (`gcp_cli_commands.txt`):** `output_filename|gcloud_command`.

* **File 2 (`collect_gcp_cli.sh`):** Loops File 1 via `gcloud ... --format=json`, saving JSON outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail | 
| ----- | ----- | ----- | ----- | 
| **1** | **Type B** *(API Disabled)* | **Per-Project Service APIs Return HTTP `403` When Unused** | If a project has never enabled `sqladmin.googleapis.com` or `container.googleapis.com`, calling those endpoints returns HTTP `403 PERMISSION_DENIED`. Mark service APIs as optional so disabled APIs log cleanly as "0 resources / API not enabled". | 
| **2** | **Type C** *(Data Types)* | **64-Bit Capacities & IDs Returned as JSON Strings** | GCP serializes `sizeGb`, `storageBytes`, and numeric `id` fields as **strings** (`"500"`). Cast to integer before summing capacities. | 
| **3** | **Type A** *(Pagination)* | **Truncated Results Without `nextPageToken` Loop** | Both `searchAllResources` and Compute `aggregatedList` paginate via `nextPageToken`. Always loop until `nextPageToken` is absent. | 
| **4** | **Type C** *(URL Strings)* | **Machine Types, Zones & Disk Types Returned as Full Resource URLs** | `machineType` returns `https://www.googleapis.com/compute/v1/.../machineTypes/n2-standard-4`. Extract the final path segment after `/` for clean reporting. | 
| **5** | **Type D** *(FinOps)* | **Unattached Persistent Disks (`users` Absent) & `RESERVED` Static IPs** | GCP bills monthly for unattached Persistent Disks and hourly for unused (`status == "RESERVED"`) external static IPs. Always surface both for instant FinOps savings. | 
| **6** | **Type B** *(Quota Project)* | **Missing `X-Goog-User-Project` Header on User ADC Calls** | Calling `cloudasset.googleapis.com` with user ADC credentials without `X-Goog-User-Project` returns HTTP `403`. Always pass `--quota-project`. | 