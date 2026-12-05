import { moduleId } from "../constants";
import type { Mark } from "./roll-message";
import {
  dialogFields,
  holdsWeapon,
  itemChoices,
  messageMode,
  rollMode,
  rollVisibility,
  unarmed,
  type ActorSnapshot,
  type Attack,
  type OutcomeVisibility,
  type RequestedRoll,
  type RollRequest,
  type TestRules,
} from "./rules";

const { DialogV2 } = foundry.applications.api;
const { createFormGroup, createSelectInput } = foundry.applications.fields;

type ActorDocument = Actor.Implementation;

interface Test {
  roll(): Promise<unknown>;
}

// `wfrp4e` 10.2.1 wfrp4e.js:21877-21920: each picks the dialog and Test class for the world's Test Rules.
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
}

/** An item a Responder can roll: one of the actor's Items, or the data of the built-in Unarmed. */
interface RollableItem {
  name: string;
}

export function worldTestRules(): TestRules {
  return game.wfrp5e.tests ? "5e" : "4e";
}

/**
 * Opens the system's own dialog for a Requested Roll, pre-filled with the GM's settings, the roll mode and the mark.
 * Under "Skip dialog" the system computes the dialog without showing it, talents and effects included, and rolls
 * at once (warhammer-lib.js:6043-6045, 14926-14939).
 * Closing the dialog never resolves the setup (warhammer-lib.js:14949-14957), so nothing is posted.
 */
export async function launch(mark: Mark, roll: RequestedRoll, request: RollRequest): Promise<void> {
  const actor = fromUuidSync(mark.participant) as (Actor.Stored & TestActor) | null;
  if (!actor) {
    ui.notifications.warn("ask-for-rolls.card.actorMissing", { localize: true });
    return;
  }
  const visibility = rollVisibility(request);
  if (roll.kind === "dice") {
    await rollDice(actor, mark, roll, visibility);
    return;
  }
  // `fields.rollMode` pre-selects the dialog's roll mode, as the system does for extended Tests (wfrp4e.js:22043).
  const context = {
    fields: { ...dialogFields(roll, worldTestRules()), rollMode: rollMode(visibility) },
    skipDialog: request.skipDialog,
    flags: { [moduleId]: mark },
  };
  const test = await setUp(actor, roll, context);
  await test?.roll();
}

/** Calls the system's setup method for the Requested Roll's kind of Test, as the actor sheet does (wfrp4e.js:4009-4057). */
async function setUp(actor: ActorDocument & TestActor, roll: RequestedRoll, context: object): Promise<Test | undefined> {
  switch (roll.kind) {
    case "skill":
      return roll.skill ? actor.setupSkill(roll.skill, context) : actor.setupCharacteristic(roll.characteristic, context);
    case "weapon": {
      const weapon = await pickItem(actor, roll);
      return weapon && actor.setupWeapon(weapon, context);
    }
    default:
      return actor.setupCharacteristic(roll.characteristic, context);
  }
}

/**
 * The item a Test of an item rolls: the one the GM named, the only one of the kind asked for, or the one the Responder
 * picks. Undefined when the actor has none any more, or the Responder backs out. "Skip dialog" skips only the system's
 * dialog, so the Responder still picks.
 */
async function pickItem(actor: ActorDocument, roll: RequestedRoll): Promise<RollableItem | undefined> {
  const items = itemChoices(roll, snapshot(actor)).flatMap((id) => rollableItem(actor, id) ?? []);
  if (items.length > 1) return chooseItem(actor, items, `ask-for-rolls.pick.${roll.kind}`);
  if (!items.length) ui.notifications.warn("ask-for-rolls.pick.none", { format: { name: actor.name } });
  return items[0];
}

function rollableItem(actor: ActorDocument, id: string): RollableItem | undefined {
  // The actor sheet rolls the system's own Unarmed data (wfrp4e.js:4579-4585).
  return id === unarmed ? game.wfrp4e.config.systemItems.unarmed : actor.items.get(id);
}

/** Asks the Responder which item to roll, in a select as the composer's "+ Actor…" does. Undefined when closed. */
async function chooseItem(actor: ActorDocument, items: RollableItem[], label: string): Promise<RollableItem | undefined> {
  const options = items.map((item, index) => ({ value: String(index), label: item.name }));
  const input = createSelectInput({ name: "item", options, autofocus: true });
  // Several pickers can be open at once, so each needs its own ids.
  const group = createFormGroup({ label, localize: true, input, rootId: `${moduleId}-${foundry.utils.randomID()}` });
  const data = (await DialogV2.input({
    window: { title: game.i18n.format("ask-for-rolls.pick.title", { name: actor.name }) },
    content: group.outerHTML,
    ok: { label: "ask-for-rolls.card.prompt", icon: "fa-solid fa-dice-d10" },
  })) as { item?: string } | null;
  return data?.item === undefined ? undefined : items[Number(data.item)];
}

/** What the can-roll checks and the item choices need to know of an actor. */
export function snapshot(actor: ActorDocument): ActorSnapshot {
  return {
    skills: itemsOfType(actor, "skill").map((skill) => skill.name),
    weapons: heldWeapons(actor).map((weapon) => ({
      // An embedded Item always has an id.
      id: weapon.id!,
      // `wfrp4e` 10.2.1 wfrp4e.js:37582-37584: its mode, or else its weapon group's.
      attack: (weapon.system as { attackType?: Attack }).attackType,
    })),
  };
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
  mark: Mark,
  { formula = "", label }: RequestedRoll,
  visibility: OutcomeVisibility,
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
