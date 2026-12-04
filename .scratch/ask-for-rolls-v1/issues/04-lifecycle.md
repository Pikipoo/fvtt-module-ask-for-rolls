# 04 Lifecycle: edit, cancel, excuse, reset, rerolls

Status: needs-triage
Blocked by: 01
Release: 0.7.0

## Scope

- GM controls on the card:
  - add or remove Participants;
  - Excuse a Participant;
  - Reset a Response;
  - change the note or the Outcome Visibility (applies only to Responses not yet made);
  - Cancel;
  - Duplicate into the composer.
- Requested Rolls and their settings can be edited only until the first Response.
- Cancel keeps Responses, disables every button and marks the card cancelled.
- Rerolls: a reroll message from the system (Fortune, Dark Deal, GM reroll) replaces the Response, which is marked as rerolled. "Add SL" and GM edits update the Summary.

## Acceptance

- [ ] A player's Fortune reroll from the roll card's right-click menu replaces the Response, which is marked as rerolled.
- [ ] A GM Reset re-enables that Participant's button, and the next roll is recorded.
- [ ] Editing Requested Rolls is refused once one Response exists; Duplicate opens the composer with the same request.
- [ ] Excusing the last Pending Participant makes the request Complete.
- [ ] A cancelled card has no active buttons, and its Responses are still listed.
- [ ] Vitest covers the edit rules and the status changes.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG updated.
