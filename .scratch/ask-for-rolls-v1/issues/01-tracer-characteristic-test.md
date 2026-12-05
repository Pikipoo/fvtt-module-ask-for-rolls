# 01: Tracer: a characteristic Test, end to end

**What to build:** A GM opens the composer from a token-controls button or a key (unbound by default, set in Configure Controls). The composer starts with the selected tokens, or else every player's assigned character, and the GM can add or remove any actor. The GM picks one characteristic Test, its difficulty and an optional note, then Sends.

One chat card appears, with a row per Participant. A Responder (an owner of the actor, or a GM) clicks the Prompt button, rolls in the system's own dialog pre-filled with the difficulty, and gets the system's normal roll card.

The active GM records the Response on the card:
- the row shows Done with its Outcome;
- the button is disabled;
- the tally counts it;
- the Roll Request shows Complete once every Participant is Done.

The card links to the roll messages and never stores Outcomes (ADR-0001). Outcome Visibility is Public only. Works under both 4e and 5e Test Rules.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Live, the GM sends a characteristic Test to two Participants, and Player1 rolls theirs from the card.
- [x] The roll card is the system's normal card, and its message carries the Roll Request's mark. This is the first live check of that source-only claim in the spec.
- [x] The row shows Done with the Outcome, its button is disabled, and the tally counts it.
- [x] The GM rolls the other Participant from the card, and the Roll Request shows Complete.
- [x] Closing the dialog without rolling records nothing.
- [x] The same steps pass under 5e Test Rules.
- [x] The composer and the card work from the keyboard alone. Every control is labelled, and status shows as icon and text.
- [x] Vitest covers Participant and Roll Request status and the tally.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2). The GM was in one client and Player1 in an isolated one. The two test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER) and `[ask-for-rolls-test] NPC` (Player1: NONE), confirmed with `foundry-mcp` `list-actor-ownership`. Every test document was deleted afterwards, and the world matched its baseline.

**Where the mark sits.** The mark is `{card, roll, participant}`. It adds the Participant's uuid, so the recorder never has to guess the Participant from the speaker.

| Test Rules | Message type | Mark path | Live messages | Source (`wfrp4e` 10.2.1, `wfrp4e.js`) |
| --- | --- | --- | --- | --- |
| 4e | `test` | `system.testData.preData.options.flags["ask-for-rolls"]` | `GZWjru3hAppwP6hj` (Player1), `8CeaWTXFJ6CEJ4mN` (GM) | `:7883` (`preData.options = data.context`), `:8784-8789` |
| 5e | `test5e` | `system.context.flags["ask-for-rolls"]` | `BkLbYAm3mepIZrW7` (Player1), `4GoldJaWPwMcc9Pc` (GM) | `:11674` (`context.flags = data.context?.flags`), `:12340-12343` |

The mark survives on the roll message under both Test Rules, as the spec's source-only claim said. The system dialogs were `CharacteristicDialog` (4e) and `CharacteristicDialog5e` (5e). Both carried the mark in `context.flags` and were pre-filled with the requested difficulty.

**The "+ Actor…" choice.** It opens a `DialogV2.input` with a native `<select>` listing the world actors not yet on the list. The list is sorted, and focus starts in the select (Foundry 14.371 `client/applications/api/dialog.mjs:390`, `client/applications/forms/fields.mjs:227`). Foundry's `<autocomplete-tags>` was rejected because its remove control is an `<a>` that can't take focus (`client/applications/elements/string-tags.mjs:167-180`).

**Fixed during the live test:**
- The card's summary rendered `class="status status-"`, so the Open/Complete icon had no colour. `cardContext` now passes `status`.
- A disabled Prompt looked enabled in the light theme. `wfrp4e` dims a disabled `.chat-button` only outside the light theme (`wfrp4e.css:4367-4386`), so the module's CSS now sets the same `opacity: 0.5`. That gives 0.5 in both themes, checked live.

**Open:**
- **First Response wins / conflicts** are left to ticket 14. `apply` accepts any Response whose Participant and Requested Roll are on the card. A second roll carrying the same mark would add a second Response, and the tally would count it.
- **Derived state.** The tally is counted over Responses ("1 of 2 succeeded"), and Open/Complete is derived rather than stored. Cancel (ticket 11) will add stored state when it needs it.
- **Status-icon contrast.** The brief names `--color-level-success`, `--color-level-warning` and `--color-level-error`. On the light chat card, the success green (`#26b231`) measures 2.8:1 and the warning amber (`#ee9b3a`) about 2.1:1, both under the 3:1 that WCAG 1.4.11 asks of graphics. Each icon sits next to its text label, so the status never depends on colour. Foundry's `-border` variants would give about 4.2:1 and 3.4:1, if the brief allows them.
- **Not verified live: starting from every player's assigned character.** No player in the test world has an assigned character, and assigning one is a user change in the "Ask first" column. Starting from the selected tokens *was* verified, on a temporary `[ask-for-rolls-test]` scene viewed only by the GM. "+ Selected tokens" did not duplicate actors already on the list.
- **Recording needs a connected GM**, by ADR-0001. Catch-up for rolls made while no GM is connected belongs to ticket 14.

**Code review, 2026-12-05.** `Composer._prepareContext` stays over the 20-line limit, at 28 lines: six lines that prepare the request, then the context the templates read, one field per line. Splitting that object would spread the composer's context over several methods without making any of them simpler.
