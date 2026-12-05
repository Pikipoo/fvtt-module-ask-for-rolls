import { snapshot } from "../roll-request/launcher";
import { skillList, type RequestedRoll, type SkillLookup } from "../roll-request/rules";

/** The skills a Skill Test may ask for: the Participants', those the system finds, and those already chosen. */
export async function skillOptions(actors: readonly Actor.Implementation[], chosen: string[]): Promise<string[]> {
  // `warhammer-lib` 3.5.2 warhammer-lib.js:498-524: the world's skill items and the compendiums' skill entries.
  const found = await warhammer.utility.findAllItems("skill", "", true);
  return skillList({
    participants: actors.flatMap((actor) => snapshot(actor).skills),
    compendiums: found.map((skill) => skill.name),
    chosen,
  });
}

/** The skills the Requested Rolls ask for, as the system finds them for an actor that lacks one. */
export async function lookUpSkills(rolls: readonly RequestedRoll[]): Promise<SkillLookup> {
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
