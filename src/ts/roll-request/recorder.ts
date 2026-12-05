import { actorOf } from "../actors";
import { playerOwners } from "../composer/composer";
import { moduleId } from "../constants";
import { cardRequest, readRequest } from "./card-message";
import { readMark, readRerolled, revealUpdate } from "./roll-message";
import {
  apply,
  lostReason,
  refusal,
  revealedMessages,
  type ResponseEvent,
  type RollRequest,
  type RollRequestEvent,
} from "./rules";

let writes = Promise.resolve();

/** A change to a card, sent by another GM's client to the active GM's, the only client that writes cards. */
export interface CardUpdate {
  cardId: string;
  event: RollRequestEvent;
  whisper?: string[];
}

/** Links a marked roll message to its card. Runs on the active GM's client only. */
export function recordResponse(message: ChatMessage.Implementation): void {
  if (!game.users.activeGM?.isSelf) return;
  const mark = readMark(message);
  const author = message.author;
  // The mark is data the roll's author writes, so only a GM or an owner of the Participant answers for it.
  if (!mark || !author?.id || !mayAnswer(author, mark.participant)) return;
  const response = { participant: mark.participant, roll: mark.roll, message: message.id!, responder: author.id };
  const previous = readRerolled(message);
  updateCard(
    mark.card,
    previous ? { type: "responseRerolled", response, previous } : { type: "responseRecorded", response },
  );
}

/** Whether a user may answer for a Participant: a GM, or an owner of its actor, as its Prompt shows to them. */
function mayAnswer(user: User.Implementation, participant: string): boolean {
  return user.isGM || !!actorOf(participant)?.testUserPermission(user, "OWNER");
}

/**
 * Takes over on the client that has become the active GM: the rolls made while no GM recorded them, and the
 * Participants lost meanwhile. The rules take each roll message once, so rolls already taken change nothing. A roll
 * whose card is gone is left alone, so that its Responder is not told again, long after, that it was not recorded.
 */
export function catchUp(): void {
  if (!game.users.activeGM?.isSelf) return;
  for (const message of game.messages) {
    const mark = readMark(message);
    if (mark && cardRequest(mark.card)) recordResponse(message);
  }
  excuseLost();
}

/** A GM who leaves may leave rolls unrecorded, so the next active GM catches up. */
export function onUserConnected(user: User.Implementation, connected: boolean): void {
  if (user.isGM && !connected) catchUp();
}

/** Excuses every Participant whose actor is deleted, or whose last player owner is gone. */
export function excuseLost(): void {
  if (!game.users.activeGM?.isSelf) return;
  for (const card of game.messages) {
    for (const participant of readRequest(card)?.participants ?? []) {
      const actor = fromUuidSync(participant.uuid) as Actor.Implementation | null;
      const lost = lostReason(participant, actor && { playerOwned: playerOwners(actor).length > 0 });
      if (lost) updateCard(card.id!, { type: "participantExcused", participant: participant.uuid, lost });
    }
  }
}

/**
 * Applies an event to a card's stored state. Only the active GM writes cards (ADR-0001), so another GM's action is
 * sent to it. An edit passes the card's new `whisper` (from `cardWhisper`), written only if the rules apply the edit.
 */
export function updateCard(cardId: string, event: RollRequestEvent, whisper?: string[]): void {
  const gm = game.users.activeGM;
  if (gm && !gm.isSelf) {
    gm.query(`${moduleId}.updateCard`, { cardId, event, whisper }).catch(logError);
    return;
  }
  enqueue({ cardId, event, whisper });
}

/** A card change sent by another GM. Players never send one, and are refused. */
export function onUpdateCardQuery(update: CardUpdate, { user }: CONFIG.QueryContext): void {
  if (user.isGM) enqueue(update);
}

// One write at a time, so two events arriving together cannot overwrite each other.
function enqueue({ cardId, event, whisper }: CardUpdate): void {
  writes = writes.then(() => write(cardId, event, whisper)).catch(logError);
}

async function write(cardId: string, event: RollRequestEvent, whisper?: string[]): Promise<void> {
  const card = game.messages.get(cardId);
  const request = readRequest(card);
  if (!card || !request) {
    // A GM deleted the card while the Responder's dialog was open.
    if ("response" in event) tellRefused(undefined, event);
    return;
  }
  const next = apply(request, event);
  if (next === request) return;
  await card.update({ flags: { [moduleId]: { request: next } }, ...(whisper && { whisper }) });
  if ("response" in event) tellRefused(request, event);
  await reveal(next);
}

/** Shows everyone the roll messages whose Outcomes the card has revealed, in one update, so they show at once. */
async function reveal(request: RollRequest): Promise<void> {
  const updates = revealedMessages(request).flatMap((id) => {
    const message = game.messages.get(id);
    return (message && revealUpdate(message)) ?? [];
  });
  if (updates.length) await ChatMessage.implementation.updateDocuments(updates);
}

/** Tells the Responder of a roll the card did not record, or whose card is deleted, that it was not, and why. */
function tellRefused(request: RollRequest | undefined, event: ResponseEvent): void {
  const reason = refusal(request, event);
  const message = game.messages.get(event.response.message);
  if (!reason || !message?.author?.active) return;
  // A Participant removed from the card, or on a deleted card, is named as its roll message names its speaker.
  const name = request?.participants.find((p) => p.uuid === event.response.participant)?.name ?? message.alias;
  message.author.query(`${moduleId}.notRecorded`, { name, reason }).catch(logError);
}

function logError(error: unknown): void {
  console.error(`${moduleId} | Could not update a Roll Request`, error);
}
