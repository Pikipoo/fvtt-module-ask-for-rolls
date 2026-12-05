import { isItemKind, type RequestedRoll, type RollCheck, type RollRequest } from "./rules";

/** Names the Requested Rolls: "A or B" under *any*, "A and B" under *all*. */
export function describeRolls(request: RollRequest): string {
  const type = request.completion === "any" ? "disjunction" : "conjunction";
  return game.i18n.getListFormatter({ type }).format(request.rolls.map(describeRoll));
}

export function describeRoll(roll: RequestedRoll): string {
  const { kind, formula = "", label } = roll;
  // A Dice Roll has no difficulty: "Initiative (1d10)", or its formula alone.
  if (kind === "dice") return label ? game.i18n.format("ask-for-rolls.card.dice", { label, formula }) : formula;
  const { difficultyLabels } = game.wfrp4e.config;
  return game.i18n.format("ask-for-rolls.card.test", {
    name: rollName(roll),
    difficulty: difficultyLabels[roll.difficulty] ?? roll.difficulty,
  });
}

/**
 * What a Requested Roll tests: the item the GM named, or else the kind of attack or of Test of an item; the skill; or
 * the characteristic.
 */
export function rollName({ kind, characteristic, skill, attack, item }: RequestedRoll): string {
  if (kind === "weapon") return item?.name ?? game.i18n.localize(`ask-for-rolls.attack.${attack}`);
  // A Channelling Test is for a spell or a wind, not of it.
  if (kind === "channelling" && item) return game.i18n.format("ask-for-rolls.test.channellingFor", { item: item.name });
  if (isItemKind(kind)) return item?.name ?? game.i18n.localize(`ask-for-rolls.test.${kind}`);
  return kind === "skill" && skill ? skill : (game.wfrp4e.config.characteristics[characteristic] ?? characteristic);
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
