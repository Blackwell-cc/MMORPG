// สกิล (Q) ล็อกมอนที่ใกล้ตัวละครที่สุด ไม่ใช่หันไปทางเมาส์ (เจ้าของสั่ง 14 ธ.ค.) · เจ้าของไฟล์: ลูกทีม ง
// เซิร์ฟเวอร์เลือกเป้าเอง (pickNearestInReach) เป้าที่เครื่องผู้เล่นเสนอตรวจซ้ำ ไม่มีมอนในระยะ = ไปทางเมาส์เหมือนเดิม
// ระยะ ความกว้างพัด ดาเมจ เวลา และคูลดาวน์เท่าเดิม (ตาราง WARRIOR_SKILL1)
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "./boot-free-port.ts";
import { C2S } from "@upclass/shared";
import { WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { joinReady, makeRoom, sendAndWait, until, type TestPlayer } from "./helpers.ts";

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

const ME = { x: 1000, y: 800 };
const HP = 120;
const DAMAGE = WARRIOR_SKILL1.beats[0]!.damage;

/** กด Q โดยเมาส์อยู่ที่ aim แล้วเดินเวลาจนเลยจังหวะโดน (258) */
async function skill(room: FieldRoom, p: TestPlayer, requestId: string, aim: { x: number; y: number }, targetId?: string) {
  const msg: Record<string, unknown> = { requestId, kind: "skill", skillId: WARRIOR_SKILL1.moveId, aimX: aim.x, aimY: aim.y };
  if (targetId !== undefined) msg.targetId = targetId;
  await sendAndWait(room, p, C2S.attack, msg);
  room.advance(300);
  await until(() => p.actions.some((e) => e.requestId === requestId), `ได้ประกาศท่า ${requestId}`);
  return p.actions.find((e) => e.requestId === requestId)!;
}

const hpOf = (room: FieldRoom, id: string) => room.monster(id)!.state.hp;

test("Q: เมาส์ชี้ทางตรงข้าม (180 องศา) สกิลยังหันไปโดนสไลม์ที่ยืนติดตัว", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1080, y: 800 }], spawn: ME });
  const a = await joinReady(colyseus, room, "key-skill-lock-away", "A");
  const ev = await skill(room, a, "q-away", { x: 800, y: 800 });
  await until(() => a.hits.some((h) => h.targetId === "slime-1"), "สไลม์โดน");
  assert.equal(hpOf(room, "slime-1"), HP - DAMAGE, "โดนเต็มดาเมจดาบกวาดครั้งเดียว");
  assert.equal(ev.targetId, "slime-1");
  assert.equal(ev.angle, 0, "ทิศท่า = ทางสไลม์ (ขวา) ไม่ใช่ทางเมาส์ (ซ้าย = π)");
  assert.equal(room.state.players.get(a.sessionId)!.facing, 0, "ตัวละครหันหาสไลม์");
});

test("Q: ตัวที่ใกล้ตัวชนะตัวที่ใกล้เมาส์ · พัดไปทางตัวใกล้ ตัวที่อยู่ข้างหลังไม่โดน", async () => {
  const { room } = await makeRoom(colyseus, {
    slimes: [
      { x: 1100, y: 800 }, // slime-1 ใกล้ตัว 100 ทางขวา
      { x: 760, y: 800 }, // slime-2 ห่าง 240 ทางซ้าย ตรงเมาส์
    ],
    spawn: ME,
  });
  const a = await joinReady(colyseus, room, "key-skill-lock-nearest", "A");
  const ev = await skill(room, a, "q-nearest", { x: 760, y: 800 });
  assert.equal(ev.targetId, "slime-1");
  assert.equal(ev.angle, 0);
  assert.equal(hpOf(room, "slime-1"), HP - DAMAGE, "ตัวใกล้โดน");
  assert.equal(hpOf(room, "slime-2"), HP, "ตัวที่เมาส์ชี้ อยู่หลังพัด ไม่โดน");
});

test("Q: ไม่มีมอนในระยะสกิล ฟันไปทางเมาส์เหมือนเดิม (ฟันลม)", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1400, y: 800 }], spawn: ME });
  const a = await joinReady(colyseus, room, "key-skill-lock-empty", "A");
  const ev = await skill(room, a, "q-empty", { x: 1000, y: 1000 });
  assert.equal(ev.targetId, undefined, "ห่าง 400 เกินระยะ 320 ไม่ล็อก");
  assert.equal(ev.angle, Math.PI / 2, "ไปทางเมาส์ (ลง)");
  assert.equal(room.state.players.get(a.sessionId)!.facing, Math.PI / 2);
  assert.equal(hpOf(room, "slime-1"), HP);
  assert.equal(a.rejected.length, 0, "ฟันลมได้ ไม่ถูกปฏิเสธ");
});

test("Q: เป้าที่เครื่องผู้เล่นเสนอ เซิร์ฟเวอร์ตรวจซ้ำ ใช้ได้เมื่ออยู่ในระยะ + ระยะเผื่อ 24 ไม่อย่างนั้นเลือกตัวใกล้สุดเอง", async () => {
  const { room } = await makeRoom(colyseus, {
    slimes: [
      { x: 1150, y: 800 }, // slime-1 ใกล้สุด 150 ทางขวา
      { x: 670, y: 800 }, // slime-2 ห่าง 330 ทางซ้าย (เกิน 320 แต่ไม่เกิน 320 + 24)
      { x: 1000, y: 1400 }, // slime-3 ห่าง 600
    ],
    spawn: ME,
  });
  const a = await joinReady(colyseus, room, "key-skill-lock-hint", "A");
  const hinted = await skill(room, a, "q-hint", { x: 1000, y: 1000 }, "slime-2");
  assert.equal(hinted.targetId, "slime-2", "เครื่องผู้เล่นเห็นตัวนี้ในระยะ (ตำแหน่งช้ากว่าเล็กน้อย) ใช้ตามนั้น");
  assert.equal(hinted.angle, Math.PI);
  assert.equal(hpOf(room, "slime-2"), HP - DAMAGE, "330 อยู่ในพัด (ระยะ 320 + ตัวสไลม์ 22)");
  assert.equal(hpOf(room, "slime-1"), HP, "ตัวทางขวาอยู่หลังพัด");

  room.advance(WARRIOR_SKILL1.cooldownMs);
  const far = await skill(room, a, "q-far-hint", { x: 1000, y: 1000 }, "slime-3");
  assert.equal(far.targetId, "slime-1", "เสนอตัวที่ห่าง 600: ไม่ใช้ เลือกตัวใกล้สุดเอง");
  assert.ok(Math.abs(far.angle!) < (15 * Math.PI) / 180, `หันทางขวาหา slime-1 (สไลม์เดินเล่นไปบ้างระหว่างรอคูลดาวน์) มุม ${far.angle}`);
  assert.equal(hpOf(room, "slime-3"), HP);
  assert.equal(a.rejected.length, 0);
});
