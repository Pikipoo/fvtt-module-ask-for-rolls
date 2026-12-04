# 06 Manager window, Drafts, token HUD, Roll for NPCs

Status: needs-triage
Blocked by: 04
Release: 1.0.0

## Scope

- Manager window: Open Roll Requests and Drafts, with jump-to-card, Send or delete a Draft, and the lifecycle actions.
- Drafts: Save as Draft in the composer. A Draft is seen only by the GM who saved it.
- A token HUD button opens the composer with that token, or with all selected tokens.
- "Roll for NPCs" on the card rolls every Pending Participant no player owns, with the dialog skipped.
- The composer remembers each GM's last choices, apart from the Participants.
- Accessibility pass over every window and the card against WCAG 2.2 AA, as listed in the spec.

## Acceptance

- [ ] A Draft survives a reload, then Sends as a normal Roll Request and leaves the Drafts list.
- [ ] The Manager lists Open requests across reloads, and its actions match the card's.
- [ ] The token HUD button preselects the right tokens.
- [ ] "Roll for NPCs" records every NPC with no dialog.
- [ ] Composer, card, Prompt and Manager can be used with the keyboard alone, and status never relies on colour alone.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG updated. Released as 1.0.0, with `src/module.json` and `package.json` bumped together.
