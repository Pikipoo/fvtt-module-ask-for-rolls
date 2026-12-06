# 01: Roleplay card for a Roll Request with one Participant

**What to build:** The GM gains a world setting, **Roleplay cards for players**, off by default. With it on, a player looking at a Roll Request with one Participant and one Requested Roll sees the roleplay card (spec.md). The GM's note leads as narration, or "All eyes turn to {name}." when there is no note. Under it, the character is highlighted: its portrait, its name in the system's display heading, the Test line, its status, and the Prompt for its owners. The card's foot is unchanged. Every other card a player sees keeps today's look for now. GMs always see the ledger.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [x] The setting is a world setting that only a GM can change, off by default. Changing it redraws the Roll Request cards already in the chat log for every player.
- [x] With the setting on, a player who owns the Participant sees the roleplay card and rolls from its Prompt. A player who doesn't own it sees the same card without the Prompt.
- [x] The narration is the GM's note when there is one, else "All eyes turn to {name}.", localized.
- [x] The decision about which card a viewer gets is made in one place (spec.md, Later).
- [x] With the setting off, and always for a GM, the card is today's ledger card.
- [x] Nothing of the module's own draws colour, type, images, backgrounds, borders, shadows or motion. The name takes `wfrp4e`'s display heading under its classic chat font.
- [x] PRODUCT.md no longer says the module has no world settings. DESIGN.md records the player card as a component. README and CHANGELOG describe the setting and the card.
- [x] `bun run test:run` and `bun run build` pass.
- [x] Verified live, as a player and as a GM, in both of Foundry's themes, with `wfrp4e`'s classic chat font on and off.

## Comments

Verified live on 2026-12-06 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1), under the 4e Test Rules. The smoke test passed after each deploy and reload: `ask-for-rolls | Initializing` and `Ready`, and no console error from the module.
- The Gamemaster used the default client, Player1 and Player3 isolated ones, and AssistantGM an isolated one for its check.
- The test cast: the Starter Set pregens were already in the world, in the `Pregens` folder, with the compendium's ids: **Amris Emberfell** `njohRTHP8jMyApA9`, **Else Sigloben** `2UdufyQ0BauhQz5T` and **Gunnar Hrolfsson** `qbWReZE7UL1p6JXG`. No player owned them, so Player1 got OWNER of Amris and Player2 OWNER of Else and Gunnar. Player3 owns none. They stay in the world, with that ownership, for tickets 02 and 03.
- The cards, sent from the composer for Amris, a Perception Test, Hard (-20), Public: `zwZM6AZyUTOnxpVS` with no note, and `VYXKhbUPl634uGnt` with a long note. Player1's roll message was `B0cfQKHvXTZoxea3`.
- Afterwards the three messages were deleted, the Gamemaster's `ask-for-rolls.choices` was set back, and the `ask-for-rolls.roleplayCards` Setting document was deleted, so the setting is back to its default, off. The world matched its baseline: 6 messages, the last `ntOqFA2FtgathfVW`, 73 settings, and the other counts. The client settings changed for the test (Foundry's theme and `wfrp4e`'s chat font) were set back to dark and classic in each client.

**Built:**
- **The setting.** `roleplayCards`, a world setting, `config: true`, off by default (`registerSettings`). Its `onChange` is `redrawCards`, which every client runs, since a world setting's change reaches all of them (`client/documents/setting.mjs:41-51`). It draws every card the log has drawn again, the loop that `refreshCards` already ran for a GM.
- **One place decides the card.** `cardKind(state, viewer, roleplayCards)` in `rules.ts`, pure and tested: the ledger for a GM or with the setting off, the roleplay card for a player who sees one Participant, asked for one Requested Roll. `drawCard` calls it, so the chat log and the Manager window both go through it, and picks the template from `cardTemplate[kind]`. Tickets 02 and 03 widen it where its `shortcut:` comment says.
- **The narration.** `narration(state, viewer)` in `rules.ts`, pure and tested: the GM's note, or the names of the Participants the viewer sees, never an NPC. `card.ts` formats the names with the language's list format into `ask-for-rolls.card.allEyes`, "All eyes turn to {names}."
- **The card.** `card-roleplay.hbs`: the narration, then the character as an `li` with the Participant's uuid and `tabindex="-1"`, as the focus contract wants (`focus.ts`): a 50px portrait (`alt=""`), the name as an `h3`, the Test line (the ledger's title), then the status, the Outcome marks and the Prompt on one wrapping line. The roll line is the ledger's `_card-roll.hbs`, so the Prompt is the same button with the same label. The foot is the ledger's, now the `_card-summary.hbs` partial both cards share. The root keeps `ask-for-rolls card`, so the status colours and the light-theme dimming of a disabled Prompt apply.
- **The look.** The module's CSS adds only a grid with named areas, a flex row, the shared gaps, zeroed margins, the Two-Line Name Rule on the name and the portrait's 4px radius. Measured live: no background, border or shadow on the character or the portrait, and no font set by the module.

**Live:**
- **The setting.** It shows in Configure Settings under Ask for Rolls for the Gamemaster, with its hint, and not for Player1 (`SETTINGS_MODIFY` false). Turned on there, the open cards changed to the roleplay card in Player1's and Player3's logs without a reload, and the Gamemaster's stayed the ledger. Turned off, both players' cards went back to the ledger, again without a reload.
- **The owner.** Player1 saw "All eyes turn to Amris Emberfell.", Amris's portrait, the name, "Perception Test, Hard (-20)", "Pending" and **Roll**. **Roll** opened the system's Perception Test dialog, and its roll was recorded: "Done", "Impressive Failure, -4 SL", **Roll** disabled, and "Complete, 0 of 1 succeeded" at the foot.
- **A player who doesn't own the character.** Player3 saw the same card, with no button.
- **The note.** With the long note, the note led instead and wrapped over three lines.
- **The GM and the Assistant GM.** With the setting on, the Gamemaster's cards, in the chat and in the Roll Requests window, and the AssistantGM's cards stayed the ledger.
- **Both themes, both fonts** (Player1, and the Gamemaster for the ledger):
  - Dark theme, classic chat font: the name is Caslon Antique, small caps, bold, 23.8px, and the text Caslon Pro.
  - Dark theme, classic font off: the name is Foundry's `h3`, Signika bold 28px, and "Amris Emberfell" wraps to two lines.
  - Light theme, with the classic font on or off: Foundry's `h3`, since `wfrp4e`'s heading rules sit under `#interface:not(.theme-light)`. The disabled **Roll** is dimmed.

**Fixed while testing:** the first layout put the status in its own column, so after the roll the Outcome had about 40px beside the Prompt and broke mid-word ("Impressiv e"). The status, the Outcome and the Prompt now share one wrapping line, with the Prompt pushed to its end.

**For tickets 02 and 03:**
- `cardKind` is the one place to widen. Its tests "is the ledger for a player who can see several Participants" and "is the ledger for a player while several Rolls are requested" pin today's limits, so they change with it.
- It already counts the Participants the player sees, so one player Participant beside NPCs gets the roleplay card, as ticket 03 asks. `narration` already lists every Participant the player sees, never an NPC. With none, it gives an empty list: ticket 03 replaces that with the Test line.
- After a roll the line shows "Done", the Outcome and the disabled **Roll**, as the ledger does. Ticket 02 replaces the Prompt with the Outcome.
- The focus after a roll from the roleplay card wasn't checked: ticket 02 owns it. The `li` keeps the contract it needs.

**Open:**
- Not verified: 5e Test Rules (nothing in the card depends on them; ticket 02 checks them), the chat popout, and a real screen reader.
