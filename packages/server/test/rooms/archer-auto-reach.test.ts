// (G12.26 แชมป์ 27 ธ.ค. 2026) เจ้าของสั่ง: AUTO ของ Archer ต้องยิงไกลตามบัฟปีกหนุนศรและเนตรเวหา
// ห้องจริง + สมองล่าจริงของเครื่องผู้เล่น (huntOrder) + ตัวเดินจริง (ClickMover) เดินจากไกลเข้าหามอน แล้ววัดว่ายิงลูกแรกจากกี่หน่วย
// เครื่องผู้เล่นในเทสต์: เฟรมละ 1/60 วินาที · AUTO ตัดสินทุก 140 ms · ข้อความและสถานะช้าขาละ 40 ms · ตัวบนจอเดินนำห้องแบบเกมจริง
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP, S2C, type LearnSkillsResult } from "@upclass/shared";
import { BRAND, PIERCE, RAIN, SEED, SIGHT, TEMPEST, THORNS, VOLLEY, WING, archerRange, wingFactor } from "@upclass/shared/data/archer.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { learnStarters, makeRoom, newRequestId, sendAndWait, until, watch } from "./helpers.ts";

type P = { x: number; y: number };
/* eslint-disable @typescript-eslint/no-explicit-any */
let hunt: any, mover: any, reach: any;
const load = (f: string) => import(new URL(`../../../client/src/logic/${f}.ts`, import.meta.url).href);
const services = withPlaytestStart(createDurableServices(":memory:", { sqlite: { checkpointWorker: false } }));
let server: ColyseusTestServer;
before(async () => {
  hunt = await load(process.env.REACH_OLD ?? "auto-hunt");
  mover = await load("click-move");
  reach = process.env.REACH_OLD ? undefined : await load("archer-reach");
  setPlaytest(true);
  server = await bootFreePort(createServer(services));
});
afterEach(async () => { resetFieldRoomConfig(); await server.cleanup(); });
after(async () => { setPlaytest(false); await server.shutdown(); await services.save.close(); });

const START = { x: 1000, y: 800 };
const gap = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

/** still = มอนยืนนิ่ง (วัดระยะได้ตรง ไม่ปนกับมอนที่เดินเล่น) */
async function archer(slimes: P[], ranks: Record<string, number>, still = true) {
  const { room } = await makeRoom(server, { spawn: START, slimes });
  const sdk = await server.sdk.joinById(room.roomId, { playerKey: newRequestId("archer-reach"), name: "Test", archerTrial: true });
  const p = watch(sdk as never);
  const answers: LearnSkillsResult[] = [];
  sdk.onMessage(S2C.learnSkillsResult, (r: LearnSkillsResult) => answers.push(r));
  await learnStarters(room, p, "archer");
  if (Object.keys(ranks).length) {
    const before = answers.length;
    await sendAndWait(room, p, C2S.learnSkills, { requestId: newRequestId(), ranks });
    await until(() => answers.length > before);
    assert.ok(answers[before]!.ok, `เรียนสกิล: ${answers[before]!.reason}`);
  }
  if (still) for (const id of room.state.monsters.keys()) (room as any).monsterBrains.get(id).idleUntil = Infinity;
  const me = room.state.players.get(p.sessionId)!;
  const wing = async () => {
    await sendAndWait(room, p, C2S.attack, { kind: "skill", skillId: WING.id, requestId: newRequestId(), aimX: 0, aimY: 0 });
    assert.ok(me.wingUntil > room["now"], "ปีกหนุนศรทำงาน");
    // ค่าบัฟที่เครื่องผู้เล่นได้รับจริง (AUTO อ่านจากตรงนี้) ต้องให้ระยะเท่าห้อง · รันซ้ำด้วย UPCLASS_OWNER_FIELDS=1 ได้
    const mine = () => p.state.players.get(p.sessionId);
    await until(() => mine()?.wingUntil === me.wingUntil && mine()?.wingRank === me.wingRank, "บัฟถึงเครื่องผู้เล่น");
    assert.equal(archerRange(mine(), room["now"]), archerRange(me, room["now"]));
  };
  return { room, p, me, wing };
}

/** AUTO เดินเข้าหาแล้วยิงลูกแรก · คืนระยะจริงในห้องตอนห้องรับคำขอ */
async function firstShot(room: FieldRoom, p: ReturnType<typeof watch>, opts: { skill?: string; ms?: number } = {}) {
  const LAG = 40, FRAME = 1000 / 60;
  const me = room.state.players.get(p.sessionId)!;
  const config = { ...hunt.AUTO_DEFAULT, roam: true, targets: ["slime.leaf"] };
  const walk = new mover.ClickMover({ radius: PLAYER.bodyRadius });
  walk.setWorld(emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height));
  const feet = { x: me.x, y: me.y };
  const mail: { at: number; run: () => Promise<void> }[] = [];
  let seq = 0, input = { x: 0, y: 0 }, route: { until: number } | undefined, next = 0, idleAt = 0;
  let walked = 0, stoppedAt: number | undefined;
  const history: { at: number; me: P; mobs: any[] }[] = [];
  const t0 = room["now"];
  let server_t = 0;
  for (let t = 0; t < (opts.ms ?? 8000); t += FRAME) {
    for (; server_t + 50 <= t; server_t += 50) {
      while (mail.length && mail[0]!.at <= server_t + 50) {
        const m = mail.shift()!;
        await m.run();
      }
      const shot = shots[0];
      if (shot) { const result = { ...shot, walked, stopped: stoppedAt }; shots.length = 0; return result; }
      room.advance(50);
      history.push({ at: server_t + 50, me: { x: me.x, y: me.y }, mobs: [...room.state.monsters.values()].map((m) => ({ id: m.id, typeId: m.typeId, x: m.x, y: m.y, hp: m.hp, maxHp: m.maxHp, mode: m.mode })) });
    }
    const seen = history.filter((h) => h.at + LAG <= t).at(-1);
    if (!seen) continue;
    // ห้องแก้ตำแหน่งบนจอให้ตรงเมื่อยืนนิ่งแล้ว (predictor)
    if (!input.x && !input.y && t - idleAt > 150) { feet.x = seen.me.x; feet.y = seen.me.y; }
    const now = t0 + t;
    if (t >= next) {
      next = t + 140;
      const range = reach ? reach.shotRange(me, now) : archerRange(me, now);
      const order = hunt.huntOrder({ me: seen.me, feet, anchor: START, config, mage: false, archer: true, archerReach: range, mobs: seen.mobs, drops: [],
        ready: opts.skill ? [{ id: opts.skill, reach: Infinity }] : [], avoid: () => false, clear: () => true });
      if (order.kind === "approach") {
        if (!walk.active || !route || t >= route.until) { route = { until: t + 500 }; walk.start(feet, { ...order.point, stopWithin: order.gap }, t); }
      } else {
        if (route) { walk.cancel("replaced", feet, t); route = undefined; }
        const inside = order.kind === "attack" && gap(feet, order.target) <= range && (!reach || reach.shotLands(range, seen.me, order.target));
        if (inside) {
          const skill = order.skill;
          mail.push({ at: t + LAG, run: async () => {
            const target = room.state.monsters.get(order.target.id)!;
            const refused = p.rejected.length;
            shots.push({ d: gap(me, target), range: archerRange(me, room["now"]), refused });
            await sendAndWait(room, p, C2S.attack, { kind: skill ? "skill" : "basic", ...(skill ? { skillId: skill } : {}), requestId: newRequestId(), targetId: target.id, aimX: 0, aimY: 0 });
          } });
          next = Infinity;
        }
      }
    }
    const dir = walk.steer(feet, t, seen.me);
    if (dir.x !== input.x || dir.y !== input.y) {
      input = { x: dir.x, y: dir.y };
      const msg = { seq: ++seq, moveX: dir.x, moveY: dir.y };
      mail.push({ at: t + LAG, run: () => sendAndWait(room, p, C2S.input, msg).then(() => undefined) });
      if (!dir.x && !dir.y) { idleAt = t; stoppedAt = Math.min(...seen.mobs.map((m) => gap(feet, m))); }
    }
    const speed = PLAYER.walkSpeed * wingFactor(me, now) * FRAME / 1000;
    const len = Math.hypot(dir.x, dir.y) || 1;
    feet.x += dir.x / len * speed * (dir.x || dir.y ? 1 : 0);
    feet.y += dir.y / len * speed * (dir.x || dir.y ? 1 : 0);
    if (dir.x || dir.y) walked += speed;
  }
  throw new Error("AUTO ไม่ได้ยิงภายในเวลา");
}
const shots: { d: number; range: number; refused: number }[] = [];

const CASES: [string, Record<string, number>, boolean, number][] = [
  ["ไม่มีบัฟ", {}, false, 500],
  ["ปีก 1", { [VOLLEY.id]: 3, [WING.id]: 1 }, true, 525],
  ["ปีก 2", { [VOLLEY.id]: 3, [WING.id]: 2 }, true, 550],
  ["ปีก 3", { [VOLLEY.id]: 3, [WING.id]: 3 }, true, 575],
  ["เนตร 5", { [VOLLEY.id]: 2, [SIGHT.id]: 5 }, false, 525],
  ["ปีก 3 เนตร 5", { [VOLLEY.id]: 3, [WING.id]: 3, [SIGHT.id]: 5 }, true, 600],
];

for (const [name, ranks, buff, full] of CASES) {
  test(`G12.26 AUTO เริ่มยิงที่ระยะเต็มของบัฟ: ${name} = ${full}`, async () => {
    const { room, p, me, wing } = await archer([{ x: 1900, y: 800 }], ranks);
    if (buff) await wing();
    assert.equal(archerRange(me, room["now"]), full);
    const shot = await firstShot(room, p);
    if (process.env.REACH_LOG) console.log(`REACH ${name}: ยิงลูกแรกที่ ${shot.d.toFixed(0)} จาก ${full} · หยุดเดินที่ ${shot.stopped?.toFixed(0)}`);
    room.advance(1500);
    await until(() => p.hits.length > 0 || p.rejected.length > 0, "ลูกแรกถึงมอนหรือถูกปฏิเสธ");
    assert.equal(p.rejected.length, 0, "ห้องไม่ปฏิเสธ");
    assert.ok(shot.d <= full && shot.d >= full - 20, `ยิงจาก ${shot.d.toFixed(0)} ควรอยู่ในช่วง ${full - 20}–${full}`);
  });
}

const FULL = { [VOLLEY.id]: 3, [WING.id]: 3, [SIGHT.id]: 5 };
/** สกิลที่ต้องมีก่อนท่านั้น */
const NEEDS: Record<string, Record<string, number>> = {
  [VOLLEY.id]: {}, [BRAND.id]: {}, [SEED.id]: {}, [PIERCE.id]: { [PIERCE.id]: 1 }, [TEMPEST.id]: { [PIERCE.id]: 1, [TEMPEST.id]: 1 },
  [RAIN.id]: { [BRAND.id]: 2, [RAIN.id]: 1 }, [THORNS.id]: { [SEED.id]: 2, [THORNS.id]: 1 },
};
for (const skill of Object.keys(NEEDS)) {
  test(`G12.26 ทุกท่ายิงของ Archer ใช้ระยะบัฟเดียวกัน ห้องรับและโดนมอน: ${skill}`, async () => {
    const { room, p, me, wing } = await archer([{ x: 1900, y: 800 }], { ...FULL, [WING.id]: 1, ...NEEDS[skill] });
    await wing();
    me.wingRank = 3; // แต้มทดลองไม่พอเรียนครบ: ใช้ปีกระดับ 3 จากสถานะห้อง
    (room as any).runtimes.get(p.sessionId).growth.mp = 99;
    const shot = await firstShot(room, p, { skill });
    if (process.env.REACH_LOG) console.log(`REACH ${skill}: ${shot.d.toFixed(0)} จาก 600`);
    for (let i = 0; i < 40 && !p.hits.length; i++) { room.advance(50); await new Promise((r) => setTimeout(r, 5)); }
    assert.equal(p.rejected.length, 0);
    assert.ok(p.hits.some((h) => h.targetId === "slime-1"), "โดนมอน");
    assert.equal(shot.range, 600);
    assert.ok(shot.d >= 580 && shot.d <= 600, `ยิงจาก ${shot.d}`);
  });
}

test("G12.26 มอนเดินเล่นอยู่: AUTO ยังไม่ส่งลูกที่ห้องปฏิเสธ", async () => {
  for (const y of [500, 800, 1100]) {
    const { room, p, wing } = await archer([{ x: 1900, y }], FULL, false);
    await wing();
    await firstShot(room, p);
    room.advance(1500);
    await until(() => p.hits.length > 0 || p.rejected.length > 0, "ผลของลูกแรก");
    assert.equal(p.rejected.length, 0, `y ${y}`);
  }
});

test("G12.26 ปีกหนุนศรใกล้หมด: ลูกที่ง้างค้างตอนบัฟหมดจะหาย จึงใช้ระยะหลังบัฟหมดก่อนถึงเวลา", async () => {
  const { room, p, me, wing } = await archer([{ x: 1560, y: 800 }], CASES[3]![1]);
  await wing();
  const now = room["now"];
  assert.equal(reach.shotRange(me, now), 575, "บัฟเต็มเวลา");
  assert.equal(reach.shotRange(me, me.wingUntil - reach.SHOT_LEAD_MS - 1), 575);
  assert.equal(reach.shotRange(me, me.wingUntil - reach.SHOT_LEAD_MS), 500, "ใกล้หมดกลับเป็น 500");
  // เหตุผล: ห้องรับลูกที่ 560 ตอนบัฟเหลือ 200 ms แต่บัฟหมดก่อนปล่อย ลูกจึงไม่ออก
  me.wingUntil = now + 200;
  await sendAndWait(room, p, C2S.attack, { kind: "basic", requestId: newRequestId(), targetId: "slime-1", aimX: 0, aimY: 0 });
  room.advance(2000);
  await until(() => p.actions.length > 0, "ห้องเริ่มง้าง");
  assert.equal(p.hits.length, 0);
  // AUTO ตอนบัฟหมด: เดินเข้ามาที่ระยะ 500 แล้วยิง ห้องไม่ปฏิเสธ
  const shot = await firstShot(room, p);
  assert.ok(shot.d >= 485 && shot.d <= 500, `ยิงจาก ${shot.d}`);
  room.advance(1500);
  await until(() => p.hits.length > 0, "โดนมอน");
  assert.equal(p.rejected.length, 0);
});
