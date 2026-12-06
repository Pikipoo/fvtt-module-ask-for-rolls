# ask-for-rolls: core

Foundry VTT 14 module, `wfrp4e` system only. That system runs WFRP 4e and 5e (world setting `editionSettings.tests`): every Test path must work under both.

## Source map
v1 is built: every ticket in `.scratch/ask-for-rolls-v1/issues/` is resolved.
- `src/ts/module.ts`: entry; only `Hooks.once("init"|"ready")`. Keep its `style.scss` import (Vite would drop the CSS otherwise).
- `src/ts/lifecycle/init.ts`: registers every hook, keybinding, setting and `CONFIG.queries` handler. `ready.ts`: catch-up and waiting notifications.
- `src/ts/roll-request/`: the Roll Request.
  - `rules.ts`: pure card state, events, per-viewer view; no `game`/documents/DOM; most Vitest coverage (`rules.test.ts`).
  - `card-message.ts`: card flag read/post (only GM-authored cards count). `card.ts`: draws the card, its button actions.
  - `recorder.ts`: active-GM-only writes (Responses, catch-up, Excuse lost actors/owners, `updateCard` query from other GMs).
  - `roll-message.ts`: reads the Mark/Outcome off `wfrp4e` roll messages (4e and 5e store a Test differently).
  - `launcher.ts`: opens the system's Test setup per Test Rules. `dialog-lock.ts`: locks the GM's settings in the roll dialog.
  - `notifications.ts`, `describe.ts` (labels, status marks).
- `src/ts/composer/`: GM composer window (ApplicationV2), roll fields, skill options, token HUD button.
- `src/ts/manager/`: Roll Requests window (Open cards + Drafts). `src/ts/drafts/`: Drafts store (user-scoped setting).
- Shared: `actors.ts`, `dialogs.ts` (`askSelect`, `askConfirm`), `focus.ts` (focus survives redraws), `read-aloud.ts` (`notify` + live region).
- `src/ts/foundry.d.ts`: fvtt-types configuration (flags, settings, queries) and globals it lacks.
- `src/ts/constants.ts`: `moduleId`, read from `src/module.json` `id`; never hard-code the id.
- `src/module.json`: manifest source; build writes `dist/module.json` (version from `package.json`, or `GH_TAG`).
- `public/templates/` (+ `partials/_*.hbs`), `public/languages/en.json`: copied as-is. `src/styles/style.scss` → `dist/style.css`.
- `scripts/`: `deploy.sh` + Vitest tests for it and the build (`*.test.ts`).

## Where the knowledge lives (read these, don't duplicate)
- `AGENTS.md` (`CLAUDE.md` is a symlink to it): skills per file type, dev steps, git-flow, releases.
- v1 spec: `.scratch/ask-for-rolls-v1/spec.md` (scope, release slices 0.4.0–1.0.0); tickets `.scratch/ask-for-rolls-v1/issues/NN-*.md` record each area's decisions and live-test findings.
- `PRODUCT.md` (users, principles) and `DESIGN.md` (visual rules; detail in `.impeccable/design-full.md`): templates and styles follow `DESIGN.md`.
- `CHANGELOG.md` `[Unreleased]`: user-facing description of every v1 behaviour.
- Domain terms (Roll Request, Response, Participant, Responder…): `GLOSSARY.md`. Use its vocabulary.
- ADR-0001 (`docs/adr/`): a Roll Request is a chat message storing its own state; the active GM's client records each Response.
- `docs/agents/foundry-source.md`: read installed Foundry/wfrp4e/warhammer-lib code before calling/hooking/overriding it; installed version beats types/docs/memory.
- `docs/agents/foundry-control.md`: start/login/deploy/live test; read before any Playwright or foundry-mcp call.

## Other memories
- Stack and version pins (TS 7, Vite 8, Vitest 5, bun, fvtt-types): `mem:tech_stack`
- Commands, incl. WSL/Windows-specific Foundry ones: `mem:suggested_commands`
- Code/test style rules and cross-client invariants (hook wiring, queries, trust checks): `mem:conventions`
- Definition of done (tests, build, deploy, live smoke + feature test): `mem:task_completion`
