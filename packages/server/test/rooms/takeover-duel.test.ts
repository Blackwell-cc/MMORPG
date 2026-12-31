// (G5.114 G11.57 แชมป์ 28 ธ.ค. 2026) เปิดหน้าใหม่ไม่ล้างบัฟและคูลดาวน์ · น้ำค้างคืนเลือดประลอง · เพิ่งสู้กับมอนเริ่มประลองไม่ได้ · เก็บของพังบอกเหตุที่มีข้อความไทย
import { test, before, after, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, type HitEvent } from "@upclass/shared";
import { DEW_RESTORE } from "@upclass/shared/data/archer.ts";
import { WARP_CALM_MS } from "@upclass/shared/data/warp.ts";
import { INTERACT, INTERACTION_STATE, type InteractionEvent } from "@upclass/shared/player-interaction.ts";
import { createServer } from "../../src/app.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { createSpar, DuelSeat } from "../../src/social/sparring.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "./helpers.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
let server: ColyseusTestServer;
const services = createMemoryServices();
before(async () => { server = await bootFreePort(createServer(services)); });
afterEach(async () => { mock.restoreAll(); resetFieldRoomConfig(); await server.cleanup(); });
after(() => server.shutdown());
const seat = (room: FieldRoom, p: TestPlayer) => room["runtimes"].get(p.sessionId)!;

test("G5.114 เปิดหน้าใหม่ในห้องเดิม: บัฟ โล่ และคูลดาวน์ในสถานะเท่าเดิม", async () => {
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
  const p = await join(server, room, "key-takeover", "A");
  const kept = {
    wingUntil: room["now"] + 5000, wingReadyAt: room["now"] + 20_000, wingRank: 3,
    burstUntil: room["now"] + 6000, burstReadyAt: room["now"] + 30_000, burstRank: 2,
    rootShield: 40, rootShieldUntil: room["now"] + 4000, rootsReadyAt: room["now"] + 15_000,
    guardUntil: room["now"] + 3000, guardDefPct: 20, paceUntil: room["now"] + 2000, rallyShield: 25,
  };
  Object.assign(seat(room, p).state, kept);
  const again = await join(server, room, "key-takeover", "A");
  await until(() => !!seat(room, again), "หน้าใหม่");
  assert.notEqual(again.sessionId, p.sessionId);
  const now = seat(room, again).state as any;
  assert.deepEqual(Object.fromEntries(Object.keys(kept).map((k) => [k, now[k]])), kept);
});

test("G11.57 น้ำค้างระหว่างประลองคืนเลือดประลอง เลือดจริงไม่เปลี่ยน · ไม่ได้ประลอง = เลือดจริงเหมือนเดิม", async () => {
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
  const p = await join(server, room, "key-dew-duel", "A");
  const rt = seat(room, p), s = rt.state;
  s.archerTrial = true;
  s.hp = 50;
  const view = { sessionId: p.sessionId, playerId: rt.playerId, maxHp: s.maxHp, x: s.x, y: s.y } as any;
  const duel = new DuelSeat(createSpar(room["now"] - SPAR.countdown, view, { ...view, sessionId: "rival" }), 0);
  duel.self.hp = 30;
  room["duels"].set(rt, duel);
  const heal = Math.ceil(s.maxHp * DEW_RESTORE.hpPct / 100);
  const drop = () => { const hit = {} as HitEvent; room["applyDew"](rt, { dewEvery: 1 } as any, hit); return hit.dew; };
  const scaled = Math.max(1, Math.round(heal * SPAR.pvpMultiplier)); // (G11.98) ลดตามสัดส่วนดาเมจประลอง
  assert.equal(drop()!.hp, scaled);
  assert.deepEqual([duel.self.hp, s.hp], [30 + scaled, 50]);
  room["duels"].delete(rt);
  assert.equal(drop()!.hp, heal);
  assert.deepEqual([duel.self.hp, s.hp], [30 + scaled, 50 + heal]);
});

test("G11.57 เพิ่งตีหรือโดนมอนตีใน 5 วินาที: ชวนและตอบรับประลองไม่ได้ · ตีลมไม่นับ", async () => {
  const { room } = await makeRoom(server, { slimes: [{ x: 1090, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(server, room, "key-fight-duel-a", "A");
  const b = await join(server, room, "key-fight-duel-b", "B");
  const seen = new Map<TestPlayer, InteractionEvent[]>([[a, []], [b, []]]);
  for (const [p, list] of seen) p.sdk.onMessage(INTERACTION_STATE, (m: InteractionEvent) => list.push(m));
  const last = (p: TestPlayer) => seen.get(p)!.at(-1) as any;
  const swing = async (aimX: number) => { await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX, aimY: 800 }); room.advance(450); };
  const ask = async (p: TestPlayer, msg: object) => { const n = seen.get(p)!.length; p.sdk.send(INTERACT, msg); await until(() => seen.get(p)!.length > n, "คำตอบ"); };
  const invite = { action: "invite", kind: "duel", targetId: seat(room, a).playerId };

  await swing(1100);
  assert.ok(a.hits.length > 0 || seat(room, a).monsterAt !== undefined);
  await ask(b, invite);
  assert.equal(last(b).phase, "notice");
  assert.match(last(b).text, /มอนสเตอร์/);
  const slime = room.monster("slime-1")!;
  slime.stun(room["now"] + 1e9);
  slime.state.x = 3000;
  room.advance(WARP_CALM_MS);
  await swing(0); // ตีลม
  await ask(b, invite);
  assert.equal(last(b).phase, "invite", last(b).text);
  await until(() => last(a)?.phase === "invite", "คำเชิญถึง");
  slime.state.x = 1090;
  await swing(1100);
  await ask(a, { action: "accept", id: last(a).id });
  assert.equal(last(a).phase, "notice");
  assert.match(last(a).text, /มอนสเตอร์/);
  room.advance(WARP_CALM_MS);
  await ask(a, { action: "accept", id: last(b).id });
  assert.equal(last(a).phase, "duel");
});

test("เก็บของตอนบันทึกพัง: เหตุ save-error (มีข้อความไทย) ของยังอยู่", async () => {
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
  const p = await join(server, room, "key-pickup-broken", "A");
  mock.method(console, "error", () => {});
  room["spawnedDrops"].add("any");
  mock.method(services.loot, "pickup", async () => { throw new Error("disk"); });
  p.sdk.send(C2S.pickup, { requestId: newRequestId(), dropId: "any" });
  await until(() => p.rejected.length === 1, "ปฏิเสธ");
  assert.equal(p.rejected[0]!.reason, "save-error");
});
