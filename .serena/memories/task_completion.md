# Done means

1. `bun run test:run` passes.
2. `bun run build` passes (includes `tsc` type-check).
3. Deploy and test live per `docs/agents/foundry-control.md`: the smoke test after every change, plus a feature test for each behaviour needing `game`, hooks, documents or the DOM. A change to any Test path is feature-tested under both 4e and 5e Test Rules (user approved switching the world's setting and back, 2026-12-04). Clean up `[ask-for-rolls-test]` data until the baseline matches.
4. If `src/module.json` changed: return to setup and relaunch the world instead of a reload (only if no other user is connected).

A change is done only when both the smoke test and the feature tests pass. No commit unless the user asks.
