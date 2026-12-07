import { describe, expect, test } from "vitest";
import { tokenImage } from "./actors";

const PORTRAIT = "art/amris.webp";

function actor(prototype: string | null, placed?: string | null) {
  return {
    img: PORTRAIT,
    token: placed === undefined ? null : { texture: { src: placed } },
    prototypeToken: { texture: { src: prototype } },
  };
}

describe("tokenImage", () => {
  test("takes the prototype token's image for a world actor", () => {
    expect(tokenImage(actor("tokens/amris.webp"))).toBe("tokens/amris.webp");
  });

  test("takes the placed token's image for an unlinked token's actor", () => {
    expect(tokenImage(actor("tokens/goblin*.webp", "tokens/goblin-2.webp"))).toBe("tokens/goblin-2.webp");
  });

  test("falls back to the portrait for a random-image wildcard", () => {
    expect(tokenImage(actor("tokens/goblin*.webp"))).toBe(PORTRAIT);
  });

  test("falls back to the portrait when the token has no image", () => {
    expect(tokenImage(actor(null))).toBe(PORTRAIT);
    expect(tokenImage(actor("tokens/amris.webp", ""))).toBe(PORTRAIT);
  });
});
