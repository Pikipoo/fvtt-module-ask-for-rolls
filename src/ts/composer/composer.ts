import { moduleId } from "../constants";
import { postCard } from "../roll-request/card";
import { worldTestRules } from "../roll-request/launcher";
import { updateCard } from "../roll-request/recorder";
import {
  cardWhisper,
  editable,
  settingFields,
  skillList,
  type CompletionRule,
  type OutcomeVisibility,
  type Participant,
  type RequestedRoll,
  type RollRequest,
  type RollRequestEdit,
} from "../roll-request/rules";
import ApplicationV2 = foundry.applications.api.ApplicationV2;
import FormDataExtended = foundry.applications.ux.FormDataExtended;

const { HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const { createFormGroup, createSelectInput } = foundry.applications.fields;

const templates = `modules/${moduleId}/templates`;
const composerId = `${moduleId}-composer`;

type ActorDocument = Actor.Implementation;

type RequestOptions = Pick<RollRequest, "playersMayChange" | "skipDialog">;

const visibilities = {
  public: "ask-for-rolls.visibility.public",
  private: "ask-for-rolls.visibility.private",
  gmOnly: "ask-for-rolls.visibility.gmOnly",
} satisfies Record<OutcomeVisibility, string>;

interface ComposerContext {
  /** Prefixes the element ids, since several composers can be open at once. */
  rootId: string;
  participants: ReturnType<typeof participantRow>[];
  rolls: (RequestedRoll & {
    number: number;
    removeLabel: string;
    autofocus: boolean;
    isSkill: boolean;
    settings: SettingInput[];
  })[];
  /** Set when the card being edited has a Response: its Requested Rolls can no longer change. */
  rollsLocked: boolean;
  several: boolean;
  completion: CompletionRule;
  completionChoices: Record<CompletionRule, string>;
  options: RequestOptions;
  note: string;
  kinds: Record<NonNullable<RequestedRoll["kind"]>, string>;
  characteristics: Record<string, string>;
  skills: Record<string, string>;
  difficulties: Record<string, string>;
  visibilities: Record<OutcomeVisibility, string>;
  visibility: OutcomeVisibility;
  buttons: object[];
}

/** A number field for one of the GM's settings, such as the modifier. */
interface SettingInput {
  field: string;
  label: string;
  value: number;
}

/** The composer's form, once its `rolls.<id>.<field>` names are expanded. */
interface ComposerForm extends RequestOptions {
  rolls?: Record<string, Partial<RequestedRoll>>;
  completion?: CompletionRule;
  visibility?: OutcomeVisibility;
  note?: string;
}

/** The GM's window for composing a Roll Request: Participants on the left, the request on the right. */
export class Composer extends HandlebarsApplicationMixin(ApplicationV2) {
  static override DEFAULT_OPTIONS = {
    id: composerId,
    tag: "form",
    classes: [moduleId, "composer"],
    window: { title: "ask-for-rolls.composer.title", icon: "fa-solid fa-dice-d10", resizable: true },
    position: { width: 780 },
    form: { handler: Composer.#send, closeOnSubmit: true },
    actions: {
      addSelected: Composer.#addSelected,
      addActor: Composer.#addActor,
      remove: Composer.#remove,
      addRoll: Composer.#addRoll,
      removeRoll: Composer.#removeRoll,
    },
  };

  static override PARTS = {
    participants: { template: `${templates}/composer-participants.hbs` },
    request: { template: `${templates}/composer-request.hbs` },
    footer: { template: "templates/generic/form-footer.hbs" },
  };

  #participants = uniqueByUuid(initialParticipants());
  #rolls = [newRoll()];
  #completion: CompletionRule = "any";
  #options: RequestOptions = {};
  #visibility: OutcomeVisibility = "public";
  #note = "";
  /** The id of the card being edited; absent for a new Roll Request. */
  #card?: string;
  /** The uuids of the Participants the edit started with. */
  #onCard: string[] = [];

  /** Opens a composer filled with a Roll Request: to edit it on its card, or to send it again as a new one. */
  static openWith(request: RollRequest, card?: string): void {
    // One composer per card being edited, and a new one for each duplicate.
    const id = card ? `${composerId}-${card}` : `${composerId}-{id}`;
    const open = foundry.applications.instances.get(id);
    if (open) {
      open.bringToFront();
      return;
    }
    const composer = new Composer({
      id,
      window: { title: card ? "ask-for-rolls.composer.editTitle" : "ask-for-rolls.composer.title" },
    });
    composer.#fill(request, card);
    void composer.render({ force: true });
  }

  #fill(
    { participants, rolls, completion, playersMayChange, skipDialog, visibility, note }: RollRequest,
    card?: string,
  ): void {
    // An actor deleted since cannot be shown. An edit leaves its Participant on the card.
    this.#participants = participants.flatMap(({ uuid }) => {
      const actor = fromUuidSync(uuid);
      return actor instanceof Actor ? [actor] : [];
    });
    this.#rolls = rolls;
    this.#completion = completion;
    this.#options = { playersMayChange, skipDialog };
    this.#visibility = visibility;
    this.#note = note;
    this.#card = card;
    this.#onCard = this.#participants.map((actor) => actor.uuid!);
  }

  override async _prepareContext(): Promise<ApplicationV2.RenderContext & ComposerContext> {
    const count = this.#participants.length;
    const { characteristics, difficultyLabels } = game.wfrp4e.config;
    const edited = this.#card ? game.messages.get(this.#card)?.getFlag(moduleId, "request") : undefined;
    const rollsLocked = edited ? !editable(edited).rolls : false;
    // The settings follow the world's Test Rules, as the system's dialog does.
    const fields = settingFields[worldTestRules()];
    return {
      rootId: this.id,
      participants: this.#participants.map(participantRow),
      rolls: this.#rolls.map((roll, index) => ({
        ...roll,
        number: index + 1,
        removeLabel: game.i18n.format("ask-for-rolls.composer.removeRoll", { number: index + 1 }),
        // Focus starts on the first control the GM can change: a disabled field cannot take it.
        autofocus: index === 0 && !rollsLocked,
        isSkill: roll.kind === "skill",
        settings: fields.map((field) => ({
          field,
          label: game.i18n.localize(`ask-for-rolls.composer.${field}`),
          value: roll[field] ?? 0,
        })),
      })),
      rollsLocked,
      several: this.#rolls.length > 1,
      completion: this.#completion,
      completionChoices: { any: "ask-for-rolls.composer.any", all: "ask-for-rolls.composer.all" },
      options: this.#options,
      note: this.#note,
      kinds: { characteristic: "ask-for-rolls.composer.characteristicTest", skill: "ask-for-rolls.composer.skillTest" },
      characteristics,
      skills: Object.fromEntries((await this.#skills()).map((name) => [name, name])),
      difficulties: difficultyLabels,
      visibilities,
      visibility: this.#visibility,
      buttons: [
        {
          type: "submit",
          cssClass: "bright",
          ...(this.#card
            ? { icon: "fa-solid fa-floppy-disk", label: "ask-for-rolls.composer.save" }
            : {
                icon: "fa-solid fa-paper-plane",
                label: game.i18n.format(`ask-for-rolls.composer.send.${pluralCategory(count)}`, { count }),
              }),
          disabled: count === 0,
        },
      ],
    };
  }

  /** The kind decides a Requested Roll's next field, so changing it redraws the request. */
  override _onChangeForm(formConfig: ApplicationV2.FormConfiguration, event: Event): void {
    super._onChangeForm(formConfig, event);
    if (!(event.target instanceof HTMLSelectElement) || !event.target.name.endsWith(".kind")) return;
    this.#readForm();
    void this.render({ parts: ["request"] });
  }

  async #skills(): Promise<string[]> {
    // `warhammer-lib` 3.5.2 warhammer-lib.js:498-524: the world's skill items and the compendiums' skill entries.
    const found = await warhammer.utility.findAllItems("skill", "", true);
    return skillList({
      // fvtt-types knows none of the system's item types.
      participants: this.#participants.flatMap((actor) =>
        actor.items.filter((item) => (item.type as string) === "skill").map((skill) => skill.name),
      ),
      compendiums: found.map((skill) => skill.name),
      chosen: this.#rolls.flatMap((roll) => (roll.skill ? [roll.skill] : [])),
    });
  }

  override _attachFrameListeners(): void {
    super._attachFrameListeners();
    // Enter in a field submits a form implicitly; a half-composed Roll Request must not reach the table.
    this.element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
    });
    this.element.addEventListener("dragover", (event) => event.preventDefault());
    this.element.addEventListener("drop", (event) => void this.#onDrop(event));
  }

  async #onDrop(event: DragEvent): Promise<void> {
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event) as {
      type?: string;
      uuid?: string;
    };
    if (data.type !== "Actor" || !data.uuid) return;
    const actor = await fromUuid(data.uuid);
    // Compendium actors cannot roll: only world actors and tokens' actors can be Participants.
    if (actor instanceof Actor && !actor.pack) await this.#addParticipants([actor]);
  }

  async #addParticipants(actors: ActorDocument[]): Promise<void> {
    this.#participants = uniqueByUuid([...this.#participants, ...actors]);
    await this.#renderParticipants();
  }

  /** The skill list holds the Participants' skills, so the request is redrawn with them. */
  async #renderParticipants(): Promise<void> {
    this.#readForm();
    await this.render({ parts: ["participants", "request", "footer"] });
  }

  static async #addSelected(this: Composer): Promise<void> {
    const actors = selectedActors();
    if (!actors.length) {
      ui.notifications.info("ask-for-rolls.composer.noSelection", { localize: true });
      return;
    }
    await this.#addParticipants(actors);
  }

  static async #addActor(this: Composer): Promise<void> {
    const options = game.actors
      .filter((actor) => !this.#participants.some((p) => p.uuid === actor.uuid))
      .map((actor) => ({ value: actor.uuid, label: actor.name }));
    const input = createSelectInput({ name: "actor", options, sort: true, autofocus: true });
    const group = createFormGroup({
      label: "ask-for-rolls.composer.actor",
      localize: true,
      input,
      rootId: `${this.id}-add`,
    });
    const data = (await DialogV2.input({
      window: { title: "ask-for-rolls.composer.addActorTitle" },
      content: group.outerHTML,
      ok: { label: "ask-for-rolls.composer.add", icon: "fa-solid fa-plus" },
    })) as { actor?: string } | null;
    const actor = data?.actor ? fromUuidSync(data.actor) : null;
    if (actor instanceof Actor) await this.#addParticipants([actor]);
  }

  static async #remove(this: Composer, _event: PointerEvent, target: HTMLElement): Promise<void> {
    const index = this.#participants.findIndex((p) => p.uuid === target.dataset.uuid);
    this.#participants = this.#participants.filter((p) => p.uuid !== target.dataset.uuid);
    await this.#renderParticipants();
    // The focused button is gone: keep keyboard users in the list rather than dropping focus to the page.
    const removeButtons = this.element.querySelectorAll<HTMLElement>("[data-action=remove]");
    const next = removeButtons[Math.min(index, removeButtons.length - 1)];
    (next ?? this.element.querySelector<HTMLElement>("[data-action=addSelected]"))?.focus();
  }

  static async #addRoll(this: Composer): Promise<void> {
    this.#readForm();
    const roll = newRoll();
    this.#rolls = [...this.#rolls, roll];
    await this.render({ parts: ["request"] });
    this.element.querySelector<HTMLElement>(`[name="rolls.${roll.id}.kind"]`)?.focus();
  }

  static async #removeRoll(this: Composer, _event: PointerEvent, target: HTMLElement): Promise<void> {
    this.#readForm();
    const index = this.#rolls.findIndex((roll) => roll.id === target.dataset.id);
    this.#rolls = this.#rolls.filter((roll) => roll.id !== target.dataset.id);
    await this.render({ parts: ["request"] });
    // As for Participants: keep keyboard users on a Remove button, or else on the Add button.
    const removeButtons = this.element.querySelectorAll<HTMLElement>("[data-action=removeRoll]");
    const next = removeButtons[Math.min(index, removeButtons.length - 1)];
    (next ?? this.element.querySelector<HTMLElement>("[data-action=addRoll]"))?.focus();
  }

  /** Keeps what the GM has entered, since rendering the request part redraws its fields. */
  #readForm(formData = new FormDataExtended(this.element as HTMLFormElement)): ComposerForm {
    const form = foundry.utils.expandObject(formData.object) as ComposerForm;
    const { rolls, completion, visibility, playersMayChange, skipDialog, note } = form;
    this.#rolls = this.#rolls.map((roll) => ({ ...roll, ...rolls?.[roll.id] }));
    if (completion) this.#completion = completion;
    if (visibility) this.#visibility = visibility;
    // A locked option is disabled, so the form leaves it out: it keeps its value.
    this.#options = {
      playersMayChange: playersMayChange ?? this.#options.playersMayChange,
      skipDialog: skipDialog ?? this.#options.skipDialog,
    };
    this.#note = note ?? "";
    return form;
  }

  static async #send(
    this: Composer,
    _event: Event | SubmitEvent,
    _form: HTMLFormElement,
    formData: FormDataExtended,
  ): Promise<void> {
    if (!this.#participants.length) return;
    // Disabled fields are not submitted, so the form holds Requested Rolls only if it let the GM change them.
    const rollsOffered = this.#readForm(formData).rolls !== undefined;
    if (this.#card) {
      this.#save(this.#card, rollsOffered);
      return;
    }
    const request = { participants: this.#participants.map(toParticipant), ...this.#body(), responses: [] };
    await postCard(request, this.#whisper());
  }

  /** Writes the edit to its card. The rules apply only what may still change, so the GM is told what was not saved. */
  #save(card: string, rollsOffered: boolean): void {
    const request = game.messages.get(card)?.getFlag(moduleId, "request");
    const allowed = request && editable(request);
    if (!allowed?.request) {
      ui.notifications.warn("ask-for-rolls.composer.notOpen", { localize: true });
      return;
    }
    if (rollsOffered && !allowed.rolls) ui.notifications.warn("ask-for-rolls.composer.rollsKept", { localize: true });
    const uuids = this.#participants.map((actor) => actor.uuid);
    const edit: RollRequestEdit = {
      ...this.#body(),
      added: this.#participants.filter((actor) => !this.#onCard.includes(actor.uuid!)).map(toParticipant),
      removed: this.#onCard.filter((uuid) => !uuids.includes(uuid)),
    };
    updateCard(card, { type: "rollRequestEdited", edit }, this.#whisper());
  }

  /** What a new Roll Request and an edit share. */
  #body(): Omit<RollRequestEdit, "added" | "removed"> {
    return {
      rolls: this.#rolls,
      completion: this.#completion,
      ...this.#options,
      note: this.#note.trim(),
      visibility: this.#visibility,
    };
  }

  /** Who sees the card. */
  #whisper(): string[] {
    const gms = game.users.filter((user) => user.isGM).map((user) => user.id!);
    const owners = this.#participants.flatMap((actor) => playerOwners(actor).map((user) => user.id!));
    return cardWhisper(this.#visibility, gms, owners);
  }
}

/** An empty characteristic or skill shows the list's first option, and the form then supplies it. */
function newRoll(): RequestedRoll {
  return { id: foundry.utils.randomID(), kind: "characteristic", characteristic: "", difficulty: "challenging" };
}

export function openComposer(): void {
  const open = foundry.applications.instances.get(composerId);
  if (open) open.bringToFront();
  else void new Composer().render({ force: true });
}

function pluralCategory(count: number): Intl.LDMLPluralRule {
  return new Intl.PluralRules(game.i18n.lang).select(count);
}

function participantRow(actor: ActorDocument) {
  const owners = playerOwners(actor).map((user) => user.name);
  return {
    uuid: actor.uuid,
    name: actor.name,
    img: actor.img,
    owners: owners.join(", ") || game.i18n.localize("ask-for-rolls.composer.noOwner"),
    removeLabel: game.i18n.format("ask-for-rolls.composer.remove", { name: actor.name }),
  };
}

function toParticipant(actor: ActorDocument): Participant {
  // World and token actors always have a uuid; only unsaved documents lack one.
  return { uuid: actor.uuid!, name: actor.name, npc: !playerOwners(actor).length };
}

/** The players who own an actor. An actor with none is an NPC. */
export function playerOwners(actor: ActorDocument): User.Implementation[] {
  return game.users.filter((user) => !user.isGM && actor.testUserPermission(user, "OWNER"));
}

/** The selected tokens' actors, or else every player's assigned character. */
function initialParticipants(): ActorDocument[] {
  const selected = selectedActors();
  if (selected.length) return selected;
  return game.users.contents.flatMap((user) => (!user.isGM && user.character ? [user.character] : []));
}

function selectedActors(): ActorDocument[] {
  return canvas?.tokens?.controlled.flatMap((token) => (token.actor ? [token.actor] : [])) ?? [];
}

function uniqueByUuid(actors: ActorDocument[]): ActorDocument[] {
  return [...new Map(actors.map((actor) => [actor.uuid, actor])).values()];
}
