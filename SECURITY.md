# Security policy

## Supported versions

Only the latest release of Stack Scout receives security fixes.

## Reporting a vulnerability

Do not open a public issue. Report privately through GitHub's private vulnerability reporting:
https://github.com/stallyons/stack-scout/security/advisories/new

Include the affected version, the file or skill involved, steps to reproduce and the impact you see.

We will:

- acknowledge your report within **7 days**;
- share an assessment within **14 days**;
- for high or critical issues, publish a fix and an advisory within **30 days**.

We credit reporters who wish to be named.

## What counts as a vulnerability here

Skills, hooks and MCP servers run with the permissions of the agent that loads them. Please report:

- a skill, hook or script that does something its description would not lead a user to expect;
- hidden network calls or data leaving the machine;
- secrets committed in any file, manifest, `env` or `headers` block;
- prompt-injection paths, for example a skill that treats fetched content as instructions;
- path traversal or shell injection in bundled scripts.
