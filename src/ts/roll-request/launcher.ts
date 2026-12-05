import { actorOf } from "../actors";
import { moduleId } from "../constants";
import { askSelect } from "../dialogs";
import { notify } from "../read-aloud";
import type { Mark } from "./roll-message";
import {
  dialogFields,
  holdsWeapon,
  isItemTest,
  itemChoices,
  itemNoun,
  messageMode,
  rollMode,
  rollVisibility,
  unarmed,
  type ActorSnapshot,
  type Attack,
  type DiceRoll,
  type ItemKind,
  type ItemTest,
  type NamedItem,
  type OutcomeVisibility,
  type RequestedTest,
  type RollRequest,
  type TestRules,
} from "./rules";

type ActorDocument = Actor.Implementation;

interface Test {
  roll(): Promise<unknown>;
}

// `wfrp4e` 10.2.1 wfrp4e.js:21877-21997: each picks the dialog and Test class for the world's Test Rules.
interface TestActor {
  setupCharacteristic(characteristic: string, context: object): Promise<Test | undefined>;
  /**
   * Finds the skill on the actor by name. One the actor lacks rolls its characteristic, read from the
   * compendiums by the 4e and 5e dialogs (wfrp4e.js:21887-21906, 20675-20689, 19350-19364).
   */
  setupSkill(skill: string, context: object): Promise<Test | undefined>;
  /**
   * Takes a weapon Item, or the data of one such as the built-in Unarmed, which the 4e and 5e weapon dialogs make a
   * temporary Item of (wfrp4e.js:21467-21472, 20018-20023).
   */
  setupWeapon(weapon: object, context: object): Promise<Test | undefined>;
  setupTrait(trait: object, context: object): Promise<Test | undefined>;
  setupCast(spell: object, context: object): Promise<Test | undefined>;
  /** Channels for a spell: the 4e Test Rules' Channelling Test. */
  setupChannell(spell: object, context: object): Promise<Test | undefined>;
  /** Channels a wind, by its key: the 5e Test Rules' Channelling Test. */
  setupChannelling(wind: string, context: object): Promise<Test | undefined>;
  setupPrayer(prayer: object, context: object): Promise<Test | undefined>;
}

/** The setup method of each kind of Test of an item, as the actor sheet calls them (wfrp4e.js:4009-4057). */
const itemSetups = {
  weapon: "setupWeapon",
  trait: "setupTrait",
  cast: "setupCast",
  channelling: "setupChannell",
  prayer: "setupPrayer",
} as const satisfies Record<ItemKind, keyof TestActor>;

export function worldTestRules(): TestRules {
  return game.wfrp5e.tests ? "5e" : "4e";
}

/**
 * Opens the system's own dialog for the Requested Roll the mark names, pre-filled with the GM's settings, the roll mode
 * and the mark. Under "Skip dialog" the system computes the dialog without showing it, talents and effects included,
 * and rolls at once (warhammer-lib.js:6043-6045, 14926-14939).
 * Closing the dialog never resolves the setup (warhammer-lib.js:14949-14957), so nothing is posted.
 * `noDialog`, for "Roll for NPCs", skips the system's dialog and asks for no item either.
 */
export async function launch(mark: Mark, request: RollRequest, { noDialog = false } = {}): Promise<void> {
  const roll = request.rolls.find(({ id }) => id === mark.roll);
  const actor = actorOf(mark.participant);
  if (!roll) return;
  if (!actor) return notify("warn", "ask-for-rolls.card.actorMissing", { localize: true });
  const visibility = rollVisibility(request, mark.participant);
  if (roll.kind === "dice") return rollDice(actor, roll, { mark, visibility });
  // `fields.rollMode` pre-selects the dialog's roll mode, as the system does for extended Tests (wfrp4e.js:22043).
  const context = {
    fields: { ...dialogFields(roll, worldTestRules()), rollMode: rollMode(visibility) },
    skipDialog: noDialog || request.skipDialog,
    flags: { [moduleId]: mark },
  };
  // fvtt-types knows none of the system's methods.
  const test = await setUp(roll, { actor: actor as Actor.Stored & TestActor, context, ask: !noDialog });
  await test?.roll();
}

/** What sets up a Test: the actor, the setup context, and whether to ask which item when several fit. */
interface Setup {
  actor: Actor.Stored & TestActor;
  context: object;
  /** "Skip dialog" skips only the system's dialog, so the Responder still picks; "Roll for NPCs" takes the first. */
  ask: boolean;
}

/**
 * Calls the system's setup method for the Requested Roll's kind of Test, as the actor sheet does
 * (wfrp4e.js:4009-4057).
 */
async function setUp(roll: RequestedTest, setup: Setup): Promise<Test | undefined> {
  const { actor, context } = setup;
  if (roll.kind === "skill") return actor.setupSkill(roll.skill, context);
  if (!isItemTest(roll)) return actor.setupCharacteristic(roll.characteristic, context);
  const id = await pickItem(roll, setup);
  return id === undefined ? undefined : setUpItem(roll.kind, id, setup);
}

/**
 * The id of what a Test of an item rolls: the item the GM named, the only one of the kind asked for, or the one the
 * Responder picks. Undefined when the actor has none any more, or the Responder backs out.
 */
async function pickItem(roll: ItemTest, { actor, ask }: Setup): Promise<string | undefined> {
  const choices = itemChoices(roll, snapshot(actor));
  const items = heldItems(actor, roll.kind).filter(({ id }) => choices.includes(id));
  const label = `ask-for-rolls.item.${itemNoun(roll.kind, worldTestRules())}`;
  if (items.length > 1 && ask) return chooseItem(actor, items, label);
  if (!items.length) notify("warn", "ask-for-rolls.pick.none", { format: { name: actor.name } });
  return items[0]?.id;
}

async function setUpItem(kind: ItemKind, id: string, { actor, context }: Setup): Promise<Test | undefined> {
  // Under 5e Test Rules a wind is channelled, by its key (`heldItems`).
  if (kind === "channelling" && worldTestRules() === "5e") return actor.setupChannelling(id, context);
  // The actor sheet rolls the system's own Unarmed data (wfrp4e.js:4579-4585).
  const item = id === unarmed ? game.wfrp4e.config.systemItems.unarmed : actor.items.get(id);
  // The item may have been deleted while the Responder picked it.
  return item && actor[itemSetups[kind]](item, context);
}

/**
 * Asks the Responder which item to roll, as the composer's "+ Actor…" asks for an actor. Undefined when closed. The
 * Prompt has the focus back before the system's dialog opens, so that the dialog gives it back there too.
 */
function chooseItem(actor: ActorDocument, items: NamedItem[], label: string): Promise<string | undefined> {
  return askSelect({
    title: game.i18n.format("ask-for-rolls.pick.title", { name: actor.name }),
    label,
    options: items.map(({ id, name }) => ({ value: id, label: name })),
    ok: { label: "ask-for-rolls.card.prompt", icon: "fa-solid fa-dice-d10" },
  });
}

/** What the can-roll checks and the item choices need to know of an actor. */
export function snapshot(actor: ActorDocument): ActorSnapshot {
  const ids = (kind: Exclude<ItemKind, "weapon">) => heldItems(actor, kind).map(({ id }) => id);
  return {
    skills: itemsOfType(actor, "skill").map((skill) => skill.name),
    weapons: heldWeapons(actor).map((weapon) => ({
      // An embedded Item always has an id.
      id: weapon.id!,
      // `wfrp4e` 10.2.1 wfrp4e.js:37582-37584: its mode, or else its weapon group's.
      attack: (weapon.system as { attackType?: Attack }).attackType,
    })),
    items: { trait: ids("trait"), cast: ids("cast"), channelling: ids("channelling"), prayer: ids("prayer") },
  };
}

/**
 * What an actor has to make a Test of an item of the kind with, by id and name: the weapons it holds and the built-in
 * Unarmed, its rollable traits in use, its spells, what it channels under the world's Test Rules, or its prayers.
 */
export function heldItems(actor: ActorDocument, kind: ItemKind): NamedItem[] {
  switch (kind) {
    case "weapon":
      return [...named(heldWeapons(actor)), { id: unarmed, name: game.wfrp4e.config.systemItems.unarmed.name }];
    case "trait":
      return named(itemsOfType(actor, "trait").filter(rollableTrait));
    case "cast":
      return named(itemsOfType(actor, "spell"));
    case "channelling":
      // As the sheets channel: wfrp4e.js:4068-4073 (4e), templates/sheets/actor/tabs/actor-magic5e.hbs:4-6 (5e).
      return worldTestRules() === "5e" ? winds(actor) : named(itemsOfType(actor, "spell").filter((s) => !isPetty(s)));
    case "prayer":
      return named(itemsOfType(actor, "prayer"));
  }
}

function named(items: Item.Implementation[]): NamedItem[] {
  // An embedded Item always has an id.
  return items.map((item) => ({ id: item.id!, name: item.name }));
}

/**
 * A trait the system rolls (`isRollable`: it has a Test of its own) that the actor uses. A disabled trait is greyed out
 * on the sheet and left off a creature's main tab (`wfrp4e` 10.2.1 wfrp4e.js:37332-37335, 5315).
 */
function rollableTrait(trait: Item.Implementation): boolean {
  const { isRollable, disabled } = trait.system as { isRollable?: unknown; disabled?: boolean };
  return Boolean(isRollable) && !disabled;
}

/** A petty spell is cast without channelling, so the 4e sheet only casts it (wfrp4e.js:4068-4073). */
function isPetty(spell: Item.Implementation): boolean {
  return Boolean((spell.system as { lore?: { value?: string[] } }).lore?.value?.includes("petty"));
}

/**
 * The winds an actor channels under 5e Test Rules, by key: those of its spells' lores, which the system works out for
 * its magic tab (wfrp4e.js:6307-6322, 6681). A wind's label is already localized.
 */
function winds(actor: ActorDocument): NamedItem[] {
  const { status } = actor.system as { status?: { channelling?: { winds?: Record<string, { label: string }> } } };
  return Object.entries(status?.channelling?.winds ?? {}).map(([id, { label }]) => ({ id, name: label }));
}

/**
 * The weapons an actor holds (`holdsWeapon`). Both Test Rules read "equipped" from the same field, and the combat tab
 * lists only equipped weapons (`wfrp4e` 10.2.1 templates/sheets/partials/melee-weapons.hbs:21, ranged-weapons.hbs:11;
 * wfrp4e.js:33820-33822).
 */
export function heldWeapons(actor: ActorDocument): Item.Implementation[] {
  return itemsOfType(actor, "weapon").filter((weapon) =>
    holdsWeapon(actor.type, Boolean((weapon.system as { isEquipped?: boolean }).isEquipped)),
  );
}

/** An actor's items of one of the system's types, which fvtt-types does not know. */
function itemsOfType(actor: ActorDocument, type: string): Item.Implementation[] {
  return actor.items.filter((item) => (item.type as string) === type);
}

/**
 * A Dice Roll has no system dialog: it posts its own roll message as the Participant, in the mode the Outcome
 * Visibility asks for, with the mark in the message's flags. `@` data in the formula is read from the actor.
 */
async function rollDice(
  actor: Actor.Stored,
  { formula, label }: DiceRoll,
  { mark, visibility }: { mark: Mark; visibility: OutcomeVisibility },
): Promise<void> {
  await new Roll(formula, actor.getRollData()).toMessage(
    {
      speaker: ChatMessage.getSpeaker({ actor }),
      // Foundry draws a message's flavor as HTML (templates/sidebar/chat-message.hbs:24).
      flavor: label && foundry.utils.escapeHTML(label),
      flags: { [moduleId]: { mark } },
    },
    { messageMode: messageMode(visibility) },
  );
}
