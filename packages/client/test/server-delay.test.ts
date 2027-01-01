// ลูกทีม ง รอบ 10: หยุดเดินแล้วตัวไม่ไถลกลับ (logic/server-delay.ts + LocalPredictor.reconcile แบบมี lead)
import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { emptyCollisionWorld, moveBody } from "@upclass/shared/rules/collision.ts";
import { normalize, type Vec2 } from "../src/logic/input.ts";
import { LocalPredictor } from "../src/logic/prediction.ts";
import { SERVER_DELAY_DEFAULTS, ServerDelay, ownStepMs, releaseCreditMs } from "../src/logic/server-delay.ts";

const TICK = 50;
const make = () => new ServerDelay(SERVER_DELAY_DEFAULTS(TICK));

/** เซิร์ฟเวอร์นิ่งที่ (100, 100) ส่งสถานะทุก 50 ms จนถึง until */
function restUntil(d: ServerDelay, from: number, until: number, rtt = 10, at: Vec2 = { x: 100, y: 100 }): number {
  let t = from;
  for (; t <= until; t += 50) d.observe(at.x, at.y, 10_000 + t, t, rtt);
  return t;
}
const resetWalked = () => {
  walked = 0;
};

/** เริ่มเดินขวาจากจุดนิ่ง (100 + 11k, 100) ตอน t0 เซิร์ฟเวอร์ตอบ (ตัวขยับ) ตอน t0 + answerMs แล้วหยุด รอนิ่ง · คืนเวลาถัดไป */
let walked = 0;
function startOnce(d: ServerDelay, t0: number, answerMs: number, rtt = 10): number {
  const x = 100 + 11 * walked++;
  d.sent({ x: 1, y: 0 }, t0);
  d.observe(x, 100, 10_000 + t0 + 1, t0 + 1, rtt);
  d.observe(x + 11, 100, 10_000 + t0 + answerMs, t0 + answerMs, rtt);
  d.sent({ x: 0, y: 0 }, t0 + answerMs + 10);
  return restUntil(d, t0 + answerMs + 50, t0 + answerMs + 400, rtt, { x: x + 11, y: 100 });
}

test("before any walk start: constant part = half a tick, lead = half a tick", () => {
  const d = make();
  restUntil(d, 0, 500, 10);
  assert.equal(d.tickMs(), 50);
  assert.equal(d.hiddenMs(), 25);
  assert.deepEqual(d.window(), { lagMs: 10 + 0 + 25, leadMs: 25 });
  // ส่งปุ่มแล้วเดินเต็มเฟรมทันที: เทียบย้อนเพิ่มหนึ่งเฟรม (เฟรมค้างนับไม่เกิน 50 ms)
  assert.equal(d.window(16.7).lagMs, 10 + 25 + 16.7);
  assert.equal(d.window(400).lagMs, 10 + 25 + 50);
});

test("learns the constant part from walk starts: a low-ranked (answer - rtt - extra age), less its expected tick wait", () => {
  const d = make();
  resetWalked();
  let t = restUntil(d, 0, 500);
  t = startOnce(d, t, 100, 10);
  // ตัวอย่างเดียว = ตอบ - rtt 10 - อายุเกินปกติ 0 = 90 · คาดว่ารอจังหวะไปครึ่งจังหวะ → 90 - 25 = 65
  assert.deepEqual([...d.samples], [90]);
  assert.equal(d.hiddenMs(), 65);
  assert.equal(d.window().lagMs, 10 + 65);
  for (const answer of [70, 90, 120, 80]) t = startOnce(d, t, answer, 10);
  // 5 ตัว เรียง 60 70 80 90 110 · ตัวที่ 2 (70) คาดว่ารอจังหวะ 50·2/6 → 70 - 16.7
  assert.ok(Math.abs(d.hiddenMs() - (70 - 50 * 2 / 6)) < 1e-9);
  // เกินสามจังหวะ (ค้าง) ไม่นับเลย
  t = startOnce(d, t, 400, 10);
  assert.equal(d.samples.length, 5);
});

test("slow walk starts right after the page opens (samples swollen by 50-100 ms) barely move the estimate", () => {
  for (const P of [0, 20, 45]) {
    const d = make();
    resetWalked();
    let t = restUntil(d, 0, 500);
    // จริง: ส่วนคงที่ P + รอจังหวะ 0-50 ms (กระจายเท่า ๆ กัน) · สามครั้งแรกเครื่องยังช้า พองขึ้น 60-90 ms
    const waits = [31, 7, 44, 19, 26, 2, 38, 13, 49, 22, 35];
    const swollen = [90, 60, 75];
    waits.forEach((w, i) => {
      t = startOnce(d, t, 10 + P + w + (swollen[i] ?? 0), 10);
    });
    assert.ok(d.samples.length >= 9); // ตัวที่พองเกินสามจังหวะไม่นับอยู่แล้ว
    assert.ok(Math.abs(d.hiddenMs() - P) <= 8, `P ${P}: estimate ${d.hiddenMs().toFixed(1)} · samples ${d.samples.join(",")}`);
  }
});

test("a start only counts when the server was at rest, the first move goes the way we pressed, and nothing else moved us", () => {
  // เซิร์ฟเวอร์ยังขยับอยู่ (เพิ่งหยุดเดิน) ตอนกดเดินอีกครั้ง
  const moving = make();
  let t = restUntil(moving, 0, 300);
  moving.observe(105, 100, 10_000 + t, t, 10);
  moving.sent({ x: 1, y: 0 }, t + 20);
  moving.observe(116, 100, 10_000 + t + 80, t + 80, 10);
  assert.equal(moving.samples.length, 0, "server had not settled");

  // ขยับไปอีกทาง (เช่นโดนผลัก) ไม่ใช่ทางที่กด
  const pushed = make();
  t = restUntil(pushed, 0, 300);
  pushed.sent({ x: 1, y: 0 }, t);
  pushed.observe(90, 100, 10_000 + t + 70, t + 70, 10);
  assert.equal(pushed.samples.length, 0, "moved the other way");

  // เปลี่ยนทิศก่อนเซิร์ฟเวอร์ตอบ / พุ่ง (cancel) ระหว่างรอ
  const turned = make();
  t = restUntil(turned, 0, 300);
  turned.sent({ x: 1, y: 0 }, t);
  turned.sent({ x: 1, y: 1 }, t + 15);
  turned.observe(108, 108, 10_000 + t + 70, t + 70, 10);
  assert.equal(turned.samples.length, 0, "turned before the answer");
  const dashed = make();
  t = restUntil(dashed, 0, 300);
  dashed.sent({ x: 1, y: 0 }, t);
  dashed.cancel();
  dashed.observe(140, 100, 10_000 + t + 70, t + 70, 10);
  assert.equal(dashed.samples.length, 0, "dash moved us");
});

test("tick follows the spacing of serverTime: 50 ms normally, about 62 ms on a coarse Windows timer", () => {
  const d = make();
  let st = 10_000;
  for (let i = 0; i < 20; i++) {
    st += i % 2 ? 62 : 63;
    d.observe(100, 100, st, i * 62.5, 10);
  }
  assert.equal(d.tickMs(), 62);
  assert.equal(d.window().leadMs, 31);
  assert.equal(d.hiddenMs(), 31, "no samples yet: half of the seen tick");
});

test("round trip uses the smallest ping of the last 12 s; a slow 100 ms reading is ignored, an old fast one expires", () => {
  const d = make();
  d.observe(100, 100, 10_000, 0, 100); // ค่าเริ่มต้นก่อน ping แรก
  d.observe(100, 100, 10_050, 50, 4);
  d.observe(100, 100, 10_100, 2_000, 107); // ping ค้างตอนเฟรมค้าง
  assert.equal(d.rttMs(), 4);
  for (let t = 2_050; t <= 15_000; t += 50) d.observe(100, 100, 10_000 + t, t, 30);
  assert.equal(d.rttMs(), 30, "the 4 ms ping is older than the window");
});

test("a state read later than the freshest recent one adds the difference to the lag (frame hitch)", () => {
  const d = make();
  // สถานะทุก 50 ms อ่านช้า 3 หรือ 7 ms สลับกัน (นาฬิกาเซิร์ฟเวอร์นำเครื่องเรา 10_000 คงที่)
  for (let t = 0; t <= 1_000; t += 50) d.observe(100, 100, 10_000 + t, t + (t % 100 ? 7 : 3), 10);
  assert.equal(d.ageExtraMs(), 0); // ชุดสุดท้าย (t = 1000) ช้า 3 ms = น้อยสุด
  d.observe(100, 100, 10_000 + 1_050, 1_050 + 123, 10); // เฟรมค้าง อ่านช้า 123 ms
  assert.equal(d.ageExtraMs(), 120);
  assert.equal(d.window().lagMs, 10 + 120 + 25);
  d.reset();
  assert.equal(d.samples.length, 0);
  assert.equal(d.tickMs(), 50);
  assert.equal(d.window().lagMs, 0 + 0 + 25);
});

test("reconcile with lead: no correction when the server is ahead by exactly the lead, and none from a state before the press", () => {
  const p = new LocalPredictor({ speed: 220, bounds: { width: 4_000, height: 4_000 }, snapDistance: 180, correctionRate: 8, historyMs: 1_500, deadZone: 1 });
  p.reset(1_000, 1_000, 0);
  for (let t = 5; t <= 200; t += 5) p.step({ x: 0, y: 0 }, 5, t);
  for (let t = 205; t <= 600; t += 5) p.step({ x: 1, y: 0 }, 5, t); // กดเดินตอน 200
  // สถานะที่เซิร์ฟเวอร์ได้ปุ่มถึงตอน 180 (ยังไม่ได้ปุ่มเดิน) = ยืนที่เดิม: ไม่ดึงเรากลับ
  assert.ok(p.reconcile(1_000, 1_000, 600, 600 - 180, 25) < 1e-9);
  // สถานะที่ได้ปุ่มถึงตอน 500 เดินนำไป 25 ms
  const at = 1_000 + 0.22 * (500 - 200 + 25);
  assert.ok(p.reconcile(at, 1_000, 600, 100, 25) < 1e-9);
  assert.ok(Math.abs(p.velocityAt(500).x - 0.22) < 1e-9 && p.velocityAt(100).x === 0);
});

// ---------- จำลองทั้งวง: หยุดเดินแล้วห่างจากเซิร์ฟเวอร์เท่าไร ----------

type Formula = "old" | "new";
interface LoopConfig {
  formula: Formula;
  /** windows = ตัวจับเวลาหยาบ 62.5 ms + เดินสองจังหวะรวดตามแบบ setFixedTimestep ของ Colyseus */
  server: "exact" | "windows";
  owd: number;
  /** รอบส่งสถานะช้ากว่ารอบคำนวณเท่านี้ (คงที่ทั้งห้อง) */
  patchDelay: number;
  fps: number;
  seed: number;
  /** เครื่องหนัก: บางเฟรมของเบราว์เซอร์ค้าง (โอกาสต่อเฟรม · นานเท่าไร ms) · ไม่ใส่ = ทุกเฟรมเท่ากัน */
  hitch?: { p: number; min: number; max: number };
  /** ตัวเราเดินด้วยเวลาอะไร: smoothed = delta ที่ Phaser เกลี่ย (ก่อนรอบ 13) · real = เวลาจริง + ชดเชยเฟรมที่ปล่อยปุ่ม (รอบ 13) */
  own?: "smoothed" | "real";
}
interface LoopResult {
  gaps: number[];
  signed: number[];
  /** ขยับถอยหลัง (สวนทางเดิน) มากสุดต่อเฟรม ช่วงเริ่มเดิน */
  worstBackStep: number;
  /** ส่วนแก้ต่อเฟรมระหว่างเดิน (ส่วนที่ไม่ใช่การเดิน) มากสุด */
  worstCorrection: number;
}

const DIRS: Vec2[] = [
  { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
  { x: 1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 },
];

function runLoop(cfg: LoopConfig): LoopResult {
  let seed = cfg.seed;
  const rnd = () => ((seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648) / 2_147_483_648);
  const world = emptyCollisionWorld(6_000, 6_000);
  const R = PLAYER.bodyRadius;
  const v = PLAYER.walkSpeed;
  const OFFSET = 1_000_000; // นาฬิกาเซิร์ฟเวอร์ = เครื่องเรา + OFFSET
  const frame = 1_000 / cfg.fps;
  const fireEvery = cfg.server === "exact" ? TICK : 62.5;
  const p = new LocalPredictor({ speed: v, bounds: world, collision: { world, radius: R }, snapDistance: 180, correctionRate: 8, historyMs: 1_500, deadZone: 1.5 });
  const delay = new ServerDelay(SERVER_DELAY_DEFAULTS(TICK));
  const srv = { x: 3_000, y: 3_000, move: { x: 0, y: 0 } as Vec2, time: 0 };
  p.reset(srv.x, srv.y, 0);
  const inbox: Array<{ at: number; dir: Vec2 }> = [];
  const outbox: Array<{ at: number; x: number; y: number; serverTime: number }> = [];
  let nextFire = rnd() * fireEvery;
  let nextPatch = nextFire + cfg.patchDelay;
  let acc = 0;
  const serverStep = () => {
    const u = normalize(srv.move);
    const q = moveBody(world, srv.x, srv.y, (u.x * v * TICK) / 1_000, (u.y * v * TICK) / 1_000, R);
    srv.x = q.x;
    srv.y = q.y;
  };
  const runServer = (until: number) => {
    while (Math.min(nextFire, nextPatch) <= until) {
      if (nextFire <= nextPatch) {
        const t = nextFire;
        inbox.sort((a, b) => a.at - b.at);
        while (inbox.length > 0 && inbox[0]!.at <= t) srv.move = inbox.shift()!.dir;
        if (cfg.server === "exact") serverStep();
        else {
          acc += fireEvery;
          while (acc >= TICK) {
            acc -= TICK;
            serverStep();
          }
        }
        srv.time = t;
        nextFire += fireEvery;
      } else {
        outbox.push({ at: nextPatch + cfg.owd, x: srv.x, y: srv.y, serverTime: srv.time + OFFSET });
        nextPatch += fireEvery;
      }
    }
  };

  // ตารางเดิน: เดินทิศหนึ่ง 150-1200 ms หยุด 500-800 ms วนไป (สองรอบแรกอุ่นเครื่อง ไม่นับ)
  const plan: Array<{ from: number; to: number; dir: Vec2 }> = [];
  let t = 600;
  for (let i = 0; i < 26; i++) {
    const hold = 150 + rnd() * 1_050;
    plan.push({ from: t, to: t + hold, dir: DIRS[i % DIRS.length]! });
    t += hold + 500 + rnd() * 300;
  }
  const end = t + 200;
  const walkAt = (now: number) => plan.find((w) => now >= w.from && now < w.to)?.dir ?? { x: 0, y: 0 };

  const result: LoopResult = { gaps: [], signed: [], worstBackStep: 0, worstCorrection: 0 };
  const stops: Array<{ x: number; y: number; dir: Vec2; settleBy: number }> = [];
  let last: Vec2 = { x: 0, y: 0 };
  let lastSt = Number.NaN;
  let lastSeen = { x: srv.x, y: srv.y };
  // delta แบบ Phaser (TimeStep.smoothDelta: เฉลี่ย 10 เฟรมล่าสุด เฟรมเกิน 200 ms ใช้ค่าเก่าแทน)
  const hist = new Array<number>(10).fill(frame);
  let hi = 0;
  const phaserDelta = (raw: number) => {
    hist[hi] = raw > 200 ? Math.min(hist[hi]!, 200) : raw;
    hi = (hi + 1) % hist.length;
    return hist.reduce((a, b) => a + b, 0) / hist.length;
  };
  let prevAt: number | undefined;
  let walkDir: Vec2 = { x: 0, y: 0 };
  const h = cfg.hitch;
  for (let now = frame; now <= end; now += frame + (h && rnd() < h.p ? h.min + rnd() * (h.max - h.min) : 0)) {
    runServer(now);
    const raw = prevAt === undefined ? frame : now - prevAt;
    const delta = phaserDelta(raw);
    const stepMs = cfg.own === "smoothed" ? delta : cfg.own === "real" ? ownStepMs(now, prevAt, delta) : frame;
    prevAt = now;
    const dir = walkAt(now);
    if (dir.x !== last.x || dir.y !== last.y) {
      if (dir.x === 0 && dir.y === 0) {
        // รอบ 13: เฟรมที่ปล่อยปุ่มยาวกว่าปกติ เดินทิศเดิมต่อส่วนที่เกิน (เซิร์ฟเวอร์ก็เดินช่วงนั้น)
        const credit = cfg.own === "real" ? releaseCreditMs(raw, delta) : 0;
        if (credit > 0) p.step(walkDir, credit, now);
        stops.push({ x: p.x, y: p.y, dir: normalize(last), settleBy: now + 480 });
      }
      inbox.push({ at: now + cfg.owd, dir: { ...dir } });
      delay.sent(dir, now);
      last = dir;
    }
    const before = { x: p.x, y: p.y };
    p.step(dir, stepMs, now);
    if (dir.x !== 0 || dir.y !== 0) walkDir = dir;
    // ช่วงเริ่มเดิน 300 ms แรก: ห้ามถอยหลังสวนทางที่กด
    const w = plan.find((q) => now >= q.from && now < Math.min(q.to, q.from + 300));
    if (w) {
      const u = normalize(w.dir);
      result.worstBackStep = Math.max(result.worstBackStep, -((p.x - before.x) * u.x + (p.y - before.y) * u.y));
    }
    if (dir.x !== 0 || dir.y !== 0) {
      const walked = (v * stepMs) / 1_000;
      result.worstCorrection = Math.max(result.worstCorrection, Math.abs(Math.hypot(p.x - before.x, p.y - before.y) - walked));
    }
    // สถานะที่มาถึงแล้ว: เฟรมนี้อ่านชุดล่าสุดชุดเดียวแบบฉาก
    let s: (typeof outbox)[number] | undefined;
    while (outbox.length > 0 && outbox[0]!.at <= now) s = outbox.shift();
    if (s) {
      if (s.serverTime !== lastSt || s.x !== lastSeen.x || s.y !== lastSeen.y) {
        lastSt = s.serverTime;
        lastSeen = { x: s.x, y: s.y };
        const rtt = 2 * cfg.owd;
        delay.observe(s.x, s.y, s.serverTime, now, rtt);
        if (cfg.formula === "old") p.reconcile(s.x, s.y, now, rtt + TICK);
        else {
          const win = delay.window(delta);
          p.reconcile(s.x, s.y, now, win.lagMs, win.leadMs);
        }
      }
    }
    for (let i = 0; i < stops.length; ) {
      const st = stops[i]!;
      if (now < st.settleBy) {
        i++;
        continue;
      }
      stops.splice(i, 1);
      result.gaps.push(Math.hypot(srv.x - st.x, srv.y - st.y));
      result.signed.push((st.x - srv.x) * st.dir.x + (st.y - srv.y) * st.dir.y);
    }
  }
  // ตัดสองครั้งแรก (อุ่นเครื่อง)
  result.gaps.splice(0, 2);
  result.signed.splice(0, 2);
  return result;
}

const quantile = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((s.length - 1) * q))]!;
};
function loopStats(formula: Formula, server: LoopConfig["server"]) {
  const gaps: number[] = [];
  const signed: number[] = [];
  let worstBackStep = 0;
  let worstCorrection = 0;
  let seed = 11;
  for (const owd of [0.5, 20, 60]) {
    for (const patchDelay of [2, 27, 45]) {
      for (const fps of [60, 144]) {
        const r = runLoop({ formula, server, owd, patchDelay, fps, seed: seed++ });
        gaps.push(...r.gaps);
        signed.push(...r.signed);
        worstBackStep = Math.max(worstBackStep, r.worstBackStep);
        worstCorrection = Math.max(worstCorrection, r.worstCorrection);
      }
    }
  }
  const mean = signed.reduce((a, b) => a + b, 0) / signed.length;
  return { n: gaps.length, median: quantile(gaps, 0.5), p95: quantile(gaps, 0.95), max: Math.max(...gaps), mean, worstBackStep, worstCorrection };
}
const show = (s: ReturnType<typeof loopStats>) =>
  `n ${s.n} median ${s.median.toFixed(1)} p95 ${s.p95.toFixed(1)} max ${s.max.toFixed(1)} mean signed ${s.mean.toFixed(1)} px · back step ${s.worstBackStep.toFixed(2)} · correction ${s.worstCorrection.toFixed(2)}`;

// จำลองบนเครื่องนี้ (432 ครั้ง): ตรง 50 ms ใหม่ ค่ากลาง 2.6 p95 6.3 สูงสุด 8.6 เฉลี่ยมีทิศ +0.2 · เดิม 6.3 / 14.8 / 18.8 นำ +6.2
// Windows ใหม่ 4.0 / 10.7 / 13.5 เฉลี่ย -0.2 · เดิม 8.0 / 19.0 / 23.8 นำ +7.6
// เดินสั้น (150-300 ms) ยังแก้ไม่ทันจังหวะเริ่ม จึงเกินครึ่งจังหวะได้ · หยุดตรงไหนของจังหวะเครื่องเรารู้ไม่ได้
test("exact 50 ms server: our stop spot lands about half a tick from the server's, no lean (old formula stopped ahead)", () => {
  const fresh = loopStats("new", "exact");
  const old = loopStats("old", "exact");
  // ครึ่งจังหวะที่ 220 px/s = 5.5 px · หนึ่งจังหวะ = 11 px
  assert.ok(fresh.median <= 3.5 && fresh.p95 <= 7.5 && fresh.max <= 11, `new: ${show(fresh)}`);
  assert.ok(Math.abs(fresh.mean) <= 1, `new is not biased: ${show(fresh)}`);
  assert.ok(old.mean >= 4 && old.p95 >= 12, `old formula really was ahead (documents the bug): ${show(old)}`);
  // ไม่ถอยหลังตอนเริ่มเดิน และส่วนแก้ต่อเฟรมเล็ก (ไม่เห็นเป็นกระตุก)
  assert.ok(fresh.worstBackStep <= 0.01, `new: ${show(fresh)}`);
  assert.ok(fresh.worstCorrection <= 2, `new: ${show(fresh)}`);
});

test("coarse Windows timer server (62.5 ms fires, double steps): still unbiased; the spread is the server's own tick", () => {
  const fresh = loopStats("new", "windows");
  const old = loopStats("old", "windows");
  assert.ok(Math.abs(fresh.mean) <= 1.5, `new: ${show(fresh)}`);
  assert.ok(fresh.median <= 5 && fresh.p95 <= 12 && fresh.max <= 16, `new: ${show(fresh)}`);
  assert.ok(fresh.p95 < old.p95 && old.mean >= 4, `new ${show(fresh)} · old ${show(old)}`);
  assert.ok(fresh.worstBackStep <= 0.01, `new: ${show(fresh)}`);
  assert.ok(fresh.worstCorrection <= 3, `new: ${show(fresh)}`);
});

// รอบ 13: e2e ข้อ 14 ไม่ผ่านบางรอบตอนเครื่องหนัก (ทีม ค บน main: มากสุด 16.3 px เอียง -6.0 px)
// เหตุ: เฟรมของเบราว์เซอร์ค้าง · delta ที่ Phaser เกลี่ยนับเวลาค้างเข้ามาช้า และเฟรมที่ปล่อยปุ่มค้าง
// ตัวเราจึงหยุดสั้นกว่าเซิร์ฟเวอร์ (เซิร์ฟเวอร์เดินตามเวลาจริง) แล้วเลื่อนไปข้างหน้าตาม
function hitchStats(own: "smoothed" | "real") {
  const gaps: number[] = [];
  const signed: number[] = [];
  let worstBackStep = 0;
  let seed = 501;
  for (const owd of [0.5, 20]) {
    for (const patchDelay of [2, 27, 45]) {
      for (const fps of [60, 144]) {
        const r = runLoop({ formula: "new", server: "windows", owd, patchDelay, fps, seed: seed++, hitch: { p: 0.01 * (60 / fps), min: 30, max: 110 }, own });
        gaps.push(...r.gaps);
        signed.push(...r.signed);
        worstBackStep = Math.max(worstBackStep, r.worstBackStep);
      }
    }
  }
  const mean = signed.reduce((a, b) => a + b, 0) / signed.length;
  return { n: gaps.length, median: quantile(gaps, 0.5), p95: quantile(gaps, 0.95), max: Math.max(...gaps), mean, worstBackStep, worstCorrection: 0 };
}

// จำลองบนเครื่องนี้ (288 ครั้ง เฟรมค้าง 30-110 ms ราว 1% ของเฟรม): เวลาเกลี่ย ค่ากลาง 4.3 p95 13.9 สูงสุด 27.0
// เวลาจริง + ชดเชยเฟรมปล่อยปุ่ม 4.1 / 10.9 / 14.7 (ใกล้กับไม่มีเฟรมค้าง 4.0 / 10.7 / 13.5)
test("browser hitches: walking on real frame time + release credit keeps stops near the server (smoothed delta let one stop land 20+ px off)", () => {
  const fresh = hitchStats("real");
  const old = hitchStats("smoothed");
  // (G2.29) ระยะคลาดมาจากเวลาที่คลาด × ความเร็วเดิน: เพดาน 12 และ 16 px ตั้งไว้ที่ 220 px/s
  const pace = PLAYER.walkSpeed / 220;
  assert.ok(fresh.p95 <= 12 * pace && fresh.max <= 16 * pace, `real: ${show(fresh)}`);
  assert.ok(Math.abs(fresh.mean) <= 1.5, `real is not biased: ${show(fresh)}`);
  assert.ok(fresh.worstBackStep <= 0.01, `real: no backward step when starting: ${show(fresh)}`);
  assert.ok(old.max >= 20 && fresh.max < old.max && fresh.p95 < old.p95, `documents the cause: smoothed ${show(old)} · real ${show(fresh)}`);
});

test("own step time: real time between frames; first frame or a gap over 250 ms (tab switch) falls back to Phaser's delta", () => {
  assert.equal(ownStepMs(1_000, undefined, 16.7), 16.7);
  assert.equal(ownStepMs(1_000, 983.3, 16.7), 1_000 - 983.3);
  assert.equal(ownStepMs(1_000, 900, 25), 100);
  assert.equal(ownStepMs(1_000, 700, 25), 25);
  assert.equal(ownStepMs(1_000, 1_010, 25), 25);
});

test("release credit: only the part of the release frame longer than a usual frame, at most 200 ms", () => {
  assert.equal(releaseCreditMs(16.7, 16.7), 0);
  assert.equal(releaseCreditMs(15, 16.7), 0);
  assert.ok(Math.abs(releaseCreditMs(100, 25) - 75) < 1e-9);
  assert.equal(releaseCreditMs(400, 16.7), 200);
  assert.equal(releaseCreditMs(Number.NaN, 16.7), 0);
});
