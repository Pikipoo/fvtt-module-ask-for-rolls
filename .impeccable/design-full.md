---
name: Ask for Rolls
description: Roll Requests for WFRP in Foundry VTT 14, drawn entirely in Foundry's and wfrp4e's own visual language.
colors:
  level-success: "#26b231"
  level-warning: "#ee9b3a"
  level-error: "#ce0707"
  text-secondary-light: "#333333"
  text-secondary-dark: "#e7d1b1"
  bright-fill: "#ee9b3a"
  bright-ink: "#0b0a13"
typography:
  body:
    fontFamily: "Signika, ui-sans-serif, sans-serif"
    fontSize: "0.875rem"
  label:
    fontFamily: "Signika, ui-sans-serif, sans-serif"
    fontSize: "0.75rem"
  card-name:
    fontFamily: "inherit"
    fontWeight: 700
  character-name:
    fontFamily: "inherit"
  character-name-several:
    fontFamily: "inherit"
  narration:
    fontFamily: "inherit"
    fontSize: "1rem"
rounded:
  portrait: "4px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
components:
  button-send:
    backgroundColor: "{colors.bright-fill}"
    textColor: "{colors.bright-ink}"
  participant-portrait:
    rounded: "{rounded.portrait}"
    size: "36px"
  participant-owners:
    textColor: "{colors.text-secondary-light}"
    typography: "{typography.label}"
  participants-pane:
    width: "18rem"
  composer-window:
    width: "780px"
  roleplay-card-scene:
    padding: "{spacing.md}"
  roleplay-card-narration:
    typography: "{typography.narration}"
  roleplay-card-token:
    size: "52px"
  roleplay-card-figure:
    size: "104px"
  roleplay-card-name:
    typography: "{typography.character-name}"
  roleplay-card-name-several:
    typography: "{typography.character-name-several}"
---

# Design System: Ask for Rolls

## Overview

**Creative North Star: "The Quiet Ledger"**

Ask for Rolls keeps a ledger of who has rolled and what came of it. It adds no look of its own. Its surfaces, the GM's composer and Manager windows and the Roll Request chat card, are drawn in the host's visual language: each window is a standard Foundry ApplicationV2 window, and the card is a `wfrp4e` chat card with `wfrp4e` chat buttons. The module's own CSS supplies only order (grids, rows, gaps) and status marks. Fonts, colours and controls come from Foundry and the system, and follow Foundry's light and dark themes.

The mood is unobtrusive, trustworthy and period-faithful. Unobtrusive: the GM uses it mid-scene with voice chat running, so nothing should draw the eye but the state of the request. Trustworthy: every row shows its status as icon plus text, and the ledger is never ambiguous. Period-faithful: the card sits among `wfrp4e`'s Old World chat cards without looking like a guest. A Foundry user who has never seen the module should read any of them without being taught.

The rejected references are Ask A Roll v0.2.0's portrait grid and checkbox grid of every roll, and any colour or font that belongs to the module rather than to Foundry or `wfrp4e`.

**The Roleplay card.** A player may get a second card, the Roleplay card, instead of the Ledger card while the GM's world setting "Roleplay cards for players" is on: a Roll Request read as a moment in the scene, not a ledger. It keeps every rule here. Its character comes from the host alone: the GM's own words on `wfrp4e`'s own read-aloud paper, the characters' tokens, and the system's heading levels, which `wfrp4e`'s classic chat font draws in Caslon Antique small caps for one character, or for the Test line above several, and Caslon Pro for the several names. "The Quiet Ledger" still governs the GM's surfaces, and GMs always get the Ledger card.

**Key Characteristics:**
- No palette and no fonts of its own: every colour and face resolves to a Foundry or `wfrp4e` variable at runtime.
- Status is always shown as icon plus text, and only the icon carries colour.
- Dense rows that scan at a glance, built from CSS Grid with gaps of 4, 8 and 16px.
- Standard Foundry window chrome, form groups, fieldsets and buttons, all unmodified.
- Both of Foundry's themes are first-class: nothing may work in only one.

## Colors

The module defines no colours of its own. The values below are Foundry 14.371's own, recorded so a reader can check contrast. The code always reads them through Foundry's variables, never as literals.

### Primary
- **Foundry Bright Amber** (`bright-fill`, Foundry `--color-warm-1`): the fill of Foundry's `button.bright`, which the module uses for exactly one control, the composer's Send button. Its text is **Foundry Ink** (`bright-ink`, `--color-cool-5`). The module never sets either; `cssClass: "bright"` does.

### Tertiary (status levels)
- **Level Success Green** (`level-success`, `--color-level-success`): the icon of a Done row, a Complete request, and a successful outcome.
- **Level Warning Amber** (`level-warning`, `--color-level-warning`): the icon of a Pending row, an Open request, and an untrained roll that "Allow untrained" lets through.
- **Level Error Red** (`level-error`, `--color-level-error`): the icon of a failed outcome, a Cancelled request, a Requested Roll a Participant can't make, and the composer's error under a formula Foundry can't read.

### Neutral
- **Secondary Text** (`text-secondary-light` in the light theme, `text-secondary-dark` in the dark one; Foundry `--color-text-secondary`): the owner line under each Participant's name. Everything else inherits Foundry's or `wfrp4e`'s primary text colour.

### Named Rules
**The Borrowed Palette Rule.** Every colour in module CSS is a `var(--color-…)` from Foundry. A hex value, an `rgb()` value or a module-defined colour variable in `src/styles/` is a defect. The one exception is the Roleplay card's scene, which draws `wfrp4e`'s own art, its read-aloud paper (`ui/backgrounds/stamp-background.webp`), with its shadow in Foundry's `--color-shadow-dark`: never an image or colour of the module's own.

**The Icon Carries Colour Rule.** A status colour goes on the `<i>` only, never on the text beside it. The text keeps its theme contrast, and the icon is a redundant cue. Level Warning Amber and Level Success Green fall under 3:1 on the card in both themes, down to 1.7:1 and 2.1:1 against the parchment's lightest pixels, which is acceptable only because the text, not the icon, carries the meaning.

## Typography

**Body Font:** Signika (Foundry's `--font-body`, with `ui-sans-serif, sans-serif`)
**Card Font:** inherited from the `wfrp4e` chat log: Signika by default, Caslon under `wfrp4e`'s classic-font chat styling

**Character:** The module sets no family. Windows read in Foundry's Signika. The card inherits whatever `wfrp4e` gives chat messages, so its Caslon headers and body match the system's own Test cards.

### Hierarchy
- **Title** (Foundry's `h3`): the pane headings in the composer ("Participants", "Requested Rolls") and the card title naming the Test, on the Ledger card and above several characters on the Roleplay card.
- **Body** (`--font-size-14`, 0.875rem): rows, labels, controls, note. Set by Foundry, not by the module.
- **Card name** (bold, inherited size): the Participant's name in each card row, so the eye finds the person first. A Draft's first line in the Manager window, what it asks for, is bold for the same reason.
- **Label** (`--font-size-12`, 0.75rem, Secondary Text): the owner line under a Participant, as in "No player owner".
- **Narration** (`--font-size-16`): the GM's note, or "All eyes turn to {names}.", on the Roleplay card's paper. Where `wfrp4e`'s classic chat font sets the names in Caslon (the sidebar chat and the notifications, outside the light theme), it takes the system's `var(--header-font)`, Caslon Antique. Elsewhere, as in the chat popout and the light theme, it keeps the host's face, as the names do.
- **Character name** (the host's `h3`): a character's name on the Roleplay card. In Foundry's dark theme with `wfrp4e`'s classic chat font, the system draws it in Caslon Antique small caps, bold, at 1.7em. In the light theme, or with the classic font off, it is Foundry's `h3`, Signika at `--font-h3-size`. The module only zeroes its margin and clamps it to two lines.
- **Character name, several** (the host's `h4`): each of several characters on the Roleplay card, one step under the Test line's `h3`, so none stands out and the outline skips no level. Under the classic chat font it is Caslon Pro bold at 1.2em, else Foundry's `h4`, Signika at `--font-h4-size`. The same zeroed margin and two-line clamp.

### Named Rules
**The Inherited Type Rule.** Module CSS may set `font-weight` and `font-size: var(--font-size-…)`, never `font-family`. The one exception is the Roleplay card's narration, which takes `wfrp4e`'s `var(--header-font)` where the system's classic chat font sets the names in Caslon, never a face of the module's own.

**The Two-Line Name Rule.** A long Participant name wraps to at most two lines (`line-clamp: 2`, `overflow-wrap: anywhere`). It never truncates to one line and never pushes the Remove button out of its row. The Roleplay card's one character clips its name at two lines instead (`max-block-size: 2lh`, `overflow: clip`), with no ellipsis: `line-clamp` needs a box of its own, which would stand beside the token whole rather than wrap its figure, while `overflow: clip`, unlike `hidden`, lets the name's lines wrap it.

## Layout

**Composer.** A 780px resizable window. Its content is Foundry's `standard-form`, with each stacked label kept on its field rather than in a line as tall as an input, laid out as a two-column grid with an 18rem Participants column, a flexible request column, and a footer across both, separated by 1rem gaps. The footer holds Save as Draft, then Send. The panes are queried as a container (`container-type: inline-size`). Below a container width of 600px they stack in a single column: Participants, then the request, then the footer. Reading order is left pane, right pane, footer, and focus starts on the first Requested Roll. Editing a card opens the same window, titled "Edit Roll Request", and so does opening a Draft, titled "Edit Draft". Once a Response is in, the Requested Rolls, the Completion Rule and the options are disabled under a hint that says why, and focus starts on the Outcome Visibility instead.

**Participant rows.** A three-column grid: a 36px portrait, then the name and owner stacked, then an auto-width Remove button, with 0.5rem gaps and 0.25rem vertical padding. The list scrolls past 24rem and the pane heading shows the count. The add buttons below it wrap and grow to fill the row.

**Requested Roll.** A fieldset holding a two-column grid of stacked form groups with 0.5rem gaps: what to roll on the first row, then the difficulty and the GM's other settings for the world's Test Rules, two by two (4e: modifier, SL bonus, success bonus; 5e: SL, advantage, disadvantage). A Dice Roll has neither: its formula sits beside the kind and its label under them. Under the first row, a line spanning the fieldset holds the error shown when Foundry can't read the formula. The line keeps its space while the formula reads, so the error moves nothing under it. Once there are two or more Requested Rolls, each fieldset's Remove button ends its first row in a third, auto-width column, and the Completion Rule ("Each Participant rolls") follows "Add Requested Roll" as a fieldset of radio boxes, side by side and wrapping.

**Card.** A vertical flex column with 0.5rem gaps: header, rows, summary, then the GM's actions (Roll for NPCs, Remind all, Edit, Duplicate, Reveal now, Cancel) in a wrapping flex row aligned to the end, with 0.5rem gaps. Each row is a two-column grid: the name and status on top, then, for a GM, the Offline mark under the name, then one line per Requested Roll (its label, outcome and Rerolled mark, then its Prompt button and, for a GM, its Reset button), then, for a GM, the Remind and Excuse buttons in a wrapping flex row aligned to the end. Gaps are 0.25rem vertically and 0.5rem horizontally. The summary is a wrapping flex row with the overall status on the left and the tally on the right: the Tests' count, then one line per Dice Roll with its totals, highest first.

**Roleplay card.** A vertical flex column with 0.5rem gaps: the scene, then the Ledger card's summary unchanged. The scene is one sheet of `wfrp4e`'s read-aloud paper, a block holding the narration, 1rem above what follows it, the Test line, 0.5rem above the characters, and the characters; its 1rem edge is the paper's own. The narration is the GM's note, which wraps and is never clamped, or else "All eyes turn to {names}.", naming only the Participants the player sees. With one character the sheet reads as an illustrated page. The character's token, 104px, opens the sheet, floated to the line's end and stepping 0.5rem into the paper's top and end edges; the narration, then the name and the Test ("Perception Test, Hard (-20)"), or with several Requested Rolls the Completion Rule's wording ("Roll one of these"), flow as plain blocks and wrap its figure along the outline its own transparency draws (`shape-outside: var(--token)`, threshold 0.35, a 0.5rem shape margin). The token's URL reaches the style attribute absolute, since a `url()` in a custom property resolves against the stylesheet that reads it, escaped for CSS, since an owner can edit the path, and only from Foundry's own origin (`tokenShape`): Chromium fetches a shape's image under CORS, so another origin's would fail with a console error. A token with no transparency, or one from another origin, gives a straight text edge. Under them, clear of the token, comes a wrapping flex row. That row starts with the status; one Requested Roll's marks and, for its owners, its Prompt join it, while several each take a full line of their own, the roll's label first. Everything after the status or the label keeps to the end of the line, even wrapped: the Prompt, and once the roll is made the Outcome in its place with its Rerolled mark. Gaps are 0.25rem vertically and 0.5rem horizontally in the character's grid and inside a roll's line. The row's own gaps are 0.5rem, so each roll's line reads as one group. The character is an `li` with `tabindex="-1"` and the Participant's uuid, as a Ledger card's row is, so the focus can come to it. The one character's box runs under its token, so its focus ring goes round the sheet instead (`outline: auto`). With several characters, the Test line moves out of them to follow the narration once, as an `h3`, and the characters are a flex column 0.5rem apart. Each is a grid with named areas: a 52px token spanning both rows on the left, then the name, then the status line. At the chat sidebar's width that is two lines a character for one Requested Roll, the status and Prompt on the second, and several rolls still take a line each under the status. With no character to show, there is no list: the narration, if any, and the Test line lead to the summary. With no note and only NPCs to see, there is no narration and so no sheet: the Test line alone leads to the summary. The Test line balances its lines (`text-wrap: balance`) where nothing floats beside it, and beside the token, where no `text-wrap` value keeps a difficulty's "(+20)" with its word, a no-break space does (`keepModifierWithWord`).

**Manager window.** A 400px resizable window titled "Roll Requests", opened from the token controls beside the composer's button. Under the "Open Roll Requests" heading and its count, each Open Roll Request is its card as the GM sees it, closed by a wrapping flex row with its progress ("2 of 4 Done") on the left and "Show in chat" on the right. Entries are 1rem apart, in chat order, with no frame of their own, and the card title steps down to `--font-size-20` under the window's own headings. The content is Foundry's `standard-form`, which puts 1rem between the two sections. Under them, the "Drafts" heading and its count list the GM's Drafts in the order they were first saved. Each Draft is plain lines: what it asks for in bold, as the card's title would name it, then its note if it has one, then a users icon and its Participants. The same wrapping row closes it, with Open, Send and Delete. An empty list shows a Foundry `hint` that says how to fill it. The window grows with the list up to 90% of the screen's height, then scrolls. Focus starts on the first button, and stays in place when the list redraws: on the same control, or else on the first button of its entry or of the entry now in its place. An unbound key opens the window too, and brings the focus back to where it was, since Tab can't reach the token controls from the canvas.

**Spacing rhythm.** Three steps only: `xs` 0.25rem inside rows, `sm` 0.5rem between siblings, `md` 1rem between composer panes, between the Manager window's entries, and for the Roleplay card's paper edge and the space under its narration. Nothing else.

## Elevation & Depth

The module adds no depth. The composer's window frame, shadow and backdrop are Foundry's ApplicationV2 chrome, and the card's frame is `wfrp4e`'s chat message. The module never adds a `box-shadow`, `backdrop-filter` or layered surface, and it shows hierarchy with grid structure and weight alone. The one borrowed layer is the Roleplay card's sheet: `wfrp4e`'s `blockquote.parchment` (wfrp4e.css:4123-4131) without its 62px wax seal, `stamp-background.webp` as a `border-image` sliced at 150 with `fill`, on a 1rem edge rather than the journals' 25px for the chat's width, and the system's `drop-shadow(0 0 3px)` in Foundry's `--color-shadow-dark`. The art loads by a path relative to the module's CSS (`../../systems/wfrp4e/…`), so a route prefix still finds it; should a `wfrp4e` update move it, the sheet loses its paper and the text stays readable. The sheet shows in every theme: Foundry draws the chat log light (`theme-light`), with dark text, in its light theme, its dark theme and with `wfrp4e`'s sidebar theme off.

**The No Extra Layer Rule.** A module element never draws a background, border or shadow of its own. Grouping comes from Foundry's `fieldset` and the host frame. The one exception is the Roleplay card's scene, which draws `wfrp4e`'s read-aloud paper and its drop-shadow as the system's `blockquote.parchment` does, without the wax seal.

## Shapes

All shapes come from the host: Foundry's buttons and inputs, and `wfrp4e`'s chat button, which is a plain 4px-rounded outline in the light theme and a blue gradient with a ridged gold border in the dark one. The module's one shape decision is a gently rounded portrait (4px radius, `object-fit: cover`, no border). It removes the frame Foundry draws on images, so the portrait reads as a face, not a tile: 36px in the composer. The Roleplay card shows a token instead, 52px and whole: `object-fit: contain`, no radius, no border, so a popout figure breaks out of its ring.

## Components

### Buttons
Native, unchanged.
- **Send:** Foundry's `button.bright` in the standard `form-footer` part, with a paper-plane icon. It names its count ("Send to 4 Participants") and is disabled with zero Participants. When editing a card it is "Save changes", with a floppy-disk icon.
- **Save as Draft:** a plain Foundry button with a file-pen icon, before Send in the footer. It is hidden while editing a card, since an edit saves to its card.
- **Add actions:** plain Foundry buttons with a plus icon, wrapping to fill the row under the Participant list. "Add Requested Roll" is one too, under the last Requested Roll.
- **Remove:** a Foundry icon button (`fa-xmark`) whose `aria-label` names the actor and which shows a tooltip. A Requested Roll's Remove is the same button, shown once there are two or more, and its `aria-label` names the roll's number ("Remove Requested Roll 2").
- **Prompt (card):** `wfrp4e`'s `chat-button` with a d10 icon, auto width, and an `aria-label` that names the Test and the Participant. When disabled it drops to 0.5 opacity. The module adds that rule for the light theme only, because `wfrp4e` dims disabled chat buttons only outside it.
- **Excuse (card, GMs only):** the same `chat-button`, beside the Prompt on each Pending row, with a user-slash icon and an `aria-label` naming the Participant.
- **Remind and Remind all (card, GMs only):** the same `chat-button`, with a bell icon. Remind sits before Excuse on each Pending row with a player owner connected, its `aria-label` naming the Participant. Remind all opens the action row under the summary, after Roll for NPCs, while any Participant can be reminded. Both act at once: the owners' clients show the reminder and play the Prompt's sound.
- **Roll for NPCs (card, GMs only):** the same `chat-button`, with the Prompt's d10 icon, leading the action row of a card with NPC Participants. It acts at once: every Pending NPC rolls with no dialog, taking the first item that fits where a Test of an item would ask. Like a Prompt, it is drawn disabled once no NPC is Pending.
- **Edit, Duplicate and Cancel (card, GMs only):** the same `chat-button`, in the action row under the summary. Edit (pen-to-square icon) opens the composer on the card while it is Open. Duplicate (copy icon) opens a new composer filled from the card, Complete and Cancelled cards included. "Cancel Roll Request" (ban icon) asks for confirmation in Foundry's Yes/No dialog because Cancelled is final. In the narrow chat sidebar, Cancel wraps to its own line.
- **Reset (card, GMs only):** the same `chat-button`, with a rotate-left icon, after the Prompt of each Requested Roll a Participant has made. Its `aria-label` names the Test and the Participant. Like Excuse it acts at once.
- **Reveal now (card, GMs only):** the same `chat-button`, with an eye icon, between Duplicate and Cancel while an Open Sealed card hides an Outcome. Like Foundry's own "Reveal to Everyone" it acts at once. In the narrow chat sidebar it wraps to its own line, as Cancel does.
- On the card, Remind, Remind all, Excuse, Reset, Edit, Reveal now and Cancel show only while they can act, so they are never drawn disabled. Only the Prompt and Roll for NPCs are.
- **In the Manager window** the card's buttons act as on the card, but draw as plain Foundry buttons: `wfrp4e` styles `chat-button` only inside the chat log. Beside each card, **Show in chat** (the chat tab's comments icon) opens the chat log at that card.
- **Draft buttons (Manager window):** plain Foundry buttons closing each Draft, whose `aria-label`s name it. **Open** (pen-to-square) fills the composer with the Draft. **Send** (paper-plane) sends it as it stands, and is drawn disabled once the Draft has no Participants left. **Delete** (trash) asks for confirmation in Foundry's Yes/No dialog, because it can't be undone.

### Inputs / Fields
Foundry's `form-group stacked`: the label above a native `select` or `input`. A Requested Roll is a `fieldset` whose `legend` numbers it. The request's options, such as "Skip dialog", are Foundry's `label.checkbox`, side by side and wrapping. Enter in a text field never submits the composer.

In the system's roll dialog, the fields a Roll Request locks are disabled and drop to 0.5 opacity, as `wfrp4e` dims its disabled buttons, because the system draws a disabled field like an enabled one. Under 5e the locked advantage and disadvantage are `aria-disabled` and keep the default cursor.

### Participant Row (signature)
The portrait, then the name and owner line, then Remove. Owner text is Secondary Text at 0.75rem. Under the owner line, at the same size, a Status Mark for each Requested Roll the Participant can't make as asked, named after the roll: "Lore (Magic): Untrained, rolls Int" (triangle-exclamation, Level Warning Amber) while "Allow untrained" lets it roll, or "Lore (Magic): Can't roll, untrained in this advanced skill" (ban, Level Error Red) with the reason. A Participant that can't answer the Roll Request then reads "Starts Excused" (user-slash). A Participant that can make every roll shows no mark. The marks are the card's own and update live as the Requested Rolls and options change.

### Card Row (signature)
Each row of the Ledger card holds the bold name, a status mark (hourglass for Pending, check for Done, user-slash for Excused), for a GM an Offline mark (plug-circle-xmark) under the name of a Pending Participant none of whose owners is connected, an outcome mark per Requested Roll (circle-check for success, circle-xmark for failure, each with its label, or a d6 with a Dice Roll's total, or eye-slash "Rolled" where the viewer may not see it) with a Rerolled mark (dice) under one that a system reroll made, each Requested Roll's Prompt button for the Participant's owners and Reset button for the GM, and the GM's Remind and Excuse buttons closing the row. A Requested Roll the Participant can't make as asked carries the composer's mark under its label, without the roll's name. The summary repeats the overall status (hourglass for Open, circle-check for Complete, ban for Cancelled) with the tally beside it.

### Roleplay Card
What a player gets for every Roll Request while the GM's "Roleplay cards for players" is on, whatever the Participants they see: one, several, or only NPCs. Every card a GM sees, Assistant GMs included, is the Ledger card. One function, `cardKind`, makes that choice, so later cards can widen it. The card's root keeps the Ledger card's `ask-for-rolls card` classes, adding `roleplay`, so the status colours and the light-theme dimming of a disabled Prompt apply.
- **Scene** (`div.card-scene`): one sheet of `wfrp4e`'s read-aloud paper holding the narration, the Test line and every character with its Prompt or Outcome; only the foot sits under it. It draws the paper only while it holds a narration (`:has(> .card-narration)`).
- **Narration** (`p.card-narration`): the GM's note, or "All eyes turn to Amris Emberfell, Else Sigloben, and Gunnar Hrolfsson.", the names in the language's list format, never an NPC's. With no note and only NPCs to see, there is none, and so no sheet. It carries the voice: no italic, no frame, and no font but the system's header face.
- **Test line** (`h3.card-title`, as on the Ledger card): with several characters, or none, the Test, or the Completion Rule's wording, once for the card, under the narration.
- **Character** (`li.card-character`): the token (`img.character-token`, `alt=""`, decorative, since its name is beside it; for one character it opens the scene, before the narration, with its shape in `--token`): an unlinked token's actor shows its placed token's image, any other its prototype token's, and a token with a dynamic ring the subject the canvas draws inside it, when set; a random-image wildcard, or no image, falls back to the actor's portrait (`tokenImage`). Then the name as a heading so a screen reader moves between characters (Two-Line Name Rule), an `h3` for one character, with the Test line (`p.character-test`) under it, or an `h4` for each of several (`_card-character.hbs`), then the status mark, the Outcome marks and the Prompt. Several characters keep the GM's order and the same weight: the player's own differ only by their Prompts and the marks Outcome Visibility gives a Responder. The Prompt is the Ledger card's own `chat-button prompt`, drawn only for the character's owners. A deleted actor shows no token.
- **States:** the Ledger card's marks, shared through one partial, in the card's layout. Pending (hourglass), with "1 of 2" under *all*; Done; Excused (user-slash), with why when its actor was deleted or lost its owner; Cancelled (ban). A Requested Roll once made shows its Outcome, or eye-slash "Rolled" where Sealed, Private or GM-only hides it, where its Prompt was (`roleplayView`), so a Reset that clears it brings the Prompt back. A roll the character can't make as asked keeps its Prompt disabled, beside the composer's ban or warning mark. Prompts that can no longer act stay disabled, as on the Ledger card, and the focus moves to the `li` once the character has nothing left to roll.
- **Foot:** the Ledger card's summary, status and tally, shared through one partial.
It is not the rejected portrait grid: one token per character called on, in a list, never a grid of every roll.

### Status Mark
A Font Awesome solid icon (`inert`) followed by localized text, in one span classed `status-<state>`, `outcome-<result>`, `check-<untrained|cannot>` or `offline`. The icon takes Level Success Green, Level Warning Amber or Level Error Red, and the text stays in the theme colour. Excused, Offline, Rerolled and a Dice Roll's total keep the text colour on their icon, since none is a success or a failure.

## Do's and Don'ts

### Do:
- **Do** read every colour from a Foundry variable: `--color-level-success`, `--color-level-warning`, `--color-level-error`, `--color-text-secondary`.
- **Do** use Foundry's own classes for controls: `button.bright` for the single primary action, `form-group stacked` for fields, `fieldset` and `legend` for each Requested Roll, and `wfrp4e`'s `chat-button` on the card.
- **Do** show every status as an `inert` icon plus localized text, coloured on the icon only.
- **Do** keep spacing to 0.25rem, 0.5rem and 1rem.
- **Do** give a character's name on the Roleplay card the host's `h3`, or `h4` for each of several under the Test's `h3`, so `wfrp4e` draws it, never a face of the module's own.
- **Do** show a character on the Roleplay card as its token, whole (`object-fit: contain`, no radius, no border), so a popout figure breaks out of its ring. The composer keeps the actor's portrait.
- **Do** let the words wrap the one character's token by its own outline, with its URL absolute, escaped for CSS, and only from Foundry's origin (`tokenShape`).
- **Do** lay out rows with CSS Grid and named areas, and stack the composer below a 600px container width. The Roleplay card's one character is the exception: its list and row are plain blocks (`display: block`), so the words wrap its floated token.
- **Do** check every change in both of Foundry's themes.
- **Do** stop the module's window animations under `prefers-reduced-motion`, which Foundry ignores.

### Don't:
- **Don't** add a font, a colour literal, or a module-owned colour variable. PRODUCT.md binds the module to no palette or fonts of its own; the Roleplay card borrows only `wfrp4e`'s.
- **Don't** build a portrait grid or a checkbox grid of every roll, as Ask A Roll v0.2.0 did.
- **Don't** split the composer into tabs or a wizard.
- **Don't** convey status by colour alone, or colour the status text itself.
- **Don't** add shadows, backgrounds, borders or motion beyond what Foundry and `wfrp4e` already draw. The Roleplay card's scene alone borrows `wfrp4e`'s read-aloud paper and its shadow.
- **Don't** restyle Foundry's or `wfrp4e`'s buttons. The only override is the light-theme dimming of a disabled Prompt.
