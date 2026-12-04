# Done means

1. `bun run test:run` passes.
2. `bun run build` passes (includes `tsc` type-check).
3. Deploy and test live per `docs/agents/foundry-control.md`: the smoke test after every change, plus a feature test for each behaviour needing `game`, hooks, documents or the DOM. Clean up `[ask-for-rolls-test]` data until the baseline matches.
4. If `src/module.json` changed: return to setup and relaunch the world instead of a reload (only if no other user is connected).

A change is done only when both the smoke test and the feature tests pass. No commit unless the user asks.
