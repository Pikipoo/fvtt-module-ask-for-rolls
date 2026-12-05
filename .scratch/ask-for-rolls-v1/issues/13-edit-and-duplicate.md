# 13: Edit an Open request, and Duplicate

**What to build:** While a Roll Request is Open, a GM can at any time:
- add or remove Participants;
- change the note;
- change the Outcome Visibility, which applies only to Responses not yet made.

Requested Rolls and their settings can change only until the first Response. After that, Duplicate opens the composer pre-filled with the same request, ready to send as a new one.

**Blocked by:** 09, 11

**Status:** resolved

- [x] An added Participant gets a row and a Prompt; a removed one disappears from the card and the tally.
- [x] Changing the Outcome Visibility leaves recorded Responses as they were.
- [x] Editing Requested Rolls is refused once a Response exists, and the reason is shown.
- [x] Duplicate opens the composer with the same Participants, Requested Rolls and options.
- [x] Vitest covers the edit rules.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 15, 02 and 03. The GM, Player1 and Player2 each had their own client. The test actors were `[ask-for-rolls-test] Ingrid` (owned by Player1) and `[ask-for-rolls-test] Bruno` (owned by Player2). Every check ran under 4e, then again under 5e Test Rules, through the module's UI. Afterwards every test document was deleted, 4e was restored by deleting the `editionSettings` Setting document that the 5e switch created, and the world matched its baseline.

**The open decision: editing reuses the composer.** `Composer.openWith(request, card?)` fills the composer from a card.
- Edit opens one window per card (`ask-for-rolls-composer-<card id>`), titled "Edit Roll Request", with **Save changes**. A second click on Edit brings that window to the front.
- Duplicate opens a new window each time, titled as for a new Roll Request, with **Send**.
- Element ids start with the window's id, so several composers can be open at once. Checked live with an Edit and two Duplicates open together: the page had no duplicate id, and every `label[for]` and `aria-labelledby` pointed into its own window.

**How an edit is stored.** The composer sends a `rollRequestEdited` event through the `updateCard` queue. It carries the Participants added and removed, worked out against the ones the window opened with, plus the rest of the form.
- The rules apply the note, the Outcome Visibility and the Participant changes while the Roll Request is Open. They apply the Requested Rolls, the Completion Rule and 03's two options only while there is no Response (`editable`). Once Complete or Cancelled, they apply nothing.
- Each Response now stores the Outcome Visibility it was made under, so a later change applies only to Responses not yet made.
- The same card update writes the new `whisper`. Under Private and GM-only, an added Participant's owner gains the card and a removed one's owner loses it. That replaces 09's "whisper fixed at send time" for edits.

**Live, under both Test Rules:**
- **Adding a Participant** gives it a Pending row with a Prompt. Its owner's client shows the Private card and toasts "New Roll Request for … Bruno"; nobody else gets a toast. Every client received 15's `previous` with the update.
- **Removing a Participant who had rolled** takes its row, its Response and its share of the tally off the card ("1 of 1 succeeded" was gone). On a Private card its owner no longer saw the card. With no Response left, the Requested Rolls could be edited again.
- **Public → Private after a Response:** Player2 still saw Ingrid's earlier Outcome. Bruno's dialog then opened on `gmroll`, his Response was stored as private, and Player1 saw him Done without an Outcome.
- **Private → Public after a Response:** the card went public (`whisper` empty), Player2 still could not see Ingrid's Outcome, Bruno rolled `publicroll`, and Player1 saw his Outcome.
- **Edit after a Response:** the Requested Rolls, Add Requested Roll, the Completion Rule and both options are disabled, and a hint says why and points to Cancel and Duplicate. A second hint says the Responses already in keep their visibility. Focus starts on the Outcome Visibility.
- **Edit before a Response** changes the Requested Rolls with 02's and 03's fields.
  - Under 4e, a Characteristic Test became a Hard Athletics skill Test at +10, plus a second, Easy Fellowship roll. The Completion Rule became *all* and "Players may change settings" was ticked. Player1's dialog opened on Hard and +10, unlocked, with only the roll mode locked.
  - Under 5e, the edit set Athletics, SL 2, Advantage 1 and "Skip dialog". The Prompt then rolled with no dialog, whispered to the GM.
- **A Response arriving while the GM edits:** Save warned "A Response came in while you were editing…", kept the Requested Rolls, and saved the note. If the card turned Complete meanwhile, Save warned "This Roll Request is no longer Open…" and wrote nothing.
- **Duplicate** pre-filled the Participants, each Requested Roll (kind, skill, difficulty, settings), the Completion Rule, the options, the visibility and the note. Send posted a new card whose state equals the source's, with no Responses. It worked from Open, Complete and Cancelled cards.
- **The card's controls:** Edit is hidden on Complete and Cancelled cards and Duplicate stays; players see no action row. In the sidebar the row wraps: Edit and Duplicate, then "Cancel Roll Request" on its own line. It reads well in both themes. From the keyboard (on the Notes layer, since Tab cycles tokens on the Token layer), Tab and Shift+Tab move between Edit, Duplicate and Cancel with a visible outline. Enter on Edit opens the composer with focus on its first field.

**Merged with 15, 02 and 03.**
- 03's options lock with the Requested Rolls, since the spec allows "the Requested Rolls and their settings" to change only until the first Response. Their checkboxes are disabled in a locked composer. Because `FormDataExtended` skips disabled fields (Foundry 14.371 `client/applications/ux/form-data-extended.mjs:118`), `#readForm` keeps an option's value when the form leaves it out.
- 02's and 03's field ids take the window prefix. The kind select takes the autofocus unless the rolls are locked.
- Vitest covers 15's `notices` prompting the owner of an added Participant.

**Open:**
- **An actor deleted since the send** can't be shown in the composer. An edit leaves its Participant on the card, and Duplicate leaves it out. Deleted actors belong to ticket 14.
- **A Test dialog already open during an edit** keeps the settings, lock and roll mode it opened with, but its Response takes the visibility current when it is recorded. After a Public → Private edit, a dialog opened before can post a public roll message while the card hides its Outcome. Ticket 14's conflict handling is the nearest home for this.
- **Two GMs editing the same card:** each Save writes the whole note and visibility, so the last one wins. Participant changes merge, since they are sent as a diff. This is untested live: it needs the Assistant GM user (ticket 14).
- **GM-only edits** are covered by Vitest only. The live checks used Public and Private, and ticket 09 already checked GM-only's blind rolls live.
- **Duplicate copies the Requested Rolls' ids.** A mark also names its card, so two cards never clash, but Drafts (ticket 18) should not rely on roll ids being unique across cards.
- **For the merge with ticket 12:** a `Response` now requires `visibility`. 12's `responseRerolled` replaces a Response with `{...response, rerolled: true}`, so the replacement must keep the original's `visibility`, or `tsc` fails.

**Code review, 2026-12-05.** Kept as built: a Reset that leaves no Response lets Edit change the Requested Rolls, the Completion Rule and the options again (ticket 12), and a Reset reopens a Complete card.
