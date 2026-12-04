# 10: Sealed and Reveal

**What to build:** Outcome Visibility gains Sealed. Rolls are made private, so each Responder sees its own Outcome (and can still spend Fortune) while others see "rolled".

The Reveal makes every Outcome public at once. It happens automatically when the Roll Request becomes Complete, or early when a GM presses "Reveal now". After the Reveal, re-rendering a roll card, for example after "add SL", keeps it public.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] While Sealed, Player1 sees its own Outcome and not Player2's.
- [ ] When the last Participant is Done, everyone sees every Outcome.
- [ ] "Reveal now" reveals early; later Responses arrive public.
- [ ] A Fortune "add SL" on a revealed roll leaves it public.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
