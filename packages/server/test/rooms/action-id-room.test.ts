// (G9.92 แชมป์ 25 ธ.ค. 2026) รหัสท่าไม่ซ้ำข้ามห้อง
// อาการจริง: วาร์ปไปทุ่ง กลับเมือง แล้วเข้าทุ่งใหม่ ห้องใหม่เริ่มนับ a1 อีกครั้ง
// ไคลเอนต์คิดว่าเป็นข้อความซ้ำจึงทิ้งคำตอบ ตีได้ทีละครั้งทุก 2.5 วินาที
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "./boot-free-port.ts";
import { C2S, type ActionEvent } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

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

/** ตีปกติ 5 ครั้งในห้องใหม่ คืนรหัสท่าที่ไคลเอนต์ได้รับ */
async function fiveSwings(key: string): Promise<string[]> {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const p = await join(colyseus, room, key, "ท่า");
  const got: string[] = [];
  for (let i = 0; i < 5; i++) {
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
    room.advance(450);
  }
  await until(() => p.actions.length >= 5, "ได้ครบ 5 ท่า");
  for (const a of p.actions as ActionEvent[]) got.push(a.actionId);
  return got;
}

test("รหัสท่าไม่ซ้ำในห้อง และไม่ซ้ำกับห้องที่เปิดใหม่", async () => {
  const first = await fiveSwings("key-action-id-1");
  const second = await fiveSwings("key-action-id-2");
  assert.equal(new Set(first).size, 5);
  assert.equal(new Set([...first, ...second]).size, 10, first.join(" ") + " | " + second.join(" "));
});
