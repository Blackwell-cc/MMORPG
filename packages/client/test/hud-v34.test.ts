// r8 (13 ธ.ค.): HUD ตามแบบ V34 · ร้านรับซื้อ · แชทระบบ (ลูกทีม ค)
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import type { InteractionEvent } from "@upclass/shared";
import { blockRects, bottomFit, hudLayout, menuCell, overlaps, shortcutCenter, slotBox, RAIL_LEFT, V34 } from "../src/art/hud/v34-layout.ts";
import { canSell, shopRows } from "../src/logic/shop.ts";
import { ChatLog, CHAT_TABS } from "../src/logic/chat-log.ts";
import { readShop, sellInventory, type SellResult } from "../src/net/shop-protocol.ts";
import { TH } from "../src/logic/text-th.ts";

const SIZES = [
  [1920, 1080],
  [1600, 900],
  [1366, 768],
] as const;
const PERCENTS = [75, 80, 85, 90, 95, 100, 105, 110];

test("แปดกลุ่มของ HUD ไม่ทับกันและไม่ล้นจอ ทุกขนาดที่ตั้งได้ (75–110%) ที่ 1920, 1600, 1366", () => {
  for (const [w, h] of SIZES) {
    for (const p of PERCENTS) {
      const r = blockRects(w, h, p);
      const names = Object.keys(r) as (keyof typeof r)[];
      for (const n of names) {
        const b = r[n];
        assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w + 0.5 && b.y + b.h <= h + 0.5, `${n} ล้นจอ ${w}x${h} ${p}%`);
      }
      for (let i = 0; i < names.length; i++) {
        for (let j = i + 1; j < names.length; j++) {
          assert.ok(!overlaps(r[names[i]!], r[names[j]!]), `${names[i]} ทับ ${names[j]} ที่ ${w}x${h} ${p}%`);
        }
      }
    }
  }
});

test("ที่ 1920×1080 ขนาด 85% แถวล่างใช้สเกลเดียวกับแบบ (ไม่ย่อ) · 1366 ย่อเฉพาะแถวล่างให้แชทไม่ชนช่องลัด", () => {
  const big = hudLayout(1920, 1080, 85);
  assert.equal(big.canvas, 0.85);
  assert.equal(big.bottom, 0.85);
  const small = hudLayout(1366, 768, 85);
  assert.equal(small.canvas, 0.85);
  assert.ok(small.bottom < 0.85 && small.bottom > 0.78, `bottom ${small.bottom}`);
  assert.equal(small.bottom, Math.min(small.canvas, bottomFit(1366, small.margin)));
});

test("ตำแหน่งตามแบบ V34: ช่องลัด 8 ช่องห่าง 80 · เมนู 4×2 · ปุ่มลัดบนห่าง 73 และเว้นจากมินิแมป 39", () => {
  assert.deepEqual(slotBox(0), { x: 564, y: 970, w: 68, h: 69 });
  assert.equal(slotBox(7).x - slotBox(0).x, 7 * 80);
  assert.equal(menuCell(4).y - menuCell(0).y, 89);
  assert.equal(menuCell(1).x - menuCell(0).x, 90);
  assert.equal(menuCell(3).x + menuCell(3).w, 1896);
  assert.equal(shortcutCenter(1) - shortcutCenter(0), 73);
  assert.ok(Math.abs(RAIL_LEFT - (shortcutCenter(5) + V34.shortcuts.box.w / 2) - 39) < 1e-9);
});

test("ร้านรับซื้อ: ของที่ร้านรับขึ้นก่อนพร้อมราคา ของอื่นในกระเป๋าตามมาแบบขายไม่ได้ เหรียญไม่ขึ้น", () => {
  const rows = shopRows(
    [{ itemTypeId: ITEM.slimeJelly, price: 3 }],
    [
      { itemTypeId: ITEM.coin, qty: 40 },
      { itemTypeId: ITEM.slimeJelly, qty: 2 },
      { itemTypeId: ITEM.slimeJelly, qty: 5 },
      { itemTypeId: "mat.other", qty: 1 },
    ],
    ITEM.coin,
    (id) => `name:${id}`,
  );
  assert.deepEqual(rows, [
    { itemTypeId: ITEM.slimeJelly, name: `name:${ITEM.slimeJelly}`, owned: 7, price: 3 },
    { itemTypeId: "mat.other", name: "name:mat.other", owned: 1, price: undefined },
  ]);
  assert.equal(canSell(rows[0]!, 1, false), true);
  assert.equal(canSell(rows[0]!, 7, false), true);
  assert.equal(canSell(rows[0]!, 8, false), false, "ขายเกินที่มีไม่ได้");
  assert.equal(canSell(rows[0]!, 1, true), false, "มีคำขอขายค้างอยู่ ห้ามส่งเพิ่ม");
  assert.equal(canSell(rows[1]!, 1, false), false, "ร้านไม่บอกราคา ขายไม่ได้");
  assert.equal(canSell({ ...rows[0]!, owned: 0 }, 1, false), false);
});

test("readShop อ่านราคาจาก e.shop.offers เท่านั้น ข้ามค่าที่อ่านไม่ได้ · npcId จาก e.shop.npcId · ไม่ใช่ร้าน = undefined", () => {
  const base = { requestId: "r1", targetId: "town-buyer" };
  const talk = { ...base, kind: "talk" } as InteractionEvent;
  assert.equal(readShop(talk), undefined);
  const nested = {
    ...base,
    targetId: "clicked-id",
    kind: "shop",
    shop: { npcId: "town-buyer", offers: [{ itemTypeId: ITEM.slimeJelly, price: 3 }, { itemTypeId: 5, price: 1 }, { itemTypeId: "x", price: -1 }] },
  } as unknown as InteractionEvent;
  assert.deepEqual(readShop(nested), { npcId: "town-buyer", offers: [{ itemTypeId: ITEM.slimeJelly, price: 3 }] });
  // ราคาที่ไม่อยู่ใน e.shop ไม่ใช่สัญญา (หัวหน้ายืนยัน) จึงไม่อ่าน: ร้านเปิดแบบไม่มีราคา ไม่มีปุ่มขาย
  const flat = { ...base, kind: "shop", offers: [{ itemTypeId: ITEM.slimeJelly, price: 2 }] } as unknown as InteractionEvent;
  assert.deepEqual(readShop(flat), { npcId: "town-buyer", offers: [] });
  const none = { ...base, kind: "shop" } as unknown as InteractionEvent;
  assert.deepEqual(readShop(none), { npcId: "town-buyer", offers: [] });
});

test("sellInventory อ่าน InventorySnapshot.stacks · รูปแบบอื่นไม่เดา", () => {
  const stacks = [{ stackId: "s1", itemTypeId: ITEM.coin, qty: 9 }];
  const r = (inventory: unknown) => ({ requestId: "r", ok: true, itemTypeId: ITEM.slimeJelly, qty: 1, coinsGained: 3, inventory }) as SellResult;
  assert.deepEqual(sellInventory(r({ stacks })), stacks);
  assert.equal(sellInventory(r(stacks)), undefined);
  assert.equal(sellInventory(r({ items: [] })), undefined);
  assert.equal(sellInventory(r(null)), undefined);
});

test("แชท: แท็บทั้งหมดและระบบเห็นบรรทัดในเครื่อง แท็บของระบบที่ยังไม่มีว่าง · เก็บแค่ 50 บรรทัดล่าสุด · บรรทัดซ้ำจริงขึ้นทั้งสองครั้ง", () => {
  const log = new ChatLog();
  assert.equal(log.add({ kind: "system", text: "  " }), false);
  log.add({ kind: "loot", text: "ได้ เจลสไลม์ ×1" });
  log.add({ kind: "loot", text: "ได้ เจลสไลม์ ×1" });
  assert.equal(log.visible("all", 4).length, 2);
  assert.equal(log.visible("system", 4).length, 2);
  for (const t of ["world", "party", "guild"] as const) assert.deepEqual(log.visible(t, 4), []);
  for (let i = 0; i < 60; i++) log.add({ kind: "system", text: `บรรทัด ${i}` });
  assert.equal(log.size, 50);
  assert.deepEqual(
    log.visible("all", 2).map((l) => l.text),
    ["บรรทัด 58", "บรรทัด 59"],
  );
  assert.deepEqual(
    CHAT_TABS.filter((t) => t.open).map((t) => t.id),
    ["all", "system"],
  );
});

test("ข้อความ r8: ปุ่มที่ยังไม่มีระบบบอกสั้น ๆ · เหตุขายไม่สำเร็จครบทุกแบบของลูกทีม ข", () => {
  assert.equal(TH.r8.locked("รางวัล"), "รางวัล ยังไม่เปิด");
  for (const r of ["too-far", "not-shop", "not-sellable", "not-enough", "bad-qty"]) assert.ok(TH.r8.sellReasons[r], r);
  assert.equal(TH.r8.shortcuts.length, 6);
  assert.equal(TH.r8.menu.length, 8);
});
