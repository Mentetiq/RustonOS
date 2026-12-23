#!/usr/bin/env python3
"""RustonOS app installer daemon (alpha).

localhost-only HTTP API over the embedded apps/catalog.json. Never executes
arbitrary commands from the client: every install recipe is an allowlisted
(kind, package/id/crate) pair validated against ^[A-Za-z0-9._-]+$.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

CATALOG_PATH = os.environ.get("RUSTONOS_CATALOG", "/opt/rustonos/catalog.json")
HOST = "127.0.0.1"
PORT = int(os.environ.get("RUSTONOS_APPD_PORT", "8081"))
MAX_BODY = 65536
SAFE = re.compile(r"^[A-Za-z0-9._-]+$")
ALLOWED_ORIGINS = {
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
}
# Fixed allowlist of native GUI binaries that the web shell may launch.
# The request body supplies only a catalog id; never a command or argument.
LAUNCH = {
    "firefox": "firefox-esr",
    "wezterm": "wezterm",
    "zed": "zed",
    "lapce": "lapce",
    "ruffle": "ruffle",
    "rusty-painter": "rusty-painter",
    "pixelorama": "pixelorama",
    "skykeep": "skykeep",
    "kalker": "kalker",
    "blue-recorder": "blue-recorder",
    "apexshot": "apexshot",
    "rusnapshot": "rusnapshot",
    "rustdesk": "rustdesk",
    "odilia": "odilia",
    "ferrokey": "ferrokey",
    "clash-verge-rev": "clash-verge",
    "yoinks": "yoinks",
}

CATALOG = {}
BY_ID = {}
JOBS = {}
JOBS_LOCK = threading.Lock()
LOG_LOCK = threading.Lock()
APT_TTL = 3600
APT_CACHE = {"at": 0.0, "packages": [], "error": None}
APT_LOCK = threading.Lock()


def log(msg):
    with LOG_LOCK:
        print(f"[appd {time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}] {msg}", flush=True)


def load_catalog():
    global CATALOG, BY_ID
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        CATALOG = json.load(f)
    BY_ID = {a["id"]: a for a in CATALOG["apps"]}
    log(f"catalog: {len(BY_ID)} apps from {CATALOG_PATH}")


def recipe_commands(recipe, remove=False):
    """Return (argv list, display command) strictly from an allowlisted recipe."""
    if not recipe:
        return None, None
    kind = recipe.get("kind")
    if kind == "apt":
        pkgs = recipe.get("packages", [])
        if not isinstance(pkgs, list) or not pkgs or not all(isinstance(p, str) and SAFE.match(p) for p in pkgs):
            raise ValueError("bad apt recipe")
        if remove:
            return ["apt-get", "-y", "remove", *pkgs], "sudo apt remove " + " ".join(pkgs)
        return ["apt-get", "-y", "install", *pkgs], "sudo apt install " + " ".join(pkgs)
    if kind == "cargo" and remove:
        crate = recipe.get("crate", "")
        if not isinstance(crate, str) or not SAFE.match(crate):
            raise ValueError("bad cargo recipe")
        return ["cargo", "uninstall", crate], "cargo uninstall " + crate
    if kind == "cargo":
        crate = recipe.get("crate", "")
        if not isinstance(crate, str) or not SAFE.match(crate):
            raise ValueError("bad cargo recipe")
        return ["cargo", "install", crate], "cargo install " + crate
    if kind == "rustyard":
        rid = recipe.get("id", "")
        if not isinstance(rid, str) or not SAFE.match(rid):
            raise ValueError("bad rustyard recipe")
        action = "remove" if remove else "install"
        return ["rustyard", action, rid], f"rustyard {action} {rid}"
    raise ValueError("unsupported recipe kind")


def run_job(job_id, entries, remove):
    lines = []
    ok = True
    with JOBS_LOCK:
        JOBS[job_id]["state"] = "running"
    env = dict(os.environ, DEBIAN_FRONTEND="noninteractive")
    # The alpha image ships without apt lists; refresh them before the first
    # apt install so package recipes really work in the VM.
    if not remove and any(
        ((BY_ID.get(i) or {}).get("recipe") or {}).get("kind") == "apt" for i in entries
    ):
        lines.append("$ apt-get update")
        log(f"job {job_id}: apt-get update")
        try:
            upd = subprocess.run(["apt-get", "update"], env=env, stdout=subprocess.PIPE,
                                 stderr=subprocess.STDOUT, text=True, timeout=600)
            lines.append(upd.stdout.strip()[-3000:] if upd.stdout.strip() else "(без вывода)")
        except Exception as exc:
            lines.append(f"apt-get update: {exc}")
    for app_id in entries:
        app = BY_ID.get(app_id)
        if not app:
            lines.append(f"{app_id}: неизвестное приложение")
            ok = False
            continue
        try:
            argv, cmd = recipe_commands(app.get("recipe"), remove=remove)
        except ValueError as exc:
            lines.append(f"{app['name']}: запрещённый рецепт ({exc})")
            ok = False
            continue
        if not argv:
            lines.append(f"{app['name']}: ручная установка — {app.get('cmd') or 'своя сборка'}")
            ok = False
            continue
        if argv[0] not in ("apt-get", "cargo", "rustyard") or (argv[0] != "apt-get" and not shutil.which(argv[0])):
            hint = {
                "rustyard": "установите CLI Rustyard или выполните команду вручную",
                "cargo": "установите Rust (cargo) или выполните команду вручную",
            }.get(argv[0], "инструмент не найден")
            lines.append(f"{app['name']}: {argv[0]} не найден — {hint}; команда: {cmd}")
            ok = False
            continue
        lines.append(f"$ {cmd}")
        log(f"job {job_id}: {cmd}")
        try:
            res = subprocess.run(argv, env=env, stdout=subprocess.PIPE,
                                 stderr=subprocess.STDOUT, text=True, timeout=1800)
            lines.append(res.stdout.strip()[-4000:] if res.stdout.strip() else "(без вывода)")
            if res.returncode != 0:
                lines.append(f"{app['name']}: код возврата {res.returncode}")
                ok = False
            else:
                lines.append(f"{app['name']}: готово")
        except subprocess.TimeoutExpired:
            lines.append(f"{app['name']}: таймаут 30 мин")
            ok = False
        except OSError as exc:
            lines.append(f"{app['name']}: {exc}")
            ok = False
        with JOBS_LOCK:
            JOBS[job_id]["log"] = "\n".join(lines)
    with JOBS_LOCK:
        JOBS[job_id]["state"] = "done" if ok else "failed"
        JOBS[job_id]["log"] = "\n".join(lines)
    log(f"job {job_id}: {'ok' if ok else 'failed'}")


def apt_lists_ready():
    """True when `apt-get update` has been run at least once on this system."""
    try:
        return any(not f.startswith("lock") for f in os.listdir("/var/lib/apt/lists"))
    except OSError:
        return False


def apt_upgradable():
    """Parse `apt list --upgradable` (cached for an hour)."""
    now = time.time()
    with APT_LOCK:
        if now - APT_CACHE["at"] < APT_TTL:
            return dict(APT_CACHE)
    packages, error = [], None
    try:
        res = subprocess.run(
            ["apt", "list", "--upgradable"], stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, text=True, timeout=60,
        )
        for line in res.stdout.splitlines():
            if "/" not in line or line.startswith("Listing"):
                continue
            # firefox-esr/stable 119.0 amd64 [upgradable from: 118.0]
            head, _, rest = line.partition(" ")
            name = head.split("/")[0]
            version = rest.split()[0] if rest.strip() else ""
            match = re.search(r"\[upgradable from: ([^\]]+)\]", line)
            current = match.group(1) if match else ""
            if SAFE.match(name):
                packages.append({"name": name, "version": version, "current": current})
    except Exception as exc:  # noqa: BLE001 - report the tool error to the UI
        error = str(exc)
    with APT_LOCK:
        APT_CACHE.update(at=now, packages=packages, error=error)
    return dict(APT_CACHE)


def run_update_job(job_id, kind):
    """Fixed commands only: 'refresh' = apt-get update, 'upgrade' = apt-get upgrade."""
    lines = []
    ok = True
    with JOBS_LOCK:
        JOBS[job_id]["state"] = "running"
    env = dict(os.environ, DEBIAN_FRONTEND="noninteractive")
    argv = ["apt-get", "update"] if kind == "refresh" else ["apt-get", "-y", "upgrade"]
    lines.append("$ " + " ".join(argv))
    log(f"job {job_id}: {' '.join(argv)}")
    try:
        res = subprocess.run(argv, env=env, stdout=subprocess.PIPE,
                             stderr=subprocess.STDOUT, text=True, timeout=3600)
        out = (res.stdout or "").strip()
        lines.append(out[-6000:] if out else "(без вывода)")
        ok = res.returncode == 0
        if not ok:
            lines.append(f"код возврата {res.returncode}")
    except subprocess.TimeoutExpired:
        lines.append("таймаут 60 мин")
        ok = False
    except OSError as exc:
        lines.append(str(exc))
        ok = False
    if kind == "refresh":
        with APT_LOCK:
            APT_CACHE["at"] = 0.0
    with JOBS_LOCK:
        JOBS[job_id]["state"] = "done" if ok else "failed"
        JOBS[job_id]["log"] = "\n".join(lines)
    log(f"job {job_id}: {'ok' if ok else 'failed'}")


def installed_map():
    state = {}
    try:
        out = subprocess.check_output(["dpkg-query", "-W", "-f=${Package}\n"], text=True, timeout=10)
        dpkg = set(out.splitlines())
    except Exception:
        dpkg = set()
    try:
        out = subprocess.check_output(["flatpak", "list", "--app", "--columns=application"],
                                      text=True, timeout=10)
        flatpak = set(out.splitlines())
    except Exception:
        flatpak = set()
    for app in CATALOG.get("apps", []):
        recipe = app.get("recipe") or {}
        if recipe.get("kind") == "apt":
            state[app["id"]] = all(p in dpkg for p in recipe.get("packages", []))
        elif recipe.get("kind") == "cargo":
            crate = recipe.get("crate", "")
            state[app["id"]] = bool(SAFE.match(crate) and shutil.which(crate))
        elif recipe.get("kind") == "rustyard":
            state[app["id"]] = recipe.get("id") in flatpak
        else:
            state[app["id"]] = False
    return state


class Handler(BaseHTTPRequestHandler):
    server_version = "RustonOS-Appd/0.1"

    def log_message(self, fmt, *args):
        log("%s - %s" % (self.address_string(), fmt % args))

    def _origin(self):
        origin = self.headers.get("Origin")
        return origin if origin in ALLOWED_ORIGINS else None

    def _cors(self):
        # Only origins from the fixed allowlist above are ever reflected -
        # never "*" and never an arbitrary Origin header.
        origin = self._origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Cross-Origin-Resource-Policy", "same-site")

    def _json(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def _allowed(self):
        host = self.headers.get("Host", "")
        parsed = urlparse(self.path)
        origin = self.headers.get("Origin")
        return (
            self.client_address[0] == "127.0.0.1"
            and host.split(":")[0] in ("127.0.0.1", "localhost")
            and parsed.path.startswith("/api/")
            and (origin is None or origin in ALLOWED_ORIGINS)
        )

    def do_OPTIONS(self):
        if not self._allowed():
            return self._json(403, {"error": "forbidden"})
        self.send_response(204)
        self._cors()
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()


    def _body(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length < 0 or length > MAX_BODY:
            raise ValueError("body too large")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8")) if raw else {}

    def do_GET(self):
        if not self._allowed():
            return self._json(403, {"error": "forbidden"})
        path = urlparse(self.path).path
        if path == "/api/health":
            return self._json(200, {"ok": True, "apps": len(BY_ID)})
        if path == "/api/apps":
            return self._json(200, CATALOG)
        if path == "/api/status":
            return self._json(200, {"installed": installed_map()})
        if path == "/api/updates":
            if apt_lists_ready():
                data = apt_upgradable()
                apt = {"ready": True, "packages": data["packages"],
                       "error": data["error"], "checked_at": int(data["at"])}
            else:
                apt = {"ready": False, "packages": [], "error": "lists-missing",
                       "checked_at": None}
            installed = installed_map()
            managed = [
                a["id"] for a in CATALOG.get("apps", [])
                if (a.get("recipe") or {}).get("kind") == "rustyard" and installed.get(a["id"])
            ]
            return self._json(200, {
                "apt": apt,
                "catalog": {"version": CATALOG.get("version"),
                            "date": CATALOG.get("date"), "apps": len(BY_ID)},
                "managed": managed,
            })
        if path.startswith("/api/jobs/"):
            jid = path[len("/api/jobs/"):]
            with JOBS_LOCK:
                job = JOBS.get(jid)
            return self._json(200 if job else 404, job or {"error": "unknown job"})
        return self._json(404, {"error": "not found"})

    def do_POST(self):
        if not self._allowed():
            return self._json(403, {"error": "forbidden"})
        path = urlparse(self.path).path
        if path not in ("/api/install", "/api/remove", "/api/launch",
                        "/api/updates/refresh", "/api/upgrade"):
            return self._json(404, {"error": "not found"})
        try:
            data = self._body()
        except (ValueError, json.JSONDecodeError):
            return self._json(400, {"error": "bad json"})
        if path in ("/api/updates/refresh", "/api/upgrade"):
            kind = "refresh" if path.endswith("refresh") else "upgrade"
            jid = uuid.uuid4().hex[:12]
            with JOBS_LOCK:
                JOBS[jid] = {"id": jid, "action": kind, "ids": [],
                             "state": "queued", "log": ""}
            threading.Thread(target=run_update_job, args=(jid, kind), daemon=True).start()
            return self._json(202, {"job": jid, "state": "queued"})
        if path == "/api/launch":
            app_id = data.get("id")
            if not isinstance(app_id, str) or not SAFE.match(app_id) or app_id not in LAUNCH:
                return self._json(404, {"error": "unknown app"})
            binary = LAUNCH[app_id]
            if not shutil.which(binary):
                return self._json(409, {"error": "not installed", "binary": binary})
            runuser = shutil.which("runuser") or "/usr/sbin/runuser"
            cmd = [
                runuser, "-u", "ruston", "--",
                "env", "DISPLAY=:0", "HOME=/home/ruston",
                "XAUTHORITY=/home/ruston/.Xauthority",
                "XDG_RUNTIME_DIR=/run/user/1000", binary,
            ]
            try:
                subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                 start_new_session=True, cwd="/home/ruston")
            except OSError as exc:
                return self._json(500, {"error": str(exc)})
            log(f"launch {app_id}: {binary}")
            return self._json(200, {"ok": True, "id": app_id, "binary": binary})
        ids = data.get("ids")
        if not isinstance(ids, list) or not ids or len(ids) > 60:
            return self._json(400, {"error": "ids must be a list of 1..60 strings"})
        if not all(isinstance(i, str) and SAFE.match(i) for i in ids):
            return self._json(400, {"error": "bad id"})
        jid = uuid.uuid4().hex[:12]
        with JOBS_LOCK:
            JOBS[jid] = {"id": jid, "action": path.rsplit("/", 1)[-1],
                         "ids": ids, "state": "queued", "log": ""}
        threading.Thread(target=run_job, args=(jid, ids, path == "/api/remove"), daemon=True).start()
        return self._json(202, {"job": jid, "state": "queued"})


def main():
    load_catalog()
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    log(f"listening on http://{HOST}:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
