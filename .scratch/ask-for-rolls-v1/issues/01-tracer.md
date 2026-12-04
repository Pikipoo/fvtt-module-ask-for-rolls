# 01 Tracer: characteristic and skill Tests, Public

Status: needs-triage
Blocked by: none
Release: 0.4.0

The thinnest path through the whole design: a GM asks, a Responder rolls from the Prompt, the GM sees the Response. See `../spec.md`.

## Scope

- Composer opened from a token-controls button and a key binding. It covers Participants (selected tokens, assigned characters, or picked by hand), one or more characteristic or skill Tests, the *any* Completion Rule, each Test's dialog settings, and the note. Outcome Visibility is always Public.
- One card per Roll Request (ADR-0001) with a row per Participant, a Prompt button per Test the viewer may roll, the Summary and the tally.
- Clicking a button opens the system's dialog, pre-filled with the GM's settings. The roll message carries the Roll Request's mark.
- `game.users.activeGM` records the Response; the button is then disabled. The Roll Request becomes Complete when every Participant is Done.
- The skill list offers only skills found on the Participants or in the compendiums.
- Under both Test Rules.

## Acceptance

- [ ] A GM sends a skill Test to two Participants, and a player rolls one of them from the card.
- [ ] The roll card is the system's normal card. The Prompt's row shows Done with the Outcome, the button is disabled, and the tally counts it.
- [ ] The GM rolls the other Participant from the card, and the request shows Complete.
- [ ] The same steps pass under 4e and 5e Test Rules.
- [ ] Closing the dialog records nothing.
- [ ] Vitest covers the *any* rule, the status of a Participant and of a Roll Request, and the tally.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the feature.
