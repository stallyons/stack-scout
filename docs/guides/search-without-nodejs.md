---
title: Search without Node.js
description: Let the agent query the sources directly when Node.js 20 or later is not available.
sidebar_position: 10
---

# Search without Node.js

The bundled script needs Node.js 20 or later. On an older version it stops with:

```text
Stack Scout needs Node 20 or later; this is v18.20.4. Search by hand with references/sources.md instead.
```

The best fix is to install Node.js 20 or later. When you cannot, the agent can still follow the same steps by itself.

## How the fallback works

The skill's reference file, [`references/sources.md`](https://github.com/stallyons/stack-scout/blob/main/src/skills/find-packages/references/sources.md#without-nodejs), lists public addresses the agent can fetch directly. Ask the agent to go on without the script:

```text
Node is not available here. Search by hand with the addresses in the skill's sources reference.
```

The agent then:

1. Fetches the search address for each source it needs, such as `https://registry.npmjs.org/-/v1/search?text=<q>&size=20` for Node packages.
2. Checks known vulnerabilities with the OSV API.
3. Judges fit and builds the same table.
4. Writes `stack-scout.md` itself, with the date, the need, the table and a line that starts with `Decision:`.

The agent needs a tool that can fetch web addresses.

## What you lose

- The script's filters, scoring and cache do not run. The agent applies the rules from the skill by hand, so check the numbers in the table.
- PyPI has no search address, only facts for a name you already know.
- The MCP Registry address returns names only.

See [Sources](../reference/sources.md) for what the script asks when it runs.
