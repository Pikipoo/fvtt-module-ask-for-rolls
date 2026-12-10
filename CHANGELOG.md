# Changelog

All notable changes to this project will be documented in this file.

## [v1.1.0] - 2026-12-09

Players can see a Roll Request as a moment in the scene: the Roleplay card, a world setting for GMs.

### Added

- **Roleplay cards for players**, a world setting for GMs, off by default. With it on, a player sees a Roll Request with one Participant as a moment in the scene: the GM's note leads as narration, or "All eyes turn to {name}." without one, then the character called on, with its portrait, its name in the system's display heading, the Test, its status and its **Roll** button for its owners. The card's foot is unchanged. GMs always see the Ledger card. Changing the setting redraws the cards already in every player's chat log.
- The Roleplay card covers every state of its character. With several Requested Rolls, the Completion Rule's wording leads, and each roll has its own line and **Roll** button. Once a roll is made, its Outcome takes the place of **Roll**, marked Rerolled after a reroll, and a Reset brings **Roll** back. Excused characters and rolls a character can't make say why. Sealed, Private and GM-only Outcomes show as rolled until the Reveal, and a Complete or Cancelled card has no **Roll** to press. The focus moves to the character once it has nothing left to roll.
- The Roleplay card draws Roll Requests with several Participants. Every character the player can see has the same weight, in the GM's order: its portrait beside its name, then its status and its Requested Rolls, under the Test they share as a heading, with **Roll** only on the player's own characters. Without a note, "All eyes turn to {names}." names them all in the language's list format, never an NPC. A Roll Request for NPCs alone shows players the note, or the Test, over the card's foot, and one character beside NPCs is highlighted as when it is alone.
- The Roleplay card shows each character as its token, whole, instead of a crop of its portrait: the placed token for an unlinked token, else the actor's prototype token, without its dynamic ring, or the portrait when the token uses random images or has none. The composer keeps the portraits.
- On the Roleplay card, the narration leads a step larger than the text, in the system's Caslon Antique under its classic chat font, on the chat message's own ground, with no background of its own. The Test line breaks evenly, so a difficulty such as "(+20)" doesn't stand alone on a line.
- With one character, the Roleplay card reads as an illustrated page: the character's token, twice the size, stands at the end of the first line, and the narration, its name and the Test wrap round the figure, following the token's own outline where its image is transparent. Its status and **Roll** follow under the token. A token without transparency, or one stored on another server, gives a straight text edge. Beside the token, where the Test line can't break evenly, a no-break space keeps a difficulty such as "(+20)" with its word.

## [v1.0.0] - 2026-12-05

The first release of the rebuilt module: the GM asks players for WFRP Tests and Dice Rolls from a chat card that records every Outcome.

### Added

- A composer for the GM, opened from the token controls or from a key you set in Configure Controls. The GM picks Participants, one or more Tests with their difficulties, and adds an optional note.
- A Roll Request chat card with a Roll button per Participant. Rolls go through the `wfrp4e` system's own dialog and roll card, and the card shows each Participant's status and Outcome, how many succeeded, and when the Roll Request is Complete.
- Skill Tests. Each Requested Roll is a Characteristic Test or a Skill Test. The skill list holds the Participants' skills, specialisations such as Lore (Reikland) included, and the skills in the compendiums and the world's items, so the GM can't ask for a skill the system can't find. A Participant without a basic skill rolls the skill's characteristic, as the system does.
- Untrained rolls, and Participants who can't roll. Under each Participant, the composer marks every Test it can't make as asked, with the reason: an advanced skill it lacks, or a skill the system can't find, such as a homebrew skill on another actor. **Allow untrained** lets it roll a missing advanced skill on the skill's characteristic. A Participant that can't make any of the Tests, or under *all* one of them, reads "Starts Excused". Sent anyway, it starts Excused with the reason on the card, and the Roll Request can still become Complete. On the card, each Test a Participant can't make shows the reason and its Roll button is disabled.
- Weapon Tests. A Requested Roll can ask for a melee attack or a ranged attack, and on **Roll** each roller picks one of the actor's weapons of that kind, Unarmed included for melee. With a single Participant, the GM can name one of its weapons instead. Only equipped weapons count, as on the system's combat tab, except that every weapon of an NPC or a creature does. A Participant with no ranged weapon equipped is marked "no ranged weapon equipped" and handled as one that can't roll. Targets, ammunition and opposed Tests work as from the character sheet.
- Trait, Casting, Channelling and Prayer Tests, built like Weapon Tests. A Requested Roll can ask for any rollable trait, any spell, channelling or any prayer. On **Roll** each roller picks one of the actor's, and one with a single choice rolls it at once. With a single Participant, the GM can name one instead. Channelling follows the Test Rules: for a spell under 4e, petty spells left out, or a wind under 5e. A Participant with none is marked "no rollable trait", "no spells", "nothing to channel" or "no prayers", and one without a named item "doesn't have it". Each is handled as one that can't roll. A trait rolls at the GM's difficulty, not its own, and overcasting works as from the character sheet. The weapon list and these lists share one select in the composer, which Drafts and Duplicate keep.
- The Test dialog's settings in each Requested Roll: the difficulty, plus the modifier, SL bonus and success bonus under the 4e Test Rules, or SL, advantage and disadvantage under 5e. One set under 4e keeps its modifier and SL bonus under 5e, as SL, at 10 to an SL as the system does. They pre-fill the system's dialog and are locked there, the characteristic included. **Players may change settings** unlocks them, but the difficulty and the roll mode are always locked, so the Test and the Outcome Visibility hold. **Skip dialog** rolls at once with the GM's settings, talents and effects included. Rolls from a character sheet are unaffected.
- With several Tests, a Completion Rule: each Participant rolls one of them, or all of them in any order. Each row shows every Outcome, and under *all* its progress, such as "Pending, 1 of 2".
- Dice Rolls. A Requested Roll can be a Dice Roll: a formula, such as `1d10` or `1d10 + @characteristics.ag.bonus`, and an optional label. **Roll** rolls it at once as the Participant, with no dialog, and posts Foundry's dice roll card in the roll mode the Outcome Visibility sets. Its Outcome is the total, neither a success nor a failure: the count of successes covers the Tests, and the card lists each Dice Roll's totals, highest first. The composer marks a formula Foundry can't read and won't send it. Dice Rolls and Tests mix under either Completion Rule.
- Excuse and Cancel, on the card for GMs only. Excusing a Pending Participant stops waiting for it, and excusing the last one makes the Roll Request Complete. Cancelling asks first, then marks the card Cancelled: it keeps the Outcomes already in, marks the rows it still waited for Cancelled, disables every button but Duplicate, and records no later roll.
- Edit and Duplicate, on the card for GMs only. Edit reopens an Open Roll Request in the composer, to add or remove Participants or change the note or the Outcome Visibility. A new Outcome Visibility applies only to rolls not made yet. The Requested Rolls, the Completion Rule and the options can change only until the first roll is in. Duplicate opens a new composer filled from any card, Complete and Cancelled ones included, to send it again.
- Reset and rerolls. A GM can Reset any roll made on the card, so the Participant can roll it again, and the new roll is recorded. A reroll from the system's right-click menu (Fortune, Dark Deal, or a GM's Reroll) replaces the roll on the card, marks it Rerolled, and keeps the Outcome Visibility the roll was made under. Fortune's +1 SL and a GM's Edit Test update the card's Outcome and count.
- A Roll Requests window for GMs, opened from the token controls next to the composer, or from a key you set in Configure Controls. It lists every Open Roll Request as its card, with the card's buttons, how many Participants are Done, and **Show in chat**, which opens the chat log at the card. It updates as rolls and changes come in, a Roll Request leaves it once Complete or Cancelled, and it works from the keyboard alone.
- Drafts. **Save as Draft** in the composer keeps a Roll Request to send later. Each GM's Drafts are listed in their own Roll Requests window. There, **Open** reopens one in the composer to change or send it, **Send** sends it as it is, and **Delete** removes it after confirming. A sent Draft becomes a normal Roll Request and leaves the list. Drafts survive a reload, and other users never see them in Foundry's interface.
- Outcome Visibility in the composer: Public, Sealed, Private or GM-only.
  - Sealed shows the card to everyone, but each roll is Private until the Reveal: a player sees the Outcomes of the rolls it made, and "Rolled" on the other rows. The Reveal shows every Outcome to everyone at once, on the card and in chat. It happens when the Roll Request becomes Complete, or earlier when a GM presses **Reveal now** on the card. Later rolls are public, and a revealed roll stays public when Fortune's +1 SL or a GM's Edit Test changes it.
  - Private and GM-only whisper the card to the GMs and the Participants' owners. The Test dialog is set to a Private or Blind roll, which the roller can't change.
  - Under Private, a player sees the Outcomes of the rolls it made, and "Rolled" for a roll a GM or another owner made for its actor. Under GM-only, it sees only "Rolled" on its own rows. Other players' rows show status only.
  - Players never see NPC Participants' rows, and an NPC's rolls are whispered to the GMs under every Outcome Visibility, even after the Reveal.
  - The hiding is in Foundry's interface only: Foundry sends every chat message to every client.
- Recording when things go wrong:
  - Players can roll while no GM is connected, and their rolls are recorded once a GM connects, or once another GM takes over from one who left.
  - When two owners roll the same Requested Roll for a Participant, the first roll recorded counts, and the other owner is told theirs wasn't. The roller of a roll that the Roll Request no longer waits for, or whose card was deleted, is told too.
  - A Participant whose actor is deleted, or that no player owns any more, is Excused with the reason on its row.
  - With several GMs connected, one GM's client writes every card, so each roll is recorded once.
  - Only a card a GM posted is a Roll Request, and only a roll made by a GM or by an owner of the Participant's actor is recorded, so a player can't post a card of their own or answer for another player's character.
- Notifications. A player gets one, with a sound, when a Roll Request asks one of its characters to roll, and one on connecting while a roll is still awaited. The GM gets one when a Roll Request becomes Complete. The client setting **Sound on new Prompt** turns the sound off.
- Reminders and offline owners, on the card for GMs only. **Remind** on a Pending row notifies that Participant's connected owners again, with the notification sound of a new Roll Request, and **Remind all** reminds every Pending Participant. A Pending row whose owners are all offline is marked **Offline**, and the mark clears when one of them connects.
- An **Ask for Rolls** button on the token HUD, for GMs. It opens the composer with that token, or with every selected token when that token is one of them. With the composer already open, it adds them as Participants.
- Remembered choices. Each **Send** in the composer remembers the GM's Requested Rolls with their settings, the Completion Rule, the options, the Outcome Visibility and the note, and the next composer starts from them with fresh Participants. Each GM's choices are their own and survive a reload. **Save as Draft**, an edit's **Save changes** and **Send** in the Roll Requests window leave them as they were.
- **Roll for NPCs**, on the card for GMs only. One click rolls for every Pending NPC Participant, with no dialog and the GM's settings: under **All of them** each Requested Roll it hasn't made yet, under **One of them** the first one it can make. A Test of any weapon, trait, spell or prayer takes the first one the NPC's **Roll** would offer, instead of asking. Each roll is recorded as one made from the card. The button shows on cards with NPC Participants, and is disabled once none is Pending.
- Accessibility, to WCAG 2.2 AA in both themes:
  - On a card, Tab moves between the buttons and Space presses one, even with the Token layer active, where Foundry's Tab cycles the tokens and Space pauses the game.
  - The composer, the Roll Requests window, the module's dialogs and the system's Test dialog opened from **Roll** keep Tab inside them and take the focus when they open. Used from the keyboard, they give it back to what opened them once they close. The composer's key, or the token HUD's button, puts the focus in a composer already open.
  - When a card redraws, after a roll, an Excuse or a Reset, the keyboard focus stays on it: on the same button, the one that replaced it, the next one to press, or else the Participant's row, which a screen reader reads with its Outcome. A button pressed with the mouse doesn't get the focus back, so Space still pauses the game.
  - **Send** with a formula Foundry can't read takes the focus to that formula.
  - Screen readers read the module's notifications, from a live region of the module's own.
  - With reduced motion requested, the module's windows and dialogs close, minimize and maximize without animation.
  - The composer scrolls when it is taller than its window, as with large text.
- Works under both the 4e and 5e Test Rules.

## [v0.3.0] - 2026-12-03

The module is being rebuilt. This version has no features yet.

### Changed

- **Breaking:** renamed the module from Ask A Roll (`askaroll`) to Ask for Rolls (`ask-for-rolls`). Foundry treats it as a new module: uninstall `askaroll`, then install and enable `ask-for-rolls`.
- **Breaking:** the module now requires Foundry VTT 14.

### Removed

- **Breaking:** all roll-request features, including the WFRP4e support. Roll requests are not implemented yet in the rebuilt module.
