---
title: How ranking works
description: Why the agent judges fit, why the script does the arithmetic, and why popularity is compared only within one source.
sidebar_position: 1
---

# How ranking works

Stack Scout splits the work between the agent and a script. The agent judges how well each candidate fits your project. The script gathers the facts and does the arithmetic. Fit counts for 72 of the 100 points, so the table puts first what fits your project, not what is most famous.

## The steps

1. **The agent states the need.** It reads your manifests, README and the code the new piece must connect to, and puts the need in one sentence.
2. **The script searches and filters.** It asks the sources, removes what is archived, abandoned, too old or not open source, and fetches evidence for the rest: licence, last update, version rules, known vulnerabilities, stars.
3. **The agent judges fit.** It gives each candidate a fit from 0 to 5 with a reason tied to your project. It may open a project page to check.
4. **The script scores.** It combines fit with popularity, reputation and upkeep, and prints the table.
5. **You choose.** Nothing is installed until you pick rows.

The exact formula is in [Filters and score](../reference/score.md).

## Why the agent judges fit

Word matching cannot tell that one PDF library suits a Laravel shop better than another. The agent has read your project, so it can. A script alone would rank by shared words. An agent alone could invent numbers and package names from memory.

The split keeps both strengths: every number in the table comes from a source, and every candidate exists. Fit can differ a little between agents, so the reason always stands next to it.

## Why fit weighs so much

With fit at half the score, a famous package with fit 3 could beat a lesser-known one with fit 5. At 72 points, two levels of fit are worth more than popularity, reputation and upkeep together. A popular candidate still wins a tie between equally good fits.

## Why popularity is compared within one source

Weekly npm downloads, Packagist totals, GitHub stars and Docker pulls measure different things on different scales. Raw numbers would let Docker pulls bury everything. Ranks would throw away size.

So each number becomes a value from 0 to 1 on a log scale, where 1 means "strong for this source", for example one million weekly npm downloads. The strong values are rules of thumb, not registry standards. When a source has no number, the stars of the repository count instead. With neither, popularity scores low rather than being guessed.

## How the shortlist stays varied

Before the agent judges anything, the script picks the shortlist, 30 candidates by default:

- **Sources take turns.** A source with big numbers cannot push the others out.
- **At most two packages per repository.** Large monorepos publish dozens of internal packages, which would otherwise fill the shortlist.
- **npm results are ordered by dependents.** A package others build on ranks above one that is only downloaded as a part of something else.
- **One entry per project.** When a repository and the package it publishes both appear, the package stands for both.

## Learn more

The decisions behind this design are recorded in the repository:

- [The agent judges fit, the script does the arithmetic](https://github.com/stallyons/stack-scout/blob/main/docs/adr/0002-the-agent-judges-fit.md)
- [Popularity is a log scale against each source's own strong value](https://github.com/stallyons/stack-scout/blob/main/docs/adr/0003-log-scale-popularity-per-source.md)
- [What was added to the first plan, and why](https://github.com/stallyons/stack-scout/blob/main/docs/adr/0005-what-was-added-to-the-first-plan.md)
