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

test("G15.49 the Novice picture sits in a face box the size of the class pictures", () => {
  const page = src("ui/class-path-page.ts");
  const map = page.slice(page.indexOf("protected map("), page.indexOf("private detail("));
  assert.match(map, /const me = this\.deps\.portrait\?\.\(\);\s*if \(me\) face\(novice, "novice", "Novice", me\);/);
  assert.match(map, /face\(card, job\.id, job\.english\);/, "การ์ดขวาใช้ภาพเดิม");
  // กล่องภาพ Novice กว้างเท่ากล่องภาพในการ์ด (190) · ภาพเต็มกล่องแบบ contain เหมือนกัน
  const faceW = Number(/\.cp-face\{[^}]*width:(\d+)px/.exec(page)?.[1]);
  assert.equal(faceW, 190);
  assert.match(page, /\.cp-novice \.cp-face\{width:190px;height:210px;align-self:center\}/);
  assert.match(page, /\.cp-face img\{position:absolute;inset:0;width:100%;height:100%;object-fit:contain\}/);
  // G5.88 Mage now has a starter portrait too.
  const portraits = /const PORTRAIT[^=]*= \{([^}]*)\}/.exec(page)?.[1] ?? "";
  assert.deepEqual([...portraits.matchAll(/(\w+):/g)].map((m) => m[1]), ["warrior", "archer", "mage"]);
});

test("G5.90 G5.88 all three first classes open the picture map shared with the skill page", () => {
  const page = src("ui/class-path-page.ts");
  assert.match(page, /button\(card, "ดูสายถัดไป  ›", \(\) => this\.pick\(job\)\)/);
  assert.match(page, /if \(!job\.branches\.length\) return this\.detail\(job\);/);
  assert.match(page, /new WarriorCareer\(this\.host, \{ player, growth, choosing, effect: effectAtRank \}\)/);
  assert.match(page, /new ArcherCareer\(this\.host, \{ player, growth, choosing \}\)/);
  assert.match(page, /new MageCareer\(this\.host, \{ player, growth, choosing \}\)/);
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
  assert.match(warm, /\[PORTRAIT\.warrior!, \.\.\.covers, \.\.\.ARCHER_CAREER_PICTURES, \.\.\.MAGE_CAREER_PICTURES, \.\.\.icons, advanced\]/);
  assert.match(warm, /afterCover\(\(\) => \{/);
  assert.match(src("ui/warrior-career-style.ts"), /WARRIOR_CAREER_PICTURES = \{ covers: \[root \+ "v109-jobs\.png", rampart, standards\], advanced: tiles \}/);
  assert.match(src("ui/archer-career.ts"), /ARCHER_CAREER_PICTURES = \[scenery\(1\), scenery\(2\), \.\.\.jobs\.map/);
});
