import { moduleId } from "../constants";
import { currentViewer, drawCard, loadCardTemplate } from "../roll-request/card";
import { readMark } from "../roll-request/roll-message";
import { view } from "../roll-request/rules";
import ApplicationV2 = foundry.applications.api.ApplicationV2;

const { HandlebarsApplicationMixin } = foundry.applications.api;

const managerId = `${moduleId}-manager`;

interface ManagerContext {
  /** The Open Roll Requests, in chat order. */
  requests: { id: string; progress: string }[];
}

/** A control that had the focus, and the position of its entry in the list. */
interface Focused {
  selector: string;
  card: string;
  index: number;
}

/**
 * The GM's window of Open Roll Requests. Each entry is the card as the GM sees it, so its buttons are the card's own,
 * followed by the progress and a way to the card in the chat log.
 */
export class Manager extends HandlebarsApplicationMixin(ApplicationV2) {
  static override DEFAULT_OPTIONS = {
    id: managerId,
    // A button in a form keeps Tab and Space from Foundry's keybindings (keyboard-manager.mjs:188-198).
    tag: "form",
    classes: [moduleId, "manager"],
    window: { title: "ask-for-rolls.manager.title", icon: "fa-solid fa-list-check", resizable: true },
    position: { width: 400 },
    actions: { showInChat: Manager.#showInChat },
  };

  static override PARTS = {
    requests: { template: `modules/${moduleId}/templates/manager.hbs` },
  };

  /** The control in the list that last had focus. */
  #last?: Focused;
  #hadFocus = false;
  #scrollTop = 0;

  override async _prepareContext(): Promise<ApplicationV2.RenderContext & ManagerContext> {
    await loadCardTemplate();
    const requests = game.messages.contents.flatMap((message) => {
      const request = message.getFlag(moduleId, "request");
      const shown = request && view(request, currentViewer(request), {});
      if (shown?.status !== "open") return [];
      return [{ id: message.id!, progress: game.i18n.format("ask-for-rolls.manager.progress", shown.progress) }];
    });
    return { requests };
  }

  override async _onFirstRender(...args: Parameters<ApplicationV2["_onFirstRender"]>): Promise<void> {
    await super._onFirstRender(...args);
    this.element.addEventListener("focusin", (event) => {
      const control = event.target as HTMLElement;
      if (control.closest("[data-card]")) this.#last = describeFocus(control, this.#entries());
    });
  }

  override async _preRender(...args: Parameters<ApplicationV2["_preRender"]>): Promise<void> {
    await super._preRender(...args);
    this.#hadFocus = !!this.element?.querySelector("[data-card] :focus");
    this.#scrollTop = this.#content()?.scrollTop ?? 0;
  }

  /** Draws each card into its entry. A redraw replaces every control, so the focus goes back to its place. */
  override async _onRender(...args: Parameters<ApplicationV2["_onRender"]>): Promise<void> {
    await super._onRender(...args);
    for (const entry of this.#entries()) {
      const card = game.messages.get(entry.dataset.card!);
      const element = entry.querySelector<HTMLElement>(".manager-card");
      if (card && element) drawCard(card, element);
    }
    // The cards were empty until now, so the list may have scrolled back.
    this.#content()!.scrollTop = this.#scrollTop;
    if (this.#hadFocus || args[1].isFirstRender) this.focusBack();
  }

  /**
   * Focuses the control in the list that last had focus, or else its entry or the entry now in its place, or the
   * first control: keyboard users keep their place as the list changes.
   */
  focusBack(): void {
    const entries = this.#entries();
    const { card, index = 0, selector } = this.#last ?? {};
    const entry = entries.find((e) => e.dataset.card === card) ?? entries[Math.min(index, entries.length - 1)];
    // A Prompt is disabled once its Participant is Done, and a disabled button can't take the focus.
    const same = selector && this.element.querySelector<HTMLElement>(`${selector}:not(:disabled)`);
    (same || firstControl(entry))?.focus();
  }

  #entries(): HTMLElement[] {
    return [...(this.element?.querySelectorAll<HTMLElement>("[data-card]") ?? [])];
  }

  #content(): HTMLElement | null | undefined {
    return this.element?.querySelector<HTMLElement>(".window-content");
  }

  static async #showInChat(this: Manager, _event: PointerEvent, target: HTMLElement): Promise<void> {
    const card = target.closest<HTMLElement>("[data-card]")?.dataset.card;
    if (card) await showInChat(card);
  }
}

export function openManager(): void {
  const open = foundry.applications.instances.get(managerId);
  if (!(open instanceof Manager)) return void new Manager().render({ force: true });
  open.bringToFront();
  // Tab can't reach the window from the canvas (it cycles tokens), so the key brings the focus back into it.
  open.focusBack();
}

// A burst of changes, such as clearing the chat log, redraws the window once.
const redraw = foundry.utils.debounce(() => void foundry.applications.instances.get(managerId)?.render(), 100);

/** Keeps the open window live: a change to a card, or to a roll message that answers one, redraws it. */
export function refreshManager(message: ChatMessage.Implementation): void {
  if (message.getFlag(moduleId, "request") || readMark(message)) redraw();
}

/** Redraws the open window, whose cards mark the Participants whose owners are all offline. */
export function redrawManager(): void {
  redraw();
}

/**
 * Scrolls the chat log to a card. The log draws the newest messages, and older ones only as it is scrolled up
 * (Foundry 14.371 chat.mjs:293-332, 761), so it first draws the messages back to the card.
 */
async function showInChat(card: string): Promise<void> {
  ui.chat.activate();
  const selector = `.chat-log [data-message-id="${card}"]`;
  if (game.messages.has(card) && !ui.chat.element.querySelector(selector)) {
    const ids = game.messages.contents.map((message) => message.id);
    const oldest = ui.chat.element.querySelector<HTMLElement>(".chat-log [data-message-id]")?.dataset.messageId;
    const missing = (oldest ? ids.indexOf(oldest) : ids.length) - ids.indexOf(card);
    // A card newer than the oldest drawn message is one the log skips: it is not visible to this user.
    if (missing > 0) await ui.chat.renderBatch(missing);
  }
  ui.chat.element.querySelector(selector)?.scrollIntoView({ block: "start" });
}

/** A selector that finds the same control in the redrawn list: its entry, then its tag, classes and data. */
function describeFocus(control: HTMLElement, entries: HTMLElement[]): Focused {
  const entry = control.closest<HTMLElement>("[data-card]")!;
  const classes = [...control.classList].map((name) => `.${CSS.escape(name)}`);
  const data = [...control.attributes]
    .filter(({ name }) => name.startsWith("data-"))
    .map(({ name, value }) => `[${name}="${CSS.escape(value)}"]`);
  const card = entry.dataset.card!;
  return {
    selector: `[data-card="${card}"] ${control.localName}${classes.join("")}${data.join("")}`,
    card,
    index: entries.indexOf(entry),
  };
}

function firstControl(entry?: HTMLElement): HTMLElement | null | undefined {
  return entry?.querySelector<HTMLElement>("button:not(:disabled)");
}
