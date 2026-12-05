import { Composer, playerOwners } from "../composer/composer";
import { moduleId } from "../constants";
import { askModal, holdFocus } from "../focus";
import { readRequest } from "./card-message";
import { launch } from "./launcher";
import { updateCard } from "./recorder";
import { readMark, readOutcome } from "./roll-message";
import {
  isItemKind,
  rollsForNpcs,
  view,
  type LostReason,
  type Outcome,
  type Outcomes,
  type RequestedRoll,
  type RollCheck,
  type RollRequest,
  type RowView,
  type Viewer,
} from "./rules";

const template = `modules/${moduleId}/templates/card.hbs`;

const statusDisplay = {
  pending: { icon: "fa-solid fa-hourglass-half", label: "ask-for-rolls.card.pending" },
  done: { icon: "fa-solid fa-check", label: "ask-for-rolls.card.done" },
  excused: { icon: "fa-solid fa-user-slash", label: "ask-for-rolls.card.excused" },
  open: { icon: "fa-solid fa-hourglass-half", label: "ask-for-rolls.card.open" },
  complete: { icon: "fa-solid fa-circle-check", label: "ask-for-rolls.card.complete" },
  cancelled: { icon: "fa-solid fa-ban", label: "ask-for-rolls.card.cancelled" },
} as const;

export function loadCardTemplate(): Promise<unknown> {
  return foundry.applications.handlebars.getTemplate(template);
}

/** Posts the card, whispered to `whisper` (from `cardWhisper`), or to everyone when it is empty. */
export async function postCard(request: RollRequest, whisper: string[]): Promise<void> {
  await ChatMessage.implementation.create({
    // Shown only where the module is not active: the card draws itself on render.
    // Escaped, since a skill's name comes from an actor that a player may own.
    content: `<p>${foundry.utils.escapeHTML(describeRolls(request))}</p>`,
    speaker: { alias: game.user.name },
    whisper,
    flags: { [moduleId]: { request } },
  });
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
 * Manager window. False until the card's template is compiled.
 */
export function drawCard(message: ChatMessage.Implementation, element: HTMLElement): boolean {
  const request = readRequest(message);
  const render = Handlebars.partials[template];
  if (!request || typeof render !== "function") return false;
  element.innerHTML = render(cardContext(request));
  // Tab and Space reach and press the buttons, as in a form, not cycle tokens and pause (keyboard-manager.mjs:188-198).
  for (const button of element.querySelectorAll("button")) button.dataset.keyboardFocus = "";
  for (const button of element.querySelectorAll<HTMLButtonElement>("button.prompt")) {
    button.addEventListener("click", () => prompt(message.id!, request, button.dataset));
  }
  for (const button of element.querySelectorAll<HTMLButtonElement>("button.reset")) {
    button.addEventListener("click", () => reset(message.id!, button.dataset));
  }
  for (const button of element.querySelectorAll<HTMLButtonElement>("button.excuse")) {
    button.addEventListener("click", () => excuse(message.id!, button.dataset));
  }
  for (const button of element.querySelectorAll<HTMLButtonElement>("button.remind")) {
    button.addEventListener("click", () => remind(message.id!, button.dataset));
  }
  element.querySelector("button.roll-npcs")?.addEventListener("click", () => void rollForNpcs(message.id!, request));
  element
    .querySelector("button.remind-all")
    ?.addEventListener("click", () => updateCard(message.id!, { type: "rollRequestReminded", at: Date.now() }));
  element.querySelector("button.cancel")?.addEventListener("click", () => void cancel(message.id!));
  // As Foundry's "Reveal to Everyone" on a chat message, it acts at once.
  element
    .querySelector("button.reveal")
    ?.addEventListener("click", () => updateCard(message.id!, { type: "rollRequestRevealed" }));
  element
    .querySelector("button.edit")
    ?.addEventListener("click", () => Composer.openWith(request, { card: message.id! }));
  element.querySelector("button.duplicate")?.addEventListener("click", () => Composer.openWith(request));
  return true;
}

/** A GM's card marks the Participants whose owners are all offline, so it is drawn again as players come and go. */
export function refreshCards(user: User.Implementation): void {
  if (!game.user.isGM || user.isGM) return;
  for (const message of game.messages) {
    // Redrawing a card that the log has not drawn would add it to the log (Foundry 14.371 chat.mjs:1395-1411).
    if (message.logged && readRequest(message)) void ui.chat.updateMessage(message);
  }
}

/** "Add SL" and edits change a roll message in place, so the card it answers draws its Outcome again. */
export function refreshCard(message: ChatMessage.Implementation): void {
  const mark = readMark(message);
  const card = mark && game.messages.get(mark.card);
  if (card && readRequest(card)) void ui.chat.updateMessage(card);
}

function prompt(card: string, request: RollRequest, { participant, roll }: DOMStringMap): void {
  const requested = request.rolls.find((r) => r.id === roll);
  if (!participant || !requested) return;
  void launch({ card, roll: requested.id, participant }, requested, request);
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
    await launch({ card, roll: roll.id, participant }, roll, request, { noDialog: true }).catch((error: unknown) =>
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
  const confirmed = await askModal((options) =>
    foundry.applications.api.DialogV2.confirm({
      ...options,
      window: { title: "ask-for-rolls.card.cancel", icon: "fa-solid fa-ban" },
      content: `<p>${game.i18n.localize("ask-for-rolls.card.cancelQuestion")}</p>`,
    }),
  );
  if (confirmed) updateCard(card, { type: "rollRequestCancelled" });
}

/** The current user as a viewer of a card: a GM, or a player with the Participants they own. */
export function currentViewer(request: RollRequest): Viewer {
  if (game.user.isGM) return { isGM: true };
  const owned = request.participants
    .map((p) => p.uuid)
    .filter((uuid) => (fromUuidSync(uuid) as Actor.Implementation | null)?.isOwner);
  return { isGM: false, user: game.user.id, owned };
}

function cardContext(request: RollRequest) {
  // The roll messages reach every client (the server does not filter whispers): `view` decides what shows.
  const shown = view(request, currentViewer(request), readOutcomes(request), offlineParticipants(request));
  const several = request.rolls.length > 1;
  return {
    // Several Requested Rolls are named on each row, so the title states the Completion Rule.
    title: several ? game.i18n.localize(`ask-for-rolls.card.${request.completion}`) : describeRolls(request),
    note: request.note,
    rows: shown.rows.map((row) => ({
      ...row,
      ...displayStatus(row.status, row.progress, row.lost),
      rolls: row.rolls.map((entry) => {
        const test = describeRoll(entry.roll);
        return {
          ...entry,
          // A Dice Roll's total is neither a success nor a failure.
          isTotal: entry.outcome !== undefined && "total" in entry.outcome,
          label: several ? test : "",
          check: describeCheck(entry),
          promptLabel: game.i18n.format("ask-for-rolls.card.promptLabel", { test, name: row.name }),
          resetLabel: game.i18n.format("ask-for-rolls.card.resetLabel", { test, name: row.name }),
        };
      }),
      excuseLabel: game.i18n.format("ask-for-rolls.card.excuseLabel", { name: row.name }),
      remindLabel: game.i18n.format("ask-for-rolls.card.remindLabel", { name: row.name }),
    })),
    status: shown.status,
    canCancel: shown.canCancel,
    canEdit: shown.canEdit,
    canDuplicate: shown.canDuplicate,
    canRemindAll: shown.canRemindAll,
    canReveal: shown.canReveal,
    rollForNpcs: shown.rollForNpcs,
    ...displayStatus(shown.status),
    // One line for the Tests, then one per Dice Roll: "Initiative (1d10): 9, 7, 4".
    tally: [
      ...(shown.tally.responded ? [game.i18n.format("ask-for-rolls.card.tally", shown.tally)] : []),
      ...shown.totals.map(({ roll, outcomes }) =>
        game.i18n.format("ask-for-rolls.card.totals", {
          roll: describeRoll(roll),
          totals: game.i18n.getListFormatter({ type: "unit" }).format(outcomes.map((outcome) => outcome.label)),
        }),
      ),
    ],
  };
}

function displayStatus(status: keyof typeof statusDisplay, progress?: RowView["progress"], lost?: LostReason) {
  const { icon, label } = statusDisplay[status];
  if (lost) return { statusIcon: icon, statusLabel: game.i18n.localize(`ask-for-rolls.card.lost.${lost}`) };
  const statusLabel = game.i18n.localize(label);
  if (!progress) return { statusIcon: icon, statusLabel };
  const withProgress = game.i18n.format("ask-for-rolls.card.progress", { status: statusLabel, ...progress });
  return { statusIcon: icon, statusLabel: withProgress };
}

/** The Participants none of whose player owners is connected. */
function offlineParticipants(request: RollRequest): string[] {
  return request.participants
    .filter(({ uuid }) => {
      const actor = fromUuidSync(uuid) as Actor.Implementation | null;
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

/** Names the Requested Rolls: "A or B" under *any*, "A and B" under *all*. */
export function describeRolls(request: RollRequest): string {
  const type = request.completion === "any" ? "disjunction" : "conjunction";
  return game.i18n.getListFormatter({ type }).format(request.rolls.map(describeRoll));
}

function describeRoll(roll: RequestedRoll): string {
  const { kind, formula = "", label } = roll;
  // A Dice Roll has no difficulty: "Initiative (1d10)", or its formula alone.
  if (kind === "dice") return label ? game.i18n.format("ask-for-rolls.card.dice", { label, formula }) : formula;
  const { difficultyLabels } = game.wfrp4e.config;
  return game.i18n.format("ask-for-rolls.card.test", {
    name: rollName(roll),
    difficulty: difficultyLabels[roll.difficulty] ?? roll.difficulty,
  });
}

/**
 * What a Requested Roll tests: the item the GM named, or else the kind of attack or of Test of an item; the skill; or
 * the characteristic.
 */
export function rollName({ kind, characteristic, skill, attack, item }: RequestedRoll): string {
  if (kind === "weapon") return item?.name ?? game.i18n.localize(`ask-for-rolls.attack.${attack}`);
  // A Channelling Test is for a spell or a wind, not of it.
  if (kind === "channelling" && item) return game.i18n.format("ask-for-rolls.test.channellingFor", { item: item.name });
  if (isItemKind(kind)) return item?.name ?? game.i18n.localize(`ask-for-rolls.test.${kind}`);
  return kind === "skill" && skill ? skill : (game.wfrp4e.config.characteristics[characteristic] ?? characteristic);
}

/** A status mark: an icon, coloured by its class, then text. */
export interface CheckMark {
  text: string;
  icon: string;
  cssClass: string;
}

/** The mark of a Requested Roll its Participant can't make as asked: "Untrained, rolls Int", or why it can't. */
export function describeCheck({ untrained, cannot }: RollCheck): CheckMark | undefined {
  if (cannot) {
    const reason = game.i18n.localize(`ask-for-rolls.cannot.${cannot}`);
    const text = game.i18n.format("ask-for-rolls.check.cannot", { reason });
    return { text, icon: "fa-solid fa-ban", cssClass: "check-cannot" };
  }
  if (!untrained) return undefined;
  const characteristic = game.wfrp4e.config.characteristicsAbbrev[untrained] ?? untrained;
  const text = game.i18n.format("ask-for-rolls.check.untrained", { characteristic });
  return { text, icon: "fa-solid fa-triangle-exclamation", cssClass: "check-untrained" };
}
