// Roll Request rules: the card's stored state, the events that change it, and
// what each viewer sees. Pure: no `game`, documents or DOM.

export interface Participant {
  /** The actor's uuid: a token's synthetic actor for unlinked tokens. */
  uuid: string;
  name: string;
  /** No player owned the actor when the GM sent the Roll Request. */
  npc: boolean;
  /** Set once the GM no longer waits for this Participant. */
  excused?: boolean;
}

export interface RequestedRoll {
  id: string;
  characteristic: string;
  difficulty: string;
}

/** Who may see an Outcome. */
export type OutcomeVisibility = "public" | "private" | "gmOnly";

/** The roll modes of the system's dialog, in the legacy keys its select uses. */
export type RollMode = "publicroll" | "gmroll" | "blindroll";

const rollModes = {
  public: "publicroll",
  private: "gmroll",
  gmOnly: "blindroll",
} as const satisfies Record<OutcomeVisibility, RollMode>;

/** Links a Participant's answer to one Requested Roll to its roll message. */
export interface Response {
  participant: string;
  roll: string;
  message: string;
  /** Set once a system reroll (Fortune, Dark Deal or a GM's) replaced the roll message. */
  rerolled?: boolean;
}

/** Whether each Participant makes any one of the Requested Rolls, or all of them. */
export type CompletionRule = "any" | "all";

/** The state a card stores in its flags. It never holds Outcomes (ADR-0001). */
export interface RollRequest {
  participants: Participant[];
  rolls: RequestedRoll[];
  completion: CompletionRule;
  note: string;
  visibility: OutcomeVisibility;
  responses: Response[];
  /** Set once a GM cancels the Roll Request: Cancelled is final. */
  cancelled?: boolean;
}

export type RollRequestEvent =
  | { type: "responseRecorded"; response: Response }
  /** A system reroll posts a new roll message; `previous` is the one it rerolled. */
  | { type: "responseRerolled"; response: Response; previous: string }
  | { type: "responseReset"; participant: string; roll: string }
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
  /** Present when a system reroll made the Outcome, for viewers who may see the Outcome. */
  rerolled?: true;
  /** Present only for a Responder whose own Outcome is hidden from it. */
  rolled?: true;
  /** Present only for a Responder. */
  prompt?: { enabled: boolean };
  /** Present only for a GM, while the Participant's Response to this Requested Roll can be Reset. */
  canReset?: true;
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

/** The roll mode a Responder's roll is made in, so that its roll message hides the Outcome where it must. */
export function rollMode(visibility: OutcomeVisibility): RollMode {
  return rollModes[visibility];
}

/**
 * The user ids a card is whispered to. Foundry shows a message with no whisper to everyone, and a whispered
 * one only to its author and recipients: a GM who is not listed does not see it.
 */
export function cardWhisper(
  visibility: OutcomeVisibility,
  gms: readonly string[],
  owners: readonly string[],
): string[] {
  return visibility === "public" ? [] : [...new Set([...gms, ...owners])];
}

export function apply(state: RollRequest, event: RollRequestEvent): RollRequest {
  if (state.cancelled) return state;
  switch (event.type) {
    case "responseRecorded":
      return record(state, event.response);
    case "responseRerolled":
      return reroll(state, event.response, event.previous);
    case "responseReset":
      return reset(state, event.participant, event.roll);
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

/** A reroll of a Response's roll message replaces that message. A reroll of any other roll is a new roll. */
function reroll(state: RollRequest, response: Response, previous: string): RollRequest {
  const rerolled = state.responses.find(
    (r) => r.participant === response.participant && r.roll === response.roll && r.message === previous,
  );
  if (!rerolled) return record(state, response);
  const responses = state.responses.map((r) => (r === rerolled ? { ...response, rerolled: true } : r));
  return { ...state, responses };
}

/** Clears a Participant's Response to a Requested Roll, so that it can make that roll again. */
function reset(state: RollRequest, participant: string, roll: string): RollRequest {
  if (state.participants.find((p) => p.uuid === participant)?.excused) return state;
  const responses = state.responses.filter((r) => r.participant !== participant || r.roll !== roll);
  return responses.length === state.responses.length ? state : { ...state, responses };
}

function excuse(state: RollRequest, uuid: string): RollRequest {
  const participant = state.participants.find((p) => p.uuid === uuid);
  if (!participant || participantStatus(state, participant) !== "pending") return state;
  return { ...state, participants: state.participants.map((p) => (p === participant ? { ...p, excused: true } : p)) };
}

export function view(state: RollRequest, viewer: Viewer, outcomes: Outcomes): RollRequestView {
  const rows = state.participants.filter((p) => seesRow(viewer, p)).map((p) => rowView(state, p, viewer, outcomes));
  const shown = rows.map((row) => row.uuid);
  const results = state.responses
    .filter((r) => shown.includes(r.participant) && seesOutcome(state.visibility, viewer, r.participant))
    .map((r) => outcomes[r.message]);
  // Counts every Participant, including those whose row the viewer does not see.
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

/** What a viewer is told about a card, compared with its previous state if there is one. */
export interface Notices {
  /** Names of the Participants newly waiting on the viewer's roll. A GM is never prompted. */
  prompts: string[];
  /** The Roll Request has just become Complete. Only a GM is told. */
  complete: boolean;
}

export function notices(state: RollRequest, viewer: Viewer, previous?: RollRequest): Notices {
  if (viewer.isGM) {
    return {
      prompts: [],
      complete: previous !== undefined && requestStatus(previous) === "open" && requestStatus(state) === "complete",
    };
  }
  const waited = new Set(previous && waitingOn(previous, viewer).map((row) => row.uuid));
  return {
    prompts: waitingOn(state, viewer)
      .filter((row) => !waited.has(row.uuid))
      .map((row) => row.name),
    complete: false,
  };
}

/** The rows with a Prompt still enabled for the viewer. */
function waitingOn(state: RollRequest, viewer: Viewer): RowView[] {
  return view(state, viewer, {}).rows.filter((row) => row.rolls.some((entry) => entry.prompt?.enabled));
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
  // A Reset reopens a Complete Roll Request, but an Excused Participant is no longer awaited.
  const resettable = viewer.isGM && status !== "excused" && !state.cancelled;
  const responder = viewer.isGM || viewer.owned.includes(uuid);
  const seen = seesOutcome(state.visibility, viewer, uuid);
  const rolls = answers.map(({ roll, response }) => {
    const entry: RollView = { roll };
    const outcome = response && outcomes[response.message];
    if (outcome && seen) entry.outcome = outcome;
    if (response?.rerolled && seen) entry.rerolled = true;
    if (response && !seen && responder) entry.rolled = true;
    if (responder) entry.prompt = { enabled: awaited && !response };
    if (response && resettable) entry.canReset = true;
    return entry;
  });
  const row: RowView = { uuid, name, status, rolls, canExcuse: viewer.isGM && awaited };
  if (state.completion === "all" && answers.length > 1 && status === "pending") {
    row.progress = { answered: countAnswered(answers), total: answers.length };
  }
  return row;
}

/** Whether the viewer sees a Participant's row: players never see an NPC's. */
function seesRow(viewer: Viewer, participant: Participant): boolean {
  return viewer.isGM || !participant.npc;
}

/** Whether the viewer may see the Outcomes of a Participant's Responses. */
function seesOutcome(visibility: OutcomeVisibility, viewer: Viewer, participant: string): boolean {
  if (viewer.isGM || visibility === "public") return true;
  return visibility === "private" && viewer.owned.includes(participant);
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
