import { describe, expect, test } from "vitest";
import { keepModifierWithWord } from "./describe";

describe("a Test line beside the Roleplay card's token", () => {
  // Beside the token, no line breaking keeps "(+20)" from standing alone, so a no-break space must.
  test("keeps a difficulty's modifier with its word", () => {
    expect(keepModifierWithWord("Athletics Test, Average (+20)")).toBe("Athletics Test, Average\u00a0(+20)");
    expect(keepModifierWithWord("Lore (Reikland) Test, Very Hard (-30)")).toBe(
      "Lore (Reikland) Test, Very Hard\u00a0(-30)",
    );
  });

  test("leaves a line with no modifier as it is", () => {
    expect(keepModifierWithWord("Roll one of these")).toBe("Roll one of these");
  });
});
