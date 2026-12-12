---
name: find-packages
description: "Find Packages for this project. Use when the user asks for find packages or mentions find-packages. Not for unrelated general questions."
license: MIT
metadata:
  author: "stallyons"
  version: "0.1.0"
---

# Find Packages

<!-- REPLACE: 1 to 3 sentences. What this skill achieves and the one thing it must never do.
     Do not restate the description. Do not explain what the model already knows.
     Delete every HTML comment in this file before release: `aipsb lint-skill` flags leftovers. -->

## When to use

<!-- Short bullets: triggers, then counter-triggers. Optional for Claude (the description covers it),
     useful for Hermes and for human readers. -->
- REPLACE: situation where this skill applies
- Don't use for: REPLACE: near-neighbour task (name the skill to use instead)

## Inputs

<!-- What the skill needs (paths, IDs, files) and what to ask the user when one is missing.
     Ask only for what blocks the work. -->
- REPLACE: input, and what to do when it is missing

## Procedure

<!-- Match freedom to fragility per step: prose for judgement, a template for preferred patterns,
     an exact command for fragile or irreversible steps. End each step with a checkable "done when".
     Keep the copyable checklist for flows longer than 3 steps; delete it otherwise. -->
Copy this checklist and tick items off as you go:
- [ ] 1. REPLACE: step
- [ ] 2. Validate
- [ ] 3. Verify

1. **REPLACE: step name.** Imperative instruction. Add why in one clause only when it is not obvious. Done when REPLACE: checkable criterion.
2. **Validate.** Run `REPLACE: exact command`. If it fails, fix the reported item and run it again. Continue only when it passes.
3. **Verify.** See Verification.

## Output format

<!-- A strict template when tools or people parse the output; a "sensible default" otherwise.
     Delete this section if the skill produces no structured output. -->
```text
REPLACE: exact output template
```

## Examples

<!-- 1 to 3 short, concrete input and output pairs. They teach style better than rules do. -->
**Input:** REPLACE: a realistic request
**Output:** REPLACE: what the skill produces

## Pitfalls

<!-- Known limits, things that look broken but are not, platform gating. Delete if empty. -->
- REPLACE: pitfall

## Verification

<!-- How to prove the skill worked: a command, a file that must exist, a check that must pass. -->
- REPLACE: check

## References

<!-- One level deep. Say WHEN to read each file and whether to RUN or READ a script.
     Put a table of contents at the top of any reference over 100 lines. Delete unused lines. -->
- REPLACE: `references/<topic>.md`: read when <condition>.
- REPLACE: `scripts/<tool>`: run it (do not read it) to <purpose>. Prints <format>.
- REPLACE: `assets/<file>`: copy it into the output when <condition>.
