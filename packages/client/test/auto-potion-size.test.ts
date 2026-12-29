// (G6.86 แชมป์ D 23 ธ.ค.) ขนาดยาที่ AUTO ใช้: ต่ำกว่าเส้น = ขวดเล็กสุดที่มีและฟื้นกลับถึงเส้นได้ · ไม่มีขวดไหนถึง = ขวดใหญ่สุดที่มี
// ปริมาณฟื้นมาจากตารางของใช้ (shared/data/consumables.ts) · เวลาดื่ม คูลดาวน์ การส่ง และกรณีไม่มียาเหมือนเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEM } from "@upclass/shared/data/items.ts";
import { CONSUMABLES } from "@upclass/shared/data/consumables.ts";
import { AUTO_DEFAULT, huntSupplies } from "../src/logic/auto-hunt.ts";

const at55 = { ...AUTO_DEFAULT, hp: 55, mp: 30 };
const own = (...ids: string[]) => ids.map((itemTypeId) => ({ itemTypeId, qty: 5 }));
const S = ITEM.hpPotionS, M = ITEM.hpPotionM, L = ITEM.hpPotionL;
const mS = ITEM.mpPotionS, mM = ITEM.mpPotionM, mL = ITEM.mpPotionL;
const full = { hp: 300, maxHp: 300 };

test("G6.86 HP: the smallest potion that lifts us back to the line, else the largest owned", () => {
  // line 55% of 300 = 165 · small heals 40, medium 100, large 250 (shared data)
  assert.equal(huntSupplies(at55, { hp: 93, maxHp: 300 }, 100, 100, own(S, M)).use, M, "93/300: small reaches 133, medium reaches 193");
  assert.equal(huntSupplies(at55, { hp: 150, maxHp: 300 }, 100, 100, own(S, M)).use, S, "150/300: small already reaches 190");
  assert.equal(huntSupplies(at55, { hp: 93, maxHp: 300 }, 100, 100, own(S)).use, S, "only small owned: small, as today");
  assert.equal(huntSupplies(at55, { hp: 5, maxHp: 1000 }, 100, 100, own(S, M, L)).use, L, "nothing reaches 550: the largest owned");
  assert.equal(huntSupplies(at55, { hp: 5, maxHp: 1000 }, 100, 100, own(S, M)).use, M, "largest owned when large is missing");
  assert.equal(huntSupplies(at55, { hp: 93, maxHp: 300 }, 100, 100, own(M, S)).use, M, "bag order does not matter");
  // exactly reaching the line counts (165 = 125 + 40)
  assert.equal(huntSupplies(at55, { hp: 125, maxHp: 300 }, 100, 100, own(S, M)).use, S);
  assert.equal(huntSupplies(at55, { hp: 124, maxHp: 300 }, 100, 100, own(S, M)).use, M);
});

test("G6.86 MP: the same four cases", () => {
  // MP line 30% of 200 = 60 · small 30, medium 80, large 200 MP (shared data)
  assert.equal(huntSupplies(at55, full, 20, 200, own(mS, mM)).use, mM, "20/200: small reaches 50, medium reaches 100");
  assert.equal(huntSupplies(at55, full, 50, 200, own(mS, mM)).use, mS, "50/200: small already reaches 80");
  assert.equal(huntSupplies(at55, full, 20, 200, own(mS)).use, mS, "only small owned");
  assert.equal(huntSupplies(at55, full, 2, 1000, own(mS, mM, mL)).use, mL, "nothing reaches 300: the largest owned");
});

test("G6.86 the heal amounts come from the item data: a changed amount changes the choice", () => {
  const me = { hp: 93, maxHp: 300 };
  assert.equal(huntSupplies(at55, me, 100, 100, own(S, M)).use, M);
  const bigSmall = { ...CONSUMABLES, [S]: { ...CONSUMABLES[S]!, heal: 80 } };
  assert.equal(huntSupplies(at55, me, 100, 100, own(S, M), bigSmall).use, S, "small heals 80 now: 173 reaches the line");
  const swapped = { ...CONSUMABLES, [S]: { ...CONSUMABLES[S]!, heal: 120 }, [M]: { ...CONSUMABLES[M]!, heal: 30 } };
  assert.equal(huntSupplies(at55, { hp: 5, maxHp: 1000 }, 100, 100, own(S, M), swapped).use, S, "the largest by data, not by name");
  const mpData = { ...CONSUMABLES, [mS]: { ...CONSUMABLES[mS]!, mp: 40 } };
  assert.equal(huntSupplies(at55, full, 20, 200, own(mS, mM)).use, mM);
  assert.equal(huntSupplies(at55, full, 20, 200, own(mS, mM), mpData).use, mS, "small MP restores 40 now: 60 reaches the line");
  // no heal numbers written in the AUTO code itself
  const src = readFileSync(new URL("../src/logic/auto-hunt.ts", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("export function huntSupplies"), src.indexOf("type Mob = "));
  assert.doesNotMatch(body, /\b(40|250|30|80|200)\b/, "amounts are read from the table (100 appears only as the percent base)");
});

test("G6.86 unchanged: when to drink, HP before MP, missing sizes, empty bag, full bag", () => {
  assert.deepEqual(huntSupplies(at55, { hp: 165, maxHp: 300 }, 100, 100, own(S, M)), {}, "at the line: no potion");
  assert.deepEqual(huntSupplies(at55, { hp: 93, maxHp: 300 }, 100, 100, []), {}, "no potions: keep hunting");
  assert.deepEqual(huntSupplies(at55, { hp: 93, maxHp: 300 }, 100, 100, own(mS, mM)), {}, "MP potions are never used for HP");
  assert.equal(huntSupplies(at55, { hp: 93, maxHp: 300 }, 0, 200, own(S, mS)).use, S, "HP comes before MP");
  assert.equal(huntSupplies({ ...at55, hp: 0 }, { hp: 1, maxHp: 300 }, 100, 100, own(S, M)).use, undefined, "line 0: never");
  // a Novice with only small potions: exactly as before (the first owned of small, medium, large)
  for (const hp of [1, 50, 100, 164]) assert.equal(huntSupplies(at55, { hp, maxHp: 300 }, 100, 100, own(S)).use, S);
});

test("G12.28 HP under the line with no HP potion left: mana is still drunk", () => {
  const low = { hp: 50, maxHp: 100 };
  assert.equal(huntSupplies(at55, low, 5, 100, own(mS)).use, mS, "no HP potion: go on to mana");
  assert.equal(huntSupplies(at55, low, 5, 100, own(S, mS)).use, S, "an HP potion is still first");
  assert.deepEqual(huntSupplies(at55, low, 90, 100, own(mS)), {}, "mana above its line: nothing");
  assert.deepEqual(huntSupplies(at55, low, undefined, 100, own(mS)), {}, "mana not known yet: nothing");
});
