# Gemini CLI tool mapping

| Action a skill asks for | Gemini CLI |
|---|---|
| Load a skill | `activate_skill` |
| Read a file / several files | `read_file` / `read_many_files` |
| Create a file | `write_file` |
| Edit a file | `replace` |
| Run a shell command | `run_shell_command` |
| Search file contents / find files | `grep_search` / `glob` |
| Fetch a URL / search the web | `web_fetch` / `google_web_search` |
| Track tasks | `write_todos` |
| Dispatch a subagent | `invoke_agent` with `agent_name: "generalist"`; several calls in one response run in parallel |
| Ask the user a structured question | `ask_user` |
