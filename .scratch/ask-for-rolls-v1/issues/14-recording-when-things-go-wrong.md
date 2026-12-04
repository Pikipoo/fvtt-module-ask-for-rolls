# 14: Recording when things go wrong

**What to build:**
- **No GM online**: Responders can still roll, and the next active GM records those rolls when it connects.
- **Two owners at once**: when two owners roll the same Requested Roll for a Participant, the first one recorded counts, and the other owner is told theirs did not.
- **Lost actor**: a Participant whose actor is deleted, or whose last owner loses ownership, is Excused with the reason shown.
- **Several GMs**: only one GM client writes, so with a Gamemaster and an Assistant GM online, each Response is recorded once.

**Blocked by:** 11

**Status:** ready-for-agent

- [ ] A roll made while no GM is connected is recorded when the GM returns.
- [ ] Two owners rolling at once: one Response counts, and the other owner gets a notification.
- [ ] Deleting a Participant's actor Excuses it, with the reason shown.
- [ ] With two GM clients open, each Response is recorded exactly once.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
