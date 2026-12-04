# AGENTS.md / CLAUDE.md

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
3. Run `bun run test:run` and `bun run build` (which also type-checks) after code changes. Write all tests with Vitest, including tests for shell scripts.
4. Then deploy and test live in Foundry, as `docs/agents/foundry-control.md` describes: the smoke test after every change, plus a feature test for each behaviour that needs `game`, hooks, documents, or the DOM. A change is done when both pass.

Where a skill disagrees with this repository, follow the repository. Known cases:

- `clean-code`: step 3 replaces its verification scripts, which are not installed.
- `bash-pro`: step 3 replaces Bats.
- `foundry-vtt-dev`: types come from the `fvtt-types` package.
- `foundry-session`: its world name, bundle path, and tool names come from a Shadowrun 5e project.
- `typescript-testing` targets the Composio monorepo, and `github-workflow-automation` is built on `ruv-swarm` and `claude-flow`. For tests use steps 3 and 4; for workflows follow the existing files in `.github/workflows/`.

## Agent skills

### Issue tracker

Issues and specs are local markdown files under `.scratch/<feature-slug>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default roles, recorded on each issue's `Status:` line. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Foundry source

The code of Foundry core, the `wfrp4e` system, `warhammer-lib`, and other modules, installed or on GitHub. Read `docs/agents/foundry-source.md` before designing, writing, or debugging code that calls, hooks into, or overrides any of them.

### Foundry control

Starting Foundry, logging in, deploying, live testing, and session actions. Read `docs/agents/foundry-control.md` before any Playwright or `foundry-mcp` call.
