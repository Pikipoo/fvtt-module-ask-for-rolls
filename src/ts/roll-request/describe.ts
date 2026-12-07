import {
  isItemTest,
  type ItemTest,
  type Narration,
  type RequestedRoll,
  type RollCheck,
  type RollRequest,
  type RollView,
} from "./rules";

/** A Roleplay card's narration as it reads: the GM's note, or "All eyes turn to Amris, Else and Gunnar." */
export function describeNarration(narration: Narration): string {
  if (narration.kind === "note") return narration.note;
  const names = game.i18n.getListFormatter({ type: "conjunction" }).format(narration.names);
  return game.i18n.format("ask-for-rolls.card.allEyes", { names });
}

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

/** Joins a Test line's last bracket, its difficulty's "(+20)", to the word before it with a no-break space. */
export function keepModifierWithWord(testLine: string): string {
  return testLine.replace(/ \((?=[^(]*$)/, "\u00a0(");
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

/** A status mark: an icon, coloured by its classes, then text. */
export interface StatusMark {
  text: string;
  icon: string;
  cssClass: string;
}

/** The mark of a Requested Roll its Participant can't make as asked: "Untrained, rolls Int", or why it can't. */
export function describeCheck({ untrained, cannot }: RollCheck): StatusMark | undefined {
  if (cannot) {
    const reason = game.i18n.localize(`ask-for-rolls.cannot.${cannot}`);
    const text = game.i18n.format("ask-for-rolls.check.cannot", { reason });
    return { text, icon: "fa-solid fa-ban", cssClass: "check check-cannot" };
  }
  if (!untrained) return undefined;
  const characteristic = game.wfrp4e.config.characteristicsAbbrev[untrained] ?? untrained;
  const text = game.i18n.format("ask-for-rolls.check.untrained", { characteristic });
  return { text, icon: "fa-solid fa-triangle-exclamation", cssClass: "check check-untrained" };
}

/**
 * The mark of an Outcome: a Dice Roll's total, which is neither a success nor a failure, a success or a failure; or
 * "rolled" where the viewer may not see it.
 */
export function describeOutcome({ outcome, rolled }: RollView): StatusMark | undefined {
  if (outcome && "total" in outcome) {
    const text = game.i18n.format("ask-for-rolls.card.total", { total: outcome.label });
    return { text, icon: "fa-solid fa-dice-d6", cssClass: "outcome outcome-total" };
  }
  if (outcome?.succeeded) {
    return { text: outcome.label, icon: "fa-solid fa-circle-check", cssClass: "outcome outcome-success" };
  }
  if (outcome) return { text: outcome.label, icon: "fa-solid fa-circle-xmark", cssClass: "outcome outcome-failure" };
  if (!rolled) return undefined;
  const text = game.i18n.localize("ask-for-rolls.card.rolled");
  return { text, icon: "fa-solid fa-eye-slash", cssClass: "outcome outcome-hidden" };
}
