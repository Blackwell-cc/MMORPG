// ภาพท่าพุ่ง V82 (ลูกทีม ง รอบ 11): ทางต่อคนต่อครั้ง เวลาเริ่มจาก dashUntil − DASH.durationMs และกติกาทิ้งทาง
// เซิร์ฟเวอร์จำลองทำตาม packages/server/src/rooms/dash.ts (DashMotor): ตำแหน่งตามเวลาผ่าน moveBody ทีละจังหวะ
// จังหวะห้องบนเครื่อง Windows ราว 62.5 ms ส่งสถานะทุก 50 ms (ตามที่วัดในรอบ 10)
import { test } from "node:test";
import assert from "node:assert/strict";
import { DASH } from "@upclass/shared/data/dash.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { compileCollision, emptyCollisionWorld, isBlocked, moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { DashTrails, RoomBufferClock, roomToBufferTime } from "../src/logic/dash-trail.ts";
import { SnapshotBuffer } from "../src/logic/interpolation.ts";
import { durationS, paintDash } from "../src/art/world/codex/dash-v82/paint-dash.mjs";
import type { Vec2 } from "../src/logic/input.ts";

const SHOW = durationS * 1000;
const DELAY = 100; // TUNING.interpDelayMs
const R = PLAYER.bodyRadius;
const FRAME = 1000 / 60;
const LEAD_PX = 10;
const newTrails = () => new DashTrails({ showMs: SHOW, moveMs: DASH.durationMs, maxLengthPx: DASH.distance + LEAD_PX });
const near = (a: Vec2 | undefined, b: Vec2, what: string) =>
  assert.ok(a && Math.hypot(a.x - b.x, a.y - b.y) < 1e-6, `${what}: (${a?.x}, ${a?.y}) ≠ (${b.x}, ${b.y})`);

const MEADOW = compileCollision(MEADOW_01);
const WATER = compileCollision({ ...MEADOW_01, props: MEADOW_01.props.filter((p) => /^stream/.test(p.id)) });
/** ตัวอย่างริมธารของ Codex (previews/dash-v82/samples.mjs): ฝั่งซ้ายพุ่งขวา ฝั่งขวาพุ่งซ้าย */
const BANKS = [
  { name: "ฝั่งซ้ายพุ่งขวา", from: { x: 4380, y: 2070 }, dir: { x: 1, y: 0 } },
  { name: "ฝั่งขวาพุ่งซ้าย", from: { x: 4798, y: 2070 }, dir: { x: -1, y: 0 } },
];

/**
 * ทางทับน้ำกี่จุด: จุดกลางทาง (ตำแหน่งจริงที่ไปถึง) ต้องห่างน้ำเท่าตัวคน (R − 1)
 * จุดแรก/สุดท้ายของทางคนอื่นเป็นตำแหน่งที่วาดตอนนั้น (อยู่บนเส้นระหว่างตำแหน่งจริง) จึงใช้เกณฑ์เดียวกับเส้น
 * เส้นระหว่างจุด (ทุก 0.5 px) ต้องห่างน้ำอย่างน้อยครึ่งตัว (R / 2): ตอนไถลตามริมโค้ง เส้นตรงระหว่างสองจุดตัดโค้งเข้าไปบ้าง
 * วัดจากขอบชนจริงทุกจังหวะห้อง 0–62 ms: ทางตัวเรา (ทีละเฟรม) ห่างน้อยสุด 14.2 px · ทางคนอื่น (ทีละจังหวะห้อง) 12.0 px
 * ตัวในจอก็เลื่อนตามเส้นเดียวกันนี้ (ภาพเท่ากับที่ตัววาดอยู่) เท้าไม่เคยลงน้ำ
 */
function crossesWater(path: readonly Vec2[]): number {
  let bad = 0;
  for (let i = 0; i < path.length; i++) {
    const a = path[i]!;
    const inner = i > 0 && i < path.length - 1;
    if (isBlocked(WATER, a.x, a.y, inner ? R - 1 : R / 2)) bad++;
    const b = path[i + 1];
    if (!b) continue;
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
    for (let k = 1; k < n; k++) if (isBlocked(WATER, a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, R / 2)) bad++;
  }
  return bad;
}

/**
 * ห้องจำลอง: ผู้เล่นยืนที่ from แล้วพุ่งตอนเวลาห้อง startRoom · คืนสถานะที่เครื่องได้รับทีละชุด (ส่งทุก 50 ms)
 * รับช้ากว่าเวลาห้อง oneWayMs (เวลาเครื่อง = เวลาห้อง + oneWayMs)
 */
function roomRun(world: CollisionWorld, from: Vec2, dir: Vec2, startRoom: number, endRoom: number, tickMs = 62.5, oneWayMs = 40, patchPhase = 0, walkAfter = false) {
  let p = { ...from };
  let planned = 0;
  let active = false;
  let tickAt = 0;
  const patches: Array<{ recv: number; serverTime: number; x: number; y: number; dashUntil: number }> = [];
  let serverTime = 0;
  let dashUntil = 0;
  for (let t = 0; t <= endRoom; t += 1) {
    if (!active && dashUntil === 0 && t >= startRoom) {
      active = true;
      dashUntil = t + DASH.durationMs;
    }
    if (t >= tickAt) {
      tickAt += tickMs;
      serverTime = t;
      if (active) {
        const k = Math.min(1, (t - (dashUntil - DASH.durationMs)) / DASH.durationMs);
        const want = DASH.distance * k;
        if (want > planned) {
          p = moveBody(world, p.x, p.y, dir.x * (want - planned), dir.y * (want - planned), R);
          planned = want;
        }
        if (k >= 1) active = false;
      } else if (walkAfter && dashUntil > 0 && t > dashUntil) {
        // เดินต่อทางเดิมหลังพุ่ง (ห้องเดินอีกครั้งจังหวะถัดจากที่พุ่งจบ) 220 px/s
        p = moveBody(world, p.x, p.y, dir.x * 220 * (tickMs / 1000), dir.y * 220 * (tickMs / 1000), R);
      }
    }
    if (t % 50 === patchPhase) patches.push({ recv: t + oneWayMs, serverTime, x: p.x, y: p.y, dashUntil });
  }
  return { patches, end: p };
}

/** ฝั่งคนดู: เฟรมละ ~16.7 ms รับสถานะ (FieldScene.feedRemote / stepDashTrails) วาดย้อนหลัง DELAY · คืนทุกเฟรม */
function watchRemote(patches: ReturnType<typeof roomRun>["patches"], untilLocal: number, firstFrameAt = 0, stalls: Array<[number, number]> = []) {
  const buffer = new SnapshotBuffer({ nominalIntervalMs: 50 });
  const trails = newTrails();
  const clock = new RoomBufferClock();
  const frames: Array<{ now: number; shown: Vec2; view: ReturnType<DashTrails["view"]> }> = [];
  let i = 0;
  let last: { x: number; y: number } | undefined;
  let serverTime = 0;
  let dashUntil = 0;
  for (let now = firstFrameAt; now <= untilLocal; now += FRAME) {
    // เฟรมสะดุด (เช่นถ่ายภาพหน้าจอ GC): ไม่มีเฟรมในช่วงนี้ ข้อมูลที่มาระหว่างนั้นถูกเห็นทีเดียวตอนเฟรมถัดไป
    if (stalls.some(([a, b]) => now > a && now < b)) continue;
    while (i < patches.length && patches[i]!.recv <= now) {
      const s = patches[i++]!;
      serverTime = s.serverTime;
      dashUntil = s.dashUntil;
      if (!last) buffer.reset(now, s.x, s.y);
      else if (s.x !== last.x || s.y !== last.y) buffer.push(now, s.x, s.y);
      last = { x: s.x, y: s.y };
    }
    if (!last) continue;
    clock.observe(serverTime, now);
    const change = trails.noteDashUntil("a", dashUntil);
    if (change === "new") trails.startRemote("a", dashUntil, serverTime, now, DELAY, clock);
    if (change === "stop") trails.drop("a");
    trails.noteRoomTime("a", serverTime, now);
    trails.recordRemote("a", now, DELAY, (f, t) => buffer.between(f, t));
    frames.push({ now, shown: buffer.sample(now - DELAY)!, view: trails.view("a", now) });
  }
  return { frames, trails, buffer };
}

/** ฝั่งตัวเรา: กดตอน pressAt แล้วเลื่อนตามทิศพุ่งด้วยความเร็วพุ่งผ่าน moveBody ทุกเฟรม (แบบ stepSelf) */
function ownRun(world: CollisionWorld, from: Vec2, dir: Vec2, pressAt: number, untilLocal: number) {
  const trails = newTrails();
  let p = { ...from };
  const frames: Array<{ now: number; pos: Vec2; view: ReturnType<DashTrails["view"]> }> = [];
  let started = false;
  for (let now = 0; now <= untilLocal; now += FRAME) {
    if (started) {
      const from0 = now - FRAME;
      const dashMs = Math.max(0, Math.min(now, pressAt + DASH.durationMs) - Math.max(from0, pressAt));
      const step = (DASH.distance / DASH.durationMs) * dashMs;
      if (step > 0) p = moveBody(world, p.x, p.y, dir.x * step, dir.y * step, R);
    }
    trails.recordOwn("me", now, p.x, p.y);
    if (!started && now >= pressAt) {
      // กดในเฟรมนี้หลังวางตัว (handleCombatInput มาหลัง syncPlayers) เริ่มที่ตำแหน่งตอนกด
      trails.startOwn("me", now, p.x, p.y);
      started = true;
    }
    frames.push({ now, pos: { ...p }, view: trails.view("me", now) });
  }
  return { frames, trails, end: p };
}

// ---------- เวลาเริ่ม ----------

test("เวลาห้อง → เวลาในบัฟเฟอร์: ตำแหน่งชุดที่มี serverTime T ประทับเวลาเฟรมที่เห็น", () => {
  assert.equal(roomToBufferTime(1000, 1040, 5000), 4960);
  // ชุดสถานะออกก่อนเวลาเริ่มพุ่ง (คำขอถึงระหว่างจังหวะ): เวลาเริ่มอยู่หลังเฟรมนี้
  assert.equal(roomToBufferTime(1050, 1040, 5000), 5010);
});

test("dashUntil: เห็นครั้งแรก = ใหม่ · เท่าเดิม = เดิม · มากขึ้น = ครั้งใหม่ · น้อยลง = เซิร์ฟเวอร์หยุดกลางทาง", () => {
  const tr = newTrails();
  assert.equal(tr.noteDashUntil("a", 0), "same");
  assert.equal(tr.noteDashUntil("a", 1180), "new");
  assert.equal(tr.noteDashUntil("a", 1180), "same");
  assert.equal(tr.noteDashUntil("a", 1100), "stop");
  assert.equal(tr.noteDashUntil("a", 4500), "new");
  assert.equal(tr.noteDashUntil("a", 0), "stop");
  assert.equal(tr.noteDashUntil("b", 900), "new", "เข้ามาเห็นคนที่พุ่งไปแล้ว: อายุจริงตัดสินว่ายังแสดงไหม");
});

test("คนอื่นพุ่งบนพื้นโล่ง: ภาพเริ่มตรงกับตอนที่ตัวในจอเริ่มเคลื่อน ทางเริ่มที่จุดยืนและจบที่จุดจบจริง", () => {
  const world = emptyCollisionWorld(4000, 4000);
  for (const phase of [0, 13, 31, 47, 61]) {
    const { patches, end } = roomRun(world, { x: 1000, y: 1000 }, { x: 1, y: 0 }, 500 + phase, 1400);
    const { frames } = watchRemote(patches, 1700);
    const shown = frames.filter((f) => f.view);
    assert.ok(shown.length >= 18, `เฟรมที่มีภาพ ${shown.length} (phase ${phase})`);
    const startAt = shown[0]!.view!.startAt;
    // ตัวในจอเริ่มออกจากจุดยืนเมื่อไร (เวลาเครื่อง)
    // ห้องเดินจังหวะ 62.5 ms ส่งสถานะทุก 50 ms และบัฟเฟอร์ใส่จุดยืนไว้ก่อนหนึ่งช่วง ตัวในจอจึงออกตัวคลาดได้ราวหนึ่งเฟรม + 3/4 จังหวะ
    const leave = frames.find((f) => f.shown.x > 1000.5)!.now;
    assert.ok(Math.abs(leave - startAt) <= 60, `ตัวเริ่มเคลื่อน ${leave.toFixed(0)} ภาพเริ่ม ${startAt.toFixed(0)} (phase ${phase})`);
    // ตัวในจอหยุดตอนไหน เทียบกับตอนที่ภาพเริ่มจาง (startAt + moveS)
    const stop = frames.find((f) => f.shown.x >= end.x)!.now;
    assert.ok(Math.abs(stop - (startAt + DASH.durationMs)) <= 50, `ตัวหยุด ${stop.toFixed(0)} ภาพเริ่มจาง ${(startAt + DASH.durationMs).toFixed(0)} (phase ${phase})`);
    for (const f of shown) {
      const path = f.view!.path;
      // จุดแรก = ตัวในจอตอนภาพเริ่ม (เวลาแปลงคลาดได้ราวหนึ่งเฟรม จึงอาจเลยจุดยืนไปไม่กี่พิกเซลตามทางพุ่ง)
      assert.ok(path[0]!.y === 1000 && path[0]!.x >= 1000 && path[0]!.x - 1000 <= 10, `จุดแรก (${path[0]!.x}, ${path[0]!.y}) phase ${phase}`);
      // ไม่มีจุดในอนาคต: ปลายทางไม่เกินตัวที่วาดอยู่
      assert.ok(path[path.length - 1]!.x <= f.shown.x + 1e-9, `ปลายทาง ${path[path.length - 1]!.x} ตัวในจอ ${f.shown.x}`);
      assert.ok(f.now - f.view!.startAt < SHOW);
    }
    const last = shown[shown.length - 1]!.view!.path;
    near(last[last.length - 1], end, "ปลายทาง = จุดจบจริง");
    near(end, { x: 1000 + DASH.distance, y: 1000 }, "พื้นโล่งไปครบระยะ");
    // ภาพจบแล้วทิ้ง
    assert.equal(frames[frames.length - 1]!.view, null);
  }
});

test("คนอื่น: ตำแหน่งสุดท้ายของการพุ่งมาช้ากว่าเวลาจบพุ่งได้ถึงหนึ่งจังหวะห้อง + หนึ่งชุดสถานะ ทางยังจบที่จุดจบจริง", () => {
  const world = emptyCollisionWorld(4000, 4000);
  for (const patchPhase of [0, 12, 25, 37, 49]) {
    for (const phase of [0, 20, 40, 61]) {
      const { patches, end } = roomRun(world, { x: 1000, y: 1000 }, { x: 1, y: 0 }, 500 + phase, 1400, 62.5, 40, patchPhase);
      const views = watchRemote(patches, 1700).frames.filter((f) => f.view);
      const last = views.at(-1)!.view!.path;
      near(last[last.length - 1], end, `ปลายทาง (ชุดสถานะ +${patchPhase} จังหวะพุ่ง +${phase})`);
    }
  }
});

const STALLS: Array<[number, number]> = [[640, 780], [700, 860], [560, 760], [600, 650]];

test("คนอื่น: หน้าต่างที่ดูสะดุด 100–200 ms ตอนตำแหน่งสุดท้ายมาถึง (วัดจริงรอบ 11) ทางยังจบที่จุดจบจริง", () => {
  const world = emptyCollisionWorld(4000, 4000);
  for (const stall of STALLS) {
    for (const phase of [0, 30, 61]) {
      const { patches, end } = roomRun(world, { x: 1000, y: 1000 }, { x: 1, y: 0 }, 500 + phase, 1500);
      const last = watchRemote(patches, 1900, 0, [stall]).frames.filter((f) => f.view).at(-1)!.view!.path;
      near(last[last.length - 1], end, `ปลายทาง (สะดุด ${stall} phase ${phase})`);
    }
  }
});

test("คนอื่นเดินต่อทันทีหลังพุ่ง + หน้าต่างที่ดูสะดุดตอนพุ่งจบ: ปลายทางเลยจุดจบพุ่งได้ไม่เกินที่เผื่อไว้ (10 px)", () => {
  const world = emptyCollisionWorld(4000, 4000);
  const want = 1000 + DASH.distance;
  for (const stall of STALLS) {
    for (const phase of [0, 30, 61]) {
      const { patches, end } = roomRun(world, { x: 1000, y: 1000 }, { x: 1, y: 0 }, 500 + phase, 1500, 62.5, 40, 0, true);
      assert.ok(end.x - want > 20, "ตัวอย่างนี้ต้องเดินต่อหลังพุ่ง");
      const last = watchRemote(patches, 1900, 0, [stall]).frames.filter((f) => f.view).at(-1)!.view!.path;
      const tip = last[last.length - 1]!;
      assert.ok(tip.x >= want - 1 && tip.x <= want + LEAD_PX + 1e-6 && tip.y === 1000, `ปลายทาง ${tip.x} (สะดุด ${stall} phase ${phase})`);
    }
  }
});

test("คนอื่นเดินต่อทันทีหลังพุ่ง: เส้นลมไม่ยาวเกินระยะพุ่ง (ตัดที่ 180 px)", () => {
  const world = emptyCollisionWorld(4000, 4000);
  for (const phase of [0, 30, 61]) {
    const { patches } = roomRun(world, { x: 1000, y: 1000 }, { x: 1, y: 0 }, 500 + phase, 1400, 62.5, 40, 0, true);
    const last = watchRemote(patches, 1700).frames.filter((f) => f.view).at(-1)!.view!.path;
    const end = last[last.length - 1]!;
    let length = 0;
    for (let i = 1; i < last.length; i++) length += Math.hypot(last[i]!.x - last[i - 1]!.x, last[i]!.y - last[i - 1]!.y);
    // ทางยาวไม่เกินระยะพุ่ง (จุดแรกอาจเลยจุดยืนไปไม่กี่พิกเซล ปลายทางจึงเลยจุดจบพุ่งได้เท่านั้น) และไม่หยุดก่อนจุดจบพุ่ง
    assert.ok(length <= DASH.distance + 0.5 + 1e-9, `ทางยาว ${length} (phase ${phase})`);
    assert.ok(end.x >= 1000 + DASH.distance - 1 && end.x <= 1000 + DASH.distance + 10, `ปลายทาง ${end.x} (phase ${phase})`);
  }
});

test("คนอื่น: ข้อมูลมาช้า (แท็บถูกพัก) แสดงเฟรมตามอายุจริง · ช้าเกินเวลาภาพไม่แสดงเลย", () => {
  const world = emptyCollisionWorld(4000, 4000);
  const { patches } = roomRun(world, { x: 1000, y: 1000 }, { x: 0, y: 1 }, 500, 1400);
  // เริ่มเฟรมแรกช้า: ได้ชุดสถานะครั้งแรกตอนพุ่งไปแล้ว 150 ms ในเวลาห้อง (ข้อมูลกองรอ)
  const late = watchRemote(patches, 1800, 500 + 40 + 150);
  const first = late.frames.find((f) => f.view)!;
  const age = first.now - first.view!.startAt;
  assert.ok(age > 0 && age < SHOW, `อายุตอนเห็นครั้งแรก ${age.toFixed(0)}`);
  // เวลาเริ่มยังผูกกับเวลาห้องที่เริ่มพุ่ง: ช้าแค่ไหนก็ไม่เลื่อนให้ภาพเริ่มใหม่ที่ t = 0
  const onTime = watchRemote(patches, 1800).frames.find((f) => f.view)!.view!.startAt;
  assert.ok(Math.abs(first.view!.startAt - onTime) < 60, `${first.view!.startAt} vs ${onTime}`);
  // เข้ามาเห็นหลังพุ่งไปแล้ว 600 ms: ไม่มีภาพ
  const tooLate = watchRemote(patches, 2400, 500 + 40 + 600);
  assert.equal(tooLate.frames.filter((f) => f.view).length, 0);
});

// ---------- ทางตัวเรา ----------

test("ตัวเรา: ทางเริ่มที่จุดกด เก็บตำแหน่งที่วาดทุกเฟรมถึงท้ายช่วงพุ่ง ไม่เก็บการเดินต่อ", () => {
  const trails = newTrails();
  trails.startOwn("me", 1000, 50, 50);
  assert.equal(trails.view("me", 1000), null, "จุดเดียวยังไม่วาด");
  for (let k = 1; k <= 12; k++) trails.recordOwn("me", 1000 + k * FRAME, 50 + k * 16.67, 50);
  const v = trails.view("me", 1200)!;
  assert.equal(v.startAt, 1000);
  assert.deepEqual(v.path[0], { x: 50, y: 50 });
  const n = v.path.length;
  // หลังพุ่ง + หยุดเดิน (180 + 50 ms) เดินต่อแล้วไม่เพิ่มทาง
  trails.recordOwn("me", 1240, 400, 50);
  assert.equal(trails.view("me", 1250)!.path.length, n);
  // ก่อนเวลาเริ่มก็ไม่เพิ่ม
  trails.startOwn("me", 2000, 0, 0);
  trails.recordOwn("me", 1990, 5, 5);
  trails.recordOwn("me", 2010, 0, 0); // ยืนที่เดิม (ชน) ไม่มีจุดใหม่
  assert.equal(trails.view("me", 2010), null);
  // ครบเวลาภาพแล้วทิ้ง
  assert.equal(trails.view("me", 2000 + SHOW), null);
  assert.equal(trails.size, 0);
});

test("ตัวเรา: ก้าวเดียวไกลผิดปกติ (วาร์ป/ดึงตำแหน่ง) เลิกเก็บทาง ภาพยังจางต่อด้วยทางเดิม", () => {
  const trails = newTrails();
  trails.startOwn("me", 0, 0, 0);
  trails.recordOwn("me", 17, 17, 0);
  trails.recordOwn("me", 34, 34, 0);
  trails.recordOwn("me", 51, 900, 0);
  trails.recordOwn("me", 68, 68, 0);
  assert.deepEqual(trails.view("me", 100)!.path, [{ x: 0, y: 0 }, { x: 17, y: 0 }, { x: 34, y: 0 }]);
});

// ---------- ริมธาร (ขอบชนจริงของ meadow-01) ----------

for (const bank of BANKS) {
  test(`พุ่งเข้าน้ำ ${bank.name}: ทางหยุดที่ริมน้ำ ไม่ทับน้ำ ทั้งภาพตัวเราและที่คนอื่นเห็น`, () => {
    // ตัวเรา
    const own = ownRun(MEADOW, bank.from, bank.dir, 200, 900);
    const ownLast = own.frames.filter((f) => f.view).at(-1)!.view!.path;
    assert.equal(crossesWater(ownLast), 0, "ทางตัวเราทับน้ำ");
    near(ownLast[ownLast.length - 1], own.end, "ปลายทางตัวเรา = จุดจบ");
    const ownTravel = Math.hypot(own.end.x - bank.from.x, own.end.y - bank.from.y);
    assert.ok(ownTravel > 70 && ownTravel < DASH.distance - 20, `ไป ${ownTravel.toFixed(1)} px`);
    // ชนแล้วไม่เพิ่มจุด: จุดสุดท้ายเกิดก่อนพุ่งจบ แล้วคงไว้จนจาง
    const settled = own.frames.filter((f) => f.view && f.now > 200 + DASH.durationMs + 60);
    assert.ok(settled.length > 5);
    for (const f of settled) assert.equal(f.view!.path.length, ownLast.length);
    // คนอื่นเห็น (จังหวะห้องต่าง ๆ)
    for (const phase of [0, 20, 45]) {
      const { patches, end } = roomRun(MEADOW, bank.from, bank.dir, 300 + phase, 1200);
      const { frames } = watchRemote(patches, 1600);
      const views = frames.filter((f) => f.view);
      assert.ok(views.length > 10, `${views.length} เฟรม`);
      for (const f of views) assert.equal(crossesWater(f.view!.path), 0, `ทางคนอื่นทับน้ำ (phase ${phase})`);
      const last = views.at(-1)!.view!.path;
      near(last[last.length - 1], end, "ปลายทางที่คนอื่นเห็น = จุดจบจริง");
      assert.ok(isBlocked(WATER, end.x + bank.dir.x * 3, end.y, R), "จุดจบติดริมน้ำ");
    }
  });
}

test("ไถลตามขอบ: ทางมีจุดเลี้ยวตามตำแหน่งจริง (ไม่ลากเส้นตรงตัดมุม)", () => {
  // ฝั่งซ้ายพุ่งขวา ไถลลงตามริมโค้งราว 6 px (ขอบชนจริง)
  const bank = BANKS[0]!;
  const { patches, end } = roomRun(MEADOW, bank.from, bank.dir, 300, 1200);
  const { frames } = watchRemote(patches, 1600);
  const last = frames.filter((f) => f.view).at(-1)!.view!.path;
  assert.notEqual(end.y, bank.from.y, "ตัวอย่างนี้ต้องไถล");
  // จุดกลางทางทุกจุดเป็นตำแหน่งที่ห้องส่งมาจริง (จุดเลี้ยว) · จุดแรก/สุดท้ายเป็นตำแหน่งที่วาดตอนนั้น (อยู่บนเส้นระหว่างตำแหน่งจริง)
  const reals = patches.map((s) => ({ x: s.x, y: s.y }));
  const isReal = (p: Vec2) => reals.some((q) => q.x === p.x && q.y === p.y);
  const onRealLine = (p: Vec2) =>
    reals.some((a, i) => {
      const b = reals[i + 1];
      if (!b) return false;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len === 0) return Math.hypot(p.x - a.x, p.y - a.y) < 0.01;
      const u = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len);
      return u >= -1e-9 && u <= 1 + 1e-9 && Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / len < 0.01;
    });
  for (const p of last.slice(1, -1)) assert.ok(isReal(p), `จุด (${p.x}, ${p.y}) ไม่ใช่ตำแหน่งจริง`);
  assert.ok(onRealLine(last[0]!) && onRealLine(last[last.length - 1]!));
  // มีจุดเลี้ยว: ทิศของช่วงแรกกับช่วงสุดท้ายต่างกัน
  const dirOf = (a: Vec2, b: Vec2) => Math.atan2(b.y - a.y, b.x - a.x);
  assert.ok(last.length >= 3, `จุด ${last.length}`);
  assert.ok(Math.abs(dirOf(last[0]!, last[1]!) - dirOf(last[last.length - 2]!, last[last.length - 1]!)) > 0.05, "ไม่มีจุดเลี้ยว");
});

// ---------- ทิ้งทาง ----------

test("ทิ้งทาง: ล้ม/เซิร์ฟเวอร์หยุด (drop) ผู้เล่นออก (retain) ย้ายแมพ (clear)", () => {
  const trails = newTrails();
  trails.startOwn("me", 0, 0, 0);
  trails.recordOwn("me", 17, 20, 0);
  trails.noteDashUntil("a", 500);
  trails.startRemote("a", 500, 400, 1000, DELAY);
  trails.noteDashUntil("b", 500);
  trails.startRemote("b", 500, 400, 1000, DELAY);
  assert.equal(trails.size, 3);
  trails.drop("me");
  assert.equal(trails.view("me", 30), null);
  // b ออกจากห้อง: ลืมทั้งทางและ dashUntil (กลับมาใหม่ = เห็นครั้งแรก)
  trails.retain(new Set(["a"]));
  assert.equal(trails.size, 1);
  assert.equal(trails.noteDashUntil("b", 500), "new");
  assert.equal(trails.noteDashUntil("a", 500), "same");
  trails.clear();
  assert.equal(trails.size, 0);
  assert.equal(trails.noteDashUntil("a", 500), "new");
});

test("SnapshotBuffer.between: จุดเริ่ม ข้อมูลจริงในช่วง จุดจบ (ไม่เกินข้อมูลที่มี)", () => {
  const b = new SnapshotBuffer({ nominalIntervalMs: 50 });
  b.reset(0, 0, 0);
  b.push(50, 10, 0);
  b.push(100, 10, 10);
  b.push(150, 20, 10);
  assert.deepEqual(b.between(25, 125), [{ x: 5, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 15, y: 10 }]);
  assert.deepEqual(b.between(140, 500), [{ x: 18, y: 10 }, { x: 20, y: 10 }, { x: 20, y: 10 }]);
  assert.deepEqual(b.between(60, 60), [{ x: 10, y: 2 }]);
  assert.deepEqual(b.between(60, 50), []);
});

// ---------- ตัววาดของ Codex: โหมดลดเอฟเฟกต์ และฝุ่นในเมือง ----------

/** ผืนวาดปลอม: นับคำสั่งวาดและสีที่ใช้ */
function fakeCtx() {
  const fills: string[] = [];
  let calls = 0;
  const target: Record<string, unknown> = { globalAlpha: 1 };
  const ctx = new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k as string];
      return () => {
        calls++;
      };
    },
    set(t, k, v) {
      if (k === "fillStyle") fills.push(String(v));
      t[k as string] = v;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, fills, calls: () => calls };
}

test("ตัววาด: ทุ่งมีใบไม้ · ในเมืองไม่มีใบไม้ · ลดเอฟเฟกต์ไม่มีเศษ ใบไม้ หรือเส้นเสริม · นอกเวลาไม่วาด", () => {
  const path = [{ x: 0, y: 0 }, { x: 120, y: 0 }];
  const LEAF = "#6d8c49";
  const GRAIN = "#92643a";
  const run = (town: boolean, calm: boolean, t = 0.12) => {
    const f = fakeCtx();
    paintDash(f.ctx, t, { path, moveS: DASH.durationMs / 1000, town }, calm);
    return f;
  };
  const meadow = run(false, false);
  assert.ok(meadow.fills.includes(LEAF) && meadow.fills.includes(GRAIN));
  const town = run(true, false);
  assert.ok(!town.fills.includes(LEAF) && town.fills.includes(GRAIN));
  const calm = run(false, true);
  assert.ok(!calm.fills.includes(LEAF) && !calm.fills.includes(GRAIN));
  assert.ok(calm.calls() < meadow.calls() / 2, `calm ${calm.calls()} ปกติ ${meadow.calls()}`);
  assert.equal(run(false, false, 0).calls(), 0);
  assert.equal(run(false, false, durationS).calls(), 0);
});
