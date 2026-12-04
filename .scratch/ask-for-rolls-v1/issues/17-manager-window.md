# 17: Manager window

**What to build:** A GM window, opened from the token controls next to the composer, that lists the Open Roll Requests with their progress (Done out of Participants). From each entry the GM can jump to its card and use the card's GM actions. The list updates live and survives a reload.

**Blocked by:** 11, 13

**Status:** ready-for-agent

- [ ] Every Open Roll Request is listed with its progress, and Complete or Cancelled ones leave the list.
- [ ] Jump-to-card scrolls the chat to that card.
- [ ] The actions give the same results as on the card.
- [ ] The window works from the keyboard alone.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
