# Device Blueprint: Active Directory Domain Services (AD DS — Windows Server 2025 / 2022 / 2019 / 2016)

> **Schema Version:** `1.0` | **Blueprint ID:** `microsoft-active-directory` | **Domain:** `Identity & Directory Services`
>
> **Verification Status:** `official-verified` *(Microsoft Learn — ActiveDirectory PowerShell Module, GroupPolicy Module, ADWS & LDAP Architecture, Microsoft Fixed Lifecycle Policy — verified Dec 2026)*
>
> **Scope:** Single Active Directory Forest / Domain *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Identity & Directory Services`

* **Step 2 — Brand:** `Microsoft`

* **Step 3 — Device Model / Deployment Topology:**

  1. **Single-Forest, Single-Domain AD DS:** Most common SMB & mid-market topology (2+ Domain Controllers across 1+ AD Sites).

  2. **Multi-Domain / Multi-Forest AD DS (With Trusts):** Enterprise topology with Parent/Child domains, Tree-Root domains, or Forest/External Trusts. *(Note: Run domain-scoped queries per domain or target Global Catalog `TCP 3268/3269`.)*

  3. **Hybrid Identity (AD DS + Microsoft Entra Connect / Cloud Sync):** On-premises AD DS synchronizing users, groups, and password hashes to Microsoft Entra ID / M365.

* **Step 4 — OS / Functional Level Track (Canonical Base + Version Deltas):**

| Version / Functional Level Track | Status (Dec 2026) | Forest / Domain Functional Level | DC OS Support | Version Delta / Lifecycle Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| **Windows Server 2025 AD DS** *(Canonical Base)* | **Current Flagship** | `Windows2025Forest` / `Windows2025Domain` | Windows Server 2025 DCs | Mainstream Support ends **Nov 13, 2029**; Extended Support **Oct 10, 2034**. Introduces 32k DB page size, delegated Managed Service Accounts (`dMSA`), and Kerberos AES-SHA256. | 
| **Windows Server 2022 AD DS** | **Active Enterprise** | `Windows2016Forest` / `Windows2016Domain` *(no new FL)* | Windows Server 2022 DCs | Extended Support ends **Oct 14, 2031**. Full `ActiveDirectory` PowerShell & ADWS (`:9389`) parity with 2025. | 
| **Windows Server 2019 AD DS** | **Extended Support** | `Windows2016Forest` / `Windows2016Domain` *(no new FL)* | Windows Server 2019 DCs | Extended Support ends **Jan 9, 2029**. Identical core `Get-AD*` cmdlets. | 
| **Windows Server 2016 AD DS** | **Imminent EOL (Jan 12, 2027)** | `Windows2016Forest` / `Windows2016Domain` | Windows Server 2016 DCs | **Red Lifecycle Alert:** Extended Support ends **January 12, 2027**. Flag any 2016 Domain Controllers immediately for OS upgrade/demotion. | 
| **Windows Server 2012 R2 & Older** | **End of Life (EOL)** | `Windows2012R2Forest` / `Windows2008R2Forest` | Legacy DCs | **Red Lifecycle Alert:** Past Extended Support. Often lacks AD Recycle Bin or still uses legacy FRS instead of DFSR for SYSVOL replication. | 

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 PowerShell ActiveDirectory + GroupPolicy Modules (RSAT / ADWS TCP 9389)`** — *Preferred & authoritative method; runs read-only from any domain-joined jump host with RSAT installed using a standard `Domain User` account.* -> `mode: two-file-script`, `language: powershell` **ONLY**.

  2. **`#2 Native LDAP / LDAPS Fallback (.NET DirectorySearcher — TCP 389 / 636)`** — *Fallback when RSAT `ActiveDirectory` module is not installed or ADWS port `9389` is firewalled.* -> `mode: two-file-script`, `language: powershell` **ONLY**.

  3. **`#3 ADUC / ADAC / Sites & Services / GPMC (GUI)`** — *Manual visual verification & CSV list export only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `microsoft`

* **`cpeProduct`:** `windows_server`

* **`endoflifeSlug`:** `windows-server` *(on `endoflife.date`)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `ad_domain_controllers[].OperatingSystem`, `ad_domain_controllers[].OperatingSystemVersion`, `ad_forest.ForestMode`, `ad_domain.DomainMode`, `ad_computers[].OperatingSystem`.

  * *Joined from External Master DB:* Windows Server DC & Member Computer OS EOL Dates (`2016 -> Jan 12, 2027`), Critical AD/Kerberos/Netlogon CVEs.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Directory Services & Replication — What We Query):**

  * **Domain Controllers (DCs) & NTDS.dit Database:** Multi-master directory database replicated across DCs via **AD Sites & Site Links**, holding the **Forest Root**, **Domain Partition**, **Configuration Partition** (Sites, Subnets, Services), and **Schema Partition**.

  * **FSMO Roles (5 Operations Masters):** Schema Master & Domain Naming Master (Forest-wide); PDC Emulator, RID Master, and Infrastructure Master (Domain-wide).

  * **Query Services:** **Active Directory Web Services (`ADWS` on TCP 9389)** serves the PowerShell `ActiveDirectory` module; **LDAP/LDAPS (`TCP 389/636`)** and **Global Catalog (`TCP 3268/3269`)** serve direct LDAP queries.

* **Data Plane (Authentication & Policy Enforcement — Never Modified by Collector):**

  * **Kerberos (`TCP/UDP 88`) & NTLM:** Authenticates users, computers, and service accounts (SPNs, gMSA, dMSA).

  * **SYSVOL & Group Policy Objects (GPOs):** Distributed via DFSR (`SMB TCP 445`) to enforce security baselines and configurations across Organizational Units (OUs).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & DIRECTORY CONTROL PLANE ]
  Domain-Joined Jump Host (PowerShell RSAT — ActiveDirectory + GroupPolicy)
        │  ADWS TCP 9389 (Default)  OR  LDAP/LDAPS TCP 389/636 (Standard Domain User)
        ▼
  Active Directory Forest (corp.local — FFL: Windows2025Forest)
    ├── Domain Controllers (DC-01, DC-02 — FSMO Roles, Global Catalog, OS Version)
    ├── AD Sites, Subnets & Site Links (Replication Topology & Health)
    └── Forest / Domain Trusts & AD Optional Features (AD Recycle Bin)

[ MIDDLE — GOVERNANCE & SECURITY BOUNDARIES ]
  Organizational Units (OUs) ◄──► Group Policy Objects (GPOs & Links)
    ├── Default & Fine-Grained Password Policies (FGPP)
    └── Privileged Security Groups (Domain Admins, Enterprise Admins, Schema Admins)

[ BOTTOM — DIRECTORY OBJECTS & IDENTITIES ]
  Users (Active / Stale / PasswordNeverExpires / SPNs / AdminCount)
    ├── Security & Distribution Groups (Nested Memberships)
    ├── Managed Service Accounts (gMSA / dMSA)
    └── Computers (Servers & Workstations — OS Version, LastLogonDate, Delegation)

```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: PowerShell `ActiveDirectory` + `GroupPolicy` Modules (Preferred — ADWS TCP 9389)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** Any healthy Domain Controller (auto-discovered via DNS SRV or explicit `-Server <DC_FQDN>`)

  * **Required Port:** `ADWS TCP 9389` *(+ `TCP 389/445` for `Get-GPO`)*

  * **Least-Privilege Role:** Standard **`Domain User`** *(Built-in read-only directory access — **NO Domain Admin required!** Note: Reading Fine-Grained Password Policies or Deleted Objects may require delegated read rights.)*

  * **Auth Mechanism:** Windows Integrated Auth (Kerberos) on a domain-joined jump host with RSAT installed

#### Client Onboarding Steps (Domain Jump Host — \~2 Minutes)

1. Provision a standard, unprivileged AD account (e.g., `CORP\svc_ad_ro`) belonging **only** to `Domain Users`.

2. On a domain-joined Windows workstation or jump server, confirm RSAT AD & GPO modules are installed:

   ```
   Get-Module -ListAvailable ActiveDirectory, GroupPolicy
   
   ```

   *(If missing on Windows Server: `Install-WindowsFeature RSAT-AD-PowerShell, GPMC`.)*

3. Confirm firewall rules permit **TCP 9389 (ADWS)** (and `TCP 389/445` for GPOs) from the jump host to at least one Domain Controller.

#### 1-Minute Verification Test (PowerShell)

```
Import-Module ActiveDirectory
Get-ADDomain | Select-Object DNSRoot, DomainMode, PDCEmulator
Get-ADDomainController -Filter * | Select-Object HostName, OperatingSystem, Site

```

*(Expects valid domain DNS root, functional level, PDC Emulator, and list of DCs with OS versions.)*

### Method #2: Native LDAP / LDAPS Fallback (`.NET DirectorySearcher` — TCP 389 / 636)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `<DC_FQDN>` (`LDAP://` or `LDAPS://`)

  * **Required Port:** `LDAP TCP 389` or `LDAPS TCP 636` *(Global Catalog `3268/3269`)*

  * **Least-Privilege Role:** Standard `Domain User`

  * **Auth Mechanism:** Windows Integrated Auth / Kerberos via `[adsisearcher]`

* **1-Minute Test:**
  `([adsisearcher]"(objectCategory=domain)").FindOne().Properties["distinguishedname"]`

### Method #3: ADUC / ADAC / GPMC (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** Domain-Joined Admin Workstation

  * **Required Port:** `TCP 389 / 445 / 9389`

  * **Least-Privilege Role:** Standard `Domain User`

  * **Auth Mechanism:** Interactive Windows Login

* **Manual Runbook Checklist:** Export Users, Computers, and Domain Controllers lists from ADUC (`dsa.msc`), and run a GPO summary report from GPMC (`gpmc.msc`).

### Official Documentation Links

* **Microsoft Learn — ActiveDirectory PowerShell Module:** `https://learn.microsoft.com/en-us/powershell/module/activedirectory/`

* **Microsoft Learn — GroupPolicy PowerShell Module:** `https://learn.microsoft.com/en-us/powershell/module/grouppolicy/`

* **Microsoft Learn — What's New in Active Directory Domain Services (Windows Server 2025):** `https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/whats-new-active-directory-domain-services`

## 4. Verified PowerShell Cmdlets, Attributes & Unit Semantics

### Explicit `-Properties` & Paging Rules

* **Mandatory `-Properties`:** `Get-ADUser`, `Get-ADComputer`, and `Get-ADGroup` only return ~10 minimal attributes by default. Always pass explicit `-Properties` lists (never `-Properties *` on 50,000+ user domains to avoid memory/ADWS timeouts).

* **Pagination:** Pass `-ResultPageSize 1000 -ResultSetSize $null` so ADWS pages cleanly across large estates without truncating results.

### Verified Read-Only PowerShell Cmdlets (16 Core Commands -> `.json` / `.csv`)

| \# | Output File | PowerShell Cmdlet / Query | Feeds Report Sheet(s) | Scope / Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| 1 | `ad_forest.json` | `Get-ADForest` | Forest & Domain Summary | `Name`, `ForestMode` (FFL), `Domains[]`, `RootDomain`, `SchemaMaster`, `DomainNamingMaster`, `Sites[]`, `UPNSuffixes[]` | 
| 2 | `ad_domain.json` | `Get-ADDomain` | Forest & Domain Summary | `DNSRoot`, `NetBIOSName`, `DomainMode` (DFL), `DomainSID`, `PDCEmulator`, `RIDMaster`, `InfrastructureMaster`, `DistinguishedName` | 
| 3 | `ad_domain_controllers.json` | `Get-ADDomainController -Filter *` | Domain Controllers, Vulnerabilities & EOL | `HostName`, `IPv4Address`, `Site`, `OperatingSystem`, `OperatingSystemVersion`, `IsGlobalCatalog`, `IsReadOnly` (RODC), `OperationMasterRoles[]`, `Enabled` | 
| 4 | `ad_trusts.json` | `Get-ADTrust -Filter *` | Trusts, Sites & Subnets | `Name`, `Target`, `Direction` (`Bidirectional`/`Inbound`/`Outbound`), `TrustType`, `ForestTransitive`, `SelectiveAuthentication`, `SIDFilteringQuarantined` | 
| 5 | `ad_sites_subnets.json` | `Get-ADReplicationSite -Filter *` & `Get-ADReplicationSubnet -Filter *` | Trusts, Sites & Subnets | Site `Name`, `Description`; Subnet `Name` (CIDR), `Site` (maps IP ranges to AD Sites) | 
| 6 | `ad_site_links.json` | `Get-ADReplicationSiteLink -Filter *` | Trusts, Sites & Subnets | `Name`, `SitesIncluded[]`, `Cost`, `ReplicationFrequencyInMinutes` | 
| 7 | `ad_ous.json` | `Get-ADOrganizationalUnit -Filter * -Properties Description, ProtectedFromAccidentalDeletion, LinkedGroupPolicyObjects` | OUs & Group Policies | `Name`, `DistinguishedName`, `ProtectedFromAccidentalDeletion`, `LinkedGroupPolicyObjects[]` | 
| 8 | `ad_users.json` | `Get-ADUser -Filter * -ResultPageSize 1000 -Properties DisplayName, UserPrincipalName, Mail, Department, Title, Enabled, LockedOut, LastLogonDate, PasswordLastSet, PasswordNeverExpires, PasswordNotRequired, CannotChangePassword, AccountExpirationDate, WhenCreated, AdminCount, ServicePrincipalName` | Users & Stale Accounts | Core user hygiene, stale account detection (`LastLogonDate`), Kerberoasting risk (`ServicePrincipalName` on user accounts), `AdminCount` | 
| 9 | `ad_computers.json` | `Get-ADComputer -Filter * -ResultPageSize 1000 -Properties OperatingSystem, OperatingSystemVersion, OperatingSystemServicePack, Enabled, LastLogonDate, IPv4Address, WhenCreated, Description, TrustedForDelegation, TrustedToAuthForDelegation` | Computers & OS Inventory, Vulnerabilities & EOL | Server vs Workstation OS inventory, stale computer objects, unconstrained delegation risk (`TrustedForDelegation`) | 
| 10 | `ad_groups.json` | `Get-ADGroup -Filter * -ResultPageSize 1000 -Properties GroupCategory, GroupScope, Description, ManagedBy, AdminCount, WhenCreated, Members` | Groups & Privileged Access | Group `Name`, `GroupCategory` (`Security`/`Distribution`), `GroupScope` (`DomainLocal`/`Global`/`Universal`), `MemberCount` (`$_.Members.Count` — avoids 5k cap!) | 
| 11 | `ad_privileged_members.json` | `Get-ADGroupMember -Identity <PrivGroup> -Recursive` *(looped over `Domain Admins`, `Enterprise Admins`, `Schema Admins`, `Administrators`, `Backup Operators`, `Account Operators`)* | Groups & Privileged Access | Exact recursive membership of Tier-0 privileged groups (`SamAccountName`, `ObjectClass`, `DistinguishedName`) | 
| 12 | `ad_service_accounts.json` | `Get-ADServiceAccount -Filter * -Properties Enabled, PrincipalsAllowedToRetrieveManagedPassword, ServicePrincipalNames, WhenCreated` | Users & Stale Accounts | Modern `gMSA` and `dMSA` (Windows Server 2025) service accounts | 
| 13 | `ad_password_policies.json` | `Get-ADDefaultDomainPasswordPolicy` & `Get-ADFineGrainedPasswordPolicy -Filter *` | Security & Policies | `MinPasswordLength`, `MaxPasswordAge`, `LockoutThreshold`, `ComplexityEnabled`, `ReversibleEncryptionEnabled` *(FGPP may require elevated read — handle gracefully)* | 
| 14 | `ad_optional_features.json` | `Get-ADOptionalFeature -Filter *` | Security & Policies | Checks whether **Recycle Bin Feature** (`EnabledScopes` non-empty) is enabled | 
| 15 | `ad_gpos.json` | `Get-GPO -All` *(from `GroupPolicy` module)* | OUs & Group Policies | `DisplayName`, `Id` (GUID), `GpoStatus` (`AllSettingsEnabled`/`AllSettingsDisabled`), `CreationTime`, `ModificationTime`, `WmiFilter` | 
| 16 | `ad_replication_health.csv` | `repadmin /showrepl * /csv` *(optional if `repadmin.exe` present)* | Domain Controllers | Live DC-to-DC replication status, `Number of Failures`, `Last Success Time`, `Last Failure Status` | 

### Unit Semantics Reference

* **Timestamps:** Always convert .NET `DateTime` objects (`LastLogonDate`, `PasswordLastSet`, `WhenCreated`) via `.ToUniversalTime().ToString("o")` into ISO-8601 UTC strings.

* **Password Age (`MaxPasswordAge`):** .NET `TimeSpan` — export `TotalDays` as integer/float days.

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Microsoft Active Directory PowerShell schemas using RFC 5737 test IP `192.0.2.220` and generic domain `corp.local`.

### `ad_domain.json` (`Get-ADDomain`)

```
{
  "DNSRoot": "corp.local",
  "NetBIOSName": "CORP",
  "DomainMode": "Windows2025Domain",
  "DomainSID": "S-1-5-21-1000000001-2000000002-3000000003",
  "PDCEmulator": "DC-PROD-01.corp.local",
  "RIDMaster": "DC-PROD-01.corp.local",
  "InfrastructureMaster": "DC-PROD-01.corp.local",
  "DistinguishedName": "DC=corp,DC=local"
}

```

### `ad_domain_controllers.json` (`Get-ADDomainController -Filter *`)

```
[
  {
    "HostName": "DC-PROD-01.corp.local",
    "IPv4Address": "192.0.2.220",
    "Site": "HQ-Primary",
    "OperatingSystem": "Windows Server 2025 Datacenter",
    "OperatingSystemVersion": "10.0 (26100)",
    "IsGlobalCatalog": true,
    "IsReadOnly": false,
    "OperationMasterRoles": ["PDCEmulator", "RIDMaster", "InfrastructureMaster", "SchemaMaster", "DomainNamingMaster"],
    "Enabled": true
  },
  {
    "HostName": "DC-DR-02.corp.local",
    "IPv4Address": "192.0.2.221",
    "Site": "DR-Secondary",
    "OperatingSystem": "Windows Server 2022 Datacenter",
    "OperatingSystemVersion": "10.0 (20348)",
    "IsGlobalCatalog": true,
    "IsReadOnly": false,
    "OperationMasterRoles": [],
    "Enabled": true
  }
]

```

### Edge Case — `empty_trusts.json` (Valid Empty Array on Single-Forest, Single-Domain Environment)

```
[]

```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```
flowchart LR
    FOR(("Forest & Domain\n[PK: DNSRoot / DomainSID]\nad_forest.json + ad_domain.json"))
    DC(("Domain Controllers\n[PK: HostName / FK: Site]\nad_domain_controllers.json"))
    SITE(("Trusts, Sites & Subnets\n[PK: SiteName / CIDR]\nad_sites_subnets.json + ad_trusts.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: OperatingSystem + Version]"))

    OU(("OUs & Group Policies\n[PK: DistinguishedName / GPO Id]\nad_ous.json + ad_gpos.json"))
    USR(("Users & Service Accounts\n[PK: ObjectGUID / SamAccountName]\nad_users.json + ad_service_accounts.json"))
    CMP(("Computers & OS\n[PK: ObjectGUID / DNSHostName]\nad_computers.json"))
    GRP(("Groups & Privileged Access\n[PK: ObjectGUID / GroupName]\nad_groups.json + ad_privileged_members.json"))
    SEC(("Security & Policies\n[FK: DNSRoot]\nad_password_policies.json + ad_optional_features.json"))

    FOR -->|DNSRoot| DC
    FOR -->|DNSRoot| SITE
    FOR -->|DNSRoot| OU
    FOR -->|DNSRoot| SEC
    SITE -->|Site| DC
    DC -.->|OperatingSystem| EOL
    CMP -.->|OperatingSystem| EOL
    OU -->|Parent OU| USR
    OU -->|Parent OU| CMP
    OU -->|Parent OU| GRP
    GRP -->|Member| USR

```

**Core Join Keys:**

* `ad_domain.DNSRoot` / `DomainSID` → Root Hub Key across all sheets.

* `ad_users.ObjectGUID` / `SamAccountName` ↔ `ad_privileged_members.SamAccountName`.

* `ad_domain_controllers.Site` ↔ `ad_sites_subnets.Site`.

* `ad_ous.LinkedGroupPolicyObjects[]` (GPO GUID) ↔ `ad_gpos.Id`.

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| Forest & Domain Summary | Identity | Domain DNS Name | `DNSRoot` | `ad_domain.json` | Text | `[WHAT]` Primary AD domain FQDN `[WHY]` Root identity boundary `[RULE]` Direct string | — | 
| Forest & Domain Summary | Modernization | Forest Functional Level | `ForestMode` | `ad_forest.json` | Text | `[WHAT]` Active Forest Functional Level (`Windows2025Forest`) `[WHY]` Determines available security & replication features `[RULE]` Direct string | — | 
| Forest & Domain Summary | Modernization | Domain Functional Level | `DomainMode` | `ad_domain.json` | Text | `[WHAT]` Active Domain Functional Level `[WHY]` Upgrade & Entra Connect readiness `[RULE]` Direct string | — | 
| Forest & Domain Summary | Summary Counts | Total Domain Controllers | `length` | `ad_domain_controllers.json` | Count | `[WHAT]` Count of DCs in domain `[WHY]` High-availability & licensing overview `[RULE]` Row count of `ad_domain_controllers.json` | Domain Controllers | 
| Forest & Domain Summary | Summary Counts | Total AD Users | `length` | `ad_users.json` | Count | `[WHAT]` Total user accounts in AD `[WHY]` Identity & M365 migration sizing `[RULE]` Row count of `ad_users.json` | Users & Stale Accounts | 
| Forest & Domain Summary | Summary Counts | Total AD Computers | `length` | `ad_computers.json` | Count | `[WHAT]` Total domain-joined servers & workstations `[WHY]` Endpoint & server estate sizing `[RULE]` Row count of `ad_computers.json` | Computers & OS Inventory | 
| Domain Controllers | Identity | DC Hostname | `HostName` | `ad_domain_controllers.json` | Text | `[WHAT]` Domain Controller FQDN `[WHY]` Core identity infrastructure inventory `[RULE]` Direct string | — | 
| Domain Controllers | OS & Lifecycle | DC Operating System | `OperatingSystem` | `ad_domain_controllers.json` | Text | `[WHAT]` Windows Server OS installed on DC `[WHY]` Critical EOL check (`2016 = Jan 12, 2027`) `[RULE]` Direct string | Vulnerabilities & EOL | 
| Domain Controllers | Roles | FSMO Roles Held | `OperationMasterRoles` | `ad_domain_controllers.json` | Array | `[WHAT]` FSMO roles hosted by this DC `[WHY]` Mandatory check before DC demotion/migration `[RULE]` Join array as semicolon string | — | 
| Domain Controllers | Topology | AD Site | `Site` | `ad_domain_controllers.json` | Text | `[WHAT]` AD Site assignment `[WHY]` Validates local authentication & DR placement `[RULE]` Join on `ad_sites_subnets.Site` | Trusts, Sites & Subnets | 
| Users & Stale Accounts | Identity | SamAccountName | `SamAccountName` | `ad_users.json` | Text | `[WHAT]` Pre-Windows 2000 logon name `[WHY]` Primary human-readable user join key `[RULE]` Direct string | — | 
| Users & Stale Accounts | Identity | UserPrincipalName (UPN) | `UserPrincipalName` | `ad_users.json` | Text | `[WHAT]` Modern logon/email UPN `[WHY]` Critical for Entra ID / M365 hybrid sync `[RULE]` Direct string (flag non-routable `.local` UPNs!) | — | 
| Users & Stale Accounts | Hygiene | Account Enabled | `Enabled` | `ad_users.json` | Boolean | `[WHAT]` Whether user can authenticate `[WHY]` Separates active vs disabled accounts `[RULE]` Direct boolean | — | 
| Users & Stale Accounts | Hygiene | Last Logon Date (UTC) | `LastLogonDate` | `ad_users.json` | ISO-8601 UTC | `[WHAT]` Replicated last logon timestamp (`±14` day drift) `[WHY]` Identifies stale accounts (`> 90` days inactive) `[RULE]` Direct ISO timestamp | — | 
| Users & Stale Accounts | Security | Password Never Expires | `PasswordNeverExpires` | `ad_users.json` | Boolean | `[WHAT]` Whether password expiration is bypassed `[WHY]` Flags high-risk static credentials `[RULE]` Direct boolean | — | 
| Users & Stale Accounts | Security | User SPNs (Kerberoasting) | `ServicePrincipalName` | `ad_users.json` | Array | `[WHAT]` Service Principal Names on standard user accounts `[WHY]` Primary Kerberoasting attack surface `[RULE]` Non-empty on user account = High Risk | — | 
| Computers & OS Inventory | Identity | Computer Name | `Name` | `ad_computers.json` | Text | `[WHAT]` Domain-joined server/workstation name `[WHY]` Cross-reference with vCenter/Hyper-V/CMDB `[RULE]` Direct string | — | 
| Computers & OS Inventory | OS & Lifecycle | Operating System | `OperatingSystem` | `ad_computers.json` | Text | `[WHAT]` OS caption reported to AD `[WHY]` Identifies EOL Windows Server 2012/2016 & Windows 10 `[RULE]` Direct string | Vulnerabilities & EOL | 
| Computers & OS Inventory | Security | Unconstrained Delegation | `TrustedForDelegation` | `ad_computers.json` | Boolean | `[WHAT]` Whether computer is trusted for unconstrained Kerberos delegation `[WHY]` Critical privilege-escalation risk on non-DCs `[RULE]` Flag `true` on any non-DC | — | 
| Groups & Privileged Access | Privilege | Privileged Group Name | `GroupName` | `ad_privileged_members.json` | Text | `[WHAT]` Tier-0 group (`Domain Admins`, `Enterprise Admins`) `[WHY]` Privileged access audit `[RULE]` Direct string | — | 
| Groups & Privileged Access | Privilege | Member Account | `SamAccountName` | `ad_privileged_members.json` | Text | `[WHAT]` Recursive member of Tier-0 group `[WHY]` Catches nested admin sprawl `[RULE]` Collected via `-Recursive` | Users & Stale Accounts | 
| OUs & Group Policies | GPO | GPO Display Name | `DisplayName` | `ad_gpos.json` | Text | `[WHAT]` Group Policy Object name `[WHY]` Migration & Intune policy modernization inventory `[RULE]` Direct string | — | 
| OUs & Group Policies | GPO | GPO Status | `GpoStatus` | `ad_gpos.json` | Status | `[WHAT]` `AllSettingsEnabled` / `AllSettingsDisabled` `[WHY]` Identifies dead/disabled GPOs `[RULE]` Direct enum | — | 
| Security & Policies | Policy | Min Password Length | `MinPasswordLength` | `ad_password_policies.json` | Integer | `[WHAT]` Default domain minimum password length `[WHY]` Compliance & cyber insurance baseline `[RULE]` Direct integer | — | 
| Security & Policies | Recovery | AD Recycle Bin Enabled | `EnabledScopes` | `ad_optional_features.json` | Boolean | `[WHAT]` Whether AD Recycle Bin is turned on `[WHY]` Essential accidental-deletion recovery control `[RULE]` `EnabledScopes.Count > 0` = Enabled | — | 
| Vulnerabilities & EOL | Lifecycle *(External DB)* | DC / Computer OS EOL Date | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Microsoft Extended Support EOL (`2016 = Jan 12, 2027`) `[WHY]` OS modernization planning `[RULE]` Join on `OperatingSystem` | — | 

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: PowerShell `ActiveDirectory` + `GroupPolicy` (`PowerShell` ONLY — Zero Third-Party Dependencies)

* **File 1 (`ad_commands.txt`):** Dynamically synced to selected report sheets (`output_filename|command_key|optional_bool`):

```
ad_forest.json|AD_FOREST|false
ad_domain.json|AD_DOMAIN|false
ad_domain_controllers.json|AD_DCS|false
ad_trusts.json|AD_TRUSTS|true
ad_sites_subnets.json|AD_SITES_SUBNETS|false
ad_site_links.json|AD_SITE_LINKS|true
ad_ous.json|AD_OUS|false
ad_users.json|AD_USERS|false
ad_computers.json|AD_COMPUTERS|false
ad_groups.json|AD_GROUPS|false
ad_privileged_members.json|AD_PRIV_MEMBERS|false
ad_service_accounts.json|AD_SERVICE_ACCOUNTS|true
ad_password_policies.json|AD_PASS_POLICIES|false
ad_optional_features.json|AD_OPT_FEATURES|false
ad_gpos.json|AD_GPOS|true
ad_replication_health.csv|AD_REPADMIN|true

```

* **File 2 (`collect_ad_ps.ps1`):**

  * Accepts optional `-Server <DC_FQDN>` and `-Test` dry-run flag (verifies `ActiveDirectory` module + `Get-ADDomain` only).

  * Uses `-ResultPageSize 1000 -ResultSetSize $null` and explicit `-Properties` lists on `Get-ADUser`, `Get-ADComputer`, and `Get-ADGroup`.

  * Serializes all timestamps as strict ISO-8601 UTC (`ToUniversalTime().ToString("o")`), handles missing `GroupPolicy` module or `repadmin.exe` gracefully into `collection_manifest.json`, writes `collection-date.json`, and zips all outputs into `microsoft_ad_raw_<domain>_<timestamp>.zip`.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail | 
| ----- | ----- | ----- | ----- | 
| **1** | **Type D** *(Timestamps)* | **`LastLogon` (Non-Replicated) vs. `LastLogonDate` (`±14` Day Drift)** | `LastLogon` is stored ONLY on the specific DC that authenticated the user. Always collect `LastLogonDate` (derived from replicated `lastLogonTimestamp`) for domain-wide stale-account audits, and note its 9–14 day replication window. | 
| **2** | **Type A** *(Omitted Fields)* | **Default `Get-ADUser` / `Get-ADComputer` Omits Critical Attributes** | Running `Get-ADUser -Filter *` without `-Properties` drops `LastLogonDate`, `PasswordLastSet`, `PasswordNeverExpires`, `AdminCount`, and `ServicePrincipalName`. Always specify the exact `-Properties` array. | 
| **3** | **Type B** *(Port)* | **ADWS Port `9389` Blocked While LDAP `389` Works** | The `ActiveDirectory` PowerShell module communicates over **ADWS TCP 9389**, NOT LDAP 389. If TCP 9389 is firewalled, `Get-AD*` fails — switch to Method #2 (`.NET DirectorySearcher` over LDAP/LDAPS `389/636`). | 
| **4** | **Type A / D** *(Security)* | **Nested Privileged Groups & Stale `AdminCount = 1`** | Reading direct members of `Domain Admins` misses nested groups — always use `Get-ADGroupMember -Recursive`. Also remember `AdminCount = 1` is never automatically cleared when a user is removed from an admin group. | 
| **5** | **Type B** *(Limits)* | **`Get-ADGroupMember` 5,000-Member ADWS Cap** | Calling `Get-ADGroupMember` on huge groups like `Domain Users` fails at 5,000 members. Only run `Get-ADGroupMember -Recursive` on privileged groups; for general groups, count `$_.Members.Count` from `Get-ADGroup -Properties Members`. | 
| **6** | **Type D** *(Lifecycle)* | **Windows Server 2016 DC Extended Support Ends Jan 12, 2027** | Any Domain Controller running Windows Server 2016 reaches complete EOL on **January 12, 2027**. Flag immediately for upgrade to Windows Server 2025. | 
