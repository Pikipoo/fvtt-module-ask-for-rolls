# 08: Dice Rolls

**What to build:** A Requested Roll can be a Dice Roll: a formula and a label. The Responder rolls it from the Prompt, and its Outcome is the total, with no success or failure. The Summary shows totals for Dice Rolls. Dice Rolls can be mixed with Tests under either Completion Rule.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] A Dice Roll of `1d10` records its total, with no success or failure shown.
- [ ] The composer refuses a formula Foundry cannot parse, and says why.
- [ ] A Dice Roll and a Test in the same Roll Request track correctly under *any* and *all*.
- [ ] Vitest covers the Dice Roll Outcome and its place in the tally.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
