import { actorOf, playerOwners, tokenImage, tokenShape } from "../actors";
import { Composer } from "../composer/composer";
import { moduleId } from "../constants";
import { askConfirm } from "../dialogs";
import { holdFocus } from "../focus";
import { readRequest } from "./card-message";
import {
  describeCheck,
  describeNarration,
  describeOutcome,
  describeRoll,
  describeRolls,
  keepModifierWithWord,
  type StatusMark,
} from "./describe";
import { launch } from "./launcher";
import { updateCard } from "./recorder";
import { readMark, readOutcome } from "./roll-message";
import {
  cardKind,
  cardNarration,
  roleplayView,
  rollsForNpcs,
  view,
  type CardKind,
  type Outcome,
  type Outcomes,
  type RollRequest,
  type RollRequestView,
  type RollView,
  type RowView,
  type Viewer,
} from "./rules";

const templates = `modules/${moduleId}/templates`;
/** The template of each card a viewer may get (`cardKind`). */
const cardTemplate: Record<CardKind, string> = {
  ledger: `${templates}/card.hbs`,
  roleplay: `${templates}/card-roleplay.hbs`,
};
/** The cards' templates and their partials: a card is drawn once they are all compiled. */
const cardTemplates = [
  ...Object.values(cardTemplate),
  ...["card-row", "card-character", "card-state", "card-roll", "card-actions", "card-summary", "status-mark"].map(
    partial,
  ),
];

function partial(name: string): string {
  return `${templates}/partials/_${name}.hbs`;
}

const statusDisplay = {
  pending: { icon: "fa-solid fa-hourglass-half", label: "ask-for-rolls.card.pending" },
  done: { icon: "fa-solid fa-check", label: "ask-for-rolls.card.done" },
  excused: { icon: "fa-solid fa-user-slash", label: "ask-for-rolls.card.excused" },
  open: { icon: "fa-solid fa-hourglass-half", label: "ask-for-rolls.card.open" },
  complete: { icon: "fa-solid fa-circle-check", label: "ask-for-rolls.card.complete" },
  cancelled: { icon: "fa-solid fa-ban", label: "ask-for-rolls.card.cancelled" },
} as const;

export function loadCardTemplate(): Promise<unknown> {
  return foundry.applications.handlebars.loadTemplates(cardTemplates);
}

/** Draws the card for the current user from its stored state. Called from renderChatMessageHTML. */
export function renderCard(message: ChatMessage.Implementation, html: HTMLElement): void {
  const content = html.querySelector<HTMLElement>(".message-content");
  if (!content || !readRequest(message)) return;
  // renderChatMessageHTML is not awaited (chat-message.mjs:449), so the template must already be compiled.
  if (!drawCard(message, content)) void loadCardTemplate().then(() => ui.chat.updateMessage(message));
  // The log puts the redrawn card in place of the old one once this hook returns (Foundry 14.371 chat.mjs:1140-1145).
  if (document.activeElement?.closest(`[data-message-id="${message.id}"]`)) setTimeout(holdFocus());
}

/**
 * Draws a card's state for the current user into an element, with its buttons working: in the chat log, and in the
 * Manager window. False until the card's templates are compiled.
 */
export function drawCard(message: ChatMessage.Implementation, element: HTMLElement): boolean {
  const request = readRequest(message);
  const compiled = cardTemplates.every((path) => typeof Handlebars.partials[path] === "function");
  if (!request || !compiled) return false;
  const viewer = currentViewer(request);
  const kind = cardKind(viewer, game.settings.get(moduleId, "roleplayCards"));
  const render = Handlebars.partials[cardTemplate[kind]];
  if (typeof render !== "function") return false;
  element.innerHTML = render(cardContext(request, viewer, kind));
  const actions = buttonActions(message.id!, request);
  for (const button of element.querySelectorAll<HTMLButtonElement>("button")) {
    // Tab and Space reach and press the buttons, as in a form, not cycle tokens and pause
    // (keyboard-manager.mjs:188-198).
    button.dataset.keyboardFocus = "";
    const action = Object.keys(actions).find((name) => button.classList.contains(name));
    if (action) button.addEventListener("click", () => actions[action]!(button.dataset));
  }
  return true;
}

/** What each of a card's buttons does, by its class. A button's data name its Participant and Requested Roll. */
function buttonActions(card: string, request: RollRequest): Record<string, (data: DOMStringMap) => void> {
  return {
    prompt: (data) => prompt(card, request, data),
    reset: (data) => reset(card, data),
    excuse: (data) => excuse(card, data),
    remind: (data) => remind(card, data),
    "roll-npcs": () => void rollForNpcs(card, request),
    "remind-all": () => updateCard(card, { type: "rollRequestReminded", at: Date.now() }),
    cancel: () => void cancel(card),
    // As Foundry's "Reveal to Everyone" on a chat message, it acts at once.
    reveal: () => updateCard(card, { type: "rollRequestRevealed" }),
    edit: () => Composer.openWith(request, { card }),
    duplicate: () => Composer.openWith(request),
  };
}

/** A GM's card marks the Participants whose owners are all offline, so it is drawn again as players come and go. */
export function refreshCards(user: User.Implementation): void {
  if (!game.user.isGM || user.isGM) return;
  redrawCards();
}

/** Draws every card in the log again, as when the GM turns Roleplay cards on or off. */
export function redrawCards(): void {
  for (const message of game.messages) {
    // Redrawing a card that the log has not drawn would add it to the log (Foundry 14.371 chat.mjs:1395-1411).
    if (message.logged && readRequest(message)) void ui.chat.updateMessage(message);
  }
}

/**
 * "Add SL" and edits change a roll message in place, and a GM may delete one, so the card it answers draws its Outcome
 * again. A card deleted in the same batch is already gone from `game.messages` (Foundry 14.371 client-backend.mjs:462-465).
 */
export function refreshCard(message: ChatMessage.Implementation): void {
  const mark = readMark(message);
  const card = mark && game.messages.get(mark.card);
  // As in `refreshCards`: redrawing a card the log has not drawn would add it to the log.
  if (card?.logged && readRequest(card)) void ui.chat.updateMessage(card);
}

function prompt(card: string, request: RollRequest, { participant, roll }: DOMStringMap): void {
  if (participant && roll) void launch({ card, roll, participant }, request);
}

/** The cards whose NPCs are being rolled for. Each recorded roll redraws the card, with the button enabled again. */
const rollingForNpcs = new Set<string>();

/**
 * Rolls for every Pending NPC (`rollsForNpcs`) with no dialog, one after another, as a GM pressing their Prompts would.
 * Each roll is recorded as any other.
 */
async function rollForNpcs(card: string, request: RollRequest): Promise<void> {
  if (rollingForNpcs.has(card)) return;
  rollingForNpcs.add(card);
  for (const { participant, roll } of rollsForNpcs(request)) {
    // One NPC that can't roll, such as one whose weapon is out of ammunition, doesn't stop the others.
    await launch({ card, roll: roll.id, participant }, request, { noDialog: true }).catch((error: unknown) =>
      console.error(`${moduleId} | Could not roll for an NPC`, error),
    );
  }
  rollingForNpcs.delete(card);
}

function reset(card: string, { participant, roll }: DOMStringMap): void {
  if (participant && roll) updateCard(card, { type: "responseReset", participant, roll });
}

function excuse(card: string, { participant }: DOMStringMap): void {
  if (participant) updateCard(card, { type: "participantExcused", participant });
}

function remind(card: string, { participant }: DOMStringMap): void {
  if (participant) updateCard(card, { type: "participantReminded", participant, at: Date.now() });
}

/** Cancelling is final, so it asks first. */
async function cancel(card: string): Promise<void> {
  const confirmed = await askConfirm({
    title: "ask-for-rolls.card.cancel",
    icon: "fa-solid fa-ban",
    question: "ask-for-rolls.card.cancelQuestion",
  });
  if (confirmed) updateCard(card, { type: "rollRequestCancelled" });
}

/** The current user as a viewer of a card: a GM, or a player with the Participants they own. */
export function currentViewer(request: RollRequest): Viewer {
  if (game.user.isGM) return { isGM: true, offline: offlineParticipants(request) };
  const owned = request.participants
    .map((p) => p.uuid)
    .filter((uuid) => actorOf(uuid)?.isOwner);
  return { isGM: false, user: game.user.id, owned };
}

function cardContext(request: RollRequest, viewer: Viewer, kind: CardKind) {
  // The roll messages reach every client (the server does not filter whispers): `view` decides what shows.
  const shown = view(request, viewer, readOutcomes(request));
  return kind === "roleplay" ? roleplayContext(request, viewer, roleplayView(shown)) : ledgerContext(request, shown);
}

function ledgerContext(request: RollRequest, shown: RollRequestView) {
  const { canCancel, canEdit, canDuplicate, canRemindAll, canReveal, rollForNpcs } = shown;
  return {
    ...sharedContext(request, shown),
    note: request.note,
    canCancel,
    canEdit,
    canDuplicate,
    canRemindAll,
    canReveal,
    rollForNpcs,
  };
}

function roleplayContext(request: RollRequest, viewer: Viewer, shown: RollRequestView) {
  const shared = sharedContext(request, shown);
  const narration = cardNarration(request, viewer);
  // The one character a player sees is highlighted; several, or none, share the card's Test line.
  const highlighted = shared.rows.length === 1 ? shared.rows[0] : undefined;
  return {
    ...shared,
    narrationText: narration && describeNarration(narration),
    isHighlighted: highlighted !== undefined,
    // The highlighted character's Test line sits beside its token, where no `text-wrap` keeps "(+20)" with its word.
    title: highlighted ? keepModifierWithWord(shared.title) : shared.title,
    // The highlighted character's token opens the sheet, and the words wrap its figure. Several have theirs on rows.
    figure: highlighted && figureOf(highlighted.uuid),
    rows: highlighted ? shared.rows : shared.rows.map((row) => ({ ...row, img: tokenOf(row.uuid) })),
  };
}

/** A character's token, or none for a deleted actor. */
function tokenOf(uuid: string): string | null {
  const actor = actorOf(uuid);
  return actor ? tokenImage(actor) : null;
}

/** The one character's token on the sheet, with the outline the words wrap. */
function figureOf(uuid: string) {
  const img = tokenOf(uuid);
  return img ? { img, shape: tokenShape(img, document.baseURI) } : undefined;
}

/** What both cards show: the Test line, the Participants' rows, and the foot. */
function sharedContext(request: RollRequest, shown: RollRequestView) {
  const several = request.rolls.length > 1;
  return {
    // Several Requested Rolls are named on each row, so the title states the Completion Rule.
    title: several ? game.i18n.localize(`ask-for-rolls.card.${request.completion}`) : describeRolls(request),
    rows: shown.rows.map((row) => rowContext(row, several)),
    status: statusMark(shown.status),
    tally: tallyLines(shown),
  };
}

function rowContext(row: RowView, several: boolean) {
  const { uuid, name, canExcuse, canRemind } = row;
  return {
    uuid,
    name,
    marks: [statusMark(row.status, row), ...(row.offline ? [offlineMark()] : [])],
    rolls: row.rolls.map((entry) => rollContext(entry, name, several)),
    canExcuse,
    canRemind,
    excuseLabel: game.i18n.format("ask-for-rolls.card.excuseLabel", { name }),
    remindLabel: game.i18n.format("ask-for-rolls.card.remindLabel", { name }),
  };
}

/** A Requested Roll on a Participant's row: its name when there are several, its marks, its Prompt and its Reset. */
function rollContext(entry: RollView, name: string, several: boolean) {
  const test = describeRoll(entry.roll);
  const rerolled = entry.rerolled ? rerolledMark() : undefined;
  return {
    roll: entry.roll,
    label: several ? test : "",
    marks: [describeCheck(entry), describeOutcome(entry), rerolled].flatMap((mark) => mark ?? []),
    prompt: entry.prompt,
    canReset: entry.canReset,
    promptLabel: game.i18n.format("ask-for-rolls.card.promptLabel", { test, name }),
    resetLabel: game.i18n.format("ask-for-rolls.card.resetLabel", { test, name }),
  };
}

/** One line for the Tests, then one per Dice Roll: "Initiative (1d10): 9, 7, 4". */
function tallyLines({ tally, totals }: RollRequestView): string[] {
  const units = game.i18n.getListFormatter({ type: "unit" });
  return [
    ...(tally.responded ? [game.i18n.format("ask-for-rolls.card.tally", tally)] : []),
    ...totals.map(({ roll, outcomes }) =>
      game.i18n.format("ask-for-rolls.card.totals", {
        roll: describeRoll(roll),
        totals: units.format(outcomes.map((outcome) => outcome.label)),
      }),
    ),
  ];
}

/** The mark of a Participant's or the card's status, with how far it has got under *all*, or why it was Excused. */
function statusMark(status: keyof typeof statusDisplay, { progress, lost }: Partial<RowView> = {}): StatusMark {
  const { icon, label } = statusDisplay[status];
  const cssClass = `status status-${status}`;
  if (lost) return { text: game.i18n.localize(`ask-for-rolls.card.lost.${lost}`), icon, cssClass };
  const text = game.i18n.localize(label);
  if (!progress) return { text, icon, cssClass };
  return { text: game.i18n.format("ask-for-rolls.card.progress", { status: text, ...progress }), icon, cssClass };
}

function offlineMark(): StatusMark {
  const text = game.i18n.localize("ask-for-rolls.card.offline");
  return { text, icon: "fa-solid fa-plug-circle-xmark", cssClass: "offline" };
}

function rerolledMark(): StatusMark {
  return { text: game.i18n.localize("ask-for-rolls.card.rerolled"), icon: "fa-solid fa-dice", cssClass: "rerolled" };
}

/** The Participants none of whose player owners is connected. */
function offlineParticipants(request: RollRequest): string[] {
  return request.participants
    .filter(({ uuid }) => {
      const actor = actorOf(uuid);
      return !actor || !playerOwners(actor).some((user) => user.active);
    })
    .map(({ uuid }) => uuid);
}

function readOutcomes(request: RollRequest): Outcomes {
  const outcomes: Record<string, Outcome> = {};
  for (const { message } of request.responses) {
    const rollMessage = game.messages.get(message);
    const outcome = rollMessage && readOutcome(rollMessage);
    if (outcome) outcomes[message] = outcome;
  }
  return outcomes;
}
