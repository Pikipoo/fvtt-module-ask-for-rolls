# 04: Each character as its token

**What to build:** On the Roleplay card, each character shows as its token instead of its actor's picture (spec.md, Token). An unlinked token's actor uses its placed token's image; any other actor uses its prototype token's image. A random-image wildcard or a missing image falls back to the actor's picture, and a deleted actor shows none, as before. The token is drawn whole, uncropped and unframed, so a popout figure can break out of its ring. It appears in today's rows; tickets 05 and 06 give it its place on the paper. The reverted build (`0c990ba`) has a tested lookup that can be revived.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [x] The image is chosen in one pure, tested function: placed token, then prototype token, then the actor's picture for a random-image wildcard or no image.
- [x] A token with a dynamic ring shows its image without the ring.
- [ ] The token keeps its whole shape: no crop, no rounded corners, no frame.
- [x] Only the Roleplay card changes: the composer and the Ledger card keep the actor's picture.
- [x] DESIGN.md, README and CHANGELOG describe the token.
- [x] `bun run test:run` and `bun run build` pass.
- [ ] Verified live with the starter set's popout tokens, one character and three, in both of Foundry's themes, and with a placed unlinked token if one can be placed on the test scene.

## Comments

Built on 2026-12-07, on branch `worktree-agent-a4daf7ca69cd9ef61` from the integration branch's tip, test-first. Not yet deployed.

**Built:**
- **`tokenImage`** (`src/ts/actors.ts`, revived from `0c990ba`), pure and tested in `actors.test.ts`: the placed token's image for an unlinked token's actor (`actor.token`), else the prototype token's; a random-image wildcard (`*` in the path, which no `<img>` can load) or no image falls back to the actor's picture. `roleplayContext` (`card.ts`) calls it, and a deleted actor still shows none.
- **The dynamic ring.** In Foundry 14.371, `texture.src` never holds the ring: the canvas draws it itself (`TokenRing`, `client/canvas/placeables/tokens/ring.mjs`). With the ring on, though, the canvas draws `ring.subject.texture` in place of `texture.src` (`ring.mjs:505-510`, and the token sheet's warning that the subject overrides the base texture, `applications/sheets/token/mixin.mjs:416-420`). A placed token fills its subject from `texture.src` through `CONFIG.Token.ring.subjectPaths`, or with `texture.src` itself (`client/documents/token.mjs:482-499`); a prototype token keeps only an explicit one (`common/data/data.mjs:606`, no derivation). So `tokenImage` takes the ring's subject when the ring is on and has one, else `texture.src`: the figure the canvas shows in the ring, without the ring. With the ring off, a leftover subject is ignored, as the canvas does. No installed package declares `tokenRingSubjectMappings`.
- **The image.** `_card-character.hbs` draws `<img class="character-token" src="{{img}}" alt="">`, as the harness page does. `.character-token` takes the old portrait's grid area at 3.25rem (52px), `object-fit: contain`, no border, no radius. `.character-portrait` was the Roleplay card's alone (the composer's portrait is `.participant img`, the Ledger card has no picture), so it left the shared portrait rule; the composer's 36px rounded portrait is unchanged.
- **Docs.** DESIGN.md (`roleplay-card-token`, 52px, no radius; a Do), `.impeccable/design-full.md` and `design.json` (the Roleplay card's token, its choice, the Shapes note), README, CHANGELOG and GLOSSARY.md say token where they said portrait for the Roleplay card.
- `bun run test:run` (372 tests, 5 of them `tokenImage`'s) and `bun run build` pass.

**Live:** pending: the agent that owns Foundry runs this ticket's live check (popout tokens, one character and three, both themes, a placed unlinked token if one can be placed, and the whole-shape box above).

**Open:**
- Tickets 05 and 06 make the same markup change and own the paper, the rows' layout and the one-character 104px token: expect a merge in `_card-character.hbs` and the `.character-token` rule.
- A ring's subject is often a cut-out sized to sit inside the ring (`ring.subject.scale`); shown whole at 52px it may look smaller than a plain token. To confirm on a ring-enabled token in the live check, if the world has one.
