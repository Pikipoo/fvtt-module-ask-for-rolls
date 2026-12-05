# Ask for Rolls

Ask for Rolls is a Foundry VTT module that lets Game Masters ask their players to make rolls.

Built with TypeScript, Vite, and Bun.

The GM asks for one or more characteristic Tests, and each Participant's owner rolls them from a chat card. The card shows who has rolled, each Outcome, and how many succeeded.

> The module is being rebuilt. For now a Roll Request holds characteristic Tests only, and every card is public.

## Usage

1. Open the composer, as GM, from the **Ask for Rolls** button in the token controls. You can also bind a key to it in **Configure Controls**; it has none by default.
2. The composer starts with the selected tokens, or else every player's assigned character. Add Participants with **+ Selected tokens**, **+ Actor…**, or by dropping actors on the window. Remove one with the button on its row.
3. Pick the characteristic and the difficulty. To ask for more than one Test, press **Add Requested Roll**, then choose whether each Participant rolls **One of them** or **All of them**.
4. Add a note if you like, and press **Send**.

A card appears in chat with one row per Participant, and a **Roll** button for each Requested Roll. Each actor's owner, or a GM, presses **Roll** on that actor's row. This opens the system's own Test dialog with the difficulty already set, and the system posts its usual roll card. Once the roll is in, the row shows its Outcome. Closing the dialog without rolling records nothing.

- With **One of them**, one roll makes the Participant Done and disables its other buttons.
- With **All of them**, the row counts the rolls made, such as "Pending, 1 of 2". It shows Done after the last one, made in any order.

The Roll Request shows Complete when every Participant is Done or Excused.

As GM, you also see two buttons that players never see:

- **Excuse**, on each Pending row, stops waiting for that Participant. Its row shows Excused and its buttons are disabled.
- **Cancel Roll Request**, at the bottom of the card, ends the Roll Request after you confirm. The card shows Cancelled, keeps the Outcomes already in, and disables every button. A roll made after that, such as from a Test dialog that was already open, still posts its roll card but is not recorded on the Roll Request.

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
