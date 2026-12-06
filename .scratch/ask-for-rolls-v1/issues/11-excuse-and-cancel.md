# 11: Excuse and Cancel

**What to build:** The GM's view of the card gains controls to Excuse a Participant and to Cancel the Roll Request. Excusing the last Pending Participant makes the Roll Request Complete. Cancelling keeps existing Responses, disables every button and marks the card cancelled; rolls made after that are not recorded. Players never see these controls.

**Blocked by:** 01

**Status:** resolved

- [x] Excusing a Participant shows it Excused, and when it was the last Pending one the Roll Request becomes Complete.
- [x] A cancelled card lists its Responses and has no active buttons.
- [x] A roll from a stale Prompt after Cancel is not recorded.
- [x] Players see no Excuse or Cancel controls.
- [x] Vitest covers the status changes.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), under both Test Rules. The GM was in one client and Player1 in an isolated one. The two test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER) and `[ask-for-rolls-test] NPC` (Player1: NONE), confirmed with `foundry-mcp` `list-actor-ownership`. Every test document was deleted afterwards, including the `wfrp4e.editionSettings` setting that switching to 5e created. The world then matched its baseline, with Test Rules back on 4e.

| Test Rules | Card | Roll messages | What the card showed |
| --- | --- | --- | --- |
| 4e | `j3hX6yfqcxN5ucyU` (*any*, one Test) | `9IbDDwDtwAU15p3X` (Player1) | The GM saw Excuse on both Pending rows, and Cancel. Player1 saw neither, and a Roll button on its own row only. After Player1's roll, the GM excused the NPC from the keyboard. The NPC's row showed Excused with its Roll button disabled, and the Roll Request was Complete, "0 of 1 succeeded", with no enabled button and no Cancel. Player1's view matched. |
| 4e | `8BXCSSUR6oYvLnGm` (*all*, two Tests) | `0JeDOdDAVKOc1JIZ` (Player1, Agility), `dM3owd5GhJP1ekHn` (Player1, Willpower, from a stale Prompt) | Player1 rolled Agility, then opened the Willpower dialog and left it open. Excusing the NPC kept the Roll Request Open, since Player1 was "Pending, 1 of 2". Cancel opened a confirm: No kept the Roll Request Open. Yes made the card Cancelled, "1 of 1 succeeded": it kept Player1's Response and Outcome, and neither user had an enabled button. Player1 then rolled from the open Willpower dialog. Its roll card posted with the mark, but the card's `responses` stayed at one. |
| 5e | `ySdt4pmLdYK6zR16` (*any*, one Test) | `m6A99zYk9wR7q0c9` (Player1) | As under 4e. |
| 5e | `nIyLB5viXrIfXYGX` (*all*, two Tests) | `MZ8Jsw2y377vlKFk` (Player1, Agility), `9VaWAMQI01paR86U` (Player1, Willpower, from a stale Prompt) | As under 4e, with mouse clicks. |

The 4e cards rendered the same after the reload into 5e. The card stores Excuse as `excused: true` on the Participant and Cancel as `cancelled: true` on the Roll Request. Neither button has `data-action`, since `wfrp4e` dispatches every chat message's `[data-action]` clicks to its own actions. The clicking GM's client writes the change through the same one-at-a-time queue that records Responses.

**The card.** Excuse closes its row, aligned to the end, and its `aria-label` names the Participant, such as "Excuse [ask-for-rolls-test] NPC". Cancel Roll Request sits under the summary. Excused shows a user-slash icon in the text colour, since it is neither a success nor a failure. Cancelled shows a ban icon in Level Error red. The confirm opens with focus on its default, No. The buttons were checked in the dark theme, and a Cancelled card in both themes.

**Keyboard.** Tab reaches Excuse and Cancel with a visible focus ring, and Enter presses them. Two core keybindings get in the way while a chat button has focus, because `KeyboardManager#hasFocus` is false for a button outside a form (`client/helpers/interaction/keyboard-manager.mjs:188-198`):
- Tab is `core.cycleView`. On the Token layer, `_onCycleViewKey` always returns true (`client/canvas/layers/tokens.mjs:636-644`), so Tab cycles tokens instead of moving focus. On other layers Tab moves focus.
- Space is `core.pause` for a GM. Pressed on Excuse, it unpaused the world instead of pressing the button. The world was paused again straight away.

This affects every chat-card button, the system's too. An element with `data-keyboard-focus` opts out (`keyboard-manager.mjs:192`). Left for ticket 21, which covers keyboard-only use.

**Open:**
- **Cancel asks first, Excuse doesn't.** The ticket doesn't say. Cancelled is final and ends the Roll Request for everyone, so Cancel confirms, with No as the default. Excuse changes one row and is the common case, so it acts at once. Neither can be undone in v1.
- **Unfinished rows on a Cancelled card read Pending.** On card B, Player1's row kept "Pending, 1 of 2" and its hourglass under the Cancelled footer, with every button disabled. The spec has only Pending, Done and Excused for a Participant, so a row that can no longer be answered would need a new status.
- **Focus after Excuse.** The card re-renders and focus falls to `body` (ticket 21).
- **A dropped roll says nothing.** A roll from a Prompt opened before the Cancel posts its roll card, but nothing tells the Responder that it wasn't recorded (ticket 14).
- **Two GM clients.** The queue orders events within one client. A GM's Excuse or Cancel can still race the active GM recording a Response, or another GM's action, on the card's flag (ticket 14).

**Code review, 2026-12-05.** The rows a Cancelled card still waited for now read "Cancelled", with the card's cancelled icon, instead of Pending (story 80, "so that the record stays honest"). Duplicate stays enabled, as the spec has the GM cancel and duplicate.
