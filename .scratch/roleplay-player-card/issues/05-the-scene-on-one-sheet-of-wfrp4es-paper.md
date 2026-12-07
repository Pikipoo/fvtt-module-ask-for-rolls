# 05: The scene on one sheet of wfrp4e's paper

**What to build:** On the Roleplay card, one sheet of `wfrp4e`'s read-aloud paper holds the whole scene (spec.md, The GM's words lead, and Layout, the Illustrated page). The sheet holds the narration (the GM's note, or "All eyes turn to {names}."), the Test line, and every character with its status and Prompt. Only the card's foot sits under it. The sheet is the system's `blockquote.parchment` without its wax seal: the torn `stamp-background.webp` paper and the system's drop-shadow. The narration is set in the system's header face. Several characters are rows on the paper, each with its image beside its name and status. Until ticket 06, one character keeps the same row on the paper. The accepted harness page that spec.md names shows the target.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] One sheet holds the narration, the Test line and the characters with their Prompts and Outcomes. The card's foot sits under the sheet, unchanged.
- [ ] Several characters are rows on the paper, in the GM's order, each with an image of about 52px beside its name and status.
- [ ] A long note wraps on the paper and is never clamped, and a one-line note such as "Roll it." still sits well on the sheet.
- [ ] With no note and only NPCs to see, there is no sheet, and the Test line leads to the foot, as before.
- [ ] The narration takes `wfrp4e`'s header face (Caslon Antique) where its classic chat font sets the names in Caslon. Everywhere else it keeps the host's face, as the names do.
- [ ] The art loads from the system by a path relative to the module's CSS, so it still loads when Foundry runs under a route prefix.
- [ ] Only `wfrp4e`'s art, font variable and shadow are drawn: no colour, font or image of the module's own. PRODUCT.md's binding visual constraint and DESIGN.md's Borrowed Palette, Inherited Type and No Extra Layer rules each name the Roleplay card's exception. README and CHANGELOG describe the paper.
- [ ] Text on the paper stays dark and readable in `wfrp4e`'s themed dark chat, in Foundry's light theme, and in the dark theme with `wfrp4e`'s theme off. The reverted build found that Foundry draws chat messages light in all three. If that holds, spec.md's Themes decision drops its plain-text fallback.
- [ ] `bun run test:run` and `bun run build` pass.
- [ ] Verified live with one character, three characters and only NPCs, with the classic font on and off, in the chat popout, and in a chat notification.

## Comments
