import { openComposer } from "../composer/composer";
import { moduleId } from "../constants";
import { loadCardTemplate, refreshCard, renderCard } from "../roll-request/card";
import { lockDialog } from "../roll-request/dialog-lock";
import { notifyCreated, notifyUpdated, passPreviousState } from "../roll-request/notifications";
import { recordResponse } from "../roll-request/recorder";

export function onInit(): void {
  console.log(`${moduleId} | Initializing`);

  game.keybindings.register(moduleId, "openComposer", {
    name: "ask-for-rolls.keybinding.openComposer",
    editable: [],
    restricted: true,
    onDown: () => {
      openComposer();
      return true;
    },
  });

  Hooks.on("getSceneControlButtons", (controls) => {
    const tools = controls.tokens?.tools;
    if (!tools) return;
    tools[moduleId] = {
      name: moduleId,
      title: "ask-for-rolls.composer.open",
      icon: "fa-solid fa-dice-d10",
      order: Object.keys(tools).length,
      button: true,
      visible: game.user.isGM,
      onChange: openComposer,
    };
  });

  game.settings.register(moduleId, "promptSound", {
    name: "ask-for-rolls.settings.promptSound.name",
    hint: "ask-for-rolls.settings.promptSound.hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
  });

  Hooks.on("renderChatMessageHTML", renderCard);
  Hooks.on("createChatMessage", recordResponse);
  Hooks.on("createChatMessage", notifyCreated);
  Hooks.on("preUpdateChatMessage", passPreviousState);
  Hooks.on("updateChatMessage", notifyUpdated);
  Hooks.on("updateChatMessage", refreshCard);
  Hooks.on("wfrp4e:createRollDialog", lockDialog);
  void loadCardTemplate();
}
