# 16: Reminders and offline owners

**What to build:** A GM can remind one Pending Participant, or all Pending Participants. Connected owners get the same notification and sound as for a new Prompt. The GM's card marks Participants whose owners are all offline, and updates as users connect and disconnect.

**Blocked by:** 15

**Status:** resolved

- [x] Reminding one Participant notifies only its connected owners.
- [x] Reminding all notifies every connected owner of a Pending Participant, and no one else.
- [x] A Participant whose owners are all offline is marked on the GM's card, and the mark clears when an owner connects.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-05 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 06, 10 and 18, under the 4e and then the 5e Test Rules.
- The Gamemaster used the default client. Player1, Player2 and, under 4e, the AssistantGM each had an isolated one. A player went offline by leaving the page (`about:blank`), and came back by loading `/game`.
- The test actors were `[ask-for-rolls-test] Ingrid` (Player1: OWNER), `Bruno` (Player2), `Hilde` (Player1 and Player3, who never connected) and `Goblin`, an NPC with no player owner. Each card asked for a Weapon Skill Characteristic Test.
- Every Remind was pressed on the card in the chat log or in the Roll Requests window. In each client, spies recorded the toasts in `#notifications`, the `game.audio.play` calls, and the user that the `updateChatMessage` hook named as the writer.
- Afterwards every test document was deleted: 4 cards, 2 roll messages, the actors, and the `editionSettings` Setting document that the 5e switch created (`KarIVfvVYklyG8M8`). The world matched its baseline: Test Rules 4e, paused.

**Decisions:**
- **A reminder is a time on the Participant**, `remindedAt`. The active GM writes it like any card change (ADR-0001). Each client compares it with the `previous` state that ticket 15 passes on every card update, so no socket is needed, as the spec planned. **Remind all** writes the same time on every Pending player Participant.
- **The reminder reads "Roll Request reminder for Bruno: Weapon Skill Test, Challenging (+0)."**, not "New Roll Request for …", so the player knows it is the request they already have. It is the Prompt's notification otherwise: an info toast, `sounds/notify.wav` on the interface channel, and the same **Sound on new Prompt** setting.
- **Only a Pending player Participant of an Open card is reminded.** An NPC Participant is the GM's to roll, so its row has no **Remind**. **Remind** is hidden, not disabled, on a row whose owners are all offline, and **Remind all** shows only while some row can be reminded.
- **Offline means that none of the Participant's player owners is connected.** Only a GM sees the mark, and only on a Pending player row: a Done or Excused row waits on no one. The card reads `user.active` each time it is drawn. When a player connects or leaves, each GM's client redraws the cards the chat log has drawn (`message.logged`) and the Roll Requests window. Redrawing a card the log hasn't drawn would add it to the log (Foundry 14.371 `client/applications/sidebar/tabs/chat.mjs:1395-1411`).
- **The window keeps one redraw path:** ticket 18's `refreshDrafts` became `redrawManager`, which runs when a GM's Drafts change and when a player connects or leaves.

| Live check | 4e | 5e |
| --- | --- | --- |
| Remind one | Card `vytLqzPFp2cIPoIg`. **Remind** on Bruno: only Player2 got "Roll Request reminder for [ask-for-rolls-test] Bruno: Weapon Skill Test, Challenging (+0)." and the sound. **Remind** on Hilde: only Player1, naming Hilde and not Ingrid. The Gamemaster got nothing, and wrote each update. | Card `mclLPbaAINzmkDZS`: the same, reading "Challenging (+0 SL)" |
| Remind all | Player1 rolled for Ingrid (roll `3UlvX7BAjt166fuS`). **Remind all**: Player1 was reminded of Hilde only, Player2 of Bruno. With Hilde Excused, Player2 was reminded of Bruno, and Player1 got nothing. Only the Pending player Participants got a new `remindedAt`. | the same toasts, after Player1's 5e roll (`v664yKO3igihqvp2`) |
| NPC row | Goblin's row had no **Remind** and no mark | the same |
| Offline mark | Player2 left: Bruno's row read "Offline" under the name, without **Remind**, and **Remind all** went away, on the GM's card and in the Roll Requests window. Player2 back: the mark cleared and both buttons came back. Player1's card didn't show the mark. | the same, on both cards and in the window. With Player1 gone too, Ingrid (Done) and Hilde (Excused) stayed unmarked. On card `ouT4Peu9WSp8fsUR`, asking Hilde only: no mark while Player1 was connected and Player3 not, the mark once Player1 left, and cleared when Player1 came back |
| Drawn while offline | not checked | The Gamemaster reloaded for the 5e switch while Player2 was away. The 4e card drew Bruno Offline at once, and cleared when Player2 connected. |
| Assistant GM | Its **Remind** and **Remind all** reminded Player2, and every client's `updateChatMessage` hook named the Gamemaster as the writer. Its card marked Bruno Offline and cleared, as the Gamemaster's did. | not repeated |
| Sound off | Player2 unticked **Sound on new Prompt** in Configure Settings: **Remind** showed the reminder without the sound. | not repeated |

- **Keyboard (4e):** in the Roll Requests window (card `DVkMSDlOkkrSnmTH`), the focus started on **Roll**, and Tab reached **Remind**. Enter reminded Player1, and the focus stayed on **Remind** after the redraw. Tab went on through **Excuse** to **Remind all**, and Space reminded again. In the chat log, Enter on a focused **Remind all** reminded too.
- **Themes:** the Offline icon and text take the text colour: `rgb(17, 17, 17)` on the parchment chat card under both the light and the dark interface, and the light text in the dark Roll Requests window. Pending's hourglass kept its amber.
- No fix was needed during the live test.

**Open:**
- **Tab doesn't move between a card's buttons in the chat log** while the Token layer is active. Foundry's `core.cycleView` takes Tab from any button outside a form (`client/helpers/interaction/keyboard-manager.mjs:179-196`), as ticket 17 found. This holds for every card button. The Roll Requests window, a form, is the keyboard path. Left to ticket 21.
- **An ownership change doesn't redraw the cards.** The mark follows connections only: an actor given to a connected player keeps its Offline mark until the card's next redraw, any change to the card or a reload.
- **The GM gets no confirmation of a Remind**, and the card doesn't show when a Participant was last reminded.
- **The story asks for "the same notification".** The reminder differs only in its wording, as above. If identical text is wanted, `announce` in `notifications.ts` takes the Prompt's key instead.

**Code review, 2026-12-05.** The user chose to keep the reminder's own text, "Roll Request reminder for …", rather than the new Prompt's. Nothing changed.
