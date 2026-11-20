# Offline analysis

When no Pega connection is available, for example in plain chat, work from what the user provides and label it `document`.

## Inputs that help
- Rule exports or screenshots of rule forms (decision tables, when rules, data transforms, flows, activities).
- Logs (PegaRULES, alert, Tracer output) and error messages.
- Case history, test results, requirement or defect text.

## How to work
1. Restate the expected and actual result and their sources.
2. Read the given rules in their logic order and mark the line or row that explains the actual result.
3. Classify the cause (defect-to-fix.md) with confidence; say what you could not see (other rule versions, circumstancing, rule resolution, data).
4. Write the proposed change as exact rule edits, plus the tests that would check it. Status: `proposed`.
5. Say what a live check would add and which connection it needs.

## Limits
Offline analysis cannot see which rule version actually runs. Never call it verified. Logs and exports can hold personal data or secrets: do not repeat them; refer to line numbers or field names instead. A secret in pasted text: name the field once, suggest rotating it, and continue the analysis.
