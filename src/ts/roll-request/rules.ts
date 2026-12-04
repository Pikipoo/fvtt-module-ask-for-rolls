// Roll Request rules: the card's stored state, the events that change it, and
// what each viewer sees. Pure: no `game`, documents or DOM.

export interface Participant {
  /** The actor's uuid: a token's synthetic actor for unlinked tokens. */
  uuid: string;
  name: string;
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
}

export type RollRequestEvent = { type: "responseRecorded"; response: Response };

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
  status: "pending" | "done";
  outcome?: Outcome;
  /** Present only for a Responder. */
  prompt?: { roll: string; enabled: boolean };
}

export interface RollRequestView {
  rows: RowView[];
  tally: { succeeded: number; responded: number };
  status: "open" | "complete";
}

export function apply(state: RollRequest, event: RollRequestEvent): RollRequest {
  const { response } = event;
  const known =
    state.participants.some((p) => p.uuid === response.participant) &&
    state.rolls.some((r) => r.id === response.roll);
  if (!known) return state;
  return { ...state, responses: [...state.responses, response] };
}

export function view(state: RollRequest, viewer: Viewer, outcomes: Outcomes): RollRequestView {
  const rows = state.participants.map((p) => rowView(state, p, viewer, outcomes));
  const results = state.responses.map((r) => outcomes[r.message]);
  return {
    rows,
    tally: {
      succeeded: results.filter((o) => o?.succeeded).length,
      responded: results.length,
    },
    status: rows.every((row) => row.status === "done") ? "complete" : "open",
  };
}

function rowView(state: RollRequest, participant: Participant, viewer: Viewer, outcomes: Outcomes): RowView {
  const { uuid, name } = participant;
  // shortcut: one Requested Roll per Roll Request, until ticket 04 adds any/all.
  const [roll] = state.rolls;
  const response = state.responses.find((r) => r.participant === uuid && r.roll === roll?.id);
  const row: RowView = { uuid, name, status: response ? "done" : "pending" };
  const outcome = response && outcomes[response.message];
  if (outcome) row.outcome = outcome;
  if (roll && (viewer.isGM || viewer.owned.includes(uuid))) {
    row.prompt = { roll: roll.id, enabled: !response };
  }
  return row;
}
