import { moduleId } from "../constants";
import type { Mark } from "./roll-message";
import { rollMode, type OutcomeVisibility, type RequestedRoll } from "./rules";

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

/**
 * Opens the system's own dialog for a Requested Roll, with the GM's difficulty, the roll mode and the mark.
 * Closing the dialog never resolves the setup (warhammer-lib.js:14949-14957), so nothing is posted.
 */
export async function launch(mark: Mark, roll: RequestedRoll, visibility: OutcomeVisibility): Promise<void> {
  const actor = fromUuidSync(mark.participant) as TestActor | null;
  if (!actor) {
    ui.notifications.warn("ask-for-rolls.card.actorMissing", { localize: true });
    return;
  }
  // `fields.rollMode` pre-selects the dialog's roll mode, as the system does for extended Tests (wfrp4e.js:22043).
  const context = {
    fields: { difficulty: roll.difficulty, rollMode: rollMode(visibility) },
    flags: { [moduleId]: mark },
  };
  const test =
    roll.kind === "skill" && roll.skill
      ? await actor.setupSkill(roll.skill, context)
      : await actor.setupCharacteristic(roll.characteristic, context);
  await test?.roll();
}
