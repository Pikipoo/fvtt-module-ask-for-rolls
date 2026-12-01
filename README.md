# Ask A Roll

Ask A Roll is a Foundry VTT module that lets Game Masters ask their players to make rolls.

Built with TypeScript, Vite, and Bun.

## Compatibility

- Foundry VTT: 14
- System: WFRP4e

This scope is defined in `src/module.json`.

## Quick Start

```bash
bun install       # install dependencies
bun run build     # type-check, then build into dist/
bun run watch     # rebuild on change
bun run test      # Vitest in watch mode (bun run test:run for a single run)
bun run deploy    # copy dist/ to DEPLOY_DIST_PATH (set it in .env)
```

## Project Layout

- `src/module.json`: Foundry manifest, the source of truth.
- `src/ts/module.ts`: runtime entry point loaded by Foundry. It only registers hooks.
- `src/ts/constants.ts`: `moduleId`, read from the manifest. Use it to namespace settings, flags, sockets and CSS.
- `src/ts/lifecycle/`: `init` and `ready` hook handlers.
- `src/ts/services/notifications.ts`: localized `ui.notifications` helpers.
- `src/styles/`: SCSS bundled into `dist/style.css`.
- `src/templates/`: Handlebars templates, copied to `dist/templates/`.
- `src/languages/`: localization files, copied to `dist/languages/`. Prefix keys with `askaroll.`.

Put new code in these folders as it is needed:

- `src/ts/settings/`: `game.settings` registration, called from `lifecycle/init`.
- `src/ts/services/`: module logic, kept free of UI code.
- `src/ts/socket/`: socket messages on the `module.askaroll` channel. This needs `"socket": true` in the manifest.
- `src/ts/systems/<systemId>/`: system-specific adapters.
- `src/ts/ui/`: ApplicationV2 apps.

Unit tests sit next to their source as `*.test.ts`.

## Build Notes

`bun run build` runs `tsc` and then Vite. Vite does the following:

- builds `src/ts/module.ts` into `dist/scripts/module.js`
- emits `dist/style.css`
- copies templates and languages
- writes `dist/module.json` with the version from `package.json`

Do not edit `dist/` by hand.

## Release

Publishing a GitHub release triggers `.github/workflows/ci-cd-publish-release.yml`. The workflow:

- builds with the tag version
- sets the manifest and download URLs
- attaches `module.json` and `module.zip` to the release

## License

MIT.
