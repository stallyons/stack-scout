---
title: Commands
description: Every command and option of the scout.mjs script that the find-packages skill runs.
sidebar_position: 1
---

# Commands

The `find-packages` skill runs one script, `scripts/scout.mjs`, in the skill's folder. The agent runs it for you. You can also run it yourself, for example from a clone of the repository, where it is `skills/find-packages/scripts/scout.mjs`.

```bash
node <skill>/scripts/scout.mjs <command> [options]
```

Run every command from the root of your project. The script reads the manifest files there and writes `stack-scout.md` there.

| Command | What it does |
|---|---|
| [`help`](#help) | Prints the usage |
| [`profile`](#profile) | Prints what the project uses, the filters in force and earlier decisions |
| [`sources`](#sources) | Prints every source and whether it is switched on |
| [`search`](#search) | Asks the sources and prints a numbered shortlist |
| [`report`](#report) | Scores the judged candidates and prints the comparison table |
| [`decide`](#decide) | Records the user's choice and prints the install commands |

## help

```bash
node <skill>/scripts/scout.mjs help
```

Prints the usage. Running the script with no command does the same.

## profile

```bash
node <skill>/scripts/scout.mjs profile
```

Prints:

- Each manifest file found, with its dependencies and version rules. See [Find a package for your project](../guides/find-a-package.md#what-the-agent-searches) for the files it reads.
- The filters in force.
- Earlier decisions from `stack-scout.md`.

It creates `stack-scout.md` when the file is missing. It does not use the network.

## sources

```bash
node <skill>/scripts/scout.mjs sources
```

Prints the Sources table with the Use values from `stack-scout.md`, or `yes` for every source when the file does not exist. It does not create the file.

## search

```bash
node <skill>/scripts/scout.mjs search --need "<what is missing>" --query "<short phrase>" [--query ...] [--kinds ...] [--ecosystems ...] [--limit 30]
node <skill>/scripts/scout.mjs search --add <run id> --query "<other phrase or package name>" [--query ...] [--kinds ...]
```

| Option | Required | Default | What it does |
|---|---|---|---|
| `--need` | Yes, unless `--add` is given | | One sentence that says what the project is missing |
| `--query` | Yes, one or more | | A short phrase sent to the sources. At most 80 characters. Repeat the option for more phrases |
| `--kinds` | No | `package` | Comma-separated: `package`, `repo`, `image`, `skill`, `plugin`, `mcp` |
| `--ecosystems` | No | The languages of the manifest files found | Comma-separated: `node`, `php`, `python`, `go`, `dotnet`, `java`, `ruby`, `rust`. Used for `package` searches |
| `--limit` | No | `30` | How many candidates the shortlist holds, from 1 to 60 |
| `--add` | No | | The run id of an earlier search. New candidates join that search and keep numbering after it |

Output, in this order:

1. `Run: <id>`, the run id for `report`, `decide` and `--add`.
2. Up to 5 earlier decisions from `stack-scout.md`.
3. `Sources that failed:` with one line per source, when any failed.
4. The shortlist, one candidate per entry: `[number] kind name | facts`, then its description on the next line.
5. `Left out:` up to 8 dropped candidates with the reason, and how many more.

The search is stored in the cache folder under `runs/<id>.json`. See [Environment variables](environment-variables.md).

## report

```bash
node <skill>/scripts/scout.mjs report --run <run id> --fit "<number>=<0 to 5> <reason>" [--fit ...]
```

| Option | Required | What it does |
|---|---|---|
| `--run` | Yes | The run id that `search` printed |
| `--fit` | Yes, one or more | The agent's judgement for one candidate: its shortlist number, a fit from 0 to 5, and a reason. Example: `--fit "3=5 Made for Laravel"` |

Each candidate may appear in one `--fit` only, and every `--fit` needs a reason.

The script keeps the candidates whose fit reaches the Minimum fit filter, sorts them by [score](score.md), and keeps as many as the Results shown filter allows. It then looks up stars gained in 30 days and copyleft dependencies for those rows, and prints:

1. The [comparison table](comparison-table.md).
2. `Install commands:`, one per row.
3. A reminder to ask the user and run `decide`.

It writes a search entry to `stack-scout.md` with the table and `Decision: pending (search <id>)`. Reporting the same run again replaces that entry and keeps your notes inside it.

When no candidate reaches the minimum fit, the command fails with an error and writes nothing.

## decide

```bash
node <skill>/scripts/scout.mjs decide --run <run id> --install <rows> [--note "<why>"]
node <skill>/scripts/scout.mjs decide --run <run id> --none [--note "<why>"]
```

| Option | Required | What it does |
|---|---|---|
| `--run` | Yes | The run id |
| `--install` | One of `--install` or `--none` | Comma-separated row numbers of the comparison table, such as `1,3` |
| `--none` | One of `--install` or `--none` | The user chose nothing |
| `--note` | No | Why. Kept after the decision, up to 300 characters |

The script replaces the `Decision:` line of that search in `stack-scout.md`, then prints the install command of each chosen row. Run `report` first. The one exception: `--none` works on a search that was never reported, and records the search without a table.

The install command follows the tool your project already uses:

| The candidate's command | Becomes, when the project root has |
|---|---|
| `npm install` | `pnpm add` with `pnpm-lock.yaml`, `yarn add` with `yarn.lock`, `bun add` with `bun.lock` or `bun.lockb` |
| `pip install` | `uv add` with `uv.lock`, `poetry add` with `poetry.lock`, `pipenv install` with `Pipfile` |

Other commands come from the source:

| Source | Install command |
|---|---|
| npm | `npm install <name>` |
| Packagist | `composer require <name>` |
| PyPI | `pip install <name>` |
| pkg.go.dev | `go get <path>` |
| NuGet | `dotnet add package <id>` |
| Maven Central | `Add to pom.xml or build.gradle: <group>:<artifact>:<version>` |
| RubyGems | `bundle add <name>` |
| crates.io | `cargo add <name>` |
| GitHub, awesome lists, OpenAlternative, Best of JS | `git clone <url>.git` for a repository. Best of JS gives `npm install <name>` for a project published on npm |
| awesome-selfhosted | `git clone <url>.git` when the code is on GitHub, otherwise `See <url>` |
| Docker Hub | `docker pull <name>` |
| skills.sh | `npx skills add <source>@<skill>` |
| Claude plugin directory | `claude plugin install <name>@claude-plugins-official` |
| GitHub topic claude-code-plugin | `Follow the install section of <url>` |
| MCP Registry | `MCP server command: npx -y <package>@<version>` (or `uvx`, or `docker run -i --rm`), `MCP server address: <url>` for a remote server, or a pointer to the project page |
| awesome-mcp-servers | `Read how to start it: <url>` |

## Exit codes and errors

| Code | Meaning |
|---|---|
| `0` | The command succeeded |
| `1` | The command failed. The output starts with `Error:` and says what to change |
| `2` | Node.js is older than version 20 |

Common errors are explained in [Troubleshooting](../troubleshooting.md).
