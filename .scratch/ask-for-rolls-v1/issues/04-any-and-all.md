# 04: Several Requested Rolls: any and all

**What to build:** The composer takes several Requested Rolls and one Completion Rule.

- *Any*: each Participant rolls one of them. Its other buttons are then disabled, and it is Done.
- *All*: each Participant rolls every one, in any order, and is Done after the last. Its row shows its progress, such as "1 of 2".

The Summary lists each Participant's Outcomes.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Under *any*, rolling one Requested Roll disables the others for that Participant and marks it Done.
- [ ] Under *all*, a Participant is Pending after one Requested Roll and Done after both, in either order.
- [ ] The Summary shows every Outcome per Participant.
- [ ] Vitest covers both Completion Rules.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
