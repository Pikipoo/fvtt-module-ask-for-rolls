// Roll Request rules: the card's stored state, the events that change it, and
// what each viewer sees. Pure: no `game`, documents or DOM.

export interface Participant {
  /** The actor's uuid: a token's synthetic actor for unlinked tokens. */
  uuid: string;
  name: string;
  /** Set once the GM no longer waits for this Participant. */
  excused?: boolean;
}

export interface RequestedRoll {
  id: string;
  characteristic: string;
  difficulty: string;
  /** The GM's other settings, named as the system's dialog names its fields. Absent means 0. */
  modifier?: number;
  slBonus?: number;
  successBonus?: number;
  SL?: number;
  advantage?: number;
  disadvantage?: number;
}

/** The edition whose rules resolve Tests in the world. `wfrp4e` runs both. */
export type TestRules = "4e" | "5e";

/** The fields of the system's dialog that the GM sets, besides the difficulty, under each Test Rules. */
export const settingFields = {
  "4e": ["modifier", "slBonus", "successBonus"],
  "5e": ["SL", "advantage", "disadvantage"],
} as const satisfies Record<TestRules, readonly (keyof RequestedRoll)[]>;

/** Links a Participant's answer to one Requested Roll to its roll message. */
export interface Response {
  participant: string;
  roll: string;
  message: string;
}

/** Whether each Participant makes any one of the Requested Rolls, or all of them. */
export type CompletionRule = "any" | "all";

/** The state a card stores in its flags. It never holds Outcomes (ADR-0001). */
export interface RollRequest {
  participants: Participant[];
  rolls: RequestedRoll[];
  completion: CompletionRule;
  note: string;
  responses: Response[];
  /** Set once a GM cancels the Roll Request: Cancelled is final. */
  cancelled?: boolean;
  /** "Players may change settings": the Responder may change the difficulty and the GM's other settings. */
  playersMayChange?: boolean;
  /** "Skip dialog": the roll is made at once with the GM's settings. */
  skipDialog?: boolean;
}

export type RollRequestEvent =
  | { type: "responseRecorded"; response: Response }
  | { type: "participantExcused"; participant: string }
  | { type: "rollRequestCancelled" };

export interface Viewer {
  isGM: boolean;
  /** Uuids of the Participants the viewer owns. */
  owned: readonly string[];
}

export interface Outcome {
  succeeded: boolean;
  label: string;
}

/** Outcomes read from the roll messages, by message id. */
export type Outcomes = Readonly<Record<string, Outcome>>;

/** One Requested Roll on a Participant's row. */
export interface RollView {
  roll: RequestedRoll;
  outcome?: Outcome;
  /** Present only for a Responder. */
  prompt?: { enabled: boolean };
}

export interface RowView {
  uuid: string;
  name: string;
  status: "pending" | "done" | "excused";
  /** Under *all*, while Pending: how many of the Requested Rolls it has made. */
  progress?: { answered: number; total: number };
  /** One per Requested Roll, in the card's order. */
  rolls: RollView[];
  canExcuse: boolean;
}

export interface RollRequestView {
  rows: RowView[];
  tally: { succeeded: number; responded: number };
  status: "open" | "complete" | "cancelled";
  canCancel: boolean;
}

/** The system dialog's initial fields for a Requested Roll: the GM's settings under the world's Test Rules. */
export function dialogFields(roll: RequestedRoll, rules: TestRules): Record<string, string | number> {
  // An emptied number field reads as null, so it counts as 0 too.
  return Object.fromEntries([
    ["difficulty", roll.difficulty],
    ...settingFields[rules].map((field) => [field, roll[field] ?? 0]),
  ]);
}

/**
 * The fields of the system's dialog that the Responder cannot change. The characteristic decides which Test is
 * rolled, and on a skill it is the alternative characteristic. The roll mode keeps the Outcome Visibility.
 */
export function lockedFields(request: RollRequest, rules: TestRules): string[] {
  if (request.playersMayChange) return ["rollMode"];
  return ["characteristic", "difficulty", ...settingFields[rules], "rollMode"];
}

export function apply(state: RollRequest, event: RollRequestEvent): RollRequest {
  if (state.cancelled) return state;
  switch (event.type) {
    case "responseRecorded":
      return record(state, event.response);
    case "participantExcused":
      return excuse(state, event.participant);
    case "rollRequestCancelled":
      return requestStatus(state) === "open" ? { ...state, cancelled: true } : state;
  }
}

function record(state: RollRequest, response: Response): RollRequest {
  const recordable =
    state.participants.some((p) => p.uuid === response.participant && !p.excused) &&
    state.rolls.some((r) => r.id === response.roll);
  if (!recordable) return state;
  return { ...state, responses: [...state.responses, response] };
}

function excuse(state: RollRequest, uuid: string): RollRequest {
  const participant = state.participants.find((p) => p.uuid === uuid);
  if (!participant || participantStatus(state, participant) !== "pending") return state;
  return { ...state, participants: state.participants.map((p) => (p === participant ? { ...p, excused: true } : p)) };
}

export function view(state: RollRequest, viewer: Viewer, outcomes: Outcomes): RollRequestView {
  const rows = state.participants.map((p) => rowView(state, p, viewer, outcomes));
  const results = state.responses.map((r) => outcomes[r.message]);
  const status = requestStatus(state);
  return {
    rows,
    tally: {
      succeeded: results.filter((o) => o?.succeeded).length,
      responded: results.length,
    },
    status,
    canCancel: viewer.isGM && status === "open",
  };
}

function requestStatus(state: RollRequest): RollRequestView["status"] {
  if (state.cancelled) return "cancelled";
  return state.participants.every((p) => participantStatus(state, p) !== "pending") ? "complete" : "open";
}

function rowView(state: RollRequest, participant: Participant, viewer: Viewer, outcomes: Outcomes): RowView {
  const { uuid, name } = participant;
  const answers = answersOf(state, uuid);
  const status = participantStatus(state, participant);
  const awaited = status === "pending" && !state.cancelled;
  const responder = viewer.isGM || viewer.owned.includes(uuid);
  const rolls = answers.map(({ roll, response }) => {
    const entry: RollView = { roll };
    const outcome = response && outcomes[response.message];
    if (outcome) entry.outcome = outcome;
    if (responder) entry.prompt = { enabled: awaited && !response };
    return entry;
  });
  const row: RowView = { uuid, name, status, rolls, canExcuse: viewer.isGM && awaited };
  if (state.completion === "all" && answers.length > 1 && status === "pending") {
    row.progress = { answered: countAnswered(answers), total: answers.length };
  }
  return row;
}

function participantStatus(state: RollRequest, participant: Participant): RowView["status"] {
  if (participant.excused) return "excused";
  const answered = countAnswered(answersOf(state, participant.uuid));
  const done = state.completion === "any" ? answered > 0 : answered === state.rolls.length;
  return done ? "done" : "pending";
}

/** Each Requested Roll, with the Participant's Response to it if there is one. */
function answersOf(state: RollRequest, uuid: string) {
  return state.rolls.map((roll) => ({
    roll,
    response: state.responses.find((r) => r.participant === uuid && r.roll === roll.id),
  }));
}

function countAnswered(answers: { response?: Response }[]): number {
  return answers.filter((answer) => answer.response).length;
}
