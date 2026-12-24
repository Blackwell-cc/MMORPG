import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LABEL_LAYOUT, MonsterLabelLayout, boxesHit, type LabelCandidate, type LabelLayoutOptions } from "../src/logic/monster-labels.ts";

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
