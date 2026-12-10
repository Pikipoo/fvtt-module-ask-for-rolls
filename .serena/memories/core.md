# ask-for-rolls: core

Foundry VTT 14 module, `wfrp4e` system only. That system runs WFRP 4e and 5e (world setting `editionSettings.tests`): every Test path must work under both.

## Source map
- `src/ts/module.ts`: entry; only `Hooks.once("init"|"ready")`. Keep its `style.scss` import (Vite would drop the CSS otherwise).
- `src/ts/lifecycle/init.ts`: registers every hook, keybinding, setting and `CONFIG.queries` handler.
- `src/ts/constants.ts`: `moduleId`, read from `src/module.json` `id`; never hard-code the id.
- `src/module.json`: manifest source; build writes `dist/module.json` (version from `package.json`, or `GH_TAG`).
- `public/templates/` (+ `partials/_*.hbs`), `public/languages/en.json`: copied as-is. `src/styles/style.scss` → `dist/style.css`.
- `scripts/`: `deploy.sh` + Vitest tests for it and the build (`*.test.ts`).

## Where the knowledge lives (read these, don't duplicate)
- `AGENTS.md` (`CLAUDE.md` is a symlink to it): skills per file type, dev steps, git-flow, releases.
- `docs/agents/foundry-source.md`: read installed Foundry/wfrp4e/warhammer-lib code before calling/hooking/overriding it; installed version beats types/docs/memory.
- `docs/agents/foundry-control.md`: start/login/deploy/live test; read before any Playwright or foundry-mcp call.

## Other memories
- Stack and version pins (TS 7, Vite 8, Vitest 5, bun, fvtt-types): `mem:tech_stack`
- Commands, incl. WSL/Windows-specific Foundry ones: `mem:suggested_commands`
- Code/test style rules and cross-client invariants (hook wiring, queries, trust checks): `mem:conventions`
- Definition of done (tests, build, deploy, live smoke + feature test): `mem:task_completion`
