# Domains and sub-checks

Each sub-check has its points, how to verify it, and when it is N/A. Commands are examples: use the ones the project defines, and the tools it already uses. Scoring rules, severity and N/A handling are in [scoring.md](scoring.md).

Every check must end in evidence: a path, a command and its result, a measured number, or an N/A reason.

## D1 Task Completeness (8)
| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| Tracker exists and is current | 2 | A roadmap, backlog file, milestone list or tracker export. Current means touched since the last release or within the recent commits (`git log -1 --format=%cs -- <file>`). | never |
| All milestone tasks complete | 3 | Open items of the current milestone. If the tracker is hosted and not reachable, ask for an export; without it, 0. No tracker at all: 0. | never |
| No undocumented features | 2 | Features in `git log <last-tag>..HEAD` that appear in no task, changelog entry or spec. | no previous tag and fewer than 10 commits |
| No scope drift | 1 | Changes outside the milestone's stated scope. No stated scope (no tracker, no milestone): 0, because there is nothing to compare with. | never |

## D2 User Journey Validation (10)
| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| At least 3 critical flows identified | 2 | Flows named in docs, e2e specs, route lists or a UX brief. For a service without a UI, the flows of its API consumers. A library or CLI: its three main uses. | never |
| Happy path verified | 3 | End-to-end or integration tests of those flows that ran and passed (run them), or a dated manual walkthrough record. | never |
| Error and edge handling | 3 | Tests or code for failure states: invalid input, empty results, timeouts, permission denied, offline. Share of flows covered. | never |
| Accessibility baseline | 2 | An automated check (axe, Lighthouse) in CI or run now, semantic markup, labels, keyboard path, contrast. | no user interface |

## D3 Implementation Correctness (10)
| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| Test suite passes | 4 | Run the project's test command, or the one its CI uses if the two differ. Record passed, failed and skipped counts. A failing assertion: 0 points and a Critical finding. The runner failing to start (module not found, bad script): 0 points, a High finding that names the cause; do not change flags until it passes. No test suite: 0 points and a High finding. Skipped tests are counted and named; a test that fails and then passes on a rerun is recorded as failed, and you do not rerun to make it pass. | never |
| Coverage at target | 2 | The project's declared target, else 60%. Read the number from the tool output. No coverage tooling: 0, finding "no baseline". | never |
| No dead code | 2 | Unused code reported by the project's own tools (compiler warnings, linter rules), or by knip, ts-prune or vulture where installed; otherwise a read of the code. Commented-out blocks, unused variables, and TODO or FIXME markers that stand for unfinished work on the release path. None: 2. A few, listed: 1. Unfinished work or many: 0. | never |
| Features match specs | 2 | Acceptance criteria or spec items mapped to tests or code. Share mapped. If there are no specs or acceptance criteria to map: 0, finding "no specs" (Medium). | never |

## D4 Code Quality (15)
| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| Lint passes | 3 | Run the linter with the project's config. No linter configured: 0. | never |
| Type check strict | 3 | Type checker in its strict mode (`tsc --noEmit` with `strict`, `mypy --strict`, `go vet`, `cargo check`). Checker configured but not strict: 1 of 3. A checker exists for the language but is not configured (plain JavaScript, untyped Python): 0, as with a missing linter. | the language has no type checker at all (shell, SQL, markup) |
| Build succeeds | 3 | Run the project's build from a clean state where it is safe to do so. | no build step exists (an interpreted script, plain docs) |
| Style compliance | 3 | Formatter in check mode (`prettier --check`, `black --check`, `gofmt -l`). | never |
| Dependency health | 3 | Lockfile committed; no deprecated, archived or unmaintained packages among direct dependencies; major versions behind named with a reason. | no dependencies |

## D5 Security & Privacy (18)
This is a read of code and configuration, not a penetration test. Say so in the scorecard.

| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| No hardcoded secrets | 4 | Scan the working tree and the git history. Use gitleaks (`--redact`) or trufflehog (`--no-verification`, which stops it from calling the provider; it prints the matched value, so write its output to a file and read only the detector, file and line) if installed; otherwise search for key patterns (`AKIA`, `-----BEGIN`, `api_key`, `secret`, `token`, connection strings with passwords) with output limited to file and line (SKILL.md, core rule 6) and read the hits. Do not print values. If the tool and your manual search disagree, read the hit and decide on what it is. A secret that is live, or whose liveness you cannot tell: 0 and Critical (never call the provider to test it). A value that is clearly a published documentation example or a placeholder (`changeme`, the vendor's sample key) is still hardcoded credential-shaped text: 2 of 4 and High if it sits in code that ships. | never |
| Dependency vulnerability scan | 3 | `npm audit --omit=dev`, `pip-audit`, `cargo audit`, `govulncheck`, `bundler-audit`, or OSV. 3 for no High or Critical advisory; 2 for Medium or Low only, or High or Critical advisories that have no fix and are not reachable from the project's code (name them); 0 for any High or Critical advisory that has a fix and was not applied, or whose reachability you cannot tell; 0 and Critical for one shown to be exploitable in a reachable path. The tool contacts a registry: say so, and use the audit mode that reads the lockfile instead of building an environment (for `pip-audit`, ask first if it would create one). | no dependencies |
| Authentication and authorisation | 3 | Every non-public route requires authentication; object-level checks exist where users own data; sessions or tokens expire; admin paths are separate. Share of routes checked. A network service with no authentication on routes that are not public scores 0 and a Critical finding. | no network or user-facing entry point that takes input or serves non-public data (a library, a local-only CLI, a static site of public content) |
| Input validation on all endpoints | 3 | A schema or validator at every entry point; parameterised queries; no string-built SQL, shell or `eval`; output encoding. Share of endpoints. | no external input |
| HTTPS and security headers | 3 | TLS enforced, HSTS; CSP, `X-Content-Type-Options`, frame protection; cookies `Secure`, `HttpOnly`, `SameSite`; CORS not wildcard with credentials. Read config. If the requester names a deployed URL, a single read-only `HEAD` or `GET` request for its headers is allowed once they have said yes; never probe other paths. | not a network service |
| Privacy and PII | 2 | Which personal data is stored, where, for how long; a deletion or export path; no PII in URLs, analytics events or error reports; consent where required. | the project handles no personal data (say how you know) |

## D6 Configuration Readiness (8)
| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| Environment variables documented | 2 | Every variable the code reads (`process.env`, `os.environ`, `getenv`) appears in `.env.example`, the README or a config doc. List the missing ones. | the project reads no environment |
| No development values in production config | 2 | Production config free of `localhost`, `DEBUG=true`, default or sample credentials, test API keys, disabled TLS verification. | never |
| Secrets management defined | 2 | A named mechanism: secret manager, CI secrets, sealed secrets. `.env` files ignored by git. | the project has no secrets |
| Environment-specific configs separated | 2 | Separate config per environment, no code branches on hostnames, no shared database between staging and production. A service with no stated environment split scores 0. | a library or tool that runs in no environment of its own |

## D7 Performance Baseline (8)
A measurement beats an opinion. Without a number, the check scores 0 with the finding "no baseline" (Medium).

| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| Bundle size within budget | 2 | A declared budget and the build's reported size (bundle analyser, `size-limit`). | no front-end bundle |
| No performance anti-patterns | 2 | N+1 queries, unbounded queries without pagination or limit, blocking calls in request handlers, missing indexes on filtered columns, unbounded caches, large payloads. Name the files. Read the code that handles requests and queries. None found: 2. One or two minor ones, listed: 1. A confirmed N+1 or unbounded query on a request path, or many: 0. | no request handling or data access (a static site, a small tool) |
| Core Web Vitals baseline | 2 | Lighthouse or field data: LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1. | no web user interface |
| API p95 under 500 ms | 2 | A load test, APM or log-derived percentile with its date and conditions. | no request/response API |

## D8 Documentation (5)
| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| README with setup | 2 | A new person can install, configure and run from the README alone. Follow the steps as far as is safe, or read them for gaps (missing prerequisite, wrong command). | never |
| API documentation | 1 | An OpenAPI file, generated reference or documented public functions, matching the code (spot-check three endpoints or functions). | no public API |
| Runbook | 1 | Start, stop, deploy, rollback, common failures, who to call. | never for a service; N/A for a library or a command-line tool |
| Changelog current | 1 | The newest entry matches the version about to ship. | never |

## D9 Infrastructure & CI/CD (10)
| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| CI passes | 3 | The latest run on the release commit or branch (`gh run list`, or the CI provider's page). No CI at all: 0 and a High finding. A red run on the release commit: 0 and Critical. | never |
| Deploy strategy defined | 2 | A scripted, repeatable deploy or release procedure. Container builds: read the Dockerfile for `latest` tags and root, and the CI log for a successful image build; do not run `docker build` yourself unless the project's own check script does and it needs no registry login or push, otherwise the build is not verified. Libraries: the publish procedure. | never |
| Rollback capability | 3 | A documented, tried-or-testable way back: previous artifact kept, blue/green or canary, migration down-steps or a stated forward-fix policy, package yank procedure. A destructive migration without a safeguard: Critical. | never |
| Health check endpoint | 2 | A liveness and a readiness endpoint, or a heartbeat for a worker. | a command-line tool or library |

## D10 Observability & Monitoring (8)
| Check | Pts | How to verify | N/A when |
|---|---|---|---|
| Error tracking configured | 3 | A client or SDK wired in (Sentry, Rollbar, a cloud error reporter) with release tagging, and not only in a development path. | a library, or a command-line tool with no runtime of its own |
| Structured logging | 2 | A logger that emits fields (JSON or key-value) with levels and a request or correlation id; no bare `print` or `console.log` on production paths. | a command-line tool or library whose printed output is its interface |
| Alerting for critical paths | 2 | Alert rules or a monitor definition in code or config for the top failure modes (error rate, latency, queue depth, job failure). Alerts configured only in a console you cannot see: 0, ask for a screenshot or export. | a library or tool |
| No PII in logs | 1 | Log statements checked for emails, names, tokens, full request bodies, headers. | never |

## Findings
For each finding record: severity, domain and check, the evidence (path, command, number), what is wrong in one sentence, and the fix with the exact file or command where you know it. A finding that applies to several checks is listed once under the domain where it costs the most.
