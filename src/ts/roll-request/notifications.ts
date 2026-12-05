import { moduleId } from "../constants";
import { notify } from "../read-aloud";
import { currentViewer } from "./card";
import { readRequest } from "./card-message";
import { describeRolls } from "./describe";
import { notices, type Refusal, type RollRequest } from "./rules";

// Every client reacts to card creation and updates, so notifications need no socket channel of their own.

/** The key this module adds to the options of a card update. */
interface CardUpdateOptions {
  "ask-for-rolls"?: { previous: RollRequest };
}

/**
 * preUpdateChatMessage runs only on the writing client (Foundry 14.371 client-backend.mjs:239). A key it adds to the
 * options goes to the server with the update (:275), which echoes it to every client's updateChatMessage (:314, :337).
 */
export function passPreviousState(message: ChatMessage.Implementation, _changes: unknown, options: object): void {
  const previous = readRequest(message);
  if (previous) (options as CardUpdateOptions)[moduleId] = { previous };
}

export function notifyCreated(message: ChatMessage.Implementation): void {
  const request = readRequest(message);
  if (request) tellNotices(request);
}

export function notifyUpdated(message: ChatMessage.Implementation, _changed: unknown, options: object): void {
  const request = readRequest(message);
  const previous = (options as CardUpdateOptions)[moduleId]?.previous;
  if (request && previous) tellNotices(request, previous);
}

/** On connecting, one notification for every Prompt already waiting on the user. */
export function notifyWaiting(): void {
  const names = game.messages.contents.flatMap((message) => {
    const request = readRequest(message);
    return request ? notices(request, currentViewer(request)).prompts : [];
  });
  if (names.length) {
    notify("info", "ask-for-rolls.notify.waiting", { format: { names: listNames(names) } });
  }
}

/** What the active GM tells the Responder of a roll it did not record: the Participant's name, and why. */
export interface NotRecorded {
  name: string;
  reason: Refusal;
}

/** Sent by the active GM's client, the one that records, to the author of the roll message. */
export function notifyNotRecorded({ name, reason }: NotRecorded, { user }: CONFIG.QueryContext): void {
  if (user.isGM) notify("warn", `ask-for-rolls.notify.notRecorded.${reason}`, { format: { name } });
}

/** Tells the user what the card has for them (`notices`). */
function tellNotices(request: RollRequest, previous?: RollRequest): void {
  const { prompts, reminders, complete } = notices(request, currentViewer(request), previous);
  const test = describeRolls(request);
  if (prompts.length) announce("ask-for-rolls.notify.prompt", prompts, test);
  if (reminders.length) announce("ask-for-rolls.notify.reminder", reminders, test);
  if (complete) notify("info", "ask-for-rolls.notify.complete", { format: { test } });
}

/** A Prompt waiting on the user's roll, new or reminded by a GM: a notification and, unless turned off, a sound. */
function announce(key: string, names: string[], test: string): void {
  notify("info", key, { format: { names: listNames(names), test } });
  // The same sound and channel as Foundry's whispers (chat.mjs:1054, 1094).
  if (game.settings.get(moduleId, "promptSound")) {
    void game.audio.play(CONFIG.sounds.notification, { context: game.audio.interface });
  }
}

function listNames(names: string[]): string {
  return game.i18n.getListFormatter().format(new Set(names));
}
