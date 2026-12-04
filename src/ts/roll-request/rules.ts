// Roll Request rules: the card's stored state, the events that change it, and
// what each viewer sees. Pure: no `game`, documents or DOM.

export interface Participant {
  /** The actor's uuid: a token's synthetic actor for unlinked tokens. */
  uuid: string;
  name: string;
  /** No player owned the actor when the GM sent the Roll Request. */
  npc: boolean;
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
}

/** The state a card stores in its flags. It never holds Outcomes (ADR-0001). */
export interface RollRequest {
  participants: Participant[];
  rolls: RequestedRoll[];
  note: string;
  visibility: OutcomeVisibility;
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
  /** Present only for a Responder whose own Outcome is hidden from it. */
  rolled?: true;
  /** Present only for a Responder. */
  prompt?: { roll: string; enabled: boolean };
}

export interface RollRequestView {
  rows: RowView[];
  tally: { succeeded: number; responded: number };
  status: "open" | "complete";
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
  const { response } = event;
  const known =
    state.participants.some((p) => p.uuid === response.participant) &&
    state.rolls.some((r) => r.id === response.roll);
  if (!known) return state;
  return { ...state, responses: [...state.responses, response] };
}

export function view(state: RollRequest, viewer: Viewer, outcomes: Outcomes): RollRequestView {
  const rows = state.participants.map((p) => rowView(state, p, viewer, outcomes));
  const shown = state.participants.filter((p) => seesRow(viewer, p)).map((p) => p.uuid);
  const results = state.responses
    .filter((r) => shown.includes(r.participant) && seesOutcome(state.visibility, viewer, r.participant))
    .map((r) => outcomes[r.message]);
  return {
    rows: rows.filter((row) => shown.includes(row.uuid)),
    tally: {
      succeeded: results.filter((o) => o?.succeeded).length,
      responded: results.length,
    },
    // Every Participant counts, including those whose row the viewer does not see.
    status: rows.every((row) => row.status === "done") ? "complete" : "open",
  };
}

function rowView(state: RollRequest, participant: Participant, viewer: Viewer, outcomes: Outcomes): RowView {
  const { uuid, name } = participant;
  // shortcut: one Requested Roll per Roll Request, until ticket 04 adds any/all.
  const [roll] = state.rolls;
  const response = state.responses.find((r) => r.participant === uuid && r.roll === roll?.id);
  const row: RowView = { uuid, name, status: response ? "done" : "pending" };
  const seen = seesOutcome(state.visibility, viewer, uuid);
  const outcome = response && outcomes[response.message];
  if (outcome && seen) row.outcome = outcome;
  if (response && !seen && viewer.owned.includes(uuid)) row.rolled = true;
  if (roll && (viewer.isGM || viewer.owned.includes(uuid))) {
    row.prompt = { roll: roll.id, enabled: !response };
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
