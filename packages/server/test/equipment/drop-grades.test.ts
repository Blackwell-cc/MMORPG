// (G7.199) Every piece of gear a monster drops rolls a grade, on every map. Switches are read once per process, so this file is its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../../../shared/src/data/west-access.ts", import.meta.url), "utf8");
for (const [, name] of source.matchAll(/process\.env\.(UPCLASS_[A-Z_]+)/g)) process.env[name!] = "1";
const { FIELD_GEAR } = await import("@upclass/shared/data/field-catalog.ts");
const { MEADOW_ATTRIBUTES } = await import("@upclass/shared/data/training.ts");
const { rollDropQuality } = await import("@upclass/shared/data/meadow-quality.ts");
const { accessoryOf } = await import("@upclass/shared/data/accessories.ts");
const { MAP_ROOMS } = await import("@upclass/shared/data/world.ts");
const { farmCrowdPlans } = await import("@upclass/shared/data/farm-crowd.ts");
const { wildCrowdPlans } = await import("@upclass/shared/data/wild-crowd.ts");
const { meadowCrowdPlans } = await import("@upclass/shared/data/meadow-crowd.ts");
const { fieldDrops } = await import("@upclass/shared/rules/assassin-drops.ts");
const { ITEM_TYPES } = await import("@upclass/shared/data/items.ts");

const worn = new Set<string>([...FIELD_GEAR.map((g) => g.id), ...Object.keys(MEADOW_ATTRIBUTES)]);
const gear = { has: (id: string) => worn.has(id) || !!accessoryOf(id) };
const dropsOn = (mapId: string) => {
  const ids = new Set<string>();
  const plans = mapId === "meadow-01" ? meadowCrowdPlans() : [...farmCrowdPlans(mapId), ...wildCrowdPlans(mapId)];
  for (const { def } of plans) for (const drop of fieldDrops(mapId, def)) ids.add(drop.itemTypeId);
  return [...ids];
};
const gradesOf = (id: string) => {
  const count: Record<string, number> = {};
  for (let i = 0; i < 100; i++) {
    const grade = rollDropQuality(id, `${id}-${i}`, () => (i + 0.5) / 100)!.grade;
    count[grade] = (count[grade] ?? 0) + 1;
  }
  return count;
};

test("G7.199 gear has a grade on every map, and nothing else does", (t) => {
  let pieces = 0;
  for (const mapId of Object.keys(MAP_ROOMS)) {
    for (const id of dropsOn(mapId)) {
      const quality = rollDropQuality(id, "x", () => 0.5);
      assert.equal(!!quality, gear.has(id), `${mapId}: ${ITEM_TYPES[id]?.name ?? id}`);
      pieces += Number(!!quality);
    }
  }
  t.diagnostic(`${pieces} pieces on ${Object.keys(MAP_ROOMS).length} maps`);
  assert.ok(pieces > 200);
});

test("G7.199 the six maps that had no grades roll white 60, green 25, blue 15 like Wind Rise", () => {
  for (const mapId of ["wind-rise-01", "bell-pines-01", "plum-ridge-01", "moon-mirror-01", "thunder-plateau-01", "ironwhorl-quarry-01", "spirit-wreck-01"]) {
    const pieces = dropsOn(mapId).filter((id) => gear.has(id) && !accessoryOf(id));
    assert.ok(pieces.length >= 5, mapId);
    for (const id of pieces) assert.deepEqual(gradesOf(id), { common: 60, uncommon: 25, rare: 15 }, `${mapId}: ${id}`);
  }
});
