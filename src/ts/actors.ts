/** A Participant's actor, or null once it is deleted. */
export function actorOf(uuid: string): Actor.Implementation | null {
  const actor = fromUuidSync(uuid);
  return actor instanceof Actor ? actor : null;
}
