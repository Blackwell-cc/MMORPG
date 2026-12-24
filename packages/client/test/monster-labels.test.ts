import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LABEL_LAYOUT, LabelDrop, MonsterLabelLayout, boxesHit, type LabelBox, type LabelCandidate, type LabelDropOptions, type LabelLayoutOptions } from "../src/logic/monster-labels.ts";
import { textWidth } from "./font-width.ts";

// (G15.40 แชมป์ 25 ธ.ค. 2026) ป้ายมอนในฝูง: ตัวที่เล็ง/ชี้/ใกล้สุด/ไม่ทับใครได้ป้ายเต็ม ที่เหลือ "Lv. N" · ไม่กระพริบ · ไม่ซ่อน
const O: LabelLayoutOptions = { gap: LABEL_LAYOUT.gapPx, keep: LABEL_LAYOUT.keepPx, keepBonus: LABEL_LAYOUT.keepBonusPx, shrinkS: LABEL_LAYOUT.shrinkS, growS: LABEL_LAYOUT.growS };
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
  const out = new MonsterLabelLayout().layout([mob("near", 0, 0, 10), mob("aim", 60, 0, 300, { pinned: true })], [], 0, O);
  assert.equal(out.get("aim"), "full");
  assert.equal(out.get("near"), "short");
});

test("G15.40 ป้ายชื่อผู้เล่นนับเป็นที่ที่มีของแล้ว: ป้ายมอนที่จะทับเหลือ Lv. N", () => {
  const plate = { x: -60, y: -20, w: 120, h: 30 };
  const out = new MonsterLabelLayout().layout([mob("under", 0, 10, 1), mob("away", 300, 10, 2)], [plate], 0, O);
  assert.equal(out.get("under"), "short");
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
  const step = (t: number, aim: boolean) => lay.layout([mob("a", 0, 0, 1), mob("b", 60, 0, 200, { pinned: aim })], [], t, O);
  const s0 = step(0, true);
  assert.deepEqual([s0.get("a"), s0.get("b")], ["short", "full"]);
  const s1 = step(0.1, false);
  assert.deepEqual([s1.get("a"), s1.get("b")], ["short", "full"], "ยังไม่สลับ");
  const s2 = step(0.75, false);
  assert.deepEqual([s2.get("a"), s2.get("b")], ["full", "short"]);
  // ระยะต่างน้อย: ตัวที่เพิ่งเลิกเล็งยังเต็มต่อ อีกตัวยังสั้น · ทุกตัวยังมีป้าย
  const near = new MonsterLabelLayout();
  near.layout([mob("a", 0, 0, 100), mob("b", 60, 0, 110, { pinned: true })], [], 0, O);
  const kept = near.layout([mob("a", 0, 0, 100), mob("b", 60, 0, 110)], [], 2, O);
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
  assert.match(src, /this\.labelLayout\.layout\(/);
  assert.match(src, /activePointer/, "ตัวที่เมาส์ชี้");
  assert.match(src, /monsterLevelCaption\(/);
});

// ---------------------------------------------------------------------------------------------
// (G15.40 รอบ 2 แชมป์ 25 ธ.ค. 2026) มอนยืนชิดหลังผู้เล่น: ป้ายมอนที่จะอยู่ใต้ป้ายชื่อผู้เล่นย้ายลงใต้เท้า
// เรขาคณิตจริงที่ 1366×768 (กล้อง 0.805) หน่วยเดโม: UNIT 1.23 · ป้ายคงขนาดบนจอ s = 1/ซูม
const UNIT = 1.23, Z = 0.805, S = 1 / Z, K = 1 / UNIT, PX = S / UNIT;
const D: LabelDropOptions = { gap: LABEL_LAYOUT.gapPx * PX, keep: LABEL_LAYOUT.keepPx * PX, dropS: LABEL_LAYOUT.dropS, raiseS: LABEL_LAYOUT.raiseS };
/** ป้ายชื่อ "Lv. 1  ลอง520" ของผู้เล่นที่ (px, py) ตามสูตร layoutMonsterLabels / drawNameplates */
const plate = (px: number, py: number, mp = false): LabelBox => {
  const w = Math.max(103 * K, textWidth("Lv. 1  ลอง520", 18 * K, "Prompt-SemiBold.ttf") + 10 * K) * S;
  return { x: px - w / 2, y: py - 132 * K - 38 * K * S, w, h: (38 + (mp ? 8 : 0)) * K * S };
};
/** ป้ายสไลม์ใบไม้ (หลอดที่ 86) · ตัวที่เล็ง = ป้ายเต็มขนาด 15 ไอคอน 20 · ตัวอื่น "Lv. 4" ขนาด 13 */
const slimeLabel = (mx: number, my: number, target: boolean, feet = false): LabelBox => {
  const size = (target ? 15 : 13) / UNIT, icon = (target ? 20 : 17) / UNIT;
  const w = (target ? textWidth("Lv. 4  สไลม์ใบไม้", size, "Prompt-SemiBold.ttf") + icon + 3 / UNIT : textWidth("Lv. 4", size, "Prompt-SemiBold.ttf")) * S;
  const at = feet ? my + 16 : my - 86 - 15;
  return { x: mx - w / 2, y: at - icon * S / 2, w, h: icon * S };
};
const FRAME = 1 / 60;
const run = (drop: LabelDrop, seconds: number, at: (t: number) => LabelBox, plates: LabelBox[], t0 = 0) => {
  const out: { t: number; down: boolean }[] = [];
  for (let t = t0; t < t0 + seconds; t += FRAME) out.push({ t, down: drop.update([{ id: "m", box: at(t) }], plates, t, D).has("m") });
  return out;
};
const switches = (r: { t: number; down: boolean }[]) => r.filter((f, i) => i > 0 && f.down !== r[i - 1]!.down).map((f) => f.t);

test("G15.40 รอบ 2 ภาพที่เห็นจริง: ตัวที่เล็งยืนหลังเรา 20 หน่วย ป้ายเต็มทับป้ายชื่อ → ลงใต้เท้าแล้วไม่ทับ · ตัวหน้าเราไม่ย้าย", () => {
  const me = plate(0, 0);
  assert.ok(boxesHit(slimeLabel(0, -20, true), me, -D.keep), "ก่อนแก้: ทับป้ายชื่อ");
  assert.ok(!boxesHit(slimeLabel(0, -20, true, true), me, D.gap), "ใต้เท้า: พ้นป้ายชื่อเผื่อช่องว่าง");
  const drop = new LabelDrop();
  const r = run(drop, 1, () => slimeLabel(0, -20, true), [me]);
  assert.equal(r[0]!.down, true, "เข้าจอมาก็ทับอยู่แล้ว = ลงเลย");
  // ตัวที่อยู่หน้าเรา (ต่ำกว่าบนจอ) ป้ายบนหัวอยู่ระดับอกเรา ไม่ทับป้ายชื่อ
  for (const dy of [10, 40, 80]) assert.ok(!boxesHit(slimeLabel(0, dy, true), me, -D.keep), `หน้าเรา ${dy}`);
  // แถบทับ: มอนอยู่หลังเราถึงระดับเดียวกับเรา (0–55 หน่วย) เท่านั้น
  const band = [-60, -50, -40, -20, -5, 0, 5].filter((dy) => boxesHit(slimeLabel(0, dy, true), me, -D.keep));
  assert.deepEqual(band, [-50, -40, -20, -5, 0]);
});

test("G15.40 รอบ 2 ตัวข้าง ๆ ที่เหลือ \"Lv. 4\" แล้วพ้นป้ายชื่อ: อยู่บนหัวเหมือนเดิม · ตัวที่เล็งที่เดียวกันป้ายเต็มทับ = ลง", () => {
  const me = plate(0, 0);
  assert.ok(!boxesHit(slimeLabel(85, -20, false), me, -D.keep));
  assert.ok(boxesHit(slimeLabel(85, -20, true), me, -D.keep));
  const a = new LabelDrop(), b = new LabelDrop();
  assert.equal(run(a, 1, () => slimeLabel(85, -20, false), [me]).some((f) => f.down), false);
  assert.equal(run(b, 1, () => slimeLabel(85, -20, true), [me]).at(-1)!.down, true);
  // หลอดมานาใต้ชื่อตัวเรานับด้วย
  assert.ok(boxesHit(slimeLabel(0, 2, true), plate(0, 0, true), -D.keep) && !boxesHit(slimeLabel(0, 2, true), plate(0, 0), -D.keep));
});

test("G15.40 รอบ 2 ลงเมื่อทับต่อเนื่อง 0.15 วิ · ขึ้นเมื่อที่บนหัวว่างเผื่อช่องว่างต่อเนื่อง 1 วิ · ปิดชื่อผู้เล่น = ไม่ย้าย", () => {
  assert.equal(LABEL_LAYOUT.dropS, 0.15);
  assert.equal(LABEL_LAYOUT.raiseS, 1);
  const me = plate(0, 0);
  const drop = new LabelDrop();
  // ยืนข้าง ๆ ก่อน แล้วเดินเข้ามาหลังเรา
  const r = run(drop, 3, (t) => slimeLabel(t < 1 ? 200 : 0, -20, true), [me]);
  const [down, ...rest] = switches(r);
  assert.ok(down! - 1 >= 0.15 - 1e-9 && down! - 1 < 0.15 + 2 * FRAME, `ลงหลังทับ ${(down! - 1).toFixed(3)} วิ`);
  assert.equal(rest.length, 0);
  // เดินออกไปพ้นเผื่อช่องว่าง: ขึ้นหลัง 1 วิ
  const r2 = run(drop, 3, () => slimeLabel(200, -20, true), [me], 3);
  const [up] = switches([{ t: 3 - FRAME, down: true }, ...r2]);
  assert.ok(up! - 3 >= 1 - 1e-9 && up! - 3 < 1 + 2 * FRAME, `ขึ้นหลังว่าง ${(up! - 3).toFixed(3)} วิ`);
  // ว่างแต่ไม่เผื่อช่องว่าง (ห่างแค่ 3 px จอ) = ไม่ขึ้น
  const near = new LabelDrop();
  run(near, 1, () => slimeLabel(0, -20, true), [me]);
  const edge = me.x + me.w + 3 * PX;
  const box = slimeLabel(0, -20, true);
  const r3 = run(near, 3, () => ({ ...box, x: edge }), [me], 1);
  assert.equal(r3.every((f) => f.down), true);
  // ไม่มีป้ายชื่อ (ปิดในหน้าตั้งค่า) = ไม่มีอะไรลง
  assert.equal(new LabelDrop().update([{ id: "m", box }], [], 0, D).size, 0);
});

test("G15.40 รอบ 2 ไม่เด้งขึ้นลง: มอนยืนตีอยู่ที่ขอบพอดีชนป้ายชื่อแล้วขยับไปมา ±4 หน่วยทุกเฟรม · 20 วิ สลับไม่เกิน 1 ครั้ง ทุกระยะจากขอบ", () => {
  const me = plate(0, 0);
  // ขอบ: ป้ายบนหัวแตะขอบล่างป้ายชื่อพอดีเมื่อ y = edge
  const base = slimeLabel(0, 0, true);
  const edge = me.y + me.h - base.y;
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * 2 - 1;
  let worst = 0;
  for (let off = -14; off <= 14; off += 1) {
    const drop = new LabelDrop();
    const r = run(drop, 20, () => slimeLabel(4 * rnd(), edge + off + 4 * rnd(), true), [me]);
    worst = Math.max(worst, switches(r).length);
  }
  assert.ok(worst <= 1, `สลับมากสุด ${worst} ครั้งใน 20 วิ`);
  // มอนเดินผ่านหลังเราช้า ๆ (ชนช่วงทับ 2 วิ): ลงครั้งเดียว ขึ้นครั้งเดียว
  const walk = new LabelDrop();
  const r = run(walk, 6, (t) => slimeLabel(-240 + 80 * t + 3 * rnd(), -20 + 3 * rnd(), true), [me]);
  assert.equal(switches(r).length, 2);
});

test("G15.40 รอบ 2 ป้ายที่ทับป้ายชื่อค้างบนหัวไม่เกิน 0.15 วิต่อครั้ง (มอนเดินวนรอบตัวเรา 30 วิ)", () => {
  const me = plate(0, 0);
  const drop = new LabelDrop();
  let longest = 0, since = -1;
  for (let t = 0; t < 30; t += FRAME) {
    const x = 70 * Math.cos(t * 1.7), y = -25 + 45 * Math.sin(t * 1.1);
    const up = slimeLabel(x, y, true);
    const down = drop.update([{ id: "m", box: up }], [me], t, D).has("m");
    const bad = !down && boxesHit(up, me, -D.keep);
    if (bad) { if (since < 0) since = t; longest = Math.max(longest, t - since); } else since = -1;
  }
  assert.ok(longest <= LABEL_LAYOUT.dropS + FRAME, `ทับนานสุด ${longest.toFixed(3)} วิ`);
});

test("G15.40 รอบ 2 งานต่อเฟรม: 29 ตัว 2000 เฟรม", () => {
  const me = plate(0, 0);
  const drop = new LabelDrop();
  const mobs = Array.from({ length: 29 }, (_, i) => ({ id: String(i), x: (i % 6) * 80 - 200, y: Math.floor(i / 6) * 60 - 120 }));
  const t0 = performance.now();
  for (let f = 0; f < 2000; f++) drop.update(mobs.map((m) => ({ id: m.id, box: slimeLabel(m.x + Math.sin(f / 9 + +m.id) * 6, m.y, m.id === "3") })), [me], f * FRAME, D);
  const ms = (performance.now() - t0) / 2000;
  assert.ok(ms < 0.2, `${ms.toFixed(4)} ms ต่อเฟรม`);
});

test("G15.40 รอบ 2 world.ts: ย้ายเฉพาะป้าย (หลอดอยู่ที่เดิม) · ไม่ย้ายตัวที่สตันหรือหลอดลงเท้าอยู่แล้ว · จัดเต็ม/สั้นที่ตำแหน่งใหม่ · เลขดาเมจหลบตามที่วาด", () => {
  const src = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const layout = /private layoutMonsterLabels\([\s\S]*?\n  \}\n/.exec(src)?.[0] ?? "";
  assert.ok(layout);
  assert.match(layout, /const low = !lowered\.has\(m\) && !m\.stunLook\(now\) \? this\.monsterLabelSpec\(m, now, true\)\?\.at : undefined;/);
  assert.match(layout, /const w = c\.pinned \? c\.full : c\.short;/);
  assert.match(layout, /this\.droppedLabels = this\.labelDrop\.update\(/);
  // ย้ายก่อนจัดเต็ม/สั้น
  assert.ok(layout.indexOf("this.labelDrop.update(") < layout.indexOf("this.labelLayout.layout("));
  assert.match(layout, /overheadMpFraction\(this\.ownMp\)/, "หลอดมานาใต้ชื่อนับเป็นป้ายชื่อ");
  // วาด: ป้ายใช้ตำแหน่งใต้เท้า · หลอด (drawBar) แปลเฉพาะตัวที่อยู่ใน lowered (เมจ) เหมือนเดิม
  assert.match(src, /this\.drawMonsterLabel\(ctx, m, now, lowered\.has\(m\) \|\| this\.droppedLabels\.has\(id\), /);
  assert.match(src, /lowered\.add\(m\);\n        ctx\.save\(\);\n        ctx\.translate\(0, m\.barOffset\(\) \+ 34\);/);
  assert.doesNotMatch(src, /droppedLabels\.has\([^)]*\)\) \{\s*ctx\.save\(\);\s*ctx\.translate/);
  // ปิดชื่อมอน = ล้างชุดที่ย้าย
  assert.match(src, /this\.labelModes = new Map\(\);\n      this\.droppedLabels = new Set\(\);/);
  // G15.42: กรอบที่เลขหลบใช้ตำแหน่งป้ายตามที่วาด
  assert.match(src, /this\.monsterLabelSpec\(m, now, below \|\| this\.droppedLabels\.has\(id\)\)/);
});
