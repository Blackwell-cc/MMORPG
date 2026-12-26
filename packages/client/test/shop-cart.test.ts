import { test } from "node:test";
import assert from "node:assert/strict";
import { EQUIPMENT_ITEM_IDS, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import {
  addAll,
  autoSelect,
  AUTO_DEFAULT,
  balanceAfter,
  bagSlotCount,
  buybackSources,
  buyFits,
  buyLineMax,
  buySources,
  cardState,
  cartRequestLines,
  cartTotals,
  categoryOf,
  filterSources,
  formatAutoRule,
  parseAutoRule,
  reconcile,
  remove,
  sellSources,
  setQty,
  sortSources,
  toggle,
  type CartSource,
} from "../src/logic/shop-cart.ts";

const J = ITEM.slimeJelly;
const offers = [{ itemTypeId: J, price: 2 }];
const bag = [
  { stackId: "wallet", itemTypeId: ITEM.coin, name: "เหรียญ", qty: 48 },
  { stackId: "s1", itemTypeId: J, name: "เยลลี่สไลม์", qty: 99 },
  { stackId: "s2", itemTypeId: J, name: "เยลลี่สไลม์", qty: 21 },
  { stackId: "s3", itemTypeId: J, name: "เยลลี่สไลม์", qty: 5, locked: true },
  { stackId: "x1", itemTypeId: "mat.unknown-rock", name: "หิน", qty: 3 },
];

test("G7.3 drawn slots: whole rows with a spare row, never fewer than 30, no fixed maximum", () => {
  assert.equal(bagSlotCount(2, 5), 30);
  assert.equal(bagSlotCount(26, 5), 35);
  assert.equal(bagSlotCount(300, 6), 306);
});

test("sell sources: one card per stack the shop buys, coins and unsold types left out, locked kept as locked", () => {
  const s = sellSources(bag, offers, ITEM.coin);
  assert.deepEqual(
    s.map((x) => [x.key, x.max, x.price, x.locked]),
    [
      ["s1", 99, 2, false],
      ["s2", 21, 2, false],
      ["s3", 5, 2, true],
    ],
  );
  assert.equal(categoryOf(J), "material");
  assert.equal(categoryOf("potion.red"), "use");
  assert.equal(categoryOf("weapon.sword"), "weapon");
  assert.equal(categoryOf("gear.shield"), "gear");
});

test("cart: add whole stack, clamp qty 1..max, locked never enters, toggle removes", () => {
  const [s1, s2, s3] = sellSources(bag, offers, ITEM.coin) as [CartSource, CartSource, CartSource];
  let c = addAll(new Map(), s1);
  assert.equal(c.get("s1"), 99);
  c = setQty(c, s1, 500);
  assert.equal(c.get("s1"), 99);
  c = setQty(c, s1, 0);
  assert.equal(c.get("s1"), 1);
  c = setQty(c, s1, Number.NaN);
  assert.equal(c.has("s1"), false);
  c = addAll(c, s3);
  assert.equal(c.has("s3"), false, "locked stack never enters the cart");
  c = toggle(c, s2);
  assert.equal(c.get("s2"), 21);
  c = toggle(c, s2);
  assert.equal(c.has("s2"), false);
  c = remove(addAll(c, s1), "s1");
  assert.equal(c.size, 0);
});

test("totals and balance: locked lines never counted; sell adds, buyback subtracts", () => {
  const src = sellSources(bag, offers, ITEM.coin);
  const cart = new Map([
    ["s1", 10],
    ["s2", 21],
    ["s3", 5],
    ["gone", 4],
  ]);
  assert.deepEqual(cartTotals(cart, src), { lines: 2, items: 31, total: 62 });
  assert.deepEqual(cartRequestLines(cart, src), [
    { key: "s1", qty: 10 },
    { key: "s2", qty: 21 },
  ]);
  assert.equal(balanceAfter("sell", 48, 62), 110);
  assert.equal(balanceAfter("buyback", 48, 62), -14);
  assert.equal(balanceAfter("sell", undefined, 62), undefined);
});

test("reconcile after the server's inventory: sold/locked/gone lines drop, qty shrinks to what is left", () => {
  const cart = new Map([
    ["s1", 99],
    ["s2", 21],
  ]);
  const after = sellSources(
    [
      { stackId: "s1", itemTypeId: J, name: "เยลลี่สไลม์", qty: 40 },
      { stackId: "s2", itemTypeId: J, name: "เยลลี่สไลม์", qty: 21, locked: true },
    ],
    offers,
    ITEM.coin,
  );
  assert.deepEqual([...reconcile(cart, after)], [["s1", 40]]);
});

test("auto-select: shop-bought items in chosen categories, skips locked, keeps N per type from the biggest stack", () => {
  const src = sellSources(bag, offers, ITEM.coin);
  assert.deepEqual([...autoSelect(new Map(), src, AUTO_DEFAULT)], [
    ["s1", 99],
    ["s2", 21],
  ]);
  // เก็บไว้ 30: เก็บจากกองใหญ่ (s1 99 → ขาย 69) กองเล็กขายหมด
  assert.deepEqual([...autoSelect(new Map(), src, { categories: ["material"], keep: 30 })], [
    ["s1", 69],
    ["s2", 21],
  ]);
  // เก็บไว้มากกว่าที่มี = ไม่เลือก และเอาบรรทัดเดิมของชนิดนั้นออก
  assert.deepEqual([...autoSelect(new Map([["s2", 3]]), src, { categories: ["material"], keep: 500 })], []);
  // หมวดอื่น = ไม่เลือก · บรรทัดที่ผู้เล่นใส่เองคงไว้
  assert.deepEqual([...autoSelect(new Map([["s2", 3]]), src, { categories: ["use"], keep: 0 })], [["s2", 3]]);
});

test("auto rule is stored locally and parsed defensively", () => {
  assert.deepEqual(parseAutoRule(null), AUTO_DEFAULT);
  assert.deepEqual(parseAutoRule("{bad"), AUTO_DEFAULT);
  assert.deepEqual(parseAutoRule(formatAutoRule({ categories: ["use", "material"], keep: 12 })), { categories: ["use", "material"], keep: 12 });
  assert.deepEqual(parseAutoRule(JSON.stringify({ categories: ["x", "gear"], keep: -5 })), { categories: ["gear"], keep: 0 });
  assert.equal(parseAutoRule(JSON.stringify({ categories: [], keep: 1e9 })).keep, 999);
});

test("card state, filter, sort", () => {
  const [s1, , s3] = sellSources(bag, offers, ITEM.coin) as [CartSource, CartSource, CartSource];
  assert.equal(cardState(s1, undefined), "item");
  assert.equal(cardState(s1, 12), "selected");
  assert.equal(cardState(s1, 99), "full");
  assert.equal(cardState(s3, 5), "locked");
  const list = [
    { itemTypeId: J, name: "เยลลี่สไลม์" },
    { itemTypeId: "potion.red", name: "ยาฟื้นพลัง" },
  ];
  assert.deepEqual(filterSources(list, "all", " เยลลี่ ").map((x) => x.name), ["เยลลี่สไลม์"]);
  assert.deepEqual(filterSources(list, "use", "").map((x) => x.name), ["ยาฟื้นพลัง"]);
  const bb = buybackSources(
    [
      { entryId: "b2", itemTypeId: J, qty: 3, price: 2, soldAt: 200, expiresAt: 9_000 },
      { entryId: "b1", itemTypeId: J, qty: 6, price: 2, soldAt: 100, expiresAt: 500 },
      { entryId: "b0", itemTypeId: J, qty: 0, price: 2, soldAt: 50, expiresAt: 9_000 },
    ],
    () => "เยลลี่สไลม์",
    1_000,
  );
  assert.deepEqual(bb.map((b) => b.key), ["b2"], "sold-out and expired entries hidden");
  assert.deepEqual(sortSources(buybackSources([{ entryId: "a", itemTypeId: J, qty: 1, price: 2, soldAt: 1, expiresAt: 9 }, { entryId: "b", itemTypeId: J, qty: 9, price: 2, soldAt: 5, expiresAt: 9 }], () => "x"), "recent").map((b) => b.key), ["b", "a"]);
  assert.deepEqual(sortSources(sellSources(bag, offers, ITEM.coin), "qty").map((s) => s.key), ["s1", "s2", "s3"]);
  assert.deepEqual(buySources([], () => "", () => 99), [], "empty shop stock = empty buy tab");
});

test("N5 G7.3: every line is limited by what the bag can still carry, stackables also by their stack cap", () => {
  assert.equal(buyLineMax(1, 150, 9999), 150, "gear: as many as fit");
  assert.equal(buyLineMax(1, 0, 9999), 1, "full bag still shows 1 (the server answers bag-full)");
  assert.equal(buyLineMax(1, 20_000, 9999), 9999, "never above what the server accepts per line");
  assert.equal(buyLineMax(9999, 3, 9999), 3, "potions too");
  assert.equal(buyLineMax(99, 1000, 50), 50);
  // ยาเล็ก 4 WT · ว่าง 100 WT = 25 ขวด · ของอื่นในตะกร้ากินที่ไปก่อน ของชนิดเดียวกันไม่นับซ้ำ
  assert.equal(buyFits(5150, 5250, new Map(), ITEM.hpPotionS), 25);
  assert.equal(buyFits(5150, 5250, new Map([[ITEM.mpPotionS, 10], [ITEM.hpPotionS, 9]]), ITEM.hpPotionS), 15);
  const src = buySources([{ itemTypeId: ITEM.travelerSword, price: 100 }], () => "sword", (id) => buyLineMax(id === ITEM.travelerSword ? 1 : 99, 5, 9999))[0]!;
  assert.equal(src.max, 5);
  const cart = setQty(new Map(), src, 3);
  assert.deepEqual(cartRequestLines(cart, [src]), [{ key: ITEM.travelerSword, qty: 3 }]);
  assert.equal(cartTotals(cart, [src]).total, 300);
});

test("cart: a checked card clicked again leaves the cart, a buy line of qty 1 included (N17)", () => {
  const [s1, s2] = sellSources(bag, offers, ITEM.coin) as [CartSource, CartSource];
  let c = setQty(new Map(), s1, 1);
  assert.equal(cardState(s1, c.get(s1.key)), "selected");
  c = remove(c, s1.key);
  assert.equal(c.size, 0);
  assert.equal(cardState(s1, c.get(s1.key)), "item");
  c = remove(addAll(new Map(), s2), s2.key);
  assert.equal(c.size, 0);
});

test("G7.119 ตั๋วคืนวิชา (ticket.) เป็นของใช้ในตะกร้าร้าน ไม่ใช่วัตถุดิบ", () => {
  assert.equal(categoryOf(ITEM.skillResetTicket), "use");
  assert.equal(categoryOf("ticket.anything-later"), "use");
  assert.equal(categoryOf("tickets.skill-reset"), "material");
});

test("G8.41 แท็บขายเรียงวัตถุดิบก่อน แล้วของใช้ อุปกรณ์ และอาวุธท้ายสุด · ในหมวดเดียวกันตามลำดับร้าน", () => {
  const ids = ["weapon.sword", "hat.cap", "potion.hp-s", "mat.b", "mat.a"];
  const src = sellSources(
    ids.map((id, i) => ({ stackId: `s${i}`, itemTypeId: id, name: id, qty: 1 })),
    ["weapon.sword", "mat.a", "potion.hp-s", "mat.b", "hat.cap"].map((itemTypeId) => ({ itemTypeId, price: 1 })),
    ITEM.coin,
  );
  assert.deepEqual(src.map((s) => s.itemTypeId), ["mat.a", "mat.b", "potion.hp-s", "hat.cap", "weapon.sword"]);
  assert.deepEqual(sortSources(src, "shop").map((s) => s.itemTypeId), ["mat.a", "mat.b", "potion.hp-s", "hat.cap", "weapon.sword"]);
});

test("G8.41 ของสวมใส่ทุกชิ้นนับเป็นอาวุธหรืออุปกรณ์ ไม่ใช่วัตถุดิบ · เลือกอัตโนมัติหมวดวัตถุดิบไม่หยิบไปขาย", () => {
  for (const id of EQUIPMENT_ITEM_IDS) assert.equal(categoryOf(id), equipmentOf(id)!.slot === "right-hand" ? "weapon" : "gear", id);
  assert.equal(categoryOf("hw-maple-saber"), "weapon");
  assert.equal(categoryOf("hw-burr-knees"), "gear");
  assert.equal(categoryOf("hw-starbloom"), "material");
  assert.equal(categoryOf("hw-thorn-chestnut-material"), "material");
  const ids = ["hw-maple-saber", "hw-burr-knees", "hw-starbloom"];
  const src = sellSources(ids.map((id, i) => ({ stackId: `s${i}`, itemTypeId: id, name: id, qty: 1 })), ids.map((itemTypeId) => ({ itemTypeId, price: 1 })), ITEM.coin);
  assert.deepEqual([...autoSelect(new Map(), src, { categories: ["material"], keep: 0 }).keys()], ["s2"]);
});
