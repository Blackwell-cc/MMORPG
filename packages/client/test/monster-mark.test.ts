import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { monsterCaption } from "../src/art/world/monster-mark.ts";

test("ป้ายมอนทุกตัวตรงเลเวลในเกมและธาตุในสมุด มีภาพจริงและแสดงชื่อเสมอโดยไม่เขียนธาตุซ้ำ", () => {
  const marks = { normal:"ปกติ", water:"น้ำ", earth:"ดิน", plant:"พืช", fire:"ไฟ", wind:"ลม" };
  for (const id of FIELD_MONSTER_TYPE_IDS) {
    const def = MONSTER_TYPES[id]!;
    assert.ok(def.shield && def.shield.max > 0 && def.level && def.element && def.codexKey, id);
    const path = new URL("../../../data/Monster/", import.meta.url);
    const codex = JSON.parse(readFileSync(new URL(def.codexKey + ".json", path), "utf8"));
    const expected = codex.design.element === "ธรรมดา" ? "ปกติ" : codex.design.element;
    assert.equal(marks[def.element], expected, id);
    assert.match(readFileSync(new URL("meadow-levels/elements/" + def.element + ".svg", path), "utf8"), /<svg/);
    assert.equal(monsterCaption(id), `Lv. ${def.level}  ${def.name}`);
  }
  assert.equal(monsterCaption("unknown"), "");
});

test("G6.77 ป้ายมอนบอกเลเวลจริงของตัวนั้น ไม่ใช่เลเวลตั้งต้นของชนิด",()=>{
  const id = FIELD_MONSTER_TYPE_IDS[0]!;
  const def = MONSTER_TYPES[id]!;
  assert.equal(monsterCaption(id, 7), `Lv. 7  ${def.name}`);
  assert.equal(monsterCaption(id, undefined), `Lv. ${def.level}  ${def.name}`);
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  assert.match(world, /monsterCaption\(m\.typeId, m\.level\)/);
});
