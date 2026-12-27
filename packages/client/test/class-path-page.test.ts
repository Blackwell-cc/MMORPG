// (G15.49 แชมป์ 25 ธ.ค. 2026) หน้าเส้นทางอาชีพ: ช่องซ้ายของ Novice มีภาพ Novice ภาพเดียวกับหน้าตัวละคร วางแบบภาพ Warrior / Archer
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("G15.49 the Novice column shows the player's Novice picture from the character window, only while still a Novice", () => {
  const field = src("scenes/FieldScene.ts");
  const open = field.slice(field.indexOf("private openClassPath()"), field.indexOf("this.classPathPage.show();"));
  assert.match(open, /portrait:\(\)=>this\.growthJob==="novice"\?this\.world\.outfitPortrait\?\.\(\)\?\.url:undefined/);
  // หน้าตัวละครใช้ภาพเดียวกัน (ภาพชุดที่สวม) ก่อนภาพอื่น
  assert.match(src("ui/bag-v88.ts"), /const portrait = s\?\.outfitPortrait\?\.url \?\?/);
  assert.match(field, /outfitPortrait: this\.world\.outfitPortrait\?\.\(\)/);
});

test("G15.49 the Novice picture sits in a face box the size of the Warrior and Archer pictures; Mage stays text-only", () => {
  const page = src("ui/class-path-page.ts");
  const map = page.slice(page.indexOf("protected map("), page.indexOf("private detail("));
  assert.match(map, /const me = this\.deps\.portrait\?\.\(\);\s*if \(me\) face\(novice, "novice", "Novice", me\);/);
  assert.match(map, /face\(card, job\.id, job\.english\);/, "การ์ดขวาใช้ภาพเดิม");
  // กล่องภาพ Novice กว้างเท่ากล่องภาพในการ์ด (190) · ภาพเต็มกล่องแบบ contain เหมือนกัน
  const faceW = Number(/\.cp-face\{[^}]*width:(\d+)px/.exec(page)?.[1]);
  assert.equal(faceW, 190);
  assert.match(page, /\.cp-novice \.cp-face\{width:190px;height:210px;align-self:center\}/);
  assert.match(page, /\.cp-face img\{position:absolute;inset:0;width:100%;height:100%;object-fit:contain\}/);
  // Mage ยังไม่มีภาพ (กำลังพัฒนา): ไม่เพิ่มภาพใหม่
  const portraits = /const PORTRAIT[^=]*= \{([^}]*)\}/.exec(page)?.[1] ?? "";
  assert.deepEqual([...portraits.matchAll(/(\w+):/g)].map((m) => m[1]), ["warrior", "archer"]);
});

test("G5.90 Warrior and Archer open the picture map shared with the skill page; only Mage keeps the text page", () => {
  const page = src("ui/class-path-page.ts");
  assert.match(page, /button\(card, "ดูสายถัดไป  ›", \(\) => this\.pick\(job\)\)/);
  assert.match(page, /if \(id === "mage"\) return undefined;/);
  assert.match(page, /new WarriorCareer\(this\.host, \{ player, growth, choosing, effect: effectAtRank \}\)/);
  assert.match(page, /new ArcherCareer\(this\.host, \{ player, growth, choosing \}\)/);
  // ทั้งการ์ดกดได้ รวมภาพ
  assert.match(page, /\.cp-class button::after\{content:"";position:absolute;inset:0/);
  // หน้าสกิลเดิมไม่มีปุ่มเลือกอาชีพ
  assert.doesNotMatch(src("ui/skill-window.ts"), /choosing/);
});

test("G5.90 a successful change closes the window at once (the class-change light plays on the character); a refusal stays with its reason", () => {
  const page = src("ui/class-path-page.ts");
  const result = page.slice(page.indexOf("  result(e:"), page.indexOf("/** เปิดหน้าเส้นทางอาชีพ · job"));
  assert.match(result, /if \(e\.ok\) this\.close\(\);\s*else if \(mine\) this\.fail\(e\);/);
  assert.match(page, /override close\(\) \{\s*this\.career\?\.close\(\);\s*super\.close\(\);/, "ปิดแผนผังภาพที่เปิดอยู่ด้วย");
});

test("G5.90 the map pictures load quietly once the class quest can open, after the loading cover, cards before book icons", () => {
  assert.match(src("ui/class-choice.ts"), /if \(ready\) warmClassPath\(\);/);
  const page = src("ui/class-path-page.ts");
  const warm = page.slice(page.indexOf("export function warmClassPath"), page.indexOf("const style = "));
  assert.match(warm, /if \(warm\) return;/);
  assert.match(warm, /\[PORTRAIT\.warrior!, \.\.\.covers, \.\.\.ARCHER_CAREER_PICTURES, \.\.\.icons, advanced\]/);
  assert.match(warm, /afterCover\(\(\) => \{/);
  assert.match(src("ui/warrior-career-style.ts"), /WARRIOR_CAREER_PICTURES = \{ covers: \[root \+ "v109-jobs\.png", rampart, standards\], advanced: tiles \}/);
  assert.match(src("ui/archer-career.ts"), /ARCHER_CAREER_PICTURES = \[scenery\(1\), scenery\(2\), \.\.\.jobs\.map/);
});

test("G5.108 before the change both windows say skill points reset and come back in full, with the server's number; the change itself says how to spend them", async () => {
  const { SKILL_RESET_NOTICE, confirmClassText, classPointsReady, choicePreview } = await import("../src/logic/novice-choice.ts");
  const { GROWTH } = await import("@upclass/shared/data/growth.ts");
  const { skillPointsEarned } = await import("@upclass/shared/rules/growth.ts");
  assert.equal(GROWTH.skillPoints.classStart, skillPointsEarned(GROWTH.job.expToNext.length + 1), "คืนครบเท่าที่ Novice เก็บได้");
  assert.equal(SKILL_RESET_NOTICE, "แต้มสกิลจะรีเซ็ต · ได้คืนครบ 9 แต้มไปลงสกิลอาชีพใหม่ · สกิล Novice จะหายจากแถบลัด");
  assert.equal(confirmClassText("นักรบ"), "ยืนยันเลือก นักรบ ใช่ไหม · แต้มสกิลจะรีเซ็ต ได้คืนครบ 9 แต้ม");
  assert.equal(classPointsReady(9), "ได้คืน 9 แต้มสกิลแล้ว · กด K เปิดหน้าต่างสกิลเพื่อลงแต้ม");
  assert.match(choicePreview("mage", 10, {}), /แต้มสเตตัสที่ลงไว้อยู่เหมือนเดิม$/);
  const small = src("ui/class-choice.ts");
  assert.ok(small.indexOf('"ccw-reset", body).textContent = SKILL_RESET_NOTICE') < small.indexOf('el("button", "ccw-gold", body)'), "อยู่ก่อนปุ่มยืนยัน");
  const page = src("ui/class-path-page.ts");
  assert.match(page, /if \(!this\.error\) slot\.note\(SKILL_RESET_NOTICE\);\s*button\(actions, "เลือกอาชีพนี้"/);
  assert.match(page, /slot\.note\(confirmClassText\(job\.name\)\);\s*button\(actions, "ยืนยัน"/);
  assert.match(src("scenes/FieldScene.ts"), /if\(!e\.ok\|\|e\.repeated\)this\.classWatch\.settle\(\);[^{]*else\{const text=classPointsReady\(e\.growth\.skillPoints\);/);
});
