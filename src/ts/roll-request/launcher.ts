import { moduleId } from "../constants";
import type { Mark } from "./roll-message";
import {
  dialogFields,
  messageMode,
  rollMode,
  rollVisibility,
  type OutcomeVisibility,
  type RequestedRoll,
  type RollRequest,
  type TestRules,
} from "./rules";

interface Test {
  roll(): Promise<unknown>;
}

// `wfrp4e` 10.2.1 wfrp4e.js:21877-21906: each picks the dialog and Test class for the world's Test Rules.
interface TestActor {
  setupCharacteristic(characteristic: string, context: object): Promise<Test | undefined>;
  /**
   * Finds the skill on the actor by name. One the actor lacks rolls its characteristic, read from the
   * compendiums by the 4e and 5e dialogs (wfrp4e.js:21887-21906, 20675-20689, 19350-19364).
   */
  setupSkill(skill: string, context: object): Promise<Test | undefined>;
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
  const test =
    roll.kind === "skill" && roll.skill
      ? await actor.setupSkill(roll.skill, context)
      : await actor.setupCharacteristic(roll.characteristic, context);
  await test?.roll();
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
