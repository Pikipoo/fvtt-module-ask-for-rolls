# 21: Accessibility pass for 1.0.0

**What to build:** A full check of the composer, the card, the Prompt and the Manager against WCAG 2.2 AA, fixing what fails:
- keyboard-only use of every flow, with a sensible focus order and visible focus;
- labelled controls;
- contrast in Foundry's light and dark themes;
- status as icon and text, never colour alone;
- reduced motion respected;
- every string localized.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20

**Status:** ready-for-agent

- [ ] Compose, send, roll, remind, excuse, cancel and manage all work from the keyboard alone.
- [ ] Text and controls meet AA contrast in both themes.
- [ ] No status relies on colour alone, and nothing animates with reduced motion on.
- [ ] No string in the module's UI bypasses localization.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
