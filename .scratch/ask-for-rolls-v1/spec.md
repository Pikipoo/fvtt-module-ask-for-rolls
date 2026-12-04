# Ask for Rolls v1

Status: approved (2026-12-04)

A GM asks Participants to roll, each Responder rolls from a Prompt in chat, and the GM tracks every Response in one place. Agreed in a grilling session on 2026-12-03 and 2026-12-04. Terms are defined in `GLOSSARY.md`; the storage decision is ADR-0001.

**[source]** means read in the installed code (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2) but not observed. **[unverified]** means not yet read or observed. Nothing here has been tried in a live world.

## Facts this design rests on

| Fact | Evidence |
| --- | --- |
| WFRP 5e is not a separate system: the `wfrp4e` package runs both, chosen by the world setting `editionSettings.tests` | `system.json` title; `wfrp4e.js:24720-24745` [source] |
| `setupCharacteristic`, `setupSkill`, `setupWeapon`, `setupTrait`, `setupCast`, `setupChannell`, `setupChannelling` and `setupPrayer` pick the dialog and Test class for the active Test Rules | `wfrp4e.js:21710-21757`, `21877-22000` [source] |
| Dialog fields: 4e has difficulty, modifier, SL bonus, success bonus; 5e has difficulty, SL, advantage, disadvantage. 5e turns a modifier into SL at ±10 per SL. Both have a roll mode select | `wfrp4e.js:20375-20383`, `19036-19075`; `templates/dialog/type/default-dialog.hbs` [source] |
| Values passed in `context.fields` become the dialog's initial fields; `context.skipDialog` rolls without showing it | `warhammer-lib.js:6039-6066`, `14663-14680` [source] |
| Every roll dialog fires the hook `wfrp4e:createRollDialog` when it is built | `warhammer-lib.js:14682` [source] |
| A Test's `context`, including `context.flags`, is stored on its chat message (4e under `system.testData.preData.options`, 5e under `system.context`), in `ObjectField`s that keep unknown keys | `wfrp4e.js:7863-7915`, `11621-11680`, `8784-8789`, `12340-12346`; `warhammer-lib.js` `WarhammerTestMessageModel` [source] |
| A reroll (Fortune, Dark Deal, GM) reuses the Test's data and posts a **new** message; "add SL" and edits update the **same** message | `wfrp4e.js:7978-8002`, `12275-12290` [source] |
| Re-rendering a Test card reapplies the roll mode stored in the Test, so a Reveal must change that stored mode as well as the message's whisper and blind | `wfrp4e.js:8774`, `12332` [source] |
| An unknown skill name falls back to a compendium lookup, which throws when nothing matches; 5e then reads `characteristics[""]` and fails | `wfrp4e.js:19347-19370`, `findSkill` [source] |
| Every actor has the built-in Unarmed weapon in both editions | `wfrp4e.js:10509`, `14194`, `4579-4582` [source] |
| A player can update only messages they own; a GM can update any | Foundry `common/documents/chat-message.mjs:90` [source] |
| A blind roll is evaluated on the roller's client, so the roller's browser holds the Outcome | Test classes roll locally [source] |
| `game.users.activeGM` names one active GM, so only one client records | Foundry `client/documents/collections/users.mjs:70` [source] |

## Scope

### Requested Rolls

| Kind | Asked as |
| --- | --- |
| Characteristic Test | One characteristic |
| Skill Test | A skill name from the Participants' skills or the compendiums |
| Weapon Test | A kind (melee, ranged) or, for a single Participant, one weapon |
| Trait Test | A kind (any rollable trait) or one trait |
| Cast Test | A kind (any spell) or one spell |
| Channelling Test | A kind or one wind or spell, as the Test Rules allow |
| Prayer Test | A kind (any prayer) or one prayer |
| Dice Roll | A formula such as `1d10` and a label |

A kind lets the Responder pick the item when rolling. Not in v1: Corruption, Fear and Terror (the system's own cards prompt them), extended Tests, income, vehicle crew Tests, opposed Tests between Participants, presets, secret GM rolls for everyone, group pass or fail rules, a macro API, and sidebar menu entries.

### Roll Request

- **Participants**: actors. The composer starts with the selected tokens, or else every player's assigned character. The GM can add or remove any actor by hand.
- **Requested Rolls**: one or more, with one **Completion Rule**: *any* (each Participant rolls one of them) or *all* (each Participant rolls every one, in any order). No mixing.
- **Settings**: per Requested Roll, the fields of the system's dialog for the world's Test Rules. They are the same for every Participant.
- **Locking**: by default the Responder cannot change the difficulty or the GM's fields. The option "Players may change settings" unlocks them. Outcome Visibility is always enforced.
- **Skip dialog**: an option to roll without the system's dialog.
- **Allow untrained**: off by default. When off, advanced skills an actor lacks cannot be rolled.
- **Note**: optional text shown on the card.
- **Outcome Visibility**: Public, Sealed, Private or GM-only (below).

## Behaviour

### Composing (GM)

Opened from a token-controls button, a key set in Configure Controls (none by default), or a token HUD button (which starts with that token, or all selected tokens).

- For each Participant, the composer marks every Requested Roll it cannot make, with the reason: an untrained advanced skill while "Allow untrained" is off, no ranged weapon, no spells, no prayers, no rollable trait.
- A Participant with nothing it can roll is warned about. If the GM sends anyway, it starts **Excused**, with the reason shown.
- The GM can **Send**, or **Save as Draft**.
- The composer remembers each GM's last choices, apart from the Participants.

### The card

There is one chat message per Roll Request, holding a row per Participant (ADR-0001). The card stores links to the roll messages that answer it, never the Outcomes themselves; it reads the Outcomes from those messages when it renders.

| Outcome Visibility | Card seen by | Roll messages |
| --- | --- | --- |
| Public | everyone | public |
| Sealed | everyone | private (`gm`) until the Reveal, then public |
| Private | GMs and the Participants' owners | private (`gm`) |
| GM-only | GMs and the Participants' owners | blind |

- Players never see rows for Participants that no player owns.
- A player sees another Participant's status, and its Outcome only where the Outcome Visibility allows.
- While Sealed, the Responder sees its own Outcome, so it can still spend Fortune; others see "rolled".
- **Summary**: each Participant's status and Outcome, plus a tally such as "3 of 4 succeeded" (Tests) or the totals (Dice Rolls).

### Prompt (Responder)

- A row shows a button per Requested Roll the viewer may roll for that Participant. A GM may roll for anyone.
- Untrained options are marked ("Lore (Magic): untrained, rolls Int"). When not allowed, they are disabled and the reason is shown.
- A click opens the system's own dialog with the GM's settings, or rolls at once with "Skip dialog". Targets, ammunition, effects, talents and opposed Tests behave as if the module were not there.
- Closing the dialog records nothing.
- Once a Response is recorded, that button is disabled until a GM **Resets** it.
- The system's rerolls (right-click on the roll card: Fortune, Dark Deal, GM reroll) replace the Response, which is marked as rerolled. "Add SL" and GM edits change the same message, so the Summary follows them.

### Recording

- Only `game.users.activeGM` writes to cards. It records a Response when a roll message carrying the Roll Request's mark is created or updated.
- When no GM is online, rolls still happen. The next active GM catches up from the marked messages when it connects (ADR-0001).
- **First Response wins.** A Responder whose roll was not recorded, because another owner answered first or the button was out of date, is told so.
- A Participant whose last owner is gone, or whose actor is deleted, is Excused, with the reason shown.

### Lifecycle

- **Roll Request**: Draft, Open, then Complete (every Participant Done or Excused) or Cancelled.
- **Participant**: Pending, Done or Excused.
- While Open, a GM can at any time:
  - add or remove Participants;
  - Excuse a Participant;
  - Reset a Response;
  - change the note or the Outcome Visibility (applies only to Responses not yet made);
  - Reveal a Sealed request early;
  - Cancel;
  - Duplicate into the composer.
- Requested Rolls and their settings can change only until the first Response. After that the GM cancels and duplicates.
- Cancelling keeps existing Responses, disables every button and marks the card as cancelled.
- A Sealed request reveals itself when it becomes Complete.

### Notifications and reminders

- A new Prompt for an actor the user owns brings a notification, and a sound unless the user turned it off.
- A GM can remind one Pending Participant or all of them. Connected owners get the same notification and sound.
- A player who connects while owning a Pending Participant gets the notification once.
- The GM's card marks Participants whose owners are all offline. They stay Pending; the GM can roll for them, Excuse them or wait.
- The GM gets a notification when a Roll Request becomes Complete.

### GM tools

- **Card**: a Roll button on each Pending row, and "Roll for NPCs", which rolls every Pending Participant no player owns, with the dialog skipped.
- **Manager window**: lists Open Roll Requests and Drafts. From it a GM can jump to a card, Send or delete a Draft, and use the lifecycle actions.
- Every GM and Assistant GM can use all of the above.

### Settings

- A key binding to open the composer.
- "Sound on new Prompt", a per-player client setting.
- No world settings.

### Look and accessibility

- Windows use Foundry's standard window and form styles. The card uses the `wfrp4e` chat-card and chat-button look and follows Foundry's light and dark themes. Module CSS covers only layout and status markers: no fonts or palette of its own. Build the UI with the `impeccable` skill.
- WCAG 2.2 AA for everything the module draws:
  - compose, send, roll and manage all work from the keyboard;
  - every control is a real, labelled button or input;
  - status shows as icon and text, never colour alone;
  - motion respects reduced-motion settings.
- Every string goes through localization; English only for now.

## Implementation notes

Starting points from the source, to confirm in the slice that first needs them:

- **Mark**: pass `context.flags["ask-for-rolls"]` with the card and Requested Roll ids into the `setup*` call. It should then ride along on the roll message and its rerolls [source]. A Dice Roll sets the same flag on its own message.
- **Locking**: disable the difficulty and roll mode fields, and the other GM fields while locked, in the dialog's render hook. Use `wfrp4e:createRollDialog` to tell a requested dialog from any other [unverified that the DOM lock holds against the dialog's own recalculation].
- **Visibility**: the dialog uses the legacy keys `publicroll`, `gmroll` and `blindroll`; Foundry 14 maps them to the message modes `public`, `gm` and `blind` [source].
- **Notifications and reminders**: the clients can react to card creation and updates (for example a reminder timestamp on the card), so no socket channel is needed [unverified].
- **Drafts**: they need a home outside chat until sent. A Draft is seen only by the GM who saved it (decided 2026-12-04). Sharing Drafts between GMs may come later, so keep that change cheap.

## Testing

- Vitest covers the pure rules: Completion Rules, status, the tally, visibility mapping and the untrained checks.
- Live tests in `fvtt-dev-world-1` follow `docs/agents/foundry-control.md`. Players are `Player1`, `Player2` and `Player3`. The user approved switching the world's Test Rules to 5e and back for this work (2026-12-04).
- Each slice is played under both Test Rules before release.

## Slices

One ticket per file in `issues/`, numbered in dependency order. Each ticket's "Blocked by" line holds its edges. A release ships once all of its tickets are done.

| Release | Tickets | Delivers |
| --- | --- | --- |
| 0.4.0 | 01–02 | Characteristic and skill Tests, Public, from the composer to a recorded Response |
| 0.5.0 | 03–08 | Roll settings and locking, *any* and *all*, untrained rules, every Test kind, Dice Rolls |
| 0.6.0 | 09–10 | Private, GM-only, Sealed and Reveal, NPC rows hidden |
| 0.7.0 | 11–13 | Excuse, Cancel, Reset, rerolls, editing and Duplicate |
| 0.8.0 | 14–16 | Catch-up and conflicts, notifications, reminders, offline owners |
| 1.0.0 | 17–21 | Manager window, Drafts, token HUD, remembered choices, Roll for NPCs, accessibility pass |
