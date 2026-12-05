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
  /** The Requested Rolls its actor could not make as asked when the GM sent them (`checkRolls`). */
  checks?: RollChecks;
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
  /** "Allow untrained": a Participant may roll an advanced skill it lacks, on the skill's characteristic. */
  allowUntrained?: boolean;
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

/** One Requested Roll on a Participant's row, with how the Participant stands against it if it can't make it as asked. */
export interface RollView extends RollCheck {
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

/** What an actor holds, as far as the can-roll checks need it. */
export interface ActorSnapshot {
  /** The names of its skills. */
  skills: readonly string[];
}

/**
 * The skills the Requested Rolls ask for, by name, as the system finds them for an actor that lacks one: whether the
 * skill is advanced, and the characteristic it rolls. Null when the system finds no such skill.
 */
export type SkillLookup = Readonly<Record<string, { advanced: boolean; characteristic: string } | null>>;

/** Why an actor cannot make a Requested Roll. Each kind of Test adds its own reasons. */
export type CannotRoll = "untrained" | "unknownSkill";

/** How an actor stands against a Requested Roll it cannot make as asked. */
export interface RollCheck {
  /** It lacks this advanced skill, so it rolls this characteristic instead. */
  untrained?: string;
  cannot?: CannotRoll;
}

/** The checks of the Requested Rolls an actor cannot make as asked, by Requested Roll id. */
export type RollChecks = Readonly<Record<string, RollCheck>>;

export function checkRolls(rolls: readonly RequestedRoll[], actor: ActorSnapshot, skills: SkillLookup): RollChecks {
  const checks: Record<string, RollCheck> = {};
  for (const roll of rolls) {
    const check = checkRoll(roll, actor, skills);
    if (check) checks[roll.id] = check;
  }
  return checks;
}

/** Each kind of Test checks what the actor needs for it. Every actor can make a Characteristic Test. */
function checkRoll(roll: RequestedRoll, actor: ActorSnapshot, skills: SkillLookup): RollCheck | undefined {
  switch (roll.kind) {
    case "skill":
      return roll.skill ? checkSkill(roll.skill, actor, skills) : undefined;
    default:
      return undefined;
  }
}

function checkSkill(name: string, actor: ActorSnapshot, skills: SkillLookup): RollCheck | undefined {
  // The system finds an actor's skill by its name, whatever the case (`setupSkill`, wfrp4e.js:21887-21890).
  if (actor.skills.some((skill) => skill.toLowerCase() === name.toLowerCase())) return undefined;
  const found = skills[name];
  // The skill dialogs read its characteristic from the compendiums, and 4e's Test then fails without one (:18420-18433).
  if (!found) return { cannot: "unknownSkill" };
  return found.advanced ? { untrained: found.characteristic } : undefined;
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
    state.participants.some((p) => p.uuid === response.participant && participantStatus(state, p) !== "excused") &&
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
  const responder = viewer.isGM || viewer.owned.includes(uuid);
  const seen = seesOutcome(state.visibility, viewer, uuid);
  const rolls = answers.map(({ roll, response }) => {
    const entry: RollView = { roll, ...rollCheck(state, participant, roll) };
    const outcome = response && outcomes[response.message];
    if (outcome && seen) entry.outcome = outcome;
    if (response && !seen && responder) entry.rolled = true;
    if (responder) entry.prompt = { enabled: awaited && !response && !entry.cannot };
    return entry;
  });
  const row: RowView = { uuid, name, status, rolls, canExcuse: viewer.isGM && awaited };
  if (state.completion === "all" && answers.length > 1 && status === "pending") {
    row.progress = { answered: countAnswered(answers), total: answers.length };
  }
  return row;
}

/**
 * Whether a Participant can make what the Completion Rule asks of it: one of the Requested Rolls under *any*, every
 * one under *all*. One that can't starts Excused.
 */
function canAnswer(state: RollRequest, participant: Participant): boolean {
  const possible = (roll: RequestedRoll) => !rollCheck(state, participant, roll).cannot;
  return state.completion === "any" ? state.rolls.some(possible) : state.rolls.every(possible);
}

/** A Participant's stored check of a Requested Roll, under the request's "Allow untrained". */
function rollCheck(state: RollRequest, participant: Participant, roll: RequestedRoll): RollCheck {
  const check = participant.checks?.[roll.id] ?? {};
  return check.untrained && !state.allowUntrained ? { cannot: "untrained" } : check;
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
  if (participant.excused || !canAnswer(state, participant)) return "excused";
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
