import { openComposer } from "../composer/composer";
import { moduleId } from "../constants";
import { loadCardTemplate, renderCard } from "../roll-request/card";
import { lockDialog } from "../roll-request/dialog-lock";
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

  Hooks.on("renderChatMessageHTML", renderCard);
  Hooks.on("createChatMessage", recordResponse);
  Hooks.on("wfrp4e:createRollDialog", lockDialog);
  void loadCardTemplate();
}
