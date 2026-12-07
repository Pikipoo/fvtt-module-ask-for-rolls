# 04: Each character as its token

**What to build:** On the Roleplay card, each character shows as its token instead of its actor's picture (spec.md, Token). An unlinked token's actor uses its placed token's image; any other actor uses its prototype token's image. A random-image wildcard or a missing image falls back to the actor's picture, and a deleted actor shows none, as before. The token is drawn whole, uncropped and unframed, so a popout figure can break out of its ring. It appears in today's rows; tickets 05 and 06 give it its place on the paper. The reverted build (`0c990ba`) has a tested lookup that can be revived.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The image is chosen in one pure, tested function: placed token, then prototype token, then the actor's picture for a random-image wildcard or no image.
- [ ] A token with a dynamic ring shows its image without the ring.
- [ ] The token keeps its whole shape: no crop, no rounded corners, no frame.
- [ ] Only the Roleplay card changes: the composer and the Ledger card keep the actor's picture.
- [ ] DESIGN.md, README and CHANGELOG describe the token.
- [ ] `bun run test:run` and `bun run build` pass.
- [ ] Verified live with the starter set's popout tokens, one character and three, in both of Foundry's themes, and with a placed unlinked token if one can be placed on the test scene.

## Comments
