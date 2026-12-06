# 01: Roleplay card for a Roll Request with one Participant

**What to build:** The GM gains a world setting, **Roleplay cards for players**, off by default. With it on, a player looking at a Roll Request with one Participant and one Requested Roll sees the roleplay card (spec.md). The GM's note leads as narration, or "All eyes turn to {name}." when there is no note. Under it, the character is highlighted: its portrait, its name in the system's display heading, the Test line, its status, and the Prompt for its owners. The card's foot is unchanged. Every other card a player sees keeps today's look for now. GMs always see the ledger.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The setting is a world setting that only a GM can change, off by default. Changing it redraws the Roll Request cards already in the chat log for every player.
- [ ] With the setting on, a player who owns the Participant sees the roleplay card and rolls from its Prompt. A player who doesn't own it sees the same card without the Prompt.
- [ ] The narration is the GM's note when there is one, else "All eyes turn to {name}.", localized.
- [ ] The decision about which card a viewer gets is made in one place (spec.md, Later).
- [ ] With the setting off, and always for a GM, the card is today's ledger card.
- [ ] Nothing of the module's own draws colour, type, images, backgrounds, borders, shadows or motion. The name takes `wfrp4e`'s display heading under its classic chat font.
- [ ] PRODUCT.md no longer says the module has no world settings. DESIGN.md records the player card as a component. README and CHANGELOG describe the setting and the card.
- [ ] `bun run test:run` and `bun run build` pass.
- [ ] Verified live, as a player and as a GM, in both of Foundry's themes, with `wfrp4e`'s classic chat font on and off.
