// (G18.87 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) งานแมพที่ทำซ้ำทุกเฟรม (coord/slow-laptop-g1883.md ข้อ 3)
// 1. วางแผนโหลดไฟล์แมพ (requestView) ใหม่เฉพาะเมื่อกล้องเลื่อน ≥ 32, ไฟล์เสร็จ, ซูม/ทิศเดินเปลี่ยน หรือทุก 10 เฟรม
// 2. ของประกอบ: ลอง setTransform แทน save/restore แล้ว ที่ CPU ช้าลง 4 เท่าไม่เร็วขึ้น (restore กับการคืนเมทริกซ์ใช้เวลาเท่ากัน) จึงคงแบบเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { REPLAN_FRAMES, REPLAN_MOVE, REPLAN_TURN_DEG, ViewPlanGate } from "../src/art/world/view-plan-gate.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const V = { x: 4652, y: 3331, width: 1697, height: 954 };
const at = (dx: number, dy = 0) => ({ ...V, x: V.x + dx, y: V.y + dy });
const deg = (d: number) => ({ x: Math.cos((d * Math.PI) / 180), y: Math.sin((d * Math.PI) / 180) });
/** เฟรมที่วางแผน: เรียก due แล้ว settle แบบที่ update() ทำทุกเฟรม */
const frames = (g: ViewPlanGate, list: Array<Parameters<ViewPlanGate["due"]>>, settleKey = (i: number) => list[i]![3]) =>
  list.flatMap((args, i) => {
    const plan = g.due(...args);
    g.settle(settleKey(i));
    return plan ? [i] : [];
  });

test("G18.87 gate: the first frame plans; a still camera plans again only every 10 frames", () => {
  assert.equal(REPLAN_FRAMES, 10);
  const g = new ViewPlanGate();
  assert.deepEqual(frames(g, Array.from({ length: 25 }, () => [V, 1, undefined, "k"] as const)), [0, 10, 20]);
});

test("G18.87 gate: the camera moving under 32 does not plan; 32 or more on either side does (from the last plan, not the last frame)", () => {
  assert.equal(REPLAN_MOVE, 32);
  const h = deg(0);
  // เดินขวาทีละ 10: วางแผนที่ 0 แล้ว 40 (ห่างแผนก่อน 40) 80 120
  assert.deepEqual(frames(new ViewPlanGate(), Array.from({ length: 13 }, (_, i) => [at(i * 10), 1, h, "k"] as const)), [0, 4, 8, 12]);
  // ขึ้นทีละ 16: ครบ 32 ทุกสองเฟรม
  assert.deepEqual(frames(new ViewPlanGate(), Array.from({ length: 5 }, (_, i) => [at(0, -16 * i), 1, deg(-90), "k"] as const)), [0, 2, 4]);
  // พุ่ง (dash) 40 ต่อเฟรม: ทุกเฟรม · วาร์ป (กล้องกระโดด) ทันที
  assert.deepEqual(frames(new ViewPlanGate(), Array.from({ length: 4 }, (_, i) => [at(i * 40), 1, h, "k"] as const)), [0, 1, 2, 3]);
  assert.deepEqual(frames(new ViewPlanGate(), [[V, 1, undefined, "k"], [at(3000, 900), 1, undefined, "k"]]), [0, 1]);
});

test("G18.87 gate: zoom (view size or decode scale), starting/stopping a walk or turning more than 20° plans at once", () => {
  assert.equal(REPLAN_TURN_DEG, 20);
  const g = () => new ViewPlanGate();
  assert.deepEqual(frames(g(), [[V, 1, undefined, "k"], [{ ...V, width: V.width * 0.95, height: V.height * 0.95 }, 1, undefined, "k"]]), [0, 1], "ซูม: กรอบกล้องเล็กลง");
  assert.deepEqual(frames(g(), [[V, 1, undefined, "k"], [V, 1.25, undefined, "k"]]), [0, 1], "สเกลถอดรหัสเปลี่ยน (ภาพต้องคมขึ้น)");
  assert.deepEqual(
    frames(g(), [[V, 1, undefined, "k"], [V, 1, deg(0), "k"], [V, 1, deg(10), "k"], [V, 1, deg(25), "k"], [V, 1, deg(30), "k"], [V, 1, undefined, "k"]]),
    [0, 1, 3, 5],
    "เริ่มเดิน · เลี้ยว 10° ไม่ · 25° จากแผนก่อน = วางแผน · 30° (ห่างแผนก่อน 5°) ไม่ · หยุด",
  );
});

test("G18.87 gate: a file that finished or was released between frames plans on the next frame; the plan's own starts and releases do not", () => {
  const g = new ViewPlanGate();
  assert.equal(g.due(V, 1, undefined, "c0 p0"), true);
  g.settle("c0 p6"); // แผนนี้เริ่ม 6 ไฟล์เอง
  assert.equal(g.due(V, 1, undefined, "c0 p6"), false, "ไม่มีอะไรเปลี่ยนนอกเฟรม");
  g.settle("c0 p6");
  assert.equal(g.due(V, 1, undefined, "c1 p5"), true, "ไฟล์หนึ่งเสร็จระหว่างเฟรม");
  g.settle("c1 p6");
  assert.equal(g.due(V, 1, undefined, "c1 p6"), false);
  g.touch();
  assert.equal(g.due(V, 1, undefined, "c1 p6"), true, "touch() = บังคับวางแผนเฟรมหน้า");
});

test("G18.87 counters: a prop in view without its picture counts as waiting (not drawn) for that frame; plans count the frames that planned", () => {
  const art = src("art/world/map-art.ts").replace(/\r\n/g, "\n");
  assert.match(art, /const img = this\.bitmap\(s\.file\);\n    if \(!img\) \{\n      this\.stat\.propsWaiting \+= 1;\n      return;\n    \}\n    this\.stat\.propsDrawn \+= 1;/);
  assert.match(art, /this\.stat\.propsDrawn = 0;\n    this\.stat\.propsWaiting = 0;/, "reset with propsDrawn at the start of each frame's drawing");
  assert.match(art, /if \(gate\.due\(view, this\.scale\(\), this\.heading, this\.filesKey\(\)\)\) \{\n      this\.stat\.plans \+= 1;/);
  assert.match(art, /propsWaiting: this\.stat\.propsWaiting,\n      plans: this\.stat\.plans,/);
});

