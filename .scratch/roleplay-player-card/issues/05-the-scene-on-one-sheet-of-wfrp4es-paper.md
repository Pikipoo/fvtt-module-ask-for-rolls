# 05: The scene on one sheet of wfrp4e's paper

**What to build:** On the Roleplay card, one sheet of `wfrp4e`'s read-aloud paper holds the whole scene (spec.md, The GM's words lead, and Layout, the Illustrated page). The sheet holds the narration (the GM's note, or "All eyes turn to {names}."), the Test line, and every character with its status and Prompt. Only the card's foot sits under it. The sheet is the system's `blockquote.parchment` without its wax seal: the torn `stamp-background.webp` paper and the system's drop-shadow. The narration is set in the system's header face. Several characters are rows on the paper, each with its image beside its name and status. Until ticket 06, one character keeps the same row on the paper. The accepted harness page that spec.md names shows the target.

**Blocked by:** None (can start immediately).

**Status:** resolved

- [x] One sheet holds the narration, the Test line and the characters with their Prompts and Outcomes. The card's foot sits under the sheet, unchanged.
- [x] Several characters are rows on the paper, in the GM's order, each with an image of about 52px beside its name and status.
- [x] A long note wraps on the paper and is never clamped, and a one-line note such as "Roll it." still sits well on the sheet.
- [x] With no note and only NPCs to see, there is no sheet, and the Test line leads to the foot, as before.
- [x] The narration takes `wfrp4e`'s header face (Caslon Antique) where its classic chat font sets the names in Caslon. Everywhere else it keeps the host's face, as the names do.
- [x] The art loads from the system by a path relative to the module's CSS, so it still loads when Foundry runs under a route prefix.
- [x] Only `wfrp4e`'s art, font variable and shadow are drawn: no colour, font or image of the module's own. PRODUCT.md's binding visual constraint and DESIGN.md's Borrowed Palette, Inherited Type and No Extra Layer rules each name the Roleplay card's exception. README and CHANGELOG describe the paper.
- [x] Text on the paper stays dark and readable in `wfrp4e`'s themed dark chat, in Foundry's light theme, and in the dark theme with `wfrp4e`'s theme off. The reverted build found that Foundry draws chat messages light in all three. If that holds, spec.md's Themes decision drops its plain-text fallback.
- [x] `bun run test:run` and `bun run build` pass.
- [x] Verified live with one character, three characters and only NPCs, with the classic font on and off, in the chat popout, and in a chat notification.

## Comments

Verified live on 2026-12-07 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1), under the 4e Test Rules, on branch `worktree-agent-ad88cee89949bb030`. The smoke test passed after each deploy and reload, in the Gamemaster's and Player1's clients: `ask-for-rolls | Initializing` and `Ready`, no console error from the module, deployed hashes matching. Checked first on this ticket alone, then again after merging ticket 04 from the integration branch (`3f139fb`).
- The Gamemaster used the default client, Player1 (OWNER of Amris) an isolated one. The test cast was ticket 01's, with its ownership. The NPC was the world's **Aheth Flariel** `c2AvV2AUwjxPnvhe`, which no player owns, left untouched.
- Cards sent from the composer, with **Add actor**, Public: A, Amris, Perception, Hard, a four-line note; B, Amris, Else and Gunnar, Athletics, Average, no note; C, Gunnar, Athletics, Average, "Roll it."; D, Aheth alone, Perception, Hard, no note; E, the three, Cool, Challenging, a two-line note, sent while Player1's sidebar was collapsed. After the merge, A to D again, and a card for a placed unlinked token (ticket 04).
- Afterwards every card (5, then 5), the 2 roll messages and ticket 04's test scene were deleted, and the Gamemaster's `ask-for-rolls.choices` was set back. The world matched its baseline: 13 messages, the last `8fcpI26Ubc0xFJdN`, 74 settings (with **Roleplay cards for players** on, as found), 372 actors, 44 scenes, 105 journals, no Drafts. Player1's theme was set back to dark, and `wfrp4e`'s sidebar theme to on with the classic font.

**Built:**
- **The scene.** `card-roleplay.hbs` puts the narration, the Test line and the characters in one `div.card-scene`; only the foot (`_card-summary.hbs`) sits under it. CSS draws the sheet only while the scene holds a narration (`.card-scene:has(> .card-narration)`), so no new logic: `cardNarration` already returns nothing with no note and only NPCs (tested), and the scene then holds just the Test line, with no paper.
- **The paper.** `wfrp4e`'s `blockquote.parchment` without its wax seal (wfrp4e.css:4123-4131): `stamp-background.webp` as a `border-image` sliced at 150 with `fill`, on a 1rem edge (the system's is 25px), and its `drop-shadow(0 0 3px)` in Foundry's `--color-shadow-dark`. The art's URL is relative to the module's CSS (`../../systems/wfrp4e/ui/backgrounds/stamp-background.webp`, revived from `0c990ba`); Vite leaves it for runtime, as its build note says. `display: flow-root`, as the harness page has it, for ticket 06's float.
- **The rhythm.** The narration is `--font-size-16` with 1rem under it, and the card's Test line 0.5rem above the characters, so there is more space above the heading than below it. The harness page has 0.75rem under the narration; 1rem keeps to DESIGN.md's three spacing steps.
- **The face.** `var(--header-font)` on the narration only under `#interface:not(.theme-light) :is(#sidebar:not(.no-theme), #chat-notifications).classic-font`, where `wfrp4e` sets the names in Caslon (wfrp4e.css:2893, 2946).
- **The token.** `<img class="character-token" src="{{img}}" alt="">`, as the harness page draws it, at 3.25rem (52px) in the old portrait's grid area, for one character too until ticket 06. The dead `.character-portrait` left the shared portrait rule. Ticket 04's identical markup merged cleanly; its whole-shape rules (`object-fit: contain`, no border, no radius) joined the same rule.
- **The Test line** balances its lines (`text-wrap: balance` on `.card-title` and `.character-test`, Roleplay card only), since the live check showed "(+20)" alone on a line.
- **Docs.** PRODUCT.md's binding visual constraint, DESIGN.md's Borrowed Palette, Inherited Type and No Extra Layer rules and its Roleplay card entry (with `narration` and `roleplay-card-scene` tokens), `.impeccable/design-full.md` and `design.json` (the rules, the narration's type, the paper as the one borrowed shadow, the card previews on a sheet), README and CHANGELOG describe the paper. spec.md's Themes decision drops its plain-text fallback.
- `bun run test:run` (372 tests after the merge) and `bun run build` pass.

**Live** (Player1, chat sidebar 268px wide):
- **One sheet.** A, B, C and E: the narration, the Test line and every character with its token, status and **Roll** on one torn sheet; "Open" and the tally under it. The paper loaded from `http://localhost:30000/systems/wfrp4e/ui/backgrounds/stamp-background.webp`, with a 16px edge and `drop-shadow(rgb(17, 17, 17) 0px 0px 3px)`, and no wax seal.
- **Several characters (B, E).** "All eyes turn to Amris Emberfell, Else Sigloben, and Gunnar Hrolfsson.", the `h3` Test, then three rows in the GM's order, each a 52px token beside its `h4` name and status, **Roll** only on Amris.
- **Notes.** A's long note wrapped over six lines (seven with the classic font off) and was never clamped. C's "Roll it." sat on one line above Gunnar, the sheet still framing it.
- **Only NPCs (D).** No sheet (`border-image: none`, no edge): "Perception Test, Hard (-20)", then "Open".
- **Prompts and Outcomes on the paper.** Player1 rolled A with the mouse: "Done", then "Marginal Failure, 0 SL" at the line's end, and "Complete, 0 of 1 succeeded" under the sheet. On B, from the keyboard: Amris "Done" and "Success, +2 SL" at the line's end, "1 of 1 succeeded".
- **The face.** Dark theme, classic font: the narration in CaslonAntique 16px, rgb(17, 17, 17), as the `h3` names. Classic font off: Signika, as the names. Light theme: Signika, as the names. Chat popout (340px): Signika, as the names, on the paper with dark text. Chat notification (E, sidebar collapsed): CaslonAntique on the paper, as in the sidebar.
- **Themes.** Foundry draws the chat log `theme-light` in all three: `wfrp4e`'s themed dark chat (its parchment message), Foundry's light theme, and the dark theme with `wfrp4e`'s sidebar theme off (`#sidebar.no-theme`, Foundry's `ui/parchment.jpg` message). The narration's text was rgb(17, 17, 17) on the paper in each, so the sheet shows in all three and spec.md's fallback went.
- **The Test line's break.** Before `text-wrap: balance`: "Athletics Test, Average" over "(+20)" in B's `h3` and C's Test line. After: "Athletics Test," over "Average (+20)" in the dark, readable-font, light and popout views, and "Perception" over "Test, Hard (-20)" where Signika's larger `h3` needs two lines.
- **The GM** kept the Ledger card on every card, with no `.card-scene`.

**Open (the spec's open decisions, for the user to confirm):**
- **Wax seal:** off, the system's no-seal look, as recommended.
- **Light theme:** the sheet shows there, dark text on the paper on Foundry's light message.
- **"(+20)" with its word:** `text-wrap: balance` on the Test line keeps it. A non-breaking space isn't possible: the difficulty label is `wfrp4e`'s own string.
- Not verified: a route prefix (the URL is relative by construction), a real screen reader, 5e Test Rules (nothing here depends on them).
- Within the paper's 1rem edges at the sidebar's width, a Done character's Outcome often takes its own line at the line's end, under "Done", as ticket 02's wrap allows.
