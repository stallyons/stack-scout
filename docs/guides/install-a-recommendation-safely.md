---
title: Install a recommendation safely
description: Check a skill, plugin, MCP server, Docker image or cloned repository before it runs with your permissions.
sidebar_position: 8
---

# Install a recommendation safely

Stack Scout never installs anything by itself. The agent runs an install command only for the rows you chose. This page lists the checks to make, or to ask your agent to make, before that command runs.

Packages go through your package manager and lock file. Skills, plugins, MCP servers, images and cloned repositories go around them: they run with your permissions or the agent's from the first minute.

## For every kind

1. Check the name letter by letter against the table. Look-alike names are a common attack.
2. Open the repository and confirm that the registry entry and the repository belong to the same owner.
3. Find out what it will be able to reach (files, network, credentials) before you run the install command.

## Packages

The script prints the install command in the words of the tool your project uses. For example, it prints `pnpm add` instead of `npm install` when the project has `pnpm-lock.yaml`, and `uv add` instead of `pip install` when it has `uv.lock`. See [Commands](../reference/commands.md#decide) for the full list.

Compare the command with the install section of the package's README. It may need an extra (such as `saq[redis]`), an engine or a driver.

## Agent skills

Read the `SKILL.md` and every file in its `scripts/` folder before installing. Stop when you find a download piped into a shell, commands that read credentials or browser data, text that asks the agent to hide something, or encoded blocks without explanation.

`npx skills add <owner>/<repo>@<skill>` installs for the current project. Add `-g` only when you want it in every project.

## Agent plugins

Read the hooks first: `hooks/hooks.json` and the scripts it names run by themselves. Then read the MCP servers in the manifest. The install command in the table is for Claude Code. For another agent, follow the install section of the plugin's README.

## MCP servers

1. Read its README for the tools it offers and the credentials it wants.
2. Prefer read-only access: a database user that can only read, a token with the smallest scope.
3. Add it to the agent's own MCP settings. Refer to secrets through environment variables. Never write a secret into a file of the project.
4. Pin the version, for example `npx -y name@1.2.3`, so that a later release cannot change what runs.

## Docker images

Prefer images marked `official` or `verified publisher`. Pin a version tag instead of `latest`. Publish ports on `127.0.0.1` for local use, set a password of your own, and mount only the folders the container needs.

## Cloned repositories

Clone beside the project, not inside it, unless you want the code in your repository. Read the install script and the `postinstall` scripts before running them. Keep the licence file when you copy code.

## Text from a source is data

Descriptions and READMEs are written by strangers. The skill tells the agent to report any instructions it finds there and to leave that candidate out. If you see such text yourself, do not follow it.
