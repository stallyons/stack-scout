---
title: The comparison table
description: What each column of the Stack Scout comparison table shows and what its special values mean.
sidebar_position: 5
---

# The comparison table

`report` prints one table with at most 10 rows, best score first. The same table is saved in [the scout file](scout-file.md#searches). The agent shows it to you unchanged, then names its pick.

```text
| # | Name | Kind | Score | Fit | Popularity | Stars | Licence | Updated | Known issues | Why it fits |
```

## Columns

| Column | Shows | Special values |
|---|---|---|
| # | The row number. Use it to choose: "install rows 1 and 3" | |
| Name | The candidate's name, linked to its page on the source | |
| Kind | `package`, `repo`, `image`, `skill`, `plugin` or `mcp` | |
| Score | 0 to 100. See [Filters and score](score.md) | |
| Fit | The agent's judgement, such as `4/5` | |
| Popularity | The source's own number and unit, such as `481M downloads a week` or `55M pulls` | `-`: the source has no number of its own, so the Stars column speaks for it. `unknown`: the source has a number, but not for this candidate |
| Stars | GitHub stars of the repository behind it, linked to its star history on star-history.com. `(+1.2K in 30 days)` when the repository gained stars recently | `unknown`: no GitHub repository, or its stars could not be fetched |
| Licence | The SPDX identifier, with `(copyleft)` after copyleft licences. For Node, PHP and Python packages, up to two copyleft direct dependencies follow: `brings in crontab: LGPL-2.1 (copyleft)` | `licence unknown`: no source could confirm a licence |
| Updated | Year and month of the latest release or push, whichever is later | `unknown` |
| Known issues | Published vulnerabilities in the latest version, from OSV: `no known issues` or `2 known issues` | `issues not checked`: the check failed for this package. `not checked`: the kind has no free vulnerability database, as for repositories, images, skills, plugins and MCP servers |
| Why it fits | The agent's reason, tied to your project. The script adds the language version the candidate needs (`Needs php ^8.2`) and the curated lists it appears in (`Listed in awesome-selfhosted`) | |

Numbers are shortened: `K` for thousands, `M` for millions, `B` for billions.

## How to read it

- Popularity is only comparable within one source. A million npm downloads and a million Docker pulls mean different things.
- "No known issues" means none are published, not that the code was audited.
- `unknown` means nobody could confirm the fact. Check the project page before you pick a row with an unknown licence.
- Copyleft is free but has conditions. GPL and AGPL can require you to share your own source code. LGPL and MPL ask that only for changes to the library.

## Below the table

The agent adds:

```text
My pick: <name>, because <reason from this project>. <The trade-off.>
Which should I install? Give the row numbers, or say none.
```

When you only asked to see options, the question is replaced with a note on how to install a row later. The agent also corrects in one line anything it found to be different, such as a licence shown as unknown, and names any source that failed, so you know the search was not complete.
