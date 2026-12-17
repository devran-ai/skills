# Ways to connect AI and Pega

These are different layers, not four versions of one connection: design, build, in-product build, runtime execution, plus APIs and agent protocols. Pega's product page separates Infinity Build MCP from Infinity Run MCP (official, [pega.com/mcp](https://www.pega.com/mcp)). The plugin's own README (read 2026-12-09) says "Infinity Authoring plugins" and "Pega MCP" and never "Infinity Build MCP": in answers, use the plugin's names for the plugin and mention the product-page names only when the user uses them.

## Decision guide
| The user wants to | Method | Audience |
|---|---|---|
| Design or validate an application before it exists in Infinity | 1 Blueprint MCP (design or preview) | Business architects, BAs, solution designers |
| Build or change rules from their own coding agent | 2 Pega Infinity Authoring plugin (Build MCP) | Pega developers, LSAs, technical QA |
| Build inside Pega with AI | 3 Infinity Studio AI Assistant | Pega developers in Studio |
| Let people or agents run Pega processes from an AI client | 4 Service MCP (Run MCP) | Business users, customer channels, integration developers |
| Test, create test data, build a channel | 5 DX API | API testers, channel developers |
| Let agents call each other, including Pega agents | 6 A2A / Agentic Process Fabric | Architects of multi-agent systems |
| Use an LLM inside a case | 7 GenAI Connect, AI agents | Pega developers |
| Build on Pega Launchpad | 8 Launchpad agent skills | Launchpad builders |

If the user only needs API or runtime testing, do not make the authoring plugin a requirement.

## The four main methods
**1 Claude + Blueprint MCP.** Design-time. A preview use: an "MCP Agent" developer channel in the Blueprint workflow preview gives a temporary tokenized MCP URL to add as a custom connector; its tools simulate case creation in the design only (community, [forum 12279](https://forums.pega.com/t/mcp-agent-feature-in-blueprint-preview/12279), 2026-06). Some clients cannot add custom connectors; a local proxy such as `mcp-remote` or a community gateway is a workaround (community, [forum 13318](https://forums.pega.com/t/blueprint-mcp-preview-with-a-universal-mcp-gateway/13318)). A preview result is not a test of a real Infinity application.

**2 Pega Infinity Authoring plugin (Infinity Build MCP).** Plugin for Claude Code, GitHub Copilot CLI, Codex and Devin (plugin install) and opencode (manual), with the `infinity-rules-mcp` server and Pega runtime guides; floors and versions in versions.md; Node.js 22.14+ for the launcher, Java 17+ (official, [infinity-ai-plugins](https://github.com/pegasystems/infinity-ai-plugins)). The live tool and skill lists are authoritative. Licence: use, copy, modify and distribute under conditions, solely in connection with Pegasystems software (official, [LICENSE](https://github.com/pegasystems/infinity-ai-plugins/blob/main/LICENSE)).

**3 Infinity Studio AI Assistant.** In Pega's own IDE: Question, Plan and Build modes, changes in a dedicated branch, review then merge; providers GitHub Copilot, OpenAI or Anthropic with model choice (official, [Academy](https://academy.pega.com/topic/ai-assistant/v1)). Announced with Infinity 26 at PegaWorld 2026-06-08: own coding agents via MCP, more than 50 agent skills, Blueprint-based implementation plans (official, [press release](https://www.pega.com/about/news/press-releases/pega-harnesses-best-practices-and-ai-coding-agents-build-apps-mission)). A Claude Code skill does not move into Studio by itself. Connecting a provider there (on '26: built-in, Anthropic API key, GitHub Copilot or OpenAI, observed) does not change this skill, which runs in Claude and reaches Pega through the plugin; an API key is usage billed apart from a Claude subscription.

**4 Pega as MCP server (Service MCP, Infinity Run MCP).** Service MCP is documented on 26.1; sources conflict on the later 25.1 patches (`rules-rule-service-mcp` is in the `25-1` guides), so check your version's documentation. A 26.1 walkthrough shows: OAuth 2.0 client registration (public client, client redirect URI), tool rules, Service MCP rule with clients and tools, then the client's custom connector; interactions are logged in `Pega-Autopilot-Conversation` (community, [forum 12786](https://forums.pega.com/t/how-to-expose-pega-as-mcp-server-for-external-ai-clients-infinity-26/12786), 2026-07/09). Runtime operations change real cases; say so in the result. A remote connector reaches the MCP endpoint from Anthropic's cloud: the endpoint must be reachable from there, directly or through a gateway (official, [remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)).

## Other methods
- **5 DX API v2:** `/prweb/api/application/v2` for cases, assignments, actions, views, data views; OAuth 2.0 (official, [Academy DX API](https://academy.pega.com/topic/pega-digital-experience-api/v3)). Constellation and Traditional DX APIs differ. Community MCP wrappers exist (`pega-dx-mcp`, community) and are not supported by Pega.
- **6 A2A and Agentic Process Fabric:** agent cards, bidirectional calls, a registry and control agent (official, [Academy](https://academy.pega.com/topic/a2a-and-mcp-pega-agentic-ai/v1)).
- **7 Pega to LLM:** GenAI Connect for single prompts, AI agents as case steps, bring-your-own model on Infinity 25 and 26 (official, [GenAI FAQ](https://support.pega.com/pega-genai-faq)).
- **8 Launchpad agent skills:** DX APIs, web embed, custom UX and functions for Pega Launchpad (official, [pega-launchpad-agent-skills](https://github.com/pegasystems/pega-launchpad-agent-skills)).
- **9 Testing and pipelines:** PegaUnit, Application Tests, scenario tests and Deployment Manager (quality.md).
- **10 Services and listeners:** REST, SOAP, email, file, JMS/MQ services for existing integrations (official, [connectors and services](https://academy.pega.com/topic/connectors-and-services/v4/in/31531)).
- **11 Web Embed and Constellation SDKs:** embed Pega experiences in other sites (official, [Web Embed](https://academy.pega.com/topic/constellation-web-embed/v1)).
Never propose direct database writes or undocumented internal endpoints.

## Which client for which work
- Plain claude.ai or Claude Desktop chat: design, advice and offline analysis. A Service MCP connector added there reaches runtime processes, not rule authoring. Pega's launcher documents any stdio client, so a local server in Claude Desktop is possible; it is untested here (tool discovery, OAuth, application context, read, branch write, test run). Prompts and tool results still go to Claude.
- Rule authoring (as of 2026-11): a client the Pega plugin supports, such as Claude Code, GitHub Copilot CLI, Codex or Devin (official, plugin README); the Code tab in Claude Desktop also works for reads (observed).

## Paths for live work
Use the first path that does the job; if it fails, the next one inside the same scope and with the same user's access.
- **Infinity Authoring MCP** (primary): reads, rule writes through the plugin's authoring flow, `run-pegaunits`, case and data-page tools (tool-effects.md).
- **Browser** on Pega Infinity Studio (App Studio or Dev Studio only on versions before '26; click paths in `studio-navigation-26.md`): when the session has a browser tool (for example Claude in Chrome or the Desktop app's browser pane), with the user's own signed-in session. For Studio work the MCP does not cover: system version and production level, test suites outside one branch, Application Test results, a merge the user asks for, and changes the MCP cannot make (unsupported rule types). A change made this way is written in a branch and read back, like an MCP write (work-and-results.md §Writing in Pega).
- **Computer use**: only where the session has it. Official: the Claude Desktop app on macOS and Windows, and the Claude Code CLI on macOS only; Pro, Max or Ultra plans, not Team or Enterprise; one session holds it at a time; not in `-p` mode (official, [computer use](https://code.claude.com/docs/en/computer-use), [desktop](https://code.claude.com/docs/en/desktop), read 2026-11-09). Without it, use the browser or the API.
- **DX API** (`/prweb/api/application/v2`): with access the user provides for it, never the plugin's OAuth token. Good for case and test-data work at volume, for example a Playwright `APIRequestContext` suite.
- **PegaUnit REST**: `POST /prweb/api/v1/pegaunits/execute` starts a run and returns an ID; `GET /prweb/api/v1/pegaunits/execute/{ID}/results` reads it (official, [Academy](https://academy.pega.com/topic/integration-pega-unit-tests-cicd/v1)). The page names an authenticated operator but no authentication method or release: unverified. Prefer the plugin's `run-pegaunits`; use REST with access the user provides.
A 401 or 403 on one path is a result for all of them (target-check.md §Errors are results).

## What a method does not prove
A plugin that is installed does not show which tools the operator may use; a tool in a catalog is not a tool that works on this target; a Blueprint preview is not a running application; OAuth configured is not the right grant, client, operator and access group. No independent benchmark compares these methods on the same application: do not claim one is faster or better by a percentage.
