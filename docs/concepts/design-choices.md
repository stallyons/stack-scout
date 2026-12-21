---
title: Design choices
description: Why Stack Scout is one skill with a bundled script, and why its settings and history share one Markdown file.
sidebar_position: 2
---

# Design choices

Two choices shape how you use Stack Scout: it is a skill with a script, not an MCP server, and it keeps everything in one Markdown file in your project.

## One skill with a bundled script

Stack Scout must work in 17 agents. All of them read Agent Skills. MCP setup differs from agent to agent and needs a running process.

So Stack Scout ships one skill, `find-packages`, with a Node.js script that has no dependencies. The cost is that Node.js 20 or later must be present. Without it, the skill falls back to calling the documented addresses by hand; see [Search without Node.js](../guides/search-without-nodejs.md).

The skill and the manifests for every agent are generated from one source folder, `src/`.

## One Markdown file for settings and history

`stack-scout.md` holds the filters, the sources and every search with its decision. A separate JSON settings file would be easier to parse, but it would split what people read from what the tool obeys.

Because the file is Markdown, you can read and edit it in any editor, review it in a pull request, and add notes. The script reads only the two tables, the search headings and the `Decision:` lines. Everything else you write stays. The format is in [The scout file](../reference/scout-file.md).

Keeping decisions in the project has a second effect: the next session, and the next person, sees what was chosen and why, and the agent does not ask again.

## Learn more

- [One skill with a bundled script, not an MCP server](https://github.com/stallyons/stack-scout/blob/main/docs/adr/0001-one-skill-with-a-bundled-script.md)
- [One Markdown file holds the settings and the history](https://github.com/stallyons/stack-scout/blob/main/docs/adr/0004-the-scout-file-is-settings-and-history.md)
