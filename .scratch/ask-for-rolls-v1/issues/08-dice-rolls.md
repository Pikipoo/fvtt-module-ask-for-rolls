# 08: Dice Rolls

**What to build:** A Requested Roll can be a Dice Roll: a formula and a label. The Responder rolls it from the Prompt, and its Outcome is the total, with no success or failure. The Summary shows totals for Dice Rolls. Dice Rolls can be mixed with Tests under either Completion Rule.

**Blocked by:** 01

**Status:** resolved

- [x] A Dice Roll of `1d10` records its total, with no success or failure shown.
- [x] The composer refuses a formula Foundry cannot parse, and says why.
- [x] A Dice Roll and a Test in the same Roll Request track correctly under *any* and *all*.
- [x] Vitest covers the Dice Roll Outcome and its place in the tally.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 13, 12 and 05.
- The GM was in one client, and Player1 and Player2 each in an isolated one.
- The test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER, Agility 35, so Agility Bonus 3) and `[ask-for-rolls-test] Owned by Player2` (Player2: OWNER, Agility 20).
- Every check ran through the composer and the card, under 4e and then under 5e Test Rules.
- Afterwards every test document was deleted. 4e was restored by deleting the `editionSettings` Setting document that the 5e switch created, and the world matched its baseline.

**How a Dice Roll is rolled and recorded.** It has no system dialog. **Roll** calls `new Roll(formula, actor.getRollData()).toMessage(...)` as the Participant, in the message mode the Outcome Visibility sets: public, `gm` or `blind` (Foundry 14 `Roll#toMessage` takes `messageMode`; `rollMode` is deprecated, `dice/roll.mjs:927-933`). A plain roll message has no Test context, so the mark is in the message's own flags, `flags["ask-for-rolls"].mark`. The Outcome is read only from a message that carries the mark there, since a `wfrp4e` Test message also has `rolls`.

| Live check | 4e | 5e |
| --- | --- | --- |
| `1d10` "Initiative", Player1 then the GM | card `4dCTSHkvinOBtS5a`: `FWFNjIOPIVL9h9wn` (5), `I25mYuCzGHYW5EXg` (8) | card `0l5Ojx7rySch7v4O`: `djxVxYj1WjhUd9wv` (7), `EMrX6oW2Ucx6osvC` (5) |
| *any*: a Test or `1d10 + @characteristics.ag.bonus` | card `fJrW7vhNUrOAsIR6`: Player1's dice `1d10 + 3` = 10, Player2's WS Test failed | card `e2W9COkIyCoYlV7f`: Player2's dice `1d10 + 2` = 12, Player1's Ag Test +2 SL |
| *all*: `1d10` and a Strength Test, both orders | card `oIzbA6bD5TrKqHYv` | card `GAqZYo7NqUnnGFDE` |

- **The Outcome:** each roll message was a `base` message from the roller, speaking as the Participant, flavor "Initiative", with the mark in its flags. The row showed Done and "Total 5" with a d6 icon in the text colour, classed `outcome-total`: neither success nor failure. The summary read "Initiative (1d10): 5", then "Initiative (1d10): 8, 5" and Complete, highest first, in all three clients.
- **The tally** counts the Tests alone, on its own line: *any* 4e ended "0 of 1 succeeded" over "Initiative (1d10 + @characteristics.ag.bonus): 10"; *all* 5e ended "0 of 2 succeeded" over "1d10: 5, 1". A Dice Roll with no label is named by its formula.
- **Completion:** under *any* one Dice Roll made the Participant Done. Under *all* the first roll, Dice Roll or Test, gave "Pending, 1 of 2", and the second gave Done, then Complete.
- **`@` data:** the formula read the roller's actor, `1d10 + 3` for Player1's and `1d10 + 2` for Player2's. The card keeps the formula as the GM wrote it.
- **The composer refuses** `1d`, an empty formula and `2d6 +`. The field gets `aria-invalid` and is described by the error "Foundry can't read this formula. Use dice and numbers, such as 1d10 or 2d6 + 3.", which spans the Requested Roll under the first row; its icon alone is red. **Send** then shows "Requested Roll 1: Foundry can't read its formula. Correct it, then send." and the composer stays open, with no message posted. A Dice Roll starts on `1d10`, so choosing it never shows the error, and it has no difficulty or settings under either Test Rules.
- **Outcome Visibility** (4e): under Private (card `q0IgNQH1jRUbPW8g`) each Dice Roll's message was whispered to the GM. Each player saw its own total and a summary line of its own, and in the chat log Foundry's "privately rolled some dice ???" for the other's. Under GM-only (card `vTOoXAGAVDgUSzns`) the message was blind: `wfrp4e` hid it in the roller's own log, and the roller's row showed "Rolled" with no summary line. The GM saw every total.
- **With 13, 12 and 05:** Duplicate filled a new composer with the Dice Roll's kind, formula and label. Reset on a Dice Roll made its row Pending again and dropped its total from the summary. The can-roll checks never mark a Dice Roll (Vitest), even one that kept a skill from the composer's form.
- **Layout:** I checked the composer's error and the card in the dark and light themes, then restored the GM's `core.uiConfig` to dark.

**Fixed during the live test:** tabbing out of a formula whose error came or went redrew the Requested Rolls while the field lost focus, and the focus fell to the page; a click on the next control would have been lost too. The error is now shown and hidden in place, so the focus moves on as usual. Checked with Tab and Shift+Tab.

**Open:**
- **A refused Send logs an error in the console**, as Foundry logs any error a form handler throws (`applications/api/application.mjs:2170-2174`). Throwing is what keeps the composer open with its notification.
- **The request's options** (**Players may change settings**, **Skip dialog**, **Allow untrained**) do nothing for a Dice Roll. They stay, since a Roll Request can mix Dice Rolls and Tests.
- **Rolling again:** Foundry has no reroll for a plain roll message, so a Reset is the only way. Ticket 14's "first Response wins" applies to Dice Rolls as to Tests: a forged or repeated message with the mark would add a second Response.
- **Sealed (ticket 10)** isn't merged here. A Private Dice Roll is whispered like a Private Test, so the same "Foundry sends every message to every client" caveat holds.
- **Totals are shown as Foundry's roll card shows them**, rounded to two decimals, without locale number formatting.
- **Not from this module:** creating the test actors threw `Cannot read properties of undefined (reading 'toLowerCase')` in another package's `createActor` hook, as in ticket 12.
