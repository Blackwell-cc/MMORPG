// (G5.204 แชมป์ 31 ธ.ค. 2026) Archer คลาส 2 ยังล็อก: แถบลัด AUTO และสมุดสกิลไม่รู้จักสกิล 24 ท่านี้ และภาพของมันไม่มากับตัวเกมตอนเข้า
// ในเบราว์เซอร์จริง: tools/e2e/archer-ii-board.mts · ฝั่งห้อง: server/test/rooms/archer-ii-closed.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { archerIIPlayable, paths } from "@upclass/shared/data/archer-ii.ts";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { classOfSkill, skillOf } from "@upclass/shared/data/class-books.ts";
import { AUTO_DEFAULT, autoSkillOk, huntingSkills } from "../src/logic/auto-hunt.ts";
import { HotbarItems, isPlaceableSkill } from "../src/logic/hotbar-items.ts";

const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").replace(/\r/g, "");
const IDS = [...paths.drake, ...paths.night].map((s) => s.id);
/** ระดับปลอม: ต่อให้เครื่องผู้เล่นคิดว่าเรียนครบ */
const RANKS = Object.fromEntries([...ARCHER_SKILL_BOOK.keys(), ...IDS].map((id) => [id, 10]));

test("G5.204 AUTO, the skill bar and the skill books do not know any class 2 skill, even with forged ranks", () => {
  assert.equal(archerIIPlayable, false);
  assert.equal(new Set(IDS).size, 24);
  const data = new Map<string, string>();
  const bar = new HotbarItems({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) } as unknown as Storage, "archer.main.default");
  bar.syncArcher(RANKS);
  const onBar = JSON.stringify(bar.entries()), hunts = huntingSkills({ ...AUTO_DEFAULT, skills: [...ARCHER_SKILL_BOOK.keys(), ...IDS] }, bar.entries(), RANKS);
  assert.ok(hunts.length > 0, "สกิลคลาส 1 ยังใช้ได้");
  for (const id of IDS) {
    assert.equal(skillOf(id), undefined, id);
    assert.equal(classOfSkill(id), undefined, id);
    assert.equal(isPlaceableSkill(id, RANKS, true), false, id);
    assert.equal(autoSkillOk(id), false, id);
    assert.ok(!onBar.includes(id) && !hunts.includes(id), id);
  }
});

test("G5.204 the class 2 pictures load with their own page, not with the game", () => {
  const fx = src("art/world/archer-ii-fx.mjs"), art = src("art/world/archer-art.ts");
  for (const [name, code] of [["archer-ii-fx.mjs", fx], ["archer-art.ts", art]] as const)
    assert.doesNotMatch(code, /^import (?!type)[^\n]*(?:drake\/drake|nightstalker\/nightstalker)\.mjs/m, `${name}: import() เท่านั้น`);
  assert.doesNotMatch(src("ui/archer-ii.mjs") + fx, /new Image\(\)[^;]*skills/);
});

test("G5.204 clicks in the class 2 window stay out of the game, and phones can reach its button", () => {
  assert.match(src("ui/archer-skill-board.ts"), /"pointerdown", "mousedown", "touchstart", "wheel"\]\) dialog\?\.addEventListener\(type, keepInside/);
  const rule = /\.touch-ui \.skw-legend>\.arc-path-entry\{([^}]*)\}/.exec(src("ui/mobile.css"))?.[1] ?? "";
  for (const part of ["order:-1", "position:sticky", "left:8px", "height:44px"]) assert.ok(rule.includes(part), part);
});
