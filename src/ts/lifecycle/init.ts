import { Composer } from "../composer/composer";
import { addHudButton } from "../composer/token-hud";
import { moduleId } from "../constants";
import { registerDrafts } from "../drafts/drafts";
import { openManager, redrawManager, refreshManager } from "../manager/manager";
import { addLiveRegion } from "../read-aloud";
import { loadCardTemplate, refreshCard, refreshCards, renderCard } from "../roll-request/card";
import { lockDialog } from "../roll-request/dialog-lock";
import { notifyCreated, notifyNotRecorded, notifyUpdated, passPreviousState } from "../roll-request/notifications";
import { excuseLost, onUpdateCardQuery, onUserConnected, recordResponse } from "../roll-request/recorder";

export function onInit(): void {
  console.log(`${moduleId} | Initializing`);
  addLiveRegion();

  game.keybindings.register(moduleId, "openComposer", {
    name: "ask-for-rolls.keybinding.openComposer",
    editable: [],
    restricted: true,
    onDown: () => {
      Composer.open();
      return true;
    },
  });
  // On the Token layer Tab cycles tokens instead of moving focus (tokens.mjs:636-644), so keyboard users need a key.
  game.keybindings.register(moduleId, "openManager", {
    name: "ask-for-rolls.keybinding.openManager",
    editable: [],
    restricted: true,
    onDown: () => {
      openManager();
      return true;
    },
  });

  Hooks.on("getSceneControlButtons", (controls) => {
    const tools = controls.tokens?.tools;
    if (!tools) return;
    const order = Object.keys(tools).length;
    tools[moduleId] = {
      name: moduleId,
      title: "ask-for-rolls.composer.open",
      icon: "fa-solid fa-dice-d10",
      order,
      button: true,
      visible: game.user.isGM,
      onChange: () => Composer.open(),
    };
    tools[`${moduleId}-manager`] = {
      name: `${moduleId}-manager`,
      title: "ask-for-rolls.manager.open",
      icon: "fa-solid fa-list-check",
      order: order + 1,
      button: true,
      visible: game.user.isGM,
      onChange: openManager,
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
  registerDrafts(redrawManager);
  // Each GM's own: a user-scoped setting is stored per user in the world (client-settings.mjs:215, 293).
  game.settings.register(moduleId, "choices", { scope: "user", config: false, type: Object, default: null });

  Hooks.on("renderTokenHUD", addHudButton);
  Hooks.on("renderChatMessageHTML", renderCard);
  Hooks.on("createChatMessage", recordResponse);
  Hooks.on("createChatMessage", notifyCreated);
  Hooks.on("preUpdateChatMessage", passPreviousState);
  Hooks.on("updateChatMessage", notifyUpdated);
  Hooks.on("updateChatMessage", refreshCard);
  Hooks.on("createChatMessage", refreshManager);
  Hooks.on("updateChatMessage", refreshManager);
  Hooks.on("deleteChatMessage", refreshManager);
  Hooks.on("wfrp4e:createRollDialog", lockDialog);
  Hooks.on("userConnected", onUserConnected);
  Hooks.on("userConnected", refreshCards);
  Hooks.on("userConnected", redrawManager);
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
