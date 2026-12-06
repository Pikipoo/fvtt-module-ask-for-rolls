import { moduleId } from "../constants";
import type { DiceOutcome, Outcome } from "./rules";

/** What the launcher puts in a Test's context flags, under the module id, or in a Dice Roll's message flags. */
export interface Mark {
  card: string;
  roll: string;
  participant: string;
}

interface TestResult {
  outcome?: string;
  SL?: string | number;
  description?: string;
}

interface TestContext {
  flags?: Record<string, unknown>;
  /** The roll message that a system reroll replaced (wfrp4e.js:7983, 12282). */
  previousMessage?: unknown;
}

// How `wfrp4e` 10.2.1 stores a Test on its roll message, in ObjectFields that keep unknown keys:
// 4e posts `system.testData = test.data`, holding the setup context in `preData.options` and the Test's own in
// `context` (wfrp4e.js:7882, 7895, 8785); 5e posts `system = test.data`, holding both in `context` (wfrp4e.js:11668,
// 12343).
interface StoredTest {
  testData?: { preData?: { options?: TestContext }; context?: TestContext; result?: TestResult };
  context?: TestContext;
  result?: TestResult;
}

function storedTest(message: ChatMessage.Implementation): StoredTest {
  return message.system as StoredTest;
}

export function readMark(message: ChatMessage.Implementation): Mark | undefined {
  const test = storedTest(message);
  const mark =
    (test.testData?.preData?.options?.flags ?? test.context?.flags)?.[moduleId] ?? message.getFlag(moduleId, "mark");
  return isMark(mark) ? mark : undefined;
}

/**
 * The id of the roll message this one rerolls. Fortune, Dark Deal and a GM's reroll post a new message from the
 * same Test, so it keeps the mark; "add SL" and edits update the same message instead.
 */
export function readRerolled(message: ChatMessage.Implementation): string | undefined {
  const test = storedTest(message);
  const previous = (test.testData?.context ?? test.context)?.previousMessage;
  return typeof previous === "string" ? previous : undefined;
}

export function readOutcome(message: ChatMessage.Implementation): Outcome | undefined {
  // Only a Dice Roll's message carries the mark in its own flags.
  if (message.getFlag(moduleId, "mark")) return readTotal(message);
  const test = storedTest(message);
  const result = test.testData?.result ?? test.result;
  if (!result?.outcome) return undefined;
  const succeeded = result.outcome === "success";
  return {
    succeeded,
    label: game.i18n.format("ask-for-rolls.card.outcome", {
      // `wfrp4e` 10.2.1 describes no 5e Test at -6 SL or below (wfrp4e.js:11900-11942), so it reads as what it is.
      description: result.description ?? game.i18n.localize(succeeded ? "ROLL.Success" : "ROLL.Failure"),
      sl: Number(result.SL ?? 0).signedString(),
    }),
  };
}

/**
 * The update that shows a roll message to everyone, or undefined if it already does. A Test re-renders its card in
 * the roll mode it stores, after "add SL" or an edit, so that mode turns public too: 4e reads
 * `context.chatOptions.rollMode` (wfrp4e.js:8753, 8774), 5e `context.rollMode` (:12332).
 */
export function revealUpdate(message: ChatMessage.Implementation): object | undefined {
  if (!message.whisper.length && !message.blind) return undefined;
  const update = { _id: message.id, whisper: [], blind: false };
  // fvtt-types knows none of the system's message types.
  switch (message.type as string) {
    case "test":
      return {
        ...update,
        "system.testData.context.rollMode": "publicroll",
        "system.testData.context.chatOptions.rollMode": "publicroll",
      };
    case "test5e":
      return { ...update, "system.context.rollMode": "publicroll" };
    default:
      return update;
  }
}

/** A Dice Roll comes to its roll's total, rounded as the roll message shows it (Foundry 14.371 dice/roll.mjs:909). */
function readTotal(message: ChatMessage.Implementation): DiceOutcome | undefined {
  const total = message.rolls[0]?.total;
  if (total === undefined) return undefined;
  return { total, label: String(Math.round(total * 100) / 100) };
}

// The mark arrives on a message any Responder creates, so check its shape before trusting it.
function isMark(value: unknown): value is Mark {
  if (typeof value !== "object" || value === null) return false;
  const { card, roll, participant } = value as Record<string, unknown>;
  return [card, roll, participant].every((field) => typeof field === "string");
}
