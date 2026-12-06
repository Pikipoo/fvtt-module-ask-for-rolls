# 07: Trait, cast, channelling and prayer Tests

**What to build:** The same pattern as weapons, for trait, cast, channelling and prayer Tests. The GM asks for a kind (any rollable trait, any spell, channelling, any prayer) and the Responder picks the item; or, with a single Participant, the GM names one. Channelling follows the world's Test Rules.

Each kind brings its own reason under ticket 05's rules: no rollable trait, no spells, no prayers. The system's own follow-ups, such as overcasting and miscasts, work as normal.

**Blocked by:** 05

**Status:** resolved

- [x] Each of the four kinds rolls and is recorded under both Test Rules.
- [x] A named item rolls that item only.
- [x] Participants without the needed item get the right reason and are handled as in ticket 05.
- [x] Overcasting a recorded cast still works on its roll card.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-05 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with tickets 10, 18 and 16. The GM used the default client and Player1 an isolated one. Every check ran under 4e, then again under 5e Test Rules, through the module's UI. The test actors were characters owned by Player1, with items from `wfrp4e-core.items`:
- `[ask-for-rolls-test] Magister`, Int 95. Traits Bite and Stupid, plus Animosity switched off (`system.disabled`). Spells The First Portent of Amul (Heavens, CN 3), Firewall (Fire, CN 6) and Sleep (petty). Prayers Blessing of Hardiness and Blessing of Righteousness.
- `[ask-for-rolls-test] Hedge Witch`, with one of each: the trait Hungry, whose own difficulty is Average, the petty spell Produce Small Animal, and the prayer Rhya's Touch.
- `[ask-for-rolls-test] Commoner`, with none.

Afterwards every test document was deleted: 6 cards, 28 other messages, the 3 actors, the GM's `ask-for-rolls.drafts` Setting document (`l2Ns2aZyr8tDm54N`), and the `editionSettings` Setting document that the 5e switch created (`9VgkhTGcClUWRNB8`). The world then matched its baseline, with Test Rules back on 4e, paused.

**How it works.** Trait, Casting, Channelling and Prayer Tests are Requested Rolls of kind `trait`, `cast`, `channelling` and `prayer`, built like ticket 06's Weapon Tests. Each asks for "any" of its kind, or names one `item` for a single Participant. `ActorSnapshot.items` holds the ids an actor can roll for each kind, and `itemChoices` reads them. `heldItems` (`launcher.ts`) is the one place that says what counts:
- a trait the system can roll (`system.isRollable`) that isn't switched off;
- every spell, for a Casting Test;
- for a Channelling Test under 4e, every spell but the petty ones, which the system casts without channelling (`wfrp4e.js:4068-4073`); under 5e, the winds the actor's spells draw on (`system.status.channelling.winds`), which `setupChannelling` takes by key;
- every prayer.

A Participant with none gets `noTrait`, `noSpell`, `nothingToChannel` or `noPrayer`, and one without a named item `missingItem` ("doesn't have it"). All of them use ticket 05's marks, Excused rule and disabled Roll. One item select in the composer, `rolls.<id>.choice`, now serves every Test of an item, weapons included. Its label and options follow `itemNoun`, so a Channelling Test reads "Spell" under 4e and "Wind" under 5e. `pickItem` returns an id, and `setUpItem` calls the system's setup method, so ticket 20 can roll an item without the picker. The card names a named item's Test after it, such as "Bite Test", and a Channelling Test after what it channels for, such as "Channelling (Azyr) Test".

**A trait rolls at the GM's difficulty.** `setupTrait` writes the trait's own difficulty over the caller's (`wfrp4e.js:21979-21985`). The dialog lock puts the GM's dialog fields back into `dialog.initialFields` from the `wfrp4e:createRollDialog` hook, which warhammer-lib merges on every render and on Skip dialog (`warhammer-lib.js:14989`).

**Live, under both Test Rules:**

| Test Rules | Card | What it held | What happened | Roll messages |
| --- | --- | --- | --- | --- |
| 4e | `YoV3aYhI5PdRoiu5` | A Trait Test on Hard, then a Casting, Channelling and Prayer Test, *all*, for Magister, Hedge Witch and Commoner | For Magister alone, the composer's lists were Bite and Stupid (not Animosity), his three spells, "Spell" for channelling with First Portent and Firewall (not Sleep), and his two prayers. With three Participants only the "Any …" options stayed. The Hedge Witch read "Channelling: Can't roll, nothing to channel" and the Commoner "no rollable trait", "no spells", "nothing to channel" and "no prayers", each with "Starts Excused". On the card both were Excused with those reasons and disabled Rolls, for the GM and Player1. Player1's pickers, titled "Roll for [ask-for-rolls-test] Magister" with the focus in the select, offered the same items. Stupid opened "Intelligence Test - Stupid" on Hard, locked, instead of its own Easy: target 75, Int 95 - 20. Sleep cast with +5 SL and 2 overcasts. Player1's Target overcast then turned "2/2" to "1/2" and the target from 1 to 2 in place, and the card kept its Response without being written. Complete, "4 of 4 succeeded". | `RaED0hGZvSXpOrSe` (trait), `sFgGKY6BHQxfJZbp` (cast), `Cpu1J494PXnLoWCF` (Firewall channelled), `zkSPdeJrcDdhAoL0` (prayer) |
| 4e | `vWIMNpEt6yEDlIxN` | A Trait, Casting and Prayer Test, *all*, Skip dialog, for the Hedge Witch | Each rolled at once, and a `MutationObserver` saw no picker or dialog added. Hungry rolled at Challenging, the GM's, rather than its own Average: target 50, her WP. Complete, "2 of 3 succeeded". | `uxQ95G1egxDZnC5z`, `wwDjBRx7D9OOGpSd`, `kEU5ZJa2RL9HfvLR` |
| 4e | `Qq9KJAyYKIEs8umT` | Only this weapon: Unarmed, and Magister's Bite, Firewall, Channelling for First Portent, and Blessing of Hardiness, *all*, Skip dialog. Then the Hedge Witch was added | Magister's weapon select still read Any melee weapon, Any ranged weapon, then Unarmed under "Only this weapon". The Hedge Witch read "Bite: Can't roll, doesn't have it" for each named item, Unarmed aside, and "Starts Excused". Every select kept its named item. **Save as Draft** stored all five. The Roll Requests window listed the Draft as "Unarmed Test, … Channelling (The First Portent of Amul) Test, … and Blessing of Hardiness Test". **Open** showed them all again, and **Send** posted the card and removed the Draft. The card read "Unarmed Test", "Bite Test", "Firewall Test", "Channelling (The First Portent of Amul) Test" and "Blessing of Hardiness Test". **Duplicate** filled a composer with the same five. Removing the Hedge Witch there gave Magister's full lists back, with the named items still chosen, and it was closed unsent. Player1 rolled each named item with no picker or dialog. | `vEv30hXGFUSnha3S`, `FYdG4XeoUAX8eRqm`, `kgabCD0BArWe9rKH`, `DJpIMqycjVSdCCf2`, `xXI1sFB54ulmmoUO` |
| 5e | `byDobgHvkgYNzxri` | As the first 4e card | The same lists and marks, except channelling: "Wind", with Any wind, then Azyr and Aqshy under "Only this wind". Bite opened `TraitDialog5e`, "Weapon Skill Test", on Hard, locked, with -2 SL. Player1 then cast Sleep, channelled Aqshy ("Channelling Test - Aqshy") and prayed Blessing of Hardiness. Complete. | `kqi42yNYTk7Hhd3j`, `pGRhikZbiUant25s`, `YTuDbxjWrjqLmsHd`, `iaFm6rovRN7JUl4P` |
| 5e | `8RKhLzcbHvhcq1VO` | As the second 4e card | No picker or dialog. Hungry rolled at Challenging (`testData.difficulty`, +0 SL), not Average. Complete, "2 of 3 succeeded". | `tdzk8Xf2PnEySUf1`, `gKC42uRXAuk3jwIL`, `se3oUiVlpXEq9ZU1` |
| 5e | `OUGlGwdgbR0suT7o` | Magister's Stupid, First Portent, Azyr and Blessing of Righteousness, *all*, Skip dialog, then the Hedge Witch added | The Hedge Witch read "doesn't have it" four times and "Starts Excused". The card read "Stupid Test", "The First Portent of Amul Test", "Channelling (Azyr) Test" and "Blessing of Righteousness Test". Stupid, a trait with no attack, rolled through `CharacteristicDialog5e` at Challenging, not Easy. Azyr rolled "Channelling Test - Azyr". **Duplicate**, and a Draft saved from it, kept all four, the wind as `azyr` under "Any wind \| Azyr"; that Draft was then deleted from the window. Overcasting: 5e lets no petty spell be overcast, and First Portent's options cost 2 SL each. Its first cast had none to spend, the GM reset it, the next failed, and the third had 1, where the system said "Not enough SL!". So its CN was set to 0 on the test actor and the GM reset the cast once more. With 9 overcasts, Player1's Duration click turned "9/9" to "7/9" and 2 rounds to 4 in place, and the card kept that Response. | `Fb8RNKoUO525LufI`, `vcFDjixpWTrkIOdW`, then `FshMEY9hhgqm78Yr`, `6r2jG5gFfd3gXCzK` and `HwukfZIwnAHA660l` after each Reset, `HM6vqWOA3g73ITaE`, `Cww0pSmDMJ3NQsm4` |

The GM's console had no error from the module. Creating the characters by script logged `wfrp4e-dwarfs`' known `createActor` error, as in ticket 05. Player1's had three, none the module's:
- The system's `WFRP4eActiveEffectModel` schema error.
- "Error calculating damage: SyntaxError" twice, from Bite added with no rating: the system's own `setupTrait`, with no module involved, logged it too (`IxNo115PqpLGVIEX`). Giving Bite a rating of 4 stopped it.
- The system's "Not enough SL!" on the 5e overcast above.

**Merged with 10, 18 and 16.** The only conflict was in `rules.test.ts`, where both sides added imports and tests. `launch` keeps ticket 10's `rollVisibility` ahead of 07's `setUp`. A Draft stores the Requested Rolls as they are, `item` and `attack` included, so the item select needed no change for Drafts or Duplicate, as the live checks above show.

**Open:**
- **5e can't roll a trait with no attack that tests a skill.** `setupTrait` passes the skill's name, a string, to `SkillDialog5e`, which reads it as an item and throws (`wfrp4e.js:19347-19368`). That would fail from the sheet too. No such trait exists here: none of the 222 traits in the installed Item packs or on the world's actors. Each with no attack tests a characteristic, and the only skill trait, Rear, is an attack.
- **A trait from the compendium may need its rating.** Bite, dropped by script, had none, and its damage failed to calculate under 4e, as from the sheet. A sheet drop asks for it.
- **A named item is one item,** matched by id as in ticket 06, so a Participant holding its own copy of that spell can't roll it. This follows from the code; it was not tried live.
- **Not verified live:**
  - A miscast: no fumble came up.
  - An item deleted after the card was sent. The stored check still allows the Roll, and the roller is then told "{name} has nothing to make this roll with."
  - **Players may change settings** with these Tests.
  - The reload Test of a ranged trait that needs loading. The system builds it with a fresh context (`wfrp4e.js:22057-22067`), so it carries no mark and isn't recorded, as for weapons.
