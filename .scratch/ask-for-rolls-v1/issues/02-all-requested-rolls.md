# 02 Every Requested Roll, the all rule, untrained and locking

Status: needs-triage
Blocked by: 01
Release: 0.5.0

## Scope

- Weapon, trait, cast, channelling and prayer Tests, each as a kind (the Responder picks the item) or, for a single Participant, as one item.
- Dice Rolls: a formula and a label, with no target number.
- The *all* Completion Rule: a Participant is Done after its last Requested Roll, rolled in any order.
- Untrained:
  - the composer and the Prompt mark untrained options per actor ("Lore (Magic): untrained, rolls Int");
  - "Allow untrained" is off by default, and blocks advanced skills an actor lacks;
  - basic skills fall back to their characteristic.
- Participants with nothing they can roll get a warning in the composer, and start Excused with the reason if the GM sends anyway.
- Locking:
  - difficulty and the GM's fields are locked in the dialog by default;
  - "Players may change settings" unlocks them;
  - the roll mode is always locked.
- "Skip dialog" option.

## Acceptance

- [ ] A "melee attack" request lets each Responder pick a weapon, Unarmed included. A one-Participant request can name one weapon.
- [ ] Cast, channelling, prayer and trait requests roll under both Test Rules.
- [ ] A Dice Roll records its total and has no success or failure.
- [ ] Under *all* with two Requested Rolls, a Participant is Pending after one and Done after both.
- [ ] An untrained advanced skill is marked and disabled; with "Allow untrained" on, it rolls the characteristic.
- [ ] Locked fields cannot be changed in the dialog under 4e or 5e. With the option on, they can, except the roll mode.
- [ ] Vitest covers the *all* rule, the untrained checks and "nothing to roll".
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG updated.
