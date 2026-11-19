// Deterministic generator: canonical model -> Playwright Test (TypeScript) source files.
// Values are evaluated at run time by t2p/runtime.ts; the generator decides the action and the assertion.
// Anything without a verified mapping becomes `throw t2pUnresolved(...)` in the test, so it fails visibly.
import { createHash } from "node:crypto";

const TRUE = (v) => v === true || /^(true|yes|1)$/i.test(String(v ?? "").trim());
const q = (s) => JSON.stringify(String(s));
export const bodyHash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);

/** A value that is only a host (https://host or https://host/), the form Tosca keeps per environment. */
export function isBareOrigin(v) { return /^https?:\/\/[^/\s{}]+\/?$/i.test(String(v ?? "")); }

export function ident(name, used, prefix = "x") {
  let s = String(name || prefix).normalize("NFKD").replace(/[^\w\s]/g, " ").trim().split(/\s+/).map((w, i) => (i ? w[0]?.toUpperCase() + w.slice(1) : w[0]?.toLowerCase() + w.slice(1))).join("") || prefix;
  if (/^\d/.test(s)) s = `${prefix}${s}`;
  let out = s, n = 2;
  while (used?.has(out)) out = `${s}${n++}`;
  used?.add(out);
  return out;
}
const pascal = (name, used) => { const s = ident(name, null, "M"); let b = s[0].toUpperCase() + s.slice(1), out = b, n = 2; while (used?.has(out)) out = `${b}${n++}`; used?.add(out); return out; };
export const kebab = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "x";
export const fileSlug = (s) => String(s || "x").normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "x";

const SPECIAL = { CLICK: "click", LCLICK: "click", DOUBLECLICK: "dblclick", RCLICK: "rclick", ENTER: "Enter", TAB: "Tab", ESC: "Escape", ESCAPE: "Escape", BACKSPACE: "Backspace", DELETE: "Delete" };
const SUPPORTED_RUNTIME = /^(B|CP|PL|DATE|RND|MATH|STRINGSEARCH)$/;

// Top-level Tosca tokens with nested brackets and braces (same rules as t2p/runtime.ts scanToken).
export function scanTokens(text) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== "{") continue;
    const m = /^\{([A-Za-z]+)/.exec(text.slice(i));
    if (!m) continue;
    let j = i + m[0].length, ok = true;
    const args = [];
    while (text[j] === "[") {
      let depth = 0, k = j, arg = "";
      for (; k < text.length; k++) {
        const c = text[k];
        if (c === "\\" && k + 1 < text.length) { arg += c + text[k + 1]; k++; continue; }
        if (c === "[" || c === "{") { depth++; if (depth === 1 && c === "[") continue; }
        if (c === "]" || c === "}") { depth--; if (depth === 0 && c === "]") break; }
        arg += c;
      }
      if (k >= text.length) { ok = false; break; }
      args.push(arg); j = k + 1;
    }
    if (!ok || text[j] !== "}") continue;
    out.push({ name: m[1].toUpperCase(), full: text.slice(i, j + 1), index: i, args });
    i = j;
  }
  return out;
}

// Inspect a Tosca value: operator prefix, regex, special key tokens, unsupported expressions.
export function analyseValue(raw) {
  let text = String(raw ?? "");
  if (text === "<t2p:secret>") return { operator: null, text, plain: text, special: [], unsupported: [], hasRuntime: false, secret: true };
  let operator = null;
  const op = /^(==|!=|>=|<=|>|<)(?![=])/.exec(text);
  if (op) { operator = op[1]; text = text.slice(op[1].length); }
  const regex = /^\{REGEX\[(?:"((?:[^"\\]|\\.)*)"|((?:[^\]\\]|\\.)*))\]\}$/.exec(text);
  if (regex) return { operator, regex: (regex[1] ?? regex[2]).replace(/\\"/g, '"') };
  // Tosca keywords are case-insensitive ({Click} == {CLICK}); field PLR workspace uses mixed case.
  const tokens = scanTokens(text);
  for (const t of [...tokens]) for (const a of t.args) for (const inner of scanTokens(a)) tokens.push(inner);
  const special = tokens.filter((t) => SPECIAL[t.name] !== undefined);
  const unsupported = tokens.filter((t) => SPECIAL[t.name] === undefined && !SUPPORTED_RUNTIME.test(t.name));
  let plain = text;
  for (const s of special) plain = plain.replace(s.full, "");
  return { operator, text, plain, special: special.map((s) => s.name), unsupported: unsupported.map((u) => u.name), hasRuntime: tokens.some((t) => SUPPORTED_RUNTIME.test(t.name)) };
}

// Locator for a module attribute, chained through parent attributes; module-level container if it has identification.
export function locatorFor(mod, attrId, review) {
  const chain = [];
  for (let a = mod.attrs[attrId]; a; a = a.parentId ? mod.attrs[a.parentId] : null) chain.unshift(a);
  let code = "page";
  const containerSel = selectorOf(mod.props, review, mod.name, true);
  if (containerSel) code += containerSel;
  for (const a of chain) {
    const s = selectorOf(a.props, review, a.name, false, a);
    if (!s) return null;
    code += s;
  }
  return code;
}

function roleFor(tag, a) {
  const t = String(tag || "").toUpperCase();
  const it = String(a?.interfaceType || "").toLowerCase();
  if (t === "BUTTON" || it === "button") return "button";
  if (t === "A" || it === "link") return "link";
  return null;
}

// Tosca resolves dynamic expressions inside identification at run time (e.g. aria-label='{CP[x]}'); so does t2p.
const sv = (v) => (/\{[A-Za-z]+\[/.test(String(v)) ? `t2p.v(${q(v)})` : q(v));
// A tag prefix is dropped only where the test id is unique per element (Pega form controls and read-only values).
// Elsewhere Tosca's tag is part of the identification: ':assignment:assignee' is on a container and on the button inside it.
export const testIdOf = (p) => p?.TestId ?? p?.["data-testid"] ?? (/^\s*(?:input|textarea|select|dd)?\[data-testid=["']?([^"'\]]+)["']?\]\s*$/i.exec(p?.CssSelector || "")?.[1]);
const PEGA_FIELD = /^(.+):(input|currency-input|number-input|combo-box|text-area|email-input|phone-input|url-input):control$/;
const PEGA_VALUE = /^(.+):field-value-item:value$/;
// Pega Constellation label-derived test id -> Fields call (layered output on the Pega layer).
export function pegaField(testId) {
  const f = PEGA_FIELD.exec(testId);
  if (f) return `fields.control(${q(f[1])}, ${q(f[2])})`;
  const v = PEGA_VALUE.exec(testId);
  if (v) return `fields.value(${q(v[1])})`;
  return null;
}
function selectorOf(p, review, name, isModule, a) {
  if (!p) return null;
  const testId = testIdOf(p);
  let s = null;
  if (testId) s = `.getByTestId(${sv(testId)})`;
  else if (p.Id) s = `.locator(${q(`#${cssEscape(p.Id)}`)})`;
  else if (p.CssSelector) s = `.locator(${sv(p.CssSelector)})`;
  else if (p.XPath) s = `.locator(${sv(`xpath=${p.XPath}`)})`;
  else if (p.AriaLabel ?? p["aria-label"] ?? p.Label) s = `.getByLabel(${sv(p.AriaLabel ?? p["aria-label"] ?? p.Label)}, { exact: true })`;
  else if (p.Placeholder) s = `.getByPlaceholder(${sv(p.Placeholder)}, { exact: true })`;
  else if (!isModule && roleFor(p.Tag, a) && p.InnerText) s = `.getByRole(${q(roleFor(p.Tag, a))}, { name: ${sv(p.InnerText)}, exact: true })`;
  else if (!isModule && p.Name && p.Tag) s = `.locator(${q(`${String(p.Tag).toLowerCase()}[name="${p.Name}"]`)})`;
  else if (!isModule && p.InnerText) s = `.getByText(${sv(p.InnerText)}, { exact: true })`;
  else if (!isModule && p.Tag && p.ClassName) s = `.locator(${q(`${String(p.Tag).toLowerCase()}.${String(p.ClassName).trim().split(/\s+/).join(".")}`)})`;
  if (isModule) return s; // pages (Title/Url only) do not scope
  if (!s) return null;
  if (p.Index != null && p.Index !== "") { s += `.nth(${Number(p.Index) - 1})`; review.push(`${name}: identified by Index (Tosca index assumed 1-based); check against the live page`); }
  if (p.ConstraintIndex) review.push(`${name}: ConstraintIndex in identification; check against the live page`);
  return s;
}
const cssEscape = (s) => String(s).replace(/([^\w-])/g, "\\$1");

const isInput = (a) => /^(INPUT|TEXTAREA)$/i.test(a?.props?.Tag || "") || /textbox|edit|input/i.test(a?.interfaceType || "");
const isSelect = (a) => /^SELECT$/i.test(a?.props?.Tag || "") || /combo|list/i.test(a?.interfaceType || "");
// A field named as a password is always entered as a secret (harmless for a deliberately wrong literal).
const USER_FIELD = /user|benutzer|gebruiker|login ?name|e-?mail|account|operator/i;
const PASSWORD_FIELD = /pass(word|wort)?\b|\bpwd\b|wachtwoord|kennwort|mot de passe|contrase(ñ|n)a/i;
const isCheck = (a) => /checkbox|radio/i.test(String(a?.props?.Type || a?.interfaceType || ""));
const isClickable = (a) => roleFor(a?.props?.Tag, a) != null || /button|link/i.test(a?.interfaceType || "");

const isStandardOpenUrl = (mod) => /open\s*url|start\s*browser|navigate/i.test(mod?.name || "");
const isStandardClose = (mod) => /close\s*browser|close\s*window/i.test(mod?.name || "");
const isCloseProgram = (mod) => /close\s*program|kill\s*process/i.test(mod?.name || "");
const isStandardWait = (mod) => /^(t?box\s*)?wait/i.test(mod?.name || "");
const isApi = (mod) => /^ApiModule$/i.test(mod?.type || "") || /^API$/i.test(String(mod?.engine || ""));
const isEvaluation = (mod) => /evaluation\s*tool/i.test(mod?.name || "");
const isSetBuffer = (mod) => /set\s*buffer/i.test(mod?.name || "") || /^SetBuffer$/i.test(String(mod?.specialExecutionTask || ""));

export class Generator {
  constructor(model, opts = {}) {
    this.model = model;
    this.opts = { waitOnTimeout: 20000, ...opts };
    this.pageClassNames = new Map();
    this.usedClasses = new Set();
    this.blockFns = new Map();
    this.usedFns = new Set();
    this.blockChecks = new Map();
    // Tosca values that hold the application host at the start of a page address (environment file origin on Pega).
    this.originTcps = new Set();
    this.layered = !!opts.layered;
    this.pega = this.layered && /^pega/.test(String(opts.platform ?? ""));
    this.roles = opts.blockRoles ?? {};
    // Configuration parameters that hold passwords: a value that uses them is entered with t2p.fillSecret, never fill.
    this.secretCps = new Set();
    for (const c of model.configs ?? []) for (const [k, v] of Object.entries(c.params ?? {})) if (/^(password|secret)$/i.test(String(v.type ?? "")) || v.value === "<t2p:secret>") this.secretCps.add(k.toLowerCase());
    for (const t of model.tests ?? []) for (const [k, v] of Object.entries(t.ownTcps ?? {})) if (/^(password|secret)$/i.test(String(v.type ?? "")) || v.value === "<t2p:secret>") this.secretCps.add(k.toLowerCase());
    // Business parameters of reused blocks that carry a secret at some call site ({PL[Password]} <- {CP[Password]}),
    // to a fixpoint for blocks that pass them on (M6 CI proof: a block's password fill reached the report).
    this.secretPls = new Set();
    const isSecretValue = (v) => [...String(v ?? "").matchAll(/\{CP\[([^\]]+)\]/gi)].some((m) => this.secretCps.has(m[1].toLowerCase())) || [...String(v ?? "").matchAll(/\{PL\[([^\]]+)\]/gi)].some((m) => this.secretPls.has(m[1].toLowerCase()));
    const calls = [];
    const walk = (nodes) => { for (const n of nodes ?? []) { if (n.kind === "block") calls.push(n); walk(n.children); if (n.branches) for (const b of Object.values(n.branches)) walk(b.nodes); } };
    for (const t of model.tests ?? []) walk(t.steps);
    for (const b of Object.values(model.blocks ?? {})) walk(b.steps);
    for (let changed = true; changed; ) { changed = false; for (const c of calls) for (const [k, v] of Object.entries(c.params ?? {})) if (!this.secretPls.has(k.toLowerCase()) && isSecretValue(v)) { this.secretPls.add(k.toLowerCase()); changed = true; } }
    this.isSecretValue = isSecretValue;
    this.paths = this.layered ? { screens: "../screens", support: "../support" } : { screens: "../pages", support: "../t2p" };
  }

  pageClass(modId) {
    // Layered output names a screen after the last part of the Tosca module name ("PLR - UI - CaptureLoanDetails" -> CaptureLoanDetails).
    const base = this.layered ? String(this.model.modules[modId]?.name || "Screen").split(/\s+-\s+/).pop() : `${this.model.modules[modId]?.name || "Module"}Page`;
    if (!this.pageClassNames.has(modId)) this.pageClassNames.set(modId, pascal(base, this.usedClasses));
    return this.pageClassNames.get(modId);
  }

  blockFn(blockId) {
    // Layered output names a flow after the last part of the Tosca block name ("PEGA - Block - StartPersonaSession" -> startPersonaSession).
    const name = this.layered ? String(this.model.blocks[blockId]?.name || "block").split(/\s+-\s+/).pop() : this.model.blocks[blockId]?.name || "block";
    if (!this.blockFns.has(blockId)) this.blockFns.set(blockId, ident(name, this.usedFns, "block"));
    return this.blockFns.get(blockId);
  }

  // Code for one value. Returns { lines, checks, toscaChecks, unresolved[], review[] }.
  valueCode(mod, v, ctx) {
    const res = { lines: [], checks: 0, toscaChecks: 0, unresolved: [], review: [], changes: [] };
    if (v.disabled) { res.lines.push(`// disabled in Tosca: ${v.name}`); return res; }
    const mode = String(v.actionMode || "Input").replace(/^<|>$/g, "");
    const raw = String(v.value ?? "");
    const isCheckMode = /^(Verify|WaitOn)$/i.test(mode);
    if (raw === "" && !/^Buffer$/i.test(mode)) {
      if (v.children?.length) for (const c of v.children) this.merge(res, this.valueCode(mod, c, ctx));
      return res;
    }
    if (isCheckMode && !ctx.inCondition) res.toscaChecks = 1;
    if (v.condition) { res.unresolved.push(`${v.name}: value condition "${v.condition}"`); res.lines.push(`throw t2pUnresolved(${q(`${v.name}: value condition not converted`)});`); return res; }
    const an = analyseValue(raw);
    if (an.unsupported?.length) {
      res.unresolved.push(`${v.name}: expression ${an.unsupported.map((u) => `{${u}}`).join(", ")} has no verified run-time equivalent`);
      res.lines.push(`throw t2pUnresolved(${q(`${v.name}: {${an.unsupported.join("}, {")}}`)});`);
      return res;
    }
    const attr = mod?.attrs?.[v.attrId];
    const loc = attr ? locatorFor(mod, v.attrId, res.review) : null;
    // A literal Tosca password typed next to a user name: the password of the persona account with that user name
    // serves when T2P_SECRET_STEP_<NAME> is not set (Tosca signs in with that account's password).
    const userValue = an.secret ? (ctx.stepValues ?? []).find((x) => x !== v && !x.disabled && /^(Input|Insert)$/i.test(String(x.actionMode || "Input").replace(/^<|>$/g, "")) && String(x.value ?? "") && !analyseValue(String(x.value)).secret && USER_FIELD.test(String(mod?.attrs?.[x.attrId]?.name ?? x.name ?? "")) && !PASSWORD_FIELD.test(String(mod?.attrs?.[x.attrId]?.name ?? x.name ?? ""))) : null;
    const isUserField = (x) => USER_FIELD.test(String(mod?.attrs?.[x.attrId]?.name ?? x.name ?? "")) && !PASSWORD_FIELD.test(String(mod?.attrs?.[x.attrId]?.name ?? x.name ?? ""));
    const live = (ctx.stepValues ?? []).filter((x) => !x.disabled && /^(Input|Insert)$/i.test(String(x.actionMode || "Input").replace(/^<|>$/g, "")) && String(x.value ?? ""));
    // Only a plain sign-in step (one user field, one password); a change-password form or a step with several hidden
    // values keeps its own step variable.
    const signInStep = userValue && live.filter(isUserField).length === 1 && live.filter((x) => analyseValue(String(x.value)).secret).length === 1;
    // H7: the hidden value is not in the snapshot, so this is an assumption, said as one (review note and changes.md).
    // A test whose name says it types a wrong password (@t2p-negative) never gets it: it keeps its own variable.
    if (signInStep) {
      const varName = `T2P_SECRET_STEP_${v.name.replace(/[^A-Za-z0-9]/g, "_").toUpperCase()}`;
      res.review.push(`${v.name}: Tosca types a hidden password here; the migration types the password of the persona account with the same user name instead (an assumption: the hidden value is not in the snapshot). If Tosca's result shows the sign-in was rejected, the hidden password is a different one: set ${varName}`);
      res.changes.push(`${v.name}: the hidden Tosca password is replaced by the password of the persona account with the same user name (an assumption; ${varName} overrides it; a test whose name says it types a wrong password keeps its own value)`);
    }
    const userExpr = signInStep ? (analyseValue(String(userValue.value)).hasRuntime || /\{PL\[/.test(String(userValue.value)) ? `t2p.v(${q(String(userValue.value))}${ctx.params ? ", params" : ""})` : q(String(userValue.value))) : null;
    const val = (t) => (an.secret ? `t2p.secret(${q(v.name)}${userExpr ? `, { user: ${userExpr} }` : ""})` : an.hasRuntime || /\{PL\[/.test(t) ? `t2p.v(${q(t)}${ctx.params ? ", params" : ""})` : q(t));
    const pv = (t) => (ctx.rowValue ? ctx.rowValue(v, t, val) : val(t));
    if (!loc) {
      res.unresolved.push(`${v.name}: no usable identification for "${attr?.name ?? v.name}" in module "${mod?.name ?? "?"}"`);
      res.lines.push(`throw t2pUnresolved(${q(`${v.name}: element identification missing`)});`);
      return res;
    }
    const L = ctx.pageVar(mod.id) + "." + ident(attr.name, null);
    if (/^Input$|^Insert$/i.test(mode)) {
      if (an.special.length && !an.plain.trim()) {
        for (const s of an.special) {
          const k = SPECIAL[s];
          if (k === "click") res.lines.push(`await ${L}.click();`);
          else if (k === "dblclick") res.lines.push(`await ${L}.dblclick();`);
          else if (k === "rclick") res.lines.push(`await ${L}.click({ button: 'right' });`);
          else res.lines.push(`await ${L}.press(${q(k)});`);
        }
      } else if (isClickable(attr) && /^x$/i.test(an.text)) {
        res.lines.push(`await ${L}.click();`);
      } else if (isCheck(attr)) {
        res.lines.push(`await ${L}.setChecked(/^true$/i.test(${pv(an.plain)}));`);
      } else if (isSelect(attr)) {
        res.lines.push(`await ${L}.selectOption({ label: ${pv(an.plain)} });`);
      } else if (an.secret || this.isSecretValue(an.plain) || PASSWORD_FIELD.test(String(attr.name ?? "")) || /password/i.test(String(attr.props?.Type ?? attr.props?.type ?? ""))) {
        res.lines.push(`await t2p.fillSecret(${L}, ${pv(an.plain)});`);
      } else {
        res.lines.push(`await ${L}.fill(${pv(an.plain)});`);
        for (const s of an.special) { const k = SPECIAL[s]; if (k && !/click/.test(k)) res.lines.push(`await ${L}.press(${q(k)});`); else res.lines.push(`await ${L}.click();`); }
      }
    } else if (/^Verify$|^WaitOn$/i.test(mode)) {
      const waitOn = /^WaitOn$/i.test(mode);
      const opt = () => (ctx.inCondition ? (waitOn ? "{ timeout: t2p.defaults.waitOnTimeout }" : "{ timeout: t2p.defaults.conditionTimeout ?? 1000 }") : waitOn ? "{ timeout: t2p.defaults.waitOnTimeout }" : "");
      const prop = String(v.property || "").replace(/^\./, "");
      const attrProp = /^attributes?_(.+)$/i.exec(prop);
      if (attrProp) {
        const neg = an.operator === "!=";
        res.lines.push(`await expect(${L}).${neg ? "not." : ""}toHaveAttribute(${q(attrProp[1])}, exactPattern(${pv(an.plain)})${opt() ? `, ${opt()}` : ""});`);
        res.checks = ctx.inCondition ? 0 : 1;
        for (const c of v.children || []) this.merge(res, this.valueCode(mod, c, ctx));
        return res;
      }
      if (prop && !/^(InnerText|Value|Text)$/i.test(prop)) {
        const want = TRUE(an.text);
        const neg = (an.operator === "!=") === want;
        const calls = {
          visible: [`toBeVisible(${opt()})`, `toBeHidden(${opt()})`],
          enabled: [`toBeEnabled(${opt()})`, `toBeDisabled(${opt()})`],
          exists: [`toHaveCount(1${opt() ? `, ${opt()}` : ""})`, `toHaveCount(0${opt() ? `, ${opt()}` : ""})`],
          checked: [`toBeChecked(${opt()})`, `not.toBeChecked(${opt()})`],
        }[prop.toLowerCase()];
        if (!calls) { res.unresolved.push(`${v.name}: property ${prop} verification`); res.lines.push(`throw t2pUnresolved(${q(`${v.name}: property ${prop}`)});`); return res; }
        res.lines.push(`await expect(${L}).${neg ? calls[1] : calls[0]};`);
      } else if (an.regex != null) {
        const neg = an.operator === "!=";
        res.lines.push(`await expect(${L}).${neg ? "not." : ""}${isInput(attr) ? "toHaveValue" : "toHaveText"}(new RegExp(${q(an.regex)}, "u")${opt() ? `, ${opt()}` : ""});`);
        res.review.push(`${v.name}: .NET regex used as JavaScript regex; check syntax differences`);
      } else if (an.operator && an.operator !== "==" && an.operator !== "!=") {
        const cmp = { ">": "toBeGreaterThan", "<": "toBeLessThan", ">=": "toBeGreaterThanOrEqual", "<=": "toBeLessThanOrEqual" }[an.operator];
        const read = isInput(attr) ? `${L}.inputValue()` : `${L}.innerText()`;
        res.lines.push(`await expect.poll(async () => Number((await ${read}).trim())${waitOn ? ", { timeout: t2p.defaults.waitOnTimeout }" : ""}).${cmp}(Number(${pv(an.plain)}));`);
      } else {
        const neg = an.operator === "!=";
        res.lines.push(`await expect(${L}).${neg ? "not." : ""}${isInput(attr) || /^Value$/i.test(prop) ? "toHaveValue" : "toHaveText"}(exactPattern(${pv(an.plain)})${opt() ? `, ${opt()}` : ""});`);
      }
      res.checks = ctx.inCondition ? 0 : 1;
    } else if (/^Buffer$/i.test(mode)) {
      const name = an.plain || v.name;
      res.lines.push(`t2p.setBuffer(${q(name)}, ${isInput(attr) ? `await ${L}.inputValue()` : `(await ${L}.innerText()).trim()`});`);
    } else if (/^(DoNothing|Exclude)$/i.test(mode)) {
      res.lines.push(`// ${mode}: ${v.name}`);
    } else {
      res.unresolved.push(`${v.name}: ActionMode ${mode}`);
      res.lines.push(`throw t2pUnresolved(${q(`${v.name}: ActionMode ${mode} (tables and constraints need review)`)});`);
    }
    for (const c of v.children || []) this.merge(res, this.valueCode(mod, c, ctx));
    return res;
  }

  merge(a, b) { a.lines.push(...b.lines); a.checks += b.checks; a.toscaChecks += b.toscaChecks; a.unresolved.push(...b.unresolved); a.review.push(...b.review); if (b.changes?.length) (a.changes ||= []).push(...b.changes); return a; }

  stepsCode(nodes, ctx) {
    const res = { lines: [], checks: 0, toscaChecks: 0, unresolved: [], review: [], modules: new Set(), blocks: new Set(), moved: {}, changes: [] };
    for (const n of nodes) {
      if (n.disabled) { res.lines.push(`// disabled in Tosca: ${n.name}`); continue; }
      if (n.kind === "note") { res.lines.push(`// ${n.reason}: ${n.name}`); res.review.push(`${n.name}: ${n.reason}`); continue; }
      if (n.condition || (n.kind === "step" && n.repetition)) {
        res.unresolved.push(`${n.name}: ${n.condition ? `condition "${n.condition}"` : `repetition "${n.repetition}"`}`);
        res.lines.push(`throw t2pUnresolved(${q(`${n.name}: ${n.condition ? "condition" : "repetition"} not converted`)});`);
        continue;
      }
      if (n.kind === "unresolved") {
        res.unresolved.push(`${n.name}: ${n.reason}`);
        res.lines.push(`throw t2pUnresolved(${q(`${n.name}: ${n.reason}`)});`);
        continue;
      }
      if (n.kind === "flow") {
        const br = n.branches;
        const cond = br.Condition && !br.Condition.disabled ? this.stepsCode(br.Condition.nodes, { ...ctx, inCondition: true }) : null;
        const sub = (k) => (br[k] && !br[k].disabled ? this.stepsCode(br[k].nodes, { ...ctx, inLoop: ctx.inLoop || n.flow !== "if" }) : null);
        const condFn = cond ? `async () => {\n${cond.lines.map((l) => "    " + l).join("\n")}\n  }` : null;
        if (!cond) { res.unresolved.push(`${n.name}: control flow without a Condition`); res.lines.push(`throw t2pUnresolved(${q(`${n.name}: no Condition`)});`); continue; }
        this.mergeSteps(res, { ...cond, checks: 0, toscaChecks: 0 });
        if (n.flow === "if") {
          const then = sub("Then"), els = sub("Else");
          res.lines.push(`// Tosca If: the condition's checks choose the branch and never fail the test.`, `if (await t2p.condition(${condFn})) {`, ...(then?.lines ?? []).map((l) => "  " + l), ...(els ? ["} else {", ...els.lines.map((l) => "  " + l)] : []), "}");
          for (const x of [then, els]) if (x) this.mergeSteps(res, x);
        } else if (n.flow === "while") {
          const loop = sub("Loop");
          res.lines.push(`// Tosca While: repeat while the condition holds, at most ${n.maxRepetitions} times (MaximumRepetitions).`, `for (let t2pRepetition = 0; t2pRepetition < ${n.maxRepetitions}; t2pRepetition++) {`, `  if (!(await t2p.condition(${condFn.replace(/\n/g, "\n  ")}))) break;`, ...(loop?.lines ?? []).map((l) => "  " + l), "}");
          if (loop) this.mergeSteps(res, loop);
          res.review.push(`${n.name}: Tosca While converted; condition checks use t2p.defaults.conditionTimeout`);
        } else {
          const loop = sub("Loop");
          res.lines.push(`// Tosca Do: run the loop, then repeat while the condition holds, at most ${n.maxRepetitions} times.`, `for (let t2pRepetition = 0; t2pRepetition < ${n.maxRepetitions}; t2pRepetition++) {`, ...(loop?.lines ?? []).map((l) => "  " + l), `  if (!(await t2p.condition(${condFn.replace(/\n/g, "\n  ")}))) break;`, "}");
          if (loop) this.mergeSteps(res, loop);
          res.review.push(`${n.name}: Tosca Do converted; condition checks use t2p.defaults.conditionTimeout`);
        }
        continue;
      }
      if (n.kind === "folder") {
        const inner = this.stepsCode(n.children, { ...ctx, depth: (ctx.depth ?? 0) + 1 });
        if (n.reused) inner.review.push(`${n.name}: reused block expanded in place (the MCP server returns no link to the block)`);
        if (this.layered && (ctx.depth ?? 0) > 0) res.lines.push(`// ${n.name}`, ...inner.lines);
        // A folder with nothing to run (only comments) is a comment, not an empty step (L5 of the rehearsal).
        else if (this.layered && !inner.lines.some((l) => l.trim() && !l.trim().startsWith("//"))) res.lines.push("", `// ${n.name}${inner.lines.length ? ":" : " (empty in Tosca)"}`, ...inner.lines);
        else if (this.layered) res.lines.push("", `await test.step(${q(n.name)}, async () => {`, ...inner.lines.map((l) => "  " + l), "});");
        else res.lines.push(`await test.step(${q(n.name)}, async () => {`, ...inner.lines.map((l) => "  " + l), "});");
        this.mergeSteps(res, inner);
        continue;
      }
      if (n.kind === "block") {
        if (!n.blockId) { res.unresolved.push(`${n.name}: ${n.reason}`); res.lines.push(`throw t2pUnresolved(${q(`${n.name}: reused block missing`)});`); continue; }
        if (this.pega && !ctx.params && this.platformBlock(n, ctx, res)) continue;
        const fn = this.blockFn(n.blockId);
        res.blocks.add(n.blockId);
        if (n.matchedByName) res.review.push(`${n.name}: reused block matched by name to "${this.model.blocks[n.blockId]?.name}" (the MCP server returns no link)`);
        for (const x of this.model.blocks[n.blockId]?.plainPasswords ?? []) res.review.push(`in block "${this.model.blocks[n.blockId].name}" ${x}: a password is stored as plain text in Tosca; it was not copied into the code (set T2P_SECRET_STEP_${x.split("/").pop().replace(/[^A-Za-z0-9]/g, "_").toUpperCase()}); rotate it and make the Tosca value a Password type`);
        // Inside a block, an argument that reads the calling block's business parameters ({PL[...]}) is resolved at the call,
        // against the caller's parameters: the called block only knows its own.
        const args = Object.entries(n.params || {}).map(([k, v]) => `${q(k)}: ${ctx.rowValue ? ctx.rowValue({ id: `${n.id}:${k}` }, String(v), (t) => q(t)) : ctx.params && /\{PL\[/i.test(String(v)) ? `t2p.v(${q(String(v))}, params)` : q(String(v))}`);
        res.lines.push(`await ${fn}(page, t2p, { ${args.join(", ")} });`);
        const bc = this.blockChecks.get(n.blockId) ?? this.blockCode(n.blockId).counts;
        res.checks += bc.checks; res.toscaChecks += bc.toscaChecks;
        for (const u of bc.unresolved || []) res.unresolved.push(`in block "${this.model.blocks[n.blockId]?.name}": ${u}`);
        for (const r of bc.review || []) res.review.push(`in block "${this.model.blocks[n.blockId]?.name}": ${r}`);
        for (const c of bc.changes || []) res.changes.push(`in block "${this.model.blocks[n.blockId]?.name}": ${c}`);
        continue;
      }
      // step
      const mod = this.model.modules[n.moduleId];
      if (!mod) { res.unresolved.push(`${n.name}: module missing`); res.lines.push(`throw t2pUnresolved(${q(`${n.name}: module missing from extraction`)});`); continue; }
      const inner = { lines: [], checks: 0, toscaChecks: 0, unresolved: [], review: [], changes: [] };
      if (isStandardOpenUrl(mod)) {
        const url = n.values.find((x) => /url/i.test(x.name))?.value;
        const lead = /^\{CP\[([^\]\[{}]+)\]\}/i.exec(url ?? "")?.[1];
        if (this.pega && lead && this.model.configs?.some((c) => isBareOrigin(c.params?.[lead]?.value))) {
          this.originTcps.add(lead);
          inner.changes.push(`${n.name}: the host in ${lead} comes from the environment file (origin), not from the Tosca value, so the test runs on the environment TEST_ENV names`);
        }
        if (!url) { inner.unresolved.push(`${n.name}: OpenUrl without Url value`); inner.lines.push(`throw t2pUnresolved(${q(`${n.name}: Url missing`)});`); }
        else inner.lines.push(`await page.goto(${analyseValue(url).hasRuntime ? `t2p.v(${q(url)}${ctx.params ? ", params" : ""})` : q(url)});`);
      } else if (isCloseProgram(mod)) {
        // TBox Close Program (e.g. chrome) resets the browser session in Tosca; Playwright gets the same with a clean context state.
        inner.lines.push(`await t2p.resetBrowserSession(page); // Tosca: ${mod.name} ${n.values.map((x) => x.value).filter(Boolean).join(" ")}`);
        inner.review.push(`${n.name}: ${mod.name} mapped to a browser session reset (cookies, storage)`);
      } else if (isStandardClose(mod)) {
        inner.lines.push(`// ${mod.name}: Playwright closes the page after each test`);
      } else if (isApi(mod)) {
        const isReq = /^true$/i.test(String(mod.props?.IsRequest ?? "")) || mod.isRequest;
        const vv = n.values.filter((x) => !x.disabled);
        const valOf = (t) => (analyseValue(t).hasRuntime ? `t2p.v(${q(t)}${ctx.params ? ", params" : ""})` : q(t));
        if (isReq) {
          const res0 = vv.find((x) => /^resource$/i.test(x.name));
          const others = vv.filter((x) => x !== res0 && String(x.value ?? "") !== "");
          if (others.length) { inner.unresolved.push(`${n.name}: API request values ${others.map((x) => x.name).join(", ")} (headers/payload) not converted`); inner.lines.push(`throw t2pUnresolved(${q(`${n.name}: API request payload/headers`)});`); }
          else inner.lines.push(`await t2p.apiSend(page, ${q(mod.method || "GET")}, ${valOf(res0?.value || mod.resource || "")});`);
        } else {
          for (const x of vv) {
            const mode = String(x.actionMode || "Verify");
            const attrRec = mod.attrs[x.attrId];
            if (!/statuscode/i.test(String(attrRec?.pathType ?? attrRec?.props?.PathType ?? attrRec?.name ?? x.name))) { inner.unresolved.push(`${n.name}: API response field ${x.name}`); inner.lines.push(`throw t2pUnresolved(${q(`${n.name}: API response field ${x.name}`)});`); continue; }
            if (/^Buffer$/i.test(mode)) inner.lines.push(`t2p.setBuffer(${q(x.value || x.name)}, t2p.statusLine());`);
            else if (/^(Verify|WaitOn)$/i.test(mode)) {
              if (!ctx.inCondition) { inner.toscaChecks += 1; inner.checks += 1; }
              inner.lines.push(`expect(t2p.statusLine()).toMatch(exactPattern(${valOf(x.value)}));`);
            }
          }
        }
      } else if (isEvaluation(mod)) {
        for (const x of n.values.filter((y) => !y.disabled)) {
          const mode = String(x.actionMode || "Verify");
          const ex = analyseValue(x.value).hasRuntime ? `t2p.v(${q(x.value)}${ctx.params ? ", params" : ""})` : q(x.value);
          if (/^(Verify|WaitOn)$/i.test(mode)) { if (!ctx.inCondition) { inner.toscaChecks += 1; inner.checks += 1; } inner.lines.push(`expect(t2p.evaluate(${ex}), ${q(`${x.name}: ${x.value}`)}).toBe(true);`); }
          else { inner.unresolved.push(`${n.name}: Evaluation Tool ActionMode ${mode}`); inner.lines.push(`throw t2pUnresolved(${q(`${n.name}: Evaluation Tool ${mode}`)});`); }
        }
      } else if (isStandardWait(mod) && ctx.inLoop) {
        const d = n.values.find((x) => /duration/i.test(x.name))?.value ?? "";
        inner.lines.push(`await t2p.pause(Number(${analyseValue(d).hasRuntime ? `t2p.v(${q(d)})` : q(d)})); // Tosca TBox Wait inside a loop: paces the retries`);
      } else if (isSetBuffer(mod)) {
        // TBox Set Buffer: each value's name is the buffer name, its value the content (evaluated at run time).
        for (const v of n.values.filter((x) => !x.disabled)) if (ctx.buffers) ctx.buffers[v.name] = v.value;
        for (const v of n.values.filter((x) => !x.disabled)) inner.lines.push(`t2p.setBuffer(${q(v.name)}, ${analyseValue(v.value).hasRuntime ? `t2p.v(${q(v.value)}${ctx.params ? ", params" : ""})` : q(v.value)});`);
      } else if (isStandardWait(mod)) {
        inner.lines.push(`// ${mod.name}: fixed wait dropped; the following actions and assertions wait automatically`);
        inner.review.push(`${n.name}: Tosca fixed wait dropped`);
      } else {
        res.modules.add(mod.id);
        for (const v of n.values) this.merge(inner, this.valueCode(mod, v, { ...ctx, stepValues: n.values }));
      }
      if (this.layered) res.lines.push(`// ${n.name}`, ...inner.lines);
      else res.lines.push(`await test.step(${q(n.name)}, async () => {`, ...inner.lines.map((l) => "  " + l), "});");
      this.mergeSteps(res, inner);
    }
    return res;
  }

  // Pega platform blocks become calls of the Pega layer; their Tosca checks move to where the layer checks the same
  // thing (gate project, sign-in) and are recorded, so the recount still adds up. A block whose own checks have no
  // counterpart in the layer stays a flow (behaviour 1:1).
  platformBlock(n, ctx, res) {
    const role = this.roles[n.blockId];
    const block = this.model.blocks[n.blockId];
    const bc = this.blockChecks.get(n.blockId) ?? this.blockCode(n.blockId).counts;
    const move = (where, line, note) => {
      res.lines.push(line);
      res.moved[where] = (res.moved[where] ?? 0) + bc.toscaChecks;
      res.toscaChecks += bc.toscaChecks;
      res.changes.push(`${n.name}: ${note}${bc.toscaChecks ? `; its ${bc.toscaChecks} Tosca check(s) are now made by ${where}` : ""}`);
      return true;
    };
    if (role === "gate") return move("the gate setup project", `// Tosca block "${block?.name}" (environment gate): runs once per run in the gate setup project.`, "environment gate moved to the gate setup project");
    if (role === "auth" && !/log ?in|login|password|sign ?in/i.test(ctx.testName ?? "")) {
      const personaBuffer = Object.entries(ctx.buffers ?? {}).find(([k]) => /persona/i.test(k));
      const personaParam = Object.entries(n.params ?? {}).find(([k]) => /persona|user/i.test(k));
      const raw = personaBuffer?.[1] ?? personaParam?.[1];
      if (raw == null) return false;
      if (ctx.flags) ctx.flags.usesSignIn = true;
      const persona = analyseValue(raw).hasRuntime ? `t2p.v(${q(raw)})` : q(raw);
      return move("signIn (the Pega layer logs in and waits for the portal)", `await signIn(${persona}); // Tosca block "${block?.name}"`, "login replaced by the Pega layer sign-in");
    }
    if ((role === "reset" || role === "overlay") && bc.toscaChecks === 0) {
      res.lines.push(`// Tosca block "${block?.name}" (${role === "reset" ? "session reset: every test starts in a fresh browser context" : "overlay: handled by the Pega layer's locator handler"})`);
      res.changes.push(`${n.name}: ${role} block dropped (${role === "reset" ? "fresh context per test" : "addLocatorHandler in the Pega layer"})`);
      return true;
    }
    if (role === "pega-layer" && bc.toscaChecks === 0 && /assignment/i.test(block?.name ?? "")) {
      if (ctx.flags) ctx.flags.usesCaseView = true;
      res.lines.push(`await new PegaCaseView(page).expandAssignments(); // Tosca block "${block?.name}"`);
      res.changes.push(`${n.name}: replaced by CaseView.expandAssignments() of the Pega layer`);
      return true;
    }
    return false;
  }

  mergeSteps(a, b) { for (const [k, v] of Object.entries(b.moved ?? {})) a.moved[k] = (a.moved[k] ?? 0) + v; a.changes.push(...(b.changes ?? [])); a.checks += b.checks; a.toscaChecks += b.toscaChecks; a.unresolved.push(...b.unresolved); a.review.push(...b.review); for (const m of b.modules || []) a.modules.add(m); for (const x of b.blocks || []) a.blocks.add(x); }

  pageVarCtx(extra = {}) {
    return { pageVar: (modId) => ident(this.pageClass(modId), null, "p").replace(/^./, (c) => c.toLowerCase()), ...extra };
  }

  blockCode(blockId) {
    const b = this.model.blocks[blockId];
    const ctx = this.pageVarCtx({ params: true });
    const body = this.stepsCode(b.steps, ctx);
    const counts = { checks: body.checks, toscaChecks: body.toscaChecks, unresolved: body.unresolved, review: body.review, changes: body.changes };
    this.blockChecks.set(blockId, counts);
    return { body, counts };
  }

  pageFile(modId) {
    const mod = this.model.modules[modId];
    const cls = this.pageClass(modId);
    const used = new Set();
    const review = [];
    const lines = [`import type { Page } from '@playwright/test';`, `import type { T2P } from '../t2p/runtime';`, ``, `/** Tosca Module "${mod.name}" (${mod.nodePath ?? mod.id}). */`, `export function ${cls}(page: Page, t2p: T2P) {`, `  void t2p;`, `  return {`];
    for (const a of Object.values(mod.attrs)) {
      const loc = locatorFor(mod, a.id, review);
      const name = ident(a.name, used);
      lines.push(loc ? (/t2p\.v\(/.test(loc) ? `    /** ${a.name} (identification evaluated at run time, as in Tosca) */\n    get ${name}() { return ${loc}; },` : `    /** ${a.name} */\n    ${name}: ${loc},`) : `    /** ${a.name}: no usable identification in Tosca (t2p:review) */\n    get ${name}(): never { throw new Error(${q(`t2p: no identification for ${a.name}`)}); },`);
    }
    lines.push(`  };`, `}`);
    return { content: lines.join("\n") + "\n", review };
  }

  // Layered screen: a class whose locators are set in the constructor (safe with useDefineForClassFields in 1.65).
  screenFile(modId) {
    const mod = this.model.modules[modId];
    const cls = this.pageClass(modId);
    const used = new Set();
    const review = [];
    const fields = [], assigns = [], getters = [];
    let usesFields = false;
    for (const a of Object.values(mod.attrs)) {
      const name = ident(a.name, used);
      const tid = testIdOf(a.props);
      const pf = this.pega && tid && !a.parentId && !selectorOf(mod.props, [], mod.name, true) ? pegaField(tid) : null;
      const loc = pf ?? locatorFor(mod, a.id, review);
      if (pf) usesFields = true;
      if (!loc) { getters.push(`  /** ${a.name}: no usable identification in Tosca (t2p:review) */\n  get ${name}(): never {\n    throw new Error(${q(`t2p: no identification for ${a.name}`)});\n  }`); continue; }
      const expr = loc.replace(/^page\b/, "this.page").replace(/t2p\.v\(/g, "this.t2p.v(");
      if (/this\.t2p\.v\(/.test(expr)) { getters.push(`  /** ${a.name} (identification evaluated at run time, as in Tosca) */\n  get ${name}(): Locator {\n    return ${expr};\n  }`); continue; }
      fields.push(`  /** ${a.name} */\n  readonly ${name}: Locator;`);
      assigns.push(`    this.${name} = ${expr};`);
    }
    const lines = [`import type { Locator, Page } from '@playwright/test';`, ...(usesFields ? [`import { Fields } from '../pega/fields';`] : []), `import type { T2P } from '${this.paths.support}/tosca';`, ``,
      `/** Screen of Tosca Module "${mod.name}" (${mod.nodePath ?? mod.id}). */`, `export class ${cls} {`, ...fields, ``,
      `  constructor(readonly page: Page, private readonly t2p: T2P) {`, ...(usesFields ? [`    const fields = new Fields(page);`] : []), ...assigns, `    void this.t2p;`, `  }`, ...(getters.length ? ["", ...getters] : []), `}`];
    return { content: lines.join("\n") + "\n", review };
  }

  blockFile(blockId) {
    const b = this.model.blocks[blockId];
    const fn = this.blockFn(blockId);
    const { body } = this.blockCode(blockId);
    const imports = [...body.modules].map((m) => `import { ${this.pageClass(m)} } from '${this.paths.screens}/${this.layered ? kebab(this.pageClass(m)) : fileSlug(this.pageClass(m))}';`);
    const pageVars = [...body.modules].map((m) => `  const ${this.pageVarCtx().pageVar(m)} = ${this.layered ? "new " : ""}${this.pageClass(m)}(page, t2p);`);
    const blockImports = [...body.blocks].filter((x) => x !== blockId).map((x) => `import { ${this.blockFn(x)} } from './${this.layered ? kebab(this.blockFn(x)) : fileSlug(this.blockFn(x))}';`);
    const code = [...pageVars, ...body.lines].join("\n");
    const heads = pruneImports([`import { test, expect, type Page } from '@playwright/test';`, `import { T2P, exactPattern } from '${this.paths.support}/${this.layered ? "tosca" : "runtime"}';`, `import { t2pUnresolved } from '${this.paths.support}/unresolved';`, ...imports, ...blockImports], `${code}\nPage T2P`);
    const content = [...heads, ``,
      `/** Tosca Reusable TestStepBlock "${b.name}" (${b.nodePath ?? b.id}). Business parameters: ${b.params.map((p) => p.name).join(", ") || "none"}. */`,
      `export async function ${fn}(page: Page, t2p: T2P, params: Record<string, string>): Promise<void> {`, ...(/\bparams\b/.test(code) ? [] : [`  void params;`]), ...pageVars, ...body.lines.map((l) => "  " + l), `}`].join("\n") + "\n";
    return { content, body };
  }
}

// Only the imported names the code uses (L5 of the rehearsal: no "void expect; ..." lines in the generated specs).
export function pruneImports(imports, code) {
  // Names in comments and string literals do not count as a use.
  code = String(code).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "").replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
  return imports.map((im) => {
    const m = /^import (type )?\{([^}]*)\} from (.+)$/.exec(im);
    if (!m) return im;
    const names = m[2].split(",").map((x) => x.trim()).filter(Boolean).filter((n) => new RegExp(`\\b${(n.split(/\s+as\s+/).pop() ?? n).replace(/^type\s+/, "")}\\b`).test(code));
    return names.length ? `import ${m[1] ?? ""}{ ${names.join(", ")} } from ${m[3]}` : null;
  }).filter(Boolean);
}
