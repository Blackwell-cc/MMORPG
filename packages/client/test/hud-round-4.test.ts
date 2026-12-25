import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { textWidth } from "./font-width.ts";
import { blockRects, hudLayout } from "../src/art/hud/v34-layout.ts";
import { HUD_PERCENT } from "../src/art/hud/hud-math.ts";
import { TH } from "../src/logic/text-th.ts";
import { CLASS_PATH_TITLE } from "@upclass/shared/data/class-path-quest.ts";
import { NUMBER_GAP, liftNumber, type NumberBox } from "../src/logic/number-lift.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const css = read("../src/art/hud/assets.ts");
const rule = (sel: string) => new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
const px = (body: string, prop: string) => Number(new RegExp(`(?:^|;)${prop}:(\\d+(?:\\.\\d+)?)px`).exec(body)?.[1] ?? NaN);
const PERCENTS = Array.from({ length: (HUD_PERCENT.max - HUD_PERCENT.min) / HUD_PERCENT.step + 1 }, (_, i) => HUD_PERCENT.min + i * HUD_PERCENT.step);

// (G15.41 แชมป์ 25 ธ.ค. 2026) เควสที่เพิ่งขึ้นเอง (QuestLine.fresh) มีป้าย NEW บนกรอบเควสขวา
test("G15.41 เควส fresh: ป้าย NEW แทนไอคอนประกาศ · เควสอื่นยังมีไอคอนเดิม · คีย์วาดใหม่รวม fresh", () => {
  const hud = read("../src/art/hud/art-hud.ts");
  const body = /setQuests\(lines: QuestLine\[\]\): void \{[\s\S]*?\n  \}\n/.exec(hud)?.[0] ?? "";
  assert.ok(body);
  assert.match(body, /l\.unit \?\? "", l\.fresh \? 1 : 0\]/, "เควสเดิมกลายเป็น fresh หรือกลับกัน ต้องวาดใหม่");
  assert.match(body, /if \(q\.fresh\) \{[\s\S]*?el\("i", "ahud-new", title\)\.textContent = TH\.town\.questNew;[\s\S]*?\} else \{[\s\S]*?notice\.src = questArt\(QUEST_UI\.notice\);/);
  assert.equal(TH.town.questNew, "NEW");
  // ข้อความและลำดับแถวเดิมไม่เปลี่ยน (ชื่อ เป้าหมาย จำนวน)
  assert.match(body, /el\("span", "", title\)\.textContent = q\.title;/);
  assert.match(body, /rows\.push\(title, row\);/);
});

test("G15.41 ป้าย NEW สไตล์เดียวกับปุ่มนำทางของกรอบ (ขอบเข้ม 2 px ไล่สี เส้นในสว่าง ตัวอักษรครีม) ไม่มีไฟล์ภาพใหม่", () => {
  const badge = rule(".ahud-new");
  const go = rule(".ahud-quest-go");
  assert.ok(badge && go);
  assert.match(badge, /border:2px solid #[0-9a-f]{6}/);
  assert.match(go, /border:2px solid #[0-9a-f]{6}/);
  assert.match(badge, /background:linear-gradient\(/);
  assert.match(badge, /box-shadow:inset 0 0 0 1px /);
  assert.match(badge, /color:#fff3cf/);
  assert.match(go, /color:#fff3cf/);
  assert.match(badge, /font:600 \d+px\/1 Prompt/);
  assert.doesNotMatch(badge, /url\(/);
});

test("G15.41 ชื่อเควสเส้นทางอาชีพพร้อมป้าย NEW พอดีกรอบ ไม่ถูกตัด · ป้ายไม่สูงกว่าไอคอน (สองเควสสูงเท่าเดิม)", () => {
  const rail = px(rule(".ahud-rail"), "width");
  const tracker = rule(".ahud-tracker");
  const pad = Number(/padding:\d+px (\d+)px/.exec(tracker)?.[1]);
  const title = rule(".ahud-tracker-title");
  const gap = px(title, "gap");
  const icon = px(rule(".ahud-tracker-title img"), "width");
  const badge = rule(".ahud-new");
  const bw = px(badge, "width"), bh = px(badge, "height");
  assert.deepEqual([rail, pad, gap, icon], [294, 15, 7, 23]);
  // ตัวอักษร NEW อยู่ในป้าย (ขอบ 2 px สองข้าง + ระยะตัวอักษร .06em × 3)
  const font = Number(/font:600 (\d+)px/.exec(badge)?.[1]);
  assert.ok(textWidth(TH.town.questNew, font, "Prompt-SemiBold.ttf") + 0.06 * font * 3 <= bw - 4 - 4, "NEW ไม่ชนขอบป้าย");
  // ชื่อหัวเควส 16 px SemiBold · ตัววัดจากไฟล์ฟอนต์ไม่คิด kerning เผื่อ 6 px
  const room = rail - pad * 2 - bw - gap;
  const name = `เควสใหม่ · ${CLASS_PATH_TITLE}`;
  const w = textWidth(name, 16, "Prompt-SemiBold.ttf");
  assert.ok(w + 6 <= room, `${Math.round(w)} px ในที่ ${room} px`);
  // ถ้าวางป้ายข้างไอคอนแทน ชื่อจะถูกตัด (เหตุที่ใช้แทนไอคอน)
  assert.ok(w > rail - pad * 2 - icon - gap - bw - gap);
  assert.ok(bh <= icon, "แถวหัวเควสสูงเท่าเดิม");
});

test("G15.41 สองเควส (เควสแรก + เควสเส้นทางอาชีพ) กับปุ่มนำทางพอดีใต้แผนที่ย่อ ไม่ชนปุ่มเมนูล่างขวา · 1366×768 และ 1920×1080 ขนาด HUD 50–110%", () => {
  const rail = rule(".ahud-rail");
  const railGap = px(rail, "gap");
  const tracker = rule(".ahud-tracker");
  const [, padTop, , padBottom] = /padding:(\d+)px (\d+)px (\d+)px/.exec(tracker)!.map(Number) as [number, number, number, number];
  const rowGap = px(tracker, "gap");
  const titleRow = Math.max(px(rule(".ahud-tracker-title img"), "width"), px(rule(".ahud-new"), "height"), 16 * 1.35);
  const lineRow = Math.max(14 * 1.35, 25 - 8);
  const card = padTop + padBottom + 2 * (titleRow + lineRow) + 3 * rowGap;
  const go = px(rule(".ahud-quest-go"), "height");
  assert.equal(railGap, 13);
  for (const [w, h] of [[1366, 768], [1920, 1080]] as const)
    for (const pc of PERCENTS) {
      const L = hudLayout(w, h, pc), b = blockRects(w, h, pc);
      const bottom: number = b.minimap.y + b.minimap.h + (railGap + card + railGap + go) * L.css;
      assert.ok(bottom + 8 <= b.menu.y, `${w}×${h} @${pc}%: ${Math.round(bottom)} vs เมนู ${Math.round(b.menu.y)}`);
    }
});

// (G15.42 แชมป์ 25 ธ.ค. 2026) เลขดาเมจตกทับชื่อมอน: ตัววาดของ Codex ตั้งเลขที่ y − 96 แต่ป้ายชื่ออยู่ที่ y − barOffset − 15
// เรขาคณิตจริง (หน่วยเดโม) ที่กล้อง 0.805: ชื่อสูง 17 / 1.23 / 0.805 ≈ 17.2 · กว้าง "Lv. 2  สไลม์ใบไม้" ~112 px จอ ≈ 113 · "Lv. 2" ~32 px จอ ≈ 32
const Z = 0.805, UNIT = 1.23;
const nameH = 17 / UNIT / Z;
const slime = (x: number, y: number, full = true, barOffset = 86): NumberBox[] => {
  const w = (full ? 112 : 32) / UNIT / Z * UNIT; // ความกว้างจอ → เดโม (ป้ายคงขนาดบนจอ)
  const at = y - barOffset - 15;
  return [
    { x: x - w / 2, y: at - nameH / 2, w, h: nameH },
    { x: x - 38, y: y - barOffset - 3, w: 76, h: 16 },
  ];
};
const hits = (a: NumberBox, b: NumberBox) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("G15.42 ก่อนแก้: เลขที่ y − 96 ทับชื่อมอนจริง · หลังยก: พ้นชื่อและหลอด เว้น NUMBER_GAP", () => {
  const boxes = slime(0, 0);
  const num = (base: number): NumberBox => ({ x: 18 - 24, y: base - 31, w: 48, h: 31 });
  assert.ok(boxes.some((b) => hits(num(-96), b)), "ตำแหน่งเดิมทับชื่อ");
  const base = liftNumber(18, -96, 48, 31, boxes);
  assert.ok(base < -96);
  assert.ok(!boxes.some((b) => hits(num(base), b)));
  assert.equal(Math.round((boxes[0]!.y - base) * 100) / 100, NUMBER_GAP, "ชิดเหนือชื่อพอดี ไม่ลอยสูงเกิน");
});

test("G15.42 ไม่มีอะไรทับ = ตำแหน่งเดิม · ไม่เลื่อนลงเด็ดขาด · กรอบนอกแนวไม่สน", () => {
  assert.equal(liftNumber(0, -96, 48, 31, []), -96);
  assert.equal(liftNumber(0, -96, 48, 31, [{ x: -20, y: -300, w: 40, h: 20 }]), -96, "กรอบสูงกว่าเลข");
  assert.equal(liftNumber(0, -96, 48, 31, [{ x: 200, y: -110, w: 40, h: 20 }]), -96, "กรอบอยู่ข้าง ๆ");
  // มอนตัวกลาง (หลอดที่ 110 แบบตัวนิ่ม): เดิมเลขทับทั้งหลอดและชื่อ → ยกพ้นชื่อ
  const mid = slime(0, 0, true, 110);
  const num = (base: number): NumberBox => ({ x: -6, y: base - 31, w: 48, h: 31 });
  assert.ok(mid.some((b) => hits(num(-96), b)));
  const base = liftNumber(18, -96, 48, 31, mid);
  assert.ok(base <= mid[0]!.y - NUMBER_GAP + 1e-9);
  // ตัวสูงมาก (หลอดที่ 140): เลขเดิมอยู่ใต้หลอดบนตัวมอน ไม่ทับอะไร = ไม่ยก
  const tall = slime(0, 0, true, 140);
  assert.ok(!tall.some((b) => hits(num(-96), b)));
  assert.equal(liftNumber(18, -96, 48, 31, tall), -96);
});

test("G15.42 ทั้งฝูงโดนพร้อมกัน (ดาบกวาด 5 ตัว ห่าง 81 หน่วย ชื่อเต็มสลับ Lv. N): ไม่มีเลขไหนทับชื่อหรือหลอดตัวไหน", () => {
  const pack = [0, 1, 2, 3, 4].flatMap((i) => slime(i * 81, (i % 2) * 12, i % 2 === 0));
  for (const critical of [false, true]) {
    const w = critical ? 96 : 48, h = critical ? 51 : 31;
    for (let i = 0; i < 5; i++) {
      const x = i * 81 + 18, y = (i % 2) * 12 - 96;
      const base = liftNumber(x, y, w, h, pack);
      const box = { x: x - w / 2, y: base - h, w, h };
      for (const b of pack) assert.ok(!hits(box, b), `ตัวที่ ${i} คริ ${critical}`);
      assert.ok(y - base < 60, "ยกไม่สูงเกินเหตุ");
    }
  }
});

test("G15.42 กรอบซ้อนกันหลายชั้นก็จบ (ยกทีละกรอบ ขึ้นอย่างเดียว)", () => {
  const tower = Array.from({ length: 12 }, (_, i) => ({ x: -30, y: -100 - i * 20, w: 60, h: 22 }));
  const base = liftNumber(0, -96, 48, 31, tower);
  assert.ok(base <= -100 - 11 * 20 - NUMBER_GAP + 1e-9);
});

test("G15.42 world.ts ส่งจุดเลขที่ยกแล้ว ไม่แก้ตัววาดของ Codex · ตัวเลขอ้างอิงตรงกับตัววาด", () => {
  const world = read("../src/art/world/world.ts");
  const painter = read("../src/art/world/codex/painters.js");
  // ค่าที่ world.ts ใช้ต้องตรงกับตัววาด (ถ้า Codex เปลี่ยน เทสต์นี้เตือน)
  assert.match(painter, /const x=clamp\(e\.x\+18,53,MAP\.width-53\);/);
  assert.match(painter, /const width=e\.broke\?126:e\.critical\?96:e\.exposed\?65:48;/);
  assert.match(painter, /const height=e\.broke\?68:caption\?51:31;/);
  assert.match(painter, /let y=e\.y-96-39\*smooth\(u\);/);
  assert.match(painter, /const y=hit\.y-93-37\*smooth\(n\);/);
  assert.match(world, /const hpW = spec\.critical \? 96 : 48, hpH = spec\.critical \? 51 : 31;/);
  // (G15.44) จุดเลขมาจาก placeNumber (มีเพดาน) แทน liftNumber · ส่งเป็น numberY / numberShift
  assert.match(world, /const hp = placeNumber\(painterX, y - 96, hpW, hpH, boxes, \{/);
  assert.match(world, /\.\.\.\(hp\.y !== y - 96 \? \{ numberY: hp\.y \+ 96 \} : \{\}\),/);
  assert.match(world, /const ny = typeof e\.numberY === "number" \? e\.numberY : undefined;/);
  // ประกายและจุดโดนยังอยู่ที่ตัวมอน: แก้เฉพาะสำเนาที่ส่งให้ paintNumbers
  assert.match(world, /paintNumbers\(ctx, numbers, now, CALM, NO_MOBS\);/);
  // เลขโล่ ป้ายโบนัส และเลขที่ผู้เล่นโดน ก็ยก (G15.44: ผ่าน placeNumber ที่มีเพดาน)
  assert.match(world, /const sh = placeNumber\(sx - 26, y - 86, 40, 20, boxes, \{/);
  assert.match(world, /const tag = placeNumber\(bx \+ 58, by - 112, 56, 16, boxes, \{/);
  assert.match(world, /const hurt = placeNumber\(readout, p\.y - 93, 80, 32, this\.numberObstacles\(now, readout, 200\), \{/);
  // กรอบที่หลบ: ชื่อตามโหมดที่วาด (G15.40) หลอด คำ BREAK ป้ายชื่อผู้เล่น
  const obstacles = /private numberObstacles\([\s\S]*?\n  \}\n/.exec(world)?.[0] ?? "";
  assert.match(obstacles, /place\?\.mode === "short"/);
  assert.match(obstacles, /if \(names && place\?\.mode !== "hidden"\)/, "G15.43 ป้ายที่ซ่อนไม่นับ");
  assert.match(obstacles, /y: \(place\?\.y \?\? spec\.at\) - h \/ 2/, "G15.43 ป้ายที่ย้ายลงหลบตามบรรทัดที่วาด");
  assert.match(obstacles, /m\.barOffset\(\)/);
  assert.match(obstacles, /m\.stunLook\(now\)/);
  assert.match(obstacles, /nameplateText\(p\)/);
});
