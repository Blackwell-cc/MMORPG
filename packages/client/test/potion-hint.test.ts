import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import { POTION_HINT, POTION_HINT_GAP_MS, PotionHint, hasSellableDrops, hpPotionCount, type HintFrame } from "../src/logic/potion-hint.ts";

// (G10.63) ยา HP หมดแล้วบอกให้ขายของที่โทบี้ แล้วซื้อยาที่พริม
const stack = (itemTypeId: string, qty = 1, locked = false) => ({ stackId: itemTypeId, itemTypeId, qty, ...(locked ? { locked } : {}) });
const frame = (o: Partial<HintFrame> = {}): HintFrame => ({ now: 0, down: false, potions: 0, sellable: () => true, shopOpen: false, ...o });

test("the text names both shopkeepers the game uses", () => {
  assert.match(POTION_HINT, /โทบี้/);
  assert.match(POTION_HINT, /พริม/);
});

test("only drops the buyer takes count as sellable: not coins, potions, gear or locked stacks", () => {
  assert.equal(hasSellableDrops([stack(ITEM.coin, 50), stack(ITEM.hpPotionS, 3)]), false);
  assert.equal(hasSellableDrops([stack("weapon.starter-sword")]), false);
  assert.equal(hasSellableDrops([stack("mat.slime-jelly", 4, true)]), false);
  assert.equal(hasSellableDrops([stack("mat.slime-jelly", 4)]), true);
  assert.equal(hpPotionCount([stack(ITEM.hpPotionS, 3), stack(ITEM.hpPotionM, 2), stack(ITEM.mpPotionS, 9)]), 5);
});

test("using the last HP potion gives one line when the bag has drops to sell", () => {
  const h = new PotionHint();
  assert.equal(h.frame(frame({ potions: 1 })), undefined);
  assert.equal(h.frame(frame({ now: 10, potions: 0 })), POTION_HINT);
  assert.equal(h.frame(frame({ now: 20, potions: 0 })), undefined);
});

test("no line without sellable drops, while a shop or storage window is open, or before the bag is known", () => {
  const none = new PotionHint();
  none.frame(frame({ potions: 1 }));
  assert.equal(none.frame(frame({ now: 10, sellable: () => false })), undefined);
  const shop = new PotionHint();
  shop.frame(frame({ potions: 2 }));
  assert.equal(shop.frame(frame({ now: 10, shopOpen: true })), undefined);
  assert.equal(shop.frame(frame({ now: 20 })), undefined);
  assert.equal(new PotionHint().frame(frame()), undefined);
});

test("a death with no potions left waits until the revive card has closed", () => {
  const h = new PotionHint();
  h.frame(frame());
  assert.equal(h.frame(frame({ now: 10, down: true })), undefined);
  assert.equal(h.frame(frame({ now: 2000, down: true })), undefined);
  assert.equal(h.frame(frame({ now: 3000 })), POTION_HINT);
});

test("at most once every few minutes, however often the player dies", () => {
  const h = new PotionHint();
  h.frame(frame({ potions: 1 }));
  assert.equal(h.frame(frame({ now: 1000 })), POTION_HINT);
  h.frame(frame({ now: 5000, down: true }));
  assert.equal(h.frame(frame({ now: 8000 })), undefined);
  h.frame(frame({ now: 1000 + POTION_HINT_GAP_MS, down: true }));
  assert.equal(h.frame(frame({ now: 1000 + POTION_HINT_GAP_MS + 3000 })), POTION_HINT);
});

test("buying potions again before the line shows cancels it", () => {
  const h = new PotionHint();
  h.frame(frame());
  h.frame(frame({ now: 10, down: true }));
  assert.equal(h.frame(frame({ now: 3000, potions: 5 })), undefined);
  assert.equal(h.frame(frame({ now: 4000, potions: 5 })), undefined);
});
