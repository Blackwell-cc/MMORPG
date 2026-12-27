// (G5.109 แชมป์ 27 ธ.ค. 2026) เจ้าของสั่ง: สามศรไล่เงามีคูลดาวน์ 2 วินาทีจากเริ่มร่าย
// ห้องจริงตัดสิน: กดก่อนเวลาไม่ออกและไม่หักมานา กดซ้ำหรือเปิดหน้าใหม่ไม่ล้างเวลา · AUTO สลับกับยิงปกติ ไม่ยืนรอ
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { ARCHER_BASIC, ARCHER_PIERCE, ARCHER_SEED, ARCHER_VOLLEY, PIERCE, SEED, VOLLEY } from "@upclass/shared/data/archer.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { learnStarters, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const services = withPlaytestStart(createDurableServices(":memory:", { sqlite: { checkpointWorker: false } }));
let server: ColyseusTestServer;
before(async () => { setPlaytest(true); server = await bootFreePort(createServer(services)); });
afterEach(async () => { resetFieldRoomConfig(); await server.cleanup(); });
after(async () => { setPlaytest(false); await server.shutdown(); await services.save.close(); });

const enter = async (room: FieldRoom, playerKey: string) =>
  watch(await server.sdk.joinById(room.roomId, { playerKey, name: "Test", archerTrial: true }) as never);
const seat = (room: FieldRoom, p: TestPlayer) => room["runtimes"].get(p.sessionId)!;

async function field() {
  const { room } = await makeRoom(server, { spawn: { x: 1000, y: 800 }, slimes: [{ x: 1300, y: 800 }] });
  const key = newRequestId("volley-key");
  const p = await enter(room, key);
  await learnStarters(room, p, "archer");
  seat(room, p).growth.record.skillsLearned[PIERCE.id] = 1;
  const m = room.monster("slime-1")!;
  m.state.maxHp = m.state.hp = 10_000_000;
  m.stun(room.now + 1e9);
  return { room, p, key };
}
const shoot = (room: FieldRoom, p: TestPlayer, skillId: string | undefined = VOLLEY.id, requestId = newRequestId()) =>
  sendAndWait(room, p, C2S.attack, { kind: skillId ? "skill" : "basic", ...(skillId ? { skillId } : {}), requestId, targetId: "slime-1", aimX: 1300, aimY: 800 });
const basic = (room: FieldRoom, p: TestPlayer) =>
  sendAndWait(room, p, C2S.attack, { kind: "basic", requestId: newRequestId(), targetId: "slime-1", aimX: 1300, aimY: 800 });
const casts = (p: TestPlayer, id: string = VOLLEY.id) => p.actions.filter((a) => a.moveId === id && a.actorId === p.sessionId);

test("G5.109 ก่อนครบ 2 วินาทีห้องไม่รับ ไม่หักมานา ไม่เลื่อนเวลา · ครบแล้วยิงได้", async () => {
  assert.equal(ARCHER_VOLLEY.cooldownMs, 2000);
  const { room, p } = await field();
  const rt = seat(room, p);
  rt.growth.mp = 50;
  const id = newRequestId();
  await shoot(room, p, VOLLEY.id, id);
  await until(() => casts(p).length === 1, "ครั้งแรก");
  const started = casts(p)[0]!.startedAt;
  assert.equal(rt.growth.mp, 50 - VOLLEY.mpCost);
  assert.equal(rt.skillReadyAt.get(VOLLEY.id), started + 2000);
  await shoot(room, p, VOLLEY.id, id); // คำขอเดิมส่งซ้ำ
  for (const wait of [700, 1000]) {
    room.advance(wait);
    const mp = rt.growth.mp, refused = p.rejected.length;
    await shoot(room, p);
    await until(() => p.rejected.length === refused + 1, "ปฏิเสธ");
    assert.equal(p.rejected.at(-1)!.reason, "cooldown");
    assert.equal(rt.growth.mp, mp, "ไม่หักมานา");
    assert.equal(rt.skillReadyAt.get(VOLLEY.id), started + 2000, "เวลาเดิม");
  }
  room.advance(300);
  await shoot(room, p);
  await until(() => casts(p).length === 2, "ครบเวลายิงได้");
  assert.equal(casts(p)[1]!.startedAt, started + 2000);
  assert.equal(casts(p).length, 2);
});

test("G5.109 ระหว่างคูลดาวน์ยิงปกติ ศรฝังเมล็ด และศรผ่าแนวได้ เวลาของท่าอื่นไม่เปลี่ยน", async () => {
  const { room, p } = await field();
  seat(room, p).growth.mp = 200;
  await shoot(room, p);
  room.advance(ARCHER_VOLLEY.durationMs);
  await basic(room, p);
  room.advance(1000);
  await shoot(room, p, SEED.id);
  room.advance(ARCHER_SEED.durationMs + 50);
  await shoot(room, p, SEED.id); // ศรฝังเมล็ดยังไม่มีคูลดาวน์
  await until(() => casts(p, SEED.id).length === 2 && casts(p, ARCHER_BASIC.moveId).length === 1, "ท่าอื่นออก");
  assert.equal(p.rejected.length, 0);
  assert.equal(ARCHER_SEED.cooldownMs, 0);
  assert.equal(ARCHER_PIERCE.cooldownMs, 1200);
});

test("G5.109 เปิดหน้าใหม่ในห้องเดิมไม่ล้างคูลดาวน์ · ย้ายห้องเหมือนศรผ่าแนว", async () => {
  const { room, p, key } = await field();
  seat(room, p).growth.mp = 200;
  await shoot(room, p, PIERCE.id);
  room.advance(700);
  await shoot(room, p);
  await until(() => casts(p).length === 1 && casts(p, PIERCE.id).length === 1, "ยิงแล้ว");
  const ready = { volley: seat(room, p).skillReadyAt.get(VOLLEY.id), pierce: seat(room, p).skillReadyAt.get(PIERCE.id) };
  const again = await enter(room, key);
  await until(() => !!seat(room, again), "เข้าแทนหน้าเดิม");
  assert.deepEqual({ volley: seat(room, again).skillReadyAt.get(VOLLEY.id), pierce: seat(room, again).skillReadyAt.get(PIERCE.id) }, ready);
  room.advance(700);
  await shoot(room, again);
  await until(() => again.rejected.length === 1, "ยังติดคูลดาวน์");
  assert.equal(again.rejected[0]!.reason, "cooldown");
  // ห้องใหม่ (ย้ายแมพ): ทุกท่าเริ่มพร้อม ไม่มีท่าไหนพิเศษ
  const { room: next } = await makeRoom(server, { spawn: { x: 1000, y: 800 }, slimes: [{ x: 1300, y: 800 }] });
  await again.sdk.leave(true);
  const there = await enter(next, key);
  await until(() => !!seat(next, there), "เข้าห้องใหม่");
  assert.equal(seat(next, there).skillReadyAt.get(VOLLEY.id), undefined);
  assert.equal(seat(next, there).skillReadyAt.get(PIERCE.id), undefined);
});

test("G5.109 AUTO: สามศรทุก 2 วินาทีเศษ ระหว่างรอยิงปกติต่อเนื่อง ไม่ยืนว่าง", async () => {
  const load = (f: string) => import(new URL(`../../../client/src/logic/${f}.ts`, import.meta.url).href);
  const { AUTO_DEFAULT, archerHuntOrder, huntOrder } = await load("auto-hunt");
  const { volleyReady } = await load("archer-volley");
  const { room, p } = await field();
  const rt = seat(room, p);
  const me = room.state.players.get(p.sessionId)!;
  const config = { ...AUTO_DEFAULT, targets: ["slime.leaf"], roam: true };
  const t0 = room["now"];
  while (room["now"] < t0 + 12_000) {
    rt.growth.mp = 200;
    // เครื่องผู้เล่นรู้เวลาคูลดาวน์จากท่าที่ห้องยืนยัน (S2C.action) และส่งก่อนท่าเดิมจบไม่เกิน 100 ms
    const mine = p.actions.filter((a) => a.actorId === p.sessionId);
    const busy = rt.actionEndsAt - 100 > room["now"] || !!rt.buffered;
    if (!busy) {
      const last = casts(p).at(-1);
      const ready = archerHuntOrder([VOLLEY.id]).filter(() => volleyReady(room["now"], last ? last.startedAt + ARCHER_VOLLEY.cooldownMs : 0)).map((id: string) => ({ id, reach: Infinity }));
      const order = huntOrder({ me, anchor: me, config, focus: "slime-1", mage: false, archer: true, archerReach: 500, mobs: [...room.state.monsters.values()], drops: [], ready, avoid: () => false, clear: () => true });
      assert.equal(order.kind, "attack", "ไม่ยืนรอคูลดาวน์");
      const before = mine.length;
      if (order.skill) await shoot(room, p, order.skill); else await basic(room, p);
      room.advance(100);
      await until(() => p.actions.filter((a) => a.actorId === p.sessionId).length > before, "ท่าออก");
      continue;
    }
    room.advance(50);
  }
  assert.equal(p.rejected.length, 0);
  const shots = p.actions.filter((a) => a.actorId === p.sessionId);
  const volleys = casts(p);
  for (let i = 1; i < volleys.length; i++) {
    const gap = volleys[i]!.startedAt - volleys[i - 1]!.startedAt;
    assert.ok(gap >= 2000 && gap <= 2000 + ARCHER_BASIC.durationMs + 100, `ห่างกัน ${gap}`);
  }
  for (let i = 1; i < shots.length; i++) {
    const idle = shots[i]!.startedAt - rtEnd(shots[i - 1]!);
    assert.ok(idle <= 60, `ว่าง ${idle} ms ก่อนท่าที่ ${i}`);
  }
  assert.ok(volleys.length >= 4 && shots.length > volleys.length, `${volleys.length} สามศร จาก ${shots.length} ท่า`);
});
const rtEnd = (a: { moveId: string; startedAt: number; rate?: number }) =>
  a.startedAt + (a.moveId === VOLLEY.id ? ARCHER_VOLLEY.durationMs : ARCHER_BASIC.durationMs) / (a.rate ?? 1);
