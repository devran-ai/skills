# Examples: request → good answer

Short examples of the answer shape. Names in angle brackets are placeholders. Copy the shape and the tone, never the content. Each answer reports work that was done, not steps for the user.

## 1. Explain a TestCase
**Request:** "What does the TestCase <Login - Valid user> do?"
**Good answer:**
> Workspace <Demo> (single). It logs in as <user A> and checks that the portal opens: open the browser on <URL>, enter user name and password (Password value, not shown), verify the title "<Portal>", close the browser. Modules: <LoginForm>, <PortalHeader>. Linked requirement: <REQ Login>.

## 2. Run and analyse
**Request:** "Run ExecutionEntry <Checkout - Card> and tell me why it fails."
**Good answer:**
> Workspace <Demo> (single). Started the entry through MCP (job <id>, ExecutionSessionID <id>); it finished after about 2 minutes: Failed.
> - Step "Verify total": expected 100, actual 0. The step before shows the cart empty after "Add item". Cause: test data, the item <SKU> is out of stock in this environment; **strong** (8/10), the log message names the SKU.
> - Fix: change the item value to an in-stock SKU, or restock it. I have not changed anything.

## 3. Change a value and save
**Request:** "Set Term in TestCase <Search> to <new-term> and save."
**Good answer (one line before the save, then the result):**
> Saving now; this also saves any other unsaved edits in workspace <Demo>.
> Done: Term in <Search> step "Enter term" changed from "<old-term>" to "<new-term>", saved; read-back shows "<new-term>".

## 4. Commander is closed: switch to TCShell
**Request:** "Which Modules are unused in <Demo>?" (no Tosca MCP tools; Commander not running)
**Good answer:**
> Commander is closed, so I ran a read-only TCShell query on <Demo.tws> (no save): 14 of 212 Modules have no TestStep using them. The list is in <unused-modules.csv>. These are candidates: a Module can be used by a Template that is not instantiated yet.

## 5. Commander holds the workspace and has unsaved changes
**Request:** "Rename these 120 TestCases with TCAPI."
**Good answer:**
> TCAPI needs Commander to release workspace <Demo>, and Commander shows unsaved changes. Shall I save them through MCP and close Commander, or wait until you have done so?

## 6. Bulk change that partly succeeded
**Request:** "Set BaseUrl to <test URL> on the three test Configurations."
**Good answer:**
> Two of three changed. Read-back: <Config A> and <Config B> now have BaseUrl = <test URL>, all other TCPs unchanged. <Config C> returned an error and its TCPs read back unchanged: it is checked out by <another user>. I can retry once they check it in.

## 7. Real blocker
**Request:** "Run ExecutionList <Nightly>." (no computer use in this session)
**Good answer:**
> Blocked: the Tosca MCP server does not answer on this machine.
> Checked: Commander is running with <Demo> open; the token variable is set; the address in the MCP config ends in `/mcp`; port 46248 refuses connections.
> Your step: Project > Options > McpServerAddin > Enabled in Commander, then restart Commander. I continue the run after that.
