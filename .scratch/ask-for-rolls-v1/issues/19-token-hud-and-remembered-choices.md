# 19: Token HUD and remembered choices

**What to build:** The token HUD gains a button that opens the composer with that token, or with all selected tokens when several are selected. The composer remembers each GM's last choices, apart from the Participants.

**Blocked by:** 01

**Status:** resolved

- [x] The HUD button opens the composer with the right tokens as Participants.
- [x] Reopening the composer restores the last Requested Rolls, settings and options, with fresh Participants.
- [x] Another GM's remembered choices are separate.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-05 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 18, 16 and 07, under the 4e and then the 5e Test Rules.
- The Gamemaster used the default client. Player1 and the AssistantGM each had an isolated one.
- The test actors were `[ask-for-rolls-test] Ingrid` (Player1: OWNER), who held the core Dart spell renamed `[ask-for-rolls-test] Dart`, `[ask-for-rolls-test] Bruno` (Player2: OWNER) and `[ask-for-rolls-test] Goblin` (no player owner, unlinked token). Their tokens stood on `[ask-for-rolls-test] HUD`, a scene neither activated nor in the navigation, with token vision off.
- Every check used the module's UI with real mouse clicks: a right-click for a token's HUD, its **Ask for Rolls** button, the composer's fields, **Send** and **Save as Draft**, the card's **Edit** and **Duplicate**, and **Send** in the Roll Requests window.
- Afterwards every test document was deleted: 6 cards, the actors, the scene, both GMs' `ask-for-rolls.choices` Setting documents (`UVDwAuuUYurD8hoz`, `MxyXXjGOYZhyVamQ`), the Gamemaster's `ask-for-rolls.drafts` (`CAYo7T1cNYSidFtl`), and the `editionSettings` Setting document that the 5e switch created (`ztrPQBtcIQe5kx9w`). The world matched its baseline: Test Rules 4e, paused.

**Decisions** (the spec left them to this ticket):
- **Where the choices live:** in a user-scoped setting, `ask-for-rolls.choices`, as for 18's Drafts: a world Setting document per GM, which survives reloads and follows the GM to any browser. It holds the composer's choices without the Participants (`Choices` in `rules.ts`), and is null until the GM's first **Send**.
- **What is remembered:** each **Send** in the composer of a new Roll Request, from a Duplicate (seen live) or a Draft's composer (from the code, `composer.ts` `#send`) included. **Save as Draft**, an edit's **Save changes** and **Send** in the Roll Requests window leave the choices as they were. The write isn't awaited, so a failed write can't keep the composer open to send the card twice.
- **Remembered as sent:** a named item stays named. A new Participant without it is marked "doesn't have it", as when a Participant is added.
- **The HUD button** is for GMs, Assistant GMs included. It sits at the foot of the HUD's left column, with the token controls' label and icon. It asks for every selected token when the HUD's token is one of them, else for the HUD's token alone (`hudTokens`); an unlinked token's Participant is its synthetic actor. With the composer already open, it adds the tokens to that composer, without duplicates, and brings it to the front.

| Live check | 4e | 5e |
| --- | --- | --- |
| HUD, one token | With nothing selected, a right-click selected Ingrid. Her HUD showed one **Ask for Rolls** button, after Configure, with the tooltip "Ask for Rolls", and still one after two redraws. The composer opened with Ingrid alone. | the same |
| HUD, several selected | Ingrid, then Shift-clicks on Bruno and the Goblin, then a right-click on Bruno: all three stayed selected, and the composer opened with all three, the Goblin as `Scene.….Token.….Actor.…` | the same, from the Goblin's HUD |
| HUD, composer open | The Goblin's HUD added him to the open composer, which came to the front. Bruno's HUD then added no one, as he was in it. | not repeated |
| Remembered on Send | Card `uYbHZKrCwoaWs6wW`: Athletics at Hard, +10, SL bonus 1, success bonus 2; any ranged attack; the named Dart; `1d10+2` labelled Damage; **All of them**; **Players may change settings** and **Allow untrained**; Private; a note | Card `kr23UJyAx4cmHoSU`, to three Participants: Dodge, a melee attack at Average, **One of them**, **Skip dialog**, GM-only and a new note |
| Reopened | From the token controls with nothing selected: every choice, no Participants, **Send** disabled. From Bruno's HUD: every choice with Bruno alone, marked "no ranged weapon equipped" and "[ask-for-rolls-test] Dart: doesn't have it". | The 4e choices came back after the switch's reload, from Ingrid's HUD and from the three tokens'. After the 5e **Send**, Bruno's HUD reopened the same choices with Bruno alone. |
| Left as they were | **Save as Draft** (Draft `ynHkBJu3mjlPB84m`, with its own note and **One of them**), **Save changes** on `PCI4SfN2JuWCBLxI`, and the window's **Send** of that Draft (card `aE0X4iy2fdlrTz6b`). A Duplicate's **Send** (`PCI4SfN2JuWCBLxI`) replaced them. | **Save as Draft** (`AfZoaekEikLYlWgt`) and **Save changes** on `kr23UJyAx4cmHoSU` |
| Another GM | The AssistantGM's composer opened from Bruno's HUD on the defaults, not on the Gamemaster's choices. Its **Send** (`SqDekgzNjwyejA47`: Agility at Easy, **Skip dialog**, Sealed, a note) made its own Setting document. From the same token-controls button, each GM then got their own choices. | The AssistantGM reopened its own, sent `QUyvMoVQw3HTqwIq` with a new note, and the Gamemaster's stayed as they were. |
| Players | Player1 has no token-controls button. Its HUD, bound by script since players lack `TOKEN_CONFIGURE` here, fired `renderTokenHUD` with no button. | not repeated |

**Open:**
- **The privacy is in Foundry's interface only**, as for Drafts: every Setting document reaches every client, and the AssistantGM's client held the Gamemaster's `ask-for-rolls.choices`.
- **Players get no token HUD in this world**, since the Player role lacks `TOKEN_CONFIGURE`. The button's own GM check was seen only through the scripted bind above.
- **Choices remembered under one Test Rules and reopened under the other** should behave as a Draft does (ticket 18): the difficulty holds, and the other Test Rules' settings start at 0. Live, the 4e Hard came back under 5e; the settings fields weren't read.
- **A composer opened within the write's round trip** starts from the previous choices, since the write isn't awaited. Not seen live.
- **Opened from the HUD, the composer may not take the focus:** Chrome logged "Autofocus processing was blocked because a document already has a focused element". Left to ticket 21's keyboard pass, with the HUD's own keyboard reach.
- **Deleting a GM's user deletes their remembered choices**, as for Drafts. From the source only.
