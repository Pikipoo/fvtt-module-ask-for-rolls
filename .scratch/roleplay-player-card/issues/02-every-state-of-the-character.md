# 02: Every state of the highlighted character

**What to build:** The roleplay card for one Participant follows the character through everything a Roll Request can do. There may be several Requested Rolls, and the character's Responses come in, are Reset or are Excused. Outcome Visibility hides or reveals what was rolled, and the card ends Complete or Cancelled. The player always sees where their character stands, in the card's voice, with the same information the ledger card gives them.

**Blocked by:** 01

**Status:** ready-for-agent

- [x] With several Requested Rolls, the Completion Rule's "any one" or "each" wording leads the character's rolls, and each roll has its own line and Prompt.
- [x] Done shows the Outcome where the line had the Prompt. A Rerolled Response is marked. A Reset puts the line back to Pending.
- [x] An Excused character, and a character unable to roll as asked (Prompt disabled), show why, as the ledger card does.
- [x] Sealed, Private and GM-only Outcomes show today's marks, and a Reveal shows the Outcomes.
- [x] A Complete or Cancelled card shows no Prompt that can act.
- [x] The focus moves to the character once it has nothing left to roll.
- [x] DESIGN.md, README and CHANGELOG describe the states.
- [x] `bun run test:run` and `bun run build` pass.
- [x] Verified live as a player under the 4e and the 5e Test Rules, in both of Foundry's themes.

## Comments

Verified live on 2026-12-06 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1), under the 4e and then the 5e Test Rules. The smoke test passed after each deploy and reload: `ask-for-rolls | Initializing` and `Ready`, and no console error from the module.
- The Gamemaster used the default client, Player1 (OWNER of Amris) and Player3 (owns none) isolated ones. The test cast was ticket 01's: **Amris Emberfell** `njohRTHP8jMyApA9`, left in the world with its ownership.
- Every card was sent from the composer, with **Add actor**, for Amris alone, with **Roleplay cards for players** on:
  - A `dZcXv2bUAfT0BfDo`: Perception, Hard, or Heal, Average (an advanced skill Amris lacks), under *any*, Public.
  - B `X99CmilyL44HPcv9`: Perception, Hard, and Athletics, Average, under *all*, Sealed.
  - C `eblAPvLGnrPuCmbY`: Perception, Private, with a long note. D `DSFNnfdiKQNfYNnd`: Perception, GM-only. E `erIihFkSN9MKD6e3`: Perception, Public, Cancelled by the GM.
  - Under 5e, F `Mvyw1RshOcpHe1yJ`: Perception, Hard, and Athletics, Challenging, under *all*, Public. G `4c64hllxtpUjdWeB`: Heal, Average, with "Allow untrained".
- Afterwards the 7 cards and their 10 roll messages were deleted, with the `wfrp4e.editionSettings` Setting document the 5e switch created (`kv3H48opellSRJ4T`) and the `ask-for-rolls.roleplayCards` one (`rQ3tlMYmHRXpVtxs`), so Test Rules are back on 4e and the setting on its default, off. The Gamemaster's `ask-for-rolls.choices` was set back. The world matched its baseline: 6 messages, the last `ntOqFA2FtgathfVW`, 73 settings, the other counts, and Amris's Fortune at 1. Player1's and Player3's interface theme was set back to dark.

**Built:**
- **Several Requested Rolls.** `cardKind` no longer limits the roleplay card to one Requested Roll; one Participant seen is still its limit, for ticket 03. The Test line already names the Completion Rule with several ("Roll one of these", "Roll all of these"), as the ledger's title does, and each roll's line names it, so no new text.
- **The Outcome where the Prompt was.** `roleplayView(view)` in `rules.ts`, pure and tested, drops the Prompt of every Requested Roll that shows an Outcome or "Rolled". `cardContext` applies it to the roleplay card only. A roll not yet made keeps its Prompt, disabled as on the ledger once the character is Done under *any*, Excused, can't make it, or the card is Cancelled.
- **The layout.** CSS only: the template and partials are unchanged. One Requested Roll still joins the status's line. Several each take a full line of their own, the label first. Everything after the status or the label keeps to the end of the line, even wrapped (`justify-content: flex-end`, with an auto margin after the status and the label), so the Prompt ends the line and the Outcome, then its Rerolled mark, stand there once the roll is made. The state row's gap went from 0.25rem to 0.5rem, so each roll's line reads as one group.
- Every other state was already in the view: the ledger's marks for Pending with "1 of 2", Excused, Cancelled, a check, "Rolled" and Rerolled.

**Live:**
- **Several rolls (A, B, F).** Player1 saw "Roll one of these" or "Roll all of these" under the name, the status, then one line per Requested Roll with its label and **Roll**. Player3 saw the same lines with no button.
- **Done and the Outcome.** On A, Player1 rolled Perception: "Done", and "Impressive Failure, -4 SL" at the end of Perception's line in place of **Roll**. Heal kept its disabled **Roll** beside "Can't roll, untrained in this advanced skill". On B, after the first roll, the status read "Pending, 1 of 2"; after both, "Done" and the two Outcomes.
- **Rerolled.** The Gamemaster's reroll of A's roll (the system's `test.reroll()`, as its chat menu does), and under 5e of F's: Player1 and Player3 saw the new Outcome with "Rerolled" under it.
- **Reset.** The Gamemaster's **Reset** on A brought Player1's card back to "Pending", with **Roll** enabled.
- **Excused.** The Gamemaster excused Amris on A: "Excused", both **Roll** disabled, the card Complete.
- **Outcome Visibility.** On B (Sealed) Player3 saw "Rolled" until the last roll completed the card and revealed it, then both Outcomes. Player1, the Responder, saw its own. On C (Private) Player1 saw its Outcome, and the long note wrapped over four lines. On D (GM-only) Player1 saw "Rolled".
- **Complete and Cancelled.** No enabled **Roll** on any Complete card. On E, Player1 saw "Cancelled" and a disabled **Roll**.
- **Focus.** Each roll pressed and confirmed from the keyboard. On B and F, after the first roll the focus went to the other Requested Roll's **Roll**. After the last, and after A's and G's only possible roll, it went to the character's `li`.
- **5e (F, G).** The difficulties read "Hard (-2 SL)", the system's 5e dialog opened from **Roll**, and the Outcomes and Rerolled showed as under 4e. G showed "Untrained, rolls Int" and **Roll** after "Pending", each wrapped to the line's end at the sidebar's width.
- **Both themes.** Dark with the classic chat font: Caslon Antique small caps name, Caslon Pro text. Light (Player1 on A and B under 4e, Player3 on F under 5e): Foundry's `h3`, the disabled **Roll** dimmed, the Outcomes and Rerolled at the line's end. No background, border or shadow on the character, and nothing overflows the card.

**Fixed while testing:** at first the Outcome alone took the line's end, so a Rerolled mark that wrapped fell to the start of the next line, and a roll's **Roll** sat as close to the next roll's label as to its own. Now the line's end holds every mark after the label, and the rolls are 0.5rem apart.

**For ticket 03:**
- `cardKind`'s `shortcut:` and the test "is the ledger for a player who can see several Participants" are the one limit left.
- `roleplayView` and the CSS work per character, so several characters each keep their rolls' lines, Outcomes and focus. With several, the Test line is the card's, not the character's: the `li` reads `../title` today.
- `.card-roll:has(.roll-label)` is what gives several rolls their own lines; a compact one-line row per character, as the spec's sketch shows, would need to override it.

**Open:**
- Not verified: the chat popout, the classic font off (ticket 01 covered it, and this ticket changed no type), and a real screen reader.
- Player1's GM-only roll logs `wfrp4e`'s known `insertBefore` render error (v1 ticket 09), not the module's.
