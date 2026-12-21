---
title: Set filters
description: Change how many results you get, the minimum fit, the maximum age and which licences Stack Scout shows.
sidebar_position: 5
---

# Set filters

Filters live in the Filters table of `stack-scout.md` in your project root. Every later search obeys them, in every session and for everyone who uses the committed file.

## Tell the agent

The simplest way is to say the limit. The agent writes it into the file:

```text
Nothing that makes us open our own code.
```

The agent sets Copyleft licences to `weak` for this: it keeps LGPL and MPL, and drops GPL and AGPL.

```text
Only show me the best five, and nothing older than a year.
```

## Edit the file yourself

Open `stack-scout.md` and change the Value column:

```text
| Filter | Value | What it does |
| --- | --- | --- |
| Results shown | 5 | At most this many recommendations (1 to 10) |
| Minimum fit | 3 | Leave out anything that fits the need less than this (0 to 5) |
| Last update within | 12 months | Leave out anything not updated for longer |
| Copyleft licences | weak | show: all. weak: only LGPL, MPL, EPL and similar, which leave your own code alone. hide: none |
| Unknown licences | hide | Things whose licence no source could confirm: show or hide |
```

The next command reads the new values. You do not need to restart the agent.

| Filter | Values | Default |
|---|---|---|
| Results shown | A whole number from 1 to 10 | `10` |
| Minimum fit | A whole number from 0 to 5 | `2` |
| Last update within | A number of months, such as `24 months` | `24 months` |
| Copyleft licences | `show`, `weak` or `hide` | `show` |
| Unknown licences | `show` or `hide` | `show` |

A value the script cannot read stops every command with an error that names the filter and the allowed values. See [Troubleshooting](../troubleshooting.md#a-filter-value-is-not-accepted).

## Limits the file has no setting for

Size, memory use, "must run on Alpine" and similar limits have no filter. Say them in the request. The agent puts them into the need and lowers the fit of candidates that break them.

## What you cannot turn off

Archived, abandoned and closed-source candidates are always left out. See [Filters and score](../reference/score.md#what-is-left-out).
