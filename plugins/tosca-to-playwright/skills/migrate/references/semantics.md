# Converter rules (Tosca → Playwright)

Sources:
- **official:** Tosca 2026.1 documentation;
- **field:** observed in the reference lab (Tosca Commander 2026.1.2, Pega Infinity 26.1);
- **design:** our choice.

## Mapped automatically
| Tosca | Playwright | Notes |
|---|---|---|
| Input text | `locator.fill(t2p.v(value))` | Expressions are evaluated at run time by `src/support/tosca.ts` (flat 0.2.1 layout: `t2p/runtime.ts`) |
| Input `{CLICK}`, `X` on a button or link, `{DOUBLECLICK}`, `{RCLICK}` | `click`, `dblclick`, `click({button:'right'})` | |
| Input `{ENTER}`, `{TAB}`, `{ESC}` … after text | `fill`, then `press` | |
| Input on a ComboBox or `SELECT` | `selectOption({ label })` | |
| Input on a checkbox or radio | `setChecked(true\|false)` | |
| Verify text | `expect(l).toHaveText(exactPattern(v))`, or `toHaveValue` for inputs | Whole string, case-sensitive (official). `*` is a wildcard |
| Verify `!=` | `expect(l).not.toHaveText(...)` | |
| Verify `>`, `<`, `>=`, `<=` | `expect.poll(Number(text))` with a comparison | |
| Verify `{REGEX["…"]}` | `toHaveText(new RegExp(..., 'u'))` (Unicode classes such as `\p{Pd}` work) | "Contains" semantics (official). .NET-only syntax goes on the review list |
| Verify property `Visible`, `Enabled`, `Exists`, `Checked` | `toBeVisible`/`toBeHidden`, `toBeEnabled`/`toBeDisabled`, `toHaveCount(1/0)`, `toBeChecked` | |
| WaitOn | The same assertion with `t2p.defaults.waitOnTimeout` (20 s default, official settings page; adjust per project) | |
| Buffer | `t2p.setBuffer(name, text)`; `{B[name]}` reads it | Per test. A buffer read before it is set fails |
| `{CP[x]}` | The TCP value of the project's configuration (`src/support/configurations.ts`; flat: `t2p/configurations.ts`) | Password or Secret TCPs come from `T2P_SECRET_<NAME>` |
| `{PL[x]}` in a Reusable block | A business parameter of the generated block function | |
| `{DATE[base][offset][format]}` | `toscaDate`, evaluated at run time | `w` (workday) offsets are refused: they depend on Tosca Special Dates |
| `{RND[n]}`, `{MATH[...]}` | Run-time helpers | MATH supports + − * / ( ) and Round; dot decimal separator |
| Reusable TestStepBlock | `src/flows/<name>.ts` function `(page, t2p, params)` (flat: `blocks/<name>.ts`) | |
| TestStepFolder | `test.step(name, ...)` | |
| Disabled step or value | A comment; not executed | |
| ExecutionList configuration | One Playwright project per list, selected by `@cfg-<list>` tags | A TestCase in two lists runs in both |
| ExecutionEntry TCPs | `t2p.useOverrides(...)` for that configuration | |
| TemplateInstance rows | `rows` table + `for (const row of rows) test(...)` | |
| OpenUrl / Start Browser | `page.goto(url)` | |
| Close Browser | Dropped (Playwright closes the page) | |
| TBox Wait | Dropped, put on the review list | Auto-waiting replaces fixed waits |
| Manual or disabled TestCase, template definition (IsTemplate) | Not migrated; listed in the report | |
| If / While / Do (TestCaseControlFlowItem with Condition, Then, Else, Loop) | `if (await t2p.condition(...))`, or a bounded `for` with MaximumRepetitions (default 30) | Condition checks choose the branch and never fail the test (official); they are not counted as Tosca checks |
| API modules (ApiModule): request Resource, response StatusCode | `t2p.apiSend(page, method, resource)`, then `t2p.statusLine()` verify or buffer | The API host comes from `T2P_API_BASE_URL`: the module's connection is exported only as a binary field (field) |
| TBox Evaluation Tool `'a' == 'b'`, `!=`, numeric comparisons | `expect(t2p.evaluate(...)).toBe(true)` | |
| TBox Set Buffer | `t2p.setBuffer(name, value)` | |
| TBox Close Program (browser) | `t2p.resetBrowserSession(page)`: cookies and storage cleared | Placed on the review list |
| TBox Wait inside a loop | `t2p.pause(ms)`: paces the retries | Outside loops it is dropped and placed on the review list |
| `{STRINGSEARCH[input][pattern][FINDFIRST, IGNORECASE]}` | Run-time helper: the matches joined by `;` (official string operations) | |
| Dynamic expressions inside Module identification (e.g. `aria-label='{CP[x]}'`) | The locator is evaluated at run time (getter) | |
| Verify on `attributes_<name>` | `toHaveAttribute(name, value)` | |
| Password step value (encrypted literal) | `t2p.secret(name)` from `T2P_SECRET_STEP_<NAME>` | A value that is only a reference is kept and resolved at run time |
| Reused block whose reference has no link (field 26.1.2) | Expanded in place, or matched to a Reusable TestStepBlock by exact name or a unique suffix | Placed on the review list |

## Unresolved: generated as `throw t2pUnresolved(reason)`, so the test fails visibly
- **Conditions and repetition attributes** on single steps, folders or values: write them as a plain `if` or loop. If, While and Do items are converted automatically (see the table above).
- **`{CALC}`** needs Excel (official), so it is never converted silently. **`{XL}`** values should already be instantiated; regenerate from the TemplateInstance.
- **Unknown `{…}` tokens**, and API request payloads, headers or response fields other than StatusCode.
- **Table ActionModes and steering** (Constraint, Select, `$`/`#` indexes).
  - Use `locator('tr').filter({ hasText })` and `nth` per the Tosca table semantics.
  - `$` is header-relative and `#` is absolute (official).
- **Elements without usable identification.** Index-based, anchor and image identification go on the review list.
- **Recovery and CleanUp scenarios** become notes. Rebuild them as fixtures or `afterEach` cleanup that keeps the same intent, never as `retries`.
- **Closed shadow roots:** Tosca reaches them, Playwright cannot. Escalate to the application team, or test at another layer with the user's agreement.

## Judgement rules for fixing
- Keep every Tosca check. If the application really changed, report a product defect; do not edit the expectation.
- Tosca stops at the first failed Verify by default (field), so keep assertions hard, not `expect.soft`.
- InnerText (Tosca) and `textContent` (Playwright) can differ in whitespace and hidden text (field). Normalise only where the source proves it.
