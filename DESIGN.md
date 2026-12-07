---
name: Ask for Rolls
description: Roll Requests for WFRP in Foundry VTT 14, drawn entirely in Foundry's and wfrp4e's own visual language.
colors:
  level-success: "#26b231"
  level-warning: "#ee9b3a"
  level-error: "#ce0707"
  text-secondary-light: "#333333"
  text-secondary-dark: "#e7d1b1"
  bright-fill: "#ee9b3a"
  bright-ink: "#0b0a13"
typography:
  body:
    fontFamily: "Signika, ui-sans-serif, sans-serif"
    fontSize: "0.875rem"
  label:
    fontFamily: "Signika, ui-sans-serif, sans-serif"
    fontSize: "0.75rem"
  card-name:
    fontFamily: "inherit"
    fontWeight: 700
  character-name:
    fontFamily: "inherit"
  character-name-several:
    fontFamily: "inherit"
  narration:
    fontFamily: "inherit"
    fontSize: "1rem"
rounded:
  portrait: "4px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
components:
  button-send:
    backgroundColor: "{colors.bright-fill}"
    textColor: "{colors.bright-ink}"
  participant-portrait:
    rounded: "{rounded.portrait}"
    size: "36px"
  participant-owners:
    textColor: "{colors.text-secondary-light}"
    typography: "{typography.label}"
  participants-pane:
    width: "18rem"
  composer-window:
    width: "780px"
  roleplay-card-scene:
    padding: "{spacing.md}"
  roleplay-card-narration:
    typography: "{typography.narration}"
  roleplay-card-token:
    size: "52px"
  roleplay-card-figure:
    size: "104px"
  roleplay-card-name:
    typography: "{typography.character-name}"
  roleplay-card-name-several:
    typography: "{typography.character-name-several}"
---

# Design System: Ask for Rolls

<!-- impeccable:design-map -->
Name: Ask for Rolls
Colors (Foundry's own, read only through its variables): primary: bright-fill #ee9b3a (`--color-warm-1`) with bright-ink #0b0a13 (`--color-cool-5`) as its text, on the Send button only; tertiary (status icons): level-success #26b231, level-warning #ee9b3a, level-error #ce0707 (`--color-level-*`); neutral: text-secondary-light #333333 / text-secondary-dark #e7d1b1 (`--color-text-secondary`)
Fonts: Signika (body, label); inherit (card-name); the host's `h3` (character-name), `h4` (character-name-several); inherit at `--font-size-16`, or `wfrp4e`'s `--header-font` under its classic chat font (narration)
Spacing: xs 0.25rem, sm 0.5rem, md 1rem
Radius: portrait 4px (the composer's; a Roleplay card's token has none)
North Star: "The Quiet Ledger", for the GM's surfaces
Roleplay card: what a player gets while the GM's "Roleplay cards for players" is on. One sheet of `wfrp4e`'s read-aloud paper holds the scene: its `blockquote.parchment` without the wax seal (`stamp-background.webp` as a 1rem `border-image` with `fill`, by a path relative to the module's CSS, and a 3px `drop-shadow` in `--color-shadow-dark`). On it, the GM's note leads as narration, or "All eyes turn to {names}.", at `--font-size-16`, in `wfrp4e`'s `var(--header-font)` (Caslon Antique) where its classic chat font sets the names in Caslon (the sidebar chat and the notifications, outside the light theme) and in the host's face elsewhere, as the names. With one character called on, the sheet reads as an illustrated page: its token, 104px and whole, opens the sheet at the line's end, stepping 0.5rem into the paper's edge, and the narration, then the name in the host's `h3`, which `wfrp4e`'s classic chat font draws in Caslon Antique small caps, then the Test, wrap its figure along the outline its own transparency draws (`shape-outside` from the token, `--token`, with a 0.5rem margin). A token with no transparency, or one served from another origin, which gets no shape, since Chromium fetches a shape's image under CORS, gives a straight text edge. The status line, its status, Outcome and Prompt on one wrapping line, starts under the token, and the character's focus ring goes round the sheet, since its own box runs under the figure. Several Requested Rolls follow the Completion Rule's wording, each on its own line with its Prompt. Once a roll is made its Outcome takes the Prompt's place at the line's end, and every other state shows the Ledger card's marks. With several characters the player can see, none is highlighted: the narration names them all, the Test follows once in the host's `h3`, then each character in the GM's order, the token beside two rows: its name in the host's `h4` (Caslon Pro bold under the classic font), then its status and Requested Rolls as above. A player's own characters differ only by their Prompts and the marks Outcome Visibility gives a Responder. The Test line balances its lines (`text-wrap: balance`) where nothing floats beside it. Beside the token, where that doesn't keep a difficulty's "(+20)" with its word, a no-break space does. With no note and only NPCs to see, there is no sheet: the Test in the host's `h3` leads straight to the foot. The sheet shows in every theme, since Foundry draws chat messages light, with dark text, in its light theme, its dark theme and with `wfrp4e`'s theme off. The Ledger card's foot closes the card, under the sheet. Beyond `wfrp4e`'s paper, header face and shadow, it adds no look of its own.
Rules:
- The Borrowed Palette Rule. Every colour in module CSS is a `var(--color-…)` from Foundry. The one exception is the Roleplay card's scene, which draws `wfrp4e`'s own art, its read-aloud paper, never an image or colour of the module's own.
- The Icon Carries Colour Rule. A status colour goes on the `<i>` only, never on the text beside it.
- The Inherited Type Rule. Module CSS may set `font-weight` and `font-size: var(--font-size-…)`, never `font-family`. The one exception is the Roleplay card's narration, which takes `wfrp4e`'s `var(--header-font)` where the system's classic chat font sets the names in Caslon, never a face of the module's own.
- The Two-Line Name Rule. A long Participant name wraps to at most two lines (`line-clamp: 2`, `overflow-wrap: anywhere`). The Roleplay card's one character clips its name at two lines instead (`max-block-size: 2lh`, `overflow: clip`), with no ellipsis, since `line-clamp`'s box would stand beside the token whole rather than wrap its figure.
- The No Extra Layer Rule. A module element never draws a background, border or shadow of its own. The one exception is the Roleplay card's scene, which draws `wfrp4e`'s read-aloud paper and its drop-shadow as the system's `blockquote.parchment` does, without the wax seal.
Don't:
- Don't add a font, a colour literal, or a module-owned colour variable.
- Don't build a portrait grid or a checkbox grid of every roll, as Ask A Roll v0.2.0 did.
- Don't split the composer into tabs or a wizard.
- Don't convey status by colour alone, or colour the status text itself.
- Don't add shadows, backgrounds, borders or motion beyond what Foundry and `wfrp4e` already draw. The Roleplay card's scene alone borrows `wfrp4e`'s read-aloud paper and its shadow.
- Don't restyle Foundry's or `wfrp4e`'s buttons.
Do:
- Do read every colour from a Foundry variable: `--color-level-success`, `--color-level-warning`, `--color-level-error`, `--color-text-secondary`.
- Do use Foundry's own classes for controls: `button.bright` for the single primary action, `form-group stacked` for fields, `fieldset` and `legend` for each Requested Roll, and `wfrp4e`'s `chat-button` on the card.
- Do show every status as an `inert` icon plus localized text, coloured on the icon only.
- Do keep spacing to 0.25rem, 0.5rem and 1rem.
- Do give a character's name on the Roleplay card the host's `h3`, or `h4` for each of several under the Test's `h3`, so `wfrp4e` draws it, never a face of the module's own.
- Do show a character on the Roleplay card as its token, whole (`object-fit: contain`, no radius, no border), so a popout figure breaks out of its ring. The composer keeps the actor's portrait.
- Do let the words wrap the one character's token by its own outline, with its URL absolute, escaped for CSS, and only from Foundry's origin (`tokenShape`).
- Do lay out rows with CSS Grid and named areas, and stack the composer below a 600px container width. The Roleplay card's one character is the exception: its list and row are plain blocks (`display: block`), so the words wrap its floated token.
- Do check every change in both of Foundry's themes.
- Do stop the module's window animations under `prefers-reduced-motion`, which Foundry ignores.
Map: src/styles/
Full: .impeccable/design-full.md (read a section when you need its detail)
