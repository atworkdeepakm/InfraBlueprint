# Device Blueprint: Pure Storage (Everpure) FlashArray — Full Read-Only Catalog (Purity//FA 6.4–6.7+ / 6.0–6.3 / 5.3)

> **Schema Version:** `2.0` *(Full Read-Only Catalog + 3-Tier Permission Engine + Extended Fields)* | **Blueprint ID:** `pure-flasharray` | **Domain:** `Storage (SAN / Unified)`
>
> **Verification Status:** `official-verified` *(Pure Storage / Everpure FlashArray REST API 2.x Reference `fa2.54` / `fa2.x`, Purity//FA CLI Reference, Official Role & Privilege Matrix `readonly` / `ops_admin` / `storage_admin` / `array_admin` — verified Dec 2026)*
>
> **Scope:** Single FlashArray (`//XL`, `//X`, `//C`, `//E`) — Full Read-Only SAN Block, Replication, Security, Audit, Network & Extended Config Surface *(Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IP `192.0.2.50`)*

---

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping
* **Step 1 — Device Type:** `Storage (SAN / Unified)`
* **Step 2 — Brand:** `Pure Storage (Everpure)`
* **Step 3 — Device Model / Hardware Tiers:**
  1. `FlashArray//XL` *(Flagship Mission-Critical NVMe)*
  2. `FlashArray//X` *(Performance NVMe Enterprise SAN)*
  3. `FlashArray//C` *(Capacity-Optimized QLC All-Flash)*
  4. `FlashArray//E` *(Entry / Bulk QLC All-Flash)*
* **Step 4 — OS / Firmware Version (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | REST API Base | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- |
| **Purity//FA 6.4 – 6.7+** *(Canonical Base)* | **Current Flagship** | `/api/2.26` – `/api/2.54+` | Full 40-endpoint read-only REST v2 catalog including `/audits`, `/kmip`, `/certificates`, `/syslog-servers`, `/smtp-servers`, `/snmp-agents`, `/maintenance-windows`, `/support`, `/offloads`, and SafeMode telemetry. |
| **Purity//FA 6.0 – 6.3** | **Supported 6.x** | `/api/2.0` – `/api/2.25` | Core 28 SAN endpoints work identically; some newer 2.26+ extended endpoints (`/maintenance-windows`, newer `/support` or `/kmip` attributes) may return HTTP `404` and are skipped gracefully by the collector. |
| **Purity//FA 5.3** | **Legacy / Bridge** | REST v1.19 ONLY *(No v2)* | **Red Version Delta Alert:** REST API v2 (`/api/2.x`) is NOT supported on Purity 5.3. Switch to **SSH CLI (`pure* --csv`)** or upgrade Purity. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 REST API v2 (HTTPS TCP 443)`** — *Preferred & complete; exposes all 40 read-only `GET` endpoints with `continuation_token` pagination.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 SSH CLI (pure* --csv — TCP 22)`** — *Fallback for Purity 5.3 or firewalled HTTPS.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 FlashArray Web GUI (HTTPS TCP 443)`** — *Manual visual verification only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)
* **`cpeVendor`:** `purestorage`
* **`cpeProduct`:** `purity_fa`
* **`endoflifeSlug`:** `null` *(Track via Master DB from Pure1 / Everpure Support Lifecycle & Security Advisories)*

---

## 2. Permission Catalog (3-Tier Dynamic RBAC Model)

Pure Storage FlashArray defines four built-in administrative roles (`readonly`, `ops_admin`, `storage_admin`, `array_admin`). **Nearly the entire read-only `GET` catalog works under `readonly` (Tier 1)**; only a small set of sensitive security/admin/token-inspection endpoints may require elevated roles or return `403 Forbidden` depending on Purity policy.

| Tier | Role / Scope (`roleOrScope`) | Summary | Dynamic Client Setup Steps (`setupSteps` — Shown on `Requirements` Only When Active) |
| :--- | :--- | :--- | :--- |
| **Tier 1 (`least_readonly`)** | `readonly` | Built-in read-only role. Can view array state, capacity, volumes, hosts, ports, performance, alerts, and standard system configuration; cannot alter state. | 1. GUI: `Settings -> Users -> +` -> create `collector_ro` with Role **`readonly`** -> click `...` -> **Create API Token**.<br>2. CLI: `pureadmin create --role readonly collector_ro` then `pureadmin create --api-token collector_ro` and `pureadmin list --api-token --expose collector_ro`. |
| **Tier 2 (`multi_readonly`)** | `ops_admin` | Superset of `readonly` for operations/support telemetry (such as Remote Assistance / Support status inspection) without storage write privileges. | Assign Role = **`ops_admin`** (instead of `readonly`) if your client's Purity policy restricts `/support` remote-assist visibility under `readonly`. |
| **Tier 3 (`elevated_optional`)** | `array_admin` *(May Be Required)* | Full array administrator role. **Avoid unless strictly required**—only needed if inspecting other users' API token metadata (`/admins/api-tokens`) or restricted security/KMIP/certificate details that return HTTP `403` under `readonly`. | **Warning:** `array_admin` grants full write/config privileges. Prefer unchecking Tier 3 endpoints in `API & Scope` to stay 100% read-only. |

---

## 3. Full Categorized Read-Only `GET` Endpoint Catalog (40 Verified Endpoints)

> **Auth & Discovery Flow:** `GET /api/api_version` (discover highest `2.x`) -> `POST /api/2.x/login` (Header `api-token: <TOKEN>` -> capture `x-auth-token` response header) -> Loop selected `GET /api/2.x/...` endpoints with `continuation_token` pagination -> `POST /api/2.x/logout` in `finally:`.

### Category 1: `core_identity` (System, Hardware & Firmware — 6 Endpoints)
| # | ID | Endpoint (`GET /api/2.x/...`) | Output File | Core / Ext | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| 1 | `fa_arrays` | `/arrays` | `arrays.json` | `Core` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Systeminfo`, `Vulnerabilities` |
| 2 | `fa_controllers` | `/controllers` | `controllers.json` | `Core` | `least_core`, `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Systeminfo`, `Hardware & Drives` |
| 3 | `fa_hardware` | `/hardware` | `hardware.json` | `Core` | `least_core`, `infra_inventory`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Systeminfo`, `Hardware & Drives` |
| 4 | `fa_drives` | `/drives` | `drives.json` | `Core` | `least_core`, `infra_inventory`, `capacity_finops`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Hardware & Drives` |
| 5 | `fa_software` | `/software` | `software.json` | `Core` | `least_core`, `infra_inventory`, `security_audit`, `all_readonly` | `least_readonly` | `readonly` | `Systeminfo`, `Vulnerabilities` |
| 6 | `fa_software_checks` | `/software/installation-steps` | `software_steps.json` | `Extended` | `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Systeminfo` |

### Category 2: `capacity_storage` (Space, Volumes & Volume Groups — 7 Endpoints)
| # | ID | Endpoint (`GET /api/2.x/...`) | Output File | Core / Ext | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| 7 | `fa_arrays_space` | `/arrays/space` | `arrays_space.json` | `Core` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `readonly` | `Systeminfo` |
| 8 | `fa_volumes` | `/volumes` | `volumes.json` | `Core` | `least_core`, `infra_inventory`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `readonly` | `Device(Block)` |
| 9 | `fa_volumes_space` | `/volumes/space` | `volumes_space.json` | `Core` | `least_core`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `readonly` | `Device(Block)` |
| 10 | `fa_volume_groups` | `/volume-groups` | `volume_groups.json` | `Core` | `least_core`, `migration_sizing`, `capacity_finops`, `all_readonly` | `least_readonly` | `readonly` | `Device(Block)` |
| 11 | `fa_vg_space` | `/volume-groups/space` | `volume_groups_space.json` | `Extended` | `capacity_finops`, `all_readonly` | `least_readonly` | `readonly` | `Device(Block)` |
| 12 | `fa_vol_snaps` | `/volume-snapshots` | `volume_snapshots.json` | `Core` | `least_core`, `migration_sizing`, `capacity_finops`, `security_audit`, `all_readonly` | `least_readonly` | `readonly` | `Snapshot_Detail` |
| 13 | `fa_vol_snaps_tx` | `/volume-snapshots/transfer` | `volume_snapshots_transfer.json` | `Extended` | `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Snapshot_Detail` |

### Category 3: `workloads_compute` (Hosts, Host Groups & LUN Masking — 6 Endpoints)
| # | ID | Endpoint (`GET /api/2.x/...`) | Output File | Core / Ext | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| 14 | `fa_hosts` | `/hosts` | `hosts.json` | `Core` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `readonly` | `Server info(Initiator_Server)`, `Server info Initiator_ServerWWN` |
| 15 | `fa_hosts_space` | `/hosts/space` | `hosts_space.json` | `Core` | `least_core`, `capacity_finops`, `migration_sizing`, `all_readonly` | `least_readonly` | `readonly` | `Server info(Initiator_Server)` |
| 16 | `fa_host_groups` | `/host-groups` | `host_groups.json` | `Core` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `readonly` | `Host Group` |
| 17 | `fa_hg_space` | `/host-groups/space` | `host_groups_space.json` | `Core` | `least_core`, `capacity_finops`, `all_readonly` | `least_readonly` | `readonly` | `Host Group` |
| 18 | `fa_hosts_hg` | `/hosts/host-groups` | `hosts_host_groups.json` | `Core` | `least_core`, `migration_sizing`, `all_readonly` | `least_readonly` | `readonly` | `Host Group`, `Server info(Initiator_Server)` |
| 19 | `fa_connections` | `/connections` | `connections.json` | `Core` | `least_core`, `migration_sizing`, `all_readonly` | `least_readonly` | `readonly` | `Device(Block)`, `Server info(Initiator_Server)` |

### Category 4: `network_connectivity` (Ports, Initiators, NICs, Subnets & DNS — 5 Endpoints)
| # | ID | Endpoint (`GET /api/2.x/...`) | Output File | Core / Ext | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| 20 | `fa_ports` | `/ports` | `ports.json` | `Core` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `readonly` | `Target Port WWN` |
| 21 | `fa_ports_init` | `/ports/initiators` | `ports_initiators.json` | `Core` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Server info Initiator_ServerWWN` |
| 22 | `fa_net_ifaces` | `/network-interfaces` | `network_interfaces.json` | `Core` | `least_core`, `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `readonly` | `Target Port WWN`, `Systeminfo` |
| 23 | `fa_subnets` | `/subnets` | `subnets.json` | `Extended` | `infra_inventory`, `migration_sizing`, `all_readonly` | `least_readonly` | `readonly` | `Target Port WWN` |
| 24 | `fa_dns` | `/dns` | `dns.json` | `Extended` | `infra_inventory`, `security_audit`, `all_readonly` | `least_readonly` | `readonly` | `Systeminfo` |

### Category 5: `protection_backup` (Protection Groups, Pods, Replication & Offloads — 5 Endpoints)
| # | ID | Endpoint (`GET /api/2.x/...`) | Output File | Core / Ext | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| 25 | `fa_pgroups` | `/protection-groups` | `protection_groups.json` | `Core` | `least_core`, `migration_sizing`, `security_audit`, `all_readonly` | `least_readonly` | `readonly` | `Protection Groups & Alerts` |
| 26 | `fa_pods` | `/pods` | `pods.json` | `Core` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Protection Groups & Alerts` |
| 27 | `fa_array_conns` | `/array-connections` | `array_connections.json` | `Core` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Protection Groups & Alerts` |
| 28 | `fa_replica_links` | `/pods/replica-links` | `pods_replica_links.json` | `Core` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Protection Groups & Alerts` |
| 29 | `fa_offloads` | `/offloads` | `offloads.json` | `Extended` | `migration_sizing`, `security_audit`, `all_readonly` | `least_readonly` | `readonly` | `Protection Groups & Alerts` |

### Category 6: `operations_jobs` (Performance, Balance, Alerts & Maintenance — 6 Endpoints)
| # | ID | Endpoint (`GET /api/2.x/...`) | Output File | Core / Ext | Purposes | Permission Tier | Required Roles | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| 30 | `fa_perf_arrays` | `/arrays/performance` | `arrays_performance.json` | `Core` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Performance Metrics` |
| 31 | `fa_perf_vols` | `/volumes/performance` | `volumes_performance.json` | `Core` | `least_core`, `migration_sizing`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Performance Metrics` |
| 32 | `fa_perf_hosts` | `/hosts/performance` | `hosts_performance.json` | `Core` | `least_core`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Performance Metrics` |
| 33 | `fa_perf_balance` | `/hosts/performance/balance` | `hosts_performance_balance.json` | `Core` | `least_core`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Performance Metrics` |
| 34 | `fa_alerts` | `/alerts` | `alerts.json` | `Core` | `least_core`, `health_sla`, `security_audit`, `all_readonly` | `least_readonly` | `readonly` | `Protection Groups & Alerts` |
| 35 | `fa_maint_win` | `/maintenance-windows` | `maintenance_windows.json` | `Extended` | `health_sla`, `all_readonly` | `least_readonly` | `readonly` | `Protection Groups & Alerts` |

### Category 7: `security_audit` & `extended_config` (RBAC, Audits, KMIP, Certs, Syslog, SNMP, Support — 5+ Endpoints)
| # | ID | Endpoint (`GET /api/2.x/...`) | Output File | Core / Ext | Purposes | Permission Tier | Required Roles | Permission Note | Unlocks Sheet(s) |
| :-: | :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- | :--- |
| 36 | `fa_admins` | `/admins` | `admins.json` | `Core` | `least_core`, `security_audit`, `all_readonly` | `least_readonly` | `readonly` | Standard read-only lists local admin accounts & roles. | `User` |
| 37 | `fa_dir_svcs` | `/directory-services` | `directory_services.json` | `Core` | `security_audit`, `all_readonly` | `least_readonly` | `readonly` | Returns AD/LDAP URIs, Base DN, and group mappings (no bind passwords). | `User` |
| 38 | `fa_audits` | `/audits?limit=500` | `audits.json` | `Extended` | `security_audit`, `all_readonly` | `least_readonly` | `readonly` | Always cap with `?limit=500` or time filter to avoid pulling multi-year audit history. | `Security & Audit (Extended)` |
| 39 | `fa_syslog_smtp` | `/syslog-servers` & `/smtp-servers` & `/snmp-agents` | `syslog_smtp_snmp.json` | `Extended` | `security_audit`, `health_sla`, `all_readonly` | `least_readonly` | `readonly` | Verifies SIEM forwarding, email alerting, and SNMPv3 posture. | `Security & Audit (Extended)` |
| 40 | `fa_support` | `/support` | `support.json` | `Extended` | `security_audit`, `health_sla`, `all_readonly` | `multi_readonly` | `ops_admin` | PhoneHome & Remote Assistance session state; `ops_admin` recommended if `readonly` is restricted. | `Security & Audit (Extended)` |
| 41 | `fa_kmip_certs` | `/kmip` & `/certificates` | `kmip_certificates.json` | `Extended` | `security_audit`, `all_readonly` | `elevated_optional` | `array_admin` | External KMS (KMIP) & TLS certificate expiry details may return `403` on hardened `readonly` accounts. | `Security & Audit (Extended)` |
| 42 | `fa_api_tokens` | `/admins/api-tokens` | `admins_api_tokens.json` | `Extended` | `security_audit`, `all_readonly` | `elevated_optional` | `array_admin` | Viewing *other* users' API token expiry metadata requires `array_admin` (`readonly` sees only its own token). | `User` |

---

## 4. Extended Available Report Fields (`isExtendedField: true`)

> Keep all 12 core report sheets intact. When **`+ Extended Fields`** is toggled ON in `Report` (or `Select All Read-Only` / `Security & Audit` is selected), expose these additional verified raw fields:

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `Systeminfo` | Security *(Extended)* | SafeMode Eradication Delay (ms) | `items[0].eradication_config.eradication_delay` | `arrays.json` | Milliseconds | `[WHAT]` SafeMode ransomware eradication timer `[WHY]` Verifies immutable snapshot protection window (`86400000` = 24h; `1209600000` = 14d) `[RULE]` Raw ms (`÷ 86400000 = Days`) | — |
| `Systeminfo` | Network *(Extended)* | DNS Servers | `items[0].nameservers[]` | `dns.json` | Text (List) | `[WHAT]` Configured array DNS resolvers `[WHY]` Validates name resolution for AD/LDAP, NTP, and PhoneHome `[RULE]` Join array with semicolon | — |
| `Device(Block)` | QoS *(Extended)* | Volume IOPS Limit | `items[].qos.iops_limit` | `volumes.json` | IOPS | `[WHAT]` Configured per-volume IOPS cap `[WHY]` Identifies throttled workloads during migration sizing `[RULE]` Direct integer (`null` = unlimited) | — |
| `Device(Block)` | QoS *(Extended)* | Volume Bandwidth Limit (B/s) | `items[].qos.bandwidth_limit` | `volumes.json` | Bytes/sec | `[WHAT]` Configured per-volume throughput cap `[WHY]` Identifies bandwidth-throttled LUNs `[RULE]` Raw Bytes/sec (`null` = unlimited) | — |
| `Security & Audit (Extended)` | SIEM *(Extended)* | Syslog Server URI | `items[].uri` | `syslog_smtp_snmp.json` | Text | `[WHAT]` External SIEM / Syslog target (`tls://...`) `[WHY]` Verifies centralized security logging `[RULE]` Direct string | — |
| `Security & Audit (Extended)` | Support *(Extended)* | Remote Assist Status | `items[0].remote_assist_active` | `support.json` | Boolean | `[WHAT]` Whether Pure Support remote tunnel is currently open `[WHY]` Security compliance check `[RULE]` Direct boolean | — |
| `Security & Audit (Extended)` | Encryption *(Extended)* | KMIP Server URIs | `items[].uris[]` | `kmip_certificates.json` | Text (List) | `[WHAT]` External Key Management (KMIP) endpoints `[WHY]` Validates enterprise key management posture `[RULE]` Join array; empty if internal key mgmt | — |
| `Security & Audit (Extended)` | Certificates *(Extended)* | TLS Cert Valid To (Epoch ms) | `items[].valid_to` | `kmip_certificates.json` | Epoch ms | `[WHAT]` Array HTTPS certificate expiration timestamp `[WHY]` Prevents expired TLS cert outages `[RULE]` Raw Epoch ms | — |

---

## 5. Zero-Access Synthetic Payload Contract (Extended Endpoints)

> **Notice:** 100% synthetic generic examples grounded in official Pure Storage FlashArray REST API 2.x schemas using RFC 5737 test IP `192.0.2.50`.

### `syslog_smtp_snmp.json` (`GET /api/2.x/syslog-servers`)
```json
{
  "items": [
    {
      "name": "siem-prod-01",
      "uri": "tls://192.0.2.200:6514",
      "services": ["management", "security"]
    }
  ]
}
```

### `support.json` (`GET /api/2.x/support`)
```json
{
  "items": [
    {
      "phonehome_enabled": true,
      "remote_assist_active": false,
      "remote_assist_status": "disconnected"
    }
  ]
}
```

### `kmip_certificates.json` (`GET /api/2.x/certificates`)
```json
{
  "items": [
    {
      "name": "management",
      "status": "self-signed",
      "common_name": "FA-PROD-01.corp.local",
      "valid_from": 1735689600000,
      "valid_to": 1893456000000,
      "key_size": 2048
    }
  ]
}
```

### Edge Case — `error_403_elevated_role.json` (Expected HTTP `403` When Running Tier 3 Endpoint Under `readonly`)
```json
{
  "errors": [
    {
      "message": "User is not authorized to perform this operation (requires array_admin)."
    }
  ]
}
```