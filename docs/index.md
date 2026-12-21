---
title: Stack Scout
description: Stack Scout is an agent skill that finds free open-source packages and tools that fit your project and ranks them in one table.
sidebar_position: 1
---

# Stack Scout

Your coding agent recommends the library it remembers. Stack Scout makes it look.

You ask for something your project is missing. The agent searches 19 free sources, checks licence, upkeep and known vulnerabilities, ranks up to 10 candidates for your project in one table, and asks which ones to install. It installs nothing you did not choose.

Stack Scout is one Agent Skill, `find-packages`, with a bundled Node.js script. It runs in Claude Code, OpenAI Codex, Gemini CLI, GitHub Copilot CLI and other coding agents. See [Installation](getting-started/installation.md) for the full list.

## What it finds

| It finds | In |
|---|---|
| Packages for Node, PHP, Python, Go, .NET, Java, Ruby and Rust | npm, Packagist, PyPI, pkg.go.dev, NuGet, Maven Central, RubyGems, crates.io |
| Repositories and self-hosted software | GitHub, awesome lists, awesome-selfhosted, OpenAlternative, Best of JS |
| Docker images | Docker Hub |
| Agent skills, agent plugins and MCP servers | skills.sh, the Claude plugin directory, GitHub, the MCP Registry, awesome-mcp-servers |

The sources need no account. Only candidates with an open-source licence are shown, or with an unknown licence, which the table marks clearly.

## Who it is for

- Developers who use a coding agent and want a dependency choice based on evidence, not on what the model remembers.
- Teams that want to agree on filters, such as "no strong copyleft", and keep a record of why each package was chosen.

## Requirements

- A coding agent that can load Agent Skills or one of the plugin formats in [Installation](getting-started/installation.md).
- Node.js 20 or later for the bundled script. Without it, the agent can query the sources itself: see [Search without Node.js](guides/search-without-nodejs.md).
- Network access to the public sources. No account or API key is needed.

## A short example

In a Next.js 16 shop, you ask:

> Validate the checkout form in the browser and on the server.

The top of the answer on 2026-12-13:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [zod](https://www.npmjs.com/package/zod) | 100 | 5/5 | 481M downloads a week | MIT | 2026-12 | One schema checks the form in the browser and again in the Server Action; the largest community |
| 2 | [valibot](https://www.npmjs.com/package/valibot) | 100 | 5/5 | 40M downloads a week | MIT | 2026-12 | The same idea in much less browser code |
| 3 | [yup](https://www.npmjs.com/package/yup) | 86 | 4/5 | 18M downloads a week | MIT | 2026-12 | Works on both sides; weaker TypeScript types |

The real table has more columns: kind, stars and known issues. The agent then names its pick and the trade-off, and waits for your choice. See [Example results](reference/example-results.md) for 13 real searches, one for almost every kind of result.

## Next steps

- [Install Stack Scout](getting-started/installation.md) in your agent.
- [Run your first search](getting-started/quickstart.md) in about 5 minutes.
- Learn [how ranking works](concepts/how-ranking-works.md).
