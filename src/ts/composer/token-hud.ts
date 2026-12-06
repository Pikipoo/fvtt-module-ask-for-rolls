import { hudTokens } from "../roll-request/rules";
import { Composer } from "./composer";

/** Adds "Ask for Rolls" to a GM's token HUD. The HUD draws itself again each time it binds to a token. */
export function addHudButton(hud: foundry.applications.hud.TokenHUD, html: HTMLElement): void {
  const token = hud.object;
  if (!game.user.isGM || !token) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "control-icon";
  button.ariaLabel = game.i18n.localize("ask-for-rolls.composer.open");
  // As on the HUD's own buttons, an empty tooltip shows the label (Foundry 14.371 tooltip-manager.mjs:139, 261).
  button.dataset.tooltip = "";
  button.innerHTML = `<i class="fa-solid fa-dice-d10" inert></i>`;
  // Right-clicking a token to open its HUD selects it, or keeps it among the selected (token.mjs:4666-4676, 4888-4891).
  button.addEventListener("click", () => {
    const tokens = hudTokens(token, canvas?.tokens?.controlled ?? []);
    Composer.open(tokens.flatMap(({ actor }) => (actor ? [actor] : [])));
  });
  html.querySelector(".col.left")?.append(button);
}
