import type { Participant } from "./roll-request/rules";

/** A Participant's actor, or null once it is deleted. */
export function actorOf(uuid: string): Actor.Stored | null {
  const actor = fromUuidSync(uuid);
  // A uuid names a stored document, which fvtt-types can't tell from the class.
  return actor instanceof Actor ? (actor as Actor.Stored) : null;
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
