// A Tosca workspace with the constructs workspace.mjs lacks, for the loan app in app.mjs. Each TestCase isolates one
// construct after a real login, so a test that reaches it has done real work first:
// - K1 table steering: ActionMode Select on a row ("#2") and Constraint on a cell (a table module);
// - K2 {CALC[...]}; K3 {TDS[...]};
// - K4 an API request (ApiModule) with a header and a JSON payload;
// - K5 an SAP module, K6 a Mobile module (non-web engines);
// - K7 in ExecutionList "Nightly - Lab" whose configuration lacks the TCP Region it uses;
// - K8 in no ExecutionList, using Region (only "Regression - Lab" defines it: the configuration suggestion);
// - K9 a normal TestCase with a RecoveryScenario collection and a CleanUp scenario among its items.
// Login, modules and TCP layout follow workspace.mjs (secret Password TCP on the project root).
export function workspaceConstructs({ appUrl } = {}) {
  const o = {};
  const add = (id, type, name, parent, extra = {}) => {
    o[id] = { id, type, name, parent, children: [], references: {}, attributes: {}, ...extra };
    if (parent) o[parent].children.push(id);
    return o[id];
  };
  const val = (id, parent, attrRef, name, value, mode = "Input") =>
    add(id, "XTestStepValue", name, parent, { references: { moduleAttribute: attrRef }, value, attributes: { Name: name, Value: value, ActionMode: mode, DataType: "String" } });
  const step = (id, parent, name, mod) => add(id, "XTestStep", name, parent, { references: { module: mod } });

  add("P", "TCProject", "Constructs Project", null);
  add("MF", "TCFolder", "Modules", "P");
  add("M-OPEN", "XModule", "OpenUrl", "MF", { attributes: { Engine: "Html" } });
  add("MA-URL", "XModuleAttribute", "Url", "M-OPEN");
  add("M-LOGIN", "XModule", "Login Page", "MF", { attributes: { Engine: "Html", Title: "Login" } });
  add("MA-USER", "XModuleAttribute", "Username", "M-LOGIN", { attributes: { InterfaceType: "TextBox", Id: "user", Tag: "INPUT" } });
  add("MA-PASS", "XModuleAttribute", "Password", "M-LOGIN", { attributes: { InterfaceType: "TextBox", Id: "pass", Tag: "INPUT" } });
  add("MA-LOGIN", "XModuleAttribute", "Log in", "M-LOGIN", { attributes: { InterfaceType: "Button", Tag: "BUTTON", InnerText: "Log in" } });
  add("MA-WELCOME", "XModuleAttribute", "Welcome", "M-LOGIN", { attributes: { Id: "welcome", Tag: "P" } });
  add("M-APPLY", "XModule", "Apply Page", "MF", { attributes: { Engine: "Html" } });
  add("MA-AMOUNT", "XModuleAttribute", "Amount", "M-APPLY", { attributes: { InterfaceType: "TextBox", TestId: "amount", Tag: "INPUT" } });
  add("MA-AGE", "XModuleAttribute", "Age", "M-APPLY", { attributes: { InterfaceType: "TextBox", Id: "age", Tag: "INPUT" } });
  // Table module: table > row > cell, identified in the attributes.
  add("M-TABLE", "XModule", "Applications Table", "MF", { attributes: { Engine: "Html" } });
  add("MA-TABLE", "XModuleAttribute", "Applications", "M-TABLE", { attributes: { InterfaceType: "Table", Id: "applications", Tag: "TABLE" } });
  add("MA-ROW", "XModuleAttribute", "Row", "MA-TABLE", { attributes: { Tag: "TR", ClassName: "application-row" } });
  add("MA-CELL", "XModuleAttribute", "Status", "MA-ROW", { attributes: { Tag: "TD", ClassName: "status" } });
  // API request module (Tosca API Engine).
  add("M-API", "ApiModule", "Create application (POST)", "MF", { attributes: { Engine: "API", IsRequest: "True", Method: "POST", Resource: "/api/applications" } });
  add("MA-RES", "XModuleAttribute", "Resource", "M-API");
  add("MA-HDR", "XModuleAttribute", "Content-Type", "M-API", { attributes: { PathType: "Header" } });
  add("MA-BODY", "XModuleAttribute", "Payload", "M-API", { attributes: { PathType: "Body" } });
  // Non-web engines.
  add("M-SAP", "XModule", "SAP VA01 Create Sales Order", "MF", { attributes: { Engine: "SAP" } });
  add("MA-SAP1", "XModuleAttribute", "Order Type", "M-SAP", { attributes: { RelativeId: "wnd[0]/usr/ctxtVBAK-AUART", InterfaceType: "TextBox" } });
  add("MA-SAP2", "XModuleAttribute", "Continue", "M-SAP", { attributes: { RelativeId: "wnd[0]/tbar[1]/btn[0]", InterfaceType: "Button" } });
  add("M-MOB", "XModule", "Loan App (Android) - Status", "MF", { attributes: { Engine: "Mobile30" } });
  add("MA-MOB1", "XModuleAttribute", "Status label", "M-MOB", { attributes: { ResourceId: "com.example.loan:id/status" } });

  add("LF", "TCFolder", "Library", "P");
  add("B-LOGIN", "ReuseableTestStepBlock", "Login", "LF");
  add("BP-USER", "BusinessParameter", "User", "B-LOGIN", { attributes: { Value: "" } });
  add("BP-PASS", "BusinessParameter", "Password", "B-LOGIN", { attributes: { Value: "" } });
  step("BS-1", "B-LOGIN", "Log in", "M-LOGIN");
  val("BV-1", "BS-1", "MA-USER", "Username", "{PL[User]}");
  val("BV-2", "BS-1", "MA-PASS", "Password", "{PL[Password]}");
  val("BV-3", "BS-1", "MA-LOGIN", "Log in", "{CLICK}");
  val("BV-4", "BS-1", "MA-WELCOME", "Welcome", "Welcome, *", "WaitOn");

  add("TF", "TCFolder", "Constructs", "P");
  const start = (tc) => {
    step(`${tc}-S0`, tc, "Open the app", "M-OPEN");
    val(`${tc}-V0`, `${tc}-S0`, "MA-URL", "Url", "{CP[BaseUrl]}/login.html");
    add(`${tc}-R`, "TestStepFolderReference", "Login", tc, { references: { reusedItem: "B-LOGIN" } });
    add(`${tc}-RU`, "BusinessParameter", "User", `${tc}-R`, { attributes: { Value: "{CP[User]}" } });
    add(`${tc}-RP`, "BusinessParameter", "Password", `${tc}-R`, { attributes: { Value: "{CP[Password]}" } });
  };
  add("K1", "TestCase", "Constructs - Tables - Select a row by constraint", "TF");
  start("K1");
  step("K1-S1", "K1", "Pick the open application", "M-TABLE");
  val("K1-V1", "K1-S1", "MA-TABLE", "Applications", "");
  val("K1-V2", "K1-V1", "MA-ROW", "#2", "X", "Select");
  val("K1-V3", "K1-V2", "MA-CELL", "Status", "Open", "Constraint");

  add("K2", "TestCase", "Constructs - Expressions - CALC in a value", "TF");
  start("K2");
  step("K2-S1", "K2", "Enter the amount", "M-APPLY");
  val("K2-V1", "K2-S1", "MA-AMOUNT", "Amount", "{CALC[1000+500]}");

  add("K3", "TestCase", "Constructs - Expressions - TDS reference", "TF");
  start("K3");
  step("K3-S1", "K3", "Enter the age", "M-APPLY");
  val("K3-V1", "K3-S1", "MA-AGE", "Age", "{TDS[Applicant.Age]}");

  add("K4", "TestCase", "Constructs - API - Create application", "TF");
  step("K4-S1", "K4", "Send the request", "M-API");
  val("K4-V1", "K4-S1", "MA-RES", "Resource", "/api/applications");
  val("K4-V2", "K4-S1", "MA-HDR", "Content-Type", "application/json");
  val("K4-V3", "K4-S1", "MA-BODY", "Payload", "{\"amount\": 1500, \"term\": 24}");

  add("K5", "TestCase", "Constructs - SAP - Create sales order", "TF");
  step("K5-S1", "K5", "Order type", "M-SAP");
  val("K5-V1", "K5-S1", "MA-SAP1", "Order Type", "OR");
  val("K5-V2", "K5-S1", "MA-SAP2", "Continue", "{CLICK}");

  add("K6", "TestCase", "Constructs - Mobile - Status on the phone", "TF");
  step("K6-S1", "K6", "Check status", "M-MOB");
  val("K6-V1", "K6-S1", "MA-MOB1", "Status label", "Approved", "Verify");

  add("K7", "TestCase", "Constructs - Configuration - Region missing in Nightly", "TF");
  start("K7");
  step("K7-S1", "K7", "Enter the amount", "M-APPLY");
  val("K7-V1", "K7-S1", "MA-AMOUNT", "Amount", "{CP[Region]}");

  add("K8", "TestCase", "Constructs - Configuration - Not in any list", "TF");
  start("K8");
  step("K8-S1", "K8", "Enter the amount", "M-APPLY");
  val("K8-V1", "K8-S1", "MA-AMOUNT", "Amount", "{CP[Region]}");

  add("K9", "TestCase", "Constructs - Recovery - Login with recovery and cleanup", "TF");
  start("K9");
  add("K9-RC", "RecoveryScenarioCollection", "Recovery scenarios", "K9");
  add("K9-RS", "RecoveryScenario", "Close unexpected dialog", "K9-RC", { attributes: { RetryLevel: "TestStep" } });
  step("K9-RS1", "K9-RS", "Click OK on the dialog", "M-LOGIN");
  val("K9-RSV", "K9-RS1", "MA-LOGIN", "Log in", "{CLICK}");
  add("K9-CU", "CleanUpScenario", "Reset the session", "K9");
  step("K9-CU1", "K9-CU", "Reopen the login page", "M-OPEN");
  val("K9-CUV", "K9-CU1", "MA-URL", "Url", "{CP[BaseUrl]}/login.html?cleanup=1");
  step("K9-S1", "K9", "Check the welcome text", "M-LOGIN");
  val("K9-V1", "K9-S1", "MA-WELCOME", "Welcome", "Welcome, demo", "Verify");

  add("EF", "ExecutionListFolder", "Execution", "P");
  add("EL1", "ExecutionList", "Regression - Lab", "EF");
  ["K1", "K2", "K3", "K4", "K5", "K6", "K9"].forEach((tc, i) => add(`EE1-${i}`, "ExecutionEntry", o[tc].name, "EL1", { references: { testCase: tc } }));
  add("EL2", "ExecutionList", "Nightly - Lab", "EF");
  add("EE2-0", "ExecutionEntry", o.K7.name, "EL2", { references: { testCase: "K7" } });

  const tcps = {
    P: [{ name: "BaseUrl", value: "http://wrong.invalid", valueType: "String" }, { name: "User", value: "demo", valueType: "String" }, { name: "Password", value: "s3cret-demo", valueType: "Password" }],
    EL1: [{ name: "BaseUrl", value: appUrl, valueType: "String" }, { name: "Region", value: "1500", valueType: "String" }],
    EL2: [{ name: "BaseUrl", value: appUrl, valueType: "String" }],
    TF: [{ name: "BaseUrl", value: appUrl, valueType: "String" }],
  };
  const path = (id) => (o[id].parent ? `${path(o[id].parent)}/${o[id].name}` : `/${o[id].name}`);
  for (const id of Object.keys(o)) o[id].nodePath = path(id);
  return { objects: o, tcps, root: "P", workspace: { id: "WS-3", name: "Constructs Demo", path: "C:\\ws\\constructs.tws", mode: "single", projectRootId: "P", currentUserId: "U1", repositoryDbType: null } };
}
