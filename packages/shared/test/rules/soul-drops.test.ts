// (G7.214) Soul Binder drops on the real tables of every map: one piece per listed monster, the others keep what was approved
import assert from "node:assert/strict";
import { test } from "node:test";
import { equipmentOf } from "../../src/data/equipment.ts";
import { gearCapOf } from "../../src/data/drop-rate.ts";
import { CLASS_KIT_HATS, CLASS_KITS } from "../../src/data/items.ts";
import { MONSTER_TYPES } from "../../src/data/slime.ts";
import { SOUL_GEAR, SOUL_HUNTS } from "../../src/data/soul-gear.ts";
import { withAccessories } from "../../src/rules/accessory-drops.ts";
import { fieldDrops } from "../../src/rules/assassin-drops.ts";
import { dropOdds, pickOdds, rollDrops } from "../../src/rules/combat.ts";
import { soulDrops } from "../../src/rules/soul-drops.ts";
import { checkSoulShare } from "./soul-rows.ts";

const hunts = Object.entries(SOUL_HUNTS).flatMap(([key, item]) => {
  const [map, name] = key.split("/") as [string, string];
  return Object.values(MONSTER_TYPES).filter((m) => (m.codexKey ?? m.typeId) === name).map((m) => ({ key, map, item, m }));
});

test("every listed monster gives its piece, equipment gives up at most one sixth, everything else keeps its odds", () => {
  const seen = new Set<string>();
  for (const { key, map, item, m } of hunts) {
    const base = withAccessories(map, m.typeId, m.drops), gear = new Set(base.filter((d) => d.pool === "equipment").map((d) => d.itemTypeId));
    const now = soulDrops(map, m, base), where = `${key} ${m.typeId}`;
    const got = checkSoulShare(dropOdds(now, m.level), dropOdds(base, m.level), (id) => gear.has(id), where);
    assert.ok(got > 0, where);
    assert.equal(now.at(-1)!.itemTypeId, item, where);
    const raw = [...pickOdds(now).values()].reduce((a, b) => a + b, 0);
    assert.ok(raw <= 1 + 1e-9, `${where}: ${raw}`);
    const live = dropOdds(fieldDrops(map, m), m.level);
    assert.ok((live.get(item) ?? 0) > 0, where + " in the live table");
    const worn = [...live].reduce((n, [id, p]) => n + (equipmentOf(id)?.hand || ["head", "body", "legs"].includes(equipmentOf(id)?.slot ?? "") ? p : 0), 0);
    assert.ok(worn <= gearCapOf(m.level) + 1e-9, `${where}: ${worn} equipment`);
    seen.add(item);
  }
  // The starter set comes with the class change only; every other piece drops somewhere
  const kit = [...CLASS_KITS["soul-binder"]!.map(([, id]) => id), CLASS_KIT_HATS["soul-binder"]!];
  assert.equal(kit.length, 5);
  for (const id of kit) assert.ok(!seen.has(id), id + " is the class kit and must not drop");
  assert.deepEqual([...seen, ...kit].sort(), SOUL_GEAR.map((g) => g.id).sort(), "every piece drops somewhere");
});

test("the dice of the server really give the piece", () => {
  for (const { map, item, m } of hunts) {
    const table = fieldDrops(map, m), at = table.findIndex((d) => d.itemTypeId === item);
    const draws = [table.slice(0, at).reduce((n, d) => n + d.chance, 0) + table[at]!.chance / 2, 0];
    assert.deepEqual(rollDrops(table, () => draws.shift()!, m.level), [{ itemTypeId: item, qty: 1 }], m.typeId);
  }
});
