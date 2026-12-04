---
version: 1
slug: "src-templates-composer-hbs"
primary_target: "public/templates/composer-request.hbs"
related_targets: []
---

# Composer

Confirmed 2026-12-04 through `/impeccable shape composer`.

## Scope and mode

- Mode: Operate. The surface is the GM's composer window, from the token-controls button, the key binding and the token HUD.
- Breadth: the full v1 composer. Tickets build it in pieces. Ticket 01 builds the two panes with one characteristic Test, difficulty, note and Send. Later tickets fill slots that already exist.

## Job and outcome

- A GM or Assistant GM opens it mid-scene, usually with voice chat running, and sends a Roll Request in seconds.
- Common case: one Test for the selected party, sometimes with the difficulty changed, sometimes with a choice of Tests. It takes about four keystrokes: open, pick the Test, maybe the difficulty, then Send.
- Success: the GM knows who cannot make the roll before sending. After Send the window closes and the chat card takes over.

## Chosen direction: Two panes

Locked sketch: `.impeccable/mocks/decision/two-panes.html`. The build is code-led. Seed reference: `seed:5bc1faae2332d2d2`.

- **Left pane, Participants:**
  - each row shows the portrait, name, owner (or "No player owner"), a status line and a "Remove <name>" button;
  - below the list: "+ Selected tokens", "+ Actor…", and a hint that actors can be dropped there.
- **Right pane, the request:**
  - Requested Rolls, one fieldset each, with their settings inline;
  - "+ Add Requested Roll";
  - Outcome Visibility, the three options and the note.
- **Footer:** Save as Draft, and a Send button that names the count, as in "Send to 4 Participants".
- **Memorable moment:** every cannot-roll mark sits on the row of the Participant it concerns, as icon plus text, and updates live as the rolls or options change. A Participant with nothing to roll reads "Starts Excused" on its row.

Corrections to the sketch:
- Send is Foundry's `button.bright`, not the sketch's orange fill.
- Status colours are Foundry's `--color-level-success`, `--color-level-warning` and `--color-level-error`, not the sketch's green.

Anti-goals:
- no portrait grid and no checkbox grid of every roll (Ask A Roll v0.2.0);
- no tabs and no wizard;
- no colour or font of the module's own.

## States and ranges

- **Participants:**
  - usually 3 to 5, up to about 12; the pane scrolls and its header shows the count;
  - with none, Send is disabled and the pane says how to add some;
  - long names wrap to two lines;
  - row status: can roll; untrained but allowed ("untrained, rolls Int"); cannot roll a given Requested Roll, with the reason; nothing to roll, so it starts Excused.
- **Requested Rolls:**
  - usually 1, sometimes 2 or 3; the any/all choice appears only once there are two or more;
  - the kind select decides the next field: characteristic, a select; skill, a searchable list of the skills on the Participants or in the compendiums; weapon, trait, cast, channelling or prayer, a kind or, with one Participant, a single item; Dice Roll, a formula and a label, with an inline error when Foundry cannot parse the formula;
  - settings follow the world's Test Rules: 4e has difficulty, modifier, SL bonus and success bonus; 5e has difficulty, SL, advantage and disadvantage; a Dice Roll has no difficulty.
- **How it opens:**
  - fresh: the GM's remembered choices, with Participants from the selected tokens;
  - from the token HUD: that token, or every selected token;
  - Duplicate: everything pre-filled, Participants included;
  - from a Draft: the Draft's contents.

## Interaction

- Reading order is left pane, right pane, footer. Focus starts on the first Requested Roll, since Participants are usually already filled in.
- Every control is a real, labelled button or input; each Remove button names its actor.
- Enter while the cursor is in a field never sends by accident.
- The window is about 780px wide and resizable. Below about 600px, a value to confirm at build time, the panes stack with Participants on top.
- No motion beyond Foundry's own.

## Constraints

- Built on ApplicationV2 with HandlebarsApplicationMixin, Foundry's standard window and form styles, and its light and dark themes.
- Every string localized.
- WCAG 2.2 AA, with status always shown as icon and text.

## Open decisions

These belong to the tickets that reach them, not to the builder:

- **Tickets 01–02:** the form "+ Actor…" takes, and the searchable control for skills. Check what Foundry 14 ships first.
- **Ticket 13:** whether editing the Requested Rolls of an Open request, before its first Response, reuses the composer.
- **Ticket 18:** whether saving a Draft that was opened updates it or creates a new one.
