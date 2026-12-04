# 09: Private and GM-only

**What to build:** The composer offers Outcome Visibility: Public, Private or GM-only. Sealed comes in ticket 10.

| Outcome Visibility | Who sees the card | Roll messages |
| --- | --- | --- |
| Public | everyone | public |
| Private | the GMs and the Participants' owners | private |
| GM-only | the GMs and the Participants' owners | blind |

- Other players' rows show status only, never an Outcome they may not see.
- Under GM-only, the Responder sees "rolled" but not its own Outcome.
- Players never see rows for Participants that no player owns.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Each value gives the card audience and the roll-message mode in the table above, checked live from a GM client and from the clients of Player1 and Player2.
- [ ] Under Private, Player2 sees Player1's row status but not its Outcome.
- [ ] Under GM-only, Player1 sees "rolled" for its own Response.
- [ ] A player's card has no row for an NPC Participant, and the GM's card does.
- [ ] Vitest covers the visibility mapping.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
