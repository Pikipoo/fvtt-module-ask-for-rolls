import { describe, expect, test } from "vitest";
import {
  apply,
  cardWhisper,
  editable,
  rollMode,
  view,
  type CompletionRule,
  type Outcomes,
  type RollRequest,
  type RollRequestEdit,
  type Viewer,
} from "./rules";

const request: RollRequest = {
  participants: [
    { uuid: "Actor.ingrid", name: "Ingrid", npc: false },
    { uuid: "Actor.bruno", name: "Bruno", npc: false },
  ],
  rolls: [{ id: "roll1", characteristic: "ws", difficulty: "challenging" }],
  completion: "any",
  note: "",
  visibility: "public",
  responses: [],
};

/** Two Requested Rolls, a Strength Test and an Agility Test, under the given Completion Rule. */
function twoRolls(completion: CompletionRule): RollRequest {
  return {
    ...request,
    rolls: [
      { id: "climb", characteristic: "s", difficulty: "challenging" },
      { id: "dodge", characteristic: "ag", difficulty: "average" },
    ],
    completion,
  };
}

const gm: Viewer = { isGM: true, owned: [] };
const ingridsPlayer: Viewer = { isGM: false, owned: ["Actor.ingrid"] };

const outcomes: Outcomes = {
  msgIngrid: { succeeded: true, label: "Success, +2 SL" },
  msgBruno: { succeeded: false, label: "Failure, -1 SL" },
  msgIngridDodge: { succeeded: false, label: "Failure, -3 SL" },
};

function respond(state: RollRequest, participant: string, message: string, roll = "roll1"): RollRequest {
  return apply(state, {
    type: "responseRecorded",
    response: { participant, roll, message },
  });
}

function excuse(state: RollRequest, participant: string): RollRequest {
  return apply(state, { type: "participantExcused", participant });
}

function cancel(state: RollRequest): RollRequest {
  return apply(state, { type: "rollRequestCancelled" });
}

/** A GM's edit that changes only what `changes` names. */
function edit(state: RollRequest, changes: Partial<RollRequestEdit>): RollRequest {
  const { note, visibility, rolls, completion } = state;
  return apply(state, {
    type: "rollRequestEdited",
    edit: { added: [], removed: [], note, visibility, rolls, completion, ...changes },
  });
}

const goblin = { uuid: "Actor.goblin", name: "Goblin", npc: true };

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
      rolls: [{ outcome: { succeeded: true, label: "Success, +2 SL" } }],
    });
    expect(shown.rows[1]).toMatchObject({ status: "pending" });
    expect(shown.rows[1]?.rolls[0]?.outcome).toBeUndefined();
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

describe("excusing a Participant", () => {
  test("shows it Excused", () => {
    const shown = view(excuse(request, "Actor.bruno"), gm, {});
    expect(shown.rows.map((row) => row.status)).toEqual(["pending", "excused"]);
  });

  test("makes the Roll Request Complete when it was the last Pending one", () => {
    const finished = excuse(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno");
    expect(view(finished, gm, outcomes).status).toBe("complete");
  });

  test("disables its Prompt", () => {
    const shown = view(excuse(request, "Actor.ingrid"), ingridsPlayer, {});
    expect(shown.rows[0]?.rolls[0]?.prompt).toEqual({ enabled: false });
  });

  test("keeps the Outcomes it already has under all, with no progress", () => {
    const climbed = respond(twoRolls("all"), "Actor.ingrid", "msgIngrid", "climb");
    const row = view(excuse(climbed, "Actor.ingrid"), ingridsPlayer, outcomes).rows[0];
    expect(row).toMatchObject({
      status: "excused",
      rolls: [
        { outcome: { succeeded: true, label: "Success, +2 SL" }, prompt: { enabled: false } },
        { prompt: { enabled: false } },
      ],
    });
    expect(row?.progress).toBeUndefined();
  });

  test("leaves a Done Participant Done", () => {
    const answered = respond(request, "Actor.ingrid", "msgIngrid");
    expect(excuse(answered, "Actor.ingrid")).toEqual(answered);
  });

  test("for someone not on the card changes nothing", () => {
    expect(excuse(request, "Actor.stranger")).toEqual(request);
  });

  test("stops a later roll for it from being recorded", () => {
    const excused = excuse(request, "Actor.ingrid");
    expect(respond(excused, "Actor.ingrid", "msgIngrid")).toEqual(excused);
  });
});

describe("the Excuse control", () => {
  test("is offered to a GM for each Pending Participant", () => {
    const shown = view(respond(request, "Actor.ingrid", "msgIngrid"), gm, outcomes);
    expect(shown.rows.map((row) => row.canExcuse)).toEqual([false, true]);
  });

  test("is never offered to a player", () => {
    const shown = view(request, ingridsPlayer, {});
    expect(shown.rows.map((row) => row.canExcuse)).toEqual([false, false]);
  });
});

describe("cancelling a Roll Request", () => {
  test("marks it Cancelled", () => {
    expect(view(cancel(request), gm, {}).status).toBe("cancelled");
  });

  test("keeps its Responses and their Outcomes", () => {
    const shown = view(cancel(respond(request, "Actor.ingrid", "msgIngrid")), gm, outcomes);
    expect(shown.rows[0]).toMatchObject({
      status: "done",
      rolls: [{ outcome: { succeeded: true, label: "Success, +2 SL" } }],
    });
    expect(shown.tally).toEqual({ succeeded: 1, responded: 1 });
  });

  test("disables every Prompt", () => {
    const prompts = view(cancel(request), gm, {}).rows.map((row) => row.rolls[0]?.prompt);
    expect(prompts).toEqual([{ enabled: false }, { enabled: false }]);
  });

  test("offers no Excuse", () => {
    const shown = view(cancel(request), gm, {});
    expect(shown.rows.map((row) => row.canExcuse)).toEqual([false, false]);
  });

  test("stops a roll from a stale Prompt from being recorded", () => {
    const cancelled = cancel(request);
    expect(respond(cancelled, "Actor.ingrid", "msgIngrid")).toEqual(cancelled);
  });

  test("stops a later Excuse", () => {
    const cancelled = cancel(request);
    expect(excuse(cancelled, "Actor.ingrid")).toEqual(cancelled);
  });

  test("changes nothing once the Roll Request is Complete", () => {
    const answered = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(cancel(answered)).toEqual(answered);
  });
});

describe("the Cancel control", () => {
  test("is offered to a GM while the Roll Request is Open", () => {
    expect(view(request, gm, {}).canCancel).toBe(true);
  });

  test("is never offered to a player", () => {
    expect(view(request, ingridsPlayer, {}).canCancel).toBe(false);
  });

  test("is gone once the Roll Request is Complete", () => {
    const answered = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(view(answered, gm, outcomes).canCancel).toBe(false);
  });

  test("is gone once the Roll Request is Cancelled", () => {
    expect(view(cancel(request), gm, {}).canCancel).toBe(false);
  });
});

describe("adding a Participant to an Open Roll Request", () => {
  test("gives it a Pending row with a Prompt", () => {
    const row = view(edit(request, { added: [goblin] }), gm, {}).rows[2];
    expect(row).toMatchObject({ name: "Goblin", status: "pending", rolls: [{ prompt: { enabled: true } }] });
  });

  test("leaves the other Participants as they were, Excused included", () => {
    const excused = excuse(request, "Actor.bruno");
    expect(edit(excused, { added: [goblin] }).participants).toEqual([...excused.participants, goblin]);
  });

  test("leaves a Participant already on the card as it was", () => {
    const answered = respond(request, "Actor.ingrid", "msgIngrid");
    const again = edit(answered, { added: [{ uuid: "Actor.ingrid", name: "Ingrid", npc: false }] });
    expect(again).toEqual(answered);
  });
});

describe("editing an Open Roll Request", () => {
  test("changes the note, even after a Response", () => {
    const answered = respond(request, "Actor.ingrid", "msgIngrid");
    expect(edit(answered, { note: "The bridge creaks." }).note).toBe("The bridge creaks.");
  });

  test("changes the Requested Rolls and the Completion Rule until the first Response", () => {
    const { rolls } = twoRolls("all");
    const row = view(edit(request, { rolls, completion: "all" }), gm, {}).rows[0];
    expect(row?.rolls.map((entry) => entry.roll)).toEqual(rolls);
    expect(row?.progress).toEqual({ answered: 0, total: 2 });
  });

  test("keeps the Requested Rolls and the Completion Rule once a Response exists, and applies the rest", () => {
    const answered = respond(request, "Actor.ingrid", "msgIngrid");
    const edited = edit(answered, { rolls: twoRolls("all").rolls, completion: "all", note: "Again.", added: [goblin] });
    expect(edited).toMatchObject({ rolls: request.rolls, completion: "any", note: "Again." });
    expect(edited.participants.map((p) => p.name)).toEqual(["Ingrid", "Bruno", "Goblin"]);
  });

  test("changes nothing once the Roll Request is Complete", () => {
    const answered = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(edit(answered, { added: [goblin], note: "Too late." })).toEqual(answered);
  });

  test("changes nothing once the Roll Request is Cancelled", () => {
    const cancelled = cancel(request);
    expect(edit(cancelled, { added: [goblin], note: "Too late." })).toEqual(cancelled);
  });
});

describe("changing the Outcome Visibility of an Open Roll Request", () => {
  test("leaves a Public Response's Outcome shown to other players", () => {
    const madePublic = respond(request, "Actor.bruno", "msgBruno");
    const shown = view(edit(madePublic, { visibility: "private" }), ingridsPlayer, outcomes);
    expect(shown.rows[1]?.rolls[0]?.outcome).toEqual({ succeeded: false, label: "Failure, -1 SL" });
    expect(shown.tally).toEqual({ succeeded: 0, responded: 1 });
  });

  test("leaves a Private Response's Outcome hidden from other players", () => {
    const madePrivate = respond({ ...request, visibility: "private" }, "Actor.bruno", "msgBruno");
    const shown = view(edit(madePrivate, { visibility: "public" }), ingridsPlayer, outcomes);
    expect(shown.rows[1]?.rolls[0]?.outcome).toBeUndefined();
    expect(shown.tally).toEqual({ succeeded: 0, responded: 0 });
  });

  test("leaves a GM-only Response's Outcome hidden from its own Responder", () => {
    const madeBlind = respond({ ...request, visibility: "gmOnly" }, "Actor.ingrid", "msgIngrid");
    const entry = view(edit(madeBlind, { visibility: "private" }), ingridsPlayer, outcomes).rows[0]?.rolls[0];
    expect(entry).toMatchObject({ rolled: true });
    expect(entry?.outcome).toBeUndefined();
  });

  test("applies it to the Responses made after the change", () => {
    const answered = respond(edit(request, { visibility: "private" }), "Actor.bruno", "msgBruno");
    const row = view(answered, ingridsPlayer, outcomes).rows[1];
    expect(row?.status).toBe("done");
    expect(row?.rolls[0]?.outcome).toBeUndefined();
  });
});

describe("removing a Participant from an Open Roll Request", () => {
  // The Goblin is still Pending, so the Roll Request stays Open.
  const withGoblin: RollRequest = { ...request, participants: [...request.participants, goblin] };
  const answered = respond(respond(withGoblin, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");

  test("takes its row off the card and its Responses out of the tally", () => {
    const shown = view(edit(answered, { removed: ["Actor.bruno"] }), gm, outcomes);
    expect(shown.rows.map((row) => row.name)).toEqual(["Ingrid", "Goblin"]);
    expect(shown.tally).toEqual({ succeeded: 1, responded: 1 });
  });

  test("makes the Roll Request Complete when it was the last Pending one", () => {
    expect(view(edit(answered, { removed: ["Actor.goblin"] }), gm, outcomes).status).toBe("complete");
  });

  test("stops a roll from its stale Prompt from being recorded", () => {
    const removed = edit(withGoblin, { removed: ["Actor.goblin"] });
    expect(respond(removed, "Actor.goblin", "msgGoblin")).toEqual(removed);
  });

  test("lets the Requested Rolls change again once no Response is left", () => {
    const brunoAnswered = respond(withGoblin, "Actor.bruno", "msgBruno");
    expect(editable(brunoAnswered).rolls).toBe(false);
    expect(editable(edit(brunoAnswered, { removed: ["Actor.bruno"] })).rolls).toBe(true);
  });
});

describe("the Edit control", () => {
  test("is offered to a GM while the Roll Request is Open, even after a Response", () => {
    expect(view(respond(request, "Actor.ingrid", "msgIngrid"), gm, outcomes).canEdit).toBe(true);
  });

  test("is never offered to a player", () => {
    expect(view(request, ingridsPlayer, {}).canEdit).toBe(false);
  });

  test("is gone once the Roll Request is Complete or Cancelled", () => {
    const complete = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(view(complete, gm, outcomes).canEdit).toBe(false);
    expect(view(cancel(request), gm, {}).canEdit).toBe(false);
  });
});

describe("the Duplicate control", () => {
  test("is offered to a GM whatever the Roll Request's status", () => {
    const complete = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    const duplicable = [request, complete, cancel(request)].map((state) => view(state, gm, outcomes).canDuplicate);
    expect(duplicable).toEqual([true, true, true]);
  });

  test("is never offered to a player", () => {
    expect(view(request, ingridsPlayer, {}).canDuplicate).toBe(false);
  });
});

describe("what a GM may edit", () => {
  test("is everything until the first Response", () => {
    expect(editable(request)).toEqual({ request: true, rolls: true });
  });

  test("leaves out the Requested Rolls and their settings once a Response exists", () => {
    expect(editable(respond(request, "Actor.ingrid", "msgIngrid"))).toEqual({ request: true, rolls: false });
  });

  test("is nothing once the Roll Request is Complete or Cancelled", () => {
    const complete = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(editable(complete).request).toBe(false);
    expect(editable(cancel(request)).request).toBe(false);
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
    const prompts = view(request, gm, {}).rows.map((row) => row.rolls[0]?.prompt);
    expect(prompts).toEqual([{ enabled: true }, { enabled: true }]);
  });

  test("is offered to a player only for the Participants they own", () => {
    const prompts = view(request, ingridsPlayer, {}).rows.map((row) => row.rolls[0]?.prompt);
    expect(prompts).toEqual([{ enabled: true }, undefined]);
  });

  test("is disabled once its Participant is Done", () => {
    const shown = view(respond(request, "Actor.ingrid", "msgIngrid"), ingridsPlayer, outcomes);
    expect(shown.rows[0]?.rolls[0]?.prompt).toEqual({ enabled: false });
  });

  test("is offered for each Requested Roll", () => {
    const entries = view(twoRolls("all"), ingridsPlayer, {}).rows[0]?.rolls;
    expect(entries?.map((entry) => [entry.roll.id, entry.prompt])).toEqual([
      ["climb", { enabled: true }],
      ["dodge", { enabled: true }],
    ]);
  });
});

describe("the Completion Rule any", () => {
  test("makes a Participant Done after one of the Requested Rolls", () => {
    const answered = respond(twoRolls("any"), "Actor.ingrid", "msgIngridDodge", "dodge");
    expect(view(answered, gm, outcomes).rows.map((row) => row.status)).toEqual(["done", "pending"]);
  });

  test("disables a Participant's other Prompts once it has rolled one", () => {
    const answered = respond(twoRolls("any"), "Actor.ingrid", "msgIngridDodge", "dodge");
    const prompts = view(answered, ingridsPlayer, outcomes).rows[0]?.rolls.map((entry) => entry.prompt);
    expect(prompts).toEqual([{ enabled: false }, { enabled: false }]);
  });

  test("shows no progress, since one roll is enough", () => {
    expect(view(twoRolls("any"), gm, {}).rows.map((row) => row.progress)).toEqual([undefined, undefined]);
  });

  test("makes the Roll Request Complete once every Participant has rolled one, whichever it chose", () => {
    const ingridClimbed = respond(twoRolls("any"), "Actor.ingrid", "msgIngrid", "climb");
    const answered = respond(ingridClimbed, "Actor.bruno", "msgBruno", "dodge");
    expect(view(answered, gm, outcomes).status).toBe("complete");
  });
});

describe("the Completion Rule all", () => {
  // Ingrid makes her Strength Test, a success, then her Agility Test, a failure.
  const ingridClimbed = respond(twoRolls("all"), "Actor.ingrid", "msgIngrid", "climb");
  const ingridMadeBoth = respond(ingridClimbed, "Actor.ingrid", "msgIngridDodge", "dodge");

  test("keeps a Participant Pending after one of the Requested Rolls", () => {
    expect(view(ingridClimbed, gm, outcomes).rows[0]?.status).toBe("pending");
  });

  test("disables only the Prompt of the Requested Roll a Participant has made", () => {
    const prompts = view(ingridClimbed, ingridsPlayer, outcomes).rows[0]?.rolls.map((entry) => entry.prompt);
    expect(prompts).toEqual([{ enabled: false }, { enabled: true }]);
  });

  test.each([
    ["climb", "dodge"],
    ["dodge", "climb"],
  ])("makes a Participant Done after its last Requested Roll, %s then %s", (first, second) => {
    const once = respond(twoRolls("all"), "Actor.ingrid", "msgFirst", first);
    const answered = respond(once, "Actor.ingrid", "msgSecond", second);
    expect(view(answered, gm, outcomes).rows[0]?.status).toBe("done");
  });

  test("shows each Pending Participant's progress", () => {
    expect(view(ingridClimbed, gm, outcomes).rows.map((row) => row.progress)).toEqual([
      { answered: 1, total: 2 },
      { answered: 0, total: 2 },
    ]);
  });

  test("drops the progress once the Participant is Done", () => {
    expect(view(ingridMadeBoth, gm, outcomes).rows[0]?.progress).toBeUndefined();
  });

  test("shows no progress for a single Requested Roll", () => {
    expect(view({ ...request, completion: "all" }, gm, {}).rows[0]?.progress).toBeUndefined();
  });

  test("keeps the Roll Request Open until every Participant has made every Requested Roll", () => {
    const brunoClimbed = respond(ingridMadeBoth, "Actor.bruno", "msgBruno", "climb");
    expect(view(brunoClimbed, gm, outcomes).status).toBe("open");
    const everyoneDone = respond(brunoClimbed, "Actor.bruno", "msgBrunoDodge", "dodge");
    expect(view(everyoneDone, gm, outcomes).status).toBe("complete");
  });

  test("lists every Outcome of a Participant in the Summary", () => {
    const shown = view(ingridMadeBoth, gm, outcomes).rows[0]?.rolls.map((entry) => entry.outcome);
    expect(shown).toEqual([
      { succeeded: true, label: "Success, +2 SL" },
      { succeeded: false, label: "Failure, -3 SL" },
    ]);
  });

  test("counts each Requested Roll a Participant made in the tally", () => {
    expect(view(ingridMadeBoth, gm, outcomes).tally).toEqual({ succeeded: 1, responded: 2 });
  });
});

describe("under Private Outcome Visibility", () => {
  const answered = respond(
    respond({ ...request, visibility: "private" }, "Actor.ingrid", "msgIngrid"),
    "Actor.bruno",
    "msgBruno",
  );

  test("a player sees only the status of another player's Participant", () => {
    const row = view(answered, ingridsPlayer, outcomes).rows[1];
    expect(row?.status).toBe("done");
    expect(row?.rolls).toEqual([{ roll: request.rolls[0] }]);
  });

  test("a player sees the Outcome of a Participant they own", () => {
    expect(view(answered, ingridsPlayer, outcomes).rows[0]?.rolls[0]?.outcome).toEqual({
      succeeded: true,
      label: "Success, +2 SL",
    });
  });

  test("a GM sees every Outcome", () => {
    expect(view(answered, gm, outcomes).rows.map((row) => row.rolls[0]?.outcome?.label)).toEqual([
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
    const entry = view(answered, ingridsPlayer, outcomes).rows[0]?.rolls[0];
    expect(entry).toMatchObject({ rolled: true });
    expect(entry?.outcome).toBeUndefined();
  });

  test("marks as rolled only the Requested Rolls the Responder has made", () => {
    const climbed = respond({ ...twoRolls("all"), visibility: "gmOnly" }, "Actor.ingrid", "msgIngrid", "climb");
    const marks = view(climbed, ingridsPlayer, outcomes).rows[0]?.rolls.map((entry) => entry.rolled);
    expect(marks).toEqual([true, undefined]);
  });

  test("a player sees only the status of another player's Participant", () => {
    const row = view(answered, ingridsPlayer, outcomes).rows[1];
    expect(row?.status).toBe("done");
    expect(row?.rolls).toEqual([{ roll: request.rolls[0] }]);
  });

  test("a GM sees every Outcome", () => {
    expect(view(answered, gm, outcomes).rows.map((row) => row.rolls[0]?.outcome?.label)).toEqual([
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
