import type { StatBlock } from "../services.ts";

/** G4.24 v3, accepted by the owner. Opt-in progression; legacy saves keep their rules. */
export type NoviceClass = "novice" | "warrior" | "mage" | "archer";
export type FirstClass = Exclude<NoviceClass, "novice">;
export const NOVICE = {
  base: { str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 } satisfies StatBlock,
  hp: 80, mp: 30, power: 10, hpPerLevel: 6, mpPerLevel: 2,
  hpPerVit: 4, mpPerInt: 2, pointsAtStart: 0, pointsPerLevel: 3,
  changeLevel: 10, statCap: 99, defenseK: 100,
} as const;
export const FIRST_CLASSES: readonly FirstClass[] = ["warrior", "mage", "archer"];
export const CLASS_PROFILES: Readonly<Record<NoviceClass, {
  name: string; bonus: Partial<StatBlock>; hp: number; mp: number; mpRegen: number;
}>> = {
  novice: { name: "Novice", bonus: {}, hp: 0, mp: 0, mpRegen: .2 },
  warrior: { name: "Warrior", bonus: { str: 5, vit: 3 }, hp: 30, mp: 5, mpRegen: .2 },
  mage: { name: "Mage", bonus: { int: 5, dex: 3 }, hp: 10, mp: 20, mpRegen: .4 },
  archer: { name: "Archer", bonus: { dex: 5, agi: 3 }, hp: 20, mp: 10, mpRegen: .25 },
};
