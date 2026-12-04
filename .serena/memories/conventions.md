# Conventions

- Small named-export functions, one concern per file; hook handlers live in `src/ts/lifecycle/` and are registered only in `module.ts`.
- Log prefix: `` `${moduleId} | ...` `` (the smoke test greps `ask-for-rolls | Initializing` / `| Ready`).
- Localization keys namespaced `ask-for-rolls.*` in `public/languages/en.json`.
- Comments only for the non-obvious why, one line.
- Tests: Vitest, `import { test, expect, ... } from "vitest"` explicitly; `test("<behaviour sentence>")`, no `describe` nesting so far. Script/build tests spawn the real tool (`spawnSync`) in an `os.tmpdir()` dir with a space in its name, cleaned in `afterEach`; env vars always overridden so no real install is touched.
- Vitest covers pure logic, build output and shell scripts; anything needing `game`, hooks, documents or the DOM is tested live in Foundry instead.
- Live-test data is named with prefix `[ask-for-rolls-test]` and deleted by id.
- Git-flow: `feature/<slug>` off `develop`; release commit `vX.Y.Z` bumps `package.json` + `src/module.json` + `CHANGELOG.md`.
- Issue `Status:` line uses the roles in `docs/agents/triage-labels.md`.
