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
  assert.equal(canHunt(all, []), undefined);
  assert.ok(canHunt({ ...all, targets: [] }, []), "unticking all still asks for one type before starting");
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

test("21 ธ.ค. the default ticks the damage skills; old unversioned empty saves upgrade, a v3 empty choice stays", () => {
  assert.ok(AUTO_DEFAULT.skills.includes("warrior.skill1"), "ดาบกวาด");
  assert.ok(AUTO_DEFAULT.skills.every(id => id !== "warrior.rally" && id !== "warrior.guard" && id !== "warrior.steadfast"), "no buff or passive");
  assert.deepEqual(autoLoad(null).skills, AUTO_DEFAULT.skills);
  assert.deepEqual(autoLoad({ skills: [], v: 2 }).skills, AUTO_DEFAULT.skills, "saved before v3 with nothing ticked");
  assert.deepEqual(autoLoad({ skills: [], v: 4 }).skills, [], "v4 empty = chosen by the player");
  assert.ok(autoLoad({ skills: [], v: 3 }).skills.includes("archer.volley"), "v3 saves had no way to pick Archer or Mage skills: ticked once");
  assert.ok(autoLoad({ skills: ["warrior.bash"], v: 3 }).skills.includes("mage541.fire.1"));
  assert.deepEqual(autoLoad({ skills: ["warrior.bash"], v: 2 }).skills.filter(id => id.startsWith("warrior.")), ["warrior.bash"], "a real Warrior choice is kept");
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
  // (เจ้าของสั่ง 21 ธ.ค.) HP ต่ำแล้วไม่มียา HP ก็ไม่หยุด ล่าต่อจนกว่าจะล้ม
  assert.deepEqual(huntSupplies(AUTO_DEFAULT, { hp: 20, maxHp: 100 }, 0, 100, []), {});
  assert.equal(huntSupplies(AUTO_DEFAULT, { hp: 20, maxHp: 100 }, 0, 100, [hp]).use, ITEM.hpPotionS, "ยา HP ยังถูกใช้ถ้ามี");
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
  assert.match(field, /const manual: KeyName\[\] = \["W", "A", "S", "D"\];/, "hotbar, Q and R T G B Y keys and Shift (G2.16) no longer stop AUTO");
  assert.match(field, /if \(p\.rightButtonDown\(\)\) this\.auto\.stop\("กลับมาควบคุมเอง"\);/, "right-click walking still stops AUTO");
  assert.doesNotMatch(field, /leftButtonDown\(\)[^;\n]*this\.auto\.stop/, "a left-click attack does not stop AUTO");
  assert.match(field, /if \(keysDir\.x \|\| keysDir\.y \|\| this\.rightClick[^)]*\) this\.auto\.stop/, "WASD walking still stops AUTO");
  assert.match(field, /const skillPressed = this\.heldSwordSkill\(this\.readHotbarKeys\(\), now\);/, "the bar is read during AUTO");
  assert.match(field, /if \(!this\.castDuringAuto\(now, connected, skillPressed\)\) this\.auto\.tick\(now\);/);
  assert.doesNotMatch(control, /stop\("มานาไม่พอ"\)/);
  assert.match(control, /loadAuto\(playerStorage, playerSlot\(\), mapId, types, FIRST_MAP\.id\)/, "saved settings load through loadAuto (one set for every map, G12.24)");
  assert.match(control, /saveAuto\(playerStorage, playerSlot\(\), mapId, config, types\)/, "saves carry the version (auto-save.test.ts)");
  for (const reason of ["ตัวละครล้ม", "ออกจากพื้นที่ล่า", "หยุดล่าแล้ว", "กระเป๋าเต็ม"]) assert.ok(control.includes(`"${reason}"`), reason);
  assert.ok(field.includes(`this.auto.stop("เปลี่ยนแผนที่")`), "เปลี่ยนแผนที่");
  // (G12.15) หลุดชั่วครู่ AUTO รอได้ราว 2 วินาที: FieldScene ส่งสถานะให้ linkStatus ซึ่งหยุดด้วยเหตุผลเดิม
  assert.ok(control.includes(`this.lose("ขาดการเชื่อมต่อ")`), "ขาดการเชื่อมต่อ");
});

test("21 ธ.ค. AUTO settings are per map: targets come from the map, default ticks every type there", () => {
  const forest = ["hollow.a.1", "hollow.a.2", "hollow.b.1"];
  assert.deepEqual(autoChoice(null, forest).targets, forest);
  // เป้าที่บันทึกไว้ของแมพอื่น (ชนิดมอนทุ่ง) ไม่ปนเข้ามา และชนิดที่เลือกเองยังอยู่
  assert.deepEqual(autoChoice({ targets: ["slime.leaf", "hollow.b.1"] }, forest).targets, ["hollow.b.1"]);
  assert.deepEqual(autoChoice({ targets: ["slime.leaf"] }, forest).targets, forest, "nothing valid for this map → all of this map");
  assert.deepEqual(autoLoad(null, forest).targets, forest);
  assert.deepEqual(autoChoice(null).targets, FIELD_MONSTER_TYPE_IDS, "default map unchanged");
});

test("21 ธ.ค. fair play only skips damaged monsters other players are near; ones we left damaged are hunted", () => {
  const hurt = { ...mob, hp: 40 };
  const fair = { ...scene, config: { ...AUTO_DEFAULT, fair: true, targets: [mob.typeId] }, mobs: [hurt] };
  assert.equal(huntOrder(fair).kind, "wait", "without the callback every damaged monster is skipped (old behaviour)");
  assert.equal(huntOrder({ ...fair, contested: () => true }).kind, "wait", "another player is fighting it");
  assert.equal(huntOrder({ ...fair, contested: () => false }).kind, "attack", "nobody else near: finish it instead of standing still");
  assert.equal(huntOrder({ ...fair, mobs: [mob], contested: () => true }).kind, "attack", "an untouched monster is always fair game");
});
