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

test("G5.147 the current Novice and all five class portraits use the approved game pictures in the showcase", () => {
  const page = src("ui/class-path-page.ts");
  const map = page.slice(page.indexOf("protected map("), page.indexOf("private detail("));
  assert.match(map, /const me = this\.deps\.portrait\?\.\(\);\s*if \(me\) face\(novice, "novice", "Novice", me\);/);
  assert.match(map, /face\(choose, path\.id, path\.english\);/, "การ์ดซ้ายใช้ภาพเดิม");
  assert.match(map, /face\(stage, job\.id, job\.english\);/, "ตัวละครเต็มตัวใช้ภาพเดิม");
  assert.match(page, /\.cp-face img\{position:absolute;inset:0;width:100%;height:100%;object-fit:contain\}/);
  const portraits = /const PORTRAIT[^=]*= \{([^}]*)\}/.exec(page)?.[1] ?? "";
  assert.deepEqual([...portraits.matchAll(/(\w+):/g)].map((m) => m[1]), ["warrior", "archer", "mage", "cleric", "assassin"]);
});

test("G5.90 Every class opens the picture map shared with its skill page", () => {
  const page = src("ui/class-path-page.ts");
  assert.match(page, /button\(actions, "ดูรายละเอียดอาชีพ ›", \(\) => job\.id === "soul-binder" \? this\.showPreviewCareer\(\) : this\.pick\(job\)\)/); // (G5.243) Soul Binder has its own picture map
  assert.match(page, /new MageCareer\(this\.host, \{ player, growth, choosing \}\)/);
  assert.match(src("scenes/mage-541-picker.ts"), /new MageCareer\(panel, options.career\)/);
  assert.match(src("scenes/FieldScene.ts"), /mage:\s*MAGE_PATH/);
  assert.match(page, /new WarriorCareer\(this\.host, \{ player, growth, choosing, effect: effectAtRank \}\)/);
  assert.match(page, /new ArcherCareer\(this\.host, \{ player, growth, choosing \}\)/);
  assert.match(page, /choose\.setAttribute\("aria-pressed", String\(path\.id === job\.id\)\)/);
  assert.match(src("scenes/FieldScene.ts"), /setClassChoice:open=>\{this\.classChoiceOpen=open&&\(\(\)=>this\.classPath\?\.locked\?this\.goToTrainer\(\):this\.openClassPath\(\)\)/);
  // หน้าสกิลเดิมไม่มีปุ่มเลือกอาชีพ
  assert.doesNotMatch(src("ui/skill-window.ts"), /choosing/);
});

test("G5.118 class 2 and 3 say they are not open yet on every career page, and every look button still works", async () => {
  const { classIsOpen, OPEN_TIER, NOT_OPEN, NOT_OPEN_MAP, notOpenText } = await import("../src/logic/class-path.ts");
  assert.deepEqual([OPEN_TIER, classIsOpen(1), classIsOpen(2), classIsOpen(3)], [1, true, false, false]);
  assert.equal(NOT_OPEN, "ยังไม่เปิดให้เล่น");
  assert.equal(notOpenText(2), "คลาส 2 ยังไม่เปิดให้เล่น · เปิดดูข้อมูลก่อนได้ตามปกติ");
  assert.equal(NOT_OPEN_MAP, "คลาส 2 ขึ้นไปยังไม่เปิดให้เล่น · กดดูได้ตามปกติ");
  const dialog = src("ui/career-dialog.ts");
  assert.match(dialog, /export function lockSign[^{]*\{\s*if \(classIsOpen\(tier\)\) return;/, "คลาสที่เปิดแล้วไม่มีป้าย");
  assert.doesNotMatch(dialog, /disabled/, "ป้ายไม่ปิดปุ่ม");
  for (const f of ["ui/warrior-career.ts", "ui/portrait-career.ts"]) {
    const page = src(f);
    assert.match(page, /lockSign\(head, tier\);/, f + " หัวคอลัมน์");
    assert.match(page, /lockSign\((scene|this\.cover\(card, job\)), job\.tier\);/, f + " การ์ด");
    assert.match(page, /lockSign\((side|bio), job\.tier, "line"\);/, f + " หน้ารายละเอียด");
    assert.match(page, /NOT_OPEN_MAP, /);
    assert.match(page, /withLock\("ดู/, f + " โปรแกรมอ่านหน้าจอได้ยินด้วย");
  }
  assert.match(src("ui/class-path-page.ts"), /lockSign\(right, 2, "line"\);/, "หน้าข้อความสำรอง");
  const css = src("ui/warrior-career-style.ts");
  assert.match(css, /\.wc-lock::before\{.*v95\/lock\.png/, "กุญแจภาพเดิมของ HUD");
  assert.match(css, /\.ac-cover>\.wc-lock\{[^}]*pointer-events:none/, "ป้ายไม่ขวางการกดการ์ด");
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
  assert.match(warm, /\[PORTRAIT\.warrior!, \.\.\.covers, \.\.\.ARCHER_CAREER_PICTURES, \.\.\.MAGE_CAREER_PICTURES, \.\.\.ASSASSIN_CAREER_PICTURES, \.\.\.icons, advanced\]/);
  assert.match(warm, /afterCover\(\(\) => \{/);
  assert.match(src("ui/warrior-career-style.ts"), /WARRIOR_CAREER_PICTURES = \{ covers: \[\.\.\.Object\.values\(warriorPortraits\), rampart, standards\], advanced: tiles \}/);
  assert.match(src("ui/archer-career.ts"), /ARCHER_CAREER_PICTURES = \[scenery\(1\), scenery\(2\), \.\.\.jobs\.map/);
});

test("G5.108 before the change both windows say skill points reset and come back in full, with the server's number; the change itself says how to spend them", async () => {
  const { SKILL_RESET_NOTICE, confirmClassText, classPointsReady, classStatsReady, choicePreview } = await import("../src/logic/novice-choice.ts");
  const { GROWTH } = await import("@upclass/shared/data/growth.ts");
  const { skillPointsEarned } = await import("@upclass/shared/rules/growth.ts");
  assert.equal(GROWTH.skillPoints.classStart, skillPointsEarned(GROWTH.job.expToNext.length + 1), "คืนครบเท่าที่ Novice เก็บได้");
  assert.equal(SKILL_RESET_NOTICE, "แต้มสกิลจะรีเซ็ต · ได้คืนครบ 9 แต้มไปลงสกิลอาชีพใหม่ · สกิล Novice จะหายจากแถบลัด");
  assert.equal(confirmClassText("นักรบ"), "ยืนยันเลือก นักรบ ใช่ไหม · แต้มสกิลจะรีเซ็ต ได้คืนครบ 9 แต้ม");
  assert.equal(classPointsReady(9), "ได้คืน 9 แต้มสกิลแล้ว · กด K เปิดหน้าต่างสกิลเพื่อลงแต้ม");
  // (G4.42) แต้มสเตตัสคืนทั้งหมด บอกก่อนกด และหลังเปลี่ยนบอกจำนวน ค่าหลัก และทางไปอัปแต้ม
  assert.match(choicePreview("mage", 10), /แต้มสเตตัสที่ลงไว้ได้คืนทั้งหมด · ค่าหลักของอาชีพนี้คือ INT$/);
  assert.equal(classStatsReady("cleric", 28, 28), "คืนแต้มสเตตัส 28 แต้มแล้ว · Cleric อัป INT เพิ่มพลังโจมตีเวทและฮีล · กด C เปิดหน้าตัวละครเพื่ออัปแต้ม");
  assert.equal(classStatsReady("assassin", 0, 28), "มีแต้มสเตตัส 28 แต้ม · Assassin อัป AGI เพิ่มพลังโจมตี · กด C เปิดหน้าตัวละครเพื่ออัปแต้ม");
  assert.match(src("scenes/FieldScene.ts"), /if\(e\.ok&&!e\.repeated&&job!=="novice"\)\{const said=classStatsReady\(job,e\.statsRefunded\?\?0,e\.growth\.statPoints\);this\.hud\.notice\(said,"good"\);/);
  const small = src("ui/class-choice.ts");
  assert.ok(small.indexOf('"ccw-reset", body).textContent = SKILL_RESET_NOTICE') < small.indexOf('el("button", "ccw-gold", body)'), "อยู่ก่อนปุ่มยืนยัน");
  const page = src("ui/class-path-page.ts");
  assert.match(page, /if \(!this\.error\) slot\.note\(SKILL_RESET_NOTICE\);\s*button\(actions, spotlight \? "ยืนยันเปลี่ยนอาชีพ" : "เลือกอาชีพนี้"/);
  assert.match(page, /slot\.note\(confirmClassText\(job\.name\)\);\s*button\(actions, "ยืนยัน"/);
  assert.match(src("scenes/FieldScene.ts"), /if\(!e\.ok\|\|e\.repeated\)this\.classWatch\.settle\(\);[^{]*else\{const text=classPointsReady\(e\.growth\.skillPoints\);/);
});
