import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AIM_REACH, LABEL_LAYOUT, MOVED_LINES, MonsterLabelLayout, boxesHit, feetLines, labelLines, type LabelBox, type LabelCandidate, type LabelLayoutOptions, type LabelPlace } from "../src/logic/monster-labels.ts";
import { textWidth } from "./font-width.ts";
import { labelKeepOut, monsterPanelPlace } from "../src/logic/monster-panel.ts";
import { blockRects } from "../src/art/hud/v34-layout.ts";
import { setTouchHud, touchZones } from "../src/logic/touch-hud.ts";
import { MEADOW_PACKS } from "@upclass/shared/data/meadow-packs.ts";

// (G15.40 แชมป์ 25 ธ.ค. 2026) ป้ายมอนในฝูง: ตัวที่เล็ง/ชี้/ใกล้สุด/ไม่ทับใครได้ป้ายเต็ม ที่เหลือ "Lv. N" · ไม่กระพริบ · ไม่ซ่อน
const O: LabelLayoutOptions = { gap: LABEL_LAYOUT.gapPx, keep: LABEL_LAYOUT.keepPx, keepBonus: LABEL_LAYOUT.keepBonusPx, shrinkS: LABEL_LAYOUT.shrinkS, growS: LABEL_LAYOUT.growS, raiseS: LABEL_LAYOUT.raiseS };
// ป้ายจริงบนจอ: "Lv. 2  สไลม์ใบไม้" + ไอคอน ~112 px, "Lv. 2" ~32 px, สูง 17 px · มอนในฝูงห่างกัน ~100 px โลก × ซูม 0.805 ≈ 81 px
const mob = (id: string, x: number, y: number, rank: number, extra: Partial<LabelCandidate> = {}): LabelCandidate =>
  ({ id, x, y, full: 112, short: 32, h: 17, rank, ...extra });

test("G15.40 ตัวเดียวหรือห่างกันพอ = ป้ายเต็มทุกตัว", () => {
  const out = new MonsterLabelLayout().layout([mob("a", 0, 0, 1), mob("b", 200, 0, 2), mob("c", 0, 60, 3)], [], 0, O);
  assert.deepEqual([...out.values()], ["full", "full", "full"]);
});

test("G15.40 ฝูงแน่น: ตัวใกล้ผู้เล่นได้ป้ายเต็มก่อน ตัวที่ทับเหลือ Lv. N · ไม่มีตัวไหนหาย", () => {
  // ฝูง 5 ตัวเรียงห่าง 81 px (แบบทุ่งใบอ่อน)
  const pack = [0, 1, 2, 3, 4].map((i) => mob(`m${i}`, i * 81, 0, Math.abs(i - 2) * 81 + i));
  const out = new MonsterLabelLayout().layout(pack, [], 0, O);
  assert.equal(out.size, pack.length, "ทุกตัวมีป้าย สีอันตรายไม่หาย");
  assert.equal(out.get("m2"), "full", "ตัวกลางใกล้สุด");
  assert.equal(out.get("m1"), "short");
  assert.equal(out.get("m3"), "short");
  // m0 กับ m4 ห่างจาก m2 162 px: ป้ายเต็ม 112 ไม่ทับป้ายเต็มของ m2 แต่ทับป้ายสั้นของเพื่อนข้าง ๆ หรือไม่ก็ได้ · ต้องไม่ทับป้ายเต็มอื่น
  const full = pack.filter((m) => out.get(m.id) === "full").map((m) => ({ x: m.x - m.full / 2, y: m.y - m.h / 2, w: m.full, h: m.h }));
  for (let i = 0; i < full.length; i++) for (let j = i + 1; j < full.length; j++) assert.ok(!boxesHit(full[i]!, full[j]!, 0), "ป้ายเต็มสองป้ายไม่ทับกัน");
});

test("G15.40 ตัวที่เล็งหรือเมาส์ชี้ได้ป้ายเต็มเสมอ แม้อยู่ไกลกว่าและทับตัวอื่น", () => {
  const out = new MonsterLabelLayout().layout([mob("near", 0, 0, 10), mob("aim", 90, 0, 300, { pinned: true })], [], 0, O);
  assert.equal(out.get("aim"), "full");
  assert.equal(out.get("near"), "short");
  // (G15.46) ห่าง 60: "Lv. N" ของตัวใกล้วางข้างป้ายเต็มของตัวที่เล็งไม่ได้ = ซ่อน (หลอดเลือดยังอยู่) · แบบเดิมพิมพ์ทับกัน
  const tight = new MonsterLabelLayout().layout([mob("near", 0, 0, 10), mob("aim", 60, 0, 300, { pinned: true })], [], 0, O);
  assert.deepEqual([tight.get("near"), tight.get("aim")], ["hidden", "full"]);
});

test("G15.40 ป้ายชื่อผู้เล่นนับเป็นที่ที่มีของแล้ว: ป้ายมอนที่จะทับเหลือ Lv. N", () => {
  const plate = { x: -60, y: -20, w: 120, h: 30 };
  const out = new MonsterLabelLayout().layout([mob("under", 0, 10, 1), mob("side", 80, 10, 2), mob("away", 300, 10, 3)], [plate], 0, O);
  // (G15.46) "Lv. N" ก็ยังทับป้ายชื่อ = ซ่อน · แบบเดิมป้ายสั้นทับป้ายชื่อ
  assert.equal(out.get("under"), "hidden");
  assert.equal(out.get("side"), "short");
  assert.equal(out.get("away"), "full");
});

test("G15.40 ไม่กระพริบ: มอนเดินเล่นวนอยู่ที่ขอบพอดีชน ป้ายไม่สลับไปมา", () => {
  const lay = new MonsterLabelLayout();
  const flips = { a: 0, b: 0 };
  let last: Record<string, string> = {};
  for (let f = 0; f < 600; f++) {
    const t = f / 60;
    // b เดินเข้าออกรอบจุดที่ป้ายเต็มสองป้ายแตะกันพอดี (112 px) ±3 px ทุก ๆ ~0.1 วิ
    const jitter = Math.sin(f * 1.1) * 3;
    const out = lay.layout([mob("a", 0, 0, 50), mob("b", 112 + jitter, 0, 52 + Math.sin(f * 0.7) * 4)], [], t, O);
    for (const id of ["a", "b"] as const) {
      if (last[id] && last[id] !== out.get(id)) flips[id]++;
      last = { ...last, [id]: out.get(id)! };
    }
  }
  assert.ok(flips.a + flips.b <= 1, `สลับ ${JSON.stringify(flips)}`);
});

test("G15.40 ไม่กระพริบ: สองตัวระยะจากผู้เล่นพอ ๆ กันสลับใกล้ไกลไปมา ตัวที่เต็มอยู่ยังเต็ม", () => {
  const lay = new MonsterLabelLayout();
  let flips = 0;
  let prev = "";
  for (let f = 0; f < 300; f++) {
    const swing = Math.sin(f * 0.9) * 15;
    const out = lay.layout([mob("a", 0, 0, 100 + swing), mob("b", 70, 0, 100 - swing)], [], f / 60, O);
    const key = `${out.get("a")}${out.get("b")}`;
    if (prev && key !== prev) flips++;
    prev = key;
  }
  assert.equal(flips, 0);
});

test("G15.40 หดเมื่อทับต่อเนื่อง 0.15 วิ (ทับกันไม่นาน) · ขยายกลับเมื่อว่างต่อเนื่อง 0.6 วิ (ไม่สลับไปมา)", () => {
  assert.deepEqual([O.shrinkS, O.growS], [0.15, 0.6]);
  const lay = new MonsterLabelLayout();
  const far = (t: number) => lay.layout([mob("a", 0, 0, 1), mob("b", 300, 0, 2)], [], t, O);
  const near = (t: number) => lay.layout([mob("a", 0, 0, 1), mob("b", 60, 0, 2)], [], t, O);
  assert.equal(far(0).get("b"), "full");
  assert.equal(near(0.05).get("b"), "full", "เพิ่งทับ ยังไม่หด");
  // นับจากเฟรมสุดท้ายที่ยังไม่ทับ (t = 0) · ที่ 60 fps คือก่อนเริ่มทับแค่เฟรมเดียว
  assert.equal(near(0.12).get("b"), "full");
  assert.equal(near(0.2).get("b"), "short", "ทับต่อเนื่อง 0.2 วิ หดแล้ว");
  assert.equal(far(0.4).get("b"), "short", "เพิ่งว่าง ยังไม่ขยาย");
  assert.equal(far(0.75).get("b"), "short");
  assert.equal(far(0.85).get("b"), "full", "ว่างต่อเนื่อง 0.65 วิ ขยายแล้ว");
  // ตัวที่ปรากฏครั้งแรกได้โหมดที่ถูกทันที ไม่ต้องรอ
  assert.equal(new MonsterLabelLayout().layout([mob("a", 0, 0, 1), mob("b", 60, 0, 2)], [], 5, O).get("b"), "short");
});

test("G15.40 เลิกเล็งแล้วไม่สลับทันที (กันป้ายเด้งตอนสลับเป้า) · ตัวที่ใกล้กว่ามากได้ป้ายเต็มคืนหลังรอครู่หนึ่ง", () => {
  const lay = new MonsterLabelLayout();
  // a ใกล้กว่า b เกินแต้มต่อ 40 px · ระยะต่างน้อยกว่านั้นตัวที่เต็มอยู่จะเต็มต่อ (กันสลับไปมา)
  // (G15.46) ห่าง 90: "Lv. N" ของ a วางข้างป้ายเต็มของ b ได้ (ห่าง 60 วางไม่ได้ a จะซ่อนระหว่างเล็ง b)
  const step = (t: number, aim: boolean) => lay.layout([mob("a", 0, 0, 1), mob("b", 90, 0, 200, { pinned: aim })], [], t, O);
  const s0 = step(0, true);
  assert.deepEqual([s0.get("a"), s0.get("b")], ["short", "full"]);
  const s1 = step(0.1, false);
  assert.deepEqual([s1.get("a"), s1.get("b")], ["short", "full"], "ยังไม่สลับ");
  const s2 = step(0.75, false);
  assert.deepEqual([s2.get("a"), s2.get("b")], ["full", "short"]);
  // ระยะต่างน้อย: ตัวที่เพิ่งเลิกเล็งยังเต็มต่อ อีกตัวยังสั้น · ทุกตัวยังมีป้าย
  const near = new MonsterLabelLayout();
  near.layout([mob("a", 0, 0, 100), mob("b", 90, 0, 110, { pinned: true })], [], 0, O);
  const kept = near.layout([mob("a", 0, 0, 100), mob("b", 90, 0, 110)], [], 2, O);
  assert.deepEqual([kept.get("a"), kept.get("b")], ["short", "full"]);
});

test("G15.40 งานต่อเฟรม: มอนในจอ 29 ตัว จัดป้าย 2000 เฟรม เร็วพอ (O(n²) แต่ n เล็ก)", () => {
  const lay = new MonsterLabelLayout();
  const pack = Array.from({ length: 29 }, (_, i) => mob(`m${i}`, (i % 6) * 81, Math.floor(i / 6) * 81, i));
  const t0 = performance.now();
  for (let f = 0; f < 2000; f++) lay.layout(pack, [{ x: 100, y: 100, w: 120, h: 30 }], f / 60, O);
  const per = (performance.now() - t0) / 2000;
  assert.ok(per < 0.5, `${per.toFixed(3)} ms ต่อเฟรม`);
});

test("G15.40 world.ts: จัดป้ายก่อนวาด · ป้ายสั้นยังใช้สีอันตราย · ตัวเมาส์ชี้ได้ป้ายเต็ม · วัดความกว้างครั้งเดียวต่อข้อความ", () => {
  const src = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const body = /private drawMonsterLabel\([\s\S]*?\n  \}\n/.exec(src)?.[0] ?? "";
  assert.ok(body, "drawMonsterLabel");
  assert.match(body, /mode === "short"/);
  assert.equal(body.match(/monsterNameColor\(m\.typeId, m\.level\)/g)?.length, 1, "สีเดียวกันทั้งป้ายเต็มและป้ายสั้น");
  assert.doesNotMatch(body, /measureText/, "ใช้ความกว้างที่แคชไว้");
  assert.match(src, /this\.labelLayout\.place\(/);
  assert.match(src, /activePointer/, "ตัวที่เมาส์ชี้");
  assert.match(src, /monsterLevelCaption\(/);
});

// ---------------------------------------------------------------------------------------------
// (G15.40 รอบ 2 + G15.43 แชมป์ 25 ธ.ค. 2026) ป้ายมอนรอบตัวผู้เล่น: ไม่ทับป้ายชื่อ ตัวผู้เล่น หรือป้ายกันเอง
// จำลองสูตรเดียวกับ world.ts layoutMonsterLabels ที่ 1366×768 (กล้อง 0.805) หน่วยเดโม: UNIT 1.23 · ป้ายคงขนาดบนจอ s = 1/ซูม
const UNIT = 1.23, Z = 0.805, S = 1 / Z, K = 1 / UNIT, PX = S / UNIT;
/** ค่าจัดป้ายแบบ world.ts ที่ซูมกล้อง z (ป้ายคงขนาดบนจอ: px = 1/z/UNIT) */
const optsAt = (z: number): LabelLayoutOptions => ({ gap: LABEL_LAYOUT.gapPx / z / UNIT, keep: LABEL_LAYOUT.keepPx / z / UNIT, keepBonus: LABEL_LAYOUT.keepBonusPx / UNIT, shrinkS: LABEL_LAYOUT.shrinkS, growS: LABEL_LAYOUT.growS, raiseS: LABEL_LAYOUT.raiseS });
const R = optsAt(Z);
const BODY = { halfW: 30, top: 102, bottom: 6 };
const ZONE = { x: 150, above: 80, below: 130 };
const SB = "Prompt-SemiBold.ttf";
const widths = new Map<string, number>();
const tw = (text: string, size: number): number => {
  const key = size + "|" + text;
  let w = widths.get(key);
  if (w === undefined) widths.set(key, (w = textWidth(text, size, SB)));
  return w;
};
type Mob = { id: string; x: number; y: number; lv?: number; stun?: boolean };
type Frame = { places: Map<string, LabelPlace>; boxes: { id: string; box: LabelBox; mode: string }[]; plate: LabelBox; body: LabelBox; lines: Map<string, readonly number[]>; stuck: Set<string> };
/** ผู้เล่น "Lv. 1  ลอง520" ที่ (0, 0) · ป้ายชื่อ + ตัว แบบ world.ts */
class Sim {
  readonly layout = new MonsterLabelLayout();
  /**
   * stunLines = (G15.45) ตัวที่สตันหาบรรทัดว่าง · false = แบบก่อน G15.45 (ป้ายสตันไม่มีบรรทัด)
   * zoom = ซูมกล้อง (G15.46) · orphans = แบบก่อน G15.46: ป้ายที่ใต้เท้าตัวเองทับตัวผู้เล่นไปอยู่ใต้เท้าผู้เล่น (ไม่เห็นว่าเป็นของตัวไหน)
   */
  constructor(readonly mp = false, readonly stunLines = true, readonly zoom = Z, readonly orphans = false) {}
  frame(mobs: readonly Mob[], t: number, target?: string, hover?: string): Frame {
    const S = 1 / this.zoom, R = optsAt(this.zoom);
    const pw = Math.max(103 * K, tw("Lv. 1  ลอง520", 18 * K) + 10 * K) * S;
    const plate = { x: -pw / 2, y: -132 * K - 38 * K * S, w: pw, h: (38 + (this.mp ? 8 : 0)) * K * S };
    const body = { x: -BODY.halfW, y: -BODY.top, w: 2 * BODY.halfW, h: BODY.top + BODY.bottom };
    const gap = R.gap, step = (20 / UNIT) * S + gap;
    const cands: LabelCandidate[] = mobs.map((m) => {
      const sel = m.id === target;
      const size = (sel ? 15 : 13) / UNIT, icon = (sel ? 20 : 17) / UNIT;
      const lv = m.lv ?? 3;
      const full = (tw(`Lv. ${lv}  สไลม์ใบไม้`, size) + icon + 3 / UNIT) * S;
      const short = tw(`Lv. ${lv}`, size) * S;
      const pinned = sel || m.id === hover;
      // ตัวที่สตัน: ป้ายใต้เท้า m.y + 83 (monsterLabelSpec) · บรรทัดเริ่มถัดลงไป (G15.45)
      const c: LabelCandidate = { id: m.id, x: m.x, y: m.stun ? m.y + 83 : m.y - 86 - 15, full, short, h: icon * S, rank: sel ? -1e6 : Math.hypot(m.x, m.y), pinned };
      // (G15.46) ตัวอื่นอยู่ใต้เท้าตัวเองเท่านั้น (labelLines แบบ world.ts) · แบบเดิมทุกตัวลงไปใต้เท้าผู้เล่นได้
      const own = (feetY: number): number[] => this.orphans ? feetLines(m.x, feetY, pinned ? full : short, c.h, [body], gap, step, 8) : labelLines(c, feetY, [body], gap, step, 8);
      if (m.stun) {
        if (this.stunLines) c.lines = own(c.y + step);
      } else if (Math.abs(m.x) <= ZONE.x && m.y >= -ZONE.above && m.y <= ZONE.below) c.lines = own(m.y + 16);
      return c;
    });
    const places = this.layout.place(cands, [plate, body], t, R);
    const boxes = cands.flatMap((c) => {
      const p = places.get(c.id)!;
      if (p.mode === "hidden") return [];
      const w = p.mode === "full" ? c.full : c.short;
      return [{ id: c.id, mode: p.mode, box: { x: c.x - w / 2, y: p.y - c.h / 2, w, h: c.h } }];
    });
    // (G15.66) ตัวที่ไม่มีที่ว่างติดตัวเลย (บนหัวและทุกบรรทัดทับป้ายชื่อหรือตัวผู้เล่น): เล็งอยู่ก็ซ่อนได้
    const taken = (c: LabelCandidate, y: number) => [plate, body].some((b) => boxesHit({ x: c.x - c.full / 2, y: y - c.h / 2, w: c.full, h: c.h }, b, 0));
    const stuck = new Set(cands.filter((c) => [c.y, ...(c.lines ?? [])].every((y) => taken(c, y))).map((c) => c.id));
    return { places, boxes, plate, body, stuck, lines: new Map(cands.flatMap((c) => (c.lines ? [[c.id, c.lines] as const] : []))) };
  }
}
/** ปัญหาในเฟรม: ป้ายทับกัน (ชิดได้) · ทับป้ายชื่อหรือตัวผู้เล่น · ตัวที่เล็งไม่แสดงทั้งที่มีที่ว่างติดตัว (G15.66) */
const problems = (f: Frame, target?: string): string[] => {
  const out: string[] = [];
  f.boxes.forEach((a, i) => f.boxes.slice(i + 1).forEach((b) => { if (boxesHit(a.box, b.box, 0)) out.push(`${a.id}×${b.id}`); }));
  for (const a of f.boxes) {
    if (boxesHit(a.box, f.plate, 0)) out.push(`${a.id}×ป้ายชื่อ`);
    if (boxesHit(a.box, f.body, 0)) out.push(`${a.id}×ตัว`);
  }
  if (target && f.places.get(target)?.mode !== "full" && !(f.stuck.has(target) && f.places.get(target)?.mode === "hidden")) out.push(`เป้า ${target} ${f.places.get(target)?.mode}`);
  return out;
};
const FRAME = 1 / 60;
let seed = 11;
const rnd = (): number => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
/** 60 px จอที่ 1366×768 = 60 / 0.805 / 1.23 ≈ 60.6 หน่วยเดโม */
const NEAR = 60 / Z / UNIT;
const packNear = (n: number): Mob[] => Array.from({ length: n }, (_, i) => {
  const a = rnd() * Math.PI * 2, r = NEAR * Math.sqrt(rnd());
  return { id: "m" + i, x: r * Math.cos(a), y: r * Math.sin(a), lv: 2 + (i % 3) };
});

test("G15.43 ภาพจากเบราว์เซอร์ (ฝูงสไลม์รอบตัว 5 ตัว): ไม่มีป้ายซ้อนกัน ไม่ทับตัวหรือป้ายชื่อ · ป้ายตัวที่เล็งอยู่บรรทัดใต้เท้าผู้เล่น", () => {
  // คล้ายภาพ lead-crowd-labels-1: ตัวที่เล็งหลังเรา · สองตัวข้างหลัง · สองตัวหน้าเรา
  const mobs: Mob[] = [{ id: "t", x: 0, y: -20, lv: 4 }, { id: "a", x: 40, y: -30, lv: 3 }, { id: "b", x: -35, y: 10, lv: 2 }, { id: "c", x: 25, y: 45, lv: 2 }, { id: "d", x: -50, y: -5, lv: 3 }];
  const sim = new Sim();
  let f!: Frame;
  for (let t = 0; t < 2; t += FRAME) {
    f = sim.frame(mobs, t, "t");
    assert.deepEqual(problems(f, "t"), [], `t=${t.toFixed(2)}`);
  }
  const target = f.boxes.find((b) => b.id === "t")!;
  assert.ok(target.box.y >= f.body.y + f.body.h, "ป้ายตัวที่เล็งอยู่ใต้เท้าผู้เล่น");
  assert.ok(target.box.y - (f.body.y + f.body.h) < 30, "บรรทัดแรกใต้เท้า ไม่ลอยไกล");
  // ตัวอื่นที่ย้ายลงเป็น "Lv. N" · ที่ไม่มีที่ซ่อน (หลอดเลือดยังแสดง)
  for (const b of f.boxes) if (b.id !== "t") assert.equal(b.mode, "short");
});

test("G15.43 มอน 5 ตัวในระยะ 60 px จากผู้เล่น 500 แบบสุ่ม (มี/ไม่มีหลอดมานา มี/ไม่มีตัวที่เล็ง): ทุกเฟรมไม่มีป้ายซ้อน ไม่ทับตัว · ตัวที่เล็งแสดงถ้ามีที่ว่างติดตัว", () => {
  seed = 11;
  let hidden = 0, labels = 0, aimed = 0, lost = 0;
  for (let k = 0; k < 500; k++) {
    const mobs = packNear(5);
    const target = k % 5 === 4 ? undefined : mobs[k % 5]!.id;
    const sim = new Sim(k % 2 === 1);
    for (let i = 0; i < 20; i++) {
      const f = sim.frame(mobs, i * FRAME, target);
      assert.deepEqual(problems(f, target), [], `แบบ ${k} เฟรม ${i}: ${JSON.stringify(mobs.map((m) => [Math.round(m.x), Math.round(m.y)]))}`);
      if (i === 19) { labels += 5; hidden += 5 - f.boxes.length; if (target) { aimed++; lost += Number(f.stuck.has(target)); } }
    }
  }
  // ซ่อนได้ (ป้ายที่ไม่มีที่) แต่ไม่ใช่เกือบทั้งหมด
  assert.ok(hidden / labels < 0.6, `ซ่อน ${Math.round((100 * hidden) / labels)}%`);
  assert.ok(lost / aimed < 0.25, `ตัวที่เล็งไม่มีที่ ${Math.round((100 * lost) / aimed)}%`);
});

test("G15.43 ฝูงเดินวนรอบตัวในระยะ 60 px 30 วิ (เปลี่ยนเป้าทุก 5 วิ เมาส์ชี้ตัวอื่นทุก 3 วิ): ทุกเฟรมไม่มีป้ายซ้อน ไม่ทับตัว · (G15.66) ป้ายตัวที่เล็งกลับมาไม่เกิน 0.6 วิหลังมีที่ว่าง", () => {
  seed = 5;
  const base = packNear(5);
  const phase = base.map(() => rnd() * 6);
  const sim = new Sim(true);
  let missing = 0;
  for (let t = 0; t < 30; t += FRAME) {
    const mobs = base.map((m, i) => {
      const a = phase[i]! + t * (0.6 + i * 0.13);
      return { ...m, x: Math.max(-NEAR, Math.min(NEAR, m.x * 0.6 + 24 * Math.cos(a))), y: Math.max(-NEAR, Math.min(NEAR, m.y * 0.6 + 24 * Math.sin(a * 1.3))) };
    });
    const target = base[Math.floor(t / 5) % 5]!.id;
    const hover = Math.floor(t / 3) % 2 ? base[(Math.floor(t / 3) + 2) % 5]!.id : undefined;
    const f = sim.frame(mobs, t, target, hover);
    assert.deepEqual(problems(f), [], `t=${t.toFixed(2)}`);
    missing = f.places.get(target)!.mode === "full" || f.stuck.has(target) ? 0 : missing + FRAME;
    assert.ok(missing <= LABEL_LAYOUT.growS + 3 * FRAME, `t=${t.toFixed(2)} มีที่ว่างแต่ไม่แสดง ${missing.toFixed(2)} วิ`);
  }
});

test("G15.43 ไม่กระพริบ: ฝูงยืนตีอยู่กับที่ขยับ ±4 หน่วยทุกเฟรม 20 วิ · ป้ายที่ซ่อนกลับมาหลังว่าง 0.6 วิ ป้ายที่ย้ายลงกลับขึ้นหลังว่าง 1 วิ", () => {
  seed = 23;
  let worst = 0;
  for (let k = 0; k < 40; k++) {
    const base = packNear(5);
    const sim = new Sim();
    const last = new Map<string, { key: string; t: number }>();
    const changes = new Map<string, number>();
    let hiddenAt = new Map<string, number>();
    for (let t = 0; t < 20; t += FRAME) {
      const mobs = base.map((m) => ({ ...m, x: m.x + 4 * (rnd() * 2 - 1), y: m.y + 4 * (rnd() * 2 - 1) }));
      const f = sim.frame(mobs, t, base[0]!.id);
      for (const m of base) {
        const p = f.places.get(m.id)!;
        // ป้ายที่ซ่อนแล้วกลับมาเร็วกว่า growS = กระพริบ
        if (p.mode === "hidden") { if (!hiddenAt.has(m.id)) hiddenAt.set(m.id, t); }
        else if (hiddenAt.has(m.id)) { assert.ok(t - hiddenAt.get(m.id)! >= R.growS - 1e-9, `${m.id} กลับมาเร็ว`); hiddenAt.delete(m.id); }
        // ที่ของป้าย: บนหัว / บรรทัดที่ i ใต้เท้า (การขยับตามมอนไม่นับ)
        const line = f.lines.get(m.id)?.indexOf(p.y) ?? -1;
        const key = p.mode + "|" + (p.mode === "hidden" ? "" : line);
        const was = last.get(m.id);
        if (was && was.key !== key) changes.set(m.id, (changes.get(m.id) ?? 0) + 1);
        last.set(m.id, { key, t });
      }
    }
    worst = Math.max(worst, ...[...changes.values(), 0]);
  }
  assert.ok(worst <= 4, `ป้ายเปลี่ยนที่มากสุด ${worst} ครั้งใน 20 วิ`);
});

test("G15.43 ป้ายบนหัวที่ทับป้ายชื่อหรือตัวผู้เล่นย้ายลงทันที · กลับขึ้นเมื่อที่บนหัวว่างเผื่อช่องว่างต่อเนื่อง 1 วิ", () => {
  assert.equal(LABEL_LAYOUT.raiseS, 1);
  const sim = new Sim();
  // ยืนข้าง ๆ ไกลพอ → ป้ายบนหัว
  let f = sim.frame([{ id: "t", x: 140, y: -20 }], 0, "t");
  assert.equal(f.places.get("t")!.y, -20 - 101);
  // เดินเข้ามาหลังเรา: เฟรมแรกที่ทับก็ลงแล้ว
  f = sim.frame([{ id: "t", x: 0, y: -20 }], FRAME, "t");
  assert.ok(f.places.get("t")!.y > 0, "ลงใต้เท้าทันที");
  // เดินออกไปพ้น: รอ 1 วิก่อนขึ้น
  let upAt = -1;
  for (let t = 2 * FRAME; t < 3; t += FRAME) {
    f = sim.frame([{ id: "t", x: 140, y: -20 }], t, "t");
    if (upAt < 0 && f.places.get("t")!.y === -20 - 101) upAt = t;
  }
  // นับจากเฟรมสุดท้ายที่ที่บนหัวยังไม่ว่าง (เฟรมที่ลง)
  assert.ok(upAt - FRAME >= 1 - 1e-9 && upAt - FRAME < 1 + 2 * FRAME, `ขึ้นหลังว่าง ${(upAt - FRAME).toFixed(3)} วิ`);
});

test("G15.43 ตัวอื่นที่ไม่มีที่ใน 2 บรรทัดซ่อน (หลอดเลือดยังแสดง) · ตัวที่เล็งหาบรรทัดว่างถัดลงไปเสมอ", () => {
  assert.equal(MOVED_LINES, 2);
  // 6 ตัวยืนเรียงหลังเราที่ x เดียวกัน: ป้ายย้ายลงไปแย่งบรรทัดเดียวกัน
  const mobs: Mob[] = Array.from({ length: 6 }, (_, i) => ({ id: "m" + i, x: (i % 2) * 6, y: -10 - i * 6 }));
  const sim = new Sim();
  const f = sim.frame(mobs, 0, "m5");
  assert.deepEqual(problems(f, "m5"), []);
  const shown = f.boxes.map((b) => b.id);
  assert.ok(shown.includes("m5"), "ตัวที่เล็งแสดง");
  assert.ok(shown.length < 6, "บางตัวซ่อน");
  // ตัวที่เล็งอยู่บรรทัดแรก (วางก่อนตัวอื่นในกลุ่มที่ย้ายลง)
  const t = f.boxes.find((b) => b.id === "m5")!;
  assert.ok(t.box.y - (f.body.y + f.body.h) < 30);
});

test("G15.43 ฝูงที่ไกลผู้เล่นใช้กติกาเดิม (G15.40): ป้ายอยู่บนหัว ไม่ย้ายลง · (G15.46) ซ่อนเฉพาะตัวที่ “Lv. N” วางไม่ได้", () => {
  const mobs: Mob[] = Array.from({ length: 6 }, (_, i) => ({ id: "f" + i, x: 400 + (i % 3) * 30, y: 300 + Math.floor(i / 3) * 20 }));
  const f = new Sim().frame(mobs, 0, "f0");
  assert.deepEqual(problems(f, "f0"), []);
  for (const m of mobs) assert.equal(f.places.get(m.id)!.y, m.y - 101);
  // ห่าง 40 ไม่มีตัวที่เล็ง: "Lv. N" วางคู่กันได้ทุกตัว ไม่มีตัวไหนซ่อน
  const roomy = mobs.map((m, i) => ({ ...m, x: 400 + (i % 3) * 40 }));
  const g = new Sim().frame(roomy, 0);
  assert.deepEqual(problems(g), []);
  for (const m of roomy) assert.notEqual(g.places.get(m.id)!.mode, "hidden");
});

test("G15.43 งานต่อเฟรม: 29 ตัวรอบผู้เล่น 2000 เฟรม", () => {
  seed = 3;
  const mobs = Array.from({ length: 29 }, (_, i) => ({ id: "m" + i, x: (rnd() * 2 - 1) * 160, y: (rnd() * 2 - 1) * 120 }));
  const sim = new Sim();
  sim.frame(mobs, 0, "m3");
  const t0 = performance.now();
  for (let k = 1; k <= 2000; k++) sim.frame(mobs.map((m) => ({ ...m, x: m.x + Math.sin(k / 9) * 5 })), k * FRAME, "m3");
  const ms = (performance.now() - t0) / 2000;
  // รวมงานจำลองของเทสต์ (สร้างกรอบ วัดความกว้างจากแคช) · ตัวจัดป้ายจริงเบากว่านี้
  assert.ok(ms < 0.5, `${ms.toFixed(4)} ms ต่อเฟรม`);
});

test("G15.43 world.ts: ตัวผู้เล่นเป็นที่ห้ามทับ · บรรทัดใต้เท้า · ย้าย/ซ่อนเฉพาะมอนรอบตัวผู้เล่น · ป้ายที่ซ่อนไม่วาด หลอดยังวาด · เลขดาเมจหลบตามที่วาด", () => {
  const src = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const layout = /private layoutMonsterLabels\([\s\S]*?\n  \}\n/.exec(src)?.[0] ?? "";
  assert.ok(layout);
  assert.match(src, /const PLAYER_BODY = \{ halfW: 30, top: 102, bottom: 6 \} as const;/);
  assert.match(src, /const PLAYER_ZONE = \{ x: 150, above: 80, below: 130 \} as const;/);
  assert.match(src, /const FEET_LINES = 8;/);
  assert.match(layout, /const low = !lowered\.has\(m\) && !m\.stunLook\(now\) && nearPlayer\(m\) \? this\.monsterLabelSpec\(m, now, true\)\?\.at : undefined;/);
  assert.match(layout, /c\.lines = labelLines\(c, low, bodies, gap, step, FEET_LINES\)/, "(G15.46) ตัวอื่นไม่ลงไปใต้เท้าผู้เล่น");
  assert.match(layout, /return this\.labelLayout\.place\(cands, reserved\.concat\(bodies, this\.labelHud\(\)\), now, \{/);
  assert.match(layout, /raiseS: LABEL_LAYOUT\.raiseS/);
  assert.match(layout, /overheadMpFraction\(this\.ownMp\)/, "หลอดมานาใต้ชื่อนับเป็นป้ายชื่อ");
  assert.match(layout, /const onLabel = on\(spec\.at\) \|\| \(drawn !== undefined && drawn\.mode !== "hidden" && on\(drawn\.y\)\);/);
  // ป้ายที่ซ่อนไม่วาด · หลอด (drawBar) แปลเฉพาะตัวใน lowered (เมจ) เหมือนเดิม
  assert.match(src, /if \(place\?\.mode !== "hidden"\) this\.drawMonsterLabel\(ctx, m, now, lowered\.has\(m\), place\?\.mode \?\? "full", place\?\.y\);/);
  assert.match(src, /lowered\.add\(m\);\n        ctx\.save\(\);\n        ctx\.translate\(0, m\.barOffset\(\) \+ 34\);/);
  assert.match(src, /\} else this\.labelPlaces = new Map\(\);/);
  assert.doesNotMatch(src, /labelModes|droppedLabels|LabelDrop/);
});

// ---------------------------------------------------------------------------------------------
// (G15.45 แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) มอนที่สตันพร้อมกันยืนชิดกัน: ป้ายใต้เท้า ("Lv. 4" "Lv. 2" ทับ "Lv. 3 สไลม์ใบไม้")
// เคยซ้อนกันเพราะตัวที่สตันไม่มีบรรทัดให้ย้าย · ตอนนี้หาบรรทัดว่างถัดลงไปแบบเดียวกับป้ายที่ย้ายลง
const stunPack = (dx: number): Mob[] => [
  { id: "a", x: dx - 30, y: 40, lv: 4, stun: true },
  { id: "t", x: dx, y: 45, lv: 3, stun: true },
  { id: "b", x: dx + 28, y: 38, lv: 2, stun: true },
];

test("G15.45 สตันพร้อมกัน 3 ตัวยืนชิดกัน (แบบที่หัวหน้าเห็น): แบบเดิมป้ายซ้อนกัน · ตอนนี้ไม่ซ้อน ทุกตัวยังแสดง", () => {
  // แบบก่อน G15.45 (ไม่มีบรรทัด) ป้ายซ้อนกัน · (G15.46) ตอนนี้ตัวที่ไม่มีบรรทัดซ่อนแทนการซ้อน แต่บรรทัด G15.45 ทำให้เห็นครบสามตัว
  const old = new Sim(false, false).frame(stunPack(0), 0, "t");
  assert.deepEqual(problems(old), []);
  assert.ok(old.boxes.length < 3, "ไม่มีบรรทัด = บางตัวต้องซ่อน");
  const sim = new Sim();
  let f!: Frame;
  for (let t = 0; t < 2; t += FRAME) {
    f = sim.frame(stunPack(0), t, "t");
    assert.deepEqual(problems(f, "t"), [], `t=${t.toFixed(2)}`);
  }
  assert.deepEqual(f.boxes.map((b) => b.id).sort(), ["a", "b", "t"], "ไม่มีตัวไหนซ่อน");
  const t = f.boxes.find((b) => b.id === "t")!;
  assert.equal(t.mode, "full");
  assert.ok(Math.abs(t.box.y + t.box.h / 2 - (45 + 83)) < 0.01, "ตัวที่เล็งอยู่ที่ป้ายสตันเดิม");
  for (const b of f.boxes) if (b.id !== "t") assert.ok(b.box.y >= t.box.y + t.box.h, `${b.id} ย้ายลงใต้ป้ายตัวที่เล็ง`);
});

test("G15.45 ฝูงที่สตันไกลจากผู้เล่น (นอก PLAYER_ZONE) ก็ไม่ซ้อน · สตันหมดแล้วป้ายกลับบนหัวโดยไม่ซ้อน", () => {
  const sim = new Sim();
  for (let t = 0; t < 2; t += FRAME) assert.deepEqual(problems(sim.frame(stunPack(400), t)), [], `ไกล t=${t.toFixed(2)}`);
  const near = new Sim();
  for (let t = 0; t < 4; t += FRAME) {
    const mobs = stunPack(0).map((m) => ({ ...m, stun: t < 1.5 }));
    assert.deepEqual(problems(near.frame(mobs, t, "t"), "t"), [], `สตัน${t < 1.5 ? "อยู่" : "หมด"} t=${t.toFixed(2)}`);
  }
});

test("G15.45 มอนที่สตัน 5 ตัวในระยะ 60 px 300 แบบสุ่ม (บางตัวไม่สตัน มี/ไม่มีตัวที่เล็ง): ไม่ซ้อนกัน ไม่ทับตัวหรือป้ายชื่อผู้เล่น", () => {
  seed = 45;
  for (let k = 0; k < 300; k++) {
    const mobs = packNear(5).map((m, i) => ({ ...m, y: m.y + 30, stun: i < 3 || rnd() < 0.5 }));
    const target = k % 3 === 0 ? undefined : mobs[k % 5]!.id;
    const sim = new Sim(k % 2 === 1);
    for (let t = 0; t < 0.5; t += FRAME) assert.deepEqual(problems(sim.frame(mobs, t, target), target), [], `แบบ ${k} t=${t.toFixed(2)}`);
  }
});

test("G15.45 world.ts: ตัวที่สตันได้บรรทัดถัดจากที่ป้ายสตันลงไป ทุกระยะจากผู้เล่น", () => {
  const src = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const layout = /private layoutMonsterLabels\([\s\S]*?\n  \}\n/.exec(src)?.[0] ?? "";
  assert.match(layout, /const stunned = new Set<string>\(\);/);
  assert.match(layout, /if \(low !== undefined\) feet\.set\(id, low\);\n      else if \(m\.stunLook\(now\)\) stunned\.add\(id\);/);
  assert.match(layout, /const low = feet\.get\(c\.id\) \?\? \(stunned\.has\(c\.id\) \? c\.y \+ step : undefined\);/);
  assert.match(src, /const at = stunned \? m\.y \+ 83 : below \? m\.y \+ 16 : m\.y - m\.barOffset\(\) - 15;/, "ที่ป้ายสตันเท่ากับในเทสต์");
});

// ---------------------------------------------------------------------------------------------
// (G15.46 แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) ภาพหัวหน้าในฝูงแรก (wl-bag-1920x1080): "Lv. 2  สไลม์ใบไม้" โดน "Lv. 2" ของตัวข้าง ๆ พิมพ์ทับ
// "Lv. 3  สไลม์ใบไม้" กับ "Lv. 4" ชนกัน · "Lv. 1" "Lv. 2" ใต้เท้าผู้เล่นไม่เห็นว่าเป็นของตัวไหน
// เหตุ: ตัวที่ไกลกว่าหดเป็น "Lv. N" แต่ไม่เช็กว่าป้ายสั้นยังทับป้ายเต็มของตัวที่ใกล้กว่า (ค้างตลอด ไม่ใช่ช่วงรอหด 0.15 วิ)
// ตอนนี้: เลือกตัวที่แสดงจากป้ายเล็กสุดก่อน แล้วค่อยขยายเป็นป้ายเต็มเฉพาะที่ไม่ทับป้ายใดเลย · ซ่อนเมื่อป้ายสั้นสองป้ายยังทับกัน
const ZOOMS = [{ z: 0.805, at: "1366×768" }, { z: 1, at: "1626×865" }, { z: 1.132, at: "1920×1080" }];
/** มอนในกลุ่มของทุ่งใบอ่อน (พิกัดโลก) → หน่วยเดโมรอบผู้เล่นที่ (px, py) */
const around = (members: readonly { id: string; x: number; y: number; level: number }[], px: number, py: number): Mob[] =>
  members.map((m) => ({ id: m.id, x: (m.x - px) / UNIT, y: (m.y - py) / UNIT, lv: m.level }));
/** ป้ายของตัวอื่นที่ย้ายลงแต่ไม่ได้อยู่บรรทัดแรกใต้เท้าตัวเอง (หลุดไปอยู่ใต้เท้าผู้เล่น) */
const orphans = (f: Frame, mobs: readonly Mob[], target?: string): string[] => f.boxes.flatMap((b) => {
  const m = mobs.find((x) => x.id === b.id)!;
  if (b.id === target || m.stun) return [];
  const cy = b.box.y + b.box.h / 2;
  return cy > m.y + 16 + 0.01 && f.boxes.length > 0 && Math.abs(cy - (m.y + 16)) > 30 ? [b.id] : [];
});
/** ฉากนิ่ง: เดินเฟรม 1.2 วิ แล้วตรวจ 0.3 วิสุดท้าย (หลังหด/ขยาย/ย้ายลงครบ) */
const settled = (sim: Sim, mobs: readonly Mob[], target?: string): { f: Frame; bad: string[] } => {
  let bad: string[] = [];
  let f!: Frame;
  for (let t = 0; t <= 1.2 + 1e-9; t += FRAME) {
    f = sim.frame(mobs, t, target);
    if (t >= 0.9) bad = bad.concat(problems(f, target).map((p) => `${p} t=${t.toFixed(2)}`));
  }
  return { f, bad };
};
const FIRST = ["p31", "p25"].map((id) => MEADOW_PACKS.find((p) => p.id === id)!);
/** มอนในฝูงทุ่งใบอ่อนเดินเล่นได้ไม่เกิน 40 px โลกจากบ้าน (MEADOW_PACK_RULES.wander) */
const WANDER = 40;
const wander = <T extends { x: number; y: number }>(m: T): T => {
  const a = rnd() * Math.PI * 2, r = WANDER * Math.sqrt(rnd());
  return { ...m, x: m.x + r * Math.cos(a), y: m.y + r * Math.sin(a) };
};

test("G15.46 ฝูงแรกจริง (p31 Lv 1/2 ที่ประตู · p25 Lv 2–4) แต่ละตัวเดินเล่นสุ่มไม่เกิน 40 px: ผู้เล่นยืนทุกจุดรอบฝูงทุก 50 px · 3 ขนาดจอ มี/ไม่มีตัวที่เล็ง: ฉากนิ่งไม่มีป้ายทับกัน", () => {
  seed = 31;
  assert.deepEqual(FIRST.map((p) => p.members.map((m) => m.level).sort().join("")), ["11122", "22334"], "ฝูงแรกยังเป็นชุดเดิม");
  let scenes = 0, shown = 0, all = 0;
  for (const pack of FIRST) {
    const xs = pack.members.map((m) => m.x), ys = pack.members.map((m) => m.y);
    for (let px = Math.min(...xs) - 200; px <= Math.max(...xs) + 200; px += 50) {
      for (let py = Math.min(...ys) - 200; py <= Math.max(...ys) + 200; py += 50) {
        for (const [i, { z, at }] of ZOOMS.entries()) {
          const mobs = around(pack.members.map(wander), px, py);
          const near = [...mobs].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0]!;
          const target = (px + py + i) % 100 === 0 ? near.id : undefined;
          const { f, bad } = settled(new Sim(false, true, z), mobs, target);
          assert.deepEqual(bad, [], `${pack.id} ผู้เล่น (${px}, ${py}) ${at}`);
          assert.deepEqual(orphans(f, mobs, target), [], `${pack.id} ผู้เล่น (${px}, ${py}) ${at}: ป้ายหลุดไปใต้เท้าผู้เล่น`);
          scenes++; shown += f.boxes.length; all += mobs.length;
        }
      }
    }
  }
  // ซ่อนเฉพาะที่จำเป็น: ส่วนใหญ่ยังเห็นเลเวล (ฉากที่ผู้เล่นยืนกลางฝูงซ่อนมากกว่า)
  assert.ok(scenes > 500 && shown / all > 0.75, `${scenes} ฉาก เห็นป้าย ${Math.round((100 * shown) / all)}%`);
});

test("G15.46 ภาพหัวหน้า: สองตัวเหนือผู้เล่น (นอกเขตย้ายลง) ห่าง 70 px จอ · ป้ายเต็มของตัวใกล้กับ Lv. N ของตัวไกล", () => {
  // ที่ 1920×1080: สไลม์ Lv 2 สองตัวที่ (−30, −120) และ (+40, −120) px จอจากผู้เล่น
  const z = 1.132, d = (v: number) => v / z / UNIT;
  const mobs: Mob[] = [{ id: "a", x: d(-30), y: d(-110), lv: 2 }, { id: "b", x: d(40), y: d(-122), lv: 2 }];
  const { f, bad } = settled(new Sim(false, true, z), mobs);
  assert.deepEqual(bad, []);
  assert.deepEqual(f.boxes.map((b) => b.mode).sort(), ["short", "short"], "ตัวใกล้หดด้วย เพราะ Lv. N ของตัวไกลวางข้างป้ายเต็มไม่ได้ · ทั้งคู่ยังเห็นเลเวล");
});

test("G15.46 ป้ายสั้นสองป้ายยังทับกัน: ตัวที่ไกลกว่าซ่อน (หลอดเลือดยังอยู่) · ตัวที่เล็งได้ป้ายเต็มเสมอ", () => {
  // ฝูงไกลผู้เล่น สองตัวยืนห่างกัน 10 หน่วย: "Lv. 3" สองป้ายวางคู่กันไม่ได้
  const mobs: Mob[] = [{ id: "n", x: 400, y: 300 }, { id: "f", x: 410, y: 302 }];
  const { f, bad } = settled(new Sim(), mobs);
  assert.deepEqual(bad, []);
  assert.deepEqual(f.boxes.map((b) => `${b.id}:${b.mode}`), ["n:full"], "ตัวไกลซ่อน ตัวใกล้ได้ป้ายเต็มคืน");
  const aimed = settled(new Sim(), mobs, "f");
  assert.deepEqual(aimed.bad, []);
  assert.deepEqual(aimed.f.boxes.map((b) => `${b.id}:${b.mode}`), ["f:full"], "ตัวที่เล็งแสดงเต็ม อีกตัวซ่อน");
});

test("G15.46 ตัวที่ยืนชิดผู้เล่นจนใต้เท้าตัวเองทับตัวผู้เล่น: ไม่ย้ายป้ายไปใต้เท้าผู้เล่น (แบบเดิมย้าย) · ตัวที่เล็งยังย้ายได้", () => {
  // สองตัวยืนหลังผู้เล่น: บนหัวทับป้ายชื่อ · ใต้เท้าตัวเองทับตัวผู้เล่น
  const mobs: Mob[] = [{ id: "r", x: 10, y: -50, lv: 2 }, { id: "l", x: -25, y: -40, lv: 1 }];
  const old = settled(new Sim(false, true, Z, true), mobs).f;
  assert.ok(orphans(old, mobs).length > 0, "แบบก่อน G15.46 ป้ายไปอยู่ใต้เท้าผู้เล่นจริง (เทสต์จับปัญหาเดิมได้)");
  const { f, bad } = settled(new Sim(), mobs);
  assert.deepEqual(bad, []);
  assert.deepEqual(orphans(f, mobs), []);
  const aimed = settled(new Sim(), mobs, "r");
  assert.deepEqual(aimed.bad, []);
  const r = aimed.f.boxes.find((b) => b.id === "r")!;
  assert.equal(r.mode, "full");
  assert.ok(r.box.y >= aimed.f.body.y + aimed.f.body.h, "ตัวที่เล็งอยู่ใต้เท้าผู้เล่น (วงเล็งบอกว่าเป็นตัวไหน)");
});

test("G15.46 ฝูงสุ่ม 400 แบบ (4–6 ตัว บ้านห่างกัน ≥ 95 px โลก เดินเล่น 40 px บางตัวมาตีผู้เล่น · ผู้เล่นสุ่มรอบฝูง · 3 ขนาดจอ): ฉากนิ่งไม่มีป้ายทับกัน", () => {
  seed = 46;
  for (let k = 0; k < 400; k++) {
    const n = 4 + (k % 3);
    const pts: { x: number; y: number }[] = [];
    while (pts.length < n) {
      const p = pts.length === 0 ? { x: 0, y: 0 } : { x: pts[Math.floor(rnd() * pts.length)]!.x + (rnd() * 2 - 1) * 110, y: pts[Math.floor(rnd() * pts.length)]!.y + (rnd() * 2 - 1) * 90 };
      if (pts.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= 95)) pts.push(p);
    }
    const px = (rnd() * 2 - 1) * 260, py = (rnd() * 2 - 1) * 220;
    // เดินเล่นรอบบ้าน · บางตัววิ่งมาตีผู้เล่น (ยืนรอบตัวในระยะ 90 px)
    const members = pts.map((p, i) => {
      const chase = rnd() < 0.25, a = rnd() * Math.PI * 2, r = 90 * Math.sqrt(rnd());
      return { id: "m" + i, ...(chase ? { x: px + r * Math.cos(a), y: py + r * Math.sin(a) } : wander(p)), level: 1 + Math.floor(rnd() * 4) };
    });
    const { z, at } = ZOOMS[k % 3]!;
    const mobs = around(members, px, py);
    const target = k % 4 === 0 ? mobs[k % n]!.id : undefined;
    const { f, bad } = settled(new Sim(k % 2 === 1, true, z), mobs, target);
    assert.deepEqual(bad, [], `แบบ ${k} ${at} ผู้เล่น (${Math.round(px)}, ${Math.round(py)}) ฝูง ${JSON.stringify(members.map((m) => [Math.round(m.x), Math.round(m.y)]))}`);
    assert.deepEqual(orphans(f, mobs, target), [], `แบบ ${k}: ป้ายหลุดไปใต้เท้าผู้เล่น`);
  }
});

test("G15.46 ไม่กระพริบ: ฝูงแรกเดินเล่น ±6 หน่วย 20 วิ ผู้เล่นยืนข้างฝูง · ป้ายเปลี่ยนแบบไม่บ่อย และทับกันไม่นาน", () => {
  seed = 64;
  for (const pack of FIRST) {
    const base = around(pack.members, pack.x + 120, pack.y + 40);
    const phase = base.map(() => rnd() * 6);
    const sim = new Sim(false, true, 1.132);
    const last = new Map<string, string>();
    let changes = 0, overlapRun = 0, worstRun = 0;
    for (let t = 0; t < 20; t += FRAME) {
      const mobs = base.map((m, i) => ({ ...m, x: m.x + 6 * Math.sin(phase[i]! + t * (0.7 + i * 0.11)), y: m.y + 6 * Math.cos(phase[i]! + t * (0.5 + i * 0.07)) }));
      const f = sim.frame(mobs, t);
      for (const m of base) {
        const p = f.places.get(m.id)!;
        const key = p.mode + (p.mode === "hidden" ? "" : "|" + (f.lines.get(m.id)?.indexOf(p.y) ?? -1));
        if (last.has(m.id) && last.get(m.id) !== key) changes++;
        last.set(m.id, key);
      }
      overlapRun = problems(f).length > 0 ? overlapRun + FRAME : 0;
      worstRun = Math.max(worstRun, overlapRun);
    }
    assert.ok(changes <= base.length * 4, `${pack.id}: ป้ายเปลี่ยน ${changes} ครั้งใน 20 วิ`);
    assert.ok(worstRun <= LABEL_LAYOUT.shrinkS + 3 * FRAME, `${pack.id}: ทับกันต่อเนื่องนานสุด ${worstRun.toFixed(2)} วิ`);
  }
});

// ---------------------------------------------------------------------------------------------
// (G15.66 แชมป์ 31 ธ.ค. 2026 หัวหน้าสั่ง) ภาพ oak-2: บอสถูกรุม 5 คน ป้ายตัวที่เล็งลงไปขอบล่างจอทับแถบสกิล
const bodyAt = (x: number, y: number): LabelBox => ({ x: x - BODY.halfW, y: y - BODY.top, w: 2 * BODY.halfW, h: BODY.top + BODY.bottom });
const boss = (bodies: readonly LabelBox[], pinned = true): LabelCandidate => {
  const gap = R.gap, step = (20 / UNIT) * S + gap;
  const c: LabelCandidate = { id: "boss", x: 0, y: -190, full: 175, short: 45, h: (20 / UNIT) * S, rank: 0, pinned };
  c.lines = labelLines(c, 16, bodies, gap, step, 8);
  return c;
};

test("G15.66 บอสถูกรุม: ไม่มีที่ติดตัว = ไม่วาดป้าย (แบบเดิมไล่ลงใต้เท้าผู้เล่นคนสุดท้าย) · มีที่ว่าง = อยู่ไม่เกิน 2.5 บรรทัดใต้เท้าบอส", () => {
  const step = (20 / UNIT) * S + R.gap;
  // คนยืนหน้าบอสเรียงลงมา 4 แถว · บนหัวบอสเป็นกรอบบอสของ HUD
  const crowd = [bodyAt(-70, 40), bodyAt(40, 60), bodyAt(-60, 150), bodyAt(30, 170), bodyAt(0, 270)];
  const panel = { x: -170, y: -230, w: 340, h: 90 };
  const far = feetLines(0, 16, 175, (20 / UNIT) * S, crowd, R.gap, step, 8);
  assert.ok(far[0]! > 16 + 2 * AIM_REACH * step, "กติกาบรรทัดเดิมไปไกลจากบอสจริง (เทสต์จับปัญหาเดิมได้)");
  const lay = new MonsterLabelLayout();
  for (let t = 0; t < 2; t += FRAME) assert.equal(lay.place([boss(crowd)], [...crowd, panel], t, R).get("boss")!.mode, "hidden");
  // คนถอยออก: ป้ายกลับมาใต้เท้าบอสหลังว่างต่อเนื่อง 0.6 วิ
  let at = -1, y = 0;
  for (let t = 2; t < 4; t += FRAME) {
    const p = lay.place([boss([])], [panel], t, R).get("boss")!;
    if (p.mode === "full" && at < 0) { at = t; y = p.y; }
  }
  assert.ok(at >= 2 + LABEL_LAYOUT.growS - 2 * FRAME && at < 2.7, `กลับมา ${at.toFixed(2)}`);
  assert.equal(y, 16);
  assert.equal(AIM_REACH, 2.5);
  // สุ่มคนรุม 300 แบบ: ป้ายที่วาดอยู่บนหัวหรือใต้เท้าบอสไม่เกิน 2.5 บรรทัด และไม่ทับอะไร
  seed = 66;
  for (let k = 0; k < 300; k++) {
    const men = Array.from({ length: 5 }, () => bodyAt((rnd() * 2 - 1) * 140, rnd() * 260 - 40));
    const p = new MonsterLabelLayout().place([boss(men)], [...men, panel], 0, R).get("boss")!;
    if (p.mode === "hidden") continue;
    assert.ok(p.y === -190 || (p.y >= 16 && p.y <= 16 + AIM_REACH * step + 1e-6), `แบบ ${k} y=${p.y}`);
    const c = boss(men);
    const b = { x: -c.full / 2, y: p.y - c.h / 2, w: c.full, h: c.h };
    assert.ok(![...men, panel].some((r) => boxesHit(b, r, 0)), `แบบ ${k} ทับ`);
  }
});

test("G15.66 ป้ายทับ HUD = ไม่วาด ทั้งตัวที่เล็งและตัวอื่น · ตัวที่เพิ่งเล็งขึ้นป้ายทันที · ตัวที่เล็งได้ที่ก่อนป้ายของตัวอื่น", () => {
  const bar = { x: -200, y: 90, w: 400, h: 60 };
  const out = new MonsterLabelLayout().layout([mob("aim", 0, 100, 1, { pinned: true }), mob("x", 150, 100, 2), mob("free", 0, 0, 3)], [bar], 0, O);
  assert.deepEqual([out.get("aim"), out.get("x"), out.get("free")], ["hidden", "hidden", "full"]);
  // ซ่อนเพราะตัวใกล้กว่า แล้วถูกเล็ง: ขึ้นเฟรมนั้นเลย
  const lay = new MonsterLabelLayout();
  assert.equal(lay.layout([mob("n", 0, 0, 1), mob("f", 10, 0, 2)], [], 0, O).get("f"), "hidden");
  const aim = lay.layout([mob("n", 0, 0, 1), mob("f", 10, 0, 2, { pinned: true })], [], FRAME, O);
  assert.deepEqual([aim.get("n"), aim.get("f")], ["hidden", "full"]);
  // บนหัวตัวที่เล็งถูกบัง บรรทัดใต้เท้ามีป้ายสั้นของตัวอื่น: ตัวที่เล็งได้บรรทัดนั้น
  const lid = { x: -60, y: -110, w: 120, h: 20 };
  const p = new MonsterLabelLayout().place([mob("aim", 0, -100, 5, { pinned: true, lines: [16] }), mob("n", 10, 16, 1)], [lid], 0, O);
  assert.deepEqual([p.get("aim"), p.get("n")!.mode], [{ mode: "full", y: 16 }, "hidden"]);
});

test("G15.66 กรอบที่ป้ายห้ามทับ: คอม = แถบสกิล เมนู แชต แผนที่ย่อ · มือถือรวมแป้นเดินและปุ่มสกิล · ช่องกรอบมอนเฉพาะตอนขึ้น", () => {
  const b = blockRects(1366, 768, 85);
  const boxes = labelKeepOut(1366, 768, 85, false);
  for (const want of [b.hotbar, b.menu, b.chat, b.shortcuts, b.status]) assert.ok(boxes.some((r) => r.x === want.x && r.y === want.y && r.w === want.w && r.h === want.h));
  assert.equal(boxes.length, 8);
  // ในเกมจริงที่ 1366×768: ปุ่มพุ่ง/โจมตี (395–528, 652–683) · ปุ่มชุดบัฟ (28–149, 217–255) · ท้ายกล่องเควสที่สอง (1048–1342, ถึง 460)
  for (const [x, y] of [[396, 654], [527, 682], [30, 220], [148, 253], [1050, 458], [1340, 458]] as const) assert.ok(boxes.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h), `${x},${y}`);
  assert.deepEqual(labelKeepOut(1366, 768, 85, true)[0], monsterPanelPlace(1366, 768, 85).box);
  try {
    const inset = { t: 0, r: 0, b: 0, l: 0 };
    setTouchHud(inset);
    for (const [w, h] of [[393, 676], [844, 390]] as const) {
      const touch = labelKeepOut(w, h, 85, false);
      for (const z of touchZones(w, h, inset)) assert.ok(touch.some((r) => r.x === z.x && r.y === z.y && r.w === z.w && r.h === z.h), `${w}×${h}`);
      assert.equal(labelKeepOut(w, h, 85, true).length, touch.length + 1);
      // ในเกมจริง: ปุ่มรับชุดบัฟและกล่องของขวัญ
      for (const [x, y] of w < h ? [[279, 163], [383, 199], [280, 241], [318, 241]] : [[695, 111], [799, 147], [835, 142]]) assert.ok(touch.some((r) => x! >= r.x && x! <= r.x + r.w && y! >= r.y && y! <= r.y + r.h), `${w}×${h} ${x},${y}`);
      assert.ok(!touch.some((r) => r.x < w / 2 && r.x + r.w > w / 2 && r.y < h / 2 && r.y + r.h > h / 2), "ตัวเรากลางจอไม่โดน");
    }
  } finally {
    setTouchHud(undefined);
  }
});

test("G15.66 world.ts / FieldScene: ส่งกรอบ HUD ให้ป้าย · ป้ายคนอื่นที่ทับ HUD ไม่วาด ป้ายตัวเราวาดเสมอ", () => {
  const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const world = read("../src/art/world/world.ts");
  assert.match(world, /if \(box && !p\.isSelf\) \{\n[\s\S]{0,260}?hud\.some\(\(r\) => boxesHit\(at, r, pad\)\)/);
  assert.match(world, /rank: m\.targeted \? AIM_RANK :/);
  assert.match(read("../src/scenes/FieldScene.ts"), /setLabelKeepOut\?\.\(\(\) => labelKeepOut\(.*!!this\.monsterPanel\?\.visible, !!this\.social\?\.duel\)\);/);
});
