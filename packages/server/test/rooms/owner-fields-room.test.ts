// (G18.73 step 1b, แชมป์ E 23 ธ.ค. 2026) สวิตช์ UPCLASS_OWNER_FIELDS=1: ช่องส่วนตัว 14 ช่องส่งเฉพาะเจ้าของ
// · เจ้าของได้ค่าของตัวเองทั้งสถานะแรกและ patch: เข้าห้อง เปิดหน้าใหม่แทน ต่อใหม่ ย้ายแมพ (ทุ่ง → เมือง) มอนใกล้ตัวเปิดหรือปิด
// · เครื่องอื่นไม่ได้ (undefined) แต่ยังได้ช่องที่ภาพของคนอื่นใช้ · เซิร์ฟเวอร์ยังถือค่าเต็ม
// เครื่องผู้เล่นรุ่นเดิม = SDK อ่านชนิดช่องจากเซิร์ฟเวอร์ · ขั้นนี้ไม่แก้โค้ดเครื่องผู้เล่น (สวิตช์ปิด = ทุกห้องทดสอบอื่น)
// สวิตช์อ่านตอนโหลด state.ts จึงตั้งค่าก่อน import แบบไดนามิก (node --test แยกโปรเซสต่อไฟล์)
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";

process.env.UPCLASS_OWNER_FIELDS = "1";
const { ROOM_TOWN, TOWN_MAP_ID } = await import("@upclass/shared/data/world.ts");
const { worldStore } = await import("../../src/world/world-services.ts");
const { createServer } = await import("../../src/app.ts");
const { createMemoryServices } = await import("../../src/testing/memory-services.ts");
const { resetFieldRoomConfig } = await import("../../src/rooms/config.ts");
const { configureTownRoom, resetTownRoomConfig } = await import("../../src/town/config.ts");
const { ownerFields } = await import("../../src/rooms/state.ts");
const { bootFreePort } = await import("./boot-free-port.ts");
const { join, makeRoom, until, watch } = await import("./helpers.ts");
type FieldRoom = import("../../src/rooms/FieldRoom.ts").FieldRoom;
type TownRoom = import("../../src/town/TownRoom.ts").TownRoom;
type TestPlayer = import("./helpers.ts").TestPlayer;

let colyseus: ColyseusTestServer;
const services = createMemoryServices();
before(async () => {
  colyseus = await bootFreePort(createServer(services));
});
afterEach(async () => {
  resetFieldRoomConfig();
  resetTownRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

/** ช่องส่วนตัวทั้ง 14 (state.ts own()) */
const PRIVATE = ["exp", "expToNext", "dashReadyAt", "paceUntil", "rallyShield", "wingReadyAt", "wingRank", "burstReadyAt", "rootsReadyAt", "sightRank", "markTargetId", "markCount", "jobLevel", "townAt"] as const;
/** ช่องที่ภาพของคนอื่นใช้ ต้องยังได้ */
const PUBLIC = ["id", "name", "x", "y", "level", "hp", "maxHp", "dashUntil", "guardUntil", "wingUntil", "burstUntil", "burstRank", "rootShield", "downAt", "upAt", "disconnected", "pageClosed", "mageTrial", "archerTrial", "starterOutfit", "novice"] as const;
const SPAWN = { x: 1000, y: 800 };
const SLIMES = [{ x: 1100, y: 800 }];

/** ค่าที่ไม่ใช่ค่าเริ่มต้น เห็นชัดว่ามาจากเซิร์ฟเวอร์ */
function mark(s: Record<string, unknown>, n: number) {
  s.exp = 40 + n;
  s.expToNext = 900 + n;
  s.dashReadyAt = 5_000_000 + n;
  s.markCount = 2 + n;
  s.markTargetId = `slime-${n}`;
  s.dashUntil = 6_000_000 + n;
  s.novice = true;
}
const seenOf = (viewer: { state: any }, sid: string) => viewer.state?.players?.get(sid) as Record<string, unknown> | undefined;
function ownsAll(viewer: { state: any }, sid: string, server: Record<string, unknown>, label: string) {
  const seen = seenOf(viewer, sid)!;
  for (const k of PRIVATE) assert.equal(seen[k], server[k], `${label}: เจ้าของได้ ${k}`);
}
function hidden(viewer: { state: any }, sid: string, server: Record<string, unknown>, label: string) {
  const seen = seenOf(viewer, sid)!;
  for (const k of PRIVATE) assert.equal(seen[k], undefined, `${label}: เครื่องอื่นไม่ได้ ${k}`);
  for (const k of PUBLIC) assert.equal(seen[k], server[k], `${label}: เครื่องอื่นยังได้ ${k}`);
}

for (const nearMonsters of [false, true]) {
  const tag = nearMonsters ? "มอนใกล้ตัวเปิด" : "มอนใกล้ตัวปิด";

  test(`G18.73 สวิตช์เปิด (${tag}): เจ้าของได้ช่องส่วนตัว เครื่องอื่นไม่ได้ · patch ก็เช่นกัน · เซิร์ฟเวอร์ถือค่าเต็ม`, async () => {
    assert.equal(ownerFields, true);
    const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN, nearMonsters });
    const a = await join(colyseus, room, `key-own-a-${tag}`, "A");
    const sa = room.state.players.get(a.sessionId)! as unknown as Record<string, unknown>;
    mark(sa, 1);
    room.advance(50);
    const b = await join(colyseus, room, `key-own-b-${tag}`, "B");
    const sb = room.state.players.get(b.sessionId)! as unknown as Record<string, unknown>;
    // สถานะแรกของ B: ของ A ซ่อน ของตัวเองครบ
    hidden(b, a.sessionId, sa, "สถานะแรก");
    ownsAll(b, b.sessionId, sb, "สถานะแรก B");
    await until(() => seenOf(a, a.sessionId)?.exp === 41, "A ได้ patch ของตัวเอง");
    ownsAll(a, a.sessionId, sa, "patch A");
    // B อาจยังมาไม่ถึงเครื่องของ A (patch ข้างบนมาก่อน B เข้าก็ได้)
    await until(() => seenOf(a, b.sessionId) !== undefined, "A เห็น B");
    hidden(a, b.sessionId, sb, "A มอง B");
    // เปลี่ยนอีกรอบ: ไปถึงเจ้าของ ไม่ถึงคนอื่น
    mark(sa, 7);
    room.advance(50);
    await until(() => seenOf(a, a.sessionId)?.exp === 47 && seenOf(b, a.sessionId)?.dashUntil === 6_000_007, "patch ถึงทั้งสองเครื่อง");
    hidden(b, a.sessionId, sa, "patch ถัดไป");
    ownsAll(a, a.sessionId, sa, "patch ถัดไป A");
    assert.equal(sa.exp, 47, "เซิร์ฟเวอร์ถือค่าเต็ม");
  });

  test(`G18.73 สวิตช์เปิด (${tag}): หลุดแล้วต่อใหม่ (Client ใหม่ไม่มีมุมมองติดมา) ยังได้ช่องส่วนตัวของตัวเอง`, async () => {
    const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN, nearMonsters });
    const a = await join(colyseus, room, `key-own-back-${tag}`, "A");
    const sa = room.state.players.get(a.sessionId)! as unknown as Record<string, unknown>;
    mark(sa, 3);
    room.advance(50);
    await until(() => seenOf(a, a.sessionId)?.exp === 43, "ได้ก่อนหลุด");
    const token = a.sdk.reconnectionToken;
    (a.sdk as any).reconnection.enabled = false;
    await a.sdk.leave(false);
    await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุด");
    const back = watch(await colyseus.sdk.reconnect(token));
    await until(() => seenOf(back, a.sessionId)?.exp === 43, "เครื่องใหม่ได้ค่าของตัวเอง");
    ownsAll(back, a.sessionId, sa, "ต่อใหม่");
    mark(sa, 4);
    room.advance(50);
    await until(() => seenOf(back, a.sessionId)?.exp === 44, "patch หลังต่อใหม่");
  });
}

test("G18.73 สวิตช์เปิด: เปิดหน้าใหม่แทนหน้าเก่า (ตัวละครเดิม รหัสห้องใหม่) ได้ช่องส่วนตัว · หน้าเก่าที่ออกไปไม่ค้างมุมมอง", async () => {
  const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN });
  const a = await join(colyseus, room, "key-own-take", "A");
  const sa = room.state.players.get(a.sessionId)! as unknown as Record<string, unknown>;
  mark(sa, 5);
  room.advance(50);
  (a.sdk as any).reconnection.enabled = false;
  const fresh = await join(colyseus, room, "key-own-take", "A");
  const sf = room.state.players.get(fresh.sessionId)! as unknown as Record<string, unknown>;
  assert.equal(sf.id, sa.id, "ตัวละครเดิมย้ายมาที่นั่งใหม่ (ห้องสร้างสถานะใหม่จากของเดิม)");
  await until(() => seenOf(fresh, fresh.sessionId)?.expToNext === sf.expToNext, "หน้าใหม่ได้ค่าของตัวเองในสถานะแรก");
  ownsAll(fresh, fresh.sessionId, sf, "หน้าใหม่");
  mark(sf, 5);
  room.advance(50);
  await until(() => seenOf(fresh, fresh.sessionId)?.exp === 45, "หน้าใหม่ได้ patch ของตัวเอง");
  await until(() => (room as any).own.size === 1, "ห้องทิ้งมุมมองของหน้าเก่า");
});

test("G18.73 สวิตช์เปิด: ย้ายแมพ ทุ่ง → เมือง · ในเมืองเจ้าของได้ช่องส่วนตัว เครื่องอื่นไม่ได้", async () => {
  configureTownRoom({ manualClock: { t: 2_000_000 }, random: () => 0.5, playerSpawnJitter: 0 });
  const { room } = await makeRoom(colyseus, { slimes: SLIMES, spawn: SPAWN });
  const a = await join(colyseus, room, "key-own-map", "A");
  await until(() => seenOf(a, a.sessionId)?.expToNext !== undefined, "ทุ่ง: ได้ของตัวเอง");
  (a.sdk as any).reconnection.enabled = false;
  await a.sdk.leave(true);
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const enter = async (key: string) => {
    // ไม่มีตั๋ว = เข้าได้เฉพาะแมพล่าสุด: ตั้งเป็นเมือง (แทนการเดินผ่านประตู)
    const { playerId } = await services.save.loadOrCreatePlayer(key, "Town");
    await worldStore().setLastMap(playerId, TOWN_MAP_ID);
    return watch((await colyseus.sdk.joinById(town.roomId, { playerKey: key, name: "Town" })) as never) as TestPlayer;
  };
  const ta = await enter("key-own-map");
  const tb = await enter("key-own-map-b");
  await until(() => !!seenOf(ta, tb.sessionId) && !!seenOf(tb, ta.sessionId), "เห็นกันในเมือง");
  const sa = town.state.players.get(ta.sessionId)! as unknown as Record<string, unknown>;
  mark(sa, 9);
  (town as any).advance?.(50);
  await until(() => seenOf(ta, ta.sessionId)?.exp === 49, "เมือง: patch ของตัวเอง");
  ownsAll(ta, ta.sessionId, sa, "เมือง");
  await until(() => seenOf(tb, ta.sessionId)?.dashUntil === 6_000_009, "เมือง: เครื่องอื่นได้ patch ช่องทั่วไป");
  hidden(tb, ta.sessionId, sa, "เมือง: คนอื่น");
});
