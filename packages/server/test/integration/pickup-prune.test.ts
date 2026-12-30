// (G18.116 แชมป์ ทีม H 31 ธ.ค. 2026) เก็บของผ่านห้องจริงบนไฟล์เซฟจริง คู่กับตัวกวาดผลเก็บของ (persistence/pickup-sweeper.ts)
// 1. หลุดแล้วต่อห้องเดิม ส่งคำขอเดิมซ้ำ: ได้ผลเดิมทั้งที่ตัวกวาดทำงานระหว่างนั้น ของไม่เพิ่ม
// 2. แถวถูกลบเพราะเก่า แล้วส่งคำขอเดิมหรือคำขอใหม่กับของชิ้นเดิม: ไม่ได้ของ ทั้งในห้องเดิมและหลังปิดเปิดเซิร์ฟเวอร์
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { startPickupSweeper } from "../../src/persistence/pickup-sweeper.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setServices } from "../../src/services.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-prune-"));
const file = joinPath(dir, "save.sqlite");
const LAYOUT = { slimes: [{ x: 1060, y: 800 }], spawn: { x: 1000, y: 800 } };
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

const sweep = async (now: number) => {
  const sweeper = startPickupSweeper(services.save, { pauseMs: 0, now: () => now, log: () => {} });
  await sweeper.idle();
  sweeper.stop();
  return sweeper.deleted;
};

/** ฆ่าสไลม์แล้วคืนรหัสของที่ตกใกล้ที่สุด */
async function dropNear(room: FieldRoom, p: TestPlayer): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const m = room.monster("slime-1")!.state;
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId("prune"), kind: "basic", aimX: m.x, aimY: m.y });
    room.advance(450);
  }
  await until(() => room.state.drops.size > 0, "มีของดรอป");
  const me = room.state.players.get(p.sessionId)!;
  return [...room.state.drops.values()].sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]!.id;
}

const total = async (key: string) => {
  const p = await services.save.loadOrCreatePlayer(key, "P");
  return (await services.save.getInventory(p.playerId)).reduce((n, s) => n + s.qty, 0);
};

test("G18.116 หลุดหลังเก็บของแล้วต่อห้องเดิม ส่งคำขอเดิมซ้ำระหว่างที่ตัวกวาดทำงาน: ได้ผลเดิม ของไม่เพิ่ม", async () => {
  const KEY = "prune-reconnect";
  const { room } = await makeRoom(colyseus, LAYOUT);
  const a = await join(colyseus, room, KEY, "P");
  const dropId = await dropNear(room, a);
  const ask = { requestId: "page-1", dropId };
  await sendAndWait(room, a, C2S.pickup, ask);
  await until(() => a.pickups.length === 1, "ได้ผลเก็บของ");
  assert.equal(a.pickups[0]!.ok, true);
  await room.settleSaves();
  const had = await total(KEY);
  assert.ok(had > 0);

  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุด");
  assert.equal(await sweep(Date.now()), 0, "แถวใหม่ไม่ถูกลบระหว่างที่ยังต่อกลับได้");
  const back = watch(await colyseus.sdk.reconnect(token));
  await until(() => room.state.players.get(back.sessionId)?.disconnected === false, "กลับมา");
  await sendAndWait(room, back, C2S.pickup, ask);
  await until(() => back.pickups.length === 1, "ได้ผลของคำขอที่ส่งซ้ำ");
  assert.deepEqual(back.pickups[0], a.pickups[0], "ผลเดิมทุกช่อง");
  assert.equal(await total(KEY), had);
  await back.sdk.leave();
});

test("G18.116 แถวเก่าถูกลบแล้ว ส่งคำขอเดิมหรือใหม่กับของชิ้นเดิม: ไม่ได้ของ ทั้งในห้องเดิมและหลังปิดเปิดเซิร์ฟเวอร์", async () => {
  const KEY = "prune-restart";
  let { room } = await makeRoom(colyseus, LAYOUT);
  let a = await join(colyseus, room, KEY, "P");
  const dropId = await dropNear(room, a);
  await sendAndWait(room, a, C2S.pickup, { requestId: "page-1", dropId });
  await until(() => a.pickups.length === 1, "ได้ผลเก็บของ");
  assert.equal(a.pickups[0]!.ok, true);
  await room.settleSaves();
  const had = await total(KEY);

  assert.ok((await sweep(Date.now() + 2 * 60 * 60_000)) >= 1, "ผ่านไป 2 ชั่วโมง แถวถูกลบ");
  const refused = async () => {
    const n = a.pickups.length;
    await sendAndWait(room, a, C2S.pickup, { requestId: "page-1", dropId });
    await until(() => a.pickups.length === n + 1, "ตอบคำขอเดิม");
    await sendAndWait(room, a, C2S.pickup, { requestId: newRequestId("again"), dropId });
    await until(() => a.pickups.length === n + 2, "ตอบคำขอใหม่");
    for (const r of a.pickups.slice(n)) assert.equal(r.ok === false && r.reason, "not-found");
    await room.settleSaves();
    assert.equal(await total(KEY), had);
  };
  await refused();
  await a.sdk.leave();

  // ปิดห้องทั้งหมดและไฟล์บันทึก แล้วเปิดไฟล์เดิมใหม่ เหมือนปิดเปิดเซิร์ฟเวอร์
  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);
  ({ room } = await makeRoom(colyseus, LAYOUT));
  a = await join(colyseus, room, KEY, "P");
  assert.equal(await total(KEY), had, "ของที่เก็บไว้ยังอยู่");
  await sweep(Date.now() + 4 * 60 * 60_000);
  await refused();
  // ของชิ้นใหม่ในห้องใหม่ยังเก็บได้ตามปกติ
  const next = await dropNear(room, a);
  const n = a.pickups.length;
  await sendAndWait(room, a, C2S.pickup, { requestId: newRequestId("next"), dropId: next });
  await until(() => a.pickups.length === n + 1, "ได้ผลของชิ้นใหม่");
  assert.equal(a.pickups[n]!.ok, true);
  await room.settleSaves();
  assert.ok((await total(KEY)) > had);
  await a.sdk.leave();
});
