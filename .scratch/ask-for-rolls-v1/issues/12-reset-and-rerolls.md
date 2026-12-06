# 12: Reset and rerolls

**What to build:** A GM can Reset a Response, so the Participant's button becomes active again and its next roll is recorded.

When a player rerolls through the system's right-click menu on its own roll card (Fortune, Dark Deal), or a GM rerolls, the new roll replaces the Response, which is marked as rerolled. "Add SL" and GM edits of a roll update its Outcome in the Summary.

**Blocked by:** 01

**Status:** resolved

- [x] After a Reset, the Participant can roll again, and the new Response is recorded.
- [x] Player1's Fortune reroll replaces its Response, which is marked as rerolled.
- [x] A Fortune "add SL" changes the Outcome in the Summary.
- [x] Without a Reset or a system reroll, the Participant cannot roll that Requested Roll again.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 02, 03 and 13.
- The GM was in one client and Player1 in an isolated one.
- The test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER) and `[ask-for-rolls-test] NPC` (Player1: NONE), confirmed with `foundry-mcp` `list-actor-ownership`. The first is a character with WS 1 and 3 Fortune, so its Very Hard Tests nearly always fail.
- Every check ran through the module's card and the system's right-click menu, under 4e and then under 5e Test Rules.
- Afterwards every test document was deleted. 4e was restored by deleting the `editionSettings` Setting document that the 5e switch created, and the world matched its baseline.

**How a reroll is recognised.** The system's `reroll()` posts a new roll message with the same Test data, so the mark comes with it. It also sets `context.previousMessage` to the message it rerolled (`wfrp4e.js:7980-7992` for 4e, `:12279-12287` for 5e).
- The recorder then sends `responseRerolled`. The rules replace the Response whose roll message `previousMessage` names, and mark it `rerolled`. A reroll of any other message counts as a new roll.
- Add SL and Edit Test update the roll message itself, first its content and then its `system`. So on `updateChatMessage` of a marked roll message, the card redraws without being written.

| Live check | 4e | 5e |
| --- | --- | --- |
| Player1 rolls, and the Response is recorded | `MdRyCba3pSenPxho` | `d9lt7iJXv1Ul0Wrs` |
| Player1's reroll replaces it, marked Rerolled | Fortune: `D2KO3LUQ8tGYnN2L` | Dark Deal: `6leQN9sldPjgHQFU` (Corruption 0 → 1) |
| A GM's Reroll replaces that in turn | `BSZ0wpKd1bDD1HTJ` | `d8JtLaZOYaYIKlNf` |
| Changed in place, with no new roll message | Fortune +1 SL on `MdRyCba3pSenPxho`: "Impressive Failure, -5 SL" → "-4 SL". Edit Test on `BSZ0wpKd1bDD1HTJ`: "Success, +3 SL", "1 of 1 succeeded" | Edit Test on `d8JtLaZOYaYIKlNf`, twice: "Impressive Failure, -3 SL", then "Astounding Success, +5 SL", "1 of 1 succeeded" |
| After a Reset, the next roll is recorded, not marked | `yF5KZZ5556jiZ9Oa` | `9l6OYh3xgm64mIK1` |

- **Rerolls:** in both clients each reroll showed Rerolled with the new Outcome, and the tally counted the Response once. Each reroll message carried the mark and `previousMessage`, in `system.testData.context` under 4e and in `system.context` under 5e. The 5e menu has no Fortune entries, as the system intends.
- **The Prompt:** Player1's Prompt was disabled after every roll and reroll, and only a Reset enabled it again. Player1's client never had a Reset button. The GM's is labelled "Reset Weapon Skill Test, Very Hard (-30) for [ask-for-rolls-test] Owned by Player1".
- **Add SL:** after Fortune's +1 SL, the card redrew in both clients without being written.
- **Notification:** a Reset brought Player1 ticket 15's "New Roll Request for … Owned by Player1: Weapon Skill Test, Very Hard (-30)." and `sounds/notify.wav`, under both Test Rules. The GM got neither.
- **Reset on a Complete card** (4e): resetting the NPC turned "Complete, 1 of 2 succeeded" back to Open, with the NPC Pending and its Prompt enabled. Its next roll completed the card again, and the GM got a second "Roll Request complete" toast.
- **Layout:** Player1's line holds the Outcome and the Rerolled mark, then the disabled Roll and the Reset, each in a column as wide as it needs. Nothing overflowed the 250px card. 13's action row under the summary is unchanged: Edit and Duplicate, then Cancel Roll Request. I checked the dark and light themes, then restored the GM's `core.uiConfig` to dark.

**The visibility decision.** A reroll keeps the replaced Response's `visibility`, not the card's current one, because the system rerolls in the Test's own roll mode. The new roll message is then exactly as hidden as the one it replaces. A live test on a Private card (`hJmIY8UFlA0QY6jR`):
- Player1's `Ut1jcQ1zBjOoZI2D` was a `gmroll` whispered to the GM, and its Response was stored as `private`.
- The GM made the card Public through Edit.
- Player1's Fortune reroll `Oo7sAuTsytVUp6yt` was again whispered to the GM only. Its Response kept `visibility: "private"` and was marked `rerolled`.

Taking the card's visibility instead would show everyone an Outcome whose roll message is whispered. Keeping it also follows 13's rule: a new Outcome Visibility applies only to rolls not yet made, and a reroll replaces a roll already made. The Vitest "keeps the Outcome Visibility the replaced Response was made under" fails if the code takes the card's visibility instead.

**Decisions:**
- Reset acts at once, like Excuse, with no confirmation. It only removes the link to the roll, and the roll card stays in chat.
- Reset is offered on Complete cards, which it reopens, but not on Excused rows or Cancelled cards.
- A Reset that leaves no Response lets Edit change the Requested Rolls again, by 13's `editable` rule.

**Open:**
- **A replaced roll message can be rerolled again (ticket 14).** The system never marks it as used, except in the rerolling client's memory (see the next point). After a reload, or from another owner's client, the old message offers its Fortune reroll again.
  - That reroll no longer names the Response's message, so it counts as a new roll. Today it adds a second Response, which the tally counts. Ticket 14's "first Response wins" should drop it.
  - That new Response also takes the card's current visibility, while its roll keeps the old roll mode.
- **Under 4e, a reroll changes the rerolling client's copy of the old message** until that client reloads. The 4e Test wraps the live `system.testData` without copying it (`wfrp4e.js:8713-8717`); 5e copies it.
  - Live: Player1's copy of `MdRyCba3pSenPxho` took the reroll's result and named itself as `previousMessage`. The GM's copy and the database were intact.
  - The recorder reads only the new message, and the card stops reading the old one, so this ticket is unaffected. Ticket 14's catch-up must not trust old roll messages on such a client.
- **Under 5e, an SL below -5 has no description** (`computeDescription`, `wfrp4e.js:11902-11942`). The system's roll card shows no label, and our card read ", -12 SL" for `d8JtLaZOYaYIKlNf` before the edit. This affects any 5e roll of -6 SL or worse, rerolled or not, so the fix belongs to the Outcome label in `readOutcome`.
- **The notice after a Reset** says "New Roll Request" and plays the sound. A "roll again" wording would need a new notice in 15's `notices`.
- **Focus after a Reset** falls to `body`, as it does after Excuse, because the card redraws without the button (ticket 21). I didn't check Reset again from the keyboard. It is a native button like Excuse, which ticket 11 checked.
- **Sealed (ticket 10)** isn't merged here. It should decide whether a reroll or a Reset keeps a Sealed Outcome sealed.
- **Not from this module:** creating the test actors threw `Cannot read properties of undefined (reading 'toLowerCase')` in another package's `createActor` hook. This module has no `createActor` hook.
