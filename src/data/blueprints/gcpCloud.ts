import type {
  CollectionCommand,
  DeviceBlueprint,
  ReportHeaderRow,
  ReportTabSpec,
  SyntheticFile,
} from '../../types/blueprint';

const json = (obj: unknown): string => JSON.stringify(obj, null, 2);

const GCP_REST_COMMANDS: CollectionCommand[] = [
  { id: 'gcp_proj', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://cloudresourcemanager.googleapis.com/v3/projects:search', apiPathSuffix: 'global|projects.json|https://cloudresourcemanager.googleapis.com/v3/projects:search|false', targetFileName: 'projects.json', feedsTabs: ['Project Summary'], unlocksSheets: ['Project Summary'], description: 'Accessible GCP Projects, displayName, Organization/Folder parent, and ACTIVE/DELETE_REQUESTED state.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'capacity_finops', 'security_audit', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/cloudasset.viewer', 'roles/viewer'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_cai', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://cloudasset.googleapis.com/v1/{scope}:searchAllResources?pageSize=500', apiPathSuffix: 'scope|asset_inventory_all.json|https://cloudasset.googleapis.com/v1/{SCOPE}:searchAllResources?pageSize=500|false', targetFileName: 'asset_inventory_all.json', feedsTabs: ['Project Summary'], unlocksSheets: ['Project Summary'], description: 'Unified Org/Folder/Project asset catalog (name, assetType, project, location, state, labels).', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/cloudasset.viewer'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_iam_pol', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://cloudasset.googleapis.com/v1/{scope}:searchAllIamPolicies?pageSize=500', apiPathSuffix: 'scope|iam_policies.json|https://cloudasset.googleapis.com/v1/{SCOPE}:searchAllIamPolicies?pageSize=500|true', targetFileName: 'iam_policies.json', feedsTabs: ['IAM & Security'], unlocksSheets: ['IAM & Security'], description: 'Org, Folder & Project IAM role bindings.', category: 'security_audit', purposes: ['least_core', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/cloudasset.viewer'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_vm', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://compute.googleapis.com/compute/v1/projects/{proj}/aggregated/instances', apiPathSuffix: 'project|compute_instances.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/aggregated/instances|false', targetFileName: 'compute_instances.json', paginationNotes: 'Single aggregated/instances call pulls all zones/regions in the project.', feedsTabs: ['Compute Engine VMs'], unlocksSheets: ['Compute Engine VMs'], description: 'Compute Engine VMs across all zones (machineType, status, networkInterfaces, disks).', category: 'workloads_compute', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer (or compute.viewer)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_dsk', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://compute.googleapis.com/compute/v1/projects/{proj}/aggregated/disks', apiPathSuffix: 'project|persistent_disks.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/aggregated/disks|false', targetFileName: 'persistent_disks.json', feedsTabs: ['Persistent Disks & GCS'], unlocksSheets: ['Persistent Disks & GCS'], description: 'Persistent Disks with string sizeGb, type (pd-balanced/pd-ssd), and empty users[] Zombie audit.', category: 'capacity_storage', purposes: ['least_core', 'infra_inventory', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_snap', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: 'https://compute.googleapis.com/compute/v1/projects/{proj}/global/snapshots', apiPathSuffix: 'project|disk_snapshots.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/global/snapshots|true', targetFileName: 'disk_snapshots.json', feedsTabs: ['Persistent Disks & GCS'], unlocksSheets: ['Persistent Disks & GCS'], description: 'Disk snapshots, raw storageBytes string, and age.', category: 'protection_backup', purposes: ['capacity_finops', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'gcp_gcs', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://storage.googleapis.com/storage/v1/b?project={proj}', apiPathSuffix: 'project|gcs_buckets.json|https://storage.googleapis.com/storage/v1/b?project={PROJ}|false', targetFileName: 'gcs_buckets.json', feedsTabs: ['Persistent Disks & GCS'], unlocksSheets: ['Persistent Disks & GCS'], description: 'Cloud Storage (GCS) buckets with publicAccessPrevention & uniformBucketLevelAccess.', category: 'security_audit', purposes: ['least_core', 'infra_inventory', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_gke', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://container.googleapis.com/v1/projects/{proj}/locations/-/clusters', apiPathSuffix: 'project|gke_clusters.json|https://container.googleapis.com/v1/projects/{PROJ}/locations/-/clusters|true', targetFileName: 'gke_clusters.json', feedsTabs: ['GKE & Serverless', 'GKE & SQL EOL'], unlocksSheets: ['GKE & Serverless', 'GKE & SQL EOL'], description: 'GKE clusters, currentMasterVersion, releaseChannel, and node counts.', category: 'workloads_compute', purposes: ['least_core', 'infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer (or container.viewer)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_sql', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://sqladmin.googleapis.com/v1/projects/{proj}/instances', apiPathSuffix: 'project|cloud_sql.json|https://sqladmin.googleapis.com/v1/projects/{PROJ}/instances|true', targetFileName: 'cloud_sql.json', feedsTabs: ['Cloud SQL Databases', 'GKE & SQL EOL'], unlocksSheets: ['Cloud SQL Databases', 'GKE & SQL EOL'], description: 'Cloud SQL PostgreSQL/MySQL/SQL Server instances, databaseVersion, tier, and ipv4Enabled exposure.', category: 'workloads_compute', purposes: ['least_core', 'infra_inventory', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer (or cloudsql.viewer)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_vpc', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: 'https://compute.googleapis.com/compute/v1/projects/{proj}/global/networks', apiPathSuffix: 'project|vpcs.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/global/networks|true', targetFileName: 'vpcs.json', feedsTabs: ['VPC Networking & Firewalls'], unlocksSheets: ['VPC Networking & Firewalls'], description: 'Global VPC networks, routingMode, and peerings.', category: 'network_connectivity', purposes: ['migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'gcp_sub', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: 'https://compute.googleapis.com/compute/v1/projects/{proj}/aggregated/subnetworks', apiPathSuffix: 'project|subnets.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/aggregated/subnetworks|true', targetFileName: 'subnets.json', feedsTabs: ['VPC Networking & Firewalls'], unlocksSheets: ['VPC Networking & Firewalls'], description: 'Regional subnets, ipCidrRange, and Private Google Access.', category: 'network_connectivity', purposes: ['migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'gcp_fw', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://compute.googleapis.com/compute/v1/projects/{proj}/global/firewalls', apiPathSuffix: 'project|firewalls.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/global/firewalls|true', targetFileName: 'firewalls.json', feedsTabs: ['VPC Networking & Firewalls'], unlocksSheets: ['VPC Networking & Firewalls'], description: 'VPC Firewall rules auditing 0.0.0.0/0 ingress rules.', category: 'security_audit', purposes: ['security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'gcp_ip', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://compute.googleapis.com/compute/v1/projects/{proj}/aggregated/addresses', apiPathSuffix: 'project|external_addresses.json|https://compute.googleapis.com/compute/v1/projects/{PROJ}/aggregated/addresses|true', targetFileName: 'external_addresses.json', feedsTabs: ['VPC Networking & Firewalls'], unlocksSheets: ['VPC Networking & Firewalls'], description: 'Static IP addresses flagging RESERVED (unused hourly charge) vs IN_USE.', category: 'capacity_storage', purposes: ['least_core', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'gcp_sa', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://iam.googleapis.com/v1/projects/{proj}/serviceAccounts', apiPathSuffix: 'project|service_accounts.json|https://iam.googleapis.com/v1/projects/{PROJ}/serviceAccounts|true', targetFileName: 'service_accounts.json', feedsTabs: ['IAM & Security'], unlocksSheets: ['IAM & Security'], description: 'Project Service Accounts & disabled states.', category: 'security_audit', purposes: ['security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['roles/viewer'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'gcp_bill', method: 'gcp_asset_rest', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'https://cloudbilling.googleapis.com/v1/projects/{proj}/billingInfo', apiPathSuffix: 'project|billing_info.json|https://cloudbilling.googleapis.com/v1/projects/{PROJ}/billingInfo|true', targetFileName: 'billing_info.json', feedsTabs: ['Project Summary'], unlocksSheets: ['Project Summary'], description: 'Billing account linkage & billingEnabled status (optional roles/billing.viewer).', category: 'capacity_storage', purposes: ['capacity_finops', 'all_readonly'], permissionTier: 'multi_readonly', requiredPermissions: ['roles/viewer', 'roles/billing.viewer'], permissionNote: 'Billing info requires roles/billing.viewer if billing viewer rights are not inherited; HTTP 403 caught cleanly.', isExtended: true, schemaStatus: 'verified_payload' },
];

const GCP_CLI_COMMANDS: CollectionCommand[] = GCP_REST_COMMANDS.map((cmd, idx) => ({
  ...cmd,
  id: `gcp_cli_${idx + 1}`,
  method: 'gcp_cli',
  httpMethod: undefined,
  commandOrPath:
    cmd.id === 'gcp_proj'
      ? 'gcloud projects list --format=json'
      : cmd.id === 'gcp_cai'
        ? 'gcloud asset search-all-resources --scope=projects/prod-erp-123456 --format=json'
        : cmd.id === 'gcp_iam_pol'
          ? 'gcloud asset search-all-iam-policies --scope=projects/prod-erp-123456 --format=json'
          : cmd.id === 'gcp_vm'
            ? 'gcloud compute instances list --format=json'
            : cmd.id === 'gcp_dsk'
              ? 'gcloud compute disks list --format=json'
              : cmd.id === 'gcp_snap'
                ? 'gcloud compute snapshots list --format=json'
                : cmd.id === 'gcp_gcs'
                  ? 'gcloud storage buckets list --format=json'
                  : cmd.id === 'gcp_gke'
                    ? 'gcloud container clusters list --format=json'
                    : cmd.id === 'gcp_sql'
                      ? 'gcloud sql instances list --format=json'
                      : cmd.id === 'gcp_vpc'
                        ? 'gcloud compute networks list --format=json'
                        : cmd.id === 'gcp_sub'
                          ? 'gcloud compute networks subnets list --format=json'
                          : cmd.id === 'gcp_fw'
                            ? 'gcloud compute firewall-rules list --format=json'
                            : cmd.id === 'gcp_ip'
                              ? 'gcloud compute addresses list --format=json'
                              : cmd.id === 'gcp_sa'
                                ? 'gcloud iam service-accounts list --format=json'
                                : 'gcloud billing projects describe prod-erp-123456 --format=json',
  apiPathSuffix: `${cmd.targetFileName}|${cmd.commandOrPath}`,
}));

const GCP_WEBUI_COMMANDS: CollectionCommand[] = [
  { id: 'gcp_webui_csv', method: 'web_ui', kind: 'data', minUseCase: 'infra', commandOrPath: 'Google Cloud Console -> IAM & Admin -> Asset Inventory + Compute/SQL/GKE Exports', targetFileName: 'gcp_console_export.csv', feedsTabs: ['Project Summary', 'Compute Engine VMs', 'Persistent Disks & GCS'], unlocksSheets: ['Project Summary', 'Compute Engine VMs', 'Persistent Disks & GCS'], description: 'Manual Cloud Console Asset Inventory CSV export.', category: 'core_identity', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['roles/cloudasset.viewer', 'roles/viewer'] },
];

const GCP_SYNTHETIC_FILES: SyntheticFile[] = [
  { id: 'gcp-sf-proj', fileName: 'projects.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /v3/projects:search', description: 'Accessible GCP projects.', schemaHighlights: ['projects[].projectId', 'projects[].state'], content: json({ projects: [{ projectId: 'prod-erp-123456', displayName: 'Contoso ERP Production', parent: 'organizations/123456789012', state: 'ACTIVE', createTime: '2024-06-01T00:00:00Z' }] }) },
  { id: 'gcp-sf-cai', fileName: 'asset_inventory_all.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :searchAllResources', description: 'Cloud Asset Inventory resources.', schemaHighlights: ['results[].assetType', 'results[].location'], content: json({ results: [{ name: '//compute.googleapis.com/projects/prod-erp-123456/zones/us-central1-a/instances/vm-erp-app-01', assetType: 'compute.googleapis.com/Instance', project: 'projects/123456789012', location: 'us-central1-a', state: 'RUNNING' }] }) },
  { id: 'gcp-sf-iam', fileName: 'iam_policies.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET :searchAllIamPolicies', description: 'Org/Folder/Project IAM bindings.', schemaHighlights: ['results[].policy.bindings[].role'], content: json({ results: [{ resource: '//cloudresourcemanager.googleapis.com/projects/prod-erp-123456', policy: { bindings: [{ role: 'roles/cloudasset.viewer', members: ['serviceAccount:infra-collector-ro@prod-erp-123456.iam.gserviceaccount.com'] }] } }] }) },
  { id: 'gcp-sf-vm', fileName: 'compute_instances.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET aggregated/instances', description: 'Compute Engine VMs across all zones.', schemaHighlights: ['items.*.instances[].name', 'items.*.instances[].machineType'], content: json({ items: { 'zones/us-central1-a': { instances: [{ id: '1000000000000000010', name: 'vm-erp-app-01', machineType: 'https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a/machineTypes/n2-standard-4', status: 'RUNNING', networkInterfaces: [{ networkIP: '192.0.2.65' }] }] } } }) },
  { id: 'gcp-sf-dsk', fileName: 'persistent_disks.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET aggregated/disks', description: 'Persistent Disks showing attached & unattached disks.', schemaHighlights: ['items.*.disks[].name', 'items.*.disks[].sizeGb'], content: json({ items: { 'zones/us-central1-a': { disks: [{ id: '1000000000000000001', name: 'vm-erp-app-01-boot', type: 'https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a/diskTypes/pd-balanced', sizeGb: '200', status: 'READY', users: ['https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a/instances/vm-erp-app-01'] }, { id: '1000000000000000009', name: 'old-data-disk-orphan', type: 'https://www.googleapis.com/compute/v1/projects/prod-erp-123456/zones/us-central1-a/diskTypes/pd-ssd', sizeGb: '500', status: 'READY', users: null }] } } }) },
  { id: 'gcp-sf-snap', fileName: 'disk_snapshots.json', method: 'gcp_asset_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET global/snapshots', description: 'Compute disk snapshots.', schemaHighlights: ['items[].name', 'items[].storageBytes'], content: json({ items: [{ id: '20000000000001', name: 'erp-boot-snap-01', diskSizeGb: '200', storageBytes: '107374182400', status: 'READY' }] }) },
  { id: 'gcp-sf-gcs', fileName: 'gcs_buckets.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /storage/v1/b', description: 'GCS buckets & publicAccessPrevention posture.', schemaHighlights: ['items[].name', 'items[].iamConfiguration.publicAccessPrevention'], content: json({ items: [{ name: 'prod-erp-123456-backups', location: 'US-CENTRAL1', storageClass: 'STANDARD', iamConfiguration: { publicAccessPrevention: 'enforced', uniformBucketLevelAccess: { enabled: true } } }] }) },
  { id: 'gcp-sf-gke', fileName: 'gke_clusters.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET locations/-/clusters', description: 'GKE clusters & master versions.', schemaHighlights: ['clusters[].name', 'clusters[].currentMasterVersion'], content: json({ clusters: [{ name: 'gke-erp-prod', location: 'us-central1', currentMasterVersion: '1.31.3-gke.1000', releaseChannel: { channel: 'REGULAR' }, status: 'RUNNING', currentNodeCount: 6 }] }) },
  { id: 'gcp-sf-sql', fileName: 'cloud_sql.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET sqladmin/instances', description: 'Cloud SQL managed DBs.', schemaHighlights: ['items[].name', 'items[].databaseVersion'], content: json({ items: [{ name: 'sql-erp-pg', region: 'us-central1', databaseVersion: 'POSTGRES_15', state: 'RUNNABLE', settings: { tier: 'db-custom-4-16384', availabilityType: 'REGIONAL', dataDiskSizeGb: '250', ipConfiguration: { ipv4Enabled: false } } }] }) },
  { id: 'gcp-sf-vpc', fileName: 'vpcs.json', method: 'gcp_asset_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET global/networks', description: 'Global VPC networks.', schemaHighlights: ['items[].name'], content: json({ items: [{ id: '300001', name: 'vpc-erp-prod', autoCreateSubnetworks: false, routingConfig: { routingMode: 'GLOBAL' } }] }) },
  { id: 'gcp-sf-sub', fileName: 'subnets.json', method: 'gcp_asset_rest', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'GET aggregated/subnetworks', description: 'VPC subnetworks & CIDRs.', schemaHighlights: ['items.*.subnetworks[].ipCidrRange'], content: json({ items: { 'regions/us-central1': { subnetworks: [{ name: 'snet-erp-app', ipCidrRange: '10.30.1.0/24', privateIpGoogleAccess: true }] } } }) },
  { id: 'gcp-sf-fw', fileName: 'firewalls.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET global/firewalls', description: 'VPC firewall rules.', schemaHighlights: ['items[].name', 'items[].direction'], content: json({ items: [{ name: 'allow-internal-https', direction: 'INGRESS', disabled: false, sourceRanges: ['10.30.0.0/16'] }] }) },
  { id: 'gcp-sf-ip', fileName: 'external_addresses.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET aggregated/addresses', description: 'Static IP addresses showing RESERVED waste.', schemaHighlights: ['items.*.addresses[].status'], content: json({ items: { 'regions/us-central1': { addresses: [{ name: 'erp-static-ip-unused', address: '198.51.100.77', addressType: 'EXTERNAL', status: 'RESERVED' }] } } }) },
  { id: 'gcp-sf-sa', fileName: 'service_accounts.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET serviceAccounts', description: 'Project IAM Service Accounts.', schemaHighlights: ['accounts[].email'], content: json({ accounts: [{ email: 'infra-collector-ro@prod-erp-123456.iam.gserviceaccount.com', displayName: 'InfraCollector Read-Only', disabled: false }] }) },
  { id: 'gcp-sf-bill', fileName: 'billing_info.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET billingInfo', description: 'Project Cloud Billing linkage.', schemaHighlights: ['billingEnabled'], content: json({ name: 'projects/prod-erp-123456/billingInfo', projectId: 'prod-erp-123456', billingAccountName: 'billingAccounts/012345-6789AB-CDEF01', billingEnabled: true }) },
  { id: 'gcp-sf-403', fileName: 'error_403_api_disabled.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'GET /sqladmin (Disabled Service API)', description: 'Expected 403 PERMISSION_DENIED when an optional service API is disabled.', schemaHighlights: ['error.status'], content: json({ error: { code: 403, message: 'Cloud SQL Admin API has not been used in project prod-erp-123456 before or it is disabled.', status: 'PERMISSION_DENIED' } }) },
  { id: 'gcp-sf-date', fileName: 'collection-date.json', method: 'gcp_asset_rest', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'Collector UTC Timestamp', description: 'UTC collection timestamp written inside archive.', schemaHighlights: ['collected_at_utc'], content: json({ collected_at_utc: '2026-12-09T00:00:00Z' }) },
  ...GCP_CLI_COMMANDS.map((cmd, idx) => ({
    id: `gcp-sf-cli-${idx}`,
    fileName: cmd.targetFileName,
    method: 'gcp_cli' as const,
    minUseCase: cmd.minUseCase,
    format: 'json' as const,
    sourceCommandOrPath: cmd.commandOrPath,
    description: cmd.description,
    schemaHighlights: ['gcloud --format=json'],
    content: json({ projectId: 'prod-erp-123456', Source: cmd.commandOrPath }),
  })),
  { id: 'gcp-sf-webui', fileName: 'gcp_console_export.csv', method: 'web_ui', minUseCase: 'infra', format: 'csv', sourceCommandOrPath: 'GCP Console Asset Inventory Export', description: 'Manual Cloud Console CSV export.', schemaHighlights: ['projectId', 'assetType'], content: 'projectId,assetType,location,state\nprod-erp-123456,compute.googleapis.com/Instance,us-central1-a,RUNNING\n' },
];

const GCP_REPORT_TABS: ReportTabSpec[] = [
  { reportName: 'Project Summary', description: 'GCP Project IDs, Folder/Org parents & Cloud Billing linkage.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 1, keyColumn: 'Project ID', previewRows: [{ 'Project ID': 'prod-erp-123456', 'Billing Enabled': true }] },
  { reportName: 'Compute Engine VMs', description: 'GCE VM names, Machine Types, zones & RUNNING/TERMINATED state.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 2, keyColumn: 'VM Name', previewRows: [{ 'VM Name': 'vm-erp-app-01', 'Machine Type': 'n2-standard-4', 'VM Status': 'RUNNING' }] },
  { reportName: 'Persistent Disks & GCS', description: 'Persistent disk sizes (cast from string GB), unattached disks & GCS publicAccessPrevention.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 3, keyColumn: 'Disk Type', previewRows: [{ 'Disk Type': 'pd-balanced', 'Disk Size (GB)': '200', 'Public Access Prevention': 'enforced' }] },
  { reportName: 'GKE & Serverless', description: 'GKE Kubernetes master versions & release channels.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 4, keyColumn: 'Kubernetes Version', previewRows: [{ 'Kubernetes Version': '1.31.3-gke.1000' }] },
  { reportName: 'Cloud SQL Databases', description: 'Cloud SQL engine versions & public IPv4 exposure.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 5, keyColumn: 'Engine Version', previewRows: [{ 'Engine Version': 'POSTGRES_15', 'Public IPv4 Enabled': false }] },
  { reportName: 'VPC Networking & Firewalls', description: 'Global VPCs, Subnets, Firewall rules & unused RESERVED static external IPs.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 6, keyColumn: 'Static IP Status', previewRows: [{ 'Static IP Status': 'RESERVED', 'VPC Network Name': 'vpc-erp-prod' }] },
  { reportName: 'IAM & Security', description: 'Project/Org IAM policy bindings & Service Account posture.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 7, keyColumn: 'IAM Binding Role', previewRows: [{ 'IAM Binding Role': 'roles/cloudasset.viewer' }] },
  { reportName: 'GKE & SQL EOL', description: 'External Master DB join for GKE Extended Support & Cloud SQL engine EOL.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 8, keyColumn: 'GKE / Cloud SQL EOL', previewRows: [{ 'GKE / Cloud SQL EOL': 'External Master DB (join currentMasterVersion / databaseVersion)' }] },
];

const GCP_REPORT_HEADERS: ReportHeaderRow[] = [
  { id: 'gcp-h-proj-id', reportName: 'Project Summary', mainColumnName: 'Identity', columnName: 'Project ID', rawFieldPath: 'projects[].projectId', fileName: 'projects.json', cliFieldPath: '[].projectId', cliFileName: 'projects.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Unique GCP project identifier', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-bill', reportName: 'Project Summary', mainColumnName: 'Billing', columnName: 'Billing Enabled', rawFieldPath: 'billingEnabled', fileName: 'billing_info.json', cliFieldPath: 'billingEnabled', cliFileName: 'billing_info.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'Active billing linkage flag', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-cai-cnt', reportName: 'Project Summary', mainColumnName: 'Asset Index', columnName: 'Asset Type Sample', rawFieldPath: 'results[].assetType', fileName: 'asset_inventory_all.json', cliFieldPath: '[].assetType', cliFileName: 'asset_inventory_all.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Cross-project Cloud Asset type', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-vm-name', reportName: 'Compute Engine VMs', mainColumnName: 'Identity', columnName: 'VM Name', rawFieldPath: 'items.*.instances[].name', fileName: 'compute_instances.json', cliFieldPath: '[].name', cliFileName: 'compute_instances.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Compute Engine VM name', baselineLogic: '', clickable: 'Persistent Disks & GCS', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-vm-type', reportName: 'Compute Engine VMs', mainColumnName: 'Sizing', columnName: 'Machine Type', rawFieldPath: 'items.*.instances[].machineType', fileName: 'compute_instances.json', cliFieldPath: '[].machineType', cliFileName: 'compute_instances.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Extract trailing segment after /machineTypes/', baselineLogic: 'Extract trailing segment after /machineTypes/', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-vm-st', reportName: 'Compute Engine VMs', mainColumnName: 'State', columnName: 'VM Status', rawFieldPath: 'items.*.instances[].status', fileName: 'compute_instances.json', cliFieldPath: '[].status', cliFileName: 'compute_instances.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'Enum', logicsIfAny: 'RUNNING / TERMINATED / SUSPENDED', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-dsk-type', reportName: 'Persistent Disks & GCS', mainColumnName: 'Disk', columnName: 'Disk Type', rawFieldPath: 'items.*.disks[].type', fileName: 'persistent_disks.json', cliFieldPath: '[].type', cliFileName: 'persistent_disks.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Extract trailing segment after /diskTypes/', baselineLogic: 'Extract trailing segment after /diskTypes/', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-dsk-gb', reportName: 'Persistent Disks & GCS', mainColumnName: 'Capacity', columnName: 'Disk Size (GB)', rawFieldPath: 'items.*.disks[].sizeGb', fileName: 'persistent_disks.json', cliFieldPath: '[].sizeGb', cliFileName: 'persistent_disks.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'GB', logicsIfAny: '64-bit string cast to integer GB', baselineLogic: 'Cast numeric string to integer GB', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-dsk-usr', reportName: 'Persistent Disks & GCS', mainColumnName: 'FinOps', columnName: 'Attached Users', rawFieldPath: 'items.*.disks[].users', fileName: 'persistent_disks.json', cliFieldPath: '[].users', cliFileName: 'persistent_disks.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Null/empty = Unattached Zombie disk wasting spend', baselineLogic: 'Empty/null = Unattached Zombie disk', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-gcs-pub', reportName: 'Persistent Disks & GCS', mainColumnName: 'GCS Security', columnName: 'Public Access Prevention', rawFieldPath: 'items[].iamConfiguration.publicAccessPrevention', fileName: 'gcs_buckets.json', cliFieldPath: '[].iamConfiguration.publicAccessPrevention', cliFileName: 'gcs_buckets.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'Enum', logicsIfAny: 'enforced vs inherited (#1 GCS security check)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-gke-ver', reportName: 'GKE & Serverless', mainColumnName: 'GKE', columnName: 'Kubernetes Version', rawFieldPath: 'clusters[].currentMasterVersion', fileName: 'gke_clusters.json', cliFieldPath: '[].currentMasterVersion', cliFileName: 'gke_clusters.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Flags GKE Standard/Extended Support EOL', baselineLogic: '', clickable: 'GKE & SQL EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-sql-ver', reportName: 'Cloud SQL Databases', mainColumnName: 'Database', columnName: 'Engine Version', rawFieldPath: 'items[].databaseVersion', fileName: 'cloud_sql.json', cliFieldPath: '[].databaseVersion', cliFileName: 'cloud_sql.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'POSTGRES_15 / MYSQL_8_0 / SQLSERVER_2022', baselineLogic: '', clickable: 'GKE & SQL EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-sql-pub', reportName: 'Cloud SQL Databases', mainColumnName: 'Security', columnName: 'Public IPv4 Enabled', rawFieldPath: 'items[].settings.ipConfiguration.ipv4Enabled', fileName: 'cloud_sql.json', cliFieldPath: '[].settings.ipConfiguration.ipv4Enabled', cliFileName: 'cloud_sql.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'High-severity security finding if true', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-ip-st', reportName: 'VPC Networking & Firewalls', mainColumnName: 'FinOps', columnName: 'Static IP Status', rawFieldPath: 'items.*.addresses[].status', fileName: 'external_addresses.json', cliFieldPath: '[].status', cliFileName: 'external_addresses.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'Enum', logicsIfAny: 'RESERVED = Unused static IP billing hourly', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-vpc-name', reportName: 'VPC Networking & Firewalls', mainColumnName: 'Network', columnName: 'VPC Network Name', rawFieldPath: 'items[].name', fileName: 'vpcs.json', cliFieldPath: '[].name', cliFileName: 'vpcs.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Global VPC network name', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device', isExtendedField: true, inBaseline: false },
  { id: 'gcp-h-iam-role', reportName: 'IAM & Security', mainColumnName: 'Bindings', columnName: 'IAM Binding Role', rawFieldPath: 'results[].policy.bindings[].role', fileName: 'iam_policies.json', cliFieldPath: '[].policy.bindings[].role', cliFileName: 'iam_policies.json', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Org/Folder/Project IAM binding role', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'gcp-h-eol', reportName: 'GKE & SQL EOL', mainColumnName: 'Lifecycle (External DB)', columnName: 'GKE / Cloud SQL EOL', rawFieldPath: 'External DB (joined on currentMasterVersion + databaseVersion)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on currentMasterVersion + databaseVersion)', cliFileName: 'External Master DB', webUiFileName: 'gcp_console_export.csv', metricUnitType: 'Date', logicsIfAny: 'Google Cloud release schedule EOL / Extended Support cutoff', baselineLogic: 'Join on currentMasterVersion / databaseVersion', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
];

export const gcpCloudBlueprint: DeviceBlueprint = {
  id: 'gcp-cloud-infrastructure',
  domainId: 'cloud_identity',
  brand: 'Google Cloud',
  wizardBrandLabel: 'Google Cloud (GCP)',
  deviceFamily: 'Google Cloud Platform (Cloud Asset Inventory & REST API)',
  architectureSummary:
    'Read-only GCP discovery via Cloud Asset Inventory v1 + Compute Engine aggregatedList, GKE, Cloud SQL, GCS, and IAM REST APIs over HTTPS 443 using roles/cloudasset.viewer + roles/viewer (and Service Account Impersonation / ADC).',
  lastVerifiedDate: '2026-12-09',
  verificationBadge: 'GCP Cloud Asset API v1 & gcloud CLI Verified',
  honestLimitations: [
    'GCP JSON APIs serialize 64-bit integers (sizeGb, storageBytes, id) as JSON strings — cast before summing capacities.',
    'Service APIs (sqladmin, container) return HTTP 403 PERMISSION_DENIED if not enabled in a project; catch cleanly per project.',
    'When using user ADC credentials, always include X-Goog-User-Project (--quota-project) on Cloud Asset API requests.',
    'machineType and disk type return full selfLink URLs; parse the trailing segment after /.',
  ],
  clientChecklistHeader: 'Google Cloud Platform — Service Account & cloudasset.viewer Checklist',
  clientSetupStepsMarkdown:
    'GCP Read-Only Setup (~3 mins):\n' +
    '1. Enable cloudasset.googleapis.com on billing/collector project.\n' +
    '2. Create read-only Service Account and grant roles/cloudasset.viewer + roles/viewer at Organization/Folder/Project.\n' +
    '3. Verify: gcloud asset search-all-resources --scope=projects/<PROJECT_ID> --page-size=5\n',
  prerequisiteSummary: {
    targetLabel: 'GCP REST APIs',
    targetValue: 'https://cloudasset.googleapis.com/v1',
    targetSub: 'Supports Organization, Folder, or Single Project scope.',
    roleValue: 'roles/cloudasset.viewer + roles/viewer',
    neverRolesLabel: 'Never roles/editor, roles/owner, or Static JSON Keys',
    roleSub: 'Use Workload Identity Federation or Service Account Impersonation; optional roles/billing.viewer.',
    portSummaryByMethod: {
      gcp_asset_rest: { title: 'HTTPS TCP 443 (Cloud Asset + Service APIs)', sub: 'Outbound HTTPS 443 + X-Goog-User-Project.' },
      gcp_cli: { title: 'HTTPS TCP 443 (gcloud CLI)', sub: 'ADC / Service Account Impersonation.' },
      web_ui: { title: 'HTTPS TCP 443 (Cloud Console)', sub: 'Manual Asset Inventory CSV/BQ export.' },
    },
    authSummaryByMethod: {
      gcp_asset_rest: { title: 'OAuth 2.0 Bearer (ADC / Impersonation)', sub: 'gcloud auth print-access-token or google.auth.' },
      gcp_cli: { title: 'gcloud auth / ADC Session', sub: 'Standard gcloud CLI session.' },
      web_ui: { title: 'Console Browser SSO', sub: 'Manual CSV download.' },
    },
  },
  permissionCatalog: [
    { tier: 'least_readonly', roleOrScope: 'roles/cloudasset.viewer + roles/viewer', summary: 'Covers Projects, Cloud Asset Inventory search, IAM Policies, Compute aggregated instances/disks, GCS buckets, GKE, Cloud SQL, VPC, and Firewalls.', setupSteps: ['Enable cloudasset.googleapis.com and assign roles/cloudasset.viewer + roles/viewer on Org/Folder/Project.'] },
    { tier: 'multi_readonly', roleOrScope: 'roles/cloudasset.viewer + roles/viewer + roles/billing.viewer', summary: 'Adds billingInfo verification across GCP projects.', setupSteps: ['Assign roles/billing.viewer at Billing Account or Project scope.'] },
  ],
  purposeInsights: [
    { purpose: 'infra_inventory', headline: 'Org / Folder / Project Cloud Asset Inventory', clientOutcomes: ['Captures GCE VMs across all zones in 1 aggregatedList call plus GKE, Cloud SQL & GCS across the entire Organization.'] },
    { purpose: 'capacity_finops', headline: 'Zombie Persistent Disks & RESERVED Static IP Savings', clientOutcomes: ['Identifies unattached persistent disks (users == null), RESERVED unused static IPs billing hourly, and GKE Extended Support EOLs.'] },
    { purpose: 'security_audit', headline: 'GCS Public Access Prevention, Cloud SQL IPv4 & 0.0.0.0/0 Rules', clientOutcomes: ['Flags GCS buckets lacking publicAccessPrevention=enforced, Cloud SQL public IPv4 DBs, and permissive VPC firewall rules.'] },
  ],
  companionMethodHints: [
    { whenPurposes: ['infra_inventory'], message: 'Running inside Cloud Shell or a jump host with gcloud configured? Switch to Google Cloud CLI Fallback.', targetMethodId: 'gcp_cli' },
  ],
  methodRequirements: {
    gcp_asset_rest: {
      portTitle: 'HTTPS TCP 443 (*.googleapis.com)',
      portSub: 'Collector -> cloudasset.googleapis.com & compute/container/sqladmin APIs (+ X-Goog-User-Project).',
      authTitle: 'OAuth 2.0 Bearer Token (ADC / Service Account Impersonation)',
      authSub: 'roles/cloudasset.viewer + roles/viewer (avoid static SA JSON keys).',
      setupSummary: 'Enable cloudasset.googleapis.com and assign roles/cloudasset.viewer + roles/viewer on Org/Folder/Project.',
      setupOptions: [
        {
          id: 'gcp_sa_setup',
          tabLabel: 'gcloud CLI: Enable Asset API & Bind Viewer Roles (~3 mins)',
          kind: 'cli',
          steps: [
            'Enable Cloud Asset Inventory API on collector project.',
            'Create read-only Service Account and bind roles/cloudasset.viewer + roles/viewer at Org/Folder/Project.',
          ],
          codeBlock:
            'gcloud services enable cloudasset.googleapis.com --project=<COLLECTOR_PROJECT_ID>\ngcloud projects add-iam-policy-binding <PROJECT_ID> --member="serviceAccount:infra-collector-ro@<PROJ>.iam.gserviceaccount.com" --role="roles/cloudasset.viewer"',
        },
      ],
      verifyTabLabel: '1-Minute Cloud Asset Probe',
      verifyProbes: [
        { label: 'Test searchAllResources access', command: 'python3 collect_gcp_api.py --scope projects/<PROJECT_ID> --test' },
      ],
    },
    gcp_cli: {
      portTitle: 'HTTPS TCP 443 (gcloud CLI)',
      portSub: 'Works in Cloud Shell or any authenticated workstation.',
      authTitle: 'gcloud auth / ADC / --impersonate-service-account',
      authSub: 'roles/cloudasset.viewer + roles/viewer.',
      setupSummary: 'Verify gcloud projects list and gcloud asset search-all-resources.',
      setupOptions: [
        { id: 'gcp_cli_check', tabLabel: 'gcloud Session Check', kind: 'cli', steps: ['Authenticate via gcloud auth login or ADC.'], codeBlock: 'gcloud projects list --limit=5 && gcloud asset search-all-resources --scope=projects/<PROJECT_ID> --page-size=5 --format=json' },
      ],
      verifyTabLabel: '1-Minute gcloud Probe',
      verifyProbes: [{ label: 'Test gcloud projects list', command: 'gcloud projects list --limit=5' }],
    },
    web_ui: {
      portTitle: 'HTTPS TCP 443 (Google Cloud Console)',
      portSub: 'Interactive browser SSO session.',
      authTitle: 'cloudasset.viewer + viewer Browser SSO',
      authSub: 'Manual Asset Inventory CSV export.',
      setupSummary: 'Export Asset Inventory, Compute VM & Disk tables from console.cloud.google.com.',
      setupOptions: [
        { id: 'gcp_ui_setup', tabLabel: 'Cloud Console Export Checklist', kind: 'gui', steps: ['Open IAM & Admin -> Asset Inventory -> Export CSV.'] },
      ],
      verifyTabLabel: 'Verify Cloud Console Access',
      verifyProbes: [{ label: 'Verify Cloud Console HTTPS', command: 'curl -skI https://console.cloud.google.com/' }],
    },
  },
  authFlowBannerByMethod: {
    gcp_asset_rest: 'Auth Flow (:443): OAuth2 Bearer (ADC / Impersonation) -> Cloud Asset v1 + Compute aggregatedList',
    gcp_cli: 'Auth Flow (:443): gcloud auth -> gcloud projects / asset / compute / container --format=json',
    web_ui: 'Auth Flow (:443): Google Cloud Console Asset Inventory Manual CSV Export',
  },
  hardwareTiers: [
    { id: 'gcp-org', name: 'GCP Organization / Folder Hierarchy', shortName: 'Org / Folder', tagline: 'Single Org/Folder grant inventories all child projects', mediaType: 'Enterprise GCP Org', targetWorkload: 'Multi-Project Org', models: ['Organization Node', 'Folders & Subfolders'], rawCapacityRange: '10–500+ Projects', effectiveCapacityRange: 'Unified searchAllResources', protocols: ['OAuth2 HTTPS 443'], typicalLatency: 'Paginated (nextPageToken)', controllerArchitecture: 'Resource Manager Hierarchy', supportStatus: 'Active GA' },
    { id: 'gcp-proj', name: 'Single Standalone GCP Project', shortName: 'Single Project', tagline: 'Direct project-scoped REST / gcloud collection', mediaType: 'Standalone Project', targetWorkload: 'Single Project', models: ['Single Project'], rawCapacityRange: 'All Zones & Regions', effectiveCapacityRange: '15 GCP Endpoints', protocols: ['OAuth2 HTTPS 443'], typicalLatency: 'Aggregated 1-Call', controllerArchitecture: 'Project Control Plane', supportStatus: 'Active GA' },
    { id: 'gcp-assured', name: 'Assured Workloads / VPC-SC Regulated Folder', shortName: 'Assured Workloads', tagline: 'VPC Service Controls & regionalized endpoints (*.rep.googleapis.com)', mediaType: 'Regulated Cloud', targetWorkload: 'FedRAMP / EU Sovereign', models: ['VPC-SC Perimeter'], rawCapacityRange: 'Regionalized Scopes', effectiveCapacityRange: 'Perimeter-Authorized SA', protocols: ['HTTPS 443 (VPC-SC)'], typicalLatency: 'Regional', controllerArchitecture: 'Regulated Folder', supportStatus: 'Active Regulated' },
  ],
  versions: [
    { id: 'gcp-commercial', label: 'GCP Commercial (googleapis.com — GA v1)', shortLabel: 'GCP Commercial', supportStatus: 'Current GA Evergreen', restApiVersion: 'Cloud Asset v1 + Compute v1', methodSupport: { gcp_asset_rest: { status: 'preferred', badge: 'Preferred (REST v1)' }, gcp_cli: { status: 'supported', badge: 'Supported (gcloud)' }, web_ui: { status: 'fallback', badge: 'Cloud Console' } } },
    { id: 'gcp-assured', label: 'Assured Workloads / VPC-SC Regionalized', shortLabel: 'Assured Workloads', supportStatus: 'Active Regulated', restApiVersion: '*.rep.googleapis.com', methodSupport: { gcp_asset_rest: { status: 'preferred', badge: 'Authorized SA' }, gcp_cli: { status: 'supported', badge: 'Authorized Host' }, web_ui: { status: 'fallback', badge: 'Console' } } },
    { id: 'gcp-sa-json-legacy', label: 'Legacy Static SA JSON Keys (Discouraged)', shortLabel: 'Static SA JSON Key', supportStatus: 'Discouraged Pattern', restApiVersion: 'Downloaded Key File', methodSupport: { gcp_asset_rest: { status: 'supported', badge: 'Supported' }, gcp_cli: { status: 'supported', badge: 'Supported' }, web_ui: { status: 'fallback', badge: 'Console' } }, deltaAlert: { severity: 'warning', title: 'Security Pattern Alert: Avoid Static JSON Key Files', summary: 'Prefer Service Account Impersonation (--impersonate-service-account) or Workload Identity Federation.', bullets: ['Audit Service Account key posture regularly.'] } },
  ],
  collectionMethods: [
    { id: 'gcp_asset_rest', label: 'GCP Cloud Asset Inventory + Service REST APIs (Python 3)', shortLabel: 'GCP REST v1', priorityRank: 1, transport: 'HTTPS TCP 443 (OAuth2)', outputFormat: 'JSON', automationReadiness: 'High (Compute aggregatedList + nextPageToken)', attributeCoverage: '100% (15 Global, Org & Project Endpoints)', limitations: 'Requires gcloud ADC or Workload Identity access token.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Python 3 stdlib ONLY (nextPageToken paging, X-Goog-User-Project, graceful 403 handling)', supportedLanguages: ['python'], scriptPreset: 'gcp_api_py' } },
    { id: 'gcp_cli', label: 'Google Cloud CLI Fallback (gcloud — Bash)', shortLabel: 'gcloud CLI', priorityRank: 2, transport: 'HTTPS TCP 443', outputFormat: 'JSON', automationReadiness: 'High (Cloud Shell / Jump Host)', attributeCoverage: '100% Core Inventory', limitations: 'Requires gcloud SDK installed & authenticated.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Bash ONLY (gcloud asset/compute/container/sql --format=json)', supportedLanguages: ['bash'], scriptPreset: 'gcp_cli_sh' } },
    { id: 'web_ui', label: 'Google Cloud Console / Asset Inventory UI (Runbook)', shortLabel: 'Cloud Console UI', priorityRank: 3, transport: 'HTTPS TCP 443', outputFormat: 'CSV', automationReadiness: 'Manual Portal Export', attributeCoverage: 'Asset Inventory & Compute CSVs', limitations: 'Manual console clicks only.', scriptConfig: { mode: 'manual-runbook', preferredLanguageNote: 'Manual Google Cloud Console CSV runbook.', runbookSteps: ['Open IAM & Admin -> Asset Inventory -> Export to CSV.'] } },
  ],
  officialGuides: [
    { title: 'Google Cloud — Cloud Asset Inventory REST API (v1)', url: 'https://cloud.google.com/asset-inventory/docs/reference/rest', docVersionScope: 'Asset API v1', verificationBadge: 'Official Google Docs', lastVerifiedDate: '2026-12-09', description: 'Cross-project searchAllResources & searchAllIamPolicies.' },
    { title: 'Google Cloud — Compute Engine REST API v1', url: 'https://cloud.google.com/compute/docs/reference/rest/v1', docVersionScope: 'Compute Engine v1', verificationBadge: 'Official Google Docs', lastVerifiedDate: '2026-12-09', description: 'aggregatedList across all zones/regions.' },
  ],
  networkRequirements: [
    { protocol: 'HTTPS (*.googleapis.com)', port: 'TCP 443', direction: 'Collector -> cloudasset / compute / container / sqladmin', methods: ['gcp_asset_rest', 'gcp_cli', 'web_ui'], purpose: 'OAuth2 token & Cloud Asset + Service REST telemetry', notes: 'Pass X-Goog-User-Project with user ADC.' },
  ],
  authMethods: [
    { id: 'gcp-auth-adc', method: 'gcp_asset_rest', title: 'ADC / Service Account Impersonation (OAuth2 Bearer)', roleRequired: 'roles/cloudasset.viewer + roles/viewer', neverRequestRoles: ['roles/owner', 'roles/editor'], endpointOrCommand: 'gcloud auth print-access-token', sessionHeaderOrMechanism: 'Authorization: Bearer <access_token>', readOnlyGuarantee: 'Viewer roles permit zero resource modifications.', steps: ['Enable cloudasset.googleapis.com -> grant roles -> run collect_gcp_api.py --test.'] },
  ],
  commands: [...GCP_REST_COMMANDS, ...GCP_CLI_COMMANDS, ...GCP_WEBUI_COMMANDS],
  syntheticFiles: GCP_SYNTHETIC_FILES,
  reportTabs: GCP_REPORT_TABS,
  reportHeaders: GCP_REPORT_HEADERS,
  traps: [
    { id: 'gcp-t1', number: 1, title: 'Disabled Service APIs Return HTTP 403 Per Project (Type B)', severity: 'warning', detail: 'Mark sqladmin/container optional so unused project APIs log cleanly without aborting.', affectedFiles: ['error_403_api_disabled.json', 'cloud_sql.json'], affectedTabs: ['Cloud SQL Databases'] },
    { id: 'gcp-t2', number: 2, title: '64-Bit Capacities & IDs Serialized as JSON Strings (Type C)', severity: 'warning', detail: 'sizeGb and storageBytes arrive as quoted strings — cast to int before math.', affectedFiles: ['persistent_disks.json', 'disk_snapshots.json'], affectedTabs: ['Persistent Disks & GCS'] },
    { id: 'gcp-t3', number: 3, title: 'Truncated Lists Without nextPageToken Loop (Type A)', severity: 'critical', detail: 'Always loop nextPageToken until absent across searchAllResources and aggregatedList.', affectedFiles: ['asset_inventory_all.json', 'compute_instances.json'], affectedTabs: ['Project Summary', 'Compute Engine VMs'] },
    { id: 'gcp-t4', number: 4, title: 'Machine & Disk Types Returned as Full Resource URLs (Type C)', severity: 'info', detail: 'Parse trailing segment after /machineTypes/ and /diskTypes/.', affectedFiles: ['compute_instances.json', 'persistent_disks.json'], affectedTabs: ['Compute Engine VMs', 'Persistent Disks & GCS'] },
    { id: 'gcp-t5', number: 5, title: 'Zombie Persistent Disks & RESERVED Static IPs (Type D)', severity: 'warning', detail: 'Surface disks with null/empty users[] and status==RESERVED external static IPs.', affectedFiles: ['persistent_disks.json', 'external_addresses.json'], affectedTabs: ['Persistent Disks & GCS', 'VPC Networking & Firewalls'] },
    { id: 'gcp-t6', number: 6, title: 'Missing X-Goog-User-Project Header With User ADC (Type B)', severity: 'warning', detail: 'Always pass --quota-project when calling cloudasset.googleapis.com with user ADC.', affectedFiles: ['asset_inventory_all.json'], affectedTabs: ['Project Summary'] },
  ],
  objectModelNodes: [
    { id: 'prj', reportName: 'Project Summary', label: 'Projects & Asset Index', sourceFile: 'projects.json + asset_inventory_all.json', isHub: true, primaryKey: 'projectId', minUseCase: 'infra', defaultX: 100, defaultY: 160 },
    { id: 'vpc', reportName: 'VPC Networking & Firewalls', label: 'VPCs, Subnets & Static IPs', sourceFile: 'vpcs.json + external_addresses.json', primaryKey: 'name', minUseCase: 'infra', defaultX: 390, defaultY: 70 },
    { id: 'vm', reportName: 'Compute Engine VMs', label: 'Compute Engine VMs', sourceFile: 'compute_instances.json', primaryKey: 'id', minUseCase: 'infra', defaultX: 390, defaultY: 200 },
    { id: 'dsk', reportName: 'Persistent Disks & GCS', label: 'Persistent Disks & GCS', sourceFile: 'persistent_disks.json + gcs_buckets.json', primaryKey: 'id / name', minUseCase: 'infra', defaultX: 690, defaultY: 200 },
    { id: 'gke', reportName: 'GKE & Serverless', label: 'GKE Clusters', sourceFile: 'gke_clusters.json', primaryKey: 'name', minUseCase: 'infra', defaultX: 690, defaultY: 70 },
    { id: 'sql', reportName: 'Cloud SQL Databases', label: 'Cloud SQL DBs', sourceFile: 'cloud_sql.json', primaryKey: 'name', minUseCase: 'infra', defaultX: 390, defaultY: 340 },
    { id: 'eol', reportName: 'GKE & SQL EOL', label: 'External GKE & SQL EOL', sourceFile: 'External Master DB', isExternal: true, primaryKey: 'currentMasterVersion / databaseVersion', minUseCase: 'infra', defaultX: 690, defaultY: 340 },
  ],
  objectModelEdges: [
    { id: 'gcp-e1', source: 'prj', target: 'vpc', joinKey: 'projectId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'gcp-e2', source: 'prj', target: 'vm', joinKey: 'projectId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'gcp-e3', source: 'prj', target: 'gke', joinKey: 'projectId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'gcp-e4', source: 'prj', target: 'sql', joinKey: 'projectId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'gcp-e5', source: 'vm', target: 'dsk', joinKey: 'users[]', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'gcp-e6', source: 'gke', target: 'eol', joinKey: 'currentMasterVersion', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
    { id: 'gcp-e7', source: 'sql', target: 'eol', joinKey: 'databaseVersion', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default gcpCloudBlueprint;
