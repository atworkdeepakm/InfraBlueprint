# Device Blueprint: IBM AIX (7.3 / 7.2 / 7.1 on IBM Power Systems / PowerVM)

> **Schema Version:** `1.0` | **Blueprint ID:** `ibm-aix-powervm` | **Domain:** `Compute / OS & Bare-Metal`
>
> **Verification Status:** `official-verified` *(IBM Documentation — AIX 7.3 & 7.2 Command Reference, PowerVM LPAR & VIOS Administration, IBM AIX Support Lifecycle Policy — exact late-2026 Technology Level (TL) EOS dates flagged where live verification is required)*
>
> **Scope:** Single AIX LPAR (Logical Partition) or Standalone Power Server *(Pre-Parsing Collection Blueprint — Zero ETL/SQL; 100% Generic Synthetic Data using RFC 5737 Test IPs)*

## 1. Tool Selection Metadata (5-Step Flow & Version Delta Matrix)

### 5-Step Wizard Mapping

* **Step 1 — Device Type:** `Compute / OS & Bare-Metal`

* **Step 2 — Brand:** `IBM`

* **Step 3 — Device Model / Deployment Tier:**

  1. **PowerVM LPAR (Micro-Partitioned / Shared Processor Pool):** Most common enterprise deployment—AIX running as a virtualized Logical Partition on IBM Power10 / Power9 / Power8 hardware, backed by Dual VIOS (Virtual I/O Servers) using vSCSI or NPIV Fibre Channel.

  2. **Dedicated-CPU AIX LPAR:** Mission-critical database LPAR (Oracle / SAP / DB2) assigned dedicated physical Power cores.

  3. **PowerHA SystemMirror Cluster (Active-Passive HA):** Two or more AIX LPARs sharing SAN Volume Groups with automated failover.

* **Step 4 — OS / Technology Level (TL) Track (Canonical Base + Version Deltas):**

| Version Track | Status (Dec 2026) | `oslevel -s` Format | Hardware Support | Version Delta / Lifecycle Notes |
| ----- | ----- | ----- | ----- | ----- |
| **AIX 7.3 (TL2 / TL3 / TL4)** *(Canonical Base)* | **Current Flagship** | `7300-03-01-2446` | Power11 / Power10 / Power9 | Current long-term flagship track; modern OpenSSH, `ksh93`, enhanced Power10 MMA/encryption support. *\[Needs Official Doc Verification for exact latest TL/SP build\]* |
| **AIX 7.2 (TL5)** | **Aging / Extended Support** | `7200-05-09-2446` | Power10 / Power9 / Power8 | **Amber Lifecycle Alert:** Widely deployed enterprise baseline; verify exact End of Support / Extended Support cutoff against IBM AIX Lifecycle Matrix *\[Needs Official Doc Verification\]*. |
| **AIX 7.1 & Older** *(e.g. `7.1`, `6.1`)* | **End of Support (EOS)** | `7100-05-10-2220` | Legacy Power8 / Power7 | **Red Lifecycle Alert:** AIX 7.1 reached standard End of Support in **April 2023** (6.1 in 2017). High migration & security priority—same core `prtconf`/`lsvg`/`lparstat` commands work identically. |

* **Step 5 — Ranked Collection Methods:**

  1. **`#1 SSH CLI (POSIX sh / ksh — TCP 22)`** — *Preferred & universal across all AIX 6.1–7.3 LPARs; zero third-party agents or Bash required.* -> `mode: two-file-script`, `language: bash` *(runs locally on jump host, executes POSIX `sh`/`ksh` commands remotely over SSH)* **ONLY**.

  2. **`#2 IBM HMC (Hardware Management Console) REST API / CLI`** — *Complementary frame-level method for physical Power chassis serials, firmware, and LPAR-to-Frame mapping (`lssyscfg`).* -> `mode: manual-runbook` *(zero scripts)*.

### External Lifecycle Lookup Keys (`lifecycleKeys`)

* **`cpeVendor`:** `ibm`

* **`cpeProduct`:** `aix`

* **`endoflifeSlug`:** `null` *(Track via Master DB from IBM AIX Support Lifecycle Matrix & IBM Security Bulletins)*

* **Device-Collected vs. External Master DB Separation:**

  * *Collected from Device:* `oslevel -s` (Version-TL-SP-YYWW), `uname -M` (Machine Type-Model, e.g., `IBM,9080-M9S`), `uname -u` (Machine Serial), `lslpp -l` (Installed Filesets), `emgr -l` (Interim Security Fixes / eFixes).

  * *Joined from External Master DB:* AIX Release & TL End-of-Support Dates, IBM Power Hardware EOSL (`Power8`, `Power9`), IBM Security Advisories (CVEs / APARs).

## 2. System Architecture & Data Flow

### Control Plane vs. Data Plane

* **Control Plane (AIX OS & ODM Database — What We Query):**

  * **Object Data Manager (ODM):** AIX's structured system registry storing device definitions (`lsdev`), attributes (`lsattr`), and software inventory (`lslpp`).

  * **Logical Volume Manager (LVM):** Manages **Physical Volumes (`hdisk#`) → Volume Groups (`rootvg`, `datavg`) → Logical Volumes (`lv*`) → JFS2 Filesystems (`df -k`)** in fixed **Physical Partition (`PP`)** chunks.

  * **PowerVM Hypervisor Interface:** Exposed inside the LPAR via `lparstat -i` (Entitled Capacity, Virtual CPUs, Shared Pool, Mode) and `prtconf` (Hardware Model, Serial, RAM).

* **Data Plane (VIOS / SAN / Network — Never Modified by Collector):**

  * **Storage Paths:** Physical Fibre Channel HBAs (`fcs0`, `fcs1`) or Virtual Fibre Channel (**NPIV**) / **vSCSI** adapters mapped through Dual VIOS to SAN LUNs managed by **MPIO (`lspath`)**.

  * **Networking:** Shared Ethernet Adapters (SEA) / Virtual Ethernet (`en0`, `en1`) and EtherChannels (`ent#`).

### 2D Infrastructure Architecture Layout (`viewBox="0 0 1240 620"`)

```text
[ TOP — COLLECTION & MANAGEMENT CONTROL PLANE ]
  Collector Jump Host (Bash SSH Wrapper -> Remote POSIX sh/ksh)
        │  SSH TCP 22 (Read-Only Non-Root User + Optional sudo for fcstat/lscfg)
        ▼
  IBM AIX LPAR (AIX-ERP-01 — AIX 7.3 TL3 on Power10)
    ├── System & PowerVM Identity (oslevel -s, prtconf, lparstat -i, uname -M/-u)
    ├── ODM Device Registry (lsdev, lsattr, lscfg) & Software (lslpp -l, emgr -l)
    └── Users & Services (lsuser ALL, lssrc -a)

[ MIDDLE — AIX LVM STORAGE & NETWORKING LAYER ]
  LVM: Volume Groups (rootvg, datavg) ──► Logical Volumes (lsvg -l) ──► JFS2 Filesystems (df -k)
  Networking: Interfaces (ifconfig -a) ──► Routes (netstat -rn) ──► Listening Ports (netstat -Aan)

[ BOTTOM — POWERVM VIOS & SAN MPIO DATA PLANE ]
  Physical Volumes (lspv -> hdisk0..N) ◄──► MPIO Multipathing (lspath: Enabled / Failed)
        └──► Fibre Channel / NPIV Adapters (fcs0, fcs1 -> fcstat WWPNs) ──► Dual VIOS / SAN Fabric
```

## 3. Collection Methods & Method-Specific Requirements

### Method #1: SSH CLI (POSIX `sh`/`ksh` — Preferred, TCP 22)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `<AIX_LPAR_IP_or_FQDN>`

  * **Required Port:** `SSH TCP 22` *(Collector Jump Host → AIX LPAR)*

  * **Least-Privilege Role:** Dedicated non-root local user (`collector_ro`) — 90% of AIX inventory commands (`oslevel`, `prtconf`, `lparstat`, `lspv`, `lsvg`, `df`, `lsdev`, `lspath`, `ifconfig`, `netstat`, `lslpp`) run **without `root`**! *(Optional `sudo` NOPASSWD only for `fcstat`, `lscfg -vp`, and `bootinfo -s` if restricted.)*

  * **Auth Mechanism:** SSH Key (Preferred) or Password

#### Client Onboarding Steps (AIX CLI — \~2 Minutes)

1. Log into `<AIX_LPAR_IP>` as `root`.

2. Create a dedicated read-only user (`collector_ro`) with default `ksh` shell:

   ```sh
   mkuser pgrp='staff' home='/home/collector_ro' shell='/usr/bin/ksh' collector_ro
   passwd collector_ro
   ```

3. *(Optional — for FC WWPNs & hardware VPD)* Add narrow read-only `sudoers` entries via `visudo`:

   ```text
   collector_ro ALL=(root) NOPASSWD: /usr/bin/fcstat, /usr/sbin/lscfg -vp, /usr/sbin/bootinfo -s *
   ```

4. Confirm SSH TCP 22 is reachable from the collector jump host.

#### 1-Minute Verification Test (`ssh`)

```bash
ssh collector_ro@<AIX_LPAR_IP> "oslevel -s; uname -M; lparstat -i | head -n 10"
```

*(Expects `7300-xx-xx-xxxx`, IBM machine type-model, and LPAR CPU entitlement output.)*

### Method #2: IBM HMC REST API / CLI (Complementary Runbook)

* **4-Column Prerequisites Strip:**

  * **Target Endpoint:** `<HMC_IP>` (`HTTPS TCP 12443` for REST or `SSH TCP 22`)

  * **Required Port:** `TCP 12443` / `TCP 22`

  * **Least-Privilege Role:** `hmcviewer` *(Built-in read-only HMC role)*

  * **Auth Mechanism:** SSH Key / HMC Login

* **Manual Runbook Checklist:** Run `lssyscfg -r sys -F name,type_model,serial_num,state` and `lssyscfg -r lpar -m <frame> -F name,lpar_id,state,os_version` to map every AIX LPAR to its physical Power frame.

### Official Documentation Links

* **IBM Docs — AIX 7.3 Command Reference:** `https://www.ibm.com/docs/en/aix/7.3?topic=reference-aix-commands`

* **IBM Docs — `lparstat` & PowerVM Shared Processor Pools:** `https://www.ibm.com/docs/en/aix/7.3?topic=l-lparstat-command`

* **IBM AIX Support Lifecycle Information:** `https://www.ibm.com/support/pages/aix-support-lifecycle-information`

## 4. Verified AIX CLI Commands & Unit Semantics

### POSIX `ksh`/`sh` Compatibility Rules

* **Never Assume `bash` Is Installed:** Standard AIX installations ship with `/usr/bin/ksh` and `/usr/bin/sh`—not GNU `bash`, and AIX's `df`, `ps`, and `ls` do **not** accept GNU flags like `--output` or `-h` on older releases! Always use native AIX flags (`df -k`, `lsvg -o`, `lparstat -i`).

### Verified Read-Only AIX Commands (16 Core Commands -> `.txt`)

| \# | Output File | AIX Command | Feeds Report Sheet(s) | Scope / Notes |
| ----- | ----- | ----- | ----- | ----- |
| 1 | `oslevel.txt` | `oslevel -s; uname -a; uname -M; uname -u` | System Summary, Vulnerabilities & EOL | Exact `VVRR-TL-SP-YYWW` build, hostname, IBM Machine Type-Model, and Machine Serial |
| 2 | `prtconf.txt` | `prtconf` | System Summary, Hardware & PowerVM | System Model, Serial, Processor Type/Clock, Memory Size (MB), Firmware Version, Network & Storage summary |
| 3 | `lparstat.txt` | `lparstat -i` | Hardware & PowerVM | **Authoritative PowerVM CPU/RAM:** `Partition Name`, `Partition Number`, `Type` (`Shared-SMT-8`), `Entitled Capacity`, `Online Virtual CPUs`, `Maximum Capacity`, `Online Memory` (MB), `Shared Pool ID` |
| 4 | `uptime_boot.txt` | `uptime; who -b` | System Summary | System uptime, load averages, and last boot timestamp |
| 5 | `lspv.txt` | `lspv` | Disks & LVM Storage | Every `hdisk#`, PVID, assigned Volume Group (`rootvg`/`datavg`/`None`), and `active` state |
| 6 | `lsvg_detail.txt` | `for vg in $(lsvg -o); do lsvg $vg; lsvg -l $vg; done` | Disks & LVM Storage | Per-VG `PP SIZE` (MB), `TOTAL PPs`, `FREE PPs`, `USED PPs`, and Logical Volume layout (`LV NAME`, `TYPE`, `LPs`, `PPs`, `MOUNT POINT`) |
| 7 | `df_k.txt` | `df -k` | Disks & LVM Storage | Mounted JFS2/NFS filesystems in **1024-byte blocks (KiB)** (`1024-blocks`, `Free`, `%Used`, `Mounted on`) |
| 8 | `lspath.txt` | `lspath -F "name:status:parent:connection"` | SAN Multipathing & HBAs | MPIO path health (`Enabled` / `Failed` / `Missing`) per `hdisk#` and adapter (`fscsi0`/`vscsi0`) |
| 9 | `fcstat.txt` | `for fc in $(lsdev -Cc adapter -F name \| grep ^fcs); do echo "=== $fc ==="; fcstat $fc; done` | SAN Multipathing & HBAs | **Authoritative SAN Initiator WWPNs** (`World Wide Port Name`), `World Wide Node Name`, `Port Speed (running)`, Link Status, and FC error counters |
| 10 | `lsdev_hw.txt` | `lsdev -C` | Hardware & PowerVM | Complete ODM device inventory (processors, memory, adapters, disks, virtual devices) |
| 11 | `ifconfig_net.txt` | `ifconfig -a` | Networking & Ports | All L3 interfaces (`en0`, `en1`, `lo0`), IPv4/IPv6 addresses, netmasks (hex!), MTU, and `UP`/`RUNNING` flags |
| 12 | `netstat_routes.txt` | `netstat -rn` | Networking & Ports | Active IPv4/IPv6 routing table & default gateway |
| 13 | `netstat_ports.txt` | `netstat -Aan \| grep LISTEN` | Networking & Ports | Active listening TCP/UDP service ports |
| 14 | `lssrc_services.txt` | `lssrc -a` | Services & Users | System Resource Controller (SRC) subsystems (`sshd`, `ntpd`, `clstrmgrES`, etc.) and `active`/`inoperative` status |
| 15 | `lslpp_software.txt` | `lslpp -l; emgr -l` | Software & Patches, Vulnerabilities & EOL | Installed AIX filesets & versions + installed **eFixes (interim security patches)** |
| 16 | `lsuser_all.txt` | `lsuser -a id pgrp groups account_locked rlogin ALL` | Services & Users | Local user accounts, groups, locked status, and remote login flags |

### Unit Semantics Reference

* **Memory (`prtconf` & `lparstat -i`):** Reported in **MB** (MiB) (e.g., `65536 MB` = 64 GiB).

* **Filesystems (`df -k`):** Reported in **1024-byte blocks (KiB)** — multiply by `1024` for Bytes or divide by $1024^2$ for GiB.

* **LVM Volume Groups (`lsvg`):** Reported in **Physical Partitions (`PPs`)** × `PP SIZE` (MB) — e.g., `1024 PPs * 256 MB = 262,144 MB (256 GiB)`.

* **Netmasks (`ifconfig -a`):** AIX prints IPv4 netmasks in **hexadecimal** (e.g., `0xffffff00` = `/24` / `255.255.255.0`).

## 5. Zero-Access Synthetic Payload Contract

> **Notice:** All outputs below are **100% synthetic generic examples** grounded in official IBM AIX 7.3 command output formats using RFC 5737 test IP `192.0.2.60`.

### `oslevel.txt` & `lparstat.txt` (Excerpt)

```text
7300-03-01-2446
AIX AIX-ERP-01 3 7 00F8A1B24C00
IBM,9080-M9S

Node Name                                  : AIX-ERP-01
Partition Name                             : AIX-ERP-01
Partition Number                           : 12
Type                                       : Shared-SMT-8
Mode                                       : Uncapped
Entitled Capacity                          : 4.00
Online Virtual CPUs                        : 8
Maximum Virtual CPUs                       : 16
Online Memory                              : 65536 MB
Shared Pool ID                             : 0
```

### `lspath.txt` (`lspath -F "name:status:parent:connection"`)

```text
hdisk0:Enabled:vscsi0:810000000000
hdisk0:Enabled:vscsi1:820000000000
hdisk1:Enabled:fscsi0:5005076810110001,1000000000000
hdisk1:Failed:fscsi1:5005076810120001,1000000000000
```

## 6. Minimal Relational Object Model (Arrows.app & Draw.io Compatible)

```mermaid
flowchart LR
    SYS(("System Summary\n[PK: Hostname + Machine Serial]\noslevel.txt + prtconf.txt"))
    LPAR(("Hardware & PowerVM\n[FK: Hostname]\nlparstat.txt + lsdev_hw.txt"))
    EOL(("Vulnerabilities & EOL\n[Master DB: oslevel -s + Machine Model]"))

    LVM(("Disks & LVM Storage\n[PK: VG / LV / Mount]\nlspv.txt + lsvg_detail.txt + df_k.txt"))
    SAN(("SAN Multipathing & HBAs\n[PK: hdisk / fcs#]\nlspath.txt + fcstat.txt"))
    NET(("Networking & Ports\n[PK: Interface / IP]\nifconfig_net.txt + netstat_routes.txt"))
    SW(("Software, Patches & Services\n[FK: Hostname]\nlslpp_software.txt + lssrc_services.txt"))

    SYS -->|Hostname| LPAR
    SYS -.->|oslevel + Model| EOL
    SYS -->|Hostname| LVM
    SYS -->|Hostname| NET
    SYS -->|Hostname| SW
    LVM -->|hdisk#| SAN
```

## 7. 8-Column Pre-Parsing Report Header Specification

> **Strict Standards:** 1 raw field per row; zero commas in `Raw Field Path`; raw units preserved; plain-English `[WHAT] / [WHY] / [RULE]` logic.

| Report Name | Main Column Name | Column Name | Raw Field Path | File Name | Metric / Unit Type | Logics if any | Clickable |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| System Summary | Identity | Hostname | `Node Name` | `lparstat.txt` | Text | `[WHAT]` AIX LPAR hostname `[WHY]` Primary server identifier `[RULE]` Direct string | — |
| System Summary | OS & Lifecycle | AIX OS Level (`oslevel -s`) | `line[0]` | `oslevel.txt` | Text | `[WHAT]` Exact `VVRR-TL-SP-YYWW` build (`7300-03-01-2446`) `[WHY]` Lifecycle & IBM APAR/CVE correlation `[RULE]` Direct string | Vulnerabilities & EOL |
| System Summary | Hardware | Power Machine Model | `System Model` | `prtconf.txt` | Text | `[WHAT]` IBM Power frame model (`IBM,9080-M9S`) `[WHY]` Hardware EOSL & Power10/11 refresh planning `[RULE]` Direct string | Vulnerabilities & EOL |
| System Summary | Hardware | Machine Serial Number | `Machine Serial Number` | `prtconf.txt` | Text | `[WHAT]` Physical Power chassis serial `[WHY]` Maps multiple LPARs to the same physical Power frame `[RULE]` Direct string | — |
| Hardware & PowerVM | Compute | Entitled Capacity (Cores) | `Entitled Capacity` | `lparstat.txt` | Float (Cores) | `[WHAT]` Guaranteed physical Power cores (`4.00`) `[WHY]` **True licensing & sizing metric** (do NOT confuse with Virtual CPUs!) `[RULE]` Direct float | — |
| Hardware & PowerVM | Compute | Online Virtual CPUs | `Online Virtual CPUs` | `lparstat.txt` | Count | `[WHAT]` Max vCPUs visible to AIX (`8`) `[WHY]` Shows uncapped burst ceiling `[RULE]` Direct integer | — |
| Hardware & PowerVM | Compute | Online Memory (MB) | `Online Memory` | `lparstat.txt` | MB (Raw) | `[WHAT]` Active LPAR RAM in MB `[WHY]` Memory sizing (`÷ 1024 = GiB`) `[RULE]` Strip `MB` suffix | — |
| Disks & LVM Storage | Filesystem | Mount Point | `Mounted on` | `df_k.txt` | Path | `[WHAT]` Mounted filesystem path (`/`, `/oracle`, `/var`) `[WHY]` Workload & capacity mapping `[RULE]` Direct string | — |
| Disks & LVM Storage | Capacity | Filesystem Size (KiB) | `1024-blocks` | `df_k.txt` | KiB (Raw) | `[WHAT]` Total filesystem size in 1024-byte blocks `[WHY]` Storage migration sizing (`÷ 1024^2 = GiB`) `[RULE]` Raw integer KiB | — |
| Disks & LVM Storage | Capacity | Filesystem Used % | `%Used` | `df_k.txt` | Percent | `[WHAT]` Space utilization percentage `[WHY]` Alerts on `> 85%` full filesystems `[RULE]` Strip `%` suffix | — |
| SAN Multipathing & HBAs | MPIO | Path Status | `field[1]` | `lspath.txt` | Status | `[WHAT]` `Enabled` / `Failed` / `Missing` `[WHY]` Detects degraded SAN multipathing before outage `[RULE]` Split `:` delimiter; flag any non-`Enabled` | — |
| SAN Multipathing & HBAs | Fibre Channel | Initiator WWPN | `World Wide Port Name` | `fcstat.txt` | WWPN | `[WHAT]` Physical/NPIV HBA WWPN `[WHY]` Joins AIX LPAR directly to SAN switch & storage array zoning `[RULE]` Normalize hex string | — |
| Networking & Ports | Interface | IPv4 Address | `inet` | `ifconfig_net.txt` | IPv4 | `[WHAT]` Configured interface IP `[WHY]` Network & CMDB reconciliation `[RULE]` Direct IP string (convert hex netmask `0xffffff00`) | — |
| Vulnerabilities & EOL | Lifecycle *(External DB)* | AIX Release / TL EOS Date | *External Master DB* | `External Master DB` | Date | `[WHAT]` Official IBM End of Support date (`7.1 = Apr 2023`) `[WHY]` AIX modernization planning `[RULE]` Join on `oslevel -s` prefix | — |

## 8. Method-Driven 2-File Collector Scripts Specification

### Method #1: SSH CLI (`Bash` Jump-Host Wrapper Executing Remote POSIX `sh`/`ksh`)

* **File 1 (`aix_commands.txt`):** Dynamically synced to selected report sheets (`output_filename|aix_posix_command`):

```text
oslevel.txt|oslevel -s; uname -a; uname -M; uname -u
prtconf.txt|prtconf
lparstat.txt|lparstat -i
uptime_boot.txt|uptime; who -b
lspv.txt|lspv
lsvg_detail.txt|for vg in $(lsvg -o); do echo "=== $vg ==="; lsvg $vg; lsvg -l $vg; done
df_k.txt|df -k
lspath.txt|lspath -F "name:status:parent:connection"
fcstat.txt|for fc in $(lsdev -Cc adapter -F name | grep ^fcs); do echo "=== $fc ==="; fcstat $fc 2>&1; done
lsdev_hw.txt|lsdev -C
ifconfig_net.txt|ifconfig -a
netstat_routes.txt|netstat -rn
netstat_ports.txt|netstat -Aan | grep LISTEN
lssrc_services.txt|lssrc -a
lslpp_software.txt|lslpp -l; echo "=== EFIXES ==="; emgr -l
lsuser_all.txt|lsuser -a id pgrp groups account_locked rlogin ALL
```

* **File 2 (`collect_aix_ssh.sh`):**

  * Runs on a Linux/macOS jump host (or WSL), connects to `<AIX_LPAR_IP>` over SSH TCP 22, loops File 1 using pure POSIX `sh`/`ksh` syntax, writes `collection-date.json`, and archives all `.txt` outputs into `ibm_aix_raw_<host>_<timestamp>.zip`.

## 9. Collection & Validation Traps (Types A–D)

| Trap # | Discrepancy Type | Title | Technical Root Cause & Validation Guardrail |
| ----- | ----- | ----- | ----- |
| **1** | **Type D** *(PowerVM CPU Math)* | **Confusing `Entitled Capacity` With `Online Virtual CPUs` or SMT Threads** | An AIX LPAR with `Entitled Capacity: 4.00`, `Online Virtual CPUs: 8`, and `SMT-8` shows **64 logical CPUs** in `prtconf`/`bindprocessor`. Never size a migration or Oracle/IBM PVU license off 64 logical threads—use **`Entitled Capacity`** (`4.00` physical Power cores) and **`Online Virtual CPUs`**! |
| **2** | **Type B** *(Shell Compatibility)* | **Running GNU/Bash Syntax on AIX Fails** | AIX defaults to `/usr/bin/ksh` and does not include GNU `bash` or GNU `df --output` flags. Always write pure POSIX `sh`/`ksh` commands. |
| **3** | **Type C** *(Hex Netmasks)* | **`ifconfig -a` Prints Netmasks in Hexadecimal (`0xffffff00`)** | AIX outputs `netmask 0xffffff00` instead of `255.255.255.0`. Convert hex masks to dotted-quad or CIDR (`/24`) during parsing. |
| **4** | **Type D** *(Storage Layering)* | **Double-Counting `lspv` + `lsvg` + `df -k`** | Physical disks (`hdisk#`) belong to Volume Groups (`lsvg`), which contain JFS2 filesystems (`df -k`). Never sum all three layers together! |
| **5** | **Type A** *(Multiple LPARs / 1 Frame)* | **Same `Machine Serial Number` Across 10 AIX LPARs** | All LPARs running on the same physical IBM Power frame report the identical `Machine Serial Number` in `prtconf`. Deduplicate by `Machine Serial Number` when counting physical Power servers! |
| **6** | **Type D** *(Lifecycle)* | **AIX 7.1 & 6.1 Are Past End of Support** | AIX 7.1 (`7100-*`) reached standard EOS in April 2023. Flag any `oslevel -s` starting with `7100` or `6100` immediately. |