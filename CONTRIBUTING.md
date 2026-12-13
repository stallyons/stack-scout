# Contributing

Bug reports, corrections to a source and new sources are welcome.

## Layout

| Path | What it is |
|---|---|
| `src/skills/find-packages/SKILL.md` | What the agent reads |
| `src/skills/find-packages/scripts/` | The script the agent runs. No dependencies, Node.js 20 or later |
| `src/skills/find-packages/scripts/lib/sources/` | One object per source |
| `tests/` | Tests. They drive the command line with recorded answers and never touch the network |
| `tests/lab/` | Docker lab: real agents, a fake model, no accounts. `node tests/lab/run.mjs claude codex` |
| `docs/adr/`, `GLOSSARY.md` | Decisions and the words we use |
| `skills/`, `.claude-plugin/` and the other manifests | Generated from `src/` by `npm run generate`. Do not edit |

## Branches

`main` holds releases. Work starts from `develop` and returns to it. Releases merge `develop` into `main` and get a tag.

## A change, step by step

1. Write a test in `tests/` that shows the behaviour you want, and see it fail. Tests go through `run(argv, env)`, the same way an agent uses the script.
2. Make it pass.
3. Run `node tests/run.mjs`, `npm run generate` and `npm run validate`.
4. Add a line under `## [Unreleased]` in `CHANGELOG.md`.

## Adding a source

A source must be free, need no account, and allow automated requests in its robots.txt and terms.

1. Add an object next to its neighbours in `lib/sources/` with `id`, `name`, `site`, `kinds` and `search(http, query)`. `search` returns candidates with at least `name`, `url` and `install`.
2. Add `signal` with a unit and the value that counts as strong for this source, `repo` when the source knows it, and `ecosystem` when it serves one language.
3. List it in `lib/sources/index.mjs` and in `references/sources.md`.
4. Add a test with a recorded answer, then run `node tests/live/check-sources.mjs <id>`.

## Maintainers

- Faizan Afzal ([@thefaizan](https://github.com/thefaizan), faizan@stallyons.com), [STALLYONS TECHNOLOGIES](https://www.stallyons.com).
- Time: about 3 to 4 hours a week. Issues get a first reply within 7 days, and pull requests a review within 14 days.

Everyone who takes part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
