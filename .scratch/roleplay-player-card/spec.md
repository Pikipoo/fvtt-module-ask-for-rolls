# Roleplay player card

## Goal

A player sees a Roll Request as a moment in the scene, not a ledger. The GM's words lead, the characters called on are named and shown, and rolling stays one obvious press of the Prompt. The GM keeps the Ledger card with every control.

The card is still drawn per client from the state stored in its chat message (ADR-0001). Nothing about that state changes: only the view a player gets.

**Second iteration.** The first look, borrowed type and layout only, still read as a ledger: the GM's note looked like any other line, and the 50px crop of a full-body portrait read as a smudge. This iteration makes the card a scene. The GM's words open it on `wfrp4e`'s own read-aloud paper, and each character shows as its token, whole. The decisions below are the current ones.

## Decisions

- **Who sees it:** players only, while the GM's world setting **Roleplay cards for players** is on. It is off by default. Off, players see the Ledger card. GMs, Assistant GMs included, always see the Ledger card, in the chat and in the Manager window.
- **Voice:** the GM's note leads, as narration. With no note, one line names the characters called on: "All eyes turn to {names}." It is the same for every Test. It names only the Participants the viewer can see, so never an NPC. The card's current title, the Test and its difficulty, is the Test line. With one character the viewer can see, it goes under that character's name. With several, or none, it shows once, as a heading above the names.
- **The GM's words lead:** the narration, the note or the "All eyes turn to" line, opens the card on a sheet of `wfrp4e`'s read-aloud paper (its `blockquote.parchment`: the torn `ui/backgrounds/stamp-background.webp` sheet and the drop-shadow the system gives it), set in the system's `--header-font` (Caslon Antique) where `wfrp4e`'s classic chat font sets the names in Caslon, and in the host's face elsewhere, as the names. With no note and only NPCs to see, there is no sheet and the Test line leads.
- **Layout, the Illustrated page** (picked 2026-12-07 from three layout variants; the reference is `.impeccable/live/harness/roleplay-card.html`): the one sheet holds the whole scene, the narration, the Test line and the characters with their Prompts. Only the card's foot sits under it. With one character, its token stands at the line's end, about 104px, and the words wrap round its figure, following the token's own outline (`shape-outside` from its transparency). The name and the Test follow the narration in the same wrap, and the status line starts under the token. With several, each character is a row on the paper, its token about 52px beside its name and status.
- **Presence:** with one Participant the viewer can see, that character is highlighted: token and name in the system's display heading, the Test line, its status, and the Prompt for its owners. With several, every character has the same weight, in the order the GM sent them: its name one heading level under the Test line, then its status and Prompt on a second row. A viewer's own characters differ only by their Prompts, enabled or not, and by the marks Outcome Visibility already gives a Responder: under Private, the Outcome it rolled, and under Private and GM-only, "Rolled" where the Outcome stays hidden. There is no "your character first" and no separate list of the others.
- **Token:** each character shows as its token, not its actor's picture. An unlinked token's actor uses its placed token's image; any other actor uses its prototype token's image. A random-image wildcard, or no image, falls back to the actor's picture. A deleted actor shows none, as before. A token with a dynamic ring shows its image without the ring, which Foundry draws only on the canvas. The token is shown whole: no crop, no rounded corners, a popout figure free to break out of its ring. It is smaller than the sheet, and larger than the 50px portrait it replaces.
- **Look:** `wfrp4e`'s own art and variables, never the module's own. The Roleplay card may draw the system's paper, its drop-shadow and its font variables, the one exception to DESIGN.md's Borrowed Palette, Inherited Type and No Extra Layer rules. It adds no colour, font, image or motion that `wfrp4e` or Foundry does not already ship. The headings and chat button stay the host's, as before. The card does not move.
- **Themes:** the paper needs dark text, and has it in every theme: Foundry draws the chat log light (`theme-light`), with dark text, in its light theme, in its dark theme, and with `wfrp4e`'s theme off (`.no-theme`). So the sheet shows in all three, with no fallback (checked live in ticket 05).
- **Art paths:** the module's CSS reaches the system's art by a path relative to its own file, so the art still loads when Foundry runs under a route prefix. If a `wfrp4e` update moves the file, the sheet loses its paper and the text stays readable.
- **The card's foot:** the status line and tally stay as they are.
- **Documents:** PRODUCT.md no longer says the module has no world settings. DESIGN.md records the Roleplay card as a component, beside the "Quiet Ledger" North Star that still governs the GM's surfaces. For the second iteration, PRODUCT.md's binding visual constraint and DESIGN.md's Borrowed Palette, Inherited Type and No Extra Layer rules each name the Roleplay card's exception: `wfrp4e`'s own art and variables only.

## Open decisions

To settle in the live check, not by the builder alone:

- **Wax seal:** `wfrp4e`'s sheet carries a 62px wax seal (`ui/misc/stamp.webp`). Recommended off, using the system's own no-seal variant: at the chat sidebar's width it would dwarf a one-line note.
- **Token sizes:** settled by the Illustrated page: about 104px for one character, 52px each for several.
- **The Test line's break:** "Athletics Test, Average (+20)" left "(+20)" alone on a line beside a token. Ticket 06 keeps it with its word by a no-break space on the Roleplay card's Test line beside the token, since there no `text-wrap` value does; elsewhere `text-wrap: balance` does. For the user to confirm.
- **Light theme:** the sheet is recommended there too, to be confirmed in that theme.

## Sketches

One Participant, at the chat sidebar's width:

```
╭~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╮
│ The ferryman's lantern   ╭─────╮  │ ← one sheet of wfrp4e's read-aloud paper; the GM's
│ gutters out. Something   │ tok │  │   note, or "All eyes turn to Amris.", in Caslon
│ heavy shifts beneath the │     │  │   Antique, wrapping the token's own outline
│ hull, close enough to    ╰─────╯  │
│ rock the boat.                     │
│ AMRIS EMBERFELL                    │ ← the system's display heading, in the same wrap
│ Perception Test, Hard (-20)        │
│ ⌛ Pending              [◆ Roll]    │ ← under the token; after rolling: ✓ Success, +2 SL
╰~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╯
⌛ Open                                 ← the card's foot, unchanged, off the paper
```

Several Participants, each with the same weight:

```
╭~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╮
│ All eyes turn to Amris, Else and      │ ← the same sheet holds every character
│ Gunnar.                               │
│ PERCEPTION TEST, HARD (-20)           │ ← the Test line, once, in the system's display heading
│ (tok) Amris Emberfell                 │ ← 52px tokens; the next heading level
│       ⌛ Pending          [◆ Roll]     │ ← the viewer's own character
│ (tok) Else Sigloben                   │
│       ⌛ Pending                      │
│ (tok) Gunnar Hrolfsson                │
│       ✓ Done                          │
╰~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╯
⌛ Open        1 of 1 Tests succeeded
```

## States and ranges

- Participants a player sees: 0 (only NPCs were asked), 1, or 2 to 6. A player may own 0, 1 or several of them.
- Requested Rolls: 1, or 2 to 4 under the Completion Rule's "any one" or "each" wording, each with its own line and Prompt.
- A character is Pending, Done with its Outcome, Rerolled, Reset back to Pending, Excused, or unable to roll as asked (its Prompt disabled). A card is Open, Complete or Cancelled.
- Outcome Visibility keeps today's marks: Public, Sealed until the Reveal, Private, GM-only.
- A long note wraps and is never clamped. The sheet must still look right around one short line, as in "Roll it."; there is no sheet without narration. A name wraps to at most two lines. The one character's name is clipped at two lines, with no ellipsis, since `line-clamp` would keep it from wrapping round the token's float.
- Token art: popout tokens with transparent edges (the starter set's), square tokens with a painted background, ring-enabled tokens, random-image wildcards, and actors with no token image.

## Accessibility

As PRODUCT.md requires: each character's name is a heading, so a screen reader can move between them. With several, the names sit one level under the Test line's heading, so the outline skips no level. A token is decorative (`alt=""`), since its name is beside it. The narration on the sheet keeps its text contrast against the paper, and Caslon Antique stays legible on a long note at the chat's size. Status shows as icon and text, with colour on the icon only. The focus moves to a character once it has nothing left to roll, as on the Ledger card.

## Out of scope

- The Ledger card, the Manager window, the composer, the system's roll dialog and the stored state.
- Flavour lines per skill or characteristic, a speaker or scene image chosen by the GM, and any animation.

## Later

How the roleplay card is switched on may change: for example, the GM could choose it for one Roll Request in the composer. Keep the decision about which card a viewer gets in one place, so that it can grow.
