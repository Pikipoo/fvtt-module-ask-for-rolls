# 05 Notifications, reminders and absent players

Status: needs-triage
Blocked by: 01
Release: 0.8.0

## Scope

- A new Prompt for an owned actor brings a notification, plus a sound unless the client setting "Sound on new Prompt" is off.
- Reminders: the GM reminds one Pending Participant or all of them; connected owners are notified.
- A player who connects while owning a Pending Participant is notified once.
- The GM's card marks Participants whose owners are all offline.
- The GM is notified when a request becomes Complete.
- Absence:
  - catch-up: the next active GM records rolls made while no GM was online;
  - first Response wins, and the losing Responder is told so;
  - a deleted actor, or one whose last owner is gone, is Excused with the reason.

## Acceptance

- [ ] A player is notified, with sound, of a new Prompt and of a reminder; with the setting off, there is no sound.
- [ ] A player who logs in after the request was sent is notified once.
- [ ] A roll made while the GM is disconnected is recorded when the GM returns.
- [ ] Two owners rolling the same Participant: one Response counts, and the other owner is told.
- [ ] Deleting a Participant's actor Excuses it with the reason shown.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG updated.
