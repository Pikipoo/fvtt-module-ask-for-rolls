import { isItemTest, type ItemTest, type RequestedRoll, type RollCheck, type RollRequest } from "./rules";

/** Names the Requested Rolls: "A or B" under *any*, "A and B" under *all*. */
export function describeRolls(request: RollRequest): string {
  const type = request.completion === "any" ? "disjunction" : "conjunction";
  return game.i18n.getListFormatter({ type }).format(request.rolls.map(describeRoll));
}

export function describeRoll(roll: RequestedRoll): string {
  // A Dice Roll has no difficulty: "Initiative (1d10)", or its formula alone.
  if (roll.kind === "dice") {
    const { label, formula } = roll;
    return label ? game.i18n.format("ask-for-rolls.card.dice", { label, formula }) : formula;
  }
  const { difficultyLabels } = game.wfrp4e.config;
  return game.i18n.format("ask-for-rolls.card.test", {
    name: rollName(roll),
    difficulty: difficultyLabels[roll.difficulty] ?? roll.difficulty,
  });
}

/**
 * What a Requested Roll rolls: the label or formula of a Dice Roll; the skill; the item the GM named, or else the kind
 * of attack or of Test of an item; or the characteristic.
 */
export function rollName(roll: RequestedRoll): string {
  if (roll.kind === "dice") return roll.label || roll.formula;
  if (roll.kind === "skill") return roll.skill;
  if (isItemTest(roll)) return itemTestName(roll);
  return game.wfrp4e.config.characteristics[roll.characteristic] ?? roll.characteristic;
}

function itemTestName({ kind, attack, item }: ItemTest): string {
  // A Channelling Test is for a spell or a wind, not of it.
  if (kind === "channelling" && item) return game.i18n.format("ask-for-rolls.test.channellingFor", { item: item.name });
  if (item) return item.name;
  return game.i18n.localize(kind === "weapon" ? `ask-for-rolls.attack.${attack}` : `ask-for-rolls.test.${kind}`);
}

/** A status mark: an icon, coloured by its class, then text. */
export interface CheckMark {
  text: string;
  icon: string;
  cssClass: string;
}

/** The mark of a Requested Roll its Participant can't make as asked: "Untrained, rolls Int", or why it can't. */
export function describeCheck({ untrained, cannot }: RollCheck): CheckMark | undefined {
  if (cannot) {
    const reason = game.i18n.localize(`ask-for-rolls.cannot.${cannot}`);
    const text = game.i18n.format("ask-for-rolls.check.cannot", { reason });
    return { text, icon: "fa-solid fa-ban", cssClass: "check-cannot" };
  }
  if (!untrained) return undefined;
  const characteristic = game.wfrp4e.config.characteristicsAbbrev[untrained] ?? untrained;
  const text = game.i18n.format("ask-for-rolls.check.untrained", { characteristic });
  return { text, icon: "fa-solid fa-triangle-exclamation", cssClass: "check-untrained" };
}
