# 20: Roll for NPCs

**What to build:** The GM's card gains "Roll for NPCs". It rolls every Pending Participant that no player owns, with the dialog skipped and the GM's settings applied. Each roll is recorded as a normal Response.

**Blocked by:** 03, 09

**Status:** ready-for-agent

- [ ] One click records a Response for every Pending NPC Participant, with no dialog.
- [ ] Participants owned by players are untouched.
- [ ] The button is hidden from players and disabled once no NPC is Pending.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
