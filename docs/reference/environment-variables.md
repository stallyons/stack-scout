---
title: Environment variables and files
description: The optional environment variables Stack Scout reads and the files it writes.
sidebar_position: 6
---

# Environment variables and files

All settings live in [the scout file](scout-file.md). Nothing else is required. These environment variables are optional.

| Variable | Effect |
|---|---|
| `GITHUB_TOKEN` | Raises GitHub's limit of 10 searches a minute. Sent to `api.github.com` only. A token without any scope is enough |
| `GH_TOKEN` | Used when `GITHUB_TOKEN` is not set. Same effect |
| `STACK_SCOUT_CACHE` | Folder for stored searches and large lists. Default: a `stack-scout` folder in the system's temporary folder |

Set them in the environment the agent starts from. See [Raise the GitHub search limit](../guides/raise-the-github-search-limit.md).

## Files Stack Scout writes

| Path | Content | Kept |
|---|---|---|
| `stack-scout.md` in the project root | Filters, sources and search history | Until you delete it. Commit it |
| `runs/<id>.json` in the cache folder | One stored search, so `report`, `decide` and `--add` can find it by its run id | Until the folder is cleared |
| `lists/` in the cache folder | Large lists that change slowly, such as the Claude plugin directory | Used for one day, then fetched again |

Stack Scout installs nothing, runs no hooks and starts no background processes.
