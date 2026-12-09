#!/usr/bin/env python3
"""
InfraBlueprint — Reusable OpenAPI GET Extractor (Microsoft Graph v1.0 + Generic OpenAPI 3)

Pulls official Microsoft Graph pre-sliced OpenAPI v1.0 YAML files and Microsoft's official
Kibali least-privilege permissions.json, filters strictly to safe read-only GET endpoints
(blocking private user content like emails/chats/files by default), and generates:
  1. <out_dir>/<profile>_openapi_catalog.xlsx
       - Tab 1: Endpoints_Catalog (verified GET URIs, pagination, official least-privilege scopes)
       - Tab 2: Flattened_Fields  (atomic 1-field-per-row schema paths, data types, unit hints)
       - Tab 3: Baseline_Draft_8Col (job-style 8-column starter sheet for Core M365 Baseline)
  2. <out_dir>/synthetic_samples/*.json   (RFC 5737 schema-generated sample payloads)
  3. <out_dir>/schema_contracts.json      (machine-readable validation rules for Validate tab)
  4. <out_dir>/<profile>_summary.md       (Inventory Gate summary to review before Antigravity)

Also reusable on ANY vendor OpenAPI 3 .yaml/.json file via --openapi-file.

Requirements:
    pip install pyyaml openpyxl
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import yaml
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

# Use C-accelerated LibYAML loader when available (10-20x faster on large OpenAPI specs)
YAML_LOADER = getattr(yaml, "CSafeLoader", yaml.SafeLoader)

RAW_OPENAPI_BASE = (
    "https://raw.githubusercontent.com/microsoftgraph/"
    "msgraph-sdk-powershell/main/openApiDocs/v1.0"
)
RAW_PERMISSIONS_URL = (
    "https://raw.githubusercontent.com/microsoftgraph/"
    "microsoft-graph-devx-content/master/permissions/new/permissions.json"
)
GITHUB_WORKLOADS_API = (
    "https://api.github.com/repos/microsoftgraph/"
    "msgraph-sdk-powershell/contents/openApiDocs/v1.0?ref=main"
)

# Pre-defined clean device profiles (separating Core M365 from Intune / Defender sub-services)
PROFILES: Dict[str, Dict[str, Any]] = {
    "core-m365": {
        "description": "Core M365 Tenant (Entra Core, Licenses & Expiry, Users, Groups, Apps, Reports, SPO/Teams root)",
        "workloads": [
            "Identity.DirectoryManagement.yml",
            "Users.yml",
            "Groups.yml",
            "Applications.yml",
            "Reports.yml",
            "Sites.yml",
            "Teams.yml",
            "Identity.SignIns.yml",
            "Identity.Governance.yml",
        ],
        "include_prefixes": [
            "/organization",
            "/domains",
            "/subscribedSkus",
            "/directory/subscriptions",
            "/directoryRoles",
            "/devices",
            "/users",
            "/groups",
            "/applications",
            "/servicePrincipals",
            "/oauth2PermissionGrants",
            "/reports",
            "/sites",
            "/teams",
            "/policies",
            "/identity/conditionalAccess",
            "/auditLogs",
            "/roleManagement/directory",
            "/admin/serviceAnnouncement",
            "/admin/sharepoint",
        ],
    },
    "intune": {
        "description": "Microsoft Intune MDM/MAM (Separate Device)",
        "workloads": [
            "DeviceManagement.yml",
            "DeviceManagement.Administration.yml",
            "DeviceManagement.Enrollment.yml",
            "Devices.CorporateManagement.yml",
        ],
        "include_prefixes": [
            "/deviceManagement",
            "/deviceAppManagement",
        ],
    },
    "defender": {
        "description": "Microsoft Defender XDR & Entra ID Protection (Separate Device)",
        "workloads": [
            "Security.yml",
            "Identity.SignIns.yml",
        ],
        "include_prefixes": [
            "/security",
            "/identityProtection",
        ],
    },
}

# Private end-user content segments excluded by default for infra/audit safety
PRIVATE_CONTENT_SEGMENTS = {
    "messages",
    "mailfolders",
    "chats",
    "calendar",
    "calendars",
    "calendargroups",
    "calendarview",
    "events",
    "contacts",
    "contactfolders",
    "drive",
    "drives",
    "onenote",
    "todo",
    "planner",
    "photo",
    "photos",
    "insights",
    "people",
    "presence",
    "activities",
    "inferenceclassification",
    "outlook",
    "onlinemeetings",
    "callrecords",
    "communications",
    "chats",
    "$value",
    "content",
    "attachments",
    "thumbnails",
    "versions",
    "workbook",
}

# Curated 12 Core M365 Baseline endpoints (used to tag In_Baseline + build Baseline_Draft_8Col)
CORE_M365_BASELINE_MAP: Dict[str, Dict[str, Any]] = {
    "/organization": {
        "sheet": "Tenant & Connections",
        "section": "Tenant Identity",
        "output_file": "organization.json",
        "key_fields": [
            ("Tenant ID", "value[].id", ""),
            ("Tenant Display Name", "value[].displayName", ""),
            ("On-Prem AD Sync Enabled", "value[].onPremisesSyncEnabled", ""),
            ("Last AD Sync Time (UTC)", "value[].onPremisesLastSyncDateTime", ""),
            ("Tenant Country", "value[].countryLetterCode", ""),
        ],
    },
    "/domains": {
        "sheet": "Tenant & Connections",
        "section": "Verified Domains",
        "output_file": "domains.json",
        "key_fields": [
            ("Domain Name", "value[].id", ""),
            ("Authentication Type", "value[].authenticationType", "Managed vs Federated (ADFS/Okta)"),
            ("Is Default Domain", "value[].isDefault", ""),
            ("Is Verified", "value[].isVerified", ""),
        ],
    },
    "/applications": {
        "sheet": "Groups & Apps",
        "section": "App Registrations",
        "output_file": "applications.json",
        "key_fields": [
            ("App Object ID", "value[].id", ""),
            ("Application (Client) ID", "value[].appId", ""),
            ("App Display Name", "value[].displayName", ""),
            ("Created Date (UTC)", "value[].createdDateTime", ""),
            ("Sign-In Audience", "value[].signInAudience", ""),
        ],
    },
    "/servicePrincipals": {
        "sheet": "Groups & Apps",
        "section": "Connected Enterprise Apps",
        "output_file": "service_principals.json",
        "key_fields": [
            ("Service Principal ID", "value[].id", ""),
            ("App Display Name", "value[].displayName", ""),
            ("Enterprise App Enabled", "value[].accountEnabled", ""),
            ("Service Principal Type", "value[].servicePrincipalType", ""),
        ],
    },
    "/subscribedSkus": {
        "sheet": "Subscriptions & Licensing",
        "section": "License Pool",
        "output_file": "subscribed_skus.json",
        "key_fields": [
            ("SKU ID", "value[].skuId", "Primary join key to user assignedLicenses.skuId"),
            ("SKU Part Number", "value[].skuPartNumber", ""),
            ("Capability Status", "value[].capabilityStatus", ""),
            ("Purchased Units (Enabled)", "value[].prepaidUnits.enabled", ""),
            ("Assigned Units (Consumed)", "value[].consumedUnits", ""),
            ("Unassigned Shelfware Units", "Derived", "Subtract consumedUnits from prepaidUnits.enabled"),
        ],
    },
    "/directory/subscriptions": {
        "sheet": "Subscriptions & Licensing",
        "section": "License Expiry & Renewal",
        "output_file": "directory_subscriptions.json",
        "key_fields": [
            ("Subscription ID", "value[].id", ""),
            ("SKU Part Number", "value[].skuPartNumber", ""),
            ("Subscription Status", "value[].status", ""),
            ("Total Licenses", "value[].totalLicenses", ""),
            ("Is Trial", "value[].isTrial", ""),
            ("Next Lifecycle / Expiry Date", "value[].nextLifecycleDateTime", "Monthly NCE plans show next monthly billing date"),
        ],
    },
    "/users": {
        "sheet": "Users & Roles",
        "section": "User Identity & Licenses",
        "output_file": "users.json",
        "key_fields": [
            ("User Object ID", "value[].id", ""),
            ("User Principal Name", "value[].userPrincipalName", ""),
            ("Display Name", "value[].displayName", ""),
            ("User Type", "value[].userType", "Member vs Guest"),
            ("Account Enabled", "value[].accountEnabled", "Flag false + assignedLicenses != empty for FinOps reclamation"),
            ("On-Prem AD Synced", "value[].onPremisesSyncEnabled", ""),
            ("Department", "value[].department", ""),
            ("Created Date (UTC)", "value[].createdDateTime", ""),
        ],
    },
    "/groups": {
        "sheet": "Groups & Apps",
        "section": "Directory Groups",
        "output_file": "groups.json",
        "key_fields": [
            ("Group ID", "value[].id", ""),
            ("Group Display Name", "value[].displayName", ""),
            ("Group Mail", "value[].mail", ""),
            ("Security Enabled", "value[].securityEnabled", ""),
            ("Mail Enabled", "value[].mailEnabled", ""),
            ("Visibility", "value[].visibility", ""),
        ],
    },
    "/directoryRoles": {
        "sheet": "Users & Roles",
        "section": "Privileged Admin Roles",
        "output_file": "directory_roles.json",
        "key_fields": [
            ("Role ID", "value[].id", ""),
            ("Role Display Name", "value[].displayName", "Highlight Global Administrator member counts"),
            ("Role Template ID", "value[].roleTemplateId", ""),
        ],
    },
    "/reports/getOffice365ActiveUserDetail(period='{period}')": {
        "sheet": "Workload Storage & Usage",
        "section": "Cross-Workload Activity (D30)",
        "output_file": "report_o365_active_users_d30.csv",
        "key_fields": [
            ("User Principal Name", "User Principal Name", "CSV report — verify displayConcealedNames is false"),
            ("Has Exchange License", "Has Exchange License", ""),
            ("Has OneDrive License", "Has OneDrive License", ""),
            ("Has SharePoint License", "Has SharePoint License", ""),
            ("Has Teams License", "Has Teams License", ""),
            ("Exchange Last Activity Date", "Exchange Last Activity Date", ""),
            ("Teams Last Activity Date", "Teams Last Activity Date", ""),
        ],
    },
    "/reports/getMailboxUsageDetail(period='{period}')": {
        "sheet": "Workload Storage & Usage",
        "section": "Exchange Mailbox Storage (D30)",
        "output_file": "report_mailbox_usage_d30.csv",
        "key_fields": [
            ("User Principal Name", "User Principal Name", ""),
            ("Mailbox Storage Used (Bytes)", "Storage Used (Byte)", "Convert Bytes / 1024^3 for GiB in report"),
            ("Item Count", "Item Count", ""),
            ("Prohibit Send Quota (Bytes)", "Prohibit Send Quota (Byte)", ""),
        ],
    },
    "/reports/getSharePointSiteUsageDetail(period='{period}')": {
        "sheet": "Workload Storage & Usage",
        "section": "SharePoint Storage (D30)",
        "output_file": "report_sharepoint_usage_d30.csv",
        "key_fields": [
            ("Site URL", "Site URL", ""),
            ("Storage Used (Bytes)", "Storage Used (Byte)", "Convert Bytes / 1024^3 for GiB in report"),
            ("Storage Allocated (Bytes)", "Storage Allocated (Byte)", ""),
            ("File Count", "File Count", ""),
            ("Root Web Template", "Root Web Template", ""),
        ],
    },
    "/reports/getOneDriveUsageAccountDetail(period='{period}')": {
        "sheet": "Workload Storage & Usage",
        "section": "OneDrive Storage (D30)",
        "output_file": "report_onedrive_usage_d30.csv",
        "key_fields": [
            ("Owner Principal Name", "Owner Principal Name", ""),
            ("Storage Used (Bytes)", "Storage Used (Byte)", "Convert Bytes / 1024^3 for GiB in report"),
            ("Storage Allocated (Bytes)", "Storage Allocated (Byte)", ""),
            ("File Count", "File Count", ""),
        ],
    },
}

# Important single-parameter endpoints we allow even when --max-params 0
ALLOWLIST_PARAM_PATHS = {
    "/teams/{team-id}/members",
    "/teams/{team-id}/channels",
    "/groups/{group-id}/members",
    "/groups/{group-id}/transitiveMembers",
    "/users/{user-id}/licenseDetails",
}


# ---------------------------------------------------------------------------
# HTTP Download + Local Cache
# ---------------------------------------------------------------------------
def download_cached(url: str, cache_path: Path, refresh: bool = False) -> Optional[Path]:
    if cache_path.exists() and not refresh and cache_path.stat().st_size > 0:
        return cache_path
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "InfraBlueprint-OpenAPI-Extractor/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = resp.read()
        cache_path.write_bytes(data)
        return cache_path
    except urllib.error.HTTPError as exc:
        print(f"  [WARN] HTTP {exc.code} downloading {url}", file=sys.stderr)
        return None
    except Exception as exc:
        print(f"  [WARN] Failed downloading {url}: {exc}", file=sys.stderr)
        return None


def list_remote_workloads() -> List[str]:
    req = urllib.request.Request(
        GITHUB_WORKLOADS_API,
        headers={
            "User-Agent": "InfraBlueprint-OpenAPI-Extractor/1.0",
            "Accept": "application/vnd.github+json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        items = json.loads(resp.read().decode("utf-8"))
    return sorted(
        item["name"] for item in items if isinstance(item, dict) and item.get("name", "").endswith(".yml")
    )


# ---------------------------------------------------------------------------
# Kibali permissions.json Inverter (Official Microsoft Least-Privilege Lookup)
# ---------------------------------------------------------------------------
def normalize_path_for_perm_lookup(path: str) -> str:
    p = path.strip()
    for prefix in ("/v1.0", "/beta"):
        if p.startswith(prefix + "/"):
            p = p[len(prefix):]
    # Replace OData function parameters e.g. (period='{period}') -> ()
    p = re.sub(r"\([^)]*\)", "()", p)
    # Replace {user-id} -> {id}
    p = re.sub(r"\{[^}]+\}", "{id}", p)
    return p.rstrip("/").lower() or "/"


def build_kibali_index(perm_file: Optional[Path]) -> Dict[str, Dict[str, Any]]:
    """
    Inverts Microsoft's official Kibali permissions.json into:
      normalized_path -> {
          "least_app": [perm, ...],
          "all_app": [perm, ...],
          "min_privilege_level": int | None,
      }
    """
    index: Dict[str, Dict[str, Any]] = {}
    if not perm_file or not perm_file.exists():
        return index

    data = json.loads(perm_file.read_text(encoding="utf-8"))
    permissions = data.get("permissions", {})
    if not isinstance(permissions, dict):
        return index

    for perm_name, perm_obj in permissions.items():
        if not isinstance(perm_obj, dict):
            continue
        schemes_meta = perm_obj.get("schemes", {})
        app_meta = schemes_meta.get("Application", {}) if isinstance(schemes_meta, dict) else {}
        priv_level = app_meta.get("privilegeLevel")
        if isinstance(priv_level, str) and priv_level.isdigit():
            priv_level = int(priv_level)

        for path_set in perm_obj.get("pathSets", []):
            if not isinstance(path_set, dict):
                continue
            scheme_keys = path_set.get("schemeKeys") or path_set.get("schemes") or []
            if "Application" not in scheme_keys:
                continue

            methods: Set[str] = set()
            for m in path_set.get("methods", []):
                for tok in str(m).split(","):
                    methods.add(tok.strip().upper())
            if "GET" not in methods:
                continue

            paths_dict = path_set.get("paths", {})
            if not isinstance(paths_dict, dict):
                continue

            for raw_p, meta_val in paths_dict.items():
                norm_p = normalize_path_for_perm_lookup(raw_p)
                entry = index.setdefault(
                    norm_p,
                    {"least_app": [], "all_app": [], "min_privilege_level": None},
                )
                if perm_name not in entry["all_app"]:
                    entry["all_app"].append(perm_name)

                # Check Kibali "least=Application,DelegatedWork" annotation
                meta_str = str(meta_val or "")
                is_least = False
                for kv in meta_str.split(";"):
                    if "=" in kv:
                        k, v = kv.split("=", 1)
                        if k.strip().lower() == "least":
                            vals = [x.strip() for x in v.split(",")]
                            if "Application" in vals:
                                is_least = True
                if is_least and perm_name not in entry["least_app"]:
                    entry["least_app"].append(perm_name)

                if isinstance(priv_level, int):
                    cur = entry["min_privilege_level"]
                    if cur is None or priv_level < cur:
                        entry["min_privilege_level"] = priv_level

    return index


def lookup_permissions(path: str, kibali_idx: Dict[str, Dict[str, Any]]) -> Tuple[List[str], List[str], Optional[int]]:
    norm = normalize_path_for_perm_lookup(path)
    hit = kibali_idx.get(norm)
    if not hit and "()" in norm:
        # Also try without trailing () for OData report functions
        hit = kibali_idx.get(norm.replace("()", ""))
    if not hit:
        return [], [], None

    least = sorted(hit["least_app"])
    all_app = sorted(hit["all_app"])
    if not least and all_app:
        # Fallback: pick shortest *.Read.All or *.ReadBasic.All scope
        read_only = [p for p in all_app if ".Read" in p and "Write" not in p]
        least = read_only[:2] if read_only else all_app[:2]
    return least, all_app, hit["min_privilege_level"]


def suggest_permission_tier(least_perms: List[str], priv_level: Optional[int]) -> str:
    tier1_core = {
        "Organization.Read.All",
        "User.Read.All",
        "User.ReadBasic.All",
        "Group.Read.All",
        "GroupMember.Read.All",
        "Directory.Read.All",
        "Domain.Read.All",
        "Application.Read.All",
        "Reports.Read.All",
        "RoleManagement.Read.Directory",
    }
    if not least_perms:
        return "multi_readonly"
    if any("Write" in p or "FullControl" in p for p in least_perms):
        return "elevated_optional"
    if all(p in tier1_core for p in least_perms):
        return "least_readonly"
    if isinstance(priv_level, int) and priv_level >= 4:
        return "elevated_optional"
    return "multi_readonly"


# ---------------------------------------------------------------------------
# OpenAPI 3 Schema Resolution + Flattening + RFC 5737 Synthetic Generator
# ---------------------------------------------------------------------------
def resolve_ref(doc: Dict[str, Any], ref: str) -> Dict[str, Any]:
    if not ref.startswith("#/"):
        return {}
    node: Any = doc
    for part in ref[2:].split("/"):
        part = part.replace("~1", "/").replace("~0", "~")
        if isinstance(node, dict) and part in node:
            node = node[part]
        else:
            return {}
    return node if isinstance(node, dict) else {}


def deref_schema(
    doc: Dict[str, Any],
    schema: Any,
    visited: Optional[Set[str]] = None,
) -> Dict[str, Any]:
    if not isinstance(schema, dict):
        return {}
    visited = set(visited or ())

    if "$ref" in schema:
        ref = schema["$ref"]
        if ref in visited:
            return {"type": "object", "_circular_ref": ref}
        visited.add(ref)
        target = resolve_ref(doc, ref)
        merged = deref_schema(doc, target, visited)
        # Preserve sibling metadata such as description/nullable
        out = dict(merged)
        for k in ("description", "nullable", "example"):
            if k in schema and k not in out:
                out[k] = schema[k]
        return out

    if "allOf" in schema and isinstance(schema["allOf"], list):
        merged_props: Dict[str, Any] = {}
        merged_required: List[str] = []
        merged_type = schema.get("type", "object")
        desc = schema.get("description", "")
        for part in schema["allOf"]:
            resolved = deref_schema(doc, part, visited)
            if resolved.get("properties"):
                merged_props.update(resolved["properties"])
            if resolved.get("required"):
                merged_required.extend(resolved["required"])
            if not desc and resolved.get("description"):
                desc = resolved["description"]
            if resolved.get("type") and merged_type == "object":
                merged_type = resolved["type"]
        result = {
            "type": merged_type,
            "properties": merged_props,
            "required": sorted(set(merged_required)),
            "description": desc,
        }
        if schema.get("properties"):
            result["properties"].update(schema["properties"])
        return result

    for combiner in ("anyOf", "oneOf"):
        if combiner in schema and isinstance(schema[combiner], list):
            for branch in schema[combiner]:
                resolved = deref_schema(doc, branch, visited)
                if resolved and resolved.get("type") != "null":
                    return resolved

    return schema


def detect_unit_hint(field_name: str, fmt: str, description: str) -> str:
    low = f"{field_name} {description}".lower()
    if fmt == "date-time":
        return "ISO-8601 UTC"
    if fmt == "uuid":
        return "GUID / UUID"
    if "inbytes" in low or "bytes" in low or "(byte)" in low:
        return "Bytes (divide by 1024^3 for GiB)"
    if "inmb" in low or "megabyte" in low:
        return "MB / MiB"
    if "ingb" in low or "gigabyte" in low:
        return "GB / GiB"
    if "percent" in low or "ratio" in low:
        return "Percentage / Ratio"
    if "count" in low or "units" in low:
        return "Count (Integer)"
    return ""


def flatten_schema_fields(
    doc: Dict[str, Any],
    schema: Dict[str, Any],
    prefix: str = "",
    depth: int = 0,
    max_depth: int = 2,
    visited: Optional[Set[str]] = None,
) -> List[Dict[str, Any]]:
    visited = set(visited or ())
    resolved = deref_schema(doc, schema, visited)
    if resolved.get("_circular_ref"):
        return []

    fields: List[Dict[str, Any]] = []
    props = resolved.get("properties", {})
    if not isinstance(props, dict):
        return fields

    for prop_name, raw_prop in props.items():
        if prop_name.startswith("@odata.") and prop_name not in ("@odata.nextLink", "@odata.count"):
            continue
        p_path = f"{prefix}.{prop_name}" if prefix else prop_name
        p_schema = deref_schema(doc, raw_prop, visited)
        p_type = p_schema.get("type", "object" if p_schema.get("properties") else "string")
        p_fmt = p_schema.get("format", "")
        p_desc = re.sub(r"\s+", " ", str(p_schema.get("description", ""))).strip()[:220]
        p_nullable = bool(p_schema.get("nullable", False))

        if p_type == "array":
            item_schema = deref_schema(doc, p_schema.get("items", {}), visited)
            item_type = item_schema.get("type", "object" if item_schema.get("properties") else "string")
            if item_schema.get("properties") and depth < max_depth:
                # Recurse into array of objects (e.g. value[].skuId or prepaidUnits)
                next_depth = depth if prop_name == "value" else depth + 1
                fields.extend(
                    flatten_schema_fields(
                        doc, item_schema, f"{p_path}[]", next_depth, max_depth, visited
                    )
                )
            else:
                fields.append(
                    {
                        "path": f"{p_path}[]",
                        "type": f"array<{item_type}>",
                        "format": item_schema.get("format", ""),
                        "unit_hint": detect_unit_hint(prop_name, item_schema.get("format", ""), p_desc),
                        "nullable": p_nullable,
                        "description": p_desc,
                    }
                )
        elif p_schema.get("properties") and depth < max_depth:
            fields.extend(
                flatten_schema_fields(doc, p_schema, p_path, depth + 1, max_depth, visited)
            )
        else:
            fields.append(
                {
                    "path": p_path,
                    "type": p_type,
                    "format": p_fmt,
                    "unit_hint": detect_unit_hint(prop_name, p_fmt, p_desc),
                    "nullable": p_nullable,
                    "description": p_desc,
                }
            )
    return fields


def synthesize_value(
    doc: Dict[str, Any],
    schema: Dict[str, Any],
    prop_name: str = "",
    depth: int = 0,
    max_depth: int = 2,
    visited: Optional[Set[str]] = None,
) -> Any:
    visited = set(visited or ())
    resolved = deref_schema(doc, schema, visited)
    if resolved.get("_circular_ref"):
        return None

    if "enum" in resolved and isinstance(resolved["enum"], list) and resolved["enum"]:
        return resolved["enum"][0]

    s_type = resolved.get("type", "object" if resolved.get("properties") else "string")
    s_fmt = resolved.get("format", "")
    low = prop_name.lower()

    if s_type == "boolean":
        return True
    if s_type == "integer":
        if "enabled" in low or "total" in low:
            return 500
        if "consumed" in low or "used" in low:
            return 420
        if "bytes" in low:
            return 107374182400  # 100 GiB
        return 10
    if s_type == "number":
        return 98.5
    if s_type == "string":
        if s_fmt == "date-time" or low.endswith("datetime"):
            return "2026-12-09T00:00:00Z"
        if s_fmt == "uuid" or low in ("id", "skuid", "appid", "tenantid", "roletemplateid"):
            return "00000000-0000-0000-0000-000000000001"
        if "userprincipalname" in low or low == "mail":
            return "user01@contoso-lab.onmicrosoft.com"
        if "skupartnumber" in low:
            return "SPE_E5"
        if "displayname" in low:
            return "Sample Lab Object"
        if "ipaddress" in low:
            return "192.0.2.10"  # RFC 5737 TEST-NET-1
        if "url" in low or "uri" in low:
            return "https://contoso-lab.example.com"
        if "country" in low:
            return "US"
        return f"sample_{prop_name or 'value'}"
    if s_type == "array":
        if depth >= max_depth and prop_name != "value":
            return []
        item_schema = resolved.get("items", {})
        next_depth = depth if prop_name == "value" else depth + 1
        return [synthesize_value(doc, item_schema, prop_name, next_depth, max_depth, visited)]
    if s_type == "object":
        props = resolved.get("properties", {})
        if not props or depth > max_depth:
            return {}
        obj: Dict[str, Any] = {}
        # Limit synthetic sample to first 14 properties per object so samples stay readable
        for idx, (k, v) in enumerate(props.items()):
            if k.startswith("@odata.") and k != "@odata.context":
                continue
            if idx >= 14 and k not in ("value", "id", "displayName", "skuId", "skuPartNumber", "userPrincipalName"):
                continue
            obj[k] = synthesize_value(doc, v, k, depth + 1, max_depth, visited)
        return obj
    return None


# ---------------------------------------------------------------------------
# Path Filtering & Naming Helpers
# ---------------------------------------------------------------------------
def is_private_content_path(path: str) -> bool:
    segments = [seg.lower().split("(")[0] for seg in path.strip("/").split("/")]
    return any(seg in PRIVATE_CONTENT_SEGMENTS for seg in segments)


def count_path_params(path: str) -> int:
    # Exclude OData function params inside (...) such as (period='{period}')
    clean = re.sub(r"\([^)]*\)", "", path)
    return len(re.findall(r"\{[^}]+\}", clean))


def path_to_output_filename(path: str, is_csv: bool) -> str:
    if path in CORE_M365_BASELINE_MAP:
        return CORE_M365_BASELINE_MAP[path]["output_file"]
    slug = re.sub(r"\([^)]*\)", "", path).strip("/")
    slug = re.sub(r"\{[^}]+\}", "by_id", slug)
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", slug).strip("_").lower()
    ext = ".csv" if is_csv else ".json"
    return f"{slug[:64]}{ext}"


def extract_get_operations(
    doc: Dict[str, Any],
    workload_name: str,
    include_prefixes: Optional[List[str]],
    include_user_content: bool,
    max_params: int,
    kibali_idx: Dict[str, Dict[str, Any]],
    max_depth: int,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Dict[str, Any]]:
    endpoints: List[Dict[str, Any]] = []
    flat_fields: List[Dict[str, Any]] = []
    samples: Dict[str, Any] = {}

    paths = doc.get("paths", {})
    if not isinstance(paths, dict):
        return endpoints, flat_fields, samples

    for raw_path, path_item in paths.items():
        if not isinstance(path_item, dict) or "get" not in path_item:
            continue
        get_op = path_item["get"]
        if not isinstance(get_op, dict):
            continue

        # Skip /$count and /delta helper routes to keep catalog clean
        if raw_path.endswith("/$count") or raw_path.endswith("/delta()"):
            continue

        # Prefix filter
        if include_prefixes:
            if not any(raw_path == p or raw_path.startswith(p + "/") or raw_path.startswith(p + "(") for p in include_prefixes):
                continue

        # Privacy filter
        if not include_user_content and is_private_content_path(raw_path):
            continue

        # Parameter depth filter (keeps collection-level GETs + explicit allowlist)
        if count_path_params(raw_path) > max_params and raw_path not in ALLOWLIST_PARAM_PATHS:
            continue

        # Resolve 200 / 2XX response schema
        responses = get_op.get("responses", {})
        resp_obj: Dict[str, Any] = {}
        for code in ("200", 200, "2XX", "default"):
            if code in responses:
                cand = responses[code]
                resp_obj = resolve_ref(doc, cand["$ref"]) if isinstance(cand, dict) and "$ref" in cand else (cand or {})
                break

        content = resp_obj.get("content", {}) if isinstance(resp_obj, dict) else {}
        is_csv = (
            "/reports/get" in raw_path.lower()
            or (
                "application/json" not in content
                and any(ct in content for ct in ("text/csv", "application/octet-stream", "text/plain"))
            )
        )
        response_type = "CSV / Stream" if is_csv else "JSON"
        output_file = path_to_output_filename(raw_path, is_csv)

        pageable = bool(get_op.get("x-ms-pageable"))
        summary = re.sub(r"\s+", " ", str(get_op.get("summary") or get_op.get("description") or "")).strip()[:240]
        operation_id = str(get_op.get("operationId") or "")
        tags = ", ".join(get_op.get("tags", [])) if isinstance(get_op.get("tags"), list) else ""

        least_perms, all_perms, priv_level = lookup_permissions(raw_path, kibali_idx)
        tier = suggest_permission_tier(least_perms, priv_level)
        in_baseline = raw_path in CORE_M365_BASELINE_MAP

        # Extract flattened schema fields & build RFC 5737 synthetic JSON sample
        ep_fields: List[Dict[str, Any]] = []
        if not is_csv and "application/json" in content:
            json_schema = content["application/json"].get("schema", {})
            ep_fields = flatten_schema_fields(doc, json_schema, "", 0, max_depth)
            synth = synthesize_value(doc, json_schema, "", 0, max_depth)
            if isinstance(synth, dict):
                samples[output_file] = {
                    "_synthetic_source": f"Auto-generated RFC 5737 sample from OpenAPI ({workload_name} :: GET {raw_path})",
                    **synth,
                }
            else:
                samples[output_file] = {
                    "_synthetic_source": f"Auto-generated RFC 5737 sample from OpenAPI ({workload_name} :: GET {raw_path})",
                    "value": synth,
                }
        elif is_csv:
            # OpenAPI represents Graph usage reports as octet-stream/CSV without column schemas
            samples[output_file] = (
                "# Schema note: Microsoft Graph Usage Reports return text/csv.\n"
                "# Run GET /v1.0" + raw_path.replace("{period}", "D30") + " against Graph Explorer or live tenant.\n"
                "# Trap: Verify M365 Admin Center 'displayConcealedNames' is false so UPNs are not hashed.\n"
            )

        for fld in ep_fields:
            flat_fields.append(
                {
                    "output_file": output_file,
                    "endpoint": raw_path,
                    "path": fld["path"],
                    "type": fld["type"],
                    "format": fld["format"],
                    "unit_hint": fld["unit_hint"],
                    "nullable": fld["nullable"],
                    "description": fld["description"],
                }
            )

        endpoints.append(
            {
                "workload": workload_name,
                "method": "GET",
                "path": raw_path,
                "summary": summary,
                "operation_id": operation_id,
                "tags": tags,
                "output_file": output_file,
                "response_type": response_type,
                "pageable": pageable,
                "least_app_permissions": ", ".join(least_perms) if least_perms else "Verify in Microsoft Learn",
                "all_app_permissions": ", ".join(all_perms[:6]),
                "privilege_level": priv_level if priv_level is not None else "",
                "suggested_tier": tier,
                "in_baseline": in_baseline,
                "schema_status": "verified_payload" if ep_fields else "endpoint_verified",
                "field_count": len(ep_fields),
            }
        )

    return endpoints, flat_fields, samples


# ---------------------------------------------------------------------------
# Styled Excel Writer (Catalog + Flattened Fields + 8-Col Baseline Draft)
# ---------------------------------------------------------------------------
def write_excel_workbook(
    out_xlsx: Path,
    endpoints: List[Dict[str, Any]],
    flat_fields: List[Dict[str, Any]],
    profile: str,
) -> None:
    wb = Workbook()
    font_hdr = Font(name="Aptos Narrow", size=12, bold=True)
    font_cell = Font(name="Aptos Narrow", size=11)
    fill_hdr = PatternFill(start_color="F2F2F2", end_color="F2F2F2", fill_type="solid")
    thin = Side(style="thin", color="000000")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    def style_sheet(ws, headers: List[str], rows: List[List[Any]]) -> None:
        ws.append(headers)
        for col_idx in range(1, len(headers) + 1):
            cell = ws.cell(row=1, column=col_idx)
            cell.font = font_hdr
            cell.fill = fill_hdr
            cell.border = border
            cell.alignment = Alignment(vertical="center", wrap_text=True)

        for r in rows:
            ws.append(r)

        for row in ws.iter_rows(min_row=2, max_row=ws.max_row, max_col=len(headers)):
            for cell in row:
                cell.font = font_cell
                cell.border = border
                cell.alignment = Alignment(vertical="top", wrap_text=True)

        ws.freeze_panes = "A2"
        ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{ws.max_row}"

        for col_idx in range(1, len(headers) + 1):
            col_letter = get_column_letter(col_idx)
            max_len = max(
                len(str(ws.cell(row=r_i, column=col_idx).value or ""))
                for r_i in range(1, min(ws.max_row, 200) + 1)
            )
            ws.column_dimensions[col_letter].width = min(max(max_len + 3, 14), 52)

    # Tab 1: Endpoints_Catalog
    ws1 = wb.active
    ws1.title = "Endpoints_Catalog"
    ep_headers = [
        "Workload",
        "Method",
        "GET Endpoint Path",
        "Output File",
        "Response Format",
        "Pageable (@odata.nextLink)",
        "Least-Privilege Application Permission",
        "Privilege Level (1-5)",
        "Suggested Tier",
        "In Baseline",
        "Schema Status",
        "Extracted Field Count",
        "Summary",
    ]
    ep_rows = [
        [
            e["workload"],
            e["method"],
            e["path"],
            e["output_file"],
            e["response_type"],
            "Yes" if e["pageable"] else "No",
            e["least_app_permissions"],
            e["privilege_level"],
            e["suggested_tier"],
            "Yes" if e["in_baseline"] else "No",
            e["schema_status"],
            e["field_count"],
            e["summary"],
        ]
        for e in endpoints
    ]
    style_sheet(ws1, ep_headers, ep_rows)

    # Tab 2: Flattened_Fields
    ws2 = wb.create_sheet("Flattened_Fields")
    fld_headers = [
        "File Name",
        "GET Endpoint Path",
        "Raw Field Path",
        "Data Type",
        "Format",
        "Unit Hint",
        "Nullable",
        "OpenAPI Description",
    ]
    fld_rows = [
        [
            f["output_file"],
            f["endpoint"],
            f["path"],
            f["type"],
            f["format"],
            f["unit_hint"],
            "Yes" if f["nullable"] else "No",
            f["description"],
        ]
        for f in flat_fields
    ]
    style_sheet(ws2, fld_headers, fld_rows)

    # Tab 3: Baseline_Draft_8Col (Job-Style 8-Column Starter Sheet)
    ws3 = wb.create_sheet("Baseline_Draft_8Col")
    b_headers = [
        "Report Name",
        "Main Column Name",
        "Column Name",
        "Field in Raw JSON",
        "File Name",
        "Logics if any",
        "API Endpoint",
        "Clickable",
    ]
    matched_paths = {e["path"] for e in endpoints}
    verified_field_set = {(f["output_file"], f["path"]) for f in flat_fields}
    b_rows: List[List[Any]] = []

    if profile == "core-m365":
        for ep_path, cfg in CORE_M365_BASELINE_MAP.items():
            if ep_path not in matched_paths:
                continue
            for col_name, raw_path, logic in cfg["key_fields"]:
                # Mark whether raw_path was programmatically verified in OpenAPI schema
                note = logic
                if raw_path != "Derived" and cfg["output_file"].endswith(".json"):
                    if (cfg["output_file"], raw_path) not in verified_field_set:
                        note = f"{logic} [Verify nested path in OpenAPI]".strip()
                b_rows.append(
                    [
                        cfg["sheet"],
                        cfg["section"],
                        col_name,
                        raw_path,
                        cfg["output_file"],
                        note,
                        f"GET /v1.0{ep_path}",
                        "",
                    ]
                )
    else:
        # Generic starter draft for non-core-m365 profiles or custom vendor OpenAPI files
        for f in flat_fields[:150]:
            b_rows.append(
                [
                    profile,
                    f["output_file"].replace(".json", ""),
                    f["path"].split(".")[-1],
                    f["path"],
                    f["output_file"],
                    f["unit_hint"],
                    f"GET {f['endpoint']}",
                    "",
                ]
            )
    style_sheet(ws3, b_headers, b_rows)

    wb.save(out_xlsx)


# ---------------------------------------------------------------------------
# Summary Markdown Writer (Inventory Gate for Review Before Antigravity)
# ---------------------------------------------------------------------------
def write_summary_markdown(
    out_md: Path,
    profile: str,
    endpoints: List[Dict[str, Any]],
    flat_fields: List[Dict[str, Any]],
    workloads_loaded: List[str],
) -> None:
    baseline_eps = [e for e in endpoints if e["in_baseline"]]
    tier_counts: Dict[str, int] = {}
    for e in endpoints:
        tier_counts[e["suggested_tier"]] = tier_counts.get(e["suggested_tier"], 0) + 1

    lines = [
        f"# OpenAPI GET Extraction Summary — `{profile}`",
        "",
        f"- **Generated (UTC):** `{dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}`",
        f"- **Workloads / Specs Parsed:** {', '.join(f'`{w}`' for w in workloads_loaded)}",
        f"- **Total Safe Read-Only `GET` Endpoints Extracted:** **{len(endpoints)}** (`{len(baseline_eps)}` tagged Baseline, `{len(endpoints) - len(baseline_eps)}` Extended)",
        f"- **Total Atomic Flattened Fields Extracted:** **{len(flat_fields)}**",
        f"- **Tier Breakdown:** Tier 1 (`least_readonly`): `{tier_counts.get('least_readonly', 0)}` | Tier 2 (`multi_readonly`): `{tier_counts.get('multi_readonly', 0)}` | Tier 3 (`elevated_optional`): `{tier_counts.get('elevated_optional', 0)}`",
        "",
        "## Extracted `GET` Endpoints (Inventory Gate)",
        "",
        "| Output File | GET Path | Format | Pageable | Least-Privilege App Scope | Tier | Baseline | Fields |",
        "| :--- | :--- | :---: | :---: | :--- | :--- | :---: | :---: |",
    ]
    for e in endpoints:
        lines.append(
            f"| `{e['output_file']}` | `{e['path']}` | {e['response_type']} | "
            f"{'Yes' if e['pageable'] else 'No'} | `{e['least_app_permissions']}` | "
            f"`{e['suggested_tier']}` | {'Yes' if e['in_baseline'] else 'No'} | {e['field_count']} |"
        )
    out_md.write_text("\n".join(lines) + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------
# Main CLI
# ---------------------------------------------------------------------------
def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extract verified read-only GET endpoints, Excel catalog, RFC 5737 samples, and schema contracts from OpenAPI 3 specs."
    )
    parser.add_argument(
        "--profile",
        choices=list(PROFILES.keys()) + ["custom"],
        default="core-m365",
        help="Target M365 profile (default: core-m365). Use 'custom' with --openapi-file or --workloads.",
    )
    parser.add_argument(
        "--workloads",
        nargs="+",
        help="Override Microsoft Graph pre-sliced YAML filenames (e.g. Users.yml Groups.yml Reports.yml).",
    )
    parser.add_argument(
        "--openapi-file",
        type=Path,
        help="Path to ANY local OpenAPI 3 .yaml or .json file (e.g., Dell Data Domain, Pure, Veeam, or full msgraph openapi.yaml).",
    )
    parser.add_argument(
        "--prefixes",
        nargs="+",
        help="Optional path prefixes to keep (e.g. /users /subscribedSkus).",
    )
    parser.add_argument(
        "--max-params",
        type=int,
        default=0,
        help="Max path parameters allowed (default: 0 = collection-level GETs + key allowlist).",
    )
    parser.add_argument(
        "--max-depth",
        type=int,
        default=2,
        help="Max object nesting depth when flattening fields & generating synthetic JSON (default: 2).",
    )
    parser.add_argument(
        "--include-user-content",
        action="store_true",
        help="Include private user-content routes (/messages, /chats, /drive). Off by default.",
    )
    parser.add_argument(
        "--skip-permissions",
        action="store_true",
        help="Skip downloading Microsoft Graph Kibali permissions.json (recommended for non-M365 vendor OpenAPI files).",
    )
    parser.add_argument(
        "--refresh-cache",
        action="store_true",
        help="Force re-download of cached OpenAPI YAMLs and permissions.json.",
    )
    parser.add_argument(
        "--list-workloads",
        action="store_true",
        help="List all official Microsoft Graph v1.0 pre-sliced YAML filenames from GitHub and exit.",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=Path("extracted_openapi/core-m365"),
        help="Output folder (default: extracted_openapi/core-m365).",
    )
    parser.add_argument(
        "--cache-dir",
        type=Path,
        default=Path(".cache/openapi_extractor"),
        help="Local cache folder for downloaded specs.",
    )
    args = parser.parse_args()

    if args.list_workloads:
        print("Fetching official Microsoft Graph v1.0 workload YAML list from GitHub...")
        for name in list_remote_workloads():
            print(" ", name)
        return 0

    # 1. Load official Microsoft Graph Kibali permissions index (unless skipped or non-M365)
    kibali_idx: Dict[str, Dict[str, Any]] = {}
    if not args.skip_permissions and not args.openapi_file:
        print("[1/4] Loading Microsoft official Kibali permissions.json...")
        perm_file = download_cached(
            RAW_PERMISSIONS_URL,
            args.cache_dir / "permissions.json",
            refresh=args.refresh_cache,
        )
        kibali_idx = build_kibali_index(perm_file)
        print(f"      Indexed {len(kibali_idx)} normalized Graph paths with Application permissions.")

    # 2. Resolve OpenAPI source files
    spec_files: List[Tuple[str, Path]] = []
    include_prefixes = args.prefixes

    if args.openapi_file:
        if not args.openapi_file.exists():
            print(f"[ERROR] File not found: {args.openapi_file}", file=sys.stderr)
            return 1
        spec_files.append((args.openapi_file.name, args.openapi_file))
    else:
        prof_cfg = PROFILES.get(args.profile, {})
        workloads = args.workloads or prof_cfg.get("workloads", [])
        if include_prefixes is None:
            include_prefixes = prof_cfg.get("include_prefixes")
        print(f"[2/4] Downloading/loading {len(workloads)} official Graph v1.0 workload OpenAPI file(s)...")
        for w in workloads:
            local_p = download_cached(
                f"{RAW_OPENAPI_BASE}/{w}",
                args.cache_dir / "v1.0" / w,
                refresh=args.refresh_cache,
            )
            if local_p:
                spec_files.append((w, local_p))

    if not spec_files:
        print("[ERROR] No OpenAPI files could be loaded.", file=sys.stderr)
        return 1

    # 3. Parse & extract GET operations (deduplicated by path)
    print(f"[3/4] Parsing OpenAPI specs with {YAML_LOADER.__name__} and extracting safe GET endpoints...")
    seen_paths: Set[str] = set()
    all_endpoints: List[Dict[str, Any]] = []
    all_fields: List[Dict[str, Any]] = []
    all_samples: Dict[str, Any] = {}
    loaded_names: List[str] = []

    for name, path_obj in spec_files:
        loaded_names.append(name)
        text = path_obj.read_text(encoding="utf-8")
        doc = json.loads(text) if path_obj.suffix.lower() == ".json" else yaml.load(text, Loader=YAML_LOADER)
        eps, flds, smps = extract_get_operations(
            doc=doc,
            workload_name=name,
            include_prefixes=include_prefixes,
            include_user_content=args.include_user_content,
            max_params=args.max_params,
            kibali_idx=kibali_idx,
            max_depth=args.max_depth,
        )
        for ep in eps:
            if ep["path"] in seen_paths:
                continue
            seen_paths.add(ep["path"])
            all_endpoints.append(ep)
            ep_out = ep["output_file"]
            all_fields.extend([f for f in flds if f["output_file"] == ep_out])
            if ep_out in smps:
                all_samples[ep_out] = smps[ep_out]

    all_endpoints.sort(key=lambda x: (not x["in_baseline"], x["path"]))

    # 4. Write all 4 outputs
    out_dir: Path = args.out_dir
    samples_dir = out_dir / "synthetic_samples"
    samples_dir.mkdir(parents=True, exist_ok=True)

    out_xlsx = out_dir / f"{args.profile}_openapi_catalog.xlsx"
    out_contracts = out_dir / "schema_contracts.json"
    out_summary = out_dir / f"{args.profile}_summary.md"

    print(f"[4/4] Writing outputs to {out_dir}/ ...")
    write_excel_workbook(out_xlsx, all_endpoints, all_fields, args.profile)

    for fname, payload in all_samples.items():
        target = samples_dir / fname
        if isinstance(payload, str):
            target.write_text(payload, encoding="utf-8")
        else:
            target.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    # Build machine-readable schema_contracts.json for InfraBlueprint Validate tab
    fields_by_file: Dict[str, List[Dict[str, Any]]] = {}
    for f in all_fields:
        fields_by_file.setdefault(f["output_file"], []).append(
            {
                "path": f["path"],
                "type": f["type"],
                "format": f["format"],
                "unitHint": f["unit_hint"],
                "nullable": f["nullable"],
            }
        )

    contracts = {
        "schemaVersion": "1.0.0",
        "generatedAtUtc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "profile": args.profile,
        "sources": loaded_names,
        "endpoints": [
            {
                "outputFile": e["output_file"],
                "endpoint": e["path"],
                "responseType": e["response_type"],
                "pageable": e["pageable"],
                "suggestedTier": e["suggested_tier"],
                "requiredPermissions": [
                    p.strip() for p in e["least_app_permissions"].split(",") if p.strip()
                ],
                "inBaseline": e["in_baseline"],
                "schemaStatus": e["schema_status"],
                "fields": fields_by_file.get(e["output_file"], []),
            }
            for e in all_endpoints
        ],
    }
    out_contracts.write_text(json.dumps(contracts, indent=2), encoding="utf-8")
    write_summary_markdown(out_summary, args.profile, all_endpoints, all_fields, loaded_names)

    print(
        f"\nDONE! Extracted {len(all_endpoints)} verified GET endpoints and {len(all_fields)} fields.\n"
        f"  - Excel Catalog   : {out_xlsx}\n"
        f"  - Synthetic Pack  : {samples_dir}/ ({len(all_samples)} files)\n"
        f"  - Schema Contract : {out_contracts}\n"
        f"  - Gate Summary    : {out_summary}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())