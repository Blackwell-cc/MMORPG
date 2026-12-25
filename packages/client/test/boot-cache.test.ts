// (G18.86 แชมป์ ทีม H) รองเท้า Novice B จากภาพเก็บตามมุมงอ (src/art/world/boot-cache.ts)
// 1) โครงขาของ Codex: ข้อเท้าห่างเข่า 64 ตามแนวหน้าแข้งเสมอ · รูปรองเท้าในกรอบข้อเท้าขึ้นกับมุมงออย่างเดียว
// 2) ปัดมุมงอ 0.5° เลื่อนจุดรองเท้าไม่เกิน 0.4 หน่วยโครง · ยืนหายใจมุมงอคงที่
// 3) ภาพเก็บ: ครอบรองเท้าทั้งชิ้น เรียกใช้ซ้ำ เกินเพดานทิ้งภาพเก่า
// 4) noviceLayers ของ Codex เก็บขาของเราไว้และห่อ fitWaist ตามปกติ · ขาชุดอื่นไม่แตะ
// 5) โค้ดของ Codex ที่ไฟล์นี้ซ้ำหรือพึ่ง เปลี่ยนเมื่อไร เทสต์ตก (ตรวจ boot-cache.ts ใหม่แล้วจึงแก้ค่าในเทสต์)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { evaluate } from "../src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs";
import { locomotion, profiles, scale as GAIT_SCALE } from "../src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs";
import { rollPose } from "../src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs";
import type { LegChain, Rig } from "../src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
// @ts-expect-error ไฟล์ของ Codex ไม่มีชนิด
import { bootImage } from "../src/art/world/novice-item-fit.mjs";
import { noviceLayers } from "../src/art/world/novice-outfit.mjs";
import { NOVICE_LOOK } from "../src/art/world/novice-equipment-flags.mjs";
import { BOOT_DIAGONAL, BootCache, bendOf, bootBounds, cachedNoviceLayers, deviceBox, localLeg, SHIN, usesNoviceLegs, type BootCacheOptions } from "../src/art/world/boot-cache.ts";

const RAD = Math.PI / 180;
type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m: M, x: number, y: number) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });

/**
 * ctx ปลอม: จดภาพที่วาด และจุดของตาข่ายรองเท้า (มุมสามเหลี่ยมของแต่ละแถบ หลังแปลงพิกัด จาก transform ตอน drawImage)
 * ไม่ใช้จุดของเส้นตัด: triangle() ของ Codex ขยายเส้นตัดออก 0.65 px ตามมุมแหลม (ยาวได้หลายสิบ px) แต่ส่วนเกินอยู่นอกภาพต้นทาง จึงไม่มีพิกเซล
 */
function recorder(start: M = [1, 0, 0, 1, 0, 0], strips = 8) {
  let m: M = start;
  const stack: M[] = [];
  const points: Array<{ x: number; y: number }> = [];
  const log: string[] = [];
  let triangles = 0;
  const ctx = {
    save: () => void stack.push(m),
    restore: () => void (m = stack.pop() ?? m),
    translate: (x: number, y: number) => void (m = mul(m, [1, 0, 0, 1, x, y])),
    rotate: (a: number) => void (m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0])),
    scale: (x: number, y: number) => void (m = mul(m, [x, 0, 0, y, 0, 0])),
    transform: (a: number, b: number, c: number, d: number, e: number, f: number) => void (m = mul(m, [a, b, c, d, e, f])),
    setTransform: (a: number, b: number, c: number, d: number, e: number, f: number) => void (m = [a, b, c, d, e, f]),
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    clip: (p?: unknown) => void log.push(p ? "clip(path)" : "clip"),
    drawImage(img: { id?: string }) {
      log.push(`draw:${img?.id ?? "?"}`);
      if (img !== (IMG as unknown)) return;
      const w = IMG.naturalWidth, h = IMG.naturalHeight, s = triangles >> 1, a = (s / strips) * h, b = ((s + 1) / strips) * h;
      const src = triangles++ & 1 ? [[0, a], [w, b], [0, b]] : [[0, a], [w, a], [w, b]];
      for (const [x, y] of src) points.push(apply(m, x!, y!));
    },
    fillRect() {},
    stroke() {},
    fill() {},
    imageSmoothingQuality: "high",
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, points, log };
}

const IMG = { id: "boot", naturalWidth: 237, naturalHeight: 249, width: 237, height: 249 } as unknown as HTMLImageElement;

function poses(): Rig[] {
  const stride = profiles.jog.stride * GAIT_SCALE;
  return [
    ...Array.from({ length: 240 }, (_, i) => evaluate("idle", (i * 1000) / 60)),
    ...Array.from({ length: 120 }, (_, i) => locomotion("jog", (i / 60) * stride * 1.6)),
    ...Array.from({ length: 60 }, (_, i) => rollPose(i / 59).pose),
  ] as Rig[];
}

test("the boot's shape in the ankle frame depends only on the knee bend", () => {
  let worst = 0;
  for (const r of poses())
    for (const b of [r.near, r.far] as LegChain[]) {
      // ข้อเท้าห่างเข่า 64 ตามแนวหน้าแข้ง
      assert.ok(Math.abs(Math.hypot(b.ankle.x - b.knee.x, b.ankle.y - b.knee.y) - SHIN) < 1e-9);
      // วาดตรง (Codex) เทียบวาดขาในกรอบข้อเท้าที่มุมงอเดียวกันแล้วแปลงแบบแข็งกลับ
      const direct = recorder();
      bootImage(direct.ctx, b, IMG);
      const a = b.ankle.a * RAD;
      const local = recorder([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), b.ankle.x, b.ankle.y]);
      bootImage(local.ctx, localLeg(bendOf(b)), IMG);
      assert.equal(direct.points.length, local.points.length);
      direct.points.forEach((p, i) => (worst = Math.max(worst, Math.hypot(p.x - local.points[i]!.x, p.y - local.points[i]!.y))));
    }
  assert.ok(worst < 1e-9, `จุดต่างกันมากสุด ${worst}`);
});

test("standing never moves a boot in the rig: bend, ankle angle and ankle position stay the same for the whole idle loop", () => {
  const idle = Array.from({ length: 222 }, (_, i) => evaluate("idle", (i * 1000) / 60) as Rig);
  for (const side of ["near", "far"] as const) {
    const looks = new Set(idle.map((r) => [bendOf(r[side]), r[side].ankle.a, r[side].ankle.x, r[side].ankle.y].join("|")));
    assert.equal(looks.size, 1, side);
  }
});

test("the stored picture covers the whole bent boot", () => {
  for (let d = 40; d <= 170; d += 0.5) {
    const rec = recorder();
    bootImage(rec.ctx, localLeg(d), IMG);
    const b = bootBounds(d, undefined, 0);
    assert.equal(rec.points.length, 48);
    for (const p of rec.points) assert.ok(p.x >= b.x - 1e-9 && p.x <= b.x + b.w + 1e-9 && p.y >= b.y - 1e-9 && p.y <= b.y + b.h + 1e-9, `d ${d}: จุด (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) อยู่นอกกรอบ`);
  }
});

/** canvas หลักปลอม: จด transform ความเรียบภาพ และ drawImage */
function screen(start: M, extra: Record<string, unknown> = {}) {
  let m: M = start;
  const stack: Array<{ m: M; smooth: boolean; quality: string }> = [];
  const calls: Array<{ id: string; m: M; smooth: boolean; args: number[] }> = [];
  const ctx = {
    canvas: { width: 1366, height: 768 },
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    filter: "none",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: "low",
    save: () => void stack.push({ m, smooth: ctx.imageSmoothingEnabled, quality: ctx.imageSmoothingQuality }),
    restore() {
      const top = stack.pop()!;
      m = top.m;
      ctx.imageSmoothingEnabled = top.smooth;
      ctx.imageSmoothingQuality = top.quality;
    },
    setTransform: (a: number, b: number, c: number, d: number, e: number, f: number) => void (m = [a, b, c, d, e, f]),
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
    clearRect() {},
    beginPath() {},
    rect() {},
    clip() {},
    drawImage: (img: { id?: string }, ...args: number[]) => void calls.push({ id: img?.id ?? "?", m, smooth: ctx.imageSmoothingEnabled, args }),
    ...extra,
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, get m() { return m; } };
}

const OPTS: BootCacheOptions = { on: true, capMb: 8, tolerance: 1 / 64 };
/** BootCache ที่จดทุกครั้งที่ Codex วาด (ctx ไหน transform อะไร) · แผ่นรวมภาพปลอม */
function cacheWith(opts: BootCacheOptions = OPTS) {
  const painted: Array<{ on: string; m: M; smooth: boolean; quality: string; leg: LegChain }> = [];
  const atlas = screen([1, 0, 0, 1, 0, 0]);
  const sheets: Array<[number, number]> = [];
  const make = (w: number, h: number) => (sheets.push([w, h]), { id: "atlas", width: w, height: h, getContext: () => atlas.ctx }) as unknown as OffscreenCanvas;
  const paint = (c: CanvasRenderingContext2D, leg: LegChain) => {
    const t = c.getTransform();
    painted.push({ on: c === atlas.ctx ? "atlas" : "screen", m: [t.a, t.b, t.c, t.d, t.e, t.f], smooth: c.imageSmoothingEnabled, quality: c.imageSmoothingQuality, leg });
  };
  return { cache: new BootCache(opts, paint, make), painted, sheets };
}

// รองเท้าบนจอ: ซูม 1.5 dpr 1 × หน่วยโลก 1.23 × ขนาดโครง 0.228 · เศษพิกเซลไม่ลงตัว
const K = 1.5 * 1.23 * 0.228;
const STILL: M = [K, 0, 0, K, 683.37, 402.81];

test("a boot that stays put: drawn the old way once, then baked with the same transform shifted by whole pixels, then copied pixel for pixel", () => {
  const { cache, painted, sheets } = cacheWith();
  const leg = evaluate("idle", 0).near as LegChain;
  const view = screen(STILL);
  cache.draw(view.ctx, leg, IMG);
  assert.deepEqual(painted.map((p) => p.on), ["screen"], "เห็นครั้งแรก = วาดตรง");
  cache.draw(view.ctx, evaluate("idle", 400).near as LegChain, IMG);
  assert.deepEqual(painted.map((p) => p.on), ["screen", "atlas"], "ครั้งที่สอง = วาดลงแผ่นรวมภาพ");
  const bake = painted[1]!;
  // ขนาด มุม หัน เหมือนกันทุกค่า · เลื่อนเฉพาะจำนวนเต็ม (เศษพิกเซลเดิม) · ความเรียบภาพเดิม
  assert.deepEqual(bake.m.slice(0, 4), STILL.slice(0, 4));
  for (const i of [4, 5]) {
    const shift = bake.m[i]! - STILL[i]!;
    assert.ok(Math.abs(shift - Math.round(shift)) < 1e-9, `เลื่อน ${shift}`);
  }
  assert.equal(bake.smooth, true);
  assert.equal(bake.quality, "low");
  const box = deviceBox({ a: STILL[0], b: STILL[1], c: STILL[2], d: STILL[3], e: STILL[4], f: STILL[5] }, leg);
  // คัดลอกลงจอ: ไม่มี transform ไม่ปรับความเรียบ ตำแหน่งจำนวนเต็ม ขนาดเท่าเดิม
  const copy = view.calls.at(-1)!;
  assert.equal(copy.id, "atlas");
  assert.deepEqual(copy.m, [1, 0, 0, 1, 0, 0]);
  assert.equal(copy.smooth, false);
  assert.deepEqual(copy.args.slice(2), [box.w, box.h, box.x, box.y, box.w, box.h]);
  assert.ok(copy.args.every(Number.isInteger));
  // canvas หลักกลับสภาพเดิม
  assert.deepEqual(view.m, STILL);
  assert.equal(view.ctx.imageSmoothingEnabled, true);
  // เฟรมต่อไป: คัดลอกอย่างเดียว
  for (let i = 0; i < 10; i++) cache.draw(view.ctx, evaluate("idle", 500 + i * 16).near as LegChain, IMG);
  assert.equal(painted.length, 2);
  assert.deepEqual(cache.stats, { hits: 10, baked: 1, direct: 1, evicted: 0, rebuilt: 0 });
  assert.equal(sheets.length, 1);
  assert.ok(cache.bytes <= 8 * 2 ** 20);
});

test("anything that moves on screen is drawn the old way every frame: jog, roll, a moving camera, see-through, filters, a canvas that draws nothing", () => {
  const stride = profiles.jog.stride * GAIT_SCALE;
  const cases: Array<[string, (i: number) => { leg: LegChain; view: ReturnType<typeof screen> }]> = [
    ["jog", (i) => ({ leg: locomotion("jog", (i / 60) * stride * 1.6).near as LegChain, view: screen(STILL) })],
    ["camera", (i) => ({ leg: evaluate("idle", 0).far as LegChain, view: screen([K, 0, 0, K, 683.37 - i * 0.3, 402.81 + i * 0.07]) })],
    ["alpha", () => ({ leg: evaluate("idle", 0).near as LegChain, view: screen(STILL, { globalAlpha: 0.5 }) })],
    ["filter", () => ({ leg: evaluate("idle", 0).near as LegChain, view: screen(STILL, { filter: "brightness(2)" }) })],
    ["shadow", () => ({ leg: evaluate("idle", 0).near as LegChain, view: screen(STILL, { shadowBlur: 4 }) })],
    ["blend", () => ({ leg: evaluate("idle", 0).near as LegChain, view: screen(STILL, { globalCompositeOperation: "lighter" }) })],
    ["nothing", () => ({ leg: evaluate("idle", 0).near as LegChain, view: screen(STILL, { canvas: { width: 0, height: 0 } }) })],
  ];
  for (const [name, frame] of cases) {
    const { cache, painted } = cacheWith();
    for (let i = 0; i < 60; i++) {
      const { leg, view } = frame(i);
      cache.draw(view.ctx, leg, IMG);
    }
    assert.deepEqual(new Set(painted.map((p) => p.on)), new Set(["screen"]), name);
    assert.equal(painted.length, 60, name);
    assert.equal(cache.stats.hits + cache.stats.baked, 0, name);
  }
  // ม้วน: บางช่วงขาค้างท่าเดียวกันหลายเฟรม · เก็บภาพได้เฉพาะเฟรมที่ขาเหมือนเฟรมก่อนทุกค่า (ภาพเท่าวาดตรง)
  {
    const { cache, painted } = cacheWith();
    let prev = "";
    for (let i = 0; i < 60; i++) {
      const leg = rollPose(i / 59).pose.near as LegChain;
      const look = [bendOf(leg), leg.ankle.a, leg.ankle.x, leg.ankle.y].join("|");
      const n = painted.filter((p) => p.on === "screen").length;
      cache.draw(screen(STILL).ctx, leg, IMG);
      if (look !== prev) assert.equal(painted.filter((p) => p.on === "screen").length, n + 1, `ม้วนเฟรม ${i} ขาขยับ ต้องวาดตรง`);
      prev = look;
    }
  }
  // ปิดภาพเก็บ (?bootcache=0)
  const { cache, painted } = cacheWith({ ...OPTS, on: false });
  for (let i = 0; i < 5; i++) cache.draw(screen(STILL).ctx, evaluate("idle", 0).near as LegChain, IMG);
  assert.equal(painted.filter((p) => p.on === "screen").length, 5);
});

test("a camera settling by less than 1/64 px keeps the stored boot; a bigger step draws again", () => {
  const { cache, painted } = cacheWith();
  const leg = evaluate("idle", 0).near as LegChain;
  // ตำแหน่งข้อเท้าบนจอกลางช่อง 1/64 (ไม่ข้ามขอบช่องระหว่างทาง: เลื่อนรวม 0.0057 < ครึ่งช่อง 0.0078)
  const ax = STILL[0] * leg.ankle.x + STILL[4];
  const e = STILL[4] - (ax - Math.round(ax * 64) / 64);
  for (let i = 0; i < 20; i++) cache.draw(screen([K, 0, 0, K, e + i * 0.0003, STILL[5]]).ctx, leg, IMG);
  assert.equal(cache.stats.hits, 18);
  cache.draw(screen([K, 0, 0, K, e + 0.25, STILL[5]]).ctx, leg, IMG);
  assert.equal(painted.at(-1)!.on, "screen");
});

test("the atlas holds what the memory cap allows, reuses the least recently used slot, and starts over when the zoom changes", () => {
  const side = Math.ceil((BOOT_DIAGONAL * K + 4) / 8) * 8;
  const capMb = (side * side * 4 * 4.5) / 2 ** 20; // 4 ช่อง (2 × 2)
  const { cache, painted, sheets } = cacheWith({ ...OPTS, capMb });
  const leg = evaluate("idle", 0).near as LegChain;
  const at = (i: number) => screen([K, 0, 0, K, 100.37 + i * 97, 402.81]).ctx;
  for (let round = 0; round < 3; round++) for (let i = 0; i < 4; i++) cache.draw(at(i), leg, IMG);
  assert.equal(cache.slots, 4);
  assert.equal(cache.size, 4);
  assert.ok(cache.bytes <= capMb * 2 ** 20);
  assert.deepEqual(sheets[0], [2 * side, 2 * side]);
  // ผู้เล่นยืนเพิ่ม 2 คน: ช่องเต็ม ใช้ช่องของคนที่ไม่ได้วาดนานที่สุด (คนที่ 0 และ 1)
  for (let round = 0; round < 2; round++) for (const i of [4, 5]) cache.draw(at(i), leg, IMG);
  assert.equal(cache.stats.evicted, 2);
  assert.equal(cache.size, 4);
  const before = painted.length;
  cache.draw(at(3), leg, IMG);
  assert.equal(painted.length, before, "คนที่ 3 ยังอยู่");
  cache.draw(at(0), leg, IMG);
  assert.equal(painted.length, before + 1, "คนที่ 0 ถูกแทนแล้ว วาดตรงก่อน");
  // ซูมเปลี่ยนมาก = แผ่นใหม่
  const zoomed = screen([K * 2, 0, 0, K * 2, 100.37, 402.81]).ctx;
  cache.draw(zoomed, leg, IMG);
  cache.draw(zoomed, leg, IMG);
  assert.equal(cache.stats.rebuilt, 1);
  // แผ่นใหญ่ไม่พอแม้ 2 ช่อง = วาดตรงตลอด
  const tiny = cacheWith({ ...OPTS, capMb: 0.0001 });
  for (let i = 0; i < 4; i++) tiny.cache.draw(screen(STILL).ctx, leg, IMG);
  assert.equal(tiny.painted.filter((p) => p.on === "screen").length, 4);
});

test("the screen box covers every drawn point of the boot and fits one atlas slot, in every pose, mirrored or not", () => {
  for (const r of poses())
    for (const leg of [r.near, r.far] as LegChain[])
      for (const m of [STILL, [-K, 0, 0, K, 683.37, 402.81], [K * 2.4, 0, 0, K * 2.4, 10.5, 9.25]] as M[]) {
        const rec = recorder(m);
        bootImage(rec.ctx, leg, IMG);
        const box = deviceBox({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }, leg);
        for (const p of rec.points) assert.ok(p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h, `จุด (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) อยู่นอกกรอบ`);
        const s = Math.abs(m[0]);
        assert.ok(box.w <= BOOT_DIAGONAL * s + 4 && box.h <= BOOT_DIAGONAL * s + 4);
      }
});

test("Codex's noviceLayers keeps our legs and still wraps them in its waist clip; other trousers are untouched", () => {
  const g = globalThis as { Path2D?: unknown };
  g.Path2D ??= class {};
  const ours: string[] = [];
  const legs = () => void ours.push("ours");
  const chest = () => {};
  const rig = { root: { x: 0, y: 0, a: 0 }, chest: { x: 0, y: 0, a: 0 } } as unknown as Rig;
  const bodyLegs = NOVICE_LOOK.body + NOVICE_LOOK.legs;
  for (const [bits, existing, novice] of [
    [0, {}, true],
    [NOVICE_LOOK.legs, { legs: () => {} }, true],
    [bodyLegs + 1, { chest, legs: () => {} }, true],
    [2, { legs: () => {} }, false],
    [0, { legs: () => {} }, false],
  ] as const) {
    assert.equal(usesNoviceLegs(existing as never, bits), novice, `bits ${bits}`);
    if (!novice) continue;
    const own = Math.floor(bits / NOVICE_LOOK.legs) % 2 ? bits - NOVICE_LOOK.legs : bits;
    const out = noviceLayers({ ...existing, legs } as never, own);
    const rec = recorder();
    ours.length = 0;
    out.legs?.(rec.ctx, rig);
    assert.deepEqual(ours, ["ours"], `bits ${bits}: Codex ต้องเก็บขาของเรา`);
    // มีเสื้อ = fitWaist ของ Codex ตัดเอวก่อนวาดขา
    assert.deepEqual(rec.log, out.chest ? ["clip(path)"] : []);
    // ส่วนอื่นเท่ากับของ Codex ตรง ๆ
    const plain = noviceLayers(existing as never, bits);
    assert.deepEqual(Object.keys(out).sort(), Object.keys(plain).sort());
  }
  // ปิดภาพเก็บ = noviceLayers ของ Codex ตรง ๆ
  const off = cachedNoviceLayers({} as never, 0, false, { on: false, capMb: 8, tolerance: 1 / 64 });
  assert.equal(String(off.legs), String(noviceLayers({} as never, 0).legs));
  // ไม่ยืนเฉย (เดิน ตี ม้วน) = noviceLayers ของ Codex ตรง ๆ แม้เปิดภาพเก็บ · rig ส่งธงยืนเฉยมาจริง
  const moving = cachedNoviceLayers({} as never, 0, false, { on: true, capMb: 8, tolerance: 1 / 64 }, false);
  assert.deepEqual(Object.keys(moving).sort(), Object.keys(noviceLayers({} as never, 0)).sort());
  assert.equal(String(moving.legs), String(noviceLayers({} as never, 0).legs));
  assert.match(read("../src/art/world/warrior-rig.ts"), /cachedNoviceLayers\([^;]*, undefined, !rolling && !attack && !moving\)/);
});

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
/** ข้อความของฟังก์ชันหรือค่าที่เริ่มด้วย start จนวงเล็บปีกกาปิดครบ */
const block = (src: string, start: string): string => {
  const i = src.indexOf(start);
  assert.ok(i >= 0, `ไม่พบ ${start}`);
  let depth = 0;
  for (let j = src.indexOf("{", i); j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}" && --depth === 0) return src.slice(i, j + 1);
  }
  throw new Error(`ปีกกาไม่ครบ ${start}`);
};
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);

/**
 * โค้ดของ Codex ที่ boot-cache.ts ซ้ำ (itemLegs, joint, part, ที่อยู่ภาพ) หรือพึ่งพฤติกรรม (noviceLayers, fitWaist, bootImage, โครงขา)
 * ตกเมื่อไร: อ่านโค้ดใหม่ของ Codex แก้ boot-cache.ts ให้ตรง แล้วจึงแก้ค่าด้านล่าง
 */
const CODEX_PIECES: ReadonlyArray<readonly [file: string, start: string, sha: string]> = [
  ["../src/art/world/novice-outfit.mjs", "export function itemLegs(", "f5f9317b63b9df27"],
  ["../src/art/world/novice-outfit.mjs", "export function noviceLayers(", "b985e8313e0e0048"],
  ["../src/art/world/novice-outfit.mjs", "function fitWaist(", "3ef50ec37113de3a"],
  ["../src/art/world/novice-outfit.mjs", "function joint(", "fc2713ef44f1c0bb"],
  ["../src/art/world/novice-outfit.mjs", "function images(", "0db4f106067c7529"],
  ["../src/art/world/novice-item-fit.mjs", "export function bootImage(", "be2b7da1a4ff501c"],
  ["../src/art/world/novice-item-fit.mjs", "export function stripImage(", "8493f98110a292a2"],
  ["../src/art/world/novice-item-fit.mjs", "function triangle(", "06900466e944d008"],
  ["../src/art/world/novice-item-fit.mjs", " boot:{", "feb36fdd93a78355"],
  ["../src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs", "function leg(", "e742c54aa9f34095"],
];

test("the Codex code that the boot cache repeats or relies on has not changed", () => {
  const now = CODEX_PIECES.map(([file, start]) => {
    const src = read(file);
    return hash(block(src, start));
  });
  const changed = CODEX_PIECES.filter((p, i) => p[2] !== now[i]).map((p, i) => `${p[1]} (${p[0].split("/").pop()}) ${now[CODEX_PIECES.indexOf(p)]}`);
  assert.deepEqual(changed, [], "Codex เปลี่ยนโค้ดนี้: ตรวจ boot-cache.ts ใหม่ก่อนแก้ค่าในเทสต์\n" + changed.join("\n"));
});
