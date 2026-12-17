# Infinity Studio '26: click paths for steps the user performs

Read this before you tell the user where to click in Pega. Most work needs no click path: you read and write through the tools. This file is for the steps that stay with the user (an operator, an access group, a Studio-only setting).

## Rule

1. **Never give a Studio path from memory.** App Studio and Dev Studio paths do not carry over: Infinity Studio '26 replaces both, and the same icon can open a different panel (the people icon opens Personas, not Users). A path you remember from earlier versions is wrong until a source for the installed version says otherwise.
2. **Find out the version first.** Read the Studio header or `get-application`; do not assume. This file covers '26.1.x. For 25.1 and 24.2 the user may really be in App Studio or Dev Studio: say that you have no verified path for that version and name the goal instead.
3. **Pick the source, in this order:**
   - The live screen, when the session has a browser or computer tool: look at the current screen and give the path from what is there. Looking needs no permission.
   - The table below, for '26.1.x: give the whole path in one message and label it `observed on '26.1.2, 2026-12-17`.
   - Neither: say the path is not verified, name the goal ("create an operator"), and ask the user what the menu shows. Do not fill the gap with a guess.
4. **One message, not a quiz.** A verified path goes out whole. Go screen by screen (one step, then wait for the user to say what they see) only when the path is unverified, or when the user reports that the screen differs from what you described.
5. **Do the step yourself when you can.** If a tool or a signed-in browser can do it, do it and report it. Hand over only what is the user's: operators, access groups and access records are asked about first, as in `work-and-results.md`.

## Paths observed in the lab

Source: the owner's lab session on Infinity '26.1.2 (Constellation application), 2026-12-17, read on screen. Not from Pega's documentation. Treat each row as `observed` and re-check it when the version is not '26.1.2'.

| Goal | Path | Notes |
|---|---|---|
| Create an operator | Configure > Org & Security > Organization > Operators > New... | Opens "Create Operator ID". Fields: Operator ID short description, Operator ID. Button: "Create and open". |
| See personas | The people icon in the left menu | Opens the Personas panel (each persona shows a user count). Its Access tab lists Case Types, Data Objects and Configuration sets. It is not a place to create operators. |
| Personas panel menu | More menu in the Personas panel | Refresh, View Personas, View Organization, View Authentication. |
| Org & Security submenu | Configure > Org & Security | Organization (Operators, Organizational Chart), Access Manager, Authentication, Authorization, Tools, SCIM 2.0. |
| Case-wide actions of a case type | Case type > Workflow tab > Optional actions > Case-wide actions > User actions | Edit details, Change stage, Reopen. Each has "Allow when case is resolved" and "Visible" (Always, When Rule or Expression) with a free-text When name. |
| Visibility of a field in a view | Case type > UX > Other Views > the view > the field's gear > Configure Field > Conditions > Visibility | Always or When Rule, plus a "Visibility When" picker. In the lab the picker did not list a When rule defined in a branch on the case class. The field was set through `update-rule` instead, with `@W <When>` in `pyContent` or `pxViewMetadata` and the `$whens` object form. Check the read-back. |

## Adding to this file

Add a row only after it was seen on screen for a named version and date. Keep the wording of the menu items as the screen shows them. When Pega's own documentation for the version names the path, cite the page in `sources.md` and mark the row `documented`.
