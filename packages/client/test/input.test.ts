import { test } from "node:test";
import assert from "node:assert/strict";
import { InputSender, inputVector, normalize, HeldKeyBlock, usableMoveKeys, type MoveKeys } from "../src/logic/input.ts";
import { readFileSync } from "node:fs";

const keys = (s: string) => ({ up: s.includes("W"), left: s.includes("A"), down: s.includes("S"), right: s.includes("D") });

test("input vector from WASD", () => {
  assert.deepEqual(inputVector(keys("")), { x: 0, y: 0 });
  assert.deepEqual(inputVector(keys("W")), { x: 0, y: -1 });
  assert.deepEqual(inputVector(keys("S")), { x: 0, y: 1 });
  assert.deepEqual(inputVector(keys("A")), { x: -1, y: 0 });
  assert.deepEqual(inputVector(keys("D")), { x: 1, y: 0 });
  assert.deepEqual(inputVector(keys("WD")), { x: 1, y: -1 });
  assert.deepEqual(inputVector(keys("AD")), { x: 0, y: 0 }, "opposite keys cancel");
  assert.deepEqual(inputVector(keys("WASD")), { x: 0, y: 0 });
});

test("normalize keeps diagonal speed equal to straight speed", () => {
  const d = normalize({ x: 1, y: -1 });
  assert.ok(Math.abs(Math.hypot(d.x, d.y) - 1) < 1e-12);
  assert.deepEqual(normalize({ x: 0, y: 0 }), { x: 0, y: 0 });
});

test("input sender sends only when direction changes, with increasing seq", () => {
  const s = new InputSender();
  assert.equal(s.next({ x: 0, y: 0 }), null, "standing still at start sends nothing");
  assert.deepEqual(s.next({ x: 1, y: 0 }), { seq: 1, moveX: 1, moveY: 0 });
  assert.equal(s.next({ x: 1, y: 0 }), null);
  assert.equal(s.next({ x: 1, y: 0 }), null);
  assert.deepEqual(s.next({ x: 1, y: 1 }), { seq: 2, moveX: 1, moveY: 1 });
  assert.deepEqual(s.next({ x: 0, y: 0 }), { seq: 3, moveX: 0, moveY: 0 });
});

test("input sender force resends the current direction after reconnect", () => {
  const s = new InputSender();
  s.next({ x: -1, y: 0 });
  assert.deepEqual(s.force(s.current), { seq: 2, moveX: -1, moveY: 0 });
  assert.equal(s.next({ x: -1, y: 0 }), null);
});

test("HeldKeyBlock: ปุ่มที่ค้างมาจากก่อนย้ายแมพไม่นับจนกว่าจะปล่อย ปุ่มใหม่ใช้ได้ทันที", () => {
  const none = { up: false, down: false, left: false, right: false };
  const block = new HeldKeyBlock();
  block.blockHeld({ ...none, up: true, left: true });
  assert.ok(block.active);
  // ยังกดค้างอยู่: ไม่นับ · ปุ่มขวาที่กดใหม่ใช้ได้
  assert.deepEqual(block.filter({ ...none, up: true, left: true, right: true }), { ...none, right: true });
  // ปล่อยขึ้นแล้วกดใหม่: ใช้ได้ · ซ้ายยังค้างอยู่ ยังไม่นับ
  assert.deepEqual(block.filter({ ...none, left: true }), none);
  assert.deepEqual(block.filter({ ...none, up: true, left: true }), { ...none, up: true });
  // ปล่อยทุกปุ่ม: เลิกบล็อกหมด
  block.filter(none);
  assert.ok(!block.active);
  assert.deepEqual(block.filter({ ...none, left: true }), { ...none, left: true });
  // ไม่ได้กดอะไรตอนบล็อก = ไม่มีผล
  block.blockHeld(none);
  assert.ok(!block.active);
});

/**
 * (G18.11) town-1920b ข้อ 7-2: ห้องใหม่ถึงใน 71 ms ตอนนั้นไม่มีปุ่มกดอยู่ (บล็อกไม่ทำงาน) แล้วกด A ที่ 150 ms
 * ขณะจอเปลี่ยนแมพยังบังอยู่ (แสดงอย่างน้อย 400 ms) · เดิมเกมนับ A เป็นปุ่มกดใหม่ ตัวจึงไหลใต้จอ 83 px
 */
test("usableMoveKeys: key pressed while the map-change screen still covers stays blocked until released", () => {
  const block = new HeldKeyBlock();
  const walked: string[] = [];
  const frame = (t: number, held: string, covered: boolean) => {
    const k = usableMoveKeys(block, keys(held), covered);
    const v = inputVector(k);
    if (v.x || v.y) walked.push(`${t}:${held}`);
  };
  frame(0, "", true); // ได้ตั๋ว (ปุ่มที่ค้างตอนนั้นไม่มี)
  frame(71, "", true); // ห้องใหม่ถึง จอยังบัง
  frame(150, "A", true); // กด A ระหว่างจอยังบัง
  frame(250, "AS", true);
  frame(400, "AS", false); // จอเริ่มจาง: ปุ่มเดิมยังไม่นับ
  frame(500, "S", false);
  assert.deepEqual(walked, [], "keys pressed under the map-change screen must not move the player");
  frame(600, "", false); // ปล่อยหมด
  frame(650, "D", false); // กดใหม่หลังเห็นแมพแล้ว: เดินได้ทันที
  assert.deepEqual(walked, ["650:D"]);
});

test("usableMoveKeys: not covered = only keys blocked earlier are held back", () => {
  const block = new HeldKeyBlock();
  const k: MoveKeys = keys("W");
  assert.deepEqual(usableMoveKeys(block, k, false), k);
  usableMoveKeys(block, keys("W"), true);
  assert.deepEqual(inputVector(usableMoveKeys(block, keys("WD"), false)), { x: 1, y: 0 });
});

test("FieldScene reads move keys through usableMoveKeys while the map-change screen is shown", () => {
  const src = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(src, /usableMoveKeys\(this\.heldBlock, this\.rawMoveKeys\(\), this\.transferTo !== undefined \|\| !!this\.transferScreen\?\.isShown\)/);
  assert.doesNotMatch(src, /this\.heldBlock\.filter\(/, "FieldScene must not bypass the map-change screen guard");
});
