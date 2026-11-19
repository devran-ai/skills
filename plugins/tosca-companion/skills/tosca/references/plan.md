# Plan format (optional)

Use a plan only when the user asks for one, or when the work changes many objects or the target is ambiguous. A clear request ("run X", "fix Y and save") needs no plan: do the work and report the result. After the user's go-ahead on a plan, do all of it without asking again per step; the host's own permission prompts still apply.

## Shape
```
Workspace: <name> (<single|multi>)   Path: <MCP | TCShell | TCAPI | Remote Control>
Target: <folder or objects>   Expected result: <one line>
| # | Action | Tool or command | Objects (IDs) | Effect |
Rollback: <targeted undo, or "none - read only">
```
Effect per row from [mcp-tools.md](mcp-tools.md) §Tool effects: memory, persists, deletes or runs. Say once that `save_workspace` also saves the user's own unsaved edits, and that the user should not edit the workspace while the work runs.

## Do the work
Loop: READINESS → PLAN → DISCOVER → ACT → PERSIST → VERIFY (vendor). After writes, read back and compare with the plan. If a row fails, take another path in the same scope where one exists; otherwise report which rows were completed, which persisted and which were not done, and continue from the failed row once the cause is resolved.
