// พุ่ง (Shift) ฝั่งเกม (ลูกทีม ง 13 ธ.ค.): คูลดาวน์ ทิศ การทายตำแหน่ง และการเทียบกับเซิร์ฟเวอร์โดยไม่กระตุก
// เซิร์ฟเวอร์จำลองในไฟล์นี้ทำตามโค้ดจริงของลูกทีม ก (packages/server/src/rooms/dash.ts DashMotor, a70450d):
// เริ่มตอนคำขอถึง · ตำแหน่งตามเวลา (ระยะ × เวลาที่ผ่าน/ระยะเวลา) ผ่าน moveBody · จังหวะที่มีการพุ่ง (รวมจังหวะที่จบ) ไม่เดินเลย
import { test } from "node:test";
import assert from "node:assert/strict";
import { DASH } from "@upclass/shared/data/dash.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_COMBAT, WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { ActionGate } from "../src/logic/action-gate.ts";
import { DashControl, dashDirection, dashSpeed } from "../src/logic/dash.ts";
import { normalize, type Vec2 } from "../src/logic/input.ts";
import { LocalPredictor } from "../src/logic/prediction.ts";
import { SERVER_DELAY_DEFAULTS, ServerDelay } from "../src/logic/server-delay.ts";

const R = PLAYER.bodyRadius;
const FRAME = 1000 / 60;
const TICK = 50;
const PAUSE = 50;
const RULES = { distance: DASH.distance, durationMs: DASH.durationMs, cooldownMs: DASH.cooldownMs };
const PREDICTION = { snapDistance: 180, correctionRate: 8, historyMs: 1500, deadZone: 1.5 };

const open: CollisionWorld = { width: 2_000, height: 2_000, circles: [], rects: [] };
// น้ำแนวตั้ง x 1000–1200 (เหมือนแม่น้ำในทุ่ง ชนแล้วหยุด)
const river: CollisionWorld = { width: 2_000, height: 2_000, circles: [], rects: [{ x0: 1_000, y0: 0, x1: 1_200, y1: 2_000 }] };

/** DashMotor ของลูกทีม ก แบบย่อ (เฉพาะส่วนที่ขยับตัว) */
class ServerDash {
  private dir: Vec2 = { x: 0, y: 0 };
  private startedAt = 0;
  private planned = 0;
  active = false;
  start(dir: Vec2, now: number): void {
    this.dir = normalize(dir);
    this.startedAt = now;
    this.planned = 0;
    this.active = true;
  }
  /** คืน true = จังหวะนี้พุ่ง (ห้องไม่เดิน) */
  step(world: CollisionWorld, p: Vec2, now: number): boolean {
    if (!this.active) return false;
    const t = Math.min(1, Math.max(0, (now - this.startedAt) / DASH.durationMs));
    const want = DASH.distance * t;
    const d = want - this.planned;
    if (d > 0) {
      const next = moveBody(world, p.x, p.y, this.dir.x * d, this.dir.y * d, R);
      p.x = next.x;
      p.y = next.y;
      this.planned = want;
    }
    if (t >= 1) this.active = false;
    return true;
  }
}

test("dash direction: the way you are moving, or the way you face when standing still", () => {
  assert.deepEqual(dashDirection({ x: 1, y: 0 }, Math.PI), { x: 1, y: 0 });
  const diag = dashDirection({ x: 1, y: -1 }, 0);
  assert.ok(Math.abs(diag.x - Math.SQRT1_2) < 1e-9 && Math.abs(diag.y + Math.SQRT1_2) < 1e-9);
  const still = dashDirection({ x: 0, y: 0 }, Math.PI / 2);
  assert.ok(Math.abs(still.x) < 1e-9 && Math.abs(still.y - 1) < 1e-9);
  assert.equal(dashSpeed(RULES), 1000);
});

test("Shift during cooldown sends nothing; after the cooldown it works again", () => {
  const d = new DashControl(RULES);
  const msg = d.start({ x: 0, y: 1 }, 1_000, 150);
  assert.deepEqual(msg, { seq: 1, dirX: 0, dirY: 1 });
  assert.equal(d.start({ x: 1, y: 0 }, 1_100, 150), null, "second press 0.1 s later");
  assert.equal(d.start({ x: 1, y: 0 }, 1_000 + DASH.cooldownMs - 1, 150), null, "1 ms before ready");
  assert.equal(d.readyAt, 1_000 + DASH.cooldownMs);
  const again = d.start({ x: 3, y: 4 }, 1_000 + DASH.cooldownMs, 150);
  assert.deepEqual(again, { seq: 2, dirX: 0.6, dirY: 0.8 });
  assert.equal(d.start({ x: 0, y: 0 }, 99_999, 150), null, "no direction = nothing");
});

test("frames split exactly at the dash start and end, then one server tick of no walking", () => {
  const d = new DashControl(RULES, { walkPauseMs: PAUSE });
  d.start({ x: 1, y: 0 }, 1_000, 150);
  // เฟรมที่กดเป็นเวลาก่อนกด ยังไม่พุ่ง
  assert.deepEqual(d.split(1_000, FRAME), { beforeMs: FRAME, dashMs: 0, pauseMs: 0, afterMs: 0, dir: { x: 1, y: 0 } });
  let dash = 0;
  let pause = 0;
  let walkAfter = 0;
  for (let t = 1_000 + FRAME; t < 1_500; t += FRAME) {
    const s = d.split(t, FRAME);
    dash += s.dashMs;
    pause += s.pauseMs;
    walkAfter += s.afterMs;
    assert.ok(Math.abs(s.beforeMs + s.dashMs + s.pauseMs + s.afterMs - FRAME) < 1e-9);
  }
  assert.ok(Math.abs(dash - DASH.durationMs) < 1e-9, `dash time ${dash}`);
  assert.ok(Math.abs(pause - PAUSE) < 1e-9, `pause ${pause}`);
  assert.ok(walkAfter > 0, "walks again after the pause");
  assert.equal(d.dashing(1_100), true);
  assert.equal(d.dashing(1_000 + DASH.durationMs), false);
});

/** เดินตัวเราด้วย LocalPredictor แบบเดียวกับฉาก (FieldScene.stepSelf): เดินก่อนพุ่ง → พุ่ง → หยุด → เดินต่อ */
function stepSelf(p: LocalPredictor, d: DashControl, walk: Vec2, now: number, dt: number): void {
  const s = d.split(now, dt);
  let t = now - dt;
  const run = (dir: Vec2, ms: number, scale: number) => {
    if (ms <= 0) return;
    t += ms;
    p.step(dir, ms, t, scale);
  };
  run(walk, s.beforeMs, 1);
  run(s.dir, s.dashMs, d.speed / PLAYER.walkSpeed);
  run({ x: 0, y: 0 }, s.pauseMs, 1);
  run(walk, s.afterMs, 1);
}

/** เซิร์ฟเวอร์พุ่งจากจุดเดิม เริ่มที่เวลา 0 จังหวะห้องเริ่มที่ phase */
function serverDash(world: CollisionWorld, from: Vec2, dir: Vec2, phase: number): Vec2 {
  const p = { ...from };
  const motor = new ServerDash();
  motor.start(dir, 0);
  for (let tick = phase; motor.active; tick += TICK) motor.step(world, p, tick);
  return p;
}

test("predicted dash covers the full distance on open ground and stops at water like the server", () => {
  for (const [name, world, from, dir] of [
    ["open ground", open, { x: 500, y: 500 }, { x: 1, y: 0 }],
    ["diagonal open", open, { x: 500, y: 500 }, { x: 1, y: 1 }],
    ["into the river", river, { x: 900, y: 500 }, { x: 1, y: 0 }],
    ["slanted into the river", river, { x: 930, y: 500 }, { x: 1, y: 0.5 }],
  ] as const) {
    for (const phase of [1, 25, 49]) {
      const p = new LocalPredictor({ speed: PLAYER.walkSpeed, bounds: world, collision: { world, radius: R }, ...PREDICTION });
      const d = new DashControl(RULES);
      p.reset(from.x, from.y, 0);
      d.start(dir, 0, 150);
      for (let t = FRAME; t <= 400; t += FRAME) stepSelf(p, d, { x: 0, y: 0 }, t, FRAME);
      const server = serverDash(world, from, dir, phase);
      const gap = Math.hypot(p.x - server.x, p.y - server.y);
      const where = `${name} phase ${phase}: predicted (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) vs server (${server.x.toFixed(1)}, ${server.y.toFixed(1)})`;
      assert.ok(gap < 1, where);
      if (name === "open ground") assert.ok(Math.abs(p.x - from.x - DASH.distance) < 0.01, "exactly 180 px");
      if (name === "into the river") assert.ok(p.x <= 1_000 - R + 0.01 && p.x > 1_000 - R - 1, `stops at the bank (x ${p.x.toFixed(2)})`);
    }
  }
});

/**
 * จำลองทั้งวง: เครื่องผู้เล่นทุกเฟรม 60 fps · คำขอถึงเซิร์ฟเวอร์ช้า rtt/2 · ห้องขยับทุก 50 ms แบบลูกทีม ก
 * สถานะกลับมาช้าอีก rtt/2 · ฉากเทียบตำแหน่งแบบ FieldScene (ServerDelay: lag/lead) แต่หยุดเทียบช่วงพุ่ง (DashControl.holdReconcile)
 * ตรวจว่า: ตัวเราบนจอไม่กระโดด (ไม่มีเฟรมไหนขยับเกินความเร็วพุ่งบวกส่วนแก้เล็กน้อย) และหยุดแล้วตรงกับเซิร์ฟเวอร์
 */
function simulate(rttMs: number, tickPhase: number, walkUntil: number) {
  const world = open;
  const p = new LocalPredictor({ speed: PLAYER.walkSpeed, bounds: world, collision: { world, radius: R }, ...PREDICTION });
  const d = new DashControl(RULES);
  const half = rttMs / 2;
  p.reset(500, 500, 0);
  const srv = { x: 500, y: 500, move: { x: 0, y: 0 } as Vec2 };
  const motor = new ServerDash();
  const inbox: Array<{ at: number; apply: () => void }> = [];
  const outbox: Array<{ at: number; x: number; y: number; serverTime: number }> = [];
  const delay = new ServerDelay(SERVER_DELAY_DEFAULTS(TICK));
  const walkAt = (t: number): Vec2 => (t < walkUntil ? { x: 1, y: 0 } : { x: 0, y: 0 }); // เดินขวาแล้วหยุด
  const dashAt = 400;
  let lastWalk: Vec2 = { x: 0, y: 0 };
  let nextTick = tickPhase;
  let maxStep = 0;
  let prev = { x: p.x, y: p.y };
  for (let now = FRAME; now <= 2_500; now += FRAME) {
    // ห้อง: รับคำขอที่ถึงแล้ว (ตามลำดับที่ถึง) แล้วขยับทีละจังหวะ ส่งสถานะ
    while (nextTick <= now) {
      const tick = nextTick;
      inbox.sort((a, b) => a.at - b.at);
      while (inbox.length > 0 && inbox[0]!.at <= tick) inbox.shift()!.apply();
      if (!motor.step(world, srv, tick)) {
        const u = normalize(srv.move);
        const q = moveBody(world, srv.x, srv.y, (u.x * PLAYER.walkSpeed * TICK) / 1000, (u.y * PLAYER.walkSpeed * TICK) / 1000, R);
        srv.x = q.x;
        srv.y = q.y;
      }
      outbox.push({ at: tick + half, x: srv.x, y: srv.y, serverTime: 1_000_000 + tick });
      nextTick += TICK;
    }
    // เครื่องผู้เล่น
    const walk = walkAt(now);
    if (walk.x !== lastWalk.x || walk.y !== lastWalk.y) {
      lastWalk = walk;
      const w = { ...walk };
      inbox.push({ at: now + half, apply: () => (srv.move = w) });
      delay.sent(w, now);
    }
    if (now >= dashAt && now - FRAME < dashAt) {
      const msg = d.start({ x: 0, y: 1 }, now, rttMs + TICK);
      assert.ok(msg);
      delay.cancel();
      const at = now + half;
      inbox.push({ at, apply: () => motor.start({ x: msg.dirX, y: msg.dirY }, at) });
    }
    stepSelf(p, d, walk, now, FRAME);
    for (let i = 0; i < outbox.length; ) {
      if (outbox[i]!.at <= now) {
        const s = outbox.splice(i, 1)[0]!;
        delay.observe(s.x, s.y, s.serverTime, now, rttMs);
        if (!d.holdReconcile(now)) {
          const w = delay.window(FRAME);
          p.reconcile(s.x, s.y, now, w.lagMs, w.leadMs);
        }
      } else i++;
    }
    const stepPx = Math.hypot(p.x - prev.x, p.y - prev.y);
    maxStep = Math.max(maxStep, stepPx);
    prev = { x: p.x, y: p.y };
  }
  return { maxStep, final: Math.hypot(p.x - srv.x, p.y - srv.y), srv };
}

test("dash reconciles with the server without a visible jump (normal ping), and ends where the server is", () => {
  const dashFrame = (dashSpeed(RULES) * FRAME) / 1000; // 16.7 px ต่อเฟรมตอนพุ่ง
  for (const walkUntil of [0, 1_000]) {
    for (const rtt of [40, 100, 180]) {
      for (const phase of [0, 17, 33, 49]) {
        const r = simulate(rtt, phase, walkUntil);
        const where = `${walkUntil ? "walking" : "standing"} rtt ${rtt} phase ${phase}`;
        assert.ok(r.maxStep <= dashFrame + 4, `${where}: biggest frame move ${r.maxStep.toFixed(1)} px`);
        assert.ok(r.final < 2, `${where}: ends ${r.final.toFixed(2)} px from the server`);
        assert.ok(Math.abs(r.srv.y - 500 - DASH.distance) < 0.01, "server moved 180 px down");
      }
    }
  }
});

test("server confirmation switches the cooldown to the server's time; a stale state before it does not", () => {
  const d = new DashControl(RULES);
  const toLocal = (serverTime: number) => serverTime - 5_000; // นาฬิกาเซิร์ฟเวอร์นำเครื่อง 5 วินาที (รวมครึ่งรอบไปกลับแล้ว)
  d.observe(0, 0, 900, toLocal);
  assert.equal(d.ready(900), true);
  d.start({ x: 1, y: 0 }, 1_000, 150);
  assert.equal(d.readyAt, 4_000);
  // สถานะชุดที่มาถึงยังเป็นของก่อนกด: ไม่ทำให้คูลดาวน์หาย
  d.observe(0, 0, 1_030, toLocal);
  assert.equal(d.readyAt, 4_000);
  assert.equal(d.active?.confirmed, false);
  // เซิร์ฟเวอร์ยืนยัน: เริ่มที่เวลาเซิร์ฟเวอร์ 6_080 (เครื่อง 1_080) พร้อมอีกที 9_080
  d.observe(6_260, 9_080, 1_120, toLocal);
  assert.equal(d.active?.confirmed, true);
  assert.equal(d.readyAt, 4_080);
  assert.equal(d.ready(4_079), false);
  assert.equal(d.ready(4_080), true);
});

test("server refusal (requestId = seq) ends the predicted dash early; a refusal for an older seq is ignored", () => {
  const d = new DashControl(RULES);
  const msg = d.start({ x: 1, y: 0 }, 1_000, 150)!;
  assert.equal(d.holdReconcile(1_100), true);
  assert.equal(d.reject("dash-busy", 1_050, String(msg.seq + 7)), false, "not this dash");
  assert.equal(d.dashing(1_100), true);
  assert.equal(d.reject("dash-busy", 1_090, String(msg.seq)), true);
  assert.equal(d.dashing(1_100), false);
  assert.equal(d.holdReconcile(1_100), false, "compare with the server again at once");
  assert.equal(d.active, undefined);
  // คูลดาวน์กลับมาจากสถานะเซิร์ฟเวอร์ (ไม่เคยพุ่ง = พร้อม)
  d.observe(0, 0, 1_200, (t) => t);
  assert.equal(d.ready(1_200), true);
  d.reset();
  assert.equal(d.ready(0), true);
});

test("the reconcile hold lasts the dash, the walk pause, one round trip and a margin, then ends", () => {
  const d = new DashControl(RULES, { pendingTimeoutMs: 2_500, holdMarginMs: 60, walkPauseMs: PAUSE });
  d.start({ x: 1, y: 0 }, 1_000, 150);
  assert.equal(d.holdReconcile(999), false);
  assert.equal(d.holdReconcile(1_000), true);
  assert.equal(d.holdReconcile(1_000 + 180 + PAUSE + 150 + 59), true);
  assert.equal(d.holdReconcile(1_000 + 180 + PAUSE + 150 + 60), false);
});

test("a dash cuts the attack like the server: queued attack dropped, the started one ends at the dash", () => {
  const make = () =>
    new ActionGate({
      basicMoveId: "warrior.basic",
      skillMoveId: WARRIOR_SKILL1.moveId,
      comboStages: WARRIOR_BASIC_COMBO.length,
      comboWindowMs: WARRIOR_COMBAT.comboWindowMs,
      sendEarlyMs: WARRIOR_COMBAT.inputBufferMs - 50,
    });
  const step0 = WARRIOR_BASIC_COMBO[0]!.durationMs;
  // ท่าแรกยืนยันแล้ว ท่าที่สองส่งไปรอคิว (เริ่มตอนท่าแรกจบ) แล้วพุ่งก่อนท่าแรกจบ
  const g = make();
  g.confirm({ requestId: "a1", moveId: "warrior.basic", comboIndex: 0, startedAt: 1_000 });
  const queued = g.plan("basic", 1_000 + step0 - 60)!;
  assert.equal(queued.startAt, 1_000 + step0);
  g.sent("a2", queued);
  assert.equal(g.cutForDash(1_100), "a2", "server drops the queued request without an answer");
  assert.equal(g.waiting, false);
  assert.equal(g.busyUntil, 1_100);
  assert.notEqual(g.plan("basic", 1_100), null, "can attack again right after the dash");

  // ท่าที่เริ่มก่อนพุ่งไปถึง: ไม่ทิ้ง (ActionEvent จะมา) แต่จบตอนพุ่ง
  const h = make();
  const first = h.plan("basic", 1_000)!;
  h.sent("b1", first);
  assert.equal(h.cutForDash(1_050), undefined);
  h.confirm({ requestId: "b1", moveId: "warrior.basic", comboIndex: 0, startedAt: 1_000 });
  assert.equal(h.busyUntil, 1_050, "confirmed after the dash: still ends at the dash");
  assert.equal(h.endOf({ startedAt: 1_000 }, first.move), 1_050);
  assert.equal(h.endOf({ startedAt: 1_060 }, first.move), 1_060 + step0, "later attacks are not cut");
});
