import type { Participant } from "./roll-request/rules";

/** A Participant's actor, or null once it is deleted. */
export function actorOf(uuid: string): Actor.Stored | null {
  const actor = fromUuidSync(uuid);
  // A uuid names a stored document, which fvtt-types can't tell from the class.
  return actor instanceof Actor ? (actor as Actor.Stored) : null;
}

type TokenTextureAndRing = {
  texture: { src: string | null };
  ring: { enabled: boolean; subject: { texture: string | null } };
};

type TokenImageSource = {
  img: string | null;
  token: TokenTextureAndRing | null;
  prototypeToken: TokenTextureAndRing;
};

/**
 * An actor's token image, without its dynamic ring: its placed token's for an unlinked token's actor, else its
 * prototype's, else its portrait.
 */
export function tokenImage(actor: TokenImageSource): string | null {
  const { texture, ring } = actor.token ?? actor.prototypeToken;
  // The canvas draws the ring itself, and draws the ring's subject, when set, in place of the token's image.
  const src = (ring.enabled && ring.subject.texture) || texture.src;
  // A random-image prototype names its images with a wildcard, which no <img> can load.
  return src && !src.includes("*") ? src : actor.img;
}

/**
 * The CSS `url()` that draws a token's outline from its transparency (`shape-outside`), or none for a token from
 * another origin: Chromium fetches a shape's image under CORS, which another origin's would fail with a console error.
 * Absolute, since a `url()` in a custom property resolves against the stylesheet that reads it, the module's.
 */
export function tokenShape(src: string, base: string): string | undefined {
  const url = URL.parse(src, base);
  if (url?.origin !== new URL(base).origin) return undefined;
  // An owner can edit the path: escaped, a quote, backslash or line break can't end the string.
  return `url("${url.href.replace(/["\\\n\r\f]/g, (c) => `\\${c.charCodeAt(0).toString(16)} `)}")`;
}

/** The actors of the Participants that a composer can show and send to: an actor deleted since is left out. */
export function actorsOf(participants: readonly Participant[]): Actor.Implementation[] {
  return participants.flatMap(({ uuid }) => actorOf(uuid) ?? []);
}

/** The players who own an actor. An actor with none is an NPC. */
export function playerOwners(actor: Actor.Implementation): User.Implementation[] {
  return game.users.filter((user) => !user.isGM && actor.testUserPermission(user, "OWNER"));
}

/** The selected tokens' actors, or else every player's assigned character. */
export function initialParticipants(): Actor.Implementation[] {
  const selected = selectedActors();
  if (selected.length) return selected;
  return game.users.contents.flatMap((user) => (!user.isGM && user.character ? [user.character] : []));
}

export function selectedActors(): Actor.Implementation[] {
  return canvas?.tokens?.controlled.flatMap((token) => (token.actor ? [token.actor] : [])) ?? [];
}

export function uniqueByUuid(actors: Actor.Implementation[]): Actor.Implementation[] {
  return [...new Map(actors.map((actor) => [actor.uuid, actor])).values()];
}
