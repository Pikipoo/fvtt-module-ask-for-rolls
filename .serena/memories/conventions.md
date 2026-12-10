# Conventions

- Small named-export functions, one concern per file, grouped by feature folder. Hook handlers live in their feature's file; every `Hooks.on`, keybinding, setting and `CONFIG.queries` handler is registered in `lifecycle/init.ts` (`module.ts` wires only init/ready).
- Trust: anything read from a message another client made is checked before use.
- Templates are logic-less: TS precomputes the view.
- Log prefix: `` `${moduleId} | ...` `` (the smoke test greps `ask-for-rolls | Initializing` / `| Ready`).
- Localization keys namespaced `ask-for-rolls.*` in `public/languages/en.json`. Code, comments and strings use `GLOSSARY.md` terms.
- Comments: one-line `/** */` on exports, plus one-line why. Code that relies on installed Foundry/system code cites it with version and line, e.g. `wfrp4e` 10.2.1 wfrp4e.js:4068, Foundry 14.371 client/documents/user.mjs:289.
- Tests: Vitest, `import { test, expect, ... } from "vitest"` explicitly; `test("<behaviour sentence>")`, `describe` names the situation, nested at most once. Script/build tests spawn the real tool (`spawnSync`) in an `os.tmpdir()` dir with a space in its name, cleaned in `afterEach`; env vars always overridden so no real install is touched.
- Vitest covers pure logic, build output and shell scripts; anything needing `game`, hooks, documents or the DOM is tested live in Foundry instead.
- Live-test data is named with prefix `[ask-for-rolls-test]` and deleted by id.
- Git-flow: `feature/<slug>` off `develop`; release commit `vX.Y.Z` bumps `package.json` + `src/module.json` + `CHANGELOG.md`.
- Issue `Status:` line uses the roles in `docs/agents/triage-labels.md`.
