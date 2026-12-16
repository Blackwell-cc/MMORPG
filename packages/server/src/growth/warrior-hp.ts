import { playerMaxHp } from "@upclass/shared/data/progression.ts";
import { traitValue } from "@upclass/shared/data/warrior.ts";

/** G4.14: derive Heart from base HP once in every map and reward refresh. */
export function maxWarriorHp(level: number, learned: Readonly<Record<string, number>>): number {
  return Math.round(playerMaxHp(level) * (1 + traitValue("heart", learned["warrior.heart"] ?? 0) / 100));
}
