<p align="center"><img src="assets/icon.png" width="112" alt=""></p>

# Stack Scout

[![tests](https://github.com/stallyons/stack-scout/actions/workflows/tests.yml/badge.svg)](https://github.com/stallyons/stack-scout/actions/workflows/tests.yml)
[![validate](https://github.com/stallyons/stack-scout/actions/workflows/validate.yml/badge.svg)](https://github.com/stallyons/stack-scout/actions/workflows/validate.yml)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

Documentation: https://docs.stallyons.com/projects/stack-scout/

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

The agent then names its pick and the trade-off, and waits for your choice.

PressBridge comes from the makers of Stack Scout and is scored by the same rules as everything else. It leads on fit; its few downloads earn it almost no points.

### More examples

Real searches from 2026-12-13, the first three results of each. "Known issues" and stars are left out here to save space. Open one to see the table.

<details>
<summary><b>Node.js package</b>: "Validate the checkout form in the browser and on the server."</summary>

In a Next.js 16 shop:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [zod](https://www.npmjs.com/package/zod) | 100 | 5/5 | 481M downloads a week | MIT | 2026-12 | One schema checks the form in the browser and again in the Server Action; the largest community |
| 2 | [valibot](https://www.npmjs.com/package/valibot) | 100 | 5/5 | 40M downloads a week | MIT | 2026-12 | The same idea in much less browser code |
| 3 | [yup](https://www.npmjs.com/package/yup) | 86 | 4/5 | 18M downloads a week | MIT | 2026-12 | Works on both sides; weaker TypeScript types |

</details>

<details>
<summary><b>Python package</b>: "Run background jobs with retries. We already have Redis."</summary>

In an async FastAPI service:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [taskiq](https://pypi.org/project/taskiq/) | 94 | 5/5 | 2.3M downloads a month | MIT | 2026-11 | Async, with ready integrations for FastAPI and Redis (add taskiq-redis) |
| 2 | [streaq](https://pypi.org/project/streaq/) | 76 | 4/5 | 64K downloads a month | MIT, brings in crontab: LGPL-2.1 (copyleft) | 2026-11 | Async on Redis streams; young, small community |
| 3 | [celery](https://pypi.org/project/celery/) | 69 | 3/5 | 56M downloads a month | BSD-3-Clause | 2026-12 | The standard choice, but its tasks are not async |

</details>

<details>
<summary><b>Rust package</b>: "Parse command line arguments with subcommands."</summary>

In a Rust command line tool:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [clap](https://crates.io/crates/clap) | 100 | 5/5 | 333M downloads in 90 days | Apache-2.0 | 2026-12 | Subcommands, help and shell completion from one struct |
| 2 | [bpaf](https://crates.io/crates/bpaf) | 95 | 5/5 | 3M downloads in 90 days | Apache-2.0 | 2026-11 | Subcommands with a derive or a combinator style; lighter |
| 3 | [argh](https://crates.io/crates/argh) | 82 | 4/5 | 3.5M downloads in 90 days | BSD-3-Clause | 2026-05 | Subcommands and small binaries, with fewer features |

</details>

<details>
<summary><b>Go package</b>: "Run our PostgreSQL migrations."</summary>

In a Go API with pgx:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [github.com/golang-migrate/migrate/v4](https://pkg.go.dev/github.com/golang-migrate/migrate/v4) | 100 | 5/5 | 5.2K importers | MIT | 2026-11 | SQL migrations as a command or a library, with a pgx driver |
| 2 | [github.com/pressly/goose/v3](https://pkg.go.dev/github.com/pressly/goose/v3) | 98 | 5/5 | 1.7K importers | MIT | 2026-12 | SQL or Go migrations, can be embedded in the binary |
| 3 | [github.com/jackc/tern/v2/migrate](https://pkg.go.dev/github.com/jackc/tern/v2/migrate) | 75 | 4/5 | 50 importers | MIT | 2026-12 | Made for PostgreSQL by the author of pgx; small community |

</details>

<details>
<summary><b>.NET package</b>: "Run recurring background jobs."</summary>

In an ASP.NET Core 10 app with PostgreSQL:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [Quartz](https://www.nuget.org/packages/Quartz) | 100 | 5/5 | 203M downloads | Apache-2.0 | 2026-12 | Cron triggers and a PostgreSQL job store; hosting is built in since 4.0 |
| 2 | [Hangfire.Core](https://www.nuget.org/packages/Hangfire.Core) | 86 | 4/5 | 460M downloads | licence unknown | 2026-12 | Has a dashboard; needs Hangfire.AspNetCore and Hangfire.PostgreSql |
| 3 | [Coravel](https://www.nuget.org/packages/Coravel) | 64 | 3/5 | 9.9M downloads | MIT | 2025-07 | Very simple, but keeps its schedule in memory |

</details>

<details>
<summary><b>Java package</b>: "Limit the number of requests per client."</summary>

In a Spring Boot 4 API:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [bucket4j-spring-boot-starter](https://central.sonatype.com/artifact/com.giffing.bucket4j.spring.boot.starter/bucket4j-spring-boot-starter) | 91 | 5/5 | 373 stars | Apache-2.0 | 2026-10 | Limits per client through configuration; supports Spring Boot 4 |
| 2 | [com.bucket4j:bucket4j](https://central.sonatype.com/artifact/com.bucket4j/bucket4j) | 82 | 4/5 | 2.8K stars | Apache-2.0 | 2026-11 | The library behind it; you write the filter yourself |
| 3 | [io.github.resilience4j:resilience4j-all](https://central.sonatype.com/artifact/io.github.resilience4j/resilience4j-all) | 70 | 3/5 | 11K stars | Apache-2.0 | 2026-12 | Limits calls in total; per client needs your own code |

</details>

<details>
<summary><b>Ruby gem</b>: "Paginate long lists."</summary>

In a Rails 8 app:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [pagy](https://rubygems.org/gems/pagy) | 99 | 5/5 | 50M downloads | MIT | 2026-12 | Fast, works with Rails, with ready page links |
| 2 | [geared_pagination](https://rubygems.org/gems/geared_pagination) | 79 | 4/5 | 1.1M downloads | MIT | 2026-12 | Grows the page size as people scroll; no page links |
| 3 | [api-pagination](https://rubygems.org/gems/api-pagination) | 50 | 2/5 | 13M downloads | MIT | 2026-04 | Only adds pagination headers to an API |

</details>

<details>
<summary><b>Docker image</b>: "We need S3-compatible storage for local development."</summary>

In a Docker Compose setup:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [chrislusf/seaweedfs](https://hub.docker.com/r/chrislusf/seaweedfs) | 92 | 5/5 | 55M pulls | licence unknown | 2026-12 | A full S3 server in one container, keeps data in a volume |
| 2 | [adobe/s3mock](https://hub.docker.com/r/adobe/s3mock) | 82 | 4/5 | 36M pulls | licence unknown | 2026-09 | Made for tests: one command, but only part of the S3 API |
| 3 | [dxflrs/garage](https://hub.docker.com/r/dxflrs/garage) | 76 | 4/5 | 16M pulls | licence unknown | 2026-12 | Light, but needs a config file and a cluster layout first |

</details>

<details>
<summary><b>MCP server</b>: "Let the agent drive a real browser to test our shop."</summary>

In a Next.js 16 shop:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [io.github.microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | 100 | 5/5 | 41K stars | Apache-2.0 | 2026-12 | Drives Chrome, Firefox and WebKit; made by the Playwright team |
| 2 | [browsermcp/mcp](https://github.com/browsermcp/mcp) | 84 | 4/5 | 7.5K stars | Apache-2.0 | 2026-11 | Uses your own Chrome and its logins; needs an extension |
| 3 | [lightpanda-io/browser](https://github.com/lightpanda-io/browser) | 71 | 3/5 | 43K stars | AGPL-3.0 (copyleft) | 2026-12 | Very light, but does not draw pages, so no visual checks |

</details>

<details>
<summary><b>Agent skill</b>: "Make the agent write tests first."</summary>

In any project:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [mattpocock/skills@tdd](https://skills.sh/mattpocock/skills/tdd) | 98 | 5/5 | 1.4M installs | MIT | 2026-12 | Short red and green loop, with advice on where tests belong |
| 2 | [obra/superpowers@test-driven-development](https://skills.sh/obra/superpowers/test-driven-development) | 98 | 5/5 | 313K installs | MIT | 2026-12 | Stricter: no code before a failing test |
| 3 | [addyosmani/agent-skills@test-driven-development](https://skills.sh/addyosmani/agent-skills/test-driven-development) | 97 | 5/5 | 89K installs | MIT | 2026-12 | The same loop, part of a larger engineering set |

</details>

<details>
<summary><b>Agent plugin</b>: "Review our pull requests."</summary>

In any project that uses Claude Code:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [code-review](https://github.com/anthropics/claude-plugins-public/tree/main/plugins/code-review) | 89 | 5/5 | 483K installs | licence unknown | unknown | Several reviewers, with a confidence score that filters false alarms |
| 2 | [pr-review-toolkit](https://github.com/anthropics/claude-plugins-public/tree/main/plugins/pr-review-toolkit) | 88 | 5/5 | 125K installs | licence unknown | unknown | One agent each for tests, errors, types and comments |
| 3 | [coderabbit](https://github.com/coderabbitai/skills) | 58 | 3/5 | 35K installs | licence unknown | unknown | Strong checks, but needs a CodeRabbit account |

</details>

<details>
<summary><b>GitHub repository</b>: "Replace Google Analytics with something we host ourselves."</summary>

In a server that runs PostgreSQL:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [umami-software/umami](https://github.com/umami-software/umami) | 100 | 5/5 | 41K stars | MIT | 2026-12 | Runs on the PostgreSQL you already have |
| 2 | [plausible/analytics](https://github.com/plausible/analytics) | 71 | 3/5 | 30K stars | AGPL-3.0 (copyleft) | 2026-12 | Simple reports, but adds ClickHouse next to PostgreSQL |
| 3 | [matomo-org/matomo](https://github.com/matomo-org/matomo) | 48 | 3/5 | unknown | GPL-3.0 (copyleft) | unknown | Closest to Google's depth, but needs MySQL or MariaDB |

</details>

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

**Agent Plugins clients** (Codex, Copilot, Grok Build, Devin Desktop, Kiro, Hermes): install this repository as a plugin with the client's own command; the package root holds `plugin.json` and `skills/`.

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

**Grok Build desktop app (formerly Cursor):** Cursor became Grok Build on 2026-11-30 and still reads Cursor plugins. Stack Scout is not in its marketplace yet. Until then, copy this repository to `~/.cursor/plugins/local/stack-scout` and restart the app. In the terminal, use the Grok Build CLI command below.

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
| Grok Build desktop app (formerly Cursor) | 3.34.14, Windows | yes, from the local folder | yes | yes, with a real model |
| Devin CLI | 3000.17.16 | yes | yes | yes, with a real model |

Devin and the Grok Build desktop app need an account, so they were tested by hand with a real model instead. Asked for a package to validate request bodies, both chose the skill by themselves, ran the search and showed the table. Devin asks before it runs the script.

For the other agents, a fake model always loads the skill, so this shows that the plugin arrives and works, not that a real model picks it at the right moment. Where the model sees only the name, or a shortened description, ask for "find-packages" if it does not start by itself.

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

Current version: 1.0.2. See [CHANGELOG.md](CHANGELOG.md).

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

