// (G5.86 แชมป์ 25 ธ.ค.) คำอธิบายสกิลมือใหม่: ครบหกสกิล ตัวเลขตรงกับฟังก์ชันที่เซิร์ฟเวอร์ใช้ ไม่พิมพ์ตัวเลขซ้ำในไฟล์คำ
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getMove } from "@upclass/shared/data/moves.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { moveForClass, NOVICE_SKILLS, noviceSkillDamage, noviceSkillEffect } from "@upclass/shared/data/novice-skills.ts";
import { noviceFacts, noviceLevelText, noviceLore, noviceTip } from "../src/logic/novice-lore.ts";
import { skillDetails } from "../src/logic/skill-details.ts";

const src = (f: string) => fs.readFileSync(path.join(import.meta.dirname, "../src", f), "utf8");
const numbers = (s: string) => (s.match(/\d+(\.\d+)?/g) ?? []).map(Number);

test("ครบหกสกิล: มีคำเล่าคนละแบบ ประเภท เป้าหมาย · คำเล่าไม่มีตัวเลขที่จะไม่ตรงกับเกม", () => {
  assert.equal(new Set(NOVICE_SKILLS.map((s) => noviceLore(s.id))).size, 6);
  for (const s of NOVICE_SKILLS) {
    const lore = noviceLore(s.id);
    assert.ok(lore.length >= 50 && lore.length <= 130, `${s.id} ${lore.length} ตัวอักษร (พอดีสองบรรทัด)`);
    assert.deepEqual(numbers(lore), [], s.id);
    const facts = noviceFacts(s.id)!;
    assert.ok(facts.type.startsWith(s.kind === "passive" ? "ติดตัว" : "กดใช้"), s.id);
    const reach = s.move ? moveForClass(getMove(s.move)!, true).beats[0]!.reach : undefined;
    assert.deepEqual(numbers(facts.target), reach ? [reach] : [], `${s.id} ระยะจากตารางท่า ไม่บอกจำนวนตัวตายตัว`);
  }
  assert.equal(noviceLore("warrior.skill1"), "");
  assert.equal(noviceFacts("warrior.skill1"), undefined);
});

test("รายการตามระดับ: ระดับ 1–5 ทุกสกิล ตัวเลขจาก noviceSkillDamage / noviceSkillEffect", () => {
  for (const s of NOVICE_SKILLS) {
    const rows = skillDetails(s.id, 0, 0)!.bonuses;
    assert.deepEqual(rows.map((r) => r.level), [1, 2, 3, 4, 5], s.id);
    assert.equal(new Set(rows.map((r) => r.text)).size, s.maxRank, `${s.id} ทุกระดับได้ผลต่างกัน`);
    for (const r of rows) {
      const want = noviceSkillDamage(s.id, r.level) ?? noviceSkillEffect(s.id, r.level);
      assert.equal(r.text, noviceLevelText(s.id, r.level));
      assert.equal(numbers(r.text)[0], want, `${s.id} ระดับ ${r.level}`);
    }
    assert.deepEqual(rows.map((r) => r.state), ["next", "locked", "locked", "locked", "locked"], s.id);
  }
  assert.deepEqual(skillDetails("novice.body", 5, 5)!.bonuses.map((r) => r.state), Array(5).fill("active"));
});

test("ป้ายตอนชี้แถบลัด: ชื่อ ระดับ ดาเมจหรือเปอร์เซ็นต์ มานา คูลดาวน์ ตรงตาราง · อาชีพอื่นไม่เปลี่ยน", () => {
  for (const s of NOVICE_SKILLS.filter((x) => x.kind === "active")) {
    for (const rank of [1, 2, 3, 4, 5]) {
      const tip = noviceTip(s.id, rank)!;
      assert.equal(tip.name, `${s.name} · Lv. ${rank}`);
      const all = numbers(tip.lines.join(" "));
      for (const n of [noviceSkillDamage(s.id, rank) ?? noviceSkillEffect(s.id, rank), skillMpCost(s.id, rank), s.cooldownMs / 1000]) assert.ok(all.includes(n), `${s.id} ${rank}: ${n}`);
    }
  }
  assert.equal(noviceTip("novice.push", 0)!.name, "โล่ผลัก · ยังไม่เรียน");
  assert.equal(noviceTip("warrior.skill1", 1), undefined);
  const hud = src("art/hud/art-hud.ts");
  assert.match(hud, /this\.noviceRanks = g\.skillTree === "novice" \? /);
  assert.match(hud, /noviceTip\(this\.skillOn\(d\)\?\.skillId/);
});

test("ไฟล์คำไม่มีตัวเลขเกมพิมพ์ไว้ และหน้าต่างใช้คำนี้เฉพาะสกิลมือใหม่", () => {
  const words = src("logic/novice-lore.ts").split("const WORDS")[1]!.split("\n};")[0]!;
  assert.deepEqual(numbers(words), []);
  assert.match(src("ui/skill-window.ts"), /noviceLore\(id\) \|\| effectAtRank\(id, actual\)/);
});
