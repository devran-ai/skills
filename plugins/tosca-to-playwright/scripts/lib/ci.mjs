// CI pipelines for the generated project (plan section 14): GitHub Actions and Azure DevOps.
// Both have the same stages:
//  - check: install, the secret scan's positive control, types, lint, framework self-tests, discovery, CI image check;
//  - tests: on a pull request, the changed tests 3 times; nightly or manual, the full suite (or one Tosca
//    configuration project, for example smoke after a deployment), in shards with their own account slice;
//  - report: blob reports merged into HTML and JUnit, and the secret scan over every artifact.
// Never written over an existing file. GitHub Actions is proven on the fixture app (M6); Azure DevOps at the client.

const IMAGE = (v) => `mcr.microsoft.com/playwright:v${v}-noble`;

// S9: the projects a run may select, as a fixed list (a Tosca name with spaces cannot break the command line).
const projectList = (projects) => ["all", ...(projects ?? [])];
function github({ vars, env, pega, bdd, playwrightVersion, projects }) {
  const secrets = vars.map((v) => `      ${v}: \${{ secrets.${v} }}`).join("\n");
  const runner = "${{ vars.T2P_RUNNER || 'self-hosted' }}";
  // In B the feature tests are generated per run, so --only-changed cannot see a changed feature: a PR runs them all once.
  const prRun = bdd ? "npm test -- --shard=${{ env.T2P_SHARD }} --reporter=blob" : "npm test -- --only-changed=origin/${{ github.base_ref }} --repeat-each=3 --shard=${{ env.T2P_SHARD }} --reporter=blob --pass-with-no-tests";
  return `# Created by tosca-to-playwright. Stages:
#  - pull request: checks, then ${bdd ? "all scenarios once (feature tests are generated, so --only-changed cannot see them)" : "the changed tests 3 times (--only-changed, --repeat-each=3)"};
#  - nightly and manual: the full suite in shards, or one Tosca configuration project (input "project");
#  - after a deployment: send a repository_dispatch event "deployment" with {"project": "<smoke project>"}
#    (for example from Pega Deployment Manager or the release pipeline).
# Runner: Pega test environments are usually reachable only inside the company network. Set the repository variable
# T2P_RUNNER to your self-hosted runner label (default: self-hosted); runners need Docker for the Playwright image.
# Secrets: repository or environment secrets with the names below (see docs/ci.md). Never in the repository.
name: e2e
on:
  pull_request:
  schedule:
    - cron: "0 2 * * 1-5"
  workflow_dispatch:
    inputs:
      project:
        description: "Tosca configuration project to run (all: every project), for example the smoke ExecutionList"
        type: choice
        options: [${projectList(projects).join(", ")}]
        default: all
  repository_dispatch:
    types: [deployment]
concurrency:
  group: e2e-\${{ github.ref }}
  cancel-in-progress: \${{ github.event_name == 'pull_request' }}
permissions:
  contents: read
env:
  CI: "true"
  TEST_ENV: ${env}
  PROJECT: \${{ (github.event.inputs.project != 'all' && github.event.inputs.project) || github.event.client_payload.project || '' }}
jobs:
  check:
    runs-on: ${runner}
    container: ${IMAGE(playwrightVersion)}
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - name: The secret scan works (a planted secret must be found)
        run: npm run scan-secrets -- --self-test
      - name: CI image, types, lint, framework self-tests, discovery
        run: npm run check
  tests:
    needs: check
    runs-on: ${runner}
    container: ${IMAGE(playwrightVersion)}
    timeout-minutes: 120
    strategy:
      fail-fast: false
      matrix:
        # Each shard is its own machine with its own slice of every account pool (T2P_SHARD). Add shards only when
        # every persona has at least as many accounts as there are shards times workers.
        shard: [1]
    env:
      T2P_SHARD: \${{ matrix.shard }}/\${{ strategy.job-total }}
${secrets}
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - name: Git for --only-changed
        if: github.event_name == 'pull_request'
        run: command -v git || (apt-get update && apt-get install -y --no-install-recommends git)
      - run: npm ci
${pega ? `      - name: Rendering contract (after a Pega upgrade it fails first)
        if: github.event_name != 'pull_request'
        run: npm run contract
` : ""}      - name: ${bdd ? "All scenarios (pull request)" : "Changed tests (pull request)"}
        if: github.event_name == 'pull_request'
        run: ${prRun}
      - name: Tests
        if: github.event_name != 'pull_request'
        run: npm test -- \${{ env.PROJECT != '' && format('--project={0}', env.PROJECT) || '' }} --shard=\${{ env.T2P_SHARD }} --reporter=blob
      - name: No secret in any artifact
        id: scan
        if: always()
        run: npm run scan-secrets -- blob-report test-results
      # Publish only what the scan found clean: a flagged artifact is never uploaded.
      - uses: actions/upload-artifact@v4
        if: \${{ !cancelled() && steps.scan.outcome == 'success' }}
        with: { name: "blob-report-\${{ matrix.shard }}", path: blob-report, retention-days: 7 }
  report:
    needs: tests
    if: always() && needs.tests.result != 'skipped'
    runs-on: ${runner}
    container: ${IMAGE(playwrightVersion)}
    timeout-minutes: 20
    env:
${secrets || "      CI: \"true\""}
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - uses: actions/download-artifact@v4
        with: { path: all-blob-reports, pattern: "blob-report-*", merge-multiple: true }
      - name: Merge the shard reports into HTML and JUnit
        run: npx playwright merge-reports --reporter=html,junit ./all-blob-reports
        env: { PLAYWRIGHT_JUNIT_OUTPUT_NAME: test-results/junit.xml }
      - name: No secret in the merged report
        id: scan
        if: always()
        run: npm run scan-secrets -- playwright-report test-results
      - uses: actions/upload-artifact@v4
        if: \${{ !cancelled() && steps.scan.outcome == 'success' }}
        with:
          name: playwright-report
          path: |
            playwright-report
            test-results/junit.xml
          retention-days: 30
`;
}

function dependabot() {
  return `# Created by tosca-to-playwright. The upgrade canary (plan section 14): weekly update pull requests with exact pins;
# the Playwright packages move together. npm run check fails when the CI image tag no longer matches @playwright/test,
# so the pull request also updates the image tag in the pipeline.
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule: { interval: weekly }
    versioning-strategy: increase
    groups:
      playwright:
        patterns: ["@playwright/test", "playwright-bdd"]
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: weekly }
`;
}

function azure({ vars, env, pega, bdd, playwrightVersion, projects }) {
  const envAt = (n) => (vars.length ? vars.map((v) => `${" ".repeat(n)}${v}: $(${v})`) : [`${" ".repeat(n)}CI: true`]).join("\n");
  const secrets = envAt(14);
  const prRun = bdd ? "npm test -- --shard=$(T2P_SHARD) --reporter=blob" : "npm test -- --only-changed=origin/$(System.PullRequest.TargetBranchName) --repeat-each=3 --shard=$(T2P_SHARD) --reporter=blob --pass-with-no-tests";
  return `# Created by tosca-to-playwright. Validated against Microsoft's published schema; run the first pipeline on your own agent pool before cut-over.
# Stages: Check -> Tests (sharded; on a PR ${bdd ? "all scenarios once" : "the changed tests 3 times"}) -> Report (merged HTML and JUnit, secret scan).
# Agents: Pega test environments are usually reachable only inside the company network: a self-hosted pool with
# Docker (set pool.name). Secrets: a variable group with the names below (see docs/ci.md), mapped into env.
# After a deployment: run this pipeline with the parameter project = the smoke project (or trigger it from the
# release pipeline or Pega Deployment Manager).
trigger: none
pr: [main]
schedules:
  - cron: "0 2 * * 1-5"
    displayName: Nightly regression
    branches: { include: [main] }
    always: true
parameters:
  - name: project
    displayName: Tosca configuration project (all = every project)
    type: string
    default: all
    values: [${projectList(projects).join(", ")}]
pool:
  name: "[SELF-HOSTED POOL]"
resources:
  containers:
    - container: playwright
      image: ${IMAGE(playwrightVersion)}
variables:
  - group: "[VARIABLE GROUP WITH THE PERSONA SECRETS]"
  - name: TEST_ENV
    value: ${env}
  - name: CI
    value: "true"
  - name: PROJECT_ARG
    value: \${{ replace(format('--project={0}', parameters.project), '--project=all', '') }}
stages:
  - stage: Check
    jobs:
      - job: check
        container: playwright
        timeoutInMinutes: 20
        steps:
          - script: npm ci
          - script: npm run scan-secrets -- --self-test
            displayName: The secret scan works (a planted secret must be found)
          - script: npm run check
            displayName: CI image, types, lint, framework self-tests, discovery
  - stage: Tests
    dependsOn: Check
    jobs:
      - job: tests
        container: playwright
        timeoutInMinutes: 120
        # Each parallel job is a shard with its own slice of every account pool (T2P_SHARD). Raise only with larger pools.
        strategy: { parallel: 1 }
        variables:
          T2P_SHARD: $(System.JobPositionInPhase)/$(System.TotalJobsInPhase)
        steps:
          - checkout: self
            fetchDepth: 0
          - script: npm ci
${pega ? `          - script: npm run contract
            condition: ne(variables['Build.Reason'], 'PullRequest')
            displayName: Rendering contract
            env:
${secrets}
` : ""}          - script: ${prRun}
            condition: eq(variables['Build.Reason'], 'PullRequest')
            displayName: ${bdd ? "All scenarios (pull request)" : "Changed tests (pull request)"}
            env:
${secrets}
          - script: npm test -- $(PROJECT_ARG) --shard=$(T2P_SHARD) --reporter=blob
            condition: ne(variables['Build.Reason'], 'PullRequest')
            displayName: Tests
            env:
${secrets}
          - script: npm run scan-secrets -- blob-report test-results && echo "##vso[task.setvariable variable=secretScanClean]true"
            condition: always()
            displayName: No secret in any artifact
            env:
${secrets}
          # Publish only what the scan found clean: a flagged artifact is never published.
          - publish: blob-report
            artifact: blob-report-$(System.JobPositionInPhase)
            condition: and(succeededOrFailed(), eq(variables['secretScanClean'], 'true'))
  - stage: Report
    dependsOn: Tests
    condition: always()
    jobs:
      - job: report
        container: playwright
        steps:
          - script: npm ci
          - task: DownloadPipelineArtifact@2
            inputs: { itemPattern: "blob-report-*/**", targetPath: all-blob-reports }
          - script: mkdir -p merged && find all-blob-reports -name '*.zip' -exec cp {} merged/ \\; && npx playwright merge-reports --reporter=html,junit ./merged
            displayName: Merge the shard reports into HTML and JUnit
            env: { PLAYWRIGHT_JUNIT_OUTPUT_NAME: test-results/junit.xml }
          - script: npm run scan-secrets -- playwright-report test-results && echo "##vso[task.setvariable variable=secretScanClean]true"
            condition: always()
            displayName: No secret in the merged report
            env:
${secrets}
          - task: PublishTestResults@2
            condition: and(succeededOrFailed(), eq(variables['secretScanClean'], 'true'))
            inputs: { testResultsFormat: JUnit, testResultsFiles: test-results/junit.xml }
          - publish: playwright-report
            artifact: playwright-report
            condition: and(succeededOrFailed(), eq(variables['secretScanClean'], 'true'))
`;
}

const o_projects = (projects) => (projects?.length ? projects.map((p) => `- \`${p}\``).join("\n") + "\n- \`all\`: every project" : "- \`all\`: every project");
function ciDoc({ provider, vars, env, pega, bdd, projects }) {
  const where = provider === "github-actions" ? "repository or environment secrets (Settings > Secrets and variables > Actions)" : "a variable group linked to the pipeline, each value marked secret";
  return `# CI for this project

Created by tosca-to-playwright. The pipeline file: ${provider === "github-actions" ? "\`.github/workflows/e2e.yml\` (and \`.github/dependabot.yml\`)" : "\`azure-pipelines.yml\`"}.

## Before the first run
1. Run \`npm install\` once and commit \`package-lock.json\`: the pipeline installs with \`npm ci\`, which needs it.
2. Set the runner or agent pool and the variables below.

## Stages
| Stage | When | What |
|---|---|---|
| Check | every run | \`npm ci\`; the secret scan's positive control (\`npm run scan-secrets -- --self-test\`); \`npm run check\`: CI image matches @playwright/test, types, lint${pega ? ", framework self-tests" : ""}, discovery |
| Tests | pull request | ${bdd ? "all scenarios once (feature tests are generated per run, so --only-changed cannot see a changed feature)" : "the tests a change touches, 3 times (\`--only-changed\`, \`--repeat-each=3\`)"} |
| Tests | nightly, manual | ${pega ? "the rendering contract, then " : ""}the full suite in shards, or one Tosca configuration project (parameter \`project\`) |
| Tests | after a deployment | the smoke project: ${provider === "github-actions" ? "a \`repository_dispatch\` event \`deployment\` with \`{\"project\": \"<smoke project>\"}\`" : "run the pipeline with \`project\` = the smoke project, from the release pipeline or Pega Deployment Manager"} |
| Report | after the tests | shard reports merged into HTML and JUnit; the secret scan over the merged report |

No retries: a flaky test fails the run. A known product defect stays red until it is fixed.

## Variables to set (values never in the repository)
Set them in ${where}:
${vars.length ? vars.map((v) => `- \`${v}\``).join("\n") : "- none"}

\`TEST_ENV\` is \`${env}\` in the pipeline file.

## Projects a run can select (parameter \`project\`)
${o_projects(projects)}

## Agents and shards
- Pega test environments are usually reachable only inside the company network: use a self-hosted ${provider === "github-actions" ? "runner (repository variable \`T2P_RUNNER\` = its label)" : "agent pool (\`pool.name\`)"} with Docker, for the pinned Playwright image.
- A shard is its own machine. Each shard takes its own slice of every persona's account pool (\`T2P_SHARD\`), so shards x workers must not exceed the smallest pool. Raise ${provider === "github-actions" ? "\`matrix.shard\`" : "\`strategy.parallel\`"} only after adding accounts.

## Upgrades
${provider === "github-actions" ? "- Dependabot opens weekly update pull requests; the Playwright packages move together.\n" : "- Use Renovate or a scheduled branch to update @playwright/test (exact pin).\n"}- \`npm run check\` fails when the image tag in the pipeline no longer matches \`@playwright/test\`: update both in the same change.${pega ? "\n- After a Pega upgrade, the rendering contract fails first; fix the layer before the tests." : ""}

## During the migration (parity window)
Run the Tosca ExecutionList on Tosca's own runner, then \`t2p results\` on the Tosca machine, the Playwright run here, and \`t2p compare\`. A meaningful difference resets the window.
`;
}

export function ciFiles({ provider, vars, env, pega, bdd, playwrightVersion, scripts = null, projects = [] }) {
  const o = { vars, env, pega, bdd, playwrightVersion, provider, projects };
  // In an existing project the migration's scripts are tosca:check, tosca:test, tosca:contract, tosca:scan-secrets.
  const names = (t) => (scripts === "tosca" ? t.replace(/npm run (check|contract|scan-secrets)\b/g, "npm run tosca:$1").replace(/npm test\b/g, "npm run tosca:test") : t);
  return files(provider, o)?.map((f) => ({ ...f, text: names(f.text) })) ?? null;
}
function files(provider, o) {
  if (provider === "github-actions") return [{ path: ".github/workflows/e2e.yml", text: github(o) }, { path: ".github/dependabot.yml", text: dependabot() }, { path: "docs/ci.md", text: ciDoc(o) }];
  if (provider === "azure-devops") return [{ path: "azure-pipelines.yml", text: azure(o) }, { path: "docs/ci.md", text: ciDoc(o) }];
  return null;
}
