import { moduleId } from "../constants";
import { readMark, type Mark } from "./roll-message";
import { apply } from "./rules";

let writes = Promise.resolve();

/** Links a marked roll message to its card. Runs on the active GM's client only. */
export function recordResponse(message: ChatMessage.Implementation): void {
  if (!game.users.activeGM?.isSelf) return;
  const mark = readMark(message);
  if (!mark) return;
  // One write at a time, so two Responses arriving together cannot overwrite each other.
  writes = writes
    .then(() => linkToCard(message.id!, mark))
    .catch((error: unknown) => console.error(`${moduleId} | Could not record a Response`, error));
}

async function linkToCard(messageId: string, mark: Mark): Promise<void> {
  const card = game.messages.get(mark.card);
  const request = card?.getFlag(moduleId, "request");
  if (!card || !request) return;
  const next = apply(request, {
    type: "responseRecorded",
    response: { participant: mark.participant, roll: mark.roll, message: messageId },
  });
  if (next !== request) await card.setFlag(moduleId, "request", next);
}
