---
version: 1
slug: "public-templates-card-roleplay-hbs"
primary_target: "public/templates/card-roleplay.hbs"
related_targets: ["public/templates/partials/_card-character.hbs","src/styles/style.scss"]
---

# Roleplay card

Confirmed 2026-12-07 through `/impeccable shape`, a remake of the first Roleplay card. Feature: `.scratch/roleplay-player-card/` (spec.md, tickets 04 and 05).

## Scope and mode

- Mode: Operate, with the moment as its frame. The surface is the chat card a player gets for a Roll Request while "Roleplay cards for players" is on, in the chat sidebar (about 268px of content), the chat popout and the notifications.
- The GM's Ledger card, the Manager window, the composer and the stored state are untouched.

## Job and outcome

- A player mid-scene, voice running, glances at the chat: whose turn, what Test, and one press of Roll.
- Success: the card reads as the GM speaking in the adventure's own voice, the characters called on stand as their tokens do on the table, and Roll is still the obvious action.

## Chosen direction: The Sealed Missive

- The narration (the GM's note, or "All eyes turn to {names}.") on `wfrp4e`'s read-aloud paper, in its header face. The paper in every theme (a chat message's text is dark in all of them); the header face only under wfrp4e's classic chat font in the sidebar chat.
- Each character as its token, whole: placed token, else prototype, else portrait. 72px for one, 56px for each of several: the height of the rows beside it.
- No motion. Content, states, voice, outline and foot as before.

## Direction contract

THESIS: The card is the GM's voice on the system's own paper, with the cast standing beneath it as tokens. It refuses the ledger row: no list of tiles, no crop, no module-made chrome.

OWN-WORLD: Only `wfrp4e`'s materials: the torn `stamp-background.webp` sheet with its drop-shadow, Caslon Antique (`--header-font`) for the words on it, the host's `h3`/`h4` for names, the system's chat button for Roll, popout tokens in gold rings. No colour, font or image of the module's own.

STORY: The player reads what the GM says, sees who is called on, presses Roll if it is theirs, and watches the Outcome take the Prompt's place.

FIRST VIEWPORT: Top, full card width: the paper sheet holding the narration, the largest and lightest block. Under it, for one character: a 72px token on the left, its name in the host's `h3`, the Test line, then the status with Roll at the line's end. For several: the Test line once in `h3`, then each 56px token beside its `h4` name and status row. The Ledger foot closes the card.

FORM: The roleplay card's own composition, code-led. seed: none (pinned): "Borrow wfrp4e's art", "The GM's words" lead, "No motion", "use the actor token (instead of the actor picture)".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Settled live (2026-12-07)

- Tokens 72px and 56px: at 48px the popout figures read as icons.
- The paper shows in Foundry's light theme and with wfrp4e's theme off: Foundry draws chat messages light with dark text in every theme.
- Caslon Antique only in the sidebar chat and notifications under the classic font; the popout and the light theme keep Foundry's face, as the names do.
