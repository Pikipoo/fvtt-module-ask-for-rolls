import { moduleId } from "../constants";
import { readMark, readRerolled, revealUpdate } from "./roll-message";
import { apply, revealedMessages, type RollRequest, type RollRequestEvent } from "./rules";

let writes = Promise.resolve();

/** Links a marked roll message to its card. Runs on the active GM's client only. */
export function recordResponse(message: ChatMessage.Implementation): void {
  if (!game.users.activeGM?.isSelf) return;
  const mark = readMark(message);
  if (!mark) return;
  const response = { participant: mark.participant, roll: mark.roll, message: message.id! };
  const previous = readRerolled(message);
  updateCard(
    mark.card,
    previous ? { type: "responseRerolled", response, previous } : { type: "responseRecorded", response },
  );
}

/**
 * Applies an event to a card's stored state. Only GMs can write to a card.
 * One write at a time, so two events arriving together cannot overwrite each other.
 * An edit passes the card's new `whisper` (from `cardWhisper`), written only if the rules apply the edit.
 */
export function updateCard(cardId: string, event: RollRequestEvent, whisper?: string[]): void {
  writes = writes
    .then(() => write(cardId, event, whisper))
    .catch((error: unknown) => console.error(`${moduleId} | Could not update a Roll Request`, error));
}

async function write(cardId: string, event: RollRequestEvent, whisper?: string[]): Promise<void> {
  const card = game.messages.get(cardId);
  const request = card?.getFlag(moduleId, "request");
  if (!card || !request) return;
  const next = apply(request, event);
  if (next === request) return;
  await card.update({ flags: { [moduleId]: { request: next } }, ...(whisper && { whisper }) });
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
