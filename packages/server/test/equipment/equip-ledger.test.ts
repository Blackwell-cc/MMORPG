// อุปกรณ์ขั้น B: สวมและถอดที่ชั้นฐานข้อมูล (SQLite จริง) · เพิ่มโดยหัวหน้า 14 ธันวาคม 2026
// สวม · สลับ · ถอด · กระเป๋าเต็มย้อนทั้งหมด · ของคนอื่น/ไม่มี · requestId ซ้ำ (ทีละครั้งและพร้อมกัน) · ปิดเปิดไฟล์
// ของที่สวมขาย ล็อก ใช้ไม่ได้ · ของไม่หายไม่ซ้ำ (ลำดับสุ่ม 300 คำสั่ง) · อัปเดตไฟล์รุ่น 6 → 7 ข้อมูลเดิมอยู่ครบ
// เทสต์นี้ไม่พึ่งตารางอุปกรณ์ (data/equipment.ts): ใช้รหัสชนิดตรง ๆ และ judge ของเทสต์เอง · ตัวเลขทุกตัวเป็นค่าทดลอง
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { EquipSlot, ItemStack } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import type { BagRules, EquipFail, EquipJudge, EquipRecord } from "../../src/persistence/types.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-equip-"));
const open: DurableServices[] = [];
after(async () => {
  for (const s of open) await s.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const SWORD_A = "weapon.traveler-sword";
const SWORD_B = "weapon.tracker-sword";
const SHIELD = "offhand.traveler-shield";
const CAP = "hat.leather-cap";
const HIGH = "weapon.moon-alpha-sword";
const JELLY = ITEM.slimeJelly;
const BAG = 20;

const SLOT: Record<string, EquipSlot> = { [SWORD_A]: "right-hand", [SWORD_B]: "right-hand", [SHIELD]: "left-hand", [CAP]: "head", [HIGH]: "right-hand" };
const judge: EquipJudge = (t) => (t === HIGH ? "level-too-low" : (SLOT[t] ?? "not-equippable"));
const oneEach = (maxBagStacks = BAG): BagRules => ({ maxBagStacks, maxStackQty: 1, stackable: true });

let fileSeq = 0;
function fresh(): { s: DurableServices; file: string } {
  const file = joinPath(dir, `save-${++fileSeq}.sqlite`);
  const s = createDurableServices(file);
  open.push(s);
  return { s, file };
}

let seq = 0;
/** ซื้อราคา 0 ด้วยกติกากองละ 1 (แบบอุปกรณ์จริง) · คืนรหัสกองใหม่ตามลำดับ */
async function give(s: DurableServices, playerId: string, itemTypeId: string, qty = 1, rules = oneEach()): Promise<string[]> {
  const before = new Set((await s.save.getInventory(playerId)).map((st) => st.stackId));
  const r = await s.save.commitBuy({ requestId: `give-${++seq}`, playerId, npcId: "smith", itemTypeId, qty, unitPrice: 0, bagRules: rules });
  assert.equal(typeof r, "object", `ให้ ${itemTypeId} ${qty}`);
  return (await s.save.getInventory(playerId)).filter((st) => !before.has(st.stackId)).map((st) => st.stackId);
}

const equip = (s: DurableServices, playerId: string, requestId: string, stackId: string, maxBagStacks = BAG) =>
  s.save.commitEquip({ requestId, playerId, stackId, judge, maxBagStacks });
const unequip = (s: DurableServices, playerId: string, requestId: string, slot: EquipSlot, maxBagStacks = BAG) =>
  s.save.commitUnequip({ requestId, playerId, slot, maxBagStacks });
const ids = (bag: ItemStack[]) => bag.map((st) => st.stackId);

/** ภาพรวมของผู้เล่น: กระเป๋า + ช่องสวม (ใช้ตรวจว่าไม่มีอะไรเปลี่ยน) */
async function snapshot(s: DurableServices, playerId: string) {
  return { bag: await s.save.getInventory(playerId), equipped: await s.save.getEquipped(playerId) };
}

test("ฐานข้อมูลรุ่น 8 = สวมและถอด (รุ่นถัดไปต่อท้าย)", () => {
  assert.ok(SCHEMA_VERSION >= 8);
});

test("ของกองละ 1 (maxStack 1): ซื้อ 3 ชิ้น = 3 แถว 3 รหัส กองละ 1 · ไม่รวมกองเดิม · ที่ไม่พอ = bag-full ไม่ได้สักชิ้น", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-stack", "S");
  const first = await give(s, playerId, SWORD_A, 3);
  assert.equal(first.length, 3);
  assert.equal(new Set(first).size, 3);
  const more = await give(s, playerId, SWORD_A, 1);
  assert.equal(more.length, 1, "ไม่รวมเข้ากองเดิม");
  const bag = await s.save.getInventory(playerId);
  assert.deepEqual(bag.map((st) => st.qty), [1, 1, 1, 1]);
  const full = await s.save.commitBuy({ requestId: "full", playerId, npcId: "smith", itemTypeId: SHIELD, qty: 3, unitPrice: 0, bagRules: oneEach(6) });
  assert.equal(full, "bag-full");
  assert.deepEqual(await s.save.getInventory(playerId), bag);
});

test("สวมสำเร็จ: ออกจากกระเป๋า (คืนช่อง) อยู่ในช่องด้วยรหัสกองเดิม · บันทึกผลไว้ตอบซ้ำ", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-ok", "E");
  const [sword] = await give(s, playerId, SWORD_A);
  const [jelly] = await give(s, playerId, JELLY);
  const r = await equip(s, playerId, "e1", sword!);
  assert.deepEqual(r, { requestId: "e1", kind: "equip", slot: "right-hand", item: { stackId: sword, itemTypeId: SWORD_A } });
  assert.deepEqual(ids(await s.save.getInventory(playerId)), [jelly]);
  assert.deepEqual(await s.save.getEquipped(playerId), [{ slot: "right-hand", stackId: sword, itemTypeId: SWORD_A }]);
  assert.deepEqual(await s.save.findEquip(playerId, "e1"), r);
});

test("สลับ: ช่องมีของแล้ว ของเดิมกลับกระเป๋าด้วยรหัสเดิม (ล็อกติดไปด้วย) ชิ้นใหม่เข้าช่อง", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-swap", "W");
  const [a] = await give(s, playerId, SWORD_A);
  const [b] = await give(s, playerId, SWORD_B);
  assert.equal(await s.save.setLocked(playerId, a!, true), "ok");
  await equip(s, playerId, "s1", a!);
  const r = await equip(s, playerId, "s2", b!);
  assert.deepEqual(r, {
    requestId: "s2",
    kind: "equip",
    slot: "right-hand",
    item: { stackId: b, itemTypeId: SWORD_B },
    swappedOut: { stackId: a, itemTypeId: SWORD_A },
  });
  assert.deepEqual(await s.save.getInventory(playerId), [{ stackId: a, itemTypeId: SWORD_A, qty: 1, locked: true }]);
  assert.deepEqual(await s.save.getEquipped(playerId), [{ slot: "right-hand", stackId: b, itemTypeId: SWORD_B }]);
});

test("ถอด: กลับกระเป๋าด้วยรหัสเดิม · ถอดซ้ำช่องเดิม (requestId ใหม่) = slot-empty · ช่องอื่นไม่กระทบ · เรียงตาม EQUIP_SLOTS", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-off", "O");
  const [sword] = await give(s, playerId, SWORD_A);
  const [shield] = await give(s, playerId, SHIELD);
  const [cap] = await give(s, playerId, CAP);
  await equip(s, playerId, "o1", shield!);
  await equip(s, playerId, "o2", sword!);
  await equip(s, playerId, "o3", cap!);
  assert.deepEqual((await s.save.getEquipped(playerId)).map((e) => e.slot), ["head", "right-hand", "left-hand"]);
  const r = await unequip(s, playerId, "o4", "right-hand");
  assert.deepEqual(r, { requestId: "o4", kind: "unequip", slot: "right-hand", item: { stackId: sword, itemTypeId: SWORD_A } });
  assert.deepEqual(await s.save.getInventory(playerId), [{ stackId: sword, itemTypeId: SWORD_A, qty: 1 }]);
  assert.deepEqual(await unequip(s, playerId, "o5", "right-hand"), { reason: "slot-empty" });
  assert.deepEqual(await unequip(s, playerId, "o6", "body"), { reason: "slot-empty" });
  assert.deepEqual((await s.save.getEquipped(playerId)).map((e) => e.stackId), [cap, shield]);
  await assert.rejects(unequip(s, playerId, "o7", "accessory-1" as EquipSlot), TypeError);
});

test("กระเป๋าเต็ม: ถอดไม่ได้ · สลับไม่ได้ (กระเป๋าเกินเพดานอยู่ก่อน) → bag-full ไม่มีอะไรเปลี่ยน ไม่บันทึก · มีที่แล้ว requestId เดิมทำได้", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-full", "F");
  const [a] = await give(s, playerId, SWORD_A);
  const [b] = await give(s, playerId, SWORD_B);
  await give(s, playerId, JELLY);
  await equip(s, playerId, "f1", a!);
  const before = await snapshot(s, playerId); // กระเป๋า 2 กอง (ดาบ B เยลลี่)

  assert.deepEqual(await unequip(s, playerId, "f-off", "right-hand", 2), { reason: "bag-full" });
  // เพดานลดเหลือ 1 ทั้งที่มี 2 กอง: ดาบ B ออกแล้วยังเหลือ 1 = เต็ม → ย้อน ดาบ B ต้องกลับมาอยู่ในกระเป๋า
  assert.deepEqual(await equip(s, playerId, "f-swap", b!, 1), { reason: "bag-full" });
  assert.deepEqual(await snapshot(s, playerId), before);
  assert.equal(await s.save.findEquip(playerId, "f-off"), undefined);
  assert.equal(await s.save.findEquip(playerId, "f-swap"), undefined);

  assert.equal((await unequip(s, playerId, "f-off", "right-hand", 3) as EquipRecord).kind, "unequip");
  assert.equal((await s.save.getInventory(playerId)).length, 3);
});

test("ไม่มีกองนี้ / ของคนอื่น / ของที่สวมอยู่แล้ว / กระเป๋าเงิน = not-found · ชนิดสวมไม่ได้ · เลเวลไม่ถึง · กองหลายชิ้น · ไม่มีอะไรเปลี่ยน", async () => {
  const { s } = fresh();
  const { playerId: me } = await s.save.loadOrCreatePlayer("eq-bad-me", "M");
  const { playerId: other } = await s.save.loadOrCreatePlayer("eq-bad-other", "X");
  const [mine] = await give(s, me, SWORD_A);
  const [theirs] = await give(s, other, SWORD_B);
  const [high] = await give(s, me, HIGH);
  const [jelly] = await give(s, me, JELLY);
  const [pile] = await give(s, me, SHIELD, 3, { maxBagStacks: BAG, maxStackQty: 5, stackable: true });
  await equip(s, me, "b0", mine!);
  const before = { me: await snapshot(s, me), other: await snapshot(s, other) };

  const fail = (reason: EquipFail["reason"]) => ({ reason });
  assert.deepEqual(await equip(s, me, "b1", "no-such-stack"), fail("not-found"));
  assert.deepEqual(await equip(s, me, "b2", theirs!), fail("not-found"));
  assert.deepEqual(await equip(s, me, "b3", mine!), fail("not-found"), "สวมอยู่แล้ว ไม่อยู่ในกระเป๋า");
  assert.deepEqual(await equip(s, me, "b4", "wallet"), fail("not-found"));
  assert.deepEqual(await equip(s, me, "b5", jelly!), fail("not-equippable"));
  assert.deepEqual(await equip(s, me, "b6", high!), fail("level-too-low"));
  assert.deepEqual(await equip(s, me, "b7", pile!), fail("not-equippable"), "กอง 3 ชิ้นสวมไม่ได้");
  assert.deepEqual({ me: await snapshot(s, me), other: await snapshot(s, other) }, before);
  for (const r of ["b1", "b2", "b3", "b4", "b5", "b6", "b7"]) assert.equal(await s.save.findEquip(me, r), undefined, r);
  await assert.rejects(equip(s, "ghost", "b8", mine!), /ไม่พบผู้เล่น/);
});

test("requestId ซ้ำทีละครั้ง: ผลเดิม ไม่สวมซ้ำ · หลังถอดแล้วส่งคำขอสวมเดิมก็ไม่สวมกลับ · ใช้ requestId ของ equip กับ unequip = ผลเดิม", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-dup", "D");
  const [a] = await give(s, playerId, SWORD_A);
  const [b] = await give(s, playerId, SWORD_B);
  const first = await equip(s, playerId, "dup", a!);
  assert.deepEqual(await equip(s, playerId, "dup", a!), first);
  assert.deepEqual(await equip(s, playerId, "dup", b!), first, "กองอื่นแต่ requestId เดิม = ผลเดิม");
  assert.deepEqual(await unequip(s, playerId, "dup", "right-hand"), first, "requestId ชุดเดียวกัน");
  assert.deepEqual(await s.save.getEquipped(playerId), [{ slot: "right-hand", stackId: a, itemTypeId: SWORD_A }]);
  await unequip(s, playerId, "off", "right-hand");
  assert.deepEqual(await equip(s, playerId, "dup", a!), first);
  assert.deepEqual(await s.save.getEquipped(playerId), [], "ไม่สวมซ้ำ");
  assert.deepEqual(new Set(ids(await s.save.getInventory(playerId))), new Set([a, b]));
});

test("requestId ซ้ำพร้อมกัน 5 ครั้ง = ผลเดียว · 5 คำขอต่างรหัสแย่งกองเดียว = สำเร็จ 1 ที่เหลือ not-found", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-burst", "B");
  const [a] = await give(s, playerId, SWORD_A);
  const [cap] = await give(s, playerId, CAP);
  const burst = await Promise.all([1, 2, 3, 4, 5].map(() => equip(s, playerId, "burst", a!)));
  for (const r of burst) assert.deepEqual(r, burst[0]);
  assert.equal((burst[0] as EquipRecord).slot, "right-hand");

  const race = await Promise.all([1, 2, 3, 4, 5].map((i) => equip(s, playerId, `race-${i}`, cap!)));
  assert.equal(race.filter((r) => "kind" in r).length, 1);
  assert.equal(race.filter((r) => "reason" in r && r.reason === "not-found").length, 4);
  const offs = await Promise.all([1, 2, 3].map((i) => unequip(s, playerId, `off-${i}`, "head")));
  assert.equal(offs.filter((r) => "kind" in r).length, 1);
  assert.deepEqual(await s.save.getEquipped(playerId), [{ slot: "right-hand", stackId: a, itemTypeId: SWORD_A }]);
  assert.deepEqual(ids(await s.save.getInventory(playerId)), [cap]);
});

test("ปิดเปิดไฟล์บันทึก: ของที่สวมยังอยู่ในช่อง ไม่โผล่ในกระเป๋า · requestId เดิมได้ผลเดิม · ถอดหลังเปิดใหม่ได้รหัสเดิม", async () => {
  let { s, file } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-restart", "R");
  const [a] = await give(s, playerId, SWORD_A);
  const [cap] = await give(s, playerId, CAP);
  const r = await equip(s, playerId, "r1", a!);
  await equip(s, playerId, "r2", cap!);
  await s.save.close();

  s = createDurableServices(file);
  open.push(s);
  assert.deepEqual(await s.save.getInventory(playerId), []);
  assert.deepEqual((await s.save.getEquipped(playerId)).map((e) => e.stackId), [cap, a]);
  assert.deepEqual(await equip(s, playerId, "r1", a!), r);
  await unequip(s, playerId, "r3", "right-hand");
  assert.deepEqual(ids(await s.save.getInventory(playerId)), [a]);
});

test("ของที่สวมขายไม่ได้ (ตามชนิดและตามกอง) ล็อกไม่ได้ ใช้ไม่ได้ จึงไม่มีทางเข้ารายการซื้อคืน", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-sell", "L");
  const [a] = await give(s, playerId, SWORD_A);
  await equip(s, playerId, "x1", a!);
  const before = await snapshot(s, playerId);
  const window = { now: 1_000, maxEntries: 10, windowMs: 60_000 };
  assert.equal(await s.save.commitSale({ requestId: "x2", playerId, npcId: "smith", itemTypeId: SWORD_A, qty: 1, unitPrice: 30, buyback: window }), "not-enough");
  assert.deepEqual(
    await s.save.commitSellCart({ requestId: "x3", playerId, npcId: "smith", lines: [{ stackId: a!, qty: 1 }], priceOf: () => 30, buyback: window }),
    { reason: "stack-not-found", stackId: a },
  );
  assert.equal(await s.save.setLocked(playerId, a!, true), "not-found");
  assert.equal(await s.save.commitUse({ requestId: "x4", playerId, itemTypeId: SWORD_A, healed: 0, hpAfter: 1, readyAt: 0 }), "none-left");
  assert.deepEqual(await s.save.listBuyback(playerId, 1_000, 10), []);
  assert.deepEqual(await snapshot(s, playerId), before);
});

test("ของไม่หายไม่ซ้ำ: สวม/ถอด/สลับสุ่ม 300 คำสั่ง (ซ้ำ requestId และกระเป๋าเต็มปนอยู่) รหัสกองทั้งหมดอยู่ที่เดียวพอดีครบชุด", async () => {
  const { s } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-fuzz", "Z");
  const all = [
    ...(await give(s, playerId, SWORD_A, 2)),
    ...(await give(s, playerId, SWORD_B)),
    ...(await give(s, playerId, SHIELD, 2)),
    ...(await give(s, playerId, CAP)),
    ...(await give(s, playerId, HIGH)),
    ...(await give(s, playerId, JELLY)),
  ];
  let rnd = 7;
  const next = (n: number) => ((rnd = (rnd * 1_103_515_245 + 12_345) % 2_147_483_648), rnd % n);
  const slots: EquipSlot[] = ["head", "right-hand", "left-hand", "body", "legs"];
  for (let i = 0; i < 300; i++) {
    const requestId = `z-${next(4) === 0 ? next(20) : i + 100}`; // บางคำขอใช้ requestId ที่เคยใช้
    const bagCap = next(3) === 0 ? next(all.length) : BAG; // บางครั้งกระเป๋าเต็ม
    if (next(2) === 0) await equip(s, playerId, requestId, all[next(all.length)]!, bagCap);
    else await unequip(s, playerId, requestId, slots[next(slots.length)]!, bagCap);
    const { bag, equipped } = await snapshot(s, playerId);
    const where = [...ids(bag), ...equipped.map((e) => e.stackId)];
    assert.equal(where.length, all.length, `คำสั่งที่ ${i}`);
    assert.deepEqual(new Set(where), new Set(all), `คำสั่งที่ ${i}`);
    assert.ok(bag.every((st) => st.qty === 1));
    assert.equal(new Set(equipped.map((e) => e.slot)).size, equipped.length);
  }
});

test("ฐานข้อมูลกันซ้ำเอง: ใส่รหัสกองที่อยู่ในกระเป๋าลงช่องสวม (หรือกลับกัน) ตรง ๆ ไม่ได้", async () => {
  const { s, file } = fresh();
  const { playerId } = await s.save.loadOrCreatePlayer("eq-trigger", "T");
  const [a] = await give(s, playerId, SWORD_A);
  const [b] = await give(s, playerId, SWORD_B);
  await equip(s, playerId, "t1", b!);
  const raw = new DatabaseSync(file, { timeout: 5000 });
  try {
    assert.throws(
      () => raw.prepare("INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, created_at, equipped_at) VALUES (?, 'head', ?, ?, 0, 0)").run(playerId, a!, SWORD_A),
      /still in item_stacks/,
    );
    assert.throws(
      () => raw.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 1, 0)").run(b!, playerId, SWORD_B),
      /is equipped/,
    );
  } finally {
    raw.close();
  }
});

test("อัปเดตไฟล์รุ่น 7 → 8: ผู้เล่น กระเป๋า (รวมกองล็อก) เงิน คำขอเดิมอยู่ครบ · ตาราง equipped_items equip_requests ถูกเพิ่ม · สวมของเก่าได้", async () => {
  const file = joinPath(dir, "v7.sqlite");
  const db = new DatabaseSync(file);
  migrate(db, 7);
  db.exec(`
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins) VALUES ('p6', 'k6', 'old', 3, 10, 0, 0, 77);
    INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked) VALUES ('old-sword', 'p6', '${SWORD_A}', 1, 5, 1);
    INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('old-jelly', 'p6', '${JELLY}', 4, 6);
    INSERT INTO buy_cart_requests (player_id, request_id, npc_id, coins_spent, result_json, created_at) VALUES ('p6', 'c', 'potion-seller', 0, '{}', 0);
  `);
  migrate(db);
  assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
  assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name = 'equipped_items'").get());
  assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name = 'equip_requests'").get());
  assert.equal((db.prepare("SELECT COUNT(*) AS n FROM buy_cart_requests").get() as { n: number }).n, 1);
  db.close();

  const s = createDurableServices(file);
  open.push(s);
  assert.deepEqual(await s.save.getInventory("p6"), [
    { stackId: "wallet", itemTypeId: ITEM.coin, qty: 77 },
    { stackId: "old-sword", itemTypeId: SWORD_A, qty: 1, locked: true },
    { stackId: "old-jelly", itemTypeId: JELLY, qty: 4 },
  ]);
  assert.deepEqual(await s.save.getEquipped("p6"), []);
  assert.equal((await equip(s, "p6", "m1", "old-sword") as EquipRecord).slot, "right-hand");
  assert.deepEqual(await unequip(s, "p6", "m2", "right-hand"), { requestId: "m2", kind: "unequip", slot: "right-hand", item: { stackId: "old-sword", itemTypeId: SWORD_A } });
  assert.deepEqual((await s.save.getInventory("p6")).at(-1), { stackId: "old-sword", itemTypeId: SWORD_A, qty: 1, locked: true });
});
