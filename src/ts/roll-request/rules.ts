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
  /** Why it was Excused, when no GM chose to: its actor is deleted, or no player owns it any more. */
  lost?: LostReason;
}

export type LostReason = "actorDeleted" | "ownerLost";

export interface RequestedRoll {
  id: string;
  /** What the Responder rolls. Absent means a Characteristic Test. */
  kind?: "characteristic" | "skill";
  /** The characteristic's key, such as "ws". */
  characteristic: string;
  /** For a Skill Test: the skill's name, such as "Lore (Reikland)". */
  skill?: string;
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

/** Links a Participant's answer to one Requested Roll to its roll message. */
export interface Response {
  participant: string;
  roll: string;
  message: string;
  /** The Outcome Visibility it was made under: a later change applies only to Responses not yet made. */
  visibility: OutcomeVisibility;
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
  /** Every roll message the card has taken, recorded or not, so that catching up takes each once. */
  handled?: string[];
  /** Set once a GM cancels the Roll Request: Cancelled is final. */
  cancelled?: boolean;
  /** "Players may change settings": the Responder may change the difficulty and the GM's other settings. */
  playersMayChange?: boolean;
  /** "Skip dialog": the roll is made at once with the GM's settings. */
  skipDialog?: boolean;
}

/** A GM's edit of an Open Roll Request: the Participants to add and remove, and the rest as the composer has it. */
export type RollRequestEdit = Omit<RollRequest, "participants" | "responses" | "handled" | "cancelled"> & {
  added: Participant[];
  /** Uuids of the Participants to remove. */
  removed: string[];
};

export type RollRequestEvent =
  | { type: "responseRecorded"; response: Omit<Response, "visibility"> }
  /** A system reroll posts a new roll message; `previous` is the one it rerolled. */
  | { type: "responseRerolled"; response: Omit<Response, "visibility">; previous: string }
  | { type: "responseReset"; participant: string; roll: string }
  | { type: "participantExcused"; participant: string; lost?: LostReason }
  | { type: "rollRequestCancelled" }
  | { type: "rollRequestEdited"; edit: RollRequestEdit };

/** An event that brings a roll message to the card. */
export type ResponseEvent = Extract<RollRequestEvent, { response: unknown }>;

/** Why a roll is not recorded: another roll answered first, or the Roll Request no longer waits for it. */
export type Refusal = "answered" | "closed";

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
  /** Why it was Excused, when no GM chose to. */
  lost?: LostReason;
}

export interface RollRequestView {
  rows: RowView[];
  tally: { succeeded: number; responded: number };
  status: "open" | "complete" | "cancelled";
  canCancel: boolean;
  canEdit: boolean;
  canDuplicate: boolean;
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
  // A Cancelled card still takes roll messages, so that each late roll's Responder is told once.
  if (state.cancelled && !("response" in event)) return state;
  switch (event.type) {
    case "responseRecorded":
    case "responseRerolled":
      return take(state, event);
    case "responseReset":
      return reset(state, event.participant, event.roll);
    case "participantExcused":
      return excuse(state, event.participant, event.lost);
    case "rollRequestCancelled":
      return requestStatus(state) === "open" ? { ...state, cancelled: true } : state;
    case "rollRequestEdited":
      return edit(state, event.edit);
  }
}

/**
 * What a GM may still edit: the Participants, the note and the Outcome Visibility of an Open Roll Request, and its
 * Requested Rolls and their settings until the first Response.
 */
export function editable(state: RollRequest): { request: boolean; rolls: boolean } {
  return { request: requestStatus(state) === "open", rolls: !state.responses.length };
}

function edit(state: RollRequest, change: RollRequestEdit): RollRequest {
  const allowed = editable(state);
  if (!allowed.request) return state;
  const { added, removed, note, visibility, ...settings } = change;
  const kept = state.participants.filter((p) => !removed.includes(p.uuid));
  const joined = added.filter((p) => !kept.some((q) => q.uuid === p.uuid));
  return {
    ...state,
    ...(allowed.rolls ? settings : {}),
    participants: [...kept, ...joined],
    responses: state.responses.filter((r) => !removed.includes(r.participant)),
    note,
    visibility,
  };
}

/**
 * Why a roll message is not recorded as a Response, or undefined when it is, or when the card took it before. The
 * first Response wins: a Participant takes one Response per Requested Roll, and none once it is Done. A system reroll
 * replaces the Response it rerolls.
 */
export function refusal(state: RollRequest, event: ResponseEvent): Refusal | undefined {
  const { participant: uuid, roll, message } = event.response;
  if (taken(state, message)) return undefined;
  const participant = state.participants.find((p) => p.uuid === uuid);
  if (state.cancelled || !participant || !state.rolls.some((r) => r.id === roll)) return "closed";
  if (rerolledResponse(state, event)) return undefined;
  const status = participantStatus(state, participant);
  if (status === "excused") return "closed";
  const answered = state.responses.some((r) => r.participant === uuid && r.roll === roll);
  return status === "done" || answered ? "answered" : undefined;
}

/**
 * Takes a roll message once, and records it as a Response unless it is refused. A reroll of a Response's roll message
 * replaces that message. The system rerolls in the Test's own roll mode, so the Response keeps the Outcome Visibility
 * it was made under.
 */
function take(state: RollRequest, event: ResponseEvent): RollRequest {
  const { response } = event;
  if (taken(state, response.message)) return state;
  const handled = [...(state.handled ?? []), response.message];
  if (refusal(state, event)) return { ...state, handled };
  const rerolled = rerolledResponse(state, event);
  const responses = rerolled
    ? state.responses.map((r) => (r === rerolled ? { ...r, message: response.message, rerolled: true } : r))
    : [...state.responses, { ...response, visibility: state.visibility }];
  return { ...state, handled, responses };
}

/** Whether the card has taken a roll message. Cards sent before `handled` hold only their Responses' messages. */
function taken(state: RollRequest, message: string): boolean {
  return !!state.handled?.includes(message) || state.responses.some((r) => r.message === message);
}

/** The Response whose roll message a system reroll replaces. A reroll of any other roll is a new roll. */
function rerolledResponse(state: RollRequest, event: ResponseEvent): Response | undefined {
  if (event.type !== "responseRerolled") return undefined;
  const { participant, roll } = event.response;
  return state.responses.find((r) => r.participant === participant && r.roll === roll && r.message === event.previous);
}

/** Clears a Participant's Response to a Requested Roll, so that it can make that roll again. */
function reset(state: RollRequest, participant: string, roll: string): RollRequest {
  if (state.participants.find((p) => p.uuid === participant)?.excused) return state;
  const responses = state.responses.filter((r) => r.participant !== participant || r.roll !== roll);
  return responses.length === state.responses.length ? state : { ...state, responses };
}

/**
 * Why a Participant is lost, if it is, given its actor, or null once the actor is deleted. An NPC, which no player
 * owned when the GM sent the Roll Request, has no owner to lose.
 */
export function lostReason(participant: Participant, actor: { playerOwned: boolean } | null): LostReason | undefined {
  if (!actor) return "actorDeleted";
  return participant.npc || actor.playerOwned ? undefined : "ownerLost";
}

function excuse(state: RollRequest, uuid: string, lost?: LostReason): RollRequest {
  const participant = state.participants.find((p) => p.uuid === uuid);
  if (!participant || participantStatus(state, participant) !== "pending") return state;
  const excused = { ...participant, excused: true, ...(lost && { lost }) };
  return { ...state, participants: state.participants.map((p) => (p === participant ? excused : p)) };
}

export function view(state: RollRequest, viewer: Viewer, outcomes: Outcomes): RollRequestView {
  const rows = state.participants.filter((p) => seesRow(viewer, p)).map((p) => rowView(state, p, viewer, outcomes));
  const shown = rows.map((row) => row.uuid);
  const results = state.responses
    .filter((r) => shown.includes(r.participant) && seesOutcome(viewer, r))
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
    canEdit: viewer.isGM && status === "open",
    // Duplicate re-asks in a new Roll Request, so it suits a finished one too.
    canDuplicate: viewer.isGM,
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
  const rolls = answers.map(({ roll, response }) => {
    const entry: RollView = { roll };
    const seen = response && seesOutcome(viewer, response);
    const outcome = response && outcomes[response.message];
    if (outcome && seen) entry.outcome = outcome;
    if (response?.rerolled && seen) entry.rerolled = true;
    if (response && !seen && responder) entry.rolled = true;
    if (responder) entry.prompt = { enabled: awaited && !response };
    if (response && resettable) entry.canReset = true;
    return entry;
  });
  const row: RowView = { uuid, name, status, rolls, canExcuse: viewer.isGM && awaited };
  if (participant.lost) row.lost = participant.lost;
  if (state.completion === "all" && answers.length > 1 && status === "pending") {
    row.progress = { answered: countAnswered(answers), total: answers.length };
  }
  return row;
}

/** Whether the viewer sees a Participant's row: players never see an NPC's. */
function seesRow(viewer: Viewer, participant: Participant): boolean {
  return viewer.isGM || !participant.npc;
}

/** Whether the viewer may see a Response's Outcome, under the Outcome Visibility it was made under. */
function seesOutcome(viewer: Viewer, { visibility, participant }: Response): boolean {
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
