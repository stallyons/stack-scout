---
title: Find a package for your project
description: Ask Stack Scout for a library in your project's language and get candidates ranked by fit.
sidebar_position: 1
---

# Find a package for your project

Use this when your code needs a library: a parser, a queue, an auth flow, a client for some API.

## Ask

Run your agent from the project root and describe the job and its limits:

```text
Before I write my own rate limiter for this FastAPI service, does something already exist?
```

```text
moment.js is deprecated, what should we replace it with in this project?
```

Good requests say what must work and what matters: the framework, "must be free", "no GPL", "we already have Redis". Leave out client names, product names and code. The search phrases go to public services.

## What the agent searches

Packages is the default kind. The script searches only the registries for the languages it finds in your project's manifest files:

| Manifest | Registry |
|---|---|
| `package.json` | npm (and Best of JS) |
| `composer.json` | Packagist |
| `requirements*.txt`, `Pipfile`, `setup.py`, `setup.cfg`, `pyproject.toml` | PyPI |
| `go.mod` | pkg.go.dev |
| `*.csproj`, `*.fsproj`, `*.vbproj` | NuGet |
| `pom.xml`, `build.gradle`, `build.gradle.kts` | Maven Central |
| `Gemfile` | RubyGems |
| `Cargo.toml` | crates.io |

The script looks in the project root and up to two folders below it, so it finds `packages/api/package.json`. It skips hidden folders and `node_modules`, `vendor`, `dist`, `build`, `target`, `bin`, `obj` and `venv`.

## Search a language the project does not use yet

If the project has no manifest, or you want another language, say so: "Find a Go library for this, the new service will be in Go." The agent then passes `--ecosystems`:

```bash
node <skill>/scripts/scout.mjs search --need "Parse command line arguments with subcommands" --query "cli parser" --query "subcommands" --ecosystems go
```

Valid ecosystems are `node`, `php`, `python`, `go`, `dotnet`, `java`, `ruby` and `rust`. Without a manifest and without `--ecosystems`, a package search stops with an error that asks for one.

## Check the result

- Every reason in "Why it fits" should mention something true of your project.
- The "Licence" column can show copyleft parts a Node, PHP or Python package brings in, such as `brings in crontab: LGPL-2.1 (copyleft)`. For other languages, check the dependencies of your pick yourself.
- "Needs php ^8.2" and similar notes come from the package's own version rules.

To widen the search, see [Compare more candidates in one table](compare-more-candidates.md).
