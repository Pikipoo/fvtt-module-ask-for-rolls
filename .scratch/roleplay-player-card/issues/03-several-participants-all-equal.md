# 03: Roll Requests with several Participants, all equal

**What to build:** With the setting on, a player looking at a Roll Request with several Participants they can see gets the roleplay card too. No character is highlighted. Every character has the same weight, in the order the GM sent them: portrait, name, status, and its Requested Rolls with every state from 02. A player's own characters differ only by their Prompts. A player who owns none of them sees the same card. With no note, the narration names everyone: "All eyes turn to Amris, Else and Gunnar."

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] Every Participant the player can see has the same weight, in the GM's order. NPCs stay hidden from players and are never named.
- [ ] The player's own characters carry their Prompts. Everything else on the card is the same for every player.
- [ ] With no note, "All eyes turn to {names}." lists the Participants the player can see, with the language's list format.
- [ ] A Roll Request whose only Participants are NPCs leads with the GM's note, or with the Test line when there is no note, over the card's foot.
- [ ] A Roll Request with one Participant the player can see, beside NPCs, highlights it as in 01.
- [ ] DESIGN.md, README and CHANGELOG describe the card with several Participants.
- [ ] `bun run test:run` and `bun run build` pass.
- [ ] Verified live with three Participants, as a player who owns one, a player who owns two, and a player who owns none, in both of Foundry's themes.
