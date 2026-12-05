# 02: Skill Tests

**What to build:** The composer offers skill Tests. The list holds only skills found on the Participants or in the compendiums, specialisations included, so the GM cannot ask for a skill name the system can't resolve. A Participant without a basic skill rolls the skill's characteristic, as the system does.

**Blocked by:** 01

**Status:** resolved

- [x] The list shows the Participants' skills, specialisations such as Lore (Reikland) included, and the compendium skills. Free text is not accepted.
- [x] A Participant without a basic skill rolls its characteristic, and the Response is recorded.
- [x] Passes under both Test Rules.
- [x] Vitest covers building the skill list.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), under both Test Rules. The GM used the default client and Player1 an isolated one. The test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER) and `[ask-for-rolls-test] NPC`, which no player owned. The character got its 25 basic skills from the system on creation, plus Lore (Reikland) for the test. The NPC had no skills. Every test document was deleted afterwards, including the `wfrp4e.editionSettings` setting that switching to 5e created. The world then matched its baseline, with Test Rules back on 4e.

**The skill list.** The pure rule `skillList` (`rules.ts`) builds it from three sources:
- the Participants' skill items;
- the world's skill items and the compendiums' skill index entries, from `warhammer.utility.findAllItems("skill", "", true)` (`warhammer-lib` 3.5.2 `warhammer-lib.js:498-524`). Live, this returned 156 entries in 27 ms;
- the skills already chosen.

It drops blank specialisations such as "Lore ()", which are templates that an actor specialises when it learns one. The test world's skill packs (`wfrp4e-core.items`, `wfrp4e-dwarfs.items`, `wfrp4e-wom.items`) hold 15, one spelt "Channelling ( )".

Live under 4e:
- With no Participant, the list held 141 skills, unique and sorted, with no blank template and no text input. Adding the character took it to 147, Lore (Reikland) included.
- The composer opened with focus on the first Requested Roll's Kind. ArrowDown chose Skill Test, and focus stayed on Kind when the Requested Roll was redrawn. Tab reached Skill, and typing "Perc" chose Perception.
- With Lore (Reikland) chosen, removing the character, its only source, kept Lore (Reikland), the Completion Rule and the note.
- With "Animal Training (Demigryph)" chosen, the three selects stayed 181 px wide in the 780 px composer, with no overflow.

Under 5e, the composer again opened on Kind, and the list held the same 147 skills.

**Rolls.** Each card asked both actors for Perception (basic) and Lore (Reikland) (advanced), both Challenging, under *all*. Every roll message carried the mark at the path that ticket 01 lists, and the card recorded each one.

| Test Rules | Card | Roller and actor | Dialog | Roll messages (Perception, Lore) | Targets |
| --- | --- | --- | --- | --- | --- |
| 4e | `vFrIhBBHnpty92xm` | Player1, the character | `SkillDialog`, the actor's skills | `pb7D2P6hvn3AA63p`, `4skGwdgKzaU53wwl` | 25, 30 |
| 4e | same | GM, the NPC | `SkillDialog`, skill `unknown`; Perception on I | `LXHNojc1M1HBPvjf`, `44xU75FSjzoc84wQ`, both `preData.item: "unknown"` | 20, 20 |
| 5e | `SQx4si7kWLef71IL` | Player1, the character | `SkillDialog5e`, the actor's skills, on I and Int | `CtIs8425uTNXfvzO`, `R4CZlKSx4IugViyV` | 25, 30 |
| 5e | same | GM, the NPC | `SkillDialog5e`, skill `unknown`, on I and Int | `rENcRFgqIpa0CAhO`, `5LsfEsdndLhEXTzM` | 20 (Initiative), 20 (Intelligence) |

Both cards showed Complete, "0 of 4 succeeded" and "1 of 4 succeeded", and the GM got the completion toast. The card's text names the skill: "Perception Test, Challenging (+0) and Lore (Reikland) Test, Challenging (+0)". Under 5e, `SkillTest5e` drops the stub skill of an actor without it: its `else` branch compares instead of assigning (`this.context.skill == data.skill`, `wfrp4e.js:16982-16989`). `system.context.skill` is therefore empty on the NPC's 5e messages, but the mark is there, so they were recorded.

**Security.** A skill's name comes from an actor that a player may own, and the card's fallback content is HTML, so `postCard` now escapes it. Live under 5e, the character got a skill named `Lore (<img src=x onerror="window.__afrXss=1">)`. The composer listed it as text. Its card `BfKWeye34cj0jMnQ` stored the name escaped, and the GM and Player1 saw it as text. The `onerror` never ran on either client, Player1's toast included: Foundry escapes the `format` values of a notification by default (`client/applications/ui/notifications.mjs:108-116`).

**Decisions:**
- **A native `<select>` for the skill.** This settles the spec's open decision on the searchable control. A select accepts no free text, and the browser's type-ahead finds a skill by its first letters. Foundry 14's searchable control, `<autocomplete-tags>`, chooses several values (`client/applications/elements/autocomplete-tags.mjs:10-25`).
- **Chosen skills stay on offer**, so removing a Participant never changes a Requested Roll.
- **The list follows the Participants.** Adding or removing one redraws the Requested Rolls and keeps what the GM entered. So does changing a Requested Roll's Kind.

**Open:**
- **Advanced skills.** A Participant without an advanced skill also rolls its characteristic, as the NPC's Lore (Reikland) did. The system does this for any skill an actor lacks (`setupSkill`, `wfrp4e.js:21887-21906`). Marking and blocking it behind "Allow untrained" is ticket 05.
- **A skill the system can't find.** A homebrew skill whose name matches no compendium skill, even without its specialisation, reaches the list only from the Participants that have it. Any other Participant gets a dialog with no characteristic. Under 4e the roll then throws (`findSkill`, `wfrp4e.js:1722-1739`, called without a catch at `:18420-18431`). This is from the source, not tested live. Ticket 05's can-roll check is the place to catch it.
- **Skills named by their group alone.** The system gives a new character "Art", "Entertain", "Melee", "Ride" and "Stealth", and these join the list next to "Melee (Basic)" and the like. Asking for "Melee" makes an actor with only "Melee (Basic)" roll plain WS, since `setupSkill` matches the exact name. This is from the source, not tested live.
- **Leftover fields.** A Skill Test keeps the characteristic the form last held, such as "ws", and a Characteristic Test may keep a skill. `launch`, the card and the toasts read only the field that `kind` names, so neither shows.
- **5e Outcomes at -6 SL or below have no description.** The system's `computeDescription` stops at `SL >= -5` (`wfrp4e.js:11901-11942`), and its own roll card shows no description either. The card's Outcome then reads ", -6 SL" (`R4CZlKSx4IugViyV`) or ", -7 SL" (`rENcRFgqIpa0CAhO`). This is the Outcome text from ticket 01, and characteristic Tests get it too. No ticket covers it.

**Code review, 2026-12-05.** The 5e Outcome at -6 SL or below, noted above, now reads as the system's own Success or Failure, such as "Failure, -6 SL" (`roll-message.ts`).
