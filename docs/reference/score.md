---
title: Filters and score
description: Which candidates Stack Scout leaves out, and how it computes the score from 0 to 100 that orders the table.
sidebar_position: 4
---

# Filters and score

Stack Scout first removes candidates that break a rule, then orders the rest by a score from 0 to 100. Why it works this way is in [How ranking works](../concepts/how-ranking-works.md).

## What is left out

During `search`, a candidate is dropped for the first reason that applies. The reason is shown after `Left out:`.

| Reason shown | When | Can you turn it off? |
|---|---|---|
| `unusual name` | The name has spaces or characters that no package or repository name uses | No |
| `abandoned` | The registry marks it deprecated or abandoned | No |
| `archived` | Its repository is archived | No |
| `no open-source licence` | Its licence is closed, such as `UNLICENSED`, BUSL, SSPL, Elastic, Commons Clause, or a non-commercial or no-derivatives Creative Commons licence | No |
| `copyleft licence` | Any copyleft licence, when Copyleft licences is `hide` | Yes |
| `strong copyleft licence` | GPL, AGPL and similar, when Copyleft licences is `weak` | Yes |
| `licence unknown` | No source could confirm a licence, when Unknown licences is `hide` | Yes |
| `last update YYYY-MM` | Last updated longer ago than Last update within | Yes, by raising the value |

During `report`, the script also leaves out candidates whose fit is below Minimum fit, and keeps at most Results shown rows. The filters are set in [the scout file](scout-file.md#filters).

### How licences are read

- Identifiers follow [SPDX](https://spdx.org/licenses/). Common spellings such as `Apache 2`, `MIT License` or `GNU GPL v3` are recognised.
- With `OR`, you may choose, so the most open option counts. `MIT OR GPL-3.0-only` counts as MIT.
- With `AND`, all apply, so the strictest counts. `MIT AND GPL-3.0` counts as GPL-3.0.
- Weak copyleft: LGPL, MPL, EPL, CDDL and MS-RL. They ask for changes to the library itself, not for the code that uses it. Other copyleft licences are strong.

## The score

```text
score = round(100 × (0.72 × fit/5 + 0.12 × popularity + 0.08 × reputation + 0.08 × upkeep))
        − 10 when the latest version has known vulnerabilities
```

The score never goes below 0. Each part except fit is a value from 0 to 1.

| Part | Weight | Comes from |
|---|---|---|
| Fit | 72 | The agent's judgement from 0 to 5 |
| Popularity | 12 | The source's own number, on a log scale against the source's strong value |
| Reputation | 8 | Stars, an official or verified publisher, and curated lists |
| Upkeep | 8 | Months since the last update |
| Known vulnerabilities | minus 10 | OSV reports at least one for the latest version |

One level of fit is worth about 14 points. Two levels are worth about 29: more than popularity, reputation and upkeep together.

### Fit

The agent gives every candidate a fit with a reason tied to your project:

| Fit | Meaning |
|---|---|
| 5 | Does the whole job and suits the project's framework and versions |
| 4 | Does the job with a little glue |
| 3 | Does most of it, or needs real work to connect |
| 2 | Only helps with part of it |
| 0 to 1 | Wrong job, wrong platform, or its version rules exclude this project |

### Popularity

```text
popularity = min(1, log10(1 + value) / log10(1 + strong))
```

`value` is the source's own number, such as weekly npm downloads. `strong` is the value that counts as strong for that source, listed in [Sources](sources.md). When a source has no number of its own, or none for this candidate, the stars of the repository are used, with 20,000 stars as strong. With neither, popularity is 0.

### Reputation

```text
reputation = min(1, 0.7 × stars strength + 0.6 if verified + 0.3 if listed in a curated list)
```

Stars strength uses the popularity formula with 20,000 stars as strong. "Verified" means an official image or verified publisher on Docker Hub, or a verified owner on NuGet.

### Upkeep

Upkeep is full (1) for an update in the last 3 months. It falls in a straight line to 0 at the Last update within filter, 24 months by default. When the update date is unknown, upkeep is 0.3. The update date is the later of the latest release and the last push to the repository.

## Worked example

zod, fit 5, 481 million npm downloads a week, unknown stars, updated this month, no known vulnerabilities:

| Part | Value | Points |
|---|---|---|
| Fit | 5/5 = 1 | 72 |
| Popularity | 481M against 1M strong: capped at 1 | 12 |
| Reputation | No stars known, not verified, not listed: 0 | 0 |
| Upkeep | Updated within 3 months: 1 | 8 |
| **Score** | | **92** |
