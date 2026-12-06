import { actorsOf } from "../actors";
import { Composer } from "../composer/composer";
import { moduleId } from "../constants";
import { deleteDraft, drafts, sendDraft } from "../drafts/drafts";
import { askConfirm } from "../dialogs";
import { controlSelector, loopFocus } from "../focus";
import { notify } from "../read-aloud";
import { currentViewer, drawCard, loadCardTemplate } from "../roll-request/card";
import { readRequest } from "../roll-request/card-message";
import { describeRolls } from "../roll-request/describe";
import { readMark } from "../roll-request/roll-message";
import { view, type Draft } from "../roll-request/rules";
import ApplicationV2 = foundry.applications.api.ApplicationV2;

const { HandlebarsApplicationMixin } = foundry.applications.api;

const managerId = `${moduleId}-manager`;

interface ManagerContext {
  /** The Open Roll Requests, in chat order. */
  requests: { id: string; progress: string }[];
  /** The current GM's Drafts, in the order they were first saved. */
  drafts: ReturnType<typeof draftEntry>[];
}

/** A control that had the focus, and the position of its entry, a card's or a Draft's, in the window. */
interface Focused {
  selector: string;
  entry: string;
  index: number;
}

/**
 * The GM's window of Open Roll Requests and Drafts. Each Open Roll Request is the card as the GM sees it, so its
 * buttons are the card's own, followed by the progress and a way to the card in the chat log. Each Draft can be opened
 * in the composer, sent or deleted.
 */
export class Manager extends HandlebarsApplicationMixin(ApplicationV2) {
  static override DEFAULT_OPTIONS = {
    id: managerId,
    // A button in a form keeps Tab and Space from Foundry's keybindings (keyboard-manager.mjs:188-198).
    tag: "form",
    classes: [moduleId, "manager"],
    window: {
      title: "ask-for-rolls.manager.title",
      icon: "fa-solid fa-list-check",
      resizable: true,
      contentClasses: ["standard-form"],
    },
    position: { width: 400 },
    actions: {
      showInChat: Manager.#showInChat,
      openDraft: Manager.#openDraft,
      sendDraft: Manager.#sendDraft,
      deleteDraft: Manager.#deleteDraft,
    },
  };

  static override PARTS = {
    requests: { template: `modules/${moduleId}/templates/manager.hbs` },
    drafts: {
      template: `modules/${moduleId}/templates/manager-drafts.hbs`,
      templates: [`modules/${moduleId}/templates/partials/_draft.hbs`],
    },
  };

  /** The control in the list that last had focus. */
  #last?: Focused;
  #hadFocus = false;
  #scrollTop = 0;

  override async _prepareContext(): Promise<ApplicationV2.RenderContext & ManagerContext> {
    await loadCardTemplate();
    const requests = game.messages.contents.flatMap((message) => {
      const request = readRequest(message);
      const shown = request && view(request, currentViewer(request), {});
      if (shown?.status !== "open") return [];
      return [{ id: message.id!, progress: game.i18n.format("ask-for-rolls.manager.progress", shown.progress) }];
    });
    return { requests, drafts: drafts().map(draftEntry) };
  }

  override async _onFirstRender(...args: Parameters<ApplicationV2["_onFirstRender"]>): Promise<void> {
    await super._onFirstRender(...args);
    loopFocus(this.element);
    this.element.addEventListener("focusin", (event) => {
      const control = event.target as HTMLElement;
      if (control.closest("[data-entry]")) this.#last = describeFocus(control, this.#entries());
    });
  }

  override async _preRender(...args: Parameters<ApplicationV2["_preRender"]>): Promise<void> {
    await super._preRender(...args);
    this.#hadFocus = !!this.element?.querySelector("[data-entry] :focus");
    this.#scrollTop = this.#content()?.scrollTop ?? 0;
  }

  /** Draws each card into its entry. A redraw replaces every control, so the focus goes back to its place. */
  override async _onRender(...args: Parameters<ApplicationV2["_onRender"]>): Promise<void> {
    await super._onRender(...args);
    for (const entry of this.element.querySelectorAll<HTMLElement>("[data-card]")) {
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
    const { entry: id, index = 0, selector } = this.#last ?? {};
    const entry = entries.find((e) => e.dataset.entry === id) ?? entries[Math.min(index, entries.length - 1)];
    // A Prompt is disabled once its Participant is Done, and a disabled button can't take the focus.
    const same = selector && this.element.querySelector<HTMLElement>(`${selector}:not(:disabled)`);
    (same || firstControl(entry))?.focus();
  }

  #entries(): HTMLElement[] {
    return [...(this.element?.querySelectorAll<HTMLElement>("[data-entry]") ?? [])];
  }

  #content(): HTMLElement | null | undefined {
    return this.element?.querySelector<HTMLElement>(".window-content");
  }

  static async #showInChat(this: Manager, _event: PointerEvent, target: HTMLElement): Promise<void> {
    const card = target.closest<HTMLElement>("[data-card]")?.dataset.card;
    if (card) await showInChat(card);
  }

  static #openDraft(this: Manager, _event: PointerEvent, target: HTMLElement): void {
    const draft = drafts().find(({ id }) => id === draftId(target));
    if (draft) Composer.openWith(draft.request, { draft: draft.id });
  }

  static async #sendDraft(this: Manager, _event: PointerEvent, target: HTMLElement): Promise<void> {
    const id = draftId(target);
    if (!id) return;
    // A window's actions are not awaited (Foundry 14.371 application.mjs:1984), so a failed Send is told here.
    await sendDraft(id, ({ request }) => Composer.send(request)).catch((error: unknown) =>
      notify("error", error instanceof Error ? error.message : String(error)),
    );
  }

  /** Deleting a Draft can't be undone, so it asks first. */
  static async #deleteDraft(this: Manager, _event: PointerEvent, target: HTMLElement): Promise<void> {
    const id = draftId(target);
    if (!id) return;
    const confirmed = await askConfirm({
      title: "ask-for-rolls.manager.deleteDraftTitle",
      icon: "fa-solid fa-trash",
      question: "ask-for-rolls.manager.deleteDraftQuestion",
    });
    // The window may have been redrawn meanwhile, with a new Delete.
    this.focusBack();
    if (confirmed) await deleteDraft(id);
  }
}

export function openManager(): void {
  const open = foundry.applications.instances.get(managerId);
  if (!(open instanceof Manager)) return void new Manager().render({ force: true });
  open.bringToFront();
  // Tab can't reach the window from the canvas (it cycles tokens), so the key brings the focus back into it.
  open.focusBack();
}

/** How long the window waits for a burst of changes, such as clearing the chat log, to end, so that it redraws once. */
const redrawDelay = 100;

/** Redraws the open window: as its Drafts change, and as players come and go, which its cards mark. */
export const redrawManager = foundry.utils.debounce(
  () => void foundry.applications.instances.get(managerId)?.render(),
  redrawDelay,
);

/** Keeps the open window live: a change to a card, or to a roll message that answers one, redraws it. */
export function refreshManager(message: ChatMessage.Implementation): void {
  if (readRequest(message) || readMark(message)) redrawManager();
}

/** A Draft as the window lists it: what it asks for, of whom, and buttons that name it. */
function draftEntry({ id, request }: Draft) {
  const draft = describeRolls(request);
  // Its Participants as the composer would send them.
  const names = actorsOf(request.participants).map((actor) => actor.name);
  return {
    id,
    rolls: draft,
    note: request.note,
    participants: names.length
      ? game.i18n.getListFormatter({ type: "unit" }).format(names)
      : game.i18n.localize("ask-for-rolls.manager.noParticipants"),
    canSend: names.length > 0,
    openLabel: game.i18n.format("ask-for-rolls.manager.openDraftLabel", { draft }),
    sendLabel: game.i18n.format("ask-for-rolls.manager.sendDraftLabel", { draft }),
    deleteLabel: game.i18n.format("ask-for-rolls.manager.deleteDraftLabel", { draft }),
  };
}

function draftId(target: HTMLElement): string | undefined {
  return target.closest<HTMLElement>("[data-draft]")?.dataset.draft;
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
  const entry = control.closest<HTMLElement>("[data-entry]")!;
  const id = entry.dataset.entry!;
  return {
    selector: `[data-entry="${id}"] ${controlSelector(control)}`,
    entry: id,
    index: entries.indexOf(entry),
  };
}

function firstControl(entry?: HTMLElement): HTMLElement | null | undefined {
  return entry?.querySelector<HTMLElement>("button:not(:disabled)");
}
