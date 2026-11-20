# Other connection setups

Do the steps the tools and access in this session allow (for example rule forms in Studio through the browser); the user signs in and supplies rights only an administrator has. Plugin setup is in connection-setup.md.

## Service MCP for an AI client (community walkthrough on 26.1, [forum 12786](https://forums.pega.com/t/how-to-expose-pega-as-mcp-server-for-external-ai-clients-infinity-26/12786); confirm against your version's documentation)
1. OAuth 2.0 client registration for the client (for claude.ai a public client with the client's documented redirect URI).
2. Tool rules for the actions to expose, with their parameters.
3. Service MCP rule: select the client registration and the tools; copy the connection details.
4. In the AI client: add a custom connector with the server URL and client ID; log in with Pega credentials.
5. Verify the tools appear and test in a test environment first; check `Pega-Autopilot-Conversation` records for the audit trail.
Design tools narrowly (one business action each, explicit parameters) and expose only what the channel needs (policy).

## Blueprint MCP preview (community, 2026)
1. In the Blueprint workflow preview, choose the MCP Agent developer channel.
2. Add the generated name and temporary URL as a custom connector in the AI client; if the client cannot, use a local proxy such as `mcp-remote`.
3. Treat the URL as a secret while it is valid; results are design simulations only.

## DX API access ([API access control](https://academy.pega.com/topic/api-access-control/v1))
Client credentials act as a service identity, not as an end user (official). Match grant type, client, operator and access group to the API, and use authorization code for user-facing clients (this skill's advice). A direct DX API call uses access the user provides for it, such as their own OAuth client in an environment variable or secure storage; never the plugin's token.
