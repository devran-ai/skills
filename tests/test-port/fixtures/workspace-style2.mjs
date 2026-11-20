// A second Tosca workspace in a deliberately different style from workspace.mjs, for the insurance-claim app in
// app2.mjs (Dutch labels). Differences on purpose:
// - folders 3 levels deep (Tests/Claims/Particulier, Modules/Web/Schade, Bibliotheek/Blokken/Algemeen);
// - module and attribute names with spaces and special characters ("Schade - Claim: Formulier (v2) #1", "Bedrag (€)");
// - identification by Name, ClassName and InnerText (no Id), read from three places: module attribute attributes,
//   the serialised automation object, and XParam child objects;
// - nested reusable blocks: "Aanmelden" reuses "Portaal openen"; "Claim vastleggen" reuses "Schaderegel toevoegen"
//   and passes its own business parameters on ({PL[Regel]} -> {PL[Omschrijving]}: two levels);
// - a buffer set in one step and verified two steps later on another page;
// - a TemplateInstance with 4 data rows; two ExecutionLists whose configurations override project TCPs differently;
// - a disabled TestCase and one with an unsupported {XL} expression.
// cssFallback: true adds a CssSelector next to ClassName/InnerText identification (a control variant that isolates
// the identification rules from the rest of the chain). The technical Name "remark_text" never gets a fallback.
export function workspaceStyle2({ appUrl, cssFallback = false } = {}) {
  const o = {};
  const add = (id, type, name, parent, extra = {}) => {
    o[id] = { id, type, name, parent, children: [], references: {}, attributes: {}, ...extra };
    if (parent) o[parent].children.push(id);
    return o[id];
  };
  const val = (id, parent, attrRef, name, value, mode = "Input", more = {}) =>
    add(id, "XTestStepValue", name, parent, { references: { moduleAttribute: attrRef }, value, attributes: { Name: name, Value: value, ActionMode: mode, DataType: "String", ...(more.ActionProperty ? { ActionProperty: more.ActionProperty } : {}) } });
  const step = (id, parent, name, mod) => add(id, "XTestStep", name, parent, { references: { module: mod } });
  const reuse = (id, parent, name, block, params) => {
    add(id, "TestStepFolderReference", name, parent, { references: { reusedItem: block } });
    Object.entries(params).forEach(([k, v], i) => add(`${id}-P${i}`, "BusinessParameter", k, id, { attributes: { Value: v } }));
  };
  const css = (sel) => (cssFallback ? { CssSelector: sel } : {});

  add("P", "TCProject", "Schade Project", null);
  // Modules, three levels deep.
  add("MF", "TCFolder", "Modules", "P");
  add("MF2", "TCFolder", "Web", "MF");
  add("MF3", "TCFolder", "Schade", "MF2");
  add("M-URL", "XModule", "Standaard: Open URL (browser)", "MF3", { attributes: { Engine: "Html" } });
  add("MA-URL", "XModuleAttribute", "Url", "M-URL");

  // Login: identification in the module attributes' own attributes.
  add("M-INL", "XModule", "Inloggen – Portaal (NL)", "MF3", { attributes: { Engine: "Html", Title: "Inloggen" } });
  add("MA-IKOP", "XModuleAttribute", "Kop", "M-INL", { attributes: { Tag: "H1", InnerText: "Inloggen", ...css("h1") } });
  add("MA-GEBR", "XModuleAttribute", "Gebruikersnaam", "M-INL", { attributes: { InterfaceType: "TextBox", Tag: "INPUT" } });
  add("MA-WW", "XModuleAttribute", "Wachtwoord", "M-INL", { attributes: { InterfaceType: "TextBox", Tag: "INPUT", Type: "password" } });
  add("MA-AANM", "XModuleAttribute", "Aanmelden", "M-INL", { attributes: { InterfaceType: "Button", Tag: "BUTTON", InnerText: "Aanmelden" } });
  // The technical name of the two input fields is a Tosca XParam (as XScan stores it); the record's own Name is only
  // the display name and is never used to identify an element.
  for (const [attrId, tech] of [["MA-GEBR", "Gebruikersnaam"], ["MA-WW", "Wachtwoord"]]) add(`${attrId}-XN`, "XParam", "Name", attrId, { attributes: { Value: tech } });

  // Claim form: identification only in the serialised automation object.
  const claimAttrs = [
    ["MA-WELKOM", "Welkom", null, [["Tag", "P"], ["ClassName", "welkom"], ...(cssFallback ? [["CssSelector", "p.welkom"]] : [])]],
    ["MA-CKOP", "Kop", null, [["Tag", "H1"], ["InnerText", "Schademelding"], ...(cssFallback ? [["CssSelector", "h1"]] : [])]],
    ["MA-POLIS", "Polisnummer", "TextBox", [["Tag", "INPUT"], ["Name", "Polisnummer"]]],
    ["MA-SOORT", "Soort schade", "ComboBox", [["Tag", "SELECT"], ["Name", "Soort schade"]]],
    ["MA-OMS", "Omschrijving", "TextBox", [["Tag", "INPUT"], ["Name", "Omschrijving"]]],
    ["MA-BEDRAG", "Bedrag (€)", "TextBox", [["Tag", "INPUT"], ["Name", "Bedrag (€)"]]],
    ["MA-REGEL", "Regel toevoegen", "Button", [["Tag", "BUTTON"], ["InnerText", "Regel toevoegen"]]],
    ["MA-TOTAAL", "Totaal", null, [["Tag", "SPAN"], ["ClassName", "totaal"], ...(cssFallback ? [["CssSelector", "span.totaal"]] : [])]],
    ["MA-OPM", "Opmerking", "TextBox", [["Tag", "INPUT"], ["Name", "remark_text"]]],
    ["MA-INDIENEN", "Claim indienen", "Button", [["Tag", "BUTTON"], ["InnerText", "Claim indienen"]]],
    ["MA-FOUT", "Foutmelding", null, [["Tag", "P"], ["ClassName", "foutmelding"], ...(cssFallback ? [["CssSelector", "p.foutmelding"]] : [])]],
  ];
  add("M-CLAIM", "XModule", "Schade - Claim: Formulier (v2) #1", "MF3", { attributes: { Engine: "Html" }, automation: { Name: "Schade - Claim: Formulier (v2) #1", Params: [{ Name: "Title", Value: "Schademelding" }], Attributes: claimAttrs.map(([, name, , params]) => ({ Name: name, Params: params.map(([n, v]) => ({ Name: n, Value: v })) })) } });
  for (const [id, name, it] of claimAttrs) add(id, "XModuleAttribute", name, "M-CLAIM", { attributes: it ? { InterfaceType: it } : {} });

  // Confirmation: identification in XParam child objects of each module attribute.
  add("M-BEV", "XModule", "Bevestiging & Status", "MF3", { attributes: { Engine: "Html" } });
  const xparams = (attrId, params) => params.forEach(([n, v], i) => add(`${attrId}-X${i}`, "XParam", n, attrId, { attributes: { Value: v } }));
  for (const [id, name, tag, cls, text] of [
    ["MA-NR", "Claimnummer", "SPAN", "claimnummer"], ["MA-STATUS", "Status", "SPAN", "claimstatus"], ["MA-BTOT", "Totaal", "SPAN", "claimtotaal"],
    ["MA-BOPM", "Opmerking", "SPAN", "opmerking"], ["MA-BERICHT", "Bericht", "P", "bericht"], ["MA-OVZ", "Naar overzicht", "A", null, "Naar overzicht"],
  ]) {
    add(id, "XModuleAttribute", name, "M-BEV", { attributes: tag === "A" ? { InterfaceType: "Link" } : {} });
    xparams(id, [["Tag", tag], ...(cls ? [["ClassName", cls]] : []), ...(text ? [["InnerText", text]] : []), ...(cssFallback && cls ? [["CssSelector", `${tag.toLowerCase()}.${cls}`]] : [])]);
  }

  // Overview: identification in the attributes again.
  add("M-OVZ", "XModule", "Overzicht/Laatste claim", "MF3", { attributes: { Engine: "Html" } });
  add("MA-OKOP", "XModuleAttribute", "Kop", "M-OVZ", { attributes: { Tag: "H1", InnerText: "Overzicht", ...css("h1") } });
  add("MA-LAATSTE", "XModuleAttribute", "Laatste claim", "M-OVZ", { attributes: { Tag: "SPAN", ClassName: "laatste-claim", ...css("span.laatste-claim") } });

  // Reusable blocks, three levels deep, nested.
  add("LF", "TCFolder", "Bibliotheek", "P");
  add("LF2", "TCFolder", "Blokken", "LF");
  add("LF3", "TCFolder", "Algemeen", "LF2");
  add("B-OPEN", "ReuseableTestStepBlock", "Portaal openen", "LF3");
  add("B-OPEN-P", "BusinessParameter", "Adres", "B-OPEN", { attributes: { Value: "" } });
  step("B-OPEN-S1", "B-OPEN", "Startpagina openen", "M-URL");
  val("B-OPEN-V1", "B-OPEN-S1", "MA-URL", "Url", "{PL[Adres]}/inloggen.html");
  step("B-OPEN-S2", "B-OPEN", "Wachten op inlogpagina", "M-INL");
  val("B-OPEN-V2", "B-OPEN-S2", "MA-IKOP", "Kop", "Inloggen", "WaitOn");

  add("B-LOGIN", "ReuseableTestStepBlock", "Aanmelden", "LF3");
  add("B-LOGIN-P1", "BusinessParameter", "Gebruiker", "B-LOGIN", { attributes: { Value: "" } });
  add("B-LOGIN-P2", "BusinessParameter", "Wachtwoord", "B-LOGIN", { attributes: { Value: "" } });
  reuse("B-LOGIN-R", "B-LOGIN", "Portaal openen", "B-OPEN", { Adres: "{CP[BasisUrl]}" });
  step("B-LOGIN-S", "B-LOGIN", "Gegevens invullen", "M-INL");
  val("B-LOGIN-V1", "B-LOGIN-S", "MA-GEBR", "Gebruikersnaam", "{PL[Gebruiker]}");
  val("B-LOGIN-V2", "B-LOGIN-S", "MA-WW", "Wachtwoord", "{PL[Wachtwoord]}");
  val("B-LOGIN-V3", "B-LOGIN-S", "MA-AANM", "Aanmelden", "{CLICK}");

  add("B-REGEL", "ReuseableTestStepBlock", "Schaderegel toevoegen", "LF3");
  add("B-REGEL-P1", "BusinessParameter", "Omschrijving", "B-REGEL", { attributes: { Value: "" } });
  add("B-REGEL-P2", "BusinessParameter", "Bedrag", "B-REGEL", { attributes: { Value: "" } });
  step("B-REGEL-S", "B-REGEL", "Regel invullen", "M-CLAIM");
  val("B-REGEL-V1", "B-REGEL-S", "MA-OMS", "Omschrijving", "{PL[Omschrijving]}");
  val("B-REGEL-V2", "B-REGEL-S", "MA-BEDRAG", "Bedrag (€)", "{PL[Bedrag]}");
  val("B-REGEL-V3", "B-REGEL-S", "MA-REGEL", "Regel toevoegen", "X");

  add("B-VAST", "ReuseableTestStepBlock", "Claim vastleggen", "LF3");
  add("B-VAST-P1", "BusinessParameter", "Polis", "B-VAST", { attributes: { Value: "" } });
  add("B-VAST-P2", "BusinessParameter", "Regel", "B-VAST", { attributes: { Value: "" } });
  add("B-VAST-P3", "BusinessParameter", "RegelBedrag", "B-VAST", { attributes: { Value: "" } });
  step("B-VAST-S1", "B-VAST", "Polis invullen", "M-CLAIM");
  val("B-VAST-V1", "B-VAST-S1", "MA-POLIS", "Polisnummer", "{PL[Polis]}");
  reuse("B-VAST-R", "B-VAST", "Schaderegel toevoegen", "B-REGEL", { Omschrijving: "{PL[Regel]}", Bedrag: "{PL[RegelBedrag]}" });
  step("B-VAST-S2", "B-VAST", "Indienen", "M-CLAIM");
  val("B-VAST-V2", "B-VAST-S2", "MA-INDIENEN", "Claim indienen", "X");

  // TestCases, three folder levels deep.
  add("TF", "TCFolder", "Tests", "P");
  add("TF2", "TCFolder", "Claims", "TF");
  add("TF3", "TCFolder", "Particulier", "TF2");
  const login = (id, parent) => reuse(id, parent, "Aanmelden", "B-LOGIN", { Gebruiker: "{CP[Gebruiker]}", Wachtwoord: "{CP[Wachtwoord]}" });

  // TC-A: two lines, total, buffer across steps and pages, both configurations.
  add("TCA", "TestCase", "Schade - Indienen - Claim met twee regels", "TF3", { attributes: { TestCaseWorkState: "COMPLETED" } });
  login("TCA-R1", "TCA");
  step("TCA-S1", "TCA", "Welkom controleren", "M-CLAIM");
  val("TCA-V1", "TCA-S1", "MA-WELKOM", "Welkom", "Welkom, {CP[Gebruiker]}", "Verify");
  val("TCA-V2", "TCA-S1", "MA-CKOP", "Kop", "Schademelding", "Verify");
  step("TCA-S2", "TCA", "Claimgegevens", "M-CLAIM");
  val("TCA-V3", "TCA-S2", "MA-POLIS", "Polisnummer", "POL-778899");
  val("TCA-V4", "TCA-S2", "MA-SOORT", "Soort schade", "Waterschade");
  reuse("TCA-R2", "TCA", "Schaderegel toevoegen", "B-REGEL", { Omschrijving: "Lekkage keuken", Bedrag: "200.00" });
  reuse("TCA-R3", "TCA", "Schaderegel toevoegen", "B-REGEL", { Omschrijving: "Ruit badkamer", Bedrag: "150.00" });
  step("TCA-S3", "TCA", "Totaal en indienen", "M-CLAIM");
  val("TCA-V5", "TCA-S3", "MA-TOTAAL", "Totaal", "350.00", "Verify");
  val("TCA-V6", "TCA-S3", "MA-FOUT", "Foutmelding", "False", "Verify", { ActionProperty: "Visible" });
  val("TCA-V7", "TCA-S3", "MA-INDIENEN", "Claim indienen", "X");
  step("TCA-S4", "TCA", "Bevestiging lezen", "M-BEV");
  val("TCA-V8", "TCA-S4", "MA-NR", "Claimnummer", "SCH-*", "WaitOn");
  val("TCA-V9", "TCA-S4", "MA-NR", "Claimnummer", "Claimnummer", "Buffer");
  val("TCA-V10", "TCA-S4", "MA-STATUS", "Status", "Goedgekeurd", "Verify");
  val("TCA-V11", "TCA-S4", "MA-BERICHT", "Bericht", "Uw claim * is ontvangen", "Verify");
  step("TCA-S5", "TCA", "Naar het overzicht", "M-BEV");
  val("TCA-V12", "TCA-S5", "MA-OVZ", "Naar overzicht", "{CLICK}");
  step("TCA-S6", "TCA", "Overzicht controleren", "M-OVZ");
  val("TCA-V13", "TCA-S6", "MA-OKOP", "Kop", "Overzicht", "WaitOn");
  val("TCA-V14", "TCA-S6", "MA-LAATSTE", "Laatste claim", "{B[Claimnummer]}", "Verify");

  // Template rows: status by claimed amount (4 rows, same structure).
  add("TF4", "TCFolder", "Beoordeling", "TF3");
  add("TI", "TemplateInstance", "Claimbeoordeling op bedrag", "TF4", { references: { template: "TPL" } });
  const rows = [["250.00", "Goedgekeurd"], ["1000.00", "Goedgekeurd"], ["4999.99", "In behandeling"], ["7500.00", "Afgewezen"]];
  rows.forEach(([bedrag, status], i) => {
    const id = `TR${i + 1}`;
    add(id, "TestCase", `TC010.0${i + 1} Beoordeling_${["Laag", "Grens", "Midden", "Hoog"][i]}`, "TI");
    login(`${id}-R1`, id);
    step(`${id}-S1`, id, "Claimgegevens", "M-CLAIM");
    val(`${id}-V1`, `${id}-S1`, "MA-POLIS", "Polisnummer", `POL-1000${i + 1}`);
    val(`${id}-V2`, `${id}-S1`, "MA-SOORT", "Soort schade", "Inbraak");
    reuse(`${id}-R2`, id, "Schaderegel toevoegen", "B-REGEL", { Omschrijving: "Fiets", Bedrag: bedrag });
    step(`${id}-S2`, id, "Indienen", "M-CLAIM");
    val(`${id}-V3`, `${id}-S2`, "MA-INDIENEN", "Claim indienen", "X");
    step(`${id}-S3`, id, "Beoordeling controleren", "M-BEV");
    val(`${id}-V4`, `${id}-S3`, "MA-STATUS", "Status", status, "WaitOn");
    val(`${id}-V5`, `${id}-S3`, "MA-BTOT", "Totaal", bedrag, "Verify");
  });

  // TC-N: business parameters through two block levels.
  add("TCN", "TestCase", "Schade - Indienen - Geneste parameters", "TF3");
  login("TCN-R1", "TCN");
  reuse("TCN-R2", "TCN", "Claim vastleggen", "B-VAST", { Polis: "POL-555", Regel: "Deur beschadigd", RegelBedrag: "999.00" });
  step("TCN-S1", "TCN", "Bevestiging controleren", "M-BEV");
  val("TCN-V1", "TCN-S1", "MA-STATUS", "Status", "Goedgekeurd", "WaitOn");
  val("TCN-V2", "TCN-S1", "MA-BTOT", "Totaal", "999.00", "Verify");

  // TC-O: the technical Name "remark_text" differs from the Tosca attribute name "Opmerking".
  add("TCO", "TestCase", "Schade - Indienen - Opmerking via technische naam", "TF3");
  login("TCO-R1", "TCO");
  step("TCO-S1", "TCO", "Standaardopmerking controleren", "M-CLAIM");
  val("TCO-V1", "TCO-S1", "MA-CKOP", "Kop", "Schademelding", "WaitOn");
  val("TCO-V2", "TCO-S1", "MA-OPM", "Opmerking", "Geen opmerking", "Verify");

  // Disabled TestCase and one with an unsupported expression.
  add("TCD", "TestCase", "Oude claimflow (uitgeschakeld)", "TF3", { attributes: { Disabled: "True" } });
  login("TCD-R1", "TCD");
  add("TCX", "TestCase", "Schade - Overzicht - Polis uit Excel", "TF3");
  login("TCX-R1", "TCX");
  step("TCX-S1", "TCX", "Polis uit bestand", "M-CLAIM");
  val("TCX-V1", "TCX-S1", "MA-POLIS", "Polisnummer", "{XL[Claims.xlsx][Polissen][A2]}");

  // ExecutionLists in a nested folder, with different configurations.
  add("EF", "ExecutionListFolder", "Uitvoering", "P");
  add("EF2", "ExecutionListFolder", "Lijsten", "EF");
  add("EL1", "ExecutionList", "Regressie – Test", "EF2");
  ["TCA", "TR1", "TR2", "TR3", "TR4", "TCN", "TCO", "TCD"].forEach((tc, i) => add(`EE1-${i}`, "ExecutionEntry", o[tc].name, "EL1", { references: { testCase: tc } }));
  add("EL2", "ExecutionList", "Rook - Acceptatie", "EF2");
  ["TCA", "TCX"].forEach((tc, i) => add(`EE2-${i}`, "ExecutionEntry", o[tc].name, "EL2", { references: { testCase: tc } }));

  const tcps = {
    P: [{ name: "BasisUrl", value: "http://onjuist.invalid", valueType: "String" }, { name: "Gebruiker", value: "niemand", valueType: "String" }, { name: "Wachtwoord", value: "geheim-123", valueType: "Password" }],
    EL1: [{ name: "BasisUrl", value: appUrl, valueType: "String" }, { name: "Gebruiker", value: "tester", valueType: "String" }],
    EL2: [{ name: "BasisUrl", value: appUrl, valueType: "String" }, { name: "Gebruiker", value: "acceptant", valueType: "String" }],
  };
  const path = (id) => (o[id].parent ? `${path(o[id].parent)}/${o[id].name}` : `/${o[id].name}`);
  for (const id of Object.keys(o)) o[id].nodePath = path(id);
  return { objects: o, tcps, root: "P", workspace: { id: "WS-2", name: "Schade Demo", path: "C:\\ws\\schade.tws", mode: "single", projectRootId: "P", currentUserId: "U2", repositoryDbType: null } };
}
