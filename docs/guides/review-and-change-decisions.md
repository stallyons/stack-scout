---
title: Review and change decisions
description: Use the search history in stack-scout.md to see earlier choices, share them with your team and change a decision.
sidebar_position: 7
---

# Review and change decisions

Every search Stack Scout reports is kept in `stack-scout.md`, under Searches, newest first. Each entry has the table and a `Decision:` line. This page shows how to use that history.

## See earlier decisions

Open `stack-scout.md`, or ask the agent "What did we decide about background jobs?". The agent also reads the file by itself: `profile` and `search` print earlier decisions, so the agent can tell you when an earlier choice already covers a new request.

An entry looks like this:

```text
### 2026-12-15: Validate request bodies in the API

Searched npm, Awesome lists, Best of JS for "request validation", "schema validation".

| # | Name | Kind | Score | Fit | Popularity | Stars | Licence | Updated | Known issues | Why it fits |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | [zod](https://www.npmjs.com/package/zod) | package | 92 | 5/5 | 481M downloads a week | unknown | MIT | 2026-12 | no known issues | Works with Fastify schemas |

Decision: install zod (2026-12-15, search mxoj5ts0-3f9a). Smallest change to our handlers
```

The text after the closing parenthesis is the note the agent recorded with your choice.

## Share them with your team

Commit `stack-scout.md`. Everyone who runs Stack Scout in the project then uses the same filters and sources, and their agent sees the same decisions.

## Add your own notes

Write notes anywhere in the file, including inside a search entry. The script keeps them. When a search is reported again, its table is replaced and your notes inside that entry stay.

## Change a decision

Tell the agent, for example: "For the validation search, install valibot instead." The agent records the new choice with `decide` and the same run id:

```bash
node <skill>/scripts/scout.mjs decide --run mxoj5ts0-3f9a --install 2 --note "Smaller browser bundle"
```

The script replaces the `Decision:` line of that search. Row numbers refer to the table of that search. The run must still be in the cache; see [Compare more candidates in one table](compare-more-candidates.md#where-searches-are-kept).

You can also edit the `Decision:` line by hand. Keep the `(date, search <id>)` part, because the script finds the line by it.

## Record that you chose nothing

Say "none". The agent runs `decide --run <id> --none`, and the line becomes `Decision: install nothing (...)`.
