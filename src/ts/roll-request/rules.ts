// Roll Request rules: the card's stored state, the events that change it, and
// what each viewer sees. Pure: no `game`, documents or DOM.

export interface Participant {
  /** The actor's uuid: a token's synthetic actor for unlinked tokens. */
  uuid: string;
  name: string;
}

export interface RequestedRoll {
  id: string;
  /** What the Responder rolls. Absent means a Characteristic Test. */
  kind?: "characteristic" | "skill";
  /** The characteristic's key, such as "ws". */
  characteristic: string;
  /** For a Skill Test: the skill's name, such as "Lore (Reikland)". */
  skill?: string;
  difficulty: string;
}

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
  status: "pending" | "done";
  /** Under *all*, while Pending: how many of the Requested Rolls it has made. */
  progress?: { answered: number; total: number };
  /** One per Requested Roll, in the card's order. */
  rolls: RollView[];
}

export interface RollRequestView {
  rows: RowView[];
  tally: { succeeded: number; responded: number };
  status: "open" | "complete";
}

/** Where the skills a GM may ask for come from, by name. */
export interface SkillSources {
  /** Every skill on the Participants, specialisations included. */
  participants: readonly string[];
  /** Every skill in the compendiums and the world's items. */
  compendiums: readonly string[];
  /** The skills the GM has already chosen, which stay on offer. */
  chosen?: readonly string[];
}

/** The skills the composer offers. The system fails a Test of a skill it cannot find, so it offers nothing else. */
export function skillList({ participants, compendiums, chosen = [] }: SkillSources): string[] {
  // A blank specialisation such as "Lore ()" is a template that actors specialise when they learn it.
  const named = [...participants, ...compendiums, ...chosen].filter((name) => !/\(\s*\)$/.test(name));
  return [...new Set(named)].sort((a, b) => a.localeCompare(b));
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
  const answers = state.rolls.map((roll) => ({
    roll,
    response: state.responses.find((r) => r.participant === uuid && r.roll === roll.id),
  }));
  const answered = answers.filter((answer) => answer.response).length;
  const done = state.completion === "any" ? answered > 0 : answered === answers.length;
  const responder = viewer.isGM || viewer.owned.includes(uuid);
  const rolls = answers.map(({ roll, response }) => {
    const entry: RollView = { roll };
    const outcome = response && outcomes[response.message];
    if (outcome) entry.outcome = outcome;
    if (responder) entry.prompt = { enabled: !done && !response };
    return entry;
  });
  const row: RowView = { uuid, name, status: done ? "done" : "pending", rolls };
  if (state.completion === "all" && answers.length > 1 && !done) {
    row.progress = { answered, total: answers.length };
  }
  return row;
}
