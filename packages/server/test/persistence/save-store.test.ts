// ระบบบันทึกถาวร (SaveStore บน SQLite) เจ้าของไฟล์: ลูกทีม ข
// เกณฑ์ข้อ 6 ฝั่งข้อมูล (กลับเข้าเกมแล้วไม่ซ้ำไม่หาย) และข้อ 7 (ปิดเปิดเซิร์ฟเวอร์แล้วยังอยู่)
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { LOOT_PRIORITY_MS } from "@upclass/shared";
import { SCHEMA_VERSION, createDurableServices } from "../../src/persistence/index.ts";
import { memorySaves, tempSaves } from "./temp-save.ts";

test("รหัสรางวัลเดิมไม่บวก EXP ซ้ำ (สถานการณ์เดียวกับตัวจำลอง)", async (t) => {
  const { save } = memorySaves(t);
  const p = await save.loadOrCreatePlayer("k1", "A");
  await save.applyKillReward({ rewardId: "m1:" + p.playerId, playerId: p.playerId, expGained: 5, newLevel: 1, newExp: 5 });
  const again = await save.applyKillReward({ rewardId: "m1:" + p.playerId, playerId: p.playerId, expGained: 5, newLevel: 1, newExp: 10 });
  assert.equal(again.exp, 5);
  assert.equal((await save.loadOrCreatePlayer("k1", "A")).playerId, p.playerId);
});

test("ผู้เล่นใหม่เริ่มเลเวล 1 และ key เดิมได้ตัวละครเดิมเสมอ", async (t) => {
  const { save } = memorySaves(t);
  const a = await save.loadOrCreatePlayer("key-a", "Alice");
  assert.deepEqual({ ...a, playerId: "" }, { playerId: "", name: "Alice", level: 1, exp: 0 });
  const b = await save.loadOrCreatePlayer("key-b", "Bob");
  assert.notEqual(a.playerId, b.playerId);
  // เข้าซ้ำด้วยชื่ออื่น: ได้ตัวละครเดิม ชื่อเดิม (เปลี่ยนชื่อไม่ใช่งานของวง 1)
  const again = await save.loadOrCreatePlayer("key-a", "Mallory");
  assert.deepEqual(again, a);
  await assert.rejects(save.loadOrCreatePlayer("", "X"), TypeError);
});

test("รางวัลนับแยกต่อผู้เล่น: รหัสเดียวกันของสองคนได้คนละครั้ง", async (t) => {
  const { save } = memorySaves(t);
  const a = await save.loadOrCreatePlayer("a", "A");
  const b = await save.loadOrCreatePlayer("b", "B");
  await save.applyKillReward({ rewardId: "slime-1", playerId: a.playerId, expGained: 7, newLevel: 1, newExp: 7 });
  const rb = await save.applyKillReward({ rewardId: "slime-1", playerId: b.playerId, expGained: 7, newLevel: 1, newExp: 7 });
  assert.equal(rb.exp, 7);
});

test("รางวัลที่มาสลับลำดับไม่ทำให้เลเวลหรือ EXP ถอยหลัง", async (t) => {
  const { save } = memorySaves(t);
  const p = await save.loadOrCreatePlayer("k", "A");
  const id = p.playerId;
  await save.applyKillReward({ rewardId: "r2", playerId: id, expGained: 5, newLevel: 2, newExp: 3 });
  const late = await save.applyKillReward({ rewardId: "r1", playerId: id, expGained: 5, newLevel: 1, newExp: 98 });
  assert.deepEqual([late.level, late.exp], [2, 3]);
  const next = await save.applyKillReward({ rewardId: "r3", playerId: id, expGained: 5, newLevel: 2, newExp: 8 });
  assert.deepEqual([next.level, next.exp], [2, 8]);
});

test("รางวัลของผู้เล่นที่ไม่มีอยู่หรือค่าผิดรูปแบบถูกปฏิเสธ", async (t) => {
  const { save } = memorySaves(t);
  await assert.rejects(
    save.applyKillReward({ rewardId: "r", playerId: "nobody", expGained: 1, newLevel: 1, newExp: 1 }),
    /ไม่พบผู้เล่น/,
  );
  const p = await save.loadOrCreatePlayer("k", "A");
  for (const bad of [{ newLevel: 0 }, { newExp: -1 }, { expGained: 1.5 }, { newExp: Number.NaN }]) {
    await assert.rejects(
      save.applyKillReward({ rewardId: "r", playerId: p.playerId, expGained: 1, newLevel: 1, newExp: 1, ...bad }),
      TypeError,
    );
  }
  assert.equal((await save.loadOrCreatePlayer("k", "A")).exp, 0);
});

test("ถ้าอัปเดตค่าผู้เล่นพัง รหัสรางวัลต้องไม่ถูกจด ส่งใหม่แล้วได้ EXP (ทำเป็นรายการเดียว)", async (t) => {
  const saves = tempSaves(t);
  let services = saves.open();
  const p = await services.save.loadOrCreatePlayer("k", "A");
  await services.save.close();

  const raw = new DatabaseSync(saves.file);
  raw.exec("CREATE TRIGGER fail_update BEFORE UPDATE ON players BEGIN SELECT RAISE(ABORT, 'disk hiccup'); END");
  services = saves.open();
  await assert.rejects(
    services.save.applyKillReward({ rewardId: "r1", playerId: p.playerId, expGained: 9, newLevel: 1, newExp: 9 }),
    /disk hiccup/,
  );
  raw.exec("DROP TRIGGER fail_update");
  raw.close();

  const ok = await services.save.applyKillReward({ rewardId: "r1", playerId: p.playerId, expGained: 9, newLevel: 1, newExp: 9 });
  assert.equal(ok.exp, 9);
});

test("กลับเข้าเกมด้วย key เดิม: ตัวละครเดิม กระเป๋าเดิม ไม่มีอะไรซ้ำ (เกณฑ์ข้อ 6 ฝั่งข้อมูล)", async (t) => {
  const { save, loot } = memorySaves(t);
  const p = await save.loadOrCreatePlayer("device-key", "A");
  await save.applyKillReward({ rewardId: "m1", playerId: p.playerId, expGained: 12, newLevel: 1, newExp: 12 });
  const [gel, sword] = loot.spawnDrops({
    monsterId: "m1", x: 0, y: 0, topDamagePlayerId: p.playerId, now: 0,
    drops: [{ itemTypeId: "slime.gel", qty: 2 }, { itemTypeId: "sword.rusty", qty: 1 }],
  });
  await loot.pickup({ requestId: "r1", playerId: p.playerId, playerX: 0, playerY: 0, dropId: gel!.dropId, now: 1 });
  await loot.pickup({ requestId: "r2", playerId: p.playerId, playerX: 16, playerY: 0, dropId: sword!.dropId, now: 2 });
  const bagBefore = await save.getInventory(p.playerId);

  for (let i = 0; i < 3; i++) {
    const back = await save.loadOrCreatePlayer("device-key", "A");
    assert.deepEqual(back, { playerId: p.playerId, name: "A", level: 1, exp: 12 });
    // คำขอที่ค้างจากก่อนหลุดถูกส่งซ้ำหลังต่อใหม่
    await loot.pickup({ requestId: "r1", playerId: p.playerId, playerX: 0, playerY: 0, dropId: gel!.dropId, now: 3 });
    await save.applyKillReward({ rewardId: "m1", playerId: p.playerId, expGained: 12, newLevel: 1, newExp: 24 });
  }
  assert.deepEqual(await save.getInventory(p.playerId), bagBefore);
  assert.equal(bagBefore.length, 2);
  assert.equal((await save.loadOrCreatePlayer("device-key", "A")).exp, 12);
});

test("ปิดแล้วเปิดเซิร์ฟเวอร์ใหม่: เลเวล EXP และกระเป๋ายังอยู่ ส่งคำขอเก่าซ้ำไม่ได้ของเพิ่ม (เกณฑ์ข้อ 7)", async (t) => {
  const saves = tempSaves(t);
  const first = saves.open();
  const p = await first.save.loadOrCreatePlayer("device-key", "A");
  await first.save.applyKillReward({ rewardId: "m1", playerId: p.playerId, expGained: 40, newLevel: 2, newExp: 15 });
  const [gel] = first.loot.spawnDrops({
    monsterId: "m1", x: 50, y: 50, topDamagePlayerId: p.playerId, now: 0, drops: [{ itemTypeId: "slime.gel", qty: 3 }],
  });
  const picked = await first.loot.pickup({ requestId: "r1", playerId: p.playerId, playerX: 50, playerY: 50, dropId: gel!.dropId, now: 5 });
  assert.equal(picked.ok, true);
  const leftover = first.loot.spawnDrops({
    monsterId: "m2", x: 0, y: 0, topDamagePlayerId: null, now: 0, drops: [{ itemTypeId: "slime.gel", qty: 1 }],
  });
  assert.equal(leftover.length, 1);
  await first.save.close();

  const second = saves.open();
  const back = await second.save.loadOrCreatePlayer("device-key", "A");
  assert.deepEqual(back, { playerId: p.playerId, name: "A", level: 2, exp: 15 });
  assert.deepEqual(await second.save.getInventory(p.playerId), [picked.stack]);
  // ของบนพื้นไม่บันทึกถาวร ตามสัญญา: เปิดใหม่แล้วไม่มีของค้าง
  assert.deepEqual(second.loot.listDrops(), []);

  // ส่งคำขอเดิมหลังเปิดใหม่: ได้ผลเดิม ไม่ได้ของเพิ่ม และ EXP ไม่บวกซ้ำ
  const replay = await second.loot.pickup({ requestId: "r1", playerId: p.playerId, playerX: 50, playerY: 50, dropId: gel!.dropId, now: 1 });
  assert.deepEqual(replay, picked);
  await second.save.applyKillReward({ rewardId: "m1", playerId: p.playerId, expGained: 40, newLevel: 2, newExp: 55 });
  assert.equal((await second.save.loadOrCreatePlayer("device-key", "A")).exp, 15);

  // เก็บของใหม่หลังเปิดใหม่ได้ตามปกติ และรวมเข้ากองเดิม
  const [more] = second.loot.spawnDrops({
    monsterId: "m3", x: 0, y: 0, topDamagePlayerId: p.playerId, now: 100, drops: [{ itemTypeId: "slime.gel", qty: 2 }],
  });
  const added = await second.loot.pickup({ requestId: "r2", playerId: p.playerId, playerX: 0, playerY: 0, dropId: more!.dropId, now: 101 });
  assert.deepEqual(added.stack, { ...picked.stack!, qty: 5 });
  await second.save.close();

  const third = saves.open();
  assert.deepEqual(await third.save.getInventory(p.playerId), [{ ...picked.stack!, qty: 5 }]);
});

test("ปิดระบบแล้วเรียกใช้ต่อไม่ได้ และปิดซ้ำได้ไม่พัง", async (t) => {
  const saves = tempSaves(t);
  const services = saves.open();
  await services.save.close();
  await services.save.close();
  await assert.rejects(services.save.loadOrCreatePlayer("k", "A"), /ปิดแล้ว/);
  await assert.rejects(services.save.getInventory("x"), /ปิดแล้ว/);
});

test("ไฟล์บันทึกได้รุ่นตารางล่าสุด และไม่ยอมเปิดไฟล์จากรุ่นที่ใหม่กว่า", async (t) => {
  const saves = tempSaves(t);
  await saves.open().save.close();
  const raw = new DatabaseSync(saves.file);
  const version = (raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  assert.equal(version, SCHEMA_VERSION);
  raw.exec(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
  raw.close();
  assert.throws(() => createDurableServices(saves.file), /ใหม่กว่าโค้ดนี้/);
});

test("คนอื่นที่ไม่ได้สิทธิ์ก่อนเก็บได้หลังครบ 10 วินาที และของนั้นยังอยู่หลังเปิดใหม่", async (t) => {
  const saves = tempSaves(t);
  const first = saves.open();
  const owner = await first.save.loadOrCreatePlayer("owner", "O");
  const other = await first.save.loadOrCreatePlayer("other", "X");
  const [drop] = first.loot.spawnDrops({
    monsterId: "m1", x: 0, y: 0, topDamagePlayerId: owner.playerId, now: 0, drops: [{ itemTypeId: "slime.gel", qty: 1 }],
  });
  const got = await first.loot.pickup({
    requestId: "r1", playerId: other.playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: LOOT_PRIORITY_MS,
  });
  assert.equal(got.ok, true);
  await first.save.close();
  const second = saves.open();
  assert.deepEqual(await second.save.getInventory(other.playerId), [got.stack]);
  assert.deepEqual(await second.save.getInventory(owner.playerId), []);
});
