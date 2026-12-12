# Muse tool mapping

| Action a skill asks for | Muse |
|---|---|
| Load a skill | read its SKILL.md with `read_file`, or the native skill tool |
| Read / create / edit a file | `read_file` / `write_file` / `edit_file` |
| Run a shell command | `bash` |
| Search contents / find files | `search` / `search` with `glob` |
| Fetch a URL / search the web | `web_fetch` / `web_search` |
| Track tasks | `write_todos` |
| Dispatch a subagent | `subagent_spawn` |
| Ask the user | `request_user_input` |
