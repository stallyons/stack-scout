---
title: Example results
description: Thirteen real Stack Scout searches, from npm packages to Docker images and MCP servers, with the top three results of each.
sidebar_position: 8
---

# Example results

These are real searches from 2026-12-13, one for almost every kind of result. Each table shows the first three rows. The real table also has the columns Kind, Stars and Known issues; see [The comparison table](comparison-table.md).

Numbers and rankings change. Run the same request in your own project and you will get today's numbers and a fit judged for that project.

## PHP package

> Our shop must read the posts and WooCommerce orders of our WordPress site, and let its users log in. Find the best free package.

In a Laravel 12 shop, the top of the answer:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [stallyons/pressbridge](https://packagist.org/packages/stallyons/pressbridge) | 82 | 5/5 | 5 downloads | MIT | 2026-12 | Posts, users, WooCommerce orders (HPOS too) and WordPress 6.8 passwords, on Laravel 9 to 13 |
| 2 | [jgrossi/corcel](https://packagist.org/packages/jgrossi/corcel) | 60 | 3/5 | 2.1M downloads | MIT | 2025-03 | Same kind of models, but no WordPress 6.8 passwords or HPOS orders; last release March 2025 |
| 3 | [amphibee/wordpress-eloquent-models](https://packagist.org/packages/amphibee/wordpress-eloquent-models) | 44 | 2/5 | 7.8K downloads | GPL-2.0 (copyleft) | 2026-10 | Posts and users only, no WooCommerce |

PressBridge comes from STALLYONS TECHNOLOGIES, the makers of Stack Scout, and is scored by the same rules as everything else. It leads on fit; its few downloads earn it almost no points.

## Node.js package

> Validate the checkout form in the browser and on the server.

In a Next.js 16 shop:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [zod](https://www.npmjs.com/package/zod) | 100 | 5/5 | 481M downloads a week | MIT | 2026-12 | One schema checks the form in the browser and again in the Server Action; the largest community |
| 2 | [valibot](https://www.npmjs.com/package/valibot) | 100 | 5/5 | 40M downloads a week | MIT | 2026-12 | The same idea in much less browser code |
| 3 | [yup](https://www.npmjs.com/package/yup) | 86 | 4/5 | 18M downloads a week | MIT | 2026-12 | Works on both sides; weaker TypeScript types |

## Python package

> Run background jobs with retries. We already have Redis.

In an async FastAPI service:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [taskiq](https://pypi.org/project/taskiq/) | 94 | 5/5 | 2.3M downloads a month | MIT | 2026-11 | Async, with ready integrations for FastAPI and Redis (add taskiq-redis) |
| 2 | [streaq](https://pypi.org/project/streaq/) | 76 | 4/5 | 64K downloads a month | MIT, brings in crontab: LGPL-2.1 (copyleft) | 2026-11 | Async on Redis streams; young, small community |
| 3 | [celery](https://pypi.org/project/celery/) | 69 | 3/5 | 56M downloads a month | BSD-3-Clause | 2026-12 | The standard choice, but its tasks are not async |

## Rust package

> Parse command line arguments with subcommands.

In a Rust command line tool:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [clap](https://crates.io/crates/clap) | 100 | 5/5 | 333M downloads in 90 days | Apache-2.0 | 2026-12 | Subcommands, help and shell completion from one struct |
| 2 | [bpaf](https://crates.io/crates/bpaf) | 95 | 5/5 | 3M downloads in 90 days | Apache-2.0 | 2026-11 | Subcommands with a derive or a combinator style; lighter |
| 3 | [argh](https://crates.io/crates/argh) | 82 | 4/5 | 3.5M downloads in 90 days | BSD-3-Clause | 2026-05 | Subcommands and small binaries, with fewer features |

## Go package

> Run our PostgreSQL migrations.

In a Go API with pgx:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [github.com/golang-migrate/migrate/v4](https://pkg.go.dev/github.com/golang-migrate/migrate/v4) | 100 | 5/5 | 5.2K importers | MIT | 2026-11 | SQL migrations as a command or a library, with a pgx driver |
| 2 | [github.com/pressly/goose/v3](https://pkg.go.dev/github.com/pressly/goose/v3) | 98 | 5/5 | 1.7K importers | MIT | 2026-12 | SQL or Go migrations, can be embedded in the binary |
| 3 | [github.com/jackc/tern/v2/migrate](https://pkg.go.dev/github.com/jackc/tern/v2/migrate) | 75 | 4/5 | 50 importers | MIT | 2026-12 | Made for PostgreSQL by the author of pgx; small community |

## .NET package

> Run recurring background jobs.

In an ASP.NET Core 10 app with PostgreSQL:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [Quartz](https://www.nuget.org/packages/Quartz) | 100 | 5/5 | 203M downloads | Apache-2.0 | 2026-12 | Cron triggers and a PostgreSQL job store; hosting is built in since 4.0 |
| 2 | [Hangfire.Core](https://www.nuget.org/packages/Hangfire.Core) | 86 | 4/5 | 460M downloads | licence unknown | 2026-12 | Has a dashboard; needs Hangfire.AspNetCore and Hangfire.PostgreSql |
| 3 | [Coravel](https://www.nuget.org/packages/Coravel) | 64 | 3/5 | 9.9M downloads | MIT | 2025-07 | Very simple, but keeps its schedule in memory |

## Java package

> Limit the number of requests per client.

In a Spring Boot 4 API:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [bucket4j-spring-boot-starter](https://central.sonatype.com/artifact/com.giffing.bucket4j.spring.boot.starter/bucket4j-spring-boot-starter) | 91 | 5/5 | 373 stars | Apache-2.0 | 2026-10 | Limits per client through configuration; supports Spring Boot 4 |
| 2 | [com.bucket4j:bucket4j](https://central.sonatype.com/artifact/com.bucket4j/bucket4j) | 82 | 4/5 | 2.8K stars | Apache-2.0 | 2026-11 | The library behind it; you write the filter yourself |
| 3 | [io.github.resilience4j:resilience4j-all](https://central.sonatype.com/artifact/io.github.resilience4j/resilience4j-all) | 70 | 3/5 | 11K stars | Apache-2.0 | 2026-12 | Limits calls in total; per client needs your own code |

## Ruby gem

> Paginate long lists.

In a Rails 8 app:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [pagy](https://rubygems.org/gems/pagy) | 99 | 5/5 | 50M downloads | MIT | 2026-12 | Fast, works with Rails, with ready page links |
| 2 | [geared_pagination](https://rubygems.org/gems/geared_pagination) | 79 | 4/5 | 1.1M downloads | MIT | 2026-12 | Grows the page size as people scroll; no page links |
| 3 | [api-pagination](https://rubygems.org/gems/api-pagination) | 50 | 2/5 | 13M downloads | MIT | 2026-04 | Only adds pagination headers to an API |

## Docker image

> We need S3-compatible storage for local development.

In a Docker Compose setup:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [chrislusf/seaweedfs](https://hub.docker.com/r/chrislusf/seaweedfs) | 92 | 5/5 | 55M pulls | licence unknown | 2026-12 | A full S3 server in one container, keeps data in a volume |
| 2 | [adobe/s3mock](https://hub.docker.com/r/adobe/s3mock) | 82 | 4/5 | 36M pulls | licence unknown | 2026-09 | Made for tests: one command, but only part of the S3 API |
| 3 | [dxflrs/garage](https://hub.docker.com/r/dxflrs/garage) | 76 | 4/5 | 16M pulls | licence unknown | 2026-12 | Light, but needs a config file and a cluster layout first |

## MCP server

> Let the agent drive a real browser to test our shop.

In a Next.js 16 shop:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [io.github.microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | 100 | 5/5 | 41K stars | Apache-2.0 | 2026-12 | Drives Chrome, Firefox and WebKit; made by the Playwright team |
| 2 | [browsermcp/mcp](https://github.com/browsermcp/mcp) | 84 | 4/5 | 7.5K stars | Apache-2.0 | 2026-11 | Uses your own Chrome and its logins; needs an extension |
| 3 | [lightpanda-io/browser](https://github.com/lightpanda-io/browser) | 71 | 3/5 | 43K stars | AGPL-3.0 (copyleft) | 2026-12 | Very light, but does not draw pages, so no visual checks |

## Agent skill

> Make the agent write tests first.

In any project:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [mattpocock/skills@tdd](https://skills.sh/mattpocock/skills/tdd) | 98 | 5/5 | 1.4M installs | MIT | 2026-12 | Short red and green loop, with advice on where tests belong |
| 2 | [obra/superpowers@test-driven-development](https://skills.sh/obra/superpowers/test-driven-development) | 98 | 5/5 | 313K installs | MIT | 2026-12 | Stricter: no code before a failing test |
| 3 | [addyosmani/agent-skills@test-driven-development](https://skills.sh/addyosmani/agent-skills/test-driven-development) | 97 | 5/5 | 89K installs | MIT | 2026-12 | The same loop, part of a larger engineering set |

## Agent plugin

> Review our pull requests.

In any project that uses Claude Code:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [code-review](https://github.com/anthropics/claude-plugins-public/tree/main/plugins/code-review) | 89 | 5/5 | 483K installs | licence unknown | unknown | Several reviewers, with a confidence score that filters false alarms |
| 2 | [pr-review-toolkit](https://github.com/anthropics/claude-plugins-public/tree/main/plugins/pr-review-toolkit) | 88 | 5/5 | 125K installs | licence unknown | unknown | One agent each for tests, errors, types and comments |
| 3 | [coderabbit](https://github.com/coderabbitai/skills) | 58 | 3/5 | 35K installs | licence unknown | unknown | Strong checks, but needs a CodeRabbit account |

## GitHub repository

> Replace Google Analytics with something we host ourselves.

In a server that runs PostgreSQL:

| # | Name | Score | Fit | Popularity | Licence | Updated | Why it fits |
|---|---|---|---|---|---|---|---|
| 1 | [umami-software/umami](https://github.com/umami-software/umami) | 100 | 5/5 | 41K stars | MIT | 2026-12 | Runs on the PostgreSQL you already have |
| 2 | [plausible/analytics](https://github.com/plausible/analytics) | 71 | 3/5 | 30K stars | AGPL-3.0 (copyleft) | 2026-12 | Simple reports, but adds ClickHouse next to PostgreSQL |
| 3 | [matomo-org/matomo](https://github.com/matomo-org/matomo) | 48 | 3/5 | unknown | GPL-3.0 (copyleft) | unknown | Closest to Google's depth, but needs MySQL or MariaDB |
