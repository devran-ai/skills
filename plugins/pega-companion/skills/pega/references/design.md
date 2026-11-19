# Design

Turns a business need into a Pega design that can be built and tested. Output: the business outcome, the case lifecycle and testable acceptance criteria. A design-only request writes nothing; a build request continues into development (development.md).

## Rules
1. **Outcomes first.** Start from the business outcome and value, then the Microjourney (express-practices.md).
2. **Testable criteria.** Every story gets acceptance criteria with an expected result someone can check. A value the user did not give stays a named placeholder with an owner (`<approval limit: Claims lead>`), never a number. Do not infer a country, currency or regulation from the language of the request.
3. **Reuse before new.** Look for existing case types, data objects and rules first; when connected, read the application with read tools only (tool-effects.md).
4. **Layers, not variants.** For AI and Pega connections, match the method to the goal and audience (connection-methods.md). Research never starts a sign-in; setup is a task the user asks for (connection-setup.md).
5. **Dated evidence.** Label claims (reporting.md); announcements and community posts carry their date and do not prove what a tenant has.

## Steps
1. **Understand.** State your assumptions, deliver a first version, and ask only the one answer that would change the design. When connected and the user points to an application, read it first (target-check.md): `get-application`, `list-casetypes`, Pega's `methodology-explain-application`.
2. **Design** with case-design.md. First answer: the lifecycle (stages, steps, personas) and two or three stories with acceptance criteria; then offer data objects, integrations, the other stories and non-functional needs. For an existing Blueprint, Pega's `methodology-blueprint-delivered` and `methodology-agile-userstory-processor` apply when connected.
3. **Options and review.** For a solution or connection choice: the recommended option, one alternative, why, what it needs, what it does not prove. For a design review: findings by risk with evidence and a fix.
4. **Answer.** Result first: the design, decision or findings. Then reasons and open questions with an owner.

## Hand-offs
- To quality: the acceptance criteria are the oracle; quality derives coverage and test layers from them (quality.md).
- To development: a design is built when the user asks for the build (development.md, work-and-results.md). Say "moving to development" when the request continues there.
