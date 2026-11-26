#!/usr/bin/env python3
"""Offline tests of the pega skill's set_base_url.mjs and port_owner.mjs, on temporary files and
throwaway local listeners this test starts and stops itself. No Pega, no model, no real config."""
import atexit, json, os, shutil, signal, socket, stat, subprocess, sys, tempfile, time
from pathlib import Path

R = Path(__file__).resolve().parents[2] / "plugins" / "casework" / "skills" / "casework" / "scripts"
SET, PORT = R / "set_base_url.mjs", R / "port_owner.mjs"
res = []
def expect(n, c, d=""):
    res.append(bool(c)); print(("PASS " if c else "FAIL ") + n + (f" [{d}]" if d and not c else ""))
tmp = Path(tempfile.mkdtemp(prefix="pegascripts-"))
atexit.register(shutil.rmtree, tmp, True)
signal.signal(signal.SIGTERM, lambda *a: sys.exit(143))  # a runner timeout still runs the cleanup handlers

# Every server this test starts is recorded here and stopped at exit, also when a check fails half way or lsof finds nothing.
TRACKED_POPEN, TRACKED_PIDS = [], []
def _stop_all():
    for pr in TRACKED_POPEN:
        try: pr.kill()
        except Exception: pass
    for pid in TRACKED_PIDS:
        try: subprocess.run(["pkill", "-P", str(pid)], capture_output=True)  # children first (the wrapper's server)
        except Exception: pass
        try: os.kill(pid, signal.SIGKILL)
        except Exception: pass
atexit.register(_stop_all)
def popen(cmd):
    pr = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); TRACKED_POPEN.append(pr); return pr
def orphan(cmd_str):
    """Starts cmd_str detached from this process (its shell exits, so it is re-parented) and records its pid."""
    pf = tmp / f"orphan-{len(TRACKED_PIDS)}.pid"
    subprocess.run(["bash", "-c", f"({cmd_str} >/dev/null 2>&1 & echo $! > '{pf}')"])
    for _ in range(50):
        if pf.exists() and pf.read_text().strip().isdigit(): break
        time.sleep(0.1)
    pid = int(pf.read_text().strip()) if pf.exists() and pf.read_text().strip().isdigit() else None
    if pid: TRACKED_PIDS.append(pid)
    return pid
def setu(*a):
    r = subprocess.run(["node", str(SET), *a], capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr

# set_base_url
proj = tmp / "proj" / ".infinity-rules-mcp" / "config.json"
rc, out = setu("--file", str(proj), "--url", "https://lab.example.test/", "--version", "24-2")
d = json.loads(proj.read_text()) if proj.exists() else {}
expect("creates missing project folder and file", rc == 0 and d == {"pega_base_url": "https://lab.example.test", "pega_infinity_version": "24-2"}, out)
expect("project file: prints the settings.local.json env entry, and writes no Claude settings file", "INFINITY_RULES_MCP_CONFIG_FILE" in out and "settings.local.json" in out and "CLAUDE_PROJECT_DIR" in out and not (tmp / "proj" / ".claude").exists(), out)
if os.name != "nt":
    expect("new file is mode 600", proj.exists() and stat.S_IMODE(proj.stat().st_mode) == 0o600)
u = tmp / "user.json"
u.write_text(json.dumps({"pega_base_url": "https://old.example.test", "pega_oauth_client_id": "SECRETISH", "other": 1}))
rc, out = setu("--file", str(u), "--url", "https://new.example.test")
d = json.loads(u.read_text())
expect("update keeps other keys", rc == 0 and d == {"pega_base_url": "https://new.example.test", "pega_oauth_client_id": "SECRETISH", "other": 1}, d)
expect("backup written", (tmp / "user.json.bak").exists())
expect("env entry is printed for a file that is not the user file", "settings.local.json" in out)
expect("prints no value", "SECRETISH" not in out and "old.example" not in out and "new.example" not in out, out)
rc, _ = setu("--file", str(u), "--url", "https://x.example.test/prweb")
expect("refuses /prweb", rc == 1 and json.loads(u.read_text())["pega_base_url"] == "https://new.example.test")
b = tmp / "bad.json"; b.write_text("{bad")
rc, _ = setu("--file", str(b), "--url", "https://x.example.test")
expect("invalid JSON left unchanged", rc == 1 and b.read_text() == "{bad")
rc, out = setu("--file", str(u), "--url", "https://newer.example.test")
baks = sorted(p.name for p in tmp.iterdir() if p.name.startswith("user.json.bak"))
expect("only one backup is kept, under a fixed name", rc == 0 and baks == ["user.json.bak"], baks)
expect("backup holds the previous content", json.loads((tmp / "user.json.bak").read_text())["pega_base_url"] == "https://new.example.test")
expect("backup file name printed, not its content", "user.json.bak" in out and "new.example" not in out and "SECRETISH" not in out, out)
expect("atomic write leaves no temporary file", not any(p.name.endswith(".tmp") for p in tmp.iterdir()), [p.name for p in tmp.iterdir()])
if os.name != "nt":
    expect("backup is mode 600", stat.S_IMODE((tmp / "user.json.bak").stat().st_mode) == 0o600)
rc, out = setu("--file", "--url", "https://x.example.test")
expect("option value starting with -- is refused", rc == 1 and "needs a value" in out, out)
rc, out = setu("--file", str(u), "--url", "https://x.example.test", "--version", "--x")
expect("--version value starting with -- is refused", rc == 1 and json.loads(u.read_text())["pega_base_url"] == "https://newer.example.test", out)
rc, out = setu("--file", str(u), "--url", "https://x.example.test/app/")
expect("URL with a path is refused (root URL only)", rc == 1 and json.loads(u.read_text())["pega_base_url"] == "https://newer.example.test", out)
rc, _ = setu("--file", str(u), "--url", "https://root.example.test///")
expect("root URL with trailing slashes is accepted", rc == 0 and json.loads(u.read_text())["pega_base_url"] == "https://root.example.test")
bom = tmp / "bom.json"; bom.write_bytes("\ufeff".encode("utf-8") + json.dumps({"keep": 1}).encode())
rc, out = setu("--file", str(bom), "--url", "https://bom.example.test")
expect("UTF-8 BOM is stripped", rc == 0 and json.loads(bom.read_text()) == {"keep": 1, "pega_base_url": "https://bom.example.test"}, out)

# port_owner
def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p
def owner(p):
    return subprocess.run(["node", str(PORT), "--port", str(p)], capture_output=True, text=True).stdout
def wait_listen(p):
    # Up to 30 s: interpreters start slowly on CI runners.
    for _ in range(300):
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", p)) == 0: return True
        time.sleep(0.1)
    return False
SERVE_SRC = "import http.server,sys;http.server.HTTPServer(('127.0.0.1',int(sys.argv[1])),http.server.SimpleHTTPRequestHandler).serve_forever()\n"
plain = tmp / "plain_server.py"; plain.write_text(SERVE_SRC)
fake = tmp / "infinity-rules-mcp-fake.py"; fake.write_text(SERVE_SRC)
SERVE = [sys.executable, str(plain)]
FAKE = [sys.executable, str(fake)]

HAVE_PROCTOOLS = os.name != "nt" and bool(shutil.which("lsof")) and bool(shutil.which("ps")) and bool(shutil.which("bash"))
if HAVE_PROCTOOLS:
    p = free_port()
    expect("free port", "free" in owner(p))
for bad in ["0", "65536", "abc", "80.5", "--x"]:
    r = subprocess.run(["node", str(PORT), "--port", bad], capture_output=True, text=True)
    expect(f"invalid --port {bad} refused", r.returncode != 0 and "--port must be" in r.stderr, r.stdout + r.stderr)
r = subprocess.run(["node", str(PORT), "--port"], capture_output=True, text=True)
expect("missing --port value refused", r.returncode != 0, r.stdout + r.stderr)
if HAVE_PROCTOOLS:
    nodebin = tmp / "nodeonly"; nodebin.mkdir()
    (nodebin / "node").symlink_to(shutil.which("node"))
    r = subprocess.run([str(nodebin / "node"), str(PORT), "--port", str(free_port())], capture_output=True, text=True, env={"PATH": str(nodebin)})
    expect("lsof missing: unknown and non-zero exit, not free", r.returncode != 0 and "unknown" in r.stdout and "free" not in r.stdout, r.stdout + r.stderr)
if HAVE_PROCTOOLS:
    p = free_port(); proc = popen(SERVE + [str(p)])
    wait_listen(p); out = owner(p); proc.terminate(); proc.wait()
    expect("non-Pega listener: other, never stoppable", "other" in out and "can be stopped" not in out, out)
    # A fake Pega server (argv[0] renamed) that is a child of this test, which runs under a Claude session.
    p = free_port(); proc = popen(FAKE + [str(p)])
    wait_listen(p); out = owner(p); proc.terminate(); proc.wait()
    claude_above = "active" in out
    expect("Pega server under a running Claude session: active (when run from Claude)", claude_above or not os.environ.get("CLAUDECODE"), out)
    # An orphaned fake Pega server: its parent shell exits, so it is re-parented to launchd or init.
    p = free_port()
    orphan(f"'{FAKE[0]}' '{FAKE[1]}' {p}")
    wait_listen(p); out = owner(p)
    pid = subprocess.run(["lsof", "-nP", f"-iTCP:{p}", "-sTCP:LISTEN", "-t"], capture_output=True, text=True).stdout.split()
    ppid = subprocess.run(["ps", "-o", "ppid=", "-p", pid[0]], capture_output=True, text=True).stdout.strip() if pid else "?"
    if pid: os.kill(int(pid[0]), 15)
    expect("orphaned Pega server (parent PID 1): leftover", "leftover" in out, f"{out.strip()} ppid={ppid}")
    # A fake Pega server whose only ancestor is an orphaned wrapper that looks like a Claude Code CLI process.
    # The wrapper waits for its server and never stops it by itself: on a slow host (lsof can take many seconds on
    # macOS CI runners) a fixed lifetime ended the server before port_owner looked. The test stops both, and atexit
    # stops whatever is left.
    WRAP_SRC = "import subprocess,sys;p=subprocess.Popen([sys.executable,sys.argv[1],sys.argv[2]]);p.wait()\n"
    for label, rel in [("@anthropic-ai/claude-code", "a/node_modules/@anthropic-ai/claude-code/wrapper.py"), ("claude-code/cli", "b/claude-code/cli.py")]:
        w = tmp / rel; w.parent.mkdir(parents=True, exist_ok=True); w.write_text(WRAP_SRC)
        p = free_port()
        orphan(f"'{sys.executable}' '{w}' '{FAKE[1]}' {p}")
        if not wait_listen(p): expect(f"Pega server under a {label} process: started", False, f"port {p} never listened"); continue
        out = owner(p)
        pid = subprocess.run(["lsof", "-nP", f"-iTCP:{p}", "-sTCP:LISTEN", "-t"], capture_output=True, text=True).stdout.split()
        if pid:
            ppid = subprocess.run(["ps", "-o", "ppid=", "-p", pid[0]], capture_output=True, text=True).stdout.strip()
            os.kill(int(pid[0]), 15)
            if ppid.isdigit() and int(ppid) > 1:
                try: os.kill(int(ppid), 15)
                except ProcessLookupError: pass
        expect(f"Pega server under a {label} process: active", "active" in out, out.strip())
else:
    print("SKIP port_owner process-tree checks: needs a POSIX host with lsof, ps and bash")
print(f"\n{sum(res)} passed, {len(res) - sum(res)} failed")
sys.exit(0 if all(res) else 1)
