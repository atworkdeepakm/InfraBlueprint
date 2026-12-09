import type {
  CollectionCommand,
  DeviceBlueprint,
  ReportHeaderRow,
  ReportTabSpec,
  SyntheticFile,
} from '../../types/blueprint';

const json = (obj: unknown): string => JSON.stringify(obj, null, 2);

const AWS_BOTO3_COMMANDS: CollectionCommand[] = [
  { id: 'aws_id', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'sts:GetCallerIdentity + iam:ListAccountAliases', apiPathSuffix: 'global|account_identity.json|ACCOUNT_ID|false', targetFileName: 'account_identity.json', feedsTabs: ['Account Summary'], unlocksSheets: ['Account Summary'], description: '12-digit AWS Account ID (preserving leading zeros), Caller ARN, and Account Alias.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'capacity_finops', 'security_audit', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess (or ViewOnlyAccess)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_reg', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'ec2:DescribeRegions (opt-in-status enabled)', apiPathSuffix: 'global|regions.json|REGIONS|false', targetFileName: 'regions.json', feedsTabs: ['Account Summary'], unlocksSheets: ['Account Summary'], description: 'Enumerates every opted-in AWS Region driving mandatory regional collection loops.', category: 'core_identity', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess (or ViewOnlyAccess)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_ec2', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'ec2:DescribeInstances (paginated per Region)', apiPathSuffix: 'regional|ec2_instances.json|EC2_INSTANCES|false', targetFileName: 'ec2_instances.json', paginationNotes: 'Paginate via ec2.get_paginator("describe_instances") across all enabled regions.', feedsTabs: ['EC2 Compute', 'Account Summary', 'Engine & Runtime EOL'], unlocksSheets: ['EC2 Compute', 'Account Summary', 'Engine & Runtime EOL'], description: 'EC2 instances, InstanceType SKU (t2/m4 EOL detection), State, VPC/Subnet, and private/public IPs.', category: 'workloads_compute', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess (or ViewOnlyAccess)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_ebs', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'ec2:DescribeVolumes (paginated per Region)', apiPathSuffix: 'regional|ebs_volumes.json|EBS_VOLUMES|false', targetFileName: 'ebs_volumes.json', feedsTabs: ['EBS & File Storage'], unlocksSheets: ['EBS & File Storage'], description: 'EBS volumes with VolumeType (gp3/gp2/io2), Size (GiB), Encryption, and in-use vs available Zombie status.', category: 'capacity_storage', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'capacity_finops', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess (or ViewOnlyAccess)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_snap', method: 'aws_boto3', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: "ec2:DescribeSnapshots (OwnerIds=['self'])", apiPathSuffix: 'regional|ebs_snapshots.json|EBS_SNAPSHOTS|false', targetFileName: 'ebs_snapshots.json', paginationNotes: "CRITICAL: Always pass OwnerIds=['self'] to prevent fetching public AWS snapshots.", feedsTabs: ['EBS & File Storage'], unlocksSheets: ['EBS & File Storage'], description: 'Account-owned EBS snapshots, VolumeSize GiB, StartTime age, and KMS encryption.', category: 'protection_backup', purposes: ['capacity_finops', 'health_sla', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess (or ViewOnlyAccess)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_s3', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 's3:ListBuckets + s3:GetBucketLocation + s3:GetPublicAccessBlock', apiPathSuffix: 'global|s3_buckets.json|S3_BUCKETS|false', targetFileName: 's3_buckets.json', paginationNotes: 'Metadata/ACL posture only — never run s3:ListObjectsV2 on production buckets.', feedsTabs: ['S3 Object Storage', 'Account Summary'], unlocksSheets: ['S3 Object Storage', 'Account Summary'], description: 'S3 bucket names, region, creation date, and Block Public Access compliance posture.', category: 'capacity_storage', purposes: ['least_core', 'infra_inventory', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess (or ViewOnlyAccess)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_efs', method: 'aws_boto3', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: 'efs:DescribeFileSystems (paginated per Region)', apiPathSuffix: 'regional|efs_filesystems.json|EFS_FS|true', targetFileName: 'efs_filesystems.json', feedsTabs: ['EBS & File Storage'], unlocksSheets: ['EBS & File Storage'], description: 'EFS file systems, raw SizeInBytes, PerformanceMode, and encryption status.', category: 'capacity_storage', purposes: ['migration_sizing', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'aws_rds', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'rds:DescribeDBInstances (paginated per Region)', apiPathSuffix: 'regional|rds_instances.json|RDS_INSTANCES|false', targetFileName: 'rds_instances.json', feedsTabs: ['Databases (RDS / Aurora)', 'Engine & Runtime EOL'], unlocksSheets: ['Databases (RDS / Aurora)', 'Engine & Runtime EOL'], description: 'RDS/Aurora DB identifiers, DBInstanceClass, Engine/EngineVersion (Extended Support risk), AllocatedStorage GiB, MultiAZ, PubliclyAccessible.', category: 'workloads_compute', purposes: ['least_core', 'infra_inventory', 'migration_sizing', 'security_audit', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_eks', method: 'aws_boto3', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: 'eks:ListClusters + eks:DescribeCluster', apiPathSuffix: 'regional|eks_clusters.json|EKS_CLUSTERS|true', targetFileName: 'eks_clusters.json', feedsTabs: ['Containers & Serverless', 'Engine & Runtime EOL'], unlocksSheets: ['Containers & Serverless', 'Engine & Runtime EOL'], description: 'EKS Kubernetes version (Extended Support surcharge flag), platformVersion, and VPC mapping.', category: 'workloads_compute', purposes: ['infra_inventory', 'capacity_finops', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'aws_lambda', method: 'aws_boto3', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: 'lambda:ListFunctions (paginated per Region)', apiPathSuffix: 'regional|lambda_functions.json|LAMBDA_FUNCTIONS|true', targetFileName: 'lambda_functions.json', feedsTabs: ['Containers & Serverless'], unlocksSheets: ['Containers & Serverless'], description: 'Serverless Lambda functions, Runtime deprecation tracking, MemorySize MB, and CodeSize.', category: 'workloads_compute', purposes: ['infra_inventory', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'aws_vpc', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'ec2:DescribeVpcs + ec2:DescribeSubnets', apiPathSuffix: 'regional|vpcs.json|VPCS_SUBNETS|false', targetFileName: 'vpcs.json', feedsTabs: ['Networking & Security Groups'], unlocksSheets: ['Networking & Security Groups'], description: 'VPC CIDRs, Default VPC flags, Subnets, AZs, and AvailableIpAddressCount.', category: 'network_connectivity', purposes: ['least_core', 'migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_sg', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'ec2:DescribeSecurityGroups (paginated per Region)', apiPathSuffix: 'regional|security_groups.json|SECURITY_GROUPS|false', targetFileName: 'security_groups.json', feedsTabs: ['Networking & Security Groups'], unlocksSheets: ['Networking & Security Groups'], description: 'Security Group ingress rules flagging 0.0.0.0/0 exposure on SSH/RDP.', category: 'security_audit', purposes: ['least_core', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess (or SecurityAudit)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_elb', method: 'aws_boto3', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: 'elbv2:DescribeLoadBalancers (ALB/NLB)', apiPathSuffix: 'regional|load_balancers.json|ELBV2|true', targetFileName: 'load_balancers.json', feedsTabs: ['Networking & Security Groups'], unlocksSheets: ['Networking & Security Groups'], description: 'Application/Network Load Balancers, internet-facing vs internal scheme, and DNS names.', category: 'network_connectivity', purposes: ['migration_sizing', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'aws_nat', method: 'aws_boto3', kind: 'data', minUseCase: 'pre_migration', httpMethod: 'GET', commandOrPath: 'ec2:DescribeNatGateways + ec2:DescribeVpnConnections', apiPathSuffix: 'regional|nat_gateways.json|NAT_VPN|true', targetFileName: 'nat_gateways.json', feedsTabs: ['Networking & Security Groups'], unlocksSheets: ['Networking & Security Groups'], description: 'NAT Gateways and Site-to-Site VPN connectivity states.', category: 'network_connectivity', purposes: ['migration_sizing', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'aws_iam_usr', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'iam:ListUsers + iam:ListMFADevices + iam:ListAccessKeys', apiPathSuffix: 'global|iam_users.json|IAM_USERS|false', targetFileName: 'iam_users.json', feedsTabs: ['IAM & Security'], unlocksSheets: ['IAM & Security'], description: 'IAM human/service users, MFA enablement, PasswordLastUsed, and active access key age.', category: 'security_audit', purposes: ['least_core', 'security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess (or SecurityAudit)'], isExtended: false, schemaStatus: 'verified_payload' },
  { id: 'aws_iam_role', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'iam:ListRoles (paginated)', apiPathSuffix: 'global|iam_roles.json|IAM_ROLES|false', targetFileName: 'iam_roles.json', feedsTabs: ['IAM & Security'], unlocksSheets: ['IAM & Security'], description: 'IAM Roles and RoleLastUsed timestamps to detect dormant cross-account roles.', category: 'security_audit', purposes: ['security_audit', 'all_readonly'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'], isExtended: true, schemaStatus: 'verified_payload' },
  { id: 'aws_ce', method: 'aws_boto3', kind: 'data', minUseCase: 'infra', httpMethod: 'GET', commandOrPath: 'ce:GetCostAndUsage (30d grouped by SERVICE)', apiPathSuffix: 'global|cost_summary_30d.json|COST_EXPLORER_30D|true', targetFileName: 'cost_summary_30d.json', feedsTabs: ['FinOps & Cost'], unlocksSheets: ['FinOps & Cost'], description: 'Last 30 days AWS UnblendedCost broken down by service (optional; requires ce:GetCostAndUsage).', category: 'capacity_storage', purposes: ['capacity_finops', 'all_readonly'], permissionTier: 'elevated_optional', requiredPermissions: ['ReadOnlyAccess + ce:GetCostAndUsage'], permissionNote: 'Cost Explorer must be enabled in billing preferences and permitted on the role; HTTP 403 logged gracefully if absent.', isExtended: true, schemaStatus: 'verified_payload' },
];

const AWS_CLI_COMMANDS: CollectionCommand[] = AWS_BOTO3_COMMANDS.map((cmd, idx) => ({
  ...cmd,
  id: `aws_cli_${idx + 1}`,
  method: 'aws_cli',
  httpMethod: undefined,
  commandOrPath:
    cmd.id === 'aws_id'
      ? 'aws sts get-caller-identity --output json'
      : cmd.id === 'aws_reg'
        ? 'aws ec2 describe-regions --output json'
        : cmd.id === 'aws_ec2'
          ? 'aws ec2 describe-instances --output json'
          : cmd.id === 'aws_ebs'
            ? 'aws ec2 describe-volumes --output json'
            : cmd.id === 'aws_snap'
              ? 'aws ec2 describe-snapshots --owner-ids self --output json'
              : cmd.id === 'aws_s3'
                ? 'aws s3api list-buckets --output json'
                : cmd.id === 'aws_efs'
                  ? 'aws efs describe-file-systems --output json'
                  : cmd.id === 'aws_rds'
                    ? 'aws rds describe-db-instances --output json'
                    : cmd.id === 'aws_eks'
                      ? 'aws eks list-clusters --output json'
                      : cmd.id === 'aws_lambda'
                        ? 'aws lambda list-functions --output json'
                        : cmd.id === 'aws_vpc'
                          ? 'aws ec2 describe-vpcs --output json'
                          : cmd.id === 'aws_sg'
                            ? 'aws ec2 describe-security-groups --output json'
                            : cmd.id === 'aws_elb'
                              ? 'aws elbv2 describe-load-balancers --output json'
                              : cmd.id === 'aws_nat'
                                ? 'aws ec2 describe-nat-gateways --output json'
                                : cmd.id === 'aws_iam_usr'
                                  ? 'aws iam list-users --output json'
                                  : cmd.id === 'aws_iam_role'
                                    ? 'aws iam list-roles --output json'
                                    : 'aws ce get-cost-and-usage --granularity MONTHLY --metrics UnblendedCost --output json',
  apiPathSuffix: `global|${cmd.targetFileName}|${cmd.commandOrPath}`,
}));

const AWS_WEBUI_COMMANDS: CollectionCommand[] = [
  { id: 'aws_webui_csv', method: 'web_ui', kind: 'data', minUseCase: 'infra', commandOrPath: 'AWS Console (EC2 -> Instances/Volumes, RDS, S3, VPC, Cost Explorer CSV Exports)', targetFileName: 'aws_console_export.csv', feedsTabs: ['Account Summary', 'EC2 Compute', 'EBS & File Storage', 'S3 Object Storage'], unlocksSheets: ['Account Summary', 'EC2 Compute', 'EBS & File Storage'], description: 'Manual Console & Resource Explorer CSV downloads.', category: 'core_identity', purposes: ['infra_inventory'], permissionTier: 'least_readonly', requiredPermissions: ['ReadOnlyAccess'] },
];

const AWS_SYNTHETIC_FILES: SyntheticFile[] = [
  { id: 'aws-sf-id', fileName: 'account_identity.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'sts:GetCallerIdentity + iam:ListAccountAliases', description: 'AWS 12-digit Account ID & caller ARN.', schemaHighlights: ['Account', 'Arn'], content: json({ Account: '123456789012', Arn: 'arn:aws:sts::123456789012:assumed-role/InfraCollector-ReadOnlyRole/session', AccountAliases: ['corp-prod'] }) },
  { id: 'aws-sf-reg', fileName: 'regions.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'ec2:DescribeRegions', description: 'Enabled AWS Regions.', schemaHighlights: ['[].RegionName'], content: json([{ RegionName: 'us-east-1' }, { RegionName: 'us-west-2' }]) },
  { id: 'aws-sf-ec2', fileName: 'ec2_instances.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'ec2:DescribeInstances', description: 'EC2 Compute instances across enabled regions.', schemaHighlights: ['[].InstanceId', '[].InstanceType', '[].State'], content: json([{ AccountId: '123456789012', Region: 'us-east-1', InstanceId: 'i-0a1b2c3d4e5f60001', Name: 'APP-WEB-PROD-01', InstanceType: 'm6i.xlarge', State: 'running', PlatformDetails: 'Linux/UNIX', VpcId: 'vpc-0123456789abcdef0', SubnetId: 'subnet-0123456789abcdef1', PrivateIpAddress: '192.0.2.55', PublicIpAddress: null, LaunchTime: '2026-08-14T06:00:00Z' }]) },
  { id: 'aws-sf-ebs', fileName: 'ebs_volumes.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'ec2:DescribeVolumes', description: 'EBS volumes showing attached & unattached zombie volumes.', schemaHighlights: ['[].VolumeId', '[].VolumeType', '[].SizeGiB', '[].State'], content: json([{ AccountId: '123456789012', Region: 'us-east-1', VolumeId: 'vol-0123456789abcdef0', VolumeType: 'gp3', SizeGiB: 500, Iops: 3000, Encrypted: true, State: 'in-use', AttachedInstanceId: 'i-0a1b2c3d4e5f60001' }, { AccountId: '123456789012', Region: 'us-east-1', VolumeId: 'vol-0123456789abcdef9', VolumeType: 'gp2', SizeGiB: 250, Iops: 750, Encrypted: false, State: 'available', AttachedInstanceId: null }]) },
  { id: 'aws-sf-snap', fileName: 'ebs_snapshots.json', method: 'aws_boto3', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: "ec2:DescribeSnapshots (OwnerIds=['self'])", description: 'Self-owned EBS snapshots.', schemaHighlights: ['[].SnapshotId', '[].VolumeSize'], content: json([{ SnapshotId: 'snap-00001111222233334', VolumeId: 'vol-0123456789abcdef0', VolumeSize: 500, StartTime: '2026-11-10T03:00:00Z', Encrypted: true, StorageTier: 'standard' }]) },
  { id: 'aws-sf-s3', fileName: 's3_buckets.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 's3:ListBuckets + GetPublicAccessBlock', description: 'S3 Buckets & Public Access Block posture.', schemaHighlights: ['[].Name', '[].PublicAccessBlockConfiguration.BlockPublicAcls'], content: json([{ Name: 'corp-erp-backups-123456789012', CreationDate: '2025-03-01T10:00:00Z', Region: 'us-east-1', PublicAccessBlockConfiguration: { BlockPublicAcls: true, IgnorePublicAcls: true, BlockPublicPolicy: true, RestrictPublicBuckets: true } }]) },
  { id: 'aws-sf-efs', fileName: 'efs_filesystems.json', method: 'aws_boto3', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'efs:DescribeFileSystems', description: 'EFS shared file systems.', schemaHighlights: ['[].FileSystemId', '[].SizeInBytes.Value'], content: json([{ FileSystemId: 'fs-0a1b2c3d4e5f', Name: 'shared-app-data', SizeInBytes: { Value: 536870912000 }, PerformanceMode: 'generalPurpose', Encrypted: true, LifeCycleState: 'available' }]) },
  { id: 'aws-sf-rds', fileName: 'rds_instances.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'rds:DescribeDBInstances', description: 'RDS / Aurora managed databases.', schemaHighlights: ['[].DBInstanceIdentifier', '[].EngineVersion', '[].PubliclyAccessible'], content: json([{ DBInstanceIdentifier: 'prod-erp-pg', DBInstanceClass: 'db.r6g.large', Engine: 'postgres', EngineVersion: '15.4', AllocatedStorage: 400, MultiAZ: true, PubliclyAccessible: false, StorageEncrypted: true, DBInstanceStatus: 'available' }]) },
  { id: 'aws-sf-eks', fileName: 'eks_clusters.json', method: 'aws_boto3', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'eks:DescribeCluster', description: 'EKS Kubernetes clusters.', schemaHighlights: ['[].name', '[].version'], content: json([{ name: 'prod-eks-01', version: '1.31', status: 'ACTIVE', platformVersion: 'eks.9', resourcesVpcConfig: { vpcId: 'vpc-0123456789abcdef0' } }]) },
  { id: 'aws-sf-lambda', fileName: 'lambda_functions.json', method: 'aws_boto3', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'lambda:ListFunctions', description: 'Serverless Lambda functions & runtimes.', schemaHighlights: ['[].FunctionName', '[].Runtime'], content: json([{ FunctionName: 'invoice-webhook-router', Runtime: 'python3.12', MemorySize: 512, Timeout: 30, CodeSize: 1048576, LastModified: '2026-10-01T12:00:00Z' }]) },
  { id: 'aws-sf-vpc', fileName: 'vpcs.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'ec2:DescribeVpcs + Subnets', description: 'VPC networks & CIDR blocks.', schemaHighlights: ['[].VpcId', '[].CidrBlock'], content: json([{ VpcId: 'vpc-0123456789abcdef0', CidrBlock: '10.10.0.0/16', IsDefault: false, State: 'available' }]) },
  { id: 'aws-sf-sg', fileName: 'security_groups.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'ec2:DescribeSecurityGroups', description: 'VPC Security Groups.', schemaHighlights: ['[].GroupId', '[].GroupName'], content: json([{ GroupId: 'sg-0123456789abcdef0', GroupName: 'app-web-sg', VpcId: 'vpc-0123456789abcdef0', IpPermissions: [{ FromPort: 443, ToPort: 443, IpProtocol: 'tcp' }] }]) },
  { id: 'aws-sf-elb', fileName: 'load_balancers.json', method: 'aws_boto3', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'elbv2:DescribeLoadBalancers', description: 'ALB / NLB load balancers.', schemaHighlights: ['[].LoadBalancerName', '[].Type'], content: json([{ LoadBalancerArn: 'arn:aws:elasticloadbalancing:us-east-1:123456789012:loadbalancer/app/prod-alb/1234', LoadBalancerName: 'prod-alb', Type: 'application', Scheme: 'internet-facing', VpcId: 'vpc-0123456789abcdef0', State: { Code: 'active' } }]) },
  { id: 'aws-sf-nat', fileName: 'nat_gateways.json', method: 'aws_boto3', minUseCase: 'pre_migration', format: 'json', sourceCommandOrPath: 'ec2:DescribeNatGateways', description: 'NAT Gateways and Site-to-Site VPNs.', schemaHighlights: ['[].NatGatewayId', '[].State'], content: json([{ NatGatewayId: 'nat-0123456789abcdef0', VpcId: 'vpc-0123456789abcdef0', State: 'available', ConnectivityType: 'public' }]) },
  { id: 'aws-sf-iam-u', fileName: 'iam_users.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'iam:ListUsers + MFA', description: 'IAM users & MFA compliance.', schemaHighlights: ['[].UserName', '[].MfaEnabled'], content: json([{ UserName: 'ops_breakglass', UserId: 'AIDA00000000000000001', CreateDate: '2024-01-15T00:00:00Z', PasswordLastUsed: '2026-12-01T10:00:00Z', MfaEnabled: true }]) },
  { id: 'aws-sf-iam-r', fileName: 'iam_roles.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'iam:ListRoles', description: 'IAM roles & last used date.', schemaHighlights: ['[].RoleName'], content: json([{ RoleName: 'InfraCollector-ReadOnlyRole', RoleId: 'AROA00000000000000001', Arn: 'arn:aws:iam::123456789012:role/InfraCollector-ReadOnlyRole', CreateDate: '2026-11-01T00:00:00Z' }]) },
  { id: 'aws-sf-ce', fileName: 'cost_summary_30d.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'ce:GetCostAndUsage', description: 'Monthly service spend breakdown.', schemaHighlights: ['ResultsByTime[].Groups[].Keys'], content: json({ ResultsByTime: [{ TimePeriod: { Start: '2026-11-09', End: '2026-12-09' }, Groups: [{ Keys: ['Amazon Elastic Compute Cloud - Compute'], Metrics: { UnblendedCost: { Amount: '4820.50', Unit: 'USD' } } }] }] }) },
  { id: 'aws-sf-ce-403', fileName: 'error_access_denied_ce.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'ce:GetCostAndUsage (Cost Explorer Disabled)', description: 'Expected AccessDeniedException when Cost Explorer is disabled.', schemaHighlights: ['Error.Code'], content: json({ Error: { Code: 'AccessDeniedException', Message: 'User is not authorized to perform: ce:GetCostAndUsage' } }) },
  { id: 'aws-sf-date', fileName: 'collection-date.json', method: 'aws_boto3', minUseCase: 'infra', format: 'json', sourceCommandOrPath: 'Collector UTC Timestamp', description: 'UTC collection timestamp written inside archive.', schemaHighlights: ['collected_at_utc'], content: json({ collected_at_utc: '2026-12-09T00:00:00Z', account: '123456789012' }) },
  ...AWS_CLI_COMMANDS.map((cmd, idx) => ({
    id: `aws-sf-cli-${idx}`,
    fileName: cmd.targetFileName,
    method: 'aws_cli' as const,
    minUseCase: cmd.minUseCase,
    format: 'json' as const,
    sourceCommandOrPath: cmd.commandOrPath,
    description: cmd.description,
    schemaHighlights: ['AWS CLI v2 --output json'],
    content: json({ AccountId: '123456789012', Source: cmd.commandOrPath }),
  })),
  { id: 'aws-sf-webui', fileName: 'aws_console_export.csv', method: 'web_ui', minUseCase: 'infra', format: 'csv', sourceCommandOrPath: 'AWS Console Export', description: 'Manual Console CSV export.', schemaHighlights: ['AccountId', 'InstanceId'], content: 'AccountId,Region,InstanceId,InstanceType,State\n123456789012,us-east-1,i-0a1b2c3d4e5f60001,m6i.xlarge,running\n' },
];

const AWS_REPORT_TABS: ReportTabSpec[] = [
  { reportName: 'Account Summary', description: 'AWS Account ID, enabled regions, total EC2 instances & S3 buckets.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 1, keyColumn: 'AWS Account ID', previewRows: [{ 'AWS Account ID': '123456789012', 'Total EC2 Instances': 1, 'Total S3 Buckets': 1 }] },
  { reportName: 'EC2 Compute', description: 'EC2 instances, InstanceType SKU, Region, and running/stopped State.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 2, keyColumn: 'Instance ID', previewRows: [{ 'Instance ID': 'i-0a1b2c3d4e5f60001', Region: 'us-east-1', 'Instance Type': 'm6i.xlarge', 'Instance State': 'running' }] },
  { reportName: 'EBS & File Storage', description: 'EBS gp2/gp3 volumes, SizeGiB, unattached zombie volumes, encryption & EFS.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 3, keyColumn: 'Volume ID', previewRows: [{ 'Volume ID': 'vol-0123456789abcdef0', 'Volume Type': 'gp3', 'Volume Size (GiB)': 500, 'Volume State': 'in-use', 'EBS Encrypted': true }] },
  { reportName: 'S3 Object Storage', description: 'S3 Bucket names & Block Public Access compliance posture.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 4, keyColumn: 'Bucket Name', previewRows: [{ 'Bucket Name': 'corp-erp-backups-123456789012', 'Block Public Access': true }] },
  { reportName: 'Databases (RDS / Aurora)', description: 'RDS/Aurora identifiers, EngineVersion (Extended Support risk), and PubliclyAccessible flag.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 5, keyColumn: 'DB Identifier', previewRows: [{ 'DB Identifier': 'prod-erp-pg', 'Engine & Version': '15.4', 'Publicly Accessible': false }] },
  { reportName: 'Containers & Serverless', description: 'EKS Kubernetes cluster versions & Lambda runtime inventory.', minUseCase: 'pre_migration', isGeneralSheet: false, inBaseline: false, keyColumn: 'Kubernetes Version', previewRows: [{ 'Kubernetes Version': '1.31', 'Lambda Runtime': 'python3.12' }] },
  { reportName: 'Networking & Security Groups', description: 'VPC CIDRs, Security Groups, Load Balancers & NAT Gateways.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 6, keyColumn: 'VPC CIDR Block', previewRows: [{ 'VPC CIDR Block': '10.10.0.0/16', 'Security Group ID': 'sg-0123456789abcdef0' }] },
  { reportName: 'IAM & Security', description: 'IAM Users, MFA status & dormant IAM roles.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 7, keyColumn: 'IAM User Name', previewRows: [{ 'IAM User Name': 'ops_breakglass', 'User MFA Enabled': true }] },
  { reportName: 'FinOps & Cost', description: 'Last 30 days Cost Explorer UnblendedCost by AWS Service.', minUseCase: 'infra', isGeneralSheet: false, inBaseline: false, keyColumn: 'Service Spend Key', previewRows: [{ 'Service Spend Key': 'Amazon Elastic Compute Cloud - Compute' }] },
  { reportName: 'Engine & Runtime EOL', description: 'External Master DB join for AWS RDS/EKS Extended Support surcharge dates & legacy EC2 SKUs.', minUseCase: 'infra', isGeneralSheet: true, inBaseline: true, baselineOrder: 8, keyColumn: 'Extended Support Surcharge Date', previewRows: [{ 'Extended Support Surcharge Date': 'External Master DB (join EngineVersion / eks.version)' }] },
];

const AWS_REPORT_HEADERS: ReportHeaderRow[] = [
  { id: 'aws-h-acc', reportName: 'Account Summary', mainColumnName: 'Identity', columnName: 'AWS Account ID', rawFieldPath: 'Account', fileName: 'account_identity.json', cliFieldPath: 'Account', cliFileName: 'account_identity.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: '[WHAT]: Unique 12-digit AWS account ID [WHY]: Primary cloud root identifier [RULE]: Direct string (preserve leading zeros)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ec2-cnt', reportName: 'Account Summary', mainColumnName: 'Summary Counts', columnName: 'Total EC2 Instances', rawFieldPath: 'length', fileName: 'ec2_instances.json', cliFieldPath: 'length', cliFileName: 'ec2_instances.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Count', logicsIfAny: '[WHAT]: Total EC2 VMs across enabled regions [WHY]: Cloud compute footprint [RULE]: Row count', baselineLogic: '', clickable: 'EC2 Compute', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-s3-cnt', reportName: 'Account Summary', mainColumnName: 'Summary Counts', columnName: 'Total S3 Buckets', rawFieldPath: 'length', fileName: 's3_buckets.json', cliFieldPath: 'length', cliFileName: 's3_buckets.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Count', logicsIfAny: '[WHAT]: Total S3 buckets [WHY]: Object storage footprint [RULE]: Row count', baselineLogic: '', clickable: 'S3 Object Storage', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ec2-id', reportName: 'EC2 Compute', mainColumnName: 'Identity', columnName: 'Instance ID', rawFieldPath: '[].InstanceId', fileName: 'ec2_instances.json', cliFieldPath: '[].InstanceId', cliFileName: 'ec2_instances.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: '[WHAT]: Unique EC2 instance ID [WHY]: Primary compute join key [RULE]: Direct string', baselineLogic: '', clickable: 'EBS & File Storage', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ec2-reg', reportName: 'EC2 Compute', mainColumnName: 'Identity', columnName: 'Region', rawFieldPath: '[].Region', fileName: 'ec2_instances.json', cliFieldPath: '[].Region', cliFileName: 'ec2_instances.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'AWS Region (us-east-1)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ec2-type', reportName: 'EC2 Compute', mainColumnName: 'Sizing', columnName: 'Instance Type', rawFieldPath: '[].InstanceType', fileName: 'ec2_instances.json', cliFieldPath: '[].InstanceType', cliFileName: 'ec2_instances.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'EC2 SKU (flag legacy t2/m4/c4)', baselineLogic: '', clickable: 'Engine & Runtime EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ec2-st', reportName: 'EC2 Compute', mainColumnName: 'State', columnName: 'Instance State', rawFieldPath: '[].State', fileName: 'ec2_instances.json', cliFieldPath: '[].State', cliFileName: 'ec2_instances.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Enum', logicsIfAny: 'running vs stopped (still pays EBS)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ebs-id', reportName: 'EBS & File Storage', mainColumnName: 'Identity', columnName: 'Volume ID', rawFieldPath: '[].VolumeId', fileName: 'ebs_volumes.json', cliFieldPath: '[].VolumeId', cliFileName: 'ebs_volumes.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Unique EBS volume ID', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ebs-type', reportName: 'EBS & File Storage', mainColumnName: 'Volume', columnName: 'Volume Type', rawFieldPath: '[].VolumeType', fileName: 'ebs_volumes.json', cliFieldPath: '[].VolumeType', cliFileName: 'ebs_volumes.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Flags legacy gp2 (~20% savings upgrading to gp3)', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ebs-size', reportName: 'EBS & File Storage', mainColumnName: 'Capacity', columnName: 'Volume Size (GiB)', rawFieldPath: '[].SizeGiB', fileName: 'ebs_volumes.json', cliFieldPath: '[].Size', cliFileName: 'ebs_volumes.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'GiB', logicsIfAny: 'Provisioned EBS capacity in GiB', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ebs-st', reportName: 'EBS & File Storage', mainColumnName: 'FinOps', columnName: 'Volume State', rawFieldPath: '[].State', fileName: 'ebs_volumes.json', cliFieldPath: '[].State', cliFileName: 'ebs_volumes.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Enum', logicsIfAny: 'available = Unattached Zombie EBS volume wasting spend', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ebs-enc', reportName: 'EBS & File Storage', mainColumnName: 'Security', columnName: 'EBS Encrypted', rawFieldPath: '[].Encrypted', fileName: 'ebs_volumes.json', cliFieldPath: '[].Encrypted', cliFileName: 'ebs_volumes.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'KMS encryption-at-rest compliance flag', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-s3-name', reportName: 'S3 Object Storage', mainColumnName: 'Identity', columnName: 'Bucket Name', rawFieldPath: '[].Name', fileName: 's3_buckets.json', cliFieldPath: '[].Name', cliFileName: 's3_buckets.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Globally unique S3 bucket name', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-s3-bpa', reportName: 'S3 Object Storage', mainColumnName: 'Security', columnName: 'Block Public Access', rawFieldPath: '[].PublicAccessBlockConfiguration.BlockPublicAcls', fileName: 's3_buckets.json', cliFieldPath: '[].BlockPublicAcls', cliFileName: 's3_buckets.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Boolean', logicsIfAny: '#1 cloud object storage public-exposure security check', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-rds-id', reportName: 'Databases (RDS / Aurora)', mainColumnName: 'Identity', columnName: 'DB Identifier', rawFieldPath: '[].DBInstanceIdentifier', fileName: 'rds_instances.json', cliFieldPath: '[].DBInstanceIdentifier', cliFileName: 'rds_instances.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'RDS / Aurora instance identifier', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-rds-ver', reportName: 'Databases (RDS / Aurora)', mainColumnName: 'Lifecycle', columnName: 'Engine & Version', rawFieldPath: '[].EngineVersion', fileName: 'rds_instances.json', cliFieldPath: '[].EngineVersion', cliFileName: 'rds_instances.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Flags AWS RDS Extended Support surcharge risk', baselineLogic: '', clickable: 'Engine & Runtime EOL', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-rds-pub', reportName: 'Databases (RDS / Aurora)', mainColumnName: 'Security', columnName: 'Publicly Accessible', rawFieldPath: '[].PubliclyAccessible', fileName: 'rds_instances.json', cliFieldPath: '[].PubliclyAccessible', cliFileName: 'rds_instances.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'High-severity exposure flag if true', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-eks-ver', reportName: 'Containers & Serverless', mainColumnName: 'EKS', columnName: 'Kubernetes Version', rawFieldPath: '[].version', fileName: 'eks_clusters.json', cliFieldPath: '[].version', cliFileName: 'eks_clusters.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'EKS cluster K8s version (Extended Support surcharge flag)', clickable: 'Engine & Runtime EOL', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device', isExtendedField: true, inBaseline: false },
  { id: 'aws-h-lam-rt', reportName: 'Containers & Serverless', mainColumnName: 'Lambda', columnName: 'Lambda Runtime', rawFieldPath: '[].Runtime', fileName: 'lambda_functions.json', cliFieldPath: '[].Runtime', cliFileName: 'lambda_functions.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Lambda runtime deprecation version', clickable: '', depth: 'full', minUseCase: 'pre_migration', sourceType: 'on_device', isExtendedField: true, inBaseline: false },
  { id: 'aws-h-vpc-cidr', reportName: 'Networking & Security Groups', mainColumnName: 'Network', columnName: 'VPC CIDR Block', rawFieldPath: '[].CidrBlock', fileName: 'vpcs.json', cliFieldPath: '[].CidrBlock', cliFileName: 'vpcs.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Primary IPv4 CIDR for hybrid VPN / Direct Connect overlap check', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-sg-id', reportName: 'Networking & Security Groups', mainColumnName: 'Firewall', columnName: 'Security Group ID', rawFieldPath: '[].GroupId', fileName: 'security_groups.json', cliFieldPath: '[].GroupId', cliFileName: 'security_groups.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'Audits 0.0.0.0/0 SSH/RDP exposure', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-iam-u', reportName: 'IAM & Security', mainColumnName: 'Identity', columnName: 'IAM User Name', rawFieldPath: '[].UserName', fileName: 'iam_users.json', cliFieldPath: '[].UserName', cliFileName: 'iam_users.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'IAM account username', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-iam-mfa', reportName: 'IAM & Security', mainColumnName: 'Hygiene', columnName: 'User MFA Enabled', rawFieldPath: '[].MfaEnabled', fileName: 'iam_users.json', cliFieldPath: '[].MfaEnabled', cliFileName: 'iam_users.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Boolean', logicsIfAny: 'len(MFADevices) > 0', baselineLogic: '', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'on_device', inBaseline: true },
  { id: 'aws-h-ce-svc', reportName: 'FinOps & Cost', mainColumnName: 'Monthly Spend', columnName: 'Service Spend Key', rawFieldPath: 'ResultsByTime[].Groups[].Keys[0]', fileName: 'cost_summary_30d.json', cliFieldPath: 'ResultsByTime[].Groups[].Keys[0]', cliFileName: 'cost_summary_30d.json', webUiFileName: 'aws_console_export.csv', metricUnitType: 'String', logicsIfAny: 'AWS service breakdown in 30d UnblendedCost', clickable: '', depth: 'full', minUseCase: 'infra', sourceType: 'on_device', isExtendedField: true, inBaseline: false },
  { id: 'aws-h-eol', reportName: 'Engine & Runtime EOL', mainColumnName: 'Lifecycle (External DB)', columnName: 'Extended Support Surcharge Date', rawFieldPath: 'External DB (joined on EngineVersion + eks.version)', fileName: 'External Master DB', cliFieldPath: 'External DB (joined on EngineVersion + eks.version)', cliFileName: 'External Master DB', webUiFileName: 'aws_console_export.csv', metricUnitType: 'Date', logicsIfAny: 'AWS EKS & RDS Extended Support billing cutoff date', baselineLogic: 'Join on rds.EngineVersion / eks.version', clickable: '', depth: 'general', minUseCase: 'infra', sourceType: 'external_db', inBaseline: true },
];

export const awsCloudBlueprint: DeviceBlueprint = {
  id: 'aws-cloud-infrastructure',
  domainId: 'cloud_identity',
  brand: 'Amazon Web Services',
  wizardBrandLabel: 'Amazon Web Services (AWS)',
  deviceFamily: 'Amazon Web Services (AWS Multi-Region Cloud)',
  architectureSummary:
    'Read-only AWS infrastructure discovery via Python boto3 (preferred) and AWS CLI v2 over HTTPS 443 using ReadOnlyAccess / sts:AssumeRole across Global IAM/S3/STS and every opted-in AWS Region (EC2, EBS, EFS, RDS, EKS, Lambda, VPC, Security Groups, ELBv2, Cost Explorer).',
  lastVerifiedDate: '2026-12-09',
  verificationBadge: 'AWS Boto3 & CLI v2 ReadOnlyAccess Verified',
  honestLimitations: [
    'EC2, EBS, RDS, VPC, and EKS APIs are strictly regional — collectors must query ec2:DescribeRegions first and loop every enabled region.',
    'Always pass OwnerIds=[\"self\"] on ec2:DescribeSnapshots to avoid returning tens of thousands of public AWS/community snapshots.',
    'Never call s3:ListObjectsV2 to measure bucket byte size — use S3 Bucket Metadata / CloudWatch BucketSizeBytes to avoid per-request charges.',
    'Account IDs must remain 12-digit Text strings so leading zeros (e.g. 012345678901) are never dropped.',
  ],
  clientChecklistHeader: 'Amazon Web Services (AWS) — IAM ReadOnlyAccess Role & Regions Checklist',
  clientSetupStepsMarkdown:
    'AWS Read-Only Setup (~3 mins):\n' +
    '1. IAM -> Roles -> Create role -> attach AWS Managed Policy ReadOnlyAccess.\n' +
    '2. Configure IAM Identity Center (SSO) or sts:AssumeRole with ExternalId (zero long-lived static keys).\n' +
    '3. Verify: aws sts get-caller-identity && aws ec2 describe-regions\n',
  prerequisiteSummary: {
    targetLabel: 'AWS Partition',
    targetValue: 'https://*.amazonaws.com (HTTPS 443)',
    targetSub: 'Supports AWS Commercial & AWS GovCloud (us-gov).',
    roleValue: 'ReadOnlyAccess (or ViewOnlyAccess + SecurityAudit)',
    neverRolesLabel: 'Never AdministratorAccess or Static Keys',
    roleSub: 'Short-lived STS / SSO sessions; optional ce:GetCostAndUsage for 30d FinOps spend.',
    portSummaryByMethod: {
      aws_boto3: { title: 'HTTPS TCP 443 (Outbound SigV4)', sub: 'Zero inbound firewall ports required.' },
      aws_cli: { title: 'HTTPS TCP 443 (AWS CLI v2)', sub: 'AWS_PROFILE / SSO authentication.' },
      web_ui: { title: 'HTTPS TCP 443 (AWS Console)', sub: 'Manual Resource Explorer CSV export.' },
    },
    authSummaryByMethod: {
      aws_boto3: { title: 'IAM Role / STS AssumeRole / SSO', sub: 'Boto3 paginators across all opted-in regions.' },
      aws_cli: { title: 'AWS_PROFILE / aws sso login', sub: 'Standard AWS CLI v2 session.' },
      web_ui: { title: 'ReadOnlyAccess Console Session', sub: 'Manual CSV export fallback.' },
    },
  },
  permissionCatalog: [
    {
      tier: 'least_readonly',
      roleOrScope: 'ReadOnlyAccess (or ViewOnlyAccess)',
      summary: 'Covers Global Account Identity, Regions, EC2, EBS, EFS, S3 Buckets, RDS, EKS, Lambda, VPC, Security Groups, ELB, and IAM.',
      setupSteps: ['IAM -> Roles -> Create role -> attach ReadOnlyAccess -> use SSO or sts:AssumeRole.'],
    },
    {
      tier: 'elevated_optional',
      roleOrScope: 'ReadOnlyAccess + ce:GetCostAndUsage',
      summary: 'Required ONLY if 30-day AWS Cost Explorer UnblendedCost summary is checked.',
      setupSteps: ['Ensure Cost Explorer is activated in AWS Billing Preferences and ce:GetCostAndUsage is allowed.'],
    },
  ],
  purposeInsights: [
    { purpose: 'infra_inventory', headline: 'Multi-Region EC2, RDS, EKS & S3 Asset Catalog', clientOutcomes: ['Loops all enabled AWS regions to capture running/stopped EC2, RDS, EKS & S3 Buckets without missing regional workloads.'] },
    { purpose: 'capacity_finops', headline: 'Zombie EBS Volumes, gp2->gp3 & Extended Support Audit', clientOutcomes: ['Surfaces unattached (available) EBS volumes, legacy gp2/t2/m4 SKUs, and RDS/EKS Extended Support surcharge risks.'] },
    { purpose: 'security_audit', headline: 'S3 Public Access Block, RDS Exposure & IAM MFA Check', clientOutcomes: ['Flags S3 buckets without Block Public Access, PubliclyAccessible RDS DBs, 0.0.0.0/0 Security Groups, and IAM users without MFA.'] },
  ],
  companionMethodHints: [
    { whenPurposes: ['infra_inventory', 'capacity_finops'], message: 'Prefer quick Bash execution on an existing jump host? Switch to AWS CLI v2 Fallback.', targetMethodId: 'aws_cli' },
  ],
  methodRequirements: {
    aws_boto3: {
      portTitle: 'HTTPS TCP 443 (Outbound SigV4 APIs)',
      portSub: 'Collector Jump Host -> *.amazonaws.com (Commercial & GovCloud).',
      authTitle: 'IAM Role / STS AssumeRole / IAM Identity Center',
      authSub: 'Zero static IAM access keys; short-lived STS credentials.',
      setupSummary: 'Create ReadOnlyAccess IAM Role and attach STS AssumeRole ExternalId or SSO profile.',
      setupOptions: [
        {
          id: 'aws_iam_role',
          tabLabel: 'AWS IAM Console: Create ReadOnlyAccess Role (~3 mins)',
          kind: 'gui',
          steps: [
            'Sign into AWS Console -> IAM -> Roles -> Create role.',
            'Select Trusted entity: AWS account (with External ID) or use IAM Identity Center SSO.',
            'Attach AWS Managed Policy ReadOnlyAccess (or ViewOnlyAccess + SecurityAudit) and copy Role ARN.',
          ],
        },
      ],
      verifyTabLabel: '1-Minute STS & Regions Probe',
      verifyProbes: [
        { label: 'Verify STS identity & enabled AWS Regions', command: 'aws sts get-caller-identity && aws ec2 describe-regions --query "Regions[].RegionName"' },
      ],
    },
    aws_cli: {
      portTitle: 'HTTPS TCP 443 (AWS CLI v2)',
      portSub: 'Uses AWS_PROFILE or aws sso login session.',
      authTitle: 'ReadOnlyAccess (AWS_PROFILE / STS)',
      authSub: 'Bash runner loops File 1 targets across regions.',
      setupSummary: 'Authenticate AWS CLI v2 via aws sso login --profile <profile> and run --test.',
      setupOptions: [
        { id: 'aws_cli_setup', tabLabel: 'AWS CLI v2 Session Check', kind: 'cli', steps: ['Authenticate via SSO or IAM Role profile.'], codeBlock: 'aws sts get-caller-identity && aws ec2 describe-instances --region us-east-1 --max-results 5' },
      ],
      verifyTabLabel: '1-Minute AWS CLI Probe',
      verifyProbes: [{ label: 'Test AWS CLI v2 auth', command: 'aws sts get-caller-identity' }],
    },
    web_ui: {
      portTitle: 'HTTPS TCP 443 (AWS Management Console)',
      portSub: 'Interactive ReadOnlyAccess browser session.',
      authTitle: 'Console SSO / ReadOnlyAccess',
      authSub: 'Manual Resource Explorer CSV export only.',
      setupSummary: 'Export EC2 Instances, EBS Volumes, RDS, S3 & Cost Explorer CSVs from AWS Console.',
      setupOptions: [
        { id: 'aws_ui_setup', tabLabel: 'AWS Console Export Checklist', kind: 'gui', steps: ['Export Resource Explorer / EC2 / RDS / S3 CSVs and Cost Explorer 30-day breakdown.'] },
      ],
      verifyTabLabel: 'Verify AWS Console Access',
      verifyProbes: [{ label: 'Verify AWS Console HTTPS', command: 'curl -skI https://console.aws.amazon.com/' }],
    },
  },
  authFlowBannerByMethod: {
    aws_boto3: 'Auth Flow (:443): STS AssumeRole / SSO -> SigV4 Global IAM/S3 + Regional EC2/EBS/RDS/EKS Paginators',
    aws_cli: 'Auth Flow (:443): AWS_PROFILE / SSO -> aws sts / ec2 / rds / s3 / iam JSON CLI',
    web_ui: 'Auth Flow (:443): ReadOnlyAccess AWS Console / Resource Explorer Manual CSV Export',
  },
  hardwareTiers: [
    { id: 'aws-single', name: 'Single Standalone AWS Account', shortName: 'Single Account', tagline: 'Individual prod/dev AWS account via IAM Role or SSO', mediaType: 'AWS Commercial / GovCloud', targetWorkload: 'Single-Account Discovery', models: ['Commercial (aws)', 'GovCloud (aws-us-gov)'], rawCapacityRange: 'Unlimited Regions', effectiveCapacityRange: '17 Core AWS Services', protocols: ['HTTPS 443 (SigV4)'], typicalLatency: 'Multi-Region Paginated', controllerArchitecture: 'Global IAM/S3 + Regional APIs', supportStatus: 'Active GA' },
    { id: 'aws-org', name: 'AWS Organizations (Multi-Account AssumeRole)', shortName: 'Multi-Account Org', tagline: 'Control Tower / Organizations cross-account sts:AssumeRole with ExternalId', mediaType: 'Enterprise Landing Zone', targetWorkload: 'Multi-Account Estate', models: ['Control Tower', 'Organizations Member Accounts'], rawCapacityRange: '10–500+ Accounts', effectiveCapacityRange: 'AssumeRole Loop per Account', protocols: ['STS AssumeRole', 'SigV4 HTTPS 443'], typicalLatency: 'Concurrent Multi-Account', controllerArchitecture: 'Management / Audit Account Hub', supportStatus: 'Active GA' },
    { id: 'aws-gov', name: 'AWS GovCloud (US) Partition', shortName: 'GovCloud (US)', tagline: 'Isolated us-gov-west-1 / us-gov-east-1 sovereign partition', mediaType: 'Sovereign Cloud', targetWorkload: 'FedRAMP / Gov', models: ['aws-us-gov'], rawCapacityRange: 'GovCloud Regions', effectiveCapacityRange: 'Partition-Scoped Endpoints', protocols: ['SigV4 HTTPS 443'], typicalLatency: 'Regional', controllerArchitecture: 'Isolated Partition', supportStatus: 'Active Sovereign' },
  ],
  versions: [
    { id: 'aws-commercial', label: 'AWS Commercial (aws — *.amazonaws.com)', shortLabel: 'AWS Commercial', supportStatus: 'Current GA Evergreen', restApiVersion: 'Boto3 / AWS CLI v2 (SigV4)', methodSupport: { aws_boto3: { status: 'preferred', badge: 'Preferred (Boto3)' }, aws_cli: { status: 'supported', badge: 'Supported (CLI v2)' }, web_ui: { status: 'fallback', badge: 'Console UI' } } },
    { id: 'aws-govcloud', label: 'AWS GovCloud (aws-us-gov — *.us-gov-west-1)', shortLabel: 'AWS GovCloud', supportStatus: 'Active Sovereign', restApiVersion: 'Partition-Scoped SigV4', methodSupport: { aws_boto3: { status: 'preferred', badge: 'Preferred (GovCloud)' }, aws_cli: { status: 'supported', badge: 'Supported' }, web_ui: { status: 'fallback', badge: 'Gov Console' } }, deltaAlert: { severity: 'warning', title: 'Sovereign Partition Scope (aws-us-gov)', summary: 'GovCloud uses separate IAM identities and *.us-gov-west-1.amazonaws.com endpoints.', bullets: ['Configure GovCloud profile/region before running collect_aws_boto3.py.'] } },
    { id: 'aws-legacy-keys', label: 'Legacy Static IAM Access Keys (Discouraged Pattern)', shortLabel: 'Static IAM Keys', supportStatus: 'Discouraged Pattern', restApiVersion: 'SigV4 Long-Lived Keys', methodSupport: { aws_boto3: { status: 'supported', badge: 'Supported' }, aws_cli: { status: 'supported', badge: 'Supported' }, web_ui: { status: 'fallback', badge: 'Console' } }, deltaAlert: { severity: 'warning', title: 'Security Pattern Alert: Prefer STS / SSO Over Static Keys', summary: 'Avoid long-lived AWS_ACCESS_KEY_ID secrets; migrate to IAM Identity Center (SSO) or STS AssumeRole.', bullets: ['Audit key age in iam_users.json immediately.'] } },
  ],
  collectionMethods: [
    { id: 'aws_boto3', label: 'AWS SDK for Python (boto3 — Multi-Region & STS)', shortLabel: 'Python Boto3', priorityRank: 1, transport: 'HTTPS TCP 443 (SigV4)', outputFormat: 'JSON', automationReadiness: 'High (Automatic Paginators & Region Loop)', attributeCoverage: '100% (17 Global & Regional AWS Operations)', limitations: 'Requires boto3 installed (`pip install boto3`).', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Python 3 ONLY (boto3 SDK, multi-region loop, OwnerIds=[self], collection_manifest.json)', supportedLanguages: ['python'], scriptPreset: 'aws_boto3_py' } },
    { id: 'aws_cli', label: 'AWS CLI v2 Fallback (Bash)', shortLabel: 'AWS CLI v2', priorityRank: 2, transport: 'HTTPS TCP 443', outputFormat: 'JSON', automationReadiness: 'High (Shell CLI)', attributeCoverage: '100% Core Inventory', limitations: 'Requires awscli v2 + jq/zip on jump host.', scriptConfig: { mode: 'two-file-script', preferredLanguageNote: 'Bash ONLY (aws sts / ec2 / rds / s3 / iam CLI v2)', supportedLanguages: ['bash'], scriptPreset: 'aws_cli_sh' } },
    { id: 'web_ui', label: 'AWS Management Console / Resource Explorer (Runbook)', shortLabel: 'AWS Console UI', priorityRank: 3, transport: 'HTTPS TCP 443', outputFormat: 'CSV', automationReadiness: 'Manual UI Export', attributeCoverage: 'EC2, EBS, RDS, S3 & Cost Explorer CSVs', limitations: 'Manual per-region clicks; zero script automation.', scriptConfig: { mode: 'manual-runbook', preferredLanguageNote: 'Manual AWS Console CSV runbook.', runbookSteps: ['Export Resource Explorer / EC2 / RDS / S3 CSVs and Cost Explorer 30-day breakdown.'] } },
  ],
  officialGuides: [
    { title: 'AWS Boto3 Python SDK Documentation', url: 'https://boto3.amazonaws.com/v1/documentation/api/latest/index.html', docVersionScope: 'AWS Commercial & GovCloud', verificationBadge: 'Official AWS Docs', lastVerifiedDate: '2026-12-09', description: 'Paginators and read-only describe_*/list_* operations.' },
    { title: 'AWS Managed Policy: ReadOnlyAccess', url: 'https://docs.aws.amazon.com/aws-managed-policy/latest/reference/ReadOnlyAccess.html', docVersionScope: 'IAM Built-in Policy', verificationBadge: 'Official AWS Docs', lastVerifiedDate: '2026-12-09', description: 'Least-privilege read-only IAM policy template.' },
  ],
  networkRequirements: [
    { protocol: 'HTTPS SigV4 (Global & Regional AWS APIs)', port: 'TCP 443', direction: 'Collector Jump Host -> *.amazonaws.com', methods: ['aws_boto3', 'aws_cli', 'web_ui'], purpose: 'STS auth, regional EC2/EBS/RDS/EKS loops, S3/IAM & Cost Explorer', notes: '100% outbound HTTPS 443.' },
  ],
  authMethods: [
    { id: 'aws-auth-sts', method: 'aws_boto3', title: 'IAM Identity Center (SSO) / sts:AssumeRole', roleRequired: 'ReadOnlyAccess', neverRequestRoles: ['AdministratorAccess', 'PowerUserAccess'], sessionHeaderOrMechanism: 'AWS SigV4 Temporary STS Credentials', endpointOrCommand: 'aws sts get-caller-identity', steps: ['Assume ReadOnlyAccess role via SSO or --role-arn + ExternalId.', 'Run collect_aws_boto3.py --test.'], readOnlyGuarantee: 'Zero mutating IAM permissions granted.' },
  ],
  commands: [...AWS_BOTO3_COMMANDS, ...AWS_CLI_COMMANDS, ...AWS_WEBUI_COMMANDS],
  syntheticFiles: AWS_SYNTHETIC_FILES,
  reportTabs: AWS_REPORT_TABS,
  reportHeaders: AWS_REPORT_HEADERS,
  traps: [
    { id: 'aws-t1', number: 1, title: 'Querying Only us-east-1 Silently Misses Regional Workloads (Type A)', severity: 'critical', detail: 'Always run ec2:DescribeRegions first and loop every opted-in region.', affectedFiles: ['regions.json', 'ec2_instances.json'], affectedTabs: ['Account Summary', 'EC2 Compute'] },
    { id: 'aws-t2', number: 2, title: "DescribeSnapshots Without OwnerIds=['self'] Causes API Explosion (Type A/B)", severity: 'critical', detail: 'Omitting OwnerIds fetches tens of thousands of public AMIs/snapshots.', affectedFiles: ['ebs_snapshots.json'], affectedTabs: ['EBS & File Storage'] },
    { id: 'aws-t3', number: 3, title: 'Running s3:ListObjectsV2 to Measure Bucket Size (Type A)', severity: 'warning', detail: 'ListBuckets returns names only; use CloudWatch / S3 Storage Lens for bucket byte size.', affectedFiles: ['s3_buckets.json'], affectedTabs: ['S3 Object Storage'] },
    { id: 'aws-t4', number: 4, title: 'Zombie Available EBS Volumes & Legacy gp2/t2 Waste (Type D)', severity: 'warning', detail: 'Surface State==available EBS volumes and gp2->gp3 upgrade savings.', affectedFiles: ['ebs_volumes.json'], affectedTabs: ['EBS & File Storage'] },
    { id: 'aws-t5', number: 5, title: 'AWS RDS & EKS Extended Support Surcharges (Type D)', severity: 'critical', detail: 'Correlate rds.EngineVersion and eks.version against External Master DB surcharge dates.', affectedFiles: ['rds_instances.json', 'eks_clusters.json'], affectedTabs: ['Databases (RDS / Aurora)', 'Engine & Runtime EOL'] },
    { id: 'aws-t6', number: 6, title: 'Leading Zeros Dropped on 12-Digit Account IDs in Excel (Type C)', severity: 'warning', detail: 'Always format AWS AccountId strictly as Text.', affectedFiles: ['account_identity.json'], affectedTabs: ['Account Summary'] },
  ],
  objectModelNodes: [
    { id: 'acc', reportName: 'Account Summary', label: 'AWS Account (AccountId)', sourceFile: 'account_identity.json + regions.json', isHub: true, primaryKey: 'Account', minUseCase: 'infra', defaultX: 100, defaultY: 160 },
    { id: 'vpc', reportName: 'Networking & Security Groups', label: 'VPCs, SGs & ELBv2', sourceFile: 'vpcs.json + security_groups.json', primaryKey: 'VpcId', minUseCase: 'infra', defaultX: 380, defaultY: 60 },
    { id: 'ec2', reportName: 'EC2 Compute', label: 'EC2 Instances', sourceFile: 'ec2_instances.json', primaryKey: 'InstanceId', minUseCase: 'infra', defaultX: 380, defaultY: 200 },
    { id: 'ebs', reportName: 'EBS & File Storage', label: 'EBS, Snapshots & EFS', sourceFile: 'ebs_volumes.json', primaryKey: 'VolumeId', minUseCase: 'infra', defaultX: 680, defaultY: 200 },
    { id: 'rds', reportName: 'Databases (RDS / Aurora)', label: 'RDS / Aurora DBs', sourceFile: 'rds_instances.json', primaryKey: 'DBInstanceIdentifier', minUseCase: 'infra', defaultX: 680, defaultY: 60 },
    { id: 's3', reportName: 'S3 Object Storage', label: 'S3 Buckets', sourceFile: 's3_buckets.json', primaryKey: 'Name', minUseCase: 'infra', defaultX: 100, defaultY: 340 },
    { id: 'iam', reportName: 'IAM & Security', label: 'IAM Users & Roles', sourceFile: 'iam_users.json + iam_roles.json', primaryKey: 'UserName', minUseCase: 'infra', defaultX: 380, defaultY: 340 },
    { id: 'eol', reportName: 'Engine & Runtime EOL', label: 'External Extended Support DB', sourceFile: 'External Master DB', isExternal: true, primaryKey: 'EngineVersion / eks.version', minUseCase: 'infra', defaultX: 680, defaultY: 340 },
  ],
  objectModelEdges: [
    { id: 'aws-e1', source: 'acc', target: 'vpc', joinKey: 'AccountId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'aws-e2', source: 'acc', target: 's3', joinKey: 'AccountId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'aws-e3', source: 'acc', target: 'iam', joinKey: 'AccountId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'aws-e4', source: 'vpc', target: 'ec2', joinKey: 'VpcId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'aws-e5', source: 'vpc', target: 'rds', joinKey: 'VpcId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'aws-e6', source: 'ec2', target: 'ebs', joinKey: 'AttachedInstanceId', cardinality: '1:N', minUseCase: 'infra' },
    { id: 'aws-e7', source: 'rds', target: 'eol', joinKey: 'EngineVersion', cardinality: '1:1', style: 'dashed', minUseCase: 'infra' },
  ],
};

export default awsCloudBlueprint;
