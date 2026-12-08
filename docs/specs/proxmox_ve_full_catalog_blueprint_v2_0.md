# Device Blueprint: Proxmox VE — Full Read-Only Catalog (PVE 9.x / 8.x / 7.x)

> **Schema Version:** `2.0` *(Full Read-Only Catalog + 3-Tier Permission Engine + Baseline vs. Extended Fields)* | **Blueprint ID:** `proxmox-ve` | **Domain:** `Virtualization / HCI`
>
> **Verification Status:** `official-verified` *(Proxmox VE Official Interactive API Viewer `/pve-docs/api-viewer/`, Proxmox VE Administration Guide — User Management & Privilege Separation, PVE Support Lifecycle — verified Dec 2026)*
>
> **Scope:** Single Proxmox VE Cluster (or Standalone Node) — Full Read-Only Compute, QEMU VMs, LXC Containers, Storage/Ceph, SDN/Network, HA/Backup, and Security/Audit Surface *(Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IP `192.0.2.70`)*

---

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping
* **Step 1 — Device Type:** `Virtualization / HCI`
* **Step 2 — Brand:** `Proxmox Server Solutions`
* **Step 3 — Device Model / Deployment Tiers:**
  1. **Proxmox VE Cluster (Corosync + Shared SAN/NFS/iSCSI):** Multi-node enterprise virtualization cluster with HA, live migration, and shared storage.
  2. **Proxmox VE Hyper-Converged Cluster (Integrated Ceph):** Multi-node HCI cluster running integrated Ceph OSDs, MONs, and Pools *(unlocks `/ceph/*` endpoints)*.
  3. **Standalone Proxmox VE Node:** Single-host deployment using local ZFS / LVM-Thin / Directory storage *(cluster HA/Corosync endpoints return single-node or empty arrays — normal behavior)*.
* **Step 4 — OS / Release Version (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | REST API Base (`:8006`) | Base OS | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Proxmox VE 9.x** *(Canonical Base)* | **Current Flagship** | `/api2/json/` | Debian 13 (Trixie) | Current flagship track; full 34-endpoint read-only REST catalog including modern SDN (`/cluster/sdn/*`), Ceph Squid/Tentacle, and enhanced HA/Firewall telemetry. |
| **Proxmox VE 8.x (`8.3 / 8.4`)** | **Active Enterprise** | `/api2/json/` | Debian 12 (Bookworm) | Widely deployed enterprise baseline; 99% REST parity with 9.x across Cluster, Nodes, QEMU, LXC, Storage, Ceph, HA, and Backups. |
| **Proxmox VE 7.x (`7.4` & Older)** | **End of Life (EOL)** | `/api2/json/` | Debian 11 (Bullseye) | **Red Lifecycle Alert:** Proxmox VE 7.x reached End of Life in **July 2024**. Core `/api2/json/` endpoints work identically, but `/cluster/sdn/*` may return HTTP `404` or `501`. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 Proxmox VE REST API (HTTPS TCP 8006 — PVEAPIToken)`** — *Preferred & stateless; single API token header, zero session logout required, and exact per-endpoint RBAC.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 Node SSH CLI (`pvesh` / `qm` / `pct` — TCP 22)`** — *Fallback when HTTPS 8006 is firewalled; `pvesh get /... --output-format json` returns the exact same JSON schema.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 Proxmox VE Web UI (HTTPS TCP 8006)`** — *Manual visual verification only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)
* **`cpeVendor`:** `proxmox`
* **`cpeProduct`:** `proxmox_virtual_environment`
* **`endoflifeSlug`:** `proxmox-ve` *(Track via Master DB from Proxmox VE Support Lifecycle & Debian Security Advisories)*

---

## 2. Permission Catalog (3-Tier Dynamic RBAC Model)

Proxmox VE enforces granular, path-based ACL privileges (`/` is the cluster root). **Almost the entire read-only catalog works under the built-in `PVEAuditor` role (Tier 1)**—provided the API Token is configured properly (see Trap #1 on `--privsep`).

| Tier | Role / Scope (`roleOrScope`) | Summary | Dynamic Client Setup Steps (`setupSteps` — Shown on `Requirements` Only When Active) |
| :--- | :--- | :--- | :--- |
| **Tier 1 (`least_readonly`)** | `PVEAuditor` on `/` | Built-in read-only role (`VM.Audit`, `Sys.Audit`, `Datastore.Audit`, `SDN.Audit`, `Mapping.Audit`). Reads cluster, nodes, VMs, LXCs, storage, Ceph, network, backups, HA, and firewall rules with zero write rights. | 1. SSH to any PVE node as `root`:<br>`pveum user add collector_ro@pve --comment "Read-only collector"`<br>`pveum aclmod / -user collector_ro@pve -role PVEAuditor`<br>`pveum user token add collector_ro@pve infra_ro --privsep 0`<br>2. Save the printed `value` (Secret). Format header as:<br>`Authorization: PVEAPIToken=collector_ro@pve!infra_ro=<SECRET>` |
| **Tier 2 (`multi_readonly`)** | `Sys.Syslog` *(Custom Read-Only Role)* | Adds strictly read-only system log access (`Sys.Syslog` is NOT included in `PVEAuditor`) to unlock `/nodes/{node}/syslog` and `/nodes/{node}/journal`. | 1. Create a 1-privilege read-only role and bind it to `collector_ro@pve`:<br>`pveum role add CollectorSyslog -privs "Sys.Syslog"`<br>`pveum aclmod / -user collector_ro@pve -role CollectorSyslog` |
| **Tier 3 (`elevated_optional`)** | `Administrator` / `Permissions.Modify` *(May Be Required)* | Elevated access required ONLY if auditing other users' 2FA/TFA entries (`/access/tfa`) or restricted ACL/token metadata that return HTTP `403` under `PVEAuditor`. | **Warning:** Do NOT grant `Administrator` for routine discovery. Uncheck Tier 3 endpoints in `API & Scope` to stay 100% read-only. |

---

## 3. Full Categorized Read-Only `GET` Endpoint Catalog (34 Verified Endpoints)

> **Auth Header:** `Authorization: PVEAPIToken=<user>@<realm>!<tokenid>=<secret>` (stateless—no login/logout calls needed).
> **Envelope:** Every response wraps its payload inside `{"data": ...}`.
> **Dynamic Loops:** Discover `{node}` names from `GET /nodes`, `{vmid}` from `GET /nodes/{node}/qemu` and `/lxc`.

### Category 1: `core_identity` (Cluster, Nodes, Version & Subscriptions — 8 Endpoints)
| # | ID | Endpoint (`GET /api2/json/...`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 1 | `pve_version` | `/version` | `version.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `security_audit`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Cluster & Nodes`, `Vulnerabilities` |
| 2 | `pve_cluster_status` | `/cluster/status` | `cluster_status.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Cluster & Nodes` |
| 3 | `pve_cluster_res` | `/cluster/resources` | `cluster_resources.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Cluster & Nodes`, `VMs & LXCs`, `Storage` |
| 4 | `pve_cluster_opts` | `/cluster/options` | `cluster_options.json` | `Extended` | `No` | `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Cluster & Nodes` |
| 5 | `pve_nodes` | `/nodes` | `nodes.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Cluster & Nodes` |
| 6 | `pve_node_status` | `/nodes/{node}/status` | `node_status.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Cluster & Nodes` |
| 7 | `pve_node_sub` | `/nodes/{node}/subscription` | `node_subscription.json` | `Core` | `Yes` | `least_core`, `capacity_finops`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Cluster & Nodes` |
| 8 | `pve_node_time` | `/nodes/{node}/time` | `node_time.json` | `Extended` | `No` | `health_sla`, `security_audit`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Cluster & Nodes` |

### Category 2: `workloads_compute` (QEMU VMs, LXC Containers, Snapshots & Pools — 7 Endpoints)
| # | ID | Endpoint (`GET /api2/json/...`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 9 | `pve_qemu_list` | `/nodes/{node}/qemu` | `qemu_vms.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `PVEAuditor` | `VMs & LXCs` |
| 10 | `pve_qemu_cfg` | `/nodes/{node}/qemu/{vmid}/config` | `qemu_configs.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `security_audit`, `all_readonly` | `least_readonly` | `PVEAuditor` | `VMs & LXCs` |
| 11 | `pve_qemu_snaps` | `/nodes/{node}/qemu/{vmid}/snapshot` | `qemu_snapshots.json` | `Core` | `Yes` | `least_core`, `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Snapshots` |
| 12 | `pve_qemu_agent` | `/nodes/{node}/qemu/{vmid}/agent/network-get-interfaces` | `qemu_agent_net.json` | `Extended` | `No` | `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | `VMs & LXCs` |
| 13 | `pve_lxc_list` | `/nodes/{node}/lxc` | `lxc_containers.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `PVEAuditor` | `VMs & LXCs` |
| 14 | `pve_lxc_cfg` | `/nodes/{node}/lxc/{vmid}/config` | `lxc_configs.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `security_audit`, `all_readonly` | `least_readonly` | `PVEAuditor` | `VMs & LXCs` |
| 15 | `pve_pools` | `/pools` | `resource_pools.json` | `Extended` | `No` | `infra_inventory`, `capacity_finops`, `all_readonly` | `least_readonly` | `PVEAuditor` | `VMs & LXCs` |

### Category 3: `capacity_storage` (Storage Pools, Physical Disks, LVM, ZFS & Ceph — 7 Endpoints)
| # | ID | Endpoint (`GET /api2/json/...`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 16 | `pve_storage_cfg` | `/storage` | `storage_config.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Storage` |
| 17 | `pve_node_stor` | `/nodes/{node}/storage` | `node_storage.json` | `Core` | `Yes` | `least_core`, `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Storage` |
| 18 | `pve_disks_list` | `/nodes/{node}/disks/list` | `node_disks.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Physical Disks & Ceph` |
| 19 | `pve_disks_lvm` | `/nodes/{node}/disks/lvm` | `node_lvm.json` | `Extended` | `No` | `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Physical Disks & Ceph` |
| 20 | `pve_disks_zfs` | `/nodes/{node}/disks/zfs` | `node_zfs.json` | `Extended` | `No` | `capacity_finops`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Physical Disks & Ceph` |
| 21 | `pve_ceph_status` | `/nodes/{node}/ceph/status` | `ceph_status.json` | `Extended` | `No` | `health_sla`, `capacity_finops`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Physical Disks & Ceph` |
| 22 | `pve_ceph_pools` | `/nodes/{node}/ceph/pools` | `ceph_pools.json` | `Extended` | `No` | `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Physical Disks & Ceph` |

### Category 4: `network_connectivity` & `protection_backup` (NICs, Bridges, SDN, Backup, Replication & HA — 6 Endpoints)
| # | ID | Endpoint (`GET /api2/json/...`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 23 | `pve_node_net` | `/nodes/{node}/network` | `node_network.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Networking` |
| 24 | `pve_node_dns` | `/nodes/{node}/dns` | `node_dns.json` | `Extended` | `No` | `infra_inventory`, `security_audit`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Networking` |
| 25 | `pve_sdn_vnets` | `/cluster/sdn/vnets` | `sdn_vnets.json` | `Extended` | `No` | `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Networking` |
| 26 | `pve_backups` | `/cluster/backup` | `backup_jobs.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Backups & HA` |
| 27 | `pve_replication` | `/cluster/replication` | `replication_jobs.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Backups & HA` |
| 28 | `pve_ha_res` | `/cluster/ha/resources` | `ha_resources.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | `Backups & HA` |

### Category 5: `operations_jobs`, `security_audit` & `extended_config` (Tasks, Updates, Firewall, RBAC, Syslog, TFA — 6 Endpoints)
| # | ID | Endpoint (`GET /api2/json/...`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Permission Note | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| 29 | `pve_tasks` | `/cluster/tasks` | `cluster_tasks.json` | `Core` | `Yes` | `least_core`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | Recent cluster/node/backup task pass/fail log. | `Operations & Health` |
| 30 | `pve_apt_updates` | `/nodes/{node}/apt/update` | `apt_updates.json` | `Extended` | `No` | `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `PVEAuditor` | Pending security/package updates per node. | `Vulnerabilities` |
| 31 | `pve_fw_rules` | `/cluster/firewall/rules` | `firewall_rules.json` | `Extended` | `No` | `security_audit`, `migration_sizing`, `all_readonly` | `least_readonly` | `PVEAuditor` | Datacenter-level firewall rules. | `Security & Audit` |
| 32 | `pve_access_rbac` | `/access/users` & `/access/roles` & `/access/acl` | `access_rbac.json` | `Core` | `Yes` | `least_core`, `security_audit`, `all_readonly` | `least_readonly` | `PVEAuditor` | Lists PVE/PAM/LDAP users, roles, and ACL bindings. | `Security & Audit` |
| 33 | `pve_syslog` | `/nodes/{node}/syslog?limit=200` | `node_syslog.json` | `Extended` | `No` | `security_audit`, `health_sla`, `all_readonly` | `multi_readonly` | `PVEAuditor`, `Sys.Syslog` | `Sys.Syslog` is NOT in `PVEAuditor`; returns HTTP `403` without it. | `Security & Audit` |
| 34 | `pve_access_tfa` | `/access/tfa` | `access_tfa.json` | `Extended` | `No` | `security_audit`, `all_readonly` | `elevated_optional` | `Administrator` *(May Be Required)* | Auditing 2FA/TFA entries for *other* users may return HTTP `403` under `PVEAuditor`. | `Security & Audit` |

---

## 4. 8-Column Pre-Parsing Report Header Specification (`Baseline` vs. `Extended`)

> **Strict Standards:** 1 raw field per row; raw Bytes preserved; `Baseline = Yes` represents the core virtualization inventory.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | Baseline |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `Cluster & Nodes` | Identity | Node Name | `data[].node` | `nodes.json` | Text | Direct 1:1 pull | `VMs & LXCs` | `Yes` |
| `Cluster & Nodes` | Identity | Node Status | `data[].status` | `nodes.json` | Status | `online` / `offline` | — | `Yes` |
| `Cluster & Nodes` | OS & Lifecycle | PVE Release Version | `data.version` | `version.json` | Text | Correlates against Proxmox VE EOL / CVE DB | `Vulnerabilities` | `Yes` |
| `Cluster & Nodes` | Compute | Physical CPU Cores | `data[].maxcpu` | `nodes.json` | Count | Direct integer | — | `Yes` |
| `Cluster & Nodes` | Compute | Total Host RAM (Bytes) | `data[].maxmem` | `nodes.json` | Bytes (Raw) | Raw Bytes (`÷ 1024^3 = GiB`) | — | `Yes` |
| `Cluster & Nodes` | Licensing | Subscription Status | `data.status` | `node_subscription.json` | Status | `Active` / `NotFound` / `Invalid` | — | `Yes` |
| `VMs & LXCs` | Identity | VM / CT ID (`vmid`) | `data[].vmid` | `cluster_resources.json` | Integer | Unique cluster-wide numeric ID (`100`..`999999`) | `Snapshots` | `Yes` |
| `VMs & LXCs` | Identity | Workload Type | `data[].type` | `cluster_resources.json` | Enum | `qemu` (Full VM) vs. `lxc` (Linux Container) | — | `Yes` |
| `VMs & LXCs` | Identity | Workload Name | `data[].name` | `cluster_resources.json` | Text | Direct 1:1 pull | — | `Yes` |
| `VMs & LXCs` | Compute | Assigned vCPUs | `data[].maxcpu` | `cluster_resources.json` | Count | Direct integer | — | `Yes` |
| `VMs & LXCs` | Compute | Assigned RAM (Bytes) | `data[].maxmem` | `cluster_resources.json` | Bytes (Raw) | Raw Bytes (`÷ 1024^3 = GiB`) | — | `Yes` |
| `VMs & LXCs` | Storage | Provisioned Disk (Bytes) | `data[].maxdisk` | `cluster_resources.json` | Bytes (Raw) | Primary boot/root disk allocation in Bytes | — | `Yes` |
| `VMs & LXCs` | Network *(Ext)* | Guest Agent IPv4 | `data.result[].ip-addresses[].ip-address` | `qemu_agent_net.json` | IPv4 | Requires QEMU Guest Agent installed inside VM | — | `No` |
| `Storage` | Identity | Storage Pool ID | `data[].storage` | `node_storage.json` | Text | Direct 1:1 pull | — | `Yes` |
| `Storage` | Identity | Shared Flag (`0` / `1`) | `data[].shared` | `node_storage.json` | Boolean (`0`/`1`) | **CRITICAL:** Deduplicate `shared == 1` pools across cluster nodes! | — | `Yes` |
| `Storage` | Capacity | Total Capacity (Bytes) | `data[].total` | `node_storage.json` | Bytes (Raw) | Raw Bytes (`÷ 1024^3 = GiB`) | — | `Yes` |
| `Storage` | Capacity | Used Capacity (Bytes) | `data[].used` | `node_storage.json` | Bytes (Raw) | Raw Bytes (`÷ 1024^3 = GiB`) | — | `Yes` |
| `Networking` | Interface | Bridge / NIC Name | `data[].iface` | `node_network.json` | Text | `vmbr0`, `bond0`, `eno1` | — | `Yes` |
| `Backups & HA` | Backup | Backup Schedule & Target | `data[].schedule` | `backup_jobs.json` | Text | Cron/calendar schedule (`vzdump` / PBS target) | — | `Yes` |
| `Security & Audit` | Firewall *(Ext)* | Cluster Firewall Action | `data[].action` | `firewall_rules.json` | Status | `ACCEPT` / `DROP` / `REJECT` | — | `No` |

---

## 5. Zero-Access Synthetic Payload Contract

### `nodes.json` (`GET /api2/json/nodes`)
```json
{
  "data": [
    {
      "node": "pve-node-01",
      "status": "online",
      "maxcpu": 64,
      "cpu": 0.18,
      "maxmem": 274877906944,
      "mem": 148176371712,
      "uptime": 5184200
    }
  ]
}
```

### `cluster_resources.json` (`GET /api2/json/cluster/resources` — Excerpt)
```json
{
  "data": [
    {
      "id": "qemu/101",
      "type": "qemu",
      "vmid": 101,
      "name": "erp-app-01",
      "node": "pve-node-01",
      "status": "running",
      "maxcpu": 8,
      "maxmem": 34359738368,
      "maxdisk": 214748364800
    },
    {
      "id": "lxc/201",
      "type": "lxc",
      "vmid": 201,
      "name": "nginx-proxy-01",
      "node": "pve-node-01",
      "status": "running",
      "maxcpu": 2,
      "maxmem": 4294967296,
      "maxdisk": 21474836480
    }
  ]
}
```

### Edge Case — `error_403_syslog.json` (Expected HTTP `403` When Running `/syslog` Without `Sys.Syslog`)
```json
{
  "data": null,
  "message": "Permission check failed (/nodes/pve-node-01, Sys.Syslog)\n"
}
```

---

## 6. Critical Proxmox VE Validation Traps (Types A–D)

| Trap # | Type | Title | Root Cause & Validation Guardrail |
| :---: | :---: | :--- | :--- |
| **1** | **Type B** | **API Token `--privsep 1` Causes Silent HTTP `403` / Empty Lists** | By default, Proxmox enables Privilege Separation (`privsep=1`) on new API tokens. Even if the parent user has `PVEAuditor` on `/`, the token has **zero permissions** until you either create it with `--privsep 0` OR explicitly assign `PVEAuditor` to the token itself! |
| **2** | **Type D** | **Shared Storage Double-Counting Across Cluster Nodes** | `GET /nodes/{node}/storage` reports shared NFS, Ceph, and iSCSI/LVM pools on *every* node in a 5-node cluster. Summing `total`/`used` across all nodes multiplies shared storage by 5x—always deduplicate rows where `shared == 1` by `storage` name! |
| **3** | **Type B** | **`agent/network-get-interfaces` Fails When QEMU Guest Agent Is Missing** | Calling `/agent/network-get-interfaces` on a powered-off VM or a VM without `qemu-guest-agent` returns HTTP `500` (`QEMU guest agent is not running`). Always treat as optional and skip gracefully. |
| **4** | **Type D** | **QEMU VMs vs. LXC Containers Separated** | Proxmox runs both full KVM VMs (`qemu`) and Linux Containers (`lxc`). Querying only `/qemu` misses all LXC workloads—always collect both (or use `/cluster/resources`). |
| **5** | **Type D** | **Proxmox VE 7.x Is Past End of Life** | Proxmox VE 7.x reached EOL in **July 2024**. Flag any `version.json` starting with `7.` immediately. |