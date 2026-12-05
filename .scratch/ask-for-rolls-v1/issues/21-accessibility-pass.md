# 21: Accessibility pass for 1.0.0

**What to build:** A full check of the composer, the card, the Prompt and the Manager against WCAG 2.2 AA, fixing what fails:
- keyboard-only use of every flow, with a sensible focus order and visible focus;
- labelled controls;
- contrast in Foundry's light and dark themes;
- status as icon and text, never colour alone;
- reduced motion respected;
- every string localized.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20

**Status:** resolved

- [x] Compose, send, roll, remind, excuse, cancel and manage all work from the keyboard alone.
- [x] Text and controls meet AA contrast in both themes.
- [x] No status relies on colour alone, and nothing animates with reduced motion on.
- [x] No string in the module's UI bypasses localization.
- [x] `bun run test:run` and `bun run build` pass. README and CHANGELOG describe the change.

## Comments

Verified live on 2026-12-05 in `fvtt-dev-world-1` (Foundry 14.371, `wfrp4e` 10.2.1, `warhammer-lib` 3.5.2), under the 4e and then the 5e Test Rules, in the dark theme, and in the light theme for contrast.
- The Gamemaster used the default client, Player1 an isolated one. Every flow below was driven by key presses. To save steps, a script sometimes put the focus straight on a card's button, once the way there had been checked by keyboard: Shift+C then Shift+Tab for a player, the window's key for a GM.
- The test documents: `[ask-for-rolls-test] Ingrid` (Player1: OWNER, with a Hand Weapon), `Bruno` (Player2: OWNER), `Goblin` and `Focus` (no owner), and a `[ask-for-rolls-test] HUD` scene. Cards included `hWbqZCGSRaVQjmBI`, `ajDCLkHV1Zvkk7yx`, `nKUBwFKcVZCHkAQt` and `mN4Dc2JMExo4CdN8` under 4e, `3zi6DV2hCinGYZGN` under 5e, and `aXIouzcZeCRxnBlr`, `4Uk739bg32AYofLz`, `lT3KKFqVKr9GPKKv` and `LkOUtzMG5fPpyPeH` on the last builds.
- Afterwards every test document was deleted, with the roll messages, the Gamemaster's `ask-for-rolls.choices` and the `editionSettings` document of the 5e switch. The world matched its baseline: the counts, Test Rules 4e, paused, the dark theme, and the Gamemaster's `core.keybindings` back to `{}`.
- The consoles showed only errors from elsewhere: the system's "`WFRP4eActiveEffectModel` must define a changes field" at each load, and the `createActor` hook error that ticket 20 describes.

**Fixed:**
- **Tab and Space on a card** (left by tickets 11, 13 and 16). Each button on a card carries `data-keyboard-focus` (`drawCard`). So on the Token layer, Tab moves between the buttons and Space presses one, instead of `core.cycleView` cycling the tokens and `core.pause` pausing (`client/helpers/interaction/keyboard-manager.mjs:188-198`, `client/canvas/layers/tokens.mjs:636-644`). Live: Tab from button to button, and Space on **Excuse** excused with the world still paused.
- **The focus when a card redraws** (tickets 11, 12 and 20). The log puts the new card in place after `renderChatMessageHTML` returns (`chat.mjs:1140-1145`), so `renderCard` holds the focus across it (`holdFocus` in `focus.ts`). It goes back to the same button, or else the button for the same Participant and Requested Roll, or else the next enabled button. With none left, it goes to the Participant's row, now `tabindex="-1"`, which a screen reader reads with its Outcome. The row takes `data-keyboard-focus` only then, so a row that a click focuses keeps Foundry's keys. Live:
  - Roll led to Reset for the GM, and Reset back to Roll.
  - A player's Roll led to their next Roll (5e). Their last Roll led to their row, read as "[ask-for-rolls-test] Ingrid Done Astounding Failure, -6 SL".
  - Excuse led to the next button, Cancel's **Yes** to Duplicate, and Edit's **Save changes** to Edit. Remind kept the focus.
- **Only from the keyboard.** A control that a click focused, which isn't `:focus-visible`, gets no focus back. Given back after a redraw, the focus could leave a button such as Reset under the GM's Space, which would press it instead of pausing the game. Live: a GM's **Roll** and the dialog's **Roll**, both clicked, left the focus on the page (`game.keyboard.hasFocus` false, so Space pauses). The same two by keyboard put it on Reset.
- **Dialogs.** Cancel's and Delete's confirms, **+ Actor…** and the item picker are modal, so Tab stays in them. `askModal` gives the focus back to the button that opened them once they are gone. A modal dialog keeps the page inert through its 0.25 s close (`client/applications/api/dialog.mjs:405-425`), so the focus goes back on its `close` callback, not on its answer. Live: **+ Actor…** opened with the focus in its select, and **Add** or Escape brought it back to **+ Actor…**. Cancel's confirm opened on **No**, and Escape brought the focus back to Cancel.
- **The system's Test dialog** opened from **Roll** takes the focus on its first enabled control, keeps Tab inside, and gives the focus back to **Roll** once it closes (`lockDialog`). Live under 4e and 5e: Enter rolled. Space on **Close Window** rolled nothing and brought the focus back. After the weapon picker's **OK**, the focus went into the dialog.
- **Windows** (tickets 17, 18 and 19). Tab loops at both ends of the composer and of the Roll Requests window (`loopFocus`): past them is the page, where Tab cycles the tokens. The composer gives the focus back to what opened it once it closes. The composer's key or the HUD's button on an open composer puts the focus in it, since autofocus works on a first render only (`application.mjs:1813`). Live:
  - Send from a duplicate brought the focus back to Duplicate.
  - The HUD opened a new composer with the focus on the kind.
  - The window's key put the focus on the first entry's first button, and Shift+Tab from there looped to **Show in chat**, the last (4e and 5e).
- **Send with a formula Foundry can't read** puts the focus on that formula, whose error describes it (`aria-describedby`), besides the error notification.
- **+ Selected tokens** and **+ Actor…** keep the focus when the Participants redraw, by id.
- **Screen readers hear the module's notifications** (ticket 15). `readAloud` copies each one into a polite live region of the module's own, `#ask-for-rolls-live`, visually hidden. Foundry's notifications have no live region (`client/applications/ui/notifications.mjs:80-84`), and neither has the chat log. Live: "No tokens are selected." for the GM, and the waiting notice on connect and a reminder for Player1.
- **Reduced motion.** Foundry animates a window's close, minimize and maximize whatever the preference (`foundry2.css:7088-7093`). Under `prefers-reduced-motion: reduce`, the module's windows and dialogs take 1 ms, kept above zero so that the `transitionend` a closing window waits for still fires (`application.mjs:1022`). Live, with the media emulated: the composer closed in 10 ms and a dialog in 6 ms, against 253 ms and 259 ms without.
- **The composer scrolls** when its content is taller than the window, as with large text. At 320 px high, Tab to **Save as Draft** scrolled it into view.

**Contrast** (WCAG 1.4.3 and 1.4.11) was measured in the page for every text run and status icon, against its effective background. Over a texture, the worst case uses the texture's darkest usual pixel (5th percentile) under dark text, and its lightest (95th) under light text.

| Surface | Light theme | Dark theme |
| --- | --- | --- |
| Card text | at least 10.1:1, on `parchment.jpg` | at least 12.15:1, on `parchment-texture.webp` |
| Composer text | at least 8.4:1 (the owner line) | at least 10.05:1 |
| Roll Requests window text | not measured | at least 12.8:1 |
| Confirm dialog text | not measured | at least 10.05:1 |
| Status icons: amber, green, red | 1.66, 2.07 and 3.82:1 | 1.8, 2.25 and 3.7:1 |

- Every text passes 4.5:1. Disabled controls, at 0.5 opacity, are exempt from 1.4.3.
- The amber and green icons fall under 3:1, as ticket 01 found. They are exempt from 1.4.11, because the text beside each icon carries the status. DESIGN.md's Icon Carries Colour Rule now gives these figures. Ticket 01's alternative, Foundry's `-border` variants, wasn't adopted: the spec names the level variables, so that change is the user's call.
- The focus shows: in the dark theme, a card button takes a 3 px outline over `wfrp4e`'s dark fill, and a focused row takes the browser's focus ring. Both were checked on screenshots.

**Colour alone:** every status, Outcome, check and **Offline** mark is an `inert` icon followed by localized text, checked in the templates and live.

**Localization:** a grep of `src/ts` and `public/templates` found no user-facing literal. All 140 keys in use are in `en.json`. The 16 not found as written are key prefixes completed at run time, or the names of settings and queries.

**Open:**
- **Reaching the chat log from the keyboard depends on Foundry.** On the Token layer Tab cycles the tokens, so a player comes in through the chat input. `core.focusChat` (Shift+C) doesn't focus Foundry 14.371's ProseMirror input on the first press after a load, only on the second (`client-keybindings.mjs:1177-1181`). From there, Shift+Tab passes the input's 11 buttons before the newest message. Live: 12 presses reached Ingrid's **Roll**, past a GM's roll card. A control outside a form on another message, such as a link, still stops Tab and Shift+Tab. A key that focuses the newest **Roll** would make this shorter, but it adds a key binding that the spec's Settings line doesn't list: the user's decision. GMs have the composer's and the window's keys.
- **The chat log has no live region**, so new messages aren't announced, the system's roll cards included (Foundry). After a roll, the focus on the row lets a screen reader read the Outcome.
- **Escape doesn't close a window** while a control in it has the focus (`keyboard-manager.mjs:405`). This is Foundry-wide.
- **The token HUD** opens on a right-click only (Foundry).
- **The system's Test dialog rolls on Enter** from any of its controls (`warhammer-lib`).
- **A composer opened from the Roll Requests window** gives the focus back to its opener only if the window wasn't redrawn meanwhile. Otherwise the window's key brings it back, as before.
- **Locked fields (ticket 03)** keep Foundry's 0.5 opacity and `disabled`, which screen readers announce. No other cue was added.
- **The disabled Send** isn't dimmed in the dark theme (Foundry's button styling).
- **An error that Foundry shows for the composer**, such as a refused formula, isn't copied into the live region. The focus moves to the field instead.
- **Not verified:** a real screen reader (the labels, the live region and the row were checked in the DOM only), forced-colours mode, the focus rings in the light theme, and the live region and reduced motion under 5e, though neither depends on the Test Rules.
- **No Vitest tests for `focus.ts` and `read-aloud.ts`.** They act on the DOM, which the spec leaves to live tests: no third seam, and no new dependency such as jsdom.
