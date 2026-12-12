# Hermes Agent tool mapping

| Action a skill asks for | Hermes |
|---|---|
| Load a skill | `skill_view("plugin-name:skill-name")`; if not found, `read_file` on the skill's SKILL.md |
| Read a file | `read_file` |
| Create a file | `write_file` |
| Edit a file | `patch` |
| Run a shell command / find files | `terminal` |
| Search file contents | `search_files` |
| Fetch a URL / search the web | `web_extract(urls=[...])` / `web_search(query=...)` |
| Track tasks | `todo` |
| Dispatch a subagent | `delegate_task(goal=..., context=..., toolsets=[...], role="leaf")` |
