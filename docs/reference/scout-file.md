---
title: The scout file
description: The format of stack-scout.md, the file in your project that holds Stack Scout's filters, sources and search history.
sidebar_position: 2
---

# The scout file

`stack-scout.md` sits in the root of your project. It holds the filters and sources that every search obeys, and every reported search with its decision. The `profile` command creates it. `report` also creates it when it is missing.

## Layout

A new file looks like this:

```text
# Stack Scout

Settings and search history of the `find-packages` skill ([Stack Scout](https://github.com/stallyons/stack-scout)). Edit the Value and Use columns and the next search obeys them. Notes you add anywhere in this file are kept. Archived, abandoned and closed-source candidates are always left out.

## Filters

| Filter | Value | What it does |
| --- | --- | --- |
| Results shown | 10 | At most this many recommendations (1 to 10) |
| Minimum fit | 2 | Leave out anything that fits the need less than this (0 to 5) |
| Last update within | 24 months | Leave out anything not updated for longer |
| Copyleft licences | show | show: all. weak: only LGPL, MPL, EPL and similar, which leave your own code alone. hide: none |
| Unknown licences | show | Things whose licence no source could confirm: show or hide |

## Sources

| Source | Finds | Use |
| --- | --- | --- |
| npm | packages (node) | yes |
...
| awesome-mcp-servers | MCP servers | yes |

## Searches
```

## Filters

The script reads the Value column (the second cell) of each row.

| Filter | Accepted values | Default | Effect |
|---|---|---|---|
| Results shown | Whole number, 1 to 10 | `10` | The most rows in the comparison table |
| Minimum fit | Whole number, 0 to 5 | `2` | Candidates with a lower fit are left out of the table |
| Last update within | A number of months: `24 months`, `1 month` | `24 months` | Candidates updated longer ago are left out. Also sets where upkeep reaches zero in the [score](score.md) |
| Copyleft licences | `show`, `weak`, `hide` | `show` | `show` keeps every copyleft licence. `weak` keeps LGPL, MPL, EPL, CDDL and MS-RL, and drops strong copyleft such as GPL and AGPL. `hide` drops every copyleft licence |
| Unknown licences | `show`, `hide` | `show` | Whether candidates whose licence no source could confirm are shown |

Values are not case-sensitive. A value outside these ranges stops every command with an error that names the filter. A filter row that is missing uses its default.

## Sources

The script reads the Use column (the last cell) of each row. Accepted values are `yes` and `no`. A missing row counts as `yes`. The list of sources is in [Sources](sources.md).

## Searches

`report` adds one entry per search, newest first:

```text
### 2026-12-15: Validate request bodies in the API

Searched npm, Awesome lists for "request validation", "schema validation". No full answer from Best of JS.

| # | Name | Kind | Score | Fit | Popularity | Stars | Licence | Updated | Known issues | Why it fits |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | [zod](https://www.npmjs.com/package/zod) | package | 92 | 5/5 | 481M downloads a week | unknown | MIT | 2026-12 | no known issues | Works with Fastify schemas |

Decision: install zod (2026-12-15, search mxoj5ts0-3f9a). Smallest change
```

| Part | Content |
|---|---|
| Heading | `### <date>: <need>`. The need is cut to 200 characters |
| Summary | The sources that answered and the phrases sent. A second sentence names sources that gave no full answer |
| Table | The [comparison table](comparison-table.md) |
| Decision line | `Decision: pending (search <id>)` after `report`. After `decide`: `Decision: install <names> (<date>, search <id>)`, or `install nothing`, followed by the note if one was given |

## What the script reads and keeps

- It reads only the two tables, the entry headings and the `Decision:` lines.
- It finds a table row by its first cell, ignoring case and the Markdown marks `*`, `` ` `` and `_`.
- It finds a search by the `search <id>)` text in its `Decision:` line. Keep that part when you edit the line by hand.
- Everything else you write is kept, including notes inside a search entry when the search is reported again.
- It keeps the file's line endings (LF or CRLF).
- If you delete the `## Searches` heading, the next report adds it again at the end.

Commit the file to share filters, sources and decisions with your team.
