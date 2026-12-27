// (G5.92 แชมป์) หน้าต่างสกิล Mage เปิดในเมืองได้: ลงแต้มและลากไปแถบลัดได้ · การร่ายยังเฉพาะในทุ่ง
// ฉากและหน้าต่างดึง Phaser CSS และไฟล์ภาพ จึงตรวจจากซอร์สแทนการนำเข้า
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAGE_SKILLS } from "@upclass/shared/data/mage-skills.ts";
import { isPlaceableSkill } from "../src/logic/hotbar-items.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
/** เนื้อของเมท็อดหนึ่งในฉาก (จบที่ปีกกาปิดระดับเมท็อด) */
const method = (scene: string, head: string): string => {
  const at = scene.indexOf(`  private ${head}`);
  assert.ok(at >= 0, `ไม่พบ ${head}`);
  return scene.slice(at, scene.indexOf("\n  }\n", at));
};

test("the Mage window opens for a Mage in town and in the field", () => {
  const scene = src("scenes/FieldScene.ts");
  const open = method(scene, "toggleMage541()");
  assert.match(open, /if \(!this\.isMageClass\(\)\) return;/);
  assert.doesNotMatch(open, /isMage541\(\)/, "isMage541 เป็นเท็จในเมืองเสมอ ห้ามใช้ตัดสินการเปิดหน้าต่าง");
  assert.doesNotMatch(scene, /เปิดได้ในทุ่งล่า/);
  assert.match(method(scene, "isMageClass()"), /players\?\.get\(this\.link\.sessionId\)\?\.mageTrial/);
  assert.doesNotMatch(method(scene, "isMageClass()"), /this\.town/);
});

test("learning and dragging to the bar work in town, casting stays in the field and at the town dummy", () => {
  const scene = src("scenes/FieldScene.ts");
  const open = method(scene, "toggleMage541()");
  assert.match(open, /learn:ranks=>this\.growthReq\.requestLearn\(ranks\)/);
  assert.match(open, /beginSkillDrag:\(id,event\)=>this\.hud\.beginSkillDrag\?\.\(id,event\)/);
  assert.match(open, /canCast:!this\.peaceful/);
  assert.match(open, /if \(!this\.peaceful\) this\.releaseRanged\(\);/);
  assert.match(method(scene, "castMage541("), /if \(!this\.isMage541\(\)\) return/);
  assert.match(method(scene, "rangedPlayer()"), /!this\.peaceful/);
  // (G3.12) เมืองยังไม่มีการร่าย ยกเว้นยืนใกล้หุ่นวัดดาเมจ
  assert.match(scene, /get peaceful\(\): boolean \{ return this\.town && !this\.atDummy && !this\.social\?\.duel; \}/);
  assert.match(src("scenes/mage-541-picker.ts"), /cast\.hidden=options\.canCast===false;/);
});

test("Esc closes the Mage window in town too", () => {
  assert.match(method(src("scenes/FieldScene.ts"), "handleTownInput("), /if \(esc\) \{\s*this\.closeMage541\(\);/);
});

test("a Mage skill goes on the bar only after it is learned", () => {
  const active = MAGE_SKILLS.filter((s) => s.kind !== "passive");
  assert.ok(active.length > 0);
  for (const s of active) {
    assert.equal(isPlaceableSkill(s.id, {}), false, s.id);
    assert.equal(isPlaceableSkill(s.id, { [s.id]: 1 }), true, s.id);
  }
});
