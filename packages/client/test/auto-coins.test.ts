// (G4.26 แชมป์ 23 ธ.ค.) ตัวนับเงินรอบ AUTO: ได้เงิน (เหรียญ + ราคาขายของที่เก็บได้) จ่ายค่ายา (ราคาซื้อของขวดที่ใช้) เหลือ และยาเหลือใช้ได้อีกกี่นาที
// ราคาในเกมอ่านจาก sellPriceOf / buyPriceOf · การทดสอบส่วนใหญ่ใช้ราคาตายตัวของตัวเอง เพื่อไม่ผูกกับราคาที่หัวหน้ากำลังปรับ
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import { buyPriceOf, sellPriceOf } from "@upclass/shared/data/shop.ts";
import { AutoCoins, COIN_PRICES, coinLines, leftText, potionKind, potionsOwned, type CoinPrices } from "../src/logic/auto-coins.ts";

const HERB = "test.herb", JUNK = "test.junk";
const prices: CoinPrices = {
  sell: (id) => ({ [HERB]: 3 } as Record<string, number>)[id],
  buy: (id) => ({ [ITEM.hpPotionS]: 8, [ITEM.mpPotionS]: 5, [ITEM.mpPotionM]: 18 } as Record<string, number>)[id],
};
const S = 1000;
const bag = (hp: number, mp: number) => [{ itemTypeId: ITEM.hpPotionS, qty: hp }, { itemTypeId: ITEM.mpPotionS, qty: mp }, { itemTypeId: HERB, qty: 7 }];
let id = 0;
const req = () => "r" + ++id;

test("G4.26 money in: coins by count, items at their sell price, items without a price count 0", () => {
  const c = new AutoCoins(prices);
  c.start(0);
  c.picked(req(), ITEM.coin, 25, 1 * S);
  c.picked(req(), HERB, 4, 2 * S);
  c.picked(req(), JUNK, 9, 3 * S);
  const v = c.view(60 * S, []);
  assert.equal(v.earned, 25 + 12, "25 coins + 4 herbs × 3 · junk has no price");
  assert.equal(v.spent, 0);
  assert.equal(v.net, 37);
});

test("G4.26 money out: each potion used at its buy price · HP and MP counted apart", () => {
  const c = new AutoCoins(prices);
  c.start(0);
  c.used(req(), ITEM.hpPotionS, 1 * S);
  c.used(req(), ITEM.mpPotionS, 2 * S);
  c.used(req(), ITEM.mpPotionM, 3 * S);
  c.used(req(), HERB, 4 * S); // not a potion: ignored
  assert.equal(c.view(60 * S, []).spent, 8 + 5 + 18);
});

test("G4.26 duplicate or repeated server messages do not count twice", () => {
  const c = new AutoCoins(prices);
  c.start(0);
  c.picked("p1", ITEM.coin, 10, 1 * S);
  c.picked("p1", ITEM.coin, 10, 1.1 * S);
  c.used("u1", ITEM.mpPotionS, 2 * S);
  c.used("u1", ITEM.mpPotionS, 2.1 * S);
  const v = c.view(60 * S, []);
  assert.equal(v.earned, 10);
  assert.equal(v.spent, 5);
  // the same request id seen again in the next run is still a repeat
  c.start(70 * S);
  c.used("u1", ITEM.mpPotionS, 71 * S);
  assert.equal(c.view(80 * S, []).spent, 0);
});

test("G4.26 negative result is marked and, after a while, one calm hint", () => {
  const c = new AutoCoins(prices);
  c.start(0);
  for (let t = 0; t < 150; t += 3) c.used(req(), ITEM.mpPotionS, t * S); // 50 bottles × 5 = 250
  c.picked(req(), ITEM.coin, 100, 10 * S);
  const early = c.view(60 * S, bag(0, 20));
  assert.equal(early.net < 0, true);
  assert.equal(early.losing, false, "under 2 minutes: no hint yet");
  const v = c.view(150 * S, bag(0, 20));
  assert.equal(v.net, 100 - 250);
  assert.equal(v.losing, true);
  const lines = coinLines(v);
  const net = lines.cells[2]!;
  assert.equal(net.loss, true);
  assert.equal(net.total, "−150");
  assert.match(net.label, /ขาดทุน/);
  assert.match(lines.hint ?? "", /แมพที่มอนแรงขึ้น|ลดเกณฑ์ใช้ยา/);
  assert.match(lines.title, /ประมาณ/);
});

test("G4.26 no hint while the recent window pays, even if the run lost money early", () => {
  const c = new AutoCoins(prices);
  c.start(0);
  for (let t = 0; t < 30; t += 3) c.used(req(), ITEM.mpPotionS, t * S); // 50 spent in the first 30 s
  for (let t = 60; t < 180; t += 5) c.picked(req(), ITEM.coin, 10, t * S); // 240 earned later
  assert.equal(c.view(180 * S, []).losing, false);
});

test("G4.26 use rate: bottles left ÷ recent use rate", () => {
  const c = new AutoCoins(prices);
  c.start(0);
  // 1 MP bottle every 6 s = 10 per minute
  for (let t = 3; t <= 120; t += 6) c.used(req(), ITEM.mpPotionS, t * S);
  const v = c.view(120 * S, bag(0, 50));
  assert.ok(Math.abs(v.left.mp! - 5) < 0.01, `50 bottles at 10/min ≈ 5 min, got ${v.left.mp}`);
  assert.equal(v.left.hp, undefined, "no HP potion used: no guess");
  assert.equal(leftText(v.left.mp), "5 นาที");
  assert.equal(leftText(v.left.hp), "—");
  // only the last 2 minutes count: an early burst then a calm stretch
  const d = new AutoCoins(prices);
  d.start(0);
  for (let t = 0; t < 60; t += 3) d.used(req(), ITEM.hpPotionS, t * S); // 20 early
  for (let t = 200; t <= 300; t += 20) d.used(req(), ITEM.hpPotionS, t * S); // 6 in the last 120 s = 3/min
  assert.ok(Math.abs(d.view(300 * S, bag(30, 0)).left.hp! - 10) < 0.01);
});

test("G4.26 no data or too little data shows a dash, never a made-up number", () => {
  const c = new AutoCoins(prices);
  const none = c.view(5 * S, bag(10, 10));
  assert.equal(none.empty, true);
  assert.deepEqual(coinLines(none).cells, []);
  c.start(0);
  c.used(req(), ITEM.mpPotionS, 2 * S);
  c.used(req(), ITEM.mpPotionS, 5 * S);
  c.used(req(), ITEM.mpPotionS, 8 * S);
  const short = c.view(20 * S, bag(10, 10));
  assert.equal(short.perMin, undefined, "under 30 s: no per-minute");
  assert.equal(short.left.mp, undefined);
  assert.match(coinLines(short).cells[0]!.perMin, /^— /);
  const few = new AutoCoins(prices);
  few.start(0);
  few.used(req(), ITEM.mpPotionS, 10 * S);
  few.used(req(), ITEM.mpPotionS, 40 * S);
  assert.equal(few.view(90 * S, bag(10, 10)).left.mp, undefined, "two bottles in 90 s is too little");
  assert.equal(leftText(Number.POSITIVE_INFINITY), "—");
});

test("G4.26 a potion bought in the middle raises the minutes left, not the spending", () => {
  const c = new AutoCoins(prices);
  c.start(0);
  for (let t = 3; t <= 60; t += 6) c.used(req(), ITEM.mpPotionS, t * S); // 10 in 60 s = 10/min
  const before = c.view(60 * S, bag(0, 10));
  const after = c.view(60 * S, bag(0, 110)); // bought 100 more
  assert.ok(Math.abs(before.left.mp! - 1) < 0.01);
  assert.ok(Math.abs(after.left.mp! - 11) < 0.01);
  assert.equal(after.spent, before.spent);
  assert.equal(c.view(60 * S, bag(0, 0)).left.mp, 0);
  assert.equal(leftText(0), "หมดแล้ว");
});

test("G4.26 numbers reset when AUTO starts and freeze when it stops", () => {
  const c = new AutoCoins(prices);
  c.start(0);
  c.picked(req(), ITEM.coin, 50, 10 * S);
  c.stop(60 * S);
  c.picked(req(), ITEM.coin, 999, 70 * S); // after stopping: not counted
  c.used(req(), ITEM.mpPotionS, 70 * S);
  const frozen = c.view(600 * S, []);
  assert.equal(frozen.running, false);
  assert.equal(frozen.ms, 60 * S, "the clock stops too");
  assert.equal(frozen.earned, 50);
  assert.equal(frozen.perMin!.earned, 50);
  assert.match(coinLines(frozen).title, /หยุดแล้ว/);
  c.start(700 * S);
  const fresh = c.view(701 * S, []);
  assert.equal(fresh.earned, 0);
  assert.equal(fresh.running, true);
});

test("G4.26 game prices come from the shop table (sellPriceOf / buyPriceOf)", () => {
  assert.equal(COIN_PRICES.sell(ITEM.hpPotionS), sellPriceOf(ITEM.hpPotionS));
  assert.equal(COIN_PRICES.buy(ITEM.mpPotionS), buyPriceOf("potion-seller", ITEM.mpPotionS));
  assert.equal(potionKind(ITEM.mpPotionL), "mp");
  assert.equal(potionKind(ITEM.hpPotionM), "hp");
  assert.equal(potionKind(ITEM.coin), undefined);
  assert.deepEqual(potionsOwned([{ itemTypeId: ITEM.hpPotionS, qty: 3 }, { itemTypeId: ITEM.hpPotionL, qty: 2 }, { itemTypeId: ITEM.mpPotionM, qty: 4 }]), { hp: 5, mp: 4 });
  const c = new AutoCoins();
  c.start(0);
  c.used(req(), ITEM.mpPotionS, 1 * S);
  assert.equal(c.view(2 * S, []).spent, buyPriceOf("potion-seller", ITEM.mpPotionS) ?? 0);
});
