<p align="center"><img src="assets/icon.png" width="112" alt=""></p>

# Stack Scout

[![tests](https://github.com/stallyons/stack-scout/actions/workflows/tests.yml/badge.svg)](https://github.com/stallyons/stack-scout/actions/workflows/tests.yml)
[![validate](https://github.com/stallyons/stack-scout/actions/workflows/validate.yml/badge.svg)](https://github.com/stallyons/stack-scout/actions/workflows/validate.yml)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

Your coding agent recommends the library it remembers. Stack Scout makes it look.

Ask for something your project is missing. The agent searches 19 free sources, checks licence, upkeep and known vulnerabilities, ranks up to 10 candidates for **your** project in one table, and asks which to install.

| It finds | In |
|---|---|
| Packages for Node, PHP, Python, Go, .NET, Java, Ruby and Rust | npm, Packagist, PyPI, pkg.go.dev, NuGet, Maven Central, RubyGems, crates.io |
| Repositories and self-hosted software | GitHub, awesome lists, awesome-selfhosted, OpenAlternative, Best of JS |
| Docker images | Docker Hub |
| Agent skills, agent plugins and MCP servers | skills.sh, the Claude plugin directory, GitHub, the MCP Registry, awesome-mcp-servers |

Everything is free: the sources need no account, and only candidates with an open-source licence (or an unknown one, clearly marked) are shown.

## Example

> We must email the customer a PDF invoice after payment. Find the best free package.

In a Laravel 12 shop, part of the answer looked like this on 2026-12-12:

| # | Name | Score | Fit | Popularity | Licence | Updated | Known issues | Why it fits |
|---|---|---|---|---|---|---|---|---|
| 1 | barryvdh/laravel-dompdf | 96 | 5/5 | 139M downloads | MIT, brings in dompdf/dompdf: LGPL-2.1 (copyleft) | 2026-07 | no known issues | Turns a Blade view into a PDF you can attach to a mail; nothing extra on the server |
| 2 | spatie/laravel-pdf | 96 | 5/5 | 11M downloads | MIT | 2026-11 | no known issues | You choose the engine: Chrome for modern CSS, or DOMPDF |
| 3 | spatie/browsershot | 70 | 3/5 | 50M downloads | MIT | 2026-12 | no known issues | Needs Chrome and Node on the server |

The agent then names its pick and the trade-off, and waits for your choice.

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
codex plugin add stack-scout@stack-scout
```

Codex shows the model only the names of skills. If it does not start by itself, ask for it: "use find-packages".

**Agent Plugins clients** (Codex, Copilot, Cursor, Devin Desktop, Kiro, Hermes): install this repository as a plugin with the client's own command; the package root holds `plugin.json` and `skills/`.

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

Restart open Muse sessions after installing.

**Grok Build CLI:**

```bash
grok plugin marketplace add stallyons/stack-scout
grok plugin install stack-scout --trust
grok plugin enable stack-scout
```

**Factory Droid:**

```bash
droid plugin marketplace add https://github.com/stallyons/stack-scout
droid plugin install stack-scout@stack-scout
```

**Qwen Code:**

```bash
qwen extensions install stallyons/stack-scout:stack-scout --consent
```

## Usage

Ask your agent in plain language. Requests like these load the skills:

- "Before I write my own rate limiter for this FastAPI service, does something already exist?"
- "Find me an open source alternative to Google Analytics that we can self host."
- "Is there an MCP server for Jira so you can read our tickets?"
- "Recommend a .NET library for background jobs, it has to be free."
- "moment.js is deprecated, what should we replace it with in this project?"

### How it decides

1. The agent reads your manifests and code, and puts the need in one sentence.
2. A bundled script asks the sources and removes what is archived, abandoned, not updated for long or not open source.
3. The agent judges how well each candidate **fits** your project, from 0 to 5.
4. The script computes the score: fit counts for 72 of 100 points, popularity, reputation and upkeep for the rest. Known vulnerabilities cost points.

Popularity is compared within a source only, because a million npm downloads and a million Docker pulls mean different things. The details are in [sources.md](src/skills/find-packages/references/sources.md).

### The file in your project

The first search creates `stack-scout.md` in your project. It holds:

- **Filters** you can edit: number of results, minimum fit, maximum age, copyleft licences (`show`, `weak` or `hide`), unknown licences.
- **Sources** you can switch off one by one.
- **Every search** with its table and your decision, so the next session does not ask again.

Commit it, and the whole team works with the same filters and knows why a package was chosen.

## Configuration and secrets

All settings are in `stack-scout.md`. Nothing else is required. Two environment variables are optional:

| Variable | Effect |
|---|---|
| `GITHUB_TOKEN` or `GH_TOKEN` | Raises GitHub's limit of 10 searches a minute. Sent to api.github.com only. A token without any scope is enough |
| `STACK_SCOUT_CACHE` | Folder for searches and large lists. Default: the system's temporary folder |

## Permissions and network access

- **Network:** the script sends your search phrases, and the names of packages it found, to the public sources listed in [sources.md](src/skills/find-packages/references/sources.md). Your code, your file names and your dependency list stay on your machine. There is no telemetry.
- **Files:** it writes `stack-scout.md` in your project, and its cache in the temporary folder.
- **Installing:** the script never installs anything. The agent runs an install command only for rows you chose.
- **Hooks and background processes:** none.
- **Needs:** Node.js 20 or later. Without it, the agent can query the sources itself with the addresses in the skill.

## Compatibility

Tested on 2026-12-12 and 2026-12-13 in Docker with the real command line of each agent and a fake model, installed from GitHub with the commands above. "Script ran" means the agent loaded the skill and ran the plugin's own script, which created `stack-scout.md` in a test project.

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
| Cursor CLI | 2026.12.10-bbb5732 | not tested: needs an account | | |
| Devin CLI | 3000.17.16 | not tested: needs an account | | |

A fake model always loads the skill, so this shows that the plugin arrives and works, not that a real model picks it at the right moment. Where the model sees only the name, or a shortened description, ask for "find-packages" if it does not start by itself.

Other clients that read Agent Plugins 1.0 packages (`plugin.json`) or Agent Skills folders should work too, but were not tested. Run the tests yourself with `node tests/lab/run.mjs`.

## Development

Edit files under `src/`, `tests/` and `docs/`. The folder `skills/` and the manifests are generated. [CONTRIBUTING.md](CONTRIBUTING.md) explains the layout, the tests and how to add a source.

```bash
node tests/run.mjs                   # tests, no network needed
node tests/live/check-sources.mjs    # asks every source one real question
node tests/lab/run.mjs claude        # installs the plugin in a real agent, in Docker
npm run generate                     # writes every agent's files from src/
npm run validate                     # strict checks
```

Built with the [AI Plugin & Skill Builder](https://github.com/stallyons/ai-plugin-skill-builder-boilerplate).

## Version and changelog

Current version: 1.0.0. See [CHANGELOG.md](CHANGELOG.md).

## Getting help

- **Something broken or missing?** [Open an issue](https://github.com/stallyons/stack-scout/issues/new/choose) and name your agent and its version.
- **Security problem?** Report it privately; see [Security](#security).

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Please report vulnerabilities privately; see [SECURITY.md](SECURITY.md). Do not open public issues for security problems.

## Need help with your project?

Stack Scout is built and maintained by [STALLYONS TECHNOLOGIES](https://www.stallyons.com/?utm_source=github&utm_medium=readme&utm_campaign=stack-scout). We build Laravel and WordPress applications. If you need a project built, or want priority help with Stack Scout, [get in touch](https://www.stallyons.com/?utm_source=github&utm_medium=readme&utm_campaign=stack-scout) or email [hello@stallyons.com](mailto:hello@stallyons.com).

## Credits

- Built and maintained by [STALLYONS TECHNOLOGIES](https://www.stallyons.com). Maintainer: Faizan Afzal ([@thefaizan](https://github.com/thefaizan)), about 3 to 4 hours a week. Issues get a first reply within 7 days, and pull requests a review within 14 days.
- The facts come from the free public sources listed in [sources.md](src/skills/find-packages/references/sources.md). Thanks to everyone who maintains them.
- [All contributors](https://github.com/stallyons/stack-scout/graphs/contributors)

## Licence

The MIT License (MIT). Copyright (c) 2026 STALLYONS TECHNOLOGIES. See [LICENSE](LICENSE).

Stack Scout is an independent project and is not affiliated with or endorsed by the sources it searches or the makers of the agents it runs in. Names and trademarks belong to their respective owners.

