import type { Attack, NamedItem, RequestedRoll, TestSettings } from "../roll-request/rules";

export type RollKind = NonNullable<RequestedRoll["kind"]>;

/**
 * A Requested Roll as the composer holds it while the GM edits it: the fields of every kind, so that switching between
 * kinds keeps what the GM entered for each.
 */
export interface RollFields extends Partial<TestSettings> {
  id: string;
  kind: RollKind;
  characteristic?: string;
  skill?: string;
  attack?: Attack;
  item?: NamedItem;
  formula?: string;
  label?: string;
}

/** A Dice Roll starts on this formula, so that choosing it never shows an error. */
export const defaultFormula = "1d10";

/** The fields of a Requested Roll. A Characteristic Test stored before Requested Rolls had kinds has none. */
export function rollFields(roll: RequestedRoll): RollFields {
  return { ...roll, kind: roll.kind ?? "characteristic" };
}

/** The Requested Roll that a composer's fields make, without the fields of the other kinds. */
export function requestedRoll(fields: RollFields): RequestedRoll {
  const { id, kind, characteristic = "", skill = "", attack, item, formula = defaultFormula, label, ...settings } =
    fields;
  if (kind === "dice") return label ? { id, kind, formula, label } : { id, kind, formula };
  const test = { id, ...settings, difficulty: settings.difficulty ?? "challenging" };
  if (kind === "characteristic") return { ...test, kind, characteristic };
  if (kind === "skill") return { ...test, kind, skill };
  // A named item replaces the attack, and a Weapon Test asks for a melee attack until the GM picks another.
  if (item) return { ...test, kind, item };
  return kind === "weapon" ? { ...test, kind, attack: attack ?? "melee" } : { ...test, kind };
}
