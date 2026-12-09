#!/usr/bin/env python3
"""Offline tests of the Pega effective-config check, on temporary config and log files. No model, no Pega."""
import atexit, json, os, re, shutil, signal, stat, subprocess, sys, tempfile, time
from pathlib import Path
R = Path(__file__).resolve().parents[2]
S = R / "plugins" / "casework" / "skills" / "casework" / "scripts" / "check_effective_config.mjs"
res = []
def expect(n, c, d=""):
    res.append(bool(c)); print(("PASS " if c else "FAIL ") + n + (f" [{d}]" if d and not c else ""))
URL = "https://lab.example.test"
SECRET = "SECRET-CLIENT-VALUE"
tmp = Path(tempfile.mkdtemp(prefix="cfgcheck-"))
atexit.register(shutil.rmtree, tmp, True)
signal.signal(signal.SIGTERM, lambda *a: sys.exit(143))  # a runner timeout still runs the cleanup above
def base_env(home, **extra):
    # HOME for POSIX, USERPROFILE for Windows: os.homedir() in Node reads whichever the platform uses.
    e = {"HOME": home.as_posix(), "USERPROFILE": str(home), "PATH": os.environ["PATH"]}
    if os.name == "nt": e["SYSTEMROOT"] = os.environ.get("SYSTEMROOT", "")
    # Keeps the child's V8 coverage going to the folder of the run that measures it (tests/run-plugin-tests.mjs).
    if os.environ.get("NODE_V8_COVERAGE"): e["NODE_V8_COVERAGE"] = os.environ["NODE_V8_COVERAGE"]
    e.update(extra)
    return e
import itertools
COUNT = itertools.count()
def run(default=None, override=None, url=URL, raw=None, extra_env=None, ps=None, project=None):
    home = tmp / f"h{next(COUNT)}"; (home / ".infinity-rules-mcp").mkdir(parents=True)
    cwd = home / "proj"; cwd.mkdir()
    if project is not None:
        (cwd / ".infinity-rules-mcp").mkdir(); (cwd / ".infinity-rules-mcp/config.json").write_text(json.dumps(project), encoding="utf-8", newline="\n")
    if raw is not None: (home / ".infinity-rules-mcp/config.json").write_text(raw, encoding="utf-8", newline="\n")
    elif default is not None: (home / ".infinity-rules-mcp/config.json").write_text(json.dumps(default), encoding="utf-8", newline="\n")
    env = base_env(home)
    env.update(extra_env or {})
    if override is not None:
        f = home / "project.json"; f.write_text(json.dumps(override), encoding="utf-8", newline="\n"); env["INFINITY_RULES_MCP_CONFIG_FILE"] = f.as_posix()
    if ps is not None:
        b = home / "bin"; b.mkdir(); p = b / "ps"; p.write_text(ps, encoding="utf-8", newline="\n"); p.chmod(p.stat().st_mode | stat.S_IEXEC); env["PATH"] = f"{b}:{env['PATH']}"
    args = ["node", str(S)] + (["--base-url", url] if url else [])
    r = subprocess.run(args, capture_output=True, text=True, env=env, cwd=cwd)
    return dict(l.split(": ", 1) for l in r.stdout.splitlines() if ": " in l), r.returncode, r.stdout
def bu(**k): return run(**k)[0].get("base_url")
expect("exact match", bu(default={"pega_base_url": URL}) == "match")
expect("trailing slash still matches", bu(default={"pega_base_url": URL + "/"}) == "match")
expect("near match: longer host containing the named one does not match", bu(default={"pega_base_url": URL + ".other.example"}) == "no-match")
expect("near match: host contained in the named one does not match", bu(default={"pega_base_url": "https://example.test"}) == "no-match")
expect("near match: other scheme does not match", bu(default={"pega_base_url": "http://lab.example.test"}) == "no-match")
expect("near match: path does not match", bu(default={"pega_base_url": URL + "/prweb"}) == "no-match")
expect("host only in another key does not match", bu(default={"pega_oauth_token_endpoint": URL, "note": URL}) == "not-in-file")
expect("missing file", bu() == "not-in-file")
expect("blank value is skipped, as the server does", bu(default={"pega_base_url": "  "}) == "not-in-file")
o, rc, _ = run(raw="{not json")
expect("invalid JSON: reported, no match", o["default_file"] == "invalid" and o["base_url"] == "not-in-file" and rc == 1)
expect("top-level array counts as invalid", run(raw="[]")[0]["default_file"] == "invalid")
expect("override file beats the default file", bu(default={"pega_base_url": URL}, override={"pega_base_url": "https://other.example"}) == "no-match")
expect("blank override falls through to the default file", bu(default={"pega_base_url": URL}, override={"pega_base_url": ""}) == "match")
expect("project file without override is ignored: the user file decides", bu(default={"pega_base_url": "https://old.example"}, project={"pega_base_url": URL}) == "no-match")
expect("project file without override: user file match still matches", bu(default={"pega_base_url": URL}, project={"pega_base_url": "https://old.example"}) == "match")
o = run(default={"pega_base_url": URL}, project={"pega_base_url": "https://old.example"})[0]
expect("inactive project file: source is the default file, reported present but not active", o["base_url_source"] == "default file" and o["project_file"] == "ok" and o["project_file_active"].startswith("no"), o)
def run_invalid_project(active):
    home = tmp / f"ip{next(COUNT)}"; (home / ".infinity-rules-mcp").mkdir(parents=True)
    (home / ".infinity-rules-mcp/config.json").write_text(json.dumps({"pega_base_url": URL}), encoding="utf-8", newline="\n")
    cwd = home / "proj"; (cwd / ".infinity-rules-mcp").mkdir(parents=True)
    pf = cwd / ".infinity-rules-mcp/config.json"; pf.write_text("{not json", encoding="utf-8", newline="\n")
    env = base_env(home)
    if active: env["INFINITY_RULES_MCP_CONFIG_FILE"] = pf.as_posix()
    r = subprocess.run(["node", str(S), "--base-url", URL], capture_output=True, text=True, env=env, cwd=cwd)
    return dict(l.split(": ", 1) for l in r.stdout.splitlines() if ": " in l), r.returncode
o, rc = run_invalid_project(False)
expect("inactive invalid project file does not stop", rc == 0 and o["project_file"] == "invalid" and o["base_url"] == "match" and o["base_url_source"] == "default file", (o, rc))
o, rc = run_invalid_project(True)
expect("active invalid override file still exits non-zero", rc == 1 and o["override_file"] == "invalid", (o, rc))
home = tmp / f"mo{next(COUNT)}"; (home / ".infinity-rules-mcp").mkdir(parents=True)
(home / ".infinity-rules-mcp/config.json").write_text(json.dumps({"pega_base_url": URL}), encoding="utf-8", newline="\n")
(home / "proj").mkdir()
env = base_env(home); env["INFINITY_RULES_MCP_CONFIG_FILE"] = (home / "proj/missing.json").as_posix()
r = subprocess.run(["node", str(S), "--base-url", URL], capture_output=True, text=True, env=env, cwd=home / "proj")
o = dict(l.split(": ", 1) for l in r.stdout.splitlines() if ": " in l)
expect("override naming a missing file is skipped: user file decides, exit 0", o["override_file"] == "missing" and o["base_url_source"] == "default file" and o["base_url"] == "match" and r.returncode == 0, (o, r.returncode))
expect("absent project file: active is n/a", run(default={"pega_base_url": URL})[0]["project_file_active"] == "n/a")
def with_project_override(project, default, extra_args=(), env_var=True):
    home = tmp / f"po{next(COUNT)}"; (home / ".infinity-rules-mcp").mkdir(parents=True)
    cwd = home / "proj"; (cwd / ".infinity-rules-mcp").mkdir(parents=True)
    pf = cwd / ".infinity-rules-mcp/config.json"; pf.write_text(json.dumps(project), encoding="utf-8", newline="\n")
    (home / ".infinity-rules-mcp/config.json").write_text(json.dumps(default), encoding="utf-8", newline="\n")
    env = base_env(home)
    args = ["node", str(S), "--base-url", URL] + list(extra_args)
    if env_var: env["INFINITY_RULES_MCP_CONFIG_FILE"] = pf.as_posix()
    else: args += ["--override", pf.as_posix()]
    r = subprocess.run(args, capture_output=True, text=True, env=env, cwd=cwd)
    return dict(l.split(": ", 1) for l in r.stdout.splitlines() if ": " in l), r.returncode
for via_env in (True, False):
    o, rc = with_project_override({"pega_base_url": URL}, {"pega_base_url": "https://old.example"}, env_var=via_env)
    expect(f"override pointing to the project file wins (via {'env' if via_env else '--override'})", o["base_url"] == "match" and o["base_url_source"] == "override file" and o["project_file_active"].startswith("yes") and rc == 0, o)
o, rc = with_project_override({"pega_infinity_version": "24-2"}, {"pega_base_url": URL})
expect("keys missing in the active project file fall back to the user file", o["base_url"] == "match" and o["base_url_source"] == "default file" and o["guide_folder"] == "24-2", o)
expect("override file beats the project file", bu(project={"pega_base_url": URL}, override={"pega_base_url": "https://other.example"}) == "no-match")
expect("source is named", run(default={"pega_base_url": URL}, override={"pega_base_url": URL})[0]["base_url_source"] == "override file")
o, rc, out = run(default={"pega_base_url": URL + ".x", "pega_oauth_client_id": SECRET, "pega_oauth_client_secret": SECRET, "pega_skills_path": "/secret/path"})
expect("no value is printed", URL not in out and SECRET not in out and "/secret/path" not in out, out)
expect("no-match exits non-zero", rc == 1)
expect("guide folder reported", run(default={"pega_infinity_version": "24-2"})[0]["guide_folder"] == "24-2")
expect("missing guide folder names the default", "26-1" in run(default={"pega_base_url": URL})[0]["guide_folder"])
o = run(default={"pega_skills_path": "/x", "pega_custom_skills_paths": ["/y"]})[0]
expect("file overrides reported by key only", o["guide_overrides_in_files"] == "pega_skills_path, pega_custom_skills_paths")
expect("env overrides reported by name", "PEGA_SKILLS_PATH" in run(default={}, extra_env={"PEGA_SKILLS_PATH": "/z"})[0]["guide_overrides_in_this_shell"])
def logtext(url, when="2099-01-01 10:00:00.000", custom="<not set>", path="/h/.infinity-rules-mcp/dependencies/abc/skills", folder="26-1"):
    L = "c.pega.mcp.config.PegaConfigLogger - "
    return f"{when} INFO  [main] {L}Pega configuration resolved:\n{when} INFO  [main] {L}  base-url            = {url}\n{when} INFO  [main] {L}  skills.path         = {path}\n{when} INFO  [main] {L}  skills.custom-paths = {custom}\n{when} INFO  [main] {L}  infinity-version    = {folder}\n"
def withlog(text, **k):
    home = tmp / f"l{next(COUNT)}"; (home / ".infinity-rules-mcp/logs").mkdir(parents=True)
    (home / ".infinity-rules-mcp/config.json").write_text(json.dumps(k.get("default", {"pega_base_url": URL})), encoding="utf-8", newline="\n")
    (home / ".infinity-rules-mcp/logs/infinity-rules-mcp.log").write_text(text, encoding="utf-8", newline="\n")
    r = subprocess.run(["node", str(S), "--base-url", URL], capture_output=True, text=True, env=base_env(home))
    return dict(l.split(": ", 1) for l in r.stdout.splitlines() if ": " in l), r.returncode, r.stdout
o, rc, out = withlog(logtext(URL))
expect("log: latest start matches after the last edit", o["latest_start_base_url"] == "match" and o["latest_server_start"] == "after-last-config-edit" and rc == 0, o)
expect("log: no base URL is printed", URL not in out)
expect("log: guide details reported", o["latest_start_guide_folder"] == "26-1" and o["latest_start_custom_guides"] == "none" and o["latest_start_guides_cached"] == "yes", o)
o, rc, _ = withlog(logtext(URL + ".other.example"))
expect("log: running server has another URL: stop, even when the file matches", o["base_url"] == "match" and o["latest_start_base_url"] == "no-match" and rc == 1, o)
o, rc, _ = withlog(logtext(URL, when="2001-01-01 10:00:00.000"))
expect("log: config edited after the latest start: stop", o["latest_server_start"] == "before-last-config-edit" and rc == 1, o)
o, rc, _ = withlog(logtext("https://old.example") + logtext(URL))
expect("log: only the newest start counts", o["latest_start_base_url"] == "match", o)
o, rc, _ = withlog(logtext(URL, custom="/some/custom", path="/my/guides"))
expect("log: custom and local guides reported", o["latest_start_custom_guides"] == "set" and o["latest_start_guides_cached"] == "no", o)
o, rc, _ = withlog(logtext("<not set>"))
expect("log: unset value is not a match", o["latest_start_base_url"] == "not-found", o)
o, rc, _ = withlog(logtext(URL).replace("\n", "\r\n"))
expect("log: Windows CRLF line ends are read", o["latest_start_base_url"] == "match" and o["latest_start_guide_folder"] == "26-1" and rc == 0, o)
expect("the result always says the process tie is not proven", "not proven" in run(default={"pega_base_url": URL})[0]["process_tie"])
expect("no log file: not-found", run(default={"pega_base_url": URL})[0]["latest_server_start"] == "not-found")
expect("host in another case still matches; scheme and path do not", bu(default={"pega_base_url": "https://LAB.example.test"}) == "match" and bu(default={"pega_base_url": "https://lab.example.test:443"}) == "match" and bu(default={"pega_base_url": "https://lab.example.test:8443"}) == "no-match")
expect("non-string value does not match", bu(default={"pega_base_url": 123}) == "no-match")
o, rc, out = run(default={"pega_base_url": URL}, url=None)
expect("no --base-url: exit 0 and says so", rc == 0 and o["base_url"] == "no --base-url given", out)
o, rc, _ = run(raw="{bad", url=None)
expect("no --base-url but invalid file: still non-zero", rc == 1)
o, rc, _ = run(raw="\ufeff" + json.dumps({"pega_base_url": URL}))
expect("user file with a UTF-8 BOM is read", o["default_file"] == "ok" and o["base_url"] == "match", o)
# --project <dir>: the project file is read from that folder, not from the current one.
def withproject(project, cwd_project=None, active=True):
    home = tmp / f"p{next(COUNT)}"; (home / ".infinity-rules-mcp").mkdir(parents=True)
    (home / ".infinity-rules-mcp/config.json").write_text(json.dumps({"pega_base_url": "https://old.example"}), encoding="utf-8", newline="\n")
    other = home / "other"; (other / ".infinity-rules-mcp").mkdir(parents=True)
    (other / ".infinity-rules-mcp/config.json").write_text(json.dumps(project), encoding="utf-8", newline="\n")
    cwd = home / "cwd"; cwd.mkdir()
    if cwd_project is not None:
        (cwd / ".infinity-rules-mcp").mkdir(); (cwd / ".infinity-rules-mcp/config.json").write_text(json.dumps(cwd_project), encoding="utf-8", newline="\n")
    env = base_env(home)
    if active: env["INFINITY_RULES_MCP_CONFIG_FILE"] = (other / ".infinity-rules-mcp/config.json").as_posix()
    r = subprocess.run(["node", str(S), "--base-url", URL, "--project", str(other)], capture_output=True, text=True, env=env, cwd=cwd)
    return dict(l.split(": ", 1) for l in r.stdout.splitlines() if ": " in l), r.returncode
o, rc = withproject({"pega_base_url": URL})
expect("--project: project file in the named folder is active through the override", o["project_file"] == "ok" and o["base_url"] == "match" and o["base_url_source"] == "override file" and o["project_file_active"].startswith("yes") and rc == 0, o)
o, rc = withproject({"pega_base_url": URL}, active=False)
expect("--project: without the override the named folder's file is not active", o["project_file"] == "ok" and o["base_url"] == "no-match" and o["base_url_source"] == "default file" and o["project_file_active"].startswith("no"), o)
o, rc = withproject({"pega_base_url": URL}, cwd_project={"pega_base_url": "https://cwd.example"})
expect("--project: the current folder's project file is ignored", o["base_url"] == "match", o)
r = subprocess.run(["node", str(S), "--project"], capture_output=True, text=True)
expect("--project without a value is refused", r.returncode != 0)
# INFINITY_AUTHORING_HOME moves the log; the user file stays in the OS home (4.2.0).
def withhome(cfg, log=None, home_cfg=None):
    home = tmp / f"a{next(COUNT)}"; (home / ".infinity-rules-mcp").mkdir(parents=True)
    if home_cfg is not None: (home / ".infinity-rules-mcp/config.json").write_text(json.dumps(home_cfg), encoding="utf-8", newline="\n")
    alt = home / "alt"; (alt / "logs").mkdir(parents=True)
    (alt / "config.json").write_text(json.dumps(cfg), encoding="utf-8", newline="\n")
    if log is not None: (alt / "logs/infinity-rules-mcp.log").write_text(log, encoding="utf-8", newline="\n")
    cwd = home / "proj"; cwd.mkdir()
    r = subprocess.run(["node", str(S), "--base-url", URL], capture_output=True, text=True, cwd=cwd, env=base_env(home, INFINITY_AUTHORING_HOME=alt.as_posix()))
    return dict(l.split(": ", 1) for l in r.stdout.splitlines() if ": " in l), r.returncode
o, rc = withhome({"pega_base_url": URL}, home_cfg={"pega_base_url": "https://old.example"})
expect("INFINITY_AUTHORING_HOME does not move the user file (the server reads the OS home)", o["default_file"] == "ok" and o["base_url"] == "no-match", o)
o, rc = withhome({"pega_base_url": URL}, log=logtext(URL))
expect("INFINITY_AUTHORING_HOME: log read from the same home", o["latest_start_base_url"] == "match" and rc == 0, o)
o, rc, _ = withlog(logtext(URL, when="2099-01-01 10:00:00,123"))
expect("log: ,SSS milliseconds are read", o["latest_server_start"] == "after-last-config-edit" and o["latest_start_base_url"] == "match" and rc == 0, o)
o, rc, _ = withlog(logtext(URL, when="2001-01-01 10:00:00,123"))
expect("log: ,SSS old start still before the last edit", o["latest_server_start"] == "before-last-config-edit" and rc == 1, o)
o, rc, _ = withlog(logtext(URL, when="Mon Jan 1 10:00:00 2099"))
expect("log: unreadable time is not usable evidence", o["latest_server_start"] == "time-unreadable" and o["latest_start_base_url"] == "not-usable", o)
o, rc, _ = withlog(logtext(URL + ".other.example", when="garbage-time-stamp-here!"))
expect("log: unreadable time is never reported as a match or no-match", o["latest_start_base_url"] == "not-usable", o)
shutil.rmtree(tmp)
print(f"\n{sum(res)} passed, {len(res) - sum(res)} failed")
raise SystemExit(0 if all(res) else 1)
