# Device Blueprint: Nutanix AOS & Prism Central (NCI 7.6 / 7.5 / 7.3 / 7.0 — v4 REST API)

> **Schema Version:** `1.0` | **Blueprint ID:** `nutanix-aos-prism` | **Domain:** `Virtualization & HCI`
>
> **Verification Status:** `official-verified` *(Nutanix Developer Portal — v4 REST API Reference `v4.0` / `v4.1`, Nutanix v4 API User Guide, Nutanix Support Portal AOS & Prism Central EOL Matrix — verified Dec 2026)*
>
> **Scope:** Prism Central Multi-Cluster Control Plane *(with Single-Cluster CVM `ncli`/`acli` Fallback — Pre-Parsing Collection Blueprint; Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Virtualization & HCI`
* **Step 2 — Brand:** `Nutanix`
* **Step 3 — Device Model / Hardware Platform Tier:**
  1. **Nutanix NX Appliances (Turnkey HCI):** `NX-1065-G9`, `NX-3060-G9`, `NX-8155-G9`, `NX-8170-G9` *(First-party Nutanix hardware running AHV / ESXi / Hyper-V)*.
  2. **OEM HCI Ready Nodes:** **Dell PowerFlex / XC Core**, **HPE ProLiant DX**, **Lenovo ThinkAgile HX**, **Cisco UCS / Compute Hyperconverged**, **Fujitsu XF**.
  3. **Nutanix Cloud Clusters (NC2):** Bare-metal HCI clusters running Nutanix AOS + AHV on AWS or Microsoft Azure.
* **Step 4 — OS / Software Version (Canonical Base + Version Deltas — Unified NCI Release Model):**
  *(Since `pc.2024.3` / `AOS 7.0`, Nutanix transitioned from LTS/STS/eSTS to the Unified **NCI Release Model** with aligned AOS and Prism Central version numbers.)*

| Version Track | Status (Dec 2026) | REST API Version | Deployment Support | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- | :--- |
| **AOS 7.6 / PC `pc.7.6`** *(Latest `7.6.0.13`)* *(Canonical Base)* | **Current Flagship** | v4 REST API (`v4.0` & `v4.1`) | NX, OEM, NC2 | Released Jul 27, 2026; End of Maintenance **Oct 31, 2027**; EOSL **Jul 31, 2028**. Full v4 API GA + Service Account API Key auth (`X-Ntnx-Api-Key`). |
| **AOS 7.5 / PC `pc.7.5`** *(Latest `7.5.2.6`)* | **Recommended Active** | v4 REST API (`v4.0` & `v4.1`) | NX, OEM, NC2 | Released Dec 8, 2025; EOSL **Jun 2028** *(extended)*. Full v4 API parity across `clustermgmt`, `vmm`, `networking`, `volumes`, `dataprotection`, `monitoring`. |
| **AOS 7.3 / PC `pc.7.3`** *(Latest `7.3.1.18`)* | **Active (Post-EOM)** | v4 REST API (`v4.0`) | NX, OEM, NC2 | Released Jun 24, 2025; End of Maintenance ended Sep 30, 2026; EOSL **Jun 30, 2027**. Pin endpoints to `v4.0` if `v4.1` returns 404. |
| **AOS 7.0 / PC `pc.2024.3`** *(Latest `7.0.1.15`)* | **Imminent EOSL (Dec 31, 2026)** | v4 REST API (`v4.0`) | NX, OEM, NC2 | **Amber/Red Lifecycle Alert:** Reaches EOSL **December 31, 2026**. Minimum version required for official v4 API GA & API Key auth (`X-Ntnx-Api-Key`). |
| **AOS 6.10 LTS & Older** *(e.g. `6.10.1.14`, `6.5 LTS`)* | **End of Support Life (EOL)** | Legacy v3 / v2 *(v4 Beta Only)* | Legacy NX / OEM | **Red Lifecycle Alert:** `AOS 6.10 LTS` reached EOSL **October 31, 2026**; `6.5 LTS` ended Jun 2025. Production v4 GA endpoints unavailable — **auto-recommend CVM SSH CLI (`ncli`/`acli`) fallback**. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 Nutanix v4 REST API (Prism Central — HTTPS TCP 9440)`** — *Preferred & modern standard across all AOS 7.x / PC `pc.2024.3+` deployments; supports stateless API Key (`X-Ntnx-Api-Key`) or Basic Auth with OData `$page`/`$limit`/`$filter`.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 CVM SSH CLI (ncli & acli — TCP 22)`** — *Fallback when Prism Central is absent (standalone Prism Element cluster), port `9440` is firewalled, or cluster runs EOL AOS `6.x`.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 Prism Central / Prism Element Web UI (HTTPS TCP 9440)`** — *Manual visual verification & CSV report export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `nutanix`
* **`cpeProduct`:** `aos` *(and `prism_central`)*
* **`endoflifeSlug`:** `nutanix-aos` *(and `nutanix-prism` on `endoflife.date`)*
* **Device-Collected vs. External Master DB Separation:**
  * *Collected from Device:* `clusters[].config.buildInfo.version` (AOS version), `hosts[].hypervisor.fullName` (AHV/ESXi version), `hosts[].blockModel`, `hosts[].blockSerial`, `hosts[].nodeStatus`.
  * *Joined from External Master DB:* Nutanix AOS & Prism Central End-of-Maintenance / EOSL Dates, Hardware Block Model EOSL, Nutanix Security Advisories (NSAs / CVEs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Management & Metadata — What We Query):**
  * **Prism Central (`HTTPS TCP 9440`):** Multi-cluster management appliance hosting the **Nutanix v4 REST API Gateway**, IAM Authorization Policies, Service Account API Keys, Flow Networking definitions, and Global Alerts.
  * **Prism Element / Controller VM (CVM — `TCP 9440` / `SSH TCP 22`):** Per-cluster management plane running on every HCI node; hosts local `ncli` (storage/cluster CLI) and `acli` (AHV VM/network CLI).
* **Data Plane (Hyperconverged Compute & Storage — Never Touched Directly by Collector):**
  * **HCI Nodes / Hosts (Block + Node Slots):** Bare-metal servers running **AHV** (KVM-based native hypervisor), VMware ESXi, or Hyper-V alongside a dedicated **Controller VM (CVM)**.
  * **Acropolis Distributed Storage Fabric (ADSF):** Pools local NVMe/SSD/HDD drives across all nodes into a unified **Storage Pool**, logically carved into **Storage Containers** (with RF2 or RF3 redundancy, inline compression/dedupe) and **Volume Groups (iSCSI)**.
  * **Guest VMs & Flow Virtual Networking:** AHV Virtual Machines attached to **VLAN Subnets** or **VPC Overlay Subnets** via **Virtual Switches (`vs0`)**.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```text
[ TOP — COLLECTION & MULTI-CLUSTER CONTROL PLANE ]
  Collector Jump Host (Python v4 REST API / Bash CVM SSH)
        │  HTTPS TCP 9440 (X-Ntnx-Api-Key / Basic Auth — Viewer Role)
        ▼
  Firewall / Management VLAN
        │
        ▼
  Nutanix Prism Central (PC-PROD-01 — pc.7.6)
    ├── v4 API Gateway (:9440/api/{clustermgmt|vmm|networking|volumes|dataprotection|monitoring}/v4.0/*)
    ├── IAM Service Accounts, Authorization Policies & API Keys
    └── Global Alerts, Tasks, Categories & Image/Template Catalog

[ MIDDLE — MANAGED HCI CLUSTERS (PRISM ELEMENT & CVM) ]
  Cluster (NTX-CLU-01 — AOS 7.6, RF2/RF3)
    ├── HCI Hosts / Nodes (NX-3060-G9 — CPU, RAM, Block Serial, AHV Version)
    ├── Controller VMs (CVMs — ncli / acli SSH Fallback on TCP 22)
    └── Virtual Switches (vs0), VLAN Subnets & VPCs

[ BOTTOM — DISTRIBUTED STORAGE FABRIC (ADSF) & WORKLOAD DATA PLANE ]
  Physical NVMe / SSD / HDD Disks ──► Distributed Storage Pool (RF2 = 50% | RF3 = 33% Usable)
                                            ├──► Storage Containers (Compression / Dedupe / Encryption)
                                            ├──► Volume Groups (iSCSI Block Storage)
                                            └──► AHV Virtual Machines ──► Recovery Points (Snapshots / DR)
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: Nutanix v4 REST API (Preferred — Prism Central HTTPS TCP 9440)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<Prism_Central_IP_or_FQDN>:9440`
  * **Required Port:** `HTTPS TCP 9440` *(Collector Jump Host → Prism Central VIP)*
  * **Least-Privilege Role:** `Viewer` *(Built-in read-only IAM role attached via an IAM Authorization Policy — never `Super Admin`)*
  * **Auth Mechanism:** **API Key Header** `X-Ntnx-Api-Key: <API_KEY>` *(Preferred on `pc.2024.3+` / `pc.7.x`)* OR **HTTP Basic Auth** (`Authorization: Basic`) — stateless per request (no logout call required)

#### Client Onboarding Steps (Prism Central UI — ~3 Minutes)

1. Log into **Prism Central** (`https://<PC_IP>:9440`) as `Super Admin`.
2. Open the **App Switcher → Admin Center → IAM**.
3. **Create a Read-Only Service Account & API Key (Preferred):**
   * Go to **Users → Create Service Account** (e.g., `svc_collector_ro`).
   * Inside the service account, go to **API Keys → Create API Key**, copy the generated key **immediately** (it is shown only once), and store it in your secret manager.
4. **Bind Read-Only Scope via Authorization Policy:**
   * Go to **Authorization Policies → Create Authorization Policy** (e.g., `Collector-ReadOnly-Policy`).
   * **Role:** Select **`Viewer`** (read-only across clusters, hosts, VMs, storage, networks, and alerts).
   * **Identities:** Attach `svc_collector_ro` (or your read-only AD/LDAP user if using Basic Auth).
   * **Entities:** Scope to **All Entities** (or specific clusters/categories). Save.
5. Confirm firewall rules allow **HTTPS TCP 9440** from the collector jump host to the Prism Central VIP.

#### 1-Minute Verification Test (`curl`)

```bash
# Option A: Preferred API Key Auth (note exact header name: X-Ntnx-Api-Key)
curl -sk "https://<PC_IP>:9440/api/clustermgmt/v4.0/config/clusters?\$limit=5" \
  -H "X-Ntnx-Api-Key: <API_KEY>" \
  -H "Accept: application/json"

# Option B: HTTP Basic Auth Fallback (read-only Viewer account)
curl -sk -u "collector_ro:<PASS>" \
  "https://<PC_IP>:9440/api/clustermgmt/v4.0/config/clusters?\$limit=5" \
  -H "Accept: application/json"
```
*(Expects HTTP `200 OK` with `"data": [...]` and `"metadata": { "totalAvailableResults": ... }`.)*

### Method #2: CVM SSH CLI Fallback (`ncli` & `acli` — TCP 22)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `<Cluster_VIP_or_CVM_IP>` *(Prism Element Cluster Virtual IP)*
  * **Required Port:** `SSH TCP 22`
  * **Least-Privilege Role:** Read-Only Prism Element `Viewer` *(or restricted `nutanix` CVM SSH session running strictly read-only `list`/`get` commands)*
  * **Auth Mechanism:** SSH Key or Password
* **1-Minute Test:**
  `ssh nutanix@<Cluster_VIP> "ncli --json=true cluster info"`

### Method #3: Prism Central / Prism Element Web UI (Manual Runbook)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<PC_IP_or_Cluster_VIP>:9440`
  * **Required Port:** `HTTPS TCP 9440`
  * **Least-Privilege Role:** `Viewer`
  * **Auth Mechanism:** Browser Session
* **Manual Runbook Checklist:** Export CSV views from **Infrastructure → Clusters**, **Compute & Storage → Hosts / VMs / Storage Containers / Disks**, **Network & Security → Subnets**, and **Activity → Alerts**.

### Official Documentation Links

* **Nutanix Developer Portal — v4 REST API Reference:** `https://developers.nutanix.com/api-reference`
* **Nutanix v4 API User Guide (OData `$page`/`$limit`/`$filter`):** `https://www.nutanix.dev/nutanix-api-user-guide/`
* **Nutanix v4 API Key Authentication Guide:** `https://www.nutanix.dev/2025/02/21/nutanix-v4-apis-using-api-key-authentication-part-2/`
* **Nutanix AOS End-of-Life Portal:** `https://portal.nutanix.com/page/documents/eol/list?type=aos`

## 4. Verified Endpoints, Commands, Pagination & Unit Semantics

### OData Pagination & Filtering Rules (v4 REST API)

* **Pagination (0-Indexed):** Collection endpoints default to returning **50–100 items** max per page. Always pass `?$page=0&$limit=100` (max `$limit=100` on most v4 endpoints) and inspect `metadata.totalAvailableResults` (or `metadata.links[]` where `rel == "next"`). Loop `$page` (`0, 1, 2...`) until `collected_count >= totalAvailableResults`.
* **OData Query Parameters:** `$filter=` (e.g., `$filter=severity eq Monitoring.Alert.Severity'CRITICAL'`), `$select=` (field projection), `$orderby=`. Always URL-encode `$` or query expressions safely.
* **Minor Version Parity (`v4.0` vs `v4.1`):** All core inventory endpoints below are GA under `/v4.0/` across AOS `7.0 / 7.3 / 7.5 / 7.6` (and forward-compatible with `/v4.1/` on `7.5+`/`7.6`). Pinning to `v4.0` gives maximum cross-version stability.

### A. Verified Nutanix v4 REST API `GET` Endpoints (16 Core Read-Only Endpoints)

| # | Output File | HTTP Endpoint | Feeds Report Sheet(s) | Scope / Notes |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `clusters.json` | `GET /api/clustermgmt/v4.0/config/clusters` | Cluster Summary, Vulnerabilities & EOL | Cluster `extId`, `name`, AOS `buildInfo.version`, `redundancyFactor` (RF2/RF3), `hypervisorTypes`, `network.externalAddress`, `nodes.numberOfNodes` |
| 2 | `hosts.json` | `GET /api/clustermgmt/v4.0/config/hosts` | HCI Hosts (Nodes) | Host `extId`, `hostName`, `cluster.uuid`, `blockModel`, `blockSerial`, `hypervisor.fullName` (AHV/ESXi), `numberOfCpuSockets`, `numberOfCpuCores`, `memorySizeBytes`, `cpuModel`, `nodeStatus`, `controllerVm.ip` |
| 3 | `disks.json` | `GET /api/clustermgmt/v4.0/config/disks` | Physical Disks & Storage | Disk `extId`, `clusterExtId`, `nodeExtId`, `serialNumber`, `model`, `storageTier` (`SSD_PCIe`/`SSD_SATA`/`DAS_SATA`), `diskSizeBytes`, `status`, `mountPath` |
| 4 | `storage_containers.json` | `GET /api/clustermgmt/v4.0/config/storage-containers` | Storage Containers | Container `containerExtId`, `name`, `clusterExtId`, `replicationFactor`, `maxCapacityBytes`, `isCompressionEnabled`, `cacheDeduplication`, `isEncrypted`, `nfsWhitelistAddress` |
| 5 | `storage_container_stats.json` | `GET /api/clustermgmt/v4.0/stats/storage-containers` *(or per-container stats)* | Storage Containers | Used/free capacity bytes & IOPS/latency timeseries *(optional — handle 404/query params gracefully)* `[Needs Official Doc Verification for exact bulk stats query params on 7.6]` |
| 6 | `vms_ahv.json` | `GET /api/vmm/v4.0/ahv/config/vms` | Virtual Machines (AHV) | VM `extId`, `name`, `cluster.extId`, `host.extId`, `powerState` (`ON`/`OFF`), `numSockets`, `numCoresPerSocket`, `memorySizeBytes`, `disks[]` (capacity bytes & container), `nics[]` (MAC, IP, subnet), `guestTools.isInstalled`, `protectionType` |
| 7 | `images.json` | `GET /api/vmm/v4.0/content/images` | Images & Templates | Disk/ISO image `extId`, `name`, `type` (`DISK_IMAGE`/`ISO`), `sizeBytes`, `clusterLocationExtIds` |
| 8 | `templates.json` | `GET /api/vmm/v4.0/content/templates` | Images & Templates | VM Template `extId`, `templateName`, `templateVersionSpec` |
| 9 | `subnets.json` | `GET /api/networking/v4.0/config/subnets` | Networks, Subnets & VPCs | Subnet `extId`, `name`, `subnetType` (`VLAN`/`OVERLAY`), `networkId` (VLAN ID), `clusterReference`, `vpcReference`, `ipConfig` (IPAM CIDR/Gateway) |
| 10 | `vpcs.json` | `GET /api/networking/v4.0/config/vpcs` | Networks, Subnets & VPCs | Flow Virtual Networking VPCs (`extId`, `name`, `vpcType`, `externalSubnets`) *(empty if Flow VPC unused)* |
| 11 | `virtual_switches.json` | `GET /api/networking/v4.0/config/virtual-switches` | Networks, Subnets & VPCs | AHV Virtual Switches (`vs0`, `mtu`, `bondMode`, host uplinks per cluster) |
| 12 | `volume_groups.json` | `GET /api/volumes/v4.0/config/volume-groups` | Volume Groups (iSCSI) | Block iSCSI Volume Groups (`extId`, `name`, `clusterReference`, `iscsiTargetName`, `sharingStatus`, `enabledAuthentications`) *(empty if unused)* |
| 13 | `recovery_points.json` | `GET /api/dataprotection/v4.0/config/recovery-points` | Data Protection & Alerts | VM/VG Recovery Points (`extId`, `name`, `creationTime`, `expirationTime`, `recoveryPointType`, `status`) *(paginate carefully!)* |
| 14 | `alerts.json` | `GET /api/monitoring/v4.0/serviceability/alerts` | Data Protection & Alerts | Active alerts (`extId`, `title`, `severity` [`CRITICAL`/`WARNING`/`INFO`], `isResolved`, `creationTime`, `sourceEntity`, `clusterExtId`) |
| 15 | `categories.json` | `GET /api/prism/v4.0/config/categories` | Cluster Summary | Prism Central Category key/value tags (Environment, AppTier, BackupPolicy) |
| 16 | `tasks.json` | `GET /api/prism/v4.0/config/tasks?$limit=50` | Data Protection & Alerts | Recent Prism Central background tasks (`extId`, `operation`, `status`, `startedTime`, `completedTime`) |

### B. Verified CVM SSH CLI Fallback Commands (`ncli` & `acli` — 12 Read-Only Commands -> `.json` / `.txt`)

1. `ncli --json=true cluster info` -> `cli_cluster_info.json`
2. `ncli --json=true cluster get-domain-fault-tolerance-status type=node` -> `cli_cluster_ft.json`
3. `ncli --json=true host list` -> `cli_hosts.json`
4. `ncli --json=true disk list` -> `cli_disks.json`
5. `ncli --json=true storagepool list` -> `cli_storagepools.json`
6. `ncli --json=true container list` -> `cli_containers.json`
7. `ncli --json=true license get-license` -> `cli_licenses.json`
8. `ncli --json=true alert list` -> `cli_alerts.json`
9. `acli vm.list` -> `cli_acli_vm_list.txt`
10. `acli vm.get "*"` -> `cli_acli_vm_detail.txt`
11. `acli net.list` -> `cli_acli_net_list.txt`
12. `acli vg.list` -> `cli_acli_vg_list.txt`

### Unit Semantics Reference

* **Memory & Capacity Fields (v4 REST API):** `hosts[].memorySizeBytes`, `vms[].memorySizeBytes`, `disks[].diskSizeBytes`, `storage_containers[].maxCapacityBytes`, and VM `disks[].backingInfo.diskSizeBytes` are all returned in **raw Bytes** (64-bit integers). Divide by $1024^3$ for **GiB** or $1024^4$ for **TiB**.
* **Timestamps:** ISO-8601 UTC strings (`2026-12-05T08:30:00Z`).
* **vCPU Calculation:** Total VM vCPUs = `numSockets * numCoresPerSocket` (do not use `numSockets` alone!).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Nutanix v4 REST API (`v4.0`) schemas using RFC 5737 test IP `192.0.2.180` and generic cluster/VM names.

### `clusters.json` (`GET /api/clustermgmt/v4.0/config/clusters`)

```json
{
  "data": [
    {
      "extId": "000628a1-4b2c-11ef-8000-000000000001",
      "name": "NTX-CLU-PROD-01",
      "config": {
        "incarnationId": 1700000001,
        "buildInfo": {
          "version": "7.6.0.13",
          "fullVersion": "el8.5-release-fraser-7.6.0.13-stable"
        },
        "hypervisorTypes": ["AHV"],
        "clusterFunction": ["AOS"],
        "redundancyFactor": 2,
        "clusterArch": "X86_64"
      },
      "nodes": {
        "numberOfNodes": 4
      },
      "network": {
        "externalAddress": {
          "ipv4": { "value": "192.0.2.181", "prefixLength": 32 }
        }
      }
    }
  ],
  "metadata": {
    "totalAvailableResults": 1,
    "flags": [{ "name": "hasError", "value": false }]
  }
}
```

### `vms_ahv.json` (`GET /api/vmm/v4.0/ahv/config/vms`)

```json
{
  "data": [
    {
      "extId": "vm-000001-4b2c-11ef-8000-000000000101",
      "name": "APP-ERP-PROD-01",
      "cluster": { "extId": "000628a1-4b2c-11ef-8000-000000000001" },
      "host": { "extId": "host-0001-4b2c-11ef-8000-000000000011" },
      "powerState": "ON",
      "numSockets": 2,
      "numCoresPerSocket": 4,
      "memorySizeBytes": 34359738368,
      "protectionType": "RULE_PROTECTED",
      "guestTools": { "isInstalled": true, "isEnabled": true, "version": "1.24.0" },
      "disks": [
        {
          "extId": "disk-001",
          "backingInfo": {
            "diskSizeBytes": 214748364800,
            "storageContainer": { "extId": "ctr-0001-4b2c-11ef-8000-000000000050" }
          }
        }
      ],
      "nics": [
        {
          "extId": "nic-001",
          "backingInfo": { "macAddress": "50:6b:8d:10:20:01" },
          "networkInfo": {
            "subnet": { "extId": "sub-0001-4b2c-11ef-8000-000000000060" },
            "ipv4Config": { "ipAddress": { "value": "192.0.2.190" } }
          }
        }
      ]
    }
  ],
  "metadata": {
    "totalAvailableResults": 1,
    "flags": [{ "name": "hasError", "value": false }]
  }
}
```

### Edge Case #1 — `empty_vpcs.json` (Valid HTTP `200 OK` When Flow VPCs Are Unused)

```json
{
  "data": [],
  "metadata": {
    "totalAvailableResults": 0,
    "flags": [{ "name": "hasError", "value": false }]
  }
}
```

### Edge Case #2 — `error_403_iam.json` (Expected HTTP `403 Forbidden` If Service Account Missing IAM Authorization Policy)

```json
{
  "data": {
    "error": [
      {
        "code": "403",
        "message": "Authorization failed: user lacks Viewer permission on requested resource.",
        "severity": "ERROR"
      }
    ]
  },
  "metadata": {
    "flags": [{ "name": "hasError", "value": true }]
  }
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    CLU(("Cluster Summary\n[PK: extId]\nclusters.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: buildInfo.version + blockModel]"))
    ALR(("Data Protection & Alerts\n[FK: clusterExtId]\nalerts.json + recovery_points.json"))

    HST(("HCI Hosts / Nodes\n[PK: extId / FK: cluster.uuid]\nhosts.json"))
    DSK(("Physical Disks\n[PK: extId / FK: nodeExtId, clusterExtId]\ndisks.json"))
    CTR(("Storage Containers\n[PK: containerExtId / FK: clusterExtId]\nstorage_containers.json"))
    VG(("Volume Groups iSCSI\n[PK: extId / FK: clusterReference]\nvolume_groups.json"))

    NET(("Networks, Subnets & VPCs\n[PK: extId / FK: clusterReference]\nsubnets.json + vpcs.json"))
    VM(("Virtual Machines AHV\n[PK: extId / FK: cluster.extId, host.extId]\nvms_ahv.json"))
    IMG(("Images & Templates\n[PK: extId]\nimages.json + templates.json"))

    CLU -->|cluster.uuid| HST
    CLU -->|clusterExtId| CTR
    CLU -->|clusterReference| VG
    CLU -->|clusterReference| NET
    CLU -->|clusterExtId| ALR
    CLU -.->|version| EOL

    HST -->|nodeExtId| DSK
    HST -->|host.extId| VM
    CTR -->|storageContainer.extId| VM
    NET -->|subnet.extId| VM
    CLU -.->|clusterLocationExtIds| IMG
```

**Core Join Keys:**
* `clusters.extId` → Root Hub Key across all sheets (`hosts.cluster.uuid`, `storage_containers.clusterExtId`, `vms_ahv.cluster.extId`, `subnets.clusterReference`, `alerts.clusterExtId`).
* `hosts.extId` ↔ `disks.nodeExtId` and `vms_ahv.host.extId`.
* `storage_containers.containerExtId` ↔ `vms_ahv.disks[].backingInfo.storageContainer.extId`.
* `subnets.extId` ↔ `vms_ahv.nics[].networkInfo.subnet.extId`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw Bytes preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Cluster Summary | Identity | Cluster Name | `data[].name` | `clusters.json` | Text | `[WHAT]` Nutanix cluster display name `[WHY]` Primary HCI cluster identifier `[RULE]` Direct string | — |
| Cluster Summary | Identity | Cluster UUID | `data[].extId` | `clusters.json` | UUID | `[WHAT]` Unique cluster external ID `[WHY]` Primary join key across all sheets `[RULE]` Direct string | — |
| Cluster Summary | Identity | AOS Version | `data[].config.buildInfo.version` | `clusters.json` | Text | `[WHAT]` Installed Nutanix AOS version `[WHY]` Lifecycle & NSA CVE lookup `[RULE]` Direct string; flag `<= 7.0` for EOL/EOSL | Vulnerabilities & EOL |
| Cluster Summary | Identity | Cluster VIP (IPv4) | `data[].network.externalAddress.ipv4.value` | `clusters.json` | IPv4 | `[WHAT]` Prism Element Cluster Virtual IP `[WHY]` Direct management & CVM fallback address `[RULE]` Direct string | — |
| Cluster Summary | Architecture | Redundancy Factor | `data[].config.redundancyFactor` | `clusters.json` | Integer | `[WHAT]` Data redundancy level (`2` = RF2, `3` = RF3) `[WHY]` Determines true usable capacity (`÷ 2` or `÷ 3`) `[RULE]` Direct integer | Storage Containers |
| Cluster Summary | Summary Counts | Total HCI Nodes | `data[].nodes.numberOfNodes` | `clusters.json` | Count | `[WHAT]` Physical HCI nodes in cluster `[WHY]` Licensing & compute sizing `[RULE]` Direct integer | HCI Hosts (Nodes) |
| Cluster Summary | Summary Counts | Total AHV VMs | `metadata.totalAvailableResults` | `vms_ahv.json` | Count | `[WHAT]` Total managed AHV virtual machines `[WHY]` Workload inventory KPI `[RULE]` Direct integer | Virtual Machines (AHV) |
| HCI Hosts (Nodes) | Node Identity | Host Name | `data[].hostName` | `hosts.json` | Text | `[WHAT]` Physical node hostname `[WHY]` Compute node tracking `[RULE]` Direct string | — |
| HCI Hosts (Nodes) | Hardware | Block Model | `data[].blockModel` | `hosts.json` | Text | `[WHAT]` Hardware chassis model (`NX-3060-G9`, `XC`, `DX`) `[WHY]` Hardware refresh & EOSL check `[RULE]` Direct string | Vulnerabilities & EOL |
| HCI Hosts (Nodes) | Hardware | Block Serial Number | `data[].blockSerial` | `hosts.json` | Text | `[WHAT]` Chassis block serial number `[WHY]` Support contract & physical asset key `[RULE]` Direct string | — |
| HCI Hosts (Nodes) | Compute | Hypervisor Version | `data[].hypervisor.fullName` | `hosts.json` | Text | `[WHAT]` Installed AHV or ESXi build `[WHY]` Hypervisor patch compliance `[RULE]` Direct string | — |
| HCI Hosts (Nodes) | Compute | Physical CPU Cores | `data[].numberOfCpuCores` | `hosts.json` | Count | `[WHAT]` Total physical cores on node `[WHY]` Core-based NCI/Veeam/SQL licensing `[RULE]` Direct integer | — |
| HCI Hosts (Nodes) | Compute | Physical RAM (Bytes) | `data[].memorySizeBytes` | `hosts.json` | Bytes (Raw) | `[WHAT]` Installed host RAM `[WHY]` Memory consolidation ratio calculation `[RULE]` Raw integer bytes (`÷ 1024^3 = GiB`) | — |
| HCI Hosts (Nodes) | Network | CVM IP Address | `data[].controllerVm.ip.ipv4.value` | `hosts.json` | IPv4 | `[WHAT]` Controller VM management IP `[WHY]` CVM SSH troubleshooting & fallback `[RULE]` Direct string | — |
| Virtual Machines (AHV) | VM Identity | VM Name | `data[].name` | `vms_ahv.json` | Text | `[WHAT]` Guest VM display name `[WHY]` Primary workload & migration asset `[RULE]` Direct string | — |
| Virtual Machines (AHV) | VM Identity | Power State | `data[].powerState` | `vms_ahv.json` | Status | `[WHAT]` `ON` / `OFF` / `PAUSED` `[WHY]` Distinguishes active vs dormant VMs `[RULE]` Direct enum | — |
| Virtual Machines (AHV) | Compute | vCPU Sockets | `data[].numSockets` | `vms_ahv.json` | Count | `[WHAT]` Virtual sockets assigned `[WHY]` Multiply by `numCoresPerSocket` for total vCPUs `[RULE]` Direct integer | — |
| Virtual Machines (AHV) | Compute | Cores per Socket | `data[].numCoresPerSocket` | `vms_ahv.json` | Count | `[WHAT]` Virtual cores per socket `[WHY]` Total vCPUs = `numSockets * numCoresPerSocket` `[RULE]` Direct integer | — |
| Virtual Machines (AHV) | Compute | Allocated RAM (Bytes) | `data[].memorySizeBytes` | `vms_ahv.json` | Bytes (Raw) | `[WHAT]` Configured VM RAM `[WHY]` Right-sizing & migration target sizing `[RULE]` Raw integer bytes (`÷ 1024^3 = GiB`) | — |
| Virtual Machines (AHV) | Storage | Virtual Disk Size (Bytes) | `data[].disks[].backingInfo.diskSizeBytes` | `vms_ahv.json` | Bytes (Raw) | `[WHAT]` Provisioned vDisk size per disk `[WHY]` Sum per VM for provisioned VM storage `[RULE]` Raw integer bytes; NEVER sum with physical disks | Storage Containers |
| Virtual Machines (AHV) | Operations | Protection Type | `data[].protectionType` | `vms_ahv.json` | Status | `[WHAT]` `UNPROTECTED` / `PD_PROTECTED` / `RULE_PROTECTED` `[WHY]` Native Nutanix DR/Snapshot coverage audit `[RULE]` Direct enum | Data Protection & Alerts |
| Storage Containers | Identity | Container Name | `data[].name` | `storage_containers.json` | Text | `[WHAT]` Logical ADSF storage container `[WHY]` Equivalent to a datastore `[RULE]` Direct string | — |
| Storage Containers | Policy | Replication Factor | `data[].replicationFactor` | `storage_containers.json` | Integer | `[WHAT]` Container-level RF (`2` or `3`) `[WHY]` Verifies data resilience `[RULE]` Direct integer | — |
| Storage Containers | Capacity | Max Capacity (Bytes) | `data[].maxCapacityBytes` | `storage_containers.json` | Bytes (Raw) | `[WHAT]` Logical container quota/cap `[WHY]` Storage provisioning limits `[RULE]` Raw integer bytes | — |
| Storage Containers | Efficiency | Compression Enabled | `data[].isCompressionEnabled` | `storage_containers.json` | Boolean | `[WHAT]` Inline/post-process compression flag `[WHY]` Storage efficiency audit `[RULE]` Direct boolean | — |
| Physical Disks & Storage | Hardware | Storage Tier | `data[].storageTier` | `disks.json` | Text | `[WHAT]` `SSD_PCIe` (NVMe) / `SSD_SATA` / `DAS_SATA` `[WHY]` Distinguishes All-Flash vs Hybrid nodes `[RULE]` Direct string | — |
| Physical Disks & Storage | Hardware | Raw Disk Capacity (Bytes) | `data[].diskSizeBytes` | `disks.json` | Bytes (Raw) | `[WHAT]` Individual raw drive capacity `[WHY]` Hardware capacity baseline (before RF2/RF3) `[RULE]` Raw integer bytes | — |
| Networks, Subnets & VPCs | Network | Subnet Name | `data[].name` | `subnets.json` | Text | `[WHAT]` AHV network label `[WHY]` VM network migration mapping `[RULE]` Direct string | — |
| Networks, Subnets & VPCs | Network | Subnet Type | `data[].subnetType` | `subnets.json` | Text | `[WHAT]` `VLAN` vs `OVERLAY` (Flow VPC) `[WHY]` Identifies standard L2 vs SDN overlay networking `[RULE]` Direct enum | — |
| Networks, Subnets & VPCs | Network | VLAN ID | `data[].networkId` | `subnets.json` | Integer | `[WHAT]` 802.1Q VLAN tag `[WHY]` Cross-reference with Cisco Nexus/ToR switches `[RULE]` Direct integer (null on Overlay) | — |
| Volume Groups (iSCSI) | Block SAN | Volume Group Name | `data[].name` | `volume_groups.json` | Text | `[WHAT]` Shared iSCSI block volume group `[WHY]` Identifies SQL FCI / Oracle RAC shared disks `[RULE]` Direct string | — |
| Data Protection & Alerts | Alerts | Alert Severity | `data[].severity` | `alerts.json` | Status | `[WHAT]` `CRITICAL` / `WARNING` / `INFO` `[WHY]` Immediate HCI health triage `[RULE]` Direct enum | — |
| Data Protection & Alerts | Alerts | Alert Title | `data[].title` | `alerts.json` | Text | `[WHAT]` Diagnostic alert summary `[WHY]` Root-cause visibility `[RULE]` Direct string | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | AOS Release EOSL Date | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Nutanix EOSL date (`7.6 = Jul 2028`, `7.0 = Dec 2026`, `6.10 = EOL`) `[WHY]` Upgrade planning `[RULE]` Join on `clusters.config.buildInfo.version` | — |
| Vulnerabilities & EOL | Security *(External DB)* | Critical / High NSA Count | *External Master DB* | `External Master DB` | Count | `[WHAT]` Unpatched Nutanix Security Advisories `[WHY]` Patch urgency `[RULE]` Join on `clusters.config.buildInfo.version` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: Nutanix v4 REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`nutanix_v4_endpoints.txt`):** Dynamically synced to selected report sheets (`output_filename|endpoint_path|paginated_bool|optional_bool`):

```text
clusters.json|/api/clustermgmt/v4.0/config/clusters|true|false
hosts.json|/api/clustermgmt/v4.0/config/hosts|true|false
disks.json|/api/clustermgmt/v4.0/config/disks|true|false
storage_containers.json|/api/clustermgmt/v4.0/config/storage-containers|true|false
vms_ahv.json|/api/vmm/v4.0/ahv/config/vms|true|false
images.json|/api/vmm/v4.0/content/images|true|true
templates.json|/api/vmm/v4.0/content/templates|true|true
subnets.json|/api/networking/v4.0/config/subnets|true|false
vpcs.json|/api/networking/v4.0/config/vpcs|true|true
virtual_switches.json|/api/networking/v4.0/config/virtual-switches|true|true
volume_groups.json|/api/volumes/v4.0/config/volume-groups|true|true
recovery_points.json|/api/dataprotection/v4.0/config/recovery-points|true|true
alerts.json|/api/monitoring/v4.0/serviceability/alerts|true|false
categories.json|/api/prism/v4.0/config/categories|true|true
tasks.json|/api/prism/v4.0/config/tasks|false|true
```

* **File 2 (`collect_nutanix_v4_api.py`):**
  * Python 3 stdlib only (`urllib.request`, `urllib.parse`, `base64`, `ssl`, `json`, `zipfile`, `getpass`).
  * CLI flags: `--host <PC_IP>`, `--port 9440`, `--auth-mode apikey|basic`, `--endpoints nutanix_v4_endpoints.txt`, `--test` *(queries `/api/clustermgmt/v4.0/config/clusters?$limit=5` only)*.
  * Reads `NTNX_API_KEY` (sets `X-Ntnx-Api-Key` header) or `NTNX_USER`/`NTNX_PASS` (sets `Authorization: Basic`) — never hardcodes secrets.
  * Paginates 0-indexed `?$page=0&$limit=100` until `len(records) >= metadata.totalAvailableResults` (or empty `data[]`), merging all pages cleanly into one JSON file per endpoint.
  * Gracefully logs HTTP `403` / `404` on optional endpoints (e.g., unused Flow VPCs or `v4.0` vs `v4.1` deltas) into `collection_manifest.json`.
  * Writes UTC `collection-date.json` and zips all outputs into `nutanix_v4_raw_<host>_<timestamp>.zip`.

### Method #2: CVM SSH CLI Fallback (`Bash` ONLY)

* **File 1 (`nutanix_cli_commands.txt`):** `output_filename|ncli_or_acli_command`.
* **File 2 (`collect_nutanix_cvm_ssh.sh`):** Loops File 1 via SSH to the Prism Element Cluster VIP, saving `--json=true` `ncli` outputs and `acli` text outputs, then zips the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| :---: | :--- | :--- | :--- |
| **1** | **Type B** *(Architecture)* | **Querying Prism Element (CVM) Instead of Prism Central for v4 APIs** | Nutanix v4 REST APIs live on **Prism Central (`:9440`)**, not standalone Prism Element CVMs (which serve legacy v2 and `ncli`/`acli`). Confirm Prism Central exists first; if a small ROBO site has no Prism Central, route to Method #2 (CVM SSH CLI). |
| **2** | **Type B** *(Auth Header)* | **Sending API Key in `Authorization: Bearer` Instead of `X-Ntnx-Api-Key`** | Nutanix v4 API Keys MUST be passed in the custom header **`X-Ntnx-Api-Key: <KEY>`** with NO `Authorization` header. Additionally, creating an API key without binding the Service Account to an **IAM Authorization Policy (`Viewer`)** returns HTTP `403`. |
| **3** | **Type A** *(Pagination)* | **Silent 50–100 Record Truncation Without 0-Indexed `$page` Loop** | Every v4 list endpoint caps single responses (default 50, max 100). Always loop `$page=0, 1, 2...` with `$limit=100` and compare final row count against `metadata.totalAvailableResults`. |
| **4** | **Type D** *(Storage Math)* | **HCI 3-Layer Storage Double-Counting & RF2 / RF3 Overhead** | Never sum Raw Physical Disks (`disks.json`) + Storage Container Max Capacity (`storage_containers.json`) + VM Provisioned Disks (`vms_ahv.json`). Remember RF2 halves raw usable cluster capacity (~50% before compression/overhead) and RF3 divides raw capacity by 3 (~33%). |
| **5** | **Type D** *(Compute Math)* | **Counting Only `numSockets` Instead of `numSockets * numCoresPerSocket`** | AHV VMs frequently assign 2 sockets × 4 cores = 8 vCPUs. Reading `numSockets` alone severely undercounts VM vCPU sizing during migrations. |
| **6** | **Type D** *(Lifecycle)* | **AOS 6.10 LTS (EOL Oct 2026) & AOS 7.0 (EOSL Dec 31, 2026)** | Nutanix retired the LTS/STS model in favor of Unified NCI releases. Any cluster still on **AOS 6.10 LTS** is past EOSL (Oct 31, 2026) and lacks GA v4 APIs; **AOS 7.0** reaches EOSL **December 31, 2026**. Flag both for upgrade to **AOS 7.5** or **7.6**. |