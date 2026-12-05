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
  kind?: "characteristic" | "skill" | "weapon";
  /** The characteristic's key, such as "ws". */
  characteristic: string;
  /** For a Skill Test: the skill's name, such as "Lore (Reikland)". */
  skill?: string;
  /** For a Weapon Test: the kind of attack. Each Responder picks one of its weapons of that kind. */
  attack?: Attack;
  /** For a Test of an item, such as a Weapon Test: the one item the GM named for a single Participant, which it rolls. */
  item?: NamedItem;
  difficulty: string;
  /** The GM's other settings, named as the system's dialog names its fields. Absent means 0. */
  modifier?: number;
  slBonus?: number;
  successBonus?: number;
  SL?: number;
  advantage?: number;
  disadvantage?: number;
}

/** The kinds of attack a Weapon Test asks for. */
export type Attack = "melee" | "ranged";

/** One of an actor's items, by its id on the actor, with its name for the card. */
export interface NamedItem {
  id: string;
  name: string;
}

/** The id the rules give the built-in Unarmed weapon, which every actor has under both Test Rules. */
export const unarmed = "unarmed";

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
  /** Set once a GM cancels the Roll Request: Cancelled is final. */
  cancelled?: boolean;
  /** "Players may change settings": the Responder may change the difficulty and the GM's other settings. */
  playersMayChange?: boolean;
  /** "Skip dialog": the roll is made at once with the GM's settings. */
  skipDialog?: boolean;
  /** "Allow untrained": a Participant may roll an advanced skill it lacks, on the skill's characteristic. */
  allowUntrained?: boolean;
}

/** A GM's edit of an Open Roll Request: the Participants to add and remove, and the rest as the composer has it. */
export type RollRequestEdit = Omit<RollRequest, "participants" | "responses" | "cancelled"> & {
  added: Participant[];
  /** Uuids of the Participants to remove. */
  removed: string[];
  /** The Participants' checks against the edited Requested Rolls, by uuid. */
  checks: Readonly<Record<string, RollChecks>>;
};

export type RollRequestEvent =
  | { type: "responseRecorded"; response: Omit<Response, "visibility"> }
  /** A system reroll posts a new roll message; `previous` is the one it rerolled. */
  | { type: "responseRerolled"; response: Omit<Response, "visibility">; previous: string }
  | { type: "responseReset"; participant: string; roll: string }
  | { type: "participantExcused"; participant: string }
  | { type: "rollRequestCancelled" }
  | { type: "rollRequestEdited"; edit: RollRequestEdit };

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

/** What an actor holds, as far as the can-roll checks need it. */
export interface ActorSnapshot {
  /** The names of its skills. */
  skills: readonly string[];
  /**
   * The weapons it holds, which are its equipped ones, by id, with the kind of attack each makes if the system gives it
   * one. The built-in Unarmed is not one of them.
   */
  weapons: readonly { id: string; attack?: Attack }[];
}

/**
 * The ids of the items a Responder may pick to make a Test of an item, such as a Weapon Test: the one the GM named, or
 * each one of the kind asked for, such as its melee weapons. None when the actor has none.
 */
export function itemChoices(roll: RequestedRoll, actor: ActorSnapshot): string[] {
  // Every actor has the built-in Unarmed, so a melee attack is always possible.
  const weapons = [...actor.weapons, { id: unarmed, attack: "melee" }];
  const { item, attack } = roll;
  return weapons.filter((weapon) => (item ? weapon.id === item.id : weapon.attack === attack)).map(({ id }) => id);
}

/**
 * The skills the Requested Rolls ask for, by name, as the system finds them for an actor that lacks one: whether the
 * skill is advanced, and the characteristic it rolls. Null when the system finds no such skill.
 */
export type SkillLookup = Readonly<Record<string, { advanced: boolean; characteristic: string } | null>>;

/** Why an actor cannot make a Requested Roll. Each kind of Test adds its own reasons. */
export type CannotRoll = "untrained" | "unknownSkill" | "noRangedWeapon" | "missingWeapon";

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
    case "weapon":
      if (itemChoices(roll, actor).length) return undefined;
      // Only a ranged attack, or a weapon the actor does not hold, can find none: Unarmed is always melee.
      return { cannot: roll.item ? "missingWeapon" : "noRangedWeapon" };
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
    case "responseRerolled":
      return reroll(state, event.response, event.previous);
    case "responseReset":
      return reset(state, event.participant, event.roll);
    case "participantExcused":
      return excuse(state, event.participant);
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
  const { added, removed, checks, note, visibility, ...settings } = change;
  // The checks hold for the Requested Rolls they were taken against, so they change with them.
  const kept = state.participants
    .filter((p) => !removed.includes(p.uuid))
    .map((p) => (allowed.rolls && checks[p.uuid] ? { ...p, checks: checks[p.uuid] } : p));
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

function record(state: RollRequest, response: Omit<Response, "visibility">): RollRequest {
  const recordable =
    state.participants.some((p) => p.uuid === response.participant && participantStatus(state, p) !== "excused") &&
    state.rolls.some((r) => r.id === response.roll);
  if (!recordable) return state;
  return { ...state, responses: [...state.responses, { ...response, visibility: state.visibility }] };
}

/**
 * A reroll of a Response's roll message replaces that message. The system rerolls in the Test's own roll mode, so the
 * Response keeps the Outcome Visibility it was made under. A reroll of any other roll is a new roll.
 */
function reroll(state: RollRequest, response: Omit<Response, "visibility">, previous: string): RollRequest {
  const rerolled = state.responses.find(
    (r) => r.participant === response.participant && r.roll === response.roll && r.message === previous,
  );
  if (!rerolled) return record(state, response);
  const responses = state.responses.map((r) =>
    r === rerolled ? { ...r, message: response.message, rerolled: true } : r,
  );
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
    const entry: RollView = { roll, ...rollCheck(state, participant, roll) };
    const seen = response && seesOutcome(viewer, response);
    const outcome = response && outcomes[response.message];
    if (outcome && seen) entry.outcome = outcome;
    if (response?.rerolled && seen) entry.rerolled = true;
    if (response && !seen && responder) entry.rolled = true;
    if (responder) entry.prompt = { enabled: awaited && !response && !entry.cannot };
    if (response && resettable) entry.canReset = true;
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

/** Whether the viewer may see a Response's Outcome, under the Outcome Visibility it was made under. */
function seesOutcome(viewer: Viewer, { visibility, participant }: Response): boolean {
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
