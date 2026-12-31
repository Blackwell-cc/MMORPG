// (G3.5 แชมป์) ตารางธาตุชุดแรก: ตรงกับข้อมูล Codex · ธาตุของการตีตามอาชีพ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MONSTER_TYPES } from "../../src/data/slime.ts";
import { ELEMENTS, ELEMENT_TABLE, attackElementOf, elementEdge, elementMultiplier, weakTo, ARCHER_SKILL_ELEMENT } from "../../src/rules/elements.ts";

const THAI = { "ธรรมดา": "normal", "ไฟ": "fire", "น้ำ": "water", "พืช": "plant", "ดิน": "earth", "ลม": "wind" } as const;

test("ตารางตรงกับ data/Monster/standard/elements-v1.json ทุกช่อง", () => {
  const j = JSON.parse(readFileSync(new URL("../../../../data/Monster/standard/elements-v1.json", import.meta.url), "utf8"));
  assert.deepEqual(j.attackerRows.map((t: keyof typeof THAI) => THAI[t]), ELEMENTS);
  assert.deepEqual(j.defenderColumns.map((t: keyof typeof THAI) => THAI[t]), ELEMENTS);
  ELEMENTS.forEach((a, i) => assert.deepEqual(ELEMENT_TABLE[a], j.multipliers[i], a));
});

test("ตรงกับคอลัมน์ 'แพ้เมื่อถูกตี' ในสมุดมอน (field-guide.md) ของมอนทุ่งใบอ่อน", () => {
  const guide = readFileSync(new URL("../../../../data/Monster/field-guide.md", import.meta.url), "utf8");
  const byName = new Map(Object.values(MONSTER_TYPES).map((d) => [d.name, d]));
  let checked = 0;
  for (const line of guide.split(/\r?\n/)) {
    const c = line.split("|").map((s) => s.trim());
    const def = byName.get(c[1] ?? "");
    if (!def || c.length < 7 || !(c[2]! in THAI)) continue;
    assert.equal(def.element ?? "normal", THAI[c[2] as keyof typeof THAI], def.name);
    const weak = c[3] === "—" ? [] : c[3]!.split("·").map((s) => THAI[s.trim() as keyof typeof THAI]);
    assert.deepEqual(weakTo(def.element).sort(), weak.sort(), def.name);
    checked++;
  }
  assert.ok(checked >= 6, `checked ${checked}`);
});

test("ตัวคูณ: ได้เปรียบ 1.5 · ปกติ 1 · เสียเปรียบ 0.75 · ไม่มี 0", () => {
  assert.equal(elementMultiplier("water", "fire"), 1.5);
  assert.equal(elementMultiplier("fire", "water"), 0.75);
  assert.equal(elementMultiplier("fire", "plant"), 1.5);
  assert.equal(elementEdge("fire", "fire"), "weak");
  assert.equal(elementEdge("normal", "earth"), "normal");
  for (const a of ELEMENTS) for (const d of ELEMENTS) assert.ok([0.75, 1, 1.5].includes(elementMultiplier(a, d)));
  // ธาตุที่ยังไม่อยู่ในตาราง หรือมอนไม่มีธาตุ = ปกติ
  assert.equal(elementMultiplier("ice", "fire"), 1);
  assert.equal(elementMultiplier("fire", undefined), 1);
  assert.equal(elementMultiplier(undefined, "plant"), 1);
});

test("Novice และ Warrior ตีธรรมดาทุกท่า แม้ใช้ท่าทดลอง Archer/Mage", () => {
  for (const jobId of ["novice", "warrior", undefined])
    for (const moveId of ["warrior.basic", "warrior.cleave", "archer.brand", "archer.basic", "mage541.fire.1"])
      assert.equal(attackElementOf({ jobId, moveId }), "normal", `${jobId} ${moveId}`);
  assert.equal(attackElementOf({ jobId: "warrior", moveId: "archer.basic", burst: true }), "normal");
});

test("Archer: ธาตุตามสายสกิล · ลูกธนูปกติและสกิลร่วม = ธรรมดา · ระเบิดเพลิง = ไฟ", () => {
  assert.equal(attackElementOf({ jobId: "archer", moveId: "archer.basic" }), "normal");
  assert.equal(attackElementOf({ jobId: "archer", moveId: "archer.mark" }), "normal");
  assert.equal(attackElementOf({ jobId: "archer", moveId: "archer.volley" }), "wind");
  assert.equal(attackElementOf({ jobId: "archer", moveId: "archer.rain" }), "fire");
  assert.equal(attackElementOf({ jobId: "archer", moveId: "archer.thorns" }), "plant");
  assert.equal(attackElementOf({ jobId: "archer", moveId: "archer.basic", burst: true }), "fire");
  // (G5.204) คลาส 1 สิบสองท่า · ท่ากดใช้ของคลาส 2 (ยังล็อก) อีกสิบสอง
  assert.equal(Object.keys(ARCHER_SKILL_ELEMENT).filter((id) => !/^archer\.(?:drake|night)/.test(id)).length, 12);
  assert.equal(Object.keys(ARCHER_SKILL_ELEMENT).length, 24);
});

test("Mage: ธาตุจากรหัสสกิล · ตีปกติ = ธรรมดา", () => {
  assert.equal(attackElementOf({ jobId: "mage", moveId: "mage.basic" }), "normal");
  assert.equal(attackElementOf({ jobId: "mage", moveId: "mage541.fire.1" }), "fire");
  assert.equal(attackElementOf({ jobId: "mage", moveId: "mage541.earth.advanced" }), "earth");
  assert.equal(attackElementOf({ jobId: "mage", moveId: "mage541.ice.2" }), "ice");
  assert.equal(attackElementOf({ jobId: "mage", moveId: "mage541.mastery" }), "normal");
});
