# 06: One character as an illustrated page

**What to build:** With one character the viewer can see, the Roleplay card reads like an illustrated page (spec.md, Layout, the Illustrated page). The character's token, about 104px, stands at the end of the line on the paper. The narration, then the character's name and its Test line, wrap round the figure, following the token's own outline taken from its transparency. The status line, with its Prompt or Outcome, starts under the token. The accepted harness page that spec.md names shows the target, with the starter set's popout tokens.

**Blocked by:** 04, 05

**Status:** resolved

- [x] The token stands at the line's end, at the start of the sheet, and the words wrap its figure, not a square around it.
- [x] The status line, with the Prompt, or once rolled the Outcome in its place, starts under the token. Nothing overlaps the token.
- [x] A long note and a one-line note both compose. With "Roll it.", the name and the Test line fill the wrap beside the token.
- [x] The difficulty stays with its word: "(+20)" in "Athletics Test, Average (+20)" never stands alone on a line.
- [x] The name keeps the Two-Line Name Rule.
- [x] A token without transparency, such as square art with a painted background, gives a straight text edge. A token served from another origin does the same, with no console error.
- [x] DESIGN.md describes the illustrated page. README and CHANGELOG mention it.
- [x] `bun run test:run` and `bun run build` pass.
- [x] Verified live as a player: one character Pending, pressing **Roll** until the Outcome takes the Prompt's place, and a card that is Done. Checked in both of Foundry's themes, with the classic font on and off, and at the chat popout's width.

## Comments

Verified live on 2026-12-07 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, Playwright's Chromium 158), under the 4e Test Rules, on branch `worktree-agent-a13f77df106b40e73` from the integration branch's tip (`c7c25ed`). The smoke test passed after each deploy and reload, in the Gamemaster's and Player1's clients: `ask-for-rolls | Initializing` and `Ready`, no console error from the module, deployed hashes matching.
- The Gamemaster used the default client, Player1 (OWNER of Amris) an isolated one. The cast was ticket 01's, plus two actors made for this ticket and owned by Player1: `[ask-for-rolls-test] Square` `YJi1jgUUhAA9RUWW`, its token Foundry's opaque square icon `icons/skills/melee/blade-tip-orange.webp` (256x256, no transparent pixel), and `[ask-for-rolls-test] Faraway` `wjTkAIJhSgMhA0jv`, its token Gunnar's popout served from another origin, `http://127.0.0.1:30000/modules/wfrp4e-starter-set/tokens/popout/gunnar.webp`.
- Cards sent from the composer, with **Actor…**, Public: A, Amris, Perception, Hard, a four-line note; C, Amris, Athletics, Average, "Roll it."; B, Amris, Else and Gunnar, Cool, Challenging, no note; D, Square, Athletics, Average, "Roll it."; E, Faraway, Athletics, Average, a two-line note. After the last deploy, A again and Gunnar with "Roll it.".
- Afterwards the 7 cards, the 2 roll messages and the 2 test actors were deleted, and the Gamemaster's `ask-for-rolls.choices` was set back. The world matched its baseline: 13 messages, the last `8fcpI26Ubc0xFJdN`, 74 settings (with **Roleplay cards for players** on, as found), 372 actors, 44 scenes, 105 journals, no Drafts. Player1's theme was set back to dark, `wfrp4e`'s sidebar font to classic, and its sidebar collapsed again, as found.

**Built:**
- **The figure.** With one character (`isHighlighted`), `roleplayContext` puts its token in `figure`, and `card-roleplay.hbs` draws it as the scene's first child, before the narration, as the harness page does; `_card-character.hbs` draws a token only on the rows of several. CSS floats it to `inline-end` at 6.5rem (104px), stepping 0.5rem into the paper's top and end edges, with `shape-outside: var(--token, none)`, `shape-image-threshold: 0.35` and a 0.5rem `shape-margin` (the harness page's 0.375rem, moved to DESIGN.md's spacing steps, as ticket 05 did with 0.75rem). The one character's list and `li` become plain blocks, so the name and the Test line flow round the figure as the narration does, and the status line clears it.
- **`tokenShape`** (`src/ts/actors.ts`, pure and tested in `actors.test.ts`): the `url()` for `--token`, or none.
  - **Absolute.** The first deploy drew no outline: Chromium resolves a `url()` in a custom property against the stylesheet that reads it, so `modules/…/amris.webp` was fetched as `/modules/ask-for-rolls/modules/…/amris.webp`, a 404. The URL is now `new URL(src, document.baseURI).href`, which also holds under a route prefix.
  - **Escaped.** An owner can edit the token's path, so `"`, `\` and line breaks become CSS hex escapes: a quote or bracket can't end the string and add declarations. Handlebars escapes the attribute on top.
  - **Same origin only.** Chromium fetches a `shape-outside` image under CORS. Probed live with a cross-origin `--token` set by hand: "Access to image at 'http://127.0.0.1:30000/…/gunnar.webp' from origin 'http://localhost:30000' has been blocked by CORS policy" and "Failed to load resource: net::ERR_FAILED", and the float fell back to its box. So a token from another origin, or a `data:` URL, gets no `--token`.
- **The name** of the one character can't keep `line-clamp`: Chromium 158 lays a `-webkit-box` clamp out as a `flow-root` with `overflow: hidden`, a box that stands beside the float whole (measured 118px wide, the figure's box, not its outline). It is a block with `max-block-size: 2lh` and `overflow: clip`, which, unlike `hidden`, starts no formatting context: its lines wrap the figure, and it clips at two lines, with no ellipsis. Standard `line-clamp` is unsupported there.
- **"(+20)".** Beside the float neither `text-wrap: balance` nor `pretty` kept it with its word (both left "(+20)" alone, measured). `describeRoll` now joins a difficulty's modifier to its word with a no-break space (tested in the new `describe.test.ts`), so it holds on every card, the Ledger card and the Prompts' labels included.
- **The focus ring.** The one character's `li` is a block whose box runs under the figure, so its focus ring crossed the token (seen live after a keyboard roll). The sheet takes the ring instead (`outline: auto 1px` on `.card-scene:has(.card-character:focus-visible)`), only while a figure stands on it.
- **Docs.** DESIGN.md (the `roleplay-card-figure` token, 104px; the Roleplay card, the Two-Line Name Rule's exception and a Do), `.impeccable/design-full.md` and `design.json` (the one-character previews, their CSS and the Do), README, CHANGELOG, and spec.md's open decision on the Test line's break.
- `bun run test:run` (376 tests) and `bun run build` pass.

**Live** (Player1, chat sidebar 268px wide, the scene 250px):
- **The wrap.** A: the narration's lines end at the figure's outline (118, 122, 126, 140px wide) and run the full width once past it; the name and the Test line follow under it. C ("Roll it."): one line of narration, then "Amris Emberfell" on one line and "Athletics Test," / "Average (+20)" beside the figure, the status line 3px under the token. Both match the harness page.
- **Prompt to Outcome.** Player1 rolled C with the mouse: "Done", then "Astounding Success, +6 SL" at the line's end where **Roll** was, under the token, and "Complete, 1 of 1 succeeded" under the sheet. A, from the keyboard: "Done", "Impressive Failure, -5 SL", and the focus on the character, its ring round the sheet.
- **No transparency (D).** The text stops in a straight edge beside the square icon, with its 0.25rem margin. The long test name clipped at two lines ("[ask-for-" / "rolls-test]").
- **Another origin (E).** The figure shows, `--token` is absent (`shape-outside: none`), the narration stops in a straight edge, and the console has no error.
- **Several (B).** Unchanged: 52px tokens on their rows, the `h3` Test once.
- **Themes and fonts.** Dark with the classic font: the narration and name in CaslonAntique, the name 23.8px. Dark, classic font off: Signika, the name 28px, two lines for "Amris" / "Emberfell". Light: Signika, the same wrap. Chat popout (340px, the scene 238px): the same layout. The narration rgb(17, 17, 17) on the paper in each.
- **After the last deploy** (the 0.5rem shape margin): A and a "Roll it." card for Gunnar, which Player1 doesn't own, drew the same wrap, Gunnar with no **Roll**.
- **The GM** kept the Ledger card on every card.

**Open:**
- **No ellipsis** on the one character's name when it passes two lines: it clips. The rule holds; only the "…" is gone. Several characters keep `line-clamp`.
- **A token on another origin** gets a straight edge even when its server sends CORS headers (an S3 bucket set up for Foundry). Telling those apart would need a request first.
- Not verified: a route prefix (the URL is absolute from `document.baseURI` by construction), a ring-enabled token, Firefox, a real screen reader, 5e Test Rules (nothing here depends on them), a chat notification.
