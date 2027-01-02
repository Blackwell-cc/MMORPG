// (G14.17 แชมป์ 2 ม.ค. 2027) ตัวเลขที่พิมพ์ในตลาดโลก และไอคอนพักในเมือง (G4.62)
import "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { marketTax, marketTaxPart, MARKET_MAX_PRICE } from "@upclass/shared/market.ts";
import { affordable, saleSum, typedNumber } from "../src/logic/market-amount.ts";
import { townRestBadge, townRestTip } from "../src/logic/town-rest.ts";
const { BoostStrip } = await import("../src/ui/boost-strip.ts");

test("พิมพ์จำนวน: ลบจนว่างได้ เลขไทยได้ เกินเพดานเหลือเท่าเพดาน ไม่มีทศนิยมหรือลบ", () => {
  for (const [raw, want] of [["", 0], ["5", 5], ["15", 15], ["๑๒", 12], ["1,234", 1234], ["3.9", 3], ["-4", 4], ["abc", 0], ["99999999999999999999", 2000], ["007", 7]] as const)
    assert.equal(typedNumber(raw, 2000), want, raw);
  assert.equal(typedNumber("9999999999", MARKET_MAX_PRICE), MARKET_MAX_PRICE);
});

test("สรุปยอดขาย = ยอดที่เซิร์ฟเวอร์คิดเมื่อขายหมด · บอกเหตุที่ยังลงขายไม่ได้", () => {
  assert.deepEqual(saleSum(3, 101, 5), { gross: 303, tax: 15, net: 288 });
  for (const s of [saleSum(0, 10, 5), saleSum(1, 0, 5), saleSum(1, 10, 0)]) assert.ok(s.why);
  assert.equal(affordable(10, 30, 95), 3);
  assert.equal(affordable(2, 30, 95), 2);
  assert.equal(affordable(2, 300, 95), 0);
});

test("ภาษีรวมเท่ากันไม่ว่าแบ่งซื้อแบบไหน", () => {
  let seed = 7;
  const next = (n: number) => ((seed = (seed * 48271) % 2147483647) % n) + 1;
  for (let i = 0; i < 400; i++) {
    const price = next(i % 2 ? 40 : 1_000_000), qty = next(99);
    let sold = 0, tax = 0;
    while (sold < qty) { const n = Math.min(qty - sold, next(9)); const part = marketTaxPart(price, sold, n); assert.ok(part >= 0); tax += part; sold += n; }
    assert.equal(tax, marketTax(price * qty));
  }
});

test("G4.62 ไอคอนพักในเมือง: บอกเปอร์เซ็นต์และจำนวนจริง อยู่ตอนรายการบัฟเปลี่ยน หายเมื่อออกจากเมือง", () => {
  assert.equal(townRestTip(0, 0), undefined);
  assert.match(townRestTip(1240, 300)!, /\+5% ต่อวินาที \(\+62\)[\s\S]*\+5% ต่อวินาที \(\+15\)/);
  const s = new BoostStrip(document.createElement("div")) as any;
  s.rest(1240, 300);
  const icon = () => s.row.querySelector('[data-boost="rest"]');
  assert.equal(icon().querySelector("b").textContent, townRestBadge);
  s.party(4);
  s.rest(2000, 300);
  assert.match(icon().getAttribute("aria-label"), /\+100/);
  s.rest(0, 0);
  assert.equal(icon(), null);
});
