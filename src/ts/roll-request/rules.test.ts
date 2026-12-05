import { describe, expect, test } from "vitest";
import {
  apply,
  cardWhisper,
  notices,
  rollMode,
  view,
  type CompletionRule,
  type Outcomes,
  type RollRequest,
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

/** A system reroll (Fortune, Dark Deal or a GM's) of the roll message `previous`. */
function reroll(state: RollRequest, participant: string, message: string, previous: string): RollRequest {
  return apply(state, {
    type: "responseRerolled",
    response: { participant, roll: "roll1", message },
    previous,
  });
}

function reset(state: RollRequest, participant: string, roll = "roll1"): RollRequest {
  return apply(state, { type: "responseReset", participant, roll });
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

describe("a system reroll", () => {
  // Ingrid fails her roll, then spends Fortune to reroll it, and succeeds.
  const failed = respond(request, "Actor.ingrid", "msgIngridFirst");
  const rerolled = reroll(failed, "Actor.ingrid", "msgIngrid", "msgIngridFirst");
  const rolls = { ...outcomes, msgIngridFirst: { succeeded: false, label: "Failure, -1 SL" } };

  test("replaces the Response it rerolls, marked as rerolled", () => {
    expect(view(rerolled, gm, rolls).rows[0]?.rolls).toMatchObject([
      { outcome: { succeeded: true, label: "Success, +2 SL" }, rerolled: true },
    ]);
  });

  test("counts once in the tally, with the new Outcome", () => {
    expect(view(rerolled, gm, rolls).tally).toEqual({ succeeded: 1, responded: 1 });
  });

  test("leaves the Participant Done, with its Prompt disabled", () => {
    expect(view(rerolled, ingridsPlayer, rolls).rows[0]).toMatchObject({
      status: "done",
      rolls: [{ prompt: { enabled: false } }],
    });
  });

  test("of a reroll replaces it in turn", () => {
    const again = reroll(rerolled, "Actor.ingrid", "msgIngridDodge", "msgIngrid");
    expect(view(again, gm, rolls).rows[0]?.rolls).toMatchObject([
      { outcome: { succeeded: false, label: "Failure, -3 SL" }, rerolled: true },
    ]);
  });

  test("of the roll a Reset cleared counts as the Participant's next roll", () => {
    const rolledAgain = reroll(reset(failed, "Actor.ingrid"), "Actor.ingrid", "msgIngrid", "msgIngridFirst");
    expect(view(rolledAgain, gm, rolls).rows[0]).toMatchObject({
      status: "done",
      rolls: [{ outcome: { succeeded: true, label: "Success, +2 SL" } }],
    });
  });

  test("shows as rerolled only to viewers who may see the Outcome", () => {
    const hidden = reroll(
      respond({ ...request, visibility: "private" }, "Actor.ingrid", "msgIngridFirst"),
      "Actor.ingrid",
      "msgIngrid",
      "msgIngridFirst",
    );
    const brunosPlayer: Viewer = { isGM: false, owned: ["Actor.bruno"] };
    expect(view(hidden, ingridsPlayer, rolls).rows[0]?.rolls[0]?.rerolled).toBe(true);
    expect(view(hidden, brunosPlayer, rolls).rows[0]?.rolls[0]?.rerolled).toBeUndefined();
  });
});

describe("resetting a Response", () => {
  const ingridDone = respond(request, "Actor.ingrid", "msgIngrid");

  test("makes its Participant Pending again, with its Prompt enabled", () => {
    const row = view(reset(ingridDone, "Actor.ingrid"), ingridsPlayer, outcomes).rows[0];
    expect(row).toMatchObject({ status: "pending", rolls: [{ prompt: { enabled: true } }] });
    expect(row?.rolls[0]?.outcome).toBeUndefined();
  });

  test("records the Participant's next roll", () => {
    const rolledAgain = respond(reset(ingridDone, "Actor.ingrid"), "Actor.ingrid", "msgIngridAgain");
    const again = { msgIngridAgain: { succeeded: false, label: "Failure, -2 SL" } };
    expect(view(rolledAgain, gm, again).rows[0]).toMatchObject({
      status: "done",
      rolls: [{ outcome: { succeeded: false, label: "Failure, -2 SL" } }],
    });
  });

  test("under all, clears only that Requested Roll", () => {
    const madeBoth = respond(
      respond(twoRolls("all"), "Actor.ingrid", "msgIngrid", "climb"),
      "Actor.ingrid",
      "msgIngridDodge",
      "dodge",
    );
    const row = view(reset(madeBoth, "Actor.ingrid", "dodge"), ingridsPlayer, outcomes).rows[0];
    expect(row).toMatchObject({
      status: "pending",
      progress: { answered: 1, total: 2 },
      rolls: [
        { outcome: { succeeded: true, label: "Success, +2 SL" }, prompt: { enabled: false } },
        { prompt: { enabled: true } },
      ],
    });
    expect(row?.rolls[1]?.outcome).toBeUndefined();
  });

  test("makes a Complete Roll Request Open again", () => {
    const answered = respond(ingridDone, "Actor.bruno", "msgBruno");
    expect(view(reset(answered, "Actor.bruno"), gm, outcomes).status).toBe("open");
  });

  test("of an Excused Participant changes nothing, since it is no longer awaited", () => {
    const climbed = respond(twoRolls("all"), "Actor.ingrid", "msgIngrid", "climb");
    const excused = excuse(climbed, "Actor.ingrid");
    expect(reset(excused, "Actor.ingrid", "climb")).toEqual(excused);
  });

  // The recorder writes the card only when `apply` returns a new state, so a second click on Reset writes nothing.
  test("of a Requested Roll not made leaves the state as it was", () => {
    const once = reset(ingridDone, "Actor.ingrid");
    expect(reset(once, "Actor.ingrid")).toBe(once);
  });

  test("announces the Prompt again to the player who owns the Participant", () => {
    expect(notices(reset(ingridDone, "Actor.ingrid"), ingridsPlayer, ingridDone).prompts).toEqual(["Ingrid"]);
  });
});

describe("the Reset control", () => {
  const climbed = respond(twoRolls("all"), "Actor.ingrid", "msgIngrid", "climb");

  function resets(state: RollRequest, viewer: Viewer) {
    return view(state, viewer, outcomes).rows.map((row) => row.rolls.map((entry) => entry.canReset ?? false));
  }

  test("is offered to a GM for each Requested Roll a Participant has made", () => {
    expect(resets(climbed, gm)).toEqual([
      [true, false],
      [false, false],
    ]);
  });

  test("stays once the Roll Request is Complete", () => {
    const answered = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(resets(answered, gm)).toEqual([[true], [true]]);
  });

  test("is never offered to a player", () => {
    expect(resets(climbed, ingridsPlayer)).toEqual([
      [false, false],
      [false, false],
    ]);
  });

  test("is gone once its Participant is Excused", () => {
    expect(resets(excuse(climbed, "Actor.ingrid"), gm)[0]).toEqual([false, false]);
  });

  test("is gone once the Roll Request is Cancelled", () => {
    expect(resets(cancel(climbed), gm)[0]).toEqual([false, false]);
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

describe("a new Prompt", () => {
  test("is announced to the player who owns its Participant", () => {
    expect(notices(request, ingridsPlayer).prompts).toEqual(["Ingrid"]);
  });

  test("is not announced to a player who owns none of its Participants", () => {
    expect(notices(request, { isGM: false, owned: [] }).prompts).toEqual([]);
  });

  test("is not announced to a GM", () => {
    expect(notices(request, gm).prompts).toEqual([]);
  });

  test("is not announced again when the card changes", () => {
    const brunoDone = respond(request, "Actor.bruno", "msgBruno");
    expect(notices(brunoDone, ingridsPlayer, request).prompts).toEqual([]);
  });
});

describe("a player connecting", () => {
  test("is told about the Prompts still waiting on their roll", () => {
    const brunoDone = respond(request, "Actor.bruno", "msgBruno");
    expect(notices(brunoDone, ingridsPlayer).prompts).toEqual(["Ingrid"]);
  });

  test("is told nothing once their Participants are Done", () => {
    const ingridDone = respond(request, "Actor.ingrid", "msgIngrid");
    expect(notices(ingridDone, ingridsPlayer).prompts).toEqual([]);
  });

  test("is told while the last of all the Requested Rolls is still waiting on them", () => {
    const climbed = respond(twoRolls("all"), "Actor.ingrid", "msgIngrid", "climb");
    expect(notices(climbed, ingridsPlayer).prompts).toEqual(["Ingrid"]);
  });

  test("is told nothing about an Excused Participant", () => {
    expect(notices(excuse(request, "Actor.ingrid"), ingridsPlayer).prompts).toEqual([]);
  });

  test("is told nothing about a Cancelled Roll Request", () => {
    expect(notices(cancel(request), ingridsPlayer).prompts).toEqual([]);
  });
});

describe("completion", () => {
  const ingridDone = respond(request, "Actor.ingrid", "msgIngrid");
  const bothDone = respond(ingridDone, "Actor.bruno", "msgBruno");

  test("is announced to a GM when the last Participant is Done", () => {
    expect(notices(bothDone, gm, ingridDone).complete).toBe(true);
  });

  test("is not announced while a Participant is Pending", () => {
    expect(notices(ingridDone, gm, request).complete).toBe(false);
  });

  test("is not announced again when a Complete card changes", () => {
    expect(notices({ ...bothDone, note: "Edited" }, gm, bothDone).complete).toBe(false);
  });

  test("is not announced to players", () => {
    expect(notices(bothDone, ingridsPlayer, ingridDone).complete).toBe(false);
  });

  test("is announced to a GM when the last Pending Participant is Excused", () => {
    expect(notices(excuse(ingridDone, "Actor.bruno"), gm, ingridDone).complete).toBe(true);
  });

  test("is not announced when the Roll Request is Cancelled", () => {
    expect(notices(cancel(ingridDone), gm, ingridDone).complete).toBe(false);
  });
});
