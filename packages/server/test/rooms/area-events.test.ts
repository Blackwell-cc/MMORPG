// (G18.73 step 2, แชมป์ E 23 ธ.ค. 2026) เหตุการณ์ต่อสู้ (S2C.action S2C.hit S2C.mageBolt) ใครต้องได้รับ
// สวิตช์ areaEvents ปิด (ค่าเริ่ม): ทุกคนในห้องได้ทุกเหตุการณ์เหมือนเดิม · เปิด: กติกาใน src/rooms/area-events.ts
// (เขียนทดสอบก่อนโค้ด 03c27efe · หัวหน้าสั่งสร้างหลังวัดสัดส่วน: เหตุการณ์ราวครึ่งหนึ่งของข้อมูลแต่ละคน)
//
// กติกา: กล่องเดียวกับมอน G18.69 · ได้รับเมื่อกล่องของเรา (เพิ่ม ±1950×1250) มีผู้ทำ เป้า หรือจุดกลางของวงท่า
// ท่าเตือนของมอนใช้กล่องเอาออก (±2250×1550) · ได้รับเสมอ: ผู้ทำ คนที่โดน ปาร์ตี้ของทั้งสอง คนที่ล็อกมอนตัวนั้น
// ผลฮิตที่ฆ่ามอนถึงทุกคนที่ยังเห็นมอน · ไม่ส่งย้อนหลัง (เดินเข้ากลางท่าได้แค่ผลฮิต) · เข้ารหัสครั้งเดียวต่อเหตุการณ์
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type MageBoltEvent } from "@upclass/shared";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { currentFieldRoomConfig, resetFieldRoomConfig, type FieldRoomConfig } from "../../src/rooms/config.ts";
import { setPlaytest } from "../../src/playtest.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
afterEach(async () => {
  setPlaytest(false);
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const SPAWN = { x: 1050, y: 800 };
const SLIME = { x: 1100, y: 800 };
/** ในกล่องเพิ่มของ A (ห่าง 350 px) */
const NEARBY = { x: 1400, y: 950 };
/** พ้นกล่องเอาออกของทุกจุดที่สู้ (ห่างเกิน 2250 ในแกน x) */
const FAR = { x: 6500, y: 3500 };
/** ในกล่องเพิ่มของจุดสู้ แต่ห่างพอไม่ให้สไลม์เห็น */
const EDGE_IN = { x: 2900, y: 800 };
/** เกินกล่องเอาออก (ห่าง 2500 ในแกน x) */
const EDGE_OUT = { x: 3600, y: 800 };
const AREA = { areaEvents: true } as unknown as Partial<FieldRoomConfig>;

let keySeq = 0;
const teleport = (room: FieldRoom, p: TestPlayer, at: { x: number; y: number }) => {
  const s = room.state.players.get(p.sessionId)!;
  s.x = at.x;
  s.y = at.y;
  room.advance(50);
};
const steps = (room: FieldRoom, ms: number) => {
  for (let t = 0; t < ms; t += 250) room.advance(250);
};

/** A สู้กับสไลม์ข้างจุดเกิด · C ยืนใกล้ · B อยู่ไกลสุดแมพ */
async function fight(extra: Partial<FieldRoomConfig> = {}) {
  const { room } = await makeRoom(colyseus, { slimes: [SLIME], spawn: SPAWN, arrivalGuardMs: 0, ...extra });
  const slime = room.monster("slime-1")!;
  (slime as { def: unknown }).def = { ...slime.def, aggroRadius: 300 };
  const a = await join(colyseus, room, `key-area-a-${++keySeq}`, "A");
  const c = await join(colyseus, room, `key-area-c-${keySeq}`, "C");
  const b = await join(colyseus, room, `key-area-b-${keySeq}`, "B");
  teleport(room, c, NEARBY);
  teleport(room, b, FAR);
  await sendAndWait(room, a, C2S.arrived, {});
  return { room, slime, a, b, c };
}

/** A ตีสไลม์หนึ่งครั้ง · คืนรหัสท่าที่ A ได้ (รอจน A ได้ผลฮิตของท่านั้น) */
async function strike(room: FieldRoom, a: TestPlayer): Promise<string> {
  const before = a.hits.length;
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId("area"), kind: "basic", aimX: SLIME.x, aimY: SLIME.y, targetId: "slime-1" });
  room.advance(600);
  await until(() => a.hits.slice(before).some((h) => h.targetKind === "monster"), "A ได้ผลฮิตของตัวเอง");
  return a.hits.slice(before).find((h) => h.targetKind === "monster")!.actionId;
}

/** สไลม์ตี A จนได้ผลฮิตบน A · คืนรหัสท่าของสไลม์ */
async function slimeHitsA(room: FieldRoom, a: TestPlayer): Promise<string> {
  const before = a.hits.length;
  steps(room, 4000);
  await until(() => a.hits.slice(before).some((h) => h.targetKind === "player" && h.targetId === a.sessionId), "สไลม์ตี A");
  return a.hits.slice(before).find((h) => h.targetKind === "player" && h.targetId === a.sessionId)!.actionId;
}

/** รอให้ข้อความที่ส่งแล้วไปถึงเครื่องนี้: ข้อความกับ patch ไปทางเดียวกันตามลำดับ ได้ patch ที่ใหม่กว่า = ได้ข้อความก่อนหน้าครบแล้ว */
const settle = async (room: FieldRoom, p: TestPlayer) => {
  room.advance(50);
  const t = room.state.serverTime;
  await until(() => p.state.serverTime >= t, "patch ใหม่ถึงเครื่องแล้ว");
};
const got = (p: TestPlayer, actionId: string) => ({
  action: p.actions.some((e) => e.actionId === actionId),
  hit: p.hits.some((h) => h.actionId === actionId),
});

// ---------- วันนี้ / สวิตช์ปิด: ทุกคนได้ (ต้องผ่านต่อ) ----------

test("G18.73 สวิตช์ปิด: ท่าของ A และผลฮิตบนสไลม์ ไปถึงทุกคนในห้อง ใกล้หรือไกล", async () => {
  const { room, a, b, c } = await fight();
  const id = await strike(room, a);
  await until(() => got(b, id).hit && got(c, id).hit, "B และ C ได้ผลฮิต");
  for (const p of [a, b, c]) assert.deepEqual(got(p, id), { action: true, hit: true });
});

test("G18.73 สวิตช์ปิด: ท่าเตือนของสไลม์และผลฮิตบน A ไปถึงทุกคนในห้อง", async () => {
  const { room, a, b, c } = await fight();
  await strike(room, a);
  const id = await slimeHitsA(room, a);
  await until(() => got(b, id).hit && got(c, id).hit, "B และ C ได้ผลฮิตบน A");
  for (const p of [a, b, c]) assert.deepEqual(got(p, id), { action: true, hit: true });
});

// ---------- สวิตช์ areaEvents เปิด (กติกาที่ต้องเป็น) ----------

for (const nearMonsters of [false, true]) {
  const tag = nearMonsters ? "มอนใกล้ตัวเปิด" : "มอนใกล้ตัวปิด";

  test(`G18.73 สวิตช์เปิด (${tag}): ท่าของ A ไปถึง A และ C ที่ยืนใกล้ ไม่ถึง B ที่อยู่ไกล`, async () => {
    const { room, a, b, c } = await fight({ ...AREA, nearMonsters });
    const id = await strike(room, a);
    await until(() => got(c, id).hit, "C ได้ผลฮิต");
    await settle(room, b);
    assert.deepEqual(got(a, id), { action: true, hit: true }, "ผู้ทำได้เสมอ");
    assert.deepEqual(got(c, id), { action: true, hit: true }, "คนใกล้ได้");
    assert.deepEqual(got(b, id), { action: false, hit: false }, "คนไกลไม่ได้");
  });

  test(`G18.73 สวิตช์เปิด (${tag}): สไลม์ตี A · A (คนโดน) และ C ได้ท่าเตือนกับผลฮิต · B ไม่ได้`, async () => {
    const { room, a, b, c } = await fight({ ...AREA, nearMonsters });
    await strike(room, a);
    const id = await slimeHitsA(room, a);
    await until(() => got(c, id).hit, "C ได้ผลฮิตบน A");
    await settle(room, b);
    assert.deepEqual(got(a, id), { action: true, hit: true }, "คนโดนได้ทั้งท่าเตือนและผลฮิต");
    assert.deepEqual(got(c, id), { action: true, hit: true });
    assert.deepEqual(got(b, id), { action: false, hit: false });
  });

  test(`G18.73 สวิตช์เปิด (${tag}): เดินเข้ากล่องแล้วได้ เดินพ้นกล่องเอาออกแล้วหยุดได้ (เหมือนมอน G18.69)`, async () => {
    const { room, a, b } = await fight({ ...AREA, nearMonsters });
    teleport(room, b, EDGE_IN);
    room.advance(300);
    const seen = await strike(room, a);
    await until(() => got(b, seen).hit, "B ในกล่องได้");
    teleport(room, b, EDGE_OUT);
    room.advance(300);
    const missed = await strike(room, a);
    await settle(room, b);
    assert.deepEqual(got(b, missed), { action: false, hit: false }, "พ้นกล่องเอาออกแล้วไม่ได้");
  });

  test(`G18.73 สวิตช์เปิด (${tag}): ท่าเตือนของมอนใช้กล่องเอาออก (คนที่ยืนระหว่างกล่องเพิ่มกับกล่องเอาออกยังได้)`, async () => {
    const { room, a, b } = await fight({ ...AREA, nearMonsters });
    // ระยะ x 2100 จากสไลม์: เกินกล่องเพิ่ม (1950) ไม่เกินกล่องเอาออก (2250) · เข้ามาจากข้างในจึงยังอยู่ในชุด
    teleport(room, b, EDGE_IN);
    room.advance(300);
    teleport(room, b, { x: SLIME.x + 2100, y: SLIME.y });
    room.advance(300);
    await strike(room, a);
    const id = await slimeHitsA(room, a);
    await until(() => got(b, id).action, "B ได้ท่าเตือนของสไลม์");
  });
}

// ---------- สวิตช์เปิด: ได้รับเสมอแม้อยู่ไกล · เดินเข้ากลางท่า · ลูกไฟ · ฆ่า · เข้ารหัสครั้งเดียว ----------

const runtimeOf = (room: FieldRoom, p: TestPlayer) => (room as unknown as { runtimes: Map<string, { playerId: string; aim?: { id: string; until: number } }> }).runtimes.get(p.sessionId)!;
/** ปาร์ตี้ในห้องนี้: แทนที่การถามบริการปาร์ตี้กลาง (ขั้นตอนเชิญรับมีทดสอบของตัวเองแล้ว) */
const sameParty = (room: FieldRoom, ...ps: TestPlayer[]) => {
  const ids = new Set(ps.map((p) => runtimeOf(room, p).playerId));
  (room as unknown as { party: { partyIdOf(id: string): string | undefined } }).party.partyIdOf = (id) => (ids.has(id) ? "party-1" : undefined);
};

test("G18.73 สวิตช์ areaEvents ค่าเริ่มปิด (ไม่ตั้ง UPCLASS_AREA_EVENTS)", () => {
  assert.equal(process.env.UPCLASS_AREA_EVENTS, undefined);
  assert.equal(currentFieldRoomConfig().areaEvents, false);
});

for (const nearMonsters of [false, true]) {
  const tag = nearMonsters ? "มอนใกล้ตัวเปิด" : "มอนใกล้ตัวปิด";

  test(`G18.73 สวิตช์เปิด (${tag}): ปาร์ตี้ของผู้ทำหรือคนที่โดน ได้ท่า ท่าเตือน และผลฮิตแม้อยู่ไกลสุดแมพ`, async () => {
    const { room, a, b, c } = await fight({ ...AREA, nearMonsters });
    sameParty(room, a, b);
    const mine = await strike(room, a);
    const slimes = await slimeHitsA(room, a);
    await until(() => got(b, mine).hit && got(b, slimes).hit, "B (ปาร์ตี้ของ A) ได้ผลฮิต");
    assert.deepEqual(got(b, mine), { action: true, hit: true }, "ท่าของ A");
    assert.deepEqual(got(b, slimes), { action: true, hit: true }, "ท่าเตือนของสไลม์และผลฮิตบน A");
    assert.deepEqual(got(c, mine), { action: true, hit: true }, "C ยืนใกล้ ได้ตามกล่อง");
  });

  test(`G18.73 สวิตช์เปิด (${tag}): คนที่ล็อกมอนตัวนั้น (ตีล่าสุด ตีตรา) ได้ผลฮิตของมอนตัวนั้นแม้อยู่ไกล`, async () => {
    const { room, a, b } = await fight({ ...AREA, nearMonsters });
    runtimeOf(room, b).aim = { id: "slime-1", until: room.now + 60_000 };
    const aimed = await strike(room, a);
    await until(() => got(b, aimed).hit, "B ล็อกสไลม์ไว้ (ตีล่าสุด) ได้ผลฮิต");
    runtimeOf(room, b).aim = undefined;
    room.state.players.get(b.sessionId)!.markTargetId = "slime-1";
    room.advance(700);
    const marked = await strike(room, a);
    await until(() => got(b, marked).hit, "B ตีตราสไลม์ไว้ ได้ผลฮิต");
    room.state.players.get(b.sessionId)!.markTargetId = "";
    room.advance(700);
    const none = await strike(room, a);
    await settle(room, b);
    assert.deepEqual(got(b, none), { action: false, hit: false }, "เลิกล็อกแล้ว อยู่ไกล ไม่ได้");
  });

  test(`G18.73 สวิตช์เปิด (${tag}): เดินเข้ากล่องกลางท่า ได้ผลฮิตที่ตามมา ไม่ได้ท่าที่เริ่มไปแล้ว (ไม่เห็นท่าครึ่งเดียว)`, async () => {
    const { room, a, b } = await fight({ ...AREA, nearMonsters });
    const before = a.hits.length;
    const mine = () => a.actions.filter((e) => e.actorId === a.sessionId);
    const known = mine().length;
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId("area"), kind: "basic", aimX: SLIME.x, aimY: SLIME.y, targetId: "slime-1" });
    room.advance(50);
    await until(() => mine().length > known, "A ได้ท่าของตัวเอง");
    const started = mine()[known]!;
    assert.ok(started.resolvesAt > room.now, "ท่ายังไม่ถึงเวลาโดน");
    teleport(room, b, NEARBY);
    room.advance(600);
    await until(() => a.hits.slice(before).some((h) => h.actionId === started.actionId), "A ได้ผลฮิต");
    await until(() => got(b, started.actionId).hit, "B ที่เพิ่งเข้ากล่องได้ผลฮิต");
    assert.deepEqual(got(b, started.actionId), { action: false, hit: true });
  });

  test(`G18.73 สวิตช์เปิด (${tag}): ผลฮิตที่ฆ่ามอน ถึงทุกคนที่ยังเห็นมอนตัวนั้น · ผลฮิตธรรมดาไม่ถึง`, async () => {
    const { room, slime, a, b } = await fight({ ...AREA, nearMonsters, monsterBreak: false });
    // B อยู่ระหว่างกล่องเพิ่มกับกล่องเอาออก (เข้ามาจากข้างใน) · มอนใกล้ตัวเปิด = สไลม์ยังอยู่ในมุมมองของ B
    // มอนใกล้ตัวปิด: B อยู่ไกลสุดแมพ (ทุกคนมีสไลม์ในสถานะ จึงต้องได้ผลฮิตที่ฆ่า)
    if (nearMonsters) {
      teleport(room, b, EDGE_IN);
      room.advance(300);
      teleport(room, b, { x: SLIME.x + 2100, y: SLIME.y });
      room.advance(300);
      await until(() => b.state.monsters?.get("slime-1") !== undefined, "สไลม์อยู่ในมุมมองของ B");
    }
    const plain = await strike(room, a);
    slime.state.hp = 1;
    room.advance(700);
    const kill = await strike(room, a);
    await until(() => got(b, kill).hit, "B ได้ผลฮิตที่ฆ่า");
    assert.equal(b.hits.find((h) => h.actionId === kill)!.killed, true);
    assert.deepEqual(got(b, plain), { action: false, hit: false }, "ผลฮิตธรรมดานอกกล่องเพิ่มไม่ถึง");
  });
}

test("G18.73 สวิตช์เปิด: ลูกไฟ (S2C.mageBolt) ถึงผู้ยิงและคนใกล้ ไม่ถึงคนไกล", async () => {
  setPlaytest(true);
  const { room } = await makeRoom(colyseus, { ...AREA, slimes: [SLIME], spawn: SPAWN, arrivalGuardMs: 0, sight: emptyCollisionWorld(8208, 4617) });
  const enter = async (name: string, mageTrial: boolean) => {
    const sdk = await colyseus.sdk.joinById(room.roomId, { playerKey: `key-area-bolt-${name}-${++keySeq}`, name, mageTrial });
    const p = watch(sdk);
    const bolts: MageBoltEvent[] = [];
    sdk.onMessage(S2C.mageBolt, (e: MageBoltEvent) => bolts.push(e));
    await (sdk as unknown as { waitForInitialState(): Promise<void> }).waitForInitialState();
    await sendAndWait(room, p, C2S.arrived, {});
    return Object.assign(p, { bolts });
  };
  const a = await enter("A", true);
  const c = await enter("C", false);
  const b = await enter("B", false);
  teleport(room, c, NEARBY);
  teleport(room, b, FAR);
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId("bolt"), kind: "basic", aimX: SLIME.x, aimY: SLIME.y, targetId: "slime-1" });
  for (let t = 0; t < 1200 && !a.bolts.length; t += 100) room.advance(100);
  await until(() => a.bolts.length > 0 && c.bolts.length > 0, "A และ C ได้ลูกไฟ");
  await settle(room, b);
  assert.equal(b.bolts.length, 0, "B อยู่ไกล ไม่ได้ลูกไฟ");
});

test("G18.73 สวิตช์เปิด: ผลฮิตหนึ่งครั้ง = broadcast หนึ่งครั้ง (เข้ารหัสครั้งเดียว) ข้ามคนไกลด้วย except ไม่ส่งทีละคน", async () => {
  const { room, a, b } = await fight(AREA);
  const calls: Array<{ type: string; actionId?: string; except: string[] }> = [];
  const original = room.broadcast.bind(room);
  (room as unknown as { broadcast: typeof room.broadcast }).broadcast = ((type: string, msg: unknown, opts?: { except?: Array<{ sessionId: string }> }) => {
    calls.push({ type, actionId: (msg as { actionId?: string } | undefined)?.actionId, except: (opts?.except ?? []).map((x) => x.sessionId) });
    return original(type, msg, opts as never);
  }) as typeof room.broadcast;
  let perClient = 0;
  for (const client of room.clients) {
    const send = client.send.bind(client);
    client.send = ((type: unknown, msg?: unknown) => {
      if (type === S2C.hit || type === S2C.action) perClient++;
      return send(type as never, msg as never);
    }) as typeof client.send;
  }
  const id = await strike(room, a);
  await until(() => got(a, id).hit, "A ได้ผลฮิต");
  const hits = calls.filter((x) => x.type === S2C.hit && x.actionId === id);
  assert.equal(hits.length, 1, "ผลฮิตเดียว broadcast ครั้งเดียว");
  assert.deepEqual(hits[0]!.except, [b.sessionId], "ข้ามแค่ B ที่อยู่ไกล");
  const actions = calls.filter((x) => x.type === S2C.action && x.actionId === id);
  assert.equal(actions.length, 1, "ท่าเดียว broadcast ครั้งเดียว");
  assert.equal(perClient, 0, "ไม่มีการส่งทีละคน");
});
