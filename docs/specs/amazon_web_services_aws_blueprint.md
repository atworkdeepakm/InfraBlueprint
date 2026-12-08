# Device Blueprint: Amazon Web Services (AWS — Multi-Region Cloud Infrastructure)

> **Schema Version:** `1.0` | **Blueprint ID:** `aws-cloud-infrastructure` | **Domain:** `Cloud, Identity & CMDB`
>
> **Verification Status:** `official-verified` *(AWS Documentation — AWS CLI v2 & Boto3 API Reference, AWS Managed Policies `ReadOnlyAccess`, AWS Organizations & STS `AssumeRole`, AWS EKS/RDS Extended Support Lifecycle — verified Dec 2026)*
>
> **Scope:** Single AWS Account *(with Optional AWS Organizations Multi-Account `AssumeRole` Loop — Pre-Parsing Collection Blueprint; Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs & Account ID `123456789012`)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Cloud, Identity & CMDB`
* **Step 2 — Brand:** `Amazon Web Services (AWS)`
* **Step 3 — Deployment / Account Topology:**
  1. **Single Standalone AWS Account:** Individual production/dev account queried directly via IAM Role or IAM Identity Center (SSO) temporary credentials.
  2. **AWS Organizations (Multi-Account Landing Zone / Control Tower):** Management/Audit account assuming a read-only cross-account role (`sts:AssumeRole` with `ExternalId`) into every member account.
  3. **AWS GovCloud (US) / AWS China (Sovereign Partitions):** Isolated partitions (`aws-us-gov`, `aws-cn`) using partition-specific endpoints (`*.amazonaws.com` vs `*.amazonaws.com.cn`).

* **Step 4 — Cloud Partition / API Track (Canonical Base + Version Deltas):**

| Partition / Track | Status (Dec 2026) | API / Endpoint Partition | Auth Mechanism | Version Delta / Lifecycle Notes |
| :--- | :--- | :--- | :--- | :--- |
| **AWS Commercial (`aws`)** *(Canonical Base)* | **Current GA Evergreen** | `*.amazonaws.com` (SigV4 HTTPS 443) | IAM Identity Center (SSO) / `sts:AssumeRole` | Full regional & global API parity across EC2, EBS, S3, EFS, RDS, EKS, Lambda, VPC, ELBv2, IAM, and Cost Explorer. |
| **AWS GovCloud (`aws-us-gov`)** | **Active Sovereign** | `*.us-gov-west-1.amazonaws.com` / `us-gov-east-1` | Partition-scoped IAM Role / STS | Identical Boto3/CLI schemas; swap default region to `us-gov-west-1` and verify service availability per GovCloud region. |
| **Legacy Static IAM Access Keys** | **Discouraged Security Pattern** | Same as Commercial | `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` | **Amber Security Alert:** Avoid long-lived IAM user access keys; prefer short-lived **STS `AssumeRole`** or **IAM Identity Center (SSO)** sessions. |

* **Step 5 — Ranked Collection Methods:**
  1. **`#1 AWS SDK for Python (boto3 — HTTPS TCP 443)`** — *Preferred & most reliable for multi-region loops, automatic paginators, and cross-account `sts:AssumeRole`.* -> `mode: two-file-script`, `language: python` **ONLY**.
  2. **`#2 AWS CLI v2 (Bash — HTTPS TCP 443)`** — *Universal fallback for quick single-account or jump-host runs where `aws` CLI v2 is already configured.* -> `mode: two-file-script`, `language: bash` **ONLY**.
  3. **`#3 AWS Management Console / AWS Config / Cost Explorer (Web UI)`** — *Manual visual verification & CSV export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `amazon`
* **`cpeProduct`:** `aws_cloud` *(Track managed service engine versions: `rds_mysql`, `rds_postgresql`, `rds_sqlserver`, `eks_kubernetes`, `lambda_runtime`)*
* **`endoflifeSlug`:** `amazon-eks` *(and `amazon-rds-postgresql`, `amazon-rds-mysql` on `endoflife.date`)*
* **Device-Collected vs. External Master DB Separation:**
  * *Collected from AWS:* `account.Account`, `ec2[].InstanceType`, `ebs[].VolumeType`, `rds[].Engine` + `EngineVersion`, `eks[].version`, `lambda[].Runtime`.
  * *Joined from External Master DB:* AWS EKS & RDS Standard Support vs. **Extended Support** surcharge dates, EC2 Previous-Generation Instance Type flags (`m4`/`c4`/`t2`), Lambda Runtime Deprecation dates.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (AWS Regional & Global APIs — What We Query):**
  * **Global Services (`us-east-1`):** AWS IAM (Users, Roles, Policies, MFA), AWS Organizations (Account List), S3 Bucket Directory (`ListBuckets`), Route 53 Hosted Zones, and Cost Explorer (`ce`).
  * **Regional Services (Looped Across Every Enabled Region):** EC2 Compute, EBS Block Storage, EFS File Storage, RDS Databases, EKS Kubernetes Clusters, Lambda Functions, VPC Networking, Security Groups, NAT Gateways, and Elastic Load Balancers (ALB/NLB).
* **Data Plane (Customer Workloads & Data — Never Touched by Collector):**
  * Guest OS inside EC2 instances, data objects inside S3 buckets, rows inside RDS databases, and application traffic traversing ALB/NLB/NAT Gateways.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```text
[ TOP — COLLECTION & IAM AUTHENTICATION PLANE ]
  Collector Jump Host (Python boto3 / Bash AWS CLI v2)
        │  HTTPS TCP 443 (AWS SigV4 — ReadOnlyAccess Role / STS AssumeRole)
        ▼
  AWS STS & IAM Control Plane (Global — us-east-1)
    ├── Account Identity (Account ID, Alias, Organizations Member List)
    ├── IAM Hygiene (Users, MFA Status, Access Key Age, Roles)
    └── Global Inventory (S3 Buckets, Route 53, Cost Explorer)

[ MIDDLE — REGIONAL NETWORKING & COMPUTE PLANE (LOOPED PER ENABLED REGION) ]
  Enabled AWS Regions (us-east-1, us-west-2, eu-west-1, ...)
    ├── VPCs ──► Subnets, Route Tables, NAT Gateways, VPN / Transit Gateways
    ├── Security Groups (Ingress 0.0.0.0/0 Audit) & Load Balancers (ALB / NLB)
    └── Compute: EC2 Instances (Type, State, Private/Public IP) | EKS Clusters | Lambda Functions

[ BOTTOM — REGIONAL STORAGE & DATABASE DATA PLANE ]
  Block & File Storage                               |   Managed Databases
    ├── EBS Volumes (gp3/gp2/io2 — Attached vs Zombie)     ├── RDS Instances & Aurora Clusters
    ├── EBS Snapshots (Age & Bloat)                        └── Engine & Version (Extended Support Risk)
    └── EFS File Systems & S3 Bucket Metrics (CloudWatch)
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: AWS SDK for Python (`boto3` — Preferred, HTTPS TCP 443)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://<service>.<region>.amazonaws.com` *(Outbound HTTPS only)*
  * **Required Port:** `HTTPS TCP 443` *(Outbound only from Collector Jump Host)*
  * **Least-Privilege Role:** AWS Managed Policy **`ReadOnlyAccess`** (`arn:aws:iam::aws:policy/ReadOnlyAccess`) attached to a dedicated IAM Role (or `ViewOnlyAccess` + `SecurityAudit` if S3 object-read must be explicitly excluded)
  * **Auth Mechanism:** AWS Signature Version 4 (`SigV4`) via **IAM Identity Center (SSO)**, **EC2 Instance Profile**, or **`sts:AssumeRole`** temporary credentials *(zero static keys)*

#### Client Onboarding Steps (AWS IAM Console — ~3 Minutes)

1. Sign into the **AWS Management Console** as an IAM Administrator.
2. Navigate to **IAM → Roles → Create role**.
3. Select **Trusted entity type**: **AWS account** (enter the collector's AWS Account ID and check **Require external ID** for cross-account security) — or use **IAM Identity Center (SSO)** permission set.
4. Attach the AWS Managed Policy **`ReadOnlyAccess`** *(Note: If the client wants zero S3 `GetObject` capability, attach **`ViewOnlyAccess`** + **`SecurityAudit`** instead, or attach an inline Deny on `s3:GetObject`)*.
5. Name the role `InfraCollector-ReadOnlyRole` and click **Create role**. Copy the **Role ARN** (`arn:aws:iam::123456789012:role/InfraCollector-ReadOnlyRole`).

#### 1-Minute Verification Test (`aws` CLI / Python)

```bash
# 1. Verify active caller identity & Account ID
aws sts get-caller-identity

# 2. Verify enabled regions (expects JSON list of Regions)
aws ec2 describe-regions --query "Regions[].RegionName" --output json
```

### Method #2: AWS CLI v2 Fallback (`Bash` ONLY — HTTPS TCP 443)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** AWS Regional/Global Endpoints (`*.amazonaws.com`)
  * **Required Port:** `HTTPS TCP 443`
  * **Least-Privilege Role:** `ReadOnlyAccess` (via `aws sso login` or `AWS_PROFILE`)
  * **Auth Mechanism:** `AWS_PROFILE` / `STS` temporary credentials

* **1-Minute Test:** `aws sts get-caller-identity && aws ec2 describe-instances --region us-east-1 --max-results 5`

### Method #3: AWS Management Console / AWS Config (Manual Runbook)

* **4-Column Prerequisites Strip:**
  * **Target Endpoint:** `https://console.aws.amazon.com`
  * **Required Port:** `HTTPS TCP 443`
  * **Least-Privilege Role:** `ReadOnlyAccess`
  * **Auth Mechanism:** Browser SSO / MFA Login

* **Manual Runbook Checklist:** Export CSV views from **EC2 → Instances / Volumes**, **RDS → Databases**, **S3 → Buckets**, **VPC → Your VPCs**, and **Billing → Cost Explorer**.

### Official Documentation Links

* **AWS Boto3 Python SDK Reference:** `https://boto3.amazonaws.com/v1/documentation/api/latest/index.html`
* **AWS CLI v2 Command Reference:** `https://awscli.amazonaws.com/v2/documentation/api/latest/index.html`
* **AWS Managed Policy — `ReadOnlyAccess`:** `https://docs.aws.amazon.com/aws-managed-policy/latest/reference/ReadOnlyAccess.html`
* **AWS EKS & RDS Extended Support Lifecycle:** `https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html`

## 4. Verified API Operations, Pagination & Unit Semantics

### Regional Loop & Pagination Rules

* **Mandatory Regional Loop:** Call `ec2:DescribeRegions` first (`Filters=[{'Name':'opt-in-status','Values':['opt-in-not-required','opted-in']}]`) and loop every regional API call across all returned regions, tagging every record with `Region` and `AccountId`.
* **Automatic Pagination:** Always use `client.get_paginator('<operation>')` in `boto3` (or AWS CLI v2 built-in pagination) so accounts with 1,000+ EC2 instances, EBS volumes, or snapshots are never truncated.

### Verified AWS Read-Only API Operations (17 Core Operations)

| # | Scope | Output File | AWS Service & API Operation | Feeds Report Sheet(s) | Scope / Notes |
| :---: | :---: | :--- | :--- | :--- | :--- |
| 1 | Global | `account_identity.json` | `sts:GetCallerIdentity` + `iam:ListAccountAliases` | Account Summary | `Account` (12-digit ID), `Arn`, `AccountAliases[]` |
| 2 | Global | `regions.json` | `ec2:DescribeRegions` | Account Summary | Enabled regions driving all regional loops |
| 3 | Regional | `ec2_instances.json` | `ec2:DescribeInstances` | EC2 Compute | `InstanceId`, `InstanceType`, `State.Name`, `PlatformDetails`, `VpcId`, `SubnetId`, `PrivateIpAddress`, `PublicIpAddress`, `LaunchTime`, `Tags[]` |
| 4 | Regional | `ebs_volumes.json` | `ec2:DescribeVolumes` | EBS & File Storage | `VolumeId`, `VolumeType` (`gp3`/`gp2`/`io2`), `Size` (**GiB**), `Iops`, `Encrypted`, `State` (`in-use`/`available`), `Attachments[].InstanceId` |
| 5 | Regional | `ebs_snapshots.json` | `ec2:DescribeSnapshots` (`OwnerIds=['self']`) | EBS & File Storage | `SnapshotId`, `VolumeId`, `VolumeSize` (GiB), `StartTime`, `Encrypted`, `StorageTier` *(CRITICAL: filter `OwnerIds=['self']`!)* |
| 6 | Global | `s3_buckets.json` | `s3:ListBuckets` + `s3:GetBucketLocation` + `s3:GetPublicAccessBlock` | S3 Object Storage | `Name`, `CreationDate`, `Region`, `PublicAccessBlockConfiguration` |
| 7 | Regional | `efs_filesystems.json` | `efs:DescribeFileSystems` | EBS & File Storage | `FileSystemId`, `Name`, `SizeInBytes.Value` (**Bytes**), `PerformanceMode`, `Encrypted`, `LifeCycleState` |
| 8 | Regional | `rds_instances.json` | `rds:DescribeDBInstances` | Databases (RDS / Aurora) | `DBInstanceIdentifier`, `DBInstanceClass`, `Engine`, `EngineVersion`, `AllocatedStorage` (**GiB**), `MultiAZ`, `PubliclyAccessible`, `StorageEncrypted`, `DBInstanceStatus` |
| 9 | Regional | `eks_clusters.json` | `eks:ListClusters` + `eks:DescribeCluster` | Containers & Serverless | `name`, `version` (K8s version), `status`, `platformVersion`, `endpoint`, `resourcesVpcConfig.vpcId` |
| 10 | Regional | `lambda_functions.json` | `lambda:ListFunctions` | Containers & Serverless | `FunctionName`, `Runtime`, `MemorySize` (MB), `Timeout`, `CodeSize` (Bytes), `LastModified` |
| 11 | Regional | `vpcs.json` | `ec2:DescribeVpcs` + `ec2:DescribeSubnets` | Networking & Security Groups | `VpcId`, `CidrBlock`, `IsDefault`, `State`; `SubnetId`, `AvailabilityZone`, `CidrBlock`, `AvailableIpAddressCount` |
| 12 | Regional | `security_groups.json` | `ec2:DescribeSecurityGroups` | Networking & Security Groups | `GroupId`, `GroupName`, `VpcId`, `IpPermissions[]` (flags `0.0.0.0/0` on SSH `22` / RDP `3389`!) |
| 13 | Regional | `load_balancers.json` | `elbv2:DescribeLoadBalancers` | Networking & Security Groups | `LoadBalancerArn`, `LoadBalancerName`, `Type` (`application`/`network`), `Scheme` (`internet-facing`/`internal`), `DNSName`, `VpcId`, `State.Code` |
| 14 | Regional | `nat_gateways.json` | `ec2:DescribeNatGateways` + `ec2:DescribeVpnConnections` | Networking & Security Groups | `NatGatewayId`, `VpcId`, `State`, `ConnectivityType`; Site-to-Site VPN `VpnConnectionId`, `State` |
| 15 | Global | `iam_users.json` | `iam:ListUsers` + `iam:ListMFADevices` + `iam:ListAccessKeys` | IAM & Security | `UserName`, `UserId`, `CreateDate`, `PasswordLastUsed`, `MfaEnabled`, `ActiveAccessKeys[]` |
| 16 | Global | `iam_roles.json` | `iam:ListRoles` | IAM & Security | `RoleName`, `RoleId`, `Arn`, `CreateDate`, `RoleLastUsed.LastUsedDate` |
| 17 | Global | `cost_summary_30d.json` | `ce:GetCostAndUsage` *(Last 30 days grouped by `SERVICE`)* | FinOps & Cost *(Optional)* | Monthly spend by AWS service (`UnblendedCost`) — handle `AccessDeniedException` gracefully if Cost Explorer disabled |

### Unit Semantics Reference

* **EBS & RDS Storage (`ebs[].Size`, `rds[].AllocatedStorage`):** Returned in **GiB** (integers).
* **EFS Storage (`efs[].SizeInBytes.Value`):** Returned in raw **Bytes** (64-bit integer; divide by $1024^3$ for GiB).
* **Lambda Memory (`MemorySize`):** Returned in **MB**.
* **Timestamps:** ISO-8601 UTC strings (`2026-12-05T10:15:00Z`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official AWS Boto3 / CLI v2 JSON schemas using Account ID `123456789012` and RFC 5737 test IP `192.0.2.55`.

### `ec2_instances.json` (`ec2:DescribeInstances` — Normalized Per-Region Array)

```json
[
  {
    "AccountId": "123456789012",
    "Region": "us-east-1",
    "InstanceId": "i-0a1b2c3d4e5f60001",
    "Name": "APP-WEB-PROD-01",
    "InstanceType": "m6i.xlarge",
    "State": "running",
    "PlatformDetails": "Linux/UNIX",
    "VpcId": "vpc-0123456789abcdef0",
    "SubnetId": "subnet-0123456789abcdef1",
    "PrivateIpAddress": "10.10.1.25",
    "PublicIpAddress": null,
    "LaunchTime": "2026-08-14T06:00:00Z"
  }
]
```

### `ebs_volumes.json` (`ec2:DescribeVolumes` — Showing Attached + Zombie Unattached Volume)

```json
[
  {
    "AccountId": "123456789012",
    "Region": "us-east-1",
    "VolumeId": "vol-0123456789abcdef0",
    "VolumeType": "gp3",
    "SizeGiB": 500,
    "Iops": 3000,
    "Encrypted": true,
    "State": "in-use",
    "AttachedInstanceId": "i-0a1b2c3d4e5f60001"
  },
  {
    "AccountId": "123456789012",
    "Region": "us-east-1",
    "VolumeId": "vol-0123456789abcdef9",
    "VolumeType": "gp2",
    "SizeGiB": 250,
    "Iops": 750,
    "Encrypted": false,
    "State": "available",
    "AttachedInstanceId": null
  }
]
```

### Edge Case — `error_access_denied_ce.json` (Expected `AccessDeniedException` If Cost Explorer Is Not Enabled)

```json
{
  "Error": {
    "Code": "AccessDeniedException",
    "Message": "User is not authorized to perform: ce:GetCostAndUsage"
  }
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    ACC(("Account Summary\n[PK: AccountId]\naccount_identity.json + regions.json"))
    IAM(("IAM & Security\n[FK: AccountId]\niam_users.json + iam_roles.json"))
    S3(("S3 Object Storage\n[PK: Name / FK: AccountId]\ns3_buckets.json"))
    FIN(("FinOps & Cost\n[FK: AccountId]\ncost_summary_30d.json"))
    EOL(("Engine & Runtime EOL\n[Master DB: EngineVersion + EKS Version]"))

    VPC(("VPCs & Subnets\n[PK: VpcId / FK: Region]\nvpcs.json + nat_gateways.json"))
    SG(("Security Groups & ELB\n[PK: GroupId / ARN / FK: VpcId]\nsecurity_groups.json + load_balancers.json"))
    EC2(("EC2 Compute\n[PK: InstanceId / FK: VpcId]\nec2_instances.json"))
    EBS(("EBS Volumes & Snapshots\n[PK: VolumeId / FK: InstanceId]\nebs_volumes.json + ebs_snapshots.json"))
    RDS(("Databases RDS/Aurora\n[PK: DBInstanceIdentifier / FK: VpcId]\nrds_instances.json"))
    EKS(("Containers & Serverless\n[PK: ClusterName / FunctionName]\neks_clusters.json + lambda_functions.json"))

    ACC -->|AccountId| IAM
    ACC -->|AccountId| S3
    ACC -->|AccountId| FIN
    ACC -->|AccountId| VPC
    VPC -->|VpcId| SG
    VPC -->|VpcId| EC2
    VPC -->|VpcId| RDS
    VPC -->|VpcId| EKS
    EC2 -->|AttachedInstanceId| EBS
    RDS -.->|EngineVersion| EOL
    EKS -.->|version| EOL
```

**Core Join Keys:**

* `account_identity.Account` (`AccountId`) → Root Hub Key across all sheets.
* `vpcs.VpcId` ↔ `ec2_instances.VpcId` ↔ `rds_instances.VpcId` ↔ `security_groups.VpcId` ↔ `load_balancers.VpcId`.
* `ec2_instances.InstanceId` ↔ `ebs_volumes.Attachments[].InstanceId`.
* `ebs_volumes.VolumeId` ↔ `ebs_snapshots.VolumeId`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Account Summary | Identity | AWS Account ID | `Account` | `account_identity.json` | Text (12-Digit) | `[WHAT]` Unique 12-digit AWS account ID `[WHY]` Primary cloud root identifier `[RULE]` Direct string (preserve leading zeros!) | — |
| Account Summary | Summary Counts | Total EC2 Instances | `length` | `ec2_instances.json` | Count | `[WHAT]` Total EC2 VMs across all enabled regions `[WHY]` Cloud compute footprint `[RULE]` Row count of `ec2_instances.json` | EC2 Compute |
| Account Summary | Summary Counts | Total S3 Buckets | `length` | `s3_buckets.json` | Count | `[WHAT]` Total S3 object buckets in account `[WHY]` Cloud object storage footprint `[RULE]` Row count of `s3_buckets.json` | S3 Object Storage |
| EC2 Compute | Identity | Instance ID | `[].InstanceId` | `ec2_instances.json` | Text | `[WHAT]` Unique EC2 instance ID (`i-...`) `[WHY]` Primary compute join key `[RULE]` Direct string | EBS & File Storage |
| EC2 Compute | Identity | Region | `[].Region` | `ec2_instances.json` | Text | `[WHAT]` AWS Region (`us-east-1`) `[WHY]` Data residency & DR mapping `[RULE]` Direct string | — |
| EC2 Compute | Sizing | Instance Type | `[].InstanceType` | `ec2_instances.json` | Text | `[WHAT]` EC2 SKU (`m6i.xlarge`, `t2.large`) `[WHY]` FinOps modernization (flag legacy `t2`/`m4`/`c4`) `[RULE]` Direct string | Engine & Runtime EOL |
| EC2 Compute | State | Instance State | `[].State` | `ec2_instances.json` | Status | `[WHAT]` `running` / `stopped` `[WHY]` Identifies stopped instances still paying for EBS `[RULE]` Direct enum | — |
| EBS & File Storage | Volume | Volume Type | `[].VolumeType` | `ebs_volumes.json` | Text | `[WHAT]` `gp3` / `gp2` / `io2` / `st1` `[WHY]` Flags legacy `gp2` volumes (instant ~20% savings migrating to `gp3`) `[RULE]` Direct string | — |
| EBS & File Storage | Capacity | Volume Size (GiB) | `[].SizeGiB` | `ebs_volumes.json` | GiB (Raw) | `[WHAT]` Provisioned EBS volume capacity `[WHY]` Cloud block storage sizing `[RULE]` Direct integer GiB | — |
| EBS & File Storage | FinOps | Volume State | `[].State` | `ebs_volumes.json` | Status | `[WHAT]` `in-use` vs `available` `[WHY]` `available` = Unattached "Zombie" EBS volume wasting money `[RULE]` Direct enum | — |
| EBS & File Storage | Security | EBS Encrypted | `[].Encrypted` | `ebs_volumes.json` | Boolean | `[WHAT]` At-rest KMS encryption flag `[WHY]` Cloud security compliance audit `[RULE]` Direct boolean | — |
| S3 Object Storage | Identity | Bucket Name | `[].Name` | `s3_buckets.json` | Text | `[WHAT]` Globally unique S3 bucket name `[WHY]` Object storage inventory `[RULE]` Direct string | — |
| S3 Object Storage | Security | Block Public Access | `[].PublicAccessBlockConfiguration.BlockPublicAcls` | `s3_buckets.json` | Boolean | `[WHAT]` Whether public ACLs are blocked `[WHY]` #1 cloud data-leak security check `[RULE]` Direct boolean | — |
| Databases (RDS / Aurora) | Identity | DB Identifier | `[].DBInstanceIdentifier` | `rds_instances.json` | Text | `[WHAT]` RDS instance name `[WHY]` Managed database inventory `[RULE]` Direct string | — |
| Databases (RDS / Aurora) | Lifecycle | Engine & Version | `[].EngineVersion` | `rds_instances.json` | Text | `[WHAT]` Database engine version (`15.4`, `8.0.35`) `[WHY]` Flags AWS **RDS Extended Support** surcharge risk `[RULE]` Join on `Engine` + `EngineVersion` | Engine & Runtime EOL |
| Databases (RDS / Aurora) | Security | Publicly Accessible | `[].PubliclyAccessible` | `rds_instances.json` | Boolean | `[WHAT]` Whether DB has public DNS/IP `[WHY]` High-severity security finding if `true` `[RULE]` Direct boolean | — |
| Containers & Serverless | EKS | Kubernetes Version | `[].version` | `eks_clusters.json` | Text | `[WHAT]` EKS cluster K8s version (`1.31`, `1.29`) `[WHY]` Flags AWS **EKS Extended Support** surcharge risk `[RULE]` Direct string | Engine & Runtime EOL |
| Networking & Security Groups | Network | VPC CIDR Block | `[].CidrBlock` | `vpcs.json` | CIDR | `[WHAT]` Primary IPv4 CIDR of VPC `[WHY]` Hybrid VPN / Direct Connect IP overlap check `[RULE]` Direct string | — |
| IAM & Security | Hygiene | User MFA Enabled | `[].MfaEnabled` | `iam_users.json` | Boolean | `[WHAT]` Whether IAM user has an MFA device `[WHY]` Core cloud identity security control `[RULE]` `len(MFADevices) > 0` | — |
| Engine & Runtime EOL | Lifecycle *(External DB)* | Extended Support Surcharge Date | *External Master DB* | `External Master DB` | Date | `[WHAT]` Date AWS begins charging Extended Support fees `[WHY]` Prevents surprise FinOps bills on aging EKS/RDS `[RULE]` Join on `EngineVersion` / `eks.version` | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: AWS SDK for Python (`boto3` — `Python 3` ONLY)

* **File 1 (`aws_services.txt`):** Dynamically synced to selected report sheets (`scope|output_filename|service_key|optional_bool`):

```text
global|account_identity.json|ACCOUNT_ID|false
global|regions.json|REGIONS|false
regional|ec2_instances.json|EC2_INSTANCES|false
regional|ebs_volumes.json|EBS_VOLUMES|false
regional|ebs_snapshots.json|EBS_SNAPSHOTS|false
global|s3_buckets.json|S3_BUCKETS|false
regional|efs_filesystems.json|EFS_FS|true
regional|rds_instances.json|RDS_INSTANCES|false
regional|eks_clusters.json|EKS_CLUSTERS|true
regional|lambda_functions.json|LAMBDA_FUNCTIONS|true
regional|vpcs.json|VPCS_SUBNETS|false
regional|security_groups.json|SECURITY_GROUPS|false
regional|load_balancers.json|ELBV2|true
regional|nat_gateways.json|NAT_VPN|true
global|iam_users.json|IAM_USERS|false
global|iam_roles.json|IAM_ROLES|false
global|cost_summary_30d.json|COST_EXPLORER_30D|true
```

* **File 2 (`collect_aws_boto3.py`):**
  * Uses `boto3` + Python stdlib (`json`, `zipfile`, `datetime`).
  * CLI flags: `--profile <AWS_PROFILE>`, `--role-arn <ARN>` *(optional cross-account `AssumeRole`)*, `--external-id <ID>`, `--services aws_services.txt`, `--test` *(calls `sts:GetCallerIdentity` + `ec2:DescribeRegions` only)*.
  * Loops all enabled regions automatically for `regional` entries, uses `boto3` paginators everywhere, passes `OwnerIds=['self']` on `DescribeSnapshots`, logs `AccessDeniedException` on optional services (like Cost Explorer) cleanly into `collection_manifest.json`, writes UTC `collection-date.json`, and zips all outputs into `aws_raw_<account_id>_<timestamp>.zip`.

### Method #2: AWS CLI v2 Fallback (`Bash` ONLY)

* **File 1 (`aws_cli_commands.txt`):** `scope|output_filename|aws_cli_command`.
* **File 2 (`collect_aws_cli.sh`):** Loops global commands once and regional commands across `aws ec2 describe-regions`, saving JSON outputs and zipping the pack.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| :---: | :--- | :--- | :--- |
| **1** | **Type A** *(Region Scope)* | **Querying Only `us-east-1` Silently Misses All Other Regions** | EC2, EBS, RDS, VPC, EKS, and ELBv2 are strictly regional. Always query `ec2:DescribeRegions` first and loop every enabled region. |
| **2** | **Type A / B** *(Snapshot Explosion)* | **Calling `ec2:DescribeSnapshots` Without `OwnerIds=['self']`** | Omitting `OwnerIds=['self']` returns **tens of thousands of public AWS/community AMIs and snapshots**, causing timeouts and multi-GB JSON files! |
| **3** | **Type A** *(S3 Sizing)* | **Running `s3:ListObjectsV2` to Calculate Bucket Size** | `s3:ListBuckets` returns names/dates only. Never list objects inside large buckets (costs money and takes hours) — use CloudWatch `BucketSizeBytes` or S3 Storage Lens for bucket sizes. |
| **4** | **Type D** *(FinOps)* | **Unattached (`available`) EBS Volumes & Legacy `gp2` / `t2` Waste** | Stopped EC2 instances and deleted instances often leave `State == "available"` EBS volumes billing monthly. Always surface unattached EBS volumes and `gp2` -> `gp3` candidates. |
| **5** | **Type D** *(FinOps / Lifecycle)* | **AWS EKS & RDS Extended Support Surcharges** | AWS automatically bills steep hourly **Extended Support** surcharges on aging EKS Kubernetes and RDS database engine versions. Always correlate `eks.version` and `rds.EngineVersion` against the External Master DB. |
| **6** | **Type C** *(Data Types)* | **Leading Zeros Dropped on 12-Digit AWS Account IDs in Excel** | Account IDs like `012345678901` get truncated to `12345678901` if treated as integers. Always store and export `AccountId` as a **Text string**. |