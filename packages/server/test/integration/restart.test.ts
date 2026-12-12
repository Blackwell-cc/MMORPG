// ทดสอบรวม เจ้าของไฟล์: หัวหน้า
// ระบบบันทึกจริงของลูกทีม ข ต่อกับห้องแมพของลูกทีม ก แล้วจำลองปิดเปิดเซิร์ฟเวอร์
// (ปิดห้องทั้งหมด ปิดไฟล์บันทึก เปิดไฟล์ใหม่ และสร้างห้องใหม่) · เกณฑ์ 7 และ 4, 6 ฝั่งข้อมูล
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { C2S } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { setServices } from "../../src/services.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-int-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
after(async () => {
  resetFieldRoomConfig();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const LAYOUT = { slimes: [{ x: 1060, y: 800 }], spawn: { x: 1000, y: 800 } };

async function killSlime(room: FieldRoom, p: TestPlayer) {
  for (let i = 0; i < 5; i++) {
    const m = room.monster("slime-1")!.state;
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId("int"), kind: "basic", aimX: m.x, aimY: m.y });
    room.advance(450);
  }
}

/** ปิดห้องทั้งหมดและไฟล์บันทึก แล้วเปิดไฟล์เดิมใหม่ เหมือนปิดเปิดเซิร์ฟเวอร์ */
async function restartServer() {
  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);
}

test("ปิดเปิดเซิร์ฟเวอร์แล้วเลเวล EXP กระเป๋ายังอยู่ และฆ่ามอนรอบใหม่ยังบันทึก EXP ได้ (เกณฑ์ 7)", async () => {
  const KEY = "integration-key-1";
  let { room } = await makeRoom(colyseus, LAYOUT);
  let a = await join(colyseus, room, KEY, "Int");
  await killSlime(room, a);
  await until(() => a.rewards.length === 1, "ได้รางวัลรอบแรก");
  await until(() => room.state.drops.size > 0, "มีของดรอป");
  const me = room.state.players.get(a.sessionId)!;
  const near = [...room.state.drops.values()].sort(
    (d1, d2) => Math.hypot(d1.x - me.x, d1.y - me.y) - Math.hypot(d2.x - me.x, d2.y - me.y),
  )[0]!;
  await sendAndWait(room, a, C2S.pickup, { requestId: "int-pick-1", dropId: near.id });
  await until(() => a.pickups.length === 1, "ได้ผลเก็บของ");
  assert.equal(a.pickups[0]!.ok, true, "เก็บของสำเร็จ");
  await room.settleSaves();
  const first = a.rewards[0]!;
  await a.sdk.leave();

  await restartServer();
  ({ room } = await makeRoom(colyseus, LAYOUT));
  a = await join(colyseus, room, KEY, "Int");
  const back = room.state.players.get(a.sessionId)!;
  assert.deepEqual([back.level, back.exp], [first.level, first.exp], "เลเวลและ EXP เดิมหลังเปิดใหม่");
  await until(() => a.inventories.length >= 1, "ได้กระเป๋าตอนเข้าห้อง");
  assert.equal(a.inventories[0]!.stacks.length, 1, "ของที่เก็บไว้ยังอยู่และไม่ซ้ำ");

  // สไลม์ตัวแรกของห้องใหม่มีรหัสและลำดับชีวิตเหมือนรอบก่อน รางวัลต้องยังบันทึกได้
  await killSlime(room, a);
  await until(() => a.rewards.length === 1, "ได้รางวัลรอบสอง");
  await room.settleSaves();
  const saved = await services.save.loadOrCreatePlayer(KEY, "Int");
  assert.deepEqual([saved.level, saved.exp], [a.rewards[0]!.level, a.rewards[0]!.exp], "EXP รอบสองบันทึกถาวรจริง");
  await a.sdk.leave();
});
