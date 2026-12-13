// ร้านยา ฝั่งเครื่องผู้เล่น: แถวแท็บซื้อ ปุ่มซื้อ เงื่อนไขปุ่มใช้ยา อ่านสินค้าจากร้าน และไอคอนตรงกับภาพที่อนุมัติ · หัวหน้าเพิ่ม 13 ธ.ค. 2026
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BUY_MAX_QTY, SHOP_STOCK } from "@upclass/shared/data/shop.ts";
import type { InteractionEvent } from "@upclass/shared";
import { BUY_STEPS, buyRows, canBuy, countOf, HOTKEY_POTION, useBlock } from "../src/logic/potion.ts";
import { readStock } from "../src/net/shop-protocol.ts";

const POTION = ITEM.hpPotionS;
const nameOf = (id: string) => `name:${id}`;

test("แถวแท็บซื้อ: ตามลำดับที่ร้านส่ง จำนวนที่มีรวมทุกกอง ชนิดซ้ำและเหรียญข้าม", () => {
  const rows = buyRows(
    [{ itemTypeId: POTION, price: 12 }, { itemTypeId: POTION, price: 99 }, { itemTypeId: ITEM.coin, price: 1 }],
    [{ itemTypeId: POTION, qty: 99 }, { itemTypeId: POTION, qty: 3 }, { itemTypeId: ITEM.coin, qty: 50 }],
    nameOf,
  );
  assert.deepEqual(rows, [{ itemTypeId: POTION, name: `name:${POTION}`, price: 12, owned: 102 }]);
  assert.deepEqual(buyRows([], [], nameOf), []);
});

test("ปุ่มซื้อ: 1 และเพดานต่อคำขอ · เงินไม่พอ คำขอค้าง จำนวนผิด = กดไม่ได้ · ไม่รู้เงิน = ให้เซิร์ฟเวอร์ตัดสิน", () => {
  assert.deepEqual(BUY_STEPS, [1, BUY_MAX_QTY]);
  const row = { itemTypeId: POTION, name: "", price: 12, owned: 0 };
  assert.equal(canBuy(row, 1, 12, false), true);
  assert.equal(canBuy(row, 1, 11, false), false);
  assert.equal(canBuy(row, 10, 119, false), false);
  assert.equal(canBuy(row, 10, 120, false), true);
  assert.equal(canBuy(row, 1, 100, true), false);
  assert.equal(canBuy(row, 0, 100, false), false);
  assert.equal(canBuy(row, BUY_MAX_QTY + 1, 10_000, false), false);
  assert.equal(canBuy(row, 1, undefined, false), true);
});

test("ปุ่มใช้ยา: บอกเหตุทันทีโดยไม่ส่ง (เมือง ล้ม HP เต็ม ไม่มียา คูลดาวน์ คำขอค้าง) · ผ่านหมด = ส่ง", () => {
  const ok = { inField: true, hp: 50, maxHp: 100, owned: 1, pending: false, serverNow: 10_000, readyAt: 9_000 };
  assert.equal(useBlock(ok), undefined);
  assert.equal(useBlock({ ...ok, inField: false }), "not-here");
  assert.equal(useBlock({ ...ok, pending: true }), "pending");
  assert.equal(useBlock({ ...ok, hp: 0 }), "dead");
  assert.equal(useBlock({ ...ok, hp: 100 }), "full-hp");
  assert.equal(useBlock({ ...ok, owned: 0 }), "none-left");
  assert.equal(useBlock({ ...ok, readyAt: 10_001 }), "cooldown");
  assert.equal(HOTKEY_POTION, POTION);
  assert.equal(countOf([{ itemTypeId: POTION, qty: 2 }, { qty: 5 }, { itemTypeId: POTION, qty: -1 }], POTION), 2);
});

test("อ่านสินค้าจากร้าน: ราคาที่อ่านไม่ได้ข้าม · ไม่ใช่ร้าน/ไม่มี stock = []", () => {
  const shop = (stock: unknown): InteractionEvent => ({ requestId: "r", targetId: "town-buyer", kind: "shop", shop: { npcId: "town-buyer", offers: [], stock: stock as never } });
  assert.deepEqual(readStock(shop([{ itemTypeId: POTION, price: 12 }, { itemTypeId: "x", price: -1 }, { itemTypeId: 3, price: 1 }, null])), [{ itemTypeId: POTION, price: 12 }]);
  assert.deepEqual(readStock(shop(undefined)), []);
  assert.deepEqual(readStock({ requestId: "r", targetId: "guild", kind: "talk" }), []);
  assert.deepEqual(readStock(shop(SHOP_STOCK["town-buyer"])), [{ itemTypeId: POTION, price: 12 }]);
});

test("ไอคอนยา HP: ไฟล์ใน public ตรงกับภาพที่อนุมัติใน art/final/items-v93 (sha256 ใน manifest) ขนาด 256×256", () => {
  const manifestPath = fileURLToPath(new URL("../../../art/final/items-v93/manifest.json", import.meta.url));
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { status: string; items: { id: string; status: string; sha256: string; cell: number[] }[] };
  const item = manifest.items.find((i) => i.id === "hp-s")!;
  assert.equal(manifest.status, "approved");
  assert.equal(item.status, "approved");
  const png = readFileSync(fileURLToPath(new URL("../public/art/v93/items/hp-s.png", import.meta.url)));
  assert.equal(createHash("sha256").update(png).digest("hex"), item.sha256);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], item.cell);
});
