// ร้านยา ฝั่งเครื่องผู้เล่น: เงื่อนไขปุ่มใช้ยา สินค้าจากร้าน (แท็บซื้อ D2) และไอคอนตรงกับภาพที่อนุมัติ · หัวหน้าเพิ่ม 13 ธ.ค. 2026
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ITEM } from "@upclass/shared/data/items.ts";
import { SHOP_STOCK } from "@upclass/shared/data/shop.ts";
import type { InteractionEvent } from "@upclass/shared";
import { EXTRA_ITEM_ICONS, pickItemIcon } from "../src/art/ui/item-art.ts";
import { countOf, HOTKEY_POTION, useBlock } from "../src/logic/potion.ts";
import { readShop } from "../src/net/shop-protocol.ts";

const POTION = ITEM.hpPotionS;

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

test("สินค้าของ town-buyer ไปถึงแท็บซื้อของร้าน D2 ผ่าน readShop (ราคาจากเซิร์ฟเวอร์)", () => {
  const e: InteractionEvent = { requestId: "r", targetId: "town-buyer", kind: "shop", shop: { npcId: "town-buyer", offers: [], stock: SHOP_STOCK["town-buyer"]!.map((s) => ({ ...s })), buyback: [] } };
  assert.deepEqual(readShop(e)?.stock, [{ itemTypeId: POTION, price: 12 }]);
});

test("ไอคอนยา HP: เลือกด้วยรหัสไอเทมจริง · ไฟล์ใน public ตรงกับภาพที่อนุมัติใน art/final/items-v93 (sha256 ใน manifest) ขนาด 256×256", () => {
  const pick = pickItemIcon(POTION, 48);
  assert.deepEqual(pick, { kind: "art", url: EXTRA_ITEM_ICONS[POTION] });
  assert.ok(EXTRA_ITEM_ICONS[POTION]!.endsWith("art/v93-extra/hp-s.png"));
  const manifestPath = fileURLToPath(new URL("../../../art/final/items-v93/manifest.json", import.meta.url));
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { status: string; items: { id: string; status: string; sha256: string; cell: number[] }[] };
  const item = manifest.items.find((i) => i.id === "hp-s")!;
  assert.equal(manifest.status, "approved");
  assert.equal(item.status, "approved");
  const png = readFileSync(fileURLToPath(new URL("../public/art/v93-extra/hp-s.png", import.meta.url)));
  assert.equal(createHash("sha256").update(png).digest("hex"), item.sha256);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], item.cell);
});
