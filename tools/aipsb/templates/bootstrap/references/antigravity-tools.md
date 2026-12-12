# Antigravity (agy) tool mapping

| Action a skill asks for | Antigravity |
|---|---|
| Dispatch a subagent | `invoke_subagent` with `TypeName` `self` (full capability) or `research` (read-only) |
| Track tasks | a task artifact: `write_to_file` with `IsArtifact: true` and `ArtifactType: "task"`, updated with `replace_file_content` as steps finish |

Antigravity has no todo tool. `manage_task` manages background processes; it is not a checklist.
