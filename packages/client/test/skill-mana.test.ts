// (G4.50) หน้าสกิล แถบลัด และ AUTO บอกมานาตามระดับ ตัวเดียวกับเซิร์ฟเวอร์
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CLASS_SKILLS, classOfSkill, SKILL_CLASSES } from "@upclass/shared/data/class-books.ts";
import { MANA_BY_RANK } from "@upclass/shared/data/mana-ranks.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { BuffClock, dueBuff } from "../src/logic/auto-buff.ts";
import { classSkillTip } from "../src/logic/class-skill-tip.ts";
import { noviceTip } from "../src/logic/novice-lore.ts";
import { skillMpOf } from "../src/logic/novice-tree.ts";
import { skillManaText } from "../src/logic/skill-mana.ts";

test("G4.50 ทุกสกิลทุกระดับ: ค่าที่หน้าจอใช้ = ค่าที่เซิร์ฟเวอร์หัก", () => {
  const before = MANA_BY_RANK.plan;
  try {
    for (const plan of ["flat", "light", "medium"] as const) {
      MANA_BY_RANK.plan = plan;
      for (const job of SKILL_CLASSES) for (const s of CLASS_SKILLS[job].book.values()) for (let r = 1; r <= s.maxRank; r++) {
        const cost = skillMpCost(s.id, r);
        assert.equal(skillMpOf(s.id, { [s.id]: r }), cost);
        if (!cost) { assert.equal(skillManaText(s.id, r), ""); continue; }
        const next = r < s.maxRank ? skillMpCost(s.id, r + 1) : cost;
        assert.equal(skillManaText(s.id, r), next > cost ? `${cost} → ${next} MP` : `${cost} MP`);
        const tip = classOfSkill(s.id) === "novice" ? noviceTip(s.id, r) : classSkillTip(s.id, { [s.id]: r });
        if (tip) assert.ok(tip.lines.join(" ").includes(`${cost} MP`), `${s.id} ${r}`);
      }
    }
    MANA_BY_RANK.plan = "medium";
    assert.equal(skillMpOf("warrior.skill1", { "novice.slash": 5 }, true), 7, "Novice ยืมท่าดาบกวาด จ่ายตามระดับฟันฉับ");
    const scene = (mp: number) => ({ now: 0, serverNow: 0, me: { hp: 100, maxHp: 100 } as never, mp, rank: () => 10, ready: () => true, foe: 50, clock: new BuffClock() });
    assert.equal(dueBuff(["warrior.guard"], scene(15)), undefined, "AUTO ไม่ขอร่ายเมื่อมานาไม่พอที่ระดับจริง");
    assert.equal(dueBuff(["warrior.guard"], scene(16)), "warrior.guard");
  } finally { MANA_BY_RANK.plan = before; }
});

test("G4.50 ไม่มีจุดไหนในหน้าจอเทียบมานากับราคาคงที่ของตาราง", () => {
  for (const f of ["scenes/FieldScene.ts", "scenes/auto-control.ts", "logic/auto-buff.ts", "logic/class-skill-tip.ts", "logic/novice-lore.ts", "art/hud/art-hud.ts", "fake/fake-link.ts", "ui/skill-window.ts"]) {
    const code = readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(code, /[<>]=?\s*[\w.?!()[\]]*\.mpCost|\$\{\w+\.mpCost\}|\bspell\.mp\b/, f);
  }
});
