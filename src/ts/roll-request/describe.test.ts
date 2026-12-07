import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { describeRoll } from "./describe";

describe("a Test line", () => {
  beforeEach(() => {
    const format = (_key: string, { name, difficulty }: Record<string, string>) => `${name} Test, ${difficulty}`;
    vi.stubGlobal("game", {
      i18n: { format },
      wfrp4e: { config: { difficultyLabels: { average: "Average (+20)", vhard: "Very Hard (-30)" } } },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Beside the Roleplay card's token, no line breaking keeps "(+20)" from standing alone, so a space must.
  test("keeps a difficulty's modifier with its word", () => {
    expect(describeRoll({ id: "r", kind: "skill", skill: "Athletics", difficulty: "average" })).toBe(
      "Athletics Test, Average (+20)",
    );
    expect(describeRoll({ id: "r", kind: "skill", skill: "Lore (Reikland)", difficulty: "vhard" })).toBe(
      "Lore (Reikland) Test, Very Hard (-30)",
    );
  });
});
