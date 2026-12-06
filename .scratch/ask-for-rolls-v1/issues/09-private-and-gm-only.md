# 09: Private and GM-only

**What to build:** The composer offers Outcome Visibility: Public, Private or GM-only. Sealed comes in ticket 10.

| Outcome Visibility | Who sees the card | Roll messages |
| --- | --- | --- |
| Public | everyone | public |
| Private | the GMs and the Participants' owners | private |
| GM-only | the GMs and the Participants' owners | blind |

- Other players' rows show status only, never an Outcome they may not see.
- Under GM-only, the Responder sees "rolled" but not its own Outcome.
- Players never see rows for Participants that no player owns.

**Blocked by:** 01

**Status:** resolved

- [x] Each value gives the card audience and the roll-message mode in the table above, checked live from a GM client and from the clients of Player1 and Player2.
- [x] Under Private, Player2 sees Player1's row status but not its Outcome.
- [x] Under GM-only, Player1 sees "rolled" for its own Response.
- [x] A player's card has no row for an NPC Participant, and the GM's card does.
- [x] Vitest covers the visibility mapping.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), under both the 4e and 5e Test Rules. The GM, Player1 and Player2 each had a client; the players were in isolated contexts. The test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER), `[ask-for-rolls-test] Owned by Player2` (Player2: OWNER) and `[ask-for-rolls-test] NPC` (no player). Every card was sent from the composer, and every roll was made from the card's Roll button through the system's dialog. Afterwards, every test document was deleted: 6 cards, 7 roll messages, 3 actors, and the Setting document that the switch to 5e created. The world matched its baseline: Test Rules 4e, paused.

| Test Rules | Outcome Visibility | Card `whisper` | Dialog's roll mode | Roll message | Player1's card | Player2's card | GM's card |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 4e | Private | GM, Player1, Player2 | `gmroll` | whispered to the GM | own Outcome | Player1: Done, no Outcome | every Outcome |
| 4e | Public | none | `publicroll` | public | own Outcome | Player1's Outcome | every Outcome |
| 4e | GM-only | GM, Player1, Player2 | `blindroll` | blind, whispered to the GM | "Rolled", Roll disabled | Player1: Done, no Outcome | every Outcome |
| 5e | Private | GM, Player1, Player2 | `gmroll` | whispered to the GM | own Outcome | Player1: Done, no Outcome | every Outcome |
| 5e | GM-only, without Player2's actor | GM, Player1 | `blindroll` | blind, whispered to the GM | "Rolled", Roll disabled | card not shown | every Outcome |
| 5e | Public | none | `publicroll` | public | own Outcome | Player1's Outcome | every Outcome |

- The dialogs were `CharacteristicDialog` (4e) and `CharacteristicDialog5e` (5e). Both opened on the roll mode in the table.
- No player's card had a row for the NPC, and every GM card did.
- On the 4e Private card, both players' rows were Done and both players still saw Open. Once the GM excused the NPC, all three clients showed Complete.
- A player's tally counts only the Outcomes it may see. Under GM-only, players see no tally.

**Does the server withhold whispered content? No.** This was the spec's open question.
- Player2's client held Player1's `gmroll` messages, though its chat log showed them as "???":
  - 4e: `system.testData.result` had 74, Impressive Failure, -4 SL.
  - 5e: `system.test` gave success, +2 SL.
- It held Player1's blind roll too.
- It also held the 5e GM-only card it could not see, flags included, with the NPC's name.

Private, GM-only and the hidden NPC rows hide data in Foundry's interface only: a player with the browser console can read every Outcome and every card. The source agrees:
- `dist/packages/world.mjs` dumps every ChatMessage at load, with no per-user filter.
- `dist/database/backend/server-backend.mjs` broadcasts each change to the whole world.

Sealed (ticket 10) cannot rely on whispers either.

**System bug: a blind Test throws on every player client.**
- `WFRPTestMessageModel.onRender` (`wfrp4e.js:40152`) expects a `.message-header`.
- For a player, wfrp4e's render hook hides a blind message (`display: none`) and removes its header (`wfrp4e.js:25685-25687`).
- So each player client logs `TypeError: Cannot read properties of null (reading 'insertBefore')` when a blind Test arrives, and "Chat message … failed to render" on reload.

The error persisted with the module's render hook removed, so any blind Test triggers it, not only the module's. The card is unaffected: the GM's client records the Response, and every card re-renders.

**Merged with tickets 04 and 11.** Visibility applies to each Requested Roll on a row:
- each roll carries its Outcome only for a viewer who may see it;
- a Responder under GM-only gets `rolled: true` instead, so "Rolled" shows per roll made.

**Open:**
- **The roll mode is not locked.** The system's dialog starts on the matching roll mode, but the roller can change it (`userEntry`, `warhammer-lib.js:14994-15003`). A public roll card under GM-only would show the Outcome; the Roll Request card would still hide it. Locking it is ticket 03's job.
- **Fixed at send time:** the card's whisper list and each Participant's `npc` flag. If ownership changes later, the audience doesn't follow. Ticket 13 must compute the whisper again when it adds Participants or changes the Outcome Visibility. Its change "applies only to Responses not yet made", but `view` reads one `visibility` for the whole request: each Response will need to keep the visibility it was made under.
- **Open shows that hidden Participants exist.** A player whose rows are all Done still sees Open while an NPC is Pending. The Roll Request is not Complete, so this is correct, but it reveals that hidden Participants exist.
- **Co-owners:** under Private, every player who owns a Participant sees its Outcomes.
- **Not verified live: Assistant GMs.** `User#isGM` includes them, so the card is whispered to them and they see every Outcome. The world has no Assistant GM user, and this ticket did not need one.

**Code review, 2026-12-05.**
- **An NPC's rolls are whispered to the GMs under every Outcome Visibility.** The user decided that story 62 wins over the visibility table: an NPC Participant's roll is whispered to the GMs, whatever the card's Outcome Visibility, and the Reveal leaves it hidden. Its Responses take the visibility `private` (`visibilityFor`, `rules.ts`), whose roll mode is `gmroll`, and the spec's visibility mapping says so.
- **A Private Outcome shows only to its Responder and the GMs** (stories 52, 54 and 61). The Responder is the user whose roll message answered. A co-owner, or an owner whose roll a GM made, sees "Rolled", as chat shows that roll message to the GMs and its roller alone. This replaces the "Co-owners" note above.
- **Whispered, not blind.** Made blind at first, each NPC roll met the render error above on every player client, under every Outcome Visibility. Only GMs roll for an NPC, so a roll whispered to them hides it as well, and a player's client draws it as Foundry's "privately rolled some dice", with no Outcome. Checked live with Player1 under 4e and 5e: NPC Tests and Dice Rolls on Public, Sealed and GM-only cards were recorded, whispered to the GMs and not blind, and Player1 logged no `insertBefore` for them. The Sealed cards were revealed on Complete (4e) and by **Reveal now** before the NPC rolled (5e): the player's roll went public and the NPC's stayed whispered. Player1's own GM-only roll, which is blind, still logs the error.
