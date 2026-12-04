# 13: Edit an Open request, and Duplicate

**What to build:** While a Roll Request is Open, a GM can at any time:
- add or remove Participants;
- change the note;
- change the Outcome Visibility, which applies only to Responses not yet made.

Requested Rolls and their settings can change only until the first Response. After that, Duplicate opens the composer pre-filled with the same request, ready to send as a new one.

**Blocked by:** 09, 11

**Status:** ready-for-agent

- [ ] An added Participant gets a row and a Prompt; a removed one disappears from the card and the tally.
- [ ] Changing the Outcome Visibility leaves recorded Responses as they were.
- [ ] Editing Requested Rolls is refused once a Response exists, and the reason is shown.
- [ ] Duplicate opens the composer with the same Participants, Requested Rolls and options.
- [ ] Vitest covers the edit rules.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
