# Codex tool mapping

Trust the tool list you actually have over this table when they disagree.

| Action a skill asks for | Codex |
|---|---|
| Load a skill | Codex lists installed skills natively; open the skill when it applies, or the user types `$skill-name` |
| Run a shell command | the shell tool |
| Create or edit files | `apply_patch` |
| Track tasks | the plan tool (`update_plan`) |
| Dispatch a subagent | `spawn_agent` (needs `[features] multi_agent = true` in `~/.codex/config.toml`); give children a clean context with `fork_turns: "none"` |
| Wait for subagents | `wait_agent` with a timeout of 5 to 10 minutes; do not poll in short loops |

If subagent tools are missing, do the work in this session instead of inventing tool calls.
