import { moduleId } from "../constants";
import { deleteDraft, saveDraft } from "../drafts/drafts";
import { askModal, holdFocus, loopFocus } from "../focus";
import { readAloud } from "../read-aloud";
import { describeCheck, postCard, rollName, type CheckMark } from "../roll-request/card";
import { heldItems, snapshot, worldTestRules } from "../roll-request/launcher";
import { updateCard } from "../roll-request/recorder";
import {
  cardWhisper,
  checkRolls,
  editable,
  hudTokens,
  isItemKind,
  itemNoun,
  settingFields,
  skillList,
  underRules,
  view,
  type Attack,
  type Choices,
  type CompletionRule,
  type ItemKind,
  type NamedItem,
  type OutcomeVisibility,
  type Participant,
  type RequestedRoll,
  type RollChecks,
  type RollRequest,
  type RollRequestEdit,
  type RollView,
  type RowView,
  type SkillLookup,
} from "../roll-request/rules";
import ApplicationV2 = foundry.applications.api.ApplicationV2;
import FormDataExtended = foundry.applications.ux.FormDataExtended;

const { HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const { createFormGroup, createSelectInput } = foundry.applications.fields;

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

interface ComposerContext {
  /** Prefixes the element ids, since several composers can be open at once. */
  rootId: string;
  participants: ReturnType<typeof participantRow>[];
  rolls: (RequestedRoll & {
    number: number;
    removeLabel: string;
    autofocus: boolean;
    isSkill: boolean;
    /** For a Test of an item. */
    itemSelect?: ItemSelect;
    isDice: boolean;
    formulaInvalid: boolean;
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

/** An option of a select drawn by `selectOptions`, in an optgroup when it has a group. */
interface SelectOption {
  value: string;
  label: string;
  group?: string;
}

/**
 * The select of a Test of an item. Its value is "any" item of the kind, the kind of attack for a Weapon Test, or the
 * id of the item the GM names.
 */
interface ItemSelect {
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

/** A Requested Roll's fields in the form, with the value of its item select (`ItemSelect`). */
type RollForm = Partial<RequestedRoll> & { choice?: string };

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
    // Every change redraws the Participants' marks, so the list keeps its scroll position.
    participants: { template: `${templates}/composer-participants.hbs`, scrollable: [".participant-list"] },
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
      readAloud(ui.notifications.warn("ask-for-rolls.manager.cannotSend", { localize: true }));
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

  /** Everything but the Participants, as `#body` gives them back. The settings follow the world's Test Rules. */
  #choose({ rolls, completion, playersMayChange, skipDialog, allowUntrained, visibility, note }: Choices): void {
    this.#rolls = rolls.map((roll) => underRules(roll, worldTestRules()));
    this.#completion = completion;
    this.#options = { playersMayChange, skipDialog, allowUntrained };
    this.#visibility = visibility;
    this.#note = note;
  }

  override async _prepareContext(): Promise<ApplicationV2.RenderContext & ComposerContext> {
    const count = this.#participants.length;
    const { characteristics, difficultyLabels } = game.wfrp4e.config;
    const edited = this.#card ? game.messages.get(this.#card)?.getFlag(moduleId, "request") : undefined;
    const rollsLocked = edited ? !editable(edited).rolls : false;
    // The settings follow the world's Test Rules, as the system's dialog does.
    const fields = settingFields[worldTestRules()];
    const skills = await this.#skills();
    // A Skill Test shows the list's first skill, and a Weapon Test a melee attack, until the GM picks another; the form
    // then submits it.
    this.#rolls = this.#rolls.map((roll) => {
      if (roll.kind === "skill" && !roll.skill) return { ...roll, skill: skills[0] };
      if (roll.kind === "weapon" && !roll.attack && !roll.item) return { ...roll, attack: "melee" };
      return roll;
    });
    // Each Participant's marks are those of its row on the card a GM would see once it is sent.
    const { rows } = view(await this.#request(), { isGM: true, owned: [] }, {});
    return {
      rootId: this.id,
      participants: this.#participants.map((actor) => participantRow(actor, rows.find((row) => row.uuid === actor.uuid))),
      rolls: this.#rolls.map((roll, index) => ({
        ...roll,
        number: index + 1,
        removeLabel: game.i18n.format("ask-for-rolls.composer.removeRoll", { number: index + 1 }),
        // Focus starts on the first control the GM can change: a disabled field cannot take it.
        autofocus: index === 0 && !rollsLocked,
        isSkill: roll.kind === "skill",
        itemSelect: isItemKind(roll.kind) ? this.#itemSelect(roll, roll.kind) : undefined,
        isDice: roll.kind === "dice",
        formula: roll.formula ?? defaultFormula,
        formulaInvalid: !validFormula(roll),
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
      kinds: {
        characteristic: "ask-for-rolls.composer.characteristicTest",
        skill: "ask-for-rolls.composer.skillTest",
        weapon: "ask-for-rolls.composer.weaponTest",
        trait: "ask-for-rolls.composer.traitTest",
        cast: "ask-for-rolls.composer.castTest",
        channelling: "ask-for-rolls.composer.channellingTest",
        prayer: "ask-for-rolls.composer.prayerTest",
        dice: "ask-for-rolls.composer.diceRoll",
      },
      characteristics,
      skills: Object.fromEntries(skills.map((name) => [name, name])),
      difficulties: difficultyLabels,
      visibilities,
      visibility: this.#visibility,
      buttons: [
        {
          type: "submit",
          name: "draft",
          icon: "fa-solid fa-file-pen",
          label: "ask-for-rolls.composer.saveDraft",
          // An edit is saved to its card, so only a Roll Request not yet sent can be kept as a Draft.
          hidden: !!this.#card,
        },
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

  async #skills(): Promise<string[]> {
    // `warhammer-lib` 3.5.2 warhammer-lib.js:498-524: the world's skill items and the compendiums' skill entries.
    const found = await warhammer.utility.findAllItems("skill", "", true);
    return skillList({
      participants: this.#participants.flatMap((actor) => snapshot(actor).skills),
      compendiums: found.map((skill) => skill.name),
      chosen: this.#rolls.flatMap((roll) => (roll.skill ? [roll.skill] : [])),
    });
  }

  /** The item select: any item of the kind, or an attack of either kind, then the items the GM may name. */
  #itemSelect(roll: RequestedRoll, kind: ItemKind): ItemSelect {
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
  #namedItems({ item }: RequestedRoll, kind: ItemKind): NamedItem[] {
    const [only, ...others] = this.#participants;
    const offered = only && !others.length ? heldItems(only, kind) : [];
    return item && !offered.some(({ id }) => id === item.id) ? [...offered, item] : offered;
  }

  /** The Roll Request as the composer would send it. */
  async #request(): Promise<RollRequest> {
    return { participants: await this.#checkedParticipants(this.#rolls), ...this.#body(), responses: [] };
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
      readAloud(ui.notifications.info("ask-for-rolls.composer.noSelection", { localize: true }));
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
    const data = (await askModal((options) =>
      DialogV2.input({
        ...options,
        window: { title: "ask-for-rolls.composer.addActorTitle" },
        content: group.outerHTML,
        ok: { label: "ask-for-rolls.composer.add", icon: "fa-solid fa-plus" },
      }),
    )) as { actor?: string } | null;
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
    await this.render({ parts: ["participants", "request"] });
    this.element.querySelector<HTMLElement>(`[name="rolls.${roll.id}.kind"]`)?.focus();
  }

  static async #removeRoll(this: Composer, _event: PointerEvent, target: HTMLElement): Promise<void> {
    this.#readForm();
    const index = this.#rolls.findIndex((roll) => roll.id === target.dataset.id);
    this.#rolls = this.#rolls.filter((roll) => roll.id !== target.dataset.id);
    await this.render({ parts: ["participants", "request"] });
    // As for Participants: keep keyboard users on a Remove button, or else on the Add button.
    const removeButtons = this.element.querySelectorAll<HTMLElement>("[data-action=removeRoll]");
    const next = removeButtons[Math.min(index, removeButtons.length - 1)];
    (next ?? this.element.querySelector<HTMLElement>("[data-action=addRoll]"))?.focus();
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
   * A Requested Roll as the form has it. A named item replaces the attack or "any", and they replace the named item. A
   * new kind starts on its first choice: the item select still holds the last kind's.
   */
  #readRoll(roll: RequestedRoll, { choice, ...fields }: RollForm = {}): RequestedRoll {
    const read = { ...roll, ...fields };
    if (choice === undefined) return read;
    const { attack, item, ...rest } = read;
    if (rest.kind !== roll.kind || !isItemKind(rest.kind)) return rest;
    const named = this.#namedItems(roll, rest.kind).find(({ id }) => id === choice);
    if (named) return { ...rest, item: named };
    return rest.kind === "weapon" ? { ...rest, attack: choice as Attack } : rest;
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
    // A thrown error keeps the composer open and shows as a notification (application.mjs:2159-2175).
    const invalid = this.#rolls.findIndex((roll) => !validFormula(roll));
    if (invalid !== -1) {
      // Keyboard and screen reader users are taken to the formula, whose error describes it (aria-describedby).
      this.element.querySelector<HTMLElement>(`[name="rolls.${this.#rolls[invalid]!.id}.formula"]`)?.focus();
      throw new Error(game.i18n.format("ask-for-rolls.composer.formulaRefused", { number: invalid + 1 }));
    }
    if (toDraft) {
      // Once saved, the composer holds that Draft, so a second click updates it rather than saving a copy.
      this.#draft ??= foundry.utils.randomID();
      await saveDraft({ id: this.#draft, request: await this.#request() });
      readAloud(ui.notifications.info("ask-for-rolls.composer.draftSaved", { localize: true }));
      return;
    }
    if (this.#card) {
      await this.#save(this.#card, rollsOffered);
      return;
    }
    await postCard(await this.#request(), this.#whisper());
    // Not awaited: the card is out, and a failure here must not keep the composer open to send it twice.
    void game.settings.set(moduleId, "choices", this.#body());
    if (this.#draft) await deleteDraft(this.#draft);
  }

  /** Writes the edit to its card. The rules apply only what may still change, so the GM is told what was not saved. */
  async #save(card: string, rollsOffered: boolean): Promise<void> {
    const request = game.messages.get(card)?.getFlag(moduleId, "request");
    const allowed = request && editable(request);
    if (!request || !allowed?.request) {
      readAloud(ui.notifications.warn("ask-for-rolls.composer.notOpen", { localize: true }));
      return;
    }
    if (rollsOffered && !allowed.rolls) {
      readAloud(ui.notifications.warn("ask-for-rolls.composer.rollsKept", { localize: true }));
    }
    // Checked against the Requested Rolls the card keeps, which are not the composer's once a Response exists.
    const participants = await this.#checkedParticipants(allowed.rolls ? this.#rolls : request.rolls);
    const edit: RollRequestEdit = {
      ...this.#body(),
      added: participants.filter((p) => !this.#onCard.includes(p.uuid)),
      removed: this.#onCard.filter((uuid) => !participants.some((p) => p.uuid === uuid)),
      checks: Object.fromEntries(participants.map((p) => [p.uuid, p.checks ?? {}])),
    };
    updateCard(card, { type: "rollRequestEdited", edit }, this.#whisper());
  }

  /** What a new Roll Request and an edit share. */
  #body(): Choices {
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

/** A Dice Roll starts on this formula, so that choosing it never shows an error. */
const defaultFormula = "1d10";

/** A Dice Roll's formula must be one Foundry can roll. A Test has none. */
function validFormula({ kind, formula = defaultFormula }: RequestedRoll): boolean {
  return kind !== "dice" || Roll.validate(formula);
}

/**
 * Shows or hides a formula's error in place. A redraw would replace the field while it loses focus: the focus would
 * drop to the page, and a click on the next control would be lost.
 */
function markFormula(input: HTMLInputElement): void {
  const error = document.getElementById(`${input.id}-error`);
  if (!error) return;
  error.hidden = Roll.validate(input.value);
  if (error.hidden) {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  } else {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
  }
}

/** Adds "Ask for Rolls" to a GM's token HUD. The HUD draws itself again each time it binds to a token. */
export function addHudButton(hud: foundry.applications.hud.TokenHUD, html: HTMLElement): void {
  const token = hud.object;
  if (!game.user.isGM || !token) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "control-icon";
  button.ariaLabel = game.i18n.localize("ask-for-rolls.composer.open");
  // As on the HUD's own buttons, an empty tooltip shows the label (Foundry 14.371 tooltip-manager.mjs:139, 261).
  button.dataset.tooltip = "";
  button.innerHTML = `<i class="fa-solid fa-dice-d10" inert></i>`;
  // Right-clicking a token to open its HUD selects it, or keeps it among the selected (token.mjs:4666-4676, 4888-4891).
  button.addEventListener("click", () => {
    const tokens = hudTokens(token, canvas?.tokens?.controlled ?? []);
    Composer.open(tokens.flatMap(({ actor }) => (actor ? [actor] : [])));
  });
  html.querySelector(".col.left")?.append(button);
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
    checks: row?.rolls.flatMap((entry) => checkMark(entry) ?? []) ?? [],
    startsExcused: row?.status === "excused",
  };
}

/** The card's mark, named after its Requested Roll: "Lore (Magic): Untrained, rolls Int". */
function checkMark(entry: RollView): CheckMark | undefined {
  const mark = describeCheck(entry);
  if (!mark) return undefined;
  return { ...mark, text: game.i18n.format("ask-for-rolls.composer.check", { test: rollName(entry.roll), check: mark.text }) };
}

/** The actors of the Participants that a composer can show and send to: an actor deleted since is left out. */
export function actorsOf(participants: readonly Participant[]): ActorDocument[] {
  return participants.flatMap(({ uuid }) => {
    const actor = fromUuidSync(uuid);
    return actor instanceof Actor ? [actor] : [];
  });
}

function toParticipant(actor: ActorDocument, checks: RollChecks): Participant {
  // World and token actors always have a uuid; only unsaved documents lack one.
  return { uuid: actor.uuid!, name: actor.name, npc: !playerOwners(actor).length, checks };
}

/** The skills the Requested Rolls ask for, as the system finds them for an actor that lacks one. */
async function lookUpSkills(rolls: readonly RequestedRoll[]): Promise<SkillLookup> {
  const names = new Set(rolls.flatMap((roll) => (roll.kind === "skill" && roll.skill ? [roll.skill] : [])));
  return Object.fromEntries(await Promise.all([...names].map(async (name) => [name, await findSkill(name)])));
}

/** As the skill dialogs find a skill the actor lacks (`wfrp4e` 10.2.1 wfrp4e.js:20675-20689, 19350-19364). */
async function findSkill(name: string): Promise<SkillLookup[string]> {
  try {
    const { system } = await game.wfrp4e.utility.findSkill(name);
    return { advanced: system.advanced.value === "adv", characteristic: system.characteristic.value };
  } catch {
    // It throws when no skill has the name, even without its specialisation.
    return null;
  }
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
