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
  /** What the Responder rolls. Absent means a Characteristic Test. */
  kind?: "characteristic" | "skill" | "dice";
  /** The characteristic's key, such as "ws". */
  characteristic: string;
  /** For a Skill Test: the skill's name, such as "Lore (Reikland)". */
  skill?: string;
  /** For a Dice Roll: the formula Foundry rolls, such as "1d10". */
  formula?: string;
  /** For a Dice Roll: what the GM calls it, such as "Initiative". */
  label?: string;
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

/** Who may see an Outcome. */
export type OutcomeVisibility = "public" | "private" | "gmOnly";

/** The roll modes of the system's dialog, in the legacy keys its select uses. */
export type RollMode = "publicroll" | "gmroll" | "blindroll";

const rollModes = {
  public: "publicroll",
  private: "gmroll",
  gmOnly: "blindroll",
} as const satisfies Record<OutcomeVisibility, RollMode>;

/** The message modes of Foundry 14 that those roll modes stand for, in which a Dice Roll posts its message. */
export type MessageMode = "public" | "gm" | "blind";

const messageModes = {
  public: "public",
  private: "gm",
  gmOnly: "blind",
} as const satisfies Record<OutcomeVisibility, MessageMode>;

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
  visibility: OutcomeVisibility;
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

/** What a Response came to: success or failure for a Test, a total for a Dice Roll. */
export type Outcome = { succeeded: boolean; label: string } | DiceOutcome;

export interface DiceOutcome {
  total: number;
  label: string;
}

/** Outcomes read from the roll messages, by message id. */
export type Outcomes = Readonly<Record<string, Outcome>>;

/** One Requested Roll on a Participant's row. */
export interface RollView {
  roll: RequestedRoll;
  outcome?: Outcome;
  /** Present only for a Responder whose own Outcome is hidden from it. */
  rolled?: true;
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
  /** How the Tests went. */
  tally: { succeeded: number; responded: number };
  /** The totals of each Dice Roll the viewer sees one of, highest first. */
  totals: { roll: RequestedRoll; outcomes: DiceOutcome[] }[];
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

/** The roll mode a Responder's roll is made in, so that its roll message hides the Outcome where it must. */
export function rollMode(visibility: OutcomeVisibility): RollMode {
  return rollModes[visibility];
}

/** The mode a Dice Roll's message is posted in: a Dice Roll has no dialog, so it has no roll mode. */
export function messageMode(visibility: OutcomeVisibility): MessageMode {
  return messageModes[visibility];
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
  const rows = state.participants.filter((p) => seesRow(viewer, p)).map((p) => rowView(state, p, viewer, outcomes));
  const shown = rows.map((row) => row.uuid);
  const seen = state.responses.filter(
    (r) => shown.includes(r.participant) && seesOutcome(state.visibility, viewer, r.participant),
  );
  // A Dice Roll comes to a total, with no success or failure, so the tally counts the Tests alone.
  const tests = seen.filter((r) => !isDiceRoll(state, r.roll)).map((r) => outcomes[r.message]);
  // Counts every Participant, including those whose row the viewer does not see.
  const status = requestStatus(state);
  return {
    rows,
    tally: {
      succeeded: tests.filter((o) => o && "succeeded" in o && o.succeeded).length,
      responded: tests.length,
    },
    totals: state.rolls
      .map((roll) => ({ roll, outcomes: totalsOf(roll, seen, outcomes) }))
      .filter((entry) => entry.outcomes.length),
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
  const responder = viewer.isGM || viewer.owned.includes(uuid);
  const seen = seesOutcome(state.visibility, viewer, uuid);
  const rolls = answers.map(({ roll, response }) => {
    const entry: RollView = { roll };
    const outcome = response && outcomes[response.message];
    if (outcome && seen) entry.outcome = outcome;
    if (response && !seen && responder) entry.rolled = true;
    if (responder) entry.prompt = { enabled: awaited && !response };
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

function isDiceRoll(state: RollRequest, id: string): boolean {
  return state.rolls.find((roll) => roll.id === id)?.kind === "dice";
}

/** The totals that Responses to a Requested Roll came to, highest first. A Test has none. */
function totalsOf(roll: RequestedRoll, responses: readonly Response[], outcomes: Outcomes): DiceOutcome[] {
  return responses
    .filter((response) => response.roll === roll.id)
    .flatMap((response) => {
      const outcome = outcomes[response.message];
      return outcome && "total" in outcome ? [outcome] : [];
    })
    .sort((a, b) => b.total - a.total);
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
