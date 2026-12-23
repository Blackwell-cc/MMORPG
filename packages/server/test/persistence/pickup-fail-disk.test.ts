// (G18.75 แชมป์ ทีม H 23 ธ.ค. 2026) ผลเก็บของที่ล้มไม่รอดิสก์ · ผลสำเร็จยังรอดิสก์ · ผลล้มหายตอนไฟดับไม่เสียอะไร
// เหตุ (load-1 23 ธ.ค.): บอท 5 ตัวขอของชิ้นเดิมรวม 50 ครั้งต่อวินาที ทุกครั้งล้ม (ไกล/ยังไม่ใช่ของเรา) = COMMIT FULL
//   ไฟล์บันทึกบนจานหมุน (~14 COMMIT FULL ต่อวินาที) ลูปเกมค้าง 50 วินาที
// ดิสก์จำลองด้วย onDiskFlush: ถูกเรียกเฉพาะ COMMIT ที่เขียนแถวขณะโหมด FULL (รอ fsync จริง)
// ไฟดับจำลองด้วยการลบแถวผลล้มจากการเชื่อมต่ออีกตัว (NORMAL ใน WAL = รายการท้าย ๆ หายได้ ไฟล์ไม่เสีย)
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { LOOT_PRIORITY_MS } from "@upclass/shared";
import { tempSaves } from "./temp-save.ts";

const FAR = 5000;

test("G18.75 a failed pickup does not wait for the disk (too far, not yet yours, gone, repeated); a successful one waits once", async (t) => {
  const flushes: string[] = [];
  const saves = tempSaves(t);
  const s = saves.open({ sqlite: { onDiskFlush: (op) => flushes.push(op) } });
  const owner = await s.save.loadOrCreatePlayer("fail-disk-owner", "O");
  const other = await s.save.loadOrCreatePlayer("fail-disk-other", "X");
  const [drop] = s.loot.spawnDrops({ monsterId: "m1", x: 10, y: 10, topDamagePlayerId: owner.playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] });
  flushes.length = 0;

  const far = await s.loot.pickup({ requestId: "o-far", playerId: owner.playerId, playerX: FAR, playerY: FAR, dropId: drop!.dropId, now: 2 });
  assert.deepEqual(far, { requestId: "o-far", dropId: drop!.dropId, ok: false, reason: "too-far" });
  const notYours = await s.loot.pickup({ requestId: "x-early", playerId: other.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: 2 });
  assert.equal(notYours.ok === false && notYours.reason, "not-yet-yours");
  const gone = await s.loot.pickup({ requestId: "x-gone", playerId: other.playerId, playerX: 10, playerY: 10, dropId: "no-such-drop", now: 3 });
  assert.equal(gone.ok === false && gone.reason, "not-found");
  // คำขอเดิมซ้ำ = ผลเดิมที่บันทึกไว้ (ไม่ตัดสินใหม่ ไม่เขียนเพิ่ม)
  assert.deepEqual(await s.loot.pickup({ requestId: "o-far", playerId: owner.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: 4 }), far);
  for (let i = 0; i < 20; i++) await s.loot.pickup({ requestId: `x-spam-${i}`, playerId: other.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: 5 + i });
  assert.deepEqual(flushes, [], "ผลล้มทั้งหมดไม่รอดิสก์");
  assert.deepEqual(await s.save.findPickupResult(other.playerId, "x-early"), notYours, "ผลล้มยังอ่านได้ทันที");

  const got = await s.loot.pickup({ requestId: "o-get", playerId: owner.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: 30 });
  assert.equal(got.ok, true);
  assert.deepEqual(flushes, ["commitPickup"], "ผลสำเร็จรอดิสก์ครั้งเดียว");
  // รายการถัดจากผลล้มกลับมารอดิสก์ (โหมด FULL คืนเสมอ)
  await s.save.applyKillReward({ rewardId: "fail-disk:r1", playerId: owner.playerId, expGained: 3, newLevel: 1, newExp: 3 });
  assert.deepEqual(flushes, ["commitPickup", "applyKillReward"]);
});

test("G18.75 a failed result lost in a power cut is harmless: the resend is judged again, and claimed_drop_id still stops a double item", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const owner = await s.save.loadOrCreatePlayer("lost-owner", "O");
  const other = await s.save.loadOrCreatePlayer("lost-other", "X");
  const [drop] = s.loot.spawnDrops({ monsterId: "m1", x: 10, y: 10, topDamagePlayerId: owner.playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] });
  // ปิดก่อน tempSaves ลบโฟลเดอร์ (ปิดตรงนี้เร็วกว่า t.after ของ tempSaves ที่ลงทะเบียนก่อน)
  const raw = new DatabaseSync(saves.file);
  /** ไฟดับ: ผลล้มที่ยังไม่ถึงดิสก์หายไป */
  const powerCut = (playerId: string, requestId: string) =>
    assert.equal(Number(raw.prepare("DELETE FROM pickup_requests WHERE player_id = ? AND request_id = ? AND ok = 0").run(playerId, requestId).changes), 1);

  // อีกคนขอก่อนพ้นช่วงสิทธิ์ = ผลล้ม (ผลนี้จะหายตอนไฟดับด้านล่าง)
  const early = await s.loot.pickup({ requestId: "x-1", playerId: other.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: 1 });
  assert.equal(early.ok === false && early.reason, "not-yet-yours");

  // เจ้าของไกลเกิน = ผลล้ม · ผลล้มหาย → ส่ง requestId เดิมอีกครั้งในระยะ ถูกตัดสินใหม่ = ได้ของ (เหมือนคำขอใหม่)
  const first = await s.loot.pickup({ requestId: "o-1", playerId: owner.playerId, playerX: FAR, playerY: FAR, dropId: drop!.dropId, now: 2 });
  assert.equal(first.ok === false && first.reason, "too-far");
  powerCut(owner.playerId, "o-1");
  const got = await s.loot.pickup({ requestId: "o-1", playerId: owner.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: 2 });
  assert.equal(got.ok, true, "ตัดสินใหม่ ไม่ใช่ผลเดิม");

  // ผลล้มของอีกคนหาย → ส่งเดิมหลังพ้นช่วงสิทธิ์ = ของไม่อยู่แล้ว (เจ้าของเก็บไปแล้ว)
  powerCut(other.playerId, "x-1");
  raw.close();
  const late = await s.loot.pickup({ requestId: "x-1", playerId: other.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: LOOT_PRIORITY_MS + 10 });
  assert.equal(late.ok === false && late.reason, "not-found");
  // แม้ของชิ้นนี้กลับมาบนพื้นในหน่วยความจำ (เช่นตัวตัดสินพลาด) claimed_drop_id กันไม่ให้เข้ากระเป๋าครั้งที่สอง
  const forced = await s.save.commitPickup(
    { requestId: "x-2", playerId: other.playerId, dropId: drop!.dropId, itemTypeId: ITEM.slimeJelly, qty: 1 },
    { maxBagStacks: 30, maxStackQty: 99, stackable: true },
  );
  assert.equal(forced.ok === false && forced.reason, "not-found");
  // เจ้าของส่งคำขอสำเร็จเดิมซ้ำ = ผลเดิม ไม่ได้ของเพิ่ม
  assert.deepEqual(await s.loot.pickup({ requestId: "o-1", playerId: owner.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: 4 }), got);

  // ปิดแล้วเปิดใหม่: ผลสำเร็จ (FULL) อยู่ · กระเป๋าเจ้าของมี 1 ชิ้น อีกคนว่าง
  await s.save.close();
  const reopened = saves.open();
  assert.deepEqual(await reopened.save.findPickupResult(owner.playerId, "o-1"), got);
  assert.deepEqual(await reopened.save.getInventory(owner.playerId), got.ok ? [got.stack] : []);
  assert.deepEqual(await reopened.save.getInventory(other.playerId), []);
});

/** ทุกแถวของทุกตาราง (เรียงตาม rowid) · ใช้เทียบว่ารายการหนึ่งเขียนอะไรบ้าง */
function snapshot(db: DatabaseSync): Map<string, string> {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[];
  return new Map(tables.map(({ name }) => [name, JSON.stringify(db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all())]));
}

test("G18.76 bag-full does not wait for the disk, writes only its own failed row, leaves the drop on the ground; a success still waits once", async (t) => {
  const flushes: string[] = [];
  const saves = tempSaves(t);
  // กระเป๋า 1 ช่อง: เยลลี่ 1 ชิ้นเต็มกระเป๋า · เยลลี่ 99 ชิ้นรวมกองเดิมไม่ได้ (เกินกองละ 99) = กระเป๋าเต็ม
  const s = saves.open({ loot: { maxBagStacks: 1 }, sqlite: { onDiskFlush: (op) => flushes.push(op) } });
  const me = await s.save.loadOrCreatePlayer("bag-full-me", "M");
  const spawn = (qty: number) =>
    s.loot.spawnDrops({ monsterId: "m1", x: 10, y: 10, topDamagePlayerId: me.playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty }] })[0]!;
  const one = spawn(1);
  const big = spawn(99);
  const first = await s.loot.pickup({ requestId: "m-1", playerId: me.playerId, playerX: 10, playerY: 10, dropId: one.dropId, now: 1 });
  assert.equal(first.ok, true);

  const raw = new DatabaseSync(saves.file);
  const before = snapshot(raw);
  flushes.length = 0;
  const full = await s.loot.pickup({ requestId: "m-2", playerId: me.playerId, playerX: 10, playerY: 10, dropId: big.dropId, now: 2 });
  assert.deepEqual(full, { requestId: "m-2", dropId: big.dropId, ok: false, reason: "bag-full" });
  assert.deepEqual(flushes, [], "กระเป๋าเต็มไม่รอดิสก์");
  const after = snapshot(raw);
  for (const [table, rows] of before) {
    if (table !== "pickup_requests") assert.equal(after.get(table), rows, `กระเป๋าเต็มไม่เขียน ${table}`);
  }
  const added = (JSON.parse(after.get("pickup_requests")!) as Record<string, unknown>[]).slice(JSON.parse(before.get("pickup_requests")!).length);
  assert.deepEqual(added.map((r) => [r.request_id, r.ok, r.claimed_drop_id, JSON.parse(String(r.result_json)).reason]), [["m-2", 0, null, "bag-full"]], "เขียนแถวผลล้มของตัวเองแถวเดียว");
  raw.close();
  assert.ok(s.loot.listDrops().some((d) => d.dropId === big.dropId), "ของยังอยู่บนพื้น");
  assert.deepEqual(await s.save.getInventory(me.playerId), first.ok ? [first.stack] : []);

  // ส่งเดิมซ้ำ = ผลเดิม ไม่รอดิสก์ · ผลสำเร็จถัดไป (เยลลี่ 1 ชิ้นรวมกองเดิมได้) รอดิสก์ครั้งเดียว
  assert.deepEqual(await s.loot.pickup({ requestId: "m-2", playerId: me.playerId, playerX: 10, playerY: 10, dropId: big.dropId, now: 3 }), full);
  assert.deepEqual(flushes, []);
  const merged = await s.loot.pickup({ requestId: "m-3", playerId: me.playerId, playerX: 10, playerY: 10, dropId: spawn(1).dropId, now: 4 });
  assert.equal(merged.ok && merged.stack?.qty, 2);
  assert.deepEqual(flushes, ["commitPickup"], "ผลสำเร็จรอดิสก์ครั้งเดียว");
});
