# Stack Scout

Finds free, popular and reputable open-source packages, GitHub repos, agent skills, agent plugins, MCP servers and Docker images that fit the current project, ranks the 10 best in a comparison table, and asks which to install.

<!-- REPLACE: one paragraph. What this package does, who it is for, and what it never does
     (for example "never pushes to git" or "reads files only"). Delete this comment. -->

## Install

**Any agent that reads Agent Skills** (OpenCode, Devin, Kimi, Amp, Windsurf, Pi and others), skills only:

```bash
npx skills add stallyons/stack-scout
```

**Claude Code:**

```bash
claude plugin marketplace add stallyons/stack-scout
claude plugin install stack-scout@stack-scout
```

Inside a session you can also run `/plugin marketplace add` and `/plugin install`.

**OpenAI Codex:**

```bash
codex plugin marketplace add stallyons/stack-scout
```

Then open `/plugins` in a Codex session and install the plugin.

**Agent Plugins clients** (Codex, Copilot, Cursor, Devin Desktop, Kiro, Hermes): install this repository as a plugin with the client's own command; the package root holds `plugin.json`, `skills/` and `mcp.json`.

**Google Antigravity:**

```bash
agy plugin install https://github.com/stallyons/stack-scout
```

**Gemini CLI:**

```bash
gemini extensions install https://github.com/stallyons/stack-scout
```

**GitHub Copilot CLI:**

```bash
copilot plugin marketplace add stallyons/stack-scout
copilot plugin install stack-scout@stack-scout
```

**Cursor:** once the plugin is listed on cursor.com/marketplace, run `/add-plugin stack-scout` in Agent chat.
To test locally, copy the repository to `~/.cursor/plugins/local/stack-scout` and run "Reload Window".

**Hermes Agent:**

```bash
hermes plugins install stallyons/stack-scout --enable
```

Restart open Hermes sessions after installing.

**OpenCode:** add the plugin to `opencode.json`, then restart OpenCode (details in `.opencode/INSTALL.md`):

```json
{ "plugin": ["stack-scout@git+https://github.com/stallyons/stack-scout.git"] }
```

OpenCode V2 uses the key `"plugins"` instead of `"plugin"`.

**Pi:**

```bash
pi install git:github.com/stallyons/stack-scout
```

**Kimi Code:** in a session, run

```text
/plugins install https://github.com/stallyons/stack-scout
```

**Devin CLI:**

```bash
devin plugins install stallyons/stack-scout
```

Update later with `devin plugins update stack-scout`.

**Muse:**

```bash
git clone https://github.com/stallyons/stack-scout.git
muse plugins install ./stack-scout
muse plugins approve stack-scout
```

Restart open Muse sessions so the SessionStart hook takes effect.

**Grok Build CLI:**

```bash
grok plugin marketplace add stallyons/stack-scout
grok plugin install stack-scout
grok plugin enable stack-scout
```

**Factory Droid:**

```bash
droid plugin marketplace add https://github.com/stallyons/stack-scout
droid plugin install stack-scout@stack-scout
```

**Qwen Code:** pick the plugin when prompted.

```bash
qwen extensions install stallyons/stack-scout
```

## Usage

Ask your agent in plain language. Requests like these load the skills:

<!-- REPLACE: 3 to 5 real prompts taken from the should_trigger: true entries in src/skills/*/evals/triggers.json. -->
- "REPLACE: example request"
- "REPLACE: example request"

## Configuration and secrets

<!-- REPLACE: list every setting and where it is read from. Secrets never go in files:
     Claude Code uses userConfig with "sensitive": true; Gemini CLI uses settings with "sensitive": true.
     Write "None." if there are none. -->
None.

## Permissions and network access

<!-- REPLACE: tools pre-approved through allowed-tools, hooks that run and when, hosts contacted.
     Write "No network access. No hooks." if that is true. -->
No network access. No hooks.

## Compatibility

- `agent-skills`: Agent Skills (portable SKILL.md)
- `claude`: Claude Code plugin and marketplace
- `codex`: OpenAI Codex / ChatGPT plugin
- `agent-plugins`: Agent Plugins 1.0 (portable plugin)
- `antigravity`: Google Antigravity plugin
- `gemini`: Gemini CLI extension (legacy)
- `copilot`: GitHub Copilot plugin
- `cursor`: Cursor plugin
- `hermes`: Hermes Agent plugin
- `opencode`: OpenCode plugin
- `pi`: Pi package
- `kimi`: Kimi Code plugin
- `devin`: Devin CLI plugin
- `muse`: Muse plugin
- `grok`: Grok Build CLI plugin (rides on the Claude plugin)
- `droid`: Factory Droid (rides on the Claude plugin)
- `qwen`: Qwen Code (rides on the Claude plugin)

## Development

This project was generated with [aipsb](https://github.com/stallyons/ai-plugin-skill-builder). Edit files under `src/` only; everything else is generated.

```bash
npm run build      # emit every target's files from src/
npm run validate   # strict checks: spec, manifests, budgets, secrets
npm run release -- patch   # bump every manifest and CHANGELOG (no git operations)
```

## Version and changelog

Current version: 0.1.0. See [CHANGELOG.md](CHANGELOG.md).

## Security

See [SECURITY.md](SECURITY.md) to report a vulnerability.

## Licence

MIT. Copyright (c) 2026 Stallyons Technologies. See [LICENSE](LICENSE).

Homepage: https://github.com/stallyons/stack-scout
