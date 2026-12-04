import type { RollRequest } from "./roll-request/rules";

declare module "fvtt-types/configuration" {
  // The module's code runs from hooks after "ready", or from UI the GM opens later.
  interface AssumeHookRan {
    ready: never;
  }

  interface FlagConfig {
    ChatMessage: {
      "ask-for-rolls": { request: RollRequest };
    };
  }

  interface SettingConfig {
    "ask-for-rolls.promptSound": boolean;
  }
}

declare global {
  interface ReadyGame {
    /** The `wfrp4e` system's config for the world's Test Rules, localized at i18nInit. */
    wfrp4e: {
      config: {
        characteristics: Record<string, string>;
        difficultyLabels: Record<string, string>;
      };
    };
  }
}
