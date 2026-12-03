# Foundry control workflow

Status: awaiting approval

Lets Claude Code run Foundry from a cold start, with no user action unless something fails.
Everything is verified live on 2026-12-03 unless marked [unverified]. **[source]** means read in source code but not observed.

## Facts this design rests on

| Fact | Evidence |
| --- | --- |
| Foundry is a portable Windows build, 14.371, port 30000 | started it, `/api/status` |
| `.env` credentials are the **server administrator's**, not an in-world user's | accepted once at `/auth`, reached `/setup` |
| `fvtt-dev-world-1` is the only world. Its only user is `Gamemaster`: GM, no password (stated by the user) | Join form, `game.users` |
| World and installed system are both wfrp4e 10.2.1, so launching needed no migration | `world.json`, `system.json`, launch |
| The bridge only starts in a GM client; `foundry-mcp` connected only after GM login | bridge `main.ts` [source], `get-world-info` before and after |
| `askaroll` 0.2.0 is installed but **not active** in the world | `game.modules` |
| A user already in the world is disabled in the Join form, so only one client can be Gamemaster | isolated-context probe |
| `isolatedContext` tabs have separate sessions | isolated-context probe |

Differences from the `foundry-session` skill: the select is `userId`, not `userid`. The world, bundle path, tool names, and SR5 controls do not apply.

## Preflight and login

Read `fetch('/api/status')` and `location.pathname` in Playwright, then act on the first matching row. Use the next row's check after each step.

| State | Step |
| --- | --- |
| Connection refused | Check no Foundry process exists, then `Start-Process` on `<FOUNDRY_INSTALL_PATH>\App\Foundry Virtual Tabletop.exe`, working directory `App`. Wait for port 30000. Read only `FOUNDRY_INSTALL_PATH`, with `node --env-file=.env -p process.env.FOUNDRY_INSTALL_PATH`, and convert it with `wslpath -w`. |
| `/auth` | Admin login with the `playwright-admin` server (below). |
| `/setup` | Check the world's `availability === 1` (verified) and that its `systemVersion` equals the installed system's. If either differs, stop: launching would migrate. Click `[data-package-id="fvtt-dev-world-1"] [data-action=worldLaunch]`, then wait for `active: true`. |
| `/join` | In `playwright`: choose `Gamemaster` in `#join-game-form select[name=userId]` and click `button[name=join]`. No password. |
| `/game` | Wait for `game.ready`. |

Then confirm, in this order:

1. `game.user.name === "Gamemaster"` and `game.user.isGM === true`.
2. `game.world.id === "fvtt-dev-world-1"` and `game.system.id === "wfrp4e"`.
3. `foundry-mcp` `get-world-info` returns the same two ids.

Resize the browser to at least 1366x768 first; 1249 px wide triggers Foundry's resolution error notification on every page.

| Failure | Recovery |
| --- | --- |
| Port never opens | Read the newest `Logs/error.*.log`, report it, stop. |
| Admin login rejected | One attempt only. Stop and report; never retry or guess. |
| Migration or compatibility prompt | Do not accept. Stop and report. |
| `Gamemaster` disabled in Join | Another client holds it, likely the user. Stop and ask; never kick. |
| `isGM` false, or another world or system | Stop and report. No writes. |
| `foundry-mcp` not connected | Wait 30 s, reload `/game` once, recheck `foundry-mcp-bridge` is active and `enabled`. Then report. |
| `foundry-mcp` process missing | Nothing listens on 31414-31416 in WSL: ask the user to reconnect that MCP server. |

## Secrets wiring

Only the admin login uses the password, so the main `playwright` server stays secret-free. A second entry is added to `.mcp.json`:

```json
"playwright-admin": {
  "type": "stdio",
  "command": "powershell.exe",
  "args": ["-NoProfile", "-NonInteractive", "-Command",
    "Set-Location $env:USERPROFILE; npx.cmd -y @playwright/mcp@latest --isolated --headless"],
  "env": {
    "PLAYWRIGHT_MCP_SECRETS_FILE": "${PWD}/.env",
    "WSLENV": "PLAYWRIGHT_MCP_SECRETS_FILE/p"
  }
}
```

`WSLENV` `/p` converts the path to its Windows form at launch, so the committed file holds no machine path. I ran this exact command and environment as a scratchpad process: both secrets resolved and the login worked. `${PWD}` expansion inside Claude Code's `env` block is [unverified] (`args` already uses it).

Login on `playwright-admin`, with no other calls in between:

1. `browser_navigate` to `/auth`.
2. `browser_type` `FOUNDRY_USERNAME` as text into `input[name=adminUsername]`, then `FOUNDRY_PASSWORD` into the second input (`form input >> nth=1` [unverified]).
3. `browser_evaluate` returning only `Number(value !== "FOUNDRY_PASSWORD")`. `0` means no secrets are loaded: clear the field and stop. (A missing secret is typed as its literal name [source].)
4. Click the submit button. Return only a numeric page state from `browser_evaluate`.
5. Launch the world, then `browser_close`.

Rules:

- **Redaction is a substring replace** [source, observed]. It turned `adminUsername` into `<secret>FOUNDRY_USERNAME</secret>Username`, which revealed the username. A password that is a common word would be revealed the same way. Hence the separate server, numeric-only results, and open question 2.
- No snapshot, screenshot, console, or network call while the password field is filled. Never call `browser_network_request` for `/auth`.
- Playwright's aria snapshot contains input values, passwords included [source].
- Leak check before any commit: count files containing the value, printing counts only. Last run: 11 saved files scanned, 0 hits.

## Tool routing

P = Playwright, F = `foundry-mcp`.

| Operation | Use | Fallback |
| --- | --- | --- |
| Start Foundry, server state | PowerShell, `/api/status` | none |
| Admin login, launch world | `playwright-admin` | open question 3 |
| Join, reload, UI clicks, screenshots | P | none |
| World, scene, actor, journal, compendium reads | F | P `browser_evaluate` on `game.*` |
| Module state, settings, console, our own UI | P | none |
| Chat message as an actor | F `create-chat-message` | P `ChatMessage.create` |
| Delete a chat message | P `game.messages.get(id).delete()`; F has no tool for it [source] | none |
| WFRP actor changes | F `wfrp4e-update-actor`, `wfrp4e-add-items` | P |
| Scene switch, tokens, playlists | F | P |
| This module's roll requests | P, on the module's real UI | none. `request-player-rolls` MUST NOT stand in for it |

## Development loop

1. `bun run test:run`, then `bun run build`.
2. Check the deploy target before answering the prompt: `dist/module.json` id is `ask-for-rolls`, the target is `<install>/Data/modules/ask-for-rolls`, and it is not a symlink (a symlink could point at a working copy). Anything else: do not deploy, report.
3. `printf 'y\n' | bun run deploy`. Never edit `deploy.sh` to skip the prompt. (The tests already cover piped `y`.)
4. `src/module.json` unchanged: reload `/game`. Changed: return to setup and relaunch the world, because Foundry caches manifests [unverified].
5. Run the smoke test. Confirm the served `scripts/module.js` matches `dist/` by hash.

`bun run watch` writes only `dist/`; it does not deploy.

## Automated testing

**Vitest keeps** pure logic, build output, and `deploy.sh`. **Live tests keep** whatever needs `game`, `Hooks`, documents, or the DOM.

**Smoke test for today's module:**

1. Reload `/game`, wait for `game.ready`.
2. `game.modules.get("ask-for-rolls")?.active === true`.
3. Console (level `info`) has `ask-for-rolls | Initializing` and `ask-for-rolls | Ready`.
4. No console error whose text or URL contains `ask-for-rolls`. Known noise, not failures: `WFRP4eActiveEffectModel must define a changes field` and `CONFIG.Dice.rollModes is deprecated` (warhammer-lib).

`ask-for-rolls` must first be enabled, once: merge `ask-for-rolls: true` into `core.moduleConfiguration`, keeping every other key, then reload.

**Future feature tests:** baseline, act through the module's UI, assert on documents and DOM for each client, clean up, compare with the baseline. The GM and a player run as two tabs in one Playwright server: GM in the default context, player in `isolatedContext: "player"`. The player needs its own user, since one user cannot join twice. A passwordless `[ask-for-rolls-test] player` user is enough, and adds no secret. Deferred until roll requests exist.

**Test data:** names start with `[ask-for-rolls-test]`. Record each created id and delete by id. Baseline = document counts per collection plus the last message id, taken after the bridge settles. The bridge writes its own settings (`lastConnectionState`) on GM login, so exclude `foundry-mcp-bridge.*`.

**Session-action test:** with F, whisper `[ask-for-rolls-test] ping` to `Gamemaster` (`whisperTo`, so no bubble) as the existing character `Gismondo`. Confirm its id and text with P, delete it with P, compare with the baseline.

**Evidence:** results go in the final report. Screenshots stay in Playwright's Windows output folder (`%TEMP%\.playwright-mcp`). Nothing is committed.

## Session control

Scope: world `fvtt-dev-world-1` only. Any other world means stop and ask.

| Allowed without asking | Ask first | Never |
| --- | --- | --- |
| Start Foundry, admin login, launch, join as Gamemaster | Deleting or updating documents that are not `[ask-for-rolls-test]` | Print, store, or screenshot the password |
| Reload, read anything in the world | Creating users, changing permissions | Modify `.env`, `.agents/`, `skills-lock.json`, the vendored skill |
| Build, test, deploy `ask-for-rolls` to the checked target | Enabling or disabling any module other than `ask-for-rolls` | Accept a migration |
| Enable `ask-for-rolls` in this world | Changing world settings or scenes players see | Kick or log out another client |
| Create, update, delete `[ask-for-rolls-test]` data | Stopping or restarting Foundry, returning to setup | Use a second GM login while one is active |
| | Commits, dependencies, deleting repo files | Guess a credential |

The first column follows from "you have permission to do all"; open question 4 confirms it.

## File changes

| File | Why |
| --- | --- |
| `docs/agents/foundry-control.md` (new) | The runbook: preflight, login, routing, loop, tests, session rules |
| `AGENTS.md` | One pointer line under "Agent skills" |
| `.mcp.json` | Add `playwright-admin` |
| `.env.template` | Say the credentials are the server administrator's |

No scripts, dependencies, or README change, so no new Vitest tests.

## Open questions

1. **Identity.** Acceptance criterion 1 says "logged in as `FOUNDRY_USERNAME`", but that is the administrator. Recommend: change it to `Gamemaster`.
2. **Password strength.** Recommend a long random admin password, because of the redaction side effect. You would change it in Foundry and `.env`; I cannot check it safely.
3. **Launch fallback.** `Start-Process ... --world=fvtt-dev-world-1` needs no admin login or secret at all [unverified]. It skips the admin gate. Recommend: keep the admin login as the path and leave this out.
4. **Standing permission.** Is the "Allowed without asking" column what you meant? Recommend: yes, for this world only.
5. **Setup exit.** May I return to setup when `module.json` changes? Recommend: yes, when no other user is connected.
