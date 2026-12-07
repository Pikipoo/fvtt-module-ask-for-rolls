# Roleplay player card

## Goal

A player sees a Roll Request as a moment in the scene, not a ledger. The GM's words lead, the characters called on are named and shown, and rolling stays one obvious press of the Prompt. The GM keeps the Ledger card with every control.

The card is still drawn per client from the state stored in its chat message (ADR-0001). Nothing about that state changes: only the view a player gets.

## Decisions

- **Who sees it:** players only, while the GM's world setting **Roleplay cards for players** is on. It is off by default. Off, players see the Ledger card. GMs, Assistant GMs included, always see the Ledger card, in the chat and in the Manager window.
- **Voice:** the GM's note leads, as narration. With no note, one line names the characters called on: "All eyes turn to {names}." It is the same for every Test. It names only the Participants the viewer can see, so never an NPC. The card's current title, the Test and its difficulty, is the Test line. With one character the viewer can see, it goes under that character's name. With several, or none, it shows once, as a heading above the names.
- **Presence:** with one Participant the viewer can see, that character is highlighted: portrait and name in the system's display heading, the Test line, its status, and the Prompt for its owners. With several, every character has the same weight, in the order the GM sent them: its name one heading level under the Test line, then its status and Prompt on a second row. A viewer's own characters differ only by their Prompts, enabled or not, and by the marks Outcome Visibility already gives a Responder: under Private, the Outcome it rolled, and under Private and GM-only, "Rolled" where the Outcome stays hidden. There is no "your character first" and no separate list of the others.
- **Look:** borrowed from `wfrp4e` only, as DESIGN.md's rules already require: no fonts, colours, images, backgrounds, borders, shadows or motion of the module's own. The Old World look comes from the system's own heading levels, which `wfrp4e`'s classic chat font draws in Caslon Antique small caps and Caslon Pro, from the portraits, and from the system's chat button. In Foundry's light theme, or with the classic font off, the headings fall back to Foundry's, and the voice and layout carry the theme alone.
- **The card's foot:** the status line and tally stay as they are.
- **Documents:** PRODUCT.md no longer says the module has no world settings. DESIGN.md records the Roleplay card as a component, beside the "Quiet Ledger" North Star that still governs the GM's surfaces.

## Sketches

One Participant, at the chat sidebar's width:

```
Something stirs in the reeds.          ← the GM's note, or "All eyes turn to Amris."
[img] AMRIS EMBERFELL                  ← the system's display heading
      Perception Test, Hard (-20)
      ⌛ Pending             [◆ Roll]   ← after rolling: ✓ Success, +2 SL
⌛ Open                                 ← the card's foot, unchanged
```

Several Participants, each with the same weight:

```
All eyes turn to Amris, Else and Gunnar.
PERCEPTION TEST, HARD (-20)              ← the Test line, once, in the system's display heading
[img] Amris Emberfell                    ← the next heading level
      ⌛ Pending            [◆ Roll]      ← the viewer's own character
[img] Else Sigloben
      ⌛ Pending
[img] Gunnar Hrolfsson
      ✓ Done
⌛ Open        1 of 1 Tests succeeded
```

## States and ranges

- Participants a player sees: 0 (only NPCs were asked), 1, or 2 to 6. A player may own 0, 1 or several of them.
- Requested Rolls: 1, or 2 to 4 under the Completion Rule's "any one" or "each" wording, each with its own line and Prompt.
- A character is Pending, Done with its Outcome, Rerolled, Reset back to Pending, Excused, or unable to roll as asked (its Prompt disabled). A card is Open, Complete or Cancelled.
- Outcome Visibility keeps today's marks: Public, Sealed until the Reveal, Private, GM-only.
- A long note wraps and is never clamped. A name wraps to at most two lines.

## Accessibility

As PRODUCT.md requires: each character's name is a heading, so a screen reader can move between them. With several, the names sit one level under the Test line's heading, so the outline skips no level. A portrait is decorative (`alt=""`), since its name is beside it. Status shows as icon and text, with colour on the icon only. The focus moves to a character once it has nothing left to roll, as on the Ledger card.

## Out of scope

- The Ledger card, the Manager window, the composer, the system's roll dialog and the stored state.
- Flavour lines per skill or characteristic, a speaker or scene image chosen by the GM, and any animation.

## Later

How the roleplay card is switched on may change: for example, the GM could choose it for one Roll Request in the composer. Keep the decision about which card a viewer gets in one place, so that it can grow.
