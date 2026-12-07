import { describe, expect, test } from "vitest";
import { tokenImage } from "./actors";

const PORTRAIT = "art/amris.webp";

function token(src: string | null, ring = { enabled: false, subject: null as string | null }) {
  return { texture: { src }, ring: { enabled: ring.enabled, subject: { texture: ring.subject } } };
}

function actor(prototype: string | null, placed?: string | null) {
  return {
    img: PORTRAIT,
    token: placed === undefined ? null : token(placed),
    prototypeToken: token(prototype),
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

  test("takes the subject the canvas draws inside a dynamic ring", () => {
    const ringed = (enabled: boolean, subject: string | null) => ({
      img: PORTRAIT,
      token: null,
      prototypeToken: token("tokens/amris-framed.webp", { enabled, subject }),
    });
    expect(tokenImage(ringed(true, "tokens/amris-subject.webp"))).toBe("tokens/amris-subject.webp");
    // Without a subject, the canvas draws the token's own image inside the ring.
    expect(tokenImage(ringed(true, null))).toBe("tokens/amris-framed.webp");
    // With the ring off, the canvas ignores the subject.
    expect(tokenImage(ringed(false, "tokens/amris-subject.webp"))).toBe("tokens/amris-framed.webp");
  });
});
