# Ask for Rolls

[![Latest release](https://img.shields.io/github/v/release/Pikipoo/fvtt-module-ask-for-rolls)](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/releases/latest)
[![Supported Foundry version](https://img.shields.io/endpoint?url=https%3A%2F%2Ffoundryshields.com%2Fversion%3Fstyle%3Dflat%26url%3Dhttps%3A%2F%2Fgithub.com%2FPikipoo%2Ffvtt-module-ask-for-rolls%2Freleases%2Flatest%2Fdownload%2Fmodule.json)](https://foundryvtt.com/releases/)
[![Supported game system](https://img.shields.io/endpoint?url=https%3A%2F%2Ffoundryshields.com%2Fsystem%3FnameType%3Draw%26style%3Dflat%26url%3Dhttps%3A%2F%2Fgithub.com%2FPikipoo%2Ffvtt-module-ask-for-rolls%2Freleases%2Flatest%2Fdownload%2Fmodule.json)](https://github.com/moo-man/WFRP4e-FoundryVTT)
[![Downloads](https://img.shields.io/github/downloads/Pikipoo/fvtt-module-ask-for-rolls/module.zip)](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/releases)
[![CI](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/actions/workflows/ci.yml/badge.svg)](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FPikipoo%2Ffvtt-module-ask-for-rolls%2Fbadges%2Fcoverage.json)](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/actions/workflows/ci.yml?query=branch%3Amain)
[![License](https://img.shields.io/github/license/Pikipoo/fvtt-module-ask-for-rolls)](LICENSE)

Ask for Rolls is a Foundry VTT module that lets Game Masters ask their players to make rolls.

> The module is being rebuilt: roll requests are not implemented yet.

## Installation

In Foundry's **Add-on Modules** tab, press **Install Module**, paste this URL into **Manifest URL**, and press **Install**:

```text
https://github.com/Pikipoo/fvtt-module-ask-for-rolls/releases/latest/download/module.json
```

Then enable **Ask for Rolls** in your world's **Manage Modules**. The world must use the `wfrp4e` system.

## Compatibility

- Foundry VTT: 14
- System: WFRP4e

This scope is defined in `src/module.json`.

## Development

Built with TypeScript, Vite, and Bun.

You need Bun (version in `package.json`, under `packageManager`) and Node.js (version in `.node-version`).

```bash
bun install       # install dependencies
bun run build     # type-check, then build into dist/
bun run watch     # rebuild on change
bun run test      # Vitest in watch mode (bun run test:run for a single run)
bun run test:coverage  # one run, with a coverage report
bun run deploy    # install dist/ into Foundry VTT
```

Before the first deploy, copy `.env.template` to `.env`. `bun run deploy` reads `FOUNDRY_INSTALL_PATH` from it. Set it to the directory that contains Foundry's `Data` folder:

- Portable install: the directory you extracted Foundry into.
- Standard install: the user data directory.

Run `bun run build` before deploying. If the module is already installed there, `bun run deploy` asks before deleting and replacing it.

## License

[MIT](LICENSE).
