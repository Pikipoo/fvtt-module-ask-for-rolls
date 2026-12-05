import { moduleId } from "../constants";
import { readMark, readRerolled } from "./roll-message";
import { apply, type RollRequestEvent } from "./rules";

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
 */
export function updateCard(cardId: string, event: RollRequestEvent): void {
  writes = writes
    .then(() => write(cardId, event))
    .catch((error: unknown) => console.error(`${moduleId} | Could not update a Roll Request`, error));
}

async function write(cardId: string, event: RollRequestEvent): Promise<void> {
  const card = game.messages.get(cardId);
  const request = card?.getFlag(moduleId, "request");
  if (!card || !request) return;
  const next = apply(request, event);
  if (next !== request) await card.setFlag(moduleId, "request", next);
}
