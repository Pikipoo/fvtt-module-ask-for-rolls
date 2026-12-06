import { moduleId } from "./constants";
import { askModal } from "./focus";

const { DialogV2 } = foundry.applications.api;
const { createFormGroup, createSelectInput } = foundry.applications.fields;

/** A question with one answer to pick from a select: the dialog's title, the select's label, and its OK button. */
interface SelectQuestion {
  title: string;
  label: string;
  options: { value: string; label: string }[];
  ok: { label: string; icon: string };
  sort?: boolean;
}

/** Asks for one of the options, in a modal select. Undefined when the dialog is closed instead. */
export async function askSelect(question: SelectQuestion): Promise<string | undefined> {
  const { title, label, options, ok, sort = false } = question;
  const input = createSelectInput({ name: "choice", options, sort, autofocus: true });
  // Several can be open at once, so each needs its own ids.
  const group = createFormGroup({ label, localize: true, input, rootId: `${moduleId}-${foundry.utils.randomID()}` });
  const data = (await askModal((modal) =>
    DialogV2.input({ ...modal, window: { title }, content: group.outerHTML, ok }),
  )) as { choice?: string } | null;
  return data?.choice;
}

/** A yes-or-no question asked before what can't be undone: the dialog's title and icon, and the question's key. */
interface Confirmation {
  title: string;
  icon: string;
  question: string;
}

/** Asks first, in a modal dialog. True once confirmed. */
export async function askConfirm({ title, icon, question }: Confirmation): Promise<boolean> {
  const confirmed = await askModal((modal) =>
    DialogV2.confirm({
      ...modal,
      window: { title, icon },
      content: `<p>${game.i18n.localize(question)}</p>`,
    }),
  );
  return confirmed === true;
}
