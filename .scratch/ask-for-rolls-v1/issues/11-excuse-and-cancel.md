# 11: Excuse and Cancel

**What to build:** The GM's view of the card gains controls to Excuse a Participant and to Cancel the Roll Request. Excusing the last Pending Participant makes the Roll Request Complete. Cancelling keeps existing Responses, disables every button and marks the card cancelled; rolls made after that are not recorded. Players never see these controls.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Excusing a Participant shows it Excused, and when it was the last Pending one the Roll Request becomes Complete.
- [ ] A cancelled card lists its Responses and has no active buttons.
- [ ] A roll from a stale Prompt after Cancel is not recorded.
- [ ] Players see no Excuse or Cancel controls.
- [ ] Vitest covers the status changes.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
