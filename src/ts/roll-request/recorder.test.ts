import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { moduleId } from "../constants";
import { recordResponse } from "./recorder";
import type { Mark } from "./roll-message";
import type { RollRequest } from "./rules";

const request: RollRequest = {
  participants: [
    { uuid: "Actor.ingrid", name: "Ingrid", npc: false },
    { uuid: "Actor.bruno", name: "Bruno", npc: false },
  ],
  rolls: [{ id: "roll1", kind: "dice", formula: "1d10" }],
  completion: "any",
  note: "",
  visibility: "public",
  responses: [],
};

/** An actor, as far as `actorOf` and the owner check need one. */
class FakeActor {
  constructor(private readonly owners: string[]) {}

  testUserPermission(user: { id: string }): boolean {
    return this.owners.includes(user.id);
  }
}

const actors: Record<string, FakeActor> = {
  "Actor.ingrid": new FakeActor(["player1"]),
  "Actor.bruno": new FakeActor(["player2"]),
};

/** The card in the active GM's client. Like the server, it takes a moment to answer an update. */
function cardMessage() {
  const flags = { request };
  return {
    id: "card1",
    author: { isGM: true },
    getFlag: (scope: string, key: "request") => (scope === moduleId ? flags[key] : undefined),
    update: vi.fn(async (changes: { flags: Record<string, { request: RollRequest }> }) => {
      await new Promise((resolve) => setTimeout(resolve));
      flags.request = changes.flags[moduleId]!.request;
    }),
  };
}

/** A Dice Roll's message, which carries the mark in its own flags. */
function rollMessage(id: string, author: string, participant: string) {
  const mark: Mark = { card: "card1", roll: "roll1", participant };
  return {
    id,
    author: { id: author, isGM: false, active: true },
    system: {},
    getFlag: (scope: string, key: string) => (scope === moduleId && key === "mark" ? mark : undefined),
  } as unknown as ChatMessage.Implementation;
}

let card: ReturnType<typeof cardMessage>;

beforeEach(() => {
  card = cardMessage();
  vi.stubGlobal("Actor", FakeActor);
  vi.stubGlobal("fromUuidSync", (uuid: string) => actors[uuid]);
  vi.stubGlobal("game", { users: { activeGM: { isSelf: true } }, messages: new Map([[card.id, card]]) });
});

afterEach(() => vi.unstubAllGlobals());

describe("the active GM", () => {
  // Each write starts from the card the last one wrote, so neither roll overwrites the other (ADR-0001).
  test("records two rolls that arrive together", async () => {
    recordResponse(rollMessage("roll-ingrid", "player1", "Actor.ingrid"));
    recordResponse(rollMessage("roll-bruno", "player2", "Actor.bruno"));
    await vi.waitFor(() => expect(card.getFlag(moduleId, "request")?.responses).toHaveLength(2));
    expect(card.getFlag(moduleId, "request")?.responses.map((r) => r.participant)).toEqual([
      "Actor.ingrid",
      "Actor.bruno",
    ]);
  });

  test("does not record a roll from a player who doesn't own the Participant", async () => {
    recordResponse(rollMessage("roll-ingrid", "player2", "Actor.ingrid"));
    await new Promise((resolve) => setTimeout(resolve));
    expect(card.update).not.toHaveBeenCalled();
  });
});
