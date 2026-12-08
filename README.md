# InfraBlueprint

**InfraBlueprint** is a 100% client-side, offline-ready **Enterprise Infrastructure Data Collection Catalog** built for Infrastructure & Migration Engineers.

It covers **pre-parsing collection planning** only — zero backend server, zero external runtime API calls, zero SQL/ETL parsers — delivering requirements, read-only onboarding guides, a dedicated **`API & Scope`** page with Live 3-Tier Permission Engine, method-driven collector scripts/runbooks, synthetic official-schema raw outputs, interactive 2D Architecture / Object Model diagrams (with Arrows.app JSON import/export), **`Baseline` / `General` / `Detailed` / `Custom`** multi-sheet `.xlsx` Report Header specifications, and a built-in **Device Catalog & Request** directory (78 platforms across 10 domains with dynamic registry sync and local request queue export).

---

## Included Blueprints

| Domain | Device | Versions | Methods | Blueprint File |
| --- | --- | --- | --- | --- |
| **Storage (SAN / Unified)** | Pure Storage FlashArray (`//XL`, `//X`, `//C`, `//E`) | Purity//FA `6.4–6.7+`, `6.0–6.3`, `5.3` | REST API v2, SSH CLI, Purity UI (Runbook) | `src/data/blueprints/pureFlashArray.json` |
| **Storage (SAN / Unified)** | Dell Technologies PowerStore (`Gen 3 Elite`, `Gen 2 T/Q`, `Gen 1`) | PowerStoreOS `5.0–5.1`, `4.3.1 LTS2026`, `4.1.0 LTS2025`, `3.6/3.2.1` | PowerStore REST API (`206` + `metrics/generate` Python), `pstcli` (Runbook), PowerStore Manager UI (Runbook) | `src/data/blueprints/dellPowerStore.ts` |
| **Storage (SAN / Unified)** | Dell Technologies PowerVault ME5 / ME4 (`ME52xx`, `ME50xx`, `ME4xx`) | Firmware `ME5.2.0.x`, `ME5.1.2.x`, `ME5.1.0–1.1`, `ME4 GT280+` | PowerVault Native HTTPS API (SHA256 `user_pass` + `datatype: json` Python), SSH CLI (`pager off` Bash), PowerVault Manager UI (Runbook) | `src/data/blueprints/dellPowerVaultME.ts` |
| **Storage (SAN / Unified)** | Dell Technologies Unity XT / Unity Family (`XT AFA`, `XT Hybrid`, `Gen 1`, `UnityVSA`) | Unity OE `5.5.4–5.5.5+`, `5.5.0–5.5.3`, `5.4.x`, `5.0–5.3` | Unisphere REST API (`X-EMC-REST-CLIENT` + explicit `fields=` + `EMC-CSRF-TOKEN` Python), `uemcli` (Runbook), Unisphere HTML5 UI (Runbook) | `src/data/blueprints/dellUnityXt.ts` |
| **Storage (SAN / Unified)** | Dell Technologies PowerScale / Isilon (`OneFS 9.x / 8.x`, `Gen 6`, `PowerScale`) | OneFS `9.10–9.11`, `9.5–9.9`, `9.4`, `8.2 / Pre-9.4` | OneFS Platform API (`HTTPS 8080` + `isisessid` + `X-CSRF-Token` Python), `isi*` SSH CLI (Bash), WebUI (Runbook) | `src/data/blueprints/dellPowerScale.ts` |
| **Storage (SAN / Unified)** | Dell Technologies PowerMax & VMAX All Flash (`2500/8500`, `2000/8000`, `VMAX 250F–950F`) | PowerMaxOS `10.1/10.2+`, `5978`, `HYPERMAX 5977` | Unisphere for PowerMax REST (`HTTPS 8443` + Iterator pagination Python), `SYMCLI -output xml_e` (Bash), Unisphere UI (Runbook) | `src/data/blueprints/dellPowerMax.ts` |
| **Storage (SAN / Unified)** | NetApp ONTAP (`AFF A/C`, `ASA r2`, `FAS Hybrid`) | ONTAP `9.18–9.19+`, `9.16–9.17`, `9.14–9.15`, `9.12–9.13` | ONTAP REST API (`HAL+JSON` Python), ONTAP SSH CLI (`rows 0;` Bash), System Manager (Runbook) | `src/data/blueprints/netappOntap.ts` |
| **Storage (SAN / Unified)** | HPE Alletra Storage MP B10000 / Alletra 9000 / Primera *(Excl. NimbleOS 5000/6000)* | Storage OS `10.5–10.6+`, `9.5 / Primera 4.5`, `9.4/4.4 / 3PAR 3.3` | HPE WSAPI v1 (`X-HP3PAR-WSAPI-SessionKey` Python), SSH CLI (`show*` Bash), DSCC / SSMC UI (Runbook) | `src/data/blueprints/hpeAlletraPrimera.ts` |
| **Storage (SAN / Unified)** | HPE Nimble Storage / Alletra 5000 & 6000 *(NimbleOS TCP 5392)* | Array OS `6.1.3.x`, `6.1.2.x`, `6.0.x (EOSS)`, `NimbleOS 5.x` | NimbleOS REST v1 (`POST :5392/v1/tokens` + `startRow` Python), SSH CLI (`guest` Bash), Web UI / InfoSight (Runbook) | `src/data/blueprints/hpeNimbleAlletra6k.ts` |
| **Storage (SAN / Unified)** | HPE MSA 2070 / 2060 / 2050 (`Gen 7`, `Gen 6`, `Gen 5`) | `IN320R001-4.0.1`, `IN210P004-4.0.1`, `IN300R007`, `VL270P008` | MSA Native HTTPS API (SHA256 `user_pass` + `datatype: json` Python), SSH CLI (`pager off` Bash), SMU v4 Web UI (Runbook) | `src/data/blueprints/hpeMsa.ts` |
| **Storage (SAN / Unified)** | IBM FlashSystem & SAN Volume Controller (`5015/5045`, `5200/5300/5600`, `7300/7600/C300`, `SVC/Storwize`) | Storage Virtualize `9.1.x`, `8.7.0.x LTS`, `8.6.0.x LTS`, `8.5 / 8.4 EOS` | Storage Virtualize REST (`TCP 7443 POST-Only` + `X-Auth-Token` + `{"bytes": true}` Python), SSH CLI (`svcinfo -delim ,` Bash), Management GUI / Insights (Runbook) | `src/data/blueprints/ibmFlashSystem.ts` |
| **Backup & Data Protection** | Dell Technologies NetWorker (`NVE`, Linux + DD, Windows) | NetWorker `19.10–19.11+`, `19.7–19.9`, `9.2 / 18.x` | REST API v3 (AUTHC 9090), Native Linux/NVE CLI, NMC / NWUI (Runbook) | `src/data/blueprints/dellNetWorker.json` |
| **Backup & Data Protection** | Veeam Backup & Replication (`VSA Linux v13+`, `Windows VBR`, `Veeam Data Platform`) | VBR `13.1–13.2+`, `13.0.x`, `12.3.x`, `12.0–12.2`, `11a (EOL)` | VBR REST API (`HTTPS 9419` + `x-api-version` Python), `Veeam.Backup.PowerShell` (PowerShell), VBR Console / Web UI (Runbook) | `src/data/blueprints/veeamBackupReplication.ts` |
| **Backup & Data Protection** | Dell Technologies PowerProtect Data Domain (`DD9910–DD6400`, `DD3300`, `DDVE`) | DDOS `8.6 LTS`, `8.3 LTS`, `7.13 LTS`, `7.7 / Pre-7.13` | DD REST API (`HTTPS 3009` + `X-DD-AUTH-TOKEN` Python), `ddsh` Read-Only SSH CLI (Bash), DD System Manager (Runbook) | `src/data/blueprints/dellDataDomain.ts` |
| **Backup & Data Protection** | Dell Technologies PowerProtect Data Manager (`PPDM OVA`, `DM5500`) | PPDM `20.x`, `19.18–19.19`, `19.16–19.17`, `19.14 Legacy` | PPDM REST API v2/v3 (`HTTPS 8443` + 1-indexed `?page=1` + JWT refresh/logout Python), HTML5 Web UI (Runbook) | `src/data/blueprints/dellPpdm.ts` |
| **Backup & Data Protection** | Commvault Cloud / CommCell (`On-Premises`, `HyperScale X`, `Cloud SaaS`) | FR `11.36+`, `11.32 LTS`, `11.28`, `11.24 EOS` | Command Center REST (`Base64 /Login` + `Accept: application/json` Python), QCommand (`qlogin`/`qlist` Bash), Command Center UI (Runbook) | `src/data/blueprints/commvaultCommCell.ts` |
| **Network & SAN Switches** | Broadcom / Brocade Fibre Channel SAN Switches (`Gen 8`, `Gen 7`, `Gen 6`) | Fabric OS `10.0.x`, `9.2.x`, `8.2.x`, `Pre-8.2` | FOS REST API (Direct Python), SSH CLI (Bash), Web Tools HTML5 (Runbook) | `src/data/blueprints/brocadeSanSwitch.ts` |
| **Compute / OS** | Microsoft Windows Server (`Bare-Metal`, `VM Guest`, `Cluster Node`) | Windows Server `2025`, `2022`, `2019`, `2016` | PowerShell & CIM (Local / WinRM), Native OS CLI, WAC / Server Manager (Runbook) | `src/data/blueprints/windowsServer.ts` |
| **Compute / OS** | Enterprise Linux (`RHEL / Rocky / Alma`, `Ubuntu LTS`, `SUSE SLES`) | RHEL `7–10` · Ubuntu `20.04–26.04` · SLES `15–16` | Native Bash CLI (Local / SSH), `sos report` / `supportconfig` (Runbook), Cockpit / YaST (Runbook) | `src/data/blueprints/enterpriseLinux.ts` |
| **Compute / OS** | Bare-Metal Server BMC (`Dell iDRAC`, `HPE iLO`, `Lenovo XCC`, `OpenBMC`) | Redfish `2023–2026.2`, `2020–2022`, `Older iDRAC8/iLO5` | DMTF Redfish REST API (Python), Vendor BMC CLI (`racadm`/`ilorest` Runbook), BMC Web Console (Runbook) | `src/data/blueprints/serverBmcRedfish.ts` |
| **Virtualization** | VMware by Broadcom vSphere / ESXi (`vCenter Cluster`, `VCF / vSAN HCI`, `Standalone ESXi`) | vSphere `9.0 / VCF 9`, `8.0 U1–U3`, `7.0 (EoGS)` | VCF PowerCLI, RVTools 4.8.2 (Runbook), vCenter REST API | `src/data/blueprints/vmwareVsphere.ts` |
| **Virtualization** | Proxmox Server Solutions Proxmox VE (`Enterprise Cluster`, `Ceph HCI`, `Single Node`) | PVE `9.0 / 9.1`, `8.2–8.4 LTS`, `8.0–8.1`, `7.4 (EOL)` | PVE REST API (`HTTPS 8006` + `PVEAPIToken` Python), `pvesh --output-format json` SSH CLI (Bash), PVE Web UI (Runbook) | `src/data/blueprints/proxmoxVe.ts` |

---

## Local Development

**Prerequisites:** Node.js `>= 18.0.0`

```bash
# Install dependencies
npm ci

# Start local dev server (http://localhost:5173)
npm run dev

# Run TypeScript type check
npm run typecheck

# Validate all 22 device blueprints (headers, clickables, JSON payloads & object models)
npm run validate-blueprints

# Build production static bundle into dist/
npm run build

# Preview production bundle locally
npm run preview
```

---

## Deploying & Hosting Anywhere

InfraBlueprint builds to a pure static bundle in `dist/` using `base: './'` in `vite.config.ts`. All JavaScript, CSS, and icon assets load via relative `./` paths and require no server-side routing rewrites, so **`dist/` works identically on root domains and nested subpaths** (including air-gapped or intranet servers).

### GitHub Pages (Automated Workflow Included)

A ready-to-use GitHub Actions workflow is included at `.github/workflows/deploy-pages.yml` alongside `public/.nojekyll`:

1. Push this repository to GitHub with `main` as the default branch.
2. Open **Settings -> Pages** in your GitHub repository.
3. Under **Build and deployment -> Source**, select **GitHub Actions**.
4. Push to `main` (or trigger **Deploy InfraBlueprint to GitHub Pages** manually from the **Actions** tab).

Your site will work cleanly at `https://<username>.github.io/<repo-name>/` with zero extra `base` edits.

### Vercel / Netlify / Cloudflare Pages

Connect the GitHub repository and use these settings:

- **Build command:** `npm run build`
- **Output / Publish directory:** `dist`

### Static Web Servers (Nginx, Apache, IIS, S3 / CloudFront)

Run `npm run build` and upload the contents of `dist/` to any web root or subdirectory (for example `/tools/infrablueprint/`). Because navigation is state-driven on `index.html`, no SPA URL rewrite rules are required.

---

## Adding New Device Blueprints

Device blueprints are modular `.ts` or `.json` files loaded by `src/data/registry.ts` and typed against `DeviceBlueprint` in `src/types/blueprint.ts`:

1. Add a new blueprint file in `src/data/blueprints/<deviceName>.ts` (or `.json`).
2. Import and append it to `BLUEPRINTS` in `src/data/registry.ts` (and ensure its domain has `active: true` in `DOMAINS`). Registering the blueprint also automatically flips its status to `Available` in the **Device Catalog & Request** directory (`src/data/deviceCatalogDirectory.ts`).
3. If using a new method script preset, add its generator in `src/utils/scriptGenerators.ts` and register the preset ID in `src/types/blueprint.ts`.

Vite automatically splits each `.ts` and `.json` file in `src/data/blueprints/` into its own cacheable bundle chunk during `npm run build`.
