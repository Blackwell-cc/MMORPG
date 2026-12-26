// (G2.18 แชมป์) Mage กดสกิลระหว่างตีปกติ: จำปุ่มไว้แล้วร่ายต่อทันทีที่ท่าเดิมจบ และกลับไปตีมอนที่คลิกไว้
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SKILL_QUEUE_GRACE_MS, SkillQueue } from "../src/logic/skill-queue.ts";

test("G2.18 กดระหว่างท่าเดิม: ร่ายครั้งเดียวเมื่อท่าเดิมจบ", () => {
  const q = new SkillQueue();
  assert.equal(q.take(0, true), undefined, "ไม่ได้กด = ไม่ร่าย");
  q.hold("fire", 1000, 700);
  assert.equal(q.take(1100, false), undefined, "ท่าเดิมยังไม่จบ");
  assert.equal(q.take(1700, true), "fire");
  assert.equal(q.take(1701, true), undefined, "ร่ายซ้ำไม่ได้");
});

test("G2.18 กดหลายปุ่ม: ใช้ปุ่มล่าสุด · ปุ่มเก่าเกินเวลาหรือถูกล้างไม่ร่ายย้อนหลัง", () => {
  const q = new SkillQueue();
  q.hold("fire", 0, 500);
  q.hold("ice", 100, 400);
  assert.equal(q.take(500, true), "ice");
  q.hold("fire", 1000, 700);
  assert.equal(q.take(1000 + 700 + SKILL_QUEUE_GRACE_MS, false), undefined);
  assert.equal(q.take(1000 + 700 + SKILL_QUEUE_GRACE_MS + 1, true), undefined, "หมดอายุ");
  q.hold("fire", 3000, -50);
  q.clear();
  assert.equal(q.take(3001, true), undefined);
});

test("G2.18 ฉากต่อสายครบ: กดเองเข้าคิว AUTO ไม่เข้าคิว ร่ายก่อนตีปกติ และกลับไปตีเป้าที่คลิก", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(scene, /this\.hud\.notice\(this\.pressMage541\(mageSlot\),"info"\);/);
  assert.match(scene, /const skillPressed = this\.readHotbarKeys\(\);\n    if \(esc\) this\.mageQueue\.clear\(\);\n    this\.runMageQueue\(\);/);
  assert.equal(scene.split("this.castMage541(skill) === MAGE_CASTING").length - 1, 1, "AUTO เรียกตรง ไม่ผ่านคิว");
  assert.match(scene, /this\.mageResume=this\.clickAttack\.target;\n    this\.releaseRanged\(\);/);
  assert.match(scene, /if \(!this\.rangedLock && this\.clickAttack\.target === this\.mageResume\) this\.rangedLock = this\.mageResume;/);
});
