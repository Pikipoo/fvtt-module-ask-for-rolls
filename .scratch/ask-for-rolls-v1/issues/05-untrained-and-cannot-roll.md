# 05: Untrained, and Participants who can't roll

**What to build:** For each Participant, the composer marks every Requested Roll it cannot make, with the reason. In this ticket the reason is an advanced skill it lacks while "Allow untrained" is off, which is the default. Tickets 06 and 07 add their own reasons.

The Prompt marks untrained options for that actor ("Lore (Magic): untrained, rolls Int"). When untrained rolls are not allowed, those options are disabled with the reason shown.

A Participant that has nothing it can roll is warned about in the composer. Under *any* that means none of the Requested Rolls; under *all* it means any one of them. If the GM sends anyway, that Participant starts Excused with the reason shown, and counts as finished when deciding whether the Roll Request is Complete.

**Blocked by:** 02

**Status:** resolved

- [x] The composer marks each untrained advanced skill per Participant, with the reason.
- [x] The Prompt shows the same mark, and the option is disabled while "Allow untrained" is off.
- [x] With "Allow untrained" on, the Participant rolls the characteristic, and the Response is recorded.
- [x] A Participant with nothing to roll is warned about. Once sent, it shows Excused (icon and text) with the reason, and the Roll Request can still become Complete.
- [x] Vitest covers the can-roll checks under both Completion Rules.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 03, 13 and 12. The GM used the default client and Player1 an isolated one. Every check ran under 4e, then again under 5e Test Rules, through the module's UI. The test actors were:
- `[ask-for-rolls-test] Holder`, a character owned by Player1, with Int 41. It had the 25 basic skills the system gives on creation, plus Lore (Magic) (advanced, Int) and a homebrew basic skill "Haggling (Homebrew)" (Fel).
- `[ask-for-rolls-test] Novice`, a character owned by Player1, with Int 37 and the 25 basic skills only.
- `[ask-for-rolls-test] NPC`, an NPC no player owned, with Int 29 and no skills.

Afterwards every test document was deleted (7 cards, 7 roll messages, 3 actors). 4e was restored by deleting the `editionSettings` Setting document that the 5e switch created. The world then matched its baseline, paused.

**How it works.** At send, the composer checks each Participant against each Requested Roll with `checkRolls` and stores the result on the Participant (`checks`). An advanced skill the actor lacks is stored as `{untrained: <characteristic>}`. A skill the actor lacks that the system can't find is `{cannot: "unknownSkill"}`. The skill comes from the system's `findSkill`, as its skill dialogs do. "Allow untrained" is stored on the request and applied when the card is drawn. Excused is derived, not stored: a Participant is Excused when it can make none of the Requested Rolls under *any*, or misses one under *all*. So the card, Complete, the tally, notifications, recording and the GM's Excuse all follow from that one rule. Tickets 06 and 07 add their reasons as a `case` in `checkRoll`, a member of `CannotRoll`, and an `ask-for-rolls.cannot.<reason>` key. The composer and the card show any reason unchanged.

**Live, under both Test Rules:**

| Test Rules | Card | What it held | What happened | Roll messages |
| --- | --- | --- | --- | --- |
| 4e | `iToRf55W9htTLtmd` | Lore (Magic), *any*, Allow untrained off | Novice and NPC showed Excused (user-slash icon and text) with "Can't roll, untrained in this advanced skill" (ban icon) under the roll, and a disabled Roll button. Player1 saw the same on Novice. Holder rolled, and the card turned Complete, "1 of 1 succeeded". | `UXehrviGvrh5WkmZ`: target 41, Holder's own skill |
| 4e | `ZWfQevHmk2krwOj4`, a Duplicate of the first card with Allow untrained ticked | Lore (Magic), *any*, Allow untrained on | Novice and NPC were Pending with "Untrained, rolls Int" (triangle-exclamation) and an enabled Roll. Novice's `SkillDialog` opened on Int, locked, and its Response was recorded. | `l1E5Nv29Sryqjw68`: item "unknown", target 37 (Novice's Int). `vlojTErylhMaY2u1`: the GM rolled the NPC, target 29. |
| 4e | `WiqK0avKrM7VnUgH`, then edited | Perception, then Lore (Magic), then Allow untrained on, then Lore (Magic) plus Perception with Allow untrained off | See "Edits" below. With Lore (Magic) plus Perception under *any*, Novice's Lore (Magic) Roll was disabled with the reason, and its Perception Roll stayed enabled. | `R73W3DlXG2emVvsi`: Novice's Perception |
| 5e | `KvwxJLezrzdLB30F` | Lore (Magic), *any*, Allow untrained off | The same as the first 4e card. Player1's toast named only Holder. Holder rolled in `SkillDialog5e`, and the card turned Complete. | `qdkCg6GXU1XyPeuT`: target 41 |
| 5e | `o0fpv3vWKpL5wcVh`, a Duplicate with Allow untrained ticked | Lore (Magic), *any*, Allow untrained on | Novice's `SkillDialog5e` opened on Int, locked, and its Response was recorded. | `J5io4aj6IxzU9fzZ`: `context.characteristic` "int", target 37 |
| 5e | `bbda4Dd56aLf1mJY` | Haggling (Homebrew), Allow untrained on | Novice and NPC were Excused with "Can't roll, skill unknown to the system", even under Allow untrained. Holder rolled the skill on Fel, and the card turned Complete. | `mEYFk0BmNGyPmgTU`: target 30 |
| 5e | `eBNmEuTGMcbwaVu6`, then edited | Perception, then Lore (Magic) | The edit turned Novice and NPC Excused, with the reason. | none |

**The composer, under both Test Rules.** Each Participant's marks sit under its owner line.
- Holder showed no mark.
- Novice and NPC showed "Lore (Magic): Can't roll, untrained in this advanced skill" (ban icon) and "Starts Excused" (user-slash).
- With Allow untrained ticked, they showed "Lore (Magic): Untrained, rolls Int" (triangle-exclamation), and "Starts Excused" went away.

The marks redrew on every change:
- **Kind or skill.** A new Skill Test shows the list's first skill, "Animal Care", which is advanced, so all three were marked until the GM picked another. Perception and "Melee" showed no mark. "Haggling (Homebrew)" showed "Can't roll, skill unknown to the system" on Novice and NPC.
- **Allow untrained.** Ticking and unticking it swapped the two marks.
- **Requested Rolls and the Completion Rule.** Adding a Characteristic Test under *any* removed "Starts Excused" but kept the Lore (Magic) mark. Switching to *all* brought "Starts Excused" back, and so did removing the second roll.

The icons take Level Error Red and Level Warning Amber, and the text keeps the theme colour. The marks were checked in both the dark and light application themes.

**Merged with 03, 13 and 12.**
- "Allow untrained" is the third of 03's request options. Edit and Duplicate copy it: a Duplicate of each card opened with it as the card had it.
- Like the other options, it locks with the Requested Rolls once a Response exists. In the locked composer it was disabled, and a note-only save kept it, along with the stored checks.
- New, from the merge: an edit that may still change the Requested Rolls checks the Participants already on the card again. `RollRequestEdit.checks` carries every Participant's checks, by uuid. The rules apply them with the Requested Rolls, so only until the first Response. Once a Response exists, the composer checks the Participants it adds against the card's Requested Rolls, not its own.

**Edits, on `WiqK0avKrM7VnUgH` (4e), and on `eBNmEuTGMcbwaVu6` (5e) for the first step:**
- Perception changed to Lore (Magic): Novice and NPC turned Excused with the reason. Their stored checks became `{untrained: "int"}`, and the flag gained no stray key.
- Allow untrained ticked: Novice and NPC turned Pending with "Untrained, rolls Int". Player1 got "New Roll Request for [ask-for-rolls-test] Novice: Lore (Magic) Test, Challenging (+0)." (15's notices).

**Ticket 02's open items, assigned here:**
- **Advanced skills an actor lacks:** done, as above.
- **Homebrew skills:** a skill that some Participants have and the system can't find elsewhere can be offered. Those who lack it start Excused, "skill unknown to the system"; those who have it roll it.
- **Group-name skills such as "Melee": left as they are.** The system names a character's grouped basic skills by the group alone on creation ("Melee", "Art", "Ride"…), so "Melee" is a real skill for characters. An actor that holds only "Melee (Basic)" lacks that exact name and rolls plain WS, as 02 found. It shows no mark, because Melee is basic. Treating a group name as any of its specialisations is a rules choice (which specialisation counts, and with whose advances?), so it is left to the user. It could be a later ticket.

**Open:**
- **Checks are taken when the Requested Rolls are sent or edited**, not when the roll is made. An actor that learns the skill afterwards keeps its mark until the GM edits the Requested Rolls (before the first Response) or duplicates the card. A Participant whose actor was deleted keeps its old checks through an edit.
- **Excused by a check and Excused by the GM look the same on the card,** apart from the reason under the roll. The reason shows to everyone who sees the row. It names only the skill and its characteristic.
- **The composer's "Starts Excused"** also shows, when editing, for a Participant already on the card. There it means "will be Excused".
- **Not module issues, seen while testing:**
  - `wfrp4e-dwarfs`' `createActor` hook throws "Cannot read properties of undefined (reading 'toLowerCase')" for a character created without a species, as these test characters were.
  - Under 5e, the system's own `renderMessage` logs Foundry's `ChatMessage.applyRollMode` deprecation warning.
  - Under 5e, an untrained roll at -6 SL got no description, as 02 and 12 found, so its Outcome read ", -6 SL".
