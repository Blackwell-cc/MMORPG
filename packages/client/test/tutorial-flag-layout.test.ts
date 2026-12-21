// (G10.50 แชมป์ 22 ธ.ค.) ธงจบบทสอน A ต้องไม่ทับป้าย NPC และ "LEVEL UP!" เหนือหัวเรา
// ตัวเลขจากภาพจริง coord/quest-trip/reward.jpg (1366×768 ซูม 100%): เท้าเราที่ (683, 383)
// ป้าย "มีนา · เจ้าหน้าที่กิลด์" กลางที่ (629, 229) กว้างราว 208 มีปุ่ม E · ข้อความรองของธงทับป้ายนี้
import { test } from "node:test";
import assert from "node:assert/strict";
import { cameraScale } from "../src/logic/camera-zoom.ts";
import {
  FLAG_DESIGN, FLAG_GAP, FLAG_MIN_SCALE, levelUpLabelBox, placeTutorialFlag, townTagBox, tutorialScale, underFlag,
  type FlagBox,
} from "../src/logic/tutorial-flag-layout.ts";
import { UNIT } from "../src/art/world/units.ts";

const REWARD = { w: 1366, h: 768, feet: { x: 683, y: 383 } };
const MINA = { center: { x: 629, y: 229 }, width: 208 };

const slotAt = (feet: { x: number; y: number }, percent: number): FlagBox => levelUpLabelBox(feet, cameraScale(percent) * UNIT);
const bottom = (b: FlagBox) => b.y + b.h;

test("G10.50 flag keeps its design place when nothing sits under it", () => {
  const p = placeTutorialFlag(1600, 900);
  assert.equal(p.how, "design");
  assert.equal(p.scale, 1);
  assert.equal(p.top, FLAG_DESIGN.top);
  assert.deepEqual(p.box, { x: 420, y: 22, w: 760, h: 251 });
  assert.equal(tutorialScale(1366, 768), Math.min(1366 / 1600, 768 / 900));
});

test("G10.50 reward.jpg: LEVEL UP slot is measured where Codex draws it", () => {
  const slot = slotAt(REWARD.feet, 100);
  // ตัวอักษรจริงในภาพอยู่ราว y 245–266 กลาง x 683 · กล่องต้องคลุมทั้งหมด
  assert.ok(slot.y <= 245 && bottom(slot) >= 266, JSON.stringify(slot));
  assert.ok(slot.x <= 683 - 65 && slot.x + slot.w >= 683 + 65, JSON.stringify(slot));
});

test("G10.50 reward.jpg: the flag clears LEVEL UP and Mina's sign hides while it shows", () => {
  const slot = slotAt(REWARD.feet, 100);
  const design = placeTutorialFlag(REWARD.w, REWARD.h).box;
  assert.ok(underFlag(slot, design), "the design place would touch LEVEL UP in the reward shot");
  const p = placeTutorialFlag(REWARD.w, REWARD.h, [slot]);
  assert.equal(p.how, "lifted");
  assert.ok(p.top >= 0);
  assert.ok(bottom(p.box) + FLAG_GAP <= slot.y, `${bottom(p.box)} vs ${slot.y}`);
  assert.equal(underFlag(slot, p.box), false);
  // ป้ายมีนา (มีปุ่ม E) แตะกรอบธง: ไม่วาดจนธงหาย
  const mina = townTagBox(MINA.center, MINA.width, true, false);
  assert.ok(underFlag(mina, p.box), JSON.stringify({ mina, flag: p.box }));
  // ป้ายเดียวกันมีเครื่องหมายเควสด้านบนก็ยังหลบ
  assert.ok(underFlag(townTagBox(MINA.center, MINA.width, true, true), p.box));
});

test("G10.50 signs below or beside the flag stay drawn", () => {
  const p = placeTutorialFlag(REWARD.w, REWARD.h, [slotAt(REWARD.feet, 100)]);
  // NPC ที่ยืนต่ำกว่า (ป้ายกลาง y 420) และ NPC ทางขวาสุดของจอ
  assert.equal(underFlag(townTagBox({ x: 683, y: 420 }, 200, false, false), p.box), false);
  assert.equal(underFlag(townTagBox({ x: 1200, y: 150 }, 150, false, false), p.box), false);
  // ป้ายที่ห่างขอบล่างธงไม่ถึงช่องห่างยังนับว่าแตะ
  const edge = bottom(p.box) + FLAG_GAP - 1;
  assert.ok(underFlag({ x: 600, y: edge, w: 120, h: 36 }, p.box));
  assert.equal(underFlag({ x: 600, y: edge + 1, w: 120, h: 36 }, p.box), false);
});

test("G10.50 1366×768: every camera zoom 100–150% keeps LEVEL UP clear and the flag on screen", () => {
  for (let percent = 100; percent <= 150; percent += 5) {
    const slot = slotAt(REWARD.feet, percent);
    const p = placeTutorialFlag(REWARD.w, REWARD.h, [slot]);
    assert.notEqual(p.how, "floor", `${percent}%`);
    assert.ok(p.top >= 0 && p.scale >= FLAG_MIN_SCALE, `${percent}% ${JSON.stringify(p)}`);
    assert.ok(bottom(p.box) + FLAG_GAP <= slot.y, `${percent}% ${bottom(p.box)} vs ${slot.y}`);
    // ธงยังอยู่กลางจอ ไม่ย่อจนเล็กกว่าขั้นต่ำเดิม
    assert.ok(Math.abs(p.box.x + p.box.w / 2 - REWARD.w / 2) < 0.001);
  }
  assert.equal(placeTutorialFlag(REWARD.w, REWARD.h, [slotAt(REWARD.feet, 150)]).how, "shrunk");
});

test("G10.50 larger screens lift only as much as needed", () => {
  const feet = { x: 960, y: 540 };
  assert.equal(placeTutorialFlag(1920, 1080, [slotAt(feet, 100)]).how, "design");
  const slot = slotAt(feet, 150);
  const p = placeTutorialFlag(1920, 1080, [slot]);
  assert.equal(p.how, "lifted");
  assert.equal(p.scale, tutorialScale(1920, 1080));
  assert.ok(bottom(p.box) + FLAG_GAP <= slot.y + 1e-9);
});

test("G10.50 a LEVEL UP slot off to the side does not move the flag", () => {
  const p = placeTutorialFlag(REWARD.w, REWARD.h, [slotAt({ x: 1300, y: 260 }, 100)]);
  assert.equal(p.how, "design");
});

test("G10.50 below 1366×768 at high zoom the flag stops at its smallest size at the screen top", () => {
  // 1280×720 ซูม 150%: ย่อถึง 0.62 ที่ขอบจอแล้วยังไม่พ้น · ธงอยู่บนสุดและเล็กสุดที่ยอม (ทับน้อยที่สุด)
  const p = placeTutorialFlag(1280, 720, [slotAt({ x: 640, y: 360 }, 150)]);
  assert.equal(p.how, "floor");
  assert.equal(p.top, 0);
  assert.equal(p.scale, FLAG_MIN_SCALE);
  // 135% ยังพ้น
  const slot = slotAt({ x: 640, y: 360 }, 135);
  const ok = placeTutorialFlag(1280, 720, [slot]);
  assert.notEqual(ok.how, "floor");
  assert.ok(bottom(ok.box) + FLAG_GAP <= slot.y);
});
