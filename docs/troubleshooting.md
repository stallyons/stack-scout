---
title: Troubleshooting
description: Fixes for the problems you are most likely to meet with Stack Scout, from a skill that does not start to sources that fail.
sidebar_position: 91
---

# Troubleshooting

## The agent answers from memory instead of searching

Some agents show the model only the skill's name or a shortened description, so it may not pick the skill by itself. Ask for it by name:

```text
Use find-packages to find a library for background jobs.
```

If the agent says it has no such skill, check the install for your agent in [Installation](getting-started/installation.md). Restart open sessions after installing in Hermes Agent, Muse and OpenCode.

## Node.js is too old or missing

```text
Stack Scout needs Node 20 or later; this is v18.20.4. Search by hand with references/sources.md instead.
```

Install Node.js 20 or later. If you cannot, see [Search without Node.js](guides/search-without-nodejs.md).

## Every source fails at once

The agent probably runs in a sandbox without network access. Each source then fails with a message such as `could not connect` or `no answer in 15 seconds`. Give the agent permission to run the command with network access, and search again.

## GitHub reports a limit

```text
GitHub (stars, licence, upkeep): the limit for anonymous use is reached. Wait a minute, or set GITHUB_TOKEN for a higher limit
```

GitHub allows 10 anonymous searches a minute. Wait a minute, or set a token: see [Raise the GitHub search limit](guides/raise-the-github-search-limit.md).

## One source fails

A source can be down or slow. The script lists it under "Sources that failed" and searches the others. The agent names it below the table, so you know the search was not complete. Search again later, or [switch the source off](guides/switch-off-a-source.md) if it keeps failing.

## A filter value is not accepted

```text
Error: stack-scout.md: "Minimum fit" is set to "high", but it must be a whole number from 0 to 5
```

Every command stops until the value is fixed. Open `stack-scout.md` and correct the value. The accepted values are in [The scout file](reference/scout-file.md#filters).

## No project files were found

```text
Error: No project files were found here, so say which packages to search: --ecosystems node,php,python,go,dotnet,java,ruby,rust
```

The script runs from a folder without a manifest file it knows. Start the agent in the project root, or name the language in your request so the agent can pass `--ecosystems`. See [Find a package for your project](guides/find-a-package.md#search-a-language-the-project-does-not-use-yet).

## No candidate fits well enough

```text
Error: No candidate fits well enough to recommend. Search again with other --query phrases or --kinds, or tell the user nothing suitable was found.
```

Every candidate got a fit below the Minimum fit filter. Ask the agent to search with other phrases or other kinds. If you set Minimum fit high, consider lowering it in [the scout file](reference/scout-file.md#filters).

## A run id is not found

```text
Error: No search with id mxoj5ts0-3f9a is stored here. Run `search` again.
```

Searches are stored in the cache folder, which is the system's temporary folder by default. It may have been cleared, or `STACK_SCOUT_CACHE` points somewhere else in this session. Search again. To keep searches longer, set `STACK_SCOUT_CACHE` to a folder that is not cleared; see [Environment variables and files](reference/environment-variables.md).

## The agent wants to install a row you did not choose

It should not. The skill tells the agent to install only rows you picked. Say no, and [open an issue](https://github.com/stallyons/stack-scout/issues/new/choose) with your agent's name and version.

## Getting help

- Something broken or missing? [Open an issue](https://github.com/stallyons/stack-scout/issues/new/choose) and name your agent and its version.
- A security problem? Report it privately; see the [security policy](https://github.com/stallyons/stack-scout/blob/main/SECURITY.md).
