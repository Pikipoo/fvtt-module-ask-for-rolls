import { Composer } from "../composer/composer";
import { addHudButton } from "../composer/token-hud";
import { moduleId } from "../constants";
import { registerDrafts } from "../drafts/drafts";
import { openManager, redrawManager, refreshManager } from "../manager/manager";
import { addLiveRegion } from "../read-aloud";
import { loadCardTemplate, redrawCards, refreshCard, refreshCards, renderCard } from "../roll-request/card";
import { lockDialog } from "../roll-request/dialog-lock";
import { notifyCreated, notifyNotRecorded, notifyUpdated, passPreviousState } from "../roll-request/notifications";
import { excuseLost, onUpdateCardQuery, onUserConnected, recordResponse } from "../roll-request/recorder";

export function onInit(): void {
  console.log(`${moduleId} | Initializing`);
  addLiveRegion();
  registerKeybindings();
  Hooks.on("getSceneControlButtons", addSceneControls);
  registerSettings();
  registerHooks();
  // Core's user queries, so that only the active GM writes cards and a refused roll's Responder hears of it.
  CONFIG.queries[`${moduleId}.updateCard`] = onUpdateCardQuery;
  CONFIG.queries[`${moduleId}.notRecorded`] = notifyNotRecorded;
  void loadCardTemplate();
}

/**
 * A key for the composer, and one for the Manager window: on the Token layer Tab cycles tokens instead of moving focus
 * (tokens.mjs:636-644), so keyboard users need a key.
 */
function registerKeybindings(): void {
  const keys = { openComposer: () => Composer.open(), openManager };
  for (const [action, open] of Object.entries(keys)) {
    game.keybindings.register(moduleId, action, {
      name: `ask-for-rolls.keybinding.${action}`,
      editable: [],
      restricted: true,
      onDown: () => {
        open();
        return true;
      },
    });
  }
}

/** The composer's and the Manager window's buttons, last among the Token controls, for GMs. */
function addSceneControls(controls: Record<string, foundry.applications.ui.SceneControls.Control>): void {
  const tools = controls.tokens?.tools;
  if (!tools) return;
  const order = Object.keys(tools).length;
  const button = { button: true, visible: game.user.isGM };
  tools[moduleId] = {
    ...button,
    name: moduleId,
    title: "ask-for-rolls.composer.open",
    icon: "fa-solid fa-dice-d10",
    order,
    onChange: () => Composer.open(),
  };
  tools[`${moduleId}-manager`] = {
    ...button,
    name: `${moduleId}-manager`,
    title: "ask-for-rolls.manager.open",
    icon: "fa-solid fa-list-check",
    order: order + 1,
    onChange: openManager,
  };
}

function registerSettings(): void {
  game.settings.register(moduleId, "promptSound", {
    name: "ask-for-rolls.settings.promptSound.name",
    hint: "ask-for-rolls.settings.promptSound.hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
  });
  // A world setting's change reaches every client (Foundry 14.371 client/documents/setting.mjs:41-51).
  game.settings.register(moduleId, "roleplayCards", {
    name: "ask-for-rolls.settings.roleplayCards.name",
    hint: "ask-for-rolls.settings.roleplayCards.hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    onChange: redrawCards,
  });
  registerDrafts(redrawManager);
  // Each GM's own: a user-scoped setting is stored per user in the world (Foundry 14.371 client-settings.mjs:215, 293).
  game.settings.register(moduleId, "choices", { scope: "user", config: false, type: Object, default: null });
}

/** A declarative list: what each document change and system hook does. */
function registerHooks(): void {
  Hooks.on("renderTokenHUD", addHudButton);
  Hooks.on("renderChatMessageHTML", renderCard);
  Hooks.on("createChatMessage", recordResponse);
  Hooks.on("createChatMessage", notifyCreated);
  Hooks.on("preUpdateChatMessage", passPreviousState);
  Hooks.on("updateChatMessage", notifyUpdated);
  Hooks.on("updateChatMessage", refreshCard);
  Hooks.on("deleteChatMessage", refreshCard);
  Hooks.on("createChatMessage", refreshManager);
  Hooks.on("updateChatMessage", refreshManager);
  Hooks.on("deleteChatMessage", refreshManager);
  Hooks.on("wfrp4e:createRollDialog", lockDialog);
  Hooks.on("userConnected", onUserConnected);
  Hooks.on("userConnected", refreshCards);
  Hooks.on("userConnected", redrawManager);
  Hooks.on("deleteActor", excuseLost);
  Hooks.on("deleteToken", excuseLost);
  // Deleting a scene fires no deleteToken for its tokens (Foundry 14.371 client-backend.mjs:432-477).
  Hooks.on("deleteScene", excuseLost);
  Hooks.on("deleteUser", excuseLost);
  Hooks.on("updateActor", (_actor, changed) => {
    if ("ownership" in changed) excuseLost();
  });
}
