// (G3.18 แชมป์ 31 ธ.ค. 2026) ชุบเพื่อนต้องดึงขึ้น 5 วินาที · ห้องทุ่งจริง + SQLite จริง นาฬิกาเดินเอง
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, S2C, type RescueResult, type ReviveResult } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { getPartyService, resetPartyService } from "../../src/party/party-service.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setServices } from "../../src/services.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, sendAndWait, until } from "./helpers.ts";

const PULL = DEATH.partyRescuePullMs;
const TICK = 50;
const dir = mkdtempSync(join(tmpdir(), "upclass-pull-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(join(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => { resetTransferDesk(); resetPresence(); resetPartyService(); });
afterEach(async () => {
  setServices(services);
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

interface Page { sdk: SdkRoom; key: string; id: string; results: RescueResult[]; revives: ReviveResult[]; transfers: unknown[] }
let serial = 0;

async function enter(room: FieldRoom, key: string): Promise<Page> {
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: key, name: "Puller" })) as SdkRoom;
  const p: Page = { sdk, key, id: "", results: [], revives: [], transfers: [] };
  sdk.onMessage(S2C.rescueResult, (r: RescueResult) => p.results.push(r));
  sdk.onMessage(S2C.reviveResult, (r: ReviveResult) => p.revives.push(r));
  sdk.onMessage(S2C.transfer, (r: unknown) => p.transfers.push(r));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  p.id = seat(room, p).playerId;
  return p;
}
const seat = (room: FieldRoom, p: Page) => (room as any).runtimes.get(p.sdk.sessionId);

/** a ล้มและขอให้ช่วยแล้ว · b (และ c) ยืนข้าง ๆ ในปาร์ตี้เดียวกัน */
async function scene(opts: { third?: boolean; drops?: number } = {}) {
  const { room, clock } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  room.autoDispose = false;
  const name = `pull-${++serial}`;
  const a = await enter(room, `${name}-a`), b = await enter(room, `${name}-b`);
  const c = opts.third ? await enter(room, `${name}-c`) : undefined;
  const party = getPartyService(), link = (room as any).party.link;
  for (const p of c ? [b, c] : [b]) {
    party.handle("invite", link, a.sdk.sessionId, { requestId: `inv-${p.id}`, targetId: p.id });
    const inv = party.invitesFor(p.id)[0]!;
    party.handle("answer", link, p.sdk.sessionId, { requestId: `yes-${p.id}`, inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
  }
  assert.equal(party.viewOf(a.id)?.members.length, c ? 3 : 2);
  if (opts.drops) {
    const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: a.id, now: 0, drops: [{ itemTypeId: ITEM.dawnDrop, qty: opts.drops }] });
    await services.loot.pickup({ requestId: `give-${name}`, playerId: a.id, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  }
  [a, b, c].forEach((p, i) => p && Object.assign(seat(room, p).state, { x: 1500 + i * 30, y: 900 }));
  const fall = async (p: Page) => {
    const rt = seat(room, p);
    rt.state.hp = 0;
    (room as any).onPlayerKilled(rt);
    await sendAndWait(room, p as never, C2S.rescue, { requestId: `ask-${++serial}`, action: "request", downAt: rt.state.downAt });
    return rt.state;
  };
  const down = await fall(a);
  const press = async (p: Page, target: Page, requestId = `pull-${++serial}`): Promise<RescueResult> => {
    const n = p.results.length;
    await sendAndWait(room, p as never, C2S.rescue, { requestId, action: "assist", targetId: target.id, downAt: seat(room, target).state.downAt });
    await until(() => p.results.length > n, "คำตอบของการกดชุบ");
    return p.results[n]!;
  };
  /** ผลตอนจบของการดึงที่ b เริ่ม */
  const ending = async (p: Page = b) => {
    await until(() => p.results.some((r) => r.phase === "end"), "ผลตอนจบ");
    return p.results.filter((r) => r.phase === "end").at(-1)!;
  };
  return { room, clock, a, b, c: c!, down, fall, press, ending };
}
const pulled = (s: { rescueBy: string; rescueUntil: number }) => [s.rescueBy, s.rescueUntil];

test("กดชุบแล้วเพื่อนลุกเมื่อครบ 5 วินาทีพอดี ทุกคนเห็นว่าใครกำลังช่วย และลุกแล้วมีช่วงกันตีเดิม", async () => {
  const { room, clock, a, b, down, press, ending } = await scene();
  const at = clock.t;
  const r = await press(b, a);
  assert.deepEqual([r.ok, r.phase, r.until, r.targetId], [true, "start", at + PULL, a.id]);
  assert.deepEqual(pulled(down), [b.id, at + PULL]);
  room.advance(PULL - TICK);
  assert.equal(down.hp, 0, "ก่อนครบเวลายังไม่ลุก");
  room.advance(TICK);
  assert.equal(down.hp, down.maxHp);
  assert.deepEqual(pulled(down), ["", 0]);
  assert.equal(seat(room, a).death.safeUntil, clock.t + DEATH.safeMs);
  assert.equal((await ending()).ok, true);
  assert.equal((await ending(a)).ok, true, "คนล้มได้รับผลด้วย");
});

test("เดิน พุ่ง ตี ใช้สกิล กดยกเลิก หรือห่างเกินระยะ = ยกเลิก และกดใหม่ได้ทันทีโดยเริ่มนับใหม่", async () => {
  const { room, clock, a, b, down, press } = await scene();
  const helper = seat(room, b);
  const ways: [string, () => Promise<unknown> | void, () => void][] = [
    ["moving", () => sendAndWait(room, b as never, C2S.input, { seq: 1, moveX: 1, moveY: 0 }), () => { helper.move = { x: 0, y: 0 }; }],
    ["moving", () => sendAndWait(room, b as never, C2S.dash, { seq: 1, dirX: 0, dirY: 1 }), () => room.advance(1000)],
    ["acted", () => sendAndWait(room, b as never, C2S.attack, { requestId: "hit", kind: "basic", aimX: 1600, aimY: 900 }), () => room.advance(1000)],
    ["acted", () => sendAndWait(room, b as never, C2S.attack, { requestId: "skill", kind: "skill", aimX: 1600, aimY: 900 }), () => room.advance(1000)],
    ["cancelled", () => sendAndWait(room, b as never, C2S.rescue, { requestId: "stop", action: "cancel" }), () => {}],
    ["out-of-range", () => { helper.state.x = down.x + DEATH.partyRescueRange + 5; }, () => {}],
  ];
  for (const [reason, act, rest] of ways) {
    Object.assign(helper.state, { x: down.x + 30, y: down.y });
    down.townAt = clock.t + DEATH.autoTownMs; // ข้อนี้ไม่ได้ทดสอบเวลารอ 30 วินาที
    const n = b.results.length;
    assert.equal((await press(b, a)).until, clock.t + PULL, `${reason}: กดใหม่ได้ทันทีและนับใหม่`);
    room.advance(1000);
    assert.equal(b.results.length, n + 1, `${reason}: ยังดึงอยู่`);
    await act();
    room.advance(TICK);
    await until(() => b.results.length > n + 1, `ยกเลิกเพราะ ${reason}`);
    assert.deepEqual([b.results.at(-1)!.phase, b.results.at(-1)!.ok, b.results.at(-1)!.reason], ["end", false, reason]);
    assert.deepEqual([down.hp, ...pulled(down)], [0, "", 0]);
    rest();
  }
  room.advance(PULL);
  assert.equal(down.hp, 0, "ยกเลิกแล้วไม่ลุกเอง");
});

test("กำลังเดินอยู่เริ่มดึงไม่ได้ · ท่าที่รอคิวก่อนกดชุบไม่ออกมาระหว่างดึง", async () => {
  const { room, a, b, press } = await scene();
  const helper = seat(room, b);
  helper.move = { x: 1, y: 0 };
  assert.equal((await press(b, a)).reason, "moving");
  helper.move = { x: 0, y: 0 };
  helper.buffered = { requestId: "old", kind: "basic", aimX: 1600, aimY: 900 };
  assert.equal((await press(b, a)).phase, "start");
  assert.equal(helper.buffered, null);
});

test("โดนตีระหว่างดึงไม่ยกเลิก · คนชุบล้ม = ยกเลิก", async () => {
  const { room, a, b, down, press, ending } = await scene();
  const helper = seat(room, b);
  await press(b, a);
  room.advance(1000);
  (room as any).damagePlayer?.(b.sdk.sessionId, 5);
  helper.state.hp -= 5;
  helper.lastDamagedAt = helper.fightAt = helper.monsterAt = (room as any).now;
  room.advance(1000);
  assert.equal(down.rescueBy, b.id);
  helper.state.hp = 0;
  (room as any).onPlayerKilled(helper);
  room.advance(TICK);
  assert.equal((await ending()).reason, "helper-left");
  assert.equal(down.hp, 0);
});

test("ออกจากปาร์ตี้ หลุด เปิดหน้าใหม่ หรือได้ตั๋วเปลี่ยนแมพ = ยกเลิก", async () => {
  const ways: [string, (s: Awaited<ReturnType<typeof scene>>) => Promise<unknown> | void][] = [
    ["not-party", ({ room, b }) => getPartyService().handle("leave", (room as any).party.link, b.sdk.sessionId, { requestId: "bye" })],
    ["helper-left", async ({ room, b }) => { (b.sdk as any).reconnection.enabled = false; await b.sdk.leave(false); await until(() => seat(room, b)?.state.disconnected === true, "หลุด"); }],
    ["helper-left", async ({ room, b }) => { await enter(room, b.key); }],
    ["helper-left", ({ room, b, clock }) => void (room as any).exits.warp(b.id, TOWN_MAP_ID, clock.t)],
  ];
  for (const [reason, act] of ways) {
    const s = await scene();
    await s.press(s.b, s.a);
    const told: RescueResult[] = [], send = (s.room as any).sendToPlayer.bind(s.room);
    (s.room as any).sendToPlayer = (id: string, type: string, m: any) => { if (type === S2C.rescueResult) told.push(m); return send(id, type, m); };
    s.room.advance(1000);
    await act(s);
    s.room.advance(TICK);
    assert.deepEqual(told.map((r) => r.reason), [reason]);
    assert.deepEqual([s.down.hp, ...pulled(s.down)], [0, "", 0]);
    s.room.advance(PULL);
    assert.equal(s.down.hp, 0);
  }
});

test("เริ่มดึงก่อนหมด 30 วินาที: รอผลการดึง ไม่ส่งกลับเมืองกลางคัน และลุกได้", async () => {
  const { room, clock, a, b, down, press } = await scene();
  room.advance(DEATH.autoTownMs - 2000);
  assert.equal((await press(b, a)).phase, "start");
  room.advance(PULL - TICK);
  assert.ok(clock.t > down.townAt);
  assert.deepEqual([down.hp, a.transfers.length, a.revives.length], [0, 0, 0]);
  room.advance(TICK);
  assert.equal(down.hp, down.maxHp);
  room.advance(1000);
  assert.equal(a.transfers.length, 0);
});

test("ยกเลิกหลังหมด 30 วินาที = กลับเมืองทันทีตามกติกาเดิม · กดชุบอีกไม่ได้", async () => {
  const { room, a, b, down, press } = await scene();
  room.advance(DEATH.autoTownMs - 2000);
  await press(b, a);
  room.advance(3000);
  await sendAndWait(room, b as never, C2S.rescue, { requestId: "stop", action: "cancel" });
  room.advance(TICK);
  await until(() => a.transfers.length > 0, "ตั๋วกลับเมือง");
  assert.deepEqual([a.revives.at(-1)!.mode, a.revives.at(-1)!.auto, down.hp], ["town", true, 0]);
  assert.equal((await press(b, a)).reason, "not-down");
});

test("ทีละคนต่อเพื่อนหนึ่งคน · คนชุบดึงได้ทีละคน · กดซ้ำไม่เริ่มนับใหม่และไม่ชุบสองครั้ง", async () => {
  const { room, clock, a, b, c, down, fall, press } = await scene({ third: true });
  const first = await press(b, a, "same");
  assert.equal((await press(c, a)).reason, "being-helped");
  room.advance(2000);
  for (const id of ["same", "another"]) assert.deepEqual([(await press(b, a, id)).phase, b.results.at(-1)!.until], ["start", first.until]);
  await fall(c);
  assert.equal((await press(b, c)).reason, "busy");
  room.advance(first.until! - clock.t);
  assert.equal(down.hp, down.maxHp);
  const upAt = down.upAt;
  await until(() => b.results.some((r) => r.phase === "end"), "ผล");
  down.hp = 1;
  assert.equal((await press(b, a, "same")).ok, false, "ลุกแล้วส่งคำขอเดิมซ้ำ");
  room.advance(PULL);
  assert.equal(down.upAt, upAt);
  assert.equal(b.results.filter((r) => r.phase === "end").length, 1);
  assert.equal((await press(b, c)).phase, "start", "จบแล้วช่วยคนต่อไปได้");
});

test("คนล้มใช้หยาดรุ่งอรุณหรือกดกลับเมืองระหว่างดึงได้ และการดึงหยุด", async () => {
  for (const mode of ["here", "town"] as const) {
    const { room, a, b, down, press, ending } = await scene({ drops: 1 });
    await press(b, a);
    room.advance(1000);
    await sendAndWait(room, a as never, C2S.revive, { requestId: `self-${mode}`, mode });
    await until(() => a.revives.length > 0, mode);
    assert.equal(a.revives[0]!.ok, true);
    room.advance(TICK);
    assert.equal((await ending()).reason, mode === "here" ? "not-down" : "target-left");
    assert.deepEqual([down.hp > 0, ...pulled(down)], [mode === "here", "", 0]);
  }
});

test("ใช้หยาดรุ่งอรุณแต่ไม่มีของ: การดึงเดินต่อ · กำลังบันทึกตอนครบเวลา: รอผลก่อน ไม่ลุกซ้อน", async () => {
  const { room, a, b, down, press } = await scene();
  await press(b, a);
  await sendAndWait(room, a as never, C2S.revive, { requestId: "none", mode: "here" });
  await until(() => a.revives.length > 0, "no-item");
  assert.equal(a.revives[0]!.reason, "no-item");
  assert.equal(down.rescueBy, b.id);
  seat(room, a).death.reviving = true;
  room.advance(PULL + 1000);
  assert.equal(down.hp, 0);
  seat(room, a).death.reviving = false;
  room.advance(TICK);
  assert.equal(down.hp, down.maxHp);
});

test("คนล้มหลุดแล้วต่อกลับ: ไม่เริ่มนับใหม่ และลุกครั้งเดียว · ไม่กลับมาจนครบเวลา = ยกเลิก", async () => {
  for (const back of [true, false]) {
    const { room, a, b, down, press } = await scene();
    await press(b, a);
    const until0 = down.rescueUntil;
    room.advance(1000);
    down.disconnected = true;
    room.advance(1000);
    assert.equal(down.rescueUntil, until0);
    if (back) down.disconnected = false;
    room.advance(PULL - 2000);
    assert.equal(down.hp > 0, back);
    await until(() => b.results.some((r) => r.phase === "end"), "ผล");
    assert.equal(b.results.at(-1)!.reason, back ? undefined : "target-left");
  }
});

test("คนล้มเปิดหน้าใหม่ระหว่างดึง: เห็นว่ายังมีคนช่วยอยู่ เวลาเดิม และลุกได้", async () => {
  const { room, clock, a, b, down, press } = await scene();
  const r = await press(b, a);
  room.advance(1000);
  const page = await enter(room, a.key);
  const now = seat(room, page).state;
  assert.notEqual(now, down);
  assert.deepEqual(pulled(now), [b.id, r.until]);
  room.advance(r.until! - clock.t);
  assert.equal(now.hp, now.maxHp);
});
