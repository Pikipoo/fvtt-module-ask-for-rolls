import type { Participant } from "./roll-request/rules";

/** A Participant's actor, or null once it is deleted. */
export function actorOf(uuid: string): Actor.Stored | null {
  const actor = fromUuidSync(uuid);
  // A uuid names a stored document, which fvtt-types can't tell from the class.
  return actor instanceof Actor ? (actor as Actor.Stored) : null;
}

type TokenImage = {
  texture: { src: string | null };
  ring: { enabled: boolean; subject: { texture: string | null } };
};

type TokenImageSource = {
  img: string | null;
  token: TokenImage | null;
  prototypeToken: TokenImage;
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
