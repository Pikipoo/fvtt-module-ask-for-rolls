# Commands

- `bun install --frozen-lockfile`: install deps (as CI does).
- `bun run test:run`: all Vitest tests once. One file/test: `bun run test:run <file> -t '<name>'`. `bun run test` = watch.
- `bun run build`: `tsc` type-check + `vite build` → `dist/`.
- `bun run watch`: rebuild on change (public/ watched via plugin).
- `bun run deploy`: `scripts/deploy.sh` copies `dist/` to `$FOUNDRY_INSTALL_PATH/Data/modules/<id>`; deletes the target first behind a y/N prompt. Use the guarded form in `docs/agents/foundry-control.md` (Development loop) when piping `y`.
- Read Foundry path: `node --env-file=.env -p process.env.FOUNDRY_INSTALL_PATH` (don't `source .env`: unquoted paths with spaces).
- Windows interop from WSL: `tasklist.exe`, `powershell.exe -NoProfile -NonInteractive -Command ...`, `wslpath -w` (start Foundry; see foundry-control doc).
- Release build: `GH_TAG=vX.Y.Z bun run build` (sets version + download URL, no sourcemap).
