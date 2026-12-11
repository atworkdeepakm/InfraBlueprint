import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.resolve(process.cwd(), 'package.json'));
const esbuild = require('esbuild');

const tmpOut = path.join(os.tmpdir(), `infrablueprint-validate-${process.pid}.cjs`);

try {
  await esbuild.build({
    stdin: {
      contents: `
        export { BLUEPRINTS, DOMAINS, ROADMAP_DEVICES } from './src/data/registry.ts';
        export { resolveBlueprintView } from './src/utils/blueprintResolver.ts';
      `,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: tmpOut,
  });

  const { BLUEPRINTS, DOMAINS, ROADMAP_DEVICES, resolveBlueprintView } = require(tmpOut);
  assert.ok(BLUEPRINTS.length >= 40, `Expected >= 40 registered blueprints, found ${BLUEPRINTS.length}`);

  // Roadmap stub guard: a "coming soon" stub must never point at a blueprint
  // that is already registered and live. A stale stub makes the wizard
  // advertise a shipped device as locked/upcoming.
  const registrySource = fs.readFileSync(
    path.join(process.cwd(), 'src/data/registry.ts'),
    'utf8',
  );
  const registeredBlueprintFiles = new Set(
    [...registrySource.matchAll(/from '\.\/blueprints\/([^']+)'/g)].map((m) =>
      m[1].endsWith('.json') ? m[1] : `${m[1]}.ts`,
    ),
  );
  const registeredBlueprintIds = new Set(BLUEPRINTS.map((bp) => bp.id));
  const seenStubFiles = new Set();
  for (const stub of ROADMAP_DEVICES) {
    const base = path.basename(stub.expectedBlueprintFile);
    assert.ok(
      !registeredBlueprintFiles.has(base),
      `ROADMAP_DEVICES: stub "${stub.id}" points at ${stub.expectedBlueprintFile}, which is already registered — remove the stale stub (that platform is already live)`,
    );
    assert.ok(
      !seenStubFiles.has(base),
      `ROADMAP_DEVICES: duplicate stub target ${stub.expectedBlueprintFile} ("${stub.id}")`,
    );
    seenStubFiles.add(base);
    if (stub.blueprintId) {
      assert.ok(
        !registeredBlueprintIds.has(stub.blueprintId),
        `ROADMAP_DEVICES: stub "${stub.id}" references blueprintId "${stub.blueprintId}", which is already registered — remove the stale stub`,
      );
    }
  }

  const activeDomainIds = DOMAINS.filter((d) => d.active).map((d) => d.id);
  for (const expectedDomain of ['storage_san', 'backup', 'network_san', 'compute_os', 'virtualization', 'cloud_identity']) {
    assert.ok(activeDomainIds.includes(expectedDomain), `Missing active domain: ${expectedDomain}`);
  }

  for (const bp of BLUEPRINTS) {
    assert.ok(bp.id && bp.brand && bp.deviceFamily, `Incomplete blueprint metadata: ${bp.id}`);
    assert.ok(bp.hardwareTiers.length > 0, `${bp.id}: missing hardwareTiers`);
    assert.ok(bp.versions.length > 0, `${bp.id}: missing versions`);
    assert.ok(bp.collectionMethods.length > 0, `${bp.id}: missing collectionMethods`);

    for (const method of bp.collectionMethods) {
      const override = bp.methodRequirements?.[method.id];
      assert.ok(override, `${bp.id}: missing methodRequirements override for ${method.id}`);
      assert.ok(override.portTitle && override.authTitle, `${bp.id} (${method.id}): missing portTitle/authTitle`);
      assert.ok(
        Array.isArray(override.setupOptions) && override.setupOptions.length > 0,
        `${bp.id} (${method.id}): methodRequirements.setupOptions must be non-empty`,
      );
      assert.ok(
        Array.isArray(override.verifyProbes) && override.verifyProbes.length > 0,
        `${bp.id} (${method.id}): methodRequirements.verifyProbes must be non-empty`,
      );
    }

    for (const cmd of bp.commands) {
      assert.ok(
        !cmd.commandOrPath.includes('Win32_Product'),
        `${bp.id}: forbidden Win32_Product found in command ${cmd.id}`,
      );
      assert.ok(
        !cmd.commandOrPath.includes('/etc/shadow'),
        `${bp.id}: forbidden /etc/shadow collection found in command ${cmd.id}`,
      );
      if (bp.id === 'hpe-msa') {
        assert.ok(
          !cmd.commandOrPath.includes('service-tag-info'),
          `hpe-msa: forbidden Dell-only service-tag-info command ${cmd.id}`,
        );
      }
      if (bp.id === 'dell-unity-xt') {
        assert.ok(
          !cmd.commandOrPath.includes('fields=*'),
          `dell-unity-xt: invalid ?fields=* wildcard found in command ${cmd.id}`,
        );
      }
      if (bp.id === 'ibm-flashsystem' && cmd.method === 'ibm_sv_rest') {
        assert.equal(
          cmd.httpMethod,
          'POST',
          `ibm-flashsystem: all REST endpoints must use POST, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'veeam-vbr' && cmd.method === 'veeam_rest' && cmd.kind === 'data') {
        assert.equal(
          cmd.httpMethod,
          'GET',
          `veeam-vbr: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'dell-data-domain' && cmd.method === 'dd_rest' && cmd.kind === 'data') {
        assert.equal(
          cmd.httpMethod,
          'GET',
          `dell-data-domain: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'proxmox-ve' && cmd.method === 'pve_rest' && cmd.kind === 'data') {
        assert.equal(
          cmd.httpMethod,
          'GET',
          `proxmox-ve: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'dell-powerscale-isilon' && cmd.method === 'onefs_rest' && cmd.kind === 'data') {
        assert.equal(
          cmd.httpMethod,
          'GET',
          `dell-powerscale-isilon: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'dell-powermax-vmax' && cmd.method === 'powermax_rest' && cmd.kind === 'data') {
        assert.equal(
          cmd.httpMethod,
          'GET',
          `dell-powermax-vmax: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'dell-ppdm' && cmd.method === 'ppdm_rest' && cmd.kind === 'data') {
        assert.equal(
          cmd.httpMethod,
          'GET',
          `dell-ppdm: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'commvault-commcell' && cmd.method === 'commvault_rest' && cmd.kind === 'data') {
        assert.equal(
          cmd.httpMethod,
          'GET',
          `commvault-commcell: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'nutanix-aos-prism' && cmd.method === 'nutanix_v4_rest' && cmd.kind === 'data') {
        assert.equal(
          cmd.httpMethod,
          'GET',
          `nutanix-aos-prism: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'ibm-aix-powervm' && cmd.method === 'ssh_cli') {
        assert.ok(
          !cmd.commandOrPath.includes('df --output'),
          `ibm-aix-powervm: forbidden GNU flag "df --output" found in command ${cmd.id}`,
        );
      }
      if (bp.id === 'cisco-mds-9000' && cmd.method === 'cisco_nxapi' && cmd.kind === 'data') {
        assert.ok(
          cmd.commandOrPath.trim().startsWith('show '),
          `cisco-mds-9000: all NX-API commands must be read-only 'show ...', found "${cmd.commandOrPath}" on ${cmd.id}`,
        );
      }
      if (bp.id === 'cisco-nexus-9000' && cmd.method === 'cisco_nxapi' && cmd.kind === 'data') {
        assert.ok(
          cmd.commandOrPath.trim().startsWith('show '),
          `cisco-nexus-9000: all NX-API commands must be read-only 'show ...', found "${cmd.commandOrPath}" on ${cmd.id}`,
        );
      }
      if (bp.id === 'cisco-catalyst-9000-iosxe' && cmd.method === 'cisco_restconf' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `cisco-catalyst-9000-iosxe: all RESTCONF data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'microsoft-365-tenant' && cmd.method === 'ms_graph_rest' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `microsoft-365-tenant: all Graph REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'hpe-aruba-cx-aoscx' && cmd.method === 'aoscx_rest' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `hpe-aruba-cx-aoscx: all REST data endpoints must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'palo-alto-panos' && cmd.method === 'panos_api' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `palo-alto-panos: all API data calls must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'fortinet-fortigate-fortios' && cmd.method === 'fortios_rest' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `fortinet-fortigate-fortios: all API data calls must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'f5-bigip-tmos' && cmd.method === 'f5_icontrol_rest' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `f5-bigip-tmos: all API data calls must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'servicenow-cmdb' && cmd.method === 'servicenow_rest' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `servicenow-cmdb: all Table API data calls must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'microsoft-entra-id' && cmd.method === 'ms_graph_rest' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `microsoft-entra-id: all Microsoft Graph data calls must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'gcp-cloud-infrastructure' && cmd.method === 'gcp_asset_rest' && cmd.kind === 'data') {
        assert.strictEqual(
          cmd.httpMethod,
          'GET',
          `gcp-cloud-infrastructure: all Cloud Asset REST calls must use GET, found ${cmd.httpMethod} on ${cmd.id}`,
        );
      }
      if (bp.id === 'veeam-vbr' && cmd.method === 'veeam_ps') {
        assert.ok(
          !/Export-VBR.*Password|Get-VBRCredential\s*$/i.test(cmd.commandOrPath),
          `veeam-vbr: PowerShell credential command must project metadata only, found ${cmd.commandOrPath}`,
        );
      }

      // Validate optional 3-tier permission & extended endpoint metadata
      if (cmd.permissionTier !== undefined) {
        assert.ok(
          ['least_readonly', 'multi_readonly', 'elevated_optional'].includes(cmd.permissionTier),
          `${bp.id} (${cmd.id}): invalid permissionTier ${cmd.permissionTier}`,
        );
        if (cmd.permissionTier === 'multi_readonly' || cmd.permissionTier === 'elevated_optional') {
          assert.ok(
            Array.isArray(cmd.requiredPermissions) && cmd.requiredPermissions.length > 0,
            `${bp.id} (${cmd.id}): Tier 2/3 command must specify non-empty requiredPermissions`,
          );
          assert.ok(
            typeof cmd.permissionNote === 'string' && cmd.permissionNote.trim().length > 0,
            `${bp.id} (${cmd.id}): Tier 2/3 command must specify non-empty permissionNote`,
          );
        }
      }
      if (cmd.isExtended) {
        const hasSynthetic = bp.syntheticFiles.some(
          (f) => f.method === cmd.method && f.fileName === cmd.targetFileName,
        );
        assert.ok(
          hasSynthetic,
          `${bp.id} (${cmd.id}): extended endpoint outputFile ${cmd.targetFileName} missing from syntheticFiles`,
        );
      }
    }

    const sheetNames = new Set(bp.reportTabs.map((t) => t.reportName));
    for (const h of bp.reportHeaders) {
      assert.ok(sheetNames.has(h.reportName), `${bp.id}: header ${h.id} references unknown sheet ${h.reportName}`);
      if (h.clickable) {
        assert.ok(sheetNames.has(h.clickable), `${bp.id}: header ${h.id} clickable targets unknown sheet ${h.clickable}`);
      }
    }

    for (const sf of bp.syntheticFiles) {
      if (sf.format === 'json') {
        assert.doesNotThrow(() => JSON.parse(sf.content), `${bp.id}: invalid JSON in ${sf.fileName}`);
      }
    }

    const nodeIds = new Set(bp.objectModelNodes.map((n) => n.id));
    for (const edge of bp.objectModelEdges) {
      assert.ok(nodeIds.has(edge.source) && nodeIds.has(edge.target), `${bp.id}: invalid edge ${edge.id}`);
    }

    for (const tab of bp.reportTabs) {
      assert.ok(tab.previewRows.length > 0, `${bp.id}: sheet ${tab.reportName} missing previewRows`);
      for (const row of tab.previewRows) {
        assert.ok(
          Object.prototype.hasOwnProperty.call(row, tab.keyColumn),
          `${bp.id}: sheet ${tab.reportName} previewRow missing keyColumn ${tab.keyColumn}`,
        );
      }
    }

    // Verify all preferred/supported versions with primary REST method resolve 0 unmapped fields
    const primaryMethod = bp.collectionMethods[0];
    for (const ver of bp.versions) {
      const sup = ver.methodSupport[primaryMethod.id];
      if (!sup || sup.status === 'unsupported') continue;
      const view = resolveBlueprintView(bp, {
        domainId: bp.domainId,
        useCase: 'pre_migration',
        deviceId: bp.id,
        tierId: bp.hardwareTiers[0].id,
        versionId: ver.id,
        method: primaryMethod.id,
        reportMode: 'detailed',
      });
      const unmapped = view.allResolvedHeaders.filter((r) => r.isUnmapped);
      const unexpectedUnmapped = unmapped.filter(
        (r) => !(r.rawFieldPath === '' && Boolean(r.cliFieldPath)),
      );
      assert.equal(
        unexpectedUnmapped.length,
        0,
        `${bp.id} (${ver.id} + ${primaryMethod.id}): found ${unexpectedUnmapped.length} unexpected unmapped headers`,
      );
      if (
        unmapped.length > 0 &&
        ver.methodSupport.ssh_cli &&
        ver.methodSupport.ssh_cli.status !== 'unsupported'
      ) {
        const cliView = resolveBlueprintView(bp, {
          domainId: bp.domainId,
          useCase: 'pre_migration',
          deviceId: bp.id,
          tierId: bp.hardwareTiers[0].id,
          versionId: ver.id,
          method: 'ssh_cli',
          reportMode: 'detailed',
        });
        const cliUnmapped = cliView.allResolvedHeaders.filter((r) => r.isUnmapped);
        assert.equal(
          cliUnmapped.length,
          0,
          `${bp.id} (${ver.id} + ssh_cli): found ${cliUnmapped.length} unmapped CLI headers`,
        );
      }
    }

    const primaryView = resolveBlueprintView(bp, {
      domainId: bp.domainId,
      useCase: 'pre_migration',
      deviceId: bp.id,
      tierId: bp.hardwareTiers[0].id,
      versionId: bp.versions[0].id,
      method: primaryMethod.id,
      reportMode: 'detailed',
    });

    console.log(
      `[PASS] ${bp.brand} ${bp.deviceFamily}: ${bp.reportTabs.length} sheets, ${primaryView.allResolvedHeaders.length} headers (0 unmapped), ${primaryView.dataCommands.length} data targets`,
    );
  }
} finally {
  if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
}
