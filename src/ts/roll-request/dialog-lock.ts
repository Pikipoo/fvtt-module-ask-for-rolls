import { moduleId } from "../constants";
import { holdFocus, loopFocus } from "../focus";
import { cardRequest } from "./card-message";
import { worldTestRules } from "./launcher";
import type { Mark } from "./roll-message";
import { dialogFields, lockedFields } from "./rules";

/** Marks a dialog with locked fields, so that the module's styles dim them and leave every other dialog alone. */
const lockedClass = `${moduleId}-locked`;

/** What the lock uses of a `warhammer-lib` roll dialog, an ApplicationV2 (warhammer-lib.js:14598). */
export interface RollDialog {
  context: { flags?: Record<string, unknown> };
  /** The fields each render starts from (warhammer-lib.js:14670, 14989). */
  initialFields: Record<string, unknown>;
  element: HTMLElement;
  addEventListener(type: "render" | "close", listener: () => void, options?: { once?: boolean }): void;
}

/**
 * Holds the GM's settings in the system's dialog for a Requested Roll. Runs from the system's create-dialog hook,
 * which every roll dialog fires (warhammer-lib.js:14682), so a dialog without the mark is left alone.
 */
export function lockDialog(dialog: RollDialog): void {
  // Only the launcher puts the mark in a dialog's context.
  const mark = dialog.context.flags?.[moduleId] as Mark | undefined;
  const request = mark && cardRequest(mark.card);
  if (!request) return;
  const rules = worldTestRules();
  const roll = request.rolls.find(({ id }) => id === mark.roll);
  // A trait's setup puts the trait's own difficulty over the GM's (`wfrp4e` 10.2.1 wfrp4e.js:21979-21985).
  if (roll && roll.kind !== "dice") Object.assign(dialog.initialFields, dialogFields(roll, rules));
  const locked = lockedFields(request, rules);
  // Every render redraws the fields from the dialog's state, so the lock goes back on after each one.
  dialog.addEventListener("render", () => lock(dialog.element, locked));
  // The Prompt keeps the focus while the dialog opens: keyboard users are taken into the dialog, and back once it goes.
  const takeFocus = () => {
    loopFocus(dialog.element);
    firstControl(dialog.element)?.focus();
  };
  dialog.addEventListener("render", takeFocus, { once: true });
  dialog.addEventListener("close", holdFocus());
}

/** The dialog's first control that takes the focus, once the lock has disabled the GM's settings. */
function firstControl(element: HTMLElement): HTMLElement | null {
  return element.querySelector(".window-content :is(input, select, textarea, button):not(:disabled)");
}

/**
 * A disabled field takes no focus and fires no change, so neither editing, Enter (which re-sends a change from the
 * last focused field, warhammer-lib.js:15321-15328, 14873-14879) nor a recalculation can record the Responder's value.
 */
function lock(element: HTMLElement, fields: string[]): void {
  element.classList.add(lockedClass);
  const selector = fields.map((name) => `[name="${name}"]`).join();
  for (const field of element.querySelectorAll<HTMLInputElement | HTMLSelectElement>(selector)) {
    field.disabled = true;
  }
  if (!fields.includes("advantage")) return;
  // 5e shows advantage and disadvantage as states to click, and Normal overrides both (wfrp4e.js:19167-19179).
  for (const state of element.querySelectorAll<HTMLElement>("[data-action=clickState]")) {
    state.removeAttribute("data-action");
    state.setAttribute("aria-disabled", "true");
  }
}
