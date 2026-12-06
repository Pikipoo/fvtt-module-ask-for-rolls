import { actorOf, actorsOf, initialParticipants, playerOwners, selectedActors, uniqueByUuid } from "../actors";
import { moduleId } from "../constants";
import { deleteDraft, saveDraft } from "../drafts/drafts";
import { askSelect } from "../dialogs";
import { holdFocus, loopFocus } from "../focus";
import { notify } from "../read-aloud";
import { cardRequest, postCard } from "../roll-request/card-message";
import { describeCheck, rollName, type StatusMark } from "../roll-request/describe";
import { heldItems, snapshot, worldTestRules } from "../roll-request/launcher";
import { updateCard } from "../roll-request/recorder";
import {
  cardWhisper,
  checkRolls,
  editable,
  isAttack,
  isItemTest,
  itemNoun,
  settingFields,
  underRules,
  view,
  type Choices,
  type CompletionRule,
  type ItemKind,
  type ItemTest,
  type NamedItem,
  type OutcomeVisibility,
  type Participant,
  type RequestedRoll,
  type RequestedTest,
  type RollChecks,
  type RollRequest,
  type RollRequestEdit,
  type RollView,
  type RowView,
} from "../roll-request/rules";
import { requestedRoll, rollFields, type RollFields, type RollKind } from "./roll-fields";
import { lookUpSkills, skillOptions } from "./skills";
import ApplicationV2 = foundry.applications.api.ApplicationV2;
import FormDataExtended = foundry.applications.ux.FormDataExtended;

const { HandlebarsApplicationMixin } = foundry.applications.api;

const templates = `modules/${moduleId}/templates`;
const composerId = `${moduleId}-composer`;

type ActorDocument = Actor.Implementation;

type RequestOptions = Pick<RollRequest, "playersMayChange" | "skipDialog" | "allowUntrained">;

const visibilities = {
  public: "ask-for-rolls.visibility.public",
  sealed: "ask-for-rolls.visibility.sealed",
  private: "ask-for-rolls.visibility.private",
  gmOnly: "ask-for-rolls.visibility.gmOnly",
} satisfies Record<OutcomeVisibility, string>;

const kinds = {
  characteristic: "ask-for-rolls.composer.characteristicTest",
  skill: "ask-for-rolls.composer.skillTest",
  weapon: "ask-for-rolls.composer.weaponTest",
  trait: "ask-for-rolls.composer.traitTest",
  cast: "ask-for-rolls.composer.castTest",
  channelling: "ask-for-rolls.composer.channellingTest",
  prayer: "ask-for-rolls.composer.prayerTest",
  dice: "ask-for-rolls.composer.diceRoll",
} satisfies Record<RollKind, string>;

const completionChoices = {
  any: "ask-for-rolls.composer.any",
  all: "ask-for-rolls.composer.all",
} satisfies Record<CompletionRule, string>;

interface ComposerContext {
  /** Prefixes the element ids, since several composers can be open at once. */
  rootId: string;
  participants: ReturnType<typeof participantRow>[];
  rolls: RollContext[];
  /** Set when the card being edited has a Response: its Requested Rolls can no longer change. */
  rollsLocked: boolean;
  several: boolean;
  completion: CompletionRule;
  completionChoices: Record<CompletionRule, string>;
  options: RequestOptions;
  note: string;
  kinds: Record<RollKind, string>;
  difficulties: Record<string, string>;
  visibilities: Record<OutcomeVisibility, string>;
  visibility: OutcomeVisibility;
  buttons: object[];
}

/** A Requested Roll's fieldset: its kind, then the fields of a Dice Roll or of a Test. */
interface RollContext {
  id: string;
  kind: RollKind;
  number: number;
  removeLabel: string;
  autofocus: boolean;
  dice?: { formula: string; label: string; invalid: boolean };
  test?: { choice: ChoiceSelect; difficulty: string; settings: SettingInput[] };
}

/** A number field for one of the GM's settings, such as the modifier. */
interface SettingInput {
  field: string;
  label: string;
  value: number;
}

/** An option of a select drawn by `selectOptions`, in an optgroup when it has a group. */
interface SelectOption {
  value: string;
  label: string;
  group?: string;
}

/**
 * The select of what a Test rolls: its characteristic, its skill, or its item. An item's is "any" item of the kind, the
 * kind of attack for a Weapon Test, or the id of the item the GM names.
 */
interface ChoiceSelect {
  label: string;
  value: string;
  options: SelectOption[];
}

/** The composer's form, once its `rolls.<id>.<field>` names are expanded. */
interface ComposerForm extends RequestOptions {
  rolls?: Record<string, RollForm>;
  completion?: CompletionRule;
  visibility?: OutcomeVisibility;
  note?: string;
}

/** A Requested Roll's fields in the form, with the value of its select of what a Test rolls (`ChoiceSelect`). */
type RollForm = Partial<RollFields> & { choice?: string };

/** The GM's window for composing a Roll Request: Participants on the left, the request on the right. */
export class Composer extends HandlebarsApplicationMixin(ApplicationV2) {
  static override DEFAULT_OPTIONS = {
    id: composerId,
    tag: "form",
    classes: [moduleId, "composer"],
    window: {
      title: "ask-for-rolls.composer.title",
      icon: "fa-solid fa-dice-d10",
      resizable: true,
      contentClasses: ["standard-form"],
    },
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
    // Every change redraws the Participants' marks, so the list keeps its scroll position.
    participants: {
      template: `${templates}/composer-participants.hbs`,
      templates: [`${templates}/partials/_participant.hbs`, `${templates}/partials/_status-mark.hbs`],
      scrollable: [".participant-list"],
    },
    request: {
      template: `${templates}/composer-request.hbs`,
      templates: [`${templates}/partials/_dice-fields.hbs`, `${templates}/partials/_test-fields.hbs`],
    },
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
  /** The id of the Draft opened: Save as Draft updates it, and Send removes it. */
  #draft?: string;
  /** Gives the focus back to what opened the composer, once it closes. */
  #giveFocusBack = holdFocus();

  /**
   * Opens the composer for a new Roll Request on the GM's last choices, or brings it to the front. Its Participants are
   * `actors`, from the token HUD, else the selected tokens' actors, else every player's character. The token HUD's
   * actors join an open composer's Participants.
   */
  static open(actors?: ActorDocument[]): void {
    const open = foundry.applications.instances.get(composerId);
    if (open instanceof Composer) {
      open.#bringBack();
      if (actors) void open.#addParticipants(actors);
      return;
    }
    const composer = new Composer();
    const last = game.settings.get(moduleId, "choices");
    if (last) composer.#choose(last);
    if (actors) composer.#participants = uniqueByUuid(actors);
    void composer.render({ force: true });
  }

  /**
   * Opens a composer filled with a Roll Request: to edit it on its card, to send or keep a Draft, or to send it again
   * as a new one.
   */
  static openWith(request: RollRequest, { card, draft }: { card?: string; draft?: string } = {}): void {
    // One composer per card or Draft, and a new one for each duplicate.
    const id = card ? `${composerId}-${card}` : draft ? `${composerId}-draft-${draft}` : `${composerId}-{id}`;
    const open = foundry.applications.instances.get(id);
    if (open instanceof Composer) {
      open.#bringBack();
      return;
    }
    const title = card ? "editTitle" : draft ? "draftTitle" : "title";
    const composer = new Composer({ id, window: { title: `ask-for-rolls.composer.${title}` } });
    composer.#fill(request, card);
    composer.#draft = draft;
    void composer.render({ force: true });
  }

  /**
   * Brings the composer to the front with the focus in it, as on its first render: keyboard users can't reach it with
   * Tab from the canvas. Autofocus works on the first render only (Foundry 14.371 application.mjs:1813).
   */
  #bringBack(): void {
    this.bringToFront();
    this.element.querySelector<HTMLElement>("[autofocus]")?.focus();
  }

  /**
   * Sends a Roll Request as a composer filled with it would, checking its Participants' actors as they are now. False,
   * with a warning, when none of them is left to send it to.
   */
  static async send(request: RollRequest): Promise<boolean> {
    const composer = new Composer();
    composer.#fill(request);
    if (!composer.#participants.length) {
      // As an edit whose card closed meanwhile: the window drew the Draft before its actors were deleted.
      notify("warn", "ask-for-rolls.manager.cannotSend", { localize: true });
      return false;
    }
    await postCard(await composer.#request(), composer.#whisper());
    return true;
  }

  #fill(request: RollRequest, card?: string): void {
    // An edit leaves a Participant whose actor was deleted on the card.
    this.#participants = actorsOf(request.participants);
    this.#choose(request);
    this.#card = card;
    this.#onCard = this.#participants.map((actor) => actor.uuid!);
  }

  /** Everything but the Participants, as `#choices` gives them back. The settings follow the world's Test Rules. */
  #choose({ rolls, completion, playersMayChange, skipDialog, allowUntrained, visibility, note }: Choices): void {
    this.#rolls = rolls.map((roll) => rollFields(underRules(roll, worldTestRules())));
    this.#completion = completion;
    this.#options = { playersMayChange, skipDialog, allowUntrained };
    this.#visibility = visibility;
    this.#note = note;
  }

  override async _prepareContext(): Promise<ApplicationV2.RenderContext & ComposerContext> {
    const edited = this.#card ? cardRequest(this.#card) : undefined;
    const rollsLocked = edited ? !editable(edited).rolls : false;
    const skills = await this.#skills();
    // A Skill Test shows the list's first skill until the GM picks another; the form then submits it.
    const request = await this.#request(this.#rolls.map((roll) => withSkill(roll, skills[0])));
    // Each Participant's marks are those of its row on the card a GM would see once it is sent.
    const { rows } = view(request, { isGM: true }, {});
    return {
      rootId: this.id,
      participants: this.#participants.map((actor) =>
        participantRow(actor, rows.find((row) => row.uuid === actor.uuid)),
      ),
      // Focus starts on the first control the GM can change: a disabled field cannot take it.
      rolls: request.rolls.map((roll, index) =>
        this.#rollContext(roll, index + 1, { autofocus: !rollsLocked, skills }),
      ),
      rollsLocked,
      several: request.rolls.length > 1,
      completion: this.#completion,
      completionChoices,
      options: this.#options,
      note: this.#note,
      kinds,
      difficulties: game.wfrp4e.config.difficultyLabels,
      visibilities,
      visibility: this.#visibility,
      buttons: footerButtons(this.#participants.length, !!this.#card),
    };
  }

  /** A Requested Roll's fieldset. Only the first one's kind may take the focus. */
  #rollContext(
    roll: RequestedRoll,
    number: number,
    { autofocus, skills }: { autofocus: boolean; skills: string[] },
  ): RollContext {
    const shared: RollContext = {
      id: roll.id,
      kind: roll.kind ?? "characteristic",
      number,
      removeLabel: game.i18n.format("ask-for-rolls.composer.removeRoll", { number }),
      autofocus: autofocus && number === 1,
    };
    if (roll.kind === "dice") {
      const { formula, label = "" } = roll;
      return { ...shared, dice: { formula, label, invalid: !validFormula(roll) } };
    }
    // The settings follow the world's Test Rules, as the system's dialog does.
    const settings = settingFields[worldTestRules()].map((field) => ({
      field,
      label: game.i18n.localize(`ask-for-rolls.composer.${field}`),
      value: roll[field] ?? 0,
    }));
    return { ...shared, test: { choice: this.#choiceSelect(roll, skills), difficulty: roll.difficulty, settings } };
  }

  /**
   * The Participants' marks follow every change. A Requested Roll's kind also decides its next fields, and a Dice
   * Roll's formula whether it shows an error.
   */
  override _onChangeForm(formConfig: ApplicationV2.FormConfiguration, event: Event): void {
    super._onChangeForm(formConfig, event);
    this.#readForm();
    const { target } = event;
    if (target instanceof HTMLInputElement && target.name.endsWith(".formula")) markFormula(target);
    const kind = target instanceof HTMLSelectElement && target.name.endsWith(".kind");
    void this.render({ parts: kind ? ["participants", "request"] : ["participants"] });
  }

  /** The select of what a Test rolls: the characteristics, the skills, or the items of its kind. */
  #choiceSelect(roll: RequestedTest, skills: string[]): ChoiceSelect {
    if (isItemTest(roll)) return this.#itemSelect(roll);
    if (roll.kind === "skill") {
      const options = skills.map((name) => ({ value: name, label: name }));
      return { label: "ask-for-rolls.composer.skill", value: roll.skill, options };
    }
    const options = Object.entries(game.wfrp4e.config.characteristics).map(([value, label]) => ({ value, label }));
    return { label: "ask-for-rolls.composer.characteristic", value: roll.characteristic, options };
  }

  #skills(): Promise<string[]> {
    return skillOptions(this.#participants, this.#rolls.flatMap((roll) => (roll.skill ? [roll.skill] : [])));
  }

  /** The item select: any item of the kind, or an attack of either kind, then the items the GM may name. */
  #itemSelect(roll: ItemTest): ChoiceSelect {
    const { kind } = roll;
    const noun = itemNoun(kind, worldTestRules());
    const any =
      kind === "weapon"
        ? [
            { value: "melee", label: game.i18n.localize("ask-for-rolls.composer.anyMelee") },
            { value: "ranged", label: game.i18n.localize("ask-for-rolls.composer.anyRanged") },
          ]
        : [{ value: "any", label: game.i18n.localize(`ask-for-rolls.item.any.${noun}`) }];
    const group = game.i18n.localize(`ask-for-rolls.item.only.${noun}`);
    return {
      label: `ask-for-rolls.item.${noun}`,
      value: roll.item?.id ?? roll.attack ?? "any",
      options: [...any, ...this.#namedItems(roll, kind).map(({ id, name }) => ({ value: id, label: name, group }))],
    };
  }

  /**
   * The items the GM may name: those a single Participant has of the kind (`heldItems`). An item already named stays on
   * offer, so that adding a Participant never changes the Requested Roll: the others are marked if they don't have it.
   */
  #namedItems({ item }: { item?: NamedItem }, kind: ItemKind): NamedItem[] {
    const [only, ...others] = this.#participants;
    const offered = only && !others.length ? heldItems(only, kind) : [];
    return item && !offered.some(({ id }) => id === item.id) ? [...offered, item] : offered;
  }

  /** The Roll Request as the composer would send it. */
  async #request(rolls = this.#rolls): Promise<RollRequest> {
    const choices = this.#choices(rolls);
    return { participants: await this.#checkedParticipants(choices.rolls), ...choices, responses: [] };
  }

  /** The Participants, each checked against the Requested Rolls. */
  async #checkedParticipants(rolls: RequestedRoll[]): Promise<Participant[]> {
    const skills = await lookUpSkills(rolls);
    return this.#participants.map((actor) => toParticipant(actor, checkRolls(rolls, snapshot(actor), skills)));
  }

  override _onClose(...args: Parameters<ApplicationV2["_onClose"]>): void {
    super._onClose(...args);
    this.#giveFocusBack();
  }

  override _attachFrameListeners(): void {
    super._attachFrameListeners();
    loopFocus(this.element);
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
      notify("info", "ask-for-rolls.composer.noSelection", { localize: true });
      return;
    }
    await this.#addParticipants(actors);
  }

  static async #addActor(this: Composer): Promise<void> {
    const options = game.actors
      .filter((actor) => !this.#participants.some((p) => p.uuid === actor.uuid))
      .map((actor) => ({ value: actor.uuid, label: actor.name }));
    const uuid = await askSelect({
      title: "ask-for-rolls.composer.addActorTitle",
      label: "ask-for-rolls.composer.actor",
      options,
      ok: { label: "ask-for-rolls.composer.add", icon: "fa-solid fa-plus" },
      sort: true,
    });
    const actor = uuid ? actorOf(uuid) : null;
    if (actor) await this.#addParticipants([actor]);
  }

  static async #remove(this: Composer, _event: PointerEvent, target: HTMLElement): Promise<void> {
    const index = this.#participants.findIndex((p) => p.uuid === target.dataset.uuid);
    this.#participants = this.#participants.filter((p) => p.uuid !== target.dataset.uuid);
    await this.#renderParticipants();
    this.#focusAfterRemove("remove", index, "addSelected");
  }

  static async #addRoll(this: Composer): Promise<void> {
    this.#readForm();
    const roll = newRoll();
    this.#rolls = [...this.#rolls, roll];
    await this.render({ parts: ["participants", "request"] });
    this.element.querySelector<HTMLElement>(`[name="rolls.${roll.id}.kind"]`)?.focus();
  }

  static async #removeRoll(this: Composer, _event: PointerEvent, target: HTMLElement): Promise<void> {
    this.#readForm();
    const index = this.#rolls.findIndex((roll) => roll.id === target.dataset.id);
    this.#rolls = this.#rolls.filter((roll) => roll.id !== target.dataset.id);
    await this.render({ parts: ["participants", "request"] });
    this.#focusAfterRemove("removeRoll", index, "addRoll");
  }

  /**
   * The focused Remove button is gone: keep keyboard users on the one that took its place, or else on the last, or else
   * on the Add button, rather than dropping the focus to the page.
   */
  #focusAfterRemove(action: string, index: number, add: string): void {
    const removeButtons = this.element.querySelectorAll<HTMLElement>(`[data-action=${action}]`);
    const next = removeButtons[Math.min(index, removeButtons.length - 1)];
    (next ?? this.element.querySelector<HTMLElement>(`[data-action=${add}]`))?.focus();
  }

  /** Keeps what the GM has entered, since rendering the request part redraws its fields. */
  #readForm(formData = new FormDataExtended(this.element as HTMLFormElement)): ComposerForm {
    const form = foundry.utils.expandObject(formData.object) as ComposerForm;
    const { rolls, completion, visibility, playersMayChange, skipDialog, allowUntrained, note } = form;
    this.#rolls = this.#rolls.map((roll) => this.#readRoll(roll, rolls?.[roll.id]));
    if (completion) this.#completion = completion;
    if (visibility) this.#visibility = visibility;
    // A locked option is disabled, so the form leaves it out: it keeps its value.
    this.#options = {
      playersMayChange: playersMayChange ?? this.#options.playersMayChange,
      skipDialog: skipDialog ?? this.#options.skipDialog,
      allowUntrained: allowUntrained ?? this.#options.allowUntrained,
    };
    this.#note = note ?? "";
    return form;
  }

  /**
   * A Requested Roll as the form has it. The select of a Test names its characteristic, its skill or its item: a named
   * item replaces the attack or "any", and they replace the named item. A new kind starts on its first choice: the
   * select still holds the last kind's.
   */
  #readRoll(roll: RollFields, { choice, ...fields }: RollForm = {}): RollFields {
    const read = { ...roll, ...fields };
    if (choice === undefined || read.kind !== roll.kind || read.kind === "dice") return read;
    if (read.kind === "characteristic") return { ...read, characteristic: choice };
    if (read.kind === "skill") return { ...read, skill: choice };
    const { attack, item, ...rest } = read;
    const named = this.#namedItems(roll, read.kind).find(({ id }) => id === choice);
    if (named) return { ...rest, item: named };
    return read.kind === "weapon" && isAttack(choice) ? { ...rest, attack: choice } : rest;
  }

  static async #send(
    this: Composer,
    event: Event | SubmitEvent,
    _form: HTMLFormElement,
    formData: FormDataExtended,
  ): Promise<void> {
    const toDraft = event instanceof SubmitEvent && event.submitter?.getAttribute("name") === "draft";
    // A Draft may wait for its Participants to be chosen.
    if (!toDraft && !this.#participants.length) return;
    // Disabled fields are not submitted, so the form holds Requested Rolls only if it let the GM change them.
    const rollsOffered = this.#readForm(formData).rolls !== undefined;
    this.#refuseInvalidFormula();
    if (toDraft) return this.#saveDraft();
    if (this.#card) return this.#save(this.#card, rollsOffered);
    await this.#post();
  }

  /**
   * Refuses a Dice Roll whose formula Foundry can't roll. The error keeps the composer open and shows as a notification
   * (application.mjs:2159-2175).
   */
  #refuseInvalidFormula(): void {
    const invalid = this.#choices().rolls.findIndex((roll) => !validFormula(roll));
    if (invalid === -1) return;
    // Keyboard and screen reader users are taken to the formula, whose error describes it (aria-describedby).
    this.element.querySelector<HTMLElement>(`[name="rolls.${this.#rolls[invalid]!.id}.formula"]`)?.focus();
    throw new Error(game.i18n.format("ask-for-rolls.composer.formulaRefused", { number: invalid + 1 }));
  }

  async #saveDraft(): Promise<void> {
    // Once saved, the composer holds that Draft, so a second click updates it rather than saving a copy.
    this.#draft ??= foundry.utils.randomID();
    await saveDraft({ id: this.#draft, request: await this.#request() });
    notify("info", "ask-for-rolls.composer.draftSaved", { localize: true });
  }

  /** Posts the card, remembers the choices for the next Roll Request, and removes the Draft it was. */
  async #post(): Promise<void> {
    await postCard(await this.#request(), this.#whisper());
    // Not awaited: the card is out, and a failure here must not keep the composer open to send it twice.
    void game.settings.set(moduleId, "choices", this.#choices());
    if (this.#draft) await deleteDraft(this.#draft);
  }

  /** Writes the edit to its card. The rules apply only what may still change, so the GM is told what was not saved. */
  async #save(card: string, rollsOffered: boolean): Promise<void> {
    const request = cardRequest(card);
    const allowed = request && editable(request);
    if (!request || !allowed?.request) {
      notify("warn", "ask-for-rolls.composer.notOpen", { localize: true });
      return;
    }
    if (rollsOffered && !allowed.rolls) {
      notify("warn", "ask-for-rolls.composer.rollsKept", { localize: true });
    }
    const choices = this.#choices();
    // Checked against the Requested Rolls the card keeps, which are not the composer's once a Response exists.
    const participants = await this.#checkedParticipants(allowed.rolls ? choices.rolls : request.rolls);
    const edit: RollRequestEdit = {
      ...choices,
      added: participants.filter((p) => !this.#onCard.includes(p.uuid)),
      removed: this.#onCard.filter((uuid) => !participants.some((p) => p.uuid === uuid)),
      checks: Object.fromEntries(participants.map((p) => [p.uuid, p.checks ?? {}])),
    };
    updateCard(card, { type: "rollRequestEdited", edit }, this.#whisper());
  }

  /** What a new Roll Request and an edit share: everything but the Participants. */
  #choices(rolls = this.#rolls): Choices {
    return {
      rolls: rolls.map(requestedRoll),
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

/** An empty characteristic shows the list's first option, and the form then supplies it. */
function newRoll(): RollFields {
  return { id: foundry.utils.randomID(), kind: "characteristic", difficulty: "challenging" };
}

function withSkill(roll: RollFields, skill: string | undefined): RollFields {
  return roll.kind === "skill" && !roll.skill ? { ...roll, skill } : roll;
}

/** A Dice Roll's formula must be one Foundry can roll. A Test has none. */
function validFormula(roll: RequestedRoll): boolean {
  return roll.kind !== "dice" || Roll.validate(roll.formula);
}

/** Save as Draft, which only a Roll Request not yet sent has, and Send, or Save for an edit. */
function footerButtons(count: number, editing: boolean): object[] {
  const send = editing
    ? { icon: "fa-solid fa-floppy-disk", label: "ask-for-rolls.composer.save" }
    : {
        icon: "fa-solid fa-paper-plane",
        label: game.i18n.format(`ask-for-rolls.composer.send.${pluralCategory(count)}`, { count }),
      };
  return [
    // An edit is saved to its card, so it can't be kept as a Draft.
    {
      type: "submit",
      name: "draft",
      icon: "fa-solid fa-file-pen",
      label: "ask-for-rolls.composer.saveDraft",
      hidden: editing,
    },
    { type: "submit", cssClass: "bright", ...send, disabled: count === 0 },
  ];
}

/**
 * Marks a formula invalid or not in place, which shows or hides its error (style.scss). A redraw would replace the
 * field while it loses focus: the focus would drop to the page, and a click on the next control would be lost.
 */
function markFormula(input: HTMLInputElement): void {
  const error = document.getElementById(`${input.id}-error`);
  if (!error) return;
  if (Roll.validate(input.value)) {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  } else {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
  }
}

function pluralCategory(count: number): Intl.LDMLPluralRule {
  return new Intl.PluralRules(game.i18n.lang).select(count);
}

/** A Participant in the list, with the marks of its row on the card: the rolls it can't make as asked. */
function participantRow(actor: ActorDocument, row?: RowView) {
  const owners = playerOwners(actor).map((user) => user.name);
  return {
    uuid: actor.uuid,
    name: actor.name,
    img: actor.img,
    owners: owners.join(", ") || game.i18n.localize("ask-for-rolls.composer.noOwner"),
    removeLabel: game.i18n.format("ask-for-rolls.composer.remove", { name: actor.name }),
    marks: [...(row?.rolls.flatMap((entry) => checkMark(entry) ?? []) ?? []), ...startsExcused(row)],
  };
}

/** A Participant that can't make what the Completion Rule asks of it starts Excused. */
function startsExcused(row?: RowView): StatusMark[] {
  if (row?.status !== "excused") return [];
  const text = game.i18n.localize("ask-for-rolls.composer.startsExcused");
  return [{ text, icon: "fa-solid fa-user-slash", cssClass: "check status-excused" }];
}

/** The card's mark, named after its Requested Roll: "Lore (Magic): Untrained, rolls Int". */
function checkMark(entry: RollView): StatusMark | undefined {
  const mark = describeCheck(entry);
  if (!mark) return undefined;
  return { ...mark, text: game.i18n.format("ask-for-rolls.composer.check", { test: rollName(entry.roll), check: mark.text }) };
}

function toParticipant(actor: ActorDocument, checks: RollChecks): Participant {
  // World and token actors always have a uuid; only unsaved documents lack one.
  return { uuid: actor.uuid!, name: actor.name, npc: !playerOwners(actor).length, checks };
}
