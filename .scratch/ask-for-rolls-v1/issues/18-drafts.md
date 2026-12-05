# 18: Drafts

**What to build:** The composer can "Save as Draft" instead of Send. A Draft is seen only by the GM who saved it. The Manager window lists that GM's Drafts, and from there the GM can open one in the composer, Send it, or delete it. A sent Draft becomes a normal Roll Request and leaves the Drafts list.

**Blocked by:** 17

**Status:** resolved

- [x] A Draft survives a reload and appears in the Manager of the GM who saved it only.
- [x] Sending a Draft posts a normal Roll Request and removes the Draft.
- [x] Deleting a Draft removes it.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-05 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 14, 06 and 10, under the 4e and then the 5e Test Rules.
- The Gamemaster used the default client. Player1 and the AssistantGM each had an isolated one.
- The test actors were `[ask-for-rolls-test] Ingrid` (Player1: OWNER) and `[ask-for-rolls-test] NPC` (no player owner). `[ask-for-rolls-test] Temp`, `Temp 2` and `Temp 3` were deleted during the tests, to leave Drafts without Participants.
- Every Draft was saved, opened, sent and deleted through the module's UI: **Save as Draft** in the composer, and **Open**, **Send** and **Delete** in the Roll Requests window.
- Afterwards every test document was deleted: 6 cards, 2 roll messages, the actors, both GMs' `ask-for-rolls.drafts` Setting documents (`wkXeE6LwpkKBYVmX`, `5oU78YXLJxx81PDV`), and the `editionSettings` Setting document that the 5e switch created. The world matched its baseline: Test Rules 4e, paused.

**Decisions** (the spec left both to this ticket):
- **Where Drafts live:** in a user-scoped setting, `ask-for-rolls.drafts`, holding `{id, request}` per Draft. Foundry stores it as a world Setting document tied to the GM's user. So it survives reloads, follows the GM to any browser, and each GM reads only their own.
  - A client setting was rejected: it lives in one browser's localStorage, shared by every world and user there, and lost on another browser.
  - User flags were rejected: they reach every client too, and each change redraws every client's player list.
  - Only `src/ts/drafts/drafts.ts` reads or writes the store. Sharing Drafts between GMs would make the setting world-scoped there.
- **Saving an opened Draft updates it** in place (`withDraft`), with the same id and place in the list. A second **Open** of the same Draft brings its composer forward instead of opening another.
- **A Draft holds the Roll Request as the composer would have sent it.** Opening or sending it checks the Participants' actors again: a deleted actor leaves it, and the untrained and can't-roll checks are made anew.
- **Send in the window** sends the Draft as it is, through the composer's own code (`Composer.send`), without opening a window. Draft changes run one at a time (`drafts.ts` `change`), so a double-click on Send posts once.
- **Delete asks first**, like Cancel, since it can't be undone. The confirm opens on Foundry's default **No**.

| Live check | 4e | 5e |
| --- | --- | --- |
| Save as Draft | Draft `9Nv2WRgtlsYZeF24` (Ingrid, NPC) showed the toast "Draft saved. Find it in the Roll Requests window.", and the composer closed with no chat message. The open window went from "No Drafts" to the Draft at once. | Draft `n2fbOVaubkH2vgR9`, a melee Weapon Test, Sealed, Advantage 1, listed as "Melee Weapon Test, Challenging (+0 SL)" |
| Survives a reload | the Draft and its entry came back | the 4 Drafts saved under 4e came back after the switch's reload, and a new 5e Draft after another reload |
| The GM who saved it only | The AssistantGM's window read "No Drafts", and Player1 has no window. The AssistantGM's own Draft `M4RJWpUn1i26UgDe` showed only in its window. The Gamemaster's window, redrawn by that change, still listed only the Gamemaster's Draft. | each GM's window listed only its own Drafts after the switch |
| Open, then Save as Draft | titled "Edit Draft", filled as saved. A new note and Hard were saved under the same id, with no copy. | the weapon, Sealed and Advantage 1 came back, and a new note was saved in place |
| Send in the window | A double-click posted one public card, `fV2SDrMipsjZuGly`, with the updated note, and the Draft left. Player1 rolled from it, and the Response was recorded (`4T11BZwlCzwGzTAD`). | A double-click on `30Y8rpMPOLhK0Wbm`, saved under 4e, posted one card, `rAQAKy5pnIE7A3lo`. Player1's 5e dialog showed SL 0 and Challenging, locked, and its roll was recorded (`np96svsudCW4esX4`). The AssistantGM's Send posted `334g8TPTi2qw5dfu` as the AssistantGM, and emptied its Drafts only. |
| Send in the Draft's composer | card `M0wj13izNWlc0X8f`, and the Draft left | card `VGJ6ZNiVBe40XzHd`, Sealed, with the melee attack and Advantage 1 as saved, and the Draft left |
| Delete | **No** kept it, **Yes** removed it, by mouse and by keyboard | the same |
| No Participants left | A Draft whose only actor was deleted, and one saved with none, read "No Participants" with **Send** disabled. Opened, its composer read "Send to 0 Participants", disabled. Adding Ingrid and saving brought **Send** back. | the same Drafts read "No Participants", **Send** disabled |

- **The footers:** a new or duplicated composer, and a Draft's, offer **Save as Draft** and **Send**. An edit's composer offers **Save changes** only. **Save as Draft** from a Duplicate made a new Draft (`30Y8rpMPOLhK0Wbm`).
- **Focus in the window:**
  - After **Send**, the focus went to the first button of the entry now in the Draft's place: the new card's **Roll**.
  - After **Delete**, it went to the next Draft's **Open**, or, after the last Draft, to the last card's first button. After **No**, it stays on **Delete**.
  - With the keyboard, Enter on **Delete** opens the confirm on **No**. Shift+Tab, then Enter, deletes.

**Fixed during the live test:**
- **Send on a Draft whose actors were deleted while the window was open.** The window doesn't redraw when an actor is deleted, so its **Send** stayed enabled. Pressing it showed a red error, which Foundry also logged to the console.
  - It is now a warning, as when an edit's card stopped being Open meanwhile, and the Draft stays.
  - `Composer.send` returns whether it sent, and the store removes the Draft only then.
  - Live (4e): Draft `So9mmE1dZbKvS2uF` gave the warning, no card and no console error. A sendable Draft still left the list once sent (card `dz4qPoJVEfQq5Htf`).

**Open:**
- **The privacy is in Foundry's interface only**, as for whispers. Every Setting document reaches every client: Player1's and the AssistantGM's clients both held the Gamemaster's `ask-for-rolls.drafts` document. A player who opens the browser console can read a GM's Drafts.
- **The window doesn't redraw when an actor is deleted.** A Draft's Participants and its **Send** button stay as of the last redraw until the next one, and sending it then warns, as above.
- **After the composer closes**, from **Save as Draft** or **Send**, Foundry leaves the focus on the page, as ticket 17 found for Edit and Duplicate. Left to ticket 21.
- **A Draft saved under one Test Rules and sent under the other** keeps its difficulty, and the other Test Rules' settings start at 0, as with Duplicate. Live: `30Y8rpMPOLhK0Wbm`, saved under 4e, rolled under 5e with SL 0.
- **Deleting a GM's user deletes their Drafts.** Foundry's server deletes a user's user-scoped Settings along with the user (`dist/database/documents/user.mjs`, `_onDelete`). This is from the source only: deleting users is an "Ask first" action.
- **Sharing Drafts between GMs**, when it comes, means a world-scoped setting in `drafts.ts`. Every GM can write their own user-scoped setting today (`common/documents/setting.mjs:107-110`). A world setting takes the `SETTINGS_MODIFY` permission instead, which Assistant GMs have by default but a world can take away (`:113-115`, `common/constants.mjs:1386-1390`).
