# 10: Sealed and Reveal

**What to build:** Outcome Visibility gains Sealed. Rolls are made private, so each Responder sees its own Outcome (and can still spend Fortune) while others see "rolled".

The Reveal makes every Outcome public at once. It happens automatically when the Roll Request becomes Complete, or early when a GM presses "Reveal now". After the Reveal, re-rendering a roll card, for example after "add SL", keeps it public.

**Blocked by:** 09

**Status:** resolved

- [x] While Sealed, Player1 sees its own Outcome and not Player2's.
- [x] When the last Participant is Done, everyone sees every Outcome.
- [x] "Reveal now" reveals early; later Responses arrive public.
- [x] A Fortune "add SL" on a revealed roll leaves it public.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 and 2026-12-05 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 17, 14 and 06, under the 4e and then the 5e Test Rules.
- The Gamemaster, Player1 and Player2 each had a client, the players in isolated contexts. Under 5e the AssistantGM had one too.
- The test actors were `[ask-for-rolls-test] Owned by Player1` and `[ask-for-rolls-test] Owned by Player2`, characters with 3 Fortune, each owned by its player, and `[ask-for-rolls-test] NPC`, which no player owns.
- Each card was sent Sealed from the composer to all three, for a Weapon Skill Test. Each roll was made from the card's Roll button, through the system's dialog.
- Afterwards every test document was deleted: 4 cards, 12 roll messages, a Fortune message, 3 actors, and the Setting document that the 5e switch created. The world matched its baseline: Test Rules 4e, paused.

| Live check | 4e: cards `xyollFqlT9jP8T47`, `9Gx8i1nOKR8GhLL2` | 5e: cards `uigqqXlWo2Hb2pX2`, `elYJcFzR6KGgS3ia` |
| --- | --- | --- |
| While Sealed | Each dialog opened on `gmroll`, and each roll was whispered to the GMs. Player1's card showed its own Outcome and "Rolled" for Player2, and its chat log showed Player2's roll as "???". Player2's client showed the reverse. | The same, in `CharacteristicDialog5e`. The AssistantGM saw what the GM saw. |
| Last Participant Done | The GM rolled the NPC. The card went Complete and revealed itself. Each roll message got `whisper: []`, `blind: false`, and `publicroll` in `system.testData.context.chatOptions.rollMode` and `context.rollMode`. Every client showed every Outcome, on the card and in chat. | The same, with `publicroll` in `system.context.rollMode`. |
| A change after the Reveal | Player1's Fortune +1 SL on `pREg7iCUMnGfJz8x` took it from +1 to +2 SL. It stayed public in every client, and the card redrew. | 5e has no Fortune +1 SL, so the GM's Edit Test set `eNScopLtlh3sF13N` to +4 SL. It stayed public in every client, with no `whisper` in the update. |
| Reveal now | Pressed on the GM's chat card after Player1's roll. Every client showed Player1's Outcome, the card stayed Open, and the button left. | Pressed in the AssistantGM's Manager window. The Gamemaster's client wrote both the card and the roll message, as the `updateChatMessage` hook's `userId` showed in Player2's client. |
| A dialog opened before the Reveal, rolled after it | The GM's NPC dialog, on `gmroll`: its roll ended public, with `publicroll` stored. | Player2's dialog: its roll was created whispered, then made public by the Gamemaster's client. |
| A dialog opened after the Reveal | Player2's opened on `publicroll`, and its roll was public at once. | The GM's NPC dialog, the same. |

- Before the first roll, a Sealed card offers no "Reveal now". The button sits between Duplicate and Cancel Roll Request, and in the chat sidebar it wraps to its own line.
- The 4e NPC roll was read only after the recorder had made it public, so its state at creation was not captured. Under 5e a `createChatMessage` hook in Player2's client captured it.

**Decisions:**
- The Reveal is final: `revealed` stays set through edits and Resets. Each Response keeps `visibility: "sealed"`, and rolls launched after the Reveal take `publicroll` (`rollVisibility`). So the Reveal also makes public a roll from a dialog opened before it.
- "Reveal now" acts at once, with no confirmation, like Foundry's own "Reveal to Everyone". GMs see it only while the card is Open and hides a Sealed Outcome.
- The auto-Reveal runs on Complete, whether the last Participant is Done or Excused.
- The Reveal updates each roll message's `whisper` and `blind` and the roll mode stored in its Test, in one `updateDocuments` from the active GM's client. Under 4e, the stored mode that counts is `system.testData.context.chatOptions.rollMode` (`wfrp4e.js:8753, 8774`). The module updates `context.rollMode` too, though the system never reads it. Under 5e it is `system.context.rollMode` (`:12332`).

**Open:**
- **Cancel keeps a Sealed card sealed.** Cancelled is final, and the Reveal needs an Open card. The spec doesn't say whether cancelling should reveal: that is the user's call.
- **Re-sealing:** an edit back to Sealed after the Reveal doesn't seal again. The card stays revealed, and the next rolls are public.
- **A rerolled roll message stays whispered.** A reroll before the Reveal replaces the Response's message, and the Reveal shows only the messages the card links. The first roll stays hidden from players other than its author.
- **Co-owners, and a GM rolling for a player.** Before the Reveal, the card shows the Outcome to every owner of the Participant. The roll message, though, is readable only by the GMs and its author. So a co-owner sees the Outcome on the card but "???" in chat, and so does the owner when a GM rolled for it. Ticket 09 has the same split under Private.
- **NPC rows stay hidden after the Reveal** (story 62), though their roll messages are then public in chat, as under Public.
- **Whispers hide data in the interface only** (ticket 09): a player with the browser console can read a Sealed Outcome before the Reveal.
- **Checked by Vitest only:**
  - the auto-Reveal on the last Excuse;
  - a Reset after the Reveal;
  - a reroll before it;
  - a Cancelled Sealed card;
  - a card made Sealed after a Private Response.

**Code review, 2026-12-05.**
- **A Sealed card cancelled before its Reveal stays sealed.** The user decided to keep it as built: Cancelled disables every button (story 80), and the Reveal needs an Open card.
- **An NPC's roll messages stay hidden after the Reveal.** Ticket 09's review note whispers an NPC's rolls to the GMs under every Outcome Visibility, so the Reveal no longer shows them in chat, unlike the "NPC rows stay hidden" note above.
- **Before the Reveal, a player sees only the Outcomes of the rolls it made.** A co-owner sees "Rolled", as under Private (ticket 09).
