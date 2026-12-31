import assert from "node:assert/strict";
import test from "node:test";
import { advancedSkills, warriorRequirements } from "../src/ui/warrior-career-data.ts";
import { classIsOpen } from "../src/logic/class-path.ts";

test("Warrior career requirements show cumulative character and job levels while both tiers stay locked", () => {
  assert.equal(warriorRequirements[2], 50);
  assert.equal(warriorRequirements[3], 80);
  assert.deepEqual([2, 3].map(classIsOpen), [false, false]);
});

test("The Warrior II book follows the sixteen approved icons in order and keeps five casts and three passives per path", () => {
  const { berserker, lionKnight } = advancedSkills;
  const skills = [...berserker, ...lionKnight];
  assert.deepEqual(skills.map(s => s.tile), Array.from({ length: 16 }, (_, i) => i));
  assert.deepEqual(skills.map(s => s.name), [
    "เขี้ยวขย้ำ", "หมาป่าทะยาน", "กงจักรคลั่ง", "หอนปลุกคลั่ง", "คมอัสนี", "กลิ่นคาวเลือด", "สัญชาตญาณอสูร", "พิโรธหมาป่า",
    "ดาบเขี้ยวสิงห์", "โล่ทลายแนว", "ราชสีห์กัมปนาท", "ปราการราชสีห์", "คมดาบพิพากษา", "โล่สะท้อนศึก", "หัวใจราชสีห์", "ราชันผ่าปฐพี",
  ]);
  for (const path of [berserker, lionKnight]) {
    assert.deepEqual(path.map(s => s.kind), ["active", "active", "active", "buff", "passive", "passive", "passive", "active"]);
  }
});
