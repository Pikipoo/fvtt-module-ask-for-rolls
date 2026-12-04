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
}

/** Links a Participant's answer to one Requested Roll to its roll message. */
export interface Response {
  participant: string;
  roll: string;
  message: string;
}

/** The state a card stores in its flags. It never holds Outcomes (ADR-0001). */
export interface RollRequest {
  participants: Participant[];
  rolls: RequestedRoll[];
  note: string;
  responses: Response[];
  /** Set once a GM cancels the Roll Request: Cancelled is final. */
  cancelled?: boolean;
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

export interface RowView {
  uuid: string;
  name: string;
  status: "pending" | "done" | "excused";
  outcome?: Outcome;
  /** Present only for a Responder. */
  prompt?: { roll: string; enabled: boolean };
  canExcuse: boolean;
}

export interface RollRequestView {
  rows: RowView[];
  tally: { succeeded: number; responded: number };
  status: "open" | "complete" | "cancelled";
  canCancel: boolean;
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
  const [roll] = state.rolls;
  const response = responseOf(state, uuid);
  const status = participantStatus(state, participant);
  const awaited = status === "pending" && !state.cancelled;
  const row: RowView = { uuid, name, status, canExcuse: viewer.isGM && awaited };
  const outcome = response && outcomes[response.message];
  if (outcome) row.outcome = outcome;
  if (roll && (viewer.isGM || viewer.owned.includes(uuid))) {
    row.prompt = { roll: roll.id, enabled: awaited };
  }
  return row;
}

function participantStatus(state: RollRequest, participant: Participant): RowView["status"] {
  if (participant.excused) return "excused";
  return responseOf(state, participant.uuid) ? "done" : "pending";
}

function responseOf(state: RollRequest, uuid: string): Response | undefined {
  // shortcut: one Requested Roll per Roll Request, until ticket 04 adds any/all.
  const [roll] = state.rolls;
  return state.responses.find((r) => r.participant === uuid && r.roll === roll?.id);
}
