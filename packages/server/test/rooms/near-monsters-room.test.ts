// (G18.69 แชมป์ E 23 ธ.ค. 2026) ห้องจริงที่เปิดสวิตช์ nearMonsters: แต่ละคนได้เฉพาะมอนใกล้ตัว
// สถานะแรกมีมอนในกล่องครบ (จอโหลดเปลี่ยนแมพนับมอนในจอ G9.77) · เดินไปแล้วได้ตัวใหม่ · ฮิตของมอนที่ไม่มียังส่งถึง
// สวิตช์ปิดได้ครบเหมือนเดิม · พื้นที่ AUTO · ต่อใหม่ · จุดเกิดของห้อง · ขนาดแมพจากผังแมพของห้อง ไม่ตายตัว
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type MonsterSitesEvent } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { NEAR, inBox, nearCentre, type NearMonsters } from "../../src/rooms/near-monsters.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, sleep, until, watch, type TestPlayer } from "./helpers.ts";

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

const SPAWN = { x: 1000, y: 800 };
/** ใกล้จุดเกิดผู้เล่น · ไกลทางขวาล่าง · ไกลทางขวาบน (พ้นกล่องเอาออก) */
const SLIMES = [
  { x: 1100, y: 800 }, { x: 1500, y: 900 }, { x: 3400, y: 1900 },
  { x: 6500, y: 3500 }, { x: 5200, y: 700 },
];
const layoutOf = (room: FieldRoom) => (room as any).fieldLayout as { id: string; width: number; height: number };
const nearOf = (room: FieldRoom) => (room as any).near as NearMonsters;
const idAt = (room: FieldRoom, p: { x: number; y: number }) => {
  for (const [id, m] of room.state.monsters) if (Math.hypot(m.x - p.x, m.y - p.y) < 1) return id;
  throw new Error(`ไม่มีมอนที่ ${p.x},${p.y}`);
};
const keys = (p: TestPlayer) => [...(p.state.monsters?.keys() ?? [])].sort();
/** มอนที่ควรได้เมื่อยืนตรงนี้ (กล่องเพิ่ม) */
const expected = (room: FieldRoom, at: { x: number; y: number }) => {
  const c = nearCentre(at, layoutOf(room));
  return [...room.state.monsters].filter(([, m]) => inBox(c, m, NEAR.add)).map(([id]) => id).sort();
};
/** ย้ายตัวละครบนห้อง (แทนการเดินไกล) แล้วให้ห้องเดินหนึ่งรอบ */
const teleport = (room: FieldRoom, sid: string, x: number, y: number) => {
  const s = room.state.players.get(sid)!;
  s.x = x;
  s.y = y;
  room.advance(50);
};

test("G18.69 สถานะแรกที่เครื่องได้รับมีมอนในกล่องเพิ่มครบทุกตัวแล้ว (จอโหลดไม่เปิดก่อนภาพมอนในจอ) และไม่มีตัวที่ไกล", async () => {
  const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN, nearMonsters: true });
  const a = await join(colyseus, room, "key-near-first", "A");
  const want = expected(room, SPAWN);
  assert.equal(a.state.nearMonsters, true, "ห้องบอกเครื่องว่ารับ monsterSites และ autoArea");
  assert.ok(want.length >= 3 && want.length < room.state.monsters.size, `ใกล้ ${want.length} จาก ${room.state.monsters.size}`);
  assert.deepEqual(keys(a), want, "ทันทีหลังสถานะแรก ไม่ต้องรอแพตช์ถัดไป");
  assert.ok(!a.state.monsters.has(idAt(room, SLIMES[3]!)) && !a.state.monsters.has(idAt(room, SLIMES[4]!)));
  assert.equal(a.state.monsters.get(idAt(room, SLIMES[1]!)).x, SLIMES[1]!.x, "ค่าในตัวมอนมาครบ");
});

test("G18.69 เดินไปที่ไกลแล้วได้มอนแถวนั้น · มอนที่ทิ้งไว้ไกลหายจากเครื่อง · เดินกลับได้คืน", async () => {
  const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN, nearMonsters: true });
  const a = await join(colyseus, room, "key-near-walk", "A");
  const home = idAt(room, SLIMES[1]!), far = idAt(room, SLIMES[3]!);
  teleport(room, a.sessionId, 6300, 3300);
  await until(() => a.state.monsters.has(far) && !a.state.monsters.has(home), "ได้ตัวไกล ทิ้งตัวที่บ้าน");
  assert.deepEqual(keys(a), expected(room, { x: 6300, y: 3300 }));
  teleport(room, a.sessionId, SPAWN.x, SPAWN.y);
  await until(() => a.state.monsters.has(home) && !a.state.monsters.has(far), "กลับมาแล้วได้คืน");
});

test("G18.69 ฮิตของมอนที่เครื่องไม่มียังส่งถึงทุกคน (เครื่องต้องไม่สนรหัสที่ไม่รู้จัก) และการตีไม่ขึ้นกับมุมมอง", async () => {
  const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN, nearMonsters: true });
  const a = await join(colyseus, room, "key-near-hit-a", "A");
  const b = await join(colyseus, room, "key-near-hit-b", "B");
  const target = idAt(room, SLIMES[0]!);
  teleport(room, b.sessionId, 6300, 3300);
  await until(() => !b.state.monsters.has(target), "B ไม่มีมอนข้าง A แล้ว");
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: SLIMES[0]!.x, aimY: SLIMES[0]!.y });
  room.advance(450);
  await until(() => b.hits.some((h) => h.targetId === target), "B ได้ฮิตของมอนที่ไม่มี");
  assert.ok(a.hits.some((h) => h.targetId === target && h.damage > 0), "A ตีโดนตามปกติ");
  assert.ok(b.actions.some((e) => e.actorId === a.sessionId), "ท่าของ A ก็ส่งถึง B");
  assert.ok(!b.state.monsters.has(target));
});

test("G18.69 สวิตช์ปิด: ทุกคนได้มอนครบทุกตัว และจุดเกิดเป็นรายการว่าง (AUTO เหมือนเดิม)", async () => {
  const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN });
  assert.equal(nearOf(room), undefined);
  const a = await join(colyseus, room, "key-near-off", "A");
  assert.equal(a.state.monsters.size, room.state.monsters.size);
  assert.equal(a.state.nearMonsters, undefined, "สวิตช์ปิด: สถานะเดิมไม่มีช่องนี้ เครื่องจึงไม่ส่งข้อความใหม่");
  const replies: MonsterSitesEvent[] = [];
  a.sdk.onMessage(S2C.monsterSitesResult, (e: MonsterSitesEvent) => replies.push(e));
  await sendAndWait(room, a, C2S.monsterSites, {});
  await until(() => replies.length === 1, "ตอบจุดเกิด");
  assert.deepEqual(replies[0], { mapId: layoutOf(room).id, sites: [] });
  await sendAndWait(room, a, C2S.autoArea, { x: SPAWN.x, y: SPAWN.y, r: 1920 }); // รับแล้วไม่ทำอะไร
});

test("G18.69 พื้นที่ AUTO ได้มอนทั้งวง 30 เมตร · จุดเริ่มไกลตัวไม่รับ · {} ปิดแล้วมอนนอกกล่องหาย", async () => {
  const ring = { x: 1000, y: 2600 };
  const { room, clock } = await makeRoom(colyseus, { slimes: [...SLIMES, ring], spawn: SPAWN, nearMonsters: true });
  const a = await join(colyseus, room, "key-near-auto", "A");
  const id = idAt(room, ring);
  assert.ok(!a.state.monsters.has(id), "นอกกล่องเพิ่ม");
  await sendAndWait(room, a, C2S.autoArea, { x: SPAWN.x, y: SPAWN.y, r: 99999 });
  assert.equal(nearOf(room).autoOf(a.sessionId)?.r, NEAR.auto.maxRadius, "รัศมีตัดเหลือ 30 เมตร");
  room.advance(250);
  await until(() => a.state.monsters.has(id), "ได้มอนในวง");
  room.advance(600);
  await sendAndWait(room, a, C2S.autoArea, { x: SPAWN.x + 2600, y: SPAWN.y, r: 600 });
  assert.equal(nearOf(room).autoOf(a.sessionId)?.x, SPAWN.x, "จุดเริ่มไกลตัว: ไม่รับ พื้นที่เดิมยังอยู่");
  await sendAndWait(room, a, C2S.autoArea, { x: "bad", y: 1, r: 1 });
  assert.equal(nearOf(room).autoOf(a.sessionId)?.x, SPAWN.x, "ผิดรูป: ไม่รับ");
  await sendAndWait(room, a, C2S.autoArea, {});
  assert.equal(nearOf(room).autoOf(a.sessionId), undefined);
  room.advance(250);
  await until(() => !a.state.monsters.has(id), "ปิดพื้นที่แล้วมอนนอกกล่องเอาออกหาย");
  assert.ok(clock.t > 0);
});

test("G18.69 หลุดแล้วต่อใหม่: เครื่องใหม่ได้มอนใกล้ตัวชุดเดิม · พื้นที่ AUTO ยังอยู่", async () => {
  const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN, nearMonsters: true });
  const a = await join(colyseus, room, "key-near-back", "A");
  await sendAndWait(room, a, C2S.autoArea, { x: SPAWN.x, y: SPAWN.y, r: 640 });
  const token = a.sdk.reconnectionToken;
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(false);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุด");
  const back = watch(await colyseus.sdk.reconnect(token));
  await until(() => keys(back).length > 0, "เครื่องใหม่ได้สถานะ");
  assert.deepEqual(keys(back), expected(room, SPAWN));
  assert.equal(nearOf(room).autoOf(a.sessionId)?.r, 640);
});

test("G18.69 ขอจุดเกิด: ห้องตอบจุดบ้านของมอนทุกตัวในแมพ (รวมตัวที่ไกล) · ขอถี่กว่า 5 วินาทีไม่ตอบ", async () => {
  const { room, clock } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN, nearMonsters: true });
  const a = await join(colyseus, room, "key-near-sites", "A");
  const replies: MonsterSitesEvent[] = [];
  a.sdk.onMessage(S2C.monsterSitesResult, (e: MonsterSitesEvent) => replies.push(e));
  await sendAndWait(room, a, C2S.monsterSites, {});
  await until(() => replies.length === 1, "ตอบครั้งแรก");
  const got = replies[0]!;
  assert.equal(got.mapId, layoutOf(room).id);
  assert.equal(got.sites.length, room.state.monsters.size, "ทุกตัว ไม่ใช่เฉพาะที่เครื่องมี");
  for (const s of SLIMES) assert.ok(got.sites.some(([, x, y]) => Math.hypot(x - s.x, y - s.y) < 2), `บ้านที่ ${s.x},${s.y}`);
  const types = new Set([...room.state.monsters.values()].map((m) => m.typeId));
  assert.ok(got.sites.every(([typeId]) => types.has(typeId)));
  await sendAndWait(room, a, C2S.monsterSites, {});
  await sleep(150);
  assert.equal(replies.length, 1, "ขอซ้ำทันที: ไม่ตอบ");
  clock.t += 5000;
  await sendAndWait(room, a, C2S.monsterSites, {});
  await until(() => replies.length === 2, "ครบ 5 วินาทีแล้วตอบอีก");
});

test("G18.69 ออกจากห้องแล้วทิ้งมุมมองของคนนั้น", async () => {
  const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN, nearMonsters: true });
  room.autoDispose = false;
  const a = await join(colyseus, room, "key-near-leave", "A");
  const sid = a.sessionId;
  assert.ok(nearOf(room).viewOf(sid));
  await a.sdk.leave(true);
  await until(() => !room.state.players.has(sid), "ออกแล้ว");
  assert.equal(nearOf(room).viewOf(sid), undefined);
});
