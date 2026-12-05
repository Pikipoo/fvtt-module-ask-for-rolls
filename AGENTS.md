# AGENTS.md / CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) and other coding agents when working with code in this repository.

## Project

A Foundry VTT 14 module for the `wfrp4e` system only. That one system runs both WFRP 4e and 5e, picked by the world's Test Rules setting (`editionSettings.tests`), so every Test path must work under both.

v1 is specified in `.scratch/ask-for-rolls-v1/spec.md`. Its tickets in `issues/` record the decisions and live-test findings behind the code: read the ticket for the area you change. Its keystone is ADR-0001: a Roll Request is a chat message that stores its own state, and the active GM's client records each Response in it.

The build writes `dist/module.json` from `src/module.json`, taking `version` from `package.json`, or from the `GH_TAG` release tag along with `download`. `dist/` is the module folder that `bun run deploy` installs.

## Development

1. Use `clean-code` for code changes in any language, plus the skills that match the change:
   - `typescript-patterns` for TypeScript
   - `foundry-vtt-dev` for Foundry APIs, `src/module.json`, and localization
   - `handlebars-pure-patterns` for Handlebars templates
   - `css-expert` for `src/styles/`
   - `impeccable` for UI design
   - `vite-patterns` for `vite.config.ts`
   - `bash-pro` for shell scripts
   - `documentation-templates` for `README.md` and `CHANGELOG.md`
   - `foundry-session` for checking a change in a running Foundry world, driven with the Playwright MCP tools
2. Use Context7 for library and API documentation, code generation, setup, and configuration.
3. Run `bun run test:run` and `bun run build` (which also type-checks) after code changes. Write all tests with Vitest, including tests for shell scripts. For one file or test: `bun run test:run <file> -t '<name>'`; plain `bun test` starts Bun's own runner instead of Vitest.
4. Then deploy and test live in Foundry, as `docs/agents/foundry-control.md` describes: the smoke test after every change, plus a feature test for each behaviour that needs `game`, hooks, documents, or the DOM. A change is done when both pass.

Where a skill disagrees with this repository, follow the repository. Known cases:

- `clean-code`: step 3 replaces its verification scripts, which are not installed.
- `bash-pro`: step 3 replaces Bats.
- `foundry-vtt-dev`: types come from the `fvtt-types` package.
- `foundry-session`: its world name, bundle path, and tool names come from a Shadowrun 5e project.
- `typescript-testing` targets the Composio monorepo, and `github-workflow-automation` is built on `ruv-swarm` and `claude-flow`. For tests use steps 3 and 4; for workflows follow the existing files in `.github/workflows/`.

## Branches and releases

- Git-flow: `feature/<slug>` branches off `develop` and merges back into it; `release/X.Y.Z` merges into both `main` and `develop`.
- The release commit, titled `vX.Y.Z`, sets the version in both `package.json` and `src/module.json` and adds the `CHANGELOG.md` entry. Publishing the GitHub release runs `.github/workflows/ci-cd-publish-release.yml`, which builds from the tag and attaches `module.json` and `module.zip`.

## Agent skills

### Issue tracker

Issues and specs are local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default roles, recorded on each issue's `Status:` line. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Design

`PRODUCT.md` (users, purpose, principles) and `DESIGN.md` (visual rules, detailed in `.impeccable/design-full.md`), both kept by `impeccable`. Every change to `public/templates/` or `src/styles/` follows `DESIGN.md`'s rules.

### Foundry source

The code of Foundry core, the `wfrp4e` system, `warhammer-lib`, and other modules, installed or on GitHub. Read `docs/agents/foundry-source.md` before designing, writing, or debugging code that calls, hooks into, or overrides any of them.

### Foundry control

Starting Foundry, logging in, deploying, live testing, and session actions. Read `docs/agents/foundry-control.md` before any Playwright or `foundry-mcp` call.
