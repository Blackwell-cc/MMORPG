// G7.193 · Puts the accessories of a map into the drop table of its own monsters.
// Kept apart from assassin-drops.ts (Codex), which calls this once at the end of fieldDrops.
// What drops where and how often comes from Codex's register: data/accessories.ts accessoryDrops.
import type { DropChance } from "../data/slime.ts";
import { accessoryDrops, accessoryOf } from "../data/accessories.ts";
import { pickOdds } from "./combat.ts";

const known = new WeakMap<readonly DropChance[], Map<string, readonly DropChance[]>>();

/**
 * Accessories use only the share where nothing dropped, so every other row keeps its odds.
 * An accessory belongs to one map: the amber ring leaves every table outside the first meadow, borrowed monsters included.
 */
export function withAccessories(map: string, typeId: string, base: readonly DropChance[]): readonly DropChance[] {
  const add = accessoryDrops(map, typeId);
  const away = (d: DropChance) => (accessoryOf(d.itemTypeId)?.mapId ?? map) !== map;
  const retire = base.some(away);
  if (!add.length && !retire) return base;
  const cache = known.get(base) ?? new Map<string, readonly DropChance[]>();
  const tag = map + "/" + typeId;
  const ready = cache.get(tag);
  if (ready) return ready;
  // Taking a row out of independent draws would raise the others. Fix their winner odds first, then the share becomes no drop.
  const odds = pickOdds(base);
  const rows: DropChance[] = retire
    ? base.filter((d) => !away(d)).map((d) => ({ ...d, selection: "exclusive", chance: odds.get(d) ?? 0, winnerChance: odds.get(d) ?? 0 }))
    : [...base];
  for (const [itemTypeId, ppm] of add)
    rows.push({ itemTypeId, chance: ppm / 1e6, winnerChance: ppm / 1e6, selection: "spare", min: 1, max: 1, pool: "mapRare" });
  cache.set(tag, rows);
  known.set(base, cache);
  return rows;
}
