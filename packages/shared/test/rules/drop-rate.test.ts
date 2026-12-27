// (G6.109 เจ้าของสั่ง 27 ธ.ค. 2026) ของตกน้อยลง: ราว 40% ของมอนให้ของ อุปกรณ์เหลือครึ่ง ของหายากสุดเท่าเดิม และเงินยังพอใช้
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_POOLS, COMMON_PRICE_RATE, DROP_RATE, dropRateOf } from "../../src/data/drop-rate.ts";
import { AMBER_RECIPES } from "../../src/data/amber.generated.ts";
import { CAMP_RECIPES } from "../../src/data/camp.generated.ts";
import { MILL_RECIPES } from "../../src/data/windmill.generated.ts";
import { TOWER_RECIPES } from "../../src/data/tower.generated.ts";
import { POTION_RECIPES } from "../../src/data/recipes.ts";
import { SHOP_STOCK, buyPriceOf, sellPriceOf } from "../../src/data/shop.ts";
import { MONSTER_TYPES, type DropChance } from "../../src/data/slime.ts";
import { dropOdds, pickDrop, rollDrops } from "../../src/rules/combat.ts";
import { createRng } from "../../src/rules/random.ts";

const types = Object.values(MONSTER_TYPES);
const sum = (odds: ReadonlyMap<string, number>) => [...odds.values()].reduce((n, p) => n + p, 0);
/** โอกาสสุดท้ายในตารางของ Codex ก่อนลด: ตารางที่สุ่มแยกแถวเก็บไว้ใน winnerChance · ตารางสุ่มครั้งเดียว chance คือค่านั้นอยู่แล้ว */
const codexFinal = (row: DropChance) => row.winnerChance ?? row.chance;

test("มอนทุกชนิด: ราว 40% ให้ของ และโอกาสใหม่ = โอกาสสุดท้ายเดิมของ Codex × อัตราของกลุ่ม", () => {
  assert.equal(types.length, 132);
  for (const def of types) {
    const odds = dropOdds(def.drops);
    assert.ok(sum(odds) > 0.38 && sum(odds) < 0.43, `${def.typeId} ${(100 * sum(odds)).toFixed(1)}%`);
    for (const row of def.drops) {
      assert.ok(row.pool !== undefined && row.pool in DROP_RATE, `${def.typeId} ${row.itemTypeId} กลุ่ม ${row.pool}`);
      assert.ok(Math.abs(odds.get(row.itemTypeId)! - codexFinal(row) * dropRateOf(row.pool)) < 1e-9, `${def.typeId} ${row.itemTypeId}`);
    }
  }
});

test("ของหายากประจำแมพและสมบัติเท่าเดิม · อุปกรณ์เหลือครึ่งหนึ่ง · ของทั่วไปรับส่วนลดเท่ากัน", () => {
  assert.equal(DROP_RATE.mapRare, 1);
  assert.equal(DROP_RATE.treasure, 1);
  assert.equal(DROP_RATE.collectible, 1);
  assert.equal(DROP_RATE.equipment, 0.5);
  assert.deepEqual(COMMON_POOLS.map((p) => DROP_RATE[p]), [0.43, 0.43, 0.43]);
  assert.equal(dropRateOf(undefined), 1);
  assert.equal(dropRateOf("toString"), 1);
});

test("สุ่มจริงตรงกับโอกาสที่หน้าจอบอก ทั้งสามแบบตาราง", () => {
  // ทุ่ง (สุ่มแยกแถว) · ป่าโพรงไม้ (ของหายากก่อน) · บันไดป่า (รหัสขึ้นต้น) · ถ้ำผลึก (selection)
  const picks = ["meadow.", "hw-", "fs-", "cv-"].map((p) => types.find((d) => d.drops[0]!.itemTypeId.startsWith(p) || d.drops.some((r) => p === "cv-" && r.itemTypeId.startsWith(p) && r.selection))!);
  assert.equal(new Set(picks).size, 4);
  const N = 120_000;
  for (const def of picks) {
    const rng = createRng(6109);
    const got = new Map<string, number>();
    for (let i = 0; i < N; i++) for (const d of rollDrops(def.drops, rng)) got.set(d.itemTypeId, (got.get(d.itemTypeId) ?? 0) + 1);
    for (const [id, p] of dropOdds(def.drops)) {
      const sd = Math.sqrt(N * p * (1 - p));
      assert.ok(Math.abs((got.get(id) ?? 0) - N * p) <= 4 * sd + 1, `${def.typeId} ${id} ${got.get(id) ?? 0} คาด ${(N * p).toFixed(0)}`);
    }
  }
});

test("แถวที่ไม่ผ่านอัตรา = ไม่ดรอป ไม่เลื่อนไปแถวอื่น · อัตรา 1 ไม่ใช้เลขสุ่มเพิ่ม", () => {
  const row = (pool: string | undefined, itemTypeId = "x"): DropChance => ({ itemTypeId, chance: 1, min: 1, max: 1, pool });
  const seq = (...n: number[]) => () => n.shift()!;
  assert.deepEqual(rollDrops([row("material")], seq(0, 0.42)), [{ itemTypeId: "x", qty: 1 }]);
  assert.deepEqual(rollDrops([row("material")], seq(0, 0.43)), []);
  assert.deepEqual(rollDrops([row("equipment")], seq(0, 0.49)), [{ itemTypeId: "x", qty: 1 }]);
  assert.deepEqual(rollDrops([row("equipment"), row("treasure", "y")], seq(0, 0, 0.5)), []);
  let calls = 0;
  for (const pool of ["treasure", "mapRare", "collectible", undefined]) assert.equal(rollDrops([row(pool)], () => (calls++, 0)).length, 1);
  assert.equal(calls, 4);
  assert.equal(pickDrop([], () => 0), undefined);
});

test("ราคารับซื้อ: ของทั่วไปแพงขึ้น รายได้ต่อตัวลดราว 15–30% · ของอื่นราคาเดิม", () => {
  const brew = new Set(POTION_RECIPES.flatMap((r) => r.ingredients.map((i) => i.itemTypeId)));
  const before = (row: DropChance) => {
    const now = sellPriceOf(row.itemTypeId)!;
    return COMMON_POOLS.includes(row.pool!) && !brew.has(row.itemTypeId) ? now / COMMON_PRICE_RATE : now;
  };
  // เฉลี่ยทั้งแมพ (คำนำหน้ารหัสของแถวแรก) · มอนตัวแรก Lv 1 เยลลี่ขึ้นราคาไม่ได้ (ส่วนผสมยา) จึงลดมากกว่า
  const maps = new Map<string, { was: number; now: number }>();
  for (const def of types) {
    if (def.typeId === "slime.leaf") continue;
    const key = def.drops.find((r) => r.pool === "material")!.itemTypeId.split(/[-.]/)[0]!;
    const m = maps.get(key) ?? { was: 0, now: 0 };
    for (const r of def.drops) {
      m.was += codexFinal(r) * before(r);
      m.now += dropOdds(def.drops).get(r.itemTypeId)! * sellPriceOf(r.itemTypeId)!;
    }
    maps.set(key, m);
  }
  assert.equal(maps.size, 9);
  for (const [key, m] of maps) {
    const cut = 1 - m.now / m.was;
    assert.ok(cut > 0.14 && cut < 0.3, `${key} รายได้ลด ${(100 * cut).toFixed(1)}%`);
  }
});

test("ไม่มีทางซื้อมาขายไป: ยาขายถูกกว่าซื้อและถูกกว่าส่วนผสม · ปรุงเองยังคุ้มกว่าซื้อ · อุปกรณ์ที่ทำขายขาดทุนเสมอ", () => {
  const worth = (list: readonly { qty: number; itemTypeId: string }[]) => list.reduce((n, i) => n + i.qty * sellPriceOf(i.itemTypeId)!, 0);
  for (const [npc, stock] of Object.entries(SHOP_STOCK)) for (const s of stock) assert.ok((sellPriceOf(s.itemTypeId) ?? 0) < s.price, `${npc} ${s.itemTypeId}`);
  for (const r of POTION_RECIPES) {
    assert.ok(sellPriceOf(r.itemTypeId)! < worth(r.ingredients), `${r.itemTypeId} ปรุงแล้วขายไม่ได้กำไร`);
    assert.ok(worth(r.ingredients) < buyPriceOf("potion-seller", r.itemTypeId)!, `${r.itemTypeId} ปรุงเองถูกกว่าซื้อ`);
    // ส่วนผสมไม่มีร้านไหนขาย
    for (const i of r.ingredients) assert.ok(!Object.values(SHOP_STOCK).flat().some((s) => s.itemTypeId === i.itemTypeId), i.itemTypeId);
  }
  for (const r of [...TOWER_RECIPES, ...CAMP_RECIPES, ...MILL_RECIPES, ...AMBER_RECIPES]) {
    const cost = r.fee + worth(r.ingredients.map((i) => ({ itemTypeId: i.id, qty: i.qty })));
    assert.ok(sellPriceOf(r.output)! < cost, `${r.output} ขาย ${sellPriceOf(r.output)} ทุน ${cost}`);
  }
});
