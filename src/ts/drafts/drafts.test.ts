import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Draft } from "../roll-request/rules";
import { sendDraft } from "./drafts";

const draft: Draft = {
  id: "draft1",
  request: { participants: [], rolls: [], completion: "any", note: "", visibility: "public", responses: [] },
};

let saved: Draft[];

beforeEach(() => {
  saved = [draft];
  const settings = {
    get: () => saved,
    // The world's database answers a moment later.
    set: async (_scope: string, _key: string, value: Draft[]) => {
      await new Promise((resolve) => setTimeout(resolve));
      saved = value;
    },
  };
  vi.stubGlobal("game", { settings });
});

afterEach(() => vi.unstubAllGlobals());

test("a Draft sent twice at once, as by a double click, is sent once and leaves the list", async () => {
  const send = vi.fn(async () => true);
  await Promise.all([sendDraft(draft.id, send), sendDraft(draft.id, send)]);
  expect(send).toHaveBeenCalledOnce();
  expect(saved).toEqual([]);
});

test("a Draft that could not be sent stays in the list", async () => {
  await sendDraft(draft.id, async () => false);
  expect(saved).toEqual([draft]);
});
