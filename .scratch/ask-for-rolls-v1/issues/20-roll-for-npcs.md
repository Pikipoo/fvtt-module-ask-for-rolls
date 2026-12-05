# 20: Roll for NPCs

**What to build:** The GM's card gains "Roll for NPCs". It rolls every Pending Participant that no player owns, with the dialog skipped and the GM's settings applied. Each roll is recorded as a normal Response.

**Blocked by:** 03, 09

**Status:** resolved

- [x] One click records a Response for every Pending NPC Participant, with no dialog.
- [x] Participants owned by players are untouched.
- [x] The button is hidden from players and disabled once no NPC is Pending.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-05 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), merged with ticket 19, under the 4e and then the 5e Test Rules.
- The Gamemaster used the default client. Player1 and the AssistantGM each had an isolated one.
- The test actors had every characteristic at 30: `[ask-for-rolls-test] Hero` (Player1: OWNER, no items), `[ask-for-rolls-test] Goblin` (an NPC with a Hand Weapon, then a Dagger) and `[ask-for-rolls-test] Orc` (an NPC with no items).
- Each card was composed and sent in the composer, and each **Roll for NPCs** was a real click: in the chat log, in the Roll Requests window, and on the AssistantGM's client. On the clicking client, a `MutationObserver` watched for the system's dialog (`.roll-dialog-v2`) or any `<dialog>`, such as the item picker. None opened.
- Afterwards every test document was deleted: 8 cards, their 19 roll messages, the three actors, the Gamemaster's `ask-for-rolls.choices` (`NerwwMspqtLaR55e`), and the `editionSettings` Setting document that the 5e switch created (`iT6j7JELyHrZQ5I7`). The world matched its baseline: Test Rules 4e, paused.
- The consoles showed only errors from elsewhere: the system's "`WFRP4eActiveEffectModel` must define a changes field" at each load, and a `createActor` hook of `wfrp4e-dwarfs` that reads the species of a character created without one.

**Decisions** (the ticket left them open):
- **Which Participants:** the NPC Participants, the actors no player owned at Send. That is the `npc` flag that already hides their rows from players (ticket 09) and their **Remind** (ticket 16).
- **Which rolls:** those whose **Roll** is enabled on the NPC's row for a GM (`rollsForNpcs` in `rules.ts`). Under **All of them**, every Requested Roll it hasn't made yet. Under **One of them**, the first it can make. A Test it can't make, such as a ranged attack without a ranged weapon, is passed over, as its disabled **Roll** is.
- **No dialog, and no picker:** a Test of any weapon, trait, spell or prayer takes the first item the picker would list (`heldItems`: for an NPC, every weapon in item order, then Unarmed). One click that asks nothing is the point. To choose, the GM rolls that NPC from its row.
- **The button:** first in the card's action row, a `chat-button` with the Prompt's d10 icon. GMs see it, Assistant GMs included, on a card with an NPC Participant. It is drawn disabled once no NPC is Pending, so on Complete and Cancelled cards too. A card without NPCs doesn't show it, since it could never act there.
- **One NPC after another**, in row order. `launch` returns once each roll's message exists (`wfrp4e.js:8789` under 4e, `:12348` under 5e), so the roll cards post in row order. A roll that throws is logged, and the next one still runs.
- **Clicks during a batch:** each recorded roll redraws the card, with the button enabled while an NPC is still Pending. A guard on the clicking client ignores the button for that card until its batch ends.

| Live check | 4e | 5e |
| --- | --- | --- |
| **One of them**, one Test, to Hero, the Goblin and the Orc | Card `ZsBbdkIDAXLLVI9q`: Agility at Hard, modifier +20, SL bonus 1, Public. One click made two `test` messages by the Gamemaster, for the Goblin and then the Orc. Each carried the card's mark, and its breakdown read "Hard (-20)", "+20 Modifier" and "+1 SL Bonus". Both rows showed Done with their Outcome, such as "Marginal Failure, -1 SL". Hero stayed Pending with its **Roll** enabled, and the button was drawn disabled. | Card `TN72D084A2OrOwMW`: Agility at Hard, SL 1, Advantage 1, Sealed. Two `test5e` messages, rolled `gmroll` as Sealed asks, read "Hard (-2 SL)", "+1 SL" and "+1 Advantage". The same rows and button. |
| Player1 | Before and after the click, the card showed Hero's row alone and no action row, so no **Roll for NPCs**. | the same |
| **All of them**: Weapon Skill, then any melee weapon | Card `aHq2a9Yob7mFio6Z`: four rolls, two per NPC. The Goblin's Weapon Test used its Hand Weapon, the first of its two, with no picker. The Orc's used Unarmed. Hero read "Pending, 0 of 2". | Card `AiRMNBaR8CbRuNRh`: the same, Hand Weapon and Unarmed. |
| Clicks during a batch | On that card, a double click, then a script clicking the button on each redraw that drew it enabled, three times. Four roll messages and four card writes, none twice. | the same |
| Roll Requests window | Card `mPkyjyZWjzJSyZVv`: Hero and the Goblin, Intelligence at Easy, Private. The window's button rolled the Goblin, `gmroll`, whispered to the two GMs. The entry then drew the button disabled, and the focus went to the entry's first enabled button, Hero's **Roll**. | from the AssistantGM's window, below |
| The AssistantGM | Card `psUWZhuDVBMWb7vi`, Public, pressed in the AssistantGM's chat log. Its client made both rolls, authored by the AssistantGM, and the Gamemaster's client wrote both Responses on the card, once each. Neither client got a toast. | Card `kyJcgDQ7mYoqMaCv`, Private, pressed in the AssistantGM's Roll Requests window. The same split, in `gmroll`. |
| **One of them**, a first Test the NPCs can't make | not repeated | Card `fgAvabK3u4DJE4wc`, to the Goblin and the Orc: any ranged weapon, then Initiative. Neither holds a ranged weapon, so their first **Roll** was disabled, and the click rolled Initiative for both. |

**Open:**
- **A card without NPCs hides the button** rather than drawing it disabled. The ticket says only "disabled once no NPC is Pending". If GMs should see it on every card, `view` would offer it to every GM.
- **Under Public, everyone sees the NPCs' roll cards in chat**, though players never see their rows. A GM's **Roll** on an NPC's row already does this (ticket 09). Seen live on `ZsBbdkIDAXLLVI9q`.
- **The NPC flag is fixed at Send.** An actor that a player comes to own afterwards is still rolled by **Roll for NPCs**, as its row stays hidden from players. From the code only.
- **The first item that fits** follows the actor's item order, which the card doesn't show.
- **The guard is per client and ends with the batch.** Two GMs pressing at once, or a click between the last roll's message and its Response, would roll an NPC twice. The second roll card stays in chat, and first Response wins (ticket 14) refuses it with the "not recorded" toast. Not seen live: the button came back disabled each time.
- **A roll that throws** is logged, and the other NPCs still roll. Not seen live.
- **In the chat log, each redraw drops the focus**, as after any **Roll**. Left to ticket 21's keyboard pass. Not checked live.

**Code review, 2026-12-05.** An NPC's rolls are now blind rolls whispered to the GMs under every Outcome Visibility (ticket 09's review note), from **Roll for NPCs** and from its own **Roll** alike. The window's roll above, on the Private card `mPkyjyZWjzJSyZVv`, would now be `blindroll` rather than `gmroll`.
