import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { moduleId } from "../constants";
import { readMark, readOutcome, readRerolled, revealUpdate, type Mark } from "./roll-message";

const mark: Mark = { card: "card1", roll: "roll1", participant: "Actor.ingrid" };

interface MessageData {
  type?: string;
  system?: object;
  flags?: Record<string, unknown>;
  rolls?: { total: number }[];
  whisper?: string[];
}

/** A roll message as the reader sees it: its type, its system data, its own flags, its rolls and who it shows to. */
function message({ type = "base", system = {}, flags = {}, rolls = [], whisper = ["gm"] }: MessageData = {}) {
  const getFlag = (scope: string, key: string) => (scope === moduleId ? flags[key] : undefined);
  return { id: "m1", type, system, rolls, whisper, blind: false, getFlag } as unknown as ChatMessage.Implementation;
}

// How `wfrp4e` 10.2.1 stores a Test: 4e under `system.testData`, 5e at `system` (roll-message.ts).
function test4e(result: object = {}, flags: object = { [moduleId]: mark }) {
  const testData = { preData: { options: { flags } }, context: { previousMessage: "old" }, result };
  return message({ type: "test", system: { testData } });
}

function test5e(result: object = {}) {
  return message({ type: "test5e", system: { context: { flags: { [moduleId]: mark }, previousMessage: "old" }, result } });
}

const diceRoll = message({ flags: { mark }, rolls: [{ total: 7.256 }] });

describe("a roll message's mark", () => {
  test.each([
    ["a 4e Test", test4e()],
    ["a 5e Test", test5e()],
    ["a Dice Roll", diceRoll],
  ])("is read from %s", (_kind, roll) => {
    expect(readMark(roll)).toEqual(mark);
  });

  test("is not read from a Test rolled from a character sheet", () => {
    expect(readMark(test4e({}, {}))).toBeUndefined();
  });

  // A player writes the roll message, so the mark's shape is checked before it is trusted.
  test("is not read when one of its fields is not a string", () => {
    expect(readMark(message({ flags: { mark: { ...mark, card: 1 } } }))).toBeUndefined();
  });
});

describe("the roll message a system reroll replaces", () => {
  test.each([
    ["a 4e Test", test4e()],
    ["a 5e Test", test5e()],
  ])("is read from %s", (_kind, roll) => {
    expect(readRerolled(roll)).toBe("old");
  });

  test("is none for a Dice Roll, which the system never rerolls", () => {
    expect(readRerolled(diceRoll)).toBeUndefined();
  });
});

describe("a roll message's Outcome", () => {
  beforeEach(() => {
    // Foundry adds `signedString` to numbers at startup.
    Number.prototype.signedString = function (this: number) {
      return `${this < 0 ? "" : "+"}${this}`;
    };
    const format = (_key: string, { description, sl }: Record<string, string>) => `${description}, ${sl}`;
    vi.stubGlobal("game", { i18n: { format, localize: (key: string) => key } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(Number.prototype, "signedString");
  });

  test("is a success read from a 4e Test", () => {
    const roll = test4e({ outcome: "success", SL: "+2", description: "Hard Success" });
    expect(readOutcome(roll)).toEqual({ succeeded: true, label: "Hard Success, +2" });
  });

  test("is a failure read from a 5e Test", () => {
    const roll = test5e({ outcome: "failure", SL: -1, description: "Failure" });
    expect(readOutcome(roll)).toEqual({ succeeded: false, label: "Failure, -1" });
  });

  test("is a Dice Roll's total, rounded as its roll card shows it", () => {
    expect(readOutcome(diceRoll)).toEqual({ total: 7.256, label: "7.26" });
  });

  test("is none until the Test has a result", () => {
    expect(readOutcome(test4e())).toBeUndefined();
  });
});

describe("the update that shows a roll message to everyone", () => {
  const shown = { _id: "m1", whisper: [], blind: false };

  test("makes a 4e Test public, in both roll modes it re-renders from", () => {
    expect(revealUpdate(test4e())).toEqual({
      ...shown,
      "system.testData.context.rollMode": "publicroll",
      "system.testData.context.chatOptions.rollMode": "publicroll",
    });
  });

  test("makes a 5e Test public, in the roll mode it re-renders from", () => {
    expect(revealUpdate(test5e())).toEqual({ ...shown, "system.context.rollMode": "publicroll" });
  });

  test("shows a Dice Roll to everyone", () => {
    expect(revealUpdate(diceRoll)).toEqual(shown);
  });

  test("is none for a message everyone already sees", () => {
    expect(revealUpdate(message({ whisper: [] }))).toBeUndefined();
  });
});
