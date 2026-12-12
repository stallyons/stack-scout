# OpenCode tool mapping

Skill ids are bare names (drop any `plugin-name:` prefix).

| Action a skill asks for | OpenCode V1 | OpenCode V2 |
|---|---|---|
| Load a skill | `skill` with `name` | `skill` with `id` |
| Read a file | `read` | `read` |
| Create, edit or delete files | `apply_patch` | `patch` (`patchText`), or `write` / `edit` |
| Run a shell command | `bash` | `shell` |
| Search / find files | `grep`, `glob` | `grep`, `glob` |
| Fetch a URL | `webfetch` | `webfetch` (`websearch` to search) |
| Track tasks | `todowrite` | no todo tool: keep a checklist in a Markdown file |
| Dispatch a subagent | `task` with `subagent_type: "general"` | `subagent` with `agent: "general"` |
