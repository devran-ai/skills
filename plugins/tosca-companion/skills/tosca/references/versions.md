# Versions: installed, latest stable, tested

Skill version: 2.1.2 LTS. Keep installed, latest stable and tested apart in every answer. A value here is a dated snapshot, not a live fact. The Tosca client and Tosca Server are patched separately.

| Component | Installed | Latest stable | Tested by this skill |
|---|---|---|---|
| Tosca client (Commander) | Read it yourself: `ToscaCommander.exe` file version, or Help > About ([setup.md](setup.md) §First checks) | 2026.1.2 (Patch 2); no Patch 3 listed (read 2026-11-17, [client patch notes](https://docs.tricentis.com/tosca-2026.1/en-us/content/resources/webhelp/patch_notes_testsuite.htm)) | Verified live on 2026.1.2 (build 26.1.2.3390): analysis of pasted material and read-only MCP work; writes, runs, TCShell and TCAPI follow Tricentis' documented interfaces (run them first on a test workspace) |
| MCP add-in | Follows the client patch | Follows the client patch | Real `tools/list` of that build captured 2026-11-05: 28 tools, schemas only (field). The vendor catalog (manifest `toolCount` 32, Commander 26.1) lists more, among them the API tools absent on that build; the field count is the truth for the tested build |
| Tosca Server | The user or administrator | 2026.1.2 (Patch 2) (read 2026-11-17, [Tosca Server patch notes](https://docs.tricentis.com/tosca-2026.1/en-us/content/resources/webhelp/patch_notes_server.htm)) | Nothing |
| Tricentis mcp-skills `commander-mcp` skill | Pinned in this skill | 1.2.1 | Text only |
| Tricentis mcp-skills `cli-api-commander` skill | Pinned in this skill | 1.1.0 | Text only |
| Tricentis mcp-skills repository | Pinned in this skill | commit `dec0d1a` (2026-10-16); `main` unchanged on 2026-11-17; tool catalog tag `v1.1.0` | Text only |

A value not read in this session is `not checked`. Neither patch page gives dates; patches are cumulative (official). All versions: the [manuals index](https://docs.tricentis.com/all/manuals/tosca_op.htm) (read 2026-11-17: 2026.1 is the newest version listed).

What depends on the client patch:
- Below Patch 1: no MCP. Offer patching, offline analysis, TCShell or TCAPI.
- Patch 1: MCP add-in off by default. Rapid successive MCP calls can freeze Commander (TOSCA-59445, fixed in Patch 2, official): make calls one after another. Also check import folders and read back after a check-in that timed out ([mcp-tools.md](mcp-tools.md) §Limits). The Data Integrity connection setting "Allow AI queries" does not exist yet.
- Patch 2: add-in on by default; the freeze on rapid successive calls is fixed, so independent reads may run in parallel; Data Integrity connections have the "Allow AI queries" setting (off for new connections, official); `{ENV[<name>]}` reads an environment variable at runtime.

The MCP add-in port: 46248 is the default of the vendor's mcp-skills pack; the official setup page gives no default ([setup.md](setup.md) §Connect).

Tosca Server matters for the Distribution Server, repository and DEX, not for the MCP add-in. On 2026-07-22 Tricentis announced on-premises "MCP Services" for autumn 2026, with no version (vendor). As of 2026-11-17 they have not shipped: the manuals index lists no MCP Services manual. Check the manuals index before answering about them.
