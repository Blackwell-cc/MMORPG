// (G7.115 · แชมป์ 23 ธ.ค. 2026) สี่เรื่องจากภาพตรวจ G7.113 ที่หัวหน้าเห็น
// 1. ยาขึ้น "ยังไม่มีคำอธิบาย" (กล่องขึ้นทุกครั้งที่ชี้) → ข้อความจาก CONSUMABLES · ไล่ทุกของที่ผู้เล่นได้ ห้ามตกไป describeNone
// 2. คำแนะนำใต้ตัวละครยังบอกให้คลิกแล้วกดปุ่ม → บอกดับเบิลคลิกทั้งสวมและถอด บรรทัดเดียว
// 3. ปุ่มล่างสุดของกล่องชนกรอบเข้มที่ 1366 → เว้นถึงขอบล่างเท่าด้านบน
// 4. เปิดหน้าตัวละครครั้งแรกแล้วไอคอนค่อย ๆ ขึ้น → โหลดภาพช่องว่างและไอคอนของที่สวมตั้งแต่เข้าเกม
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { CONSUMABLES, restoresMp } from "@upclass/shared/data/consumables.ts";
import { itemOrigins } from "@upclass/shared/data/item-origins.ts";
import { ITEM, ITEM_TYPES, STARTER_ARMS } from "@upclass/shared/data/items.ts";
import { WORN_ICON, wornIconUrls } from "../src/art/ui/item-art.ts";
import { v97EmptySlotUrls } from "../src/art/ui/v97-art.ts";
import { V88_POPUP, V88_POPUP_BUTTON, itemSources } from "../src/logic/bag-v88.ts";
import { itemCardData } from "../src/logic/item-card.ts";
import { dropLore, dropPoolOf, itemLore, secondsText } from "../src/logic/item-lore.ts";
import { IDLE_FALLBACK_MS, IDLE_TIMEOUT_MS, whenIdle, type IdleHost } from "../src/logic/idle.ts";
import { TH } from "../src/logic/text-th.ts";

const src = (p: string) => readFileSync(fileURLToPath(new URL(`../src/${p}`, import.meta.url)), "utf8").replace(/\r\n/g, "\n");
/** url ที่เกมใช้ ("/art/...") → ไฟล์ใน public */
const publicFile = (url: string) => fileURLToPath(new URL(`../public${url}`, import.meta.url));
const lore = (id: string) => itemCardData({ itemTypeId: id, name: id }, { equipped: [] }).lore;

/** ทุกของที่ผู้เล่นได้ตอนนี้: ร้าน โต๊ะทำของ ดาบโล่เริ่มต้น รายงานตัวกิลด์ เควสหลัก (item-origins.ts) และมอนทุกตัวที่ตกในแมพจริง */
const obtainable = Object.keys(ITEM_TYPES).filter((id) => itemOrigins(id).length > 0 || itemSources(id).some((s) => s.mapIds.length > 0));

test("G7.115 ยาทุกขวด: คำอธิบายสร้างจาก CONSUMABLES (ฟื้นเท่าไร ใช้ซ้ำได้ทุกกี่วินาที) ตัวเดียวกับเซิร์ฟเวอร์", () => {
  assert.equal(lore(ITEM.hpPotionS), "ฟื้น HP 40 · ใช้ซ้ำได้ทุก 2.5 วินาที");
  assert.equal(lore(ITEM.mpPotionS), "ฟื้น MP 30 · ใช้ซ้ำได้ทุก 2.5 วินาที");
  const ids = Object.keys(CONSUMABLES);
  assert.ok(ids.length >= 6, `${ids.length}`);
  for (const id of ids) {
    const def = CONSUMABLES[id]!;
    const mp = restoresMp(def);
    assert.equal(lore(id), TH.v88.lore.potion(mp ? "MP" : "HP", mp ? def.mp! : def.heal, secondsText(def.cooldownMs)), id);
    assert.doesNotMatch(lore(id), /ยังไม่มีคำอธิบาย/, id);
  }
  assert.equal(secondsText(3000), "3");
  assert.equal(secondsText(1500), "1.5");
});

test("G7.115 ทุกของที่ผู้เล่นได้ตอนนี้มีคำอธิบาย (ไม่ตกไป describeNone)", () => {
  assert.ok(obtainable.length > 250, `${obtainable.length}`);
  const missing = obtainable.filter((id) => lore(id) === TH.v88.describeNone);
  assert.deepEqual(missing, [], `ยังไม่มีคำอธิบาย: ${missing.join(", ")}`);
  for (const [, id] of STARTER_ARMS) assert.notEqual(lore(id), TH.v88.describeNone, id);
});

test("G7.115 ของดรอปที่เคยไม่มีคำอธิบาย: บรรทัดเดียวจากตารางดรอป (กลุ่มของ แมพ ใช้ปรุงที่พริมไหม) ไม่แต่งเรื่อง", () => {
  assert.equal(dropPoolOf(ITEM.hibiscus), "herb");
  assert.equal(itemLore(ITEM.hibiscus), "สมุนไพรจากทุ่งใบอ่อน · ใช้ปรุงยาที่พริม");
  assert.equal(itemLore(ITEM.bluebell), "สมุนไพรจากทุ่งใบอ่อน · ใช้ปรุงยาที่พริม");
  assert.equal(itemLore(ITEM.purpleMushroom), "วัตถุดิบหลักจากทุ่งใบอ่อน · ใช้ปรุงยาที่พริม");
  assert.equal(itemLore(ITEM.youngLeaf), "วัตถุดิบหลักจากทุ่งใบอ่อน");
  assert.equal(itemLore(ITEM.clearSeed), "ของขายทั่วไปจากทุ่งใบอ่อน");
  assert.equal(itemLore(ITEM.dew), "ของขายราคาดีจากทุ่งใบอ่อน");
  assert.equal(itemLore(ITEM.jellyPearl), "ของสะสมจากทุ่งใบอ่อน");
  assert.equal(itemLore(ITEM.amberRing), "ของหายากจากทุ่งใบอ่อน");
  // ของที่มีคำอธิบายอยู่แล้วไม่เปลี่ยน
  assert.equal(itemLore(ITEM.slimeJelly), TH.v88.describe[ITEM.slimeJelly]);
  assert.equal(itemLore(ITEM.starterSword), TH.v88.describe[ITEM.starterSword]);
  // ไม่มีทางรู้ = undefined (กล่องขึ้น describeNone เหมือนเดิม)
  assert.equal(itemLore("no.such-item"), undefined);
  // กล่องในกระเป๋าเว้นคำอธิบายไว้ 2 บรรทัด (gear-lore 46 px) · บรรทัดที่สร้างสั้นกว่าคำอธิบายดาบเริ่มต้นที่วาดได้พอดี
  const fits = [...TH.v88.describe[ITEM.starterSword]!].length;
  const made = obtainable.filter((id) => dropLore(id) !== undefined && lore(id) === dropLore(id));
  assert.ok(made.length >= 25, `${made.length}`);
  for (const id of made) assert.ok([...lore(id)].length <= fits, `${id}: ${lore(id)}`);
});

test("G7.115 คำแนะนำใต้ตัวละคร: บอกดับเบิลคลิกเพื่อสวมและเพื่อถอด บรรทัดเดียวที่ 1366", () => {
  const tip = TH.v88.equipTip;
  assert.match(tip, /ดับเบิลคลิก[^·]*สวม/);
  assert.match(tip, /ดับเบิลคลิก[^·]*ถอด/);
  assert.doesNotMatch(tip, /กด สวมใส่/);
  // บรรทัดเดียว (white-space:nowrap) ในกล่อง 361 หน่วยผัง หักจุด i 24 = 337 · ภาพ 1366: ข้อความเดิม 37 ตัว กว้าง ~224
  // ความหนาแน่นเท่ากัน 337 รับได้ ~55 ตัว · เผื่อไว้ไม่เกิน 50
  assert.ok([...tip].length <= 50, `${[...tip].length}`);
  assert.match(src("ui/bag-v88.ts"), /\.v88-tip\{display:flex[^\n]*white-space:nowrap\}/);
});

test("G7.115 กล่องรายละเอียด: ปุ่มล่างสุดเว้นถึงขอบล่างเท่าด้านบน (ไม่ชนกรอบเข้ม)", () => {
  const { y, h, bottom } = V88_POPUP_BUTTON;
  assert.equal(V88_POPUP.h, y + h + bottom);
  // กรอบเข้มล่าง ~21 + ช่องว่าง 13 เท่าด้านบน (เนื้อกระดาษเริ่ม ~70 คำอธิบายเริ่ม 83) · เดิม 24 ชนกรอบ
  assert.ok(bottom >= 21 + 13, `${bottom}`);
  const ui = src("ui/bag-v88.ts");
  assert.match(ui, /const by = V88_POPUP_BUTTON\.y \+ extra, bh = V88_POPUP_BUTTON\.h;/);
  assert.match(ui, /place\(pu\.lockBtn, 22, by, 160, bh\);/);
  assert.match(ui, /place\(pu\.equipBtn, 22, by \+ POPUP_EQUIP_EXTRA, 160, bh\);/);
  assert.match(ui, /const h = V88_POPUP\.h \+ extra \+ \(equipment \? POPUP_EQUIP_EXTRA : 0\);/);
});

test("G7.115 ภาพหน้าตัวละครโหลดตั้งแต่เข้าเกม: ช่องว่าง 7 ช่อง + ไอคอนของที่สวม (ดาวน์โหลดเพิ่มน้อย)", () => {
  const empty = v97EmptySlotUrls();
  assert.equal(empty.length, 7);
  const emptyBytes = empty.reduce((n, u) => n + statSync(publicFile(u)).size, 0);
  assert.ok(emptyBytes < 80_000, `${emptyBytes}`);
  // Novice เริ่มสวมดาบและโล่เริ่มต้น: โหลดสองไฟล์ที่ช่องสวมใช้ (ขนาดเดียวกับที่วาด)
  const worn = wornIconUrls(STARTER_ARMS.map(([, id]) => id));
  assert.equal(worn.length, 2);
  assert.ok(worn.every((u) => /starter-(sword|shield)\.png$/.test(u)), worn.join(" "));
  const wornBytes = worn.reduce((n, u) => n + statSync(publicFile(u)).size, 0);
  assert.ok(wornBytes < 150_000, `${wornBytes}`);
  assert.deepEqual(wornIconUrls([ITEM.starterSword, ITEM.starterSword]).length, 1, "ไม่ซ้ำ");
  assert.deepEqual(WORN_ICON, { size: 48, prefer: 64 });
  const ui = src("ui/bag-v88.ts");
  assert.match(ui, /private readonly preload: HTMLImageElement\[\] = \[[^\]]*\.\.\.v97EmptySlotUrls\(\)\]\.map\(preloadImage\);/);
  assert.match(ui, /setEquipped\(lines: readonly EquippedLine\[\]\): void \{\n    this\.equipped = [^\n]*\n    for \(const url of wornIconUrls\(lines\.map\(\(l\) => l\.itemTypeId\)\)\) if \(!this\.wornArt\.has\(url\)\) this\.wornArt\.set\(url, preloadImage\(url\)\);/);
  assert.match(ui, /itemIcon\(item\.itemTypeId, slot, WORN_ICON\.size, "v88-ico", WORN_ICON\.prefer\);/);
  // ฉากส่งของที่สวมให้หน้าต่างตั้งแต่ inventory แรก (ก่อนเปิดหน้าต่าง)
  assert.match(src("scenes/FieldScene.ts"), /this\.hud\.setEquipped\?\.\(this\.equipped\.map/);
  assert.match(src("art/hud/art-hud.ts"), /setEquipped\(lines: EquippedLine\[\]\): void \{\n    this\.v88\.setEquipped\(lines\);/);
});

test("G7.115 พื้นหลังหน้าตัวละคร (glade 700 KB) โหลดตอนว่างหลังจอแรกปิด · เปิดหน้าต่างก่อนนั้นโหลดทันทีเหมือนเดิม", () => {
  // มี requestIdleCallback: ทำตอนว่าง ไม่เกิน 2 วินาที · ครั้งเดียว
  const idle: Array<{ cb: () => void; timeout: number }> = [];
  const timers: Array<{ cb: () => void; ms: number }> = [];
  const host: IdleHost = { requestIdleCallback: (cb, o) => idle.push({ cb, timeout: o.timeout }), setTimeout: (cb, ms) => timers.push({ cb, ms }) };
  let runs = 0;
  whenIdle(() => runs++, undefined, host);
  assert.equal(runs, 0, "ยังไม่ทำทันที");
  assert.deepEqual(idle.map((i) => i.timeout), [IDLE_TIMEOUT_MS]);
  assert.equal(timers.length, 0);
  idle[0]!.cb();
  assert.equal(runs, 1);
  // ไม่มี requestIdleCallback (Safari): รอสั้น ๆ
  const t2: Array<{ cb: () => void; ms: number }> = [];
  whenIdle(() => runs++, undefined, { setTimeout: (cb, ms) => t2.push({ cb, ms }) });
  assert.deepEqual(t2.map((t) => t.ms), [IDLE_FALLBACK_MS]);
  t2[0]!.cb();
  assert.equal(runs, 2);
  assert.equal(IDLE_TIMEOUT_MS, 2000);
  // ต่อสายจริง: จอแรกปิด (arrival.tick คืน true) → hud.arrived → v88.warmArt → whenIdle(loadV97Art)
  assert.match(src("scenes/FieldScene.ts"), /this\.arrival = undefined;\n[^\n]*\n        this\.link\.sendArrived\?\.\(\);\n[^\n]*\n        this\.hud\.arrived\?\.\(\);/);
  assert.match(src("art/hud/art-hud.ts"), /arrived\(\): void \{\n    this\.v88\.warmArt\(\);\n  \}/);
  const ui = src("ui/bag-v88.ts");
  // (G9.80 ต่อ 2) และรอภาพในจอแรกกับรอบจอครบก่อน (board-picture whenPicturesFree) แล้วค่อยตอนว่าง
  assert.match(ui, /warmArt\(\): void \{[\s\S]*?const warm = \(\): void =>\n      whenPicturesFree\(\(\) => whenIdle\(\(\) => \{\n        if \(!picturesFree\(\)\) return warm\(\);\n        this\.v97Art = loadV97Art\(true\);\n      \}\)\);\n    warm\(\);/);
  // เปิดหน้าต่างก่อนว่าง: (G9.80 ต่อ 5 แก้ 2) ชุดที่ถือไว้เข้าคิวของภาพที่ปล่อยแล้ว · glade บนจอเป็นพื้นหลัง CSS เบราว์เซอร์ขอเองตอนแสดง
  assert.match(ui, /if \(!this\.opened\) \{\n      this\.opened = true;\n(      \/\/[^\n]*\n)*      this\.v97Art = loadV97Art\(true\);/);
  // (G9.85) ฉากหลังตั้งตอนเปิด หลังภาพเล็กกับไอคอนของหน้าต่างมาครบ (showGlade · board-picture.test)
  assert.match(ui, /if \(panel\) panel\.style\.backgroundImage = `url\("\$\{url\}"\)`;/);
  // แถบโหลดจอแรกไม่รอภาพนี้ (ไม่ใส่ในตัวโหลด Phaser)
  assert.doesNotMatch(src("art/hud/assets.ts"), /glade|v97/);
});
