// G7.193 · Accessories of every map: stats, five grades, the orange power, set pieces and where they drop.
// Every number comes from Codex's accepted register through accessories.generated.ts (tools/accessories/build-runtime.mjs).
// Only these 31 kinds roll five grades. All other gear keeps its own roll in meadow-quality.ts.
import type { StatBlock } from "../services.ts";
import {
  ACCESSORY_DROP_GROUPS, ACCESSORY_GRADES, ACCESSORY_ROWS, ACCESSORY_SETS,
  OPTION_LEVEL_FACTORS, OPTION_VALUE_WEIGHTS, OPTION_VALUES, OPTION_WEIGHTS,
} from "./accessories.generated.ts";

export { ACCESSORY_GRADES, ACCESSORY_SETS, OPTION_VALUES, OPTION_VALUE_WEIGHTS, OPTION_WEIGHTS };

export type PowerId = "hp" | "mp" | "damage" | "crit" | "break" | "guard";
export type Powers = Partial<Record<PowerId, number>>;
export type AccessoryCategory = "ring" | "necklace" | "earring" | "bracelet";
export type OptionCategoryTable = Readonly<Record<AccessoryCategory, Readonly<Record<PowerId, number>>>>;
export interface SetTier { readonly count: number; readonly bonus: Powers }

export interface AccessoryRow {
  readonly id: string;
  readonly name: string;
  readonly mapId: string;
  readonly category: AccessoryCategory;
  readonly level: number;
  /** The set it completes as the fifth piece. */
  readonly setId: string | null;
  readonly stats: StatBlock;
  readonly bonus: { readonly hp: number; readonly mp: number };
  /** Extra power of an orange piece. Read from the grade when stats are added up, never stored with the piece. */
  readonly orange: { readonly name: string; readonly power: Powers };
  /** Power the four old boss accessories always had, in every grade. */
  readonly passive?: Powers & { readonly breakWindowPct?: number };
  /** existing = in the game before G7.193 · new = drops now · future-map = registered, no source yet */
  readonly stage: "existing" | "new" | "future-map";
  readonly description: string;
}
export interface AccessoryGrade { readonly id: "common" | "uncommon" | "rare" | "epic" | "legendary"; readonly weight: number; readonly options: number; readonly unique: boolean }
export interface AccessorySetPlan { readonly id: string; readonly accessoryId: string | null; readonly tiers: readonly SetTier[]; readonly waitsForHead: boolean }
export interface AccessoryDropGroup { readonly mapId: string; readonly rows: readonly (readonly [id: string, ppm: number])[]; readonly typeIds: readonly string[] }

export const ACCESSORIES: readonly AccessoryRow[] = ACCESSORY_ROWS;
/** The five old ones are registered in their own files. */
export const NEW_ACCESSORIES: readonly AccessoryRow[] = ACCESSORIES.filter((a) => a.stage !== "existing");

const BY_ID = new Map(ACCESSORIES.map((a) => [a.id, a]));
export const accessoryOf = (itemTypeId: string): AccessoryRow | undefined => BY_ID.get(itemTypeId);

/** The named power of an orange piece, undefined in every other grade. Screens show it, accessoryPower adds it up. */
export const orangePowerOf = (itemTypeId: string, grade: string | undefined): AccessoryRow["orange"] | undefined =>
  ACCESSORY_GRADES.some((g) => g.unique && g.id === grade) ? accessoryOf(itemTypeId)?.orange : undefined;

/** Power on top of stats and rolled options: the old passive, plus the orange power when the piece is orange. */
export function accessoryPower(itemTypeId: string, grade: string | undefined): Powers {
  const row = accessoryOf(itemTypeId);
  if (!row) return {};
  const { breakWindowPct: _, ...out }: Powers & { breakWindowPct?: number } = { ...row.passive };
  for (const [k, v] of Object.entries(orangePowerOf(itemTypeId, grade)?.power ?? {}) as [PowerId, number][]) out[k] = (out[k] ?? 0) + v;
  return out;
}

export const optionFactor = (level: number): number => OPTION_LEVEL_FACTORS.find((f) => level >= f.from && level <= f.to)?.factor ?? 1;

const DROPS = new Map(ACCESSORY_DROP_GROUPS.flatMap((g) => g.typeIds.map((typeId) => [`${g.mapId}/${typeId}`, g.rows] as const)));
/** New accessories this monster gives on this map, with the final chance per kill in parts per million. */
export const accessoryDrops = (mapId: string, typeId: string): AccessoryDropGroup["rows"] => DROPS.get(`${mapId}/${typeId}`) ?? [];

/**
 * Sell price of a new accessory. The register leaves it open, so it follows prices the game already has:
 * the wearable map rare of the same level (moss crown 250 at Lv 10 up to the amber mask 1,400 at Lv 40).
 * Above the last one it grows like ordinary swords do. 0 = no sword of that level either, so no price yet.
 */
export function accessorySellPrices(
  items: readonly { readonly id: string; readonly pool: string; readonly sell: number }[],
  gear: readonly { readonly id: string; readonly kind: string | null; readonly level: number }[],
): (level: number) => number {
  const item = new Map(items.map((i) => [i.id, i]));
  const rares = new Map<number, number>();
  const swords = new Map<number, number>();
  for (const g of gear) {
    const i = item.get(g.id);
    if (i?.pool === "mapRare") rares.set(g.level, i.sell);
    else if (i && g.kind === "sword") swords.set(g.level, i.sell);
  }
  const top = Math.max(...rares.keys());
  return (level) => {
    const known = rares.get(level);
    if (known !== undefined) return known;
    const here = swords.get(level);
    const last = swords.get(top);
    return level > top && here && last ? Math.round((rares.get(top)! * here) / last / 10) * 10 : 0;
  };
}
