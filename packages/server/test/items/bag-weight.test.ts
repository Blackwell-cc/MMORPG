// (G7.3) น้ำหนักกระเป๋า: ทุกไอเทมมีน้ำหนัก ความจุ และของตั้งต้นกับยา 100 ขวดใส่ตัวใหม่ได้
import assert from "node:assert/strict";
import { test } from "node:test";
import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { autoStopWeight, bagCapacity, bagFitCount, bagWeight, bagWeightOk, itemWeight, itemWeightOf } from "@upclass/shared/rules/bag-weight.ts";

test("every item in the game has a whole weight; only coins and the free gift card weigh nothing", () => {
  for (const id of Object.keys(ITEM_TYPES)) {
    const w = itemWeightOf(id);
    assert.ok(Number.isSafeInteger(w), id);
    if (id === ITEM.coin || id === ITEM.renameCard) assert.equal(w, 0);
    else if (id === "oakheart-sovereign-ring" || id === "guardian-pendant" || id === "fsq-ring") assert.equal(w, 3);
    else if (EQUIPMENT_ITEM_IDS.includes(id)) assert.ok(w! >= 20 && w! <= 270, `${id} ${w}`);
    else assert.ok(w! >= 1 && w! <= 9, `${id} ${w}`);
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
  assert.equal(used, 560);
  assert.ok(used < cap * 0.15);
});

test("fit count and the over-limit rule", () => {
  assert.equal(bagFitCount(5240, 5250, ITEM.hpPotionS), 2);
  assert.equal(bagFitCount(9000, 5250, ITEM.hpPotionS), 0);
  assert.ok(bagFitCount(9000, 5250, ITEM.coin) > 1e9);
  assert.equal(bagWeightOk(100, 5250, 5250), true);
  assert.equal(bagWeightOk(100, 5251, 5250), false);
  assert.equal(bagWeightOk(9000, 8990, 5250), true);
  assert.equal(bagWeightOk(9000, 9001, 5250), false);
});
