# 01: Tracer: a characteristic Test, end to end

**What to build:** A GM opens the composer from a token-controls button or a key (unbound by default, set in Configure Controls). The composer starts with the selected tokens, or else every player's assigned character, and the GM can add or remove any actor. The GM picks one characteristic Test, its difficulty and an optional note, then Sends.

One chat card appears, with a row per Participant. A Responder (an owner of the actor, or a GM) clicks the Prompt button, rolls in the system's own dialog pre-filled with the difficulty, and gets the system's normal roll card.

The active GM records the Response on the card:
- the row shows Done with its Outcome;
- the button is disabled;
- the tally counts it;
- the Roll Request shows Complete once every Participant is Done.

The card links to the roll messages and never stores Outcomes (ADR-0001). Outcome Visibility is Public only. Works under both 4e and 5e Test Rules.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Live, the GM sends a characteristic Test to two Participants, and Player1 rolls theirs from the card.
- [ ] The roll card is the system's normal card, and its message carries the Roll Request's mark. This is the first live check of that source-only claim in the spec.
- [ ] The row shows Done with the Outcome, its button is disabled, and the tally counts it.
- [ ] The GM rolls the other Participant from the card, and the Roll Request shows Complete.
- [ ] Closing the dialog without rolling records nothing.
- [ ] The same steps pass under 5e Test Rules.
- [ ] The composer and the card work from the keyboard alone. Every control is labelled, and status shows as icon and text.
- [ ] Vitest covers Participant and Roll Request status and the tally.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
