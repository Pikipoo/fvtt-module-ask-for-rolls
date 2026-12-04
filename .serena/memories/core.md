# ask-for-rolls: core

Foundry VTT 14 module, `wfrp4e` system only. That system runs WFRP 4e and 5e (world setting `editionSettings.tests`): every Test path must work under both.

## Source map
- `src/ts/module.ts`: entry; registers `Hooks.once("init"|"ready")`. Keep its `style.scss` import (Vite would drop the CSS otherwise).
- `src/ts/lifecycle/`: one file per hook (`onInit`, `onReady`).
- `src/ts/constants.ts`: `moduleId`, read from `src/module.json` `id`; never hard-code the id.
- `src/module.json`: manifest source; build writes `dist/module.json` (version from `package.json`, or `GH_TAG`).
- `src/styles/style.scss` → `dist/style.css`. `public/` (e.g. `languages/en.json`) copied as-is.
- `scripts/`: `deploy.sh` + Vitest tests for it and the build (`*.test.ts`).
- Current code is a bootstrap skeleton; v1 features not built yet.

## Where the knowledge lives (read these, don't duplicate)
- `AGENTS.md` (`CLAUDE.md` is a symlink to it): skills per file type, dev steps, git-flow, releases.
- v1 spec: `.scratch/ask-for-rolls-v1/spec.md`; tickets `.scratch/ask-for-rolls-v1/issues/NN-*.md`, built one at a time in order (01 = tracer).
- Domain terms (Roll Request, Response, Participant, Responder…): `GLOSSARY.md`. Use its vocabulary.
- ADR-0001 (`docs/adr/`): a Roll Request is a chat message storing its own state; the active GM's client records each Response.
- `docs/agents/foundry-source.md`: read installed Foundry/wfrp4e/warhammer-lib code before calling/hooking/overriding it; installed version beats types/docs/memory.
- `docs/agents/foundry-control.md`: start/login/deploy/live test; read before any Playwright or foundry-mcp call.

## Other memories
- Stack and version pins (TS 7, Vite 8, Vitest 5, bun, fvtt-types): `mem:tech_stack`
- Commands, incl. WSL/Windows-specific Foundry ones: `mem:suggested_commands`
- Code/test style rules found in this repo: `mem:conventions`
- Definition of done (tests, build, deploy, live smoke + feature test): `mem:task_completion`
