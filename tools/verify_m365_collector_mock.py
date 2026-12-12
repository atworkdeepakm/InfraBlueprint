"""End-to-end check of the generated Microsoft 365 Graph collector.

Serves the generated endpoint specification from a local mock of the Microsoft Graph
surface, runs the real collect_m365_graph.py against it, and asserts that
collection-level GETs, parent-collection joins, runtime date parameters, CSV report
passthrough and clean skips all behave as designed.
"""
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import threading
import zipfile
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import unquote, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, ".cache", "m365_mock")
RUNNER = os.path.join(ROOT, ".cache", "m365_verify", "collect_m365_graph.py")
SPEC = os.path.join(ROOT, ".cache", "m365_verify", "m365_graph_endpoints.txt")

failures = []
checks = []


def check(name, condition, detail=""):
    checks.append((name, bool(condition), detail))
    if not condition:
        failures.append(name + (" :: " + detail if detail else ""))


def build_specs():
    specs = []
    with open(SPEC, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("|")
            uri = parts[1]
            rx = re.escape(uri)
            rx = re.sub(r"\\\{[^}]*\\\}", r"([^/]+?)", rx)
            specs.append((re.compile("^" + rx + "$"), parts[0], uri, len(parts) > 3))
    return specs


SPECS = build_specs()
REQUESTS = []

# Runtime date placeholders the collector fills from the collection date.
RUNTIME_PLACEHOLDERS = {"today", "yesterday", "monthstart", "runstartdatetime", "runenddatetime"}
_PLACEHOLDER = re.compile(r"\{([^}]+)\}")


def spec_lines():
    with open(SPEC, encoding="utf-8") as fh:
        return [l.strip() for l in fh if l.strip() and not l.strip().startswith("#")]


def expected_skipped():
    """Endpoints the collector cannot resolve: a placeholder that is neither a runtime date
    parameter nor backed by a parent collection join."""
    count = 0
    for line in spec_lines():
        parts = line.split("|")
        uri = parts[1]
        has_parent = len(parts) > 3 and bool(parts[3].strip())
        names = [n for n in _PLACEHOLDER.findall(uri) if n.lower() not in RUNTIME_PLACEHOLDERS]
        if names and not has_parent:
            count += 1
    return count


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        payload = json.dumps({"access_token": "mock-token"}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        path = urlparse(self.path).path
        REQUESTS.append(path)
        for rx, fname, uri, has_parent in SPECS:
            m = rx.match(path)
            if not m:
                continue
            if fname.endswith(".csv"):
                body = ("Report Refresh Date,User Principal Name\n"
                        "2026-12-12,alex.morgan@contoso-lab.onmicrosoft.com\n").encode()
                ctype = "text/csv"
            elif "{" in uri:
                key = unquote(m.group(1)) if m.groups() else "k-1"
                body = json.dumps({"id": key, "displayName": "Keyed " + key}).encode()
                ctype = "application/json"
            else:
                body = json.dumps({
                    "value": [
                        {"id": "u-1", "uniqueName": "uniq-1", "appId": "app-1", "deviceId": "d-1",
                         "roleTemplateId": "rt-1", "labelId": "l-1", "printerId": "p-1",
                         "userPrincipalName": "alex@contoso-lab.onmicrosoft.com", "name": "Alpha"},
                        {"id": "u-2", "uniqueName": "uniq-2", "appId": "app-2", "deviceId": "d-2",
                         "roleTemplateId": "rt-2", "labelId": "l-2", "printerId": "p-2",
                         "userPrincipalName": "sam@contoso-lab.onmicrosoft.com", "name": "Beta"},
                    ]
                }).encode()
                ctype = "application/json"
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        self.send_response(404)
        self.send_header("Content-Length", "0")
        self.end_headers()


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def main():
    if os.path.isdir(WORK):
        shutil.rmtree(WORK)
    os.makedirs(WORK)

    port = free_port()
    server = HTTPServer(("127.0.0.1", port), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    with open(RUNNER, encoding="utf-8") as fh:
        runner_src = fh.read()
    patched = runner_src.replace(
        '"commercial": ("https://login.microsoftonline.com", "https://graph.microsoft.com"),',
        '"commercial": ("http://127.0.0.1:%d", "http://127.0.0.1:%d"),' % (port, port))
    check("runner patched to point at the mock", patched != runner_src)
    patched_path = os.path.join(WORK, "collect_m365_graph.py")
    with open(patched_path, "w", encoding="utf-8") as fh:
        fh.write(patched)

    shutil.copy(SPEC, os.path.join(WORK, "m365_graph_endpoints.txt"))

    proc = subprocess.run(
        [sys.executable, patched_path, "--tenant-id", "00000000-0000-0000-0000-0000000000ff",
         "--client-id", "00000000-0000-0000-0000-0000000000ee", "--client-secret", "mock-secret",
         "--endpoints", "m365_graph_endpoints.txt", "--cloud", "commercial"],
        cwd=WORK, capture_output=True, text=True, timeout=900)
    server.shutdown()

    check("collector exited 0", proc.returncode == 0, proc.stderr[-800:])
    print(proc.stdout.strip()[-500:])

    raw_dirs = [d for d in os.listdir(WORK)
                if d.startswith("m365_graph_raw_") and os.path.isdir(os.path.join(WORK, d))]
    check("raw output directory created", len(raw_dirs) == 1, str(raw_dirs))
    if not raw_dirs:
        print(json.dumps({"checks": checks, "failures": failures}, indent=2))
        return 1
    raw = os.path.join(WORK, raw_dirs[0])

    manifest_path = os.path.join(raw, "collection_manifest.json")
    check("collection_manifest.json written", os.path.exists(manifest_path))
    manifest = json.load(open(manifest_path, encoding="utf-8"))
    records = {r["id"]: r for r in manifest["files"]}
    totals = manifest["totals"]

    expected_total = len(spec_lines())
    check("manifest lists every endpoint", len(manifest["files"]) == expected_total,
          "%s vs %s" % (len(manifest["files"]), expected_total))
    check("manifest schemaVersion 1.0.0", manifest.get("schemaVersion") == "1.0.0")

    # --- parent-collection join ---
    joined = os.path.join(raw, "applications_appid_appid.json")
    check("joined applications file written", os.path.exists(joined))
    if os.path.exists(joined):
        data = json.load(open(joined, encoding="utf-8"))
        ids = [e.get("id") for e in data.get("value", [])]
        check("join produced one object per parent key", ids == ["app-1", "app-2"], str(ids))
        rec = records.get("applications_appid_appid.json", {})
        check("joined record marked ok", rec.get("status") == "ok", json.dumps(rec)[:200])
        check("joined record reports 2 join targets", rec.get("joinTargets") == 2, json.dumps(rec)[:200])

    uniq = os.path.join(raw, "applications_uniquename_uniquename.json")
    check("uniqueName join file written", os.path.exists(uniq))
    if os.path.exists(uniq):
        data = json.load(open(uniq, encoding="utf-8"))
        ids = [e.get("id") for e in data.get("value", [])]
        check("uniqueName join resolved the alternate key", ids == ["uniq-1", "uniq-2"], str(ids))

    dom = os.path.join(raw, "devicemanagement_microsoft_graph_verifywindowsenrollmentautodiscovery_domainname_domainnam.json")
    check("domainName join file written", os.path.exists(dom))
    if os.path.exists(dom):
        data = json.load(open(dom, encoding="utf-8"))
        ids = [e.get("id") for e in data.get("value", [])]
        check("domain join resolved domain ids", ids == ["u-1", "u-2"], str(ids))

    # --- collection level ---
    users = os.path.join(raw, "users.json")
    check("collection file users.json written", os.path.exists(users))
    if os.path.exists(users):
        data = json.load(open(users, encoding="utf-8"))
        check("collection payload is a value array", isinstance(data.get("value"), list) and len(data["value"]) == 2)

    # --- CSV report passthrough ---
    csv_name = "reports_microsoft_graph_getemailactivityuserdetail_date_date.csv"
    csv_path = os.path.join(raw, csv_name)
    check("CSV report file written", os.path.exists(csv_path), csv_name)
    if os.path.exists(csv_path):
        text = open(csv_path, encoding="utf-8").read()
        check("CSV report stored verbatim as CSV", text.startswith("Report Refresh Date"), text[:80])
        check("CSV report record status ok", records.get(csv_name, {}).get("status") == "ok",
              json.dumps(records.get(csv_name, {}))[:200])

    # --- runtime date parameter ---
    yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")
    expected = "/v1.0/reports/microsoft.graph.getEmailActivityUserDetail(date=%s)" % yesterday
    check("runtime date placeholder resolved to yesterday", expected in REQUESTS,
          "expected %s" % expected)

    # --- clean skip for the endpoint with no joinable parent ---
    printer = "reports_microsoft_graph_getprinterarchivedprintjobs_printerid_printerid_startdatetime_star.json"
    check("unjoinable endpoint recorded as skipped", records.get(printer, {}).get("status") == "skipped",
          json.dumps(records.get(printer, {}))[:200])
    check("unjoinable endpoint was never requested",
          not any("getPrinterArchivedPrintJobs" in p for p in REQUESTS))

    # --- every declared join actually resolved ---
    for fname, expected_ids in [
        ("devices_deviceid_deviceid.json", ["d-1", "d-2"]),
        ("directoryroles_roletemplateid_roletemplateid.json", ["rt-1", "rt-2"]),
        ("users_userprincipalname_userprincipalname.json", ["alex@contoso-lab.onmicrosoft.com", "sam@contoso-lab.onmicrosoft.com"]),
        ("security_datasecurityandgovernance_sensitivitylabels_microsoft_graph_computeinheritance_la.json", ["u-1", "u-2"]),
    ]:
        path = os.path.join(raw, fname)
        check("join produced " + fname, os.path.exists(path))
        if os.path.exists(path):
            data = json.load(open(path, encoding="utf-8"))
            ids = [e.get("id") for e in data.get("value", [])]
            check("join values correct for " + fname, ids == expected_ids, str(ids))

    # --- manifest totals ---
    skipped_ids = sorted(r["id"] for r in manifest["files"] if r["status"] == "skipped")
    expect_skipped = expected_skipped()
    check("only the unjoinable endpoints are skipped", len(skipped_ids) == expect_skipped,
          "%s vs %s" % (len(skipped_ids), expect_skipped))
    check("skipped total counted", totals.get("skipped") == expect_skipped, json.dumps(totals))
    check("no unexpected errors", totals.get("error", 0) == 0, json.dumps(totals))
    check("ok + empty_ok accounts for the rest",
          totals.get("ok", 0) + totals.get("emptyOk", 0) == expected_total - expect_skipped, json.dumps(totals))

    # --- errors.log and zip ---
    check("errors.log written", os.path.exists(os.path.join(raw, "errors.log")))
    zips = [f for f in os.listdir(WORK) if f.endswith(".zip")]
    check("collector zip written", len(zips) == 1, str(zips))
    if zips:
        with zipfile.ZipFile(os.path.join(WORK, zips[0])) as zf:
            names = zf.namelist()
        check("zip contains the manifest", "collection_manifest.json" in names)
        check("zip contains the joined output", "applications_appid_appid.json" in names)
        check("zip contains the CSV report", csv_name in names, csv_name)

    print(json.dumps({
        "checksRun": len(checks),
        "passed": sum(1 for _, ok, _ in checks if ok),
        "failed": failures,
        "totals": totals,
    }, indent=2))
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
