# First use and onboarding

Goal: a user gets from install to the first verified result without reading separate documentation. These are this skill pack's acceptance rules, not an Anthropic standard.

## Contents
- When onboarding runs
- The seven steps
- Readiness is several checks
- What the skill cannot do
- First message after a check
- When not to onboard again

## When onboarding runs
Only in two cases:
- the user explicitly asks to set up or check a connection; or
- a task that needs a live connection finds the needed connection missing.
Everything else goes straight to the task, also on first use: a conceptual question, a review of logs, exports or files the user provides, design or analysis work. These never start a connection, an OAuth sign-in or a setup. If the connection is ready, continue with the task without onboarding.

## The seven steps
1. **Understand the request.** A conceptual question needs no connection; answer it.
2. **Check what exists.** Infer the host from the tools loaded (Claude Code has shell and file tools; claude.ai and chat usually do not) and ask only if it changes the next step. Also target details already known. Use read-only checks only.
3. **Ask for what is missing, in one question.** Non-secret values only (address, application, workspace, project folder). The Tosca token goes into a Windows environment variable, and in the Desktop example it also sits in plain text in the client's config file ([setup.md](setup.md)); never into the chat.
4. **Finish the setup or show one concrete step.** Run a setup step only with a tool that is available and allowed in this session; otherwise name the one step the user takes, where, and why. Never report a step as done that the host must do (adding a connector, OAuth, admin approval, installing software).
5. **Verify with a read that has no side effects,** and check that it reached the intended target (environment, application, workspace), not just any target.
6. **State capability per operation.** A working read does not prove write or run rights. State each operation as `verified`, `not verified` or `denied`.
7. **Give a short result and examples.** Up to three example requests that use only verified capabilities.

## Readiness is several checks
Each item can fail on its own; one does not prove another:
- the connector or extension is installed and loaded in this session;
- the product side is ready (for example the product running with its MCP add-in, or the environment reachable);
- the intended target is reachable with the user's own rights.
A value entered in a Desktop extension's settings does not configure the product (for example a token entered in the extension does not set the product's own variable or setting).

## What the skill cannot do
- Use tools of a connector that is not installed yet to install it.
- Grant itself rights, licences, VPN access or admin approval. It works with the access the user already has for the task, explains a missing right, and does not work around a refusal.
- Treat secure storage as leak-proof: never echo a secret in commands, logs, error messages or diagnostics.

## First message after a check
```
<Product> access to <target> verified. Available: <verified operations>. Not verified yet: <operations>.
Try: "<example 1>" · "<example 2>" · "<example 3>"
```
Use this success message only when access to the intended target is verified. When a check fails, name the cause only if the evidence shows it: wrong token or sign-in (authentication), no rights (denied), wrong target (mismatch). The same timeout or refused connection can have several causes; if the cause is not shown, say `Access to <product> could not be verified` and give one next check.

## When not to onboard again
- Setup is ready: do not repeat the introduction on every task; continue with the request.
- Setup was half done: continue from the missing step; do not add a second connector or overwrite settings.
- Target, identity, session or a version changed: repeat only the checks that change affects.
