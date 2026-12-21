---
title: Compare more candidates in one table
description: Add a package you know, or results from other search phrases, to an earlier search so one table ranks them all.
sidebar_position: 4
---

# Compare more candidates in one table

Use this when the table misses an option you know, or you want to compare results from different phrases side by side.

## Ask

After a search, name what is missing:

```text
Also compare it with valibot and superstruct.
```

The agent adds the new candidates to the same search with `--add` and the run id the first search printed. The run id also stands in `stack-scout.md`, at the end of the `Decision:` line of each search.

```bash
node <skill>/scripts/scout.mjs search --add mxoj5ts0-3f9a --query "valibot" --query "superstruct"
```

The new candidates are numbered after the existing ones. Names already in the search are not added twice. If every result was already there, the script prints `Nothing new: every result was already in this search.`

The agent then judges fit for the new candidates too and reports one table that ranks all of them.

## Change the kinds

`--add` takes `--kinds` as well, so you can mix kinds in one table. Without it, `--add` searches packages, even when the first search was for something else. For example, add Docker images to a search for repositories:

```bash
node <skill>/scripts/scout.mjs search --add mxoj5ts0-3f9a --query "web analytics" --kinds image
```

## Where searches are kept

A search lives in the cache folder, under `runs/`, so later commands can find it by its id. The cache is the system's temporary folder unless you set `STACK_SCOUT_CACHE`. If the system clears that folder, the run id stops working: run the search again. See [Environment variables](../reference/environment-variables.md).

## Common mistake

`--add` takes a run id, not a package name. Put the name in `--query`:

```text
Error: There is no search "valibot". --add takes the run id that `search` printed; put the name in --query: search --add <run id> --query "<name>"
```
