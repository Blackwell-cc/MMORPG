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
import { textWidth } from "./font-width.ts";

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

test("G4.52 มือถือจอแคบ: ช่อง MP พอสำหรับข้อความกว้างสุดของทุกแบบ ทุกสกิล ทุกระดับ", () => {
  const css = readFileSync(new URL("../src/ui/mobile.css", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(css, /@media \(max-width:410px\),\(max-width:880px\) and \(orientation:landscape\)\{\n[^@]*\.skw-info-icon\{grid-row:1;[^@]*\.skw-info-value\{grid-column:1\/-1\}/);
  assert.match(css, /@media \(max-width:340px\),\(max-width:720px\) and \(orientation:landscape\)\{\n[^@]*\.skw-info-value\{font-size:13px\}/);
  const before = MANA_BY_RANK.plan;
  const texts = new Set<string>();
  try {
    for (const plan of ["flat", "light", "medium"] as const) {
      MANA_BY_RANK.plan = plan;
      for (const job of SKILL_CLASSES) for (const s of CLASS_SKILLS[job].book.values()) for (let r = 0; r <= s.maxRank; r++) texts.add(skillManaText(s.id, r));
    }
  } finally { MANA_BY_RANK.plan = before; }
  assert.ok(texts.has("35 → 36 MP"));
  const widest = (px: number) => Math.max(...[...texts].map((t) => textWidth(t, px, "Prompt-SemiBold.ttf")));
  // แผงรายละเอียด: ขอบนอก 6+6 ขอบใน 10+10 · 12 คอลัมน์ห่าง 6 ช่องละ 4 คอลัมน์ · ช่องมีขอบใน 6+6 (จอแคบสุด 3+3) เส้น 1+1 · ไอคอนข้างเลข 18+8
  const box = (panel: number) => ((panel - 32 - 66) / 12) * 4 + 18 - 14;
  assert.ok(widest(14) > box(360) - 26, "ผังเดิมล้นจริงที่ 360 (เทสต์จับปัญหาเดิมได้)");
  for (let w = 320; w <= 480; w++) assert.ok(widest(w <= 340 ? 13 : 14) + 1 <= box(w) + (w <= 340 ? 6 : 0) - (w <= 410 ? 0 : 26), `จอตั้งกว้าง ${w}`);
  for (let w = 568; w <= 960; w++) assert.ok(widest(w <= 720 ? 13 : 14) + 1 <= box(Math.max(300, w * 0.46)) + (w <= 720 ? 6 : 0) - (w <= 880 ? 0 : 26), `จอนอนกว้าง ${w}`);
});
