// (G5.82 แชมป์ 25 ธ.ค.) หน้าต่างสกิลของ Novice: ผังของตัวเอง 3 ท่ากดใช้ 3 ติดตัว ไอคอนรอภาพ Codex แก้ที่เดียว
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NOVICE_SKILLS } from "@upclass/shared/data/novice-skills.ts";
import { NOVICE_ICONS, skillArt } from "../src/art/ui/v109-art.ts";
import { NOVICE_LINES, NOVICE_NODES, noviceDetails, noviceEffectText, noviceTiming } from "../src/logic/novice-tree.ts";
import { learnBlock, lineCount, nodeState, SKILL_WINDOW, skillDef } from "../src/logic/skill-tree.ts";
import { changeRank, validPlan } from "../src/logic/skill-plan.ts";
import { skillDetails } from "../src/logic/skill-details.ts";
import { isPlaceableSkill } from "../src/logic/hotbar-items.ts";
import { TH } from "../src/logic/text-th.ts";

const root = path.resolve(import.meta.dirname, "..");
/** ขนาดและความโปร่งใสจากหัวไฟล์ WebP (VP8X) */
const webpSize = (b: Buffer) => {
  assert.equal(b.toString("latin1", 8, 16), "WEBPVP8X");
  return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1, alpha: (b[20]! & 16) !== 0 };
};
const novice = { jobLevel: 3, skillRanks: { "novice.slash": 1 }, skillPoints: 2, skillTree: "novice" };

test("ผัง Novice: ท่ากดใช้ 3 ช่องแถวบน ติดตัว 3 ช่องแถวล่าง ครบทุกสกิลของทีม H อยู่ในกระดาน", () => {
  assert.deepEqual(Object.keys(NOVICE_NODES).sort(), NOVICE_SKILLS.map((s) => s.id).sort());
  for (const s of NOVICE_SKILLS) {
    const n = NOVICE_NODES[s.id]!;
    assert.equal(n.line, s.kind === "passive" ? "novice-passive" : "novice-active", s.id);
    const [, , bw, bh] = SKILL_WINDOW.board;
    assert.ok(n.x >= 0 && n.x + SKILL_WINDOW.node <= bw - 120, `${s.id} อยู่ในกระดาน (เผื่อป้ายชื่อ)`);
    assert.ok(n.y >= 0 && n.y + SKILL_WINDOW.node < SKILL_WINDOW.legend && SKILL_WINDOW.legend < bh, `${s.id} อยู่เหนือคำอธิบาย`);
  }
  assert.equal(NOVICE_LINES.length, 2);
  for (const line of NOVICE_LINES) assert.ok(TH.skills.lines[line.id], `หัวแถว ${line.id} มีชื่อไทย`);
  assert.deepEqual(lineCount("novice-active", novice.skillRanks, NOVICE_NODES), { learned: 1, total: 3 });
  assert.deepEqual(lineCount("novice-passive", novice.skillRanks, NOVICE_NODES), { learned: 0, total: 3 });
  assert.equal(TH.skills.noviceTitle, "ผังสกิล Novice");
});

test("ไอคอน Novice: ตารางเดียวใน v109-art.ts ภาพของตัวเอง 256×256 ไม่ซ้ำกันและไม่ใช้ภาพ Warrior (G5.83)", () => {
  assert.deepEqual(Object.keys(NOVICE_ICONS).sort(), NOVICE_SKILLS.map((s) => s.id).sort());
  assert.equal(new Set(Object.values(NOVICE_ICONS)).size, NOVICE_SKILLS.length, "คนละภาพ");
  for (const [id, file] of Object.entries(NOVICE_ICONS)) {
    assert.match(file, /^novice-skills\//, `${id} ภาพของมือใหม่เอง`);
    assert.deepEqual(webpSize(fs.readFileSync(path.join(root, "public/art", file))), { w: 256, h: 256, alpha: true }, id);
    assert.ok(skillArt(id)?.endsWith(file), `${id} ใช้ภาพจากตาราง`);
  }
  assert.ok(skillArt("warrior.skill1")?.endsWith("v109/skill-sweep.png"), "Warrior ไม่เปลี่ยน");
});

test("แผน Novice: ตรวจกับตาราง Novice แต้มจากเซิร์ฟเวอร์ ระดับสูงสุด 5 ไม่มีเงื่อนไขก่อนเรียน", () => {
  assert.equal(skillDef("novice.push")?.name, "โล่ผลัก");
  assert.equal(skillDef("warrior.skill1")?.name, "ดาบกวาด");
  assert.equal(nodeState("novice.slash", novice.skillRanks, 2), "learned");
  assert.equal(nodeState("novice.calm", novice.skillRanks, 2), "ready", "ติดตัวเรียนได้ทันที");
  assert.equal(learnBlock("novice.push", novice.skillRanks, 0), "no-points");
  assert.equal(validPlan(novice, { "novice.push": 1, "novice.calm": 1 }), true);
  assert.equal(validPlan(novice, { "novice.push": 2, "novice.calm": 1 }), false, "เกินแต้มที่เซิร์ฟเวอร์บอก");
  assert.equal(validPlan({ ...novice, skillPoints: 9 }, { "novice.slash": 6 }), false, "เกินระดับสูงสุด");
  assert.equal(validPlan(novice, { "warrior.cleave": 1 }), false, "Novice ลงแต้มสกิล Warrior ไม่ได้");
  const rich = { ...novice, skillPoints: 9 };
  let plan = changeRank(rich, {}, "novice.slash", 1);
  for (let i = 0; i < 3; i++) plan = changeRank(rich, plan, "novice.slash", 1);
  assert.deepEqual(plan, { "novice.slash": 5 });
  assert.deepEqual(changeRank(rich, plan, "novice.slash", 1), plan, "ระดับ 5 แล้วกดเพิ่มไม่ได้");
});

test("แผงขวาของ Novice: ฟันฉับ/โล่ผลักเป็นดาเมจพื้นฐาน (ทีม H) สกิลอื่นเป็นเปอร์เซ็นต์ คูลดาวน์จากตาราง เวลาออกท่าจากท่าเดิม", () => {
  assert.equal(noviceEffectText("novice.slash", 2), "ฟันกวาดเป็นพัดด้านหน้า", "ข้อความไม่อ้างชื่อท่าอื่น");
  assert.equal(noviceEffectText("novice.body", 0), "HP สูงสุดเพิ่ม 6%", "ยังไม่เรียน = ผลระดับ 1");
  const d = skillDetails("novice.slash", 1, 2)!;
  assert.equal(d.label, "ดาเมจกายภาพพื้นฐาน");
  assert.deepEqual(d.columns.map((c) => [c.kind, c.rank, c.value]), [["actual", 1, "60"], ["plan", 2, "64"], ["next", 3, "69"]]);
  assert.equal(d.delta, "+5 หน่วย");
  // (G5.86) รายการตามระดับ: เดิมว่าง ตอนนี้บอกสิ่งที่ได้ทุกระดับ สถานะตามแผน
  assert.deepEqual(d.bonuses.map((b) => [b.level, b.state]), [[1, "active"], [2, "planned"], [3, "next"], [4, "locked"], [5, "locked"]]);
  assert.deepEqual(skillDetails("novice.push", 0, 0)!.columns.map((c) => c.value), ["ยังไม่เรียน", "50"]);
  const calm = skillDetails("novice.calm", 1, 1)!;
  assert.deepEqual(calm.columns.map((c) => c.value), ["25%", "38%"]);
  assert.equal(calm.delta, "+13%");
  assert.equal(skillDetails("novice.calm", 5, 5)!.delta, "ระดับสูงสุด");
  assert.equal(noviceTiming("novice.slash").cooldownMs, 1280);
  assert.equal(noviceTiming("novice.push").cooldownMs, 6000, "ทีม H ตั้งตามท่ากระแทกโล่");
  assert.ok((noviceTiming("novice.slash").castMs ?? 0) > 0, "ใช้เวลาออกท่าของดาบกวาด");
  assert.deepEqual(noviceTiming("novice.vigor"), {});
});

test("แถบลัด: ท่ากดใช้ของ Novice ที่เรียนแล้ววางได้ ติดตัวและยังไม่เรียนวางไม่ได้", () => {
  assert.equal(isPlaceableSkill("novice.slash", novice.skillRanks), true);
  assert.equal(isPlaceableSkill("novice.push", novice.skillRanks), false);
  assert.equal(isPlaceableSkill("novice.vigor", { "novice.vigor": 1 }), false);
  assert.equal(isPlaceableSkill("novice.slash"), true, "ยังไม่รู้ระดับ (โหลดของเดิม) ไม่ทิ้ง");
});

test("หน้าต่างสกิล: เลือกผังจาก growth.skillTree ซ่อนผังอื่น ปุ่มเส้นทางอาชีพคงเดิม", () => {
  const src = fs.readFileSync(path.join(root, "src/ui/skill-window.ts"), "utf8");
  assert.match(src, /this\.growth\?\.skillTree === "novice" \? "novice" : "warrior"/);
  assert.match(src, /n\.btn\.hidden = n\.label\.hidden = n\.row\.hidden = n\.tree !== tree/);
  assert.match(src, /this\.title\.textContent = novice \? TH\.skills\.noviceTitle : TH\.skills\.title/);
  const frame = fs.readFileSync(path.join(root, "src/ui/skill-frame.ts"), "utf8");
  assert.match(frame, /career\.textContent = "เส้นทางอาชีพ/);
});
