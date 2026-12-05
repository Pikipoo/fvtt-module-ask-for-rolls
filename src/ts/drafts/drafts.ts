import { moduleId } from "../constants";
import { withDraft, withoutDraft, type Draft } from "../roll-request/rules";

// The Drafts store. Each GM's Drafts are a user-scoped setting: the world's database keeps them across reloads and
// browsers, and each GM reads their own. Sharing them between GMs would make the setting world-scoped.

/** Registers the store. `onChange` runs on every client whenever any GM's Drafts change. */
export function registerDrafts(onChange: () => void): void {
  game.settings.register(moduleId, "drafts", { scope: "user", config: false, type: Array, default: [], onChange });
}

/** The current GM's Drafts, in the order they were first saved. */
export function drafts(): Draft[] {
  return game.settings.get(moduleId, "drafts");
}

export function saveDraft(draft: Draft): Promise<void> {
  return change((saved) => withDraft(saved, draft));
}

export function deleteDraft(id: string): Promise<void> {
  return change((saved) => withoutDraft(saved, id));
}

/**
 * Sends a Draft, then removes it. A second Send of the same Draft finds it gone, so it is sent once. A Draft that
 * `send` could not send stays.
 */
export function sendDraft(id: string, send: (draft: Draft) => Promise<boolean>): Promise<void> {
  return change(async (saved) => {
    const draft = saved.find((d) => d.id === id);
    if (!draft || !(await send(draft))) return saved;
    return withoutDraft(saved, id);
  });
}

let changes: Promise<unknown> = Promise.resolve();

/** One change at a time, each made to what the last one saved, so that quick clicks can't undo one another. */
function change(next: (saved: Draft[]) => Draft[] | Promise<Draft[]>): Promise<void> {
  const done = changes.then(async () => {
    await game.settings.set(moduleId, "drafts", await next(drafts()));
  });
  changes = done.catch(() => undefined);
  return done;
}
