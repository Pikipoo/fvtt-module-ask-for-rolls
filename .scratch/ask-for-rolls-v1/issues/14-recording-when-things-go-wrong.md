# 14: Recording when things go wrong

**What to build:**
- **No GM online**: Responders can still roll, and the next active GM records those rolls when it connects.
- **Two owners at once**: when two owners roll the same Requested Roll for a Participant, the first one recorded counts, and the other owner is told theirs did not.
- **Lost actor**: a Participant whose actor is deleted, or whose last owner loses ownership, is Excused with the reason shown.
- **Several GMs**: only one GM client writes, so with a Gamemaster and an Assistant GM online, each Response is recorded once.

**Blocked by:** 11

**Status:** resolved

- [x] A roll made while no GM is connected is recorded when the GM returns.
- [x] Two owners rolling at once: one Response counts, and the other owner gets a notification.
- [x] Deleting a Participant's actor Excuses it, with the reason shown.
- [x] With two GM clients open, each Response is recorded exactly once.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 05, 08 and 17.
- The clients were the Gamemaster in the default context, and Player1, Player2 and the Assistant GM each in an isolated one.
- With the user's go-ahead (spec, Further Notes), I created the user `AssistantGM` (role Assistant GM, no password) and kept it.
- The test actors were characters: `[ask-for-rolls-test] Shared` (owned by Player1 and Player2), `Solo` (Player1), `Doomed` (Player1) and `Orphan` (Player2).
- Every Roll Request went through the composer, and every roll through the card's **Roll** button and the system's dialog. I ran every check under 4e and then under 5e Test Rules. Under 5e the Assistant GM was also online for the first three rows.
- Each client recorded every card update with the id of the user who wrote it, from the `updateChatMessage` hook, and every toast.
- Afterwards I deleted every test document. I restored 4e by deleting the `editionSettings` Setting document that the 5e switch had created. The world matched its baseline except for the new `AssistantGM` user.

| Live check | 4e | 5e |
| --- | --- | --- |
| Two owners submit at once. The first roll is recorded. The other owner gets "Your roll for [ask-for-rolls-test] Shared was not recorded: another roll answered first." | `z9jZqOmtGCcYamxu`: Player2's `qltcAOnrnfojUZsj` recorded, Player1 told | `U0sZJZfvmsNNLNgR`: Player1's `KJ4bAicNVufrDgs3` recorded, Player2 told |
| The GM cancels while a dialog is open, then the roll arrives. The roller gets "…the Roll Request no longer waits for it." | `BycKECTOZBrhdjSW` | `t0biZLsRQFJyl7XQ` |
| Deleting an actor shows "Excused, actor deleted". When the last player owner loses ownership, the row shows "Excused, no owner left". Checked in every client. | `ymIsXMsPQihqapLV` | `MpRR4kp9PN7V08lE` |
| A roll made with no GM online is recorded when a GM connects | `nbT20cKSQ10LAeSS`: the Gamemaster came back | `mHYvvxdJsSmwGQ13`: the Assistant GM came back first |
| With the Gamemaster and the Assistant GM online, each roll is recorded once | `q86PnytbbWnd7Dw3` | `4llgERT0Kd9cPHjC` |

- **Two owners at once:** the card kept one Response and listed both roll messages in `handled`. There were two card writes, both by the Gamemaster: one recorded the roll, and one only took in the refused message. The tally counted the Response once, and the GM got one "Roll Request complete" toast. Only the refused owner was told.
- **Two GMs:** each roll caused one card write, by the Gamemaster, in each of the four clients.
  - The Assistant GM's Excuse and Reset, in both rounds, were each one write by the Gamemaster.
  - Under 5e, so was its Edit to Private. That edit's new whisper also reached the card: the Gamemaster, `AssistantGM`, Player1 and Player2.
- **The next GM catches up:**
  - I turned off the Gamemaster's `createChatMessage` recording hook, in that client only, to stand in for a GM that leaves before it records. A roll then stayed unrecorded.
  - When the Gamemaster left, the Assistant GM became the active GM, and its `userConnected` catch-up recorded the roll (written by the Assistant GM).
  - When the Gamemaster came back, its catch-up over every card wrote nothing and told no one, under both Test Rules.
- **No GM online:** Player1's roll did not change the card until a GM connected. Its **Roll** button stayed enabled meanwhile (see Open).

**Decisions:**
- **How the first Response wins:** a Participant takes one Response per Requested Roll, and none once it is Done. That covers another Requested Roll under *any* too. A system reroll still replaces the Response it rerolls.
  - The card's new `handled` list keeps every roll message it has taken, recorded or not, so each message changes the card at most once.
  - Because of it, catch-up can go over every marked message. Rolls that a Reset cleared, rolls refused before, and the old message that a reroll replaced never come back.
  - This also drops ticket 12's second reroll of a message that was already replaced.
- **Telling the Responder:** the active GM uses Foundry's `User#query` to tell a refused roll's author, who then gets a warning toast. A Cancelled card still takes roll messages, so that each late roller is told once.
- **Writes by other GMs:** every card change goes through `updateCard`. On a GM client that is not the active GM, it is sent to the active GM as the query `ask-for-rolls.updateCard`, which accepts only GM senders.
  - Recording, Excuse, Reset, Cancel and Edit, from the chat log or the Manager window, are then all written one at a time by one client.
  - This uses no module socket, so `module.json` doesn't change.
- **Lost Participants:**
  - `deleteActor`, `deleteToken`, `deleteUser`, `updateActor` with an ownership change, and every catch-up go over the cards and Excuse each Pending Participant whose actor is gone, or that no player owns any more.
  - The reason replaces "Excused" on the row in every client.
  - An NPC Participant never had a player owner, so it can't lose one.

**Open:**
- **While no GM is online, a roll isn't recorded yet,** so its **Roll** button stays enabled.
  - A second roll is refused at catch-up, and its roller is told, if still connected.
  - Ticket 15's reminder on connecting also still lists that Participant.
  - Both could read the marked roll messages that no card has taken yet.
- **A refused roll's author is told only while connected.** A roll refused at catch-up after its author left is never announced.
- **Only partly tested live:**
  - Deleting an unlinked token is hooked (`deleteToken`) but wasn't tested, because a test token would change a scene that players see.
  - `deleteUser` wasn't tested either.
  - A player made GM isn't hooked. It is caught at the next catch-up. A deleted scene is hooked since the audit below.
- **When the active GM changes,** the old active GM's client may still finish its queued writes while the new one starts. Both write the whole `request` flag, so one change can be lost in that moment.
- **Cards sent before `handled` existed** hold only their Responses. At catch-up, they could record again a roll that a Reset cleared. v1 is unreleased, so no migration was added.
- **Who receives a whispered card doesn't follow ownership changes (ticket 09).** A Private or GM-only card stays whispered to a player who lost ownership.
- **Ticket 12's 4e reroll changes the rerolling client's copy of the old message.** Catch-up never takes a message twice, so this shouldn't matter. I didn't test a reroll followed by catch-up live.
- **Not from this module:**
  - Creating the test actors threw `Cannot read properties of undefined (reading 'toLowerCase')` in another package's `createActor` hook.
  - Each load logs `Class WFRP4eActiveEffectModel must define a changes field in its schema`.

**Code review, 2026-12-05.**
- **A roll whose card was deleted is announced.** When a GM deletes the card while a Responder's dialog is open, the active GM now tells the roll's author that it wasn't recorded, as for any refused roll (`write`, `recorder.ts`). Catch-up still leaves such rolls alone.
- **Only a GM's card counts.** Every reader of a card goes through `readRequest` (`card-message.ts`), which honours only a message a GM posted, so a player can't forge a Roll Request that clients draw and the active GM records into. A roll message is recorded only when its author is a GM or an owner of the Participant's actor (`mayAnswer`, `recorder.ts`).

**Audit, 2026-12-05.**
- **A deleted scene Excuses its token Participants.** Foundry fires no `deleteToken` for the tokens of a deleted scene (Foundry 14.371 client-backend.mjs:432-477), so `deleteScene` now runs `excuseLost` too. Live: a card asking two unlinked NPC tokens on a test scene; deleting the scene Excused the Pending one as "Excused, actor deleted", and the card became Complete.
- **A card follows a deleted roll message.** `refreshCard` now also runs on `deleteChatMessage`, so the card drops that Outcome and its total at once; before, only the Roll Requests window did. It redraws only a card the log has drawn (`logged`), as `refreshCards` does, so an old card no longer jumps to the bottom of the log when one of its roll messages changes. Live: both, on a Dice Roll.
- **Tests for the write queue, the roll message reader and Draft sending** (`recorder.test.ts`, `roll-message.test.ts`, `drafts.test.ts`). Each failed when the code it guards was broken by hand: unqueued card writes lost a roll, a missing owner check recorded a non-owner's roll, and unqueued Draft changes sent a Draft twice.
