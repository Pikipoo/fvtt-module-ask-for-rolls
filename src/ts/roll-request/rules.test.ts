import { describe, expect, test } from "vitest";
import {
  apply,
  cardKind,
  cardWhisper,
  checkRolls,
  dialogFields,
  editable,
  holdsWeapon,
  hudTokens,
  itemChoices,
  itemNoun,
  lockedFields,
  lostReason,
  messageMode,
  narration,
  notices,
  refusal,
  revealedMessages,
  rollMode,
  rollVisibility,
  roleplayView,
  rollsForNpcs,
  skillList,
  unarmed,
  underRules,
  view,
  withDraft,
  withoutDraft,
  type ActorSnapshot,
  type CompletionRule,
  type Draft,
  type ItemKind,
  type ItemTest,
  type Outcomes,
  type RequestedRoll,
  type RequestedTest,
  type RollRequest,
  type RollRequestEdit,
  type SkillLookup,
  type SkillTest,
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

const gm: Viewer = { isGM: true };
/** A GM, for whom the Participants named have no player owner connected. */
const gmWith = (offline: string[]): Viewer => ({ isGM: true, offline });
const ingridsPlayer: Viewer = { isGM: false, user: "player1", owned: ["Actor.ingrid"] };
const brunosPlayer: Viewer = { isGM: false, user: "player2", owned: ["Actor.bruno"] };

/** Who rolls for a Participant unless a test says otherwise: its player, or else a GM. */
function responderFor(participant: string): string {
  return { "Actor.ingrid": "player1", "Actor.bruno": "player2" }[participant] ?? "gm1";
}

const outcomes: Outcomes = {
  msgIngrid: { succeeded: true, label: "Success, +2 SL" },
  msgBruno: { succeeded: false, label: "Failure, -1 SL" },
  msgIngridDodge: { succeeded: false, label: "Failure, -3 SL" },
};

function respond(
  state: RollRequest,
  participant: string,
  message: string,
  roll = "roll1",
  responder = responderFor(participant),
): RollRequest {
  return apply(state, {
    type: "responseRecorded",
    response: { participant, roll, message, responder },
  });
}

/** What the Responder of a roll is told when it is not recorded. */
function why(state: RollRequest | undefined, participant: string, message: string, roll = "roll1") {
  return refusal(state, {
    type: "responseRecorded",
    response: { participant, roll, message, responder: responderFor(participant) },
  });
}

function excuse(state: RollRequest, participant: string): RollRequest {
  return apply(state, { type: "participantExcused", participant });
}

function cancel(state: RollRequest): RollRequest {
  return apply(state, { type: "rollRequestCancelled" });
}

/** A GM's "Reveal now". */
function reveal(state: RollRequest): RollRequest {
  return apply(state, { type: "rollRequestRevealed" });
}

/** A system reroll (Fortune, Dark Deal or a GM's) of the roll message `previous`. */
function reroll(
  state: RollRequest,
  participant: string,
  message: string,
  previous: string,
  responder = responderFor(participant),
): RollRequest {
  return apply(state, {
    type: "responseRerolled",
    response: { participant, roll: "roll1", message, responder },
    previous,
  });
}

function reset(state: RollRequest, participant: string, roll = "roll1"): RollRequest {
  return apply(state, { type: "responseReset", participant, roll });
}

/** A GM reminding one Participant's owners, at the given time. */
function remind(state: RollRequest, participant: string, at = 1): RollRequest {
  return apply(state, { type: "participantReminded", participant, at });
}

/** A GM's edit that changes only what `changes` names. */
function edit(state: RollRequest, changes: Partial<RollRequestEdit>): RollRequest {
  const { note, visibility, rolls, completion } = state;
  return apply(state, {
    type: "rollRequestEdited",
    edit: { added: [], removed: [], checks: {}, note, visibility, rolls, completion, ...changes },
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

  test("for someone not on the card records nothing", () => {
    expect(respond(request, "Actor.stranger", "msgStranger").responses).toEqual([]);
  });

  test("for a Requested Roll not on the card records nothing", () => {
    const answered = apply(request, {
      type: "responseRecorded",
      response: { participant: "Actor.ingrid", roll: "elsewhere", message: "msgIngrid", responder: "player1" },
    });
    expect(answered.responses).toEqual([]);
  });
});

describe("the first Response", () => {
  test("wins when two owners roll the same Requested Roll for a Participant", () => {
    const first = respond(request, "Actor.ingrid", "msgIngrid");
    const shown = view(respond(first, "Actor.ingrid", "msgIngridDodge"), gm, outcomes);
    expect(shown.rows[0]?.rolls).toMatchObject([{ outcome: { succeeded: true, label: "Success, +2 SL" } }]);
    expect(shown.tally).toEqual({ succeeded: 1, responded: 1 });
  });

  test("under any, wins over a roll of another Requested Roll", () => {
    const climbed = respond(twoRolls("any"), "Actor.ingrid", "msgIngrid", "climb");
    const shown = view(respond(climbed, "Actor.ingrid", "msgIngridDodge", "dodge"), gm, outcomes);
    expect(shown.rows[0]?.rolls.map((entry) => entry.outcome?.label)).toEqual(["Success, +2 SL", undefined]);
    expect(shown.tally).toEqual({ succeeded: 1, responded: 1 });
  });
});

describe("the Responder of a roll that is not recorded", () => {
  test("is told that another roll answered first", () => {
    expect(why(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.ingrid", "msgIngridDodge")).toBe("answered");
  });

  test("is told that another roll answered first, under any, when its Participant made another Requested Roll", () => {
    const climbed = respond(twoRolls("any"), "Actor.ingrid", "msgIngrid", "climb");
    expect(why(climbed, "Actor.ingrid", "msgIngridDodge", "dodge")).toBe("answered");
  });

  const withGoblin: RollRequest = { ...request, participants: [...request.participants, goblin] };
  test.each([
    ["the Roll Request is Cancelled", cancel(request), "Actor.ingrid"],
    ["its Participant is Excused", excuse(request, "Actor.ingrid"), "Actor.ingrid"],
    ["its Participant is removed", edit(withGoblin, { removed: ["Actor.goblin"] }), "Actor.goblin"],
  ])("is told that the Roll Request no longer waits for it once %s", (_, state, participant) => {
    expect(why(state, participant, "msgLate")).toBe("closed");
  });

  test("is told that the Roll Request no longer waits for it once an edit took its Requested Roll away", () => {
    expect(why(edit(request, { rolls: twoRolls("any").rolls }), "Actor.ingrid", "msgLate")).toBe("closed");
  });

  test("is told that the Roll Request no longer waits for it once a GM deleted its card", () => {
    expect(why(undefined, "Actor.ingrid", "msgLate")).toBe("closed");
  });

  test("is told nothing when the roll is recorded", () => {
    expect(why(request, "Actor.ingrid", "msgIngrid")).toBeUndefined();
  });

  test("is told nothing when a system reroll replaces its Response", () => {
    const answered = respond(request, "Actor.ingrid", "msgIngridFirst");
    const event = {
      type: "responseRerolled",
      response: { participant: "Actor.ingrid", roll: "roll1", message: "msgIngrid", responder: "player1" },
      previous: "msgIngridFirst",
    } as const;
    expect(refusal(answered, event)).toBeUndefined();
  });
});

// On connecting, the active GM brings every marked roll message again, to record the rolls made while no GM was.
describe("catching up", () => {
  const answered = respond(request, "Actor.ingrid", "msgIngrid");

  test("changes nothing for a roll already recorded", () => {
    expect(respond(answered, "Actor.ingrid", "msgIngrid")).toBe(answered);
  });

  test("tells nothing about a roll already recorded", () => {
    expect(why(answered, "Actor.ingrid", "msgIngrid")).toBeUndefined();
  });

  test("does not record again a roll a Reset cleared", () => {
    const cleared = reset(answered, "Actor.ingrid");
    expect(view(respond(cleared, "Actor.ingrid", "msgIngrid"), gm, outcomes).rows[0]?.status).toBe("pending");
  });

  test("does not record a roll refused before, once a Reset lets its Participant roll again", () => {
    const cleared = reset(respond(answered, "Actor.ingrid", "msgIngridDodge"), "Actor.ingrid");
    expect(view(respond(cleared, "Actor.ingrid", "msgIngridDodge"), gm, outcomes).rows[0]?.status).toBe("pending");
  });

  test("does not record the roll a reroll replaced, once a Reset lets its Participant roll again", () => {
    const first = respond(request, "Actor.ingrid", "msgIngridFirst");
    const cleared = reset(reroll(first, "Actor.ingrid", "msgIngrid", "msgIngridFirst"), "Actor.ingrid");
    expect(view(respond(cleared, "Actor.ingrid", "msgIngridFirst"), gm, outcomes).rows[0]?.status).toBe("pending");
  });

  test("tells the Responder of a refused roll only once", () => {
    const refused = respond(answered, "Actor.ingrid", "msgIngridDodge");
    expect(why(refused, "Actor.ingrid", "msgIngridDodge")).toBeUndefined();
  });

  test("tells the Responder of a roll on a Cancelled card only once", () => {
    const late = respond(cancel(request), "Actor.ingrid", "msgLate");
    expect(why(late, "Actor.ingrid", "msgLate")).toBeUndefined();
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
    expect(respond(excused, "Actor.ingrid", "msgIngrid").responses).toEqual([]);
  });
});

describe("a Participant whose actor is deleted, or whose last owner is gone", () => {
  test.each(["actorDeleted", "ownerLost"] as const)("is Excused, with the reason %s shown to every viewer", (lost) => {
    const lostIngrid = apply(request, { type: "participantExcused", participant: "Actor.ingrid", lost });
    for (const viewer of [gm, ingridsPlayer]) {
      expect(view(lostIngrid, viewer, {}).rows[0]).toMatchObject({ status: "excused", lost });
    }
  });

  test("stays Done when it had answered", () => {
    const answered = respond(request, "Actor.ingrid", "msgIngrid");
    const deleted = apply(answered, { type: "participantExcused", participant: "Actor.ingrid", lost: "actorDeleted" });
    const row = view(deleted, gm, outcomes).rows[0];
    expect(row?.status).toBe("done");
    expect(row?.lost).toBeUndefined();
  });

  test("is not given a reason when a GM excuses it", () => {
    expect(view(excuse(request, "Actor.ingrid"), gm, {}).rows[0]?.lost).toBeUndefined();
  });
});

describe("a lost Participant", () => {
  const ingrid = { uuid: "Actor.ingrid", name: "Ingrid", npc: false };

  test("is one whose actor is deleted", () => {
    expect(lostReason(ingrid, null)).toBe("actorDeleted");
  });

  test("is one that no player owns any more", () => {
    expect(lostReason(ingrid, { playerOwned: false })).toBe("ownerLost");
  });

  test("is not one that a player still owns", () => {
    expect(lostReason(ingrid, { playerOwned: true })).toBeUndefined();
  });

  test("is not an NPC, which no player owned when the GM asked it", () => {
    expect(lostReason(goblin, { playerOwned: false })).toBeUndefined();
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

  test("shows the Participants it still waited for as cancelled, not Pending, so the record stays honest", () => {
    const shown = view(cancel(respond(request, "Actor.ingrid", "msgIngrid")), ingridsPlayer, outcomes);
    expect(shown.rows.map((row) => row.status)).toEqual(["done", "cancelled"]);
  });

  test("shows a Participant that made some of the Requested Rolls under all as cancelled, with its Outcomes", () => {
    const climbed = cancel(respond(twoRolls("all"), "Actor.ingrid", "msgIngrid", "climb"));
    const row = view(climbed, gm, outcomes).rows[0];
    expect(row).toMatchObject({ status: "cancelled", rolls: [{ outcome: { label: "Success, +2 SL" } }, {}] });
    expect(row?.progress).toBeUndefined();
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
    expect(respond(cancelled, "Actor.ingrid", "msgIngrid").responses).toEqual([]);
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

  // The system rerolls in the first roll's mode, so the new roll message is as hidden as the one it replaces.
  test("keeps the Outcome Visibility the replaced Response was made under", () => {
    const madePrivate = respond({ ...request, visibility: "private" }, "Actor.bruno", "msgBrunoFirst");
    const madePublic = edit(madePrivate, { visibility: "public" });
    const shown = view(reroll(madePublic, "Actor.bruno", "msgBruno", "msgBrunoFirst"), ingridsPlayer, outcomes);
    expect(shown.rows[1]?.rolls[0]?.outcome).toBeUndefined();
  });

  test("of a reroll replaces it in turn", () => {
    const again = reroll(rerolled, "Actor.ingrid", "msgIngridDodge", "msgIngrid");
    expect(view(again, gm, rolls).rows[0]?.rolls).toMatchObject([
      { outcome: { succeeded: false, label: "Failure, -3 SL" }, rerolled: true },
    ]);
  });

  // After a reload, the replaced roll card offers Fortune again, and its reroll names the replaced message.
  test("of the roll message it replaced is not recorded, since the first Response wins", () => {
    const again = view(reroll(rerolled, "Actor.ingrid", "msgIngridDodge", "msgIngridFirst"), gm, rolls);
    expect(again.rows[0]?.rolls).toMatchObject([{ outcome: { label: "Success, +2 SL" }, rerolled: true }]);
    expect(again.tally).toEqual({ succeeded: 1, responded: 1 });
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
    expect(view(hidden, ingridsPlayer, rolls).rows[0]?.rolls[0]?.rerolled).toBe(true);
    expect(view(hidden, brunosPlayer, rolls).rows[0]?.rolls[0]?.rerolled).toBeUndefined();
  });

  // The system rerolls in the Test's roll mode, so a GM's reroll of a Private roll is whispered to the GMs alone.
  test("by a GM makes the GM its Responder: the owner sees a Private Outcome as rolled, as in chat", () => {
    const privately = respond({ ...request, visibility: "private" }, "Actor.ingrid", "msgIngridFirst");
    const byGM = reroll(privately, "Actor.ingrid", "msgIngrid", "msgIngridFirst", "gm1");
    const entry = view(byGM, ingridsPlayer, rolls).rows[0]?.rolls[0];
    expect([entry?.rolled, entry?.outcome]).toEqual([true, undefined]);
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

  test("changes the Requested Rolls, the Completion Rule and the options until the first Response", () => {
    const { rolls } = twoRolls("all");
    const edited = edit(request, {
      rolls,
      completion: "all",
      playersMayChange: true,
      skipDialog: true,
      allowUntrained: true,
    });
    const row = view(edited, gm, {}).rows[0];
    expect(row?.rolls.map((entry) => entry.roll)).toEqual(rolls);
    expect(row?.progress).toEqual({ answered: 0, total: 2 });
    expect(edited).toMatchObject({ playersMayChange: true, skipDialog: true, allowUntrained: true });
  });

  test("keeps the Requested Rolls, the Completion Rule and the options once a Response exists, and applies the rest", () => {
    const answered = respond(request, "Actor.ingrid", "msgIngrid");
    const edited = edit(answered, {
      rolls: twoRolls("all").rolls,
      completion: "all",
      skipDialog: true,
      note: "Again.",
      added: [goblin],
    });
    expect(edited).toMatchObject({ rolls: request.rolls, completion: "any", note: "Again." });
    expect(edited.skipDialog).toBeUndefined();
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
    expect(respond(removed, "Actor.goblin", "msgGoblin").responses).toEqual([]);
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

describe("the Reveal now control", () => {
  const sealed: RollRequest = { ...request, visibility: "sealed" };
  const ingridDone = respond(sealed, "Actor.ingrid", "msgIngrid");

  test("is offered to a GM once a Sealed Outcome is in, while the Roll Request is Open", () => {
    expect(view(ingridDone, gm, outcomes).canReveal).toBe(true);
  });

  test("is not offered before there is an Outcome to reveal", () => {
    expect(view(sealed, gm, {}).canReveal).toBe(false);
  });

  test("is never offered to a player", () => {
    expect(view(ingridDone, ingridsPlayer, outcomes).canReveal).toBe(false);
  });

  test("is gone once the Outcomes are revealed", () => {
    expect(view(reveal(ingridDone), gm, outcomes).canReveal).toBe(false);
  });

  test("is gone once the Roll Request is Cancelled", () => {
    expect(view(cancel(ingridDone), gm, outcomes).canReveal).toBe(false);
  });

  test("is not offered when no Outcome is Sealed", () => {
    expect(view(respond(request, "Actor.ingrid", "msgIngrid"), gm, outcomes).canReveal).toBe(false);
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

describe("a Dice Roll", () => {
  const initiative: RequestedRoll = { id: "initiative", kind: "dice", formula: "1d10", label: "Initiative" };
  const climb: RequestedRoll = { id: "climb", characteristic: "s", difficulty: "challenging" };
  const initiativeOnly: RollRequest = { ...request, rolls: [initiative] };
  const rolled: Outcomes = {
    ...outcomes,
    msgIngridInitiative: { total: 4, label: "4" },
    msgBrunoInitiative: { total: 9, label: "9" },
  };

  /** Initiative beside a Strength Test, under the given Completion Rule. */
  function withClimb(completion: CompletionRule): RollRequest {
    return { ...request, rolls: [climb, initiative], completion };
  }

  test("counts in the tally neither as a success nor as a failure", () => {
    const climbed = respond(withClimb("all"), "Actor.ingrid", "msgIngrid", "climb");
    const answered = respond(climbed, "Actor.ingrid", "msgIngridInitiative", "initiative");
    expect(view(answered, gm, rolled).tally).toEqual({ succeeded: 1, responded: 1 });
  });

  test("lists its totals in the Summary, highest first", () => {
    const ingridRolled = respond(initiativeOnly, "Actor.ingrid", "msgIngridInitiative", "initiative");
    const answered = respond(ingridRolled, "Actor.bruno", "msgBrunoInitiative", "initiative");
    expect(view(answered, gm, rolled).totals).toEqual([
      { roll: initiative, outcomes: [rolled.msgBrunoInitiative, rolled.msgIngridInitiative] },
    ]);
  });

  test("lists no totals until it is rolled, nor for a Test", () => {
    const climbed = respond(withClimb("all"), "Actor.ingrid", "msgIngrid", "climb");
    expect(view(climbed, gm, rolled).totals).toEqual([]);
  });

  test("lists only the totals a player may see", () => {
    const privately: RollRequest = { ...initiativeOnly, visibility: "private" };
    const ingridRolled = respond(privately, "Actor.ingrid", "msgIngridInitiative", "initiative");
    const answered = respond(ingridRolled, "Actor.bruno", "msgBrunoInitiative", "initiative");
    expect(view(answered, ingridsPlayer, rolled).totals).toEqual([
      { roll: initiative, outcomes: [rolled.msgIngridInitiative] },
    ]);
  });

  test("shows its total as the Outcome on its Participant's row", () => {
    const answered = respond(withClimb("any"), "Actor.ingrid", "msgIngridInitiative", "initiative");
    expect(view(answered, ingridsPlayer, rolled).rows[0]?.rolls.map((entry) => entry.outcome)).toEqual([
      undefined,
      { total: 4, label: "4" },
    ]);
  });

  test.each(["climb", "initiative"])("beside a Test under any, makes a Participant Done once it rolls %s", (roll) => {
    const answered = respond(withClimb("any"), "Actor.ingrid", "msgFirst", roll);
    expect(view(answered, gm, rolled).rows.map((row) => row.status)).toEqual(["done", "pending"]);
  });

  test.each([
    ["climb", "initiative"],
    ["initiative", "climb"],
  ])("beside a Test under all, makes a Participant Done only after both, %s then %s", (first, second) => {
    const once = respond(withClimb("all"), "Actor.ingrid", "msgFirst", first);
    expect(view(once, gm, rolled).rows[0]).toMatchObject({ status: "pending", progress: { answered: 1, total: 2 } });
    const answered = respond(once, "Actor.ingrid", "msgSecond", second);
    expect(view(answered, gm, rolled).rows[0]?.status).toBe("done");
  });
});

describe("the progress", () => {
  test("counts the Participants Done out of all of them", () => {
    const answered = respond(request, "Actor.ingrid", "msgIngrid");
    expect(view(answered, gm, outcomes).progress).toEqual({ done: 1, total: 2 });
  });

  test("does not count an Excused Participant as Done", () => {
    expect(view(excuse(request, "Actor.bruno"), gm, {}).progress).toEqual({ done: 0, total: 2 });
  });

  test("leaves out the NPCs a player does not see", () => {
    const withNpc = edit(request, { added: [goblin] });
    expect(view(withNpc, ingridsPlayer, {}).progress).toEqual({ done: 0, total: 2 });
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

describe("the GM's settings", () => {
  const agility: RequestedRoll = {
    id: "roll1",
    characteristic: "ag",
    difficulty: "hard",
    modifier: 20,
    slBonus: 1,
    successBonus: 2,
  };

  test("fill the dialog's difficulty, modifier, SL bonus and success bonus under 4e", () => {
    expect(dialogFields(agility, "4e")).toEqual({ difficulty: "hard", modifier: 20, slBonus: 1, successBonus: 2 });
  });

  test("fill the dialog's difficulty, SL, advantage and disadvantage under 5e", () => {
    const dodge: RequestedRoll = {
      id: "roll1",
      characteristic: "ag",
      difficulty: "easy",
      SL: 1,
      advantage: 2,
      disadvantage: 1,
    };
    expect(dialogFields(dodge, "5e")).toEqual({ difficulty: "easy", SL: 1, advantage: 2, disadvantage: 1 });
  });

  test("count a setting the GM left out as 0", () => {
    const plain: RequestedRoll = { id: "roll1", characteristic: "ag", difficulty: "average" };
    expect(dialogFields(plain, "5e")).toEqual({ difficulty: "average", SL: 0, advantage: 0, disadvantage: 0 });
  });

  // A card or a Draft set under 4e and rolled after the world switched to 5e.
  test("set under 4e turn into SL under 5e, a modifier at ±10 per SL and an SL bonus as it is, as the 5e dialog does", () => {
    expect(dialogFields(agility, "5e")).toEqual({ difficulty: "hard", SL: 3, advantage: 0, disadvantage: 0 });
  });

  test("round a modifier toward 0 as they turn into SL, as the 5e dialog does", () => {
    const roll = (modifier: number): RequestedTest => ({ id: "roll1", characteristic: "ag", difficulty: "hard", modifier });
    expect([-15, -5, 5, 19].map((modifier) => dialogFields(roll(modifier), "5e").SL)).toEqual([-1, 0, 0, 1]);
  });

  test("set under 4e add to the SL the GM set under 5e", () => {
    expect(dialogFields({ ...agility, SL: 1 }, "5e")).toMatchObject({ SL: 4 });
  });
});

describe("a Requested Roll opened in the composer", () => {
  test("keeps only the settings of the world's Test Rules, a 4e modifier and SL bonus turned into 5e SL", () => {
    const set: RequestedRoll = { id: "roll1", characteristic: "ag", difficulty: "hard", modifier: 20, slBonus: 1, successBonus: 2 };
    expect(underRules(set, "5e")).toEqual({
      id: "roll1",
      characteristic: "ag",
      difficulty: "hard",
      SL: 3,
      advantage: 0,
      disadvantage: 0,
    });
  });

  test("leaves a 5e SL out under 4e, which has no field for it", () => {
    const set: RequestedRoll = { id: "roll1", characteristic: "ag", difficulty: "hard", SL: 2, advantage: 1 };
    expect(underRules(set, "4e")).toEqual({
      id: "roll1",
      characteristic: "ag",
      difficulty: "hard",
      modifier: 0,
      slBonus: 0,
      successBonus: 0,
    });
  });

  test("keeps a Dice Roll as it is", () => {
    const initiative: RequestedRoll = { id: "roll1", kind: "dice", formula: "1d10" };
    expect(underRules(initiative, "5e")).toEqual(initiative);
  });
});

describe("the dialog lock", () => {
  test("holds the characteristic, the difficulty, the GM's settings and the roll mode under 4e", () => {
    expect(lockedFields(request, "4e")).toEqual([
      "characteristic",
      "difficulty",
      "modifier",
      "slBonus",
      "successBonus",
      "rollMode",
    ]);
  });

  test("holds the characteristic, the difficulty, the GM's settings and the roll mode under 5e", () => {
    expect(lockedFields(request, "5e")).toEqual([
      "characteristic",
      "difficulty",
      "SL",
      "advantage",
      "disadvantage",
      "rollMode",
    ]);
  });

  test("holds the difficulty and the roll mode when players may change settings, so the Test and its Outcome Visibility still hold", () => {
    const unlocked = { ...request, playersMayChange: true };
    expect(lockedFields(unlocked, "4e")).toEqual(["difficulty", "rollMode"]);
    expect(lockedFields(unlocked, "5e")).toEqual(["difficulty", "rollMode"]);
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

  test("another owner of the Participant, who did not roll, sees the Response as rolled, without its Outcome", () => {
    const coOwner: Viewer = { isGM: false, user: "player3", owned: ["Actor.ingrid"] };
    const shown = view(answered, coOwner, outcomes);
    expect(shown.rows[0]?.rolls[0]).toEqual({ roll: request.rolls[0], rolled: true, prompt: { enabled: false } });
    expect(shown.tally).toEqual({ succeeded: 0, responded: 0 });
  });

  test("the owner of a Participant that a GM rolled for sees the Response as rolled, without its Outcome", () => {
    const byGM = respond({ ...request, visibility: "private" }, "Actor.ingrid", "msgIngrid", "roll1", "gm1");
    const entry = view(byGM, ingridsPlayer, outcomes).rows[0]?.rolls[0];
    expect([entry?.rolled, entry?.outcome]).toEqual([true, undefined]);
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

describe("under Sealed Outcome Visibility, until the Reveal", () => {
  // Ingrid has rolled; Bruno has not, so the Roll Request is still Open.
  const ingridDone = respond({ ...request, visibility: "sealed" }, "Actor.ingrid", "msgIngrid");

  test("the Responder sees its own Outcome, so that it can still decide to spend Fortune", () => {
    expect(view(ingridDone, ingridsPlayer, outcomes).rows[0]?.rolls[0]?.outcome).toEqual({
      succeeded: true,
      label: "Success, +2 SL",
    });
  });

  test("another player sees the Response as rolled, without its Outcome", () => {
    const entry = view(ingridDone, brunosPlayer, outcomes).rows[0]?.rolls[0];
    expect(entry).toMatchObject({ rolled: true });
    expect(entry?.outcome).toBeUndefined();
  });

  test("another player's tally counts no Outcome it can't see", () => {
    expect(view(ingridDone, brunosPlayer, outcomes).tally).toEqual({ succeeded: 0, responded: 0 });
  });

  test("the owner of a Participant that a GM rolled for sees the Response as rolled, without its Outcome", () => {
    const byGM = respond({ ...request, visibility: "sealed" }, "Actor.ingrid", "msgIngrid", "roll1", "gm1");
    const entry = view(byGM, ingridsPlayer, outcomes).rows[0]?.rolls[0];
    expect([entry?.rolled, entry?.outcome]).toEqual([true, undefined]);
  });

  test("the owner of a Participant that a GM rolled for sees its Outcome after the Reveal", () => {
    const byGM = respond({ ...request, visibility: "sealed" }, "Actor.ingrid", "msgIngrid", "roll1", "gm1");
    expect(view(reveal(byGM), ingridsPlayer, outcomes).rows[0]?.rolls[0]?.outcome?.label).toBe("Success, +2 SL");
  });
});

describe("the Reveal of a Sealed Roll Request", () => {
  const sealed: RollRequest = { ...request, visibility: "sealed" };
  const ingridDone = respond(sealed, "Actor.ingrid", "msgIngrid");

  function outcomesSeenBy(state: RollRequest, viewer: Viewer) {
    return view(state, viewer, outcomes).rows.map((row) => row.rolls[0]?.outcome?.label);
  }

  test("happens once the last Participant is Done: every player sees every Outcome", () => {
    const bothDone = respond(ingridDone, "Actor.bruno", "msgBruno");
    expect(outcomesSeenBy(bothDone, brunosPlayer)).toEqual(["Success, +2 SL", "Failure, -1 SL"]);
  });

  test("happens once the last Pending Participant is Excused", () => {
    expect(outcomesSeenBy(excuse(ingridDone, "Actor.bruno"), brunosPlayer)).toEqual(["Success, +2 SL", undefined]);
  });

  test("happens early when a GM presses Reveal now, while the Roll Request is Open", () => {
    const revealed = reveal(ingridDone);
    expect(view(revealed, gm, outcomes).status).toBe("open");
    expect(outcomesSeenBy(revealed, brunosPlayer)).toEqual(["Success, +2 SL", undefined]);
  });

  test("shows everyone the Outcomes of the Responses made after it", () => {
    const hilde = { uuid: "Actor.hilde", name: "Hilde", npc: false };
    const withHilde: RollRequest = { ...sealed, participants: [...sealed.participants, hilde] };
    const brunoAfter = respond(reveal(respond(withHilde, "Actor.ingrid", "msgIngrid")), "Actor.bruno", "msgBruno");
    expect(view(brunoAfter, gm, outcomes).status).toBe("open");
    expect(outcomesSeenBy(brunoAfter, ingridsPlayer)).toEqual(["Success, +2 SL", "Failure, -1 SL", undefined]);
  });

  test("makes the rolls still to come in the public roll mode, where they were made in the private one", () => {
    expect(rollMode(rollVisibility(ingridDone, "Actor.bruno"))).toBe("gmroll");
    expect(rollMode(rollVisibility(reveal(ingridDone), "Actor.bruno"))).toBe("publicroll");
  });

  // The system rerolls in the roll mode of the roll it replaces.
  test("waits for a reroll made before it: the new Outcome stays sealed", () => {
    const rerolled = reroll(ingridDone, "Actor.ingrid", "msgIngridDodge", "msgIngrid");
    expect(view(rerolled, brunosPlayer, outcomes).rows[0]?.rolls[0]).toEqual({ roll: request.rolls[0], rolled: true });
  });

  test("lasts through a GM's edit of the Roll Request", () => {
    const edited = edit(reveal(ingridDone), { note: "The bridge creaks." });
    expect(outcomesSeenBy(edited, brunosPlayer)).toEqual(["Success, +2 SL", undefined]);
  });

  test("lasts when a Reset reopens the Roll Request: the roll made again is public", () => {
    const reopened = reset(respond(ingridDone, "Actor.bruno", "msgBruno"), "Actor.bruno");
    const again = { msgBrunoAgain: { succeeded: true, label: "Success, +1 SL" } };
    const shown = view(respond(reopened, "Actor.bruno", "msgBrunoAgain"), ingridsPlayer, again);
    expect(rollVisibility(reopened, "Actor.bruno")).toBe("public");
    expect(shown.rows[1]?.rolls[0]?.outcome?.label).toBe("Success, +1 SL");
  });

  test("does not happen to a Cancelled Roll Request, whose Outcomes stay sealed", () => {
    const cancelled = cancel(ingridDone);
    expect(reveal(cancelled)).toEqual(cancelled);
    expect(outcomesSeenBy(cancelled, brunosPlayer)).toEqual([undefined, undefined]);
  });

  test("has no roll message to make public before it happens", () => {
    expect(revealedMessages(ingridDone)).toEqual([]);
  });

  // A dialog opened before the Reveal still rolls in the private roll mode.
  test("makes public the roll message of a Response recorded after it", () => {
    expect(revealedMessages(respond(reveal(ingridDone), "Actor.bruno", "msgBruno"))).toEqual(["msgIngrid", "msgBruno"]);
  });

  describe("of a Roll Request made Sealed after a Private Response", () => {
    const brunoPrivately = respond({ ...request, visibility: "private" }, "Actor.bruno", "msgBruno");
    const bothDone = respond(edit(brunoPrivately, { visibility: "sealed" }), "Actor.ingrid", "msgIngrid");

    test("leaves the Private Outcome hidden from other players", () => {
      expect(outcomesSeenBy(bothDone, ingridsPlayer)).toEqual(["Success, +2 SL", undefined]);
    });

    test("makes public in chat only the Sealed Responses' roll messages", () => {
      expect(revealedMessages(bothDone)).toEqual(["msgIngrid"]);
    });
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

  // Its row is the GMs' alone (story 62), so its roll message is too, whatever the Outcome Visibility. Only GMs roll
  // for it, so a roll whispered to them hides it from the players, as a blind one would.
  test.each(["public", "sealed", "private", "gmOnly"] as const)("rolls whispered to the GMs under %s", (visibility) => {
    const state = { ...withNpc, visibility };
    expect(rollMode(rollVisibility(state, "Actor.goblin"))).toBe("gmroll");
    expect(messageMode(rollVisibility(state, "Actor.goblin"))).toBe("gm");
  });

  test("rolls whispered to the GMs after a Reveal too", () => {
    const revealed = reveal(respond({ ...withNpc, visibility: "sealed" }, "Actor.ingrid", "msgIngrid"));
    expect(rollMode(rollVisibility(revealed, "Actor.goblin"))).toBe("gmroll");
  });

  test("keeps its roll message from the players when a GM reveals a Sealed Roll Request", () => {
    const goblinDone = respond({ ...withNpc, visibility: "sealed" }, "Actor.goblin", "msgGoblin");
    expect(revealedMessages(reveal(respond(goblinDone, "Actor.ingrid", "msgIngrid")))).toEqual(["msgIngrid"]);
  });

  test("gives a GM nothing to reveal while only NPCs have rolled under Sealed", () => {
    const goblinDone = respond({ ...withNpc, visibility: "sealed" }, "Actor.goblin", "msgGoblin");
    expect(view(goblinDone, gm, {}).canReveal).toBe(false);
  });
});

describe("the Outcome Visibility", () => {
  test.each([
    ["public", "publicroll"],
    ["sealed", "gmroll"],
    ["private", "gmroll"],
    ["gmOnly", "blindroll"],
  ] as const)("%s makes the Responses' rolls in the %s mode", (visibility, mode) => {
    expect(rollMode(visibility)).toBe(mode);
  });

  test.each([
    ["public", "public"],
    ["sealed", "gm"],
    ["private", "gm"],
    ["gmOnly", "blind"],
  ] as const)("%s posts a Dice Roll's message in the %s mode", (visibility, mode) => {
    expect(messageMode(visibility)).toBe(mode);
  });

  test.each(["public", "sealed"] as const)("%s whispers the card to no one, so that everyone sees it", (visibility) => {
    expect(cardWhisper(visibility, ["gm"], ["player1"])).toEqual([]);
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
    expect(notices(request, { isGM: false, user: "player3", owned: [] }).prompts).toEqual([]);
  });

  test("is not announced to a GM", () => {
    expect(notices(request, gm).prompts).toEqual([]);
  });

  test("is not announced again when the card changes", () => {
    const brunoDone = respond(request, "Actor.bruno", "msgBruno");
    expect(notices(brunoDone, ingridsPlayer, request).prompts).toEqual([]);
  });

  test("is announced to the player whose Participant an edit adds", () => {
    const hilde = { uuid: "Actor.hilde", name: "Hilde", npc: false };
    const hildesPlayer: Viewer = { isGM: false, user: "player3", owned: ["Actor.hilde"] };
    expect(notices(edit(request, { added: [hilde] }), hildesPlayer, request).prompts).toEqual(["Hilde"]);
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

describe("reminding a Participant", () => {
  test("is announced to the player who owns it", () => {
    expect(notices(remind(request, "Actor.ingrid"), ingridsPlayer, request).reminders).toEqual(["Ingrid"]);
  });

  test("is not announced to the owner of another Participant", () => {
    expect(notices(remind(request, "Actor.ingrid"), brunosPlayer, request).reminders).toEqual([]);
  });

  test("is not announced to a GM", () => {
    expect(notices(remind(request, "Actor.ingrid"), gm, request).reminders).toEqual([]);
  });

  test("is not announced as a new Prompt", () => {
    expect(notices(remind(request, "Actor.ingrid"), ingridsPlayer, request).prompts).toEqual([]);
  });

  test("is not announced to a player who connects later, who hears of the Prompt waiting instead", () => {
    const connecting = notices(remind(request, "Actor.ingrid"), ingridsPlayer);
    expect(connecting).toMatchObject({ prompts: ["Ingrid"], reminders: [] });
  });

  test("is announced again at each reminder", () => {
    const reminded = remind(request, "Actor.ingrid", 1);
    expect(notices(remind(reminded, "Actor.ingrid", 2), ingridsPlayer, reminded).reminders).toEqual(["Ingrid"]);
  });

  test("once Done changes nothing", () => {
    const ingridDone = respond(request, "Actor.ingrid", "msgIngrid");
    expect(remind(ingridDone, "Actor.ingrid")).toBe(ingridDone);
  });

  test("that is an NPC changes nothing, since no player owns it", () => {
    const withGoblin = { ...request, participants: [...request.participants, goblin] };
    expect(remind(withGoblin, "Actor.goblin")).toBe(withGoblin);
  });

  test("of a Cancelled Roll Request changes nothing", () => {
    const cancelled = cancel(request);
    expect(remind(cancelled, "Actor.ingrid")).toBe(cancelled);
  });
});

describe("reminding all Participants", () => {
  const remindAll = (state: RollRequest) => apply(state, { type: "rollRequestReminded", at: 1 });

  test("is announced to the owner of each Pending Participant", () => {
    const reminded = remindAll(request);
    expect(notices(reminded, ingridsPlayer, request).reminders).toEqual(["Ingrid"]);
    expect(notices(reminded, brunosPlayer, request).reminders).toEqual(["Bruno"]);
  });

  test("names every Pending Participant a player owns in one notice", () => {
    const both: Viewer = { isGM: false, user: "player3", owned: ["Actor.ingrid", "Actor.bruno"] };
    expect(notices(remindAll(request), both, request).reminders).toEqual(["Ingrid", "Bruno"]);
  });

  test("is not announced to the owner of a Done Participant", () => {
    const ingridDone = respond(request, "Actor.ingrid", "msgIngrid");
    const reminded = remindAll(ingridDone);
    expect(notices(reminded, ingridsPlayer, ingridDone).reminders).toEqual([]);
    expect(notices(reminded, brunosPlayer, ingridDone).reminders).toEqual(["Bruno"]);
  });

  test("of a Complete Roll Request changes nothing", () => {
    const complete = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(remindAll(complete)).toBe(complete);
  });
});

describe("the Remind control", () => {
  test("is offered to a GM for each Pending Participant", () => {
    const shown = view(respond(request, "Actor.ingrid", "msgIngrid"), gm, outcomes);
    expect(shown.rows.map((row) => row.canRemind)).toEqual([false, true]);
  });

  test("is never offered to a player", () => {
    expect(view(request, ingridsPlayer, {}).rows.map((row) => row.canRemind)).toEqual([false, false]);
  });

  test("is not offered for an NPC, which no player owns", () => {
    const withGoblin = { ...request, participants: [...request.participants, goblin] };
    expect(view(withGoblin, gm, {}).rows.map((row) => row.canRemind)).toEqual([true, true, false]);
  });

  test("is not offered for a Participant whose owners are all offline", () => {
    expect(view(request, gmWith(["Actor.bruno"]), {}).rows.map((row) => row.canRemind)).toEqual([true, false]);
  });

  test("is not offered once the Roll Request is Cancelled", () => {
    expect(view(cancel(request), gm, {}).rows.map((row) => row.canRemind)).toEqual([false, false]);
  });
});

describe("the Remind all control", () => {
  test("is offered to a GM while a Participant can be reminded", () => {
    expect(view(request, gmWith(["Actor.bruno"]), {}).canRemindAll).toBe(true);
  });

  test("is not offered once no Pending Participant has an owner connected", () => {
    expect(view(request, gmWith(["Actor.ingrid", "Actor.bruno"]), {}).canRemindAll).toBe(false);
  });

  test("is not offered once the Roll Request is Complete", () => {
    const complete = respond(respond(request, "Actor.ingrid", "msgIngrid"), "Actor.bruno", "msgBruno");
    expect(view(complete, gm, outcomes).canRemindAll).toBe(false);
  });

  test("is never offered to a player", () => {
    expect(view(request, ingridsPlayer, {}).canRemindAll).toBe(false);
  });
});

describe("a Pending Participant whose owners are all offline", () => {
  test("is marked on a GM's card", () => {
    expect(view(request, gmWith(["Actor.bruno"]), {}).rows.map((row) => row.offline)).toEqual([undefined, true]);
  });

  test("is no longer marked once one of its owners connects", () => {
    expect(view(request, gmWith([]), {}).rows.map((row) => row.offline)).toEqual([undefined, undefined]);
  });

  test("is not marked for players", () => {
    expect(view(request, ingridsPlayer, {}).rows[1]?.offline).toBeUndefined();
  });

  test("is not marked once Done", () => {
    const brunoDone = respond(request, "Actor.bruno", "msgBruno");
    expect(view(brunoDone, gmWith(["Actor.bruno"]), outcomes).rows[1]?.offline).toBeUndefined();
  });

  test("is not marked when it is an NPC, which the GM rolls for", () => {
    const withGoblin = { ...request, participants: [...request.participants, goblin] };
    expect(view(withGoblin, gmWith(["Actor.goblin"]), {}).rows[2]?.offline).toBeUndefined();
  });

  test("is not marked once the Roll Request is Cancelled", () => {
    expect(view(cancel(request), gmWith(["Actor.bruno"]), {}).rows[1]?.offline).toBeUndefined();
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

describe("the skill list", () => {
  test("offers the Participants' skills, specialisations included, and the compendium skills", () => {
    const skills = skillList({ participants: ["Lore (Reikland)", "Melee (Basic)"], compendiums: ["Athletics", "Cool"] });
    expect(skills).toEqual(["Athletics", "Cool", "Lore (Reikland)", "Melee (Basic)"]);
  });

  test("names once a skill that several Participants or compendiums hold", () => {
    const skills = skillList({ participants: ["Cool", "Athletics", "Cool"], compendiums: ["Athletics", "Cool"] });
    expect(skills).toEqual(["Athletics", "Cool"]);
  });

  test("leaves out a compendium's blank specialisation, such as Lore (), which names no skill to roll", () => {
    const skills = skillList({ participants: [], compendiums: ["Lore ()", "Lore (History)", "Stealth ()"] });
    expect(skills).toEqual(["Lore (History)"]);
  });

  test("keeps the skills already chosen, so that removing a Participant never changes a Requested Roll", () => {
    const skills = skillList({ participants: ["Cool"], compendiums: [], chosen: ["Lore (Reikland)"] });
    expect(skills).toEqual(["Cool", "Lore (Reikland)"]);
  });
});

// Lore (Magic) is advanced and rolls Int; Perception is basic. No compendium holds Gossip.
const loreMagic: SkillTest = { id: "lore", kind: "skill", skill: "Lore (Magic)", difficulty: "challenging" };
const perception: SkillTest = { id: "look", kind: "skill", skill: "Perception", difficulty: "easy" };
const skills: SkillLookup = {
  "Lore (Magic)": { advanced: true, characteristic: "int" },
  Perception: { advanced: false, characteristic: "i" },
  "Gossip (Taverns)": null,
};
const novice: ActorSnapshot = { skills: [], weapons: [], items: { trait: [], cast: [], channelling: [], prayer: [] } };
const wizard: ActorSnapshot = {
  ...novice,
  skills: ["Lore (Magic)", "Perception"],
  weapons: [{ id: "sling", attack: "ranged" }],
};

describe("the can-roll checks", () => {
  test("mark an advanced skill the actor lacks as untrained, rolled on the skill's characteristic", () => {
    expect(checkRolls([loreMagic], novice, skills)).toEqual({ lore: { untrained: "int" } });
  });

  test("find the actor's skill whatever its case, as the system does", () => {
    expect(checkRolls([loreMagic], { ...novice, skills: ["lore (magic)"] }, skills)).toEqual({});
  });

  test("leave unmarked a basic skill the actor lacks, which anyone rolls on its characteristic", () => {
    expect(checkRolls([perception], novice, skills)).toEqual({});
  });

  test("leave unmarked a Characteristic Test, even one stored with a skill the composer's form kept", () => {
    const fellowship = { ...loreMagic, kind: "characteristic" as const, characteristic: "fel" };
    expect(checkRolls([fellowship], novice, skills)).toEqual({});
  });

  test("leave unmarked a Dice Roll, which any actor can make, even one stored with a skill the form kept", () => {
    const initiative = { ...loreMagic, kind: "dice" as const, formula: "1d10" };
    expect(checkRolls([initiative], novice, skills)).toEqual({});
  });

  test("refuse a skill that the actor lacks and the system cannot find, since the Test would fail", () => {
    const gossip: RequestedRoll = { ...perception, id: "gossip", skill: "Gossip (Taverns)" };
    expect(checkRolls([gossip], novice, skills)).toEqual({ gossip: { cannot: "unknownSkill" } });
    expect(checkRolls([gossip], { ...novice, skills: ["Gossip (Taverns)"] }, skills)).toEqual({});
  });
});

/**
 * Ingrid holds Lore (Magic), Perception and a ranged weapon; Bruno holds none of them. Each is checked against the given
 * Requested Rolls.
 */
function checked(rolls: RequestedRoll[], completion: CompletionRule = "any", allowUntrained = false): RollRequest {
  return {
    ...request,
    participants: [
      { uuid: "Actor.ingrid", name: "Ingrid", npc: false, checks: checkRolls(rolls, wizard, skills) },
      { uuid: "Actor.bruno", name: "Bruno", npc: false, checks: checkRolls(rolls, novice, skills) },
    ],
    rolls,
    completion,
    allowUntrained,
  };
}

describe("an untrained advanced skill", () => {
  test("can't be rolled while Allow untrained is off: its Prompt is disabled, with the reason", () => {
    const entry = view(checked([loreMagic, perception]), brunosPlayer, {}).rows[1]?.rolls[0];
    expect(entry).toMatchObject({ cannot: "untrained", prompt: { enabled: false } });
  });

  test("is marked untrained, with the characteristic rolled instead, and can be rolled under Allow untrained", () => {
    const entry = view(checked([loreMagic], "any", true), brunosPlayer, {}).rows[1]?.rolls[0];
    expect(entry).toMatchObject({ untrained: "int", prompt: { enabled: true } });
    expect(entry?.cannot).toBeUndefined();
  });

  test("is no issue for a Participant that holds the skill", () => {
    const entry = view(checked([loreMagic]), ingridsPlayer, {}).rows[0]?.rolls[0];
    expect(entry).toEqual({ roll: loreMagic, prompt: { enabled: true } });
  });
});

// Bruno can't roll Lore (Magic) while Allow untrained is off, and can roll Perception.
describe("a Participant that can't roll, under the Completion Rule any", () => {
  test("starts Excused when it can make none of the Requested Rolls", () => {
    const shown = view(checked([loreMagic]), gm, {});
    expect(shown.rows.map((row) => row.status)).toEqual(["pending", "excused"]);
  });

  test("stays Pending when it can make one of them, with only that one's Prompt enabled", () => {
    const row = view(checked([loreMagic, perception]), brunosPlayer, {}).rows[1];
    expect(row?.status).toBe("pending");
    expect(row?.rolls.map((entry) => entry.prompt)).toEqual([{ enabled: false }, { enabled: true }]);
  });
});

describe("a Participant that can't roll, under the Completion Rule all", () => {
  test("starts Excused when it can't make one of the Requested Rolls", () => {
    const shown = view(checked([loreMagic, perception], "all"), gm, {});
    expect(shown.rows.map((row) => row.status)).toEqual(["pending", "excused"]);
  });

  test("shows the reason on the Requested Roll it can't make", () => {
    const entries = view(checked([loreMagic, perception], "all"), gm, {}).rows[1]?.rolls;
    expect(entries?.map((entry) => entry.cannot)).toEqual(["untrained", undefined]);
  });

  test("stays Pending when Allow untrained lets it make every one", () => {
    const shown = view(checked([loreMagic, perception], "all", true), gm, {});
    expect(shown.rows.map((row) => row.status)).toEqual(["pending", "pending"]);
  });
});

describe("a Participant that starts Excused", () => {
  const brunoCannot = checked([loreMagic]);

  test("lets the Roll Request become Complete once the others are Done", () => {
    const ingridDone = respond(brunoCannot, "Actor.ingrid", "msgIngrid", "lore");
    expect(view(ingridDone, gm, outcomes).status).toBe("complete");
  });

  test("offers the GM no Excuse", () => {
    expect(view(brunoCannot, gm, {}).rows[1]?.canExcuse).toBe(false);
  });

  test("is not announced to its owner", () => {
    expect(notices(brunoCannot, brunosPlayer).prompts).toEqual([]);
  });

  test("has no later roll recorded for it", () => {
    expect(respond(brunoCannot, "Actor.bruno", "msgBruno", "lore").responses).toEqual([]);
  });
});

describe("an edit of the Requested Rolls", () => {
  const brunoCan = checked([perception]);
  const recheck = (rolls: RequestedRoll[]) => ({
    "Actor.ingrid": checkRolls(rolls, wizard, skills),
    "Actor.bruno": checkRolls(rolls, novice, skills),
  });

  test("checks the Participants already on the card again", () => {
    const edited = edit(brunoCan, { rolls: [loreMagic], checks: recheck([loreMagic]) });
    expect(view(edited, gm, {}).rows.map((row) => row.status)).toEqual(["pending", "excused"]);
  });

  test("keeps their checks once a Response exists, as it keeps the Requested Rolls", () => {
    const answered = respond(brunoCan, "Actor.ingrid", "msgIngrid", "look");
    const edited = edit(answered, { rolls: [loreMagic], checks: recheck([loreMagic]) });
    expect(edited.participants).toEqual(answered.participants);
  });

  test("can turn Allow untrained on, so that the untrained may roll", () => {
    const edited = edit(checked([loreMagic]), { allowUntrained: true });
    expect(view(edited, gm, {}).rows.map((row) => row.status)).toEqual(["pending", "pending"]);
  });
});

const meleeAttack: ItemTest = { id: "strike", kind: "weapon", attack: "melee", difficulty: "challenging" };
const rangedAttack: ItemTest = { ...meleeAttack, id: "shoot", attack: "ranged" };
/** A Weapon Test of one weapon, which the GM names for a single Participant. */
function named(id: string, name: string): ItemTest {
  return { id: "named", kind: "weapon", item: { id, name }, difficulty: "challenging" };
}
// Equipped: a sword and a dagger for melee, and a bow.
const fighter: ActorSnapshot = {
  ...novice,
  weapons: [
    { id: "sword", attack: "melee" },
    { id: "bow", attack: "ranged" },
    { id: "dagger", attack: "melee" },
  ],
};

describe("the weapons an actor holds", () => {
  test("are a character's equipped ones", () => {
    expect(holdsWeapon("character", true)).toBe(true);
    expect(holdsWeapon("character", false)).toBe(false);
  });

  test("are every weapon of an NPC or a creature, which the system means to equip as it gets one", () => {
    expect(holdsWeapon("npc", false)).toBe(true);
    expect(holdsWeapon("creature", false)).toBe(true);
  });

  test("are a vehicle's equipped ones, as the system leaves a vehicle's weapons as they come", () => {
    expect(holdsWeapon("vehicle", false)).toBe(false);
  });
});

describe("the weapons a Responder may pick", () => {
  test("for a melee attack are its melee weapons, Unarmed included", () => {
    expect(itemChoices(meleeAttack, fighter)).toEqual(["sword", "dagger", unarmed]);
  });

  test("for a ranged attack are its ranged weapons, never Unarmed", () => {
    expect(itemChoices(rangedAttack, fighter)).toEqual(["bow"]);
  });

  test("for a weapon the GM named are that weapon only", () => {
    expect(itemChoices(named("dagger", "Dagger"), fighter)).toEqual(["dagger"]);
  });
});

describe("the can-roll checks of a Weapon Test", () => {
  test("refuse a ranged attack to an actor with no ranged weapon equipped", () => {
    expect(checkRolls([rangedAttack], novice, skills)).toEqual({ shoot: { cannot: "noRangedWeapon" } });
    expect(checkRolls([rangedAttack], fighter, skills)).toEqual({});
  });

  test("leave a melee attack unmarked, even for an actor with no weapon, since every actor has Unarmed", () => {
    expect(checkRolls([meleeAttack], novice, skills)).toEqual({});
  });

  test("refuse a weapon the GM named to an actor without it equipped, such as a Participant added later", () => {
    expect(checkRolls([named("dagger", "Dagger")], novice, skills)).toEqual({ named: { cannot: "missingWeapon" } });
    expect(checkRolls([named("dagger", "Dagger")], fighter, skills)).toEqual({});
  });

  test("let any actor roll Unarmed when the GM names it", () => {
    expect(checkRolls([named(unarmed, "Unarmed")], novice, skills)).toEqual({});
  });
});

// Bruno has no ranged weapon equipped; Ingrid has one.
describe("a Participant with no ranged weapon", () => {
  test("starts Excused when asked for a ranged attack, with the reason on the roll", () => {
    const row = view(checked([rangedAttack]), gm, {}).rows[1];
    expect(row).toMatchObject({ status: "excused", rolls: [{ cannot: "noRangedWeapon", prompt: { enabled: false } }] });
  });

  test("stays Pending under any when it can make a melee attack instead, with only that Prompt enabled", () => {
    const row = view(checked([rangedAttack, meleeAttack]), brunosPlayer, {}).rows[1];
    expect(row?.status).toBe("pending");
    expect(row?.rolls.map((entry) => entry.prompt)).toEqual([{ enabled: false }, { enabled: true }]);
  });
});

/** A Test of a trait, a spell or a prayer, of an item of the kind that each Responder picks. */
function anyOf(kind: "trait" | "cast" | "channelling" | "prayer"): ItemTest {
  return { id: kind, kind, difficulty: "challenging" };
}
// A creature that casts and prays: Bite is its rollable trait in use, Dart a petty spell, Fireball a spell of Fire.
const shaman: ActorSnapshot = {
  ...novice,
  items: { trait: ["bite"], cast: ["dart", "fireball"], channelling: ["fireball"], prayer: ["blessing"] },
};

describe("the items a Responder may pick", () => {
  test("for a Trait Test are its rollable traits", () => {
    expect(itemChoices(anyOf("trait"), shaman)).toEqual(["bite"]);
  });

  test("for a Casting, Channelling or Prayer Test are its spells, what it can channel, or its prayers", () => {
    expect(itemChoices(anyOf("cast"), shaman)).toEqual(["dart", "fireball"]);
    expect(itemChoices(anyOf("channelling"), shaman)).toEqual(["fireball"]);
    expect(itemChoices(anyOf("prayer"), shaman)).toEqual(["blessing"]);
  });

  test("for a spell the GM named are that spell only", () => {
    const fireball: ItemTest = { ...anyOf("cast"), item: { id: "fireball", name: "Fireball" } };
    expect(itemChoices(fireball, shaman)).toEqual(["fireball"]);
  });
});

describe("the can-roll checks of a Test of a trait, a spell or a prayer", () => {
  test("refuse an actor that has none of the kind, with the kind's reason", () => {
    const rolls = [anyOf("trait"), anyOf("cast"), anyOf("channelling"), anyOf("prayer")];
    expect(checkRolls(rolls, novice, skills)).toEqual({
      trait: { cannot: "noTrait" },
      cast: { cannot: "noSpell" },
      channelling: { cannot: "nothingToChannel" },
      prayer: { cannot: "noPrayer" },
    });
  });

  test("leave unmarked an actor that has one", () => {
    const rolls = [anyOf("trait"), anyOf("cast"), anyOf("channelling"), anyOf("prayer")];
    expect(checkRolls(rolls, shaman, skills)).toEqual({});
  });

  test("refuse a Channelling Test to an actor with spells but nothing to channel, such as petty spells only", () => {
    const hedgeWitch: ActorSnapshot = { ...novice, items: { ...novice.items, cast: ["dart"] } };
    const checks = checkRolls([anyOf("channelling")], hedgeWitch, skills);
    expect(checks).toEqual({ channelling: { cannot: "nothingToChannel" } });
  });

  test("refuse an item the GM named to an actor without it, such as a Participant added later", () => {
    const blessing: ItemTest = { ...anyOf("prayer"), item: { id: "blessing", name: "Blessing of Battle" } };
    expect(checkRolls([blessing], wizard, skills)).toEqual({ prayer: { cannot: "missingItem" } });
    expect(checkRolls([blessing], shaman, skills)).toEqual({});
  });
});

describe("a Participant with no prayer", () => {
  test("starts Excused when asked for a Prayer Test, with the reason on the roll", () => {
    const prayer = anyOf("prayer");
    const state: RollRequest = {
      ...request,
      participants: [{ uuid: "Actor.bruno", name: "Bruno", npc: false, checks: checkRolls([prayer], novice, skills) }],
      rolls: [prayer],
    };
    const row = view(state, gm, {}).rows[0];
    expect(row).toMatchObject({ status: "excused", rolls: [{ cannot: "noPrayer", prompt: { enabled: false } }] });
  });
});

describe("what a Test of an item is made with", () => {
  test("is a spell for a Channelling Test under 4e Test Rules, and a wind under 5e", () => {
    expect(itemNoun("channelling", "4e")).toBe("spell");
    expect(itemNoun("channelling", "5e")).toBe("wind");
  });

  test("is a spell for a Casting Test under either Test Rules", () => {
    expect(itemNoun("cast", "4e")).toBe("spell");
    expect(itemNoun("cast", "5e")).toBe("spell");
  });

  test("is a weapon, a trait or a prayer for those Tests", () => {
    expect(["weapon", "trait", "prayer"].map((kind) => itemNoun(kind as ItemKind, "5e"))).toEqual([
      "weapon",
      "trait",
      "prayer",
    ]);
  });
});

const coolTest: Draft = { id: "draft1", request };
const fright: Draft = { id: "draft2", request: { ...request, note: "After the fright" } };

describe("saving a Draft", () => {
  test("puts a new one after those saved before", () => {
    expect(withDraft([coolTest], fright)).toEqual([coolTest, fright]);
  });

  test("of one opened again updates it in its place, rather than adding a copy", () => {
    const harder: Draft = { id: "draft1", request: { ...request, note: "In the dark" } };
    expect(withDraft([coolTest, fright], harder)).toEqual([harder, fright]);
  });
});

describe("deleting or sending a Draft", () => {
  test("takes it out of the Drafts, leaving the others in order", () => {
    const ambush: Draft = { id: "draft3", request: { ...request, note: "Ambush" } };
    expect(withoutDraft([coolTest, fright, ambush], "draft2")).toEqual([coolTest, ambush]);
  });
});

describe("the token HUD's button", () => {
  test("asks the HUD's token when it is the only one selected", () => {
    expect(hudTokens("ingrid", ["ingrid"])).toEqual(["ingrid"]);
  });

  test("asks every selected token when the HUD's token is one of several selected", () => {
    expect(hudTokens("bruno", ["ingrid", "bruno", "goblin"])).toEqual(["ingrid", "bruno", "goblin"]);
  });

  test("asks the HUD's token alone when it is not one of the selected tokens", () => {
    expect(hudTokens("goblin", ["ingrid", "bruno"])).toEqual(["goblin"]);
  });
});

// Goblin and Orc are NPCs: no player owned them when the GM sent the Roll Request.
const orc = { uuid: "Actor.orc", name: "Orc", npc: true };
const withNpcs: RollRequest = { ...request, participants: [...request.participants, goblin, orc] };

/** Who Roll for NPCs rolls for, and which Requested Roll each makes. */
function rolledForNpcs(state: RollRequest): [string, string][] {
  return rollsForNpcs(state).map(({ participant, roll }) => [participant, roll.id]);
}

describe("Roll for NPCs", () => {
  test("rolls each Pending NPC Participant, and none that a player owns", () => {
    expect(rolledForNpcs(withNpcs)).toEqual([
      ["Actor.goblin", "roll1"],
      ["Actor.orc", "roll1"],
    ]);
  });

  test("rolls no NPC that is Done or Excused", () => {
    const goblinDone = respond(withNpcs, "Actor.goblin", "msgGoblin");
    expect(rolledForNpcs(goblinDone)).toEqual([["Actor.orc", "roll1"]]);
    expect(rolledForNpcs(excuse(goblinDone, "Actor.orc"))).toEqual([]);
  });

  test("makes under any the first Requested Roll each NPC can make", () => {
    // The Goblin has no ranged weapon; the Orc has one.
    const attack: RollRequest = {
      ...request,
      participants: [{ ...goblin, checks: { shoot: { cannot: "noRangedWeapon" } } }, orc],
      rolls: [rangedAttack, meleeAttack],
    };
    expect(rolledForNpcs(attack)).toEqual([
      ["Actor.goblin", "strike"],
      ["Actor.orc", "shoot"],
    ]);
  });

  test("makes under all every Requested Roll each NPC has yet to make", () => {
    const goblinClimbed = respond({ ...twoRolls("all"), participants: [goblin, orc] }, "Actor.goblin", "msgG", "climb");
    expect(rolledForNpcs(goblinClimbed)).toEqual([
      ["Actor.goblin", "dodge"],
      ["Actor.orc", "climb"],
      ["Actor.orc", "dodge"],
    ]);
  });

  test("rolls nothing once the Roll Request is Cancelled", () => {
    expect(rolledForNpcs(cancel(withNpcs))).toEqual([]);
  });
});

describe("the Roll for NPCs control", () => {
  test("is offered to a GM, enabled while an NPC is Pending", () => {
    expect(view(withNpcs, gm, {}).rollForNpcs).toEqual({ enabled: true });
  });

  test("is disabled once no NPC is Pending", () => {
    const npcsDone = excuse(respond(withNpcs, "Actor.goblin", "msgGoblin"), "Actor.orc");
    expect(view(npcsDone, gm, {}).rollForNpcs).toEqual({ enabled: false });
  });

  test("is never offered to a player", () => {
    expect(view(withNpcs, ingridsPlayer, {}).rollForNpcs).toBeUndefined();
  });

  test("is not offered on a card without NPCs, where it would never have a roll to make", () => {
    expect(view(request, gm, {}).rollForNpcs).toBeUndefined();
  });
});

describe("which card a viewer gets", () => {
  const alone: RollRequest = { ...request, participants: [request.participants[0]!] };

  test("is the ledger for a GM, even with roleplay cards on", () => {
    expect(cardKind(alone, gm, true)).toBe("ledger");
  });

  test("is the ledger for a player while roleplay cards are off", () => {
    expect(cardKind(alone, ingridsPlayer, false)).toBe("ledger");
  });

  test.each([
    ["owns", ingridsPlayer],
    ["doesn't own", brunosPlayer],
  ])("is the roleplay card for a player who %s its one Participant, asked for one Requested Roll", (_, player) => {
    expect(cardKind(alone, player, true)).toBe("roleplay");
  });

  test("is the roleplay card for one Participant a player can see, beside NPCs", () => {
    expect(cardKind({ ...alone, participants: [...alone.participants, goblin] }, brunosPlayer, true)).toBe("roleplay");
  });

  // Until the roleplay card draws them (ticket 03).
  test("is the ledger for a player who can see several Participants", () => {
    expect(cardKind(request, ingridsPlayer, true)).toBe("ledger");
  });

  test.each(["any", "all"] as const)("is the roleplay card while several Rolls are requested under %s", (rule) => {
    expect(cardKind({ ...twoRolls(rule), participants: alone.participants }, ingridsPlayer, true)).toBe("roleplay");
  });
});

describe("the narration of a roleplay card", () => {
  test("is the GM's note", () => {
    expect(narration({ ...request, note: "Something stirs in the reeds." }, ingridsPlayer)).toEqual({
      note: "Something stirs in the reeds.",
    });
  });

  test("without a note, names the Participants the viewer can see, never an NPC", () => {
    const withNpc = { ...request, participants: [request.participants[0]!, goblin, request.participants[1]!] };
    expect(narration(withNpc, brunosPlayer)).toEqual({ names: ["Ingrid", "Bruno"] });
  });
});

describe("a Requested Roll on a roleplay card", () => {
  const alone: RollRequest = { ...request, participants: [request.participants[0]!] };
  const rolls = (state: RollRequest) => roleplayView(view(state, ingridsPlayer, outcomes)).rows[0]?.rolls;

  test("shows its Outcome where its Prompt was, once made", () => {
    expect(rolls(respond(alone, "Actor.ingrid", "msgIngrid"))).toEqual([
      { roll: alone.rolls[0], outcome: outcomes.msgIngrid },
    ]);
  });

  test("shows that it was rolled where its Prompt was, where the Outcome is hidden", () => {
    const gmOnly = respond({ ...alone, visibility: "gmOnly" }, "Actor.ingrid", "msgIngrid");
    expect(rolls(gmOnly)).toEqual([{ roll: alone.rolls[0], rolled: true }]);
  });

  test("keeps its Prompt until it is made, disabled once the Participant has nothing left to roll", () => {
    const climbed = (rule: CompletionRule) =>
      respond({ ...twoRolls(rule), participants: alone.participants }, "Actor.ingrid", "msgIngrid", "climb");
    expect(rolls(climbed("all"))?.[1]?.prompt).toEqual({ enabled: true });
    expect(rolls(climbed("any"))?.[1]?.prompt).toEqual({ enabled: false });
  });
});
