// (G7.205) How strong a character is with a set of gear, and which accessory slot a new piece goes to.
// The bag window (logic/gear-compare.ts) and the server (rooms/gear.ts) use the same functions,
// so the piece the player sees in the compare box is the piece the server replaces.
import { ACCESSORY_SLOTS, type AccessorySlot } from "../data/equipment.ts";
import type { CombatStatsView } from "./derived-stats.ts";
import type { GearTotals, WornGear } from "./gear-stats.ts";
import { monsterArmorFactor } from "./novice.ts";

/** Values that change a fight, in the units the character page shows. damage, guard and break are percent. */
export type PowerValues = Partial<Record<
  | "atk" | "matk" | "maxHp" | "maxMp" | "def" | "critPct" | "critDamagePct" | "attackSpeedPct" | "castSpeedPct"
  | "dodgePct" | "penetrationPct" | "magicPenetrationPct" | "damage" | "guard" | "break", number>>;

/** พลังตีที่คาดได้: พลังโจมตี × คริติคอล × ตีไว × เจาะเกราะ × ดาเมจ */
export function offence(v: PowerValues, level: number): number {
  const crit = 1 + ((v.critPct ?? 0) / 100) * (((v.critDamagePct ?? 150) - 100) / 100);
  const speed = v.castSpeedPct && v.matk !== undefined ? ((v.attackSpeedPct ?? 100) + v.castSpeedPct) / 200 : (v.attackSpeedPct ?? 100) / 100;
  return (v.atk ?? v.matk ?? 0) * crit * speed * monsterArmorFactor(level, v.penetrationPct ?? v.magicPenetrationPct ?? 0) * (1 + (v.damage ?? 0) / 100);
}

/** ความทน: HP × (100 + DEF) ÷ 100 แล้วหารส่วนที่หลบและลดดาเมจ */
export function toughness(v: PowerValues): number {
  return ((v.maxHp ?? 0) * (100 + (v.def ?? 0))) / 100 / (1 - (v.dodgePct ?? 0) / 100) / (1 - (v.guard ?? 0) / 100);
}

/** Fighting power first. Mana and shield breaking only decide between two equal ones. */
export type GearPower = readonly [fight: number, spare: number];
export const powerOf = (v: PowerValues, level: number): GearPower => [offence(v, level) * toughness(v), (v.maxMp ?? 0) + (v.break ?? 0)];

/** `magic`: this class hits with MATK (Mage and Cleric). */
export function gearPower(combat: CombatStatsView, gear: GearTotals, magic: boolean, level: number): GearPower {
  const { atk, matk, penetrationPct, magicPenetrationPct, ...rest } = combat;
  const pct = (id: "damage" | "guard" | "break"): number => (gear.bonus?.[id] ?? 0) / 100;
  return powerOf({
    ...rest, ...(magic ? { matk, magicPenetrationPct } : { atk, penetrationPct }),
    damage: pct("damage"), guard: pct("guard"), break: pct("break"),
  }, level);
}

/**
 * Empty slots first. With both taken, the new piece replaces the weaker one: the swap that leaves the character stronger.
 * Equal swaps use the first slot.
 */
export function accessorySlotFor(worn: readonly WornGear[], piece: Omit<WornGear, "slot">, power: (worn: readonly WornGear[]) => GearPower): AccessorySlot {
  const empty = ACCESSORY_SLOTS.find((slot) => !worn.some((w) => w.slot === slot));
  if (empty) return empty;
  const [first, second] = ACCESSORY_SLOTS.map((slot) => power([...worn.filter((w) => w.slot !== slot), { ...piece, slot }])) as [GearPower, GearPower];
  return second[0] - first[0] > 1e-6 || (Math.abs(second[0] - first[0]) <= 1e-6 && second[1] > first[1]) ? "accessory-2" : "accessory-1";
}
