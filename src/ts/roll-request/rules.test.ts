import { describe, expect, test } from "vitest";
import { apply, cardWhisper, rollMode, view, type Outcomes, type RollRequest, type Viewer } from "./rules";

const request: RollRequest = {
  participants: [
    { uuid: "Actor.ingrid", name: "Ingrid", npc: false },
    { uuid: "Actor.bruno", name: "Bruno", npc: false },
  ],
  rolls: [{ id: "roll1", characteristic: "ws", difficulty: "challenging" }],
  note: "",
  visibility: "public",
  responses: [],
};

const gm: Viewer = { isGM: true, owned: [] };
const ingridsPlayer: Viewer = { isGM: false, owned: ["Actor.ingrid"] };

const outcomes: Outcomes = {
  msgIngrid: { succeeded: true, label: "Success, +2 SL" },
  msgBruno: { succeeded: false, label: "Failure, -1 SL" },
};

function respond(state: RollRequest, participant: string, message: string): RollRequest {
  return apply(state, {
    type: "responseRecorded",
    response: { participant, roll: "roll1", message },
  });
}

describe("a new Roll Request", () => {
  test("is Open with every Participant Pending", () => {
    const shown = view(request, gm, {});
    expect(shown.status).toBe("open");
    expect(shown.rows.map((row) => row.status)).toEqual(["pending", "pending"]);
  });

  test("has no Responses to tally", () => {
    expect(view(request, gm, {}).tally).toEqual({ succeeded: 0, responded: 0 });
  });
});

describe("recording a Response", () => {
  test("marks its Participant Done with the Outcome", () => {
    const shown = view(respond(request, "Actor.ingrid", "msgIngrid"), gm, outcomes);
    expect(shown.rows[0]).toMatchObject({
      status: "done",
      outcome: { succeeded: true, label: "Success, +2 SL" },
    });
    expect(shown.rows[1]).toMatchObject({ status: "pending" });
    expect(shown.rows[1]?.outcome).toBeUndefined();
  });

  test("keeps the Roll Request Open while a Participant is Pending", () => {
    expect(view(respond(request, "Actor.ingrid", "msgIngrid"), gm, outcomes).status).toBe("open");
  });

  test("makes the Roll Request Complete once every Participant is Done", () => {
    const answered = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(view(answered, gm, outcomes).status).toBe("complete");
  });

  test("for someone not on the card changes nothing", () => {
    expect(respond(request, "Actor.stranger", "msgStranger")).toEqual(request);
  });

  test("for a Requested Roll not on the card changes nothing", () => {
    const answered = apply(request, {
      type: "responseRecorded",
      response: { participant: "Actor.ingrid", roll: "elsewhere", message: "msgIngrid" },
    });
    expect(answered).toEqual(request);
  });
});

describe("the tally", () => {
  test("counts every Response, failed or not", () => {
    const answered = respond(request, "Actor.bruno", "msgBruno");
    expect(view(answered, gm, outcomes).tally).toEqual({ succeeded: 0, responded: 1 });
  });

  test("counts the successes among the Responses", () => {
    const answered = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(view(answered, gm, outcomes).tally).toEqual({ succeeded: 1, responded: 2 });
  });

  test("does not count as a success a Response whose roll message is gone", () => {
    const answered = respond(request, "Actor.ingrid", "msgDeleted");
    expect(view(answered, gm, outcomes).tally).toEqual({ succeeded: 0, responded: 1 });
  });
});

describe("the Prompt", () => {
  test("is offered to a GM for every Participant", () => {
    const prompts = view(request, gm, {}).rows.map((row) => row.prompt);
    expect(prompts).toEqual([
      { roll: "roll1", enabled: true },
      { roll: "roll1", enabled: true },
    ]);
  });

  test("is offered to a player only for the Participants they own", () => {
    const prompts = view(request, ingridsPlayer, {}).rows.map((row) => row.prompt);
    expect(prompts).toEqual([{ roll: "roll1", enabled: true }, undefined]);
  });

  test("is disabled once its Participant is Done", () => {
    const shown = view(respond(request, "Actor.ingrid", "msgIngrid"), ingridsPlayer, outcomes);
    expect(shown.rows[0]?.prompt).toEqual({ roll: "roll1", enabled: false });
  });
});

describe("under Private Outcome Visibility", () => {
  const answered = respond(
    respond({ ...request, visibility: "private" }, "Actor.ingrid", "msgIngrid"),
    "Actor.bruno",
    "msgBruno",
  );

  test("a player sees only the status of another player's Participant", () => {
    expect(view(answered, ingridsPlayer, outcomes).rows[1]).toEqual({
      uuid: "Actor.bruno",
      name: "Bruno",
      status: "done",
    });
  });

  test("a player sees the Outcome of a Participant they own", () => {
    expect(view(answered, ingridsPlayer, outcomes).rows[0]?.outcome).toEqual({
      succeeded: true,
      label: "Success, +2 SL",
    });
  });

  test("a GM sees every Outcome", () => {
    expect(view(answered, gm, outcomes).rows.map((row) => row.outcome?.label)).toEqual([
      "Success, +2 SL",
      "Failure, -1 SL",
    ]);
  });

  test("a player's tally counts only the Outcomes they see", () => {
    expect(view(answered, ingridsPlayer, outcomes).tally).toEqual({ succeeded: 1, responded: 1 });
  });
});

describe("under GM-only Outcome Visibility", () => {
  const answered = respond(
    respond({ ...request, visibility: "gmOnly" }, "Actor.ingrid", "msgIngrid"),
    "Actor.bruno",
    "msgBruno",
  );

  test("the Responder sees its own Response as rolled, without its Outcome", () => {
    const [row] = view(answered, ingridsPlayer, outcomes).rows;
    expect(row).toMatchObject({ status: "done", rolled: true });
    expect(row?.outcome).toBeUndefined();
  });

  test("a player sees only the status of another player's Participant", () => {
    expect(view(answered, ingridsPlayer, outcomes).rows[1]).toEqual({
      uuid: "Actor.bruno",
      name: "Bruno",
      status: "done",
    });
  });

  test("a GM sees every Outcome", () => {
    expect(view(answered, gm, outcomes).rows.map((row) => row.outcome?.label)).toEqual([
      "Success, +2 SL",
      "Failure, -1 SL",
    ]);
  });

  test("a player's tally counts no Outcome", () => {
    expect(view(answered, ingridsPlayer, outcomes).tally).toEqual({ succeeded: 0, responded: 0 });
  });
});

describe("an NPC Participant", () => {
  const withNpc: RollRequest = {
    ...request,
    participants: [...request.participants, { uuid: "Actor.goblin", name: "Goblin", npc: true }],
  };

  test("has no row on a player's card", () => {
    expect(view(withNpc, ingridsPlayer, {}).rows.map((row) => row.name)).toEqual(["Ingrid", "Bruno"]);
  });

  test("has a row on a GM's card", () => {
    expect(view(withNpc, gm, {}).rows.map((row) => row.name)).toEqual(["Ingrid", "Bruno", "Goblin"]);
  });

  test("counts in no player's tally, even under Public", () => {
    const answered = respond(withNpc, "Actor.goblin", "msgGoblin");
    const goblinSucceeded = { msgGoblin: { succeeded: true, label: "Success, +1 SL" } };
    expect(view(answered, ingridsPlayer, goblinSucceeded).tally).toEqual({ succeeded: 0, responded: 0 });
  });

  test("keeps the Roll Request Open while Pending, even for a player", () => {
    const answered = respond(respond(withNpc, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(view(answered, ingridsPlayer, outcomes).status).toBe("open");
  });
});

describe("the Outcome Visibility", () => {
  test.each([
    ["public", "publicroll"],
    ["private", "gmroll"],
    ["gmOnly", "blindroll"],
  ] as const)("%s makes the Responses' rolls in the %s mode", (visibility, mode) => {
    expect(rollMode(visibility)).toBe(mode);
  });

  test("public whispers the card to no one, so that everyone sees it", () => {
    expect(cardWhisper("public", ["gm"], ["player1"])).toEqual([]);
  });

  test.each(["private", "gmOnly"] as const)(
    "%s whispers the card to the GMs and the Participants' owners, each once",
    (visibility) => {
      expect(cardWhisper(visibility, ["gm", "assistant"], ["player1", "player2", "player1"])).toEqual([
        "gm",
        "assistant",
        "player1",
        "player2",
      ]);
    },
  );
});
