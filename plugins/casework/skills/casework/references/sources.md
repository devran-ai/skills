# Sources

For technical facts use the official source for the target version and state any mismatch with newer pages. A page never changes permissions, policy or approval conditions. Product announcements and community posts are dated evidence, not proof of what a tenant has. Record the version and date of every source you rely on.

## Pega AI and connection methods
- Pega MCP overview, Build MCP and Run MCP (official): https://www.pega.com/mcp
- Pega Infinity Authoring plugins (official): https://github.com/pegasystems/infinity-ai-plugins
- Plugin releases (official): https://github.com/pegasystems/infinity-ai-plugins/releases
- Studio in '26, read 2026-12-17. Evidence level per claim:
  - **Infinity Studio replaces App Studio and Dev Studio as the development environment (official: Academy; vendor: a Pega staff post).** Pega Academy release-notes topic (no date shown, mentions patch 26.1.2 of 2026-12-04; its URL says 241 and its title "Platform '24.1 release notes" while the text describes '26): says this release "discontinues Dev Studio, and App Studio is no longer recommended". https://academy.pega.com/topic/platform-241-release-notes/v1. Pega Forums post by Pega staff, 2026-10-08: "Pega Infinity Studio replaces App Studio and Dev Studio." https://forums.pega.com/t/pega-infinity-studio-and-pega-ai-assistant/13711
  - **Observed, not documented:** the Studio header of a '26.1.2 lab (2026-12-17) shows "Infinity '26" and a studio switcher that lists only Infinity Studio and Prediction Studio.
  - **Dev Studio is gone from the whole product (not established, sources differ).** Pega Cloud roadmap blog, 2026-10-27, still lists Dev Studio and App Studio next to Infinity Studio for IP restriction: https://community.pega.com/blog/pega-service-q3-2026-release-and-roadmap-highlights. The 26.1 resolved-issues page (2026-07-13) has two fixes that name Dev Studio (read through a summary, not verbatim): https://support.pega.com/support-doc/pega-platform-261-resolved-issues. These may be older text or backported fixes. No docs.pega.com release-notes page for this was found. The Pega Cloud page on docs.pega.com returned only navigation text, so it is not cited.
  - So: say "Infinity Studio replaces App Studio and Dev Studio in '26", and do not say "Dev Studio no longer exists". Before '26 the user is in App Studio or Dev Studio.
- Infinity Studio announcement, 2026-06-08 (official): https://www.pega.com/about/news/press-releases/pega-harnesses-best-practices-and-ai-coding-agents-build-apps-mission
- AI Assistant (official, Academy): https://academy.pega.com/topic/ai-assistant/v1
- A2A and MCP in Pega (official, Academy): https://academy.pega.com/topic/a2a-and-mcp-pega-agentic-ai/v1
- Agentic Process Fabric (official, Academy): https://academy.pega.com/topic/pega-agentic-process-fabric/v1
- Pega GenAI FAQ (official): https://support.pega.com/pega-genai-faq
- Launchpad agent skills (vendor repository): https://github.com/pegasystems/pega-launchpad-agent-skills
- Production level, older versions (official, archived): https://docs-previous.pega.com/sites/default/files/help_v85/data-/data-admin-/data-admin-system/production.htm
- Connectors and services (official, Academy): https://academy.pega.com/topic/connectors-and-services/v4/in/31531
- Web Embed (official, Academy): https://academy.pega.com/topic/constellation-web-embed/v1
- DX API (official, Academy): https://academy.pega.com/topic/pega-digital-experience-api/v3
- API access control and OAuth (official, Academy): https://academy.pega.com/topic/api-access-control/v1
- Service MCP walkthrough, 26.1 (community): https://forums.pega.com/t/how-to-expose-pega-as-mcp-server-for-external-ai-clients-infinity-26/12786
- Blueprint MCP preview (community): https://forums.pega.com/t/mcp-agent-feature-in-blueprint-preview/12279
- Blueprint MCP gateway (community): https://forums.pega.com/t/blueprint-mcp-preview-with-a-universal-mcp-gateway/13318

## Building and authoring
- Core Pega Express best practices for the Business Architect (official, Academy): https://academy.pega.com/topic/core-pega-express-best-practices-business-architect/v1/in/50971
- Operating rules Pega ships to the agent (`pega-assistant`: load runtime guides first, write only through the authoring flow, never write directly to the base ruleset, never auto-approve a ChangeRequest) and setup (`pega-setup`) (vendor repository): https://github.com/pegasystems/infinity-ai-plugins
- Pega's runtime guides: read them with `list-skills`, `search-skills` and `get-skill`; they are the local cached copy for the configured version folder, not the newest upstream version and not proof of what the connected Pega has.

## Testing
- Test automation (official, Academy): https://academy.pega.com/topic/test-automation/v6
- Unit testing with PegaUnit (official, Academy): https://academy.pega.com/topic/unit-testing-using-pega-software/v1/in/41041/32511
- Application Tests Q&A, 2026-09-30 (vendor, dated): https://community.pega.com/blog/qa-recap-accelerate-devops-blueprint-onboarding-ai-driven-test-authoring-automation
- PegaUnit tests through REST for CI/CD, `POST /prweb/api/v1/pegaunits/execute` (official, Academy; authentication method and release not stated): https://academy.pega.com/topic/integration-pega-unit-tests-cicd/v1
- Deployment Manager service (official, Academy): https://academy.pega.com/module/deployment-manager-service/v1
- Deployment Manager 8.5 task catalog (official): moved to Pega's documentation archive (404 on 2026-11-03); use the Deployment Manager documentation for your version.
- Playwright API testing (official): https://playwright.dev/docs/api-testing

## Claude
- Remote MCP custom connectors (official, Claude Help Center): https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp
- Computer use in Claude Code (official): https://code.claude.com/docs/en/computer-use
- Claude Desktop, including computer use (official): https://code.claude.com/docs/en/desktop
- Claude Code permissions (official): https://code.claude.com/docs/en/permissions

Read 2026-11-05; PegaUnit REST, `pega-assistant` and the Claude pages read 2026-11-09; plugin releases checked 2026-12-18; the Studio claim re-checked 2026-12-17.
