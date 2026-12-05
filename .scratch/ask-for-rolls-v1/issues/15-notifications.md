# 15: Notifications

**What to build:**
- A new Prompt for an actor the user owns brings a notification and a sound.
- The client setting "Sound on new Prompt" (on by default) turns the sound off.
- A player who connects while owning a Pending Participant is notified once.
- The GM is notified when a Roll Request becomes Complete.

**Blocked by:** 01

**Status:** resolved

- [x] Player1 gets a notification and a sound for a new Prompt, and no sound with the setting off.
- [x] Player2 is not notified about a Prompt for an actor it does not own.
- [x] Player1 connecting after the request was sent is notified once, not on every reload after rolling.
- [x] The GM is notified when the Roll Request becomes Complete.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-04 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), under both Test Rules. The GM used the default client, and Player1 and Player2 each had an isolated one. The test actors were `[ask-for-rolls-test] Owned by Player1` (Player1: OWNER, Player2: NONE, confirmed with `foundry-mcp` `list-actor-ownership`) and `[ask-for-rolls-test] NPC`, which no player owned. Each client recorded three things: the toasts it showed (`#notifications li.notification`), every `game.audio.play` call, and the options of every card update. Every test document was deleted afterwards, including the `wfrp4e.editionSettings` setting that switching to 5e created. The world then matched its baseline, with Test Rules back on 4e.

**New Prompts.** Every card listed both actors. The GM got no toast for a new card.

| Test Rules | Card | What the players got |
| --- | --- | --- |
| 4e | A `8GygI8ak1OmUDznl` (Public, one Test) | Player1: "New Roll Request for [ask-for-rolls-test] Owned by Player1: Weapon Skill Test, Challenging (+0).", and `sounds/notify.wav` on the interface channel. Player2, whose client holds the card but who owns neither actor, got nothing. |
| 4e | B `eTvHZG9OkUR8b2fW` (Public, *all* of two Tests) | Player1 first unticked **Sound on new Prompt** under Configure Settings › Ask for Rolls. The toast named "Agility Test, Average (+20) and Willpower Test, Challenging (+0)", with no sound. Player2: nothing. |
| 5e | C `YT6eDhXMSx7Ile88` (Private, one Test) | With the sound back on, Player1 got "…: Toughness Test, Difficult (-1 SL)." and the sound. Player2's client held the whispered card (`visible: false`) and showed nothing. |
| 5e | D `cjZLSK0MBGigL7DY` (Public, *any* of two Tests) | With the sound off, Player1 got "…: Agility Test, Average (+2 SL) or Willpower Test, Challenging (+0 SL).", and no sound. Player2: nothing. |

**Connecting.** In each edition, a reload while both cards waited on Player1 showed one toast: "Waiting for your roll in the chat log: [ask-for-rolls-test] Owned by Player1." It names the actor once for both cards. Player1 then rolled until both of its rows were Done: `AcbExdR3XuVvE9xp`, `Of42cyEIwvID0aKN` and `GaSuMyzbrUCkkk5u` under 4e, `YKuCUwJzxMdnrqaB` and `CYP9uz4iyR9n0pGA` under 5e. After that, a reload showed nothing. The sound setting kept its value across reloads, in the client's `localStorage`.

**Completion.** The GM rolled the NPC on cards A (`Ebf1riy5pYubfDqn`) and C (`Q21CDApseT1DuAeG`), and got "Roll Request complete: Weapon Skill Test, Challenging (+0)." and "Roll Request complete: Toughness Test, Difficult (-1 SL).". On cards B and D, excusing the NPC made the Roll Request Complete, and the GM got its toast too. The players got none.

**No socket, confirmed live.** This settles the spec's "To confirm live" item for ticket 15.
- Every card write goes through `ChatMessage#update`. A `preUpdateChatMessage` hook runs only on the writing client, and adds the card's state before the write to the update's options, as `options["ask-for-rolls"].previous`.
- The server sends the options with the update to every client (Foundry 14.371 `client/data/client-backend.mjs:239, 275, 314, 337`).
- Live, the clients of the GM, Player1 and Player2 received every card update with `previous`.
- Each client compares the two states with the pure rule `notices` (`rules.ts`). Recording and Excuse were checked live. That Cancel announces nothing is covered by the unit tests only.

**Decisions:**
- A GM is never prompted: GMs send the Roll Request and can roll for any Participant.
- Reconnecting brings a toast but no sound. The player has just connected and is looking at the screen.
- Completion is told to every GM client, Assistant GMs included, not only to the GM who sent the card.
- Toasts name several Requested Rolls as "A or B" under *any* and "A and B" under *all*. The card's fallback text, shown where the module is inactive, now uses the same wording instead of "A, B".

**Open:**
- **Screen readers don't hear the toasts.** Foundry's notifications have no ARIA role or live region (`client/applications/ui/notifications.mjs:80-84, 359-369`). This belongs to ticket 21.
- **Rolls made with no GM connected.** Until a GM records such a roll, the card shows its Participant Pending, and reconnecting still notifies the owner (ticket 14).
- **Prompts enabled again.** Ticket 12's Reset and ticket 13's added Participants enable a Prompt that was not enabled before. `notices` will announce it like a new one, with the sound. Reminders (ticket 16) enable no Prompt, so `notices` will need something new to compare, such as a reminder time on the card. `previous` already holds the whole card state, so it needs no change.
- **Several GMs: not tested.** The world has no Assistant GM, and the live-test rules allow only one GM client. Ticket 14 covers several GMs.
- **A forged card.** A player can post a chat message with a `request` flag, and the owners of the actors it lists get a toast and the sound. The card renderer and the recorder trust that flag too. No ticket covers it. The toast is no worse than a whisper, which plays the same sound.
- Creating the test character logged an error from `wfrp4e-dwarfs`: its `createActor` hook (`scripts/dwarf-sheet.js:92`) reads the species of a character created without one. The error is not this module's.
