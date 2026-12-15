---
title: Raise the GitHub search limit
description: Set GITHUB_TOKEN or GH_TOKEN so Stack Scout can make more GitHub searches a minute.
sidebar_position: 9
---

# Raise the GitHub search limit

GitHub allows 10 anonymous searches a minute. Several parts of Stack Scout use GitHub: the GitHub source, Maven Central, the GitHub topic for plugins, and the stars, licence and upkeep facts of candidates that have a GitHub repository. With many phrases or kinds you can reach the limit. The script then lists a failure under "Sources that failed", for example:

```text
GitHub (stars, licence, upkeep): the limit for anonymous use is reached. Wait a minute, or set GITHUB_TOKEN for a higher limit
```

A token raises the limit. A token without any scope is enough.

## Steps

1. Create a GitHub token with no scopes. A new token with no scopes is safer than your everyday one.
2. Make it available to the agent as `GITHUB_TOKEN` or `GH_TOKEN`, in the shell that starts the agent. If you use the GitHub CLI, you can take its token instead, with the scopes it already has:

   ```bash
   export GITHUB_TOKEN="$(gh auth token)"
   ```

   ```powershell
   $env:GITHUB_TOKEN = (gh auth token)
   ```

3. Start the agent from that shell and search again.

## What happens to the token

The script sends the token only to `api.github.com`. It does not write it to `stack-scout.md` or the cache. Keep it out of files in your project.

If you do not want a token, wait a minute and ask the agent to search again.
