// (G11.79 G11.88 G11.122) Which cards the guild board draws for a day or a week, and what they ask for.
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
import { FIELD_BOSSES } from "@upclass/shared/data/field-bosses.ts";
import { levelGapPct } from "@upclass/shared/data/progression.ts";
import {
  GUILD_CARDS,
  GUILD_ELEMENTS,
  GUILD_QUEST,
  guildQuestRule,
  type GuildPeriod,
  type GuildQuestElement,
  type GuildQuestKind,
} from "@upclass/shared/guild.ts";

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
  /** Tests: levels of the bosses that come back on a clock. */
  bosses?: number[];
}
/** What a card asks for. `hunters`: how many members hunted when a "members help" card was drawn. */
export type GuildTarget = { mapId?: string; mapId2?: string; typeId?: string; element?: GuildQuestElement; hunters?: number };
export type GuildOffer = GuildTarget & { kind: GuildQuestKind };
export const elementOf = (typeId: string): string | undefined => MONSTER_TYPES[typeId]?.element;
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
export function near<T extends { min: number; max: number }>(list: readonly T[], level: number, slack: number, minimum = 1): T[] {
  const away = (item: T) => Math.max(0, item.min - level, level - item.max),
    best = Math.min(...list.map(away));
  const nearest=list.map(away).sort((a,b)=>a-b);
  const limit=Math.max(best+slack,nearest[Math.min(minimum,nearest.length)-1]??best);
  return list.filter((item) => away(item) <= limit);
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
/** (G11.123) Bosses that come back on a clock: the only ones a card can count on. */
const CLOCK_BOSSES = FIELD_BOSSES.filter((b) => b.open && b.everyMs).map((b) => b.type.level ?? 1);
const BOSS_ABOVE = 7;
/** A boss worth EXP to this level, and not far stronger than it. */
const bossFor = (level: number, bosses: readonly number[]) => bosses.some((b) => levelGapPct(level, b) > 0 && b <= level + BOSS_ABOVE);

/** Everything a kind can ask for at this level. Empty = no such card now. */
export function guildChoices(kind: GuildQuestKind, level: number, hunters: number, from: HuntingGround = huntingGround()): GuildTarget[] {
  switch (guildQuestRule(kind)) {
    case "map": {
      const maps = near(from.maps, level, 3).map((m) => m.id);
      return kind === "weekMaps" ? maps.flatMap((a, i) => maps.slice(i + 1).map((b) => ({ mapId: a, mapId2: b }))) : maps.map((mapId) => ({ mapId }));
    }
    case "species":
      return near(from.species, level, 4, 3).map(({ typeId, mapId }) => ({ typeId, mapId }));
    case "element": {
      const here = near(from.species, level, 4, 3);
      return GUILD_ELEMENTS.filter((e) => here.reduce((n, s) => n + (elementOf(s.typeId) === e ? s.spawns : 0), 0) >= GUILD_QUEST.elementSpawns).map((element) => ({ element }));
    }
    case "boss":
      return bossFor(level, from.bosses ?? CLOCK_BOSSES) ? [{}] : [];
    case "members":
      return hunters >= GUILD_QUEST.members.least ? [{ hunters }] : [];
    default:
      return [{}];
  }
}
/** What makes two cards the same work: a guild never has both at once. */
export const sameTarget = (a: GuildOffer, b: GuildOffer) => a.kind === b.kind && targetKey(a) === targetKey(b);
/**
 * (G11.122) The cards of one period for one guild, drawn from the period and the guild: the same again after a restart.
 * At most two of a kind, never two with the same target, and none the guild still works on (`held`).
 * `level`: the middle level of the members · `hunters`: how many of them hunted in the last days.
 */
export function guildOffers(
  period: GuildPeriod,
  start: string,
  guildId: string,
  { level, hunters, held = [] }: { level: number; hunters: number; held?: readonly GuildOffer[] },
  from: HuntingGround = huntingGround(),
): GuildOffer[] {
  const pool = GUILD_CARDS[period].flatMap((kind) => {
    const seed = `${kind}|${start}|${guildId}`;
    let left: GuildOffer[] = guildChoices(kind, level, hunters, from).map((target) => ({ kind, ...target })).filter((o) => !held.some((h) => sameTarget(h, o)));
    return [1, 2].flatMap((place) => {
      const one = draw(left, seed, targetKey);
      left = left.filter((o) => o !== one && !shareMap(o, one));
      return one ? [{ place, one }] : [];
    });
  });
  const drawn: GuildOffer[] = [];
  for (let left = pool; left.length && drawn.length < GUILD_QUEST.offers; ) {
    const next = draw(left, `board|${start}|${guildId}`, (c) => `${c.one.kind}|${c.place}`)!;
    left = left.filter((c) => c !== next);
    drawn.push(next.one);
  }
  return drawn.sort((a, b) => GUILD_CARDS[period].indexOf(a.kind) - GUILD_CARDS[period].indexOf(b.kind));
}
const targetKey = (o: GuildTarget) => [o.typeId && speciesOf(o.typeId), o.element, o.typeId ? undefined : o.mapId, o.mapId2].filter(Boolean).join("+");
/** Two-map cards of one week do not overlap. */
const shareMap = (a: GuildTarget, b?: GuildTarget) => !!a.mapId2 && !!b && [b.mapId, b.mapId2].some((m) => m === a.mapId || m === a.mapId2);

/** False for a card taken before its map or monster was closed: it gives its place to a new one. */
export function guildTargetOpen(kind: GuildQuestKind, target: GuildTarget, from: HuntingGround = huntingGround()): boolean {
  const open = (id?: string) => from.maps.some((m) => m.id === id);
  switch (guildQuestRule(kind)) {
    case "map":
      return open(target.mapId) && (kind !== "weekMaps" || open(target.mapId2));
    case "species":
      return from.species.some((s) => speciesOf(s.typeId) === speciesOf(target.typeId ?? ""));
    default:
      return true;
  }
}
