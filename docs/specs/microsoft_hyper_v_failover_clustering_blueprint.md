# Device Blueprint: Microsoft Hyper-V & Failover Clustering (Windows Server 2025 / 2022 / 2019 / 2016 & Azure Local)

> **Schema Version:** `1.0` | **Blueprint ID:** `microsoft-hyperv` | **Domain:** `Virtualization & HCI`
>
> **Verification Status:** `official-verified` *(Microsoft Learn — Hyper-V PowerShell Module, FailoverClusters PowerShell Module, WMI `root\virtualization\v2` Reference, Microsoft Fixed Lifecycle Policy — verified Dec 2026)*
>
> **Scope:** Standalone Hyper-V Host OR Windows Server Failover Cluster (WSFC) *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Virtualization & HCI`

* **Step 2 — Brand:** `Microsoft`

* **Step 3 — Device Model / Deployment Tier:**

  1. **Hyper-V Failover Cluster (WSFC + SAN/CSV):** 2 to 64 physical Windows Server hosts sharing Fibre Channel/iSCSI/SMB 3.0 storage via **Cluster Shared Volumes (`C:\ClusterStorage\VolumeX`)**.

  2. **Hyper-V Storage Spaces Direct (S2D) / Azure Local (formerly Azure Stack HCI):** Hyperconverged cluster pooling local NVMe/SSD/HDD drives across nodes via RDMA (`RoCE`/`iWARP`).

  3. **Standalone Hyper-V Host:** Single physical Windows Server (Standard or Datacenter Edition) running local VMs without Failover Clustering.

  4. **SCVMM-Managed Estate (Optional Aggregator):** Environments managed by System Center Virtual Machine Manager *(host/cluster collection remains the authoritative raw source for VHD `FileSize`, checkpoints, and CSVs)*.

* **Step 4 — OS / Software Version (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | VM Config Version | Deployment Support | Version Delta / Lifecycle Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| **Windows Server 2025 (LTSC)** *(Canonical Base)* | **Current Flagship** | `12.0` | Standalone, WSFC, S2D | Released Nov 2024; Mainstream Support ends **Nov 13, 2029**; Extended Support ends **Oct 10, 2034**. Adds GPU-P live migration, workgroup clusters, and modern SET networking. | 
| **Azure Local (24H2 / 25H2)** *(formerly Azure Stack HCI)* | **Active Modern HCI** | `11.0` / `12.0` | HCI / S2D Only | Modern lifecycle (annual feature updates); uses identical `Hyper-V` and `FailoverClusters` PowerShell cmdlets + Azure Arc registration metadata. | 
| **Windows Server 2022 (LTSC)** | **Active Enterprise** | `10.0` | Standalone, WSFC, S2D | Mainstream Support ends **Oct 13, 2026** *(passed)*; Extended Support ends **Oct 14, 2031**. Full PowerShell `Hyper-V` & `FailoverClusters` parity with 2025. | 
| **Windows Server 2019 (LTSC)** | **Extended Support** | `9.0` | Standalone, WSFC, S2D | Mainstream Support ended Jan 2024; Extended Support ends **Jan 9, 2029**. Identical core cmdlets; legacy LBFO NIC teaming still seen alongside SET. | 
| **Windows Server 2016 (LTSC)** | **Imminent EOL (Jan 12, 2027)** | `8.0` | Standalone, WSFC, S2D | **Red Lifecycle Alert:** Extended Support ends **January 12, 2027** (1 month away). Older PowerShell 5.1; `Get-VHD` and `Get-VMSnapshot` work identically, but flag immediately for OS modernization. | 
| **Windows Server 2012 R2 & Older** | **End of Life (EOL)** | `5.0` | Legacy | **Red Lifecycle Alert:** Extended Support ended Oct 2023. Legacy `.vhd` / `.avhd` Gen 1 disks common; verify WMI `root\virtualization\v2` fallback. | 

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 PowerShell Hyper-V + FailoverClusters Modules (Local or WinRM TCP 5985/5986)`** — *Preferred & authoritative method across all Windows Server 2016–2025 & Azure Local hosts.* -> `mode: two-file-script`, `language: powershell` **ONLY**.

  2. **`#2 Native WMI / CIM Fallback (root\virtualization\v2 & root\MSCluster)`** — *Automatic fallback when the Hyper-V Hypervisor role (`vmms`) is running, but the optional `Hyper-V-PowerShell` management feature was NOT installed.* -> `mode: two-file-script`, `language: powershell` **ONLY**.

  3. **`#3 Hyper-V Manager / Failover Cluster Manager / Windows Admin Center (WAC)`** — *Manual visual verification only.* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `microsoft`

* **`cpeProduct`:** `windows_server`

* **`endoflifeSlug`:** `windows-server` *(on `endoflife.date`)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `os.Caption` (Edition: Standard vs Datacenter), `os.Version` / `os.BuildNumber`, `hardware.Manufacturer`, `hardware.Model`, `hardware.SerialNumber`, `vm.Version` (VM Config Version).

  * *Joined from External Master DB:* Windows Server Mainstream & Extended Support EOL Dates (`2016 -> Jan 12, 2027`), Monthly Patch Tuesday CVE Advisories, Hardware Server EOSL.

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (Root / Parent Partition — What We Query):**

  * **Hyper-V Microkernel (Ring -1 / VMX Root Mode):** Thin bare-metal layer (~20–30 MB, zero third-party drivers) scheduling vCPUs and enforcing memory isolation via Intel VT-x/AMD-V and SLAT (EPT/NPT).

  * **Parent (Root) Partition (Windows Server Management OS):** Owns all physical device drivers (HBAs, NICs, RAID), runs **`vmms.exe`** (Virtual Machine Management Service) and one **`vmwp.exe`** worker process per running VM, and exposes the **`root\virtualization\v2`** WMI namespace + `Hyper-V` / `FailoverClusters` PowerShell modules.

* **Data Plane (Child Partitions & Storage/Network Fabric — Never Touched Directly by Collector):**

  * **Child Partitions (Guest VMs):** Isolated VMs communicating with the Parent Partition across the high-speed in-memory **VMBus** (Guest **VSC** -> Host **VSP**). Guest OS identity (IPs, OS name) is pushed up to the host via **Hyper-V Integration Services (KVP Exchange)**.

  * **Virtual Storage Stack:** `.vhdx` (Fixed / Dynamic) and `.avhdx` (Differencing Checkpoint) files stored on **Cluster Shared Volumes (`C:\ClusterStorage\VolumeX` via CSVFS)**, local volumes, SMB 3.0 shares, or **Pass-Through Raw SAN LUNs (`PHYSICALDRIVE#`)**.

  * **Virtual Networking Stack:** **Hyper-V Virtual Switches (`External` / `Internal` / `Private`)** backed by **Switch Embedded Teaming (SET)** or **SR-IOV** physical NIC uplinks.

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```
[ TOP — COLLECTION & MANAGEMENT CONTROL PLANE ]
  Collector Jump Host (PowerShell 2-File Script — Local or WinRM TCP 5985/5986)
        │  WinRM / CIM (Hyper-V Administrators or Local Administrators)
        ▼
  Windows Server Failover Cluster (WSFC — HV-CLU-PROD-01)
    ├── FailoverClusters Module (Get-Cluster, Get-ClusterNode, Get-ClusterSharedVolume)
    └── Physical Hyper-V Host — Root Partition (HV-NODE-01 — Windows Server 2025 Datacenter)
          ├── vmms.exe + root\virtualization\v2 WMI + Hyper-V PowerShell Module
          └── Hardware Identity (Manufacturer, Model, Physical Cores, RAM, OS Edition)

[ MIDDLE — VIRTUAL COMPUTE & NETWORKING LAYER ]
  Hyper-V Microkernel (Ring -1: VT-x / AMD-V / SLAT)
    ├── Child Partitions / Guest VMs (Gen 1 BIOS/IDE | Gen 2 UEFI/vSCSI + vTPM)
    │     └── VMBus (VSC ◄──► VSP) + Integration Services (KVP Guest IP Exchange)
    └── Virtual Switches (External SET / Internal / Private) ──► vNICs (MAC, VLAN, IPs)

[ BOTTOM — STORAGE, VHDX & CHECKPOINT DATA PLANE ]
  Cluster Shared Volumes (CSVFS: C:\ClusterStorage\Volume1)  |  Local Volumes  |  S2D
    ├── Base Virtual Disks (.vhdx — Fixed vs Dynamic: FileSize vs Max Size)
    ├── Checkpoint Differencing Chains (.avhdx / legacy .avhd — VhdType = Differencing)
    └── Pass-Through Disks (Raw SAN LUNs — DiskNumber / PHYSICALDRIVE# — bypasses Get-VHD)

```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: PowerShell `Hyper-V` + `FailoverClusters` Modules (Preferred — Local or WinRM)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** Local Hyper-V Host(s) OR Remote via WinRM (`<Host_FQDN_or_IP>`)

  * **Required Port:** `WinRM HTTP TCP 5985` or `HTTPS TCP 5986` *(if remote; no port needed if run locally)*

  * **Least-Privilege Role:** Member of local **`Hyper-V Administrators`** *(for Hyper-V cmdlets)* + **`Read-Only Cluster Access`** (`Grant-ClusterAccess -ReadOnly`) — or **`Local Administrators`** *(required if querying `Get-Volume` / `Get-VHD` file paths across CSVs)*

  * **Auth Mechanism:** Windows Integrated Auth (Kerberos / NTLM) via `Invoke-Command` / `New-CimSession` or local elevated PowerShell

#### Client Onboarding Steps (Host / Domain — \~2 Minutes)

1. Confirm the **Virtual Machine Management Service (`vmms`)** is running on the target host(s): `Get-Service vmms`.

2. Confirm the **Hyper-V PowerShell module** is installed: `Get-Module -ListAvailable Hyper-V`. *(If missing, use Method #2 WMI fallback.)*

3. Add the collector service account (e.g., `CORP\svc_hyperv_ro`) to the local **`Hyper-V Administrators`** group (or `Administrators` if `Get-VHD` file access on CSVs requires it).

4. For clustered hosts, grant read-only cluster access: `Grant-ClusterAccess -User "CORP\svc_hyperv_ro" -ReadOnly`.

5. If collecting remotely, confirm WinRM is enabled (`winrm quickconfig`) and TCP `5985`/`5986` is open from the collector jump host.

#### 1-Minute Verification Test (PowerShell)

```powershell
# Run on Hyper-V Host (or via Invoke-Command -ComputerName <Host>)
Get-Service vmms | Select-Object Name, Status
Get-VMHost | Select-Object Name, LogicalProcessorCount, MemoryCapacity
(Get-VM).Count
```

*(Expects `vmms = Running`, valid host CPU/RAM, and integer VM count.)*

### Method #2: Native WMI / CIM Fallback (`root\virtualization\v2` & `root\MSCluster`)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** Local Hyper-V Host OR Remote via WinRM (`TCP 5985/5986`) / DCOM (`TCP 135`)

  * **Required Port:** `TCP 5985/5986` *(CIM/WS-Man)*

  * **Least-Privilege Role:** `Hyper-V Administrators` or `Local Administrators`

  * **Auth Mechanism:** Windows Integrated Auth (`Get-CimInstance`)

* **1-Minute Test:**
  `Get-CimInstance -Namespace "root\virtualization\v2" -ClassName "Msvm_ComputerSystem" | Where-Object { $_.Caption -eq "Virtual Machine" } | Select-Object ElementName, Name, EnabledState`

### Method #3: Hyper-V Manager / Failover Cluster Manager / WAC (Manual Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `virtmgmt.msc` / `cluadmin.msc` / Windows Admin Center (`HTTPS TCP 443`)

  * **Required Port:** `TCP 443` (WAC) or `WinRM/RPC`

  * **Least-Privilege Role:** `Hyper-V Administrators` + Cluster Read-Only

  * **Auth Mechanism:** Interactive Windows Login

* **Manual Runbook Checklist:** Export VM list, Host Hardware summary, Virtual Switch configuration, and Cluster Shared Volume capacity from Windows Admin Center or Failover Cluster Manager.

### Official Documentation Links

* **Microsoft Learn — Hyper-V PowerShell Module:** `https://learn.microsoft.com/en-us/powershell/module/hyper-v/`

* **Microsoft Learn — FailoverClusters PowerShell Module:** `https://learn.microsoft.com/en-us/powershell/module/failoverclusters/`

* **Microsoft Learn — Hyper-V WMI Provider (`root\virtualization\v2`):** `https://learn.microsoft.com/en-us/windows/win32/hyperv_v2/virtualization-wmi-provider`

* **Microsoft Learn — Hyper-V Checkpoints & AVHDX Troubleshooting:** `https://learn.microsoft.com/en-us/troubleshoot/windows-server/virtualization/hyper-v-snapshots-checkpoints-differencing-disks`

* **Microsoft Lifecycle Policy (Windows Server):** `https://learn.microsoft.com/en-us/lifecycle/products/?terms=Windows%20Server`

## 4. Verified PowerShell Cmdlets, WMI Fallbacks & Unit Semantics

### Cluster Deduplication & Scope Rules

* **Cluster-Scoped vs. Host-Scoped:** Run cluster-level commands (`Get-Cluster`, `Get-ClusterNode`, `Get-ClusterSharedVolume`, `Get-ClusterNetwork`, `Get-ClusterQuorum`) **ONCE per cluster** (from any healthy node) — NEVER sum `Get-ClusterSharedVolume` across every node!

* **Host-Scoped:** Run host/VM commands (`Get-VMHost`, `Get-VM`, `Get-VHD`, `Get-VMSnapshot`, `Get-VMSwitch`, `Get-VMNetworkAdapter`) on **every node** in the cluster (or standalone host) and tag every record with `HostName` and `ClusterName`.

### A. Verified PowerShell Cmdlets (16 Core Read-Only Commands -> `.json`)

| \# | Output File | PowerShell Cmdlet / Query | Feeds Report Sheet(s) | Scope / Notes | 
| ----- | ----- | ----- | ----- | ----- | 
| 1 | `host_os_hardware.json` | `Get-CimInstance Win32_ComputerSystem, Win32_OperatingSystem, Win32_BIOS, Win32_Processor` | Host & Licensing, Vulnerabilities & EOL | Host FQDN, `Manufacturer`, `Model`, `SerialNumber`, `OS Edition` (Standard vs Datacenter), `BuildNumber`, physical sockets/cores, `HypervisorPresent` | 
| 2 | `vmhost.json` | `Get-VMHost` | Host & Licensing | `Name`, `FullyQualifiedDomainName`, `LogicalProcessorCount`, `MemoryCapacity` (Bytes), `NumaSpanningEnabled`, `VirtualMachineMigrationEnabled`, `VirtualHardDiskPath` | 
| 3 | `cluster_info.json` | `Get-Cluster; Get-ClusterQuorum` | Cluster Summary | Cluster `Name`, `Domain`, `QuorumType`, `QuorumResource` *(empty/skipped on standalone hosts)* | 
| 4 | `cluster_nodes.json` | `Get-ClusterNode` | Cluster Summary, Host & Licensing | Member `Name`, `State` (`Up`/`Down`/`Paused`), `NodeWeight` *(empty on standalone)* | 
| 5 | `cluster_csv.json` | `Get-ClusterSharedVolume` (+ `.SharedVolumeInfo.Partition`) | Cluster Shared Volumes (CSV) | **Authoritative cluster storage:** `Name`, `OwnerNode`, `FriendlyVolumeName` (`C:\ClusterStorage\Volume1`), `Size` (Bytes), `FreeSpace` (Bytes), `UsedSpace` (Bytes), `FileSystem` (`CSVFS_NTFS`/`CSVFS_ReFS`), `State` | 
| 6 | `cluster_networks.json` | `Get-ClusterNetwork` | Cluster Summary | Cluster network `Name`, `Address`, `Role` (`Cluster` / `ClusterAndClient` / `None`), `State` | 
| 7 | `host_volumes.json` | `Get-Volume` *(filtered to non-CSV local drives)* | Host & Licensing | Local host `DriveLetter`, `FileSystemLabel`, `FileSystemType`, `Size` (Bytes), `SizeRemaining` (Bytes) | 
| 8 | `vms.json` | `Get-VM` | Virtual Machines (Compute) | **`VMId` (Immutable GUID)**, `VMName`, `State` (`Running`/`Off`/`Saved`), `Status`, `Generation` (`1`/`2`), `Version`, `ProcessorCount`, `MemoryAssigned` (Bytes), `MemoryDemand` (Bytes), `MemoryStartup`, `DynamicMemoryEnabled`, `Uptime`, `ParentSnapshotId`, `IntegrationServicesState`, `IsClustered` | 
| 9 | `vm_hard_disk_drives.json` | `Get-VM \| Get-VMHardDiskDrive` | VHD / VHDX & Checkpoints | `VMId`, `VMName`, `ControllerType` (`SCSI`/`IDE`), `ControllerNumber`, `ControllerLocation`, `Path` (`.vhdx`/`.avhdx`), **`DiskNumber` (detects Pass-Through Raw SAN LUNs!)** | 
| 10 | `vm_vhds.json` | `Get-VM \| Select-Object -ExpandProperty VMId \| Get-VHD` *(+ walk `ParentPath` chain)* | VHD / VHDX & Checkpoints | `Path`, `VhdFormat` (`VHD`/`VHDX`), `VhdType` (`Fixed`/`Dynamic`/`Differencing`), **`FileSize` (Actual host Bytes)**, **`Size` (Max provisioned Bytes)**, `FragmentationPercentage`, `ParentPath`, `DiskIdentifier` | 
| 11 | `vm_snapshots.json` | `Get-VMSnapshot -VMName *` | VHD / VHDX & Checkpoints | **`VMId`**, `VMName`, `Id` (Snapshot GUID), `Name`, `SnapshotType` (`Standard`/`Recovery`), **`CreationTime`** (for checkpoint age!), `ParentSnapshotId`, `ParentSnapshotName` | 
| 12 | `vm_network_adapters.json` | `Get-VMNetworkAdapter -VMName *` | Virtual Networking | `VMId`, `VMName`, `Name`, `SwitchName`, `MacAddress`, `Status`, **`IPAddresses[]`** (from KVP), `IsLegacy` | 
| 13 | `vm_network_vlans.json` | `Get-VMNetworkAdapterVlan -VMName *` | Virtual Networking | `VMId`, `VMName`, `OperationMode` (`Untagged`/`Access`/`Trunk`), `AccessVlanId`, `NativeVlanId`, `AllowedVlanIdListString` | 
| 14 | `vswitches.json` | `Get-VMSwitch` | Virtual Networking | `Id` (GUID), `Name`, `SwitchType` (`External`/`Internal`/`Private`), `NetAdapterInterfaceDescription`, `EmbeddedTeamingEnabled` (SET), `IovEnabled` (SR-IOV), `AllowManagementOS` | 
| 15 | `vm_integration_services.json` | `Get-VMIntegrationService -VMName *` | Virtual Machines (Compute) | `VMId`, `VMName`, `Name` (`Key-Value Pair Exchange`, `Heartbeat`, `VSS`, `Shutdown`), `Enabled`, `PrimaryStatusDescription` | 
| 16 | `vm_security.json` | `Get-VMSecurity -VMName *` & `Get-VMFirmware -VMName *` *(Gen 2 only)* | Virtual Machines (Compute) | `TpmEnabled` (vTPM), `Shielded`, `SecureBoot` (`On`/`Off`) *(handle Gen 1 non-applicability gracefully)* | 

### B. Verified WMI / CIM Fallback Classes (`root\virtualization\v2` — When `Hyper-V` PS Module Is Missing)

1. `Msvm_ComputerSystem` (`Caption -eq 'Virtual Machine'`) → VM `Name` (GUID), `ElementName` (VM Name), `EnabledState`.

2. `Msvm_VirtualSystemSettingData` → `VirtualSystemSubType` (Gen 1 vs Gen 2), `Version`, `VirtualSystemType` (Snapshots).

3. `Msvm_ProcessorSettingData` & `Msvm_MemorySettingData` → vCPU count, Startup/Min/Max RAM (MB).

4. `Msvm_StorageAllocationSettingData` → Attached `.vhdx`/`.avhdx` `HostResource` paths.

5. `Msvm_VirtualEthernetSwitch` & `Msvm_SyntheticEthernetPortSettingData` → vSwitches & MAC addresses.

### Unit Semantics Reference

* **Memory & Disk Fields (Hyper-V PowerShell):** `Get-VMHost.MemoryCapacity`, `Get-VM.MemoryAssigned`, `Get-VM.MemoryDemand`, `Get-VHD.FileSize`, `Get-VHD.Size`, `Get-ClusterSharedVolume...Partition.Size`, and `Get-Volume.Size` are all returned in **raw Bytes** (64-bit integers). Divide by $1024^3$ for **GiB** or $1024^4$ for **TiB**.

* **Exception — `Win32_OperatingSystem` Memory:** `TotalVisibleMemorySize` and `FreePhysicalMemory` are in **Kilobytes (KB)** — divide by $1024^2$ for **GiB** (do NOT divide by $1024^3$!).

* **Timestamps:** ISO-8601 UTC strings (always serialize via `.ToUniversalTime().ToString("o")` in PowerShell so JSON dates are clean ISO-8601 instead of `/Date(1796...)/`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All payloads below are **100% synthetic generic examples** grounded in official Microsoft Hyper-V & FailoverClusters PowerShell schemas using RFC 5737 test IP `192.0.2.200` and generic host/VM names.

### `vmhost.json` (`Get-VMHost` + `Win32_ComputerSystem` / `Win32_OperatingSystem`)

```json
{
  "HostName": "HV-NODE-01",
  "FullyQualifiedDomainName": "HV-NODE-01.corp.local",
  "ClusterName": "HV-CLU-PROD-01",
  "Manufacturer": "Dell Inc.",
  "Model": "PowerEdge R760",
  "SerialNumber": "HV26410099",
  "OSEdition": "Microsoft Windows Server 2025 Datacenter",
  "OSBuildNumber": "26100",
  "HypervisorPresent": true,
  "PhysicalSockets": 2,
  "PhysicalCores": 64,
  "LogicalProcessorCount": 128,
  "MemoryCapacityBytes": 549755813888,
  "NumaSpanningEnabled": true,
  "VirtualMachineMigrationEnabled": true
}
```

### `vms.json` (`Get-VM`)

```json
[
  {
    "VMId": "a1b2c3d4-0001-4000-8000-000000000101",
    "VMName": "ERP-SQL-PROD-01",
    "HostName": "HV-NODE-01",
    "State": "Running",
    "Generation": 2,
    "Version": "12.0",
    "ProcessorCount": 8,
    "DynamicMemoryEnabled": true,
    "MemoryAssignedBytes": 34359738368,
    "MemoryDemandBytes": 12884901888,
    "UptimeDays": 42.5,
    "ParentSnapshotId": "s1b2c3d4-0001-4000-8000-000000000501",
    "IsClustered": true,
    "IntegrationServicesState": "Up to date"
  },
  {
    "VMId": "a1b2c3d4-0002-4000-8000-000000000102",
    "VMName": "LEGACY-APP-02",
    "HostName": "HV-NODE-01",
    "State": "Off",
    "Generation": 1,
    "Version": "8.0",
    "ProcessorCount": 4,
    "DynamicMemoryEnabled": false,
    "MemoryAssignedBytes": 0,
    "MemoryDemandBytes": 0,
    "UptimeDays": 0.0,
    "ParentSnapshotId": null,
    "IsClustered": true,
    "IntegrationServicesState": ""
  }
]
```

### `vm_vhds.json` (`Get-VHD` — Showing Base `.vhdx` + Chained `.avhdx` Checkpoint)

```json
[
  {
    "VMId": "a1b2c3d4-0001-4000-8000-000000000101",
    "Path": "C:\\ClusterStorage\\Volume1\\ERP-SQL-PROD-01\\ERP-SQL-PROD-01.vhdx",
    "VhdFormat": "VHDX",
    "VhdType": "Dynamic",
    "FileSizeBytes": 214748364800,
    "SizeBytes": 536870912000,
    "FragmentationPercentage": 2,
    "ParentPath": ""
  },
  {
    "VMId": "a1b2c3d4-0001-4000-8000-000000000101",
    "Path": "C:\\ClusterStorage\\Volume1\\ERP-SQL-PROD-01\\ERP-SQL-PROD-01_A1B2C3D4.avhdx",
    "VhdFormat": "VHDX",
    "VhdType": "Differencing",
    "FileSizeBytes": 26843545600,
    "SizeBytes": 536870912000,
    "FragmentationPercentage": null,
    "ParentPath": "C:\\ClusterStorage\\Volume1\\ERP-SQL-PROD-01\\ERP-SQL-PROD-01.vhdx"
  }
]
```

### Edge Case #1 — `pass_through_disk.json` (`Get-VMHardDiskDrive` Showing Raw SAN LUN Where `Path` Is Empty)

```json
{
  "VMId": "a1b2c3d4-0001-4000-8000-000000000101",
  "VMName": "ERP-SQL-PROD-01",
  "ControllerType": "SCSI",
  "ControllerNumber": 0,
  "ControllerLocation": 1,
  "Path": null,
  "DiskNumber": 4
}
```

### Edge Case #2 — `empty_cluster_standalone.json` (Expected Output When Running on a Standalone Non-Clustered Host)

```json
{
  "IsClusteredHost": false,
  "ClusterName": null,
  "Nodes": [],
  "ClusterSharedVolumes": []
}
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    CLU(("Cluster Summary\n[PK: ClusterName]\ncluster_info.json + cluster_nodes.json"))
    CSV(("Cluster Shared Volumes\n[PK: FriendlyVolumeName / FK: ClusterName]\ncluster_csv.json"))
    HST(("Hyper-V Host & Licensing\n[PK: HostFQDN + SerialNumber / FK: ClusterName]\nvmhost.json + host_os_hardware.json"))
    EOL(("Vulnerabilities & EOL\n[Master DB: OSEdition + OSBuildNumber + Model]"))

    VSW(("Virtual Switches\n[PK: SwitchId / FK: HostFQDN]\nvswitches.json"))
    VM(("Virtual Machines\n[PK: VMId (GUID) / FK: HostFQDN]\nvms.json"))
    VHD(("VHD / VHDX & Pass-Through\n[PK: Path or DiskNumber / FK: VMId]\nvm_hard_disk_drives.json + vm_vhds.json"))
    SNP(("Checkpoints / Snapshots\n[PK: SnapshotId / FK: VMId]\nvm_snapshots.json"))
    VNIC(("Virtual Network Adapters\n[PK: MacAddress / FK: VMId, SwitchName]\nvm_network_adapters.json + vm_network_vlans.json"))

    CLU -->|ClusterName| HST
    CLU -->|ClusterName| CSV
    HST -.->|OSBuildNumber + Model| EOL
    HST -->|HostFQDN| VSW
    HST -->|HostFQDN| VM

    VM -->|VMId| VHD
    VM -->|VMId| SNP
    VM -->|VMId| VNIC
    VSW -->|SwitchName| VNIC
    CSV -.->|Path Prefix| VHD
```

**Core Join Keys:**

* `cluster_info.Name` → Root Cluster Hub Key (`cluster_nodes`, `cluster_csv`, `vmhost.ClusterName`).

* `vmhost.FullyQualifiedDomainName` + `SerialNumber` → Host Hub Key (`vms.HostName`, `vswitches.HostName`).

* **`vms.VMId` (Immutable GUID)** → Authoritative VM Primary Key (`vm_hard_disk_drives.VMId`, `vm_vhds.VMId`, `vm_snapshots.VMId`, `vm_network_adapters.VMId`). **NEVER join on `VMName` alone** (Hyper-V allows duplicate VM display names).

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw Bytes preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| Cluster Summary | Identity | Cluster Name | `Name` | `cluster_info.json` | Text | `[WHAT]` Failover Cluster name `[WHY]` Primary cluster hub identifier `[RULE]` Direct string (`Standalone` if non-clustered) | — | 
| Cluster Summary | Resilience | Quorum Type | `QuorumType` | `cluster_info.json` | Text | `[WHAT]` `NodeAndDiskMajority` / `CloudWitness` / `NodeMajority` `[WHY]` Validates split-brain protection `[RULE]` Direct string | — | 
| Cluster Summary | Summary Counts | Cluster Member Nodes | `length` | `cluster_nodes.json` | Count | `[WHAT]` Total physical Hyper-V hosts in cluster `[WHY]` $N+1$ HA redundancy sizing `[RULE]` Count of rows in `cluster_nodes.json` | Host & Licensing | 
| Cluster Summary | Storage Summary | Total CSV Capacity (Bytes) | `[].SharedVolumeInfo.Partition.Size` | `cluster_csv.json` | Bytes (Raw) | `[WHAT]` Aggregate shared SAN/S2D capacity across cluster `[WHY]` True cluster storage baseline `[RULE]` Sum distinct `FriendlyVolumeName` ONCE per cluster; NEVER sum per host | Cluster Shared Volumes (CSV) | 
| Host & Licensing | Host Identity | Host FQDN | `FullyQualifiedDomainName` | `vmhost.json` | Text | `[WHAT]` Physical Hyper-V host FQDN `[WHY]` Primary host join key `[RULE]` Direct string | — | 
| Host & Licensing | Hardware | Hardware Model | `Model` | `host_os_hardware.json` | Text | `[WHAT]` Physical server model (`PowerEdge R760`) `[WHY]` Confirms physical host vs guest VM & EOSL lookup `[RULE]` Direct string | Vulnerabilities & EOL | 
| Host & Licensing | Hardware | Serial Number | `SerialNumber` | `host_os_hardware.json` | Text | `[WHAT]` Chassis BIOS serial number `[WHY]` Support & asset tracking `[RULE]` Direct string | — | 
| Host & Licensing | Licensing | Host OS Edition | `OSEdition` | `host_os_hardware.json` | Text | `[WHAT]` Windows Server `Standard` vs `Datacenter` `[WHY]` Core FinOps licensing check (Standard = 2 VMs; Datacenter = Unlimited) `[RULE]` Direct string | Vulnerabilities & EOL | 
| Host & Licensing | Compute | Physical CPU Cores | `PhysicalCores` | `host_os_hardware.json` | Count | `[WHAT]` Total physical cores on host `[WHY]` Windows Server 2-core license pack sizing (min 16 cores) `[RULE]` Sum of `Win32_Processor.NumberOfCores` | — | 
| Host & Licensing | Compute | Logical Processors | `LogicalProcessorCount` | `vmhost.json` | Count | `[WHAT]` Total hardware threads on host `[WHY]` Denominator for vCPU-to-pCPU overcommit ratio `[RULE]` Direct integer | — | 
| Host & Licensing | Compute | Total Host RAM (Bytes) | `MemoryCapacityBytes` | `vmhost.json` | Bytes (Raw) | `[WHAT]` Total physical RAM installed `[WHY]` Memory consolidation & failover sizing `[RULE]` Raw integer bytes (`÷ 1024^3 = GiB`) | — | 
| Virtual Machines (Compute) | VM Identity | VM Unique ID (GUID) | `[].VMId` | `vms.json` | UUID | `[WHAT]` Immutable Hyper-V VM GUID `[WHY]` Primary join key (prevents duplicate `VMName` collisions) `[RULE]` Direct string | — | 
| Virtual Machines (Compute) | VM Identity | VM Name | `[].VMName` | `vms.json` | Text | `[WHAT]` Virtual machine display name `[WHY]` Workload & migration tracking `[RULE]` Direct string | — | 
| Virtual Machines (Compute) | VM Identity | Power State | `[].State` | `vms.json` | Status | `[WHAT]` `Running` / `Off` / `Saved` / `Paused` `[WHY]` Flags powered-off "Zombie VMs" wasting storage `[RULE]` Direct enum | — | 
| Virtual Machines (Compute) | Modernization | VM Generation | `[].Generation` | `vms.json` | Integer | `[WHAT]` `1` (Legacy BIOS/IDE) vs `2` (UEFI/SCSI/vTPM) `[WHY]` Cloud & security modernization readiness `[RULE]` Direct integer | — | 
| Virtual Machines (Compute) | Compute | Allocated vCPUs | `[].ProcessorCount` | `vms.json` | Count | `[WHAT]` Virtual CPUs assigned to VM `[WHY]` Overcommit & cloud migration sizing `[RULE]` Direct integer | — | 
| Virtual Machines (Compute) | Compute | Memory Assigned (Bytes) | `[].MemoryAssignedBytes` | `vms.json` | Bytes (Raw) | `[WHAT]` Host RAM currently committed to VM `[WHY]` Compare against `MemoryDemandBytes` for FinOps right-sizing `[RULE]` Raw integer bytes (`0` when Off) | — | 
| Virtual Machines (Compute) | Compute | Memory Demand (Bytes) | `[].MemoryDemandBytes` | `vms.json` | Bytes (Raw) | `[WHAT]` RAM actively requested by guest OS `[WHY]` Identifies over-provisioned RAM `[RULE]` Raw integer bytes | — | 
| Virtual Machines (Compute) | Health | Integration Services State | `[].IntegrationServicesState` | `vms.json` | Text | `[WHAT]` Health of guest Integration Services `[WHY]` Explains blank Guest IPs if missing/outdated `[RULE]` Direct string | — | 
| VHD / VHDX & Checkpoints | Disk Identity | VHD Path | `[].Path` | `vm_vhds.json` | Text | `[WHAT]` Full path to `.vhdx` or `.avhdx` file `[WHY]` Maps disk to CSV or local volume `[RULE]` Direct string | Cluster Shared Volumes (CSV) | 
| VHD / VHDX & Checkpoints | Disk Identity | VHD Type | `[].VhdType` | `vm_vhds.json` | Status | `[WHAT]` `Fixed` / `Dynamic` / `Differencing` `[WHY]` Separates base disks from checkpoint delta files `[RULE]` Direct enum (`Differencing` = Checkpoint) | — | 
| VHD / VHDX & Checkpoints | Capacity | Actual File Size (Bytes) | `[].FileSizeBytes` | `vm_vhds.json` | Bytes (Raw) | `[WHAT]` Actual physical host bytes consumed today `[WHY]` True storage usage & cloud migration sizing `[RULE]` Raw integer bytes; NEVER confuse with `SizeBytes` | — | 
| VHD / VHDX & Checkpoints | Capacity | Max Provisioned Size (Bytes) | `[].SizeBytes` | `vm_vhds.json` | Bytes (Raw) | `[WHAT]` Maximum thin-provisioned ceiling `[WHY]` Over-allocation risk audit `[RULE]` Raw integer bytes | — | 
| VHD / VHDX & Checkpoints | Pass-Through | Raw Pass-Through Disk # | `[].DiskNumber` | `vm_hard_disk_drives.json` | Integer | `[WHAT]` Physical SAN LUN number mapped directly to VM `[WHY]` Catches raw LUNs invisible to `Get-VHD` `[RULE]` Direct integer (null for standard `.vhdx`) | — | 
| VHD / VHDX & Checkpoints | Checkpoints | Checkpoint Count | `[].Id` | `vm_snapshots.json` | Count | `[WHAT]` Total active checkpoints on VM `[WHY]` Operational risk flag (`Count`, NEVER label as `GB`!) `[RULE]` `COUNT(Id)` grouped by `VMId` | — | 
| VHD / VHDX & Checkpoints | Checkpoints | Checkpoint Creation Time (UTC) | `[].CreationTime` | `vm_snapshots.json` | ISO-8601 UTC | `[WHAT]` Timestamp when checkpoint was created `[WHY]` Calculates `Oldest_Checkpoint_Age_Days` (flag `> 7` days) `[RULE]` `MIN(CreationTime)` grouped by `VMId` | — | 
| VHD / VHDX & Checkpoints | Checkpoints | Checkpoint Delta Size (Bytes) | `[].FileSizeBytes` | `vm_vhds.json` | Bytes (Raw) | `[WHAT]` Host space consumed by `.avhdx` / `.avhd` delta files `[WHY]` Quantifies snapshot bloat `[RULE]` `SUM(FileSizeBytes)` where `VhdType == "Differencing"` ONLY (never add base `.vhdx`) | — | 
| Cluster Shared Volumes (CSV) | Volume Identity | CSV Mount Path | `[].FriendlyVolumeName` | `cluster_csv.json` | Text | `[WHAT]` Unified cluster path (`C:\ClusterStorage\Volume1`) `[WHY]` Primary shared storage join key `[RULE]` Direct string | — | 
| Cluster Shared Volumes (CSV) | Volume Identity | Coordinator Owner Node | `[].OwnerNode` | `cluster_csv.json` | Text | `[WHAT]` Host node currently coordinating CSV metadata `[WHY]` Load-balancing & failover troubleshooting `[RULE]` Direct string | Host & Licensing | 
| Cluster Shared Volumes (CSV) | Capacity | CSV Total Size (Bytes) | `[].SizeBytes` | `cluster_csv.json` | Bytes (Raw) | `[WHAT]` Total shared LUN capacity `[WHY]` Cluster storage capacity planning `[RULE]` Raw integer bytes | — | 
| Cluster Shared Volumes (CSV) | Capacity | CSV Free Size (Bytes) | `[].FreeSpaceBytes` | `cluster_csv.json` | Bytes (Raw) | `[WHAT]` Remaining free space on CSV `[WHY]` Alerts on `< 15%` headroom `[RULE]` Raw integer bytes | — | 
| Virtual Networking | vSwitch | Virtual Switch Name | `[].Name` | `vswitches.json` | Text | `[WHAT]` Hyper-V vSwitch name `[WHY]` Maps VMs to physical uplinks `[RULE]` Direct string | — | 
| Virtual Networking | vSwitch | Switch Type | `[].SwitchType` | `vswitches.json` | Status | `[WHAT]` `External` / `Internal` / `Private` `[WHY]` Distinguishes LAN-connected vs isolated switches `[RULE]` Direct enum | — | 
| Virtual Networking | vNIC | MAC Address | `[].MacAddress` | `vm_network_adapters.json` | MAC | `[WHAT]` VM virtual NIC MAC address `[WHY]` Cross-reference with physical switches & DHCP `[RULE]` Direct hex string | — | 
| Virtual Networking | vNIC | Access VLAN ID | `[].AccessVlanId` | `vm_network_vlans.json` | Integer | `[WHAT]` 802.1Q VLAN tag assigned to vNIC `[WHY]` L2 segmentation & migration mapping `[RULE]` Join on `VMId` + adapter name | — | 
| Virtual Networking | vNIC | Guest IP Addresses | `[].IPAddresses` | `vm_network_adapters.json` | IP Array | `[WHAT]` Live IPv4/IPv6 reported via KVP Exchange `[WHY]` Cross-sheet join to guest OS reports `[RULE]` Direct array (empty when VM Off or KVP missing) | — | 
| Vulnerabilities & EOL | Lifecycle *(External DB)* | Windows Server Extended EOL | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official Microsoft Extended Support end date (`2016 = Jan 12, 2027`) `[WHY]` Host OS upgrade planning `[RULE]` Join on `host_os_hardware.OSEdition` + `OSBuildNumber` | — | 
| Vulnerabilities & EOL | Security *(External DB)* | Critical / High CVE Count | *External Master DB* | `External Master DB` | Count | `[WHAT]` Unpatched Microsoft Security Advisories `[WHY]` Patch urgency `[RULE]` Join on `host_os_hardware.OSBuildNumber` | — | 

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: PowerShell `Hyper-V` + `FailoverClusters` (`PowerShell` ONLY — Zero Third-Party Dependencies)

* **File 1 (`hyperv_commands.txt`):** Dynamically synced to selected report sheets (`output_filename|powershell_command_key|optional_bool`):

```text
host_os_hardware.json|HOST_OS_HW|false
vmhost.json|VMHOST|false
cluster_info.json|CLUSTER_INFO|true
cluster_nodes.json|CLUSTER_NODES|true
cluster_csv.json|CLUSTER_CSV|true
cluster_networks.json|CLUSTER_NETWORKS|true
host_volumes.json|HOST_VOLUMES|false
vms.json|VMS|false
vm_hard_disk_drives.json|VM_DRIVES|false
vm_vhds.json|VM_VHDS|false
vm_snapshots.json|VM_SNAPSHOTS|false
vm_network_adapters.json|VM_NICS|false
vm_network_vlans.json|VM_VLANS|false
vswitches.json|VSWITCHES|false
vm_integration_services.json|VM_KVP|true
vm_security.json|VM_SECURITY|true
```

* **File 2 (`collect_hyperv_ps.ps1`):**

  * Runs locally on a Hyper-V host or remotely across a list of hosts via `-ComputerName` (WinRM).

  * Supports `-Test` dry-run flag (verifies `vmms` status, `Hyper-V` module availability, and `Get-VMHost` only).

  * Auto-detects if `Hyper-V` PowerShell module is missing and cleanly switches to **Method #2 (`root\virtualization\v2` WMI/CIM fallback)**, logging the mode in `collection_manifest.json`.

  * Walks `ParentPath` recursively on `Get-VHD` so **every `.avhdx` / `.avhd` file in a chained checkpoint** is captured alongside its base `.vhdx`.

  * Serializes all timestamps as strict ISO-8601 UTC (`ToUniversalTime().ToString("o")`), outputs clean UTF-8 JSON (`ConvertTo-Json -Depth 5`), writes `collection-date.json`, and archives everything with `Compress-Archive` into `microsoft_hyperv_raw_<host>_<timestamp>.zip`.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail | 
| ----- | ----- | ----- | ----- | 
| **1** | **Type D** *(Identity)* | **The `HypervisorPresent = True` Physical Host Trap** | Enabling the Hyper-V role demotes the physical Windows Server OS into the Root Partition, causing `Win32_ComputerSystem.HypervisorPresent` to return `True` on **both** physical hosts and guest VMs. Always verify `Manufacturer`/`Model` (e.g. `Dell Inc.` vs `Microsoft Corporation / Virtual Machine`) and `vmms` service status. | 
| **2** | **Type D** *(Storage Math)* | **CSV Double-Counting Across Cluster Nodes** | Every node in a 4-node WSFC mounts `C:\ClusterStorage\Volume1`. Summing `Get-Volume` across all 4 nodes inflates a 10 TiB SAN LUN into 40 TiB. Always collect shared storage **once per cluster** via `Get-ClusterSharedVolume`. | 
| **3** | **Type D** *(Storage Math)* | **`Get-VHD.FileSize` (Actual) vs. `Get-VHD.Size` (Max Ceiling) & Layer Mixing** | `FileSize` is actual physical bytes on host storage today; `Size` is the thin-provisioned ceiling. Never confuse them, and never add host CSV/volume capacity to `.vhdx` capacities (the `.vhdx` files live *inside* the host volume). | 
| **4** | **Type C / D** *(Checkpoints)* | **Checkpoint Traps: Orphaned `.avhdx`, Legacy `.avhd`, Chained Deltas & `(GB)` Header Bug** | (a) `Checkpoint` is a **count**, NEVER gigabytes. (b) Sum `FileSize` across **all** `VhdType == "Differencing"` files in a chain—never include the base `.vhdx`. (c) Backup tools can leave orphaned `.avhdx` files where `Get-VMSnapshot` is empty (`ParentSnapshotId` null) while `Get-VHD` still shows `Differencing`—treat `Get-VHD` as authoritative for storage impact. (d) Gen 1 VMs create `.avhd` files, not `.avhdx`. | 
| **5** | **Type A** *(Missing Disks)* | **Pass-Through Raw SAN LUNs Are Invisible to `Get-VHD`** | VMs with raw SAN LUNs mapped directly (`DiskNumber` / `PHYSICALDRIVE#`) have `Path = null` and are completely skipped by `Get-VHD`. Always inspect `Get-VMHardDiskDrive` for non-null `DiskNumber`. | 
| **6** | **Type B** *(Guest State)* | **Empty `Guest_IP_Addresses` Is Usually Normal (Not a Script Bug)** | Hyper-V retrieves guest IPs via **Integration Services (KVP Exchange)**. Powered-off VMs or Linux/Windows guests without active KVP legitimately return `IPAddresses: []`. | 
| **7** | **Type C / B** *(Keys & Module)* | **Duplicate `VMName` Collisions & Missing `Hyper-V` PS Module** | Hyper-V permits duplicate VM display names on the same host—always join on **`VMId` (GUID)**. If `Get-VM` throws `CommandNotFoundException` because the admin omitted `Hyper-V-PowerShell`, fall back to `Get-CimInstance -Namespace root\virtualization\v2`. | 
| **8** | **Type D** *(Lifecycle)* | **Windows Server 2016 Extended Support Ends January 12, 2027** | Any Hyper-V host still running Windows Server 2016 reaches complete End of Life on **Jan 12, 2027**. Flag immediately for upgrade to Windows Server 2025 or Azure Local. | 