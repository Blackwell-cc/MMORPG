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
const { FIELD_BOSSES } = await import("@upclass/shared/data/field-bosses.ts");
const { levelGapPct } = await import("@upclass/shared/data/progression.ts");
const { guildChoices, guildOffers, guildTargetOpen, huntingGround, sameTarget } = await import("../../src/guild/guild-offers.ts");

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
    const drawn = { daily: new Set<string>(), weekly: new Set<string>() }, kinds = new Set<string>();
    let sameAgain = 0;
    for (const period of ["daily", "weekly"] as const) {
      let before: string[] = [];
      for (let day = 0; day < 90; day++) {
        const five = guildOffers(period, `day-${day}`, "guild", { level, hunters: 5 }), names = five.map((o) => JSON.stringify(o));
        assert.equal(five.length, 5);
        for (const o of five) {
          assert.ok(guildTargetOpen(o.kind, o), names.join());
          assert.equal(five.filter((x) => sameTarget(x, o)).length, 1);
          assert.ok(five.filter((x) => x.kind === o.kind).length <= 2);
          kinds.add(o.kind);
        }
        sameAgain += Number(names.every((n) => before.includes(n)));
        drawn[period].add(names.join());
        before = names;
      }
    }
    t.diagnostic(`Lv ${level}: ${drawn.daily.size} different days and ${drawn.weekly.size} weeks of 90 · ${(["map", "species", "element", "weekMaps", "dayBoss"] as const).map((k) => `${k} ${guildChoices(k, level, 5).length}`).join(" · ")}`);
    assert.ok(drawn.daily.size >= 30 && sameAgain <= 4, "not the same board every day");
    assert.ok(guildChoices("species", level, 5).length >= 3 && guildChoices("element", level, 5).length);
    // Asked for as long as some hourly boss still gives EXP at this level. Read from the registry, so a new boss counts by itself.
    const worth = FIELD_BOSSES.some((b) => b.open && b.everyMs && level <= (b.type.level ?? 1) + 14);
    assert.equal(levelGapPct(50, 50 - 14) > 0 && levelGapPct(50, 50 - 15) === 0, true, "14 levels is still where EXP ends");
    assert.equal(kinds.has("dayBoss"), level >= 5 && worth, `a boss that keeps to a clock, Lv ${level}`);
  }
});

test("G11.123 a new monster of the registry enters the pool by itself: everything common on an open map is asked for at its level", () => {
  const ground = huntingGround();
  for (const s of ground.species) assert.ok(guildChoices("species", s.min, 5).some((c) => c.typeId === s.typeId), s.typeId);
  for (const m of ground.maps) assert.ok(guildChoices("map", m.min, 5).some((c) => c.mapId === m.id), m.id);
});
