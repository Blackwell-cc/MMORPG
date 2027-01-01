import { withLevelBreak } from "@upclass/shared/data/slime.ts";
// (G6.3 / G7.21 / G18.10 แชมป์ 15 ธ.ค. 2026) จุดเกิดมอนทุ่งใบอ่อนบนผังจริง · ตารางวางของดรอป · ของใหม่เก็บ ขาย ซื้อคืน บันทึกข้ามการปิดเปิด
// โหมดทดลองเล่น: ของตั้งต้นครั้งเดียว เซฟแยกไฟล์ โหมดปกติไม่ได้อะไรและสวิตช์ BREAK ยังปิด · ค่าทั้งหมดเป็นค่าทดลอง ยังไม่อนุมัติ
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import type { ItemStack } from "@upclass/shared";
import { SKILL_STEP_RANK, GROWTH } from "@upclass/shared/data/growth.ts";
import { ITEM, MEADOW_LOOT_ITEM_IDS } from "@upclass/shared/data/items.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { SELL_PRICES } from "@upclass/shared/data/shop.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { YOUNGLEAF_SITES, YOUNGLEAF_SPAWN_MIN_DISTANCE, YOUNGLEAF_TYPES } from "@upclass/shared/data/youngleaf.ts";
import { compileCollision, emptyCollisionWorld, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { distance } from "@upclass/shared/rules/geometry.ts";
import { skillPointsEarned } from "@upclass/shared/rules/growth.ts";
import { DROP_GAP, DROP_GRID, DROP_RADIUS, layoutDrops } from "../../src/loot/drop-layout.ts";
import { DEFAULT_SAVE_FILE } from "../../src/persistence/durable-services.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { WALLET_STACK_ID } from "../../src/persistence/sqlite-backend.ts";
import {
  PLAYTEST_SAVE_FILE,
  PLAYTEST_START,
  playtestFromEnv,
  playtestOn,
  playtestSkillPointsNeeded,
  resolvePlaytestSaveFile,
  setPlaytest,
  withPlaytestStart,
} from "../../src/playtest.ts";
import { currentFieldRoomConfig, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { planYoungleaf } from "../../src/rooms/spawns.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const world = compileCollision(MEADOW_01);
const spawn = MEADOW_01.spawn;

test("ผังจริง: มอนทุ่งใบอ่อน 15 ตัว ชนิดละ 3 อยู่ในแมพ ไม่ทับของกีดขวาง ห่างจุดเกิดผู้เล่น ≥ 402 รหัสไม่ซ้ำ ผลเดิมทุกครั้ง", () => {
  const plan = planYoungleaf(world, spawn, YOUNGLEAF_SITES);
  assert.equal(plan.length, 15);
  assert.deepEqual(plan, planYoungleaf(world, spawn, YOUNGLEAF_SITES), "ไม่ใช้ตัวสุ่ม");
  assert.equal(new Set(plan.map((p) => p.id)).size, 15);
  for (const t of YOUNGLEAF_TYPES) {
    const prefix = t.typeId.split(".")[0];
    assert.deepEqual(
      plan.filter((p) => p.def === MONSTER_TYPES[t.typeId]).map((p) => p.id),
      [1, 2, 3].map((n) => `${prefix}-${n}`),
      t.typeId,
    );
  }
  for (const p of plan) {
    const r = p.def.bodyRadius;
    assert.ok(!isBlocked(world, p.home.x, p.home.y, r), `${p.id} ไม่ทับของ (${p.home.x.toFixed(0)}, ${p.home.y.toFixed(0)})`);
    assert.ok(distance(p.home, spawn) >= YOUNGLEAF_SPAWN_MIN_DISTANCE, `${p.id} ห่างจุดเกิด ${distance(p.home, spawn).toFixed(0)}`);
    assert.ok(p.home.x >= r && p.home.x <= MEADOW_01.width - r && p.home.y >= r && p.home.y <= MEADOW_01.height - r, `${p.id} ในแมพ`);
  }
  // จุดของ Codex ที่อยู่ไกลพอและว่างอยู่แล้ว ใช้ตรงตามนั้น (ไม่ขยับ)
  const far = YOUNGLEAF_SITES.map((s, i) => [s, plan[i]!] as const).filter(([s]) => Math.hypot(s.dx, s.dy) >= YOUNGLEAF_SPAWN_MIN_DISTANCE);
  const exact = far.filter(([s, p]) => p.home.x === spawn.x + s.dx && p.home.y === spawn.y + s.dy);
  assert.ok(exact.length >= far.length - 3, `จุดที่ไกลพอส่วนใหญ่ใช้ตรงตามที่ Codex วาง (${exact.length}/${far.length})`);
});

test("จุดที่ใกล้จุดเกิดเกิน 402 ถูกเลื่อนออกตามแนวเดิม · จุดในของกีดขวางย้ายไปที่ว่าง", () => {
  const empty = emptyCollisionWorld(4000, 3000);
  const s = { x: 2000, y: 1500 };
  const [near] = planYoungleaf(empty, s, [{ typeId: "goblin.rookie", dx: -100, dy: 0 }]);
  assert.deepEqual(near!.home, { x: 2000 - 402, y: 1500 });
  const rock: CollisionWorld = { ...empty, circles: [{ x: 2600, y: 1500, r: 60 }] };
  const [moved] = planYoungleaf(rock, s, [{ typeId: "crab.pebble", dx: 600, dy: 0 }]);
  assert.ok(!isBlocked(rock, moved!.home.x, moved!.home.y, 22));
  assert.ok(distance(moved!.home, s) >= 402);
  assert.throws(() => planYoungleaf(empty, s, [{ typeId: "nope.none", dx: 600, dy: 0 }]), /ไม่มีชนิดมอน/);
});

test("ห้องจริง (ค่าเริ่ม): จุดของ Codex ครบ 15 จุด · เปิด BREAK ทั้งโหมดปกติและทดลอง", () => {
  const before = setPlaytest(false);
  try {
    resetFieldRoomConfig();
    let cfg = currentFieldRoomConfig();
    assert.equal(cfg.youngleafSites, YOUNGLEAF_SITES);
    assert.equal(cfg.youngleafMinDistance, 402);
    assert.equal(cfg.monsterBreak, true, "เปิดโล่โดยไม่ต้องใช้เซฟทดลอง");
    setPlaytest(true);
    resetFieldRoomConfig();
    cfg = currentFieldRoomConfig();
    assert.equal(cfg.monsterBreak, true, "โหมดทดลอง: เปิด");
  } finally {
    setPlaytest(before);
    resetFieldRoomConfig();
  }
});

test("ตารางวางของดรอป: 3 คอลัมน์ ห่าง 60×52 · 1 ชิ้นอยู่ใต้จุดตาย 14 · 7 ชิ้นไม่ทับกัน · ข้างก้อนหินย้ายไปที่ว่าง", () => {
  const empty = emptyCollisionWorld(2000, 2000);
  const at = { x: 1000, y: 1000 };
  assert.deepEqual(layoutDrops(empty, at, 0), []);
  assert.deepEqual(layoutDrops(empty, at, 1), [{ x: 1000, y: 1000 + DROP_GRID.offsetY }]);
  assert.deepEqual(
    layoutDrops(empty, at, 3).map((p) => p.x),
    [1000 - DROP_GRID.dx, 1000, 1000 + DROP_GRID.dx],
  );
  const seven = layoutDrops(empty, at, 7);
  assert.equal(seven.length, 7);
  for (const [i, p] of seven.entries()) for (const q of seven.slice(i + 1)) assert.ok(distance(p, q) >= DROP_GAP);
  const rock: CollisionWorld = { ...empty, circles: [{ x: 1000, y: 1000, r: 50 }] };
  const around = layoutDrops(rock, at, 7);
  for (const [i, p] of around.entries()) {
    assert.ok(!isBlocked(rock, p.x, p.y, DROP_RADIUS), `ชิ้นที่ ${i} ไม่ทับหิน`);
    for (const q of around.slice(i + 1)) assert.ok(distance(p, q) >= DROP_GAP - 1e-9, "ไม่ทับกัน");
  }
});

// ---- ของใหม่ผ่านระบบบันทึกจริง (SQLite) ----

const qtyOf = (bag: ItemStack[], type: string) => bag.filter((st) => st.itemTypeId === type).reduce((sum, st) => sum + st.qty, 0);
const coinsOf = (bag: ItemStack[]) => qtyOf(bag, ITEM.coin);
const BUYER = "town-buyer";
const SOME = [ITEM.hibiscus, ITEM.youngLeaf, ITEM.shellShard, ITEM.jellyPearl, ITEM.silverBadge, ITEM.amberRing] as const;

/** ดรอปหลายชิ้นจากมอนตัวเดียว (เหมือนห้องส่งมา: มีตำแหน่งจากตาราง) แล้วเก็บทีละชิ้น */
async function killAndLoot(s: DurableServices, playerId: string, tag: string) {
  const spots = layoutDrops(emptyCollisionWorld(2000, 2000), { x: 500, y: 500 }, SOME.length);
  const drops = s.loot.spawnDrops({
    monsterId: `goblin-1`,
    x: 500,
    y: 500,
    topDamagePlayerId: playerId,
    now: 0,
    drops: SOME.map((itemTypeId, i) => ({ itemTypeId, qty: itemTypeId === ITEM.amberRing ? 1 : 3, ...spots[i]! })),
  });
  assert.deepEqual(
    drops.map((d) => ({ x: d.x, y: d.y })),
    spots,
    "ตำแหน่งที่ห้องวางถูกเก็บตามนั้น",
  );
  for (const d of drops) {
    const got = await s.loot.pickup({ requestId: `${tag}-${d.dropId}`, playerId, playerX: d.x, playerY: d.y, dropId: d.dropId, now: 1 });
    assert.equal(got.ok, true, `เก็บ ${d.itemTypeId}`);
  }
}

test("ของใหม่: ดรอปหลายชิ้น เก็บครบ ขายทั้งตะกร้าได้ราคาตาม JSON ซื้อคืนได้ครบ", async (t) => {
  const s = memorySaves(t, { shop: { clock: () => 1_000_000 } });
  const me = (await s.save.loadOrCreatePlayer("yl-shop", "Seller")).playerId;
  await killAndLoot(s, me, "a");
  let bag = await s.save.getInventory(me);
  for (const id of SOME) assert.equal(qtyOf(bag, id), id === ITEM.amberRing ? 1 : 3, id);
  const lines = bag.filter((st) => st.stackId !== WALLET_STACK_ID).map((st) => ({ stackId: st.stackId, qty: st.qty }));
  const sale = await s.shop.sellCart({ requestId: "yl-cart", playerId: me, npcId: BUYER, lines });
  const expected = SOME.reduce((sum, id) => sum + SELL_PRICES[id]! * (id === ITEM.amberRing ? 1 : 3), 0);
  assert.equal((sale as { coinsGained: number }).coinsGained, expected);
  bag = await s.save.getInventory(me);
  assert.equal(coinsOf(bag), expected);
  for (const id of SOME) assert.equal(qtyOf(bag, id), 0);

  const list = await s.shop.listBuyback(me);
  assert.deepEqual(new Set(list.map((e) => e.itemTypeId)), new Set(SOME));
  const back = await s.shop.buyback({ requestId: "yl-back", playerId: me, npcId: BUYER, lines: list.map((e) => ({ entryId: e.entryId, qty: e.qty })) });
  assert.equal((back as { coinsSpent: number }).coinsSpent, expected);
  bag = await s.save.getInventory(me);
  assert.equal(coinsOf(bag), 0);
  for (const id of SOME) assert.equal(qtyOf(bag, id), id === ITEM.amberRing ? 1 : 3, `${id} ได้คืน`);
});

test("ของใหม่ทั้ง 26 ชนิดบันทึกลงไฟล์ ปิดเปิดเซิร์ฟเวอร์แล้วยังอยู่ (ไม่เปลี่ยนโครงฐานข้อมูล: item_type_id เป็นข้อความ)", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const me = (await s.save.loadOrCreatePlayer("yl-file", "Keeper")).playerId;
  for (const [i, id] of MEADOW_LOOT_ITEM_IDS.entries()) {
    const [d] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: me, now: 0, drops: [{ itemTypeId: id, qty: 1 }] });
    assert.equal((await s.loot.pickup({ requestId: `f-${i}`, playerId: me, playerX: 0, playerY: 0, dropId: d!.dropId, now: 1 })).ok, true, id);
  }
  const before = await s.save.getInventory(me);
  await s.save.close();
  s = saves.open();
  const after = await s.save.getInventory(me);
  assert.deepEqual(after, before);
  for (const id of MEADOW_LOOT_ITEM_IDS) assert.equal(qtyOf(after, id), 1, id);
});

// ---- โหมดทดลองเล่น (G18.10) ----

test("โหมดทดลอง: Job Lv 10 พอเรียนถึงสกิลที่ 2 · ยา เหรียญ ครั้งเดียวต่อตัวละคร · เข้าซ้ำไม่ได้ซ้ำ", async (t) => {
  const s = withPlaytestStart(memorySaves(t));
  // (G5.111) เงื่อนไขทุกขั้นเป็นระดับ 5: แทง 5 + ดาบกวาด 5 + ผ่าหนัก 1 + กระแทกโล่ 5 + ตั้งโล่ 5 + คำราม 1 = 22 แต้ม (เดิม 8)
  assert.equal(playtestSkillPointsNeeded(), 22);
  assert.ok(SKILL_STEP_RANK + 1 <= skillPointsEarned(PLAYTEST_START.jobLevel), "แต้มเริ่มพอถึงสกิลที่ 2 · ครบ 5 ท่าต้องเก็บ Job ต่อ (คำสั่งเจ้าของ G5.111)");
  assert.equal(PLAYTEST_START.jobLevel, GROWTH.job.maxLevel);
  const p1 = await s.save.loadOrCreatePlayer("yl-pt", "Tester");
  const g = await s.save.loadGrowth(p1.playerId);
  assert.equal(g.jobLevel, PLAYTEST_START.jobLevel);
  const bag1 = await s.save.getInventory(p1.playerId);
  for (const { itemTypeId, qty } of PLAYTEST_START.items) assert.equal(qtyOf(bag1, itemTypeId), qty, itemTypeId);
  assert.equal(p1.level, 1, "เลเวลตัวละครไม่เปลี่ยน");

  const p2 = await s.save.loadOrCreatePlayer("yl-pt", "Tester");
  assert.equal(p2.playerId, p1.playerId);
  assert.deepEqual(await s.save.getInventory(p1.playerId), bag1, "เข้าใหม่ไม่ได้ของซ้ำ");
  assert.equal((await s.save.loadGrowth(p1.playerId)).jobLevel, PLAYTEST_START.jobLevel);
});

test("โหมดปกติ: ตัวละครใหม่ไม่ได้ของตั้งต้น (ไม่ห่อบริการ) · ค่าเริ่มโหมดทดลองปิด", async (t) => {
  assert.equal(playtestOn(), false);
  const s = memorySaves(t);
  const p = await s.save.loadOrCreatePlayer("yl-normal", "Normal");
  assert.equal((await s.save.loadGrowth(p.playerId)).jobLevel, 1);
  const bag = await s.save.getInventory(p.playerId);
  for (const { itemTypeId } of PLAYTEST_START.items) assert.equal(qtyOf(bag, itemTypeId), 0, itemTypeId);
});

test("โหมดทดลอง: เปิดด้วย UPCLASS_PLAYTEST=1 เท่านั้น · เซฟแยก playtest.sqlite ห้ามชี้ไปที่เซฟปกติ", () => {
  assert.equal(playtestFromEnv({}), false);
  assert.equal(playtestFromEnv({ UPCLASS_PLAYTEST: "0" }), false);
  assert.equal(playtestFromEnv({ UPCLASS_PLAYTEST: "1" }), true);
  assert.equal(playtestFromEnv({ UPCLASS_PLAYTEST: " TRUE " }), true);
  assert.equal(resolvePlaytestSaveFile({}, DEFAULT_SAVE_FILE), resolve(PLAYTEST_SAVE_FILE));
  assert.notEqual(resolve(PLAYTEST_SAVE_FILE), resolve(DEFAULT_SAVE_FILE));
  assert.match(PLAYTEST_SAVE_FILE, /playtest\.sqlite$/);
  // UPCLASS_SAVE_FILE ของเกมปกติไม่ถูกใช้ในโหมดทดลอง
  assert.equal(resolvePlaytestSaveFile({ UPCLASS_SAVE_FILE: "D:/x/normal.sqlite" }, DEFAULT_SAVE_FILE), resolve(PLAYTEST_SAVE_FILE));
  assert.throws(() => resolvePlaytestSaveFile({ UPCLASS_PLAYTEST_SAVE_FILE: DEFAULT_SAVE_FILE }, DEFAULT_SAVE_FILE), /ห้ามใช้ไฟล์เซฟปกติ/);
  assert.throws(
    () => resolvePlaytestSaveFile({ UPCLASS_SAVE_FILE: "D:/x/n.sqlite", UPCLASS_PLAYTEST_SAVE_FILE: "D:/x/n.sqlite" }, DEFAULT_SAVE_FILE),
    /ห้ามใช้ไฟล์เซฟปกติ/,
  );
});

test("ชนิดมอนใหม่ทุกตัวอยู่ใน MONSTER_TYPES (ห้องและเครื่องผู้เล่นหาเจอ)", () => {
  for (const t of YOUNGLEAF_TYPES) assert.deepEqual(MONSTER_TYPES[t.typeId], withLevelBreak(t));
});
