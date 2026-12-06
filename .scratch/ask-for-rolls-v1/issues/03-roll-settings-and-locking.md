# 03: Roll settings and locking

**What to build:** Each Requested Roll carries every field of the system's dialog for the world's Test Rules:
- 4e: difficulty, modifier, SL bonus and success bonus;
- 5e: difficulty, SL, advantage and disadvantage.

These values pre-fill the dialog.

By default the Responder cannot change the difficulty or the GM's fields. The per-request option "Players may change settings" unlocks them. The roll mode is always locked, so Outcome Visibility holds.

The per-request option "Skip dialog" rolls straight away with the GM's settings. Talents, effects and the Responder's own modifiers still apply, as if the module were not there.

**Blocked by:** 01

**Status:** resolved

- [x] Under 4e, the GM's values appear in the dialog and in the roll card's breakdown.
- [x] Under 5e, the same holds, advantage and disadvantage included.
- [x] While locked, the Responder cannot change the difficulty or the GM's fields, whether by editing a field, pressing Enter or through the dialog's own recalculation.
- [x] With "Players may change settings" on, those fields can be changed; the roll mode still cannot.
- [x] "Skip dialog" rolls with the GM's settings and shows no dialog.
- [x] A roll started from a character sheet, outside any Roll Request, is unaffected.
- [x] Vitest covers turning the GM's settings into each Test Rules' fields.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), under both Test Rules. The GM used the default client and Player1 an isolated one. The test actor was `[ask-for-rolls-test] Responder` (Player1: OWNER), a character with the 25 basic skills the system gives on creation and 20 in every characteristic. Every Roll Request was Public unless noted. Every test document was deleted afterwards, including the `wfrp4e.editionSettings` setting that switching to 5e created. The world then matched its baseline, with Test Rules back on 4e.

**How it works.**
- The pure rules `dialogFields` and `lockedFields` (`rules.ts`) give the dialog's initial fields and the locked field names for the world's Test Rules. Vitest covers both.
- `launch` passes the fields with `rollMode(visibility)` from ticket 09, plus `skipDialog`, to the actor's setup call.
- `lockDialog` listens to the system's `wfrp4e:createRollDialog` hook. It reads the launcher's mark in the dialog's `context.flags`, so a dialog opened from a sheet carries no mark and is never touched. After every render it disables the locked fields: the characteristic (the alternative characteristic in skill dialogs), the difficulty, the GM's settings and the roll mode. Under 5e it also takes `data-action` off the advantage, Normal and disadvantage states and marks them `aria-disabled`.
- A disabled field takes no focus, so the dialog's Enter handler, which re-sends a `change` from the last focused field (`warhammer-lib.js:14873-14879`), can't write it.

**Live, 4e.**

| Card | Asked for | Dialog and lock | Roll message and breakdown |
| --- | --- | --- | --- |
| `gtInjoEw1FTPkVV6` | Agility, Hard, modifier +20, SL bonus 1, success bonus 2 | `CharacteristicDialog` pre-filled. Modifier, SL bonus, success bonus, difficulty and roll mode disabled. Clicking the modifier or calling `focus()` left focus on the body. | Enter rolled: `Dc0zIm616jNRfpbS`, target 20 (20 + 20 − 20), "Difficulty: Hard (-20)", "Modifier: +20", "SL: -7 (Base) + 1 (SL Bonus)", modifiers breakdown "+20 Modifier", "+1 SL Bonus", "+2 Success Bonus". |
| `RTR6gSwiOpVOBoPR` | Athletics, Easy, modifier −10, success bonus 1 | `SkillDialog` with the characteristic select (Agility) disabled too. The GM opened it from the card first and got the same lock. Closing it posted nothing. | `iXJS0cJuD4F2N55f`: target 50, +2 SL (1 + 1 success bonus), "Difficulty: Easy (+40)", "Modifier: -10". |
| `lIAT3l4ZHWvTJYHk`, unlocked, *all* | WS, Average, modifier +10; Athletics, Challenging, SL bonus 2 | Everything enabled but the roll mode. Player1 set the modifier to 0 and the difficulty to Easy, then switched Athletics to Strength. The roll mode stayed disabled after each redraw. | `geiEwPafqYKNysCX`: target 60, "User Entry (-10 Modifier)". `jUT83CFCyYVt1ka1`: "Characteristic: 20 (Strength)", "+2 SL Bonus". |
| `vAAV7i0bTnXXkBTy`, Skip dialog | Intelligence, Challenging, modifier +10, SL bonus 1 | The hook built a `CharacteristicDialog`, and a `MutationObserver` saw no dialog element added. | `MYZXjdgzU26s2Yvi`: target 30, +3 SL (2 + 1), "Modifier: +10". |

Recalculation under 4e: Player1 changed the actor's own Advantage to 1 in the locked dialog. The system updates the actor and redraws (`wfrp4e.js:20356-20360`), then adds 10 per Advantage to the modifier (`_computeAdvantage`, `:20304-20317`). The modifier showed 30, still disabled, and went back to 20 with Advantage 0. `render(true)`, the call each field change ends with (`warhammer-lib.js:15222-15238`), kept every lock.

**Live, 5e.**

| Card | Asked for | Dialog and lock | Roll message and breakdown |
| --- | --- | --- | --- |
| `MghUwIVv4CuPEpx4` | Agility, Easy, SL 1, advantage 3, disadvantage 1 | `CharacteristicDialog5e`: SL 2 (1 + 1 surplus Advantage), Advantage 3 active, disadvantage 1. SL, difficulty, characteristic and roll mode disabled. A left click on Advantage, a right click on Disadvantage and a click on Normal left `userEntry` empty, as did `render(true)`. | Enter rolled: `9u0AJ7GhXnWuxqvi`, state `adv` (72 reversed to 27), "Difficulty: Easy (+4 SL)", "SL: +2", modifiers breakdown "+1 SL", "Surplus Advantage (+1 SL)", "+3 Advantage", "+1 Disadvantage". |
| `QelgocST5sryVTAi`, unlocked, *all* | WS, Average, advantage 2; Athletics, Challenging, SL 1 | Everything enabled and the states clickable, but the roll mode stayed disabled. One click on Advantage made it 1. Player1 switched Athletics to Strength. | `S7pfQsg6GXrvcclg`: "+2 Advantage", "User Entry (-1 Advantage)". `9wdxHvtWuVfkNHKW`: "Characteristic: 20 (Strength)", "SL: +1". |
| `B2BsvVZazeCul09k` | Athletics, Easy, SL 1, disadvantage 1 | `SkillDialog5e` with the characteristic (Agility) disabled. A click on Disadvantage did nothing. | `GM5sPuXgpKbeRM48`: state `dis`, "+1 SL", "+1 Disadvantage". |
| `bvcrxR0p0vc26WwY`, Skip dialog | Intelligence, Challenging, SL 1, disadvantage 2 | A `CharacteristicDialog5e` was built and never drawn. | `dXXYwBFRqeetZlmg`: state `dis`, "+1 SL", "Surplus Disadvantage (-1 SL)", "+2 Disadvantage". |

Every card recorded its Responses. Every dialog stayed on the Public roll mode, and every roll message checked for it had no whisper. Back under 4e, a Skip dialog request under GM-only (`QaVYwITNY4UExWPG`), rolled by the GM, posted a blind roll whispered to the GM (`fsDAkTqMZhpxYU4A`). `bypass()` builds the submission from the same fields as a submit (`warhammer-lib.js:14903-14918`, `:14926-14939`), and both editions read the roll mode from them (`wfrp4e.js:20284`, `:11653`).

**Sheet rolls.** From the actor's sheet, under both Test Rules, Agility and Athletics opened with every field enabled, the 5e states clickable, and nothing dimmed. That held in the same clients, right after the locked dialogs.

**Composer.** Under 4e the Requested Roll shows Modifier, SL bonus and Success bonus, and under 5e SL, Advantage and Disadvantage, two by two under Kind and the characteristic or skill. The two options sit side by side below the Completion Rule. Checked in the dark and light themes, with one and two Requested Rolls.

**Fixed during the live test.** The system draws a disabled field like an enabled one, in both themes: a locked field looked editable, and only the cursor changed. The module's CSS now dims the locked fields to 0.5 opacity, as `wfrp4e` dims its disabled buttons. A first version also dimmed the 5e Target, which the system itself disables, and so changed every sheet roll's dialog. The rule now targets named fields only, since the Target has no name (`templates/dialog/type/5e/default-fields.hbs:6`). Checked under both Test Rules, in both themes, and on a sheet roll.

**Open:**
- **No conversion across Test Rules.** The fields follow the world's Test Rules at roll time, so a Roll Request sent under one and rolled under the other keeps only its difficulty, whose keys are the same in both. Live, `itioRnKf7aAvWCze` was sent under 4e with modifier +20 and SL bonus 1. Under 5e it opened on Hard with SL 0. The 5e dialog's own setters would turn a 4e modifier and SL bonus into SL (`wfrp4e.js:19052-19079`), but nothing converts the other way. Switching Test Rules needs a reload, so this only hits a Roll Request left open across a switch.
- **The lock holds GMs too.** A GM who rolls from the card gets the same locked dialog. A GM who wants other settings can roll from the sheet, outside the Roll Request.
- **The 4e Advantage stays editable.** It is the actor's own Advantage: changing it updates the actor, and the system adds it to the modifier, as it would from a sheet.
- **5e advantage clicks count from 0.** With the lock off, the system's click writes `userEntry.advantage = (userEntry.advantage ?? 0) + 1` (`wfrp4e.js:19167-19179`). The first click therefore replaced the GM's 2 with 1 rather than making it 3. The system behaves the same from a sheet, where the start is 0.
- **Locked values are dimmed.** A disabled control is exempt from WCAG contrast rules, but the values stay readable at 0.5 opacity in both themes. Ticket 21's accessibility pass may want another cue.

**Code review, 2026-12-05.**
- **The difficulty stays locked under "Players may change settings".** The user decided that the spec's dialog lock (spec:172) wins over story 20's "by default": the option frees the GM's other settings and the characteristic, never the difficulty or the roll mode. `lockedFields` now returns `difficulty` and `rollMode` when the option is on, and story 20 says so. The second acceptance line and the unlocked 4e row above (`lIAT3l4ZHWvTJYHk`, where Player1 changed the difficulty) predate this.
- **A 4e modifier and SL bonus carry over to 5e.** `dialogFields` dropped them when a card, a Draft or the remembered choices set under 4e were rolled under 5e. `settingsUnder` (`rules.ts`) now adds them to the SL as the system's 5e dialog does: the modifier at 10 to an SL, rounded toward 0, plus the SL bonus (`wfrp4e.js:19052-19079`). A success bonus has no 5e field and is still dropped.
- **Only the dialogs the lock locks are dimmed.** The lock marks them with the class `ask-for-rolls-locked` (`dialog-lock.ts`), and the dimming in `style.scss` applies under that class alone. Before, its rule matched every `wfrp4e` roll dialog.
