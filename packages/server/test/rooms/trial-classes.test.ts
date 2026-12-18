// (G18.29 · แชมป์ ทีม H 19 ธ.ค. 2026) สวิตช์คลาสทดลอง UPCLASS_TRIAL_CLASSES บนเซิร์ฟเวอร์จริง
// ปิด (ค่าเริ่มต้น) และไม่ใช่โหมดทดลอง = ไม่รับตัวเลือก mageTrial / archerTrial เหมือนเบต้าวันนี้ (Warrior อย่างเดียว)
// เปิด = รับ Mage และ Archer โดยไม่ต้องเปิดโหมดทดลอง: รหัสตัวละครแยกเดิม เริ่มเลเวล 1 เซิร์ฟเวอร์ตัดสินการยิง เข้าใหม่ได้ตัวเดิม
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP } from "@upclass/shared";
import { ARCHER_BASIC } from "@upclass/shared/data/archer.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { playtestOn, setPlaytest } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { setTrialClasses, trialClassesAllowed, trialClassesFromEnv, trialClassesOn } from "../../src/trial-classes.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, newRequestId, sendAndWait, until, watch } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
afterEach(async () => {
  setTrialClasses(false);
  setPlaytest(false);
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const KEY = "trial-key-0001";
const hashed = (prefix: string) => prefix + createHash("sha256").update(KEY).digest("hex");

test("trialClassesFromEnv: เปิดเฉพาะ 1 หรือ true (ตัดช่องว่าง ตัวเล็กใหญ่ไม่สน)", () => {
  for (const v of ["1", "true", " TRUE ", "True"]) assert.equal(trialClassesFromEnv({ UPCLASS_TRIAL_CLASSES: v }), true, v);
  for (const v of [undefined, "", "0", "false", "yes", "on", "2"]) assert.equal(trialClassesFromEnv({ UPCLASS_TRIAL_CLASSES: v }), false, String(v));
});

test("สวิตช์ปิดและไม่ใช่โหมดทดลอง: ตัวเลือกอาชีพไม่มีผล รหัสตัวละครเป็นของ Warrior เดิม", () => {
  assert.equal(playtestOn(), false);
  assert.equal(trialClassesOn(), false);
  assert.equal(trialClassesAllowed(), false);
  for (const opts of [{ mageTrial: true }, { archerTrial: true }, { mageTrial: true, archerTrial: true }])
    assert.deepEqual(playtestIdentity(KEY, opts), { playerKey: KEY, mageTrial: false, archerTrial: false }, JSON.stringify(opts));
});

test("สวิตช์เปิดโดยไม่เปิดโหมดทดลอง: รหัสตัวละครแยก mage: / archer: เดิม · ส่งทั้งสองอย่าง Mage ชนะ", () => {
  setTrialClasses(true);
  assert.equal(playtestOn(), false);
  assert.equal(trialClassesAllowed(), true);
  assert.deepEqual(playtestIdentity(KEY, {}), { playerKey: KEY, mageTrial: false, archerTrial: false });
  assert.deepEqual(playtestIdentity(KEY, { mageTrial: true }), { playerKey: hashed("mage:"), mageTrial: true, archerTrial: false });
  assert.deepEqual(playtestIdentity(KEY, { archerTrial: true }), { playerKey: hashed("archer:"), mageTrial: false, archerTrial: true });
  assert.deepEqual(playtestIdentity(KEY, { mageTrial: true, archerTrial: true }), { playerKey: hashed("mage:"), mageTrial: true, archerTrial: false });
  // ค่าที่ไม่ใช่ true ไม่นับ
  assert.deepEqual(playtestIdentity(KEY, { archerTrial: "true" }), { playerKey: KEY, mageTrial: false, archerTrial: false });
});

async function enter(room: FieldRoom, opts: { mageTrial?: boolean; archerTrial?: boolean } = {}, playerKey = KEY) {
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "Trial", ...opts })) as SdkRoom;
  const p = watch(sdk);
  await (sdk as any).waitForInitialState();
  return p;
}

test("ห้องทุ่ง สวิตช์ปิด: ส่ง archerTrial / mageTrial แล้วยังเป็น Warrior", async () => {
  const { room } = await makeRoom(colyseus, { spawn: { x: 1000, y: 800 }, slimes: [{ x: 1200, y: 800 }] });
  const a = await enter(room, { archerTrial: true }, "trial-key-off-a1");
  const m = await enter(room, { mageTrial: true }, "trial-key-off-m1");
  for (const p of [a, m]) {
    const s = room.state.players.get(p.sessionId)!;
    assert.equal(s.archerTrial, false);
    assert.equal(s.mageTrial, false);
  }
});

test("ห้องทุ่ง สวิตช์เปิด: รหัสเดียว 3 อาชีพเป็น 3 ตัวละคร เลเวล 1 · Archer ยิงโดนจากเซิร์ฟเวอร์ · เข้าใหม่ได้ตัวเดิม", async () => {
  setTrialClasses(true);
  const { room } = await makeRoom(colyseus, {
    spawn: { x: 1000, y: 800 }, slimes: [{ x: 1300, y: 800 }],
    sight: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height),
  });
  const warrior = await enter(room);
  const mage = await enter(room, { mageTrial: true });
  const archer = await enter(room, { archerTrial: true });
  assert.equal(room.state.players.size, 3);
  const ids = [warrior, mage, archer].map((p) => room.state.players.get(p.sessionId)!.id);
  assert.equal(new Set(ids).size, 3, "3 ตัวละครแยกกัน");
  const me = room.state.players.get(archer.sessionId)!;
  assert.equal(me.archerTrial, true);
  assert.equal(room.state.players.get(mage.sessionId)!.mageTrial, true);
  // ตัวละครใหม่ธรรมดา: ไม่ได้ Job Lv สูงสุดแบบโหมดทดลอง
  for (const p of [warrior, mage, archer]) {
    const s = room.state.players.get(p.sessionId)!;
    assert.equal(s.level, 1);
    assert.equal(s.exp, 0);
    assert.ok(s.jobLevel < GROWTH.job.maxLevel, "Job Lv ไม่ใช่ค่าของโหมดทดลอง");
  }

  // ยิง: เซิร์ฟเวอร์ปล่อยลูกศรที่ 444 ms และตัดสินการโดน
  await sendAndWait(room, archer, C2S.attack, { requestId: newRequestId("arrow"), kind: "basic", aimX: 1300, aimY: 800, targetId: "slime-1" });
  room.advance(ARCHER_BASIC.durationMs + 400);
  await until(() => archer.hits.length > 0, "ลูกศรโดน");
  assert.equal(archer.actions[0]!.moveId, ARCHER_BASIC.moveId);
  assert.ok(archer.hits[0]!.damage > 0);

  // เข้าใหม่ด้วยตัวเลือกเดิม = ตัวละครเดิม
  const archerId = me.id;
  await archer.sdk.leave();
  await until(() => room.state.players.size === 2, "Archer ออก");
  const back = await enter(room, { archerTrial: true });
  assert.equal(room.state.players.get(back.sessionId)!.id, archerId);
  assert.equal(room.state.players.get(back.sessionId)!.archerTrial, true);
});
