# Pi tool mapping

Pi has native skills but no `Skill` tool: when a skill applies, read its SKILL.md with `read` (that is Pi's skill mechanism), or the user runs `/skill:name`.

| Action a skill asks for | Pi |
|---|---|
| Read / write / edit files | `read`, `write`, `edit` |
| Run a shell command | `bash` |
| Search / find / list | `grep`, `find`, `ls` (when enabled) |
| Dispatch a subagent | an installed subagent tool such as `subagent` from `pi-subagents`; otherwise do the work in this session |
| Track tasks | an installed todo tool; otherwise a checklist in the plan file or `TODO.md` |
