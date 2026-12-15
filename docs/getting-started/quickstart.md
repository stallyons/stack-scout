---
title: Quickstart
description: Run your first Stack Scout search, read the comparison table and record your choice in about 5 minutes.
sidebar_position: 2
---

# Quickstart

In this walkthrough you ask your agent for a package, read the comparison table, pick a row, and find the result recorded in your project. It takes about 5 minutes.

You need Stack Scout installed in your agent. If it is not, follow [Installation](installation.md) first.

## 1. Open your project

Start your agent in the root folder of a project. Stack Scout reads the manifest files there, such as `package.json`, `composer.json` or `pyproject.toml`, to learn what the project already uses. It also writes its file, `stack-scout.md`, there.

## 2. Ask for what is missing

Ask in plain language. Name the job and any limits that matter:

```text
Find a package to validate request bodies in this API. It has to be free.
```

The agent loads the `find-packages` skill. If it answers from memory instead, ask again and name the skill: "use find-packages".

## 3. Let the agent work

The agent runs these steps by itself. Some agents ask your permission before running the script or using the network.

1. **Profile.** The script lists your dependencies and the filters in force. On the first run it creates `stack-scout.md`.
2. **Search.** The agent sends two to four short phrases, such as `request validation`, to the sources that match your project's languages.
3. **Judge fit.** The agent rates how well each candidate fits your project, from 0 to 5, with a reason.
4. **Report.** The script computes the score and prints the comparison table.

## 4. Read the table

You get one table with at most 10 rows, then the agent's pick:

```text
| # | Name | Kind | Score | Fit | Popularity | Stars | Licence | Updated | Known issues | Why it fits |
...
My pick: <name>, because <reason from this project>. <The trade-off.>
Which should I install? Give the row numbers, or say none.
```

Fit counts for most of the score. A famous package that fits badly cannot beat a smaller one that does the whole job. [The comparison table](../reference/comparison-table.md) explains every column.

## 5. Choose

Reply with the rows you want, for example:

```text
Install row 1.
```

Or say "none". The agent records your choice and prints the install command for each chosen row. It compares the command with the package's own install instructions, then runs it. Nothing is installed that you did not pick.

## 6. Look at stack-scout.md

Open `stack-scout.md` in your project root. It now holds:

- **Filters** you can edit, such as the number of results and which licences to show.
- **Sources** you can switch off one by one.
- **Searches:** your search, with its table and a line such as `Decision: install zod (2026-12-15, search mxoj5ts0-3f9a)`.

Commit the file. Your team then searches with the same filters, and the next session knows what you chose and why.

## Next steps

- [Set filters](../guides/set-filters.md) for licence, age and the number of results.
- [Find agent skills, plugins and MCP servers](../guides/find-agent-skills-plugins-and-mcp-servers.md).
- Read [how ranking works](../concepts/how-ranking-works.md).
