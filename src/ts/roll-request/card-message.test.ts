import { describe, expect, test } from "vitest";
import { moduleId } from "../constants";
import { readRequest } from "./card-message";
import type { RollRequest } from "./rules";

const request: RollRequest = {
  participants: [],
  rolls: [],
  completion: "any",
  visibility: "public",
  note: "",
  responses: [],
};

/** A chat message as the reader sees it: its author, and the flags it holds under the module's id. */
function message(author: { isGM: boolean } | null, flags: Record<string, unknown> = { request }) {
  const getFlag = (scope: string, key: string) => (scope === moduleId ? flags[key] : undefined);
  return { author, getFlag } as unknown as ChatMessage.Implementation;
}

describe("a Roll Request card", () => {
  test("is read from a message a GM posted", () => {
    expect(readRequest(message({ isGM: true }))).toBe(request);
  });

  // Every client would draw it, and the active GM's would record rolls into it.
  test("is not read from a message a player wrote with the card's flag, as only a GM posts cards", () => {
    expect(readRequest(message({ isGM: false }))).toBeUndefined();
  });

  test("is not read from a message whose author is deleted, who can't be known to be a GM", () => {
    expect(readRequest(message(null))).toBeUndefined();
  });

  test("is not read from a GM's message without the card's flag", () => {
    expect(readRequest(message({ isGM: true }, {}))).toBeUndefined();
  });

  test("is not read from a message that is gone", () => {
    expect(readRequest(undefined)).toBeUndefined();
  });
});
