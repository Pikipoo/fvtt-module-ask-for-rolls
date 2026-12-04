# Ask for Rolls

Ask for Rolls is a Foundry VTT module that lets Game Masters ask their players to make rolls.

Built with TypeScript, Vite, and Bun.

The GM asks for a characteristic Test, and each Participant's owner rolls it from a chat card. The card shows who has rolled, each Outcome, and how many succeeded.

> The module is being rebuilt. For now a Roll Request holds one characteristic Test, and every card is public.

## Usage

1. Open the composer, as GM, from the **Ask for Rolls** button in the token controls. You can also bind a key to it in **Configure Controls**; it has none by default.
2. The composer starts with the selected tokens, or else every player's assigned character. Add Participants with **+ Selected tokens**, **+ Actor…**, or by dropping actors on the window. Remove one with the button on its row.
3. Pick the characteristic and the difficulty, add a note if you like, and press **Send**.

A card appears in chat with one row per Participant. Each actor's owner, or a GM, presses **Roll** on that actor's row. This opens the system's own Test dialog with the difficulty already set, and the system posts its usual roll card. Once the roll is in, the row shows Done with the Outcome, and the Roll Request shows Complete when everyone has rolled. Closing the dialog without rolling records nothing.

A GM must be connected for rolls to be recorded on the card. It works under both the 4e and 5e Test Rules of the `wfrp4e` system.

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
