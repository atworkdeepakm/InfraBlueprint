// Verification harness for the Microsoft 365 Graph collector.
// Bundles the real TS generator through esbuild and emits the collector pair the app
// produces, for both the default least-privilege scope and the "All read-only" preset.
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), '.cache', 'm365_verify');
mkdirSync(OUT, { recursive: true });

const entry = [
  "export { generateScriptPair } from './src/utils/scriptGenerators.ts';",
  "export { resolveBlueprintView } from './src/utils/blueprintResolver.ts';",
  "export { buildInitialScopeState, applyPurposePreset } from './src/utils/scopePermissionEngine.ts';",
  "export { microsoft365TenantBlueprint } from './src/data/blueprints/microsoft365Tenant.ts';",
].join('\n');

const res = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  logLevel: 'error',
});
const bundlePath = join(OUT, 'gen.bundle.mjs');
writeFileSync(bundlePath, res.outputFiles[0].text, 'utf8');

const mod = await import('file:///' + bundlePath.replace(/\\/g, '/'));
const bp = mod.microsoft365TenantBlueprint;

const selection = {
  domainId: bp.domainId,
  useCase: 'infra',
  deviceId: bp.id,
  tierId: bp.hardwareTiers[0].id,
  versionId: bp.versions[0].id,
  method: 'ms_graph_rest',
  reportMode: 'general',
};

function emit(scopeState, label) {
  const view = mod.resolveBlueprintView(bp, selection, { scopeState });
  const pair = mod.generateScriptPair(view, selection, 'python', 'ms_graph_rest', undefined);
  const lines = pair.commandsFileContent.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  return { view, pair, lines };
}

// Scenario A - the default least-privilege scope the wizard opens with.
const defaultScope = mod.buildInitialScopeState(bp, bp.versions[0].id, 'ms_graph_rest');
const scenarioA = emit(defaultScope, 'default');

// Scenario B - the "All read-only" purpose preset: the full Graph GET catalog.
const allScope = mod.applyPurposePreset(bp, bp.versions[0].id, 'ms_graph_rest', 'all_readonly');
const scenarioB = emit(allScope, 'all_readonly');

// The full catalog is the artifact the mock Graph test drives.
writeFileSync(join(OUT, scenarioB.pair.runnerFileName), scenarioB.pair.runnerFileContent, 'utf8');
writeFileSync(join(OUT, scenarioB.pair.commandsFileName), scenarioB.pair.commandsFileContent, 'utf8');
writeFileSync(join(OUT, 'README_RUN.txt'), scenarioB.pair.readmeContent, 'utf8');

const joined = scenarioB.lines.filter((l) => l.split('|').length > 3);
const csv = scenarioB.lines.filter((l) => l.includes('.csv|'));
const runtime = scenarioB.lines.filter((l) => /\{(today|yesterday|monthStart|runStartDateTime|runEndDateTime)\}/.test(l));

console.log(JSON.stringify({
  defaultScope: {
    selectedEndpoints: defaultScope.selectedEndpointIds.size,
    dataCommands: scenarioA.view.dataCommands.length,
    endpointLines: scenarioA.lines.length,
  },
  allReadonly: {
    selectedEndpoints: allScope.selectedEndpointIds.size,
    dataCommands: scenarioB.view.dataCommands.length,
    endpointLines: scenarioB.lines.length,
    joinedEndpointLines: joined.length,
    csvEndpointLines: csv.length,
    runtimeDateLines: runtime.length,
    unjoinable: scenarioB.lines.filter((l) => l.includes('{') && l.split('|').length <= 3),
  },
  runner: scenarioB.pair.runnerFileName,
  commands: scenarioB.pair.commandsFileName,
}, null, 2));
