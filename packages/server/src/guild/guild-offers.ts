// (G11.79 G11.88) Which map and which monster the guild board asks for on a given day.
import { createHash } from "node:crypto";
import { farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import {
  AMBER_SITES,
  CAMP_SITES,
  FOREST_SITES,
  MILL_SITES,
  STAIRS_SITES,
  TOWER_SITES,
} from "@upclass/shared/data/forest-monsters.ts";
import { meadowCrowdPlans } from "@upclass/shared/data/meadow-crowd.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";
import { GUILD_QUEST, type GuildQuestKind } from "@upclass/shared/guild.ts";

/** Monsters the rooms place besides their crowd (FieldRoom.ts, youngleafSites of each room). */
const SITES: Readonly<Record<string, readonly { typeId: string }[]>> = {
  "hollowwood-01": FOREST_SITES,
  "forest-stairs-01": STAIRS_SITES,
  "watchtower-01": TOWER_SITES,
  "caravan-camp-01": CAMP_SITES,
  "windmill-bluff-01": MILL_SITES,
  "amber-root-01": AMBER_SITES,
};
export interface HuntingMap {
  id: string;
  min: number;
  max: number;
}
export interface HuntedSpecies {
  /** One of its type ids, for the name. */
  typeId: string;
  min: number;
  max: number;
  /** All open maps together. */
  spawns: number;
  /** The open map with most of them. */
  mapId: string;
}
export interface HuntingGround {
  maps: HuntingMap[];
  species: HuntedSpecies[];
}
export type GuildTarget = { mapId?: string; typeId?: string };
/** Codex's monsters have one type id per level ("hollow.mill-dew-lynx.35", ".36"); players see one monster. */
export const speciesOf = (typeId: string): string => typeId.replace(/\.\d+$/, "");

let ground: HuntingGround | undefined;
/** Maps whose switch is on, and what lives there. Switches only change with a restart, so it is worked out once. */
export function huntingGround(): HuntingGround {
  if (ground) return ground;
  const maps: HuntingMap[] = [],
    species = new Map<string, HuntedSpecies & { most: number }>();
  for (const id of Object.keys(MAP_ROOMS)) {
    const defs =
      id === "meadow-01"
        ? meadowCrowdPlans().map((p) => p.def)
        : SITES[id]
          ? [...SITES[id].map((s) => MONSTER_TYPES[s.typeId]!), ...farmCrowdPlans(id).map((p) => p.def)]
          : wildCrowdPlans(id).map((p) => p.def);
    if (!defs.length) continue;
    const here = new Map<string, HuntedSpecies>(),
      levels = defs.map((d) => d.level ?? 1);
    maps.push({ id, min: Math.min(...levels), max: Math.max(...levels) });
    for (const { typeId, level = 1 } of defs) {
      const one = here.get(speciesOf(typeId));
      if (!one) here.set(speciesOf(typeId), { typeId, min: level, max: level, spawns: 1, mapId: id });
      else Object.assign(one, { min: Math.min(one.min, level), max: Math.max(one.max, level), spawns: one.spawns + 1 });
    }
    for (const [key, one] of here) {
      const known = species.get(key);
      if (!known) species.set(key, { ...one, most: one.spawns });
      else
        Object.assign(known, {
          min: Math.min(known.min, one.min),
          max: Math.max(known.max, one.max),
          spawns: known.spawns + one.spawns,
          ...(one.spawns > known.most && { typeId: one.typeId, mapId: id, most: one.spawns }),
        });
    }
  }
  return (ground = {
    maps,
    species: [...species.values()]
      .filter((s) => s.spawns >= GUILD_QUEST.speciesSpawns)
      .map(({ most: _, ...s }) => s),
  });
}

/** Those whose levels are nearest to `level`, and the ones at most `slack` levels further away. */
function near<T extends { min: number; max: number }>(list: readonly T[], level: number, slack: number): T[] {
  const away = (item: T) => Math.max(0, item.min - level, level - item.max),
    best = Math.min(...list.map(away));
  return list.filter((item) => away(item) <= best + slack);
}
/** The same seed and list always give the same item, and an item joining or leaving rarely changes it. */
function draw<T>(list: readonly T[], seed: string, id: (item: T) => string): T | undefined {
  let chosen: T | undefined,
    lowest = "";
  for (const item of list) {
    const mark = createHash("sha256").update(`${seed}|${id(item)}`).digest("hex");
    if (!chosen || mark < lowest) [chosen, lowest] = [item, mark];
  }
  return chosen;
}
/**
 * What the card asks for. Drawn from the period and the guild, so a restart gives the same card.
 * `level`: the middle level of the guild's members. Undefined = nothing to hunt (no such card today).
 */
export function guildTarget(
  kind: GuildQuestKind,
  period: string,
  guildId: string,
  level: number,
  from: HuntingGround = huntingGround(),
): GuildTarget | undefined {
  const seed = `${kind}|${period}|${guildId}`;
  if (kind === "map") {
    const map = draw(near(from.maps, level, 3), seed, (m) => m.id);
    return map && { mapId: map.id };
  }
  if (kind === "species") {
    const one = draw(near(from.species, level, 4), seed, (s) => speciesOf(s.typeId));
    return one && { typeId: one.typeId, mapId: one.mapId };
  }
  return {};
}
/** False for a card taken before its map or monster was closed: it gives its place to a new one. */
export function guildTargetOpen(kind: GuildQuestKind, target: GuildTarget, from: HuntingGround = huntingGround()): boolean {
  if (kind === "map") return from.maps.some((m) => m.id === target.mapId);
  if (kind === "species") return from.species.some((s) => speciesOf(s.typeId) === speciesOf(target.typeId ?? ""));
  return true;
}
