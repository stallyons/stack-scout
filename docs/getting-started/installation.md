---
title: Installation
description: Install Stack Scout in your coding agent with the command for that agent.
sidebar_position: 1
---

# Installation

Stack Scout ships as one skill, `find-packages`, plus a manifest for each supported agent. Pick your agent below and run its command.

## Before you start

- Install Node.js 20 or later. The skill's script needs it. Check with:

  ```bash
  node --version
  ```

- Make sure the agent may reach the network. The script asks public sources over HTTPS.

## Any agent that reads Agent Skills

This covers OpenCode, Devin, Kimi, Amp, Windsurf, Pi and others. It installs the skill only:

```bash
npx skills add stallyons/stack-scout
```

## Claude Code

```bash
claude plugin marketplace add stallyons/stack-scout
claude plugin install stack-scout@stack-scout
```

Inside a session you can also run `/plugin marketplace add` and `/plugin install`.

## OpenAI Codex

```bash
codex plugin marketplace add stallyons/stack-scout
codex plugin add stack-scout@stack-scout
```

Codex shows the model only the names of skills. If the skill does not start by itself, ask for it: "use find-packages".

## Agent Plugins clients

Codex, Copilot, Grok Build, Devin Desktop, Kiro and Hermes can install this repository as a plugin with the client's own command. The package root holds `plugin.json` and `skills/`.

## Google Antigravity

```bash
agy plugin install https://github.com/stallyons/stack-scout
```

## Gemini CLI

```bash
gemini extensions install https://github.com/stallyons/stack-scout
```

## GitHub Copilot CLI

```bash
copilot plugin marketplace add stallyons/stack-scout
copilot plugin install stack-scout@stack-scout
```

## Grok Build desktop app (formerly Cursor)

Cursor became Grok Build on 2026-11-30 and still reads Cursor plugins. Stack Scout is not in its marketplace yet. Until then:

1. Copy or clone this repository to `~/.cursor/plugins/local/stack-scout`. Use a real folder: the app skips a symlink that points somewhere else.
2. Restart the app.

In the terminal, use the [Grok Build CLI](#grok-build-cli) commands instead.

## Hermes Agent

```bash
hermes plugins install stallyons/stack-scout --enable
```

Restart open Hermes sessions after installing.

## OpenCode

Add the plugin to `opencode.json`, then restart OpenCode.

OpenCode V1:

```json
{ "plugin": ["stack-scout@git+https://github.com/stallyons/stack-scout.git"] }
```

OpenCode V2 (2.0.4 or later) uses the key `plugins`:

```json
{ "plugins": ["stack-scout@git+https://github.com/stallyons/stack-scout.git"] }
```

For a local checkout on V2, list the repository folder (the one with `index.js`), not a `.js` file. To check that it worked, start OpenCode and ask "Which skills do you have from Stack Scout?"

## Pi

```bash
pi install git:github.com/stallyons/stack-scout
```

## Kimi Code

In a session, run:

```text
/plugins install https://github.com/stallyons/stack-scout
```

## Devin CLI

```bash
devin plugins install stallyons/stack-scout
```

Update later with `devin plugins update stack-scout`.

## Muse

```bash
git clone https://github.com/stallyons/stack-scout.git
muse plugins install ./stack-scout
muse plugins approve stack-scout
```

Restart open Muse sessions after installing.

## Grok Build CLI

```bash
grok plugin marketplace add stallyons/stack-scout
grok plugin install stack-scout --trust
grok plugin enable stack-scout
```

## Factory Droid

```bash
droid plugin marketplace add https://github.com/stallyons/stack-scout
droid plugin install stack-scout@stack-scout
```

## Qwen Code

```bash
qwen extensions install stallyons/stack-scout:stack-scout --consent
```

## Check that it works

Start a new session in your project and ask for something the project is missing, for example "Find a package to validate request bodies." The agent should load `find-packages` and run its script. If it answers from memory instead, ask for "find-packages" by name. Some agents show the model only the skill's name or a shortened description: see [Supported agents](../reference/supported-agents.md).

## Next step

[Run your first search](quickstart.md).
