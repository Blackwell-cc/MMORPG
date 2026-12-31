// ร้านยา ฝั่งเครื่องผู้เล่น: เงื่อนไขปุ่มใช้ยา สินค้าจากร้าน (แท็บซื้อ D2) และไอคอนตรงกับภาพที่อนุมัติ · หัวหน้าเพิ่ม 13 ธ.ค. 2026
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SHOP_STOCK } from "@upclass/shared/data/shop.ts";
import type { InteractionEvent } from "@upclass/shared";
import { EXTRA_ITEM_ICONS, pickItemIcon } from "../src/art/ui/item-art.ts";
import { countOf, useBlock } from "../src/logic/potion.ts";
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
  assert.equal(countOf([{ itemTypeId: POTION, qty: 2 }, { qty: 5 }, { itemTypeId: POTION, qty: -1 }], POTION), 2);
});

test("(รอบ 2) สินค้าของแม่ค้าน้ำยา 3 ขนาดไปถึงแท็บซื้อของร้าน D2 ผ่าน readShop (ราคาจากเซิร์ฟเวอร์)", () => {
  const e: InteractionEvent = { requestId: "r", targetId: "potion-seller", kind: "shop", shop: { npcId: "potion-seller", offers: [], stock: SHOP_STOCK["potion-seller"]!.map((s) => ({ ...s })), buyback: [] } };
  assert.deepEqual(readShop(e)?.stock, [
    { itemTypeId: POTION, price: 8 },
    { itemTypeId: ITEM.hpPotionM, price: 18 },
    { itemTypeId: ITEM.hpPotionL, price: 42 },
    { itemTypeId: ITEM.mpPotionS, price: 5 },
    { itemTypeId: ITEM.mpPotionM, price: 18 },
    { itemTypeId: ITEM.mpPotionL, price: 42 },
    { itemTypeId: ITEM.dawnDrop, price: 100 }, // (G7.117) หยาดรุ่งอรุณ
    { itemTypeId: ITEM.skillResetTicket, price: 150_000 }, // (G7.155) การ์ดคืนแต้มสกิล
    { itemTypeId: ITEM.statResetCard, price: 150_000 },
  ]);
  assert.equal(SHOP_STOCK["town-buyer"], undefined, "ร้านรับซื้อเลิกขายยา");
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

test("(รอบ 2) ไอคอนยากลาง/ใหญ่: ไฟล์ใน public ไบต์ตรงภาพที่อนุมัติ (sha256 ใน manifest ของ Codex) ขนาดตาม manifest", () => {
  const manifestPath = fileURLToPath(new URL("../../../art/final/items-v93/manifest.json", import.meta.url));
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { items: { id: string; status: string; sha256: string; cell: number[] }[] };
  for (const [type, id] of [[ITEM.hpPotionM, "hp-m"], [ITEM.hpPotionL, "hp-l"]] as const) {
    assert.deepEqual(pickItemIcon(type, 48), { kind: "art", url: EXTRA_ITEM_ICONS[type] });
    assert.ok(EXTRA_ITEM_ICONS[type]!.endsWith(`art/v93-extra/${id}.png`), type);
    const item = manifest.items.find((i) => i.id === id)!;
    assert.equal(item.status, "approved", id);
    const png = readFileSync(fileURLToPath(new URL(`../public/art/v93-extra/${id}.png`, import.meta.url)));
    assert.equal(createHash("sha256").update(png).digest("hex"), item.sha256, id);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], item.cell, id);
  }
});

// ---------- (ยา MP · ลูกทีม ข 14 ธ.ค.) ----------

test("(ยา MP) ปุ่มใช้ยา MP: มานาเต็ม = full-mp ไม่ส่ง · HP เต็มไม่กัน · มานายังไม่รู้ = ไม่ทาย (ส่งให้เซิร์ฟเวอร์ตัดสิน) · เหตุอื่นเหมือนยา HP", () => {
  const ok = { inField: true, hp: 100, maxHp: 100, owned: 1, pending: false, serverNow: 10_000, readyAt: 9_000, mana: { mp: 50, maxMp: 120 } };
  assert.equal(useBlock(ok), undefined, "HP เต็มใช้ยา MP ได้");
  assert.equal(useBlock({ ...ok, mana: { mp: 120, maxMp: 120 } }), "full-mp");
  assert.equal(useBlock({ ...ok, mana: {} }), undefined, "ยังไม่ได้ S2C.growth: ไม่ทาย");
  assert.equal(useBlock({ ...ok, hp: 0 }), "dead");
  assert.equal(useBlock({ ...ok, owned: 0 }), "none-left");
  assert.equal(useBlock({ ...ok, readyAt: 10_001 }), "cooldown");
  assert.equal(useBlock({ ...ok, inField: false }), "not-here");
});

test("(ยา MP) ไอคอนยามานา 3 ขนาด: ไฟล์ใน public ไบต์ตรงภาพที่อนุมัติ (sha256 ใน manifest V93 ของ Codex) ขนาดตาม manifest · ชื่อตาม label", () => {
  const manifestPath = fileURLToPath(new URL("../../../art/final/items-v93/manifest.json", import.meta.url));
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { items: { id: string; label: string; status: string; sha256: string; cell: number[] }[] };
  for (const [type, id] of [[ITEM.mpPotionS, "mp-s"], [ITEM.mpPotionM, "mp-m"], [ITEM.mpPotionL, "mp-l"]] as const) {
    assert.deepEqual(pickItemIcon(type, 48), { kind: "art", url: EXTRA_ITEM_ICONS[type] });
    assert.ok(EXTRA_ITEM_ICONS[type]!.endsWith(`art/v93-extra/${id}.png`), type);
    const item = manifest.items.find((i) => i.id === id)!;
    assert.equal(item.status, "approved", id);
    assert.equal(ITEM_TYPES[type]!.name, item.label, id);
    const png = readFileSync(fileURLToPath(new URL(`../public/art/v93-extra/${id}.png`, import.meta.url)));
    assert.equal(createHash("sha256").update(png).digest("hex"), item.sha256, id);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], item.cell, id);
  }
});
