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
import { BootCache, bendKey, bendOf, bootBounds, cachedNoviceLayers, localLeg, scaleKey, SHIN, usesNoviceLegs, type BootCacheOptions } from "../src/art/world/boot-cache.ts";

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

test("rounding the bend to 0.5 degrees moves the boot by at most 0.4 rig px (0.11 screen px at zoom 1); standing never changes the bend", () => {
  let worst = 0;
  for (const r of poses())
    for (const b of [r.near, r.far] as LegChain[]) {
      const d = bendOf(b);
      const exact = recorder(), rounded = recorder();
      bootImage(exact.ctx, localLeg(d), IMG);
      bootImage(rounded.ctx, localLeg(bendKey(d, 0.5)), IMG);
      exact.points.forEach((p, i) => (worst = Math.max(worst, Math.hypot(p.x - rounded.points[i]!.x, p.y - rounded.points[i]!.y))));
    }
  // มุมบนสุดของรองเท้าห่างข้อเท้าราว 87 หน่วยโครง × 0.25° = 0.38 · บนจอคูณ 1.23 × 0.228 × ซูม × dpr (ซูม 1 dpr 1 = 0.11 px)
  assert.ok(worst < 0.4, `เลื่อนมากสุด ${worst.toFixed(3)} หน่วยโครง`);
  // หายใจตอนยืน: มุมงอของทั้งสองขาไม่เปลี่ยนเลย (ภาพเก็บภาพเดียวต่อขา)
  const idle = Array.from({ length: 222 }, (_, i) => evaluate("idle", (i * 1000) / 60) as Rig);
  for (const side of ["near", "far"] as const) assert.equal(new Set(idle.map((r) => bendKey(bendOf(r[side])))).size, 1);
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

test("stored pictures are reused, rounded by bend and screen size, and dropped oldest-first past the cap", () => {
  const made: Array<[number, number]> = [];
  const painted: number[] = [];
  const make = (w: number, h: number) => {
    made.push([w, h]);
    const rec = recorder();
    return { width: w, height: h, getContext: () => rec.ctx } as unknown as OffscreenCanvas;
  };
  const opts: BootCacheOptions = { on: true, step: 0.5, supersample: 2, scaleSteps: 16, capMb: 0.25 };
  const cache = new BootCache(opts, (_c, leg) => painted.push(leg.knee.a), make);
  const s = 1.23 * 0.228 * 1.5;
  const e1 = cache.get(IMG, 112.61, s)!;
  assert.equal(cache.get(IMG, 112.7, s), e1, "มุมงอในขั้นเดียวกัน = ภาพเดิม");
  assert.equal(cache.get(IMG, 112.61, s * 1.01), e1, "ขนาดจอในขั้นเดียวกัน = ภาพเดิม");
  assert.deepEqual(painted, [112.5]);
  assert.deepEqual(cache.stats, { hits: 2, misses: 1, evicted: 0, direct: 0 });
  // ขนาดภาพเก็บ = กรอบรองเท้า × ขนาดจอ (ปัดขึ้น) × 2
  const k = scaleKey(s).scale * 2;
  assert.ok(scaleKey(s).scale >= s && scaleKey(s).scale < s * 1.05);
  const b = bootBounds(112.5);
  assert.deepEqual(made[0], [Math.ceil(b.w * k), Math.ceil(b.h * k)]);
  // วิ่งหลายรอบ: มุมงอ 79–150° ทีละ 0.5° ไม่เกินเพดาน ทิ้งภาพที่ไม่ได้ใช้นานที่สุด
  for (let d = 79; d <= 150; d += 0.5) cache.get(IMG, d, s);
  assert.ok(cache.bytes <= 0.25 * 2 ** 20, `${cache.bytes} ไบต์`);
  assert.ok(cache.stats.evicted > 0);
  const n = painted.length;
  cache.get(IMG, 150, s);
  assert.equal(painted.length, n, "ภาพล่าสุดยังอยู่");
  cache.get(IMG, 79, s);
  assert.equal(painted.length, n + 1, "ภาพเก่าสุดถูกทิ้งแล้ว วาดใหม่");
});

test("a stored boot is placed at the real ankle, angle and mirror; too big for the cap = drawn directly", () => {
  const make = (w: number, h: number) => ({ id: "stored", width: w, height: h, getContext: () => recorder().ctx }) as unknown as OffscreenCanvas;
  const cache = new BootCache({ on: true, step: 0.5, supersample: 2, scaleSteps: 16, capMb: 8 }, () => {}, make);
  const rec = recorder([-0.42, 0, 0, 0.42, 300, 200]);
  const leg = locomotion("jog", 40).near as LegChain;
  cache.draw(rec.ctx, leg, IMG);
  assert.deepEqual(rec.log, ["draw:stored"]);
  const direct: string[] = [];
  const tiny = new BootCache({ on: true, step: 0.5, supersample: 2, scaleSteps: 16, capMb: 0.0001 }, () => void direct.push("codex"), make);
  tiny.draw(recorder().ctx, leg, IMG);
  assert.deepEqual(direct, ["codex"]);
  assert.equal(tiny.stats.direct, 1);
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
  const off = cachedNoviceLayers({} as never, 0, false, { on: false, step: 0.5, supersample: 2, scaleSteps: 16, capMb: 8 });
  assert.equal(String(off.legs), String(noviceLayers({} as never, 0).legs));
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
