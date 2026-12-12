# InfraBlueprint — `docs/specs/` Master Sync Queue

> **Generated:** 2026-12-09 | **Specs Scanned:** `28` `.md` files (`26` distinct devices) | **Currently Registered in `src/data/registry.ts`:** `40` devices
>
> **Queue Summary:** `0` `UPGRADE (v2)` | `0` `CREATE (v2)` pending (`4` done) | `0` `CREATE (og)` pending (`20` done) | `2` `SKIP (Already Synced)` | **Total Pending:** `0` devices

---

## Execution Rules
1. Process strictly **ONE device at a time** (complete, register, parity-check, `npm run validate-blueprints`, and `npm run build` before starting the next).
2. Zero truncation: every endpoint, CLI command, report header row, RFC 5737 synthetic payload, 2D Architecture SVG, Object Model, and validation trap must be included.
3. Pause cleanly after every **3 completed devices** in standard chat for review.

---

## Priority 1 — `UPGRADE (v2)` (0 Pending)

_None pending — `Pure Storage FlashArray` (`src/data/blueprints/pureFlashArray.json`) is already enriched to v2.0 + Baseline mode._

---

## Priority 2 — `CREATE (v2)` (3 Pending)

- [x] **#1 — Dell PowerProtect Data Domain (DDPE & DDVE)** (`dell-data-domain`)
  - **Domain:** Backup & Data Protection
  - **Source Spec(s):** `dell_powerprotect_data_domain_full_catalog_blueprint_v2_0.md` *(primary v2)* + `dell_powerprotect_data_domain_blueprint.md` *(og cross-check)*
  - **Target File:** `src/data/blueprints/dellDataDomain.ts`
  - **Catalog Match:** `cat-dell-powerprotect-dd`
  - **Status:** Done | Endpoints: 28 REST + 28 CLI | Sheets: 13 (12 Baseline + 1 Ext) | Build: PASS

- [x] **#2 — Proxmox Virtual Environment (PVE)** (`proxmox-ve`)
  - **Domain:** Virtualization & Containers
  - **Source Spec(s):** `proxmox_ve_full_catalog_blueprint_v2_0.md` *(primary v2)* + `proxmox_ve_blueprint.md` *(og cross-check)*
  - **Target File:** `src/data/blueprints/proxmoxVe.ts`
  - **Catalog Match:** `cat-proxmox-ve`
  - **Status:** Done | Endpoints: 34 REST + 34 CLI | Sheets: 10 (9 Baseline + 1 Ext) | Build: PASS

- [x] **#3 — Dell PowerScale / Isilon (OneFS)** (`dell-powerscale-isilon`)
  - **Domain:** Storage (SAN / NAS)
  - **Source Spec(s):** `dell_powerscale_isilon_onefs_full_catalog_blueprint_v2_0.md` *(v2)*
  - **Target File:** `src/data/blueprints/dellPowerScale.ts`
  - **Catalog Match:** `cat-dell-powerscale`
  - **Status:** Done | Endpoints: 32 REST + 32 CLI | Sheets: 10 (9 Baseline + 1 Ext) | Build: PASS

- [x] **#4 — Microsoft 365 Tenant (Graph + Exchange Online PS + Admin Center)** (`microsoft-365-tenant`)
  - **Domain:** Identity & SaaS
  - **Source Spec(s):** `microsoft_365_full_catalog_blueprint_v2_0.md` *(primary v2)* + official Microsoft Graph v1.0 OpenAPI specs (all 39 workloads)
  - **Target File:** `src/data/blueprints/microsoft365Tenant.ts` (generated modules under `src/data/blueprints/m365/generated/`)
  - **Catalog Match:** `cat-microsoft-365` (`Microsoft 365 & Intune` -> Available; `cat-microsoft-entra-id` kept separate as Planned)
  - **Status:** Done (expanded 2026-12-12) | Endpoints: 651 Graph GET (628 collection-level + 22 runtime parent-join + 1 cleanly skipped) + 8 EXO PS (+1 CBA) + 1 Web UI | Sub-service sections: 13 | Sheets: 14 | Report headers: 3,105 | Purpose Advisor + Manifest v1.0.0: PASS
  - **Tooling:** `tools/extract_m365_openapi.py` (OpenAPI -> catalog) -> `tools/generate_m365_blueprint.mjs` (catalog -> blueprint) -> `tools/verify_m365_collector.mjs` + `tools/verify_m365_collector_mock.py` (collector regression against a local mock Microsoft Graph, 39 checks) -> `tools/build_m365_artifacts.mjs` (evidence artifacts + validation)
  - **Note:** Intune MDM, Defender XDR and Purview are now sub-service sections *inside* this blueprint, not separate catalog entries.

---

## Priority 3 — `CREATE (og)` (14 Pending, Grouped by Domain)

### Storage (SAN / NAS)
- [x] **#4 — Dell PowerMax / VMAX All Flash** (`dell-powermax-vmax`)
  - **Source Spec:** `dell_powermax_vmax_blueprint.md`
  - **Target File:** `src/data/blueprints/dellPowerMax.ts`
  - **Catalog Match:** `cat-dell-powermax`
  - **Status:** Done | Endpoints: 16 REST + 12 SYMCLI | Sheets: 9 (9 Baseline) | Build: PASS

### Backup & Data Protection
- [x] **#5 — Dell PowerProtect Data Manager (PPDM)** (`dell-ppdm`)
  - **Source Spec:** `dell_powerprotect_data_manager_ppdm_blueprint.md`
  - **Target File:** `src/data/blueprints/dellPpdm.ts`
  - **Catalog Match:** `cat-dell-ppdm`
  - **Status:** Done | Endpoints: 16 REST (+1 Auth) | Sheets: 9 (9 Baseline) | Build: PASS

- [x] **#6 — Commvault Cloud / CommCell** (`commvault-commcell`)
  - **Source Spec:** `commvault_cloud_commcell_blueprint.md`
  - **Target File:** `src/data/blueprints/commvaultCommCell.ts`
  - **Catalog Match:** `cat-commvault`
  - **Status:** Done | Endpoints: 15 REST (+1 Auth) + 11 QCommand CLI | Sheets: 7 (7 Baseline) | Build: PASS

### Virtualization & HCI
- [x] **#7 — Microsoft Hyper-V & Failover Clustering** (`microsoft-hyperv`)
  - **Source Spec:** `microsoft_hyper_v_failover_clustering_blueprint.md`
  - **Target File:** `src/data/blueprints/microsoftHyperV.ts`
  - **Catalog Match:** `cat-microsoft-hyperv`
  - **Status:** Done | Endpoints: 16 PS (+5 WMI Fallback) | Sheets: 7 (7 Baseline) | Build: PASS

- [x] **#8 — Nutanix AOS & Prism Central** (`nutanix-aos-prism`)
  - **Source Spec:** `nutanix_aos_prism_central_v4_api_blueprint.md`
  - **Target File:** `src/data/blueprints/nutanixAos.ts`
  - **Catalog Match:** `cat-nutanix-aos`
  - **Status:** Done | Endpoints: 16 v4 REST + 12 CVM CLI | Sheets: 10 (9 Baseline + 1 Gen) | Build: PASS

### Compute / OS & Bare-Metal
- [x] **#9 — IBM AIX (PowerVM)** (`ibm-aix-powervm`)
  - **Source Spec:** `ibm_aix_powervm_blueprint.md`
  - **Target File:** `src/data/blueprints/ibmAix.ts`
  - **Catalog Match:** `cat-ibm-aix`
  - **Status:** Done | Endpoints: 16 POSIX ksh SSH (+1 HMC Runbook) | Sheets: 8 (6 Baseline + 2 Gen) | Build: PASS

### Network & SAN Switches
- [x] **#10 — Cisco MDS 9000 Series (NX-OS SAN)** (`cisco-mds-9000`)
  - **Source Spec:** `cisco_mds_9000_nx_os_san_blueprint.md`
  - **Target File:** `src/data/blueprints/ciscoMds9000.ts`
  - **Catalog Match:** `cat-cisco-mds`
  - **Status:** Done | Endpoints: 16 NX-API + 16 SSH | Sheets: 9 (9 Baseline) | Build: PASS

- [x] **#11 — Cisco Nexus 9000 Series (NX-OS)** (`cisco-nexus-9000`)
  - **Source Spec:** `cisco_nexus_9000_nx_os_blueprint.md`
  - **Target File:** `src/data/blueprints/ciscoNexus9000.ts`
  - **Catalog Match:** `cat-cisco-nexus-9000`
  - **Status:** Done | Endpoints: 16 NX-API + 16 SSH | Sheets: 9 (9 Baseline) | Build: PASS

- [x] **#12 — Cisco Catalyst 9000 Series (IOS-XE)** (`cisco-catalyst-9000-iosxe`)
  - **Source Spec:** `cisco_catalyst_9000_ios_xe_blueprint.md`
  - **Target File:** `src/data/blueprints/ciscoCatalyst9000.ts`
  - **Catalog Match:** `cat-cisco-catalyst-nexus`
  - **Status:** Done | Endpoints: 14 RESTCONF + 15 SSH | Sheets: 7 (7 Baseline) | Build: PASS

- [x] **#13 — Arista 7000 Series (EOS)** (`arista-7000-eos`)
  - **Source Spec:** `arista_7000_series_eos_blueprint.md`
  - **Target File:** `src/data/blueprints/aristaEos.ts`
  - **Catalog Match:** `cat-arista-eos`
  - **Status:** Done | Endpoints: 16 eAPI + 16 SSH + 1 WebUI | Sheets: 9 (9 Baseline) | Build: PASS

- [x] **#14 — HPE Aruba CX (AOS-CX)** (`hpe-aruba-cx-aoscx`)
  - **Source Spec:** `hpe_aruba_cx_aos_cx_blueprint.md`
  - **Target File:** `src/data/blueprints/hpeArubaCx.ts`
  - **Catalog Match:** `cat-hpe-aruba-cx`
  - **Status:** Done | Endpoints: 15 REST (+1 Auth) + 14 SSH + 1 WebUI | Sheets: 8 (8 Baseline) | Build: PASS

### Firewalls & Load Balancers
- [x] **#15 — Palo Alto Networks NGFW (PAN-OS)** (`palo-alto-panos`)
  - **Source Spec:** `palo_alto_networks_pan_os_blueprint.md`
  - **Target File:** `src/data/blueprints/paloAltoPanOs.ts`
  - **Catalog Match:** `cat-palo-alto-panos`
  - **Status:** Done | Endpoints: 16 XML+REST (+1 Auth) + 12 SSH + 1 WebUI | Sheets: 7 (7 Baseline) | Build: PASS

- [x] **#16 — Fortinet FortiGate NGFW (FortiOS)** (`fortinet-fortigate-fortios`)
  - **Source Spec:** `fortinet_fortigate_fortios_blueprint.md`
  - **Target File:** `src/data/blueprints/fortinetFortiGate.ts`
  - **Catalog Match:** `cat-fortinet-fortigate`
  - **Status:** Done

- [x] **#17 — F5 BIG-IP (LTM / DNS — TMOS)** (`f5-bigip-tmos`)
  - **Source Spec:** `f5_big_ip_ltm_dns_blueprint.md`
  - **Target File:** `src/data/blueprints/f5BigIp.ts`
  - **Catalog Match:** `cat-f5-bigip`
  - **Status:** Done

### Cloud, Identity & CMDB
- [x] **#18 — Active Directory Domain Services (AD DS)** (`microsoft-active-directory`)
  - **Source Spec:** `active_directory_on_premises_ad_ds_blueprint.md`
  - **Target File:** `src/data/blueprints/activeDirectory.ts`
  - **Catalog Match:** `cat-microsoft-ad-ds`
  - **Status:** Done

- [x] **#19 — Microsoft 365 & Microsoft Entra ID** (`microsoft-entra-id`)
  - **Source Spec:** `microsoft_365_entra_id_graph_api_blueprint.md`
  - **Target File:** `src/data/blueprints/microsoftEntraId.ts`
  - **Catalog Match:** `cat-microsoft-entra-id`
  - **Status:** Done (Device #40, registered & verified)

- [x] **#20 — Amazon Web Services (AWS)** (`aws-cloud-infrastructure`)
  - **Source Spec:** `amazon_web_services_aws_blueprint.md`
  - **Target File:** `src/data/blueprints/awsCloud.ts`
  - **Catalog Match:** `cat-aws-cloud`
  - **Status:** Done (Device #36, registered & verified)

- [x] **#21 — Microsoft Azure** (`microsoft-azure-cloud`)
  - **Source Spec:** `microsoft_azure_cloud_blueprint.md`
  - **Target File:** `src/data/blueprints/azureCloud.ts`
  - **Catalog Match:** `cat-azure-cloud`
  - **Status:** Done (Device #37, registered & verified)

- [x] **#22 — Google Cloud Platform (GCP)** (`gcp-cloud-infrastructure`)
  - **Source Spec:** `google_cloud_platform_gcp_blueprint.md`
  - **Target File:** `src/data/blueprints/gcpCloud.ts`
  - **Catalog Match:** `cat-gcp-cloud`
  - **Status:** Done (Device #38, registered & verified)

- [x] **#23 — ServiceNow CMDB** (`servicenow-cmdb`)
  - **Source Spec:** `servicenow_cmdb_blueprint.md`
  - **Target File:** `src/data/blueprints/serviceNowCmdb.ts`
  - **Catalog Match:** `cat-servicenow-cmdb`
  - **Status:** Done (Device #39, registered & verified)

---

## Already Synced (`SKIP` — 2 Devices)

- [x] **Pure Storage FlashArray** (`pure-flasharray`)
  - **Source Spec:** `pure_storage_flasharray_full_catalog_blueprint_v2_0.md`
  - **Target File:** `src/data/blueprints/pureFlashArray.json`
  - **Catalog Match:** `cat-pure-flasharray`
  - **Status:** Done (v2.0 + Baseline) | Endpoints: 42 | Sheets: 13 | Build: PASS

- [x] **Veeam Backup & Replication** (`veeam-vbr`)
  - **Source Spec:** `veeam_backup_replication_blueprint.md`
  - **Target File:** `src/data/blueprints/veeamBackupReplication.ts`
  - **Catalog Match:** `cat-veeam-vbr`
  - **Status:** Done (og) | Endpoints: 20 | Sheets: 9 | Build: PASS
