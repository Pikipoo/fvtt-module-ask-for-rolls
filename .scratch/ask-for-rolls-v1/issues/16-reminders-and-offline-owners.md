# 16: Reminders and offline owners

**What to build:** A GM can remind one Pending Participant, or all Pending Participants. Connected owners get the same notification and sound as for a new Prompt. The GM's card marks Participants whose owners are all offline, and updates as users connect and disconnect.

**Blocked by:** 15

**Status:** ready-for-agent

- [ ] Reminding one Participant notifies only its connected owners.
- [ ] Reminding all notifies every connected owner of a Pending Participant, and no one else.
- [ ] A Participant whose owners are all offline is marked on the GM's card, and the mark clears when an owner connects.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
