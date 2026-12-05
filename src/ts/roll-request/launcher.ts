import { moduleId } from "../constants";
import type { Mark } from "./roll-message";
import { rollMode, type OutcomeVisibility, type RequestedRoll } from "./rules";

interface Test {
  roll(): Promise<unknown>;
}

// `wfrp4e` 10.2.1 wfrp4e.js:21877: picks the dialog and Test class for the world's Test Rules.
interface TestActor {
  setupCharacteristic(characteristic: string, context: object): Promise<Test | undefined>;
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
  const test = await actor.setupCharacteristic(roll.characteristic, {
    fields: { difficulty: roll.difficulty, rollMode: rollMode(visibility) },
    flags: { [moduleId]: mark },
  });
  await test?.roll();
}
