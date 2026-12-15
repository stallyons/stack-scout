---
title: Limitations
description: What Stack Scout cannot check, where its numbers come from, and when a search may be incomplete.
sidebar_position: 4
---

# Limitations

Stack Scout ranks on evidence that free public sources publish. Where they publish nothing, the table says `unknown` or `not checked` instead of guessing. Keep these limits in mind when you choose.

## What the evidence covers

- **Vulnerabilities are checked for packages only.** No free database covers repositories, images, skills, plugins or MCP servers, so their Known issues column says `not checked`.
- **"No known issues" is not an audit.** It means OSV has nothing published for the latest version.
- **Copyleft dependencies are checked for Node, PHP and Python packages only,** and only direct dependencies. For other languages, check the dependencies of your pick yourself.
- **Licences can be unknown.** Docker Hub and the Claude plugin directory often give none. Check the project page before you rely on a row with `licence unknown`.
- **The strong values are rules of thumb.** They decide what counts as popular for each source, and are not registry standards.

## Fit is a judgement

The agent judges fit from your project and the candidate's description or page. Two agents, or two sessions, can give slightly different fits. The reason always stands next to the number, so you can check it.

## Searches can be incomplete

- **A source can fail.** The script then lists it under "Sources that failed", and the agent names it, so you know the search was not complete.
- **GitHub allows 10 anonymous searches a minute.** See [Raise the GitHub search limit](../guides/raise-the-github-search-limit.md).
- **No network in a sandbox** makes every source fail at once. Give the agent permission to run the command with network access.
- **Package searches follow your manifests.** A language with no manifest in the project is not searched unless you name it.
- **Some sources search names only,** such as the MCP Registry. Different phrases can find more.

## Sources left out on purpose

Some well-known catalogues need an account, forbid automated search, or allow personal use only. They are not asked. The list is in [Sources](../reference/sources.md#sources-left-out).

## Agents that see only the name

Some agents show the model only the skill's name or a shortened description, so the skill may not start by itself. See [Supported agents](../reference/supported-agents.md).
