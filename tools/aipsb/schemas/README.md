# Schemas

JSON Schemas used by `aipsb validate`. They are checked with the small built-in checker in
`lib/schema.mjs` (a subset of JSON Schema draft 2020-12), not with ajv.

| File | What it checks | Origin |
|---|---|---|
| `aipsb.schema.json` | `aipsb.json` project config | written for aipsb |
| `skill-frontmatter.schema.json` | portable SKILL.md frontmatter (spec keys only) | hand-written from https://agentskills.io/specification and the `skills-ref` validator |
| `agent-plugins/1.0.0/plugin.schema.json`, `mcp.schema.json` | root `plugin.json` and `mcp.json` | vendored, unchanged |
| `agent-plugins/1.1.0/*.schema.json` | the 1.1.0 working draft (not used by the emitters yet) | vendored, unchanged |
| `claude/plugin.schema.json`, `marketplace.schema.json`, `mcp.schema.json`, `hooks.schema.json` | `.claude-plugin/*.json`, `.mcp.json` (also Cursor's MCP file), `hooks/hooks.json` | hand-written from https://code.claude.com/docs/en/plugins-reference and https://code.claude.com/docs/en/plugins/marketplace-reference |
| `codex/marketplace.schema.json` | `.agents/plugins/marketplace.json` | hand-written from https://developers.openai.com/plugins/build/plugins |
| `antigravity/plugin.schema.json`, `mcp-config.schema.json` | `.antigravity-plugin/plugin.json`, `mcp_config.json` | hand-written from https://antigravity.google/docs/build-plugins.md |
| `gemini/extension.schema.json` | `gemini-extension.json` | hand-written from https://geminicli.com/docs/extensions/reference/ |
| `copilot/marketplace.schema.json`, `hooks.schema.json` | `.github/plugin/marketplace.json`; version-1 hooks files (Copilot and Cursor) | hand-written from https://docs.github.com/en/copilot/reference/cli-plugin-reference and https://docs.github.com/en/copilot/reference/hooks-reference |
| `cursor/plugin.schema.json` | `.cursor-plugin/plugin.json` | hand-written from https://docs.grok.com/build/agents-window/reference/plugins |

Hand-written schemas encode only what the official pages document (checked 2026-12-11). Where a
page does not say whether a field is required, the schema leaves it optional.

## Attribution: Agent Plugins schemas

The files under `agent-plugins/` are copied without changes from the Agent Plugins specification
repository, https://github.com/agentplugins/agent-plugins-spec (directory `schemas/`, commit
`a22c4937fb463d79e4a9d361580aa56d2116a631`, fetched 2026-12-11).

Copyright the Agent Plugins contributors. The project licenses schemas and other software material
under the Apache License 2.0 (its specification text is CC-BY-4.0). A copy of the licence is in
`agent-plugins/LICENSE-Apache-2.0.txt`. No NOTICE file was present in the source repository.
