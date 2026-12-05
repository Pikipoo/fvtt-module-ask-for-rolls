import { moduleId } from "../constants";
import type { RollRequest } from "./rules";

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
