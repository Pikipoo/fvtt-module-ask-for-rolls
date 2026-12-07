import type { RollDialog } from "./roll-request/dialog-lock";
import type { NotRecorded } from "./roll-request/notifications";
import type { CardUpdate } from "./roll-request/recorder";
import type { Mark } from "./roll-request/roll-message";
import type { Choices, Draft, RollRequest } from "./roll-request/rules";

declare module "fvtt-types/configuration" {
  namespace Hooks {
    interface HookConfig {
      /** `warhammer-lib` 3.5.2 warhammer-lib.js:14682: fired by each roll dialog as it is built, before it renders. */
      "wfrp4e:createRollDialog": (dialog: RollDialog) => void;
    }
  }

  // The module's code runs from hooks after "ready", or from UI the GM opens later.
  interface AssumeHookRan {
    ready: never;
  }

  interface FlagConfig {
    ChatMessage: {
      // A card holds its request; a Dice Roll's message, which has no Test context, holds its mark.
      "ask-for-rolls": { request: RollRequest; mark: Mark };
    };
  }

  interface SettingConfig {
    "ask-for-rolls.promptSound": boolean;
    "ask-for-rolls.roleplayCards": boolean;
    "ask-for-rolls.drafts": Draft[];
    /** Null until the GM sends a first Roll Request. */
    "ask-for-rolls.choices": Choices | null;
  }
}

declare global {
  namespace CONFIG {
    /** Foundry 14.371 `User#query` (client/documents/user.mjs:289) runs these on the queried user's client. */
    interface Queries {
      "ask-for-rolls.updateCard": (update: CardUpdate, context: CONFIG.QueryContext) => void;
      "ask-for-rolls.notRecorded": (notice: NotRecorded, context: CONFIG.QueryContext) => void;
    }
  }

  /** `warhammer-lib`, the base library of `wfrp4e`. */
  const warhammer: {
    utility: {
      /** With `index`, the world's items of a type and the compendiums' index entries of that type. */
      findAllItems(type: string, loadingLabel: string, index: true): Promise<{ name: string }[]>;
    };
  };

  interface ReadyGame {
    wfrp4e: {
      /** The `wfrp4e` system's config for the world's Test Rules, localized at i18nInit. */
      config: {
        characteristics: Record<string, string>;
        characteristicsAbbrev: Record<string, string>;
        difficultyLabels: Record<string, string>;
        /** Items the system rolls without an Item on the actor, such as Unarmed (wfrp4e.js:10509-10525, 14194-14210). */
        systemItems: { unarmed: { name: string } };
      };
      utility: {
        /**
         * The skill by exact name, else by the name before its specialisation, from the world's items and the
         * compendiums. Throws when none matches (`wfrp4e` 10.2.1 wfrp4e.js:1722-1739).
         */
        findSkill(name: string): Promise<{ system: { advanced: { value: string }; characteristic: { value: string } } }>;
      };
    };
    /** The world's edition settings, read at init (`wfrp4e` 10.2.1 wfrp4e.js:24730). */
    wfrp5e: {
      /** True under 5e Test Rules. */
      tests: boolean;
    };
  }
}
