# 04: Several Requested Rolls: any and all

**What to build:** The composer takes several Requested Rolls and one Completion Rule.

- *Any*: each Participant rolls one of them. Its other buttons are then disabled, and it is Done.
- *All*: each Participant rolls every one, in any order, and is Done after the last. Its row shows its progress, such as "1 of 2".

The Summary lists each Participant's Outcomes.

**Blocked by:** 01

**Status:** resolved

- [x] Under *any*, rolling one Requested Roll disables the others for that Participant and marks it Done.
- [x] Under *all*, a Participant is Pending after one Requested Roll and Done after both, in either order.
- [x] The Summary shows every Outcome per Participant.
- [x] Vitest covers both Completion Rules.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), under both Test Rules. The GM was in one client and Player1 in an isolated one. The two test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER) and `[ask-for-rolls-test] NPC` (Player1: NONE), confirmed with `foundry-mcp` `list-actor-ownership`. Every test document was deleted afterwards, including the `wfrp4e.editionSettings` setting that switching to 5e created. The world then matched its baseline, with Test Rules back on 4e.

| Test Rules | Completion Rule | Card | Roll messages | What the card showed |
| --- | --- | --- | --- | --- |
| 4e | *any* | `smyQX9e9lKweaUKj` | `VpzYnoNszugS1NeH` (Player1), `OZyUOwwEYL7OgNKf` (GM) | Each Participant was Done after one roll, with both of its buttons disabled. Complete, "0 of 2 succeeded". |
| 4e | *all* | `HwiXvvQlS2tzALS7` | `z5ursjH6VgvawbYU`, `4CPvchpZDddZGOAo` (Player1: Agility, then Strength), `VJzLZDNe1KoAo0yb`, `i9v1HQcjMqmWZhP6` (GM: Strength, then Agility) | After one roll: "Pending, 1 of 2", with only that roll's button disabled. Done after the second, in either order. Complete, "3 of 4 succeeded", with both Outcomes on each row. |
| 5e | *all* | `fmWS5kpgEvP2tElc` | `Lus9dKD0FuLWa5OP`, `dwPGBADiOW2pjlcs` (Player1: Agility, then Strength), `nnJu40q0Db3SPM6V`, `c3gjq7rfTuOlYNp1` (GM: Strength, then Agility) | As under 4e. Complete, "1 of 4 succeeded". |
| 5e | *any* | `PNr7ZUUaeucakehk` | `vZxkRCOgehB8zb4e` (Player1), `te0aK1ODGlvgJ2nN` (GM) | As under 4e. Complete, "2 of 2 succeeded". |
| 5e | one Requested Roll | `m2aD1xq1brcyVnM1` | `AmmsSJBs3KnwMlmp` (GM) | Unchanged from 01: the title is the Test, with no per-roll label and no progress. |

The roll messages were type `test` under 4e and `test5e` under 5e. Each carried the mark `{card, roll, participant}`, and its `roll` was the id of the Requested Roll whose button was pressed. The dialogs, `CharacteristicDialog` and `CharacteristicDialog5e`, opened with that Requested Roll's own difficulty, such as Easy for Agility and Challenging for Strength on the same card.

**The composer.** "Add Requested Roll" adds a fieldset per Requested Roll. With two or more, each gets a Remove button, and an "Each Participant rolls" group offers "One of them" (the default) or "All of them". Checked live in both themes and from the keyboard:
- Adding or removing a Requested Roll keeps every value already chosen.
- Focus moves to the new roll's characteristic, or after a removal to the next Remove button.
- Enter on a Remove button doesn't send.

With one Requested Roll, the composer is as in 01.

**The card.** With several Requested Rolls, the title states the Completion Rule ("Roll one of these", "Roll all of these"). Each row then lists every Requested Roll with its label, Outcome and own Roll button. Each button's `aria-label` names the Test and the Participant, such as "Roll Strength Test, Hard (-2 SL) for [ask-for-rolls-test] NPC". A Participant's row shows its progress only under *all*, while it's Pending.

**Live-test notes.** Creating a `character` with `Actor.create` waits until `wfrp4e`'s "Add Basic Skills?" dialog is answered. A player's client starts with the sidebar collapsed, so the card's buttons are off-screen until `ui.sidebar.expand()`.

**Open:**
- **Two Responses under *any*.** `apply` records any Response whose Participant and Requested Roll are on the card. Once a Participant is Done under *any*, its other buttons are disabled. But two owners rolling different Requested Rolls at the same moment would both be recorded: the row stays Done, shows both Outcomes, and the tally counts both. Ticket 14 covers two owners rolling "the same Requested Roll". Its first-Response-wins should also count a Participant that is Done under *any* as answered.
- **The tally counts Responses.** Under *all*, two Participants making two Tests each give a tally out of 4, such as "3 of 4 succeeded". The spec's example doesn't say whether the tally counts Participants or Responses. Counting Responses keeps every Outcome in it. Counting Participants would need a rule for a Participant whose Outcomes are mixed.
- **Roll buttons sit low in the dark theme.** `wfrp4e` gives every chat-message button `margin-top: 0.5rem` in the dark theme, through selectors with two ids (`wfrp4e.css:4341-4366`). So each Roll button sits a little below the middle of its Requested Roll. Undoing it would take `!important`. Left as is, since every button shifts the same way.
