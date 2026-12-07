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
  /** The Requested Rolls its actor could not make as asked when the GM sent them (`checkRolls`). */
  checks?: RollChecks;
  /** When a GM last reminded its owners, in milliseconds since the epoch. Its owners' clients notice the change. */
  remindedAt?: number;
}

export type LostReason = "actorDeleted" | "ownerLost";

/** What a Responder rolls, by its kind: a Test, which the system's dialog rolls, or a Dice Roll. */
export type RequestedRoll = CharacteristicTest | SkillTest | ItemTest | DiceRoll;

export type RequestedTest = Exclude<RequestedRoll, DiceRoll>;

/** A Test's settings: the difficulty, and the GM's other settings, named as the system's dialog names its fields. */
export interface TestSettings {
  difficulty: string;
  /** Absent means 0. */
  modifier?: number;
  slBonus?: number;
  successBonus?: number;
  SL?: number;
  advantage?: number;
  disadvantage?: number;
}

export interface CharacteristicTest extends TestSettings {
  id: string;
  /** Absent on a Requested Roll stored before Requested Rolls had kinds. */
  kind?: "characteristic";
  /** The characteristic's key, such as "ws". */
  characteristic: string;
}

export interface SkillTest extends TestSettings {
  id: string;
  kind: "skill";
  /** The skill's name, such as "Lore (Reikland)". */
  skill: string;
}

/** A Test of an item: each Responder picks one of its items of the kind, unless the GM named one. */
export interface ItemTest extends TestSettings {
  id: string;
  kind: ItemKind;
  /** For a Weapon Test: the kind of attack, which decides the weapons to pick from. */
  attack?: Attack;
  /** The one item the GM named for a single Participant, which it rolls. */
  item?: NamedItem;
}

export interface DiceRoll {
  id: string;
  kind: "dice";
  /** The formula Foundry rolls, such as "1d10". */
  formula: string;
  /** What the GM calls it, such as "Initiative". */
  label?: string;
}

export function isItemTest(roll: RequestedRoll): roll is ItemTest {
  return isItemKind(roll.kind);
}

/**
 * The kinds of Test of an item: a weapon, a trait, a spell to cast, what to channel, or a prayer. The Responder picks
 * one of its items of the kind, unless the GM named one.
 */
const itemKinds = ["weapon", "trait", "cast", "channelling", "prayer"] as const;
export type ItemKind = (typeof itemKinds)[number];

export function isItemKind(kind: RequestedRoll["kind"]): kind is ItemKind {
  return itemKinds.some((itemKind) => itemKind === kind);
}

/**
 * What a Test of an item of the kind is made with, as the composer and the Responder name it. A Channelling Test
 * channels a spell under 4e Test Rules and a wind under 5e (`wfrp4e` 10.2.1 wfrp4e.js:21941-21956).
 */
export function itemNoun(kind: ItemKind, rules: TestRules): "weapon" | "trait" | "spell" | "wind" | "prayer" {
  if (kind === "channelling") return rules === "5e" ? "wind" : "spell";
  return kind === "cast" ? "spell" : kind;
}

/** The kinds of attack a Weapon Test asks for. */
export type Attack = "melee" | "ranged";

export function isAttack(value: string): value is Attack {
  return value === "melee" || value === "ranged";
}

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
} as const satisfies Record<TestRules, readonly (keyof TestSettings)[]>;

/** The GM's settings under the Test Rules, by the name of their field in the system's dialog. */
type Settings<Rules extends TestRules> = Record<(typeof settingFields)[Rules][number], number>;

/** Who may see an Outcome. */
export type OutcomeVisibility = "public" | "sealed" | "private" | "gmOnly";

/** The roll modes of the system's dialog, in the legacy keys its select uses. */
export type RollMode = "publicroll" | "gmroll" | "blindroll";

const rollModes = {
  public: "publicroll",
  sealed: "gmroll",
  private: "gmroll",
  gmOnly: "blindroll",
} as const satisfies Record<OutcomeVisibility, RollMode>;

/** The message modes of Foundry 14 that those roll modes stand for, in which a Dice Roll posts its message. */
export type MessageMode = "public" | "gm" | "blind";

const messageModes = {
  public: "public",
  sealed: "gm",
  private: "gm",
  gmOnly: "blind",
} as const satisfies Record<OutcomeVisibility, MessageMode>;

/** Links a Participant's answer to one Requested Roll to its roll message. */
export interface Response {
  participant: string;
  roll: string;
  message: string;
  /** The user whose roll message answered: under Private, and Sealed until the Reveal, the one player who sees it. */
  responder: string;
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
  /** Set once the Reveal shows the Sealed Outcomes to everyone, those still to come included. It stays set. */
  revealed?: boolean;
  /**
   * "Players may change settings": the Responder may change the GM's settings but the difficulty, and the
   * characteristic.
   */
  playersMayChange?: boolean;
  /** "Skip dialog": the roll is made at once with the GM's settings. */
  skipDialog?: boolean;
  /** "Allow untrained": a Participant may roll an advanced skill it lacks, on the skill's characteristic. */
  allowUntrained?: boolean;
}

/** A Roll Request a GM prepared but has not sent. */
export interface Draft {
  id: string;
  /** As the composer would have sent it on saving. Opening or sending it checks the Participants' actors again. */
  request: RollRequest;
}

/** The Drafts with this one saved: in place of an earlier save of it, else after the others. */
export function withDraft(drafts: readonly Draft[], draft: Draft): Draft[] {
  if (!drafts.some((saved) => saved.id === draft.id)) return [...drafts, draft];
  return drafts.map((saved) => (saved.id === draft.id ? draft : saved));
}

/** The Drafts without this one, once it is deleted or sent. */
export function withoutDraft(drafts: readonly Draft[], id: string): Draft[] {
  return drafts.filter((saved) => saved.id !== id);
}

/** A GM's edit of an Open Roll Request: the Participants to add and remove, and the rest as the composer has it. */
export type RollRequestEdit = Omit<RollRequest, "participants" | "responses" | "handled" | "cancelled" | "revealed"> & {
  added: Participant[];
  /** Uuids of the Participants to remove. */
  removed: string[];
  /** The Participants' checks against the edited Requested Rolls, by uuid. */
  checks: Readonly<Record<string, RollChecks>>;
};

/**
 * A GM's choices in the composer apart from the Participants: the Requested Rolls and their settings, the Completion
 * Rule, the options, the Outcome Visibility and the note. A new composer starts from the last ones the GM sent.
 */
export type Choices = Omit<RollRequestEdit, "added" | "removed" | "checks">;

export type RollRequestEvent =
  | { type: "responseRecorded"; response: Omit<Response, "visibility"> }
  /** A system reroll posts a new roll message; `previous` is the one it rerolled. */
  | { type: "responseRerolled"; response: Omit<Response, "visibility">; previous: string }
  | { type: "responseReset"; participant: string; roll: string }
  | { type: "participantExcused"; participant: string; lost?: LostReason }
  /** `at` is when the GM reminded it, in milliseconds since the epoch. */
  | { type: "participantReminded"; participant: string; at: number }
  /** "Remind all": every Pending Participant. */
  | { type: "rollRequestReminded"; at: number }
  | { type: "rollRequestCancelled" }
  | { type: "rollRequestEdited"; edit: RollRequestEdit }
  /** A GM's "Reveal now". */
  | { type: "rollRequestRevealed" };

/** An event that brings a roll message to the card. */
export type ResponseEvent = Extract<RollRequestEvent, { response: unknown }>;

/** An event for the whole Roll Request. */
type RequestEvent = Extract<RollRequestEvent, { type: `rollRequest${string}` }>;

/** Why a roll is not recorded: another roll answered first, or the Roll Request no longer waits for it. */
export type Refusal = "answered" | "closed";

/**
 * Who views a card: a GM, who sees every Outcome and which Participants none of whose player owners is connected, or a
 * player with the Participants they own, by uuid.
 */
export type Viewer =
  | { isGM: true; offline?: readonly string[] }
  | { isGM: false; user: string; owned: readonly string[] };

/** What a Response came to: success or failure for a Test, a total for a Dice Roll. */
export type Outcome = { succeeded: boolean; label: string } | DiceOutcome;

export interface DiceOutcome {
  total: number;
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
  /**
   * Present where the viewer may not see the Outcome: on its own Participant's row under Private, if another user
   * rolled, and under GM-only, and on any row while Sealed.
   */
  rolled?: true;
  /** Present only for a Responder. */
  prompt?: { enabled: boolean };
  /** Present only for a GM, while the Participant's Response to this Requested Roll can be Reset. */
  canReset?: true;
}

type ParticipantStatus = "pending" | "done" | "excused";

export interface RowView {
  uuid: string;
  name: string;
  /** "cancelled" where the Participant was Pending when a GM cancelled the Roll Request. */
  status: ParticipantStatus | "cancelled";
  /** Under *all*, while Pending: how many of the Requested Rolls it has made. */
  progress?: { answered: number; total: number };
  /** One per Requested Roll, in the card's order. */
  rolls: RollView[];
  canExcuse: boolean;
  /** A GM may remind its owners: it is Pending, and one of its owners is connected to hear it. */
  canRemind: boolean;
  /** Present only for a GM, while it is Pending and none of its owners is connected to roll for it. */
  offline?: true;
  /** Why it was Excused, when no GM chose to. */
  lost?: LostReason;
}

export interface RollRequestView {
  rows: RowView[];
  /** How the Tests went. */
  tally: { succeeded: number; responded: number };
  /** The totals of each Dice Roll the viewer sees one of, highest first. */
  totals: { roll: RequestedRoll; outcomes: DiceOutcome[] }[];
  /** How many of the rows are Done, out of all of them. */
  progress: { done: number; total: number };
  status: "open" | "complete" | "cancelled";
  canCancel: boolean;
  canEdit: boolean;
  canDuplicate: boolean;
  /** "Remind all": a GM may remind the owners of every Pending Participant, since one of them can be reminded. */
  canRemindAll: boolean;
  /** "Reveal now": a GM may reveal the Sealed Outcomes of an Open Roll Request early. */
  canReveal: boolean;
  /** "Roll for NPCs" (`rollsForNpcs`): present only for a GM, on a card with NPCs; enabled while one is Pending. */
  rollForNpcs?: { enabled: boolean };
}

/** The system dialog's initial fields for a Requested Roll: the GM's settings under the world's Test Rules. */
export function dialogFields(roll: RequestedTest, rules: TestRules): Record<string, string | number> {
  return { difficulty: roll.difficulty, ...settingsUnder(roll, rules) };
}

/**
 * A Requested Roll that the composer opens, with the GM's settings under the world's Test Rules in place of any others,
 * so that it shows and sends what the system's dialog will roll.
 */
export function underRules(roll: RequestedRoll, rules: TestRules): RequestedRoll {
  if (roll.kind === "dice") return roll;
  const { modifier, slBonus, successBonus, SL, advantage, disadvantage, ...test } = roll;
  return { ...test, ...settingsUnder(roll, rules) };
}

/**
 * The GM's settings under the Test Rules, 0 where the GM set none. Under 5e the system's dialog turns a 4e modifier
 * into SL at ±10 per SL, rounded toward 0, and adds a 4e SL bonus to the SL, so a card, a Draft or the remembered
 * choices set under 4e keep them (`wfrp4e` 10.2.1 wfrp4e.js:19052-19079). A 4e success bonus has no 5e field.
 */
function settingsUnder(roll: Partial<TestSettings>, rules: TestRules): Settings<"4e"> | Settings<"5e"> {
  // An emptied number field reads as null, so it counts as 0 too.
  const set = (field: keyof Settings<TestRules>) => roll[field] ?? 0;
  if (rules === "4e") return { modifier: set("modifier"), slBonus: set("slBonus"), successBonus: set("successBonus") };
  const SL = set("SL") + Math.trunc(set("modifier") / 10) + set("slBonus");
  return { SL, advantage: set("advantage"), disadvantage: set("disadvantage") };
}

/**
 * The fields of the system's dialog that the Responder cannot change: the difficulty, which "Players may change
 * settings" never frees, the GM's other settings and the characteristic unless it does, and the roll mode, which keeps
 * the Outcome Visibility. The characteristic decides which Test is rolled, and on a skill it is the alternative
 * characteristic.
 */
export function lockedFields(request: RollRequest, rules: TestRules): string[] {
  if (request.playersMayChange) return ["difficulty", "rollMode"];
  return ["characteristic", "difficulty", ...settingFields[rules], "rollMode"];
}

/** The Outcome Visibility a Participant's rolls still to come are made under: a revealed Sealed one hides nothing. */
export function rollVisibility(state: RollRequest, participant: string): OutcomeVisibility {
  const visibility = visibilityFor(state, participant);
  return visibility === "sealed" && state.revealed ? "public" : visibility;
}

/**
 * The Outcome Visibility a Participant's Responses are made under: the card's, but Private for an NPC, whose row only
 * GMs see (story 62), so that no Reveal shows its roll message either. Only GMs roll for an NPC, so Private's roll
 * whispered to the GMs hides it from the players as well as a blind one, which wfrp4e fails to render for a player.
 */
function visibilityFor(state: RollRequest, participant: string): OutcomeVisibility {
  return state.participants.find((p) => p.uuid === participant)?.npc ? "private" : state.visibility;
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
 * one only to its author and recipients: a GM who is not listed does not see it. Everyone sees a Sealed card, to see
 * its Outcomes once it reveals them.
 */
export function cardWhisper(
  visibility: OutcomeVisibility,
  gms: readonly string[],
  owners: readonly string[],
): string[] {
  return visibility === "public" || visibility === "sealed" ? [] : [...new Set([...gms, ...owners])];
}

/**
 * The tokens whose actors the token HUD's button asks to roll: every selected token when the HUD's token is one of
 * them, else the HUD's token alone.
 */
export function hudTokens<Token>(token: Token, selected: readonly Token[]): Token[] {
  return selected.includes(token) ? [...selected] : [token];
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
   * The weapons it holds (`holdsWeapon`), by id, with the kind of attack each makes if the system gives it one. The
   * built-in Unarmed is not one of them.
   */
  weapons: readonly { id: string; attack?: Attack }[];
  /**
   * What it has for each other kind of Test of an item, by id: its rollable traits in use, its spells, what it can
   * channel under the world's Test Rules, and its prayers.
   */
  items: Readonly<Record<Exclude<ItemKind, "weapon">, readonly string[]>>;
}

/**
 * Whether an actor of a system actor type holds one of its weapons: an equipped one, as the system's combat tab lists.
 * The system means to equip every weapon an NPC or a creature gets, but its own code for that never takes effect
 * (`wfrp4e` 10.2.1 wfrp4e.js:37673-37679), so every weapon of theirs counts.
 */
export function holdsWeapon(actorType: string, equipped: boolean): boolean {
  return equipped || !["character", "vehicle"].includes(actorType);
}

/**
 * The ids of the items a Responder may pick to make a Test of an item: the one the GM named, or each one of the kind
 * asked for, such as its melee weapons or its spells. None when the actor has none.
 */
export function itemChoices({ kind, item, attack }: ItemTest, actor: ActorSnapshot): string[] {
  if (kind !== "weapon") return actor.items[kind].filter((id) => !item || id === item.id);
  // Every actor has the built-in Unarmed, so a melee attack is always possible.
  const weapons = [...actor.weapons, { id: unarmed, attack: "melee" }];
  return weapons.filter((weapon) => (item ? weapon.id === item.id : weapon.attack === attack)).map(({ id }) => id);
}

/**
 * The skills the Requested Rolls ask for, by name, as the system finds them for an actor that lacks one: whether the
 * skill is advanced, and the characteristic it rolls. Null when the system finds no such skill.
 */
export type SkillLookup = Readonly<Record<string, { advanced: boolean; characteristic: string } | null>>;

/** Why an actor cannot make a Requested Roll. Each kind of Test adds its own reasons. */
export type CannotRoll =
  | "untrained"
  | "unknownSkill"
  | "noRangedWeapon"
  | "missingWeapon"
  | "noTrait"
  | "noSpell"
  | "nothingToChannel"
  | "noPrayer"
  | "missingItem";

/** Why an actor cannot make a Test of an item of a kind when it has none of the kind asked for. */
const noneHeld = {
  // Only a ranged attack can find none: Unarmed is always melee.
  weapon: "noRangedWeapon",
  trait: "noTrait",
  cast: "noSpell",
  channelling: "nothingToChannel",
  prayer: "noPrayer",
} as const satisfies Record<ItemKind, CannotRoll>;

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
  if (isItemTest(roll)) return checkItem(roll, actor);
  return roll.kind === "skill" && roll.skill ? checkSkill(roll.skill, actor, skills) : undefined;
}

/** A Test of an item needs one of the kind asked for, or the item the GM named, which a later Participant may lack. */
function checkItem(roll: ItemTest, actor: ActorSnapshot): RollCheck | undefined {
  if (itemChoices(roll, actor).length) return undefined;
  if (roll.item) return { cannot: roll.kind === "weapon" ? "missingWeapon" : "missingItem" };
  return { cannot: noneHeld[roll.kind] };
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
  const next = applyEvent(state, event);
  // A Sealed Roll Request reveals itself once it is Complete.
  return requestStatus(next) === "complete" ? reveal(next) : next;
}

function applyEvent(state: RollRequest, event: RollRequestEvent): RollRequest {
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
    case "participantReminded":
      return remind(state, [event.participant], event.at);
    default:
      return applyRequestEvent(state, event);
  }
}

/** Applies an event from a GM's button for the whole Roll Request, under the card's summary. */
function applyRequestEvent(state: RollRequest, event: RequestEvent): RollRequest {
  switch (event.type) {
    case "rollRequestReminded":
      return remind(state, state.participants.map((p) => p.uuid), event.at);
    case "rollRequestCancelled":
      return requestStatus(state) === "open" ? { ...state, cancelled: true } : state;
    case "rollRequestEdited":
      return edit(state, event.edit);
    case "rollRequestRevealed":
      return reveal(state);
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

/**
 * Why a roll message is not recorded as a Response, or undefined when it is, or when the card took it before. The
 * first Response wins: a Participant takes one Response per Requested Roll, and none once it is Done. A system reroll
 * replaces the Response it rerolls. A deleted card, whose state is gone, waits for no roll.
 */
export function refusal(state: RollRequest | undefined, event: ResponseEvent): Refusal | undefined {
  const { participant: uuid, roll, message } = event.response;
  if (!state) return "closed";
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
 * replaces that message, and its author becomes the Responder. The system rerolls in the Test's own roll mode, so the
 * Response keeps the Outcome Visibility it was made under.
 */
function take(state: RollRequest, event: ResponseEvent): RollRequest {
  const { response } = event;
  if (taken(state, response.message)) return state;
  const handled = [...(state.handled ?? []), response.message];
  if (refusal(state, event)) return { ...state, handled };
  const rerolled = rerolledResponse(state, event);
  const { message, responder } = response;
  const responses = rerolled
    ? state.responses.map((r) => (r === rerolled ? { ...r, message, responder, rerolled: true } : r))
    : [...state.responses, { ...response, visibility: visibilityFor(state, response.participant) }];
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

/** Shows every Sealed Outcome to everyone, and makes the rolls still to come public. */
function reveal(state: RollRequest): RollRequest {
  return hidesSealed(state) ? { ...state, revealed: true } : state;
}

function hidesSealed(state: RollRequest): boolean {
  return !state.revealed && state.responses.some((r) => r.visibility === "sealed");
}

/**
 * The roll messages whose Outcome the Reveal shows to everyone, so that the chat log shows them too. That includes
 * a roll from a dialog opened before the Reveal, made in the private roll mode.
 */
export function revealedMessages(state: RollRequest): string[] {
  if (!state.revealed) return [];
  return state.responses.filter((r) => r.visibility === "sealed").map((r) => r.message);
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

/**
 * Marks when a GM reminded the owners of these Participants, so that their clients notify them (`notices`). Only a
 * Pending Participant is waited on, and an NPC has no player to remind.
 */
function remind(state: RollRequest, uuids: readonly string[], at: number): RollRequest {
  const reminded = (p: Participant) => uuids.includes(p.uuid) && remindable(state, p);
  if (!state.participants.some(reminded)) return state;
  return { ...state, participants: state.participants.map((p) => (reminded(p) ? { ...p, remindedAt: at } : p)) };
}

/** Whether a GM waits on a Participant's player owners to roll for it. An NPC is the GM's to roll. */
function remindable(state: RollRequest, participant: Participant): boolean {
  return !state.cancelled && !participant.npc && participantStatus(state, participant) === "pending";
}

/**
 * The rolls "Roll for NPCs" makes: on the row of each NPC, which only GMs see, the Requested Rolls whose Prompt a GM
 * has enabled. Under *any* one roll is enough, so an NPC makes the first of them.
 */
export function rollsForNpcs(state: RollRequest): { participant: string; roll: RequestedRoll }[] {
  return state.participants
    .filter((p) => p.npc)
    .flatMap((p) => {
      const viewing: Viewing = { state, viewer: { isGM: true }, outcomes: {} };
      const open = rowView(viewing, p).rolls.filter((entry) => entry.prompt?.enabled);
      return (state.completion === "any" ? open.slice(0, 1) : open).map(({ roll }) => ({ participant: p.uuid, roll }));
    });
}

/** What a viewer sees of a card, given the Outcomes read from its roll messages. */
export function view(state: RollRequest, viewer: Viewer, outcomes: Outcomes): RollRequestView {
  const viewing = { state, viewer, outcomes };
  const rows = seenParticipants(state, viewer).map((p) => rowView(viewing, p));
  const shown = rows.map((row) => row.uuid);
  const seen = state.responses.filter((r) => shown.includes(r.participant) && seesOutcome(state, viewer, r));
  return {
    rows,
    tally: tallyOf(state, seen, outcomes),
    totals: state.rolls
      .map((roll) => ({ roll, outcomes: totalsOf(roll, seen, outcomes) }))
      .filter((entry) => entry.outcomes.length),
    progress: { done: rows.filter((row) => row.status === "done").length, total: rows.length },
    ...controls(state, viewer, rows),
  };
}

/** The GM's Ledger card, or the Roleplay card that players may get instead. */
export type CardKind = "ledger" | "roleplay";

/** Which card a viewer gets: GMs always the Ledger card, players the Roleplay card while the GM's setting is on. */
export function cardKind(viewer: Viewer, roleplayCards: boolean): CardKind {
  return viewer.isGM || !roleplayCards ? "ledger" : "roleplay";
}

/** What a Roleplay card shows of a view: a made Requested Roll's Outcome, or "Rolled", where its Prompt was. */
export function roleplayView(shown: RollRequestView): RollRequestView {
  const rows = shown.rows.map((row) => ({
    ...row,
    rolls: row.rolls.map((entry) => (entry.outcome || entry.rolled ? { ...entry, prompt: undefined } : entry)),
  }));
  return { ...shown, rows };
}

/** What leads a Roleplay card, by its kind: the GM's note, or the names of the characters called on. */
export type Narration = { kind: "note"; note: string } | { kind: "names"; names: string[] };

/** A Roleplay card's narration: the GM's note, else the characters the viewer sees, else none: the Test line leads. */
export function cardNarration(state: RollRequest, viewer: Viewer): Narration | undefined {
  if (state.note) return { kind: "note", note: state.note };
  const names = seenParticipants(state, viewer).map((p) => p.name);
  return names.length ? { kind: "names", names } : undefined;
}

/** The Participants whose rows the viewer sees, in the GM's order. */
function seenParticipants(state: RollRequest, viewer: Viewer): Participant[] {
  return state.participants.filter((p) => seesRow(viewer, p));
}

/** A viewer looking at a card, with the Outcomes read from its roll messages. */
interface Viewing {
  state: RollRequest;
  viewer: Viewer;
  outcomes: Outcomes;
}

/** How the Tests went, among the Responses seen. A Dice Roll comes to a total, with no success or failure. */
function tallyOf(state: RollRequest, seen: readonly Response[], outcomes: Outcomes): RollRequestView["tally"] {
  const tests = seen.filter((r) => !isDiceRoll(state, r.roll)).map((r) => outcomes[r.message]);
  return { succeeded: tests.filter((o) => o && "succeeded" in o && o.succeeded).length, responded: tests.length };
}

/**
 * The card's status, which counts every Participant, including those whose row the viewer does not see, and the GM's
 * controls.
 */
function controls(
  state: RollRequest,
  viewer: Viewer,
  rows: readonly RowView[],
): Omit<RollRequestView, "rows" | "tally" | "totals" | "progress"> {
  const status = requestStatus(state);
  const open = viewer.isGM && status === "open";
  // A card without NPCs would never have a roll for it to make.
  const forNpcs = viewer.isGM && state.participants.some((p) => p.npc);
  return {
    status,
    canCancel: open,
    canEdit: open,
    // Duplicate re-asks in a new Roll Request, so it suits a finished one too.
    canDuplicate: viewer.isGM,
    canRemindAll: rows.some((row) => row.canRemind),
    canReveal: open && hidesSealed(state),
    ...(forNpcs && { rollForNpcs: { enabled: rollsForNpcs(state).length > 0 } }),
  };
}

/** What a viewer is told about a card, compared with its previous state if there is one. */
export interface Notices {
  /** Names of the Participants newly waiting on the viewer's roll. A GM is never prompted. */
  prompts: string[];
  /** Names of the Participants still waiting on the viewer's roll that a GM has just reminded. */
  reminders: string[];
  /** The Roll Request has just become Complete. Only a GM is told. */
  complete: boolean;
}

export function notices(state: RollRequest, viewer: Viewer, previous?: RollRequest): Notices {
  if (viewer.isGM) {
    return {
      prompts: [],
      reminders: [],
      complete: previous !== undefined && requestStatus(previous) === "open" && requestStatus(state) === "complete",
    };
  }
  const waited = new Set(previous && waitingOn(previous, viewer).map((row) => row.uuid));
  const waiting = waitingOn(state, viewer);
  const reminded = (uuid: string) => remindedAt(state, uuid) !== remindedAt(previous, uuid);
  return {
    prompts: waiting.filter((row) => !waited.has(row.uuid)).map((row) => row.name),
    reminders: waiting.filter((row) => waited.has(row.uuid) && reminded(row.uuid)).map((row) => row.name),
    complete: false,
  };
}

function remindedAt(state: RollRequest | undefined, uuid: string): number | undefined {
  return state?.participants.find((p) => p.uuid === uuid)?.remindedAt;
}

/** The rows with a Prompt still enabled for the viewer. */
function waitingOn(state: RollRequest, viewer: Viewer): RowView[] {
  return view(state, viewer, {}).rows.filter((row) => row.rolls.some((entry) => entry.prompt?.enabled));
}

function requestStatus(state: RollRequest): RollRequestView["status"] {
  if (state.cancelled) return "cancelled";
  return state.participants.every((p) => participantStatus(state, p) !== "pending") ? "complete" : "open";
}

function rowView(viewing: Viewing, participant: Participant): RowView {
  const { state, viewer } = viewing;
  const status = participantStatus(state, participant);
  const answers = answersOf(state, participant.uuid);
  const row: RowView = {
    uuid: participant.uuid,
    name: participant.name,
    // A Cancelled Roll Request no longer waits for anyone, so its record shows who it stopped waiting for.
    status: status === "pending" && state.cancelled ? "cancelled" : status,
    rolls: answers.map((answer) => rollView(viewing, participant, answer)),
    canExcuse: viewer.isGM && isAwaited(state, participant),
    ...reminding(viewing, participant),
  };
  if (participant.lost) row.lost = participant.lost;
  if (state.completion === "all" && answers.length > 1 && isAwaited(state, participant)) {
    row.progress = { answered: countAnswered(answers), total: answers.length };
  }
  return row;
}

/** One Requested Roll on a Participant's row, as the viewer sees it. */
function rollView(
  { state, viewer, outcomes }: Viewing,
  participant: Participant,
  { roll, response }: Answer,
): RollView {
  const entry: RollView = { roll, ...rollCheck(state, participant, roll) };
  const responder = viewer.isGM || viewer.owned.includes(participant.uuid);
  if (responder) entry.prompt = { enabled: isAwaited(state, participant) && !response && !entry.cannot };
  if (!response) return entry;
  const seen = seesOutcome(state, viewer, response);
  const outcome = outcomes[response.message];
  if (outcome && seen) entry.outcome = outcome;
  if (response.rerolled && seen) entry.rerolled = true;
  // A Sealed Outcome is shown later, so everyone learns now that it was rolled.
  if (!seen && (responder || response.visibility === "sealed")) entry.rolled = true;
  // A Reset reopens a Complete Roll Request, but an Excused Participant is no longer awaited.
  if (viewer.isGM && participantStatus(state, participant) !== "excused" && !state.cancelled) entry.canReset = true;
  return entry;
}

/** Whether a Participant is still awaited: Pending, on a Roll Request not Cancelled. */
function isAwaited(state: RollRequest, participant: Participant): boolean {
  return participantStatus(state, participant) === "pending" && !state.cancelled;
}

/** A GM waits on the owners of a Pending player Participant, and can remind them while one of them is connected. */
function reminding({ state, viewer }: Viewing, participant: Participant): Pick<RowView, "canRemind" | "offline"> {
  if (!viewer.isGM || !remindable(state, participant)) return { canRemind: false };
  return viewer.offline?.includes(participant.uuid) ? { canRemind: false, offline: true } : { canRemind: true };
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

/**
 * Whether the viewer may see a Response's Outcome, under the Outcome Visibility it was made under. Under Private, and
 * Sealed until the Reveal, only its Responder does among the players, as only the Responder can read its roll message.
 */
function seesOutcome(state: RollRequest, viewer: Viewer, { visibility, responder }: Response): boolean {
  if (viewer.isGM || visibility === "public" || (visibility === "sealed" && state.revealed)) return true;
  return visibility !== "gmOnly" && viewer.user === responder;
}

function participantStatus(state: RollRequest, participant: Participant): ParticipantStatus {
  if (participant.excused || !canAnswer(state, participant)) return "excused";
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

/** A Requested Roll, with a Participant's Response to it if there is one. */
interface Answer {
  roll: RequestedRoll;
  response?: Response;
}

function answersOf(state: RollRequest, uuid: string): Answer[] {
  return state.rolls.map((roll) => ({
    roll,
    response: state.responses.find((r) => r.participant === uuid && r.roll === roll.id),
  }));
}

function countAnswered(answers: readonly Answer[]): number {
  return answers.filter((answer) => answer.response).length;
}
