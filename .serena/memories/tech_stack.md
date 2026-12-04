# Tech stack

- TypeScript 7 (`tsc` = type-check only, `noEmit`); strict + `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (use `import type`), no unused locals/params, `noImplicitOverride`.
- Foundry types: `fvtt-types` from GitHub `main` (League-of-Foundry-Developers), global via tsconfig `types`. Types can lag the installed Foundry; installed code wins (see `docs/agents/foundry-source.md`).
- Vite 8 library mode, ES output `dist/scripts/module.js`; `minify: false` on purpose (Foundry derives sheet ids from class names). Custom plugin in `vite.config.ts` emits `dist/module.json`.
- Sass for styles. Vitest 5 for all tests (incl. shell scripts).
- Package manager: bun (`packageManager` pin in `package.json`); Node version in `.node-version` (CI uses both). Use `bun run test:run`, not `bun test` (that is Bun's own runner).
- No runtime dependencies; adding one needs user approval.
- Platform: dev in WSL2; Foundry runs on Windows (`FOUNDRY_INSTALL_PATH` in `.env`), Playwright browser on the Windows side.
