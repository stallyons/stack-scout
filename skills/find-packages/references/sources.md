# Sources, score and fallback

Contents: [How the score works](#how-the-score-works) · [Sources the script asks](#sources-the-script-asks) · [Where the evidence comes from](#where-the-evidence-comes-from) · [Without Node.js](#without-nodejs) · [Sources left out](#sources-left-out)

All facts verified 2026-12-12. Every source is free and works without an account.

## How the score works

Score (0 to 100) = 72 fit + 12 popularity + 8 reputation + 8 upkeep, minus 10 when the latest version has known vulnerabilities. Two levels of fit weigh more than everything else together, so a famous package that fits badly cannot win.

| Part | Comes from |
|---|---|
| Fit | The agent's 0 to 5 judgement |
| Popularity | The source's own number (downloads, pulls, installs, importers) on a log scale, measured against what is strong for that source. GitHub stars when the source has no number |
| Reputation | GitHub stars, official or verified publisher, listed in a curated list |
| Upkeep | Full for an update in the last 3 months, falling to zero at the "Last update within" filter |

Numbers of different sources are never compared directly: 1 million npm downloads a week and 1 million Docker pulls mean different things. Archived, abandoned and closed-source candidates are removed, whatever their score.

## Sources the script asks

| Source | Finds | Popularity |
|---|---|---|
| npm | Node packages | downloads a week |
| Packagist | PHP packages | downloads |
| PyPI, through the public [ClickHouse dataset](https://github.com/ClickHouse/clickpy), then [top-pypi-packages](https://hugovk.dev/top-pypi-packages/) | Python packages | downloads a month |
| pkg.go.dev | Go packages | importers |
| NuGet | .NET packages | downloads |
| Maven Central, through GitHub, awesome-java and deps.dev | Java packages | stars |
| RubyGems | Ruby gems | downloads |
| crates.io | Rust crates | downloads in 90 days |
| GitHub | repositories | stars |
| Docker Hub | images | pulls |
| skills.sh | agent skills | installs |
| Claude plugin directory | agent plugins | installs |
| GitHub topic claude-code-plugin | agent plugins | stars |
| MCP Registry, awesome-mcp-servers | MCP servers | stars |
| Awesome lists: one per language, plus topic lists from [sindresorhus/awesome](https://github.com/sindresorhus/awesome) | repositories | stars |
| [awesome-selfhosted](https://awesome-selfhosted.net) (CC BY-SA 3.0) | self-hosted software | stars |
| [OpenAlternative](https://openalternative.co) | alternatives to commercial products | stars |
| [Best of JS](https://bestofjs.org) | JavaScript projects | stars |

Switch one off in the Sources table of `stack-scout.md`. Maven Central still asks GitHub and awesome-java when those are off, because it has no search of its own.

## Where the evidence comes from

| Fact | Source |
|---|---|
| Stars, licence, archived, last push | GitHub search, up to 100 repositories in one call |
| Release date, licence, version rules | The registry itself, or [deps.dev](https://deps.dev) (CC BY 4.0) |
| Copyleft direct dependencies, recommendations only | npm, Packagist and PyPI. Dependencies of dependencies are not checked |
| Known vulnerabilities in the latest version | [OSV](https://osv.dev) |
| Stars gained in 30 days, recommendations only | [trendrepo.dev](https://trendrepo.dev) |
| Star history (the link behind the number) | [star-history.com](https://www.star-history.com) |

`GITHUB_TOKEN` or `GH_TOKEN`, when set, is sent to api.github.com only. Large lists are kept for a day in the system's temporary folder, or in `STACK_SCOUT_CACHE`.

## Without Node.js

Follow the same steps and fetch these addresses yourself. Replace `<q>` with the encoded phrase.

| Need | Address |
|---|---|
| Node | `https://registry.npmjs.org/-/v1/search?text=<q>&size=20` |
| PHP | `https://packagist.org/search.json?q=<q>` |
| Go | `https://pkg.go.dev/v1/search?q=<q>&limit=20` |
| .NET | `https://azuresearch-usnc.nuget.org/query?q=<q>&take=20` |
| Ruby | `https://rubygems.org/api/v1/search.json?query=<q>` |
| Rust | `https://crates.io/api/v1/crates?q=<q>&per_page=20` |
| Python (facts only, no search) | `https://pypi.org/pypi/<name>/json` |
| Java and repositories | `https://api.github.com/search/repositories?q=<q>+language:java&sort=stars` |
| Images | `https://hub.docker.com/v2/search/repositories/?query=<q>` |
| Skills | `https://skills.sh/api/search?q=<q>&limit=20` |
| MCP servers (names only) | `https://registry.modelcontextprotocol.io/v0/servers?search=<word>&version=latest` |
| Vulnerabilities | `POST https://api.osv.dev/v1/query` with `{"package":{"name":"<name>","ecosystem":"<npm, PyPI, Packagist, Go, NuGet, Maven, RubyGems, crates.io>"},"version":"<version>"}` |

Then write `stack-scout.md` yourself, with the date, the need, the table and a line that starts with `Decision:`.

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
