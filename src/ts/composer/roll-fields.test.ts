import { describe, expect, test } from "vitest";
import { requestedRoll, rollFields, type RollFields } from "./roll-fields";

/** What the GM entered for every kind, as the composer keeps it while the kind changes. */
const entered: Omit<RollFields, "kind"> = {
  id: "r1",
  characteristic: "ag",
  skill: "Dodge",
  attack: "ranged",
  formula: "2d10",
  label: "Initiative",
  difficulty: "hard",
  modifier: 10,
};

describe("the Requested Roll a composer's fields make", () => {
  test("is a Dice Roll with only its formula and label", () => {
    expect(requestedRoll({ ...entered, kind: "dice" })).toEqual({
      id: "r1",
      kind: "dice",
      formula: "2d10",
      label: "Initiative",
    });
  });

  test("is a Dice Roll on the formula its field shows until the GM types one", () => {
    expect(requestedRoll({ id: "r1", kind: "dice" })).toEqual({ id: "r1", kind: "dice", formula: "1d10" });
  });

  test("is a Test with its settings and what it rolls, without the Dice Roll's fields", () => {
    expect(requestedRoll({ ...entered, kind: "skill" })).toEqual({
      id: "r1",
      kind: "skill",
      skill: "Dodge",
      difficulty: "hard",
      modifier: 10,
    });
    expect(requestedRoll({ ...entered, kind: "characteristic" })).toEqual({
      id: "r1",
      kind: "characteristic",
      characteristic: "ag",
      difficulty: "hard",
      modifier: 10,
    });
  });

  test("is a Weapon Test for a melee attack until the GM picks another kind of attack or a weapon", () => {
    expect(requestedRoll({ id: "r1", kind: "weapon" })).toMatchObject({ attack: "melee", difficulty: "challenging" });
    expect(requestedRoll({ ...entered, kind: "weapon" })).toMatchObject({ attack: "ranged" });
    const sword = { id: "sword", name: "Sword" };
    const named = requestedRoll({ ...entered, kind: "weapon", item: sword });
    expect(named).toMatchObject({ item: sword });
    expect(named).not.toHaveProperty("attack");
  });
});

describe("a composer's fields for a Requested Roll", () => {
  test("give a Characteristic Test stored before Requested Rolls had kinds its kind", () => {
    const stored = { id: "r1", characteristic: "ws", difficulty: "average" };
    expect(rollFields(stored)).toEqual({ ...stored, kind: "characteristic" });
  });
});
