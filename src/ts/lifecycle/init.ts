import { openComposer } from "../composer/composer";
import { moduleId } from "../constants";
import { loadCardTemplate, refreshCard, renderCard } from "../roll-request/card";
import { lockDialog } from "../roll-request/dialog-lock";
import { notifyCreated, notifyNotRecorded, notifyUpdated, passPreviousState } from "../roll-request/notifications";
import { excuseLost, onUpdateCardQuery, onUserConnected, recordResponse } from "../roll-request/recorder";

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
  Hooks.on("userConnected", onUserConnected);
  Hooks.on("deleteActor", excuseLost);
  Hooks.on("deleteToken", excuseLost);
  Hooks.on("deleteUser", excuseLost);
  Hooks.on("updateActor", (_actor, changed) => {
    if ("ownership" in changed) excuseLost();
  });
  // Core's user queries, so that only the active GM writes cards and a refused roll's Responder hears of it.
  CONFIG.queries[`${moduleId}.updateCard`] = onUpdateCardQuery;
  CONFIG.queries[`${moduleId}.notRecorded`] = notifyNotRecorded;
  void loadCardTemplate();
}
