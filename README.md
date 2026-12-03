# Ask for Rolls

Ask for Rolls is a Foundry VTT module that lets Game Masters ask their players to make rolls.

Built with TypeScript, Vite, and Bun.

> The module is being rebuilt: roll requests are not implemented yet.

## Compatibility

- Foundry VTT: 14
- System: WFRP4e

This scope is defined in `src/module.json`.

## Quick Start

You need Bun (version in `package.json`, under `packageManager`) and Node.js (version in `.node-version`).

```bash
bun install       # install dependencies
bun run build     # type-check, then build into dist/
bun run watch     # rebuild on change
bun run test      # Vitest in watch mode (bun run test:run for a single run)
bun run deploy    # install dist/ into Foundry VTT
```

Before the first deploy, copy `.env.template` to `.env`. `bun run deploy` reads `FOUNDRY_INSTALL_PATH` from it. Set it to the directory that contains Foundry's `Data` folder:

- Portable install: the directory you extracted Foundry into.
- Standard install: the user data directory.

Run `bun run build` before deploying. If the module is already installed there, `bun run deploy` asks before deleting and replacing it.

## License

[MIT](LICENSE).
