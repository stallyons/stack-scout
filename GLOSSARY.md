# Stack Scout

Stack Scout helps an AI agent find free, healthy open-source building blocks that fit the project it is working in, and leaves the choice to the user.

## Language

### Asking

**Need**:
One sentence that says what the project is missing, such as "email a PDF invoice after payment".
_Avoid_: Requirement, objective, prompt

**Query**:
A short noun phrase sent to a source, such as `pdf invoice`. One need usually has two to four queries.
_Avoid_: Keyword, search string

**Project profile**:
What the project already uses: its ecosystems, frameworks, dependencies and licence.
_Avoid_: Context, stack info

**Kind**:
The type of thing being looked for: package, repo, skill, plugin, MCP server, or image.
_Avoid_: Category, type

### Finding

**Source**:
A free public registry, catalogue or curated list that can be searched without an account.
_Avoid_: Provider, datasource, API

**Candidate**:
One thing a source returned, before anyone decided whether it is any good.
_Avoid_: Result, hit, match

**Evidence**:
The facts that support a candidate: popularity signal, stars, licence, last release, publisher, known vulnerabilities.
_Avoid_: Metadata, stats

**Filter**:
A rule that removes a candidate outright, such as "not archived" or "has an open-source licence".
_Avoid_: Gate, criterion

### Choosing

**Fit**:
How well a candidate answers the need in this project, judged from 0 to 5 by the agent that knows the project.
_Avoid_: Relevance, match score

**Score**:
The single number from 0 to 100 that orders candidates, made from fit, popularity, reputation and upkeep.
_Avoid_: Rank, rating

**Shortlist**:
The candidates that passed the filters and are sent to the agent to be judged for fit.
_Avoid_: Results list

**Recommendation**:
One of the at most 10 candidates shown to the user in the comparison table.
_Avoid_: Top pick, suggestion

**Decision**:
What the user chose to install, or that they chose nothing.
_Avoid_: Selection, approval

**Scout file**:
The `stack-scout.md` file in the user's project. It holds the filters and sources, and every past search with its decision.
_Avoid_: Report, log, config
