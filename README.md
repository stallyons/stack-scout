<p align="center"><img src="assets/icon.png" width="112" alt=""></p>

# Stack Scout

[![tests](https://github.com/stallyons/stack-scout/actions/workflows/tests.yml/badge.svg)](https://github.com/stallyons/stack-scout/actions/workflows/tests.yml)
[![validate](https://github.com/stallyons/stack-scout/actions/workflows/validate.yml/badge.svg)](https://github.com/stallyons/stack-scout/actions/workflows/validate.yml)
[![docs](https://img.shields.io/badge/docs-docs.stallyons.com-007490)](https://docs.stallyons.com/projects/stack-scout/)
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

> Our shop must read the posts and WooCommerce orders of our WordPress site, and let its users log in. Find the best free package.

In a Laravel 12 shop, the top of the answer looked like this on 2026-12-13:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [stallyons/pressbridge](https://packagist.org/packages/stallyons/pressbridge) | 82 | 5/5 | 5 downloads | MIT | 2026-12 | Posts, users, WooCommerce orders (HPOS too) and WordPress 6.8 passwords, on Laravel 9 to 13 |
| 2 | [jgrossi/corcel](https://packagist.org/packages/jgrossi/corcel) | 60 | 3/5 | 2.1M downloads | MIT | 2025-03 | Same kind of models, but no WordPress 6.8 passwords or HPOS orders; last release March 2025 |
| 3 | [amphibee/wordpress-eloquent-models](https://packagist.org/packages/amphibee/wordpress-eloquent-models) | 44 | 2/5 | 7.8K downloads | GPL-2.0 (copyleft) | 2026-10 | Posts and users only, no WooCommerce |

The agent then names its pick and the trade-off, and waits for your choice. The full table also shows stars and known issues.

PressBridge comes from the makers of Stack Scout and is scored by the same rules as everything else. It leads on fit; its few downloads earn it almost no points.

[Example results](https://docs.stallyons.com/projects/stack-scout/reference/example-results/) has 13 real searches: npm, PyPI, crates.io, Go, .NET, Java and Ruby packages, Docker images, MCP servers, agent skills and plugins, and self-hosted software.

## Install

Stack Scout needs Node.js 20 or later and network access. It needs no account or API key.

**Claude Code:**

```bash
claude plugin marketplace add stallyons/stack-scout
claude plugin install stack-scout@stack-scout
```

**OpenAI Codex:**

```bash
codex plugin marketplace add stallyons/stack-scout
codex plugin add stack-scout@stack-scout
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

**Any agent that reads Agent Skills** (skills only):

```bash
npx skills add stallyons/stack-scout
```

[Installation](https://docs.stallyons.com/projects/stack-scout/getting-started/installation/) has the commands for Antigravity, OpenCode, Pi, Kimi Code, Devin, Muse, Grok Build, Hermes Agent, Factory Droid and Qwen Code.

## Usage

Ask your agent in plain language, from the root of your project:

- "Before I write my own rate limiter for this FastAPI service, does something already exist?"
- "Find me an open source alternative to Google Analytics that we can self host."
- "Is there an MCP server for Jira so you can read our tickets?"
- "moment.js is deprecated, what should we replace it with in this project?"

If the agent answers from memory, name the skill: "use find-packages". Codex, Hermes Agent, Kimi Code and Factory Droid show the model only the skill's name or a shortened description, so this happens more often there.

The [quickstart](https://docs.stallyons.com/projects/stack-scout/getting-started/quickstart/) walks you through a first search in about 5 minutes.

## How it decides

1. The agent reads your manifests and code, and puts the need in one sentence.
2. A bundled script asks the sources and removes what is archived, abandoned, not updated for long or not open source.
3. The agent judges how well each candidate **fits** your project, from 0 to 5.
4. The script computes the score: fit counts for 72 of 100 points; popularity, reputation and upkeep make up the rest. Known vulnerabilities cost 10 points.

Every number comes from a source, not from the model's memory. See [How ranking works](https://docs.stallyons.com/projects/stack-scout/concepts/how-ranking-works/) and the [19 sources](https://docs.stallyons.com/projects/stack-scout/reference/sources/).

## The file in your project

The first search creates `stack-scout.md` in your project. It holds [filters](https://docs.stallyons.com/projects/stack-scout/guides/set-filters/) you can edit (number of results, minimum fit, age, copyleft and unknown licences), sources you can switch off, and every search with its table and your decision.

Commit it, and the whole team works with the same filters and knows why a package was chosen.

## Privacy and safety

- **Network:** the script sends your search phrases, and the names of candidates it found, to the public sources. Your code, your file names and your dependency list stay on your machine. There is no telemetry.
- **Files:** it writes `stack-scout.md` in your project, and a cache in the system's temporary folder.
- **Installing:** the script never installs anything. The agent runs an install command only for rows you chose.
- **Hooks and background processes:** none.

`GITHUB_TOKEN` is optional: it [raises GitHub's limit](https://docs.stallyons.com/projects/stack-scout/guides/raise-the-github-search-limit/) of 10 searches a minute. More in [Privacy and safety](https://docs.stallyons.com/projects/stack-scout/concepts/privacy-and-safety/).

## Compatibility

Tested on 2026-12-12 and 2026-12-13 with Claude Code, OpenAI Codex, Gemini CLI, GitHub Copilot CLI, Google Antigravity, OpenCode, Pi, Hermes Agent, Kimi Code, Muse, Grok Build, Factory Droid, Qwen Code, Devin CLI and the Grok Build desktop app (formerly Cursor). Most ran in Docker with the real command line and a fake model, which shows that the plugin installs and its script runs. [Supported agents](https://docs.stallyons.com/projects/stack-scout/reference/supported-agents/) lists the versions and what each test covered.

## Documentation

| Read | For |
|---|---|
| [Quickstart](https://docs.stallyons.com/projects/stack-scout/getting-started/quickstart/) | Your first search |
| [Guides](https://docs.stallyons.com/projects/stack-scout/guides/find-a-package/) | Finding packages, images, skills and MCP servers; filters; installing safely |
| [Commands](https://docs.stallyons.com/projects/stack-scout/reference/commands/) | Every command and option of the script |
| [Limitations](https://docs.stallyons.com/projects/stack-scout/concepts/limitations/) | What Stack Scout cannot check |
| [Troubleshooting](https://docs.stallyons.com/projects/stack-scout/troubleshooting/) | A skill that does not start, sources that fail |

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

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for what changed in each release.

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

