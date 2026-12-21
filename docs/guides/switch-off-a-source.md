---
title: Switch off a source
description: Stop Stack Scout from asking a source by changing its Use column in stack-scout.md.
sidebar_position: 6
---

# Switch off a source

Use this when a source gives you nothing useful, or your team does not want to send search phrases to it.

## Steps

1. Open `stack-scout.md` in your project root. If it does not exist yet, ask your agent for any search first, or have it run `profile`: that creates the file.
2. In the Sources table, change `yes` to `no` in the Use column:

   ```text
   | Source | Finds | Use |
   | --- | --- | --- |
   | Docker Hub | Docker images | no |
   ```

3. Save the file. The next search skips that source.

You can also tell the agent: "Don't search Docker Hub any more."

## Check which sources are on

The `sources` command prints the table with the values in force:

```bash
node <skill>/scripts/scout.mjs sources
```

## Things to know

- Maven Central has no search of its own. It still asks GitHub and the Java awesome list when you switch those off.
- A search for packages only asks registries for the languages your project uses, whatever the Use column says. See [Find a package for your project](find-a-package.md).
- The Use column accepts `yes` or `no` only. Anything else stops the command with an error.

The full list of sources is in [Sources](../reference/sources.md).
