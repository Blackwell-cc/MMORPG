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
