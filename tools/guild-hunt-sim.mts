// (G11.123) How many monsters a minute each kind of guild card really counts: hunters walk straight to the nearest
// monster they want, on the real spawn points, packs and 20 s respawn of every open map. Walls and monsters that
// move are left out, and everyone hunts alone or beside others for the same monsters (the slow case for big guilds).
//   node --import tsx tools/guild-hunt-sim.mts
// Compared with "every monster counts" of the same people on the same level, which is a card's share of the hunting.
import { readFileSync } from "node:fs";
import type { GuildQuestKind } from "../packages/shared/src/guild.ts";
for (const [, name] of readFileSync(new URL("../packages/shared/src/data/west-access.ts", import.meta.url), "utf8").matchAll(/process\.env\.(UPCLASS_[A-Z_]+)/g)) process.env[name!] = "1";
const { PLAYER } = await import("../packages/shared/src/data/player.ts");
const { levelGapPct } = await import("../packages/shared/src/data/progression.ts");
const { MONSTER_TYPES } = await import("../packages/shared/src/data/slime.ts");
const { MAP_LAYOUTS } = await import("../packages/shared/src/data/maps.ts");
const { AMBER_SITES, CAMP_SITES, FOREST_SITES, MILL_SITES, STAIRS_SITES, TOWER_SITES } = await import("../packages/shared/src/data/forest-monsters.ts");
const { farmCrowdPlans } = await import("../packages/shared/src/data/farm-crowd.ts");
const { meadowCrowdPlans } = await import("../packages/shared/src/data/meadow-crowd.ts");
const { wildCrowdPlans } = await import("../packages/shared/src/data/wild-crowd.ts");
const { elementOf, guildChoices, huntingGround, speciesOf } = await import("../packages/server/src/guild/guild-offers.ts");
const { PACK_RETURN, packsOf } = await import("../packages/server/src/rooms/pack-return.ts");
const { GUILD_CARDS, GUILD_QUEST, guildQuestGoal, guildQuestRule } = await import("../packages/shared/src/guild.ts");

type Spot = { typeId: string; level: number; x: number; y: number; pack: number; size: number; respawnMs: number };
const SITES: Record<string, typeof MILL_SITES> = {
  "hollowwood-01": FOREST_SITES, "forest-stairs-01": STAIRS_SITES, "watchtower-01": TOWER_SITES,
  "caravan-camp-01": CAMP_SITES, "windmill-bluff-01": MILL_SITES, "amber-root-01": AMBER_SITES,
};
const placed = (id: string) => {
  const spawn = MAP_LAYOUTS[id]?.spawn ?? { x: 0, y: 0 };
  return id === "meadow-01" ? meadowCrowdPlans()
    : SITES[id] ? [...SITES[id].map((s) => ({ def: MONSTER_TYPES[s.typeId]!, home: { x: spawn.x + s.dx, y: spawn.y + s.dy } })), ...farmCrowdPlans(id)]
    : wildCrowdPlans(id);
};
const spots = new Map<string, Spot[]>();
for (const { id } of huntingGround().maps) {
  const all = placed(id).map((s) => ({ site: s.home, def: s.def, alive: true, diedAt: 0 }));
  const packs = packsOf(all), of = new Map(packs.flatMap((p, i) => p.map((m) => [m, [i, p.length]] as const)));
  spots.set(id, all.map((m, i) => {
    const [pack, size] = of.get(m) ?? [1000 + i, 1];
    return { typeId: m.def.typeId, level: m.def.level ?? 1, ...m.site, pack, size, respawnMs: m.def.respawnMs };
  }));
}
/** Milliseconds from standing next to a monster to the next step. Set so that hunting everything gives 20 a minute. */
let FIGHT = 2000;
const MINUTES = 12;
function rate(mapId: string, hunters: number, wanted: (s: Spot, mapId: string) => boolean): number {
  const list = spots.get(mapId)!.filter((s) => wanted(s, mapId)), state = list.map(() => ({ diedAt: -1e9, taken: false }));
  if (!list.length) return 0;
  const packs = new Map<number, number[]>();
  list.forEach((s, i) => packs.set(s.pack, [...(packs.get(s.pack) ?? []), i]));
  const back = (i: number, now: number) => {
    const me = state[i]!;
    if (me.diedAt < 0) return true;
    if (now - me.diedAt >= PACK_RETURN.capMs) return true;
    const mates = packs.get(list[i]!.pack)!;
    // Mates of another kind are left standing, so the pack waits for the cap as in the game.
    if (mates.length < list[i]!.size) return false;
    return mates.every((m) => now >= state[m]!.diedAt + list[i]!.respawnMs);
  };
  const people = Array.from({ length: hunters }, (_, h) => ({ ...list[Math.floor((h * list.length) / hunters)]!, free: 0 }));
  let kills = 0;
  const end = MINUTES * 60_000;
  for (;;) {
    const me = people.reduce((a, b) => (b.free < a.free ? b : a));
    if (me.free >= end) break;
    let best = -1, bestAt = Infinity;
    for (let i = 0; i < list.length; i++) {
      const walk = (Math.hypot(list[i]!.x - me.x, list[i]!.y - me.y) / PLAYER.walkSpeed) * 1000;
      if (walk < bestAt && back(i, me.free)) { best = i; bestAt = walk; }
    }
    if (best < 0) { me.free += 1000; continue; }
    const done = me.free + bestAt + FIGHT;
    state[best]!.diedAt = done;
    Object.assign(me, { x: list[best]!.x, y: list[best]!.y, free: done });
    if (done < end) kills++;
  }
  return kills / MINUTES / hunters;
}
const exp = (level: number) => (s: Spot) => levelGapPct(level, s.level) >= 40;
const bestOf = (level: number, hunters: number, wanted: (s: Spot) => boolean) =>
  Math.max(0, ...[...spots.keys()].map((m) => rate(m, hunters, (s) => exp(level)(s) && wanted(s))));
const LEVELS = [5, 12, 18, 24, 30, 36, 42, 48], PEOPLE = [3, 5, 10];
for (let i = 0; i < 12; i++) {
  const now = LEVELS.reduce((n, l) => n + bestOf(l, 1, () => true), 0) / LEVELS.length;
  FIGHT += 60_000 / 20 - 60_000 / now;
}
console.log(`Fight ${Math.round(FIGHT)} ms`);
/** What counts on the card, and the map it ties the hunters to. */
type Target = ReturnType<typeof guildChoices>[number];
function counts(kind: GuildQuestKind, t: Target, level: number): (s: Spot, mapId: string) => boolean {
  switch (guildQuestRule(kind)) {
    case "map": return (_, m) => m === t.mapId || m === t.mapId2;
    case "species": return (s) => speciesOf(s.typeId) === speciesOf(t.typeId!);
    case "element": return (s) => elementOf(s.typeId) === t.element;
    case "pack": return (s) => s.size > 2;
    case "high": return (s) => s.level >= Math.min(level - GUILD_QUEST.highBelow, GUILD_QUEST.highAlways);
    default: return () => true;
  }
}
const known = new Map<string, number>();
/** The part of their usual hunting that counts when `n` people go for this card on its best map. */
function part(kind: GuildQuestKind, t: Target, level: number, n: number): number {
  const key = [kind, t.mapId, t.mapId2, t.typeId, t.element, level, n].join("|");
  if (!known.has(key)) {
    const on = counts(kind, t, level);
    known.set(key, Math.max(...[...spots.keys()].map((m) => rate(m, n, (s) => exp(level)(s) && on(s, m)))) / 20);
  }
  return known.get(key)!;
}
const KINDS = [...GUILD_CARDS.daily, ...GUILD_CARDS.weekly].filter((k) => !["boss", "members"].includes(guildQuestRule(k)));
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
if (process.argv.includes("--targets"))
  for (const level of LEVELS)
    for (const kind of ["map", "species", "element"] as const)
      for (const t of guildChoices(kind, level, 5))
        console.log(`Lv ${level} ${kind} ${t.element ?? (t.typeId ? MONSTER_TYPES[t.typeId]!.name : t.mapId)} ${PEOPLE.map((n) => Math.round(part(kind, t, level, n) * 100)).join(" / ")} %`);
console.log("Part of the hunting that counts for 3 / 5 / 10 people (mean of every target of every level; lowest and highest target)");
const parts = new Map(KINDS.map((kind) => [kind, PEOPLE.map((n) => LEVELS.flatMap((l) => guildChoices(kind, l, n).map((t) => part(kind, t, l, n))))]));
for (const [kind, all] of parts) console.log(kind.padEnd(12), all.map((l) => [mean(l), Math.min(...l), Math.max(...l)].map((x) => x.toFixed(2)).join(" ")).join(" | "));
console.log("\nMinutes of hunting for each member (weekly cards: hours), by guild level; in brackets against the total hunt (weekly: packs)");
for (const level of [1, 3, 5, 10])
  for (const [kind, all] of parts) {
    const weekly = (GUILD_CARDS.weekly as readonly string[]).includes(kind), base = weekly ? "pack" : "hunt";
    const time = (k: GuildQuestKind, i: number) => guildQuestGoal(k, level) * mean(parts.get(k)![i]!.map((x) => 1 / x)) / PEOPLE[i]! / 20 / (weekly ? 60 : 1);
    console.log(`Lv ${String(level).padEnd(2)} ${kind.padEnd(12)} ${String(guildQuestGoal(kind, level)).padStart(6)} | ${PEOPLE.map((_, i) => `${time(kind, i).toFixed(1).padStart(6)} (${Math.round((time(kind, i) / time(base, i)) * 100)}%)`).join(" ")}`);
  }
