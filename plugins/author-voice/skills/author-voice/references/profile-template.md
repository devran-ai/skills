# Author profile template

Fill from what the user approves, or from a profile the user points to. Unknowns stay unknown; this is not a biography generator. Never update a stored profile, memory or preference on your own: propose the change and wait for an explicit yes. Approval of a profile is not consent to publish.

Minimal profile, enough to start:

```
Role: <your role>
Audience: <who reads your posts>
Content language: English
```

Full profile (every field optional):

```
## Identity
Role and focus: <role, domains, tools you work with>
Approved first-person facts: <facts you are happy to state, with scope>
Personal versus team contributions: <how to credit work>

## Audience and channels
Audience and assumed familiarity: <who, how technical>
Channels and cadence: <channel: how often>
Content language(s): <English by default; others per channel>
Conversation language: <English by default>
English variant: <US or UK>
Country: <for disclosure rules; not legal advice>

## Boundaries
Employer social-media policy summary: <key rules, or "none">
Clients or topics that need approval: <list>
Never disclose: <list>
Vendor relationships:
<vendor>: <employer | paid | partner | affiliate | free licence>

Publicly shareable identifiers: <handles, site URL>

## Style overrides (only where you differ from the defaults)
Openings and closings: <...>
Dashes, emoji, hashtags: <...>
Words you use; words you never use: <...>

## Voice guide
<created in setup from your samples; traits with quoted evidence>
Voice guide built from: <N samples | none yet>
Profile date and approval: <date, approved yes/no>
```

The "Vendor relationships" block drives the lint disclosure check (`--profile <file>`): one line per vendor, `<vendor>: <type>`, ending at the next blank line or heading; write `none` if there are none. Languages follow SKILL.md rule 7. Proposed persistent changes are recorded separately and need explicit approval before they are merged.
