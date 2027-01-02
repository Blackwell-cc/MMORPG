// (G9.129 เจ้าของสั่ง 2 ม.ค. 2027) แผนที่โลกเปิดมาเห็นของดรอปทั้งแมพ · เทียบกับมอนที่เซิร์ฟเวอร์วางจริงและบอสที่เปิดอยู่ ทุกแมพใน MAP_LAYOUTS
// ไม่มีรายชื่อแมพในเทสต์นี้: แมพใหม่เข้ามาเอง ถ้าการ์ดขาดมอนหรือของ เทสต์แดงพร้อมชื่อแมพ
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// แมพที่ยังล็อกเปิดด้วยสวิตช์เดียวกับเซิร์ฟเวอร์ ต้องตั้งก่อนโหลดข้อมูลแมพ
const access = readFileSync(new URL("../../shared/src/data/west-access.ts", import.meta.url), "utf8");
for (const [name] of access.matchAll(/UPCLASS_\w+/g)) process.env[name] = "1";
const { MAP_LAYOUTS } = await import("@upclass/shared/data/maps.ts");
const { meadowCrowdPlans } = await import("@upclass/shared/data/meadow-crowd.ts");
const { FARM_CROWD, farmCrowdPlans } = await import("@upclass/shared/data/farm-crowd.ts");
const { wildCrowdPlans } = await import("@upclass/shared/data/wild-crowd.ts");
const { AMBER_TYPES, CAMP_TYPES, FOREST_TYPES, MILL_TYPES, STAIRS_TYPES, TOWER_TYPES } = await import("@upclass/shared/data/forest-monsters.ts");
const { ACCESSORY_DROP_GROUPS } = await import("@upclass/shared/data/accessories.generated.ts");
const { FIELD_BOSSES } = await import("@upclass/shared/data/field-bosses.ts");
const { ITEM_TYPES } = await import("@upclass/shared/data/items.ts");
const { MONSTER_TYPES } = await import("@upclass/shared/data/slime.ts");
const { dropOdds } = await import("@upclass/shared/rules/combat.ts");
const { fieldDrops } = await import("@upclass/shared/rules/assassin-drops.ts");
const { chanceText } = await import("../src/logic/bag-v88.ts");
const { BOSS_SOURCE, DROP_GROUPS, mapDrops, mapMonsters, monsterChance, monsterDrops } = await import("../src/logic/map-drops.ts");
const { mapLevels } = await import("../src/logic/map-levels.ts");
const { TH } = await import("../src/logic/text-th.ts");
const { portraitOf } = await import("../src/ui/atlas-field.ts");

const BASE: Record<string, readonly { typeId: string; level?: number }[]> = {
  "hollowwood-01": FOREST_TYPES, "forest-stairs-01": STAIRS_TYPES, "watchtower-01": TOWER_TYPES,
  "caravan-camp-01": CAMP_TYPES, "windmill-bluff-01": MILL_TYPES, "amber-root-01": AMBER_TYPES,
};
type Def = (typeof MONSTER_TYPES)[string];
/** มอนทุกตัวที่เซิร์ฟเวอร์วางในแมพ */
const placed = (id: string): Def[] => [
  ...(id === "meadow-01" ? meadowCrowdPlans() : Object.hasOwn(FARM_CROWD, id) ? farmCrowdPlans(id) : wildCrowdPlans(id)).map((m) => m.def),
  ...(BASE[id] ?? []) as Def[],
];
const maps = Object.keys(MAP_LAYOUTS);
/** มอนทุกตัวในแมพเป็นของแมพอื่น (ยืมมาก่อน ยังไม่เปิดออนไลน์ G9.122): การ์ดบอกว่ายังไม่มีมอนประจำพื้นที่ตามเดิม */
const homes = new Map(ACCESSORY_DROP_GROUPS.flatMap((g) => g.typeIds.map((t) => [t as string, g.mapId] as const)));
const borrowed = (id: string) => placed(id).every((m) => homes.has(m.typeId) && homes.get(m.typeId) !== id);
const hunting = maps.filter((id) => !borrowed(id));
const kind = (m: Def) => `${m.codexKey} Lv.${m.level}`;
const bossesOf = (id: string) => FIELD_BOSSES.filter((b) => b.open && b.mapId === id);

test("G9.129 the map card lists exactly the monsters the server places, on every map", () => {
  assert.ok(hunting.length >= 17, `${hunting.length} maps with their own monsters`);
  for (const id of maps) {
    const roster = mapMonsters(id);
    if (borrowed(id)) { assert.deepEqual(roster, [], id); continue; }
    assert.deepEqual(
      roster.flatMap((m) => m.levels.map((l) => `${m.def.codexKey} Lv.${l}`)).sort(),
      [...new Set(placed(id).map(kind))].sort(), `${id}: its monsters are not in the drop register (ACCESSORY_DROP_GROUPS)`);
    const levels = roster.flatMap((m) => m.levels);
    assert.deepEqual([Math.min(...levels), Math.max(...levels)], mapLevels(id), id);
    assert.ok(TH.mapNames[id], id);
  }
});

test("G9.129 whole map = everything its monsters and bosses can give: nothing missing, nothing extra, nothing twice", () => {
  for (const id of hunting) {
    const real = new Map<string, Set<string>>();
    const add = (item: string, who: string) => real.set(item, (real.get(item) ?? new Set()).add(who));
    for (const m of placed(id)) for (const d of fieldDrops(id, m)) add(d.itemTypeId, m.name);
    for (const b of bossesOf(id)) for (const l of b.loot) add(l.id, b.everyMs ? "บอสลับ" : "บอสของแมพ");
    const shown = mapDrops(id);
    assert.equal(new Set(shown.map((d) => d.itemTypeId)).size, shown.length, `${id}: an item is listed twice`);
    assert.deepEqual(shown.map((d) => d.itemTypeId).sort(), [...real.keys()].sort(), id);
    for (const d of shown) {
      assert.deepEqual(d.sources.map((s) => s.name).sort(), [...real.get(d.itemTypeId)!].sort(), `${id} ${d.itemTypeId}`);
      assert.ok(ITEM_TYPES[d.itemTypeId], d.itemTypeId);
    }
  }
});

test("G9.129 every chance is the one the single monster shows, and the real odds of the server", () => {
  for (const id of hunting) {
    const roster = mapMonsters(id), defs = placed(id);
    for (const d of mapDrops(id, roster)) for (const s of d.sources) {
      if (s.monster === undefined) {
        const rows = bossesOf(id).filter((b) => (b.everyMs ? BOSS_SOURCE.hourly : BOSS_SOURCE.big) === s.name).flatMap((b) => b.loot.filter((l) => l.id === d.itemTypeId));
        assert.ok(rows.some((r) => chanceText(r.chancePct / 100) === s.chance && r.qty === s.qty), `${id} ${d.itemTypeId}: ${s.chance} ×${s.qty}`);
        continue;
      }
      const m = roster[s.monster]!;
      assert.equal(s.name, m.def.name);
      assert.equal(s.chance, monsterChance(m, d.itemTypeId));
      assert.ok(monsterDrops(m).some((x) => x.itemTypeId === d.itemTypeId));
      const odds = defs.filter((x) => x.codexKey === m.def.codexKey).map((x) => dropOdds(fieldDrops(id, x), x.level).get(d.itemTypeId) ?? 0);
      assert.equal(s.best, Math.max(...odds), `${id} ${d.itemTypeId} ${s.name}`);
      for (const o of odds) if (o > 0) assert.ok(s.chance.includes(chanceText(o)), `${id} ${d.itemTypeId}: ${s.chance} / ${chanceText(o)}`);
    }
  }
});

test("G9.129 groups come in the fixed order, easiest first, bosses last and without their names", () => {
  const order = DROP_GROUPS.map(([g]) => g);
  const names = FIELD_BOSSES.map((b) => b.type.name);
  for (const id of hunting) {
    const shown = mapDrops(id);
    const at = shown.map((d) => order.indexOf(d.group));
    assert.deepEqual(at, [...at].sort((a, b) => a - b), id);
    for (const row of [...order.map((g) => shown.filter((d) => d.group === g).map((d) => d.sources[0]!)), ...shown.map((d) => d.sources)])
      row.slice(1).forEach((s, i) => {
        const before = row[i]!;
        if ((before.monster === undefined) === (s.monster === undefined)) assert.ok(before.best >= s.best, `${id}: ${before.chance} before ${s.chance}`);
        else assert.equal(s.monster, undefined, `${id}: a boss stands before a monster`);
      });
    for (const d of shown) for (const s of d.sources) assert.ok(!names.includes(s.name), s.name);
    for (const d of shown) if (d.pool === "mapRare") assert.equal(d.group, "mapRare");
  }
  assert.deepEqual(new Set(mapDrops("meadow-01").map((d) => d.group)), new Set(["equipment", "mapRare", "material", "use", "other"]));
});

test("G9.129 every monster on a card has its own picture", () => {
  for (const id of hunting) {
    const seen = new Set<string>();
    for (const { def } of mapMonsters(id)) {
      const { url, tile } = portraitOf(def);
      const where = `${id} ${def.codexKey}`;
      if (tile !== undefined) assert.ok(tile >= 0 && tile < 6, where);
      if (url?.startsWith("file:")) assert.ok(existsSync(fileURLToPath(url)), `${where}: ${url}`);
      else if (url) assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), `${where}: ${url}`);
      else assert.equal(id, "meadow-01", where);
      assert.ok(!seen.has(`${url} ${tile}`), `${where}: same picture twice`);
      seen.add(`${url} ${tile}`);
    }
  }
});
