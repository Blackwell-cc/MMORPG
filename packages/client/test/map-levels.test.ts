// (G9.113 G9.114 แชมป์ 28 ธ.ค. 2026) ป้ายประตูและแผนที่บอกเลเวลมอนตามจุดเกิดจริง · ทางที่ประตูเท่ากันเลือกทางที่มอนเลเวลต่ำกว่า
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { suggested } from "../src/art/world/paint-meadow.ts";
import { calmRoute } from "../src/logic/calm-route.ts";

// แมพที่ยังล็อกเปิดด้วยสวิตช์เดียวกับเซิร์ฟเวอร์ ต้องตั้งก่อนโหลดข้อมูลแมพ
for (const name of ["HOLLOWWOOD", "WEST_FIELDS", "CARAVAN_CAMP", "WINDMILL", "AMBER_BRIDGE", "CRYSTAL_CAVERN", "BELL_PINES", "PLUM_RIDGE", "SUN_RUINS", "WILDWOOD", "POLLEN_BELLS", "WIND_RISE",
  "MOON_MIRROR", "THUNDER_PLATEAU", "IRONWHORL_QUARRY", "SPIRIT_WRECK", "FROSTGLASS_BASIN", "EMBERCLIFF_FLATS", "SHADOWVEIL_PAVILION", "WINTERSTORM_PASS", "WHITECROWN_GLACIER", "JADECRAG_VALLEY"]) process.env[`UPCLASS_${name}`] = "1";
const { MAP_LAYOUTS } = await import("@upclass/shared/data/maps.ts");
const { meadowCrowdPlans } = await import("@upclass/shared/data/meadow-crowd.ts");
const { FARM_CROWD, farmCrowdPlans } = await import("@upclass/shared/data/farm-crowd.ts");
const { NATIVE_CROWD, WILD_CROWD, wildCrowdPlans } = await import("@upclass/shared/data/wild-crowd.ts");
const { AMBER_TYPES, CAMP_TYPES, FOREST_TYPES, MILL_TYPES, STAIRS_TYPES, TOWER_TYPES } = await import("@upclass/shared/data/forest-monsters.ts");
const { mapLevels } = await import("../src/logic/map-levels.ts");
const { nextHop } = await import("../src/logic/next-goal.ts");
const { atlasMapIds, atlasRoute } = await import("../src/ui/atlas.ts");

const BASE: Record<string, readonly { level?: number }[]> = {
  "hollowwood-01": FOREST_TYPES, "forest-stairs-01": STAIRS_TYPES, "watchtower-01": TOWER_TYPES,
  "caravan-camp-01": CAMP_TYPES, "windmill-bluff-01": MILL_TYPES, "amber-root-01": AMBER_TYPES,
};
/** เลเวลของมอนทุกตัวที่เซิร์ฟเวอร์วางในแมพ */
const placed = (id: string): number[] => {
  const crowd = id === "meadow-01" ? meadowCrowdPlans() : Object.hasOwn(FARM_CROWD, id) ? farmCrowdPlans(id) : Object.hasOwn(WILD_CROWD, id) || Object.hasOwn(NATIVE_CROWD, id) ? wildCrowdPlans(id) : [];
  return [...crowd.map((m) => m.def), ...(BASE[id] ?? [])].map((d) => d.level!);
};
const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("G9.113 the levels on signs and maps are the levels of the monsters really placed there", () => {
  let checked = 0;
  for (const id of Object.keys(MAP_LAYOUTS)) {
    const levels = placed(id);
    if (!levels.length) continue; // แมพที่ยังไม่มีมอน
    assert.deepEqual(mapLevels(id), [Math.min(...levels), Math.max(...levels)], id);
    checked++;
  }
  assert.ok(checked >= 22, `${checked} maps with monsters`);
  assert.deepEqual(mapLevels("meadow-01"), [1, 12]);
  assert.deepEqual(mapLevels("amber-root-01"), [36, 42]);
  assert.equal(mapLevels("town-01"), undefined);
});

test("G9.113 town gate signs and both map windows read that one table (no second list of numbers)", () => {
  const ranges = /const VILLAGE_RANGES = \{([^\n]*)\};/.exec(src("art/world/world.ts"))![1]!;
  const gates = MAP_LAYOUTS["town-01"]!.links!.filter((l) => l.to);
  assert.equal(gates.length, 4);
  for (const g of gates) assert.ok(ranges.includes(`"${g.id}": mapLevels("${g.to}")`), g.id);
  assert.match(src("ui/atlas.ts"), /const range = \(k:Key\):Range\|undefined => mapLevels\(ids\[k\]\);/);
  // (G9.129) การ์ดแมพอ่านเลเวลจากมอนของแมพ เทียบกับ mapLevels ทุกแมพใน map-drops.test.ts
  assert.match(src("ui/atlas-field.ts"), /const levels = monsters\.flatMap\(m=>m\.levels\);/);
  assert.ok(Object.keys(suggested).length >= 21);
});

const links = (id: string) => (MAP_LAYOUTS[id]?.links ?? []).map((l) => l.to);
const doors = (id: string) => links(id).filter((n): n is string => !!n && links(n).includes(id));
const top = (id: string) => mapLevels(id)?.[1] ?? 0;
/** วิธีเดิม: ทางสั้นสุดที่เจอก่อน */
function firstFound<K extends string>(from: K, to: K, next: (k: K) => readonly K[]): K[] {
  const queue: K[][] = [[from]], seen = new Set([from]);
  for (const path of queue) {
    if (path.at(-1) === to) return path;
    for (const n of next(path.at(-1)!)) if (!seen.has(n)) { seen.add(n); queue.push([...path, n]); }
  }
  return [];
}
const hops = (from: string, to: string): string[] => {
  const path = [from];
  while (path.at(-1) !== to) {
    const n = nextHop(path.at(-1)!, to, links);
    if (!n || path.length > 30) return [];
    path.push(n);
  }
  return path;
};

test("G9.114 two routes with the same number of gates: the quest guide takes the one through lower monsters", () => {
  assert.deepEqual(hops("town-01", "watchtower-01"), ["town-01", "forest-stairs-01", "watchtower-01"]);
  assert.deepEqual(hops("town-01", "windmill-bluff-01"), ["town-01", "caravan-camp-01", "windmill-bluff-01"]);
  const ids = Object.keys(MAP_LAYOUTS);
  for (const a of ids) for (const b of ids) {
    const old = firstFound(a, b, doors), now = calmRoute(a, b, doors, top);
    assert.equal(now.length, old.length, `${a} > ${b}: never more gates`);
    const worst = (p: string[]) => Math.max(0, ...p.slice(1, -1).map(top)), sum = (p: string[]) => p.map(top).reduce((x, y) => x + y, 0);
    assert.ok(worst(now) <= worst(old), `${a} > ${b}: ${now} is not harder than ${old}`);
    if (now.join() !== old.join() && worst(now) === worst(old)) assert.ok(sum(now) < sum(old), `${a} > ${b}: a new route is only taken when it is calmer: ${now} / ${old}`);
    // เดินทีละประตูแล้วคิดใหม่ ต้องถึงด้วยจำนวนประตูเท่ากันและไม่ยากกว่า
    const walked = hops(a, b);
    if (a !== b && old.length) { assert.equal(walked.length, old.length); assert.ok(worst(walked) <= worst(old), `${a} > ${b}: ${walked}`); }
  }
});

test("G9.114 the world map walks the same way", () => {
  type Key = keyof typeof atlasMapIds;
  const key = (id: string) => (Object.keys(atlasMapIds) as Key[]).find((k) => atlasMapIds[k] === id)!;
  const route = (a: string, b: string) => atlasRoute(key(a), key(b)).map((k) => atlasMapIds[k]);
  assert.deepEqual(route("town-01", "watchtower-01"), ["town-01", "forest-stairs-01", "watchtower-01"]);
  assert.deepEqual(route("town-01", "windmill-bluff-01"), ["town-01", "caravan-camp-01", "windmill-bluff-01"]);
  for (const a of Object.keys(MAP_LAYOUTS)) for (const b of Object.keys(MAP_LAYOUTS)) {
    const old = firstFound(a, b, doors), now = route(a, b) as string[];
    assert.equal(now.length, old.length, `${a} > ${b}`);
    assert.ok(Math.max(0, ...now.slice(1, -1).map(top)) <= Math.max(0, ...old.slice(1, -1).map(top)), `${a} > ${b}: ${now}`);
  }
});
