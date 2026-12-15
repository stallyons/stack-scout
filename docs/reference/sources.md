---
title: Sources
description: The 19 free sources Stack Scout searches, the services it asks for evidence, and the sources it leaves out.
sidebar_position: 3
---

# Sources

Every source is free and works without an account. You can switch each one off in the Sources table of `stack-scout.md`; see [Switch off a source](../guides/switch-off-a-source.md). The skill's own copy of this list is [`references/sources.md`](https://github.com/stallyons/stack-scout/blob/main/src/skills/find-packages/references/sources.md).

## Sources the script searches

The Name column is the name used in the Sources table of `stack-scout.md`. "Strong" is the value that earns full popularity points; see [Filters and score](score.md).

| Name | Finds | Kind | Ecosystem | Popularity | Strong |
|---|---|---|---|---|---|
| npm | Node packages | `package` | `node` | downloads a week | 1 million |
| Packagist | PHP packages | `package` | `php` | downloads | 10 million |
| PyPI | Python packages | `package` | `python` | downloads a month | 50 million |
| pkg.go.dev | Go packages | `package` | `go` | importers | 5,000 |
| NuGet | .NET packages | `package` | `dotnet` | downloads | 50 million |
| Maven Central | Java packages | `package` | `java` | stars | 20,000 |
| RubyGems | Ruby gems | `package` | `ruby` | downloads | 50 million |
| crates.io | Rust crates | `package` | `rust` | downloads in 90 days | 10 million |
| GitHub | Repositories | `repo` | | stars | 20,000 |
| Docker Hub | Images | `image` | | pulls | 100 million |
| skills.sh | Agent skills | `skill` | | installs | 100,000 |
| Claude plugin directory | Agent plugins | `plugin` | | installs | 200,000 |
| GitHub topic claude-code-plugin | Agent plugins | `plugin` | | stars | 20,000 |
| MCP Registry | MCP servers | `mcp` | | stars | 20,000 |
| Awesome lists | Repositories; also vouches for packages | `repo` | | stars | 20,000 |
| awesome-selfhosted | Self-hosted software | `repo` | | stars | 20,000 |
| OpenAlternative | Alternatives to commercial products | `repo` | | stars | 20,000 |
| Best of JS | JavaScript projects; also vouches for packages | `repo` | `node` | stars | 20,000 |
| awesome-mcp-servers | MCP servers | `mcp` | | stars | 20,000 |

Notes:

- A `package` search asks only the registries for the ecosystems of your project, or those you name with `--ecosystems`.
- Sources with stars as popularity use the stars of the repository behind the candidate.
- **PyPI** has no search with popularity. The script uses the public [ClickHouse dataset](https://github.com/ClickHouse/clickpy), then [top-pypi-packages](https://hugovk.dev/top-pypi-packages/).
- **Maven Central** has no search of its own. The script finds Java repositories on GitHub and in awesome-java, then asks deps.dev what each one publishes. It still does this when GitHub or Awesome lists is switched off.
- **Awesome lists** means one list per language, plus topic lists from [sindresorhus/awesome](https://github.com/sindresorhus/awesome).
- **awesome-selfhosted** content is licensed CC BY-SA 3.0.
- **Curated lists** (Awesome lists, awesome-selfhosted, OpenAlternative, Best of JS, awesome-mcp-servers) also vouch for candidates other sources found. Such candidates show "Listed in" and earn reputation points.

## Where the evidence comes from

| Fact | Source |
|---|---|
| Stars, licence, archived, last push | GitHub search, up to 100 repositories in one call |
| Release date, licence, version rules | The registry itself, or [deps.dev](https://deps.dev) (CC BY 4.0) |
| Copyleft direct dependencies, for the table rows only | npm, Packagist and PyPI. Dependencies of dependencies are not checked |
| Known vulnerabilities in the latest version | [OSV](https://osv.dev) |
| Stars gained in 30 days, for the table rows only | [trendrepo.dev](https://trendrepo.dev), which receives only the numeric id of a public repository |
| Star history, the link behind the stars number | [star-history.com](https://www.star-history.com) |

A fact that could not be fetched stays missing and is shown as `unknown`. It is never assumed to be fine.

## What is sent

The script sends your search phrases, and the names of the candidates it found, to these services. Your code, file names and dependency list stay on your machine. There is no telemetry. Every request carries the user agent `stack-scout/1.0 (+https://github.com/stallyons/stack-scout)` and times out after 15 seconds.

## Sources left out

| Source | Why |
|---|---|
| git-star-ranking.com | Its robots.txt forbids search and detail pages. GitHub search gives the same stars |
| star-history.com | Draws charts and has no search, so the table links to it |
| Glama, PulseMCP, libraries.io | Need an account or a key |
| SkillsMP, mcp.so | Their robots.txt forbids automated search |
| Claude community marketplace repository | Marked deprecated, will be deleted |
| ecosyste.ms | Its terms mention personal use only |
| Codex plugin list | Has names without descriptions, too little to judge fit |
| Gemini extension list | 6 MB for every search |

To propose a new source, see [Adding a source](https://github.com/stallyons/stack-scout/blob/main/CONTRIBUTING.md#adding-a-source) in CONTRIBUTING.
