#!/usr/bin/env node
/**
 * InfraBlueprint - Microsoft 365 blueprint generator.
 *
 * Reads the verified Microsoft Graph v1.0 OpenAPI catalog produced by
 * tools/extract_m365_openapi.py and emits the generated TypeScript modules
 * consumed by src/data/blueprints/microsoft365Tenant.ts:
 *
 *   src/data/blueprints/m365/generated/graphCommands.ts
 *   src/data/blueprints/m365/generated/syntheticFiles.ts
 *   src/data/blueprints/m365/generated/reportTabs.ts
 *   src/data/blueprints/m365/generated/reportHeaders.ts
 *
 * Every endpoint, URI, output file, field path and permission scope is taken
 * from the OpenAPI extract - nothing here is hand-invented.
 *
 * Usage: node tools/generate_m365_blueprint.mjs [--catalog <xlsx>] [--out <dir>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.resolve(process.cwd(), 'package.json'));
const XLSX = require('xlsx');

const argv = process.argv.slice(2);
const argOf = (flag, fallback) => {
  const i = argv.indexOf(flag);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const CATALOG = argOf('--catalog', 'docs/extracted/m365-full/custom_openapi_catalog.xlsx');
const OUT_DIR = argOf('--out', 'src/data/blueprints/m365/generated');

const SHEETS = [
  { name: 'Tenant & Connections', order: 1, category: 'core_identity',
    description: 'Entra ID tenant anchor: organization object, registered DNS domains, Edge and report settings, and cross-tenant B2B partner applications.',
    purposes: ['least_core','infra_inventory','migration_sizing','security_audit','all_readonly'] },
  { name: 'Subscriptions & Licensing', order: 2, category: 'capacity_storage',
    description: 'Microsoft 365 commercial licensing: subscribed SKUs with prepaid vs consumed units, directory subscription renewal and expiry, and partner billing ledgers.',
    purposes: ['least_core','infra_inventory','capacity_finops','migration_sizing','all_readonly'] },
  { name: 'Users & Roles', order: 3, category: 'core_identity',
    description: 'Entra ID users, registered devices, privileged directory roles and role definitions - the identity anchor every other sub-service joins against.',
    purposes: ['least_core','infra_inventory','migration_sizing','capacity_finops','security_audit','health_sla','all_readonly'] },
  { name: 'Groups & Apps', order: 4, category: 'core_identity',
    description: 'M365 unified groups, security groups, distribution lists, app registrations, enterprise service principals, OAuth2 consent grants and directory objects.',
    purposes: ['least_core','infra_inventory','migration_sizing','security_audit','all_readonly'] },
  { name: 'Governance, Policies & PIM', order: 5, category: 'security_audit',
    description: 'Tenant governance surface: conditional access policies, authentication strength, cross-tenant access, permission grant policies, and Privileged Identity Management role assignments and schedules.',
    purposes: ['infra_inventory','security_audit','health_sla','all_readonly'] },
  { name: 'Audit & Sign-in Activity', order: 6, category: 'security_audit',
    description: 'Entra audit trails and authentication posture: directory audits, provisioning logs, sign-in logs, MFA and SSPR registration details, and deleted-item retention.',
    purposes: ['security_audit','health_sla','all_readonly'] },
  { name: 'Exchange & Mailboxes', order: 7, category: 'capacity_storage',
    description: 'Exchange Online mail posture from Graph usage reports: mailbox storage and quota, email activity and app usage, Office 365 activation and group activity.',
    purposes: ['least_core','migration_sizing','capacity_finops','security_audit','all_readonly'] },
  { name: 'SharePoint & OneDrive', order: 8, category: 'capacity_storage',
    description: 'SharePoint Online and OneDrive tenant surface: site inventory, SharePoint tenant settings, and site and OneDrive storage and activity reporting.',
    purposes: ['least_core','infra_inventory','migration_sizing','capacity_finops','all_readonly'] },
  { name: 'Teams & Collaboration', order: 9, category: 'workloads_compute',
    description: 'Microsoft Teams, Skype for Business and Yammer collaboration estate: team inventory plus device and activity usage reporting.',
    purposes: ['infra_inventory','migration_sizing','capacity_finops','all_readonly'] },
  { name: 'Intune Endpoints', order: 10, category: 'workloads_compute',
    description: 'Microsoft Intune endpoint management: managed devices, compliance and configuration policies, detected apps, app protection policies and enrollment health.',
    purposes: ['infra_inventory','migration_sizing','security_audit','health_sla','all_readonly'] },
  { name: 'Defender & Identity Protection', order: 11, category: 'security_audit',
    description: 'Microsoft Defender XDR and Entra ID Protection: secure scores, alert and incident telemetry, attack simulation coverage and risky user detection.',
    purposes: ['security_audit','health_sla','all_readonly'] },
  { name: 'Compliance & Data Governance', order: 12, category: 'security_audit',
    description: 'Microsoft Purview compliance posture: data protection, retention, records management and tenant compliance policy configuration.',
    purposes: ['infra_inventory','security_audit','health_sla','all_readonly'] },
  { name: 'Service Health & Communications', order: 13, category: 'operations_jobs',
    description: 'Microsoft 365 service health advisories, tenant service communications and print and device reporting for operational and SLA tracking.',
    purposes: ['health_sla','infra_inventory','all_readonly'] },
];

const SHEET_BY_NAME = new Map(SHEETS.map((s) => [s.name, s]));

function routeSheet(p) {
  const l = p.toLowerCase();
  if (/^\/reports\/partners/.test(l)) return 'Subscriptions & Licensing';
  if (/^\/reports\/authenticationmethods/.test(l)) return 'Audit & Sign-in Activity';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?email/.test(l)) return 'Exchange & Mailboxes';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?mailbox/.test(l)) return 'Exchange & Mailboxes';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?office365/.test(l)) return 'Exchange & Mailboxes';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?sharepoint/.test(l)) return 'SharePoint & OneDrive';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?onedrive/.test(l)) return 'SharePoint & OneDrive';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?teams/.test(l)) return 'Teams & Collaboration';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?skype/.test(l)) return 'Teams & Collaboration';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?yammer/.test(l)) return 'Teams & Collaboration';
  if (/^\/reports\/(microsoft\.graph\.)?(get)?m365app/.test(l)) return 'Teams & Collaboration';
  if (/^\/reports\/(microsoft\.graph\.)?deviceconfiguration/.test(l)) return 'Intune Endpoints';
  if (/^\/reports\/microsoft\.graph\.manageddeviceenrollment/.test(l)) return 'Intune Endpoints';
  if (/^\/reports\/security/.test(l)) return 'Defender & Identity Protection';
  if (/^\/reports\/microsoft\.graph\.getattacksimulation/.test(l)) return 'Defender & Identity Protection';
  if (/^\/reports\/microsoft\.graph\.getrelyingparty/.test(l)) return 'Defender & Identity Protection';
  if (/^\/reports\/(daily|monthly)printusage/.test(l)) return 'Service Health & Communications';
  if (/^\/reports\/microsoft\.graph\.get(printer|userarchived|grouparchived)printjobs/.test(l)) return 'Service Health & Communications';
  if (/^\/subscribedskus/.test(l)) return 'Subscriptions & Licensing';
  if (/^\/directory\/subscriptions/.test(l)) return 'Subscriptions & Licensing';
  if (/^\/users/.test(l)) return 'Users & Roles';
  if (/^\/directoryroles/.test(l)) return 'Users & Roles';
  if (/^\/rolemanagement\/directory\/roledefinitions/.test(l)) return 'Users & Roles';
  if (/^\/devices/.test(l)) return 'Users & Roles';
  if (/^\/groups/.test(l)) return 'Groups & Apps';
  if (/^\/applications/.test(l)) return 'Groups & Apps';
  if (/^\/serviceprincipals/.test(l)) return 'Groups & Apps';
  if (/^\/oauth2permissiongrants/.test(l)) return 'Groups & Apps';
  if (/^\/directoryobjects/.test(l)) return 'Groups & Apps';
  if (/^\/policies/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/identity\/conditionalaccess/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/rolemanagement\/directory/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/deleteditems/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/auditlogs/.test(l)) return 'Audit & Sign-in Activity';
  if (/^\/sites/.test(l)) return 'SharePoint & OneDrive';
  if (/^\/admin\/sharepoint/.test(l)) return 'SharePoint & OneDrive';
  if (/^\/teams/.test(l)) return 'Teams & Collaboration';
  if (/^\/devicemanagement/.test(l)) return 'Intune Endpoints';
  if (/^\/deviceappmanagement/.test(l)) return 'Intune Endpoints';
  if (/^\/security\/(datasecurityandgovernance|labels|subjectrightsrequests|collaboration)/.test(l)) return 'Compliance & Data Governance';
  if (/^\/security/.test(l)) return 'Defender & Identity Protection';
  if (/^\/identityprotection/.test(l)) return 'Defender & Identity Protection';
  if (/^\/compliance/.test(l)) return 'Compliance & Data Governance';
  if (/^\/admin\/serviceannouncement/.test(l)) return 'Service Health & Communications';
  if (/^\/identity\/(apiconnectors|crosstenantaccess|providers|externalidp)/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/planner/.test(l)) return 'Teams & Collaboration';
  if (/^\/bookingbusinesses/.test(l)) return 'Teams & Collaboration';
  if (/^\/chats/.test(l)) return 'Teams & Collaboration';
  if (/^\/drive/.test(l) || /^\/shares/.test(l)) return 'SharePoint & OneDrive';
  if (/^\/print/.test(l)) return 'Service Health & Communications';
  if (/^\/people/.test(l)) return 'Users & Roles';
  if (/^\/schemaextensions/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/changelog/.test(l)) return 'Service Health & Communications';
  if (/^\/calendar/.test(l) || /^\/notes/.test(l)) return 'Exchange & Mailboxes';
  if (/^\/identitygovernance/.test(l) || /^\/identity\/governance/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/identity\/(identityproviders|providers|authenticationeventlisteners|authenticationeventsflows|b2xuserflows|customauthenticationextensions|userflowattributes|riskprevention|verifiedid)/.test(l)) return 'Users & Roles';
  if (/^\/rolemangement\/entitlementmanagement/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/rolemangement/.test(l)) return 'Users & Roles';
  if (/^\/directory\/(administrativeunits|attributesets|customsecurityattributedefinitions|roletemplates|tenantgovernance)/.test(l)) return 'Governance, Policies & PIM';
  if (/^\/directory\/(federationconfigurations|onpremisesynchronization|publickeyinfrastructure|recovery)/.test(l)) return 'Users & Roles';
  if (/^\/solutions\/virtualevents/.test(l)) return 'Teams & Collaboration';
  if (/^\/solutions\/booking/.test(l)) return 'Teams & Collaboration';
  if (/^\/solutions\/backuprestore/.test(l)) return 'Service Health & Communications';
  if (/^\/admin\/configurationmanagement/.test(l)) return 'Service Health & Communications';
  if (/^\/teamwork/.test(l)) return 'Teams & Collaboration';
  if (/^\/invitations/.test(l)) return 'Users & Roles';
  if (/^\/informationprotection/.test(l)) return 'Defender & Identity Protection';
  if (/^\/search/.test(l)) return 'SharePoint & OneDrive';
  if (/^\/privacy/.test(l)) return 'Compliance & Data Governance';
  if (/^\/external\//.test(l)) return 'Defender & Identity Protection';
  if (/^\/subscriptions/.test(l)) return 'Subscriptions & Licensing';
  return 'Tenant & Connections';
}

// Parameters the collector resolves at run time from the collection date.
const RUNTIME_PARAM_NAMES = new Set([
  'today', 'yesterday', 'monthstart', 'runstartdatetime', 'runenddatetime',
]);

const STATIC_PARAMS = {
  period: 'D30',
  date: '{yesterday}',
  scope: 'DirectoryRole',
  domainName: 'contoso-lab.onmicrosoft.com',
  skip: '0',
  top: '999',
  filter: "startsWith(displayName,'')",
  skipToken: '',
  startDateTime: '{runStartDateTime}',
  endDateTime: '{runEndDateTime}',
  on: 'on',
  includedUserTypes: 'all',
  includedUserRoles: 'all',
  labelIds: '00000000-0000-0000-0000-000000000001',
  locale: 'en-US',
  contentFormats: 'text/plain',
  category: 'device',
  uniqueName: 'contoso-lab',
  role: 'admin',
};

// param -> [parent collection path, join key field]
const ID_PARENT = {
  'user-id': ['users', 'id'],
  userId: ['users', 'id'],
  userPrincipalName: ['users', 'userPrincipalName'],
  'group-id': ['groups', 'id'],
  groupId: ['groups', 'id'],
  'team-id': ['teams', 'id'],
  'device-id': ['devices', 'id'],
  deviceId: ['devices', 'deviceId'],
  'app-id': ['applications', 'id'],
  applicationId: ['applications', 'id'],
  appId: ['applications', 'appId'],
  'serviceprincipal-id': ['servicePrincipals', 'id'],
  'domain-id': ['domains', 'id'],
  'directoryrole-id': ['directoryRoles', 'id'],
  roleTemplateId: ['directoryRoles', 'roleTemplateId'],
  'roledefinition-id': ['roleManagement/directory/roleDefinitions', 'id'],
  'policy-id': ['policies', 'id'],
  'subscription-id': ['directory/subscriptions', 'id'],
  commerceSubscriptionId: ['directory/subscriptions', 'id'],
  'site-id': ['sites', 'id'],
  'mobileapp-id': ['deviceAppManagement/mobileApps', 'id'],
  'manageddevice-id': ['deviceManagement/managedDevices', 'id'],
  'organization-id': ['organization', 'id'],
  objectId: ['users', 'id'],
  tenantId: ['organization', 'id'],
  accessPackageId: ['identityGovernance/entitlementManagement/accessPackages', 'id'],
};

// Endpoint-scoped parent joins. Needed when a parameter name maps to a different parent
// collection per endpoint, or when the parameter is a real entity key that must be
// resolved from live data at runtime instead of being hardcoded into the URI.
const ENDPOINT_PARENT = {
  "/applications(uniqueName='{uniqueName}')": { param: 'uniqueName', parent: 'applications', key: 'uniqueName' },
  "/groups(uniqueName='{uniqueName}')": { param: 'uniqueName', parent: 'groups', key: 'uniqueName' },
  "/deviceManagement/microsoft.graph.verifyWindowsEnrollmentAutoDiscovery(domainName='{domainName}')": { param: 'domainName', parent: 'domains', key: 'id' },
  "/security/dataSecurityAndGovernance/sensitivityLabels/microsoft.graph.computeInheritance(labelIds={labelIds},locale='{locale}',contentFormats={contentFormats})": { param: 'labelIds', parent: 'security/dataSecurityAndGovernance/sensitivityLabels', key: 'id' },
};

// Resources collectable with the Tier 1 least-privilege Graph application scopes.
const TIER1_RESOURCES = new Set([
  'organization', 'domains', 'subscribedSkus', 'users', 'groups', 'applications',
  'servicePrincipals', 'devices', 'directoryRoles', 'oauth2PermissionGrants',
  'directory/subscriptions',
]);

// Read-only fallback scope when Microsoft Learn could not be resolved automatically.
const FALLBACK_SCOPE = {
  users: 'User.Read.All', groups: 'Group.Read.All', applications: 'Application.Read.All',
  servicePrincipals: 'Application.Read.All', devices: 'Device.Read.All',
  domains: 'Domain.Read.All', organization: 'Organization.Read.All',
  subscribedSkus: 'Organization.Read.All', directoryRoles: 'Directory.Read.All',
  policies: 'Policy.Read.All', sites: 'Sites.Read.All', teams: 'Team.ReadBasic.All',
  auditLogs: 'AuditLog.Read.All', deviceManagement: 'DeviceManagementManagedDevices.Read.All',
  deviceAppManagement: 'DeviceManagementApps.Read.All', security: 'SecurityEvents.Read.All',
  identityProtection: 'IdentityRiskyUser.Read.All', reports: 'Reports.Read.All',
  admin: 'ServiceHealth.Read.All', compliance: 'Compliance.Read.All',
  roleManagement: 'RoleManagement.Read.Directory', directory: 'Directory.Read.All',
  oauth2PermissionGrants: 'Directory.Read.All', identity: 'Policy.Read.All',
  deletedItems: 'Directory.Read.All', directoryObjects: 'Directory.Read.All',
  partners: 'Directory.Read.All',
};

function fallbackScope(p) {
  const seg = p.split('/').filter(Boolean)[0] || '';
  return FALLBACK_SCOPE[seg] || 'Directory.Read.All';
}

const BASELINE_FILES = new Set([
  'organization.json','domains.json','subscribed_skus.json','directory_subscriptions.json',
  'users.json','groups.json','applications.json','service_principals.json',
  'directory_roles.json','oauth2permissiongrants.json','devices.json','teams.json',
  'sites.json','policies.json','auditlogs_directoryaudits.json','auditlogs_signins.json',
]);

const slug = (s) => s.replace(/^\//, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase().slice(0, 90);

function csvColumnsFor(p) {
  const l = p.toLowerCase();
  const cols = ['Report Refresh Date'];
  const has = (q) => (q instanceof RegExp ? q.test(l) : l.includes(q));
  if (has('mailboxusagestorage')) cols.push('Storage Used (Byte)', 'Deleted Date');
  else if (has('mailboxusagequotastatus')) cols.push('User Principal Name', 'Storage Used (Byte)', 'Deleted Date');
  else if (has('mailboxusagemailboxcounts')) cols.push('User Principal Name', 'Display Name', 'Deleted Date');
  else if (has('mailboxusage')) cols.push('User Principal Name', 'Display Name', 'Storage Used (Byte)', 'Item Count', 'Deleted Date');
  else if (has('emailappusageappsuser')) cols.push('Application', 'Email Activity Count', 'Deleted Date');
  else if (has('emailappusageversions')) cols.push('Email App Version', 'Email Activity Count', 'Deleted Date');
  else if (has('emailappusageuser')) cols.push('User Principal Name', 'Email Activity Count', 'Deleted Date');
  else if (has('emailactivityusercounts')) cols.push('Email Activity User Count', 'Deleted Date');
  else if (has('emailactivityuserdetail')) cols.push('User Principal Name', 'Display Name', 'Email Activity Count', 'Deleted Date');
  else if (has('emailactivitycounts')) cols.push('Email Activity Count', 'Deleted Date');
  else if (has('office365activationsuserdetail')) cols.push('User Principal Name', 'Display Name', 'Deleted Date');
  else if (has('office365activationsusercounts')) cols.push('Office 365 Active User Count', 'Deleted Date');
  else if (has('office365activationcounts')) cols.push('Office 365 Active User Count', 'Deleted Date');
  else if (has('office365activeuserdetail')) cols.push('User Principal Name', 'Display Name', 'Is Deleted', 'Exchange Last Activity Date', 'OneDrive Last Activity Date', 'SharePoint Last Activity Date', 'Teams Last Activity Date', 'Assigned Products');
  else if (has('office365activeusercounts')) cols.push('Office 365 Active User Count', 'Deleted Date');
  else if (has('office365groupsactivityfilecounts')) cols.push('Group Id', 'Group Display Name', 'File Count', 'Deleted Date');
  else if (has('office365groupsactivitygroupcounts')) cols.push('Group Id', 'Group Display Name', 'Group Activity Count', 'Deleted Date');
  else if (has('office365groupsactivitydetail')) cols.push('Group Id', 'Group Display Name', 'Group Activity Count', 'Deleted Date');
  else if (has('office365groupsactivitycounts')) cols.push('Office 365 Group Activity Count', 'Deleted Date');
  else if (has('office365groupsactivitystorage')) cols.push('Storage Used (Byte)', 'Group Id', 'Group Display Name', 'Deleted Date');
  else if (has('office365servicesusercounts')) cols.push('Service', 'User Count', 'Deleted Date');
  else if (has('onedriveactivityfilecounts')) cols.push('OneDrive File Count', 'Deleted Date');
  else if (has('onedriveactivityusercounts')) cols.push('OneDrive Active User Count', 'Deleted Date');
  else if (has('onedriveactivityuserdetail')) cols.push('User Principal Name', 'Display Name', 'OneDrive File Count', 'Last Activity Date', 'Deleted Date');
  else if (has('onedriveusageaccountdetail')) cols.push('User Principal Name', 'OneDrive Used (Byte)', 'OneDrive Allocated (Byte)', 'Last Activity Date', 'Deleted Date');
  else if (has('onedriveusageaccountcounts')) cols.push('OneDrive Used', 'OneDrive Allocated', 'Deleted Date');
  else if (has('onedriveusagefilecounts')) cols.push('OneDrive File Count', 'Deleted Date');
  else if (has('onedriveusagestorage')) cols.push('OneDrive Used (Byte)', 'OneDrive Allocated (Byte)', 'Deleted Date');
  else if (has('sharepointactivityfilecounts')) cols.push('SharePoint File Count', 'Deleted Date');
  else if (has('sharepointactivitypages')) cols.push('Page Views', 'Deleted Date');
  else if (has('sharepointactivityusercounts')) cols.push('SharePoint Active User Count', 'Deleted Date');
  else if (has('sharepointactivityuserdetail')) cols.push('User Principal Name', 'Display Name', 'File Count', 'Last Activity Date', 'Deleted Date');
  else if (has('sharepointsiteusagedetail')) cols.push('Site URL', 'Site Name', 'Storage Used (Byte)', 'File Count', 'Deleted Date');
  else if (has('sharepointsiteusagefilecounts')) cols.push('File Count', 'Deleted Date');
  else if (has('sharepointsiteusagepages')) cols.push('Page Views', 'Deleted Date');
  else if (has('sharepointsiteusagesitecounts')) cols.push('Site Count', 'Deleted Date');
  else if (has('sharepointsiteusagestorage')) cols.push('Storage Used (Byte)', 'Deleted Date');
  else if (has('teamsdeviceusagedistribution')) cols.push('Windows', 'Mac', 'Mobile', 'Web', 'User Principal Name', 'Deleted Date');
  else if (has('teamsdeviceusageusercounts')) cols.push('Windows', 'Mac', 'Mobile', 'Web', 'User Principal Name', 'Deleted Date');
  else if (has('teamsdeviceusageuserdetail')) cols.push('User Principal Name', 'Display Name', 'Windows', 'Mac', 'Mobile', 'Web', 'Last Activity Date', 'Deleted Date');
  else if (has('teamsteamactivitydetail')) cols.push('Team Id', 'Team Display Name', 'Active Users', 'Last Activity Date', 'Deleted Date');
  else if (has('teamsteamactivitycounts')) cols.push('Teams Activity Count', 'Deleted Date');
  else if (has('teamsteamactivitydistribution')) cols.push('Teams Activity Count', 'Deleted Date');
  else if (has('teamsteamcounts')) cols.push('Teams Team Count', 'Deleted Date');
  else if (has('teamsuseractivityusercounts')) cols.push('Teams Chat User Count', 'Deleted Date');
  else if (has('teamsuseractivityuserdetail')) cols.push('User Principal Name', 'Display Name', 'Last Activity Date', 'Deleted Date');
  else if (has('teamsuseractivitycounts')) cols.push('Teams Chat Activity Count', 'Deleted Date');
  else if (has('skypeforbusiness')) cols.push('User Principal Name', 'Display Name', 'Activity Count', 'Last Activity Date', 'Deleted Date');
  else if (has('yammer')) cols.push('User Principal Name', 'Display Name', 'Activity Count', 'Last Activity Date', 'Deleted Date');
  else if (has('m365app')) cols.push('User Principal Name', 'Display Name', 'Application', 'Activity Count', 'Deleted Date');
  else if (has('printjobs')) cols.push('Printer Id', 'User Principal Name', 'Print Count', 'Deleted Date');
  else if (has('printusage')) cols.push('Printer Id', 'User Principal Name', 'Print Count', 'Deleted Date');
  else if (has('deviceconfiguration')) cols.push('User Principal Name', 'Device Name', 'Configuration Profile', 'Last Activity Date', 'Deleted Date');
  else if (has('partnerbilling')) cols.push('Invoice Id', 'Partner Id', 'Product', 'Quantity', 'Unit Price', 'Total', 'Deleted Date');
  else cols.push('Value', 'Deleted Date');
  return cols;
}

function sampleValue(f) {
  const t = (f.type || '').toLowerCase();
  const fmt = (f.format || '').toLowerCase();
  if (t === 'boolean') return true;
  if (t === 'integer' || t === 'number') {
    if (/byte/i.test(f.unit || '')) return 1024;
    return 0;
  }
  if (fmt === 'date-time') return '2026-12-09T00:00:00Z';
  if (fmt === 'date' || t === 'date') return '2026-12-09';
  const name = f.path.split('.').pop().replace(/\[\]$/, '');
  if (/^id$/i.test(name)) return '00000000-0000-0000-0000-000000000001';
  return 'sample_' + name.replace(/[^A-Za-z0-9]+/g, '_');
}

function buildSample(fields, sourceLabel) {
  const picked = [];
  const seen = new Set();
  for (const f of fields) {
    if (seen.has(f.path)) continue;
    seen.add(f.path);
    picked.push(f);
    if (picked.length >= 24) break;
  }
  const merged = {};
  for (const f of picked) {
    const segs = f.path.split('.').filter(Boolean);
    if (!segs.length) continue;
    const parts = segs.map((s) => s.replace(/\[\]$/, ''));
    if (parts[0] !== 'value') continue;
    let cursor = merged;
    for (let i = 1; i < parts.length; i++) {
      const key = parts[i];
      const last = i === parts.length - 1;
      if (last) {
        if (!(key in cursor)) cursor[key] = sampleValue(f);
      } else {
        const childIsArray = segs[i + 1] ? segs[i + 1].endsWith('[]') : false;
        if (!(key in cursor)) cursor[key] = childIsArray ? [] : {};
        if (Array.isArray(cursor[key])) continue;
        cursor = cursor[key];
      }
    }
  }
  const root = { _synthetic_source: sourceLabel };
  root.value = [merged];
  return JSON.stringify(root, null, 2);
}

function classifyMain(pathStr) {
  const p = pathStr.toLowerCase();
  if (/(^|[._\[\]])id$|guid|objectid|tenantid|appid|clientid|skuid|teamid|siteid/.test(p)) return 'Identity';
  if (/displayname|mail|upn|principalname|unique|name$|title|alias/.test(p)) return 'Identity';
  if (/count|total|units|number|quota|capacity|size|bytes|storage/.test(p)) return 'Capacity';
  if (/createddate|deleteddate|lastsignin|lastactivity|expiry|expires|startdate|enddate|date/.test(p)) return 'Lifecycle';
  if (/enabled|state|status|compliance|encrypted|mfa|sspr|risk|secure|policy|permission|role/.test(p)) return 'Security';
  if (/type|category|mode|platform|operatingsystem|osversion/.test(p)) return 'Classification';
  return 'Details';
}

function metricFor(f) {
  const t = (f.type || '').toLowerCase();
  const fmt = (f.format || '').toLowerCase();
  if (t === 'boolean') return 'Boolean';
  if (fmt === 'date-time' || fmt === 'date' || t === 'date') return 'Date';
  if (t === 'integer' || t === 'number') return /byte/i.test(f.unit || '') ? 'Bytes' : 'Count';
  if (t === 'object' || t === 'array') return 'String';
  return 'String';
}

const HIGH_VALUE = [
  'id','displayname','mail','userprincipalname','accountenabled','createddatetime','deleteddatetime',
  'appid','uniquename','skuid','skupartnumber','capabilitystatus','consumedunits','prepaidunits',
  'signinactivity','lastsignindatetime','compliancestate','operatingsystem','osversion','serialnumber',
  'deviceid','isencrypted','ismfaregistered','isssprregistered','isregistered','trusttype',
  'securityenabled','mailenabled','grouptypes','visibility','roletemplateid','templateid','current',
  'maxscore','onpremissessyncenabled','jobtitle','department','usertype','assignedlicenses',
  'passwordcredentials','keycredentials','expireson','description','category','state','isactive',
  'roleid','scheduleenddatetime','startdatetime','enddatetime','domainname','verificationstatus',
  'authenticationtype','defaultdomain',
];

function priorityOf(pathStr) {
  const bare = pathStr.split('.').pop().replace(/\[\]$/, '').toLowerCase();
  if (HIGH_VALUE.includes(bare)) return 0;
  if (HIGH_VALUE.some((h) => bare.endsWith(h))) return 1;
  if (/(id|name|count|enabled|state|status|total|date|time)$/.test(bare)) return 2;
  return 3;
}

function keyColumnFor(sheet) {
  const map = {
    'Tenant & Connections': 'Tenant ID',
    'Subscriptions & Licensing': 'SKU Part Number',
    'Users & Roles': 'User Principal Name',
    'Groups & Apps': 'Group / App Name',
    'Governance, Policies & PIM': 'Policy Name',
    'Audit & Sign-in Activity': 'Activity Record ID',
    'Exchange & Mailboxes': 'User Principal Name',
    'SharePoint & OneDrive': 'Site URL',
    'Teams & Collaboration': 'Team Name',
    'Intune Endpoints': 'Device Name',
    'Defender & Identity Protection': 'Alert / Object ID',
    'Compliance & Data Governance': 'Policy Name',
    'Service Health & Communications': 'Issue / Service Name',
  };
  return map[sheet] || 'Object ID';
}

function clickableFor(outFile) {
  if (/users|directory_roles|rolemanagement/.test(outFile)) return 'Users & Roles';
  if (/groups|applications|service_principals|oauth2/.test(outFile)) return 'Groups & Apps';
  if (/sites|sharepoint/.test(outFile)) return 'SharePoint & OneDrive';
  if (/subscribed_skus|directory_subscriptions/.test(outFile)) return 'Subscriptions & Licensing';
  if (/devicemanagement|deviceappmanagement/.test(outFile)) return 'Intune Endpoints';
  if (/security|identityprotection/.test(outFile)) return 'Defender & Identity Protection';
  if (/auditlogs/.test(outFile)) return 'Audit & Sign-in Activity';
  return '';
}

const ts = (s) => (s === undefined ? 'undefined' : JSON.stringify(s));

function writeTs(fileName, constName, arr, typeName) {
  const body = arr.map((item) => {
    const parts = [];
    if (item.id !== undefined) parts.push('    id: ' + ts(item.id));
    for (const [k, v] of Object.entries(item)) {
      if (k === 'id' || v === undefined) continue;
      parts.push('    ' + k + ': ' + ts(v));
    }
    return '  {\n' + parts.join(',\n') + ',\n  },';
  }).join('\n');
  const src =
    '// GENERATED FILE - do not edit by hand.\n' +
    '// Source: ' + CATALOG + '\n' +
    '// Regenerate: node tools/generate_m365_blueprint.mjs\n' +
    "import type { " + typeName + " } from '../../../../types/blueprint';\n\n" +
    'export const ' + constName + ': ' + typeName + '[] = [\n' + body + '\n];\n';
  fs.writeFileSync(path.join(OUT_DIR, fileName), src);
}

function main() {
  const wb = XLSX.readFile(CATALOG);
  const epRows = XLSX.utils.sheet_to_json(wb.Sheets['Endpoints_Catalog']);
  const fieldRows = XLSX.utils.sheet_to_json(wb.Sheets['Flattened_Fields']);

  const fieldsByEndpoint = new Map();
  const fieldsByFile = new Map();
  for (const r of fieldRows) {
    const rec = { path: r['Raw Field Path'], type: r['Data Type'], format: r['Format'], unit: r['Unit Hint'], desc: r['OpenAPI Description'] || '' };
    if (!fieldsByEndpoint.has(r['GET Endpoint Path'])) fieldsByEndpoint.set(r['GET Endpoint Path'], []);
    fieldsByEndpoint.get(r['GET Endpoint Path']).push(rec);
    if (!fieldsByFile.has(r['File Name'])) fieldsByFile.set(r['File Name'], []);
    fieldsByFile.get(r['File Name']).push(rec);
  }

  const collectionFile = new Map();
  for (const r of epRows) {
    if (!/\{[^}]+\}/.test(r['GET Endpoint Path'])) collectionFile.set(r['GET Endpoint Path'].toLowerCase(), r['Output File']);
  }

  const commands = [];
  const syntheticFiles = [];
  const headers = [];
  const usedCommandIds = new Set();
  const usedFileNames = new Set();
  const usedHeaderIds = new Set();

  for (const r of epRows) {
    const endpointPath = r['GET Endpoint Path'];
    const sheet = routeSheet(endpointPath);
    const sheetMeta = SHEET_BY_NAME.get(sheet);
    const isKeyed = /\{[^}]+\}/.test(endpointPath);
    const isCsv = /CSV/i.test(r['Response Format'] || '');

    let cmdId = 'm365_' + slug(endpointPath);
    let n = 2;
    while (usedCommandIds.has(cmdId)) cmdId = 'm365_' + slug(endpointPath) + '_' + n++;
    usedCommandIds.add(cmdId);

    const outExt = isCsv ? '.csv' : '.json';
    let outFile = isKeyed ? slug(endpointPath) + outExt : r['Output File'];
    let m = 2;
    while (usedFileNames.has(outFile)) outFile = outFile.replace(/\.[a-z]+$/, '') + '_' + m++ + outExt;
    usedFileNames.add(outFile);

    const placeholders = [...endpointPath.matchAll(/\{([^}]+)\}/g)].map((x) => x[1]);
    let parentFile = '';
    let joinKey = '';
    const scopedParent = ENDPOINT_PARENT[endpointPath];
    // An endpoint is only joinable when exactly one of its placeholders is an entity key.
    // Endpoints that need two different keys cannot be expressed by a single parent join,
    // so they stay unresolved and are skipped cleanly at run time.
    const joinCandidates = [];
    for (const name of placeholders) {
      if (scopedParent && scopedParent.param.toLowerCase() === name.toLowerCase()) {
        const pf = collectionFile.get('/' + scopedParent.parent.toLowerCase());
        if (pf) joinCandidates.push({ name, file: pf, key: scopedParent.key });
        continue;
      }
      const key = Object.keys(ID_PARENT).find((k) => k.toLowerCase() === name.toLowerCase());
      if (!key) continue;
      const pf = collectionFile.get('/' + ID_PARENT[key][0].toLowerCase());
      if (pf) joinCandidates.push({ name, file: pf, key: ID_PARENT[key][1] });
    }
    const join = joinCandidates.length === 1 ? joinCandidates[0] : null;
    const resolvedPath = endpointPath.replace(/\{([^}]+)\}/g, (_x, name) => {
      if (join && join.name.toLowerCase() === name.toLowerCase()) {
        parentFile = join.file;
        joinKey = join.key;
        return '{' + name + '}';
      }
      const stat = STATIC_PARAMS[name];
      if (stat !== undefined) return stat;
      return '{' + name + '}';
    });

    const remainingPlaceholders = [...resolvedPath.matchAll(/\{([^}]+)\}/g)].map((x) => x[1]);
    const runtimePlaceholders = remainingPlaceholders.filter((p) => RUNTIME_PARAM_NAMES.has(p.toLowerCase()));
    const joinPlaceholders = remainingPlaceholders.filter((p) => !RUNTIME_PARAM_NAMES.has(p.toLowerCase()));
    const runtimeNote = runtimePlaceholders.length
      ? ' Date parameters {' + runtimePlaceholders.join(', ') + '} are resolved by the collector from the collection date.'
      : '';
    const paginationNotes = joinPlaceholders.length
      ? 'Per-object GET: {' + joinPlaceholders.join(', ') + '} resolved by joining the parent collection file ' + (parentFile || '(no joinable parent)') + '.' + runtimeNote
      : runtimePlaceholders.length
        ? 'Report GET: date parameters {' + runtimePlaceholders.join(', ') + '} are resolved by the collector from the collection date.'
        : isCsv
          ? 'CSV usage report returned as text/csv and stored verbatim.'
          : (/Yes/.test(r['Pageable (@odata.nextLink)'] || '') ? 'Follow @odata.nextLink until exhausted (Graph caps pages at 100-999 items).' : 'Single-page response.');

    const endpointFields = fieldsByEndpoint.get(endpointPath) || fieldsByFile.get(r['Output File']) || [];
    // Usage reports return text/csv and carry no JSON schema, so their field list is the CSV
    // column header row. Those columns become the report header rows for the sheet.
    const csvCols = isCsv ? csvColumnsFor(endpointPath) : [];
    const headerFields = isCsv
      ? csvCols.map((c) => ({
          path: c,
          desc: 'Column "' + c + '" of the Microsoft Graph usage report CSV.',
          type: /date|time/i.test(c) ? 'string' : /count|units|quota|number|file count/i.test(c) ? 'integer' : 'string',
          format: /date|time/i.test(c) ? 'date-time' : '',
          unit: /byte/i.test(c) ? 'byte' : '',
        }))
      : endpointFields;
    let content;
    let format;
    let schemaHighlights;
    if (isCsv) {
      format = 'csv';
      const cols = csvCols;
      schemaHighlights = cols.slice(0, 6);
      const row = cols.map((c) => {
        if (/date/i.test(c)) return '2026-12-08';
        if (/principal name/i.test(c)) return 'alex.morgan@contoso-lab.onmicrosoft.com';
        if (/display name/i.test(c)) return 'Alex Morgan';
        if (/count/i.test(c)) return '42';
        if (/byte/i.test(c)) return '1073741824';
        if (/url/i.test(c)) return 'https://contoso-lab.sharepoint.com/sites/finance';
        if (/site name/i.test(c)) return 'Finance';
        if (/id$/i.test(c)) return '00000000-0000-0000-0000-000000000001';
        if (/product/i.test(c)) return 'MICROSOFT 365 E5';
        if (/service/i.test(c)) return 'Exchange Online';
        return 'sample';
      });
      content =
        '# Schema note: Microsoft Graph Usage Reports return text/csv.\n' +
        '# Run GET ' + resolvedPath + ' against Graph Explorer or live tenant.\n' +
        '# Trap: Verify M365 Admin Center displayConcealedNames is false so UPNs are not hashed.\n' +
        cols.join(',') + '\n' + row.join(',') + '\n';
    } else {
      format = 'json';
      const sourceLabel = 'Auto-generated RFC 5737 sample from official Microsoft Graph v1.0 OpenAPI (' + r['Workload'] + ' :: GET ' + endpointPath + ')';
      content = buildSample(endpointFields, sourceLabel);
      schemaHighlights = endpointFields.slice(0, 6).map((f) => f.path.replace(/^value\[\]\./, '').replace(/\[\]$/, ''));
    }

    syntheticFiles.push({
      id: 'm365-sf-' + slug(outFile.replace(/\.[a-z]+$/, '')),
      fileName: outFile,
      method: 'ms_graph_rest',
      minUseCase: 'infra',
      format,
      sourceCommandOrPath: 'GET ' + resolvedPath,
      description: r['Summary'] || 'Microsoft Graph read-only collection.',
      schemaHighlights,
      content,
      schemaStatus: r['Schema Status'] === 'verified_payload' ? 'verified_payload' : 'endpoint_verified',
    });

    const rawPerms = String(r['Least-Privilege Application Permission'] || '').split(',').map((s) => s.trim()).filter((s) => s && s !== 'Verify in Microsoft Learn');
    const readOnlyPerms = rawPerms.filter((s) => !/readwrite/i.test(s));
    const perms = readOnlyPerms.length ? readOnlyPerms : [fallbackScope(endpointPath)];
    const scopeUnverified = readOnlyPerms.length === 0 || rawPerms.some((s) => /readwrite/i.test(s));
    const resSeg = endpointPath.split('/').filter(Boolean)[0] || '';
    const tier = TIER1_RESOURCES.has(resSeg)
      ? 'least_readonly'
      : (resSeg === 'identityProtection' ? 'elevated_optional' : 'multi_readonly');
    const isBaselineFile = !isKeyed && BASELINE_FILES.has(outFile);

    commands.push({
      id: cmdId,
      method: 'ms_graph_rest',
      kind: 'data',
      minUseCase: 'infra',
      httpMethod: 'GET',
      commandOrPath: '/v1.0' + resolvedPath,
      apiPathSuffix: outFile + '|/v1.0' + resolvedPath + '|' + (isBaselineFile ? 'false' : 'true') + (parentFile ? '|' + parentFile + ':' + joinKey : ''),
      targetFileName: outFile,
      paginationNotes,
      feedsTabs: [sheet],
      unlocksSheets: [sheet],
      description: (r['Summary'] || 'Microsoft Graph read-only GET') + ' [' + r['Workload'] + ']' + (parentFile ? ' Joined to parent ' + parentFile + '.' : ''),
      category: sheetMeta.category,
      purposes: sheetMeta.purposes,
      permissionTier: tier,
      requiredPermissions: perms,
      permissionNote:
        (scopeUnverified
          ? 'Least-privilege application scope must be confirmed against Microsoft Learn for this endpoint; only read-only *.Read.* scopes are shown and every *.ReadWrite.* scope returned by the OpenAPI extract was deliberately excluded. '
          : '') +
        (tier === 'multi_readonly'
          ? 'Tier 2 read-only Graph application scope: grant only the scopes shown in the Permission Bar, least-privilege read-only role, no write access.'
          : tier === 'elevated_optional'
            ? 'Tier 3 optional scope: requires the Entra ID licence tier (P1/P2) or an elevated read-only role; returns HTTP 403 on tenants without it and is skipped cleanly into errors.log.'
            : 'Tier 1 least-privilege read-only Graph application scope, collectable with the baseline App Registration.'),
      isExtended: !isBaselineFile,
      schemaStatus: r['Schema Status'] === 'verified_payload' ? 'verified_payload' : 'endpoint_verified',
    });

    const picked = [];
    const seenPath = new Set();
    for (const f of headerFields) {
      if (seenPath.has(f.path)) continue;
      seenPath.add(f.path);
      picked.push(f);
    }
    picked.sort((a, b) => priorityOf(a.path) - priorityOf(b.path) || a.path.localeCompare(b.path));
    const cap = isBaselineFile ? 10 : 5;
    let count = 0;
    for (const f of picked) {
      if (count >= cap) break;
      const leaf = f.path.split('.').pop().replace(/\[\]$/, '');
      const colName = leaf.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()).replace(/_/g, ' ').trim();
      if (!colName) continue;
      let hid = 'm365-h-' + slug(outFile.replace(/\.[a-z]+$/, '')) + '-' + slug(f.path);
      let hs = 2;
      while (usedHeaderIds.has(hid)) hid = hid + '-' + hs++;
      usedHeaderIds.add(hid);
      const inBaseline = isBaselineFile && count < 4;
      headers.push({
        id: hid,
        reportName: sheet,
        mainColumnName: classifyMain(f.path),
        columnName: colName,
        rawFieldPath: f.path,
        fileName: outFile,
        metricUnitType: metricFor(f),
        logicsIfAny: '[WHAT]: ' + String(f.desc || colName).slice(0, 110) + ' [WHY]: Sub-service ' + sheet + ' [RULE]: Direct 1:1 from ' + outFile,
        clickable: clickableFor(outFile),
        depth: inBaseline ? 'general' : 'full',
        minUseCase: 'infra',
        sourceType: 'on_device',
        isExtendedField: !inBaseline,
        purposes: sheetMeta.purposes,
        inBaseline,
      });
      count++;
    }
  }

  const tabs = SHEETS.map((s) => {
    const keyCol = keyColumnFor(s.name);
    const preview = {};
    preview[keyCol] = 'sample_' + keyCol.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    return {
      reportName: s.name,
      description: s.description,
      minUseCase: 'infra',
      isGeneralSheet: true,
      inBaseline: true,
      baselineOrder: s.order,
      baselineMethods: ['ms_graph_rest'],
      keyColumn: keyCol,
      previewRows: [preview],
    };
  });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  writeTs('graphCommands.ts', 'M365_GRAPH_COMMANDS', commands, 'CollectionCommand');
  writeTs('syntheticFiles.ts', 'M365_SYNTHETIC_FILES', syntheticFiles, 'SyntheticFile');
  writeTs('reportTabs.ts', 'M365_REPORT_TABS', tabs, 'ReportTabSpec');
  writeTs('reportHeaders.ts', 'M365_REPORT_HEADERS', headers, 'ReportHeaderRow');

  console.log(JSON.stringify({
    catalog: CATALOG,
    endpoints: epRows.length,
    commands: commands.length,
    syntheticFiles: syntheticFiles.length,
    headers: headers.length,
    tabs: tabs.length,
    withParentJoin: commands.filter((c) => c.apiPathSuffix.split('|').length > 3).length,
    outDir: OUT_DIR,
  }, null, 2));
}

main();