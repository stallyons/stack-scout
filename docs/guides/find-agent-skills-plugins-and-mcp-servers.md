---
title: Find agent skills, plugins and MCP servers
description: Ask Stack Scout for new abilities for your coding agent itself.
sidebar_position: 3
---

# Find agent skills, plugins and MCP servers

Use this when you want your agent to gain an ability: read your tickets, drive a browser, follow a test-first workflow.

## Ask

```text
Is there an MCP server for Jira so you can read our tickets?
```

```text
Make the agent write tests first.
```

The agent searches these kinds:

| Kind | Sources | Popularity |
|---|---|---|
| `skill` | skills.sh | installs |
| `plugin` | Claude plugin directory, GitHub topic `claude-code-plugin` | installs, or stars |
| `mcp` | MCP Registry, awesome-mcp-servers | stars of the repository |

For example:

```bash
node <skill>/scripts/scout.mjs search --need "Let the agent drive a real browser to test our shop" --query "browser automation" --query "playwright" --kinds mcp
```

## Read the result

- "Known issues" shows `not checked`. No free database covers skills, plugins or MCP servers.
- Plugins from the Claude plugin directory often show `licence unknown` and an unknown update date.
- The install command in the table for a plugin is the Claude Code command. For another agent, follow the install section of the plugin's README.

## Install with care

Skills, plugins and MCP servers run with your agent's permissions as soon as they are installed. They do not go through your package manager or lock file. Before you install one, read [Install a recommendation safely](install-a-recommendation-safely.md).
