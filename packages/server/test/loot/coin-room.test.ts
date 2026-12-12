// เส้นทางเหรียญผ่านห้องแมพจริง + ระบบบันทึก SQLite จริง เจ้าของไฟล์: ลูกทีม ข
// สไลม์ตาย → ดรอปเหรียญ → เก็บ → เข้ากระเป๋า → บันทึก → หลุดกลางทาง → ปิดเปิดเซิร์ฟเวอร์
// ใช้ตัวช่วยทดสอบห้องของลูกทีม ก (นำเข้าอย่างเดียว ไม่แก้) ตัวสุ่มค่าคงที่ 0.1 ทำให้สไลม์ดรอปเหรียญ 2 ทุกตัว
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { C2S, LOOT_PRIORITY_MS, PICKUP_RANGE, type InventorySnapshot } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { createServer } from "../../src/app.ts";
import { setServices } from "../../src/services.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-coin-"));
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
const KEY_A = "coin-room-key-a";
const KEY_B = "coin-room-key-b";

const coins = (snap: InventorySnapshot | undefined) =>
  (snap?.stacks ?? []).filter((s) => s.itemTypeId === ITEM.coin).reduce((sum, s) => sum + s.qty, 0);

async function killSlime(room: FieldRoom, p: TestPlayer) {
  const before = p.rewards.length;
  for (let i = 0; i < 5; i++) {
    const m = room.monster("slime-1")!.state;
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId("coin"), kind: "basic", aimX: m.x, aimY: m.y });
    room.advance(450);
  }
  await until(() => p.rewards.length === before + 1, "สไลม์ตายและได้รางวัล");
}

/** เหรียญที่ตกล่าสุดบนพื้นของห้อง และตรวจว่าผู้เล่นทั้งสองยืนในระยะเก็บ */
function newestCoin(room: FieldRoom, ...near: TestPlayer[]) {
  const coin = [...room.state.drops.values()].filter((d) => d.itemTypeId === ITEM.coin).at(-1);
  assert.ok(coin, "สไลม์ดรอปเหรียญ");
  for (const p of near) {
    const me = room.state.players.get(p.sessionId)!;
    assert.ok(Math.hypot(coin.x - me.x, coin.y - me.y) <= PICKUP_RANGE, "ผู้เล่นยืนในระยะเก็บ");
  }
  return coin;
}

async function pickup(room: FieldRoom, p: TestPlayer, dropId: string, requestId = newRequestId("coin-pick")) {
  const before = p.pickups.length;
  await sendAndWait(room, p, C2S.pickup, { requestId, dropId });
  await until(() => p.pickups.length === before + 1, "ได้ผลเก็บของ");
  return p.pickups.at(-1)!;
}

async function restartServer() {
  await colyseus.cleanup();
  await services.save.close();
  services = createDurableServices(file);
  setServices(services);
}

test("เหรียญจากสไลม์: เก็บ รวมกอง สิทธิ์ก่อน หลุดกลางทางแล้วส่งซ้ำ และปิดเปิดเซิร์ฟเวอร์ ยอดเหรียญถูกตลอด", async () => {
  let { room } = await makeRoom(colyseus, LAYOUT);
  let a = await join(colyseus, room, KEY_A, "A");
  const b = await join(colyseus, room, KEY_B, "B");
  const idA = room.state.players.get(a.sessionId)!.id;

  // ---- ตัวที่ 1: A ตีคนเดียว ได้สิทธิ์ก่อน B ขอก่อน 10 วินาทีไม่ได้ A เก็บได้ ----
  await killSlime(room, a);
  const coin1 = newestCoin(room, a, b);
  assert.equal(coin1.qty, 2, "เหรียญ 2 ตามตัวสุ่มค่าคงที่ (ช่วงในตาราง 2–6)");
  assert.equal(coin1.priorityOwnerId, idA, "สิทธิ์ก่อนเป็นของคนทำดาเมจมากสุด (รหัสถาวร)");
  assert.equal((await pickup(room, b, coin1.id)).reason, "not-yet-yours");
  const got1 = await pickup(room, a, coin1.id);
  assert.equal(got1.ok, true);
  assert.deepEqual([got1.stack?.itemTypeId, got1.stack?.qty], [ITEM.coin, 2]);
  await until(() => coins(a.inventories.at(-1)) === 2, "ห้องส่งกระเป๋าใหม่ให้ A มีเหรียญ 2");
  assert.equal(room.state.drops.has(coin1.id), false, "เหรียญหายจากพื้นเมื่อเก็บแล้ว");

  // ---- ตัวที่ 2: A ส่งคำขอเก็บแล้วหลุดทันที กลับมาด้วยรหัสต่อใหม่แล้วส่งคำขอเดิมซ้ำ ----
  room.advance(8000); // รอสไลม์เกิดใหม่
  await killSlime(room, a);
  const coin2 = newestCoin(room, a);
  const resendId = "coin-resend-after-drop";
  const token = a.sdk.reconnectionToken;
  const handled = (room as any).waitForMessage(C2S.pickup);
  a.sdk.send(C2S.pickup, { requestId: resendId, dropId: coin2.id });
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await handled;
  await until(() => !room.state.drops.has(coin2.id), "เซิร์ฟเวอร์เก็บให้แม้ตอบกลับไม่ถึง");
  a = watch(await colyseus.sdk.reconnect(token));
  await until(() => a.inventories.length >= 1, "ต่อใหม่แล้วได้กระเป๋า");
  assert.equal(coins(a.inventories.at(-1)), 4, "เหรียญเข้ากระเป๋าครั้งเดียว");
  const replay = await pickup(room, a, coin2.id, resendId);
  assert.equal(replay.ok, true, "ส่งซ้ำได้ผลเดิม");
  assert.equal(replay.stack?.stackId, got1.stack?.stackId, "เหรียญรวมกองเดิม");
  await until(() => a.inventories.length >= 2, "ได้กระเป๋าหลังส่งซ้ำ");
  assert.equal(coins(a.inventories.at(-1)), 4, "ส่งซ้ำแล้วไม่ได้เหรียญเพิ่ม");
  assert.equal(a.inventories.at(-1)!.stacks.filter((s) => s.itemTypeId === ITEM.coin).length, 1, "เหรียญอยู่ช่องเดียว");
  assert.equal((await pickup(room, b, coin2.id)).reason, "not-found", "คนอื่นเก็บชิ้นที่ถูกเก็บแล้วไม่ได้");

  // ---- ตัวที่ 3: B รอครบ 10 วินาทีแล้วเก็บเหรียญที่ A มีสิทธิ์ก่อนได้ ----
  room.advance(8000);
  await killSlime(room, a);
  const coin3 = newestCoin(room, b);
  assert.equal((await pickup(room, b, coin3.id)).reason, "not-yet-yours");
  room.advance(LOOT_PRIORITY_MS);
  const got3 = await pickup(room, b, coin3.id);
  assert.equal(got3.ok, true);
  await until(() => coins(b.inventories.at(-1)) === 2, "B มีเหรียญ 2");

  // ---- ปิดเปิดเซิร์ฟเวอร์: เหรียญยังอยู่ครบ ----
  await room.settleSaves();
  await a.sdk.leave();
  await b.sdk.leave();
  await restartServer();
  ({ room } = await makeRoom(colyseus, LAYOUT));
  a = await join(colyseus, room, KEY_A, "A");
  const b2 = await join(colyseus, room, KEY_B, "B");
  await until(() => a.inventories.length >= 1 && b2.inventories.length >= 1, "ได้กระเป๋าตอนเข้าห้อง");
  assert.equal(coins(a.inventories[0]), 4, "A ยังมีเหรียญ 4 หลังเปิดใหม่");
  assert.equal(coins(b2.inventories[0]), 2, "B ยังมีเหรียญ 2 หลังเปิดใหม่");
  assert.deepEqual(
    a.inventories[0]!.stacks.find((s) => s.itemTypeId === ITEM.coin),
    { ...got1.stack!, qty: 4 },
    "กองเหรียญเดิม รหัสเดิม",
  );

  // ---- หลังเปิดใหม่ เหรียญใหม่ยังรวมเข้ากองเดิมและบันทึกได้ ----
  await killSlime(room, a);
  const got4 = await pickup(room, a, newestCoin(room, a).id);
  assert.deepEqual(got4.stack, { ...got1.stack!, qty: 6 });
  await a.sdk.leave();
  await b2.sdk.leave();
});
