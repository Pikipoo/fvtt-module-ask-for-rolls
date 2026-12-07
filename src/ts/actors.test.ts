import { describe, expect, test } from "vitest";
import { tokenImage, tokenShape } from "./actors";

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

describe("the token that shows a character", () => {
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

describe("the outline the words wrap round a token", () => {
  const BASE = "http://localhost:30000/game";

  // A url() in a custom property resolves against the stylesheet that reads it, the module's, so it must be absolute.
  test("draws the shape from a token served by Foundry, by its absolute URL", () => {
    expect(tokenShape("modules/wfrp4e-starter-set/tokens/popout/amris.webp", BASE)).toBe(
      'url("http://localhost:30000/modules/wfrp4e-starter-set/tokens/popout/amris.webp")',
    );
    expect(tokenShape("http://localhost:30000/worlds/w/amris.webp", BASE)).toBe(
      'url("http://localhost:30000/worlds/w/amris.webp")',
    );
  });

  // Chromium fetches a shape's image under CORS, so another origin's would fail with a console error.
  test("gives no shape for a token served from another origin", () => {
    expect(tokenShape("https://bucket.example.com/amris.webp", BASE)).toBeUndefined();
    expect(tokenShape("//cdn.example.com/amris.webp", BASE)).toBeUndefined();
    expect(tokenShape("data:image/webp;base64,AAAA", BASE)).toBeUndefined();
  });

  // An owner can edit the path, so it must not end the url() and add declarations of its own.
  test("keeps a quote, a bracket, a backslash or a line break in the path inside the url()", () => {
    expect(tokenShape('tokens/a"); background: red; --x: ("b.webp', BASE)).toBe(
      'url("http://localhost:30000/tokens/a%22);%20background:%20red;%20--x:%20(%22b.webp")',
    );
    expect(tokenShape("tokens/a\nb'(c).webp?v=1\\", BASE)).toBe(
      String.raw`url("http://localhost:30000/tokens/ab'(c).webp?v=1\5c ")`,
    );
  });
});
