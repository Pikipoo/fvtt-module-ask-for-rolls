# 04: Each character as its token

**What to build:** On the Roleplay card, each character shows as its token instead of its actor's picture (spec.md, Token). An unlinked token's actor uses its placed token's image; any other actor uses its prototype token's image. A random-image wildcard or a missing image falls back to the actor's picture, and a deleted actor shows none, as before. The token is drawn whole, uncropped and unframed, so a popout figure can break out of its ring. It appears in today's rows; tickets 05 and 06 give it its place on the paper. The reverted build (`0c990ba`) has a tested lookup that can be revived.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] The image is chosen in one pure, tested function: placed token, then prototype token, then the actor's picture for a random-image wildcard or no image.
- [x] A token with a dynamic ring shows its image without the ring.
- [x] The token keeps its whole shape: no crop, no rounded corners, no frame.
- [x] Only the Roleplay card changes: the composer and the Ledger card keep the actor's picture.
- [x] DESIGN.md, README and CHANGELOG describe the token.
- [x] `bun run test:run` and `bun run build` pass.
- [x] Verified live with the starter set's popout tokens, one character and three, in both of Foundry's themes, and with a placed unlinked token if one can be placed on the test scene.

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

Verified live on 2026-12-07 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1), under the 4e Test Rules, by ticket 05's agent, on branch `worktree-agent-ad88cee89949bb030` with the integration branch (`3f139fb`) merged in, so on ticket 05's paper. The smoke test passed after the deploy and reload, in the Gamemaster's and Player1's clients, deployed hashes matching. Ticket 05's comment lists the cards, the cast and the cleanup.
- The placed unlinked token: `[ask-for-rolls-test] Scene` `DmfrF2MY44lLhQOl` was created, never activated, so no player saw it, with `[ask-for-rolls-test] Gunnar` `P2A9hO4muZhjNcFY`, a token of Gunnar with `actorLink: false` and its image set to `modules/wfrp4e-starter-set/art/gunnar.webp`, where Gunnar's prototype has `tokens/popout/gunnar.webp`. The Gamemaster viewed that scene, selected the token, and the composer took its synthetic actor (`Scene.DmfrF2MY44lLhQOl.Token.P2A9hO4muZhjNcFY.Actor.qbWReZE7UL1p6JXG`, owned by Player2) as its Participant. The scene was deleted afterwards, and the Gamemaster viewed Reikland again.

**Live:**
- **Popout tokens.** On Player1's cards, Amris, Else and Gunnar showed `modules/wfrp4e-starter-set/tokens/popout/*.webp`, their prototype tokens, not their portraits (`art/*.webp`): 52x52, `object-fit: contain`, `border-radius: 0px`, no border, every image loaded. The figures stand whole in their square, nothing cropped or framed.
- **One character and three.** One (Amris, and Gunnar): the token beside the `h3` name, the Test line and the status. Three (Amris, Else, Gunnar): a token on each row, in the GM's order.
- **Both themes.** Dark with the classic chat font, and light: the same tokens, sizes and whole shapes.
- **The placed unlinked token.** Player1's card showed `art/gunnar.webp`, the placed token's image, not the prototype's popout, beside "[ask-for-rolls-test] Gunnar", although the token sat on a scene Player1 never viewed.
- **The Gamemaster** kept the Ledger card, with no picture, on every card.

**Open:**
- No actor in the world has a dynamic ring, so the ring's subject was checked only by the unit tests. A random-image wildcard was not checked live either; the unit tests cover it. The composer's portraits weren't measured; their rule (`.participant img`) is unchanged.
- The starter set's popout figures fill only part of their square, so at 52px they read smaller than the full-body portraits they replace. Ticket 06's 104px token for one character is where that matters most.
