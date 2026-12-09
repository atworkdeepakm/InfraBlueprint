import type {
  CollectionCommand,
  DeviceBlueprint,
  ReportHeaderRow,
  ReportTabSpec,
  SyntheticFile,
} from '../../types/blueprint';

const json = (obj: unknown): string => JSON.stringify(obj, null, 2);

const ENTRA_GRAPH_COMMANDS: CollectionCommand[] = [
  { id: 'entra-auth', method: 'ms_graph_rest', kind: 'auth', minUseCase: 'infra', httpMethod: 'POST', commandOrPath: '/{tenantId}/oauth2/v2.0/token', targetFileName: 'Authorization: Bearer <token>', paginationNotes: 'OAuth 2.0 Client Credentials on login.microsoftonline.com (or *.us for GCC High).', feedsTabs: ['Tenant Summary'], description: 'Acquires read-only Microsoft Graph Bearer JWT for Entra ID.' },
  { id: 'ent_org', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/organization', apiPathSuffix: 'json|organization.json|/v1.0/organization|false', targetFileName: 'organization.json', feedsTabs: ['Tenant Summary'], unlocksSheets: ['Tenant Summary'], description: 'Tenant GUID, displayName, verifiedDomains snapshot & Entra Connect AD sync state.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['Organization.Read.All'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'ent_dom', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/domains', apiPathSuffix: 'json|domains.json|/v1.0/domains|false', targetFileName: 'domains.json', feedsTabs: ['Tenant Summary'], unlocksSheets: ['Tenant Summary'], description: 'Verified DNS domains & Managed vs Federated authentication type.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['Domain.Read.All'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'ent_skus', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/subscribedSkus', apiPathSuffix: 'json|subscribed_skus.json|/v1.0/subscribedSkus|false', targetFileName: 'subscribed_skus.json', feedsTabs: ['Licenses & FinOps'], unlocksSheets: ['Licenses & FinOps'], description: 'Purchased vs consumed SKU pools (Entra ID P1/P2 & M365 license units).', category: 'capacity_storage', purposes: ['least_core', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['Organization.Read.All'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'ent_usr', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/users?$top=999&$select=id,displayName,userPrincipalName,mail,accountEnabled,userType,department,createdDateTime,onPremisesSyncEnabled,assignedLicenses', apiPathSuffix: 'json|users.json|/v1.0/users?$top=999&$select=id,displayName,userPrincipalName,mail,accountEnabled,userType,department,createdDateTime,onPremisesSyncEnabled,assignedLicenses|false', targetFileName: 'users.json', paginationNotes: 'Follow @odata.nextLink until absent.', feedsTabs: ['Users & Stale Accounts'], unlocksSheets: ['Users & Stale Accounts'], description: 'Entra ID user directory, enabled state, B2B Member/Guest type & license assignments.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'capacity_finops', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['User.Read.All'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'ent_grp', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/groups?$top=999&$select=id,displayName,mail,groupTypes,securityEnabled,mailEnabled,membershipRule,onPremisesSyncEnabled,createdDateTime', apiPathSuffix: 'json|groups.json|/v1.0/groups?$top=999&$select=id,displayName,mail,groupTypes,securityEnabled,mailEnabled,membershipRule,onPremisesSyncEnabled,createdDateTime|false', targetFileName: 'groups.json', feedsTabs: ['Groups & Directory Roles'], unlocksSheets: ['Groups & Directory Roles'], description: 'Security, M365 Unified, Dynamic & Hybrid AD-synced Entra groups.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['Group.Read.All'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'ent_roles', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/directoryRoles?$expand=members($select=id,displayName,userPrincipalName)', apiPathSuffix: 'json|directory_roles.json|/v1.0/directoryRoles?$expand=members($select=id,displayName,userPrincipalName)|false', targetFileName: 'directory_roles.json', feedsTabs: ['Groups & Directory Roles'], unlocksSheets: ['Groups & Directory Roles'], description: 'Privileged Entra roles (Global Administrator member sprawl audit).', category: 'security_audit', purposes: ['least_core', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['Directory.Read.All'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'ent_apps', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/applications?$top=999&$select=id,appId,displayName,createdDateTime,signInAudience,passwordCredentials,keyCredentials', apiPathSuffix: 'json|applications.json|/v1.0/applications?$top=999&$select=id,appId,displayName,createdDateTime,signInAudience,passwordCredentials,keyCredentials|true', targetFileName: 'applications.json', feedsTabs: ['Enterprise Apps & Credentials'], unlocksSheets: ['Enterprise Apps & Credentials'], description: 'App Registrations tracking expiring client secrets & X.509 certificates.', category: 'security_audit', purposes: ['least_core', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['Application.Read.All'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'ent_sps', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/servicePrincipals?$top=999&$select=id,appId,displayName,servicePrincipalType,accountEnabled,appOwnerOrganizationId', apiPathSuffix: 'json|service_principals.json|/v1.0/servicePrincipals?$top=999&$select=id,appId,displayName,servicePrincipalType,accountEnabled,appOwnerOrganizationId|true', targetFileName: 'service_principals.json', feedsTabs: ['Enterprise Apps & Credentials'], unlocksSheets: ['Enterprise Apps & Credentials'], description: 'Enterprise Applications (SAML/OIDC SSO & SaaS integrations).', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['Application.Read.All'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'ent_ca', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/identity/conditionalAccess/policies', apiPathSuffix: 'json|conditional_access_policies.json|/v1.0/identity/conditionalAccess/policies|true', targetFileName: 'conditional_access_policies.json', feedsTabs: ['Security & Conditional Access'], unlocksSheets: ['Security & Conditional Access'], description: 'Zero-Trust Conditional Access enforcement states (requires Entra ID P1/P2 + Policy.Read.All).', category: 'security_audit', purposes: ['security_audit', 'all_readonly'], permissionTier: 'multi_readonly', requiredPermissions: ['Policy.Read.All'], permissionNote: 'Requires Policy.Read.All plus Entra ID P1/P2 tenant licensing.', isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'ent_mfa', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/reports/authenticationMethods/userRegistrationDetails', apiPathSuffix: 'json|mfa_registration.json|/v1.0/reports/authenticationMethods/userRegistrationDetails|true', targetFileName: 'mfa_registration.json', feedsTabs: ['Security & Conditional Access'], unlocksSheets: ['Security & Conditional Access'], description: 'Per-user MFA, SSPR, and passwordless registration status.', category: 'security_audit', purposes: ['security_audit', 'all_readonly'], permissionTier: 'multi_readonly', requiredPermissions: ['UserAuthenticationMethod.Read.All', 'AuditLog.Read.All'], permissionNote: 'Requires UserAuthenticationMethod.Read.All + AuditLog.Read.All.', isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'ent_signin', method: 'ms_graph_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: '/v1.0/users?$top=999&$select=id,userPrincipalName,signInActivity', apiPathSuffix: 'json|users_signin_activity.json|/v1.0/users?$top=999&$select=id,userPrincipalName,signInActivity|true', targetFileName: 'users_signin_activity.json', feedsTabs: ['Users & Stale Accounts'], unlocksSheets: ['Users & Stale Accounts'], description: 'Last interactive & non-interactive sign-in timestamps (P1/P2 + AuditLog.Read.All; 403 retry fallback on Free).', category: 'operations_jobs', purposes: ['capacity_finops', 'security_audit', 'all_readonly'], permissionTier: 'multi_readonly', requiredPermissions: ['AuditLog.Read.All', 'User.Read.All'], permissionNote: 'Requires AuditLog.Read.All AND Entra ID P1/P2 (403 on Free tenants).', isExtended: true, schemaStatus: 'verified_payload' },
];

const ENTRA_PS_COMMANDS: CollectionCommand[] = ENTRA_GRAPH_COMMANDS.filter((c) => c.kind === 'data').map((cmd, idx) => ({
  ...cmd,
  id: `ent_ps_${idx + 1}`,
  method: 'mg_graph_ps',
  httpMethod: undefined,
  commandOrPath:
    cmd.id === 'ent_org'
      ? 'Get-MgOrganization -All'
      : cmd.id === 'ent_dom'
        ? 'Get-MgDomain -All'
        : cmd.id === 'ent_skus'
          ? 'Get-MgSubscribedSku -All'
          : cmd.id === 'ent_usr'
            ? 'Get-MgUser -All -Property Id,DisplayName,UserPrincipalName,AccountEnabled,UserType,AssignedLicenses'
            : cmd.id === 'ent_grp'
              ? 'Get-MgGroup -All'
              : cmd.id === 'ent_roles'
                ? 'Get-MgDirectoryRole -ExpandProperty Members'
                : cmd.id === 'ent_apps'
                  ? 'Get-MgApplication -All'
                  : cmd.id === 'ent_sps'
                    ? 'Get-MgServicePrincipal -All'
                    : cmd.id === 'ent_ca'
                      ? 'Get-MgIdentityConditionalAccessPolicy -All'
                      : cmd.id === 'ent_mfa'
                        ? 'Get-MgReportAuthenticationMethodUserRegistrationDetail -All'
                        : 'Get-MgUser -All -Property Id,UserPrincipalName,SignInActivity',
  apiPathSuffix: `${cmd.targetFileName}|${cmd.id === 'ent_org' ? 'Get-MgOrganization -All' : `Get-MgResource (${cmd.targetFileName})`}`,
}));

const ENTRA_WEBUI_COMMANDS: CollectionCommand[] = [
  { id: 'ent_webui_csv', method: 'web_ui', kind: 'data', minUseCase: 'infra', commandOrPath: 'Entra Admin Center (entra.microsoft.com) -> Users, Groups, Enterprise Apps & Conditional Access Exports', targetFileName: 'entra_portal_export.csv', feedsTabs: ['Tenant Summary', 'Users & Stale Accounts', 'Groups & Directory Roles'], unlocksSheets: ['Tenant Summary', 'Users & Stale Accounts', 'Groups & Directory Roles'], description: 'Manual Global Reader CSV exports from Microsoft Entra Admin Center.', category: 'core_identity', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['Global Reader'] },
];

const ENTRA_SYNTHETIC_FILES: SyntheticFile[] = [
  { id: 'ent-sf-org', fileName: 'organization.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/organization', description: 'Entra tenant ID, displayName & hybrid sync status.', schemaHighlights: ['value[].id', 'value[].displayName', 'value[].onPremisesSyncEnabled'], content: json({ value: [{ id: '11111111-2222-3333-4444-555555555555', displayName: 'Contoso Standalone Entra', onPremisesSyncEnabled: true, onPremisesLastSyncDateTime: '2026-12-08T18:00:00Z' }] }) },
  { id: 'ent-sf-dom', fileName: 'domains.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/domains', description: 'Verified domains & authentication type.', schemaHighlights: ['value[].id', 'value[].authenticationType'], content: json({ value: [{ id: 'contoso.onmicrosoft.com', isDefault: true, isVerified: true, authenticationType: 'Managed' }, { id: 'contoso.com', isDefault: false, isVerified: true, authenticationType: 'Federated' }] }) },
  { id: 'ent-sf-skus', fileName: 'subscribed_skus.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/subscribedSkus', description: 'Purchased vs consumed SKUs.', schemaHighlights: ['value[].skuPartNumber', 'value[].prepaidUnits.enabled', 'value[].consumedUnits'], content: json({ '@odata.context': 'https://graph.microsoft.com/v1.0/$metadata#subscribedSkus', value: [{ id: 'sub-01', skuId: '06ebc4ee-1bb5-47dd-8120-11324bc54e06', skuPartNumber: 'AAD_PREMIUM_P2', capabilityStatus: 'Enabled', consumedUnits: 215, prepaidUnits: { enabled: 250, suspended: 0, warning: 0 } }] }) },
  { id: 'ent-sf-usr', fileName: 'users.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/users', description: 'Entra user directory & assigned licenses.', schemaHighlights: ['value[].userPrincipalName', 'value[].accountEnabled', 'value[].userType'], content: json({ '@odata.context': 'https://graph.microsoft.com/v1.0/$metadata#users', value: [{ id: 'u0000001-0000-4000-8000-000000000001', displayName: 'Alex Morgan', userPrincipalName: 'alex.morgan@contoso.com', accountEnabled: true, userType: 'Member', department: 'Engineering', onPremisesSyncEnabled: true, assignedLicenses: [{ skuId: '06ebc4ee-1bb5-47dd-8120-11324bc54e06', disabledPlans: [] }] }] }) },
  { id: 'ent-sf-grp', fileName: 'groups.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/groups', description: 'Security, Unified & Dynamic Entra groups.', schemaHighlights: ['value[].displayName', 'value[].securityEnabled'], content: json({ value: [{ id: 'grp-001', displayName: 'SG-ZeroTrust-Admins', securityEnabled: true, mailEnabled: false }] }) },
  { id: 'ent-sf-roles', fileName: 'directory_roles.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/directoryRoles?$expand=members', description: 'Privileged Entra roles & Global Admins.', schemaHighlights: ['value[].displayName'], content: json({ value: [{ id: 'role-ga', displayName: 'Global Administrator', members: [{ id: 'u001', userPrincipalName: 'bgadmin@contoso.com' }] }] }) },
  { id: 'ent-sf-apps', fileName: 'applications.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/applications', description: 'App Registrations & expiring client secrets.', schemaHighlights: ['value[].displayName', 'value[].passwordCredentials[].endDateTime'], content: json({ value: [{ id: 'app-01', appId: '00000000-0000-0000-0000-000000000101', displayName: 'InfraCollector-RO', signInAudience: 'AzureADMyOrg', passwordCredentials: [{ displayName: 'secret-2026', endDateTime: '2027-03-01T00:00:00Z' }] }] }) },
  { id: 'ent-sf-sps', fileName: 'service_principals.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/servicePrincipals', description: 'Enterprise SSO Service Principals.', schemaHighlights: ['value[].displayName', 'value[].servicePrincipalType'], content: json({ value: [{ id: 'sp-01', appId: '00000000-0000-0000-0000-000000000101', displayName: 'InfraCollector-RO', servicePrincipalType: 'Application', accountEnabled: true }] }) },
  { id: 'ent-sf-ca', fileName: 'conditional_access_policies.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/identity/conditionalAccess/policies', description: 'Conditional Access Zero-Trust enforcement.', schemaHighlights: ['value[].displayName', 'value[].state'], content: json({ value: [{ id: 'ca-01', displayName: 'Require MFA for Admins', state: 'enabled' }] }) },
  { id: 'ent-sf-mfa', fileName: 'mfa_registration.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/reports/authenticationMethods/userRegistrationDetails', description: 'Per-user MFA & Passwordless registration.', schemaHighlights: ['value[].userPrincipalName', 'value[].isMfaRegistered'], content: json({ value: [{ id: 'u0000001-0000-4000-8000-000000000001', userPrincipalName: 'alex.morgan@contoso.com', isMfaRegistered: true, isMfaCapable: true, methodsRegistered: ['microsoftAuthenticatorPush'] }] }) },
  { id: 'ent-sf-sin', fileName: 'users_signin_activity.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v1.0/users?$select=id,userPrincipalName,signInActivity', description: 'Last interactive & non-interactive sign-in timestamps (Entra P1/P2).', schemaHighlights: ['value[].signInActivity.lastSignInDateTime'], content: json({ value: [{ id: 'u0000001-0000-4000-8000-000000000001', userPrincipalName: 'alex.morgan@contoso.com', signInActivity: { lastSignInDateTime: '2026-12-05T09:14:22Z', lastNonInteractiveSignInDateTime: '2026-12-05T11:45:00Z' } }] }) },
  { id: 'ent-sf-429', fileName: 'error_429_throttled.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'Graph HTTP 429 Throttling', description: 'Rate limit response requiring Retry-After backoff.', schemaHighlights: ['error.code'], content: json({ error: { code: 'TooManyRequests', message: 'Too many requests. Please retry after the duration specified in the Retry-After header.' } }) },
  { id: 'ent-sf-403', fileName: 'error_403_missing_consent.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'Graph HTTP 403 Missing Consent or P1/P2', description: 'HTTP 403 Authorization_RequestDenied on signInActivity without P1/P2.', schemaHighlights: ['error.code'], content: json({ error: { code: 'Authorization_RequestDenied', message: 'Insufficient privileges to complete the operation (or tenant lacks Entra ID P1/P2 for signInActivity).' } }) },
  { id: 'ent-sf-date', fileName: 'collection-date.json', method: 'ms_graph_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'Collector UTC Timestamp', description: 'UTC timestamp written inside archive.', schemaHighlights: ['collection_date_utc'], content: json({ collection_date_utc: '2026-12-09T00:00:00Z' }) },
  ...ENTRA_PS_COMMANDS.map((cmd, idx) => ({
    id: `ent-sf-ps-${idx}`,
    fileName: cmd.targetFileName,
    method: 'mg_graph_ps' as const,
    minUseCase: cmd.minUseCase,
    format: 'json' as const,
    sourceCommandOrPath: cmd.commandOrPath,
    description: cmd.description,
    schemaHighlights: ['Microsoft.Graph PS'],
    content: json({ value: [{ Source: cmd.commandOrPath, DisplayName: 'Contoso Standalone Entra', UserPrincipalName: 'alex.morgan@contoso.com', AccountEnabled: true }] }),
  })),
  { id: 'ent-sf-webui', fileName: 'entra_portal_export.csv', method: 'web_ui', minUseCase: 'infra', format: 'csv', sourceCommandOrPath: 'Entra Admin Center CSV Export', description: 'Manual Entra Portal CSV export.', schemaHighlights: ['userPrincipalName', 'accountEnabled'], content: 'userPrincipalName,displayName,accountEnabled,userType\nalex.morgan@contoso.com,Alex Morgan,True,Member\n' },
];

const ENTRA_REPORT_TABS: ReportTabSpec[] = [
  { reportName: 'Tenant Summary', description: 'Entra tenant ID, displayName, verified domains & AD Connect hybrid sync posture.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 1, keyColumn: 'Tenant ID', previewRows: [{ 'Tenant ID': '11111111-2222-3333-4444-555555555555', 'Tenant Name': 'Contoso Standalone Entra', 'On-Premises Sync Enabled': true }] },
  { reportName: 'Licenses & FinOps', description: 'Entra P1/P2 SKU pools, purchased vs consumed units & shelfware.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 2, keyColumn: 'SKU Part Number', previewRows: [{ 'SKU Part Number': 'AAD_PREMIUM_P2', 'Purchased Units': 250, 'Consumed Units': 215 }] },
  { reportName: 'Users & Stale Accounts', description: 'User identities, disabled accounts holding licenses & signInActivity timestamps.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 3, keyColumn: 'User Principal Name', previewRows: [{ 'User Principal Name': 'alex.morgan@contoso.com', 'Account Enabled': true, 'User Type': 'Member' }] },
  { reportName: 'Groups & Directory Roles', description: 'Security/Dynamic groups & privileged Entra directory roles.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 4, keyColumn: 'Directory Role Name', previewRows: [{ 'Directory Role Name': 'Global Administrator', 'Group Display Name': 'SG-ZeroTrust-Admins' }] },
  { reportName: 'Security & Conditional Access', description: 'MFA registration adoption % & Conditional Access Zero-Trust enforcement.', minUseCase: 'infra', isGeneralSheet: false, inBaseline: false, keyColumn: 'CA Policy State', previewRows: [{ 'CA Policy State': 'enabled', 'MFA Registered': true }] },
  { reportName: 'Enterprise Apps & Credentials', description: 'App Registrations, expiring client secrets & Enterprise SSO Service Principals.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 5, keyColumn: 'App Display Name', previewRows: [{ 'App Display Name': 'InfraCollector-RO', 'Secret Expiry Date (UTC)': '2027-03-01T00:00:00Z' }] },
  { reportName: 'SKU Map & Lifecycle', description: 'External Master DB SKU GUID -> friendly commercial name & Entra Connect EOL.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 6, keyColumn: 'Friendly License Name', previewRows: [{ 'Friendly License Name': 'External Master DB (join subscribed_skus.skuId)' }] },
];

const ENTRA_REPORT_HEADERS: ReportHeaderRow[] = [
  { id: 'ent-h-ten-name', reportName: 'Tenant Summary', mainColumnName: 'Identity', columnName: 'Tenant Name', rawFieldPath: 'value[].displayName', fileName: 'organization.json', cliFieldPath: 'value[].DisplayName', cliFileName: 'organization.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Entra tenant display name', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-ten-id', reportName: 'Tenant Summary', mainColumnName: 'Identity', columnName: 'Tenant ID', rawFieldPath: 'value[].id', fileName: 'organization.json', cliFieldPath: 'value[].Id', cliFileName: 'organization.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Primary join GUID across all sheets', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-hyb', reportName: 'Tenant Summary', mainColumnName: 'Hybrid Identity', columnName: 'On-Premises Sync Enabled', rawFieldPath: 'value[].onPremisesSyncEnabled', fileName: 'organization.json', cliFieldPath: 'value[].OnPremisesSyncEnabled', cliFileName: 'organization.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'Identifies Hybrid AD vs Cloud-Only Entra ID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-dom', reportName: 'Tenant Summary', mainColumnName: 'Domains', columnName: 'Verified Domain', rawFieldPath: 'value[].id', fileName: 'domains.json', cliFieldPath: 'value[].Id', cliFileName: 'domains.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Registered custom & .onmicrosoft.com domains', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-sku-part', reportName: 'Licenses & FinOps', mainColumnName: 'SKU Identity', columnName: 'SKU Part Number', rawFieldPath: 'value[].skuPartNumber', fileName: 'subscribed_skus.json', cliFieldPath: 'value[].SkuPartNumber', cliFileName: 'subscribed_skus.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Internal SKU code (AAD_PREMIUM_P2)', baselineLogic: '', clickable: 'SKU Map & Lifecycle', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-sku-pur', reportName: 'Licenses & FinOps', mainColumnName: 'Entitlement', columnName: 'Purchased Units', rawFieldPath: 'value[].prepaidUnits.enabled', fileName: 'subscribed_skus.json', cliFieldPath: 'value[].PrepaidUnits.Enabled', cliFileName: 'subscribed_skus.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Count', logicsIfAny: 'Active prepaid license seats', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-sku-con', reportName: 'Licenses & FinOps', mainColumnName: 'Entitlement', columnName: 'Consumed Units', rawFieldPath: 'value[].consumedUnits', fileName: 'subscribed_skus.json', cliFieldPath: 'value[].ConsumedUnits', cliFileName: 'subscribed_skus.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Count', logicsIfAny: 'prepaidUnits.enabled - consumedUnits = Shelfware', baselineLogic: '', clickable: 'Users & Stale Accounts', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-usr-upn', reportName: 'Users & Stale Accounts', mainColumnName: 'Identity', columnName: 'User Principal Name', rawFieldPath: 'value[].userPrincipalName', fileName: 'users.json', cliFieldPath: 'value[].UserPrincipalName', cliFileName: 'users.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Primary user UPN join key', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-usr-ena', reportName: 'Users & Stale Accounts', mainColumnName: 'Hygiene', columnName: 'Account Enabled', rawFieldPath: 'value[].accountEnabled', fileName: 'users.json', cliFieldPath: 'value[].AccountEnabled', cliFileName: 'users.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'Flags disabled accounts holding paid licenses', baselineLogic: '', clickable: 'Licenses & FinOps', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-usr-typ', reportName: 'Users & Stale Accounts', mainColumnName: 'Hygiene', columnName: 'User Type', rawFieldPath: 'value[].userType', fileName: 'users.json', cliFieldPath: 'value[].UserType', cliFileName: 'users.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Enum', logicsIfAny: 'Member vs B2B external Guest', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-usr-sin', reportName: 'Users & Stale Accounts', mainColumnName: 'Activity (Ext)', columnName: 'Last Interactive Sign-In (UTC)', rawFieldPath: 'value[].signInActivity.lastSignInDateTime', fileName: 'users_signin_activity.json', cliFieldPath: 'value[].SignInActivity.LastSignInDateTime', cliFileName: 'users_signin_activity.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Date', logicsIfAny: 'Flags >90d inactive accounts (requires P1/P2 + AuditLog.Read.All)', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', isExtendedField: true, inBaseline: false },
  { id: 'ent-h-role', reportName: 'Groups & Directory Roles', mainColumnName: 'Privileged Access', columnName: 'Directory Role Name', rawFieldPath: 'value[].displayName', fileName: 'directory_roles.json', cliFieldPath: 'value[].DisplayName', cliFileName: 'directory_roles.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Target < 5 Global Administrators', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-grp', reportName: 'Groups & Directory Roles', mainColumnName: 'Groups', columnName: 'Group Display Name', rawFieldPath: 'value[].displayName', fileName: 'groups.json', cliFieldPath: 'value[].DisplayName', cliFileName: 'groups.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Security & Unified group names', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-mfa', reportName: 'Security & Conditional Access', mainColumnName: 'MFA', columnName: 'MFA Registered', rawFieldPath: 'value[].isMfaRegistered', fileName: 'mfa_registration.json', cliFieldPath: 'value[].IsMfaRegistered', cliFileName: 'mfa_registration.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'Measures MFA adoption % across tenant', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', isExtendedField: true, inBaseline: false },
  { id: 'ent-h-ca', reportName: 'Security & Conditional Access', mainColumnName: 'Policy', columnName: 'CA Policy State', rawFieldPath: 'value[].state', fileName: 'conditional_access_policies.json', cliFieldPath: 'value[].State', cliFileName: 'conditional_access_policies.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Enum', logicsIfAny: 'enabled / disabled / enabledForReportingButNotEnforced', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', isExtendedField: true, inBaseline: false },
  { id: 'ent-h-app', reportName: 'Enterprise Apps & Credentials', mainColumnName: 'App Registrations', columnName: 'App Display Name', rawFieldPath: 'value[].displayName', fileName: 'applications.json', cliFieldPath: 'value[].DisplayName', cliFileName: 'applications.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Registered Entra application name', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-sec', reportName: 'Enterprise Apps & Credentials', mainColumnName: 'Credential Hygiene', columnName: 'Secret Expiry Date (UTC)', rawFieldPath: 'value[].passwordCredentials[].endDateTime', fileName: 'applications.json', cliFieldPath: 'value[].PasswordCredentials[].EndDateTime', cliFileName: 'applications.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'Date', logicsIfAny: 'Prevents unexpected SSO outages from expired secrets', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-sp', reportName: 'Enterprise Apps & Credentials', mainColumnName: 'SSO Service Principals', columnName: 'Enterprise App Name', rawFieldPath: 'value[].displayName', fileName: 'service_principals.json', cliFieldPath: 'value[].DisplayName', cliFileName: 'service_principals.json', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Connected SAML/OIDC SSO Enterprise Apps', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'ent-h-eol', reportName: 'SKU Map & Lifecycle', mainColumnName: 'FinOps (External DB)', columnName: 'Friendly License Name', rawFieldPath: 'External DB (joined on subscribed_skus.skuId)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on subscribed_skus.skuId)', cliFileName: 'External Master DB', webUiFileName: 'entra_portal_export.csv', metricUnitType: 'String', logicsIfAny: 'Translates SKU GUID / Part Number to friendly plan name & list pricing', baselineLogic: 'Join on subscribed_skus.skuId', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
];

export const microsoftEntraIdBlueprint: DeviceBlueprint = {
  id: 'microsoft-entra-id',
  domainId: 'cloud_identity',
  brand: 'Microsoft',
  wizardBrandLabel: 'Microsoft Entra ID',
  deviceFamily: 'Microsoft Entra ID Standalone (Graph API v1.0 & SDK)',
  architectureSummary:
    'Identity-focused Entra ID blueprint pairing Microsoft Graph REST API v1.0 (Python OAuth2 Client Credentials) and Microsoft.Graph PowerShell SDK for standalone Cloud-Only or Hybrid AD-synced directories, SSO Enterprise Apps, Directory Roles, Conditional Access & MFA posture.',
  lastVerifiedDate: '2026-12-09',
  verificationBadge: 'Microsoft Graph v1.0 & Microsoft.Graph PS Verified',
  honestLimitations: [
    'Legacy MSOnline and AzureAD PowerShell modules are retired — use Microsoft Graph REST API or Microsoft.Graph PowerShell SDK.',
    'signInActivity and Conditional Access policies fail with HTTP 403 Authorization_RequestDenied on Entra ID Free tenants lacking P1/P2.',
    'Wait for Retry-After headers on HTTP 429 TooManyRequests and follow @odata.nextLink on /users, /groups & /servicePrincipals.',
    'Use Microsoft 365 (Core Tenant) when Exchange Online, SharePoint, OneDrive, and M365 Usage CSVs are also in scope.',
  ],
  clientChecklistHeader: 'Microsoft Entra ID — Read-Only App Registration & Admin Consent Checklist',
  clientSetupStepsMarkdown:
    'Entra ID Read-Only Setup (~3 mins):\n' +
    '1. Entra Admin Center -> App registrations -> New registration (InfraCollector-Entra-RO).\n' +
    '2. Add Microsoft Graph Application permissions (Organization.Read.All, User.Read.All, Group.Read.All, Directory.Read.All, Domain.Read.All, Application.Read.All) + Grant admin consent.\n' +
    '3. Verify: python3 collect_entra_graph.py --tenant-id <TID> --client-id <CID> --test\n',
  prerequisiteSummary: {
    targetLabel: 'Graph Endpoint',
    targetValue: 'https://graph.microsoft.com/v1.0',
    targetSub: 'Supports Commercial, /beta selective delta & US Gov GCC High (.us).',
    roleValue: 'Organization.Read.All, Domain.Read.All, User.Read.All, Group.Read.All, Directory.Read.All, Application.Read.All',
    neverRolesLabel: 'Never *.ReadWrite.All, Global Admin, or MSOnline/AzureAD',
    roleSub: 'Tier 1 covers full identity/apps inventory; Policy/AuditLog/MFA unlock modularly.',
    portSummaryByMethod: {
      ms_graph_rest: { title: 'HTTPS TCP 443 (Graph + Entra OAuth2)', sub: 'Outbound HTTPS 443 only.' },
      mg_graph_ps: { title: 'HTTPS TCP 443 (Microsoft.Graph PS)', sub: 'Connect-MgGraph read-only scopes.' },
      web_ui: { title: 'HTTPS TCP 443 (Entra Admin Center)', sub: 'Manual Global Reader CSV exports.' },
    },
    authSummaryByMethod: {
      ms_graph_rest: { title: 'OAuth 2.0 Client Credentials Bearer JWT', sub: 'Graph Application Permissions.' },
      mg_graph_ps: { title: 'Connect-MgGraph (-ClientId / CBA or Global Reader)', sub: 'Disconnect-MgGraph in finally {}.' },
      web_ui: { title: 'Global Reader Browser Session', sub: 'Manual CSV download.' },
    },
  },
  permissionCatalog: [
    { tier: 'least_readonly', roleOrScope: 'Organization.Read.All, Domain.Read.All, User.Read.All, Group.Read.All, Directory.Read.All, Application.Read.All', summary: 'Core identity inventory: Tenant, Verified Domains, Subscribed SKUs, Users, Groups, Privileged Directory Roles, App Registrations & Enterprise SSO Service Principals.', setupSteps: ['Entra App Registration -> Add Tier 1 Graph Application permissions -> Grant admin consent.'] },
    { tier: 'multi_readonly', roleOrScope: 'Policy.Read.All, AuditLog.Read.All, UserAuthenticationMethod.Read.All', summary: 'Unlocks Conditional Access Policies (P1/P2), User MFA Registration Details, and Sign-In Activity.', setupSteps: ['Add Policy.Read.All + AuditLog.Read.All + UserAuthenticationMethod.Read.All and re-grant admin consent.'] },
  ],
  purposeInsights: [
    { purpose: 'infra_inventory', headline: 'Standalone Entra Directory, Hybrid Sync & SSO App Inventory', clientOutcomes: ['Inventories custom domains, Entra Connect AD sync state, Users, Security/Dynamic Groups, App Secrets & Enterprise SSO Service Principals.'] },
    { purpose: 'security_audit', headline: 'Global Admin Sprawl, Expiring Secrets, CA & MFA Gaps', clientOutcomes: ['Flags Global Administrator counts, expiring App Registration client secrets, missing MFA registrations & Conditional Access states.'] },
    { purpose: 'capacity_finops', headline: 'Disabled User License Reclamation & P1/P2 Usage', clientOutcomes: ['Identifies disabled accounts still holding paid SKUs and >90d stale accounts (P1/P2 signInActivity).'] },
  ],
  companionMethodHints: [
    { whenPurposes: ['infra_inventory'], message: 'Running from a Windows host using Microsoft.Graph PowerShell SDK? Switch to Microsoft.Graph PowerShell SDK.', targetMethodId: 'mg_graph_ps' },
  ],
  hardwareTiers: [
    { id: 'ent-p2', name: 'Entra ID P2 / Enterprise Identity', shortName: 'Entra ID P2', tagline: 'Full Identity Directory, Conditional Access & Sign-In Activity', mediaType: 'Identity Tenant SaaS', targetWorkload: 'Enterprise Standalone IAM', models: ['Entra ID P2', 'Entra Connect / Cloud Sync'], rawCapacityRange: 'Unlimited Objects', effectiveCapacityRange: '11 Graph Endpoints', protocols: ['Graph REST v1.0', 'OAuth2'], typicalLatency: 'Paginated (@odata.nextLink)', controllerArchitecture: 'Microsoft Entra ID Control Plane', supportStatus: 'Active GA' },
    { id: 'ent-p1', name: 'Entra ID P1 (Conditional Access + Hybrid)', shortName: 'Entra ID P1', tagline: 'Hybrid SSO, Conditional Access & Sign-In Activity', mediaType: 'Identity Tenant SaaS', targetWorkload: 'Standard IAM / SSO', models: ['Entra ID P1'], rawCapacityRange: 'Full Directory', effectiveCapacityRange: 'CA + SignInActivity', protocols: ['Graph REST v1.0'], typicalLatency: 'Cloud API', controllerArchitecture: 'Entra ID Control Plane', supportStatus: 'Active GA' },
    { id: 'ent-free', name: 'Entra ID Free (License-Gated CA/Sign-In)', shortName: 'Entra ID Free', tagline: 'Core directory, apps & roles (403 on CA/signInActivity)', mediaType: 'Entry Directory', targetWorkload: 'Basic SSO Directory', models: ['Entra ID Free'], rawCapacityRange: 'Directory Objects', effectiveCapacityRange: 'Tier 1 Read-Only Graph Core', protocols: ['Graph REST v1.0 (Tier 1)'], typicalLatency: 'Cloud API', controllerArchitecture: 'Entra ID Free', supportStatus: 'License-Gated (403 on P1/P2)' },
  ],
  versions: [
    { id: 'ent-v1', label: 'Microsoft Graph v1.0 (Commercial — graph.microsoft.com)', shortLabel: 'Graph v1.0', supportStatus: 'Current GA Standard', restApiVersion: 'Graph v1.0 (:443)', methodSupport: { ms_graph_rest: { status: 'preferred', badge: 'Preferred (Python REST)' }, mg_graph_ps: { status: 'supported', badge: 'Supported (MG PS SDK)' }, web_ui: { status: 'fallback', badge: 'Entra Portal UI' } } },
    { id: 'ent-beta', label: 'Microsoft Graph /beta (Selective Preview Attributes)', shortLabel: 'Graph /beta', supportStatus: 'Preview / Extended', restApiVersion: 'Graph /beta', methodSupport: { ms_graph_rest: { status: 'supported', badge: 'Selective Preview' }, mg_graph_ps: { status: 'supported', badge: 'Select-MgProfile' }, web_ui: { status: 'fallback', badge: 'Portal UI' } } },
    { id: 'ent-gcchigh', label: 'Microsoft Graph US Gov GCC High (.us)', shortLabel: 'US Gov GCC High', supportStatus: 'Active Sovereign', restApiVersion: 'https://graph.microsoft.us/v1.0', methodSupport: { ms_graph_rest: { status: 'preferred', badge: 'Preferred (--cloud gcchigh)' }, mg_graph_ps: { status: 'supported', badge: '-Environment USGov' }, web_ui: { status: 'fallback', badge: 'Gov Portal' } } },
    { id: 'ent-msol-retired', label: 'Legacy MSOnline / AzureAD PowerShell (Retired)', shortLabel: 'MSOnline / AzureAD (EOL)', supportStatus: 'Retired / Deprecated', restApiVersion: 'EOL PowerShell Modules', methodSupport: { ms_graph_rest: { status: 'unsupported', badge: 'Migrate to Graph' }, mg_graph_ps: { status: 'unsupported', badge: 'Use Microsoft.Graph' }, web_ui: { status: 'fallback', badge: 'Entra Portal' } }, deltaAlert: { severity: 'critical', title: 'Red Lifecycle Alert: MSOnline & AzureAD PS Retired', summary: 'Legacy MSOnline and AzureAD PowerShell modules are retired.', bullets: ['Always use Microsoft Graph REST API or Microsoft.Graph PowerShell SDK.'] } },
  ],
  collectionMethods: [
    { id: 'ms_graph_rest', label: 'Microsoft Graph REST API (Python 3 — OAuth2)', shortLabel: 'Graph REST', priorityRank: 1, transport: 'HTTPS TCP 443', outputFormat: 'JSON', automationReadiness: 'High (Stdlib Python, Zero SDK Conflicts)', attributeCoverage: '100% (11 Entra Identity & Security Endpoints)', limitations: 'Requires Policy.Read.All & AuditLog.Read.All + P1/P2 for CA/signInActivity.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Python 3 stdlib ONLY (@odata.nextLink, 429 backoff)', supportedLanguages: ['python'], scriptPreset: 'entra_graph_py' } },
    { id: 'mg_graph_ps', label: 'Microsoft.Graph PowerShell SDK (PowerShell)', shortLabel: 'MG PowerShell SDK', priorityRank: 2, transport: 'HTTPS TCP 443', outputFormat: 'JSON', automationReadiness: 'High (Windows / PowerShell 7)', attributeCoverage: '100% Entra Cmdlets (-All)', limitations: 'Requires Microsoft.Graph.* PS modules installed.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'PowerShell ONLY (Connect-MgGraph / *-Mg* -All)', supportedLanguages: ['powershell'], scriptPreset: 'entra_mggraph_ps' } },
    { id: 'web_ui', label: 'Microsoft Entra Admin Center (Manual Runbook)', shortLabel: 'Entra Portal UI', priorityRank: 3, transport: 'HTTPS TCP 443', outputFormat: 'CSV', automationReadiness: 'Manual Portal Export', attributeCoverage: 'Users, Groups & Apps CSV', limitations: 'Manual portal downloads only.', scriptConfig: { mode: 'manual-runbook', preferredLanguageNote: 'Manual Entra Admin Center CSV runbook.', runbookSteps: ['Export Users, Groups, and Enterprise Apps CSVs from https://entra.microsoft.com under Global Reader.'] } },
  ],
  officialGuides: [
    { title: 'Microsoft Learn — Microsoft Graph REST API v1.0', url: 'https://learn.microsoft.com/en-us/graph/api/overview?view=graph-rest-1.0', docVersionScope: 'Graph v1.0', verificationBadge: 'Official Microsoft Docs', lastVerifiedDate: '2026-12-09', description: 'Entra Identity, Directory, Applications & Conditional Access endpoints.' },
  ],
  networkRequirements: [
    { protocol: 'HTTPS (Entra + Graph)', port: 'TCP 443', direction: 'Collector -> login.microsoftonline.com & graph.microsoft.com', methods: ['ms_graph_rest', 'mg_graph_ps', 'web_ui'], purpose: 'OAuth2 Bearer token & Graph JSON collection', notes: 'Outbound HTTPS 443 only.' },
  ],
  authMethods: [
    { id: 'ent-auth-oauth', method: 'ms_graph_rest', title: 'OAuth 2.0 Client Credentials Bearer Token', roleRequired: 'Read-Only Graph Application Scopes', neverRequestRoles: ['Directory.ReadWrite.All', 'Global Administrator'], endpointOrCommand: 'POST https://login.microsoftonline.com/{tenantId}/oauth2/v2.0/token', sessionHeaderOrMechanism: 'Authorization: Bearer <access_token>', readOnlyGuarantee: 'Only *.Read.All Application permissions granted.', steps: ['Grant Admin Consent on Entra App Registration -> run collect_entra_graph.py --test.'] },
  ],
  methodRequirements: {
    ms_graph_rest: {
      portTitle: 'HTTPS TCP 443 (Graph + Entra OAuth2)',
      portSub: 'Collector -> login.microsoftonline.com & graph.microsoft.com.',
      authTitle: 'OAuth 2.0 Client Credentials Bearer Token',
      authSub: 'Python stdlib collector honoring @odata.nextLink and 429 Retry-After.',
      setupSummary: 'Register read-only Entra App with Tier 1 *.Read.All Application scopes + Grant admin consent.',
      setupOptions: [{ id: 'ent_app_reg', tabLabel: 'Entra Portal App Registration (~3 mins)', kind: 'gui', steps: ['Register app in entra.microsoft.com -> add Graph Application *.Read.All permissions -> click Grant admin consent.'] }],
      verifyTabLabel: '1-Minute Entra Org Probe',
      verifyProbes: [{ label: 'Test OAuth2 token + /v1.0/organization', command: 'python3 collect_entra_graph.py --tenant-id contoso.onmicrosoft.com --client-id <CID> --test' }],
    },
    mg_graph_ps: {
      portTitle: 'HTTPS TCP 443 (Microsoft.Graph PowerShell)',
      portSub: 'Uses Connect-MgGraph session.',
      authTitle: 'Read-Only Graph App / Global Reader',
      authSub: 'Always Disconnect-MgGraph in finally {}.',
      setupSummary: 'Install Microsoft.Graph modules and run collect_entra_ps.ps1 -Test.',
      setupOptions: [{ id: 'ent_ps_setup', tabLabel: 'PowerShell Module Probe', kind: 'cli', steps: ['Connect via Connect-MgGraph and verify Get-MgOrganization.'], codeBlock: 'Get-MgOrganization | Select-Object DisplayName, Id, OnPremisesSyncEnabled' }],
      verifyTabLabel: '1-Minute Get-MgOrganization Probe',
      verifyProbes: [{ label: 'Test Microsoft.Graph PS SDK', command: 'pwsh -File .\\collect_entra_ps.ps1 -TenantId contoso.onmicrosoft.com -Test' }],
    },
    web_ui: {
      portTitle: 'HTTPS TCP 443 (Entra Admin Center)',
      portSub: 'Global Reader browser session.',
      authTitle: 'Global Reader (Read-Only)',
      authSub: 'Manual portal CSV exports only.',
      setupSummary: 'Download Users, Groups, and Enterprise Apps CSVs from entra.microsoft.com.',
      setupOptions: [{ id: 'ent_ui_setup', tabLabel: 'Entra Portal CSV Checklist', kind: 'gui', steps: ['Open https://entra.microsoft.com -> export Users, Groups, and Enterprise Apps CSVs.'] }],
      verifyTabLabel: 'Verify Entra Portal HTTPS',
      verifyProbes: [{ label: 'Verify Entra Portal access', command: 'curl -skI https://entra.microsoft.com/' }],
    },
  },
  authFlowBannerByMethod: {
    ms_graph_rest: 'Auth Flow (:443): OAuth2 Client Credentials POST /oauth2/v2.0/token -> Graph v1.0 Identity JSON',
    mg_graph_ps: 'Auth Flow (:443): Connect-MgGraph -> *-Mg* -All -> Disconnect-MgGraph',
    web_ui: 'Auth Flow (:443): Global Reader Entra Admin Center Manual CSV Export',
  },
  commands: [...ENTRA_GRAPH_COMMANDS, ...ENTRA_PS_COMMANDS, ...ENTRA_WEBUI_COMMANDS],
  syntheticFiles: ENTRA_SYNTHETIC_FILES,
  reportTabs: ENTRA_REPORT_TABS,
  reportHeaders: ENTRA_REPORT_HEADERS,
  traps: [
    { id: 'ent-t1', number: 1, title: 'Truncated Lists Without @odata.nextLink Loop (Type A)', severity: 'critical', detail: '/users, /groups & /servicePrincipals truncate at 100–999 records if @odata.nextLink is ignored.', affectedFiles: ['users.json', 'groups.json'], affectedTabs: ['Users & Stale Accounts', 'Groups & Directory Roles'] },
    { id: 'ent-t2', number: 2, title: 'signInActivity Returns HTTP 403 Without P1/P2 + AuditLog.Read.All (Type B)', severity: 'critical', detail: 'Fallback to core /users without signInActivity on Entra Free tenants.', affectedFiles: ['error_403_missing_consent.json', 'users_signin_activity.json'], affectedTabs: ['Users & Stale Accounts'] },
    { id: 'ent-t3', number: 3, title: 'Disabled Accounts Holding Paid Licenses (Type D)', severity: 'warning', detail: 'Join accountEnabled == false against assignedLicenses[].skuId for immediate license savings.', affectedFiles: ['users.json', 'subscribed_skus.json'], affectedTabs: ['Users & Stale Accounts', 'Licenses & FinOps'] },
    { id: 'ent-t4', number: 4, title: 'Expiring App Registration Secrets Cause SSO Outages (Type D)', severity: 'warning', detail: 'Monitor passwordCredentials[].endDateTime on every Enterprise App Registration.', affectedFiles: ['applications.json'], affectedTabs: ['Enterprise Apps & Credentials'] },
    { id: 'ent-t5', number: 5, title: 'HTTP 429 Throttling Without Retry-After Backoff (Type B)', severity: 'warning', detail: 'Honor Retry-After response header seconds on large directories.', affectedFiles: ['error_429_throttled.json'], affectedTabs: ['Tenant Summary'] },
    { id: 'ent-t6', number: 6, title: 'Legacy MSOnline / AzureAD PowerShell Retired (Type B)', severity: 'info', detail: 'Migrate legacy scripts to Microsoft Graph REST API or Microsoft.Graph PowerShell SDK.', affectedFiles: ['organization.json'], affectedTabs: ['Tenant Summary'] },
  ],
  objectModelNodes: [
    { id: 'org', reportName: 'Tenant Summary', label: 'Entra Tenant (tenantId)', sourceFile: 'organization.json + domains.json', isHub: true, primaryKey: 'id', minUseCase: 'infra', defaultX: 120, defaultY: 160 },
    { id: 'sku', reportName: 'Licenses & FinOps', label: 'Subscribed SKUs', sourceFile: 'subscribed_skus.json', primaryKey: 'skuId', minUseCase: 'infra', defaultX: 400, defaultY: 70 },
    { id: 'usr', reportName: 'Users & Stale Accounts', label: 'Entra Users', sourceFile: 'users.json', isBridge: true, primaryKey: 'userPrincipalName', minUseCase: 'infra', defaultX: 400, defaultY: 200 },
    { id: 'grp', reportName: 'Groups & Directory Roles', label: 'Groups & Privileged Roles', sourceFile: 'groups.json + directory_roles.json', primaryKey: 'id', minUseCase: 'infra', defaultX: 700, defaultY: 200 },
    { id: 'sec', reportName: 'Security & Conditional Access', label: 'CA Policies & MFA', sourceFile: 'conditional_access_policies.json + mfa_registration.json', primaryKey: 'id', minUseCase: 'infra', defaultX: 700, defaultY: 70 },
    { id: 'app', reportName: 'Enterprise Apps & Credentials', label: 'Apps & Service Principals', sourceFile: 'applications.json + service_principals.json', primaryKey: 'appId', minUseCase: 'infra', defaultX: 400, defaultY: 340 },
    { id: 'eol', reportName: 'SKU Map & Lifecycle', label: 'External SKU Map DB', sourceFile: 'External Master DB', isExternal: true, primaryKey: 'skuId', minUseCase: 'infra', defaultX: 700, defaultY: 340 },
  ],
  objectModelEdges: [
    { id: 'ent-e1', source: 'org', target: 'sku', joinKey: 'tenantId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ent-e2', source: 'org', target: 'usr', joinKey: 'tenantId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ent-e3', source: 'usr', target: 'sku', joinKey: 'assignedLicenses[].skuId', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'ent-e4', source: 'grp', target: 'usr', joinKey: 'members[].id', cardinality: 'M:N', minUseCase: 'infra' },
    { id: 'ent-e5', source: 'org', target: 'sec', joinKey: 'tenantId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ent-e6', source: 'org', target: 'app', joinKey: 'tenantId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'ent-e7', source: 'sku', target: 'eol', joinKey: 'skuId', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default microsoftEntraIdBlueprint;
