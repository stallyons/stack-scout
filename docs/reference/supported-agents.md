---
title: Supported agents
description: The coding agents Stack Scout was tested in, with their versions and what each one shows the model.
sidebar_position: 7
---

# Supported agents

Stack Scout was tested on 2026-12-12 and 2026-12-13 in Docker, with the real command line of each agent and a fake model, installed from GitHub with the commands in [Installation](../getting-started/installation.md). "Script ran" means the agent loaded the skill and ran the plugin's own script, which created `stack-scout.md` in a test project.

| Agent | Version | Installs | Model sees the description | Script ran |
|---|---|---|---|---|
| Claude Code | 2.1.346 | yes | yes | yes |
| OpenAI Codex | 0.177.3 | yes | name only | yes |
| Gemini CLI | 0.73.0 | yes | yes | yes |
| GitHub Copilot CLI | 1.0.125 | yes | yes | yes |
| Google Antigravity CLI | 1.5.30 | yes | yes | yes |
| OpenCode V1 | 1.19.6 | yes | yes | yes |
| OpenCode V2 | 2.5.1 | yes | yes | yes |
| Pi | 1.10.0 | yes | yes | yes |
| Hermes Agent | 1.0.2 | yes | shortened | yes |
| Kimi Code | 2.10.0 | yes | shortened | yes |
| Muse | 1.4.28 | yes | yes | yes |
| Grok Build | 2.0.15 | yes | yes | yes |
| Factory Droid | 1.33.0 | yes | shortened | yes |
| Qwen Code | 0.29.10 | yes | yes | yes |
| `npx skills` (any Agent Skills client) | 1.10.1 | yes | not applicable | not applicable |
| Grok Build desktop app (formerly Cursor) | 3.34.14, Windows | yes, from the local folder | yes | yes, with a real model |
| Devin CLI | 3000.17.16 | yes | yes | yes, with a real model |

Devin and the Grok Build desktop app need an account, so they were tested by hand with a real model. Asked for a package to validate request bodies, both chose the skill by themselves, ran the search and showed the table. Devin asks before it runs the script.

For the other agents, a fake model always loads the skill. The test shows that the plugin arrives and works, not that a real model picks it at the right moment.

## When the model sees only the name

Codex shows the model only the skill's name. Hermes Agent, Kimi Code and Factory Droid show a shortened description. In these agents, ask for "find-packages" by name if the skill does not start by itself.

## Other agents

Other clients that read Agent Plugins 1.0 packages (`plugin.json`) or Agent Skills folders should work too, but were not tested. To run the tests yourself, clone the repository and run:

```bash
node tests/lab/run.mjs
```

The lab needs Docker. Pass agent names to test only those, for example `node tests/lab/run.mjs claude codex`.
