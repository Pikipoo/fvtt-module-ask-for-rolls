import { moduleId } from "../constants";
import type { Mark } from "./roll-message";
import { dialogFields, type RequestedRoll, type RollRequest, type TestRules } from "./rules";

interface Test {
  roll(): Promise<unknown>;
}

// `wfrp4e` 10.2.1 wfrp4e.js:21877: picks the dialog and Test class for the world's Test Rules.
interface TestActor {
  setupCharacteristic(characteristic: string, context: object): Promise<Test | undefined>;
}

export function worldTestRules(): TestRules {
  return game.wfrp5e.tests ? "5e" : "4e";
}

/**
 * Opens the system's own dialog for a Requested Roll, pre-filled with the GM's settings and carrying the mark.
 * Under "Skip dialog" the system computes the dialog without showing it, talents and effects included, and rolls
 * at once (warhammer-lib.js:6043-6045, 14926-14939).
 * Closing the dialog never resolves the setup (warhammer-lib.js:14949-14957), so nothing is posted.
 */
export async function launch(mark: Mark, roll: RequestedRoll, request: RollRequest): Promise<void> {
  const actor = fromUuidSync(mark.participant) as TestActor | null;
  if (!actor) {
    ui.notifications.warn("ask-for-rolls.card.actorMissing", { localize: true });
    return;
  }
  const test = await actor.setupCharacteristic(roll.characteristic, {
    // shortcut: every roll is public, until ticket 09 derives the roll mode from the Outcome Visibility.
    fields: { ...dialogFields(roll, worldTestRules()), rollMode: "publicroll" },
    skipDialog: request.skipDialog,
    flags: { [moduleId]: mark },
  });
  await test?.roll();
}
