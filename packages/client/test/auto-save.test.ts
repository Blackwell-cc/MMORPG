// (G12.24) ค่าตั้ง AUTO ชุดเดียวทุกแมพ · มอนที่ติ๊กแยกตามแมพ · ค่าเดิมที่แยกแมพไม่หาย
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIELD_MONSTER_TYPE_IDS } from "@upclass/shared/data/slime.ts";
import { AUTO_DEFAULT, autoSaved, type AutoChoice } from "../src/logic/auto-hunt.ts";
import { autoKey, autoOldKey, loadAuto, saveAuto, savedTargets, type AutoStore } from "../src/logic/auto-save.ts";

class Memory implements AutoStore {
  readonly map = new Map<string, string>();
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
}
const MEADOW = "meadow-01", WOOD = "hollowwood-01", PINES = "bell-pines-01";
const field = [...FIELD_MONSTER_TYPE_IDS];
const wood = ["wolf.a", "wolf.b", "bat.c"];
const choice = (c: Partial<AutoChoice>): AutoChoice => ({ ...AUTO_DEFAULT, ...c });
const rest = ({ targets: _t, ...c }: AutoChoice) => c;
const load = (s: AutoStore, map: string, types: readonly string[], slot = "") => loadAuto(s, slot, map, types, MEADOW);

test("settings chosen on one map are the same on every other map and after a reload", () => {
  const s = new Memory();
  const mine = choice({ targets: ["slime.leaf"], skills: ["warrior.skill1", "warrior.guard"], basic: false, radius: 10, back: false, loot: false, gear: false, hp: 70, mp: 45, leave: false });
  saveAuto(s, "", MEADOW, mine);
  const other = load(s, WOOD, wood);
  assert.deepEqual(rest(other.config), rest(mine), "skills, potions, range, pickup and party settings");
  assert.deepEqual(other.config.targets, wood, "a new map hunts every kind there");
  assert.equal(other.fresh, false);
  // เลือกมอนของแมพใหม่ แล้วกลับแมพเดิม
  saveAuto(s, "", WOOD, { ...other.config, targets: ["bat.c"], hp: 40 });
  const back = load(s, MEADOW, field);
  assert.deepEqual(back.config.targets, ["slime.leaf"], "the first map keeps its own monsters");
  assert.equal(back.config.hp, 40, "the latest change counts everywhere");
  assert.deepEqual(load(s, WOOD, wood).config.targets, ["bat.c"]);
  assert.equal(s.map.size, 1, "one record per character");
});

test("skills switched off stay off on a map that was never opened before", () => {
  const s = new Memory();
  saveAuto(s, "", MEADOW, choice({ skills: [] }));
  assert.deepEqual(load(s, WOOD, wood).config.skills, []);
});

test("old per-map saves: this map first, then the first map, then any other map", () => {
  const s = new Memory();
  s.setItem(autoOldKey(PINES, ""), JSON.stringify(autoSaved(choice({ hp: 20, targets: ["bat.c"] }))));
  assert.equal(load(s, WOOD, wood).config.hp, 20, "set only on a third map: still used");
  s.setItem(autoOldKey(MEADOW, ""), JSON.stringify(autoSaved(choice({ hp: 65, targets: ["slime.leaf"], skills: ["warrior.bash"] }))));
  const first = load(s, WOOD, wood);
  assert.equal(first.config.hp, 65);
  assert.deepEqual(first.config.targets, wood, "monsters of another map are not carried over");
  assert.equal(first.fresh, true, "the caller writes the shared record");
  s.setItem(autoOldKey(WOOD, ""), JSON.stringify(autoSaved(choice({ hp: 90, targets: ["wolf.b"] }))));
  const own = load(s, WOOD, wood);
  assert.equal(own.config.hp, 90);
  assert.deepEqual(own.config.targets, ["wolf.b"]);
  // บันทึกชุดใหม่แล้ว: มอนที่ติ๊กไว้เดิมของแมพอื่นยังอยู่ และค่าเดิมไม่ถูกลบ
  saveAuto(s, "", WOOD, own.config);
  const meadow = load(s, MEADOW, field);
  assert.equal(meadow.config.hp, 90);
  assert.deepEqual(meadow.config.targets, ["slime.leaf"]);
  assert.ok(s.getItem(autoOldKey(MEADOW, "")));
});

test("old saves still go through the version changes (old default pair = every kind, new class skills ticked once)", () => {
  const s = new Memory();
  s.setItem(autoOldKey(MEADOW, ""), JSON.stringify({ ...AUTO_DEFAULT, targets: ["slime.leaf", "puffcap.sleepy"], skills: [] }));
  const { config } = load(s, MEADOW, field);
  assert.deepEqual(config.targets, field);
  assert.deepEqual(config.skills, AUTO_DEFAULT.skills);
  saveAuto(s, "", MEADOW, { ...config, targets: ["slime.leaf", "puffcap.sleepy"] });
  assert.deepEqual(load(s, MEADOW, field).config.targets, ["slime.leaf", "puffcap.sleepy"], "chosen now = kept");
});

test("each character slot keeps its own settings; a class trial slot is not mixed with a plain one", () => {
  const s = new Memory();
  s.setItem(autoOldKey(MEADOW, "mage.a"), JSON.stringify(autoSaved(choice({ hp: 10 }))));
  assert.equal(load(s, WOOD, wood, "a").config.hp, AUTO_DEFAULT.hp);
  assert.equal(load(s, WOOD, wood, "mage.a").config.hp, 10);
  saveAuto(s, "a", MEADOW, choice({ hp: 5 }));
  assert.equal(load(s, WOOD, wood, "mage.a").config.hp, 10);
  assert.equal(load(s, WOOD, wood, "").config.hp, AUTO_DEFAULT.hp);
  assert.notEqual(autoKey("a"), autoKey(""));
});

test("damaged records never break AUTO", () => {
  for (const bad of ["{", "null", "[]", "7", "\"x\"", JSON.stringify({ targets: "x", skills: 3 }), JSON.stringify({ targets: { [WOOD]: 4 } })]) {
    const s = new Memory();
    s.setItem(autoKey(""), bad);
    s.setItem(autoOldKey(WOOD, ""), "{oops");
    const { config } = load(s, WOOD, wood);
    assert.deepEqual(config.targets, wood);
    assert.equal(config.hp, AUTO_DEFAULT.hp);
    saveAuto(s, "", WOOD, { ...config, targets: ["bat.c"] });
    assert.deepEqual(load(s, WOOD, wood).config.targets, ["bat.c"]);
  }
});

test("the ticked monsters can be read before the map's monster kinds are known", () => {
  const s = new Memory();
  assert.equal(savedTargets(s, "", WOOD), undefined);
  s.setItem(autoOldKey(WOOD, ""), JSON.stringify(autoSaved(choice({ targets: ["wolf.a"] }))));
  assert.deepEqual(savedTargets(s, "", WOOD)?.targets, ["wolf.a"]);
  saveAuto(s, "", WOOD, choice({ targets: ["bat.c"] }));
  assert.deepEqual(savedTargets(s, "", WOOD), { targets: ["bat.c"] });
});
