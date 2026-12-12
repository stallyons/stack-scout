# One skill with a bundled script, not an MCP server

Stack Scout must work in 17 agents. All of them read Agent Skills, while MCP setup differs per agent and needs a running process. We ship one skill, `find-packages`, with a Node script that has no dependencies. The cost is that Node 20 or later must be present; without it the skill falls back to calling the documented endpoints by hand.
