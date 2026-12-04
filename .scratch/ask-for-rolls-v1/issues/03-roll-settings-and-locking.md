# 03: Roll settings and locking

**What to build:** Each Requested Roll carries every field of the system's dialog for the world's Test Rules:
- 4e: difficulty, modifier, SL bonus and success bonus;
- 5e: difficulty, SL, advantage and disadvantage.

These values pre-fill the dialog.

By default the Responder cannot change the difficulty or the GM's fields. The per-request option "Players may change settings" unlocks them. The roll mode is always locked, so Outcome Visibility holds.

The per-request option "Skip dialog" rolls straight away with the GM's settings. Talents, effects and the Responder's own modifiers still apply, as if the module were not there.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Under 4e, the GM's values appear in the dialog and in the roll card's breakdown.
- [ ] Under 5e, the same holds, advantage and disadvantage included.
- [ ] While locked, the Responder cannot change the difficulty or the GM's fields, whether by editing a field, pressing Enter or through the dialog's own recalculation.
- [ ] With "Players may change settings" on, those fields can be changed; the roll mode still cannot.
- [ ] "Skip dialog" rolls with the GM's settings and shows no dialog.
- [ ] A roll started from a character sheet, outside any Roll Request, is unaffected.
- [ ] Vitest covers turning the GM's settings into each Test Rules' fields.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
