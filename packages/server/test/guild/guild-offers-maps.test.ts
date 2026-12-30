// (G11.79) The board's draw with every map switched on, as online. In a file of its own: switches are read once per process.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../../../shared/src/data/west-access.ts", import.meta.url), "utf8");
for (const [, name] of source.matchAll(/process\.env\.(UPCLASS_[A-Z_]+)/g)) process.env[name!] = "1";
const { MAP_ROOMS } = await import("@upclass/shared/data/world.ts");
const { MONSTER_TYPES } = await import("@upclass/shared/data/slime.ts");
const { farmCrowdPlans } = await import("@upclass/shared/data/farm-crowd.ts");
const { wildCrowdPlans } = await import("@upclass/shared/data/wild-crowd.ts");
const { guildTarget, guildTargetOpen, huntingGround } = await import("../../src/guild/guild-offers.ts");

test("G11.79 every open map with monsters can be asked for, and each guild level gets targets it can hunt", (t) => {
  const started = performance.now();
  const ground = huntingGround();
  const ms = performance.now() - started;
  t.diagnostic(`worked out in ${ms.toFixed(1)} ms · ${ground.maps.length} maps · ${ground.species.length} species`);
  const open = Object.keys(MAP_ROOMS).filter((id) => id !== "town-01");
  assert.ok(open.length > 20, `${open.length} maps open`);
  const leftOut = open.filter((id) => !ground.maps.some((m) => m.id === id));
  assert.deepEqual(leftOut.filter((id) => farmCrowdPlans(id).length || wildCrowdPlans(id).length), [], "only maps nobody lives on yet are left out");
  const names = ground.species.map((s) => MONSTER_TYPES[s.typeId]?.name);
  assert.ok(names.every(Boolean));
  assert.equal(new Set(names).size, names.length, "no two cards with the same monster name: only one of them would count");
  for (const level of [1, 5, 12, 20, 28, 35, 42, 50]) {
    const drawn = { map: new Set<string>(), species: new Set<string>() };
    for (let day = 0; day < 90; day++)
      for (const kind of ["map", "species"] as const) {
        const target = guildTarget(kind, `day-${day}`, "guild", level)!;
        assert.ok(guildTargetOpen(kind, target));
        drawn[kind].add(target.typeId ?? target.mapId!);
      }
    t.diagnostic(`Lv ${level}: ${[...drawn.map].join(" ")} | ${[...drawn.species].join(" ")}`);
    assert.ok(drawn.map.size && drawn.species.size >= 3, "not the same monster every day");
  }
});
