# 03: Roll Requests with several Participants, all equal

**What to build:** With the setting on, a player looking at a Roll Request with several Participants they can see gets the roleplay card too. No character is highlighted. Every character has the same weight, in the order the GM sent them: portrait, name, status, and its Requested Rolls with every state from 02. A player's own characters differ only by their Prompts. A player who owns none of them sees the same card. With no note, the narration names everyone: "All eyes turn to Amris, Else and Gunnar."

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [x] Every Participant the player can see has the same weight, in the GM's order. NPCs stay hidden from players and are never named.
- [x] The player's own characters carry their Prompts. Everything else on the card is the same for every player.
- [x] With no note, "All eyes turn to {names}." lists the Participants the player can see, with the language's list format.
- [x] A Roll Request whose only Participants are NPCs leads with the GM's note, or with the Test line when there is no note, over the card's foot.
- [x] A Roll Request with one Participant the player can see, beside NPCs, highlights it as in 01.
- [x] DESIGN.md, README and CHANGELOG describe the card with several Participants.
- [x] `bun run test:run` and `bun run build` pass.
- [x] Verified live with three Participants, as a player who owns one, a player who owns two, and a player who owns none, in both of Foundry's themes.

## Comments

Verified live on 2026-12-06 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1), under the 4e Test Rules. The smoke test passed after the deploy and reload: `ask-for-rolls | Initializing` and `Ready`, and no console error from the module.
- The Gamemaster used the default client, Player1, Player2 and Player3 isolated ones. The test cast was ticket 01's, left in the world with its ownership: **Amris Emberfell** `njohRTHP8jMyApA9` (Player1), **Else Sigloben** `2UdufyQ0BauhQz5T` and **Gunnar Hrolfsson** `qbWReZE7UL1p6JXG` (Player2). Player3 owns none. The NPC was `[ask-for-rolls-test] Goblin` `lG7ov61fqaeSGLtR`, created for the test.
- Every card was sent from the composer, with **Add actor**, Public, with **Roleplay cards for players** on:
  - A `aKCsTHbWM9qz7XoP`: Amris, Else and Gunnar, Perception, Hard, no note.
  - B `DTO1toUFPXbiNjsk`: Amris and the Goblin, no note. C `4TXoZm0aOKRarXwD`: the Goblin alone, no note. D `gxsk0SljXxzFFT0E`: the Goblin alone, with a note.
  - E `UoWQw36J1EQbj3u9`: Amris, the Goblin, Else and Gunnar, Perception, Hard, and Athletics, Average, under *all*, with a long note.
- Afterwards the 5 cards and their 3 roll messages were deleted, with the Goblin and the `ask-for-rolls.roleplayCards` Setting document (`oe94lfeBPDttlBCu`), so the setting is back on its default, off. The Gamemaster's `ask-for-rolls.choices` was set back, and a Draft saved by mistake while driving the composer was removed, leaving `ask-for-rolls.drafts` empty again. The world matched its baseline: 6 messages, the last `ntOqFA2FtgathfVW`, 73 settings, 372 actors and the other counts, Test Rules on 4e. Each player's interface theme was set back to dark.

**Built:**
- **`cardKind`** lost its last limit: a player gets the roleplay card for every Roll Request while the setting is on, whatever the Participants they see. It no longer reads the Roll Request, so its `state` parameter went, and its tests now pin only the viewer and the setting.
- **`narration`**, pure and tested, returns nothing when there is no note and the player sees only NPCs, instead of an empty list of names. The card then has no narration, and the Test line leads.
- **The card.** `card-roleplay.hbs` highlights the character only when the player sees exactly one (`highlight` in `cardContext`), as in 01: the `h3` and the Test line under it. Otherwise the Test line (`p.card-test`) follows the narration once, and each character takes the host's `h4`, so none stands out, in the GM's order. With no character to show, the list is left out. Prompts already came only for the player's own characters (`view`), so nothing else differs between players.
- **The look.** CSS only adds the characters' 0.5rem gap and, for a character with no Test line of its own, a two-row grid: the name, then the status line, beside the portrait. Measured live: no background, border or shadow, and no font set by the module.
- **The sketch's one row.** At the chat sidebar's width a character takes two lines beside its 50px portrait: the name, then the status with **Roll** or the Outcome at the line's end. The name, status and Prompt don't fit on one line in 192px, so the sketch's row wraps there, and the grid already gives that wrap a fixed place. Several Requested Rolls keep ticket 02's line each under the status, so that rule needed no change.
- **The list format.** `game.i18n.getListFormatter({ type: "conjunction" })`, already in place, is `Intl.ListFormat`: in English it gives "Amris Emberfell, Else Sigloben, and Gunnar Hrolfsson", with the serial comma.

**Live:**
- **Owns one (Player1), A.** "All eyes turn to Amris Emberfell, Else Sigloben, and Gunnar Hrolfsson.", "Perception Test, Hard (-20)", then the three characters, each a 50px portrait beside its `h4` name and "Pending", in the GM's order, **Roll** only on Amris. **Roll** opened the system's Perception dialog, and Amris showed "Done" and "Impressive Failure, -5 SL" at the end of its line, on every player's card.
- **Owns two (Player2), A.** The same card, **Roll** on Else and Gunnar only. Gunnar's **Roll**, pressed and confirmed from the keyboard: "Done", "Marginal Success, +1 SL", the foot "1 of 2 succeeded", and the focus went to Else's **Roll**.
- **Owns none (Player3).** The same card with no button, and the same Outcomes.
- **Beside NPCs (B).** One character seen: highlighted as in 01, the name in Caslon Antique small caps (`h3`), the Test under it, "All eyes turn to Amris Emberfell.", **Roll** for Player1 only. The Goblin appeared nowhere.
- **NPCs only (C, D).** C: "Perception Test, Hard (-20)", then "Open". D: the note, then the Test, then "Open".
- **Several Requested Rolls (E).** The note, "Roll all of these", then three characters, each with "Pending, 0 of 2" and a line per roll. Player1 rolled Perception for Amris from the keyboard: "Pending, 1 of 2", "Success, +3 SL" at the end of Perception's line, and the focus went to Athletics' **Roll**. The Goblin was hidden.
- **Both themes.** Dark with the classic chat font (all three players): names in Caslon Pro bold, 16.8px, the text in Caslon Pro, each character 50px tall. Light (all three players, on A): Foundry's `h4`, Signika bold 24px, "Gunnar Hrolfsson" on one line, the Outcomes at the line's end, nothing overflowing the card.
- **The GM.** The Gamemaster's cards all stayed the ledger.

**Open:**
- Not verified: 5e Test Rules (nothing here depends on them), a Sealed, Private or GM-only card with several characters (02's marks are per character, from the same code), the classic font off, the chat popout, and a real screen reader.
- The several-character rows don't join the name and status on one line in a wide chat popout: the two-line grid holds at every width.

Review fixes, verified live on 2026-12-06 in the same world, Test Rules 4e, on branch `feature/roleplay-card-review`.

**Changed:**
- **Outline.** With several characters, or none, the Test line is the card's `h3.card-title` under the narration, and each name an `h4`, so no level is skipped. One character keeps 01's highlight. Two rows per character stay. The spec's Voice and Presence decisions, its sketch and its Accessibility section say so; Presence now allows the marks Outcome Visibility gives a Responder.
- **Code.** `cardNarration` returns a `Narration` union discriminated by `kind`, which `describeNarration` turns into text. `cardContext` builds the Roleplay card's context (narration, `isHighlighted`, portraits) only for that card. `roleplayView` drops the Prompt of a made roll without taking it apart. The character is a partial, `_card-character.hbs`, and its marks and rolls loops are `_card-state.hbs`, shared with `_card-row.hbs`. `_card-summary.hbs` gets `status` and `tally`. The portrait and two-line-name rules share one selector list with the composer's.
- **Terms.** "Roleplay card" and "Ledger card" are in GLOSSARY.md and used in the code, en.json, DESIGN.md, the `.impeccable` files, README and CHANGELOG.

**Live:** smoke test passed, deployed hash matched. The Goblin `7L54AIm7FXiSwJq7` was created for the test. Cards sent from the composer, Perception, Hard: A (Amris, Else, Gunnar), B (Amris and the Goblin), C (the Goblin), and with the three characters D (Sealed), E (Private), F (GM-only).
- **A, B, C as Player1, Player2, Player3, both themes.** A: narration, `h3` Test (Caslon Antique small caps, 23.8px, margin 0 under the classic font), three `h4` names (Caslon Pro 16.8px), each 50px tall, **Roll** only on the viewer's own. B: Amris highlighted, `h3` name with the Test under it. C: the `h3` Test, then the foot. Light theme: Foundry's `h3` (28px) and `h4` (24px), nothing overflowing. Portraits borderless with 4px corners, no background, border or shadow on the card's elements.
- **Sealed, Private, GM-only.** Player1 rolled Amris and Player2 Gunnar on D, E and F. Sealed: each saw its own Outcome and "Rolled" on the other; Player3 saw "Rolled" on both, then both Outcomes and "1 of 2 succeeded" after the GM's Reveal. Private: own Outcome, the other only "Done". GM-only: own "Rolled", the other "Done". Player3 got neither E nor F (whispered to owners).
- **Classic font off** (Player1): Signika `h3` 28px and `h4` 24px. **Chat popout** (Player1, 340px): the same outline; "Gunnar Hrolfsson" wrapped to two lines, nothing overflowing. A long name clamped at two lines.
- **The GM** kept the Ledger card on all six cards. The composer's portrait and name still take the shared rules.
- Cleanup: the 6 cards, their 6 roll messages, the Goblin and the `ask-for-rolls.roleplayCards` Setting document (`x5AXctu9q6cKxpnv`) deleted, the Gamemaster's `ask-for-rolls.choices` set back, each player's theme and Player1's chat font restored. The world matched its baseline: 6 messages, the last `ntOqFA2FtgathfVW`, 73 settings, 372 actors.
- Not verified: 5e Test Rules and a real screen reader. `wfrp4e`'s known `insertBefore` error (v1 ticket 09) showed on the GM-only roll messages.
