// r8 (13 ธ.ค.): HUD ตามแบบ V34 · ร้านรับซื้อ · แชทระบบ (ลูกทีม ค)
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import type { InteractionEvent } from "@upclass/shared";
import { blockRects, bottomFit, hudLayout, menuCell, overlaps, pageBox, shortcutCenter, slotBox, RAIL_LEFT, V34 } from "../src/art/hud/v34-layout.ts";
import { ChatLog, CHAT_TABS } from "../src/logic/chat-log.ts";
import { readShop, sellInventory, type SellResult } from "../src/net/shop-protocol.ts";
import { TH } from "../src/logic/text-th.ts";

const SIZES = [
  [1920, 1080],
  [1600, 900],
  [1366, 768],
] as const;
/** (G15.16) ทุกระดับที่ตั้งได้ 50–110% ทีละ 5 (13 ระดับ) */
const PERCENTS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110];

test("แปดกลุ่มของ HUD ไม่ทับกันและไม่ล้นจอ ทุกขนาดที่ตั้งได้ (50–110%) ที่ 1920, 1600, 1366", () => {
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

test("ตำแหน่งตามแบบ V34: ช่องลัด 10 ช่องห่าง 80 ปุ่มหน้า 1 / 2 ซ้ายสุด (G2.27) · เมนู 4×2 · ปุ่มลัดบนห่าง 73 และเว้นจากมินิแมป 39", () => {
  assert.deepEqual(slotBox(0), { x: 504, y: 970, w: 68, h: 69 });
  assert.equal(slotBox(9).x - slotBox(0).x, 9 * 80);
  const { shell } = V34.hotbar;
  const [one, two, first, last] = [pageBox(0), pageBox(1), slotBox(0), slotBox(9)];
  assert.ok(one.x > shell.x && one.x + one.w < first.x && last.x + last.w < shell.x + shell.w, "ปุ่มหน้าอยู่ซ้ายช่อง 1 ในกรอบเดียวกัน");
  assert.ok(one.y >= first.y && one.y + one.h < two.y && two.y + two.h <= first.y + first.h, "หน้า 1 อยู่บน หน้า 2 อยู่ล่าง ไม่ทับกัน");
  assert.equal(menuCell(4).y - menuCell(0).y, 89);
  assert.equal(menuCell(1).x - menuCell(0).x, 90);
  assert.equal(menuCell(3).x + menuCell(3).w, 1896);
  assert.ok(Math.abs(shortcutCenter(1) - shortcutCenter(0) - V34.shortcuts.pitch) < 1e-9);
  assert.ok(Math.abs(RAIL_LEFT - (shortcutCenter(7) + V34.shortcuts.box.w / 2) - 39) < 1e-9);
});

test("G11.38: Friends fits between Party and Guild without enlarging the menu", () => {
  const row = [4, 8, 5, 6, 7].map(menuCell);
  assert.equal(row[0]!.x, menuCell(0).x);
  assert.ok(Math.abs(row[4]!.x + row[4]!.w - V34.menu.anchor.x) < 1e-9);
  for (let i = 1; i < row.length; i++) {
    assert.equal(row[i]!.y, row[0]!.y);
    assert.ok(row[i - 1]!.x + row[i - 1]!.w < row[i]!.x);
  }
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
  assert.deepEqual(readShop(nested), { npcId: "town-buyer", offers: [{ itemTypeId: ITEM.slimeJelly, price: 3 }], stock: [], buyback: [], cart: false });
  // ราคาที่ไม่อยู่ใน e.shop ไม่ใช่สัญญา (หัวหน้ายืนยัน) จึงไม่อ่าน: ร้านเปิดแบบไม่มีราคา ไม่มีปุ่มขาย
  const flat = { ...base, kind: "shop", offers: [{ itemTypeId: ITEM.slimeJelly, price: 2 }] } as unknown as InteractionEvent;
  assert.deepEqual(readShop(flat), { npcId: "town-buyer", offers: [], stock: [], buyback: [], cart: false });
  const none = { ...base, kind: "shop" } as unknown as InteractionEvent;
  assert.deepEqual(readShop(none), { npcId: "town-buyer", offers: [], stock: [], buyback: [], cart: false });
  // (รอบ 11) ร้าน D2: เซิร์ฟเวอร์ที่ส่ง stock และ buyback มาด้วย = รองรับตะกร้า/ซื้อคืน · รายการเสียถูกข้าม
  const entry = { entryId: "b1", itemTypeId: ITEM.slimeJelly, qty: 2, price: 3, soldAt: 10, expiresAt: 20 };
  const d2 = {
    ...base,
    kind: "shop",
    shop: { npcId: "town-buyer", offers: [], stock: [], buyback: [entry, { ...entry, entryId: "" }, { ...entry, entryId: "b2", qty: -1 }, null] },
  } as unknown as InteractionEvent;
  assert.deepEqual(readShop(d2), { npcId: "town-buyer", offers: [], stock: [], buyback: [entry], cart: true });
});

test("sellInventory อ่าน InventorySnapshot.stacks · รูปแบบอื่นไม่เดา", () => {
  const stacks = [{ stackId: "s1", itemTypeId: ITEM.coin, qty: 9 }];
  const r = (inventory: unknown) => ({ requestId: "r", ok: true, itemTypeId: ITEM.slimeJelly, qty: 1, coinsGained: 3, inventory }) as SellResult;
  assert.deepEqual(sellInventory(r({ stacks })), stacks);
  assert.equal(sellInventory(r(stacks)), undefined);
  assert.equal(sellInventory(r({ items: [] })), undefined);
  assert.equal(sellInventory(r(null)), undefined);
});

test("แชท: (G11.67) เฉพาะแท็บระบบเห็นบรรทัดในเครื่อง แท็บทั้งหมดและแท็บผู้เล่นไม่เห็น · เก็บแค่ 50 บรรทัดล่าสุด (ตั้งได้) · บรรทัดซ้ำจริงขึ้นทั้งสองครั้ง", () => {
  const log = new ChatLog(50);
  assert.equal(log.add({ kind: "system", text: "  " }), false);
  log.add({ kind: "loot", text: "ได้ เจลสไลม์ ×1" });
  log.add({ kind: "loot", text: "ได้ เจลสไลม์ ×1" });
  assert.equal(log.visible("system", 4).length, 2);
  for (const t of ["all", "world", "party", "guild", "whisper"] as const) assert.deepEqual(log.visible(t, 4), []);
  for (let i = 0; i < 60; i++) log.add({ kind: "system", text: `บรรทัด ${i}` });
  assert.equal(log.size, 50);
  assert.deepEqual(
    log.visible("system", 2).map((l) => l.text),
    ["บรรทัด 58", "บรรทัด 59"],
  );
  // แชต A (G11.13): ทั้งหมด โลก ปาร์ตี้ กิลด์ ส่วนตัว ระบบ (G11.67 ออกจากปุ่ม •••)
  assert.deepEqual(
    CHAT_TABS.map((t) => t.id),
    ["all", "world", "party", "guild", "whisper", "system"],
  );
});

test("ข้อความ r8: ปุ่มที่ยังไม่มีระบบบอกสั้น ๆ · เหตุขายไม่สำเร็จครบทุกแบบของลูกทีม ข", () => {
  assert.equal(TH.r8.locked("รางวัล"), "รางวัล ยังไม่เปิด");
  for (const r of ["too-far", "not-shop", "not-sellable", "not-enough", "bad-qty"]) assert.ok(TH.r8.sellReasons[r], r);
  assert.equal(TH.r8.shortcuts.length, 8);
  assert.equal(TH.r8.menu.length, 9);
});

test("(G15.16) HUD 50%: ทุกกลุ่มย่อเข้าหาจุดยึดของตัวเอง ขนาดครึ่งหนึ่งของ 100% และยังชิดขอบเดิม", () => {
  for (const [w, h] of SIZES) {
    const half = blockRects(w, h, 50);
    const full = blockRects(w, h, 100);
    const L50 = hudLayout(w, h, 50);
    // ซ้ายบนยึดมุมซ้ายบน · ขวาบนยึดขวา · ช่องลัดยึดกลางล่าง · เมนูยึดขวาล่าง
    assert.equal(half.status.x, full.status.x - (full.status.x - L50.margin) / 2);
    assert.ok(Math.abs(half.status.w - full.status.w / 2) < 0.01);
    assert.ok(Math.abs(half.shortcuts.x + half.shortcuts.w - (full.shortcuts.x + full.shortcuts.w + (w - L50.margin - (full.shortcuts.x + full.shortcuts.w)) / 2)) < 0.01);
    assert.ok(Math.abs(half.hotbar.x + half.hotbar.w / 2 - (w / 2 + (full.hotbar.x + full.hotbar.w / 2 - w / 2) * (L50.bottom / hudLayout(w, h, 100).bottom))) < 0.01);
    assert.ok(Math.abs(half.menu.x + half.menu.w - (w - L50.margin - (w - L50.margin - full.menu.x - full.menu.w) * (L50.bottom / hudLayout(w, h, 100).bottom))) < 0.01);
    // ค่าฐานของแถวล่างก่อนย่อแถบสกิลอีก 30%
    assert.ok(L50.bottom <= 0.5 + 1e-9 && L50.bottom > 0.4, `แถวล่าง ${w}: ${L50.bottom}`);
  }
});

test("G15.23 shrink combat controls by 30% around the original anchor independently of chat and menu", () => {
  for (const [w,h] of SIZES) for (const p of PERCENTS) {
    const { combat, bottom } = hudLayout(w,h,p);
    const boxes = blockRects(w,h,p);
    assert.equal(combat, bottom * 0.7);
    assert.equal(boxes.hotbar.w, (V34.hotbar.right - V34.hotbar.left) * combat);
    assert.equal(boxes.hotbar.x, w / 2 + (V34.hotbar.left - V34.hotbar.anchor.x) * combat);
  }
});
