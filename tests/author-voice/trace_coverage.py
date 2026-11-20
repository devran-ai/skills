#!/usr/bin/env python3
"""Line coverage of the author-voice linter, measured with the standard library `trace` module (no extra tool).

Runs test_author_voice_lint.py in this process under `trace` and prints one line:
  author-voice lint.py line coverage: N% (H of E executable lines)
Only the part of the suite that calls the linter in-process is counted; the few checks that start lint.py as a
child process (command-line behaviour) are not traced. Exit code 0 when the suite passed, 1 otherwise, 2 when the
coverage figure could not be read.
"""
import os, runpy, shutil, sys, sysconfig, tempfile, trace

HERE = os.path.dirname(os.path.abspath(__file__))
TEST = os.path.join(HERE, "test_author_voice_lint.py")
LINT = os.path.normpath(os.path.join(HERE, "..", "..", "plugins", "author-voice", "skills", "author-voice", "scripts", "lint.py"))

ignore = {sysconfig.get_path(k) for k in ("stdlib", "platstdlib", "purelib", "platlib")} | {sys.prefix, sys.base_prefix}
tracer = trace.Trace(count=1, trace=0, ignoredirs=[p for p in ignore if p])
ok = True
sys.argv = [TEST]


def go():
    global ok
    try:
        runpy.run_path(TEST, run_name="__main__")
    except SystemExit as e:
        ok = e.code in (0, None)


tracer.runfunc(go)
out = tempfile.mkdtemp(prefix="av-trace-")
try:
    tracer.results().write_results(show_missing=True, summary=False, coverdir=out)
    want = LINT.replace(os.sep, ".").replace(":", "").lstrip(".")[:-3] + ".cover"
    cands = [f for f in os.listdir(out) if f.endswith(".cover") and (f == want or f.endswith("scripts.lint.cover") or f == "lint.cover")]
    if not cands:
        print("author-voice lint.py line coverage: not measured (no cover file)")
        sys.exit(2)
    hit = miss = 0
    with open(os.path.join(out, cands[0]), encoding="utf-8") as fh:
        for line in fh:
            if line.startswith(">>>>>>"):
                miss += 1
            elif line[:5].strip().isdigit() and line[5:7] == ": ":
                hit += 1
    print(f"author-voice lint.py line coverage: {round(1000 * hit / max(1, hit + miss)) / 10}% ({hit} of {hit + miss} executable lines, in-process part of the suite)")
finally:
    shutil.rmtree(out, ignore_errors=True)
sys.exit(0 if ok else 1)
