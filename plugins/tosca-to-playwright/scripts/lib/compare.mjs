// Compare Tosca ExecutionList verdicts (from `t2p results`) with the Playwright verdicts in the ledger.
// Per ExecutionList, only the latest Tosca run (the session of the newest TestCase log) is used:
// an ActualLog also holds older logs.
const time = (s) => { const t = Date.parse(s ?? ""); return Number.isNaN(t) ? null : t; };
const passed = (s) => /^pass/i.test(String(s ?? ""));

export function latestSession(rows) {
  const sessions = new Map();
  rows.forEach((r, i) => {
    const id = r.ExecutionSessionId ?? r.ExecutionSessionID ?? "(no session id)";
    const s = sessions.get(id) ?? { id, rows: [], newest: -Infinity, last: -1 };
    s.rows.push(r);
    s.newest = Math.max(s.newest, time(r.StartTime) ?? -Infinity);
    s.last = i;
    sessions.set(id, s);
  });
  // Newest start time wins; without parseable times, the session read last.
  return [...sessions.values()].sort((a, b) => (b.newest - a.newest) || (b.last - a.last))[0] ?? null;
}

export function compare(ledger, results, { slug }) {
  const tests = Object.values(ledger.tests).filter((t) => t.file);
  const covered = Object.values(ledger.tests).filter((t) => t.status === "covered");
  const out = [];
  for (const list of results.lists ?? []) {
    if (list.error) { out.push({ list: list.listId, error: list.error }); continue; }
    // Each TestCase is compared with its own latest Tosca run (partial re-runs of single TestCases are common);
    // the session of every row is recorded. The newest full session is reported for orientation only.
    const s = latestSession(list.rows ?? []);
    if (!s) { out.push({ list: list.listId, error: "no TestCase logs" }); continue; }
    const perTest = new Map();
    for (const r of list.rows ?? []) {
      const sid = r.ExecutionSessionId ?? r.ExecutionSessionID ?? "(no session id)";
      const cur = perTest.get(r.name);
      const t0 = time(r.StartTime) ?? -Infinity;
      if (!cur || t0 > cur.t || (t0 === cur.t && sid === cur.sid)) perTest.set(r.name, { t: t0, sid, rows: !cur || sid !== cur.sid ? [r] : [...cur.rows, r] });
      else if (sid === cur.sid) cur.rows.push(r);
    }
    s.rows = [...perTest.values()].flatMap((x) => x.rows.map((r) => ({ ...r, session: x.sid })));
    const listName = list.listName ?? String(list.listId).split("/").pop();
    const rows = [];
    // A TestCase logged more than once in the session was retried by Tosca (TestCaseRetries): its verdict is the
    // last log; "passed after retry" is its own category, never a parity failure.
    const byName = new Map();
    for (const r of s.rows) byName.set(r.name, [...(byName.get(r.name) ?? []), r]);
    const latestRows = [...byName.values()].map((logs) => ({ ...logs[logs.length - 1], retried: logs.length > 1 && logs.slice(0, -1).some((x) => !passed(x.Result)) }));
    for (const r of latestRows) {
      const hits = tests.filter((t) => t.name === r.name);
      const cov = covered.find((t) => t.name === r.name);
      if (!hits.length && cov) { rows.push({ name: r.name, tosca: r.Result, playwright: null, match: `covered by ${cov.coveredBy}`, session: r.session, toscaStart: r.StartTime ?? null }); continue; }
      if (hits.length !== 1) { rows.push({ name: r.name, tosca: r.Result, playwright: null, match: hits.length ? "ambiguous name" : "not migrated" }); continue; }
      const t = hits[0];
      const all = t.gates?.run?.results ?? [];
      const mine = all.filter((x) => x.project === slug(listName));
      const pw = mine.length ? mine : all;
      if (!pw.length) { rows.push({ key: t.key, name: r.name, tosca: r.Result, playwright: null, match: "not run in Playwright" }); continue; }
      // A run blocked by configuration (a missing variable) has no verdict to compare.
      if (pw.some((x) => x.blocked)) { rows.push({ key: t.key, name: r.name, tosca: r.Result, playwright: "blocked", match: `not comparable: blocked in Playwright (${pw.find((x) => x.blocked).blocked})` }); continue; }
      const pwPassed = pw.every((x) => x.status === "passed");
      const toscaPassed = passed(r.Result);
      const match = toscaPassed === pwPassed ? "same" : r.retried && toscaPassed && !pwPassed ? "Tosca passed after retry" : "different";
      rows.push({ key: t.key, name: r.name, session: r.session, toscaStart: r.StartTime ?? null, playwrightAt: t.gates?.run?.at ?? null, tosca: r.Result, toscaFirstFailed: r.firstFailedStep ?? null, retried: r.retried, playwright: pw.map((x) => x.status).join(","), playwrightError: pw.find((x) => x.error)?.error ?? null, match });
    }
    const names = new Set(s.rows.map((r) => r.name));
    const notInList = tests.filter((t) => !names.has(t.name)).map((t) => t.name);
    out.push({ list: list.listId, listName, session: s.id, toscaFrom: s.rows.map((r) => r.StartTime).filter(Boolean).sort((a, b) => (time(a) ?? 0) - (time(b) ?? 0))[0] ?? null, rows, notInList });
  }
  return out;
}

export function compareMarkdown(cmp, { readAt }) {
  const lines = ["# Tosca vs Playwright verdicts", "", `Tosca results read ${readAt ?? "?"}. Each TestCase is compared with its own latest Tosca run.`, ""];
  for (const c of cmp) {
    if (c.error) { lines.push(`## ${c.list}`, "", `Not compared: ${c.error}.`, ""); continue; }
    const n = (m) => c.rows.filter((r) => r.match === m).length;
    lines.push(`## ${c.listName}`, "", `Tosca session ${c.session}, first test started ${c.toscaFrom ?? "?"}.`, "", "| TestCase | Tosca | Playwright | Verdict |", "|---|---|---|---|");
    for (const r of c.rows) lines.push(`| ${r.name} | ${r.tosca ?? "?"}${r.toscaFirstFailed ? ` (${r.toscaFirstFailed})` : ""} | ${r.playwright ?? "-"} | ${r.match} |`);
    const other = c.rows.filter((r) => r.match !== "same" && r.match !== "different");
    lines.push("", `Same: ${n("same")}. Different: ${n("different")}. Other: ${other.length}${other.length ? ` (${other.map((r) => `${r.name}: ${r.match}`).join("; ")})` : ""}. Migrated tests not in this Tosca list: ${c.notInList.length}${c.notInList.length ? ` (${c.notInList.join("; ")})` : ""}.`, "");
    // Same build is a precondition of L5: show how far apart the runs are.
    const days = (a, b) => (a && b ? Math.round(Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000) : null);
    const gaps = c.rows.map((r) => days(r.toscaStart, r.playwrightAt)).filter((d) => d != null);
    const span = gaps.length ? (Math.min(...gaps) === Math.max(...gaps) ? `${gaps[0]} day${gaps[0] === 1 ? "" : "s"}` : `${Math.min(...gaps)} to ${Math.max(...gaps)} days`) : "";
    if (gaps.length) lines.push(`Runs apart: the Tosca and Playwright runs are ${span} apart.${Math.max(...gaps) > 0 ? " **Confirm the application build did not change in between** (for Pega: rule versions and their timestamps) and record the evidence with `t2p compare --results <file> --build-evidence <file or text>`; `t2p report` includes it. Otherwise the comparison is not evidence." : ""}`, "");
  }
  lines.push("Same verdicts are evidence of equivalence only when both runs used the same build and data. When every row passed, the comparison shows agreement on passing behaviour only; that the checks fail on a wrong application is shown by the mutation check or a run with a known failure.");
  return lines.join("\n") + "\n";
}
