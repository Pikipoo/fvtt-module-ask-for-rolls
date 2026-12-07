# 04: Each character as its token

**What to build:** On the Roleplay card, each character is shown by its token instead of its portrait (spec.md, Token): the placed token's image for an unlinked token's actor, else the prototype token's. A random-image wildcard or a missing image falls back to the portrait, and a deleted actor shows none. The token is drawn whole, uncropped and unframed, 72px for one character and 56px for each of several, so a popout figure can break out of its ring.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] The image is chosen in one pure, tested function: placed token, prototype token, then portrait, for wildcards and missing images.
- [x] The token keeps its whole shape: no crop, no rounded corners, no frame, at both sizes.
- [x] The composer and the Ledger card keep the portrait.
- [x] DESIGN.md, README and CHANGELOG describe the token.
- [x] `bun run test:run` and `bun run build` pass.
- [x] Verified live with the starter set's popout tokens, one character and three, in both of Foundry's themes.

## Comments

Built and verified live with ticket 05, on 2026-12-07: see its comments.
