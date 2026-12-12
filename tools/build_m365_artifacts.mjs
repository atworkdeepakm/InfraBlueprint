// Builds the three Microsoft 365 evidence deliverables from the real app code paths:
// the standardized 8-column header workbook, the synthetic raw output pack, and
// the decoupled collector script bundle.
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), 'artifacts');
mkdirSync(OUT, { recursive: true });

const entry = [
  "export { buildBaselineStyledXlsxUint8Array, buildReportHeadersWorkbook } from './src/utils/exporters.ts';",
  "export { buildSyntheticManifest } from './src/utils/manifestBuilder.ts';",
  "export { resolveBlueprintView } from './src/utils/blueprintResolver.ts';",
  "export { applyPurposePreset } from './src/utils/scopePermissionEngine.ts';",
  "export { generateScriptPair } from './src/utils/scriptGenerators.ts';",
  "export { microsoft365TenantBlueprint } from './src/data/blueprints/microsoft365Tenant.ts';",
  "export { default as JSZip } from 'jszip';",
  "export * as XLSX from 'xlsx';",
].join('\n');

const res = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  logLevel: 'error',
  external: ['xlsx'],
});
const esbuildBundlePath = join(OUT, '.m365-artifacts.bundle.mjs');
writeFileSync(esbuildBundlePath, res.outputFiles[0].text, 'utf8');
const m = await import('file:///' + esbuildBundlePath.replace(/\\/g, '/'));
const bp = m.microsoft365TenantBlueprint;

const baseSelection = {
  domainId: bp.domainId,
  useCase: 'infra',
  deviceId: bp.id,
  tierId: bp.hardwareTiers[0].id,
  versionId: bp.versions[0].id,
  method: 'ms_graph_rest',
  reportMode: 'general',
};

const scopeState = m.applyPurposePreset(bp, bp.versions[0].id, 'ms_graph_rest', 'all_readonly');
scopeState.includeExtendedFields = true;
const customConfig = { scopeState };

const generalSel = { ...baseSelection, reportMode: 'general' };
const baselineSel = { ...baseSelection, reportMode: 'baseline' };

const generalView = m.resolveBlueprintView(bp, generalSel, customConfig);
const baselineView = m.resolveBlueprintView(bp, baselineSel, customConfig);

// 1. Standardized 8-column baseline header workbook
const xlsxBytes = await m.buildBaselineStyledXlsxUint8Array({ view: baselineView, selection: baselineSel });
const xlsxPath = join(OUT, 'InfraBlueprint_microsoft-365-tenant_baseline_headers.xlsx');
writeFileSync(xlsxPath, Buffer.from(xlsxBytes));

// 1b. Full-catalog headers workbook (every sheet, every column)
const fullWb = m.buildReportHeadersWorkbook({ view: generalView, selection: generalSel });
const fullBytes = m.XLSX.write(fullWb, { bookType: 'xlsx', type: 'buffer' });
const fullXlsxPath = join(OUT, 'InfraBlueprint_microsoft-365-tenant_general_headers.xlsx');
writeFileSync(fullXlsxPath, fullBytes);

// 2. Synthetic raw output pack
const zip = new m.JSZip();
const manifest = m.buildSyntheticManifest(generalView, generalSel, 'Select All Read-Only (395 / 395 endpoints selected)');
zip.file('collection_manifest.json', JSON.stringify(manifest, null, 2) + '\n');
const readme = [
  '========================================================================',
  'SYNTHETIC SAMPLE DATA — Modeled on Official Microsoft Graph v1.0 OpenAPI',
  'Zero Live Client Data',
  '========================================================================',
  '',
  `Device:            ${m.microsoft365TenantBlueprint.brand} ${m.microsoft365TenantBlueprint.deviceFamily} (${generalView.tier.name})`,
  `Version Scope:     ${generalView.version.label}`,
  `Report Mode:       ${generalSel.reportMode}`,
  `Collection Method: ${generalView.methodMeta.label}`,
  `Active Scope:      ${manifest.activePurpose}`,
  `Manifest Contract: collection_manifest.json (schemaVersion ${manifest.schemaVersion})`,
  `Files Included:    ${generalView.syntheticFiles.length + 1}`,
  '',
  'File Manifest:',
  '- collection_manifest.json  [InfraBlueprint Evidence Contract v1.0.0]',
  ...generalView.syntheticFiles.map((f) => `- ${f.fileName}  [${f.sourceCommandOrPath}] — ${f.description}`),
  '',
].join('\n');
zip.file('README_SYNTHETIC_PACK.txt', readme);
for (const file of generalView.syntheticFiles) {
  zip.file(file.fileName, (file.content || `// ${file.sourceCommandOrPath} (URI Verified • Schema Pending)`) + '\n');
}
const packBytes = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
const packPath = join(OUT, 'InfraBlueprint_microsoft-365-tenant_ms_graph_rest_general_synthetic_pack.zip');
writeFileSync(packPath, packBytes);

// 3. Decoupled collector script bundle
const pair = m.generateScriptPair(generalView, generalSel, 'python', 'ms_graph_rest', undefined);
const bundleZip = new m.JSZip();
bundleZip.file(pair.commandsFileName, pair.commandsFileContent);
bundleZip.file(pair.runnerFileName, pair.runnerFileContent);
bundleZip.file('README_RUN.txt', pair.readmeContent);
const bundleBytes = await bundleZip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
const bundlePath = join(OUT, 'InfraBlueprint_microsoft-365-tenant_ms_graph_rest_general_collector_bundle.zip');
writeFileSync(bundlePath, bundleBytes);

// ---- validate the produced artifacts ----
const failures = [];
const check = (name, ok, detail) => { if (!ok) failures.push(name + (detail ? ' :: ' + detail : '')); };

// Full-catalog workbook: sheet count, row count, no ghost rows, clickable targets resolve.
const wb = m.XLSX.read(fullBytes, { type: 'buffer' });
const sheetNames = new Set(wb.SheetNames);
const SUMMARY_SHEET = wb.SheetNames.find((n) => /summary/i.test(n));
let totalRows = 0;
let ghostRows = 0;
let clickableTotal = 0;
let clickableResolved = 0;
for (const name of wb.SheetNames) {
  if (name === SUMMARY_SHEET) continue;
  const rows = m.XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' });
  if (rows.length === 0) continue;
  const head = rows[0].map((h) => String(h));
  const clickIdx = head.findIndex((h) => /clickable/i.test(h));
  for (const r of rows.slice(1)) {
    if (!r || r.length === 0 || r.every((c) => String(c).trim() === '')) { ghostRows++; continue; }
    totalRows++;
    if (clickIdx >= 0) {
      const target = String(r[clickIdx] || '').trim();
      if (target) {
        clickableTotal++;
        if (sheetNames.has(target)) clickableResolved++;
      }
    }
  }
}
check('full workbook row count matches the header count', totalRows === generalView.allResolvedHeaders.length, totalRows + ' vs ' + generalView.allResolvedHeaders.length);
check('full workbook has no ghost rows', ghostRows === 0, String(ghostRows));
check('every clickable target resolves to a real sheet', clickableTotal === clickableResolved, clickableResolved + '/' + clickableTotal);

// Synthetic pack: manifest version and file count.
const packZip = await m.JSZip.loadAsync(packBytes);
const packNames = Object.keys(packZip.files).filter((n) => !packZip.files[n].dir);
check('synthetic pack contains the manifest', packNames.includes('collection_manifest.json'));
check('synthetic pack contains the readme', packNames.includes('README_SYNTHETIC_PACK.txt'));
const distinctSampleNames = new Set(generalView.syntheticFiles.map((f) => f.fileName));
check('synthetic pack has no duplicate sample names', distinctSampleNames.size === generalView.syntheticFiles.length,
  generalView.syntheticFiles.length + ' files, ' + distinctSampleNames.size + ' distinct');
check('synthetic pack file count matches', packNames.length === distinctSampleNames.size + 2, String(packNames.length));
const packManifest = JSON.parse(await packZip.file('collection_manifest.json').async('string'));
check('synthetic manifest schemaVersion is 1.0.0', packManifest.schemaVersion === '1.0.0', String(packManifest.schemaVersion));
const manifestOutputs = new Set((packManifest.files || []).map((f) => f.outputFile));
const commandOutputs = new Set(generalView.allMethodDataCommands.map((c) => c.targetFileName));
const missingOutputs = [...commandOutputs].filter((f) => !manifestOutputs.has(f));
check('synthetic manifest covers every data command output', missingOutputs.length === 0, missingOutputs.slice(0, 5).join(','));
check('synthetic manifest totals match its own file list',
  (packManifest.totals?.expected ?? 0) === (packManifest.files || []).length,
  (packManifest.totals?.expected ?? 0) + ' vs ' + (packManifest.files || []).length);

// Collector bundle: exactly the two decoupled files plus the run guide.
const bundleZipRead = await m.JSZip.loadAsync(bundleBytes);
const bundleNames = Object.keys(bundleZipRead.files).filter((n) => !bundleZipRead.files[n].dir);
check('collector bundle has 3 files', bundleNames.length === 3, bundleNames.join(','));
check('collector bundle has the endpoint manifest', bundleNames.includes(pair.commandsFileName));
check('collector bundle has the runner', bundleNames.includes(pair.runnerFileName));
check('collector bundle has the run guide', bundleNames.includes('README_RUN.txt'));
const manifestText = await bundleZipRead.file(pair.commandsFileName).async('string');
const targetLines = manifestText.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
check('endpoint manifest line count matches the target count', targetLines.length === pair.targetCount, targetLines.length + ' vs ' + pair.targetCount);
const runnerText = await bundleZipRead.file(pair.runnerFileName).async('string');
check('runner resolves runtime date parameters', runnerText.includes('resolve_runtime_params'));
check('runner joins parent collections', runnerText.includes('load_parent_keys'));
check('runner has no write scope', !/ReadWrite/i.test(runnerText));

console.log(JSON.stringify({
  xlsx: { path: xlsxPath, bytes: xlsxBytes.length, sheets: baselineView.reportTabs.filter((t) => t.rows.length > 0).length, rows: baselineView.allResolvedHeaders.length },
  xlsxFull: { path: fullXlsxPath, bytes: fullBytes.length, sheets: generalView.reportTabs.filter((t) => t.rows.length > 0).length, rows: generalView.allResolvedHeaders.length, dataRows: totalRows, ghostRows, clickables: clickableResolved + '/' + clickableTotal },
  syntheticPack: { path: packPath, bytes: packBytes.length, files: generalView.syntheticFiles.length + 1, manifestSchema: manifest.schemaVersion },
  collectorBundle: { path: bundlePath, bytes: bundleBytes.length, targets: pair.targetCount },
  artifactChecks: { failed: failures },
}, null, 2));
if (failures.length) { console.error('ARTIFACT VALIDATION FAILED:\n' + failures.join('\n')); process.exit(1); }
