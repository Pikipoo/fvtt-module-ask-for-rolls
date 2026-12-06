# Ask for Rolls v1

**Status:** ready-for-agent

Decisions agreed in grilling sessions on 2026-12-03 and 2026-12-04 and approved on 2026-12-04. Terms are defined in `GLOSSARY.md`; the storage decision is ADR-0001. Built one ticket at a time from `issues/`.

## Problem Statement

A GM running Warhammer Fantasy Roleplay in Foundry VTT 14 often needs several characters to roll at once: a Perception Test for the party, a Cool Test after a fright, a Dice Roll for initiative. Today the GM asks over voice and then asks again who has rolled. Rolls get missed, made twice or made with the wrong difficulty. There is no single place to see who still owes a roll and how the rolls came out.

Players lose track too. A player looking at another tab or window misses the request. Nothing stops a player from changing the difficulty the GM set or rolling in public when the GM wanted the Outcome hidden.

The predecessor, Ask A Roll v0.2.0, kept its tracking in the GM's memory, so a reload or a disconnect lost it. Other modules either re-implement the system's roll dialogs, which breaks Fortune, Dark Deal, Add SL and opposed Tests, or don't support both 4e and 5e Test Rules.

## Solution

The GM composes a Roll Request: the Participants, one or more Requested Rolls with the system's own settings, a Completion Rule, and an Outcome Visibility. Sending it posts one chat card. Each Responder rolls from the card's Prompt through the system's own dialog, pre-filled and, by default, locked to the GM's settings. The roll produces the system's normal roll card, so rerolls, Add SL, targets and opposed Tests work as they do without the module.

The active GM's client records every Response on the card. The card is a chat message that stores its own state (ADR-0001), so reloads, disconnects and late joins lose nothing. The card shows the Summary: each Participant's status and Outcome, as far as the Outcome Visibility allows, and a tally. While the Roll Request is Open, the GM can excuse, reset, remind, reveal, cancel or duplicate it from the card, or from a Manager window that lists every Open Roll Request and Draft.

Everything works under 4e and 5e Test Rules, looks native to Foundry and `wfrp4e`, is fully localized (English only for now) and meets WCAG 2.2 AA.

## User Stories

### Opening the composer

1. As a GM, I want a button in the token controls that opens the composer, so that I can ask for a roll without leaving the scene.
2. As a GM, I want to bind a key to the composer in Configure Controls, unbound by default, so that I can ask for a roll without reaching for the mouse.
3. As a GM, I want a token HUD button that opens the composer with that token, or with every selected token, so that I can ask the character in front of me.
4. As a GM, I want the composer to start with the selected tokens, or else with every player's assigned character, so that the usual party is already filled in.
5. As a GM, I want to add any actor by hand and remove any Participant, so that I ask exactly the characters the scene needs.
6. As a GM, I want the composer to remember my last choices apart from the Participants, so that a repeated request takes a few keystrokes.
7. As a GM, I want focus to start on the first Requested Roll, so that the common case is: open, pick the Test, Send.

### Choosing the Requested Rolls

8. As a GM, I want to ask for a Characteristic Test, so that I can call for a plain characteristic roll.
9. As a GM, I want to ask for a Skill Test chosen from the Participants' skills, specialisations included, and the compendium skills, so that I never ask for a skill the system cannot resolve.
10. As a GM, I want to ask for a Weapon Test by kind (melee or ranged), so that each Responder uses the weapon their character holds.
11. As a GM asking a single Participant, I want to ask for one specific weapon, trait, spell or prayer, so that I can call for exactly the roll the scene needs.
12. As a GM, I want to ask for a Trait Test by kind (any rollable trait) or one trait, so that creatures and characters with traits can be asked too.
13. As a GM, I want to ask for a Cast, Channelling or Prayer Test by kind or by one spell, wind or prayer, as the Test Rules allow, so that magic and faith can be called for like any other Test.
14. As a GM, I want to ask for a Dice Roll with a formula such as `1d10` and a label, with an inline error when Foundry cannot parse the formula, so that I can ask for rolls that are not Tests.
15. As a GM, I want to add several Requested Rolls with the Completion Rule *any*, so that each Participant can choose one of them, such as Climb or Athletics.
16. As a GM, I want the Completion Rule *all*, so that each Participant must make every Requested Roll, in any order.
17. As a GM, I want the any-or-all choice to appear only once there are two or more Requested Rolls, so that the common case stays uncluttered.

### Settings and options

18. As a GM, I want to set, per Requested Roll, the fields the system's dialog offers under the world's Test Rules, so that the Test is set up as I would set it at the table. Under 4e these are difficulty, modifier, SL bonus and success bonus. Under 5e they are difficulty, SL, advantage and disadvantage.
19. As a GM, I want those settings to be the same for every Participant, so that the request is fair and easy to read.
20. As a GM, I want Responders unable to change the difficulty, nor my other settings by default, so that the roll is the one I asked for.
21. As a GM, I want the option "Players may change settings", so that I can let Responders apply their own modifiers when that suits the scene.
22. As a GM, I want the option "Skip dialog", so that a quick roll happens in one click.
23. As a GM, I want the option "Allow untrained", off by default, so that I decide whether advanced skills a character lacks can be rolled.
24. As a GM, I want to add an optional note shown on the card, so that I can say why the roll is asked for.
25. As a GM, I want to choose the Outcome Visibility (Public, Sealed, Private or GM-only), so that I control who learns how the rolls went.

### Checking before sending

26. As a GM, I want every Requested Roll a Participant cannot make marked on its row, with the reason, so that I can fix the request before it reaches the table. The reasons are an untrained advanced skill while "Allow untrained" is off, no ranged weapon, no spells, no prayers, and no rollable trait.
27. As a GM, I want untrained-but-allowed rolls marked as such ("untrained, rolls Int"), so that I know who rolls at a disadvantage.
28. As a GM, I want those marks to update live as I change the Requested Rolls or options, so that what I see always matches what I will send.
29. As a GM, I want a warning on a Participant with nothing it can roll, so that I do not wait for a roll that cannot come.
30. As a GM, I want such a Participant to start Excused, with the reason shown, if I send anyway, so that the Roll Request can still become Complete.
31. As a GM, I want the Send button to name the number of Participants, as in "Send to 4 Participants", so that I know who I am asking.
32. As a GM, I want Send disabled when there are no Participants, with a hint on how to add some, so that I cannot send an empty Roll Request.
33. As a GM, I want Enter in a field never to send by accident, so that a half-composed Roll Request does not reach the table.

### Drafts

34. As a GM, I want to save a Roll Request as a Draft, so that I can prepare rolls before the session.
35. As a GM, I want my Drafts seen only by me, so that my preparation stays private.
36. As a GM, I want to open a Draft in the composer, then send it or delete it, so that prepared rolls go out when the scene arrives.

### Receiving a Prompt

37. As a Player, I want a notification when a Prompt arrives for a character I own, so that I notice it even while looking elsewhere.
38. As a Player, I want a sound with that notification, so that I notice it while in another window.
39. As a Player, I want a client setting "Sound on new Prompt" to turn the sound off, so that it does not disturb me.
40. As a Player who connects while owning a Pending Participant, I want one notification, so that I learn a roll is waiting without being nagged.
41. As a Player, I want a button per Requested Roll I may roll for each character I own, so that I can roll in one click.

### Rolling

42. As a Responder, I want the button to open the system's own dialog with the GM's settings, so that the roll works exactly as the system makes it work.
43. As a Responder, I want targets, ammunition, effects, talents and opposed Tests to behave as if the module were not there, so that nothing I rely on breaks.
44. As a Responder, I want to pick the weapon, trait, spell or prayer when the GM asked for a kind, so that I roll with what my character actually uses.
45. As a Responder, I want "Skip dialog" Requested Rolls to roll at once, so that quick rolls stay quick.
46. As a Responder, I want closing the dialog to record nothing, so that I can back out of a roll.
47. As a Responder, I want untrained options marked ("Lore (Magic): untrained, rolls Int"), and disabled with the reason when they are not allowed, so that I understand my choices.
48. As a Responder, I want the button disabled once my Response is recorded, so that I cannot roll the same Requested Roll twice by mistake.
49. As a Responder, I want to spend Fortune, use a Dark Deal or accept a GM reroll from the roll card's context menu, with the new roll replacing my Response and marked as rerolled, so that the system's rerolls keep working.
50. As a Responder, I want "Add SL" and GM edits to the roll card to update the Summary, so that the card always shows the final Outcome.
51. As a Responder, I want to be told when my roll was not recorded, because another owner answered first or my button was out of date, so that I am not left guessing.
52. As a Responder under Sealed Outcome Visibility, I want to see my own Outcome before the Reveal, so that I can still decide whether to spend Fortune.

### Seeing Outcomes

53. As a GM, I want Public Outcome Visibility, with the card and roll cards seen by everyone, so that open rolls stay open.
54. As a GM, I want Sealed Outcome Visibility, with each Outcome seen only by its Responder and the GMs until the Reveal, so that players cannot adjust their plans to each other's rolls.
55. As a GM, I want a Sealed Roll Request to reveal itself when it becomes Complete, so that I don't have to remember to reveal it.
56. As a GM, I want to Reveal a Sealed Roll Request early, so that I can share the Outcomes when the story needs them.
57. As a GM, I want Private Outcome Visibility, with the Outcomes seen by the Responder and the GMs only, so that a character's secret stays between us.
58. As a GM, I want GM-only Outcome Visibility, with the roll made blind, so that only the GMs see how it went.
59. As a GM, I want the Outcome Visibility enforced, with Responders unable to change the roll mode in the dialog, so that I don't rely on players' discipline.
60. As a Player, I want to see each Participant's status, and its Outcome only where the Outcome Visibility allows, so that I know who still has to roll.
61. As a Player, I want other Participants' Outcomes shown as "rolled" while Sealed, so that I know they answered without learning how.
62. As a GM, I want players never to see rows for Participants no player owns, so that my NPCs stay hidden.

### Tracking

63. As a GM, I want one card per Roll Request with a row per Participant showing Pending, Done or Excused and its Outcome, so that I know where things stand without asking.
64. As a GM, I want a tally such as "3 of 4 succeeded" for Tests, or the totals for Dice Rolls, so that I can read the Summary at a glance.
65. As a GM, I want the Roll Request to become Complete when every Participant is Done or Excused, and to be notified, so that I can move on.
66. As a GM, I want the card to survive reloads, disconnects and late joins, so that tracking is never lost.
67. As a GM, I want rolls made while no GM was online recorded when a GM connects, so that players can roll even while I reload.
68. As a GM, I want each Response recorded exactly once with several GMs online, so that Assistant GMs don't cause duplicates.
69. As a GM, I want the first Response to win when two owners roll for the same Participant, so that the Summary has one answer per Requested Roll.
70. As a GM, I want Participants whose owners are all offline marked on my card, so that I know who cannot answer right now.
71. As a GM, I want a Participant whose actor is deleted, or whose last owner is gone, Excused with the reason shown, so that the Roll Request does not hang.

### Managing an Open Roll Request

72. As a GM, I want to roll for any Participant from its row, so that I can cover an absent player.
73. As a GM, I want "Roll for NPCs", which rolls every Pending Participant no player owns with the dialog skipped, so that NPC rolls take one click.
74. As a GM, I want to remind one Pending Participant or all of them, with the same notification and sound for connected owners, so that I don't have to call out names.
75. As a GM, I want to Excuse a Participant, so that I stop waiting for it.
76. As a GM, I want to Reset a Response, so that a Participant can roll that Requested Roll again.
77. As a GM, I want to add or remove Participants while the Roll Request is Open, so that latecomers can join the roll.
78. As a GM, I want to change the note or the Outcome Visibility while Open, applying only to Responses not yet made, so that I can adjust without breaking what was rolled.
79. As a GM, I want to change the Requested Rolls and their settings until the first Response, so that I can fix a mistake before it matters.
80. As a GM, I want to Cancel a Roll Request, keeping existing Responses, disabling every button and marking the card as cancelled, so that the record stays honest.
81. As a GM, I want to Duplicate a Roll Request into the composer, everything pre-filled including the Participants, so that I can re-ask or correct a request after its first Response.
82. As a GM, I want deleting the card to delete the Roll Request, so that cleaning chat cleans everything.
83. As a GM, I want a Manager window listing Open Roll Requests and my Drafts, so that I can find and act on any of them.
84. As a GM, I want to jump from the Manager window to a card, and use the lifecycle actions there, so that I don't scroll the chat log.
85. As an Assistant GM, I want every GM tool, so that I can run the rolls when the GM is busy.

### Rules, look and access

86. As a GM, I want everything to work the same under 4e and 5e Test Rules, so that switching editions does not break my table.
87. As a GM, I want the module's windows to use Foundry's standard styles and the card to use the `wfrp4e` chat-card look in light and dark themes, so that it feels part of the game.
88. As a keyboard user, I want to compose, send, roll, remind, excuse, cancel and manage from the keyboard alone, so that I never need the mouse.
89. As a screen-reader user, I want every control to be a real, labelled button or input, each Remove button naming its actor, so that I know what each control does.
90. As a user who cannot rely on colour, I want every status shown as icon and text, so that I can read it.
91. As a user sensitive to motion, I want the module to respect reduced-motion settings, so that it does not make me unwell.
92. As a translator, I want every string to go through localization, so that the module can be translated.

## Implementation Decisions

### Architecture

- **The card is the record (ADR-0001).** A Roll Request is one chat message whose flags store its state: Participants, Requested Rolls, settings, options, Outcome Visibility, lifecycle status, and per Participant and Requested Roll a link to the answering roll message. The card never stores Outcomes; it reads them from the linked roll messages when it renders.
- **Only the active GM writes.** Players can update only messages they own, so `game.users.activeGM` alone writes to cards. It records a Response when a roll message carrying a Roll Request's mark is created or updated. On connecting it catches up from the marked messages. Other GM clients never write.
- **The system owns the roll.** The module never re-implements a `wfrp4e` dialog, roll card or reroll. It calls the actor's own setup methods for characteristic, skill, weapon, trait, cast, channelling and prayer Tests. These choose the dialog and Test class for the world's Test Rules.
- **The mark.** Each setup call passes the card id and Requested Roll id in the Test context's flags under the module id. The system stores the context on the roll message, so the mark rides along on the roll message and its rerolls. A Dice Roll posts its own roll message carrying the same mark.
- **Rerolls and edits.** A system reroll posts a new message with the mark, and the recorder replaces the Response with it, marked as rerolled. Add SL and GM edits update the same message, so the card follows on re-render with no write.
- **First Response wins.** A marked roll that arrives for a Requested Roll already answered, and is not a reroll of that answer, is not recorded. The Responder is told.

### Modules

- **Roll Request rules** (new, pure, the one deep module). It takes the card's stored state and an event and returns the new state:
  - the events are: Response recorded, Response rerolled, Excuse, Reset, Participant added or removed, edit, Cancel, Reveal, owner lost and actor deleted;
  - given a viewer (a GM, or a player with the actors they own), it returns what that viewer sees: the rows, statuses, Outcomes or "rolled", which buttons are enabled, the tally and the Roll Request's status;
  - it also answers eligibility, the untrained and cannot-roll checks, from a plain snapshot of an actor's skills, weapons, traits, spells and prayers;
  - it holds the Completion Rules, the lifecycle, first-Response-wins, the Sealed auto-Reveal on Complete, the edit-until-first-Response rule and the visibility mapping;
  - it never touches `game`, documents or the DOM.
- **Card**: renders the rules module's view for the current user in the chat log, and turns button presses into Prompt launches or GM actions.
- **Recorder**: runs on the active GM's client only. It listens for creation and updates of marked roll messages and for actor deletion and ownership changes. It feeds events to the rules module and writes the new state to the card. It catches up on connect.
- **Roll launcher**: maps a Requested Roll to the setup call, with the GM's settings as the dialog's initial fields, "Skip dialog" as the skip flag, the mark, and the roll mode derived from the Outcome Visibility.
- **Dialog lock**: recognises a requested dialog from the system's create-dialog hook. In its render, it disables the difficulty and roll-mode fields, and the GM's other fields unless "Players may change settings" is on.
- **Composer**: an ApplicationV2 window with Handlebars. It follows the confirmed "Two panes" direction in the impeccable composer brief: Participants on the left, the Requested Rolls, options, Outcome Visibility and note on the right, and Save as Draft and Send in the footer.
- **Manager window**: lists Open Roll Requests and Drafts, with jump-to-card and the lifecycle actions. Opened from the token controls next to the composer.
- **Drafts store**: Drafts live outside chat until sent. Each is seen only by the GM who saved it. Keep the storage choice cheap to change, since sharing Drafts between GMs may come later.
- **Notifications**: clients react to card creation and updates, such as a reminder timestamp written on the card, so no socket channel is needed. This is unverified until ticket 15.

### Outcome Visibility mapping

| Outcome Visibility | Card seen by | Roll messages |
| --- | --- | --- |
| Public | everyone | public |
| Sealed | everyone | private (`gm`) until the Reveal, then public |
| Private | GMs and the Participants' owners | private (`gm`) |
| GM-only | GMs and the Participants' owners | blind |

- An NPC Participant's roll messages are whispered to the GMs (`gmroll`) under every Outcome Visibility, and the Reveal leaves them hidden: only GMs see its row (story 62). Only GMs roll for an NPC, so a blind roll would hide nothing more from the players.
- The dialog's roll-mode select uses the legacy keys `publicroll`, `gmroll` and `blindroll`. Foundry 14 maps them to the message modes `public`, `gm` and `blind`.
- A Reveal updates each roll message's whisper and blind fields **and** the roll mode stored in its Test, because re-rendering a Test card reapplies the stored mode.
- Changing the Outcome Visibility of an Open Roll Request applies only to Responses not yet made.

### Lifecycle

- Roll Request: Draft, Open, then Complete (every Participant Done or Excused) or Cancelled.
- Participant: Pending, Done or Excused.
- The Requested Rolls and their settings can change only until the first Response. After that the GM cancels and duplicates.
- Cancelling keeps existing Responses, disables every button and marks the card as cancelled.

### Skills and weapons

- The skill list offers only the Participants' skills, specialisations included, and the compendium skills. Free text is refused, because an unknown skill name makes the system throw, and the 5e dialog then fails.
- A Participant without a basic skill rolls the skill's characteristic, as the system does.
- Every actor has the built-in Unarmed weapon in both editions, so a melee Weapon Test is always possible. Ranged can be impossible.
- Under 5e, a modifier becomes SL at ±10 per SL, as the system's dialog does.

### Settings and look

- Settings: a key binding for the composer and one for the Manager window, both unbound by default, and the client setting "Sound on new Prompt". There are no world settings.
- Windows use Foundry's standard window and form styles. The card uses the `wfrp4e` chat-card and chat-button look. Both follow Foundry's light and dark themes. Module CSS covers only layout and status markers, with no fonts or palette of its own. Status colours come from Foundry's level-success, level-warning and level-error variables.
- Build the UI with the `impeccable` skill.
- WCAG 2.2 AA for everything the module draws. Every string is localized; English only.

## Testing Decisions

- **What a good test is.** It drives a seam's public interface and asserts on behaviour a user would notice, never on internals. Test names read as behaviour sentences, as in the existing script tests ("leaves other modules alone").
- **Seam 1: Roll Request rules, in Vitest.** Every rule goes through the rules module's interface: build a state, apply events, assert on the view for a GM and for players. The module never touches `game`, so these tests mock nothing. They cover:
  - the Completion Rules;
  - Participant and Roll Request status and the lifecycle;
  - first-Response-wins and rerolls;
  - Excuse, Reset, Cancel and Reveal, including the auto-Reveal on Complete;
  - the edit-until-first-Response rule;
  - what each viewer sees under each Outcome Visibility, NPC rows included;
  - the tally;
  - eligibility, the untrained and cannot-roll checks, from actor snapshots.
- **Seam 2: the live world, in Playwright.** Everything that needs `game`, hooks, documents or the DOM is tested live in `fvtt-dev-world-1`, following the feature-test steps in `docs/agents/foundry-control.md`:
  - take a baseline of document counts;
  - act through the module's own UI;
  - assert on documents and DOM in each client;
  - delete what the test created, all of it named with the `[ask-for-rolls-test]` prefix;
  - compare with the baseline.
  - The GM stays in the default context. Players join in isolated contexts as `Player1`, `Player2` or `Player3`.
- Live tests cover:
  - the composer;
  - the system dialog opening with the GM's settings, and the lock holding;
  - the mark surviving on roll messages and rerolls;
  - active-GM recording and catch-up;
  - visibility on real messages in each client;
  - notifications;
  - keyboard use.
- **Both Test Rules.** Each slice is played under 4e and 5e Test Rules before release. The user approved switching the world's Test Rules to 5e and back for this work (2026-12-04).
- **No third seam.** Foundry code is not mocked in Vitest. Glue between the two seams, the card, recorder, launcher and dialog lock, stays thin and is covered live.
- **Prior art:** the Vitest tests of the build and deploy scripts, and the smoke, feature and chat tests in `docs/agents/foundry-control.md`.
- Every ticket ends with `bun run test:run` and `bun run build` passing, and a deploy followed by the smoke test.

## Out of Scope

- Corruption, Fear and Terror Tests. The system's own cards already prompt for them.
- Extended Tests, income, and vehicle crew Tests.
- Opposed Tests between Participants. Opposed Tests against targets still work, through the system.
- Presets, secret GM rolls for everyone, and group pass-or-fail rules.
- Mixing *any* and *all* within one Roll Request.
- A macro API and sidebar menu entries.
- World settings.
- Sharing Drafts between GMs. Drafts may become shared later, so keep that change cheap.
- Languages other than English. Strings are localized, but only English ships.
- Systems other than `wfrp4e`, and Foundry versions other than 14.

## Further Notes

### Facts this design rests on

These were read in the installed code of Foundry 14.371, `wfrp4e` 10.2.1 and `warhammer-lib` 3.5.2. The citations are pinned to those versions. **[source]** means read but not observed in a live world. **[unverified]** means not yet read or observed.

| Fact | Evidence |
| --- | --- |
| WFRP 5e is not a separate system: the `wfrp4e` package runs both, chosen by the world setting `editionSettings.tests` | `system.json` title; `wfrp4e.js:24720-24745` [source] |
| `setupCharacteristic`, `setupSkill`, `setupWeapon`, `setupTrait`, `setupCast`, `setupChannell`, `setupChannelling` and `setupPrayer` pick the dialog and Test class for the active Test Rules | `wfrp4e.js:21710-21757`, `21877-22000` [source] |
| Dialog fields: 4e has difficulty, modifier, SL bonus, success bonus; 5e has difficulty, SL, advantage, disadvantage. 5e turns a modifier into SL at ±10 per SL. Both have a roll mode select | `wfrp4e.js:20375-20383`, `19036-19075`; `templates/dialog/type/default-dialog.hbs` [source] |
| Values passed in `context.fields` become the dialog's initial fields; `context.skipDialog` rolls without showing it | `warhammer-lib.js:6039-6066`, `14663-14680` [source] |
| Every roll dialog fires the hook `wfrp4e:createRollDialog` when it is built | `warhammer-lib.js:14682` [source] |
| A Test's `context`, including `context.flags`, is stored on its chat message (4e under `system.testData.preData.options`, 5e under `system.context`), in `ObjectField`s that keep unknown keys | `wfrp4e.js:7863-7915`, `11621-11680`, `8784-8789`, `12340-12346`; `warhammer-lib.js` `WarhammerTestMessageModel` [source] |
| A reroll (Fortune, Dark Deal, GM) reuses the Test's data and posts a **new** message; "add SL" and edits update the **same** message | `wfrp4e.js:7978-8002`, `12275-12290` [source] |
| Re-rendering a Test card reapplies the roll mode stored in the Test | `wfrp4e.js:8774`, `12332` [source] |
| An unknown skill name falls back to a compendium lookup, which throws when nothing matches; 5e then reads `characteristics[""]` and fails | `wfrp4e.js:19347-19370`, `findSkill` [source] |
| Every actor has the built-in Unarmed weapon in both editions | `wfrp4e.js:10509`, `14194`, `4579-4582` [source] |
| A player can update only messages they own; a GM can update any | Foundry `common/documents/chat-message.mjs:90` [source] |
| A blind roll is evaluated on the roller's client, so the roller's browser holds the Outcome | Test classes roll locally [source] |
| `game.users.activeGM` names one active GM, so only one client records | Foundry `client/documents/collections/users.mjs:70` [source] |

### To confirm live, in the first ticket that needs it

- The mark survives on roll messages and their rerolls (ticket 01).
- The dialog lock holds against the dialog's own recalculation (ticket 03).
- Whether the server withholds a whispered roll message's content from other players' clients. If it doesn't, Private hides Outcomes in the UI but not from a determined player (ticket 09).
- Notifications and reminders work from card updates alone, without a socket (ticket 15).

### Open decisions left to the tickets

- Tickets 01–02: the form "+ Actor…" takes, and the searchable control for skills. Check what Foundry 14 ships first.
- Ticket 13: whether editing the Requested Rolls of an Open Roll Request reuses the composer.
- Ticket 14: testing several GM clients needs an Assistant GM user, and creating users needs the user's go-ahead. `foundry-control.md` forbids a second `Gamemaster` client.
- Ticket 18: where Drafts are stored, and whether saving an opened Draft updates it or creates a new one.

### Prior art

- Reviewed for ideas: Sephral's Roll Requests, Requestor, Monk's TokenBar, WFRP4e GM Toolkit, PF2e Request Rolls and LMRTFY. Sephral's Roll Requests is all rights reserved, so take ideas only, never code. `wfrp4e` and `warhammer-lib` are Apache-2.0; this module is MIT.
- Ask A Roll v0.2.0, this module's predecessor, tracked requests in the GM's memory beside a chat card, and lost them on reload (ADR-0001).

### Slices

One ticket per file in `issues/`, numbered in dependency order. Each ticket's "Blocked by" line holds its edges. A release ships once all of its tickets are done.

| Release | Tickets | Delivers |
| --- | --- | --- |
| 0.4.0 | 01–02 | Characteristic and skill Tests, Public, from the composer to a recorded Response |
| 0.5.0 | 03–08 | Roll settings and locking, *any* and *all*, untrained rules, every Test kind, Dice Rolls |
| 0.6.0 | 09–10 | Private, GM-only, Sealed and Reveal, NPC rows hidden |
| 0.7.0 | 11–13 | Excuse, Cancel, Reset, rerolls, editing and Duplicate |
| 0.8.0 | 14–16 | Catch-up and conflicts, notifications, reminders, offline owners |
| 1.0.0 | 17–21 | Manager window, Drafts, token HUD, remembered choices, Roll for NPCs, accessibility pass |
