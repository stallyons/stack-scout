Kimi Code tool mapping for these skills:

- When a skill says to ask the user, offer choices or wait for a choice, call `AskUserQuestion` (1 question, 2 to 4 options, recommended option first with "(Recommended)").
- When a skill says to track tasks or refers to `TodoWrite`, use `TodoList`.
- When a skill says to dispatch a subagent, use `Agent` with a Kimi subagent type: `coder` for implementation and review, `explore` for read-only exploration, `plan` for planning. Never pass `general-purpose`.
- When a skill refers to the `Skill` tool, use Kimi Code's native `Skill` tool.
- Use `Read`, `Write`, `Edit`, `Bash`, `Grep`, `Glob`, `FetchURL` and `WebSearch` by those names.
