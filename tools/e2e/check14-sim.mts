// จำลอง e2e ข้อ 14 (หยุดเดินแล้วไม่ไถลกลับ) ตอนเครื่องหนัก (ลูกทีม ง รอบ 13 · 13 ธันวาคม 2026)
// ตอบคำถาม: ข้อ 14 ไม่ผ่านเองได้ไหมตอนเครื่องหนัก · อะไรทำให้บางครั้งคลาดเกิน 16 px · วัดซ้ำทั้งชุดยังจับบั๊กเดิมได้ไหม
//
// เซิร์ฟเวอร์: แบบ setFixedTimestep ของ Colyseus (setInterval 50 ms = ราว 62.5 ms บน Windows · สะสมเวลา เดินทีละ 50 ms
//   ตามทันได้ไม่เกิน 5 ครั้ง) + รอบส่งสถานะอีกตัวจับเวลา (serverTime = เวลาตอนคำนวณครั้งล่าสุด)
// เครื่องเรา: LocalPredictor + ServerDelay ตัวเดียวกับเกม · delta แบบ Phaser (เฉลี่ย 10 เฟรม)
// ข้อ 14: เดินอุ่นเครื่อง 14 ครั้ง แล้ววัด 16 ครั้งแบบเดียวกับ e2e รอบ 13 (ปุ่ม 450/450/700/700/250/250 ms + เดินตามคลิก 2 ครั้ง ~200 px · สองรอบ)
//   ไม่ผ่าน = ค่ากลาง > 6 px หรือเอียงเฉลี่ยเกิน ±4 px หรือเกิน 16 px มากกว่า 1 ครั้ง หรือครั้งใดเกิน 27 px (16 + เซิร์ฟเวอร์ 1 ก้าว)
//   (e2e ไม่นับครั้งที่เซิร์ฟเวอร์ค้างเอง ตัวจำลองนี้นับทุกครั้ง จึงเข้มกว่า e2e เล็กน้อย)
//
// ใช้: node --import tsx tools/e2e/check14-sim.mts [จำนวนรอบ ค่าเริ่มต้น 200]
// ไม่เปิดเบราว์เซอร์ ไม่เขียนไฟล์ ไม่มีเสียง
import { PLAYER } from "../../packages/shared/src/data/player.ts";
import { emptyCollisionWorld, moveBody } from "../../packages/shared/src/rules/collision.ts";
import { normalize, type Vec2 } from "../../packages/client/src/logic/input.ts";
import { LocalPredictor } from "../../packages/client/src/logic/prediction.ts";
import { ownStepMs, releaseCreditMs, SERVER_DELAY_DEFAULTS, ServerDelay } from "../../packages/client/src/logic/server-delay.ts";

const TICK = 50;
const v = PLAYER.walkSpeed;
const R = PLAYER.bodyRadius;

interface Load { name: string; fireP: number; fireMax: number; stallP: number; stallMin: number; stallMax: number }
interface Cfg {
  /** smoothed = ก่อนรอบ 13 (delta ที่ Phaser เกลี่ย ไม่ชดเชยเฟรมปล่อยปุ่ม) · real = รอบ 13 · old = สูตรรอบ 9 ที่ไถลกลับ (lag = rtt + 50 ไม่มี lead) */
  game: "smoothed" | "real" | "old";
  /** บั๊กจำลอง: ตัวเรานำเซิร์ฟเวอร์เพิ่มอีกเท่านี้ ms */
  biasMs?: number;
  owd: number;
  fps: number;
  seed: number;
  load: Load;
}

function run(cfg: Cfg): Array<{ gap: number; along: number }> {
  let seed = cfg.seed;
  const rnd = () => ((seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648) / 2_147_483_648);
  const L = cfg.load;
  const world = emptyCollisionWorld(8_000, 8_000);
  const p = new LocalPredictor({ speed: v, bounds: world, collision: { world, radius: R }, snapDistance: 180, correctionRate: 8, historyMs: 1_500, deadZone: 1.5 });
  const delay = new ServerDelay(SERVER_DELAY_DEFAULTS(TICK));
  const OFFSET = 1_000_000;
  const srv = { x: 4_000, y: 4_000, move: { x: 0, y: 0 } as Vec2, time: 0 };
  p.reset(srv.x, srv.y, 0);
  const inbox: Array<{ at: number; dir: Vec2 }> = [];
  const outbox: Array<{ at: number; x: number; y: number; serverTime: number }> = [];
  // setInterval ตั้งครั้งถัดไปจากตอนที่ทำงานจริง · เครื่องหนัก = บางครั้งช้ากว่ากำหนด
  let nextFire = rnd() * 62.5;
  let nextPatch = rnd() * 62.5;
  let lastClock = nextFire;
  let acc = 0;
  const late = () => (rnd() < L.fireP ? rnd() * L.fireMax : 0);
  const step = () => {
    const u = normalize(srv.move);
    const q = moveBody(world, srv.x, srv.y, (u.x * v * TICK) / 1000, (u.y * v * TICK) / 1000, R);
    srv.x = q.x;
    srv.y = q.y;
  };
  const runServer = (until: number) => {
    while (Math.min(nextFire, nextPatch) <= until) {
      if (nextFire <= nextPatch) {
        const t = nextFire;
        inbox.sort((a, b) => a.at - b.at);
        while (inbox.length && inbox[0]!.at <= t) srv.move = inbox.shift()!.dir;
        acc += t - lastClock;
        lastClock = t;
        let ran = 0;
        while (acc >= TICK && ran < 5) {
          acc -= TICK;
          step();
          ran++;
        }
        if (ran === 5) acc = 0;
        srv.time = t;
        nextFire = t + 62.5 + late();
      } else {
        const t = nextPatch;
        outbox.push({ at: t + cfg.owd + rnd() * 2, x: srv.x, y: srv.y, serverTime: srv.time + OFFSET });
        nextPatch = t + 62.5 + late();
      }
    }
  };

  const DIRS: Vec2[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  const plan: Array<{ from: number; to: number; dir: Vec2; measure: boolean; done?: boolean }> = [];
  let t = 600;
  for (let i = 0; i < 14; i++) {
    const hold = 150 + rnd() * 1_050;
    plan.push({ from: t, to: t + hold, dir: DIRS[i % 4]!, measure: false });
    t += hold + 600 + rnd() * 300;
  }
  const d = { x: 1, y: 0 };
  const back = { x: -1, y: 0 };
  const set = [[d, 450], [back, 450], [d, 700], [back, 700], [d, 250], [back, 250], [d, 909], [back, 909]] as Array<[Vec2, number]>;
  for (const [dir, ms] of [...set, ...set]) {
    const from = t + rnd() * 4; // ปุ่มผ่าน CDP มาถึงช้ากันเล็กน้อย
    plan.push({ from, to: from + ms + rnd() * 4, dir, measure: true });
    t = from + ms + 1_100 + 300 + 60;
  }
  const end = t + 300;
  const walkAt = (now: number) => plan.find((w) => now >= w.from && now < w.to);

  const hist = new Array<number>(10).fill(1000 / cfg.fps);
  let hi = 0;
  const phaserDelta = (raw: number) => {
    hist[hi] = raw > 200 ? Math.min(hist[hi]!, 200) : raw;
    hi = (hi + 1) % hist.length;
    return hist.reduce((a, b) => a + b, 0) / hist.length;
  };
  const frame = 1000 / cfg.fps;
  const stops: Array<{ x: number; y: number; dir: Vec2; settleBy: number }> = [];
  const out: Array<{ gap: number; along: number }> = [];
  let last: Vec2 = { x: 0, y: 0 };
  let walkDir: Vec2 = { x: 0, y: 0 };
  let lastSt = Number.NaN;
  let lastSeen = { x: srv.x, y: srv.y };
  let prevAt: number | undefined;
  for (let now = frame; now <= end; now += frame + (rnd() < L.stallP ? L.stallMin + rnd() * (L.stallMax - L.stallMin) : 0)) {
    runServer(now);
    const raw = prevAt === undefined ? frame : now - prevAt;
    const delta = phaserDelta(raw);
    const stepMs = cfg.game === "real" ? ownStepMs(now, prevAt, delta) : delta;
    prevAt = now;
    const w = walkAt(now);
    const dir = w?.dir ?? { x: 0, y: 0 };
    if (dir.x !== last.x || dir.y !== last.y) {
      if (dir.x === 0 && dir.y === 0) {
        if (cfg.game === "real") {
          const credit = releaseCreditMs(raw, delta);
          if (credit > 0) p.step(walkDir, credit, now);
        }
        const m = plan.find((q) => q.measure && !q.done && now >= q.to && now - q.to < 400);
        if (m) {
          m.done = true;
          stops.push({ x: p.x, y: p.y, dir: normalize(last), settleBy: now + 1_100 });
        }
      }
      inbox.push({ at: now + cfg.owd, dir: { ...dir } });
      delay.sent(dir, now);
      last = dir;
    }
    p.step(dir, stepMs, now);
    if (dir.x !== 0 || dir.y !== 0) walkDir = dir;
    let s: (typeof outbox)[number] | undefined;
    outbox.sort((a, b) => a.at - b.at);
    while (outbox.length && outbox[0]!.at <= now) s = outbox.shift();
    if (s && (s.serverTime !== lastSt || s.x !== lastSeen.x || s.y !== lastSeen.y)) {
      lastSt = s.serverTime;
      lastSeen = { x: s.x, y: s.y };
      delay.observe(s.x, s.y, s.serverTime, now, 2 * cfg.owd);
      if (cfg.game === "old") p.reconcile(s.x, s.y, now, 2 * cfg.owd + TICK);
      else {
        const win = delay.window(delta);
        p.reconcile(s.x, s.y, now, win.lagMs, win.leadMs + (cfg.biasMs ?? 0));
      }
    }
    for (let i = 0; i < stops.length; ) {
      const st = stops[i]!;
      if (now < st.settleBy) {
        i++;
        continue;
      }
      stops.splice(i, 1);
      out.push({ gap: Math.hypot(srv.x - st.x, srv.y - st.y), along: (st.x - srv.x) * st.dir.x + (st.y - srv.y) * st.dir.y });
    }
  }
  return out;
}

function judge(s: Array<{ gap: number; along: number }>) {
  const gaps = s.map((x) => x.gap).sort((a, b) => a - b);
  const median = gaps[Math.floor((gaps.length - 1) / 2)]!;
  const worst = gaps[gaps.length - 1]!;
  const second = gaps[gaps.length - 2]!;
  const lean = s.reduce((n, x) => n + x.along, 0) / s.length;
  return { median, worst, lean, fail: s.length !== 16 || median > 6 || second > 16 || worst > 27 || Math.abs(lean) > 4 };
}

const LOADS: Load[] = [
  { name: "เครื่องว่าง", fireP: 0, fireMax: 0, stallP: 0, stallMin: 0, stallMax: 0 },
  { name: "เซิร์ฟเวอร์ช้าบ้าง", fireP: 0.2, fireMax: 60, stallP: 0, stallMin: 0, stallMax: 0 },
  { name: "เฟรมค้างบ้าง", fireP: 0, fireMax: 0, stallP: 0.01, stallMin: 30, stallMax: 100 },
  { name: "ทั้งสองอย่างเล็กน้อย", fireP: 0.1, fireMax: 40, stallP: 0.01, stallMin: 30, stallMax: 100 },
  { name: "เฟรมค้างบ่อย", fireP: 0, fireMax: 0, stallP: 0.04, stallMin: 30, stallMax: 140 },
];
const N = Number(process.argv[2] ?? 200);
const cfgOf = (i: number) => ({ owd: [1, 5, 20][i % 3]!, fps: [60, 60, 144][(i >> 1) % 3]! });
const pct = (n: number) => `${((100 * n) / N).toFixed(1)}%`.padStart(6);

console.log(`ข้อ 14 จำลอง ${N} รอบต่อแถว · ไม่ผ่าน = ชุดแรกไม่ผ่าน · ไม่ผ่านสองชุด = วัดใหม่ทั้งชุดแล้วยังไม่ผ่าน (แบบ e2e รอบ 13)`);
for (const game of ["smoothed", "real", "old"] as const) {
  const label = { smoothed: "เกมก่อนรอบ 13", real: "เกมรอบ 13", old: "สูตรรอบ 9 (บั๊กไถลกลับ)" }[game];
  for (const load of LOADS) {
    let fail = 0;
    let twice = 0;
    const worsts: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = judge(run({ game, ...cfgOf(i), seed: 1_000 + i * 7, load }));
      worsts.push(a.worst);
      if (!a.fail) continue;
      fail++;
      if (judge(run({ game, ...cfgOf(i), seed: 50_000 + i * 13, load })).fail) twice++;
    }
    worsts.sort((a, b) => a - b);
    console.log(`${label.padEnd(24)} ${load.name.padEnd(20)} ไม่ผ่าน ${pct(fail)} · ไม่ผ่านสองชุด ${pct(twice)} · มากสุดต่อรอบ: ค่ากลาง ${worsts[N >> 1]!.toFixed(1)} p95 ${worsts[Math.floor(N * 0.95)]!.toFixed(1)} px`);
  }
}
// บั๊กแบบเดิม (ตัวเรานำเซิร์ฟเวอร์) หลายขนาด บนเครื่องว่าง: วัดใหม่ทั้งชุดแล้วยังจับได้ไหม
for (const biasMs of [30, 45, 66]) {
  let fail = 0;
  let twice = 0;
  const medians: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = judge(run({ game: "real", biasMs, ...cfgOf(i), seed: 7_000 + i * 7, load: LOADS[0]! }));
    medians.push(a.median);
    if (!a.fail) continue;
    fail++;
    if (judge(run({ game: "real", biasMs, ...cfgOf(i), seed: 90_000 + i * 13, load: LOADS[0]! })).fail) twice++;
  }
  medians.sort((a, b) => a - b);
  console.log(`บั๊กนำ ${biasMs} ms (ค่ากลางของค่ากลาง ${medians[N >> 1]!.toFixed(1)} px) ไม่ผ่าน ${pct(fail)} · ไม่ผ่านสองชุด ${pct(twice)}`);
}
