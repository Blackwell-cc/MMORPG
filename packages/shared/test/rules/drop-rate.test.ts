// (G6.109 เจ้าของสั่ง 27 ธ.ค. 2026) ของตกน้อยลง: ราว 40% ของมอนให้ของ อุปกรณ์เหลือครึ่งและไม่เกินเพดานต่อตัว ของหายากสุดเท่าเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMON_POOLS, COMMON_PRICE_RATE, DROP_RATE, GEAR_CAP, dropRateOf, gearCapOf } from "../../src/data/drop-rate.ts";
import { AMBER_RECIPES } from "../../src/data/amber.generated.ts";
import { CAMP_RECIPES } from "../../src/data/camp.generated.ts";
import { MILL_RECIPES } from "../../src/data/windmill.generated.ts";
import { TOWER_RECIPES } from "../../src/data/tower.generated.ts";
import { POTION_RECIPES } from "../../src/data/recipes.ts";
import { SHOP_STOCK, buyPriceOf, sellPriceOf } from "../../src/data/shop.ts";
import { MONSTER_TYPES, type DropChance } from "../../src/data/slime.ts";
import { equipmentOf } from "../../src/data/equipment.ts";
import { ITEM } from "../../src/data/items.ts";
import { FARM_CROWD, farmCrowdPlans } from "../../src/data/farm-crowd.ts";
import { meadowCrowdPlans } from "../../src/data/meadow-crowd.ts";
import { WILD_CROWD, NATIVE_CROWD, wildCrowdPlans } from "../../src/data/wild-crowd.ts";
import { dropOdds, pickDrop, rollDrops } from "../../src/rules/combat.ts";
import { byPartySize, PARTY } from "../../src/data/party.ts";
import { planKillDrops, type KillParty } from "../../src/rules/party.ts";
import { createRng } from "../../src/rules/random.ts";

// G6.112 rolls independent personal rewards, outside normal map drop budgets.
const types = Object.values(MONSTER_TYPES).filter(t=>!t.boss);
const sum = (odds: ReadonlyMap<string, number>) => [...odds.values()].reduce((n, p) => n + p, 0);
/** โอกาสสุดท้ายในตารางของ Codex ก่อนลด: ตารางที่สุ่มแยกแถวเก็บไว้ใน winnerChance · ตารางสุ่มครั้งเดียว chance คือค่านั้นอยู่แล้ว */
// (G6.103 G6.104) สองแมพใหม่ใส่ winnerChance เป็นโอกาสหลังลดแล้ว โอกาสก่อนลดจึงเป็น chance
const RING = /^hollow\.(wc|ec|sv|jc|fg|sw|iq|mm|tp)-/;
const ringRows = new Set<DropChance>(types.filter((t) => RING.test(t.typeId)).flatMap((t) => [...t.drops]));
const ringRow = (row: DropChance) => ringRows.has(row) || /^(wc|ec|sv|jc|fg|sw|iq|mm|tp)-/.test(row.itemTypeId);
const STORM_HERBS = /^hollow\.tp-(coil|jaw|arch)\./;
const codexFinal = (row: DropChance) => (ringRow(row) ? row.chance : row.winnerChance ?? row.chance);
/** (G7.14) แหวนอำพันตกแยกจากเพดานอุปกรณ์เหมือนก่อนสวมได้ · ชิ้นอื่นจึงไม่ตกยากขึ้น */
const capped = (id: string) => id !== ITEM.amberRing && !!equipmentOf(id);
/** โอกาสได้ชิ้นสวมใส่ชิ้นใดก็ได้ต่อการล้ม 1 ตัว (รวมของหายากประจำแมพที่สวมได้) */
const gearOdds = (table: readonly DropChance[], level: number | undefined) => [...dropOdds(table, level)].reduce((n, [id, p]) => n + (capped(id) ? p : 0), 0);
/** ค่าก่อนเพดาน: อุปกรณ์เหลือครึ่งหนึ่ง ของหายากเท่าเดิม */
const halfGear = (table: readonly DropChance[]) => table.reduce((n, r) => n + (capped(r.itemTypeId) ? codexFinal(r) * dropRateOf(r.pool) : 0), 0);

test("มอนทุกชนิด: ราว 40% ให้ของ และโอกาสใหม่ = โอกาสสุดท้ายเดิมของ Codex × อัตราของกลุ่ม", () => {
  assert.equal(types.length, 394); // G6.104 +18 ซากนครสุริยศิลา (มอน 6 ชนิด Lv 42–52) · G6.228 +23 Whitecrown profiles
  // G6.223 หุบเขาศิลาหยก 19 แถว · G6.105 +18 · G6.103 G6.104 แอ่งจันทร์สะท้อน 16 แถว ที่ราบอัสนีบาต 17 แถว · G6.103 หุบสนระฆังเก่า 13 แถว · G6.104 เนินเหมยชายสน 18 แถว
  for (const def of types) {
    const odds = dropOdds(def.drops, def.level);
    assert.ok(sum(odds) > 0.38 && sum(odds) < 0.43, `${def.typeId} ${(100 * sum(odds)).toFixed(1)}%`);
    for (const row of def.drops) {
      assert.ok(row.pool !== undefined && row.pool in DROP_RATE, `${def.typeId} ${row.itemTypeId} กลุ่ม ${row.pool}`);
      if (row.pool === "equipment") assert.ok(odds.get(row.itemTypeId)! <= codexFinal(row) * DROP_RATE.equipment! + 1e-12, `${def.typeId} ${row.itemTypeId}`);
      else assert.ok(Math.abs(odds.get(row.itemTypeId)! - codexFinal(row) * dropRateOf(row.pool)) < 1e-9, `${def.typeId} ${row.itemTypeId}`);
    }
  }
});

test("เพดานอุปกรณ์: มอน Lv 8 ขึ้นไปไม่เกิน 1 ใน 220 ต่ำกว่านั้นไม่เกิน 1 ใน 120 · ตารางที่ต่ำอยู่แล้วเท่าเดิม · สัดส่วนระหว่างชิ้นคงเดิม", () => {
  assert.deepEqual(GEAR_CAP, { highFrom: 8, low: 1 / 120, high: 1 / 220 });
  assert.deepEqual([7, 8, 42].map((lv) => Math.round(1 / gearCapOf(lv))), [120, 220, 220]);
  // ทุกตัวที่เกิดจริงทุกแมพ (มอนทุ่งชนิดเดียวมีหลายเลเวล) รวมกับมอนทุกชนิดในข้อมูล
  const placed = [meadowCrowdPlans(), ...Object.keys(FARM_CROWD).map(farmCrowdPlans), ...Object.keys(WILD_CROWD).map(wildCrowdPlans), ...Object.keys(NATIVE_CROWD).map(wildCrowdPlans)].flat().map((p) => p.def);
  assert.ok(placed.length > 2000);
  const seen = new Set<string>();
  let capped = 0;
  let same = 0;
  for (const def of [...types, ...placed]) {
    if (seen.has(`${def.typeId}@${def.level}`)) continue;
    seen.add(`${def.typeId}@${def.level}`);
    const cap = def.level! >= 8 ? 1 / 220 : 1 / 120;
    const was = halfGear(def.drops);
    const now = gearOdds(def.drops, def.level);
    assert.ok(now <= cap + 1e-9, `${def.typeId} Lv ${def.level} 1 ใน ${(1 / now).toFixed(0)}`);
    assert.ok(Math.abs(now - Math.min(was, cap)) < 1e-9, `${def.typeId} Lv ${def.level} ควรเป็น 1 ใน ${(1 / Math.min(was, cap)).toFixed(0)}`);
    if (was > cap) capped++;
    else same++;
    const odds = dropOdds(def.drops, def.level);
    const ratios = def.drops.filter((r) => r.pool === "equipment").map((r) => odds.get(r.itemTypeId)! / codexFinal(r));
    for (const x of ratios) assert.ok(Math.abs(x - ratios[0]!) < 1e-9, `${def.typeId} สัดส่วนระหว่างชิ้น`);
  }
  assert.ok(capped > 40 && same > 40, `ติดเพดาน ${capped} เท่าเดิม ${same}`);
});

test("ปาร์ตี้แบบของใครของมัน: เพดานคิดจากตารางเต็มของมอน แล้วจึงคูณส่วนแบ่งของแต่ละคน", () => {
  const def = MONSTER_TYPES["hollow.slate-pangolin.15"]!;
  const eligible = ["a", "b", "c"];
  const party: KillParty = { partyId: "p", exp: "equal", loot: "personal", eligible, turn: (list) => list[0]! };
  const N = 150_000;
  const rng = createRng(220);
  let gear = 0;
  let all = 0;
  for (let i = 0; i < N; i++) {
    for (const d of planKillDrops({ table: def.drops, level: def.level, shares: [{ playerId: "a", damage: 1 }], partyOf: () => party, rng, stackCap: () => 1 })) {
      all++;
      if (equipmentOf(d.itemTypeId)) gear++;
    }
  }
  const factor = byPartySize(PARTY.loot.personalChance, 3);
  const want = N * 3 * factor * gearOdds(def.drops, def.level);
  // ตารางที่คูณแล้วชนกันน้อยลงเล็กน้อย จึงเผื่อ 10% กับความคลาดเคลื่อนของการสุ่ม
  assert.ok(Math.abs(gear - want) < 0.1 * want + 4 * Math.sqrt(want), `อุปกรณ์ ${gear} คาด ${want.toFixed(0)} (ของทั้งหมด ${all})`);
});

test("ของหายากประจำแมพและสมบัติเท่าเดิม · อุปกรณ์เหลือครึ่งหนึ่งก่อนเพดาน · ของทั่วไปรับส่วนลดเท่ากัน", () => {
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
    for (let i = 0; i < N; i++) for (const d of rollDrops(def.drops, rng, def.level)) got.set(d.itemTypeId, (got.get(d.itemTypeId) ?? 0) + 1);
    for (const [id, p] of dropOdds(def.drops, def.level)) {
      const sd = Math.sqrt(N * p * (1 - p));
      assert.ok(Math.abs((got.get(id) ?? 0) - N * p) <= 4 * sd + 1, `${def.typeId} ${id} ${got.get(id) ?? 0} คาด ${(N * p).toFixed(0)}`);
    }
  }
});

test("แถวที่ไม่ผ่านอัตรา = ไม่ดรอป ไม่เลื่อนไปแถวอื่น · อัตรา 1 ไม่ใช้เลขสุ่มเพิ่ม", () => {
  const row = (pool: string | undefined, itemTypeId = "x"): DropChance => ({ itemTypeId, chance: 1, min: 1, max: 1, pool });
  const seq = (...n: number[]) => () => n.shift()!;
  assert.deepEqual(rollDrops([row("material")], seq(0, 0.42), 1), [{ itemTypeId: "x", qty: 1 }]);
  assert.deepEqual(rollDrops([row("material")], seq(0, 0.43), 1), []);
  // อุปกรณ์แถวเดียว 100%: เก็บไว้เท่าเพดานพอดี
  assert.deepEqual(rollDrops([row("equipment")], seq(0, 1 / 121), 7), [{ itemTypeId: "x", qty: 1 }]);
  assert.deepEqual(rollDrops([row("equipment")], seq(0, 1 / 121), 8), []);
  assert.deepEqual(rollDrops([row("equipment")], seq(0, 1 / 221), 8), [{ itemTypeId: "x", qty: 1 }]);
  assert.deepEqual(rollDrops([row("equipment"), row("treasure", "y")], seq(0, 0, 0.5), 8), []);
  let calls = 0;
  for (const pool of ["treasure", "mapRare", "collectible", undefined]) assert.equal(rollDrops([row(pool)], () => (calls++, 0), 8).length, 1);
  assert.equal(calls, 4);
  assert.equal(pickDrop([], () => 0), undefined);
});

test("ราคารับซื้อ: ของทั่วไปแพงขึ้น รายได้ต่อตัวลดไม่เกินครึ่ง (ส่วนที่ลดเกิน 30% มาจากอุปกรณ์ที่หายไป) · ของอื่นราคาเดิม", () => {
  const brew = new Set(POTION_RECIPES.flatMap((r) => r.ingredients.map((i) => i.itemTypeId)));
  const before = (row: DropChance) => {
    const now = sellPriceOf(row.itemTypeId)!;
    return COMMON_POOLS.includes(row.pool!) && !brew.has(row.itemTypeId) ? now / COMMON_PRICE_RATE : now;
  };
  // เฉลี่ยทั้งแมพ (คำนำหน้ารหัสของแถวแรก) · มอนตัวแรก Lv 1 เยลลี่ขึ้นราคาไม่ได้ (ส่วนผสมยา) จึงลดมากกว่า
  const maps = new Map<string, { was: number; now: number; gear: number }>();
  for (const def of types) {
    if (def.typeId === "slime.leaf" || RING.test(def.typeId)) continue; // สองแมพใหม่ดูที่เทสต์ G6.187 ท้ายไฟล์
    const key = def.drops.find((r) => r.pool === "material")!.itemTypeId.split(/[-.]/)[0]!;
    const m = maps.get(key) ?? { was: 0, now: 0, gear: 0 };
    for (const r of def.drops) {
      m.was += codexFinal(r) * before(r);
      const now = dropOdds(def.drops, def.level).get(r.itemTypeId)!;
      m.now += now * sellPriceOf(r.itemTypeId)!;
      if (equipmentOf(r.itemTypeId)) m.gear += (codexFinal(r) - now) * sellPriceOf(r.itemTypeId)!;
    }
    maps.set(key, m);
  }
  assert.equal(maps.size, 14); // G6.104 เพิ่มซากนครสุริยศิลา (sr) และเนินเหมยชายสน (pr)
  for (const [key, m] of maps) {
    const cut = 1 - m.now / m.was;
    const loot = cut - m.gear / m.was;
    // Wind Rise launched after G6.109. There was no pre-cut native pool.
    // Pin the approved expected sale value rather than inventing a prior price.
    if(key==="wr")assert.ok(Math.abs(m.now/18-15.8577333333333)<1e-9);
    // (G6.103) หุบสนระฆังเก่าเปิดหลังลดของตกเหมือนกัน: ตรึงรายได้คาดหวังต่อตัวของที่เปิดจริงแทน
    else if (key === "bp") assert.ok(Math.abs(m.now / 13 - 15.96192307692311) < 1e-9, `bp ${m.now / 13}`);
    // (G6.104) ซากนครสุริยศิลาเปิดหลังลดของตก: ตรึงรายได้ของตารางที่รับไว้ (coord/sun-ruins-52/drops/plan.json ช่อง price ซึ่งคูณ 2.3 แล้ว)
    else if (key === "pb40") assert.ok(Math.abs(m.now / 15 - 14.71928) < 1e-6, "pb40 "+m.now/15);
    else if (key === "sr") assert.ok(Math.abs(m.now / 18 - 17.763394444444444) < 1e-6, `sr ${m.now / 18}`);
    // G6.104: Plum Ridge was released after the rate cut and now drops Warrior gear only.
    else if (key === "pr") assert.ok(Math.abs(m.now / 18 - 18.528766666666666) < 1e-9, `pr ${m.now / 18}`);
    else assert.ok(cut > 0.14 && cut < 0.42, `${key} รายได้ลด ${(100 * cut).toFixed(1)}%`);
    assert.ok(loot < 0.15, `${key} ของทั่วไปทำให้รายได้ลด ${(100 * loot).toFixed(1)}%`);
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

// (G6.185 แชมป์ 1 ม.ค. 2027) สองแมพนี้ยังปิดอยู่ ต้องผ่านสองข้อนี้ก่อนเปิด
const coinsPerKill = (re: RegExp) => {
  const list = types.filter((t) => re.test(t.typeId));
  return list.reduce((n, t) => n + [...dropOdds(t.drops, t.level)].reduce((m, [id, p]) => m + p * (sellPriceOf(id) ?? 0), 0), 0) / list.length;
};
test("G6.187 แอ่งจันทร์สะท้อนและที่ราบอัสนีบาต: รายได้ต่อตัวไม่เกินเนินเหมยชายสน 25%", () => {
  const plum = coinsPerKill(/^hollow\.pr-/);
  for (const re of [/^hollow\.sv-/, /^hollow\.jc-/, /^hollow\.fg-/, /^hollow\.sw-/, /^hollow\.iq-/, /^hollow\.mm-/, /^hollow\.tp-/]) assert.ok(coinsPerKill(re) <= plum * 1.25, `${re} ${coinsPerKill(re).toFixed(1)} เทียบ ${plum.toFixed(1)}`);
});
test("G6.189 ขดเด้งล่อฟ้า เขี้ยวผาเสี้ยวจันทร์ ทวารกลืนพายุ: ราว 40% ให้ของเหมือนมอนอื่น", () => {
  for (const t of types.filter((t) => STORM_HERBS.test(t.typeId))) assert.ok(sum(dropOdds(t.drops, t.level)) > 0.38, t.typeId);
});
