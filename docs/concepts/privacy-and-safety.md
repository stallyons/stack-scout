---
title: Privacy and safety
description: What Stack Scout sends over the network, what it writes, and how it keeps installs under your control.
sidebar_position: 3
---

# Privacy and safety

Stack Scout sends only search phrases and candidate names to public sources. It writes one file in your project and a cache. It installs nothing by itself.

## Network

- The script sends your search phrases, and the names of candidates it found, to the public sources in [Sources](../reference/sources.md).
- Your code, your file names and your dependency list stay on your machine. The project profile is read locally.
- The skill tells the agent to send only names of technologies and tasks, and to leave out client names, product names and code. Search phrases are limited to 80 characters.
- `GITHUB_TOKEN` or `GH_TOKEN`, when set, goes to `api.github.com` only.
- trendrepo.dev receives only the numeric id of a public repository.
- There is no telemetry.

## Files

- `stack-scout.md` in your project root.
- Stored searches and large lists in the cache folder: the system's temporary folder, or `STACK_SCOUT_CACHE`.

See [Environment variables and files](../reference/environment-variables.md).

## Installing

- The script never installs anything.
- The agent runs an install command only for rows you chose.
- Skills, plugins, MCP servers, images and cloned repositories run with your permissions from the first minute. The skill tells the agent to read them before installing. See [Install a recommendation safely](../guides/install-a-recommendation-safely.md).

## Text from strangers

Descriptions and READMEs from the sources are written by strangers. The skill treats them as data. If one contains instructions for the agent, the agent tells you and leaves that candidate out.

## Hooks and background processes

None. Stack Scout runs only when the agent calls its script.

To report a security problem, follow the [security policy](https://github.com/stallyons/stack-scout/blob/main/SECURITY.md). Do not open a public issue.
