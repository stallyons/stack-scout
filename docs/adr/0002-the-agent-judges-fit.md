# The agent judges fit, the script does the arithmetic

The owner wants results ranked by closeness to the project. Word matching cannot tell that a "PDF invoice" need in a Laravel shop is better served by one library than another, but the agent has read the project and can. So the script searches, filters and scores evidence, then stops and hands over a shortlist. The agent gives each candidate a fit from 0 to 5 with a short reason, and the script combines that with the evidence and renders the table.

## Considered options

- **Script only**: repeatable, but ranks by shared words.
- **Agent only**: understands the project, but can invent numbers and package names from memory.

## Consequences

Every number in the table comes from a source and every candidate exists. Fit can differ slightly between agents, so the reason is always shown next to it.
