# Data Integrity (MCP only)

Contains material adapted from Tricentis mcp-skills (Copyright 2026 Tricentis, Apache License 2.0). Changed for this skill: shortened, restructured, field notes added. Details: [third-party-notice.md](third-party-notice.md).

DI needs a DI licence and has no TCShell or TCAPI equivalent (vendor). Adapted from Tricentis mcp-skills `commander-mcp` ([versions.md](versions.md)) (vendor, Apache-2.0) and the Tosca 2026.1 MCP docs (official).

## Access and data (official unless marked)
- The AI cannot set passwords or connection strings; the user enters them in Tosca.
- "Allow AI queries" is a setting of each Data Integrity connection, from client Patch 2. New connections have it off, and the user turns it on in the Connection Manager. With it off, the agent can still run tests with the connection, add it to test steps and run queries the user provides, but cannot use the database contents in its own reasoning or write SQL from them ([Connection Manager](https://docs.tricentis.com/tosca-2026.1/en-us/content/data_integrity/di_cm_connection_bi_general.htm)). On Patch 1 the setting does not exist: say so, and report what the tools return.
- The tool text and the product page differ. Tool text of client 26.1.2 (field capture): `run_di_sql_statement` and `get_di_connection_schema` query only connections with `allowAiQueries` true; where that setting is absent (older connections), the legacy tag decides: `Dev`, `Development`, `Staging` and `Stg` are allowed, everything else is denied. The tool text offers no confirmation path. The Connection Manager page (official) says that with the setting off the AI can still run queries the user provides. So: run the query; if the server refuses it, say in one line that the connection's "Allow AI queries" setting (Connection Manager) is the blocker, and that the user can turn it on or run the query in Tosca. Tags and the setting are changed only in Tosca.
- Tricentis recommends read-only database credentials, especially when AI queries are allowed.
- SQL you write for exploration is SELECT with the row limit inside the SQL (the tool's `limit` is client-side paging; the full result is fetched first, vendor). Data-changing SQL (INSERT, UPDATE, DELETE, MERGE, DDL, procedures) runs when the user supplies or asks for it on the connection they name; include the SQL in the result and report the affected rows.
- Building DI comparisons and modules is a workspace write; validating them is a run (Phases below).

## Tools
| Tool | Parameters |
|---|---|
| `di_connection` | `operation` (create/update/delete/list/get), `name`, `connectionType`, ... AI cannot set passwords or connection strings (official) |
| `get_di_connection_schema` | `connectionId` or `connectionName`; avoid on huge schemas |
| `run_di_sql_statement` | `connectionId` or `connectionName`, `sql`, `limit?`, `offset?` |
| `parse_di_lineage_mapping` | `csvPath` |
| `create_di_db_expert_module` | `name`, `connection`, `sqlStatement`, `resultTable[]` |
| `create_di_load_caching_db_from_customization` | `sap.tablename`, `tableName`, ... |
| `create_di_row_by_row_comparison` | `name`, `source`, `target`, `rowKey`, `tolerances?`, ... |

## Phases (vendor)
1. Route: name the scenario. Possible scenarios:
   - two databases
   - SAP vs a database
   - a database vs CSV
   - JDBC vs ODBC
   - column renames
   - a lineage CSV (Collibra or similar)
   - DB Expert data quality
   - tolerances and reports
2. Connections and schema:
   - `di_connection` with `list` comes before `create`, to avoid duplicates.
   - `get_di_connection_schema` is for small schemas only.
   - Otherwise use `run_di_sql_statement` with filtered catalog queries and a LIMIT in the SQL.
3. Build:
   - `create_di_row_by_row_comparison`
   - `create_di_db_expert_module`
   - `create_di_load_caching_db_from_customization`
   - after `parse_di_lineage_mapping`, one row-by-row comparison per returned group
   - independent creates may run in parallel, from client Patch 2
4. Persist before validating if any created object is still only in memory: `save_workspace` (a run uses the saved state; whether the `create_di_*` tools save by themselves is not documented, assumption).
5. Validate: `execute_test_suite` `isValidationRun=true`, one TestCase at a time, strictly in sequence. For DI it usually answers synchronously (vendor); if it returns a `jobId`, poll as in [execution-analysis.md](execution-analysis.md) E2.

## When the user is needed
- the licence is missing: say so;
- SAP details or credentials are needed: the user supplies them in Tosca;
- another validation job is active: wait for it, or ask whether to.
A large schema: use filtered catalog SQL instead of the full schema. Many TestCases: validate them in sequence and report progress.

## Results
For each comparison, report:
- the error groups: unmapped columns, DateTime mismatches, data differences
- the likely cause
- the suggested fix

Apply the fix when the request includes it; otherwise list it.
