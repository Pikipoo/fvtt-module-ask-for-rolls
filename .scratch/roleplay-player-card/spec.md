# Roleplay player card

## Goal

A player sees a Roll Request as a moment in the scene, not a ledger. The GM's words lead, read as the adventure's own, the characters called on stand as their tokens do on the table, and rolling stays one obvious press of the Prompt. The GM keeps the Ledger card with every control.

The card is still drawn per client from the state stored in its chat message (ADR-0001). Nothing about that state changes: only the view a player gets.

## Decisions

- **Who sees it:** players only, while the GM's world setting **Roleplay cards for players** is on. It is off by default. Off, players see the Ledger card. GMs, Assistant GMs included, always see the Ledger card, in the chat and in the Manager window.
- **Voice:** the GM's note leads, as narration. With no note, one line names the characters called on: "All eyes turn to {names}." It is the same for every Test. It names only the Participants the viewer can see, so never an NPC. The card's current title, the Test and its difficulty, is the Test line. With one character the viewer can see, it goes under that character's name. With several, or none, it shows once, as a heading above the names.
- **Presence:** with one Participant the viewer can see, that character is highlighted: token and name in the system's display heading, the Test line, its status, and the Prompt for its owners. With several, every character has the same weight, in the order the GM sent them: its name one heading level under the Test line, then its status and Prompt on a second row. A viewer's own characters differ only by their Prompts, enabled or not, and by the marks Outcome Visibility already gives a Responder: under Private, the Outcome it rolled, and under Private and GM-only, "Rolled" where the Outcome stays hidden. There is no "your character first" and no separate list of the others.
- **Look ("The Sealed Missive"):** borrowed from `wfrp4e` only: nothing of the module's own, but the system's own art, fonts and shadow may be drawn. The narration sits on `wfrp4e`'s read-aloud paper, the `blockquote.parchment` sheet of its journals and chat (`stamp-background.webp` and its drop-shadow, without its wax seal), in the system's header face (`--header-font`, Caslon Antique). The paper shows in every theme: Foundry draws a chat message light, with dark text, in both of its themes, and `wfrp4e`'s themed chat draws it on parchment. The header face is `wfrp4e`'s only where its classic chat font is on, as for the names; elsewhere the narration keeps Foundry's. The characters' names keep the system's heading levels, and the Prompt the system's chat button. Nothing moves.
- **Token:** each character is shown by its token, not its portrait: the token placed on the scene when the Participant is an unlinked token's actor, else its prototype token. A random-image wildcard, or no image, falls back to the actor's portrait; a deleted actor shows none. The token is drawn whole, uncropped and unframed, so a popout figure can break out of its ring: 72px for one character, 56px for each of several: the height of the rows beside it. Only the Roleplay card changes: the composer keeps the portrait.
- **The card's foot:** the status line and tally stay as they are.
- **Documents:** PRODUCT.md no longer says the module has no world settings. DESIGN.md records the Roleplay card as a component, beside the "Quiet Ledger" North Star that still governs the GM's surfaces.

## Sketches

One Participant, at the chat sidebar's width:

```
╭~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╮
│ Something stirs in the reeds.    │  ← wfrp4e's paper, in Caslon Antique: the GM's note,
╰~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╯     or "All eyes turn to Amris."
[token] AMRIS EMBERFELL                ← the token, whole; the system's display heading
        Perception Test, Hard (-20)
        ⌛ Pending           [◆ Roll]   ← after rolling: ✓ Success, +2 SL
⌛ Open                                 ← the card's foot, unchanged
```

Several Participants, each with the same weight:

```
╭~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╮
│ All eyes turn to Amris, Else     │  ← the same paper
│ and Gunnar.                      │
╰~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~╯
PERCEPTION TEST, HARD (-20)              ← the Test line, once, in the system's display heading
[tok] Amris Emberfell                    ← a smaller token; the next heading level
      ⌛ Pending            [◆ Roll]      ← the viewer's own character
[tok] Else Sigloben
      ⌛ Pending
[tok] Gunnar Hrolfsson
      ✓ Done
⌛ Open        1 of 1 Tests succeeded
```

## States and ranges

- Participants a player sees: 0 (only NPCs were asked), 1, or 2 to 6. A player may own 0, 1 or several of them.
- Requested Rolls: 1, or 2 to 4 under the Completion Rule's "any one" or "each" wording, each with its own line and Prompt.
- A character is Pending, Done with its Outcome, Rerolled, Reset back to Pending, Excused, or unable to roll as asked (its Prompt disabled). A card is Open, Complete or Cancelled.
- Outcome Visibility keeps today's marks: Public, Sealed until the Reveal, Private, GM-only.
- A note is one short line or a long paragraph: it wraps and is never clamped, and the paper holds a single short line as well as many.
- A name wraps to at most two lines.
- A token is a popout figure breaking out of its ring, a framed circle, a square tile, or the portrait it falls back to.

## Accessibility

As PRODUCT.md requires: each character's name is a heading, so a screen reader can move between them. With several, the names sit one level under the Test line's heading, so the outline skips no level. A token is decorative (`alt=""`), since its name is beside it. The narration on the paper keeps the contrast of `wfrp4e`'s own read-aloud text, checked on a long note. Status shows as icon and text, with colour on the icon only. The focus moves to a character once it has nothing left to roll, as on the Ledger card.

## Out of scope

- The Ledger card, the Manager window, the composer, the system's roll dialog and the stored state.
- Flavour lines per skill or characteristic, a speaker or scene image chosen by the GM, and any animation.
- `wfrp4e`'s wax seal and its "hook" box: the seal would dwarf a one-line note at the chat's width, and the hook marks an adventure hook, not the GM speaking.

## Later

How the roleplay card is switched on may change: for example, the GM could choose it for one Roll Request in the composer. Keep the decision about which card a viewer gets in one place, so that it can grow.

## Revisions

- **2026-12-07, "The Sealed Missive" (tickets 04, 05).** The first look, plain text and 50px crops of each actor's full-body art, read as a list, not a scene: the note looked like any other line, and a crop of a full figure was too small to read. The narration moves onto `wfrp4e`'s read-aloud paper, and each character is shown by its token. Everything else stays: the voice, the presence, the states and the foot.
