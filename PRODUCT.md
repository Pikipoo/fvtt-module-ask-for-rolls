# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **GMs (primary):** any Game Master running Warhammer Fantasy Roleplay in Foundry VTT 14, under 4e or 5e Test Rules, who installs the module from its public release. This includes former Ask A Roll users. Their job: in the middle of a scene, ask one or more characters to roll, then see who has rolled and what came of it without stopping play. Assistant GMs get the same tools.
- **Players (Responders):** roll for the characters they own from a Prompt in chat, through the system's own roll dialog.

## Product Purpose

A GM sends a Roll Request, each Responder rolls from its Prompt, and the GM tracks every Response on one chat card. The GM no longer has to ask over voice who has rolled. Every roll still behaves exactly as the `wfrp4e` system makes it behave.

## Positioning

- **WFRP-native rolls.** The module opens the system's own dialogs with the GM's settings. Fortune, Dark Deal and GM rerolls, Add SL, targets, ammunition and opposed Tests work as if the module were not there, under both 4e and 5e Test Rules.
- **Survives reloads.** A Roll Request is a chat message that stores its own state, and the active GM's client records each Response in it (ADR-0001). Reloads, disconnects and late joins lose nothing. Ask A Roll v0.2.0 kept this tracking in memory and lost it.
- **Visibility control.** Outcomes can be Public, Sealed until a Reveal, Private, or GM-only. The module enforces the chosen visibility instead of trusting players to keep to it.

## Operating Context

- Tables play online over voice chat, with everyone in Foundry remotely. A player may be looking at another tab or window when a Prompt arrives, so notifications and the per-player sound carry it.
- Surfaces: the composer window (opened from token controls, a key binding, or the token HUD), the chat card (Prompt for Responders, Summary for everyone), the system's roll dialog, the Manager window, and notifications.
- Only one client writes to cards: `game.users.activeGM`. With no GM online, players can still roll, and the next active GM catches up when it connects.
- Everything runs inside Foundry's UI, in its windows and chat sidebar, under its light and dark themes.

## Capabilities and Constraints

- Foundry VTT 14 and the `wfrp4e` system only. That one system runs both editions, chosen by the world's Test Rules setting, so every Test path works under both.
- The v1 scope, behaviour and release slices (0.4.0 to 1.0.0) are in `.scratch/ask-for-rolls-v1/spec.md`. That file lists what v1 leaves out. The Roleplay card, added in 1.1.0, is specified in `.scratch/roleplay-player-card/spec.md`.
- `GLOSSARY.md` defines the domain terms (Roll Request, Participant, Responder, Prompt, Response, Outcome, Excused, Reset, Summary, Reveal, Draft) and the words to avoid.
- Settings: two key bindings, for the composer and the Manager window, one client setting ("Sound on new Prompt"), and one world setting, "Roleplay cards for players", which only GMs change. It is off by default.
- Every string goes through localization. English is the only language for now.
- Open: Drafts are seen only by the GM who saved them. Sharing them between GMs may come later.

## Brand Commitments

- Name: **Ask for Rolls** (`ask-for-rolls`), renamed from Ask A Roll (`askaroll`) in 0.3.0. MIT license.
- Binding visual constraint: no fonts or palette of its own. Windows use Foundry's standard window and form styles. The card uses the `wfrp4e` chat-card and chat-button look and follows Foundry's light and dark themes. Module CSS covers only layout and status markers. The one exception is the Roleplay card's narration, which may take `wfrp4e`'s own header font variable, but nothing of the module's own.

## Evidence on Hand

- v1.0.0, released 2026-12-05, ships the v1 features. v1.1.0, released 2026-12-09, adds the Roleplay card. The only media is the README's demo video, `docs/media/demo.mp4`, and its poster, `docs/media/demo-poster.jpg`, recorded for 1.0.0: they show the Ledger card only.
- No usage figures or user quotes yet. Do not invent any. Ask A Roll v0.2.0 existed, but there is no data on how it was used.

## Product Principles

1. **The system owns the roll.** The module asks and records. It never re-implements a `wfrp4e` dialog, roll card or reroll.
2. **The chat message is the record.** State lives where Foundry already persists it. Nothing that matters exists only in one client's memory.
3. **Visibility is enforced, not trusted.** The module upholds whatever the GM chose about who sees an Outcome.
4. **Built for a remote table.** A Prompt must reach a player who is not looking, and the GM must know where things stand without asking.

## Accessibility & Inclusion

WCAG 2.2 AA for everything the module draws:

- composing, sending, rolling, reminding, excusing, cancelling and managing all work from the keyboard;
- every control is a real, labelled button or input;
- text and controls meet AA contrast in both of Foundry's themes;
- status always shows as icon and text, never as colour alone;
- motion respects reduced-motion settings.
