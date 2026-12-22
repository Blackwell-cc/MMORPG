// (G12.13) หน้าต่าง AUTO ใช้ภาพสกิล Mage/Archer ชุดเดิมของแถบลัด ไม่ใช่ชื่อสั้น (ไม่มีภาพใหม่)
// ตัววาดภาพดึง CSS และไฟล์ภาพ จึงตรวจจากซอร์สแทนการนำเข้า
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILLS } from "@upclass/shared/data/mage-skills.ts";
import { ARCHER_HUNT_SKILLS, isHuntSkill } from "../src/logic/auto-hunt.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("the AUTO window tries the class skill picture before the short name", () => {
  const win = src("ui/auto-window.ts");
  assert.match(win, /else if \(!autoSkillFace\(skill\.id, face\)\) \{\s*face\.textContent = shortName/);
});

test("every Archer attack AUTO can use has a picture on the existing skill board", () => {
  const board = src("ui/archer-skill-board.ts");
  const art = /export const ART[^{]*\{([\s\S]*?)\};/.exec(board)?.[1] ?? "";
  for (const id of ARCHER_HUNT_SKILLS) {
    const codex = ARCHER_SKILL_BOOK.get(id)!.codexId;
    assert.ok(codex === "tempest" || new RegExp(`\\b${codex}:`).test(art), `${id} (${codex}) has no rectangle on board.png`);
  }
});

test("every Mage attack AUTO can use is an element spell the icon sheet covers", () => {
  // mageSkillSprite: ธาตุ fire ice lightning earth spirit ขั้น 1 2 3 และ advanced มีช่องในแผ่นไอคอน
  for (const s of MAGE_SKILLS.filter((s) => isHuntSkill(s.id))) {
    assert.match(s.id, /^mage541\.(fire|ice|lightning|earth|spirit)\.(1|2|3|advanced)$/, s.id);
  }
});
