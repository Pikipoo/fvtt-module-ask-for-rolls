# 17: Manager window

**What to build:** A GM window, opened from the token controls next to the composer, that lists the Open Roll Requests with their progress (Done out of Participants). From each entry the GM can jump to its card and use the card's GM actions. The list updates live and survives a reload.

**Blocked by:** 11, 13

**Status:** resolved

- [x] Every Open Roll Request is listed with its progress, and Complete or Cancelled ones leave the list.
- [x] Jump-to-card scrolls the chat to that card.
- [x] The actions give the same results as on the card.
- [x] The window works from the keyboard alone.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 12, 05 and 08.
- The GM was in one client and Player1 in an isolated one.
- The test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER), `[ask-for-rolls-test] Owned by Player2` (Player2: OWNER) and `[ask-for-rolls-test] NPC` (no player owner).
- Every Roll Request was sent through the composer with **Skip dialog**, under 4e and then under 5e Test Rules.
- Afterwards every test document was deleted. 4e was restored by deleting the `editionSettings` Setting document that the 5e switch created, and the world matched its baseline.

**What the window is.** Each entry is the card as the GM sees it, drawn by the same `drawCard` as the chat log, so its buttons are the card's own listeners. Under it, a footer gives the progress and **Show in chat**. A card button added later works in the window once it is wired in `drawCard`, as 12's Reset was on the merge.

| Live check | 4e | 5e |
| --- | --- | --- |
| Listing and progress | cards `osuk9OmO8CBWNfVs`, `ibNo2IuCuhXILbdq`, `fqKprkGXD4Z9icX8`: "0 of 2 Done", "0 of 2 Done", "0 of 1 Done", heading count 3 | cards `ndcBQF3zyjOa1G2N`, `9Uvj7NJ0wwNtP4bC`: "0 of 2 Done" each |
| A GM's roll from the window | "1 of 2 Done"; the entry read the same as the chat card | Space on **Roll**: a `test5e` message, "1 of 2 Done", the entry's text equal to the chat card's |
| Player1's roll in its own chat log | the GM's window went to "1 of 2 Done" | it completed `ndcB…`, which left the GM's list |
| Complete leaves the list | **Excuse** on the NPC, in the window, completed `ibNo…` | as above |
| Cancelled leaves the list | `fqKp…` by mouse, `ibNo…` by keyboard: Cancelled in both clients | `frNzdSImWh4HHxA8`, by keyboard |
| A Reset brings it back | `ibNo…`, from its chat card: "0 of 2 Done", the NPC still Excused | `ndcB…`: "1 of 2 Done" |
| Reset, Edit, Duplicate in the window | Reset gave "0 of 2 Done"; Edit saved the note twice; Duplicate sent `0Xw0ird9KOrzMTBO`, which joined the list | Edit saved the note; Duplicate sent `frNz…`, which joined the list |
| **Show in chat** | from the Actors tab, sidebar collapsed: the chat tab opened, expanded, with the card at the top of the log | from the Scenes tab, collapsed: the same, the log scrolled to 1381 of 2516 px |
| Reload | the list and progress came back the same | the same |

- **A card older than the drawn batch** (4e): with 101 whispered filler messages after `osuk…` and a reload, the log drew 100 of 111 messages, without the card. **Show in chat** drew the 8 messages back to it and put it at the top of the log, each message once and in order. Scrolling up then drew the last 3, each once.
- **Height:** two entries reached the cap, 810 px of a 900 px screen, and the list scrolled. With none, the window shrank to 165 px around "No Roll Request is Open…". Deleting the cards emptied the open window live.
- **Themes:** checked in the dark and light themes, then restored the GM's `core.uiConfig` to dark.

**Keyboard alone** (4e and 5e; `Shift+M` was bound for the test, then the GM's `core.keybindings` was restored to `{}`):
- The key opened the window with the focus on the first entry's first button.
- Tab and Shift+Tab went through the card's buttons in order, then **Show in chat**, then the next entry. Shift+Tab from the first button reached the header's close and menu buttons, and Enter on close closed the window.
- Space on **Roll** rolled, and the world stayed paused: inside a form, Space belongs to the button, not to `core.pause`. Enter worked on Excuse, Reset, Edit, Duplicate, Cancel and **Show in chat**.
- After every redraw the focus stayed on the same control, or else moved to the first button of its entry or of the entry now in its place. Checked after Excuse, Reset, a Roll, a Cancel, and Player1's roll completing the entry that had the focus.
- Cancel's confirm opens on Foundry's default **No** (`client/applications/api/dialog.mjs:346-352`). Shift+Tab moves to **Yes**, Enter confirms, and the focus comes back to the list by itself.
- After saving the composer from Edit or Duplicate, or tabbing past the last button, the focus is on the page. The key put it back on the control it had left.

**The key binding: kept.** The spec's "Settings and look" lists only the composer's binding, so I checked whether the window's token-controls button can be reached from the keyboard. It can't. On the Token layer with the Select tool, `core.cycleView` takes Tab and Shift+Tab whenever the focus is not in a field or on a button inside a form, and only cycles tokens or recentres the canvas (`client/helpers/interaction/client-keybindings.mjs:322-330, 705-710`, `client/canvas/layers/tokens.mjs:636-644`, `client/helpers/interaction/keyboard-manager.mjs:188-198, 405`).
- Live: Tab from the page, or from the composer's own token-controls button, left the focus where it was.
- Shift+Tab from the chat input (core `focusChat`, Shift+C) went back through the chat form's buttons and stopped on the first link outside a form, in the sidebar, short of the scene controls.

So `openManager`, unbound and restricted to GMs like the composer's, is the only way in from the keyboard. It also brings the focus back into an open window. If the user agrees, the spec's Settings line should list it.

**Fixed during the live test:**
- **Focus after Cancel's confirm.** It fell to the page: Foundry disables the dialog's buttons and removes the dialog without giving the focus back (`client/applications/api/dialog.mjs:264-276`), and Tab can't return from there. Cancel now takes the focus back, on the card and in the window, where the redraw then moves it to the next entry. Answering No leaves it on Cancel.
- **The key on an open window** only brought the window to the front, with the focus still on the page. It now puts the focus on the control that last had it.
- **Focus after a Roll.** A Prompt is disabled once its Participant is Done, and a disabled button can't take the focus, so the restore after a Roll lost it. The restore now skips disabled controls.

**Open:**
- **Escape doesn't close the window while one of its buttons has the focus.** `KeyboardManager` skips every keybinding then, `core.dismiss` included (`keyboard-manager.mjs:405`). This is true of every Foundry form window, the composer included. The close button is one Shift+Tab before the first entry. Left to ticket 21's accessibility pass.
- **After the composer closes**, Foundry leaves the focus on the page, and only the key brings it back. Returning it to Edit or Duplicate by itself would need the composer to know its opener. That is also for ticket 21.
- **The progress counts Done only.** An Excused Participant counts in the total but not as Done, so an Open Roll Request with one Pending and one Excused Participant reads "0 of 2 Done".
- **Show in chat can't show a card the chat log hides.** A Private or GM-only card is whispered to the users who were GMs when it was sent (`composer.ts` `cardWhisper`). A user made GM later sees it in the window, but not in the chat log (`client/documents/chat-message.mjs:101-107`).
- **Ticket 18:** `_onRender` touches only `[data-card]` entries, so a `drafts` part can go beside `requests`.

**Code review, 2026-12-05.** The user decided to keep `openManager`. PRODUCT.md and the spec's Settings line now list both key bindings, and so does the README's Configuration table.
