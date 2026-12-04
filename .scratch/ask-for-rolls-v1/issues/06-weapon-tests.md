# 06: Weapon Tests

**What to build:** A GM can ask for a melee attack or a ranged attack, and each Responder picks the weapon when rolling; the built-in Unarmed counts as melee. With a single Participant, the GM can instead name one of its weapons.

A Participant with no ranged weapon cannot make a ranged attack, under ticket 05's rules. Targets, ammunition and opposed Tests behave as if the module were not there.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] A melee attack lets the Responder pick any melee weapon, Unarmed included.
- [ ] A named weapon rolls that weapon only.
- [ ] A Participant with no ranged weapon is marked "no ranged weapon" and handled as in ticket 05.
- [ ] Ammunition is used up, and a targeted attack starts an opposed Test, both as normal.
- [ ] Passes under both Test Rules.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
