# Device Blueprint: Dell PowerScale (Isilon) — Full Read-Only Catalog (OneFS 9.15 / 9.10 / 9.7 LTS / 9.5)

> **Schema Version:** `2.0` *(Full Read-Only Catalog + 3-Tier Permission Engine + Baseline vs. Extended Fields)* | **Blueprint ID:** `dell-powerscale-isilon` | **Domain:** `Storage (NAS / Scale-Out)`
>
> **Verification Status:** `official-verified` *(Dell PowerScale OneFS Platform API [PAPI] Reference, OneFS CLI Administration Guide, OneFS RBAC Privilege Matrix — verified Dec 2026)*
>
> **Scope:** Single PowerScale / Isilon OneFS Cluster (3+ Nodes in a Single `/ifs` Global Namespace) *(Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IP `192.0.2.90`)*

---

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping
* **Step 1 — Device Type:** `Storage (NAS / Scale-Out)`
* **Step 2 — Brand:** `Dell Technologies`
* **Step 3 — Device Model / Hardware Tiers:**
  1. **PowerScale All-Flash (`F210`, `F710`, `F910`, `F200`, `F600`, `F900`):** NVMe scale-out NAS nodes for high-throughput AI, media, and enterprise file workloads.
  2. **PowerScale Hybrid & Archive (`H700`, `H7000`, `A300`, `A3000`):** Capacity-dense scale-out NAS nodes.
  3. **Legacy Isilon Gen6 (`H400`, `H500`, `H600`, `F800`, `A200`, `A2000`):** Older chassis running OneFS 9.x; identical PAPI/CLI schema, flagged for hardware EOSL.
* **Step 4 — OS / Release Version (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | PAPI Base (`:8080`) | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- |
| **OneFS 9.10 – 9.15+** *(Canonical Base)* | **Current Flagship** | `/platform/<ver>/...` *(up to v21+)* | Current flagship track; full 32-endpoint PAPI catalog including S3 buckets, SmartLock WORM, Multi-Tenant Access Zones, and modern Datamover/SyncIQ telemetry. |
| **OneFS 9.7 LTS** | **Active Enterprise LTS** | `/platform/<ver>/...` *(up to v18)* | Widely deployed Long-Term Support baseline; 99% PAPI parity on core Cluster, Nodes, Pools, Quotas, SMB/NFS, Snapshots, and SyncIQ. |
| **OneFS 9.5 / 9.4 & Older** | **Aging / Approaching EOS** | `/platform/<ver>/...` *(v14–v16)* | **Amber/Red Lifecycle Alert:** Verify exact EOS date against Dell OneFS Lifecycle Matrix. Core `/platform/1/`–`/platform/12/` endpoints work identically; newer S3/Datamover endpoints may return HTTP `404`. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 OneFS Platform API — PAPI (HTTPS TCP 8080)`** — *Preferred & structured JSON; supports Session Cookie (`isisessid` + `X-CSRF-Token`) or Basic Auth, `resume` token pagination, and `?zone=<zone>` multi-tenant queries.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 OneFS SSH CLI (`isi ... --format=json` — TCP 22)`** — *Universal fallback when TCP 8080 is firewalled; native `--format=json` avoids text-table parsing fragility.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 OneFS WebUI (HTTPS TCP 8080)`** — *Manual visual verification only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)
* **`cpeVendor`:** `dell`
* **`cpeProduct`:** `powerscale_onefs`
* **`endoflifeSlug`:** `null` *(Track via Master DB from Dell PowerScale OneFS Support Lifecycle & Hardware EOSL)*

---

## 2. Permission Catalog (3-Tier Dynamic RBAC Model)

OneFS uses granular privilege tokens (`ISI_PRIV_*`) assigned to Roles. **Never use `root` or `SystemAdmin` for discovery.** Create a dedicated custom read-only role (or use built-in `AuditAdmin` for audit/security visibility).

| Tier | Role / Scope (`roleOrScope`) | Summary | Dynamic Client Setup Steps (`setupSteps` — Shown on `Requirements` Only When Active) |
| :--- | :--- | :--- | :--- |
| **Tier 1 (`least_readonly`)** | `CollectorRO` *(Custom Read-Only Role)* | Read-only access to PAPI (`ISI_PRIV_LOGIN_PAPI`), Cluster, Nodes, Storage Pools, Network, Quotas, Snapshots, SyncIQ, SMB/NFS/S3 config, and Alerts. Zero write/modify privileges. | 1. SSH to any node as `root`/`compadmin`.<br>2. Create user: `isi auth users create collector_ro --password <PASS> --enabled true`<br>3. Create role: `isi auth roles create CollectorRO`<br>4. Add read-only privileges: `ISI_PRIV_LOGIN_PAPI`, `ISI_PRIV_CLUSTER`, `ISI_PRIV_DEVICES`, `ISI_PRIV_STATISTICS`, `ISI_PRIV_NETWORK`, `ISI_PRIV_QUOTA`, `ISI_PRIV_SNAPSHOT`, `ISI_PRIV_SYNCIQ`, `ISI_PRIV_SMB`, `ISI_PRIV_NFS`, `ISI_PRIV_S3`, `ISI_PRIV_EVENT`, `ISI_PRIV_LICENSE`, `ISI_PRIV_AUTH` *(all with `:r` read-only flag where supported)* and bind `collector_ro`. |
| **Tier 2 (`multi_readonly`)** | `AuditAdmin` *(Built-in Read-Only Audit Role)* | Adds read-only visibility into protocol audit settings, syslog forwarding, and compliance audit logs without granting write control. | Bind `collector_ro` to built-in **`AuditAdmin`**: `isi auth roles modify AuditAdmin --add-user collector_ro`. |
| **Tier 3 (`elevated_optional`)** | `SecurityAdmin` *(May Be Required)* | Required only if querying restricted SmartLock WORM compliance settings, KMIP/encryption key status, or TLS certificates that return HTTP `403` under `CollectorRO`. | **Warning:** `SecurityAdmin` can modify RBAC/security settings. Prefer unchecking Tier 3 endpoints in `API & Scope` to stay 100% read-only. |

---

## 3. Full Categorized Read-Only PAPI Catalog (`HTTPS TCP 8080` & SSH `isi` Fallback)

> **Auth Flow (`:8080`):** `POST /session/1/session` (`{"username":"collector_ro","password":"...","services":["platform"]}`) -> capture `isisessid` cookie + `X-CSRF-Token` header -> loop selected `GET /platform/...` endpoints with `?resume=<token>` pagination -> mandatory `DELETE /session/1/session` in `finally:`.
> **Access Zone Rule:** First fetch `GET /platform/3/zones`. For every zone-scoped endpoint (`SMB`, `NFS`, `S3`), loop `?zone=<zone_name>` across **every** discovered Access Zone (not just `System`)!

### Category 1: `core_identity` (Cluster, Nodes, Drives, Licenses & Health — 6 Endpoints)
| # | ID | PAPI Endpoint (`GET :8080/...`) | SSH CLI Fallback (`--format=json`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 1 | `isi_cluster_cfg` | `/platform/3/cluster/config` | `isi status -q` | `cluster_config.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `CollectorRO` | `Cluster Summary`, `Vulnerabilities` |
| 2 | `isi_cluster_nodes` | `/platform/12/cluster/nodes` | `isi_for_array -s isi status -n` | `cluster_nodes.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `CollectorRO` | `Nodes & Hardware`, `Vulnerabilities` |
| 3 | `isi_node_drives` | `/platform/3/cluster/nodes/all/drives` | `isi devices drive list --format=json` | `node_drives.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `CollectorRO` | `Nodes & Hardware` |
| 4 | `isi_licenses` | `/platform/5/license/licenses` | `isi license licenses list --format=json` | `licenses.json` | `Core` | `Yes` | `least_core`, `capacity_finops`, `all_readonly` | `least_readonly` | `CollectorRO` | `Cluster Summary` |
| 5 | `isi_version` | `/platform/3/cluster/version` | `isi version` | `cluster_version.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `security_audit`, `all_readonly` | `least_readonly` | `CollectorRO` | `Cluster Summary`, `Vulnerabilities` |
| 6 | `isi_patches` | `/platform/4/upgrade/patches` | `isi upgrade patches list --format=json` | `patches.json` | `Extended` | `No` | `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `CollectorRO` | `Vulnerabilities` |

### Category 2: `capacity_storage` (Storage Pools, Tiers, Quotas & Snapshots — 7 Endpoints)
| # | ID | PAPI Endpoint (`GET :8080/...`) | SSH CLI Fallback (`--format=json`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 7 | `isi_statfs` | `/platform/1/cluster/statfs` | `isi status -q` | `cluster_statfs.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `CollectorRO` | `Cluster Summary`, `Storage Pools` |
| 8 | `isi_nodepools` | `/platform/12/storagepool/nodepools` | `isi storagepool nodepools list --format=json` | `storagepool_nodepools.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `capacity_finops`, `all_readonly` | `least_readonly` | `CollectorRO` | `Storage Pools` |
| 9 | `isi_tiers` | `/platform/3/storagepool/tiers` | `isi storagepool tiers list --format=json` | `storagepool_tiers.json` | `Core` | `Yes` | `least_core`, `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Storage Pools` |
| 10 | `isi_quotas` | `/platform/12/quota/quotas` | `isi quota quotas list --format=json` | `quotas.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `CollectorRO` | `SmartQuotas` |
| 11 | `isi_snapshots` | `/platform/1/snapshot/snapshots` | `isi snapshot snapshots list --format=json` | `snapshots.json` | `Core` | `Yes` | `least_core`, `capacity_finops`, `security_audit`, `all_readonly` | `least_readonly` | `CollectorRO` | `Snapshots & SyncIQ` |
| 12 | `isi_snap_sched` | `/platform/1/snapshot/schedules` | `isi snapshot schedules list --format=json` | `snapshot_schedules.json` | `Extended` | `No` | `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `CollectorRO` | `Snapshots & SyncIQ` |
| 13 | `isi_filepool_pol` | `/platform/4/filepool/policies` | `isi filepool policies list --format=json` | `filepool_policies.json` | `Extended` | `No` | `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Storage Pools` |

### Category 3: `workloads_compute` (Access Zones, SMB Shares, NFS Exports & S3 Buckets — 6 Endpoints)
| # | ID | PAPI Endpoint (`GET :8080/...`) | SSH CLI Fallback (`--format=json`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 14 | `isi_zones` | `/platform/3/zones` | `isi zone zones list --format=json` | `access_zones.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `security_audit`, `all_readonly` | `least_readonly` | `CollectorRO` | `Access Zones & Shares` |
| 15 | `isi_smb_shares` | `/platform/12/protocols/smb/shares?zone={ZONE}` | `isi smb shares list --zone={ZONE} --format=json` | `smb_shares.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Access Zones & Shares` |
| 16 | `isi_nfs_exports` | `/platform/12/protocols/nfs/exports?zone={ZONE}` | `isi nfs exports list --zone={ZONE} --format=json` | `nfs_exports.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Access Zones & Shares` |
| 17 | `isi_s3_buckets` | `/platform/12/protocols/s3/buckets?zone={ZONE}` | `isi s3 buckets list --zone={ZONE} --format=json` | `s3_buckets.json` | `Extended` | `No` | `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `CollectorRO` | `Access Zones & Shares` |
| 18 | `isi_hdfs_racks` | `/platform/1/protocols/hdfs/racks` | `isi hdfs racks list --format=json` | `hdfs_racks.json` | `Extended` | `No` | `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Access Zones & Shares` |
| 19 | `isi_auth_prov` | `/platform/12/auth/providers/summary` | `isi auth status --format=json` | `auth_providers.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `security_audit`, `all_readonly` | `least_readonly` | `CollectorRO` | `Access Zones & Shares` |

### Category 4: `network_connectivity` (Groupnets, Subnets, IP Pools & Interfaces — 4 Endpoints)
| # | ID | PAPI Endpoint (`GET :8080/...`) | SSH CLI Fallback (`--format=json`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 20 | `isi_groupnets` | `/platform/12/network/groupnets` | `isi network groupnets list --format=json` | `network_groupnets.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Networking` |
| 21 | `isi_subnets` | `/platform/12/network/subnets` | `isi network subnets list --format=json` | `network_subnets.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Networking` |
| 22 | `isi_pools` | `/platform/12/network/pools` | `isi network pools list --format=json` | `network_pools.json` | `Core` | `Yes` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Networking` |
| 23 | `isi_interfaces` | `/platform/12/network/interfaces` | `isi network interfaces list --format=json` | `network_interfaces.json` | `Extended` | `No` | `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `CollectorRO` | `Networking` |

### Category 5: `protection_backup` & `operations_jobs` (SyncIQ, Alerts & Stats — 5 Endpoints)
| # | ID | PAPI Endpoint (`GET :8080/...`) | SSH CLI Fallback (`--format=json`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- |
| 24 | `isi_synciq_pol` | `/platform/12/sync/policies` | `isi sync policies list --format=json` | `synciq_policies.json` | `Core` | `Yes` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `CollectorRO` | `Snapshots & SyncIQ` |
| 25 | `isi_synciq_rep` | `/platform/4/sync/reports?limit=200` | `isi sync reports list --format=json` | `synciq_reports.json` | `Extended` | `No` | `health_sla`, `all_readonly` | `least_readonly` | `CollectorRO` | `Snapshots & SyncIQ` |
| 26 | `isi_events` | `/platform/3/event/eventgroup-occurrences?resolved=false` | `isi event groups list --resolved=false --format=json` | `active_events.json` | `Core` | `Yes` | `least_core`, `health_sla`, `security_audit`, `all_readonly` | `least_readonly` | `CollectorRO` | `Alerts & Health` |
| 27 | `isi_stats_cur` | `/platform/1/statistics/current?key=cluster.cpu.sys.avg&key=ifs.bytes.used` | `isi statistics system list --format=json` | `cluster_stats.json` | `Extended` | `No` | `health_sla`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Cluster Summary` |
| 28 | `isi_cloudpools` | `/platform/12/cloud/pools` | `isi cloud pools list --format=json` | `cloudpools.json` | `Extended` | `No` | `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `CollectorRO` | `Storage Pools` |

### Category 6: `security_audit` & `extended_config` (Audit, Roles, SmartLock WORM & Certs — 4 Endpoints)
| # | ID | PAPI Endpoint (`GET :8080/...`) | SSH CLI Fallback (`--format=json`) | Output File | Core / Ext | Baseline | Purposes | Permission Tier | Required Roles | Permission Note | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| 29 | `isi_auth_roles` | `/platform/12/auth/roles` | `isi auth roles list --format=json` | `auth_roles.json` | `Extended` | `No` | `security_audit`, `all_readonly` | `least_readonly` | `CollectorRO` | Lists OneFS RBAC roles and assigned privileges. | `Security & Audit` |
| 30 | `isi_audit_cfg` | `/platform/12/audit/settings` | `isi audit settings view --format=json` | `audit_settings.json` | `Extended` | `No` | `security_audit`, `all_readonly` | `multi_readonly` | `AuditAdmin` | Protocol audit & SIEM forwarding config requires `AuditAdmin`; returns `403` under `CollectorRO` alone. | `Security & Audit` |
| 31 | `isi_smartlock` | `/platform/1/worm/domains` | `isi worm domains list --format=json` | `worm_domains.json` | `Extended` | `No` | `security_audit`, `all_readonly` | `elevated_optional` | `SecurityAdmin` | SmartLock WORM immutability domains may return `403` without `SecurityAdmin`. | `Security & Audit` |
| 32 | `isi_certs` | `/platform/12/certificate/server` | `isi certificate server list --format=json` | `certificates.json` | `Extended` | `No` | `security_audit`, `all_readonly` | `elevated_optional` | `SecurityAdmin` | WebUI/PAPI TLS certificate expiry & issuers may return `403` without `SecurityAdmin`. | `Security & Audit` |

---

## 4. 8-Column Pre-Parsing Report Header Specification (`Baseline` vs. `Extended`)

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | Baseline |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `Cluster Summary` | Identity | Cluster Name | `name` | `cluster_config.json` | Text | Direct 1:1 pull | — | `Yes` |
| `Cluster Summary` | Identity | Cluster GUID | `guid` | `cluster_config.json` | Text | Primary cluster join key | — | `Yes` |
| `Cluster Summary` | OS | OneFS Version | `onefs_version.release` | `cluster_config.json` | Text | Correlates against OneFS EOS / CVE DB | `Vulnerabilities` | `Yes` |
| `Cluster Summary` | Capacity | Total `/ifs` Capacity (Blocks) | `f_blocks` | `cluster_statfs.json` | Blocks (`× f_bsize`) | Multiply `f_blocks * f_bsize` for Raw Bytes (`÷ 1024^4 = TiB`) | `Storage Pools` | `Yes` |
| `Nodes & Hardware` | Node | Node LNN & Model | `nodes[].hardware.product` | `cluster_nodes.json` | Text | Hardware model (`F600`, `H700`, `A300`) | `Vulnerabilities` | `Yes` |
| `Nodes & Hardware` | Node | Node Serial Number | `nodes[].hardware.serial_number` | `cluster_nodes.json` | Text | Hardware warranty & EOSL join key | — | `Yes` |
| `Storage Pools` | Pool | Node Pool Name | `nodepools[].name` | `storagepool_nodepools.json` | Text | SmartPools node pool (`f600_60tb_128gb`) | — | `Yes` |
| `Storage Pools` | Protection | Protection Policy | `nodepools[].protection_policy` | `storagepool_nodepools.json` | Text | Erasure coding level (`+2d:1n`, `+2n`) | — | `Yes` |
| `SmartQuotas` | Quota | Directory Path | `quotas[].path` | `quotas.json` | Path | `/ifs/data/finance` | — | `Yes` |
| `SmartQuotas` | Capacity | Logical Data Used (Bytes) | `quotas[].usage.fslogical` | `quotas.json` | Bytes (Raw) | App-visible logical size (before protection overhead) | — | `Yes` |
| `SmartQuotas` | Capacity | Physical Data Used (Bytes) | `quotas[].usage.fsphysical` | `quotas.json` | Bytes (Raw) | Actual disk space including parity/EC overhead | — | `Yes` |
| `Access Zones & Shares` | Zone | Access Zone Name | `zones[].name` | `access_zones.json` | Text | Tenant isolation boundary (`System`, `Zone_Prod`) | — | `Yes` |
| `Access Zones & Shares` | SMB | SMB Share Name & Path | `shares[].path` | `smb_shares.json` | Path | Collected per `?zone=` loop! | — | `Yes` |
| `Access Zones & Shares` | NFS | NFS Export Paths | `exports[].paths[]` | `nfs_exports.json` | Path | Collected per `?zone=` loop! | — | `Yes` |
| `Snapshots & SyncIQ` | DR | SyncIQ Target Host | `policies[].target_host` | `synciq_policies.json` | Text | Remote DR PowerScale cluster | — | `Yes` |
| `Security & Audit` | Audit *(Ext)* | Protocol Auditing Enabled | `settings.audited_zones[]` | `audit_settings.json` | Text (List) | Verifies SMB/NFS audit logging coverage | — | `No` |
| `Security & Audit` | WORM *(Ext)* | SmartLock Domain Type | `domains[].type` | `worm_domains.json` | Status | `enterprise` vs `compliance` WORM lock | — | `No` |

---

## 5. Zero-Access Synthetic Payload Contract

### `cluster_config.json` (`GET :8080/platform/3/cluster/config`)
```json
{
  "name": "isilon-prod-01",
  "guid": "000c29a1b2c3d4e5f60718293a4b5c6d7e8f",
  "onefs_version": {
    "release": "v9.10.0.0",
    "build": "B_9_10_0_014(RELEASE)"
  },
  "is_compliance": false,
  "local_devid": 1
}
```

### `access_zones.json` (`GET :8080/platform/3/zones`)
```json
{
  "zones": [
    { "id": "System", "name": "System", "path": "/ifs", "groupnet": "groupnet0" },
    { "id": "Zone_Finance", "name": "Zone_Finance", "path": "/ifs/finance", "groupnet": "groupnet0" }
  ]
}
```

---

## 6. Critical PowerScale / Isilon Validation Traps (Types A–D)

| Trap # | Type | Title | Root Cause & Validation Guardrail |
| :---: | :---: | :--- | :--- |
| **1** | **Type A** | **Missing 90% of SMB/NFS Shares Without `?zone=` Loop** | Calling `/protocols/smb/shares` without `?zone=<name>` returns ONLY the `System` zone. Always query `/platform/3/zones` first and loop every Access Zone! |
| **2** | **Type D** | **Summing `fslogical` + `fsphysical` in SmartQuotas** | `fslogical` is user file size; `fsphysical` includes FEC/protection overhead. Never sum them together. |
| **3** | **Type A** | **Truncated Lists Without `resume` Token Pagination** | Large clusters with 1,000+ quotas or shares paginate via `resume`. Loop `?resume=<token>` until `resume` is `null`. |
| **4** | **Type B** | **Querying Port `443` Instead of `8080`** | OneFS WebUI and PAPI listen on **HTTPS TCP `8080`**, not `443`. |
| **5** | **Type B** | **Forgetting `DELETE /session/1/session`** | Leaving PAPI sessions open exhausts the cluster's session limit. Always log out in `finally:`. |