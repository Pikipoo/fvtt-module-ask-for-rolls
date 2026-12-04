import { describe, expect, test } from "vitest";
import { apply, view, type Outcomes, type RollRequest, type Viewer } from "./rules";

const request: RollRequest = {
  participants: [
    { uuid: "Actor.ingrid", name: "Ingrid" },
    { uuid: "Actor.bruno", name: "Bruno" },
  ],
  rolls: [{ id: "roll1", characteristic: "ws", difficulty: "challenging" }],
  note: "",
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
