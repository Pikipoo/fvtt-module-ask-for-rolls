import { moduleId } from "../constants";
import { describeRolls } from "./describe";
import type { RollRequest } from "./rules";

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

/**
 * The state a Roll Request card stores (ADR-0001), or undefined if the message is no card. Only a GM posts cards, and
 * Foundry keeps a message's author as created, so a player who writes the card's flag on a message of their own gets
 * no card that clients draw and the active GM records rolls into.
 */
export function readRequest(message: ChatMessage.Implementation | undefined): RollRequest | undefined {
  return message?.author?.isGM ? message.getFlag(moduleId, "request") : undefined;
}

/** The state of the card with this id, as `readRequest` reads it. */
export function cardRequest(id: string): RollRequest | undefined {
  return readRequest(game.messages.get(id));
}
