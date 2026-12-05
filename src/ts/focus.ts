import { moduleId } from "./constants";

/** The options of the module's dialogs, from `askModal`. */
interface ModalOptions {
  modal: true;
  classes: string[];
  close: () => void;
}

/**
 * Opens one of the module's dialogs, and once it has gone gives the focus back to the control that had it. The dialog
 * is modal, so that Tab stays in it: from one that isn't, Tab reaches the page, where it cycles the tokens. A modal
 * dialog keeps the rest of the page inert until it has gone, after its answer (Foundry 14.371 dialog.mjs:405-425).
 */
export async function askModal<T>(open: (options: ModalOptions) => Promise<T>): Promise<T> {
  const giveFocusBack = holdFocus();
  let gone!: () => void;
  const closed = new Promise<void>((resolve) => (gone = resolve));
  // The class lets the module's styles reach the dialog.
  const answer = await open({ modal: true, classes: [`${moduleId}-dialog`], close: () => gone() });
  await closed;
  giveFocusBack();
  return answer;
}

/**
 * Remembers the focused control, and returns what gives the focus back to it: to the control, or else to the same
 * control in its redrawn card, or else to one there for the same Participant and Requested Roll, as Reset for a
 * Prompt, or else to the next button that can be pressed, or else to the Participant's row, which a screen reader reads
 * with its Outcome. Foundry leaves the focus on the page when a window, a dialog or a card that had it goes, and there
 * Tab cycles the tokens instead of moving the focus (Foundry 14.371 keyboard-manager.mjs:188-198, tokens.mjs:636-644).
 * Nothing changes if the focus has moved meanwhile, or if a click put it on the control: given back, it could leave a
 * card's button, such as Reset, under the Space that would have paused the game.
 */
export function holdFocus(): () => void {
  const control = document.activeElement;
  if (!(control instanceof HTMLElement) || !control.matches(":focus-visible")) return () => {};
  const card = control.closest<HTMLElement>("[data-message-id]");
  const focusInRedrawn = card ? holdPlaceIn(card, control) : () => {};
  return () => {
    if (document.activeElement && document.activeElement !== document.body) return;
    if (control.isConnected) return control.focus();
    focusInRedrawn();
  };
}

/** Remembers where a control is in its card, and returns what focuses it, or what stands for it, once redrawn. */
function holdPlaceIn(card: HTMLElement, control: HTMLElement): () => void {
  // The chat log, its notifications and its popout each draw the card: it is found again in the same list.
  const list = card.parentElement;
  const { participant, roll } = control.dataset;
  const ofParticipant = participant && `[data-participant="${CSS.escape(participant)}"]`;
  const forSameRoll = [ofParticipant, roll && `[data-roll="${CSS.escape(roll)}"]`].join("");
  const selectors = [controlSelector(control), ...(participant ? [`button${forSameRoll}`] : [])];
  const index = [...card.querySelectorAll("button")].indexOf(control as HTMLButtonElement);
  return () => {
    const redrawn = list?.querySelector(`[data-message-id="${card.dataset.messageId}"]`);
    if (!redrawn) return;
    const buttons = [...redrawn.querySelectorAll("button")];
    const enabled = (button: HTMLButtonElement) => !button.disabled;
    const kept = selectors
      .map((selector) => redrawn.querySelector<HTMLElement>(`${selector}:not(:disabled)`))
      .find(Boolean);
    const target = kept ?? buttons.slice(index).find(enabled) ?? buttons.findLast(enabled);
    if (target) return target.focus();
    if (ofParticipant) focusRow(redrawn, ofParticipant);
  };
}

/** Focuses the Participant's row, which a screen reader reads with its Outcome. */
function focusRow(card: Element, ofParticipant: string): void {
  const row = card.querySelector<HTMLElement>(`li${ofParticipant}`);
  if (!row) return;
  // Tab moves on from the row, as from the card's buttons; a row a click focuses keeps Foundry's keys.
  row.dataset.keyboardFocus = "";
  row.focus();
}

/**
 * Tab from a window's last control goes back to its first, and Shift+Tab from its first to its last: past them is the
 * page, where Tab cycles the tokens and can't come back.
 */
export function loopFocus(element: HTMLElement): void {
  element.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const controls = [
      ...element.querySelectorAll<HTMLElement>("button, input, select, textarea, a[href], [tabindex]"),
    ].filter((control) => control.tabIndex >= 0 && !control.matches(":disabled") && control.checkVisibility());
    const [first, last] = [controls[0], controls.at(-1)];
    if (document.activeElement !== (event.shiftKey ? first : last)) return;
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  });
}

/** A selector that finds the same control once redrawn: its tag, classes and data. */
export function controlSelector(control: HTMLElement): string {
  const classes = [...control.classList].map((name) => `.${CSS.escape(name)}`);
  const data = [...control.attributes]
    .filter(({ name }) => name.startsWith("data-"))
    .map(({ name, value }) => `[${name}="${CSS.escape(value)}"]`);
  return `${control.localName}${classes.join("")}${data.join("")}`;
}
