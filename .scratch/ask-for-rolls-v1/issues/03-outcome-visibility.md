# 03 Outcome Visibility and Reveal

Status: needs-triage
Blocked by: 01
Release: 0.6.0

## Scope

- Outcome Visibility in the composer: Public, Sealed, Private or GM-only. See the table in `../spec.md`.
- Who sees the card, and what each viewer sees in other Participants' rows.
- Sealed:
  - rolls are made private;
  - the Responder sees its own Outcome, others see "rolled";
  - the Reveal happens automatically when the request is Complete, or early when the GM presses Reveal;
  - the Reveal changes the roll messages and the roll mode stored in each Test, so later re-renders stay public.
- Players never see rows for Participants that no player owns.

## Acceptance

- [ ] Each of the four values gives the card and roll-message visibility in the spec's table, checked from a GM client and a player client.
- [ ] Sealed: a player sees its own Outcome, not another player's, until the Reveal; then everyone sees both.
- [ ] After a Reveal, a Fortune "add SL" on a revealed roll leaves it public.
- [ ] GM-only: the Responder sees "rolled", not its Outcome.
- [ ] A player's card has no row for an NPC Participant.
- [ ] Vitest covers the visibility mapping.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG updated.
