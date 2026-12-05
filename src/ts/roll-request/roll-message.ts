import { moduleId } from "../constants";
import type { Outcome } from "./rules";

/** What the launcher puts in a Test's context flags, under the module id. */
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
  const mark = (test.testData?.preData?.options?.flags ?? test.context?.flags)?.[moduleId];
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
  const test = storedTest(message);
  const result = test.testData?.result ?? test.result;
  if (!result?.outcome) return undefined;
  return {
    succeeded: result.outcome === "success",
    label: game.i18n.format("ask-for-rolls.card.outcome", {
      description: result.description ?? "",
      sl: Number(result.SL ?? 0).signedString(),
    }),
  };
}

// The mark arrives on a message any Responder creates, so check its shape before trusting it.
function isMark(value: unknown): value is Mark {
  if (typeof value !== "object" || value === null) return false;
  const { card, roll, participant } = value as Record<string, unknown>;
  return [card, roll, participant].every((field) => typeof field === "string");
}
