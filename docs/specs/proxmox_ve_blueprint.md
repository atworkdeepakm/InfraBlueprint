# Device Blueprint: Proxmox Virtual Environment (Proxmox VE 9.x / 8.x / 7.x)

> **Schema Version:** `1.0` | **Blueprint ID:** `proxmox-ve` | **Domain:** `Virtualization & HCI`
>
> **Verification Status:** `official-verified` *(Proxmox VE API Viewer `/api2/json`, Proxmox VE Administration Guide, `pvesh` CLI Reference, Proxmox VE Support Lifecycle Matrix — exact late-2026 minor point releases flagged where live verification is required)*
>
> **Scope:** Single Proxmox VE Cluster OR Standalone Node *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Virtualization & HCI`

* **Step 2 — Brand:** `Proxmox Server Solutions`

* **Step 3 — Device Model / Deployment Tier:**

  1. **Proxmox VE Cluster (Shared SAN/NAS or Ceph HCI):** 3 to 32+ physical Linux nodes unified by Corosync + `pmxcfs` (Proxmox Cluster File System) with HA Manager and live migration. *(Querying **any 1 healthy node** returns cluster-wide inventory!)*

  2. **Standalone Proxmox VE Node:** Single physical bare-metal server running KVM/QEMU VMs and LXC Containers on local ZFS, LVM-Thin, or Directory storage.

  3. **Proxmox VE + Proxmox Backup Server (PBS) Integrated:** Cluster backed up to a dedicated PBS deduplication target *(PBS datastore targets appear inside `/storage` config)*.

* **Step 4 — OS / Software Version (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | Base OS | REST API Path | Version Delta / Lifecycle Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| **Proxmox VE 9.x** *(Canonical Base)* | **Current Flagship** | Debian 13 (Trixie) | `/api2/json/*` (HTTPS 8006) | Current flagship track; full REST API parity across QEMU VMs, LXC containers, Ceph, SDN, HA, and `PVEAPIToken` auth. *\[Needs Official Doc Verification for exact latest 9.x minor release\]* | 
| **Proxmox VE 8.x** *(e.g. `8.3` / `8.4`)* | **Active Enterprise** | Debian 12 (Bookworm) | `/api2/json/*` (HTTPS 8006) | Widely deployed enterprise baseline (major VMware Broadcom migration target); identical core `/api2/json/cluster/*` and `/nodes/*` schemas to 9.x. | 
| **Proxmox VE 7.x** *(e.g. `7.4`)* | **End of Life (EOL — Jul 2024)** | Debian 11 (Bullseye) | `/api2/json/*` (HTTPS 8006) | **Red Lifecycle Alert:** Reached End of Life in **July 2024**. Core API endpoints work identically, but flag immediately for upgrade to PVE 8.x / 9.x. | 

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 Proxmox VE REST API (HTTPS TCP 8006)`** — *Preferred & universal across standalone nodes and multi-node clusters; uses stateless `PVEAPIToken` with built-in read-only `PVEAuditor` role.* -> `mode: two-file-script`, `language: python` **ONLY**.

  2. **`#2 SSH CLI (pvesh --output-format json — TCP 22)`** — *Fallback when TCP `8006` is firewalled; `pvesh` executes the exact same internal API paths locally and outputs native JSON!* -> `mode: two-file-script`, `language: bash` **ONLY**.

  3. **`#3 Proxmox VE Web UI (HTTPS TCP 8006)`** — *Manual visual verification only (no native bulk CSV export).* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `proxmox`

* **`cpeProduct`:** `proxmox_virtual_environment`

* **`endoflifeSlug`:** `proxmox-ve` *(on `endoflife.date`)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `version.version` (PVE version), `version.release`, `version.repoid`, `node_status.kversion` (Linux kernel), `subscription.status` (`Active`/`NotFound`).

  * *Joined from External Master DB:* Proxmox VE Major Release EOL Date (`7.x = EOL`, `8.x`, `9.x`), Debian/QEMU/Kernel CVE Advisories.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Multi-Master `pmxcfs` — What We Query):**

  * **No Separate vCenter Required:** Every Proxmox VE node runs `pveproxy` (**REST API & Web UI on HTTPS TCP 8006**) and shares a real-time synchronized cluster database (**`pmxcfs`** mounted at `/etc/pve`) over Corosync. Querying **any 1 node** proxies API calls transparently to all other nodes in the cluster.

  * **RBAC & API Tokens:** Enforces granular path-based permissions (`/` with built-in **`PVEAuditor`** read-only role) using stateless `PVEAPIToken` headers.

* **Data Plane (Hypervisor & Storage — Never Touched Directly by Collector):**

  * **Two Distinct Workload Types:**
    1. **QEMU / KVM Virtual Machines (`qemu`):** Full hardware-virtualized VMs running Windows or Linux guest OSes (optional `qemu-guest-agent` reports live guest IPs).
    2. **LXC Linux Containers (`lxc`):** Lightweight OS-level containers sharing the host Linux kernel.

  * **Storage Backends:** Local **ZFS**, **LVM-Thin**, **Directory**, or shared **Ceph RBD (HCI)**, **NFS**, **iSCSI**, and **PBS (Proxmox Backup Server)**.

  * **Networking:** Linux Bridges (`vmbr0`, VLAN-aware), Open vSwitch (OVS), and Proxmox SDN (VXLAN/EVPN).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & MULTI-MASTER CONTROL PLANE ]
  Collector Jump Host (Python REST API / Bash SSH pvesh)
        │  HTTPS TCP 8006 (PVEAPIToken — PVEAuditor Role)  OR  SSH TCP 22
        ▼
  Management VLAN
        │
        ▼
  Proxmox VE Cluster (PVE-CLU-01 — Multi-Master pmxcfs / Corosync)
    ├── pveproxy REST API (:8006/api2/json/*) & pvesh CLI (:22)
    ├── Cluster Status, Quorum, HA Manager & Backup Schedules (vzdump)
    └── Any 1 Node Proxies Queries Transparently to All Cluster Nodes

[ MIDDLE — COMPUTE NODES & WORKLOAD LAYER ]
  Physical PVE Nodes (pve-node-01, pve-node-02, pve-node-03 — CPU, RAM, Kernel, Subscription)
    ├── QEMU / KVM Virtual Machines (vmid: 100..999 — vCPU, RAM, Guest Agent IPs, Snapshots)
    └── LXC Linux Containers (vmid: 200..999 — Shared Kernel, RootFS, Network)

[ BOTTOM — STORAGE & NETWORKING DATA PLANE ]
  Storage Pools (Shared: Ceph RBD / NFS / iSCSI | Local: ZFS / LVM-Thin / Dir) + PBS Targets
  Linux Bridges (vmbr0..N) & Proxmox SDN (VLAN / VXLAN) ──► Physical NICs / Bonds
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: Proxmox VE REST API (Preferred — HTTPS TCP 8006)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<Any_PVE_Node_IP_or_FQDN>:8006/api2/json`

  * **Required Port:** `HTTPS TCP 8006` *(Collector Jump Host → Any Cluster Node Management IP)*

  * **Least-Privilege Role:** Built-in **`PVEAuditor`** *(Read-only across `/`; zero start/stop/modify/delete permissions)*

  * **Auth Mechanism:** Stateless API Token in header **`Authorization: PVEAPIToken=<USER>@<REALM>!<TOKENID>=<SECRET_UUID>`** *(no login/logout or CSRF ticket required!)*

#### Client Onboarding Steps (PVE Web UI or CLI — \~2 Minutes)

1. Log into the Proxmox VE Web UI (`https://<Node_IP>:8006`) as `root@pam`.

2. **Create Read-Only User:** Go to **Datacenter → Permissions → Users → Add**:
   * User name: `collector_ro` | Realm: `pve` (Proxmox VE authentication server). Click **Add**.

3. **Assign `PVEAuditor` Role:** Go to **Datacenter → Permissions → Add → User Permission**:
   * Path: `/` | User: `collector_ro@pve` | Role: **`PVEAuditor`** | Propagate: **Checked**. Click **Add**.

4. **Generate API Token:** Go to **Datacenter → Permissions → API Tokens → Add**:
   * User: `collector_ro@pve` | Token ID: `audit`
   * **Privilege Separation:** **UNCHECK** *(so the token inherits `collector_ro@pve`'s `PVEAuditor` role automatically — OR if left checked, you must add a second explicit `API Token Permission` granting `PVEAuditor` on `/` to `collector_ro@pve!audit`!)*
   * Click **Add** and copy the secret UUID immediately.

#### 1-Minute Verification Test (`curl`)

```bash
# Verify Cluster Resources (expects HTTP 200 OK JSON with {"data": [...]})
curl -sk "https://<PVE_NODE_IP>:8006/api2/json/cluster/resources" \
  -H "Authorization: PVEAPIToken=collector_ro@pve!audit=<SECRET_UUID>"
```

### Method #2: SSH CLI Fallback (`pvesh` — TCP 22)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `<Any_PVE_Node_IP>`

  * **Required Port:** `SSH TCP 22`

  * **Least-Privilege Role:** Local Linux user with `pvesh` / `PVEAuditor` access (or `root` for read-only `get`)

  * **Auth Mechanism:** SSH Key or Password (`pvesh get <path> --output-format json`)

* **1-Minute Test:**
  `ssh root@<PVE_NODE_IP> "pvesh get /cluster/resources --output-format json"`

### Method #3: Proxmox VE Web UI (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `https://<PVE_NODE_IP>:8006`

  * **Required Port:** `HTTPS TCP 8006`

  * **Least-Privilege Role:** `PVEAuditor`

  * **Auth Mechanism:** Browser Login

* **Manual Runbook Checklist:** Review **Datacenter → Summary / Cluster / Storage / Backup / HA** and per-node **Summary / Disks / Network / Updates**.

### Official Documentation Links

* **Proxmox VE API Viewer (Interactive Official Schema):** `https://pve.proxmox.com/pve-docs/api-viewer/`

* **Proxmox VE Administration Guide (API & `pvesh`):** `https://pve.proxmox.com/pve-docs/pve-admin-guide.html`

* **Proxmox VE Support Lifecycle:** `https://pve.proxmox.com/wiki/FAQ`

## 4. Verified Endpoints, Commands & Unit Semantics

### Cluster-Wide vs. Per-Node Rules

* **Single-Call Cluster Summary (`/cluster/resources`):** Returns **every Node, QEMU VM, LXC Container, and Storage Pool across the entire cluster** in one single JSON response—including live CPU, RAM, Disk, Status, and Uptime!

* **Per-Node Loops (`/nodes/{node}/...`):** Loop over every `online` node discovered in `/nodes` to pull deep hardware/kernel versions, physical disks, network bridges, subscriptions, and per-VM config/snapshots.

* **No Pagination Needed:** Proxmox VE `/api2/json` returns complete arrays inside `{"data": [...]}` without page truncation.

### Verified Proxmox VE REST API `GET` Endpoints (16 Core Read-Only Endpoints — Identical for `pvesh get`)

| \# | Scope | Output File | HTTP Endpoint (`/api2/json/...`) | Feeds Report Sheet(s) | Scope / Notes | 
| ----- | ----- | ----- | ----- | ----- | ----- | 
| 1 | Cluster | `version.json` | `GET /version` | Cluster & Nodes, Vulnerabilities & EOL | PVE `version`, `release`, `repoid` | 
| 2 | Cluster | `cluster_status.json` | `GET /cluster/status` | Cluster & Nodes | Cluster `name`, `quorate` (`1`/`0`), `nodes` count, per-node `online`, `ip`, `local` | 
| 3 | Cluster | `cluster_resources.json` | `GET /cluster/resources` | Cluster & Nodes, VMs & Containers, Storage Pools | **Master unified inventory** of all `node`, `qemu`, `lxc`, and `storage` objects with live `maxcpu`, `maxmem`, `mem`, `maxdisk`, `disk`, `status`, `uptime`, `template` | 
| 4 | Cluster | `cluster_storage_cfg.json` | `GET /storage` | Storage Pools | Configured storage definitions (`storage`, `type` \[`rbd`/`nfs`/`zfspool`/`lvmthin`/`pbs`\], `shared` \[`1`/`0`\], `content`, `nodes`) | 
| 5 | Cluster | `cluster_ha_resources.json` | `GET /cluster/ha/resources` | Cluster & Nodes | HA-managed VMs/CTs (`sid`, `state`, `group`, `max_restart`, `max_relocate`) *(empty if HA unused)* | 
| 6 | Cluster | `cluster_backup_jobs.json` | `GET /cluster/backup` | Backup & Snapshots | Scheduled `vzdump` backup jobs (`id`, `schedule`, `storage`, `mode`, `vmid`/`all`, `enabled`, `prune-backups`) | 
| 7 | Cluster | `nodes_list.json` | `GET /nodes` | Cluster & Nodes | Cluster member nodes (`node`, `status`, `cpu`, `maxcpu`, `mem`, `maxmem`, `uptime`) — **Drives per-node loops!** | 
| 8 | Per-Node | `node_status.json` | `GET /nodes/{node}/status` | Cluster & Nodes, Vulnerabilities & EOL | Deep node details: `cpuinfo` (model, sockets, cores, cpus), `memory` (total/used/free), `kversion` (kernel), `pveversion`, `boot-info` | 
| 9 | Per-Node | `node_subscription.json` | `GET /nodes/{node}/subscription` | Cluster & Nodes | Enterprise subscription `status` (`Active`/`NotFound`), `level`, `nextduedate`, `productname` | 
| 10 | Per-Node | `node_network.json` | `GET /nodes/{node}/network` | Host Networking | Physical NICs, Bonds, Linux Bridges (`vmbr0`), VLANs, `address`/`cidr`, `gateway`, `bridge_ports`, `active` | 
| 11 | Per-Node | `node_disks.json` | `GET /nodes/{node}/disks/list` | Physical Disks & Ceph | Local physical drives (`devpath`, `model`, `serial`, `size` \[Bytes\], `type` \[`ssd`/`hdd`/`nvme`\], `health` \[SMART\], `wearout`, `used`) | 
| 12 | Per-Node | `node_ceph_status.json` | `GET /nodes/{node}/ceph/status` | Physical Disks & Ceph | Ceph HCI cluster health (`HEALTH_OK`/`WARN`/`ERR`), OSD counts, PG stats *(optional — returns 400/500 if Ceph not installed)* | 
| 13 | Per-Node | `node_qemu_list.json` | `GET /nodes/{node}/qemu` | VMs & Containers | Per-node QEMU VMs (`vmid`, `name`, `status`, `cpus`, `maxmem`, `mem`, `maxdisk`, `uptime`, `template`, `tags`) | 
| 14 | Per-Node | `node_lxc_list.json` | `GET /nodes/{node}/lxc` | VMs & Containers | Per-node LXC Containers (`vmid`, `name`, `status`, `cpus`, `maxmem`, `mem`, `maxdisk`, `uptime`, `template`, `tags`) | 
| 15 | Per-VM | `qemu_config_and_snaps.json` | `GET /nodes/{node}/qemu/{vmid}/config` & `/snapshots` | VMs & Containers, Backup & Snapshots | Exact VM hardware config (`cores`, `sockets`, `memory`, `scsi0`, `net0` MAC/VLAN, `ostype`, `agent`) + active VM snapshots (`name`, `snaptime`) | 
| 16 | Per-VM | `qemu_agent_ips.json` | `GET /nodes/{node}/qemu/{vmid}/agent/network-get-interfaces` | VMs & Containers | Live Guest OS IPv4/IPv6 addresses *(optional — only works if VM is `running` AND `qemu-guest-agent` is installed)* | 

### Unit Semantics Reference

* **Memory & Disk Fields:** `maxmem`, `mem`, `maxdisk`, `disk`, and `node_disks[].size` are all returned in **raw Bytes** (64-bit integers). Divide by $1024^3$ for **GiB** or $1024^4$ for **TiB**.

* **CPU Utilization (`cpu`):** Float between `0.0` and `1.0` (`* 100` = %).

* **Timestamps (`uptime`, `snaptime`):** Integer seconds (`uptime`) and Unix epoch seconds (`snaptime`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Proxmox VE `/api2/json` schemas using RFC 5737 test IP `192.0.2.110` and generic cluster/VM names.

### `cluster_resources.json` (`GET /api2/json/cluster/resources` — Excerpt)

```json
{
  "data": [
    {
      "id": "node/pve-node-01",
      "type": "node",
      "node": "pve-node-01",
      "status": "online",
      "maxcpu": 64,
      "cpu": 0.18,
      "maxmem": 274877906944,
      "mem": 148176371712,
      "uptime": 7430400
    },
    {
      "id": "qemu/101",
      "type": "qemu",
      "vmid": 101,
      "name": "ERP-APP-PROD-01",
      "node": "pve-node-01",
      "status": "running",
      "template": 0,
      "maxcpu": 8,
      "maxmem": 34359738368,
      "mem": 22548578304,
      "maxdisk": 214748364800,
      "uptime": 3628800,
      "tags": "prod;tier1"
    },
    {
      "id": "storage/pve-node-01/ceph-rbd-pool",
      "type": "storage",
      "storage": "ceph-rbd-pool",
      "node": "pve-node-01",
      "shared": 1,
      "plugintype": "rbd",
      "status": "available",
      "maxdisk": 43980465111040,
      "disk": 19791209299968
    }
  ]
}
```

### Edge Case — `error_403_privsep.json` (Expected HTTP `403` When `Privilege Separation` Was Left Checked Without Token Permission)

```json
{
  "data": null,
  "message": "Permission check failed (/, Sys.Audit)\n"
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    CLU(("Cluster Summary\n[PK: cluster.name]\ncluster_status.json + version.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: pveversion + kversion]"))
    BKP(("Backup Jobs & Snapshots\n[PK: id / FK: vmid]\ncluster_backup_jobs.json + qemu_config_and_snaps.json"))

    NODE(("PVE Nodes\n[PK: node]\nnodes_list.json + node_status.json + node_subscription.json"))
    DISK(("Physical Disks & Ceph\n[PK: serial / FK: node]\nnode_disks.json + node_ceph_status.json"))
    NET(("Host Networking\n[PK: iface / FK: node]\nnode_network.json"))

    STG(("Storage Pools\n[PK: storage / shared]\ncluster_storage_cfg.json + cluster_resources.json"))
    VM(("VMs & LXC Containers\n[PK: vmid / FK: node]\ncluster_resources.json + qemu_config_and_snaps.json"))

    CLU -->|cluster| NODE
    CLU -->|cluster| STG
    CLU -->|cluster| BKP
    NODE -.->|pveversion| EOL
    NODE -->|node| DISK
    NODE -->|node| NET
    NODE -->|node| VM
    STG -.->|disk backing| VM
    VM -->|vmid| BKP
```

**Core Join Keys:**

* `cluster_status.name` → Root Cluster Hub Key.

* `nodes.node` (`pve-node-01`) ↔ `cluster_resources.node` ↔ `node_status.node` ↔ `node_disks.node` ↔ `node_network.node`.

* `cluster_resources.vmid` (Cluster-wide unique integer, e.g., `101`) ↔ `qemu_config_and_snaps.vmid` ↔ `cluster_ha_resources.sid` (`vm:101` / `ct:201`).

* `cluster_storage_cfg.storage` ↔ `cluster_resources.storage` (deduplicated where `shared == 1`!).

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw Bytes preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| Cluster & Nodes | Identity | Cluster Name | `data[].name` | `cluster_status.json` | Text | `[WHAT]` Proxmox cluster name `[WHY]` Primary cluster hub identifier `[RULE]` Filter `type == "cluster"` (`Standalone` if absent) | — | 
| Cluster & Nodes | Node | Node Name | `data[].node` | `nodes_list.json` | Text | `[WHAT]` Physical PVE host name `[WHY]` Primary node join key `[RULE]` Direct string | VMs & Containers | 
| Cluster & Nodes | Node | PVE Version | `data.pveversion` | `node_status.json` | Text | `[WHAT]` Installed Proxmox VE version string `[WHY]` Lifecycle & CVE correlation (`7.x = EOL`) `[RULE]` Direct string | Vulnerabilities & EOL | 
| Cluster & Nodes | Compute | Physical CPU Threads | `data.cpuinfo.cpus` | `node_status.json` | Count | `[WHAT]` Total logical CPU threads on node `[WHY]` vCPU-to-pCPU consolidation ratio denominator `[RULE]` Direct integer | — | 
| Cluster & Nodes | Compute | Total Host RAM (Bytes) | `data.memory.total` | `node_status.json` | Bytes (Raw) | `[WHAT]` Installed physical RAM `[WHY]` Memory consolidation & $N+1$ failover sizing `[RULE]` Raw integer bytes (`÷ 1024^3 = GiB`) | — | 
| Cluster & Nodes | Support | Subscription Status | `data.status` | `node_subscription.json` | Status | `[WHAT]` `Active` vs `NotFound` (Community/No-Subscription) `[WHY]` Enterprise support & repository compliance audit `[RULE]` Direct enum | — | 
| VMs & Containers | Identity | VM / CT ID (`vmid`) | `data[].vmid` | `cluster_resources.json` | Integer | `[WHAT]` Cluster-wide unique VM/LXC ID (`100+`) `[WHY]` Primary workload join key `[RULE]` Filter `type in ("qemu","lxc")` and `template == 0` | Backup & Snapshots | 
| VMs & Containers | Identity | Workload Type | `data[].type` | `cluster_resources.json` | Status | `[WHAT]` `qemu` (Full VM) vs `lxc` (Linux Container) `[WHY]` Critical for migration compatibility (LXC cannot migrate directly to Hyper-V/ESXi) `[RULE]` Direct enum | — | 
| VMs & Containers | Identity | Workload Name | `data[].name` | `cluster_resources.json` | Text | `[WHAT]` VM or Container hostname `[WHY]` Workload & CMDB tracking `[RULE]` Direct string | — | 
| VMs & Containers | State | Power State | `data[].status` | `cluster_resources.json` | Status | `[WHAT]` `running` vs `stopped` `[WHY]` Identifies dormant "Zombie VMs" wasting storage `[RULE]` Direct enum | — | 
| VMs & Containers | Compute | Allocated vCPUs | `data[].maxcpu` | `cluster_resources.json` | Count | `[WHAT]` Assigned virtual CPUs `[WHY]` Overcommit & cloud migration sizing `[RULE]` Direct integer | — | 
| VMs & Containers | Compute | Allocated RAM (Bytes) | `data[].maxmem` | `cluster_resources.json` | Bytes (Raw) | `[WHAT]` Configured VM/CT RAM `[WHY]` Right-sizing & migration target sizing `[RULE]` Raw integer bytes (`÷ 1024^3 = GiB`) | — | 
| VMs & Containers | Storage | Provisioned Disk (Bytes) | `data[].maxdisk` | `cluster_resources.json` | Bytes (Raw) | `[WHAT]` Boot/root disk ceiling `[WHY]` Provisioned storage sizing (check `qemu_config` for multi-disk VMs!) `[RULE]` Raw integer bytes | — | 
| Storage Pools | Identity | Storage Pool Name | `data[].storage` | `cluster_resources.json` | Text | `[WHAT]` Datastore / pool label (`ceph-rbd-pool`, `local-lvm`) `[WHY]` Storage tiering & capacity tracking `[RULE]` Filter `type == "storage"`; deduplicate where `shared == 1`! | — | 
| Storage Pools | Type | Storage Backend Type | `data[].plugintype` | `cluster_resources.json` | Text | `[WHAT]` `rbd` (Ceph), `nfs`, `zfspool`, `lvmthin`, `pbs` `[WHY]` Distinguishes shared HCI/NAS from local disks `[RULE]` Direct string | — | 
| Storage Pools | Capacity | Pool Total Capacity (Bytes) | `data[].maxdisk` | `cluster_resources.json` | Bytes (Raw) | `[WHAT]` Total usable storage pool capacity `[WHY]` Cluster storage capacity baseline `[RULE]` Raw integer bytes — count `shared == 1` ONCE per cluster! | — | 
| Storage Pools | Capacity | Pool Used Capacity (Bytes) | `data[].disk` | `cluster_resources.json` | Bytes (Raw) | `[WHAT]` Consumed storage pool space `[WHY]` Capacity exhaustion check (`> 80%`) `[RULE]` Raw integer bytes | — | 
| Physical Disks & Ceph | Drive | Drive Health (SMART) | `data[].health` | `node_disks.json` | Status | `[WHAT]` `PASSED` / `FAILED` / `UNKNOWN` `[WHY]` Flags failing physical drives `[RULE]` Direct enum | — | 
| Host Networking | Bridge | Bridge / Interface Name | `data[].iface` | `node_network.json` | Text | `[WHAT]` `vmbr0`, `bond0`, `eno1` `[WHY]` Physical-to-virtual network mapping `[RULE]` Direct string | — | 
| Backup & Snapshots | Backup | Backup Job Schedule | `data[].schedule` | `cluster_backup_jobs.json` | Text | `[WHAT]` Configured `vzdump` cron/calendar schedule `[WHY]` Verifies native backup protection posture `[RULE]` Direct string | — | 
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Proxmox VE Release EOL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Proxmox VE End-of-Life date (`7.x = EOL`) `[WHY]` Hypervisor upgrade planning `[RULE]` Join on `version.version` major | — | 

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: Proxmox VE REST API (`Python 3` ONLY — Zero Third-Party Dependencies)

* **File 1 (`proxmox_endpoints.txt`):** Dynamically synced to selected report sheets (`scope|output_filename|api_path|optional_bool`):

```text
cluster|version.json|/version|false
cluster|cluster_status.json|/cluster/status|false
cluster|cluster_resources.json|/cluster/resources|false
cluster|cluster_storage_cfg.json|/storage|false
cluster|cluster_ha_resources.json|/cluster/ha/resources|true
cluster|cluster_backup_jobs.json|/cluster/backup|true
cluster|nodes_list.json|/nodes|false
per_node|node_status.json|/nodes/{node}/status|false
per_node|node_subscription.json|/nodes/{node}/subscription|true
per_node|node_network.json|/nodes/{node}/network|false
per_node|node_disks.json|/nodes/{node}/disks/list|true
per_node|node_ceph_status.json|/nodes/{node}/ceph/status|true
per_node|node_qemu_list.json|/nodes/{node}/qemu|false
per_node|node_lxc_list.json|/nodes/{node}/lxc|false
```

* **File 2 (`collect_proxmox_api.py`):**

  * Python 3 stdlib only (`urllib.request`, `ssl`, `json`, `zipfile`, `getpass`).

  * CLI flags: `--host <Node_IP>`, `--port 8006`, `--token-id "collector_ro@pve!audit"`, `--endpoints proxmox_endpoints.txt`, `--test` *(queries `/version` and `/cluster/resources` only)*.

  * Reads `PVE_TOKEN_SECRET` from env var or prompt — sets `Authorization: PVEAPIToken=<token_id>=<secret>` header.

  * Automatically loops every `online` node from `nodes_list.json` for `per_node` endpoints, skips offline nodes cleanly, logs optional Ceph `400`/`500` errors gracefully into `collection_manifest.json`, writes UTC `collection-date.json`, and zips all outputs into `proxmox_ve_raw_<host>_<timestamp>.zip`.

### Method #2: SSH `pvesh` Fallback (`Bash` ONLY)

* **File 1 (`proxmox_pvesh_paths.txt`):** `scope|output_filename|pvesh_path`.

* **File 2 (`collect_proxmox_pvesh.sh`):** Connects to 1 node via SSH, runs `pvesh get <path> --output-format json` for cluster and per-node paths, and zips the outputs.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail | 
| ----- | ----- | ----- | ----- | 
| **1** | **Type D** *(Storage Math)* | **Shared Storage Double-Counting in `/cluster/resources`** | In a 4-node cluster, `/cluster/resources` lists a shared Ceph or NFS pool **4 times** (once per node: `storage/node1/ceph`, `storage/node2/ceph`, etc.). Always deduplicate by `storage` name where `shared == 1` before summing cluster capacity! | 
| **2** | **Type B** *(Auth / Token)* | **`Privilege Separation` Checked Causes HTTP 403 on New API Tokens** | When creating an API token in Proxmox, `Privilege Separation` is checked by default—meaning the token starts with **zero permissions** even if the parent user has `PVEAuditor`. Uncheck `Privilege Separation` OR assign `PVEAuditor` directly to the token. | 
| **3** | **Type A** *(Workload Split)* | **QEMU VMs (`qemu`) vs. LXC Containers (`lxc`) & Templates (`template == 1`)** | Proxmox runs both full VMs and Linux containers, and marks VM templates with `template: 1`. Always separate `qemu` from `lxc` (important for migrations) and exclude `template == 1` from active VM counts. | 
| **4** | **Type A** *(Guest IPs)* | **Missing Guest IP Addresses Without `qemu-guest-agent`** | Proxmox only knows a VM's live IP address if `qemu-guest-agent` is installed and enabled inside the guest OS and the VM is running. Empty IP results on stopped or agentless VMs are normal. | 
| **5** | **Type B** *(Port)* | **Querying Port 443 Instead of Port 8006** | Proxmox VE's Web UI and REST API listen on **HTTPS TCP 8006**, not 443. | 
| **6** | **Type D** *(Lifecycle)* | **Proxmox VE 7.x Reached End of Life (July 2024)** | Any cluster still running PVE 7.x is past EOL and receives zero security updates — flag immediately for upgrade to PVE 8.x / 9.x. | 