// (G18.73 แชมป์ E 23 ธ.ค. 2026 · หัวหน้าสั่งหลังทีม D ดูในเบราว์เซอร์) ปาร์ตี้ที่อยู่ห่างกันเกินจอ เมื่อเปิดสวิตช์ส่งเฉพาะใกล้ตัว
// A ฆ่าสไลม์ B ยืนไกล (ไม่เคยมีสไลม์ตัวนั้นในมุมมองเลย) ทั้งคู่อยู่ในบทสอนที่นับล่า
// ต้องได้ผลเหมือนสวิตช์ปิดทุกอย่าง (G11.117: ไกลเกินระยะ B ไม่ได้ EXP) · ยอดล่าของเควสตามกติกาเดิม (G10.2 ตกลงกับทีม E:
// นับเฉพาะคนที่ตีเอง สมาชิกที่ไม่ได้ตีได้แค่ EXP) · รางวัลส่งถึงตัวผู้เล่นตรง ไม่ผ่านกล่อง จึงไม่ขึ้นกับสวิตช์
// สวิตช์ในไฟล์นี้: nearMonsters และ areaEvents (ตั้งในห้อง) · COMPACT_STATE และ OWNER_FIELDS อ่านตอนโหลดโมดูล
// จึงรันไฟล์นี้ซ้ำด้วย UPCLASS_COMPACT_STATE=1 UPCLASS_OWNER_FIELDS=1 เพื่อให้ครบสี่สวิตช์
import { test, before, after, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type PartyInvitesEvent, type PartyResult, type PartySnapshot } from "@upclass/shared";
import { TUTORIAL_QUEST_ID, tutorialCounterId } from "@upclass/shared/data/tutorial.ts";
import { PARTY_SHARE } from "@upclass/shared/data/party.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig, type FieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { resetPartyService } from "../../src/party/party-service.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  services = createDurableServices(":memory:");
  colyseus = await bootFreePort(createServer(services));
});
beforeEach(() => resetPartyService());
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
  services.save.close();
});

const SLIME = { x: 1100, y: 800 };
/** A ยืนตีสไลม์ */
const NEAR_SLIME = { x: 1050, y: 800 };
/** จุดเกิดของทั้งคู่ และที่ B ยืนตลอด: ห่างสไลม์ 5400 ในแกน x เกินกล่องเอาออก (2250) ไกลมาก */
const FAR = { x: 6500, y: 3500 };
const SWITCHES = { nearMonsters: true, areaEvents: true } as unknown as Partial<FieldRoomConfig>;

let keySeq = 0;

function watchParty(p: TestPlayer) {
  const w = { results: [] as PartyResult[], snaps: [] as PartySnapshot[], invites: [] as PartyInvitesEvent[] };
  p.sdk.onMessage(S2C.partyResult, (m: PartyResult) => w.results.push(m));
  p.sdk.onMessage(S2C.party, (m: PartySnapshot) => w.snaps.push(m));
  p.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => w.invites.push(m));
  p.sdk.onMessage(S2C.partyEvent, () => {});
  p.sdk.onMessage(S2C.tutorial, () => {});
  return w;
}

async function ask(room: FieldRoom, p: TestPlayer, w: ReturnType<typeof watchParty>, type: string, body: Record<string, unknown>) {
  const requestId = newRequestId("party");
  await sendAndWait(room, p, type, { requestId, ...body });
  await until(() => w.results.some((r) => r.requestId === requestId), `ผล ${type}`);
  return w.results.find((r) => r.requestId === requestId)!;
}

async function counter(playerId: string, questId: string): Promise<number> {
  return (await services.save.getQuests(playerId)).find((q) => q.questId === questId)?.progress ?? 0;
}

async function waitCount(playerId: string, questId: string, want: number, label: string): Promise<void> {
  const started = Date.now();
  while ((await counter(playerId, questId)) !== want) {
    if (Date.now() - started > 5_000) throw new Error(`รอไม่ครบเวลา: ${label} (ได้ ${await counter(playerId, questId)})`);
    await new Promise((r) => setTimeout(r, 20));
  }
}

type NearPeek = { near?: { viewOf(sessionId: string): { has(o: object): boolean } | undefined } };

/** A กับ B เป็นปาร์ตี้ อยู่ในบทสอนทั้งคู่ · A ไปตีสไลม์จนตาย B ยืนที่จุดเกิดไกล · คืน EXP และยอดล่าที่แต่ละคนได้ */
async function farKill(extra: Partial<FieldRoomConfig>, set?: { a: number; b: number; monster: number; exp: number }, bAt?: { x: number; y: number }, bJoins: Record<string, unknown> = {}) {
  const { room } = await makeRoom(colyseus, { slimes: [SLIME], spawn: FAR, arrivalGuardMs: 0, hourlyBoss: false, ...extra });
  const n = ++keySeq;
  const a = await join(colyseus, room, `key-farkill-a-${n}`, `Mali${n}`);
  const b = await join(colyseus, room, `key-farkill-b-${n}`, `Rin${n}`, bJoins);
  const wa = watchParty(a);
  const wb = watchParty(b);
  const idA = room.state.players.get(a.sessionId)!.id;
  const idB = room.state.players.get(b.sessionId)!.id;
  for (const id of [idA, idB]) {
    const r = await services.tutorial.apply(id, { kind: "confirm", step: "join-guild" }, TOWN_MAP_ID);
    assert.equal(r.kind, "advanced");
  }
  assert.equal((await ask(room, a, wa, C2S.partyInvite, { targetName: `Rin${n}` })).ok, true);
  await until(() => (wb.invites.at(-1)?.invites.length ?? 0) === 1, "B เห็นคำเชิญ");
  const inv = wb.invites.at(-1)!.invites[0]!;
  assert.equal((await ask(room, b, wb, C2S.partyAnswer, { inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version })).ok, true);
  await until(() => wa.snaps.at(-1)?.party?.members.length === 2, "A เห็นสมาชิก 2 คน");

  const slime = room.monster("slime-1")!;
  if (set) {
    room.state.players.get(a.sessionId)!.level = set.a;
    room.state.players.get(b.sessionId)!.level = set.b;
    Object.assign(slime, { def: { ...slime.def, level: set.monster, exp: set.exp } });
  }
  const view = () => (room as unknown as NearPeek).near?.viewOf(b.sessionId);
  let bSaw = false;
  const look = () => {
    if (view()?.has(slime.state)) bSaw = true;
  };
  look();
  const sa = room.state.players.get(a.sessionId)!;
  sa.x = NEAR_SLIME.x;
  sa.y = NEAR_SLIME.y;
  if (bAt) Object.assign(room.state.players.get(b.sessionId)!, bAt);
  room.advance(300);
  look();
  for (let i = 0; i < 10 && slime.state.hp > 0; i++) {
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: SLIME.x, aimY: SLIME.y, targetId: "slime-1" });
    room.advance(450);
    look();
  }
  assert.equal(slime.state.hp, 0, "A ฆ่าสไลม์ได้");
  await until(() => a.rewards.length === 1, "คนตีได้รางวัล EXP");
  await waitCount(idA, tutorialCounterId("defeats"), 1, "A ได้ยอดล่า 1");
  room.advance(100);
  const sb = room.state.players.get(b.sessionId)!;
  return {
    nearOn: !!(room as unknown as NearPeek).near,
    bSaw,
    bDistance: Math.hypot(sb.x - SLIME.x, sb.y - SLIME.y),
    expA: a.rewards[0]!.expGained,
    expB: b.rewards[0]?.expGained ?? 0,
    rewardA: a.rewards[0]!,
    rewardB: b.rewards[0],
    killsA: await counter(idA, tutorialCounterId("defeats")),
    drops: room.state.drops.size,
    killsB: await counter(idB, tutorialCounterId("defeats")),
    lootKillsB: await counter(idB, "guild-journey.loot-kills"),
    stepB: await counter(idB, TUTORIAL_QUEST_ID),
  };
}

test("G11.117 party far apart: B gets no EXP and no quest count, the same with the near switches on as off, and B never had the slime in view", async () => {
  const off = await farKill({});
  const on = await farKill(SWITCHES);
  assert.equal(off.nearOn, false);
  assert.equal(on.nearOn, true, "สวิตช์มอนใกล้ตัวเปิดจริงในรอบที่สอง");
  assert.equal(on.bSaw, false, "B ไม่เคยมีสไลม์ในมุมมองเลยตลอดการสู้");
  assert.ok(on.bDistance > PARTY_SHARE.reach, `B อยู่ไกลเกินระยะแบ่ง (${Math.round(on.bDistance)})`);
  assert.ok(off.expA > 0);
  assert.equal(off.expB, 0, "ไกลเกินระยะ ไม่ได้ส่วนแบ่ง");
  assert.deepEqual(
    { expA: on.expA, expB: on.expB, killsB: on.killsB, lootKillsB: on.lootKillsB, stepB: on.stepB },
    { expA: off.expA, expB: off.expB, killsB: off.killsB, lootKillsB: off.lootKillsB, stepB: off.stepB },
    "สวิตช์เปิดได้ผลเท่าปิด",
  );
  // กติกาเดิม (G10.2): ยอดล่าของเควสนับเฉพาะคนที่ตีเอง · B ไม่ได้ตีจึงไม่ได้ยอด ทั้งสองแบบ
  assert.equal(on.killsB, 0);
  assert.equal(on.lootKillsB, 0);
});

const BESIDE = { x: 1000, y: 800 };

test("G11.117 พาเก็บเลเวลไม่ได้: Lv 1 ยืนข้างเพื่อน Lv 42 ที่ฆ่ามอน Lv 42 ไม่ได้ EXP · เลเวลใกล้กันแบ่งเท่ากันตามอัตราล่า", async () => {
  const carry = await farKill({}, { a: 42, b: 1, monster: 42, exp: 1000 }, BESIDE);
  assert.equal(carry.expB, 0);
  assert.equal(carry.expA, 750, "ไม่มีคนแบ่ง: 1,000 × 75%");
  // กองปาร์ตี้ 2 คน = 1,000 × 1.1 หารเท่ากัน คนละ 550
  const close = await farKill({}, { a: 42, b: 40, monster: 42, exp: 1000 }, BESIDE);
  assert.deepEqual([close.expA, close.expB], [412, 412], "550 × 75%");
  assert.equal(close.rewardA.expPct, undefined, "เลเวลพอดี ไม่มีหมายเหตุ");
});

test("G17.77 เพื่อนที่ยืนพักหลังอัปเดต (ยังไม่กดอ่าน) ไม่ได้ส่วนแบ่ง และคนที่ล่าได้เต็มเหมือนล่าคนเดียว", async () => {
  const set = { a: 42, b: 40, monster: 42, exp: 1000 };
  const rest = await farKill({}, set, BESIDE, { resting: true });
  assert.deepEqual([rest.expA, rest.expB], [750, 0]);
  assert.equal(rest.killsB, 0);
});

test("G4.44 เลเวลสูงฆ่ามอนต่ำกว่า 15 ขึ้นไป: ไม่ได้ EXP แต่ยอดล่าของเควสยังนับ", async () => {
  const r = await farKill({}, { a: 40, b: 1, monster: 1, exp: 100 }, BESIDE);
  assert.deepEqual([r.rewardA.expGained, r.rewardA.jobExpGained, r.rewardA.expPct, r.rewardA.monsterAbove], [0, undefined, 0, undefined]);
  assert.equal(r.killsA, 1, "เควสนับการฆ่า");
  assert.equal(r.expB, 0, "ห่าง 39 เลเวล ไม่ได้ส่วนแบ่ง (G11.117)");
});
