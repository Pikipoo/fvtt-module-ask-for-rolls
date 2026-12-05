import { moduleId } from "../constants";
import { launch } from "./launcher";
import { readOutcome } from "./roll-message";
import { view, type Outcome, type Outcomes, type RequestedRoll, type RollRequest, type RowView } from "./rules";

const template = `modules/${moduleId}/templates/card.hbs`;

const statusDisplay = {
  pending: { icon: "fa-solid fa-hourglass-half", label: "ask-for-rolls.card.pending" },
  done: { icon: "fa-solid fa-check", label: "ask-for-rolls.card.done" },
  open: { icon: "fa-solid fa-hourglass-half", label: "ask-for-rolls.card.open" },
  complete: { icon: "fa-solid fa-circle-check", label: "ask-for-rolls.card.complete" },
} as const;

export function loadCardTemplate(): Promise<unknown> {
  return foundry.applications.handlebars.getTemplate(template);
}

export async function postCard(request: RollRequest): Promise<void> {
  await ChatMessage.implementation.create({
    // Shown only where the module is not active: the card draws itself on render.
    // Escaped, since a skill's name comes from an actor that a player may own.
    content: `<p>${foundry.utils.escapeHTML(describeRolls(request))}</p>`,
    speaker: { alias: game.user.name },
    flags: { [moduleId]: { request } },
  });
}

/** Draws the card for the current user from its stored state. Called from renderChatMessageHTML. */
export function renderCard(message: ChatMessage.Implementation, html: HTMLElement): void {
  const request = message.getFlag(moduleId, "request");
  const content = html.querySelector(".message-content");
  if (!request || !content) return;
  // renderChatMessageHTML is not awaited (chat-message.mjs:449), so the template must already be compiled.
  const render = Handlebars.partials[template];
  if (typeof render !== "function") {
    void loadCardTemplate().then(() => ui.chat.updateMessage(message));
    return;
  }
  content.innerHTML = render(cardContext(request));
  for (const button of content.querySelectorAll<HTMLButtonElement>("button.prompt")) {
    button.addEventListener("click", () => prompt(message.id!, request, button.dataset));
  }
}

function prompt(card: string, request: RollRequest, { participant, roll }: DOMStringMap): void {
  const requested = request.rolls.find((r) => r.id === roll);
  if (!participant || !requested) return;
  void launch({ card, roll: requested.id, participant }, requested);
}

function cardContext(request: RollRequest) {
  const owned = request.participants
    .map((p) => p.uuid)
    .filter((uuid) => (fromUuidSync(uuid) as Actor.Implementation | null)?.isOwner);
  const shown = view(request, { isGM: game.user.isGM, owned }, readOutcomes(request));
  const several = request.rolls.length > 1;
  return {
    // Several Requested Rolls are named on each row, so the title states the Completion Rule.
    title: several ? game.i18n.localize(`ask-for-rolls.card.${request.completion}`) : describeRolls(request),
    note: request.note,
    rows: shown.rows.map((row) => ({
      ...row,
      ...displayStatus(row.status, row.progress),
      rolls: row.rolls.map((entry) => {
        const test = describeRoll(entry.roll);
        return {
          ...entry,
          label: several ? test : "",
          promptLabel: game.i18n.format("ask-for-rolls.card.promptLabel", { test, name: row.name }),
        };
      }),
    })),
    status: shown.status,
    ...displayStatus(shown.status),
    tally: shown.tally.responded ? game.i18n.format("ask-for-rolls.card.tally", shown.tally) : "",
  };
}

function displayStatus(status: keyof typeof statusDisplay, progress?: RowView["progress"]) {
  const { icon, label } = statusDisplay[status];
  const statusLabel = game.i18n.localize(label);
  if (!progress) return { statusIcon: icon, statusLabel };
  const withProgress = game.i18n.format("ask-for-rolls.card.progress", { status: statusLabel, ...progress });
  return { statusIcon: icon, statusLabel: withProgress };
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

function describeRolls(request: RollRequest): string {
  return request.rolls.map(describeRoll).join(", ");
}

function describeRoll({ kind, characteristic, skill, difficulty }: RequestedRoll): string {
  const { characteristics, difficultyLabels } = game.wfrp4e.config;
  return game.i18n.format("ask-for-rolls.card.test", {
    name: kind === "skill" && skill ? skill : (characteristics[characteristic] ?? characteristic),
    difficulty: difficultyLabels[difficulty] ?? difficulty,
  });
}
