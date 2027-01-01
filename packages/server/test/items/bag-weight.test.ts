// (G7.3) น้ำหนักกระเป๋า: ทุกไอเทมมีน้ำหนัก ความจุ และของตั้งต้นกับยา 100 ขวดใส่ตัวใหม่ได้
import assert from "node:assert/strict";
import { test } from "node:test";
import { EQUIPMENT_ITEM_IDS, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { heftOf, materialWeight } from "@upclass/shared/rules/material-weight.ts";
import { autoStopWeight, bagCapacity, bagFitCount, bagWeight, bagWeightOk, itemWeight, itemWeightOf } from "@upclass/shared/rules/bag-weight.ts";

test("every item in the game has a whole weight; only coins and the free gift card weigh nothing", () => {
  for (const id of Object.keys(ITEM_TYPES)) {
    const w = itemWeightOf(id);
    assert.ok(Number.isSafeInteger(w), id);
    if (id === ITEM.coin || id === ITEM.renameCard) assert.equal(w, 0);
    else if (id === ITEM.amberRing) assert.equal(w, 2); // G7.14 สวมได้แล้ว น้ำหนักเท่าเดิม
    else if (equipmentOf(id)?.slot === "accessory-1") assert.equal(w, 3, id); // แหวนบอส 4 ชิ้น และเครื่องประดับ G7.193 อีก 26 ชิ้น
    else if (EQUIPMENT_ITEM_IDS.includes(id)) assert.ok(w! >= 20 && w! <= 270, `${id} ${w}`);
    else assert.ok(w! >= 1 && w! <= 18, `${id} ${w}`);
  }
  assert.equal(itemWeightOf("no-such-item"), undefined);
  assert.equal(itemWeight("no-such-item"), 1);
});

test("capacity grows 50 WT per STR and never breaks on odd input", () => {
  assert.equal(bagCapacity(5), 5250);
  assert.equal(bagCapacity(6) - bagCapacity(5), 50);
  assert.equal(bagCapacity(NaN), 5000);
  assert.equal(bagCapacity(-3), 5000);
  assert.equal(autoStopWeight(5250), 4725);
});

test("a new character carries 20 + 20 potions and 100 mana potions with room to farm", () => {
  const cap = bagCapacity(NOVICE.base.str);
  const used = bagWeight([{ itemTypeId: ITEM.hpPotionS, qty: 20 }, { itemTypeId: ITEM.mpPotionS, qty: 120 }, { itemTypeId: ITEM.coin, qty: 1e6 }]);
  assert.equal(used, 280);
  assert.ok(used < cap * 0.15);
});

test("G7.157 potions start at 2 WT and grow with their size; cards and scrolls weigh 1", () => {
  assert.deepEqual([ITEM.hpPotionS, ITEM.hpPotionM, ITEM.hpPotionL, ITEM.dawnDrop].map(itemWeight), [2, 4, 6, 8]);
  assert.deepEqual([ITEM.mpPotionS, ITEM.mpPotionM, ITEM.mpPotionL].map(itemWeight), [2, 4, 6]);
  assert.deepEqual([ITEM.skillResetTicket, ITEM.statResetCard, "use.boost-base"].map(itemWeight), [1, 1, 1]);
});

test("G7.157 drops weigh by what they are made of and by the size of the monster", () => {
  // คำแรกของชื่อคือตัวของ: ขน เบา · เขี้ยว กลาง · แก่นไม้ แน่น · แร่ หนัก
  assert.deepEqual(["ขนปีกวายุ", "เขี้ยวหมูเพลิง", "แก่นไม้ตอเก่า", "แร่อำพันดิบ"].map(heftOf), ["light", "medium", "dense", "heavy"]);
  assert.deepEqual(["กรวดริ้วน้ำตก", "ไหมพันแก่นขอน", "เขาหินผาแดง", "เขากวางเพลิง", "มอสหิน"].map(heftOf), ["heavy", "light", "heavy", "dense", "light"], "the longest head word wins, later words are only looks");
  assert.equal(materialWeight("แร่ใหม่", 0), 9);
  assert.equal(materialWeight("แร่ใหม่", 50), 14, "+1% per level");
  assert.equal(heftOf("ของที่ยังไม่มีคำนี้"), "medium", "a new name still gets a sensible weight");
  const drops = new Set(Object.values(MONSTER_TYPES).flatMap((m) => m.drops.map((d) => d.itemTypeId)).filter((id) => !EQUIPMENT_ITEM_IDS.includes(id) && id !== ITEM.coin));
  assert.ok(drops.size > 250);
  const weights = new Map<number, number>();
  for (const id of drops) {
    const w = itemWeight(id);
    if (id !== ITEM.amberRing) assert.ok(w >= 2 && w <= 14, `${id} ${w}`);
    weights.set(w, (weights.get(w) ?? 0) + 1);
  }
  assert.ok(weights.size >= 8, "not one weight for everything any more");
});

test("fit count and the over-limit rule", () => {
  assert.equal(bagFitCount(5240, 5250, ITEM.hpPotionS), 5);
  assert.equal(bagFitCount(9000, 5250, ITEM.hpPotionS), 0);
  assert.ok(bagFitCount(9000, 5250, ITEM.coin) > 1e9);
  assert.equal(bagWeightOk(100, 5250, 5250), true);
  assert.equal(bagWeightOk(100, 5251, 5250), false);
  assert.equal(bagWeightOk(9000, 8990, 5250), true);
  assert.equal(bagWeightOk(9000, 9001, 5250), false);
});
