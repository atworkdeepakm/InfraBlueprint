# InfraBlueprint

**InfraBlueprint** is a 100% client-side, offline-ready **Enterprise Infrastructure Data Collection Catalog** built for Infrastructure & Migration Engineers.

It covers **pre-parsing collection planning** only — zero backend server, zero external runtime API calls, zero SQL/ETL parsers — delivering requirements, read-only onboarding guides, method-driven collector scripts/runbooks, synthetic official-schema raw outputs, interactive 2D Architecture / Object Model diagrams (with Arrows.app JSON import/export), and multi-sheet `.xlsx` Report Header specifications.

---

## Included Blueprints

| Domain | Device | Versions | Methods | Blueprint File |
| --- | --- | --- | --- | --- |
| **Storage (SAN Block)** | Pure Storage FlashArray (`//XL`, `//X`, `//C`, `//E`) | Purity//FA `6.4–6.7+`, `6.0–6.3`, `5.3` | REST API v2, SSH CLI, Purity UI (Runbook) | `src/data/blueprints/pureFlashArray.json` |
| **Backup & Data Protection** | Dell Technologies NetWorker (`NVE`, Linux + DD, Windows) | NetWorker `19.10–19.11+`, `19.7–19.9`, `9.2 / 18.x` | REST API v3 (AUTHC 9090), Native Linux/NVE CLI, NMC / NWUI (Runbook) | `src/data/blueprints/dellNetWorker.json` |
| **Network & SAN Switches** | Broadcom / Brocade Fibre Channel SAN Switches (`Gen 8`, `Gen 7`, `Gen 6`) | Fabric OS `10.0.x`, `9.2.x`, `8.2.x`, `Pre-8.2` | FOS REST API (Direct Python), SSH CLI (Bash), Web Tools HTML5 (Runbook) | `src/data/blueprints/brocadeSanSwitch.ts` |
| **Compute / OS** | Microsoft Windows Server (`Bare-Metal`, `VM Guest`, `Cluster Node`) | Windows Server `2025`, `2022`, `2019`, `2016` | PowerShell & CIM (Local / WinRM), Native OS CLI, WAC / Server Manager (Runbook) | `src/data/blueprints/windowsServer.ts` |
| **Virtualization** | VMware by Broadcom vSphere / ESXi (`vCenter Cluster`, `VCF / vSAN HCI`, `Standalone ESXi`) | vSphere `9.0 / VCF 9`, `8.0 U1–U3`, `7.0 (EoGS)` | VCF PowerCLI, RVTools 4.8.2 (Runbook), vCenter REST API | `src/data/blueprints/vmwareVsphere.ts` |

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

# Validate all 5 device blueprints (headers, clickables, JSON payloads & object models)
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

Device blueprints are modular JSON files loaded by `src/data/registry.ts` and typed against `DeviceBlueprint` in `src/types/blueprint.ts`:

1. Add a new blueprint file in `src/data/blueprints/<deviceName>.json`.
2. Import and append it to `BLUEPRINTS` in `src/data/registry.ts` (and ensure its domain has `active: true` in `DOMAINS`).
3. If using a new method script preset, add its generator in `src/utils/scriptGenerators.ts` and register the preset ID in `src/types/blueprint.ts`.

Vite automatically splits each JSON file in `src/data/blueprints/` into its own cacheable bundle chunk during `npm run build`.
