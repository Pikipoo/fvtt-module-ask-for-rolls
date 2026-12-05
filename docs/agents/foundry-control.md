# Foundry control

Operate the user's Foundry VTT: start it, log in, deploy and test `ask-for-rolls`, and run session actions. The user does nothing unless a step fails.

| Term | Value |
| --- | --- |
| Test world | `fvtt-dev-world-1` (system `wfrp4e`). Every write stays in this world. |
| GM | User `Gamemaster`, no password |
| Players | Users `Player1`, `Player2`, `Player3`, no password |
| Assistant GM | User `AssistantGM`, role Assistant GM, no password. It is part of the baseline: keep it. For a test that needs a second GM client, join it in an isolated context, as you would a player. This is the one exception to "Open a second GM client" under Never; a second `Gamemaster` client is still forbidden |
| Server admin | `FOUNDRY_USERNAME` and `FOUNDRY_PASSWORD` in `.env`: for `/auth` only, not a world user |
| URL | `http://localhost:30000`, from the Windows-side Playwright browser |

Where the `foundry-session` skill disagrees, follow this file. It is written for another world and system.

## Reach the game

Use `playwright` unless a step names `playwright-admin`. Resize to at least 1366x768, or Foundry shows a resolution error on every page. Read `fetch('/api/status')` and `location.pathname`, act on the matching state, then read them again until the state is `/game`.

| State | Action |
| --- | --- |
| Connection refused | [Start Foundry](#start-foundry) |
| `/auth` | [Admin login](#admin-login) |
| `/setup` | [Launch the world](#launch-the-world), in `playwright-admin` |
| `/join` | Choose `Gamemaster` in `#join-game-form select[name=userId]`, then click `#join-game-form button[name=join]` |
| `/game` | Wait for `game.ready`, then [confirm](#confirm) |

### Start Foundry

Read only the install path from `.env`:

```bash
foundry=$(node --env-file=.env -p process.env.FOUNDRY_INSTALL_PATH)
app=$(wslpath -w "$foundry/App")
tasklist.exe | grep -i foundry || powershell.exe -NoProfile -NonInteractive -Command \
  "Start-Process -FilePath '$app\\Foundry Virtual Tabletop.exe' -WorkingDirectory '$app'"
```

Done when `Get-NetTCPConnection -State Listen -LocalPort 30000` returns a row.

### Admin login

The password value stays out of context, tool arguments, files, screenshots, and logs. Playwright MCP masks secrets by plain substring replacement, so a masked word inside other text reveals the secret. Keep output from `playwright-admin` to numbers.

Run these on `playwright-admin`, with nothing in between:

1. `browser_navigate` to `http://localhost:30000/auth`.
2. `browser_type` the text `FOUNDRY_USERNAME` into `input >> nth=0`, then the text `FOUNDRY_PASSWORD` into `input >> nth=1`. The server substitutes the values.
3. `browser_evaluate` `() => Number(document.querySelectorAll("input")[1].value !== "FOUNDRY_PASSWORD")`. On `0` no secrets are loaded: clear both fields, stop, and report.
4. `browser_click` the submit button.
5. `browser_evaluate` `() => ({"/auth":1,"/setup":2,"/join":3,"/game":4}[location.pathname] ?? 0)`. Done on `2`. On any other value, report it and stop: one attempt only.

Between steps 2 and 4, take no snapshot or screenshot and read no console or network output. At any time, leave the `/auth` request body unread.

### Launch the world

Return only numbers here too.

1. `game.worlds.get("fvtt-dev-world-1").availability` is `1`, and `systemVersion` in the world's `world.json` equals the `version` in `Data/systems/wfrp4e/system.json`. Otherwise stop and report: launching would migrate the world.
2. The launch control shows only on hover, so `browser_click` times out. Call `.click()` on `[data-package-id="fvtt-dev-world-1"] [data-action=worldLaunch]` in `browser_evaluate`.
3. Done when `/api/status` reports `active: true` and this world. If a dialog opens instead, leave it and report it.
4. `browser_close` on `playwright-admin`.

### Confirm

All three, every session, before any write:

1. `game.user.name === "Gamemaster"` and `game.user.isGM === true`.
2. `game.world.id === "fvtt-dev-world-1"` and `game.system.id === "wfrp4e"`.
3. `foundry-mcp` `get-world-info` returns the same ids. Its bridge runs only inside a logged-in GM client.

### Recovery

| Failure | Do |
| --- | --- |
| Port stays closed | Read the newest `Logs/error.*.log` in the install, then report |
| `Gamemaster` is disabled on Join | Another client holds it, likely the user: ask |
| Wrong user, role, world, or system | Report, with no writes |
| `foundry-mcp` not connected | Wait 30 s and reload `/game` once. Then check that `foundry-mcp-bridge` is active and its `enabled` setting is true, and report |
| Nothing listens on 31414-31416 in WSL | Ask the user to reconnect the `foundry-mcp` server |
| The same step fails 3 times | Report |

## Tool routing

| Operation | Use | Fallback |
| --- | --- | --- |
| Read worlds, scenes, actors, journals, compendiums | `foundry-mcp` | Playwright `browser_evaluate` on `game` |
| Change actors, scenes, tokens, playlists | `foundry-mcp` | Playwright |
| Chat as an actor | `create-chat-message` | Playwright `ChatMessage.create` |
| Delete a chat message | Playwright `game.messages.get(id).delete()` | none |
| UI, console, module state, settings, screenshots | Playwright | none |
| `ask-for-rolls` roll requests | Playwright, through the module's own UI | none: `request-player-rolls` tests the bridge, not this module |

## Development loop

1. `bun run test:run`, then `bun run build`.
2. Deploy only to the checked target. `deploy.sh` deletes and replaces it, and its y/N prompt stays:

   ```bash
   foundry=$(node --env-file=.env -p process.env.FOUNDRY_INSTALL_PATH)
   [[ $(node -p 'JSON.parse(fs.readFileSync("dist/module.json", "utf-8")).id') == ask-for-rolls ]] &&
     [[ ! -L $foundry/Data/modules/ask-for-rolls ]] &&
     printf 'y\n' | bun run deploy
   ```

3. Reload `/game`. If `src/module.json` changed, return to setup and relaunch instead, when no other user is connected.
4. Compare `sha256sum dist/scripts/module.js` with the SHA-256 of `/modules/ask-for-rolls/scripts/module.js` fetched in the page with `cache: "no-store"`.
5. Run the smoke test.

## Automated testing

Vitest keeps pure logic, build output, and shell scripts. Live tests keep what needs `game`, hooks, documents, or the DOM.

### Smoke test

Reload `/game` and wait for `game.ready`. All must hold:

- `game.modules.get("ask-for-rolls")?.active === true`
- Console, level `info`: `ask-for-rolls | Initializing` and `ask-for-rolls | Ready`
- No console error whose text or URL contains `ask-for-rolls`

Not failures: the error `WFRP4eActiveEffectModel must define a changes field` and the `CONFIG.Dice.rollModes is deprecated` warnings.

If the module is inactive, merge `ask-for-rolls: true` into the `core.moduleConfiguration` setting, keeping every other key, then reload.

### Feature tests

1. Baseline: document count per collection plus the last message id, after `foundry-mcp` connects. The bridge writes its own `foundry-mcp-bridge.*` settings on GM login, so leave them out.
2. Act through the module's UI.
3. Assert on documents and DOM, in each client.
4. Clean up: names start with `[ask-for-rolls-test]`. Record each created id, delete by id.
5. Done when the baseline matches.

For a GM and a player at once, keep the GM in the default context and open the player with `browser_tabs` `isolatedContext: "player"`. Join there as `Player1`, `Player2` or `Player3`: a user already in the world is disabled on Join, so each client needs its own.

### Chat test

With `foundry-mcp`, send `[ask-for-rolls-test] ping` as actor `Gismondo` with `whisperTo: ["Gamemaster"]`. Confirm the returned id in Playwright, delete it there, and compare the baseline.

Screenshots stay in Playwright's Windows output folder: omit `filename`, which writes under a stray `C:\home\` instead. Results go in the report.

## Session control

| Without asking | Ask first | Never |
| --- | --- | --- |
| Start Foundry, admin login, launch, join as `Gamemaster` | Change or delete anything without the `[ask-for-rolls-test]` prefix | Expose the password, or edit `.env`, `.agents/`, `skills-lock.json`, or the vendored skills |
| Read and reload | Create users or change permissions | Accept a migration |
| Build, test, deploy `ask-for-rolls` | Enable or disable any other module | Log out another client |
| Enable `ask-for-rolls` | Change world settings or scenes players see | Guess a credential |
| Create, update, delete `[ask-for-rolls-test]` data | Stop or restart Foundry | Open a second GM client |
| Return to setup after a `module.json` change, if no other user is connected | Commit, add a dependency, delete a repo file | Write in any other world |
