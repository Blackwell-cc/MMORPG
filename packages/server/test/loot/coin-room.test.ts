// เส้นทางของดรอปผ่านห้องแมพจริง + ระบบบันทึก SQLite จริง เจ้าของไฟล์: ลูกทีม ข
// สไลม์ตาย → ดรอปของ → เก็บ → เข้ากระเป๋า → บันทึก → หลุดกลางทาง → ปิดเปิดเซิร์ฟเวอร์
// ใช้ตัวช่วยทดสอบห้องของลูกทีม ก (นำเข้าอย่างเดียว ไม่แก้) ตัวสุ่มค่าคงที่ 0.1 ทำให้สไลม์ดรอปเยลลี่ 1 ทุกตัว
// (ลูกทีม ก แก้ 13 ธ.ค. ตามหัวหน้า: เจ้าของสั่งให้มอนไม่ดรอปเหรียญแล้ว เส้นทางเดิมทุกขั้นจึงทดสอบด้วยเยลลี่สไลม์แทน
//  ชื่อตัวแปร coin/coins คงไว้ให้เทียบกับของเดิมง่าย ทุกตัวหมายถึงของที่ตก ITEM_UNDER_TEST · จำนวนเดิม 2/4/2/4/6 เป็น 1/2/1/2/3)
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

/** ของที่สไลม์ดรอปแน่นอนด้วยตัวสุ่ม 0.1 (เยลลี่โอกาส 0.8 จำนวน 1–2 ได้ 1) */
// (G6.46 แชมป์ 19 ธ.ค. แก้ตั้งใจ) มอนดรอป 1 ชิ้น: ตัวสุ่ม 0.1 ได้ 3 แถว (เยลลี่ 0.8 กลีบชบา 0.22 เมล็ดใส 0.15) เก็บเมล็ดใสที่หายากสุด
//   ชื่อ "เยลลี่" ในข้อความเทสต์ข้างล่างหมายถึงของชิ้นนี้ (กองละ 99 แบบเดียวกัน)
const ITEM_UNDER_TEST = ITEM.clearSeed;
const coins = (snap: InventorySnapshot | undefined) =>
  (snap?.stacks ?? []).filter((s) => s.itemTypeId === ITEM_UNDER_TEST).reduce((sum, s) => sum + s.qty, 0);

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
  const all = [...room.state.drops.values()];
  assert.equal(all.filter((d) => d.itemTypeId === ITEM.coin).length, 0, "สไลม์ไม่ดรอปเหรียญ");
  const coin = all.filter((d) => d.itemTypeId === ITEM_UNDER_TEST).at(-1);
  assert.ok(coin, "สไลม์ดรอปเยลลี่");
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

test("ของจากสไลม์ (เยลลี่ ไม่มีเหรียญแล้ว): เก็บ รวมกอง สิทธิ์ก่อน หลุดกลางทางแล้วส่งซ้ำ และปิดเปิดเซิร์ฟเวอร์ ยอดถูกตลอด", async () => {
  let { room } = await makeRoom(colyseus, LAYOUT);
  let a = await join(colyseus, room, KEY_A, "A");
  const b = await join(colyseus, room, KEY_B, "B");
  const idA = room.state.players.get(a.sessionId)!.id;

  // ---- ตัวที่ 1: A ตีคนเดียว ได้สิทธิ์ก่อน B ขอก่อน 10 วินาทีไม่ได้ A เก็บได้ ----
  await killSlime(room, a);
  const coin1 = newestCoin(room, a, b);
  assert.equal(coin1.qty, 1, "เยลลี่ 1 ตามตัวสุ่มค่าคงที่ (ช่วงในตาราง 1–2)");
  assert.equal(coin1.priorityOwnerId, idA, "สิทธิ์ก่อนเป็นของคนทำดาเมจมากสุด (รหัสถาวร)");
  assert.equal((await pickup(room, b, coin1.id)).reason, "not-yet-yours");
  const got1 = await pickup(room, a, coin1.id);
  assert.equal(got1.ok, true);
  assert.deepEqual([got1.stack?.itemTypeId, got1.stack?.qty], [ITEM_UNDER_TEST, 1]);
  await until(() => coins(a.inventories.at(-1)) === 1, "ห้องส่งกระเป๋าใหม่ให้ A มีเยลลี่ 1");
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
  assert.equal(coins(a.inventories.at(-1)), 2, "ของเข้ากระเป๋าครั้งเดียว");
  const replay = await pickup(room, a, coin2.id, resendId);
  assert.equal(replay.ok, true, "ส่งซ้ำได้ผลเดิม");
  assert.equal(replay.stack?.stackId, got1.stack?.stackId, "เหรียญรวมกองเดิม");
  await until(() => a.inventories.length >= 2, "ได้กระเป๋าหลังส่งซ้ำ");
  assert.equal(coins(a.inventories.at(-1)), 2, "ส่งซ้ำแล้วไม่ได้ของเพิ่ม");
  assert.equal(a.inventories.at(-1)!.stacks.filter((s) => s.itemTypeId === ITEM_UNDER_TEST).length, 1, "ของอยู่ช่องเดียว");
  assert.equal((await pickup(room, b, coin2.id)).reason, "not-found", "คนอื่นเก็บชิ้นที่ถูกเก็บแล้วไม่ได้");

  // ---- ตัวที่ 3: B รอครบ 10 วินาทีแล้วเก็บเหรียญที่ A มีสิทธิ์ก่อนได้ ----
  room.advance(8000);
  await killSlime(room, a);
  const coin3 = newestCoin(room, b);
  assert.equal((await pickup(room, b, coin3.id)).reason, "not-yet-yours");
  room.advance(LOOT_PRIORITY_MS);
  const got3 = await pickup(room, b, coin3.id);
  assert.equal(got3.ok, true);
  await until(() => coins(b.inventories.at(-1)) === 1, "B มีเยลลี่ 1");

  // ---- ปิดเปิดเซิร์ฟเวอร์: เหรียญยังอยู่ครบ ----
  await room.settleSaves();
  await a.sdk.leave();
  await b.sdk.leave();
  await restartServer();
  ({ room } = await makeRoom(colyseus, LAYOUT));
  a = await join(colyseus, room, KEY_A, "A");
  const b2 = await join(colyseus, room, KEY_B, "B");
  await until(() => a.inventories.length >= 1 && b2.inventories.length >= 1, "ได้กระเป๋าตอนเข้าห้อง");
  assert.equal(coins(a.inventories[0]), 2, "A ยังมีเยลลี่ 2 หลังเปิดใหม่");
  assert.equal(coins(b2.inventories[0]), 1, "B ยังมีเยลลี่ 1 หลังเปิดใหม่");
  assert.deepEqual(
    a.inventories[0]!.stacks.find((s) => s.itemTypeId === ITEM_UNDER_TEST),
    { ...got1.stack!, qty: 2 },
    "กองเดิม รหัสเดิม",
  );

  // ---- หลังเปิดใหม่ เหรียญใหม่ยังรวมเข้ากองเดิมและบันทึกได้ ----
  await killSlime(room, a);
  const got4 = await pickup(room, a, newestCoin(room, a).id);
  assert.deepEqual(got4.stack, { ...got1.stack!, qty: 3 });
  await a.sdk.leave();
  await b2.sdk.leave();
});
