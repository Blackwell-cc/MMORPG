// (G15.57 แชมป์ 29 ธ.ค. 2026) แถบซื้อขายล่างจอของร้านบนมือถือ
import { test } from "node:test";
import assert from "node:assert/strict";
import { barLine, dropLoose, plusTen } from "../src/logic/shop-bar.ts";

test("+10: จาก 1 ไป 10 20 30 ไม่เกินที่ทำได้ และไม่ต่ำกว่า 1", () => {
  assert.equal(plusTen(1, 9999), 10);
  assert.equal(plusTen(10, 9999), 20);
  assert.equal(plusTen(7, 9999), 17);
  assert.equal(plusTen(95, 100), 100);
  assert.equal(plusTen(1, 4), 4);
  assert.equal(plusTen(1, 0), 1);
  let n = 1;
  for (let i = 0; i < 10; i++) n = plusTen(n, 9999);
  assert.equal(n, 100);
});

test("แถบแสดงชิ้นที่แตะล่าสุด ชิ้นนั้นหลุดจากตะกร้าแล้วใช้บรรทัดท้าย", () => {
  const cart = new Map([["a", 1], ["b", 3], ["c", 2]]);
  assert.equal(barLine(cart, "a"), "a");
  assert.equal(barLine(cart, "x"), "c");
  assert.equal(barLine(cart, undefined), "c");
  assert.equal(barLine(new Map(), "a"), undefined);
});

test("แท็บซื้อ: แตะชิ้นใหม่แทนชิ้นที่เลือกค้างไว้ ของที่เก็บลงตะกร้าแล้วยังอยู่", () => {
  const cart = new Map([["kept", 50], ["loose", 1]]);
  assert.deepEqual([...dropLoose(cart, "loose", "next")], [["kept", 50]]);
  assert.deepEqual([...dropLoose(cart, "loose", "loose")], [["kept", 50], ["loose", 1]]);
  assert.deepEqual([...dropLoose(cart, undefined, "next")], [["kept", 50], ["loose", 1]]);
  assert.equal(cart.size, 2, "ไม่แก้ตะกร้าเดิม");
});
