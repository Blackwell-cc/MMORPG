import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { monsterCaption } from "../src/art/world/monster-mark.ts";

test("ป้ายมอนทุกตัวตรงเลเวลในเกมและธาตุในสมุด มีภาพจริงและแสดงชื่อเมื่อเลือก", () => {
  const marks = { normal:"ปกติ", water:"น้ำ", earth:"ดิน", plant:"พืช", fire:"ไฟ", wind:"ลม" };
  for (const id of FIELD_MONSTER_TYPE_IDS) {
    const def = MONSTER_TYPES[id]!;
    assert.ok(def.level && def.element && def.codexKey, id);
    const path = new URL("../../../data/Monster/", import.meta.url);
    const codex = JSON.parse(readFileSync(new URL(def.codexKey + ".json", path), "utf8"));
    const expected = codex.design.element === "ธรรมดา" ? "ปกติ" : codex.design.element;
    assert.equal(marks[def.element], expected, id);
    assert.match(readFileSync(new URL("meadow-levels/elements/" + def.element + ".svg", path), "utf8"), /<svg/);
    assert.equal(monsterCaption(id, false), `Lv. ${def.level}  ${expected}`);
    assert.equal(monsterCaption(id, true), `Lv. ${def.level}  ${def.name}  ${expected}`);
  }
  assert.equal(monsterCaption("unknown", true), "");
});
