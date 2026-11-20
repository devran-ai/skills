// A representative Tosca workspace for offline tests: login through a reusable block with business
// parameters, TCPs inherited from the project root and overridden per ExecutionList, a secret TCP,
// Template data rows, Verify (exact, wildcard, property), Buffer, a disabled step, a condition, a manual TestCase.
export function workspace({ appUrl, ages = [17, 18, 30] } = {}) {
  const o = {};
  const add = (id, type, name, parent, extra = {}) => {
    o[id] = { id, type, name, parent, children: [], references: {}, attributes: {}, ...extra };
    if (parent) o[parent].children.push(id);
    return o[id];
  };
  const val = (id, parent, attrRef, name, value, mode = "Input", more = {}) =>
    add(id, "XTestStepValue", name, parent, { references: { moduleAttribute: attrRef }, value, attributes: { Name: name, Value: value, ActionMode: mode, DataType: more.DataType ?? "String", ...(more.Operator ? { Operator: more.Operator } : {}), ...(more.ActionProperty ? { ActionProperty: more.ActionProperty } : {}), ...(more.Disabled ? { Disabled: "True" } : {}), ...(more.Condition ? { Condition: more.Condition } : {}) } });

  add("P", "TCProject", "Loan Project", null);
  add("MF", "TCFolder", "Modules", "P");
  // Standard module
  add("M-OPEN", "XModule", "OpenUrl", "MF", { attributes: { Engine: "Html" } });
  add("MA-URL", "XModuleAttribute", "Url", "M-OPEN");
  // Login page: identification in attributes
  add("M-LOGIN", "XModule", "Login Page", "MF", { attributes: { Engine: "Html", Title: "Login" } });
  add("MA-USER", "XModuleAttribute", "Username", "M-LOGIN", { attributes: { InterfaceType: "TextBox", Id: "user", Tag: "INPUT" } });
  add("MA-PASS", "XModuleAttribute", "Password", "M-LOGIN", { attributes: { InterfaceType: "TextBox", Id: "pass", Tag: "INPUT" } });
  add("MA-LOGIN", "XModuleAttribute", "Log in", "M-LOGIN", { attributes: { InterfaceType: "Button", Tag: "BUTTON", InnerText: "Log in" } });
  add("MA-WELCOME", "XModuleAttribute", "Welcome", "M-LOGIN", { attributes: { Id: "welcome", Tag: "P" } });
  // Apply page: identification only in the serialised automation object
  add("M-APPLY", "XModule", "Apply Page", "MF", { attributes: { Engine: "Html" }, automation: { Name: "Apply Page", Params: [{ Name: "Title", Value: "Apply" }], Attributes: [
    { Name: "Amount", Params: [{ Name: "TestId", Value: "amount" }, { Name: "Tag", Value: "INPUT" }] },
    { Name: "Term", Params: [{ Name: "Id", Value: "term" }, { Name: "Tag", Value: "SELECT" }] },
    { Name: "Age", Params: [{ Name: "Id", Value: "age" }, { Name: "Tag", Value: "INPUT" }] },
    { Name: "Apply", Params: [{ Name: "Tag", Value: "BUTTON" }, { Name: "InnerText", Value: "Apply" }] },
  ] } });
  add("MA-AMOUNT", "XModuleAttribute", "Amount", "M-APPLY", { attributes: { InterfaceType: "TextBox" } });
  add("MA-TERM", "XModuleAttribute", "Term", "M-APPLY", { attributes: { InterfaceType: "ComboBox" } });
  add("MA-AGE", "XModuleAttribute", "Age", "M-APPLY", { attributes: { InterfaceType: "TextBox" } });
  add("MA-APPLY", "XModuleAttribute", "Apply", "M-APPLY", { attributes: { InterfaceType: "Button" } });
  // Result page
  add("M-RESULT", "XModule", "Result Page", "MF", { attributes: { Engine: "Html" } });
  add("MA-STATUS", "XModuleAttribute", "Status", "M-RESULT", { attributes: { CssSelector: "[data-testid=\"status\"]" } });
  add("MA-REF", "XModuleAttribute", "Reference", "M-RESULT", { attributes: { Id: "ref" } });
  add("MA-ECHO", "XModuleAttribute", "Reference echo", "M-RESULT", { attributes: { Id: "echo" } });
  add("MA-MSG", "XModuleAttribute", "Message", "M-RESULT", { attributes: { CssSelector: "#msg" } });
  add("MA-HINT", "XModuleAttribute", "Hint", "M-RESULT", { attributes: { Id: "hint" } });

  // Reusable block with business parameters
  add("LF", "TCFolder", "Library", "P");
  add("B-LOGIN", "ReuseableTestStepBlock", "Login", "LF");
  add("BP-USER", "BusinessParameter", "User", "B-LOGIN", { attributes: { Value: "" } });
  add("BP-PASS", "BusinessParameter", "Password", "B-LOGIN", { attributes: { Value: "" } });
  add("BS-1", "XTestStep", "Log in", "B-LOGIN", { references: { module: "M-LOGIN" } });
  val("BV-1", "BS-1", "MA-USER", "Username", "{PL[User]}");
  val("BV-2", "BS-1", "MA-PASS", "Password", "{PL[Password]}", "Input", { DataType: "String" });
  val("BV-3", "BS-1", "MA-LOGIN", "Log in", "{CLICK}");
  val("BV-4", "BS-1", "MA-WELCOME", "Welcome", "Welcome, *", "WaitOn");

  add("TF", "TCFolder", "Loan application", "P");
  // TC1: happy path
  add("TC1", "TestCase", "Apply for a loan - approved", "TF", { attributes: { TestCaseWorkState: "COMPLETED" } });
  add("S1", "XTestStep", "Open the app", "TC1", { references: { module: "M-OPEN" } });
  val("V1", "S1", "MA-URL", "Url", "{CP[BaseUrl]}/login.html");
  add("R1", "TestStepFolderReference", "Login", "TC1", { references: { reusedItem: "B-LOGIN" } });
  add("R1-U", "BusinessParameter", "User", "R1", { attributes: { Value: "{CP[User]}" } });
  add("R1-P", "BusinessParameter", "Password", "R1", { attributes: { Value: "{CP[Password]}" } });
  add("S2", "XTestStep", "Apply", "TC1", { references: { module: "M-APPLY" } });
  val("V2", "S2", "MA-AMOUNT", "Amount", "1500");
  val("V3", "S2", "MA-TERM", "Term", "24 months");
  val("V4", "S2", "MA-AGE", "Age", "30");
  val("V5", "S2", "MA-APPLY", "Apply", "X");
  add("S3", "XTestStep", "Check the result", "TC1", { references: { module: "M-RESULT" } });
  val("V6", "S3", "MA-STATUS", "Status", "Approved", "Verify");
  val("V7", "S3", "MA-REF", "Reference", "ref", "Buffer");
  val("V8", "S3", "MA-ECHO", "Reference echo", "{B[ref]}", "Verify");
  val("V9", "S3", "MA-MSG", "Message", "Your loan of * is approved", "Verify");
  val("V10", "S3", "MA-HINT", "Hint", "False", "Verify", { ActionProperty: "Visible" });
  add("S4", "XTestStep", "Old check (disabled)", "TC1", { references: { module: "M-RESULT" }, attributes: { Disabled: "True" } });
  val("V11", "S4", "MA-STATUS", "Status", "Pending", "Verify");

  // Template rows (eligibility)
  add("TI", "TemplateInstance", "Eligibility by age", "TF", { references: { template: "TPL" } });
  const expected = (a) => (a >= 18 ? "Approved" : "Rejected");
  ages.forEach((age, i) => {
    const id = `TR${i + 1}`;
    add(id, "TestCase", `TC002.0${i + 1}`, "TI");
    add(`${id}-S1`, "XTestStep", "Open the app", id, { references: { module: "M-OPEN" } });
    val(`${id}-V1`, `${id}-S1`, "MA-URL", "Url", "{CP[BaseUrl]}/login.html");
    add(`${id}-R`, "TestStepFolderReference", "Login", id, { references: { reusedItem: "B-LOGIN" } });
    add(`${id}-RU`, "BusinessParameter", "User", `${id}-R`, { attributes: { Value: "{CP[User]}" } });
    add(`${id}-RP`, "BusinessParameter", "Password", `${id}-R`, { attributes: { Value: "{CP[Password]}" } });
    add(`${id}-S2`, "XTestStep", "Apply", id, { references: { module: "M-APPLY" } });
    val(`${id}-V2`, `${id}-S2`, "MA-AMOUNT", "Amount", "1000");
    val(`${id}-V3`, `${id}-S2`, "MA-TERM", "Term", "12 months");
    val(`${id}-V4`, `${id}-S2`, "MA-AGE", "Age", String(age));
    val(`${id}-V5`, `${id}-S2`, "MA-APPLY", "Apply", "X");
    add(`${id}-S3`, "XTestStep", "Check the result", id, { references: { module: "M-RESULT" } });
    val(`${id}-V6`, `${id}-S3`, "MA-STATUS", "Status", expected(age), "Verify");
  });

  // Manual TestCase and one with a condition (stays unresolved, does not stop the others)
  add("TCM", "TestCase", "Manual review by underwriter", "TF", { attributes: { AutomationDegree: "Manual" } });
  add("TCC", "TestCase", "Apply with conditional hint", "TF");
  add("C1", "XTestStep", "Open the app", "TCC", { references: { module: "M-OPEN" } });
  val("C1V", "C1", "MA-URL", "Url", "{CP[BaseUrl]}/login.html");
  add("C2", "XTestStep", "Close hint if shown", "TCC", { references: { module: "M-RESULT" }, attributes: { Condition: "Hint.Visible == True" } });
  val("C2V", "C2", "MA-HINT", "Hint", "{CLICK}");

  // Execution lists with configurations
  add("EF", "ExecutionListFolder", "Execution", "P");
  add("EL1", "ExecutionList", "Regression - Lab", "EF");
  add("EE1", "ExecutionEntry", "Apply for a loan - approved", "EL1", { references: { testCase: "TC1" } });
  ages.forEach((_, i) => add(`EE${i + 2}`, "ExecutionEntry", `TC002.0${i + 1}`, "EL1", { references: { testCase: `TR${i + 1}` } }));
  add("EE9", "ExecutionEntry", "Apply with conditional hint", "EL1", { references: { testCase: "TCC" } });
  add("EL2", "ExecutionList", "Smoke - Lab", "EF");
  add("EE10", "ExecutionEntry", "Apply for a loan - approved", "EL2", { references: { testCase: "TC1" } });

  const tcps = {
    P: [{ name: "BaseUrl", value: "http://wrong.invalid", valueType: "String" }, { name: "User", value: "demo", valueType: "String" }, { name: "Password", value: "s3cret-demo", valueType: "Password" }],
    EL1: [{ name: "BaseUrl", value: appUrl, valueType: "String" }],
    EL2: [{ name: "BaseUrl", value: appUrl, valueType: "String" }],
    TF: [{ name: "BaseUrl", value: appUrl, valueType: "String" }],
  };

  // nodePaths
  const path = (id) => (o[id].parent ? `${path(o[id].parent)}/${o[id].name}` : `/${o[id].name}`);
  for (const id of Object.keys(o)) o[id].nodePath = path(id);
  return { objects: o, tcps, root: "P", workspace: { id: "WS-1", name: "Loan Demo", path: "C:\\ws\\loan.tws", mode: "single", projectRootId: "P", currentUserId: "U1", repositoryDbType: null } };
}
