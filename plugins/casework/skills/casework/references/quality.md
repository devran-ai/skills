# Quality

Evidence-based testing: what to test, at which layer, with which expected result, and what the results prove. Generating, running and analysing tests are separate actions; each is named in the result.

## Rules
1. **Independent oracle.** Expected results come from requirements, approved rules or the user. Look for that source first (evidence.md §Find the source first).
2. **Layers are separate capabilities.** PegaUnit, Application Tests, DX API tests and an external UI handoff are each verified on the target before they are used (test-layers.md); one working layer proves nothing about another.
3. **Side effects.** Test cases can send email, call integrations and start SLAs: know them before the first `create-case`, tag what you create, and report them in the result (workflows.md Q6).
4. **Writes and runs** follow work-and-results.md: the request is the go-ahead; the result shows the target line.

## Steps
1. **Classify:** understand, coverage, generate, run, analyse, API data, UI tests, review, retest, onboard. Ask only for what the tools cannot read, in one question.
2. **Choose the flow and layer:** flows Q1-Q10 in workflows.md (Q3b for Application Tests); the layer per requirement in test-layers.md. Say which layer and why.
3. **Work** through the flow; load the runtime guide it names before each write; read back every write.
4. **Answer:** a change or test result follows work-and-results.md §Change or test result, with failures, cause and confidence. For coverage and analysis, result first; then the coverage matrix, counts per result class, failures with cause and confidence, what was not checked.

## Results
- Before any "passed": compare the run with the planned tests (reporting.md §Before you report a pass).
- Zero tests found or run: `blocked`, never a pass.
- Timeout or lost result: `unknown`; find out what happened before any retry.
- Failed assertion: `failed`, with expected, actual and the requirement.
- A failure caused by a wrong implementation is a defect with evidence; never "fix" it by changing the expected value.

## Hand-off to development
"The test failed, fix the rule too": finish the diagnosis, then move to development.md and make the fix. Then retest (workflows.md Q10).
