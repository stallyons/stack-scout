# Changelog

All notable changes to Stack Scout are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.2] - 2026-12-13
### Changed

- README: Devin CLI and the Grok Build desktop app (formerly Cursor) are tested, with an account and a real model.
- When the user only wants to see options, the answer ends with how to install a row later.

### Fixed

- The skill tells agents to call a package official only when it belongs to the project's own organization.
- `search --add` with a package name instead of a run id now explains what to write; the old message named the wrong option.

## [1.0.1] - 2026-12-13
### Changed

- README: a real example for every kind of result, and install notes for Grok Build, the new name of Cursor.

### Fixed

- Go packages without a known number of importers no longer show "-1 importers".

## [1.0.0] - 2026-12-13

### Added

- `find-packages` skill: the agent states the need, searches, judges how well each candidate fits the project, and shows up to 10 recommendations in one table. It installs only what you choose.
- 19 free sources: npm, Packagist, PyPI, pkg.go.dev, NuGet, Maven Central, RubyGems, crates.io, GitHub, Docker Hub, skills.sh, the Claude plugin directory, GitHub plugin repositories, the MCP Registry, awesome lists, awesome-selfhosted, OpenAlternative, Best of JS and awesome-mcp-servers.
- Evidence for every candidate: licence, last update, version rules, known vulnerabilities, stars, and copyleft parts that a Node, PHP or Python package brings along.
- `stack-scout.md` in your project: editable filters and sources, search history and decisions.
- Packages for 17 agent platforms. 13 agents install the plugin and run its script in a repeatable Docker lab (`tests/lab`); Cursor and Devin need an account and were not tested.
