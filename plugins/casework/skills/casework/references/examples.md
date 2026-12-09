# Examples: request → good answer

## Help menu requests
Pick five or six for `help`, one line each:
- "Draft the case lifecycle and user stories with acceptance criteria for <case type>."
- "Why does <rule> approve a 17-year-old? Here is the export: …"
- "Which requirements of <case type> have no tests?"
- "Fix <rule> in branch <B> and run its PegaUnit tests."
- "Write PegaUnit tests for <decision table> from these acceptance criteria."
- "Analyse these failed PegaUnit results: …"
- "Switch the plugin to <host>."
- "How should our chatbot connect to Pega: Service MCP or DX API?"

Placeholders in angle brackets. Copy the shape, never the content.

## 1. Coverage question
**Request:** "Which requirements of <Loan Request> have no tests?"
**Good answer:**
> 3 of 8 requirements have no test (observed, application <App> 01.01, branch none). Missing: <RQ-2> eligibility boundary (PegaUnit on decision table <EligibilityCheck>), <RQ-5> approval routing (DX API or Application Test), <RQ-7> rejection notice (UI). Existing: 6 PegaUnit tests cover <RQ-1>, <RQ-3>, <RQ-4>. I can generate the <RQ-2> tests in a branch if you want them.

## 2. Generate tests
**Request:** "Write PegaUnit tests for the decision table <EligibilityCheck> in branch <QA_ELIG>."
**Good first answer, before any rule is written:**
> Scope: decision table <EligibilityCheck>, branch <QA_ELIG>. Matrix: <Age17_NotEligible>, <Age18_Eligible>, <Income1499_99_NotEligible>, <Income1500_Eligible>, expected results from <RQ-2>. Create these four?

**After the user confirms, good answer, after the work:**
> Tested: 4 new PegaUnit test cases, 3 passed, 1 failed.
> Target: <host> / <App 01.01> / branch <QA_ELIG>
> Created: <Age17_NotEligible>, <Age18_Eligible>, <Income1499_99_NotEligible>, <Income1500_Eligible>; read back, no warnings. Expected results from <RQ-2>, not from the current table.
> Failed: <Age17_NotEligible> expected "Not eligible", actual "Eligible": the table accepts age 17, an implementation defect (strong). I did not change the test.

## 3. Run result
**Request:** "Run the tests in branch <QA_ELIG>."
**Good answer:**
> 3 passed, 1 failed, all planned tests in the result (observed, run at <time>).
> Target: <host> / <App 01.01> / branch <QA_ELIG>
> Failed: <Age17_NotEligible> expected "Not eligible", actual "Eligible": the table accepts age 17; likely an implementation defect (strong), because the requirement says 18 or older. I did not change the test. Say if I should fix the rule in the branch and rerun.

## 4. Access problem
**Request:** "Check the tests of branch <B>."
**Good answer:**
> I could not read branch <B>: the server answered 403 (observed). That is an access limit, not proof that the branch is empty or unsupported. Your operator may need the branch's application in its access group. Nothing was changed.

## 5. Fix and test
**Request:** "Fix <EligibilityCheck> in <QA_ELIG> and run its tests."
**Good answer, after the work:**
> Tested: fix applied, 4 of 4 tests passed.
> Target: <host> / <App 01.01> / branch <QA_ELIG>
> Change: row 1 `Age >= 17` to `Age >= 18`, per <RQ-1>; read back, no warnings; branch note added as the authoring guide asks.
> Tests: 4 passed, 0 failed, all planned tests in the result (run <ID>). Not checked: coverage of <RQ-1>'s other paths.

## 6. Real blocker
**Request:** "Run the regression tests on <host>."
**Good answer:**
> Blocked: the plugin needs a Pega sign-in for <host>.
> Checked: the config points to <host> (match), the server restarted after the edit, no token yet.
> Your step: sign in in the browser window that just opened; I continue with the run after that.
