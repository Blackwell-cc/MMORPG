// (G12.9 G12.10 แชมป์ 19 ธ.ค.) เจ้าของขอจากรอบเล่นกับเพื่อน: AUTO ติ๊กมอนได้ทุกชนิด ค่าเริ่มต้นตีทุกตัว
// และกดตี สกิล ยาเอง หรือมานาหมด ไม่หยุด AUTO · ยังหยุดเมื่อเดินเอง (WASD Shift คลิกขวา)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEM } from "@upclass/shared/data/items.ts";
import { FIELD_MONSTER_TYPE_IDS } from "@upclass/shared/data/slime.ts";
import { AUTO_DEFAULT, AUTO_SAVE_VERSION, autoChoice, autoLoad, autoSaved, canHunt, huntOrder, huntSupplies } from "../src/logic/auto-hunt.ts";

const me = { x: 0, y: 0 };
const mob = { id: "a", typeId: "goblin.rookie", hp: 100, maxHp: 100, x: 100, y: 0 };
const scene = { me, anchor: me, config: AUTO_DEFAULT, mage: false, mobs: [mob], drops: [], ready: [], avoid: () => false, clear: () => true };

test("G12.9 a fresh or empty profile ticks every monster type on the map", () => {
  assert.equal(FIELD_MONSTER_TYPE_IDS.length, 6);
  assert.deepEqual(AUTO_DEFAULT.targets, [...FIELD_MONSTER_TYPE_IDS]);
  for (const saved of [null, undefined, "x", 3, {}, { targets: "slime.leaf" }, { targets: [] }, { targets: ["old.removed", 7] }]) {
    assert.deepEqual(autoChoice(saved).targets, [...FIELD_MONSTER_TYPE_IDS], JSON.stringify(saved));
  }
  // AUTO_DEFAULT ไม่ถูกแก้ผ่านค่าที่คืนไป
  autoChoice(null).targets.pop();
  assert.equal(AUTO_DEFAULT.targets.length, 6);
});

test("G12.9 every type can be ticked and old saved lists load as they were", () => {
  const all = autoChoice({ targets: [...FIELD_MONSTER_TYPE_IDS].reverse() });
  assert.deepEqual(all.targets, [...FIELD_MONSTER_TYPE_IDS], "all six, in map order");
  const old = { targets: ["slime.leaf", "bun.sprout", "crab.pebble", "beetle.acorn"], hp: 40, radius: 20 };
  const back = autoLoad(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(back.targets, old.targets);
  assert.deepEqual([back.hp, back.radius], [40, 20]);
  assert.deepEqual(autoLoad({ targets: ["slime.leaf", "bun.sprout"] }).targets, ["slime.leaf", "bun.sprout"], "another old pair stays");
  for (const saved of [null, {}, { targets: [] }]) assert.deepEqual(autoLoad(saved).targets, [...FIELD_MONSTER_TYPE_IDS]);
  assert.equal(canHunt(all, false, []), undefined);
  assert.ok(canHunt({ ...all, targets: [] }, false, []), "unticking all still asks for one type before starting");
});

test("G12.9 the old preset (slime + puffcap, saved before G12.9) loads as all six; a later choice of the same pair stays", () => {
  const oldPreset = { ...AUTO_DEFAULT, targets: ["slime.leaf", "puffcap.sleepy"], hp: 35 };
  const loaded = autoLoad(JSON.parse(JSON.stringify(oldPreset)));
  assert.deepEqual(loaded.targets, [...FIELD_MONSTER_TYPE_IDS], "nobody chose the old preset");
  assert.equal(loaded.hp, 35, "the rest of the old settings stay");
  const chosen = JSON.parse(JSON.stringify(autoSaved({ ...AUTO_DEFAULT, targets: ["slime.leaf", "puffcap.sleepy"] })));
  assert.equal(chosen.v, AUTO_SAVE_VERSION);
  assert.deepEqual(autoLoad(chosen).targets, ["slime.leaf", "puffcap.sleepy"], "chosen after G12.9 and saved with a version");
  assert.deepEqual(autoChoice({ ...AUTO_DEFAULT, targets: ["slime.leaf", "puffcap.sleepy"] }).targets, ["slime.leaf", "puffcap.sleepy"],
    "settings in memory (the AUTO page) are never converted");
});

test("G12.9 the default attacks any type, an unticked type is still skipped", () => {
  for (const typeId of FIELD_MONSTER_TYPE_IDS) assert.equal(huntOrder({ ...scene, mobs: [{ ...mob, typeId }] }).kind, "attack", typeId);
  assert.equal(huntOrder({ ...scene, config: { ...AUTO_DEFAULT, targets: ["slime.leaf"] } }).kind, "wait");
});

test("G12.10 running out of MP or MP potions never stops AUTO", () => {
  const full = { hp: 100, maxHp: 100 };
  const hp = { itemTypeId: ITEM.hpPotionS, qty: 3 };
  assert.deepEqual(huntSupplies(AUTO_DEFAULT, full, 0, 100, []), {}, "no MP and no potions at all");
  assert.deepEqual(huntSupplies(AUTO_DEFAULT, full, 5, 100, [hp]), {}, "HP potions are not used for MP");
  assert.equal(huntSupplies(AUTO_DEFAULT, full, 5, 100, [{ itemTypeId: ITEM.mpPotionM, qty: 1 }]).use, ITEM.mpPotionM, "MP potions are still used");
  // HP ต่ำแล้วไม่มียา HP ยังหยุดเพื่อกันล้ม (ไม่ใช่เรื่องมานา)
  assert.deepEqual(huntSupplies(AUTO_DEFAULT, { hp: 20, maxHp: 100 }, 0, 100, []), { stop: "ยาฟื้น HP หมด" });
  // ไม่มีมานาพอสำหรับสกิล (ready ว่าง): ตีธรรมดาต่อ · ปิดตีธรรมดา = รอมานา
  const order = huntOrder(scene);
  assert.equal(order.kind === "attack" && order.skill, undefined);
  assert.equal(order.kind, "attack");
  assert.equal(huntOrder({ ...scene, config: { ...AUTO_DEFAULT, basic: false } }).kind, "wait");
  const paid = huntOrder({ ...scene, ready: [{ id: "warrior.skill1", reach: 250 }] });
  assert.equal(paid.kind === "attack" && paid.skill, "warrior.skill1", "skills come back once MP is paid");
});

test("G12.10 only walking takes control back from AUTO", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const field = read("../src/scenes/FieldScene.ts");
  const control = read("../src/scenes/auto-control.ts");
  assert.match(field, /const manual: KeyName\[\] = \["W", "A", "S", "D", "SHIFT"\];/, "hotbar, Q and R T G B Y keys no longer stop AUTO");
  assert.match(field, /if \(p\.rightButtonDown\(\)\) this\.auto\.stop\("กลับมาควบคุมเอง"\);/, "right-click walking still stops AUTO");
  assert.doesNotMatch(field, /leftButtonDown\(\)[^;\n]*this\.auto\.stop/, "a left-click attack does not stop AUTO");
  assert.match(field, /if \(keysDir\.x \|\| keysDir\.y \|\| this\.rightClick[^)]*\) this\.auto\.stop/, "WASD walking still stops AUTO");
  assert.match(field, /const skillPressed = this\.readHotbarKeys\(\);/, "the bar is read during AUTO");
  assert.match(field, /if \(!this\.castDuringAuto\(now, connected, skillPressed\)\) this\.auto\.tick\(now\);/);
  assert.doesNotMatch(control, /stop\("มานาไม่พอ"\)/);
  assert.match(control, /this\.config = autoLoad\(JSON\.parse\(localStorage\.getItem/, "saved settings load through autoLoad");
  assert.match(control, /localStorage\.setItem\(this\.key, JSON\.stringify\(autoSaved\(config\)\)\)/, "saves carry the version");
  for (const reason of ["ตัวละครล้ม", "ออกจากพื้นที่ล่า", "หยุดล่าแล้ว", "กระเป๋าเต็ม"]) assert.ok(control.includes(`"${reason}"`), reason);
  for (const reason of ["เปลี่ยนแผนที่", "ขาดการเชื่อมต่อ"]) assert.ok(field.includes(`this.auto.stop("${reason}")`), reason);
});
