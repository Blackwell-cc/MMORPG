import type { StatBlock, StatId } from "../services.ts";

/** G4.24 v3, accepted by the owner. Opt-in progression; legacy saves keep their rules. */
export type NoviceClass = "novice" | "warrior" | "mage" | "archer" | "assassin";
export type FirstClass = Exclude<NoviceClass, "novice">;
export const NOVICE = {
  base: { str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 } satisfies StatBlock,
  hp: 80, mp: 30, power: 10, hpPerLevel: 6, mpPerLevel: 4,
  hpPerVit: 4, mpPerInt: 2, pointsAtStart: 0, pointsPerLevel: 3,
  /** (G4.35 owner 27 Dec: stats were too high) +1 extra point per level-up for every 10 levels reached: Lv 9 gives 3, Lv 10 gives 4, Lv 40 gives 7. Was every 5 (G4.29). */
  pointsBonusEvery: 10,
  /** (G4.35) Raising a stat from v to v+1 costs 1 + floor(v / 10) points: 5-9 cost 1, 10-19 cost 2, 20-29 cost 3. Was one less from 10 up (G4.29). */
  statCostStep: 10,
  /**
   * (G4.36 owner 27 Dec: HP comes back during a fight too, slower and by level) HP per second while alive:
   * hpRegen + hpRegenPerLevel per level + hpRegenPerVit per VIT above 5 (class, points and gear).
   * At rest (5 s without attacking or being hit, the MP rule) hpRegenRest times that: about 60 s from empty to full at every level.
   */
  hpRegen: .4, hpRegenPerLevel: .03, hpRegenPerVit: .04, hpRegenRest: 3,
  changeLevel: 10, statCap: 99, defenseK: 100,
  /** (G4.28) Percent per point. Attack speed, crit, penetration and cast speed count points above 5; dodge counts the whole stat. */
  attackSpeedPerAgi: .6, attackSpeedCap: 40, dodgePerAgi: .3, dodgeCap: 15,
  crit: 5, critPerLuk: .4, critCap: 60, critDamage: 150, critDamagePerLuk: 1,
  /** (G4.32 owner 26 Dec) An Archer's STR above 5 pulls the bow harder: half an ATK per point. DEX still gives a whole one and penetration. */
  archerAtkPerStr: .5,
  /**
   * (G4.40 owner 30 Dec: every class raises its own stat for damage) An Assassin's AGI gives a whole ATK per point, like Warrior's STR and
   * Archer's DEX. STR above 5 still helps the cut: half an ATK, so points spent before this rule are not lost.
   */
  assassinAtkPerStr: .5,
  penetrationPerDex: .5, penetrationCap: 50, castSpeedPerDex: .5, castSpeedCap: 40,
} as const;
export const FIRST_CLASSES: readonly FirstClass[] = ["warrior", "mage", "archer", "assassin"];
export interface ClassProfile {
  name: string; bonus: Partial<StatBlock>; hp: number; mp: number;
  /** (G4.26) Percent of max MP per second while fighting; three times that at peace. */
  mpRegenPct: number;
  /** (G6.88 owner 24 Dec) Attack speed before AGI, percent of the class's own move times. Novice swings the Warrior sword combo slower: 2.42 hits/s, not 3.23. */
  attackSpeed: number;
  /** (G4.40) The stat that gives a whole ATK (MATK for a Mage) per point. */
  main: StatId;
  /** (G4.40) Percent of crit chance and dodge the class has before any LUK or AGI, and its own dodge cap. None = NOVICE.dodgeCap. */
  crit?: number; dodge?: number; dodgeCap?: number;
  /**
   * (G4.40) ATK per level above NOVICE.changeLevel. The game has one pair of daggers (Lv 10) while the other classes find a better
   * weapon every five levels, so an Assassin's hand grows instead. Take both out when daggers for Lv 15 to 40 exist (G7.138).
   */
  masteryAtk?: number;
  /** (G4.40) The same for DEF: Warrior finds shields and Archer quivers for the left hand, an Assassin has nothing new there. */
  masteryDef?: number;
}
export const CLASS_PROFILES: Readonly<Record<NoviceClass, ClassProfile>> = {
  novice: { name: "Novice", bonus: {}, hp: 0, mp: 0, mpRegenPct: 1, attackSpeed: 75, main: "str" },
  warrior: { name: "Warrior", bonus: { str: 5, vit: 3 }, hp: 30, mp: 5, mpRegenPct: 1, attackSpeed: 100, main: "str" },
  mage: { name: "Mage", bonus: { int: 5, dex: 3 }, hp: 10, mp: 20, mpRegenPct: 1, attackSpeed: 100, main: "int" },
  assassin: { name: "Assassin", bonus: { agi: 5, luk: 3 }, hp: 20, mp: 10, mpRegenPct: 1.5, attackSpeed: 105, main: "agi", crit: 10, dodge: 8, dodgeCap: 30, masteryAtk: .8, masteryDef: .5 },
  archer: { name: "Archer", bonus: { dex: 5, agi: 3 }, hp: 20, mp: 10, mpRegenPct: 1.5, attackSpeed: 100, main: "dex" },
};
