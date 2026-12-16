// (G5.19 แชมป์) สกิล R T G B Y ฝั่งภาพ: ปุ่ม ทางพุ่ง เวลาท่าของ Codex ตรงตารางท่า การร่ายหนึ่งครั้ง และขั้นเตรียมภาพ
import { test } from "node:test";
import assert from "node:assert/strict";
import { WARRIOR_STORM, WARRIOR_QUAKE, WARRIOR_VALOR, WARRIOR_BASH, WARRIOR_CLEAVE, WARRIOR_GUARD, WARRIOR_RALLY, WARRIOR_SKILL1, WARRIOR_THRUST } from "@upclass/shared/data/warrior.ts";
import { facesNearest, isSkillMove, SKILL_KEYS, skillKeyOf, thrustPoint, wardRankOf } from "../src/logic/warrior-skills.ts";
import { STRIKES, strikeOf, StrikeRun } from "../src/art/world/warrior-strikes.ts";
import { makeAction, WarriorView } from "../src/art/world/warrior.ts";
import { RIG_ON } from "../src/art/world/warrior-rig.ts";
import { UNIT } from "../src/art/world/units.ts";
import { skillWarmSteps, WARM_CANVAS } from "../src/art/skill-warmup.ts";
import type { WorldImages } from "../src/art/world/assets.ts";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;

const FIVE = [WARRIOR_THRUST, WARRIOR_BASH, WARRIOR_CLEAVE, WARRIOR_GUARD, WARRIOR_RALLY];

test("ปุ่มสกิล R แทง T กระแทกโล่ G ผ่าหนัก B ตั้งโล่ Y คำราม (ชั่วคราว รอเจ้าของ) · Q ยังเป็นดาบกวาด", () => {
  assert.deepEqual(
    SKILL_KEYS.map(([k, id]) => `${k}:${id}`),
    [`R:${WARRIOR_THRUST.moveId}`, `T:${WARRIOR_BASH.moveId}`, `G:${WARRIOR_CLEAVE.moveId}`, `B:${WARRIOR_GUARD.moveId}`, `Y:${WARRIOR_RALLY.moveId}`],
  );
  assert.equal(skillKeyOf(WARRIOR_GUARD.moveId), "B");
  assert.equal(skillKeyOf(WARRIOR_SKILL1.moveId), undefined);
  for (const m of [...FIVE, WARRIOR_SKILL1]) assert.equal(isSkillMove(m.moveId), true, m.moveId);
  for (const id of ["warrior.basic", "toString", "", "nope"]) assert.equal(isSkillMove(id), false, id);
});

test("หันหาตัวใกล้สุด: ดาบกวาด กระแทกโล่ ผ่าหนัก · แทง ตั้งโล่ คำราม ไปทางเมาส์ (ตามห้องจริง)", () => {
  const near = [WARRIOR_SKILL1, ...FIVE].filter(facesNearest).map((m) => m.moveId);
  assert.deepEqual(near, [WARRIOR_SKILL1.moveId, WARRIOR_BASH.moveId, WARRIOR_CLEAVE.moveId]);
});

test("ทางพุ่ง: ก่อนออกตัวอยู่ที่ต้นทาง หลังถึงอยู่ปลายทาง ระหว่างทางไม่ถอยหลัง", () => {
  const path = { x: 100, y: 200, toX: 400, toY: 200, fromAt: 1_000, toAt: 1_190 };
  assert.deepEqual(thrustPoint(path, 900), { x: 100, y: 200 });
  assert.deepEqual(thrustPoint(path, 2_000), { x: 400, y: 200 });
  let last = 100;
  for (let t = 1_000; t <= 1_190; t += 10) {
    const p = thrustPoint(path, t);
    assert.ok(p.x >= last - 1e-9 && p.x <= 400, `t ${t}`);
    assert.equal(p.y, 200);
    last = p.x;
  }
});

test("ทะเบียนท่า: 8 ท่า เวลาของ Codex ตรงกับตารางท่าของเกม (จังหวะโดน และความยาวท่า)", () => {
  assert.equal(STRIKES.size, 8);
  const ms = (s: number) => Math.round(s * 1000);
  for (const m of [...FIVE, WARRIOR_STORM, WARRIOR_QUAKE, WARRIOR_VALOR]) {
    const def = strikeOf(m.moveId)!;
    assert.ok(def, m.moveId);
    assert.equal(ms(def.durationS), m.durationMs, `${m.moveId} durationMs`);
    if (m === WARRIOR_THRUST) {
      // แทง: จังหวะโดน = ออกตัว (travel.fromMs) ถึงปลายทาง (travel.toMs)
      assert.equal(ms(def.impact), m.travel!.fromMs);
    } else assert.equal(ms(def.impact), m.beats[0]!.atMs, `${m.moveId} atMs`);
    assert.ok(def.wind <= def.impact, `${m.moveId} wind ก่อน impact`);
    assert.ok(def.cues.every(([at], i, all) => i === 0 || at >= all[i - 1]![0]), `${m.moveId} เสียงเรียงตามเวลา`);
  }
  assert.equal(strikeOf(WARRIOR_SKILL1.moveId), undefined, "ดาบกวาดใช้ตัววาด V99g เดิม");
  assert.equal(strikeOf(undefined), undefined);
});

test("ตั้งโล่ V108: ตารางท่าของเกมตรงท่าร่ายใหม่ (เปิดบัฟ 432 ms จบ 914 ms) · ระดับภาพจาก guardDefPct", () => {
  const def = strikeOf(WARRIOR_GUARD.moveId)!;
  assert.equal(Math.round(def.impact * 1000), 432);
  assert.equal(Math.round(def.durationS * 1000), 914);
  assert.equal(WARRIOR_GUARD.beats[0]?.atMs, 432);
  assert.equal(WARRIOR_GUARD.durationMs, 914);
  assert.deepEqual([10, 15, 20, 25, 30].map(wardRankOf), [1, 2, 3, 4, 5]);
  assert.equal(wardRankOf(0), 1);
  assert.equal(wardRankOf(undefined), 1);
});

test("การร่ายหนึ่งครั้ง: หันตามมุมเซิร์ฟเวอร์จนถึงจังหวะโดน · ทางพุ่ง · ผลโดนไม่ซ้ำตัว · จุดแสงยกกลางตัว", () => {
  const run = new StrikeRun(strikeOf(WARRIOR_BASH.moveId)!, 10, 20, 0, 5, 1);
  assert.equal(run.cast.face, 1);
  run.setAngle(Math.PI);
  assert.equal(run.cast.face, -1);
  assert.ok(Math.abs(run.cast.dx + 1) < 1e-9);
  const c = run.touch();
  assert.equal(c.time, 5 + run.def.impact);
  assert.equal(run.touch(), c, "เปิดครั้งเดียว");
  run.setAngle(0);
  assert.equal(run.cast.face, -1, "โดนแล้วไม่หันใหม่");
  assert.equal(run.addHit("m1", 100, 200, 6, UNIT), 0);
  assert.equal(run.addHit("m1", 100, 200, 6, UNIT), -1, "ตัวเดิมไม่นับซ้ำ");
  assert.equal(run.addHit("m2", 50, 60, 6, UNIT), 1);
  assert.deepEqual(c.hits, ["m1", "m2"]);
  assert.deepEqual(c.points[0], { x: 100, y: 200 - 29 * UNIT });

  const thrust = new StrikeRun(strikeOf(WARRIOR_THRUST.moveId)!, 0, 0, 0, 0, 1);
  thrust.setPath({ x: 30, y: 40, toX: 30, toY: -260 });
  assert.equal(thrust.cast.limit, 300);
  assert.deepEqual([thrust.cast.x, thrust.cast.y, thrust.cast.dx, thrust.cast.dy], [30, 40, 0, -1]);
  assert.equal(thrust.cast.face, 1, "พุ่งขึ้นตรง ๆ หันเดิม");
  assert.ok(thrust.endS >= thrust.def.durationS);
});

test("ตัวละครเริ่มท่า: สกิลใหม่ได้การร่าย (ไม่มีวงเวทของ Q) · ดาบกวาดยังได้วงเวท ไม่มีการร่าย", { skip: !RIG_ON }, () => {
  const start = (moveId: string) => {
    const p = new WarriorView("t", false);
    p.moveTo(100, 100, 0);
    p.startAction(makeAction({ moveId, kind: "skill", angle: 0, startAt: 1, own: false })!);
    return p;
  };
  const bash = start(WARRIOR_BASH.moveId);
  assert.equal(bash.rig.run?.def.moveId, WARRIOR_BASH.moveId);
  assert.equal(bash.rig.cast, undefined);
  assert.deepEqual([bash.rig.run!.cast.x, bash.rig.run!.cast.y], [100, 100]);
  const sweep = start(WARRIOR_SKILL1.moveId);
  assert.equal(sweep.rig.run, undefined);
  assert.ok(sweep.rig.cast);
  // ทางพุ่งที่มาก่อนภาพเริ่ม ใช้ตอนเริ่ม
  const p = new WarriorView("t2", false);
  p.moveTo(0, 0, 0);
  p.rig.setStrikePath(WARRIOR_THRUST.moveId, { x: 5, y: 5, toX: 205, toY: 5 }, 1);
  p.startAction(makeAction({ moveId: WARRIOR_THRUST.moveId, kind: "skill", angle: 0, startAt: 1.05, own: true })!);
  assert.equal(p.rig.run?.cast.limit, 200);
  // ม้วนก่อนจังหวะโดน = เลิกการร่าย
  p.rig.cancelCast();
  assert.equal(p.rig.run, undefined);
});

test("ตั้งโล่ V108: บัฟเริ่มที่จังหวะเปิดบัฟของท่าร่าย · ตามเวลาเซิร์ฟเวอร์ · หมดแล้วไม่วาด", { skip: !RIG_ON }, () => {
  const p = new WarriorView("g", false);
  p.moveTo(0, 0, 0);
  p.startAction(makeAction({ moveId: WARRIOR_GUARD.moveId, kind: "skill", angle: Math.PI, startAt: 1, own: false })!);
  // ท่าร่ายตามเวลาของ Codex V108 [0, .238, .432, .914]
  assert.equal(p.rig.run?.def.impact, 0.432);
  assert.equal(p.rig.run?.def.harmless, true);
  p.rig.setWard(8, 3, 1.5);
  assert.equal(p.rig.ward?.start, 1 + 0.432);
  assert.equal(p.rig.ward?.until, 9.5);
  assert.equal(p.rig.busyFront, true);
  assert.equal(p.rig.busyGround, true);
  p.rig.setWard(4, 3, 5.5);
  assert.equal(p.rig.ward?.start, 1.432, "บัฟเดิมไม่เริ่มแสงพุ่งใหม่");
  p.rig.setWard(0, 3, 9.6);
  assert.equal(p.rig.ward, undefined);
  // เห็นบัฟโดยไม่เห็นท่าร่าย (เพิ่งเข้าระยะ): วงนิ่งทันที ไม่เล่นแสงพุ่ง
  const q = new WarriorView("g2", false);
  q.moveTo(0, 0, 0);
  q.rig.setWard(5, 1, 20);
  assert.equal(q.rig.ward?.start, 19);
});

const fakeCtx = () => {
  const calls: string[] = [];
  const store: Record<string, unknown> = { globalAlpha: 1, lineWidth: 1 };
  const ctx = new Proxy(store, {
    get(target, key: string) {
      if (key in target) return target[key];
      return () => {
        calls.push(key);
        if (key.startsWith("create")) return { addColorStop() {} };
        if (key === "measureText") return { width: 10 };
        if (key === "getTransform") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        return undefined;
      };
    },
    set(target, key: string, value) {
      target[key] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
};
const fakeImages = (): WorldImages =>
  new Proxy({} as Record<string, unknown>, { get: (_t, k: string) => ({ name: k, width: 1696, height: 2048, naturalWidth: 1696, complete: true }) }) as unknown as WorldImages;

test("เตรียมภาพ: ทุกสกิลมีขั้นของตัวเอง วาดด้วยตัววาดจริงได้ไม่พัง (พื้น ตัว แสงตอนโดน)", { skip: !RIG_ON }, () => {
  const C = WARM_CANVAS / 2 / UNIT;
  const steps = skillWarmSteps(fakeImages(), C, C, false).filter((s) => /^rig-(thrust|bash|cleave|guard|rally|ward)/.test(s.name));
  assert.deepEqual(
    steps.map((s) => s.name),
    ["rig-thrust", "rig-bash", "rig-cleave", "rig-guard", "rig-rally", "rig-ward"],
  );
  for (const s of steps) {
    const f = fakeCtx();
    s.draw(f.ctx, 1000);
    assert.ok(f.calls.includes("drawImage"), `${s.name} วาดชุด`);
    assert.ok(f.calls.filter((c) => c === "fill" || c === "stroke").length > 5, `${s.name} วาดแสง`);
  }
});
