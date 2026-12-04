# 05: Untrained, and Participants who can't roll

**What to build:** For each Participant, the composer marks every Requested Roll it cannot make, with the reason. In this ticket the reason is an advanced skill it lacks while "Allow untrained" is off, which is the default. Tickets 06 and 07 add their own reasons.

The Prompt marks untrained options for that actor ("Lore (Magic): untrained, rolls Int"). When untrained rolls are not allowed, those options are disabled with the reason shown.

A Participant that has nothing it can roll is warned about in the composer. Under *any* that means none of the Requested Rolls; under *all* it means any one of them. If the GM sends anyway, that Participant starts Excused with the reason shown, and counts as finished when deciding whether the Roll Request is Complete.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The composer marks each untrained advanced skill per Participant, with the reason.
- [ ] The Prompt shows the same mark, and the option is disabled while "Allow untrained" is off.
- [ ] With "Allow untrained" on, the Participant rolls the characteristic, and the Response is recorded.
- [ ] A Participant with nothing to roll is warned about. Once sent, it shows Excused (icon and text) with the reason, and the Roll Request can still become Complete.
- [ ] Vitest covers the can-roll checks under both Completion Rules.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
