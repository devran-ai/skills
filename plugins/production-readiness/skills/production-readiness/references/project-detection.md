# Project detection and safe commands

## What to find out first
Do this before any scoring, from files, not from guesses. Ask only for what the files cannot tell you.

| Question | Where to look |
|---|---|
| Type: web app, API or service, worker, library, command-line tool, mobile app, infrastructure | `package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `*.csproj`, `Dockerfile`, `serverless.yml`, `terraform/`, entry points, README |
| Stack and package manager | The manifest and lockfile names |
| Has a user interface | A front-end framework, `public/` or `templates/`, routes returning HTML |
| Has an API or other network surface | Route definitions, an OpenAPI file, a server entry point |
| Handles personal data | Models or tables with names, emails, addresses, identifiers; auth providers; analytics SDKs |
| Deployment target | `Dockerfile`, Helm charts, CI deploy jobs, platform config (`vercel.json`, `fly.toml`, `app.yaml`), release scripts |
| The release candidate | The branch or commit to be shipped, and the previous release tag |
| The project's own commands | `scripts` in `package.json`, `Makefile`, `justfile`, `tox.ini`, `pyproject.toml`, CI workflow steps |

State the result in two or three lines, then list the checks you mark N/A and why, before scanning. The requester can correct a wrong type early.

## Which checks usually drop out
| Project | Typically N/A |
|---|---|
| Library | Health check, runbook, alerting, bundle size (unless front-end), Web Vitals, p95, authentication |
| Command-line tool | Health check, Web Vitals, bundle size, p95, HTTPS and headers, alerting |
| API without a UI | Accessibility, Web Vitals, bundle size |
| Static site of public content | p95, authentication (nothing non-public is served), error tracking depending on forms, health check |
| Infrastructure code | User journeys (replace with the operator's journeys), Web Vitals, p95, bundle size |

## The checked-out state only
Assess what is checked out. Do not switch branches, check out a tag, stash, reset or fetch. If the requester names another branch or ref, ask them to check it out and then scan; name the commit you assessed in the scorecard. History commands (`git log`, `git diff <tag>..HEAD`, `git grep` over past commits) are fine.

## Running commands
Take them from the project, not from a template. Prefer these sources in order: the CI workflow (it is what the team treats as the check), the `scripts` or `Makefile` targets, then the ecosystem default.

Before you run any project command, read what it will execute: the script body in `package.json`, `Makefile` or CI file, and its hooks (`pre` and `post` scripts, `prebuild`, make dependencies). If any of it pushes, publishes, deploys, migrates, or reaches a remote or a network service, do not run it: ask, or treat the check as unverified.

The script body is not the whole command. A build or test run also does what its tool configuration and its environment tell it to: a bundler plugin that uploads source maps or creates a release, a test setup that loads a `.env` file. Read the build and test config and the environment files the command loads (`.env`, `.env.test`, CI variables you can see). If any of them holds a production-looking database URL, API endpoint or token, or a deploy, upload or release step, ask first, or run the command with those variables unset; if neither is possible, treat the check as unverified.

Allowed without asking, once that read is clean: lint, type check, test, build, formatter in check mode, an audit tool, `git log`, `git diff`, `git status`, `gh run list`, reading files.

Ask first:
- installing dependencies, or any step that changes `node_modules`, a virtual environment or a lockfile;
- tests that need a database, a queue, a browser download, credentials or a network service;
- anything that writes outside build, cache and log folders (package-manager caches and logs are fine).

Never run: deploy, publish, release, migration or seed commands against a real environment, anything that pushes to a remote, and commands that print secrets. If the only available test command does one of these, treat the check as unverified.

When a command fails, the failure is the evidence. Record the command, the exit code and the first relevant lines, and score the check; do not retry with different flags until it passes, and do not edit the project to make it pass.

Long outputs: keep the numbers (passed, failed, skipped, coverage, advisories by severity) and the paths of the findings. Do not paste whole logs into the scorecard.
