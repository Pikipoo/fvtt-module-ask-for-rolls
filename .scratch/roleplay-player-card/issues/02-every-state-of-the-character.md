# 02: Every state of the highlighted character

**What to build:** The roleplay card for one Participant follows the character through everything a Roll Request can do. There may be several Requested Rolls, and the character's Responses come in, are Reset or are Excused. Outcome Visibility hides or reveals what was rolled, and the card ends Complete or Cancelled. The player always sees where their character stands, in the card's voice, with the same information the ledger card gives them.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] With several Requested Rolls, the Completion Rule's "any one" or "each" wording leads the character's rolls, and each roll has its own line and Prompt.
- [ ] Done shows the Outcome where the line had the Prompt. A Rerolled Response is marked. A Reset puts the line back to Pending.
- [ ] An Excused character, and a character unable to roll as asked (Prompt disabled), show why, as the ledger card does.
- [ ] Sealed, Private and GM-only Outcomes show today's marks, and a Reveal shows the Outcomes.
- [ ] A Complete or Cancelled card shows no Prompt that can act.
- [ ] The focus moves to the character once it has nothing left to roll.
- [ ] DESIGN.md, README and CHANGELOG describe the states.
- [ ] `bun run test:run` and `bun run build` pass.
- [ ] Verified live as a player under the 4e and the 5e Test Rules, in both of Foundry's themes.
