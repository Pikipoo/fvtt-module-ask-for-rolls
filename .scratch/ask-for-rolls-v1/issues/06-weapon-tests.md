# 06: Weapon Tests

**What to build:** A GM can ask for a melee attack or a ranged attack, and each Responder picks the weapon when rolling; the built-in Unarmed counts as melee. With a single Participant, the GM can instead name one of its weapons.

A Participant with no ranged weapon cannot make a ranged attack, under ticket 05's rules. Targets, ammunition and opposed Tests behave as if the module were not there.

**Blocked by:** 05

**Status:** resolved

- [x] A melee attack lets the Responder pick any melee weapon, Unarmed included.
- [x] A named weapon rolls that weapon only.
- [x] A Participant with no ranged weapon is marked "no ranged weapon" and handled as in ticket 05.
- [x] Ammunition is used up, and a targeted attack starts an opposed Test, both as normal.
- [x] Passes under both Test Rules.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 08, 17 and 14. The GM used the default client and Player1 an isolated one. Every check ran under 4e, then again under 5e Test Rules, through the module's UI. The test actors were:
- `[ask-for-rolls-test] Ingrid`, a character owned by Player1, WS 40 and BS 35. She had a Hand Weapon, a Dagger, a Spear, a Bow and 5 Arrows, the Bow loaded with the Arrows. She equipped the Hand Weapon and the Dagger through the system's `toggleEquip`, which uses up her 2 equip points (`limitEquippedWeapons` is on in the test world). The Spear and the Bow stayed unequipped.
- `[ask-for-rolls-test] Bruno`, a character owned by Player1, with one equipped Hand Weapon and no ranged weapon.
- `[ask-for-rolls-test] NPC`, an NPC no player owned, with a Hand Weapon, a Bow and 3 Arrows, the Bow loaded. Its weapons were unequipped (see below).

For targets, the GM viewed `[ask-for-rolls-test] Scene`, which was not activated and not in the navigation, so players never saw it. It held tokens for Ingrid and the NPC. Afterwards every test document was deleted: 10 cards, 17 other messages, 4 actors, the scene, and the `editionSettings` Setting document that the 5e switch created. The world then matched its baseline, with Test Rules back on 4e, paused.

**How it works.** A Weapon Test is a Requested Roll of kind `weapon` with either an `attack` ("melee" or "ranged") or an `item`, `{id, name}`, which is the weapon the GM named for a single Participant. `ActorSnapshot.weapons` holds the weapons an actor holds, each with the attack it makes. `itemChoices(roll, actor)` gives the ids a Responder may pick: the named one, or every held weapon of the kind, with Unarmed always melee. `checkRoll` refuses a ranged attack with `noRangedWeapon` and a named weapon the actor doesn't hold with `missingWeapon`. Both use ticket 05's marks, Excused rule and disabled Roll. At roll time, `pickItem` (`launcher.ts`) calls the system's `setupWeapon` at once when there is one choice. With several, it asks in `chooseItem`: a `DialogV2.input` with a labelled select, focused on open, whose label key is `ask-for-rolls.pick.<kind>`. Closing it rolls nothing. Ticket 07 can reuse `item`, `itemChoices`, `pickItem` and its own reasons. "Allow untrained" doesn't apply: a weapon whose skill the actor lacks rolls on WS or BS, as from the sheet.

**Which weapons count.** The system's combat tab lists only equipped weapons under both Test Rules (`templates/sheets/partials/melee-weapons.hbs:21`, `ranged-weapons.hbs:11`). Both editions store "equipped" in one field, `system.equipped.value` (`EquippableItemModel`, `wfrp4e.js:33774-33776`). So the module offers and checks a character's equipped weapons only, plus Unarmed.

**NPC and creature weapons arrive unequipped.** Live:
- A Hand Weapon and a Bow from `wfrp4e-core.items`, added as a sheet drop adds them (`createEmbeddedDocuments`), were stored `{"value": false}` on a new NPC (`YwaPxoAnnRnW09KR`) and a new creature (`WGXYscWMPAIcHezg`).
- The NPC's own combat tab listed no weapon. On an existing creature the selector does list its equipped Hand Weapon.
- `WeaponModel._preCreate` means to equip every weapon an NPC or a creature gets, but it writes `system.equipped` on the system model, where Foundry drops the key (`wfrp4e.js:37673-37679`). Armour's `_preCreate` uses the right key, `"equipped.value"` (`:34017`).
- Actors imported from the compendiums carry their own data: in the world, 158 of 174 NPC weapons and 95 of 108 creature weapons were equipped. Characters' weapons mostly were not: 2 of 31.

The module follows the system's intent. The pure `holdsWeapon(actorType, equipped)` counts every weapon of an actor that is neither a character nor a vehicle, which are the types the system's own rule leaves alone. Live, the NPC's "Only this weapon" list then held Bow, Hand Weapon and Unarmed, and its ranged attack was not refused.

**Live, under both Test Rules:**

| Test Rules | Card | What it held | What happened | Roll messages |
| --- | --- | --- | --- | --- |
| 4e | `KJ9KbNwNilewlG7F` | Any melee weapon, Ingrid and Bruno | The composer's list for Ingrid alone was Any melee weapon, Any ranged weapon, then "Only this weapon": Hand Weapon, Dagger, Unarmed. The Spear and the Bow were left out. Player1's picker for Ingrid, titled "Roll for [ask-for-rolls-test] Ingrid", offered Hand Weapon, Dagger and Unarmed, with focus in the select. Escape closed it: no dialog, no message, no Response. ArrowDown, Tab and Enter then picked the Dagger, and `WeaponDialog` opened as "Weapon Test - Dagger", marked and on Challenging. Bruno's picker offered Hand Weapon and Unarmed, and he rolled Unarmed. The card turned Complete, "0 of 2 succeeded". | `2LIrJhCKMfu4LRpt` (Dagger, 89 vs 40), `ra84jsWNg7wGQcky` (Unarmed, 60 vs 40) |
| 4e | `gof7ZBlHwzyBQlde` | Only this weapon: Ingrid's Dagger, then Bruno added | Bruno read "Dagger: Can't roll, doesn't have this weapon equipped" and "Starts Excused", and the select kept the Dagger on offer. The card, "Dagger Test, Challenging (+0)", showed Bruno Excused with the reason and a disabled Roll, for the GM and for Player1. Ingrid's Roll opened "Weapon Test - Dagger" with no picker. | `JnefR5N0yq00kEOE`, item `T61cV6GEN5JkMM2N` |
| 4e | `UvBp312UoJR0xdcW` | Any ranged weapon and Any melee weapon, *any*, Ingrid, Bruno and the NPC | With the ranged attack alone, the composer marked Ingrid and Bruno "Ranged Weapon: Can't roll, no ranged weapon equipped" and "Starts Excused". Adding the melee attack removed "Starts Excused". On the card, their ranged Roll was disabled with the reason and their melee Roll enabled. The GM rolled the NPC's ranged attack with Ingrid's token targeted. There was no picker, since the Bow was its only ranged weapon, and `WeaponDialog` opened with the target and the Arrows. Its Arrows went from 3 to 2. The attack failed, so the system posted "Test Failed: Automatically lose opposed tests", its rule for a failed ranged attack (`wfrp4e.js:25465-25468`). | `P5VJCtknjmpRROlh`, `KPgyLOccA6SC3Izs` |
| 4e | `HrViR3kaX7CvL5vF` | Any melee weapon, the NPC alone, with Ingrid's token targeted | The GM's picker offered Hand Weapon and Unarmed. The attack started the system's opposed Test: handler `UDag6uKGDooBGIRA`, "[ask-for-rolls-test] NPC is targeting [ask-for-rolls-test] Ingrid", and Ingrid was flagged as opposing. Player1 then rolled Ingrid's melee attack on `UvBp312UoJR0xdcW` with her Hand Weapon. The system took it as her defence, with result `Mc4neGCpLFx4EO2J`, "Ingrid won against NPC by 1 SL". Each card recorded its own Response and nothing else. | `FRq3pKLfE4HdSAbr`, `KVOWOltTHFUPpfmj` |
| 5e | `h5ZCA8vKjLgG0YDl` | Any melee weapon, Ingrid and Bruno, Skip dialog | The composer showed the 5e settings (SL, Advantage, Disadvantage) and the same list as under 4e. Player1 still got the picker: Hand Weapon, Dagger, Unarmed, then Hand Weapon, Unarmed. A `MutationObserver` saw no Test dialog added. Ingrid rolled Unarmed and Bruno his Hand Weapon, and the card turned Complete, "2 of 2 succeeded". | `wpVbqt2VokRCaoXJ` (Unarmed), `FyLgiciUdAudSARA` |
| 5e | `YqBrvYmV40lrTSIw` | Only this weapon: Ingrid's Dagger | `WeaponDialog5e` opened with no picker, carrying the mark. | `WQO2P3a8UXsrenhh`, item `T61cV6GEN5JkMM2N` |
| 5e | `qy5pu6GvZOaKHVTh` | Any ranged weapon, Ingrid and Bruno | Both were Excused with "Can't roll, no ranged weapon equipped", with a disabled Roll, and the card turned Complete. | none |
| 5e | `EpWiNAnomhjKp9sA` | Any ranged weapon, Ingrid after Player1 unequipped her Hand Weapon and Dagger and equipped the Bow | Her list became Bow and Unarmed, with no mark. Her Roll opened `WeaponDialog5e` with the Bow and the Arrows, with no picker. Her Arrows went from 5 to 4. | `YIkdCSKpzt1TH4DH` |
| 5e | `fMzPvcRN5VUaRHkG`, then `A5un6dOohmlpKkvh` | The NPC's melee attack with Ingrid targeted, then Any melee weapon for Ingrid | The NPC's picker offered Hand Weapon and Unarmed. Its attack started the opposed Test, with handler `hIEmJAoxypFpxqWe`. Ingrid, holding only the Bow, had Unarmed alone, which rolled with no picker. The system took that roll as her defence, with result `YSXA0kLzDbE9evs7`, "Ingrid won against NPC by 4 SL". | `IqmFJ3NsCYEcOkMD`, `WWpX8Tl8X5GTC35u` |

The GM's console had no error from the module. Creating the two characters by script logged `wfrp4e-dwarfs`' known `createActor` error on the missing species, as in ticket 05. Player1's had two, neither the module's: the system's `WFRP4eActiveEffectModel` schema error, and a Foundry file-browse permission error. Under 5e, `ChatMessage.applyRollMode` is deprecated, but the call is in the system's `WeaponTest5e.renderMessage`, which the stack reaches through `launch`.

**Merged with 08, 17 and 14.** The kind union, the composer's kinds and context, and `en.json` hold both Weapon Tests and Dice Rolls. `launch` keeps 08's `Actor.Stored` type and its Dice Roll branch ahead of `setUp`.

**Open:**
- **NPC weapons a GM unequipped on purpose are offered.** That is the cost of following the system's intent. 16 NPC weapons and 13 creature weapons in the world are unequipped, such as Aheth Flariel's Dagger, and all of them now count. If the system fixes its `_preCreate`, `holdsWeapon` could go back to the equipped flag alone.
- **Characters must equip their weapons.** In the test world, 9 of the 11 characters that carry weapons have none equipped, so a melee attack offers them Unarmed only until their players equip one, as the combat tab shows.
- **A named weapon is one item.** A Participant added afterwards is refused even when it holds a weapon of the same name, such as Bruno's own Hand Weapon. This follows from the code, matched by id; it was not tried live.
- **Not verified live:**
  - A weapon unequipped after the card was sent. The stored check still allows the Roll, and at roll time the Responder gets "{name} has nothing to make this roll with."
  - A ranged weapon with no ammunition, or an unloaded one. The system shows "ErrorNoAmmo" (4e `wfrp4e.js:21501-21513`, 5e `:20051-20063`) and its dialog then throws, as it does from the sheet.
  - A player's own targets. Only the GM targeted, on a scene the players couldn't see. The module passes nothing about targets: the system's dialog reads the roller's targets.
- **Not this ticket's:** the 5e card read ", -6 SL" for the NPC's -6 SL attack, the known quirk from ticket 02.

**Code review, 2026-12-05.** Kept as built:
- Weapon Tests, and ticket 07's trait, casting, channelling and prayer Tests, ignore "Allow untrained".
- With "Skip dialog", the picker still opens when a Participant holds several items that fit. Only the Test dialog is skipped.

The ", -6 SL" Outcome noted above now reads "Failure, -6 SL" (ticket 02).
