# 05: The GM's words on wfrp4e's paper

**What to build:** On the Roleplay card, the narration, the GM's note or "All eyes turn to {names}.", sits on `wfrp4e`'s read-aloud paper, in the system's header face (spec.md, Look). It is the system's `blockquote.parchment` sheet without its wax seal: `stamp-background.webp` and its drop-shadow, loaded from the system so a route prefix still finds it. The paper shows in every theme, since a chat message's text is dark in all of them. The header face only comes with `wfrp4e`'s classic chat font.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] The paper holds a one-line note and a long one, which wraps and is never clamped.
- [x] Only `wfrp4e`'s art, font variable and shadow are drawn: no colour, font or image of the module's own.
- [x] Without a note and with only NPCs to see, there is no paper, and the Test line leads, as before.
- [x] PRODUCT.md's binding visual constraint and DESIGN.md's rules allow `wfrp4e`'s own art and fonts on the Roleplay card only. README and CHANGELOG describe the paper.
- [x] `bun run test:run` and `bun run build` pass.
- [x] Verified live in `wfrp4e`'s themed dark chat, in Foundry's light theme, and in the dark theme with the system's theme off, with the classic font on and off, and in the chat popout.

## Comments

Verified live on 2026-12-07 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1), under the 4e Test Rules, on branch `feature/improving-chat-cards-roleplay-and-immersivity`. The smoke test passed after each deploy: `ask-for-rolls | Initializing` and `Ready`, no console error from the module, deployed hash matching. Tickets 04 and 05 were built and checked together; ticket 04 points here.

**Built:**
- **`tokenImage`** (`actors.ts`, tested in `actors.test.ts`): the placed token's image for an unlinked token's actor, else the prototype's, else the portrait for a random-image wildcard or no image. `roleplayContext` uses it, so only the Roleplay card changed; the composer keeps the portrait.
- **The token** (`.character-token`): whole, `object-fit: contain`, no radius or border, 72px for one character and 56px for each of several, the height of the rows beside it. At 48px the starter set's popout figures read as icons.
- **The paper** (`.card-narration`): `wfrp4e`'s `blockquote.parchment` sheet without its seal, `stamp-background.webp` loaded from the system by a relative URL, a 1rem edge for the chat's width, and the system's drop-shadow on `--color-shadow-dark`. It shows in every theme: Foundry draws a chat message light, with text at rgb(17,17,17), in its light theme, its dark theme and with `wfrp4e`'s theme off, so the planned theme-off fallback was deleted.
- **The face**: Caslon Antique (`--header-font`) only in the sidebar chat and notifications under `wfrp4e`'s classic chat font. The popout and the light theme keep Foundry's face, as the names do there.
- **Headings** (finish review): the Test line and the names are `text-wrap: balance`, so "(-20)" no longer stands alone.

**Live** (cards sent from the composer with **Add actor**, Public, Perception; as Player1, who owns Amris):
- A: Amris, Else and Gunnar, Hard, a long note. B: the same three, no note. C: Gunnar alone, no note. Also the world's existing one-character card with the note "roule ta vie".
- Dark, themed, classic font: the paper leads on all four, the long note wrapping on it and a one-line note held by it; "All eyes turn to …" on the paper for B and C; tokens whole at 56px (A, B) and 72px (C); **Roll** only on Amris.
- Light theme: the paper, Signika text, dark on the paper; after the review fix, "Weapon Skill / Test, Hard (-20)" breaks evenly. An NPC alone (Aheth Flariel), no note: no paper, the Test line leads to the foot, in both themes. Theme off (`.no-theme`): the paper, dark text. Readable font: the paper, Signika. Chat popout (256px): Signika for narration and names, the Test line balanced over two lines. Chat notification: the same card as the sidebar.
- Player1 pressed **Roll** on B: the system's Perception dialog opened, and "Done" and "Impressive Failure, -4 SL" took the Prompt's place beside Amris's token.
- Cleanup: the test cards and the roll message were deleted, and Player1's client theme settings were restored. Two more cards for the review round (`7aJF6vxb6kNYvHty`, `fwgFoQGwnK8tUc6h`) were deleted too. The world matched its baseline: 13 messages, the last `8fcpI26Ubc0xFJdN`, 74 settings, 372 actors, no Drafts. The Gamemaster's remembered composer choices (`ask-for-rolls.choices`) now hold Perception, Hard: their earlier value was not recorded.

**Open:**
- Not verified live: a placed unlinked token (no token was placed on the scene; the unit tests cover it), a random-image token, 5e Test Rules, and a real screen reader.
