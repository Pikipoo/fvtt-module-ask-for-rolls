# 15: Notifications

**What to build:**
- A new Prompt for an actor the user owns brings a notification and a sound.
- The client setting "Sound on new Prompt" (on by default) turns the sound off.
- A player who connects while owning a Pending Participant is notified once.
- The GM is notified when a Roll Request becomes Complete.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Player1 gets a notification and a sound for a new Prompt, and no sound with the setting off.
- [ ] Player2 is not notified about a Prompt for an actor it does not own.
- [ ] Player1 connecting after the request was sent is notified once, not on every reload after rolling.
- [ ] The GM is notified when the Roll Request becomes Complete.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
