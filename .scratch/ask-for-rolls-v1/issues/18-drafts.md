# 18: Drafts

**What to build:** The composer can "Save as Draft" instead of Send. A Draft is seen only by the GM who saved it. The Manager window lists that GM's Drafts, and from there the GM can open one in the composer, Send it, or delete it. A sent Draft becomes a normal Roll Request and leaves the Drafts list.

**Blocked by:** 17

**Status:** ready-for-agent

- [ ] A Draft survives a reload and appears in the Manager of the GM who saved it only.
- [ ] Sending a Draft posts a normal Roll Request and removes the Draft.
- [ ] Deleting a Draft removes it.
- [ ] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.
