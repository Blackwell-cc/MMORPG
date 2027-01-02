// (G6.106 แชมป์ · เจ้าของสั่ง 26 ธ.ค. 2026 จากผู้เล่นเบต้า) มอนฝูงเดียวกันกลับมาพร้อมกันหลังตายหมดฝูง AUTO จึงต้องเดินหาฝูงใหม่
import assert from "node:assert/strict";
import { test } from "node:test";
import { ROOM_FIELD } from "@upclass/shared";
import { FARM_CROWD, FARM_CROWD_RESPAWN_MS, farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { MEADOW_CROWD_RESPAWN_MS, MEADOW_PACKS, meadowCrowdPlans } from "@upclass/shared/data/meadow-crowd.ts";
import { NATIVE_CROWD, WILD_CROWD, wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { createServer } from "../../src/app.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { PACK_RETURN, packMayReturn, packsOf } from "../../src/rooms/pack-return.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";

async function fieldRoom(t: import("node:test").TestContext, extra: Record<string, unknown> = {}) {
  const services = memorySaves(t);
  const server = await bootFreePort(createServer(services));
  t.after(() => server.shutdown());
  configureFieldRoom({ questLevelBands: true, manualClock: { t: 1_000_000 }, ...extra });
  t.after(resetFieldRoomConfig);
  return (await server.createRoom(ROOM_FIELD, {})) as any;
}

test("กติกา: รอทั้งฝูงตาย แล้วนับจากตัวสุดท้าย · เพื่อนยังรอดรอไม่เกิน capMs", () => {
  const def = { respawnMs: 7000 }, site = { x: 0, y: 0 };
  const a = { site, def, alive: false, diedAt: 1000 }, b = { site, def, alive: true, diedAt: 0 };
  assert.equal(packMayReturn(a, [a, b], 1000 + 7000), false, "เพื่อนยังอยู่");
  assert.equal(packMayReturn(a, [a, b], 1000 + PACK_RETURN.capMs), true, "รอครบเพดาน");
  assert.equal(packMayReturn(a, [a, { ...b, targetSession: "s" }], 1000 + PACK_RETURN.capMs * 5), false, "(G6.156) ยังมีคนสู้กับฝูงนี้อยู่ ไม่โผล่มาแทรก");
  const dead = { ...b, alive: false, diedAt: 5000 };
  assert.equal(packMayReturn(a, [a, dead], 5000 + 6999), false);
  assert.equal(packMayReturn(a, [a, dead], 5000 + 7000), true);
});

test("แบ่งฝูงจากจุดเกิดตรงกับฝูงที่วางไว้ · ตัวเดี่ยวและคู่ไม่อยู่ฝูงไหน · ทุกแมพที่จัดฝูง ฝูงละไม่เกิน 6 ตัว", () => {
  const member = (p: { id: string; def: { loose?: true; respawnMs: number }; home: { x: number; y: number } }) => ({ id: p.id, site: p.home, def: p.def, alive: true, diedAt: 0 });
  const meadow = packsOf(meadowCrowdPlans().map(member));
  assert.equal(meadow.length, MEADOW_PACKS.length);
  assert.deepEqual(meadow.map((p) => p.map((m) => m.id).sort().join()).sort(), MEADOW_PACKS.map((p) => p.members.map((m) => `band-${m.id}`).sort().join()).sort());
  for (const id of [...Object.keys(FARM_CROWD).filter((k) => FARM_CROWD[k]!.packed), ...Object.keys(WILD_CROWD).filter((k) => WILD_CROWD[k]!.packed), ...Object.keys(NATIVE_CROWD).filter((k) => NATIVE_CROWD[k]!.packed)]) {
    const plans = FARM_CROWD[id] ? farmCrowdPlans(id) : wildCrowdPlans(id);
    for (const pack of packsOf(plans.map(member))) assert.ok(pack.length <= 6, `${id}: ${pack.length} ตัวในฝูงเดียว`);
  }
});

test("ห้องทุ่งใบอ่อน: ตีฝูงไม่หมดยังไม่กลับ · หมดแล้ว 20 วินาทีกลับพร้อมกัน · ตัวเดี่ยวกลับเองตามเวลาเดิม", async (t) => {
  const room = await fieldRoom(t);
  const pack = [...MEADOW_PACKS].filter((p) => p.members.length >= 4)[0]!;
  const mates = pack.members.map((m) => room.monster(`band-${m.id}`));
  const [last, ...first] = mates;
  assert.equal(last.packMates.length, mates.length);
  for (const m of first) m.die(room.now);
  const single = [...room.monsterBrains.values()].find((m: any) => m.def.loose) as any;
  assert.equal(single.packMates, undefined);
  single.die(room.now);
  room.advance(MEADOW_CROWD_RESPAWN_MS + 200);
  assert.equal(single.alive, true, "ตัวเดี่ยวไม่รอใคร");
  assert.deepEqual(first.map((m: any) => m.alive), first.map(() => false), "เพื่อนยังรอด ฝูงไม่กลับ");
  last.die(room.now);
  room.advance(MEADOW_CROWD_RESPAWN_MS - 300);
  assert.equal(mates.some((m: any) => m.alive), false);
  // จุดเกิดที่มีตัวอื่นเดินผ่านอาจรอเพิ่มอีกหน่อย (RESPAWN_RETRY_MS)
  room.advance(1500);
  assert.equal(mates.every((m: any) => m.alive), true, "กลับมาครบทั้งฝูง");
});

test("เพื่อนตัวสุดท้ายรอดอยู่นาน ตัวที่ตายกลับมาเมื่อครบเพดาน ฝูงไม่หายไปจากแมพ", async (t) => {
  const room = await fieldRoom(t);
  const pack = [...MEADOW_PACKS].filter((p) => p.members.length >= 4)[0]!;
  const a = room.monster(`band-${pack.members[0]!.id}`);
  a.die(room.now);
  room.advance(PACK_RETURN.capMs - 300);
  assert.equal(a.alive, false);
  room.advance(1500);
  assert.equal(a.alive, true);
});

test("สวิตช์ meadowCrowd ปิด (32 จุดเดิม) เกิดใหม่เดี่ยวตามเดิม · เวลาแมพฟาร์มเท่าทุ่ง", async (t) => {
  assert.equal(FARM_CROWD_RESPAWN_MS, MEADOW_CROWD_RESPAWN_MS);
  const room = await fieldRoom(t, { meadowCrowd: false });
  for (const m of room.monsterBrains.values()) assert.equal(m.packMates, undefined);
});
