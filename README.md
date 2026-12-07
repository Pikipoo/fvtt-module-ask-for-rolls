# Ask for Rolls

[![Latest release](https://img.shields.io/github/v/release/Pikipoo/fvtt-module-ask-for-rolls)](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/releases/latest)
[![Supported Foundry version](https://img.shields.io/endpoint?url=https%3A%2F%2Ffoundryshields.com%2Fversion%3Fstyle%3Dflat%26url%3Dhttps%3A%2F%2Fgithub.com%2FPikipoo%2Ffvtt-module-ask-for-rolls%2Freleases%2Flatest%2Fdownload%2Fmodule.json)](https://foundryvtt.com/releases/)
[![Supported game system](https://img.shields.io/endpoint?url=https%3A%2F%2Ffoundryshields.com%2Fsystem%3FnameType%3Draw%26style%3Dflat%26url%3Dhttps%3A%2F%2Fgithub.com%2FPikipoo%2Ffvtt-module-ask-for-rolls%2Freleases%2Flatest%2Fdownload%2Fmodule.json)](https://github.com/moo-man/WFRP4e-FoundryVTT)
[![Downloads](https://img.shields.io/github/downloads/Pikipoo/fvtt-module-ask-for-rolls/module.zip)](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/releases)
[![CI](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/actions/workflows/ci.yml/badge.svg)](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FPikipoo%2Ffvtt-module-ask-for-rolls%2Fbadges%2Fcoverage.json)](https://github.com/Pikipoo/fvtt-module-ask-for-rolls/actions/workflows/ci.yml?query=branch%3Amain)
[![License](https://img.shields.io/github/license/Pikipoo/fvtt-module-ask-for-rolls)](LICENSE)

Ask for Rolls is a Foundry VTT module that lets Game Masters ask their players to make rolls.

The GM asks for one or more Tests (characteristic, skill, weapon, trait, casting, channelling or prayer) or Dice Rolls, and each Participant's owner rolls them from a chat card. The card shows who has rolled, each Outcome, how many succeeded, and each Dice Roll's totals. The GM chooses who may see the Outcomes.

[![A player rolls a Perception Test the GM asked for, in the system's Test dialog locked to the GM's settings](docs/media/demo-poster.jpg)](docs/media/demo.mp4)

**[Watch the demo](docs/media/demo.mp4)** (1:38, no sound). The GM asks the party for a Test. A player rolls it from the card in the locked Test dialog. The card counts the Outcomes as they come in. Then the GM sends a Sealed Roll Request and reveals it from the Roll Requests window.

> The module is being rebuilt. Every kind of Test and Dice Rolls are in, with the token HUD button, remembered choices, rolling for NPCs and the accessibility pass for 1.0.0.

## Installation

In Foundry's **Add-on Modules** tab, press **Install Module**, paste this URL into **Manifest URL**, and press **Install**:

```text
https://github.com/Pikipoo/fvtt-module-ask-for-rolls/releases/latest/download/module.json
```

Then enable **Ask for Rolls** in your world's **Manage Modules**. The world must use the `wfrp4e` system.

## Features

- **Every kind of Test, and Dice Rolls.** Characteristic, skill, weapon, trait, casting, channelling and prayer Tests roll through the system's own dialog, under the 4e and 5e Test Rules. Dice Rolls roll any formula Foundry can read.
- **One card per Roll Request.** It shows who still owes a roll, each Outcome, how many succeeded and each Dice Roll's totals, and keeps them across reloads.
- **Your settings hold.** The difficulty, your other settings and the roll mode are locked in the Test dialog.
- **Outcome Visibility.** Outcomes can be Public, Sealed until a Reveal, Private or GM-only.
- **GM controls on the card.** Remind, Excuse, Reset, Roll for NPCs, Edit, Duplicate, Reveal now and Cancel.
- **A Roleplay card for players.** If you choose, players see your note and the characters called on, as their tokens, on `wfrp4e`'s own read-aloud paper, instead of the Ledger card.
- **A Roll Requests window.** Every Open Roll Request in one place, and your Drafts to send later.
- **Notifications.** A notification and a sound for each roll a player owes, and your reminders.
- **Keyboard and screen readers.** Everything works from the keyboard, to WCAG 2.2 AA.

## Usage

### Asking for rolls

1. Open the composer, as GM, from the **Ask for Rolls** button in the token controls, or from the same button on a token's HUD (right-click the token). You can also bind a key to it in **Configure Controls**; it has none by default.
2. The composer starts with the selected tokens, or else every player's assigned character. From a token's HUD, it starts with that token, or with every selected token when that token is one of them; with the composer already open, the HUD's button adds them to it. Add Participants with **+ Selected tokens**, **+ Actor…**, or by dropping actors on the window. Remove one with the button on its row.
3. Pick a **Characteristic Test**, a **Skill Test**, a **Weapon Test**, a **Trait Test**, a **Casting Test**, a **Channelling Test**, a **Prayer Test** or a **Dice Roll**. For a Test, pick the characteristic, the skill, or what to roll it with, such as any melee weapon or one spell. Then pick the difficulty and the Test dialog's other settings: **Modifier**, **SL bonus** and **Success bonus** under the 4e Test Rules, or **SL**, **Advantage** and **Disadvantage** under 5e. A Roll Request, Draft or remembered choice set under 4e keeps its modifier and SL bonus under 5e, as SL, at 10 to an SL as the system does. For a Dice Roll, type its **Formula**, such as `1d10`, and a **Label** if you like, such as Initiative. To ask for more than one roll, press **Add Requested Roll**, then choose whether each Participant rolls **One of them** or **All of them**.
4. Tick **Players may change settings** to let the rollers change those settings, but not the difficulty, or **Skip dialog** to roll at once with yours. Tick **Allow untrained** to let a Participant roll an advanced skill it lacks.
5. Choose the **Outcome Visibility**: who may see the Outcomes. It is Public by default.
6. Add a note if you like, and press **Send**, or **Save as Draft** to send it later.

The composer remembers your choices each time you press **Send** in it: the Requested Rolls with their settings, the Completion Rule, the options, the Outcome Visibility and the note. A new composer starts from them, and only the Participants are chosen afresh. Each GM's choices are their own. **Save as Draft**, an edit's **Save changes** and **Send** in the Roll Requests window leave them as they were.

### What to roll

The skill list holds the Participants' skills, specialisations such as Lore (Reikland) included, and every skill in the compendiums and the world's items. You can't type a skill of your own, since the system can only roll a skill it finds. With the list focused, type a skill's first letters to jump to it.

A Participant without a basic skill rolls the skill's characteristic, as the system does. One without an advanced skill can't roll it, unless you tick **Allow untrained**: it then rolls the skill's characteristic too. A skill the system can't find, such as a homebrew skill on one actor, can't be rolled by the Participants who lack it.

A Weapon Test asks for **Any melee weapon** or **Any ranged weapon**. On **Roll**, the roller picks which of the actor's weapons of that kind to use, and one with a single such weapon rolls it at once. Unarmed counts as a melee weapon, so every Participant can make a melee attack. With a single Participant you can instead pick one of its weapons, under **Only this weapon**: the roller then rolls that weapon, with no choice. Only the weapons a character holds count, which are its equipped ones, as on the system's combat tab. Every weapon of an NPC or a creature counts, since the system means to equip each one they get. A Participant without a ranged weapon equipped can't make a ranged attack, and one added after you pick a weapon can't roll it, since that weapon belongs to the first one. **Allow untrained** doesn't apply to weapons. **Skip dialog** skips the Test dialog but still asks which weapon. Targets, ammunition and opposed Tests work as from the character sheet: the roll uses the roller's targets, spends ammunition, and starts an opposed Test against each target.

Trait, Casting, Channelling and Prayer Tests work the same way. They ask for **Any rollable trait**, **Any spell** or **Any prayer**. On **Roll**, the roller picks one of the actor's, and one with a single choice rolls it at once. With a single Participant you can instead pick one of its own under **Only this trait**, **Only this spell** or **Only this prayer**, and the roller then rolls it with no choice.

- A rollable trait is one the system can roll, such as Bite or Animosity. A trait switched off on the actor doesn't count.
- Channelling follows the Test Rules. Under 4e the roller channels for one of its spells, but not a petty spell, which the system casts without channelling. Under 5e it channels one of the winds its spells draw on, such as Aqshy, and you pick **Any wind** or **Only this wind**.
- A Participant without any is marked "no rollable trait", "no spells", "nothing to channel" or "no prayers". One added after you pick an item reads "doesn't have it". Each is handled like any Test it can't make.
- A trait rolls at your difficulty, not the one stored on the trait.
- **Skip dialog** still asks which one to roll, and **Allow untrained** doesn't apply.
- Overcasting, miscasts and the system's other follow-ups work as from the character sheet.

Under each Participant, the composer marks every Test it can't make as asked, such as "Lore (Magic): Can't roll, untrained in this advanced skill", or "Lore (Magic): Untrained, rolls Int" under **Allow untrained**. The marks follow every change you make. A Participant that can't make any of the Tests under **One of them**, or one of them under **All of them**, reads **Starts Excused**. If you send anyway, it starts Excused, its row shows why, and the Roll Request can still become Complete without it.

A Dice Roll has no dialog: **Roll** rolls its formula at once, as the Participant, and Foundry posts its usual dice roll card. The formula can read the actor's data with `@`, such as `1d10 + @characteristics.ag.bonus` for Initiative. The composer marks a formula Foundry can't read, such as `2d6 +`, and won't send it. A Dice Roll's Outcome is its total, neither a success nor a failure: the card's count of successes covers the Tests only, and under it the card lists each Dice Roll's totals, highest first, such as "Initiative (1d10): 9, 7, 4".

### Rolling from the card

A card appears in chat with one row per Participant, and a **Roll** button for each Requested Roll. Each actor's owner, or a GM, presses **Roll** on that actor's row. This opens the system's own Test dialog with your settings already set, and the system posts its usual roll card. Once the roll is in, the row shows its Outcome. Closing the dialog without rolling records nothing. A Test the Participant can't make shows the reason under it, and its **Roll** button is disabled. One it rolls untrained says so, such as "Untrained, rolls Int".

Your settings are locked and dimmed in the Test dialog: the roller can't change the difficulty, your other settings, the characteristic the Test uses, or the roll mode. **Players may change settings** unlocks your other settings and the characteristic, but never the difficulty or the roll mode. The actor's talents and effects still apply, and under 4e so does its Advantage, which the roller can still change. With **Skip dialog**, **Roll** rolls at once, with no dialog. A roll from a character sheet is never locked.

- With **One of them**, one roll makes the Participant Done and disables its other buttons.
- With **All of them**, the row counts the rolls made, such as "Pending, 1 of 2". It shows Done after the last one, made in any order.

The Roll Request shows Complete when every Participant is Done or Excused. A Pending Participant is Excused on its own when its actor is deleted, or when no player owns it any more, and its row says why: "Excused, actor deleted" or "Excused, no owner left". This doesn't apply to an NPC Participant, which no player owned to begin with.

Once a roll is in, the Participant can't roll that Requested Roll again unless a GM resets it. The system's own changes to a roll still count:

- A reroll from the roll card's right-click menu replaces the roll on the card, and the row marks it **Rerolled**. That is a Fortune point (4e Test Rules only), a Dark Deal, or a GM's **Reroll**.
- A Fortune point's +1 SL and a GM's **Edit Test** change the roll card in place, and the card's Outcome and count follow.
- A reroll keeps the roll mode of the roll it replaces, so its Outcome stays exactly as visible as before.

If two owners roll the same Requested Roll for a Participant, the first roll recorded counts. The other owner is told that theirs was not recorded, because another roll answered first. A roll that comes in after the Roll Request stopped waiting for it isn't recorded either, and its roller is told why. That happens when the Participant was Excused or removed, or the Roll Request was Cancelled or its card deleted.

### The Roleplay card for players

With **Roleplay cards for players** on, a player sees a Roll Request as a moment in the scene rather than a ledger, on one sheet of `wfrp4e`'s read-aloud paper, the system's own, without its wax seal. Your note leads, as narration, or "All eyes turn to Amris Emberfell." when there is none. Under `wfrp4e`'s classic chat font, it is set in the system's Caslon Antique. With one character called on, the sheet reads as an illustrated page: the character's token stands at the end of the first line, and your words, then its name in the system's display heading and the Test, wrap round the figure. Its status and **Roll**, for its owners, follow under the token. The card's foot, with its status and count, sits under the sheet, the same as on the Ledger card. GMs, Assistant GMs included, always see the Ledger card.

With several characters called on, none is highlighted. Without a note, the narration names them all: "All eyes turn to Amris Emberfell, Else Sigloben, and Gunnar Hrolfsson." The Test follows once, as a heading, then each character in the order you added them, with the same weight: its token beside its name, with its status and **Roll** for its owners under the name. Every player sees the same card, except that **Roll** shows only on their own characters, and that Private and GM-only Outcomes show as "Rolled" only on them. NPCs stay hidden from players, and the narration never names them. A Roll Request for NPCs alone shows players your note on the paper, or without a note just the Test, over the card's foot.

Each character is shown by its token, whole, as on the scene: the placed token for an unlinked token, else the actor's prototype token, without its dynamic ring, or the actor's portrait when the token uses random images or has none. The words follow a token's own outline where its image is transparent, as the popout tokens of the Starter Set are. Square art with a painted background, or a token stored on another server, such as an S3 bucket, gives the text a straight edge.

The card follows the character to the end, with what the Ledger card would tell the player:

- **Several Requested Rolls.** "Roll one of these" or "Roll all of these" replaces the Test, and each Requested Roll has its own line and its own **Roll**.
- **Rolled.** The Outcome takes the place of **Roll**, marked Rerolled after a reroll. A Reset brings **Roll** back, and the character is Pending again.
- **Excused, or can't roll.** The status says Excused, and why if its actor was deleted or lost its owner. A Requested Roll the character can't make as asked keeps a disabled **Roll**, with the reason.
- **Outcome Visibility.** Sealed, Private and GM-only Outcomes show as "Rolled" where the player may not see them, until the Reveal shows them.
- **Complete or Cancelled.** No **Roll** can be pressed.
- **Keyboard.** Once the character has nothing left to roll, the focus moves to it, as on the Ledger card.

Under `wfrp4e`'s classic chat font, in Foundry's dark theme, the name takes the system's Caslon Antique small caps. With several characters, the Test takes them instead, and each name takes Caslon Pro. In the light theme, or with the classic font off, it falls back to Foundry's heading.

### Outcome Visibility

The Outcome Visibility decides who sees the card, and the roll mode of each roll, Dice Rolls included:

| Outcome Visibility | Who sees the card | Roll mode | Outcomes a player sees on the card |
| --- | --- | --- | --- |
| Public | everyone | Public | every Outcome |
| Sealed | everyone | Private until the Reveal, then Public | those of the rolls it made until the Reveal, then every Outcome |
| Private | the GMs and the Participants' owners | Private | those of the rolls it made |
| GM-only | the GMs and the Participants' owners | Blind | none: its own rows show "Rolled" |

- GMs always see every Outcome. Under Private and Sealed, a player sees "Rolled" for a roll made for its actor by someone else, such as a GM or another owner, as chat shows that roll to the GMs and its roller alone. Under Private and GM-only, a player sees only the status of other players' rows. Under Sealed, until the Reveal, it also sees "Rolled" on those that have rolled. Its count of successes and its totals cover only the Outcomes it may see.
- Under Sealed, the Reveal shows every Outcome to everyone at once, on the card and in chat. It happens when the Roll Request becomes Complete, or earlier when a GM presses **Reveal now**. After it, every roll is public, even one from a Test dialog opened before it, and a roll stays public when Fortune's +1 SL or a GM's Edit Test changes it. A Roll Request cancelled before the Reveal keeps its Outcomes sealed.
- Players never see the row of an NPC Participant, an actor that no player owned when you sent the Roll Request. Its rolls are whispered to the GMs under every Outcome Visibility, so players see only that a GM rolled privately, and the Reveal leaves them hidden. The Roll Request still waits for it: roll for it, from its row or with **Roll for NPCs**, or excuse it.
- The roller can't change that roll mode in the Test dialog, even under **Players may change settings**.
- This hiding happens only in Foundry's interface. Foundry sends every chat message, whispered or blind, to every connected client, so a player who opens the browser console can read any Outcome.

### The GM's buttons on the card

As GM, you also see buttons that players never see:

- **Remind**, on each Pending row, notifies the Participant's connected owners again, with the sound of a new Roll Request. When none of its owners is connected, the row reads **Offline** instead, until one of them connects. **Remind all**, under the summary, reminds every Pending Participant at once. An NPC Participant's row has no **Remind**, since it is yours to roll.
- **Excuse**, on each Pending row, stops waiting for that Participant. Its row shows Excused and its buttons are disabled.
- **Reset**, beside each roll made, takes that roll off the Roll Request. Its **Roll** button works again, its owners are notified as for a new Roll Request, and the next roll is recorded. The old roll card stays in chat. A Reset reopens a Complete Roll Request. It isn't offered on Excused rows or Cancelled cards.
- **Roll for NPCs**, first under the summary of a card with NPC Participants, rolls for every Pending NPC at once, with no dialog and with your settings. Under **All of them**, each NPC makes every Requested Roll it hasn't made yet. Under **One of them**, it makes the first one it can. A Test of any weapon, trait, spell or prayer uses the first one the NPC's **Roll** would offer, so nothing asks you to pick: to choose, press that NPC's **Roll** instead. Each roll is recorded as if made from its **Roll** button, and whispered to the GMs as every NPC roll is. The button is disabled once no NPC is Pending.
- **Edit**, under the summary while the Roll Request is Open, opens it in the composer. Add or remove Participants, or change the note or the Outcome Visibility, then press **Save changes**. An added Participant gets a row, and its owners see the card and are notified. A removed one leaves the card, Outcomes included. A new Outcome Visibility applies only to rolls not made yet: Outcomes already in stay shown or hidden as before. The Requested Rolls, the Completion Rule and the three options can change only until the first roll is in, and changing them checks the Participants again. After that, cancel the Roll Request and duplicate it. A Test dialog that is already open keeps the settings and roll mode it opened with.
- **Duplicate** opens a new composer filled from the card, Participants, Requested Rolls and options included, ready to send as a new Roll Request. It works on Complete and Cancelled cards too.
- **Reveal now**, under the summary of an Open Sealed Roll Request once a roll is in, reveals it without waiting for it to be Complete. Like Foundry's **Reveal to Everyone**, it acts at once.
- **Cancel Roll Request**, at the bottom of the card, ends the Roll Request after you confirm. The card shows Cancelled, keeps the Outcomes already in, marks the rows it still waited for Cancelled, and disables every button but **Duplicate**. A roll made after that, such as from a Test dialog that was already open, still posts its roll card but is not recorded on the Roll Request.

### The Roll Requests window and Drafts

To see every Open Roll Request at once, press **Manage Roll Requests** in the token controls, next to **Ask for Rolls**. The **Roll Requests** window shows each one as its card, with the same buttons, followed by how many Participants are Done, such as "1 of 2 Done", and **Show in chat**, which opens the chat log at that card. The list follows each roll and change as it happens, and survives a reload since it is read from the cards. A Roll Request leaves it once Complete or Cancelled, and comes back if a Reset reopens it. You can bind a key to the window in **Configure Controls**; it has none by default. Since Tab can't reach the token controls from the canvas, the key is the way in from the keyboard: it opens the window, or puts the focus back where it was in it, such as after you save an edit.

To prepare a Roll Request for later, such as before the session, press **Save as Draft** in the composer instead of **Send**. The Draft waits under **Drafts** in the **Roll Requests** window. Each GM sees only their own Drafts there, and they are kept across reloads and browsers.

- **Open** fills a composer with the Draft. Change it, then press **Save as Draft** again to update it, or **Send**.
- **Send**, in the window, sends the Draft as it is.
- **Delete** removes it after you confirm.

A sent Draft becomes a normal Roll Request and leaves the list. Opening or sending a Draft checks its Participants again: one whose actor was deleted leaves it. A Draft left without Participants can't be sent until you open it and add some. Like whispers, Drafts are hidden in Foundry's interface only: Foundry sends each GM's Drafts to every connected client.

### Notifications

When a Roll Request asks one of your characters to roll, a notification names the character and the Tests, and a sound plays. A GM's reminder does the same, and its notification says it is a reminder. To turn the sound off, untick **Sound on new Prompt** in **Configure Settings**, under **Ask for Rolls**. Each player sets it for their own browser. If you connect while a Roll Request still waits on one of your characters, one notification lists them, without a sound. As GM, you are notified when a Roll Request becomes Complete.

### With no GM, or several

Players can roll while no GM is connected. Their rolls show on the card once a GM connects, and the card's **Roll** buttons don't update until then. With several GMs connected, one GM's client records every roll and applies the other GMs' buttons and edits, so each roll is recorded once. If that GM leaves, the next GM catches up. It works under both the 4e and 5e Test Rules of the `wfrp4e` system.

## Configuration

| Setting | Where | Default |
| --- | --- | --- |
| **Open the composer**, a key for GMs | **Configure Controls**, under **Ask for Rolls** | none |
| **Open the Roll Requests window**, a key for GMs | **Configure Controls**, under **Ask for Rolls** | none |
| **Sound on new Prompt**, for each player's own browser | **Configure Settings**, under **Ask for Rolls** | on |
| **Roleplay cards for players**, a world setting only GMs can change | **Configure Settings**, under **Ask for Rolls** | off |

Changing **Roleplay cards for players** redraws the cards already in every player's chat log.

## Accessibility

The module aims at WCAG 2.2 AA in both of Foundry's themes.

- **Keyboard.** Everything works from the keyboard. On the canvas, Tab cycles the tokens instead of moving the focus, so bind keys to the composer and the **Roll Requests** window in **Configure Controls**: they are a GM's way in. Players reach a card from Foundry's chat input: press Shift+C (twice, the first time after a reload), then Shift+Tab back to the card. On a card, Tab moves between the buttons, and Space or Enter presses one. Windows and dialogs keep Tab inside them, and give the focus back to what opened them once they close. After a roll, the focus moves to the next button to press, or else to your row on the card.
- **Screen readers.** Every control is a labelled button or field, and the module's notifications are read aloud. After your roll, the focus on your row lets a screen reader read its Outcome.
- **Colour.** Every status shows as an icon and text, never as colour alone.
- **Motion.** When your system asks for reduced motion, the module's windows and dialogs close, minimize and maximize without animation.

## Compatibility

- Foundry VTT: 14
- System: WFRP4e

This scope is defined in `src/module.json`.

## Development

Built with TypeScript, Vite, and Bun.

You need Bun (version in `package.json`, under `packageManager`) and Node.js (version in `.node-version`).

```bash
bun install       # install dependencies
bun run build     # type-check, then build into dist/
bun run watch     # rebuild on change
bun run test      # Vitest in watch mode (bun run test:run for a single run)
bun run test:coverage  # one run, with a coverage report
bun run deploy    # install dist/ into Foundry VTT
```

Before the first deploy, copy `.env.template` to `.env`. `bun run deploy` reads `FOUNDRY_INSTALL_PATH` from it. Set it to the directory that contains Foundry's `Data` folder:

- Portable install: the directory you extracted Foundry into.
- Standard install: the user data directory.

Run `bun run build` before deploying. If the module is already installed there, `bun run deploy` asks before deleting and replacing it.

## License

[MIT](LICENSE).
