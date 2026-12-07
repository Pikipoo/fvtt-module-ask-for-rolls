# 07: A quieter card, without the paper

**What to build:** At the user's request (2026-12-07, `/impeccable quieter`: "Remove the parchment background"), the Roleplay card drops `wfrp4e`'s read-aloud paper. The scene sits on the chat message's own ground, with no sheet, background, border or shadow. The GM's words still lead, by type alone: a step larger, in the system's header face under its classic chat font. The illustrated page, the tokens and every state stay as tickets 04–06 built them (spec.md, Third iteration).

**Blocked by:** 05, 06

**Status:** resolved

- [x] No `border-image`, `filter` or border on the scene; the paper's art path and shadow are gone from the module's CSS.
- [x] The one character's token no longer steps into the paper's edge: it floats inside the card, 0.25rem clear of the words before it and the line under it.
- [x] Without the sheet to close the scene, the card's two blocks, the scene and the foot, are 1rem apart, so the last status doesn't read as part of the foot.
- [x] The character's focus ring stays on the scene, without the rule that dropped the paper's shadow.
- [x] spec.md, PRODUCT.md, DESIGN.md, `.impeccable/design-full.md`, `design.json`, README and CHANGELOG no longer describe the paper. DESIGN.md's Borrowed Palette and No Extra Layer rules lose their exceptions; the Inherited Type exception (the narration's `--header-font`) stays.
- [x] `bun run test:run` (377) and `bun run build` pass.
- [x] Verified live as Player1 and as the GM.

## Comments

Verified live on 2026-12-07 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1), 4e Test Rules, on the integration branch. The smoke test passed after each deploy and reload, in the Gamemaster's and Player1's clients: `ask-for-rolls | Initializing` and `Ready`, deployed hashes matched, no console error from the module.

**Live:**
- **Cards, sent from the composer:** A `YowRNenJv4PLJBQ1`, Amris alone, Athletics, Average, with a long note; B `3DGRBwexO4Hn4JhJ`, Amris, Else and Gunnar, Perception, Hard, no note.
- **Player1, dark theme, classic font:** on both cards the scene has no `border-image`, `filter`, border or background. The narration is Caslon Antique, 16px, `rgb(17, 17, 17)`, on the chat message's own parchment. On A the 104px token floats at the line's end inside the message (margin `0 0 4px 4px`), the note wraps its outline, and "Athletics Test, Average (+20)" keeps "(+20)" with its word. On B the three 52px tokens sit in their rows. Nothing overflows the card. The first look showed "⌛ Pending" just 0.5rem above the foot's "⌛ Open", which read as two statuses in one list; the card's gap is now 1rem (`row-gap` 16px measured).
- **Player1, light theme:** dark text, no art, the narration in Signika at 16px, as ticket 05 set it outside the classic font.
- **The GM** kept the Ledger card on both.
- **Cleanup:** both cards deleted; the Gamemaster's `ask-for-rolls.choices` set back to its Weapon Skill, Average roll; Player1's theme back to dark and its sidebar collapsed. The world matched its baseline: 15 messages, the last `hQkzPxGtNQalQiUi`, 74 settings, 372 actors, 44 scenes, 105 journals, no Drafts, Roleplay cards on as found.

**Open:**
- Not re-checked: the chat popout, the classic font off, a chat notification, 5e Test Rules. No layout rule beyond the token's margins and the card's gap changed.
- `.impeccable/live/harness/roleplay-card.html` still draws the paper: it is the record of the accepted second-iteration layout, not the current look.
