// (G6.10 แชมป์ 15 ธ.ค. 2026) โล่มอน BREAK สตัน โบนัส ในห้องแมพจริง · ทดสอบทั้งกรณีเปิดและปิด
// ค่าโล่สไลม์ 42 สตัน 1150 โบนัส 35% เป็นค่าทดลอง ยังไม่อนุมัติ · Warrior Lv.1 ตีปกติ 18 → 24 → 36 สกิล 60 (ตัวสุ่ม 0.1 ไม่ติดคริติคอล)
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, joinReady, makeRoom, newRequestId, sendAndWait, sleep, until, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;

before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const SLIME = "slime-1";
const AT = { x: 1100, y: 800 };
const aim = { aimX: AT.x, aimY: AT.y };

// (G3.10) ชุดนี้ตรวจกลไก BREAK ด้วยตัวเลขแบบหักโล่ก่อนทั้งฮิต (shieldSplitPct 100) · ค่าเริ่ม 65/35 ตรวจใน group-hits.test.ts
async function breakRoom(on = true) {
  return makeRoom(colyseus, { slimes: [AT], spawn: { x: 1050, y: 800 }, monsterBreak: on, shieldSplitPct: 100 });
}
const swing = (room: FieldRoom, p: TestPlayer, kind: "basic" | "skill" = "basic") =>
  sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind, ...aim });
const playerId = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!.id;

test("ปิดสวิตช์เฉพาะห้องทดสอบ: ไม่มีโล่ ไม่มีช่องโล่ใน event ดาเมจเข้า HP ตรงแบบเดิม", async () => {
  const { room } = await breakRoom(false);
  const a = await join(colyseus, room, "key-off-a", "A");
  const slime = room.monster(SLIME)!;
  assert.deepEqual([slime.state.shield, slime.state.shieldMax, slime.state.stunUntil], [0, 0, 0]);
  await swing(room, a);
  room.advance(450);
  assert.equal(slime.state.hp, 102);
  await until(() => a.hits.length === 1, "ได้ผลโดน");
  assert.equal(a.hits[0]!.damage, 18);
  assert.equal(a.hits[0]!.absorbed, undefined);
  assert.equal(a.hits[0]!.broke, undefined);
});

test("โล่แตกพร้อมส่วนเกินเข้า HP: สกิล 60 = โล่ 42 + HP 18 สตัน 1150 แล้วฟื้นกลับมาสู้", async () => {
  const { room } = await breakRoom();
  const a = await joinReady(colyseus, room, "key-overflow-a", "A"); // (G5.92) สกิลเริ่ม 0 ต้องเรียนก่อน
  const slime = room.monster(SLIME)!;
  assert.deepEqual([slime.state.shield, slime.state.shieldMax], [42, 42], "เกิดมาโล่เต็ม");
  await swing(room, a, "skill");
  room.advance(300); // จังหวะโดนของสกิล 258
  assert.deepEqual([slime.state.shield, slime.state.hp, slime.state.mode], [0, 102, "stunned"]);
  await until(() => a.hits.length === 1, "ได้ผลโดน");
  const hit = a.hits[0]!;
  assert.deepEqual(
    [hit.damage, hit.absorbed, hit.shieldAfter, hit.broke, hit.bonusPct, hit.hpAfter, hit.killed],
    [60, 42, 0, true, 0, 102, false],
    "damage ของมอนมีโล่ = โล่ที่หัก + HP ที่หัก",
  );
  assert.equal(hit.stunUntil, slime.state.stunUntil);
  assert.equal(slime.damageBy.get(playerId(room, a)), 60, "เครดิต EXP นับโล่ที่หักด้วย (ชั่วคราว รอเจ้าของ)");

  // สตัน: ไม่เดิน ไม่โจมตี ไม่ถอยตามแรงดัน
  const stunEnds = slime.state.stunUntil;
  const pos = [slime.state.x, slime.state.y];
  for (let t = 0; room.now + 50 < stunEnds; t++) {
    room.advance(50);
    assert.equal(slime.state.mode, "stunned");
    assert.equal(slime.attack, null, "สตันอยู่ไม่ง้างท่า");
  }
  assert.deepEqual([slime.state.x, slime.state.y], pos, "สตันอยู่ไม่ขยับ");
  room.advance(100);
  assert.equal(slime.state.stunUntil, 0, "หมดเวลาสตัน");
  assert.notEqual(slime.state.mode, "stunned");
  assert.ok(slime.attack !== null, "ฟื้นแล้วง้างใหม่ทันที (เป้ายังอยู่ในระยะ)");
  assert.equal(slime.state.shield, 0, "โล่ไม่ฟื้นระหว่างสู้");
});

test("โล่แตกระหว่างมอนเตือนท่าทุบ: ยกเลิกท่าที่ค้าง ไม่มีใครโดน · ฮิตระหว่างสตันได้โบนัส 35%", async () => {
  const { room } = await breakRoom();
  const a = await join(colyseus, room, "key-cancel-a", "A");
  const slime = room.monster(SLIME)!;
  slime.attackCount = 2; // ท่าถัดไปเป็นท่าทุบ (วงเตือน 800)
  await swing(room, a); // 18 เข้าโล่
  room.advance(250);
  assert.equal(slime.state.mode, "windup", "โดนแล้วเริ่มเตือนท่าทุบ");
  const slam = slime.attack!;
  assert.equal(slam.move.moveId, "slime.slam");
  room.advance(200);
  await swing(room, a); // 24 โล่แตกพอดี
  room.advance(150);
  assert.ok(room.now < slam.resolvesAt, "โล่แตกก่อนท่าทุบลง");
  assert.deepEqual([slime.state.shield, slime.state.hp, slime.state.mode, slime.attack], [0, 120, "stunned", null]);
  room.advance(300);
  await swing(room, a); // 36 × 1.35 = 48.6 ปัดเป็น 49
  room.advance(150);
  assert.equal(slime.state.hp, 71);
  room.advance(Math.max(0, slam.resolvesAt - room.now) + 200);
  assert.equal(room.state.players.get(a.sessionId)!.hp, 100, "ท่าทุบถูกยกเลิก A ไม่โดน");
  await until(() => a.hits.length === 3, "ได้ผลโดน 3 ครั้ง");
  assert.ok(!a.hits.some((h) => h.targetKind === "player"), "ไม่มีผลโดนผู้เล่น");
  assert.deepEqual(
    a.hits.map((h) => [h.damage, h.absorbed, h.broke, h.bonusPct]),
    [
      [18, 18, false, 0],
      [24, 24, true, 0],
      [49, 0, false, 35],
    ],
  );
});

test("สองคนตีเวลาเดียวกัน: ลำดับที่เซิร์ฟเวอร์รับ คนแรกทำโล่แตก คนที่สองได้โบนัส · เครดิต EXP นับโล่ที่แต่ละคนหัก", async () => {
  const { room } = await breakRoom();
  const a = await join(colyseus, room, "key-tick-a", "A");
  const b = await join(colyseus, room, "key-tick-b", "B");
  const slime = room.monster(SLIME)!;
  // รอบ 1: A 18 + B 18 ในรอบเดียวกัน → โล่ 6
  await swing(room, a);
  await swing(room, b);
  room.advance(150);
  assert.deepEqual([slime.state.shield, slime.state.hp, slime.state.mode === "stunned"], [6, 120, false]);
  room.advance(150);
  // รอบ 2 (ยังอยู่ในช่วงคอมโบ): A 24 + B 24 ในรอบเดียวกัน → A: โล่ 6 + HP 18 แตก · B: 24 × 1.35 = 32
  await swing(room, a);
  await swing(room, b);
  room.advance(150);
  assert.deepEqual([slime.state.shield, slime.state.hp, slime.state.mode], [0, 70, "stunned"]);
  const idA = playerId(room, a);
  const idB = playerId(room, b);
  assert.equal(slime.damageBy.get(idA), 18 + 6 + 18);
  assert.equal(slime.damageBy.get(idB), 18 + 32);
  await until(() => a.hits.length === 4 && b.hits.length === 4, "ทั้งสองจอเห็นผลโดน 4 ครั้ง");
  assert.deepEqual(
    b.hits.map((h) => [h.damage, h.absorbed, h.broke, h.bonusPct, h.shieldAfter]),
    a.hits.map((h) => [h.damage, h.absorbed, h.broke, h.bonusPct, h.shieldAfter]),
    "ทั้งสองจอได้ผลเดียวกัน",
  );
  assert.equal(a.hits.filter((h) => h.broke).length, 1, "โล่แตกครั้งเดียว");
});

test("ฮิตที่ฆ่าล้างสตัน · ตายแล้วเกิดใหม่โล่เต็ม ไม่สตัน · EXP แบ่งตามเครดิต", async () => {
  const { room } = await breakRoom();
  const a = await join(colyseus, room, "key-kill-a", "A");
  const slime = room.monster(SLIME)!;
  await swing(room, a);
  room.advance(450);
  await swing(room, a);
  room.advance(150);
  assert.equal(slime.state.mode, "stunned");
  slime.state.hp = 10; // ย่นเวลา: เหลือ HP น้อย ฮิตถัดไปฆ่า
  room.advance(150);
  await swing(room, a); // 36 → ฆ่า (ไม่เกิน HP ที่เหลือ)
  room.advance(150);
  assert.deepEqual([slime.state.mode, slime.state.stunUntil, slime.state.hp], ["dead", 0, 0]);
  await until(() => a.hits.length === 3 && a.rewards.length === 1, "ได้ผลโดนและรางวัล");
  assert.deepEqual([a.hits[2]!.killed, a.hits[2]!.damage, a.hits[2]!.stunUntil], [true, 10, 0]);
  assert.equal(a.rewards[0]!.expGained, 12, "คนเดียวได้ EXP เต็มตัว");

  room.advance(8000);
  assert.equal(slime.state.mode, "idle");
  assert.deepEqual([slime.state.hp, slime.state.shield, slime.state.shieldMax, slime.state.stunUntil], [120, 42, 42, 0]);
  assert.equal(slime.spawnSeq, 2);
  assert.equal(slime.damageBy.size, 0);
});

test("ฮิตรหัสเดิมถูกส่งเข้ามาซ้ำ: คิดครั้งเดียว (ผู้ตี ท่า จังหวะ รุ่นการเกิด)", async () => {
  const { room } = await breakRoom();
  const a = await join(colyseus, room, "key-dup-a", "A");
  const slime = room.monster(SLIME)!;
  await swing(room, a);
  const pending = [...(room as any).pendingHits];
  assert.equal(pending.length, 1);
  room.advance(150);
  assert.equal(slime.state.shield, 24);
  (room as any).resolveHit(pending[0]); // จำลองฮิตเดิมหลุดเข้ามาอีกครั้ง
  assert.equal(slime.state.shield, 24, "โล่ไม่ถูกหักซ้ำ");
  assert.equal(slime.damageBy.get(playerId(room, a)), 18, "เครดิตไม่นับซ้ำ");
  room.advance(100);
  await until(() => a.hits.length >= 1, "ได้ผลโดน");
  await sleep(100); // เผื่อ event ซ้ำเดินทางมาถึง
  assert.equal(a.hits.length, 1, "event ผลโดนส่งครั้งเดียว");
});
