// (G15.32 G7.112 G7.113 G7.114 · แชมป์ 23 ธ.ค. 2026) สิ่งที่เจ้าของขอจากการเล่นจริง
// - G15.32 ไม่มีแถบเขียว Novice ซ้ายจอ · ปุ่ม "เลือกอาชีพ" ในหน้าตัวละครเมื่อ Novice Lv.10 · ปุ่มทดลองเฉพาะหน้าทดสอบในเครื่อง
// - G7.112 ปุ่ม I / ปุ่มกระเป๋า เปิดกระเป๋าคู่หน้าตัวละคร · กดซ้ำปิดทั้งคู่ · C ยังเปิดแค่หน้าตัวละคร
// - G7.113 ชี้ของค้าง ~100 ms กล่องรายละเอียดขึ้นเอง (กระเป๋า ช่องสวมใส่ ร้าน คลัง แถบลัด รางวัลเควส)
// - G7.114 ดับเบิลคลิกอุปกรณ์ = สวม · ดับเบิลคลิกช่องที่สวม = ถอด (คำขอเดียวกับปุ่ม ครั้งเดียว)
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { HOVER_DELAY_MS, HOVER_DRAG_PX, HOVER_PINNED_DELAY_MS, HoverGate, hoverDelay, isDoubleClick, tipScale, type HoverTimers } from "../src/logic/hover-gate.ts";
import { V88_POPUP, placePopup, v88BagKey } from "../src/logic/bag-v88.ts";
import { itemCardData } from "../src/logic/item-card.ts";
import {
  CLASS_CHOICE_LEVEL,
  CLASS_READY_NOTICE,
  canChooseClass,
  changeJobText,
  choicePreview,
  noviceLabAllowed,
  reachedClassLevel,
} from "../src/logic/novice-choice.ts";
import { TH } from "../src/logic/text-th.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

/** นาฬิกาปลอม: เดินเวลาเองได้ */
function clock() {
  let now = 0;
  let next = 1;
  const due = new Map<number, { at: number; fn: () => void }>();
  const timers: HoverTimers = {
    set: (fn, ms) => {
      const id = next++;
      due.set(id, { at: now + ms, fn });
      return id;
    },
    clear: (id) => void due.delete(id as number),
  };
  const advance = (ms: number) => {
    now += ms;
    for (const [id, t] of [...due].sort((a, b) => a[1].at - b[1].at)) {
      if (t.at > now) continue;
      due.delete(id);
      t.fn();
    }
  };
  return { timers, advance, pending: () => due.size };
}

function gate() {
  const c = clock();
  const log: string[] = [];
  const g = new HoverGate(() => log.push("show"), () => log.push("hide"), HOVER_DELAY_MS, c.timers);
  return { g, log, ...c };
}

const mouse = { pointerType: "mouse", buttons: 0, clientX: 10, clientY: 10 };

test("G7.113 ชี้ค้างครบ ~100 ms กล่องขึ้น · ออก = ปิด · กวาดผ่านเร็วไม่ขึ้น", () => {
  const { g, log, advance } = gate();
  assert.equal(HOVER_DELAY_MS, 100);
  g.enter(mouse);
  advance(99);
  assert.deepEqual(log, [], "ยังไม่ครบ 100 ms");
  advance(1);
  assert.deepEqual(log, ["show"]);
  assert.equal(g.open, true);
  g.leave();
  assert.deepEqual(log, ["show", "hide"]);
  // กวาดผ่าน: เข้าแล้วออกก่อนครบ = ไม่ขึ้นเลย ไม่ปิดซ้ำ
  g.enter(mouse);
  advance(60);
  g.leave();
  advance(200);
  assert.deepEqual(log, ["show", "hide"]);
});

test("G7.113 นิ้วไม่ขึ้นกล่องตอนชี้ (แตะยังทำงานแบบเดิม) · เข้าช่องขณะกดปุ่มค้าง (ลากของผ่าน) ไม่ขึ้น", () => {
  const { g, log, advance, pending } = gate();
  g.enter({ pointerType: "touch", buttons: 0 });
  advance(500);
  assert.deepEqual(log, []);
  assert.equal(pending(), 0);
  g.leave();
  g.enter({ pointerType: "mouse", buttons: 1 });
  advance(500);
  assert.deepEqual(log, []);
});

test("G7.113 กดแล้วลากเกิน 6 px = ปิดกล่อง ไม่ขึ้นอีกจนออกแล้วเข้าใหม่ · คลิกเฉย ๆ ไม่ปิด", () => {
  const { g, log, advance } = gate();
  g.enter(mouse);
  advance(100);
  // คลิกเฉย ๆ (ขยับไม่ถึง 6 px) กล่องยังอยู่ ให้คลิกปักหมุดต่อได้
  g.down({ ...mouse, buttons: 1 });
  g.move({ ...mouse, buttons: 1, clientX: 10 + HOVER_DRAG_PX - 1 });
  g.up();
  assert.deepEqual(log, ["show"]);
  // ลาก
  g.down({ ...mouse, buttons: 1 });
  g.move({ ...mouse, buttons: 1, clientX: 10 + HOVER_DRAG_PX });
  assert.deepEqual(log, ["show", "hide"]);
  g.up();
  advance(500);
  assert.deepEqual(log, ["show", "hide"], "ลากแล้วไม่ขึ้นเองจนชี้ใหม่");
  g.leave();
  g.enter(mouse);
  advance(100);
  assert.deepEqual(log, ["show", "hide", "show"]);
});

test("G7.113 กดก่อนครบเวลา = ไม่ขึ้นจากการชี้ (คลิกเปิดกล่องเอง)", () => {
  const { g, log, advance } = gate();
  g.enter(mouse);
  advance(50);
  g.down({ ...mouse, buttons: 1 });
  g.up();
  advance(500);
  assert.deepEqual(log, []);
});

test("G7.113 มีกล่องปักหมุดอยู่: ชี้ชิ้นอื่นค้าง 350 ms ถึงแทนที่ (ผ่านช่องข้าง ๆ ไปกดปุ่มในกล่องได้) · ไม่มีกล่องปักหมุด 100 ms เท่าเดิม", () => {
  assert.equal(HOVER_PINNED_DELAY_MS, 350);
  assert.equal(hoverDelay(true), 350);
  assert.equal(hoverDelay(false), HOVER_DELAY_MS);
  // เวลาอ่านตอนเมาส์เข้าช่อง: ฉากบอกว่ามีกล่องปักหมุดอยู่ไหม
  let pinned = true;
  const c = clock();
  const log: string[] = [];
  const g = new HoverGate(() => log.push("show"), () => log.push("hide"), () => hoverDelay(pinned), c.timers);
  // ปักหมุดอยู่ · ผ่านช่องข้าง ๆ (ค้าง 300 ms) ระหว่างทางไปปุ่มในกล่อง: ไม่แทนที่
  g.enter(mouse);
  c.advance(300);
  g.leave();
  c.advance(500);
  assert.deepEqual(log, [], "ผ่านช่องข้าง ๆ ไม่ทำให้กล่องที่ปักหมุดหาย");
  // ค้างครบ 350 ms: กล่องของชิ้นนี้แทนที่
  g.enter(mouse);
  c.advance(349);
  assert.deepEqual(log, []);
  c.advance(1);
  assert.deepEqual(log, ["show"]);
  g.leave();
  // ไม่มีกล่องปักหมุดแล้ว: 100 ms เท่าเดิม
  pinned = false;
  g.enter(mouse);
  c.advance(HOVER_DELAY_MS);
  assert.deepEqual(log, ["show", "hide", "show"]);
});

test("G7.113 กระเป๋าและช่องสวมใช้เวลาตามกล่องปักหมุด · กล่องปักหมุดของชิ้นอื่นถูกแทนที่ได้ (ไม่ return ทิ้งแล้ว)", () => {
  const bag = src("ui/bag-v88.ts");
  assert.match(bag, /bindHover\(slot, \(\) => this\.peekSlot\(slot\), \(\) => this\.unpeek\(\), \(\) => hoverDelay\(this\.pinned\)\);/);
  assert.match(bag, /bindHover\(slot, \(\) => this\.peekEquip\(slot\), \(\) => this\.unpeek\(\), \(\) => hoverDelay\(this\.pinned\)\);/);
  assert.match(bag, /private get pinned\(\): boolean \{\s*return !!this\.detail && !this\.detail\.peek && !this\.pu\.pop\.hidden;/);
  assert.match(bag, /if \(!id \|\| !this\.isShown\("bag"\) \|\| this\.lockMode\) return;\s*if \(this\.detail\?\.stackId === id && !this\.detail\.equippedSlot\) return;\s*this\.openDetail\(id, true\);/);
  assert.match(bag, /if \(!id \|\| !slot\.dataset\.stack \|\| !this\.isShown\("character"\)\) return;\s*if \(this\.detail\?\.equippedSlot === id\) return;\s*this\.openEquippedDetail\(id, true\);/);
});

test("G7.113 กล่องลอยอ่านง่ายทุกจอ: 1080 สูง = เต็มขนาด · 768 สูงไม่เล็กกว่า 0.85 · จอใหญ่ไม่ขยายเกิน", () => {
  assert.equal(tipScale(1080), 1);
  assert.equal(tipScale(1440), 1);
  assert.equal(tipScale(768), 0.85);
  assert.equal(tipScale(1000), 1000 / 1080);
});

test("G7.114 ดับเบิลคลิก = คลิกที่ detail 2 พอดี · คลิกที่สามไม่ส่งซ้ำ", () => {
  assert.equal(isDoubleClick({ detail: 1 }), false);
  assert.equal(isDoubleClick({ detail: 2 }), true);
  assert.equal(isDoubleClick({ detail: 3 }), false);
  assert.equal(isDoubleClick({ detail: 0 }), false, "คลิกจากคีย์บอร์ด");
});

test("G7.112 ปุ่ม I และปุ่มกระเป๋า: เปิดบานที่ขาดให้ครบสองบาน · ครบแล้วกดซ้ำปิดทั้งคู่", () => {
  const both = { character: true, bag: true };
  const none = { character: false, bag: false };
  assert.deepEqual(v88BagKey(none), both);
  assert.deepEqual(v88BagKey({ character: false, bag: true }), both, "เปิดแค่กระเป๋า = เปิดหน้าตัวละครเพิ่ม");
  assert.deepEqual(v88BagKey({ character: true, bag: false }), both, "เปิดแค่หน้าตัวละคร (C) = เปิดกระเป๋าเพิ่ม");
  assert.deepEqual(v88BagKey(both), none);
});

test("G7.112 ฉาก: ปุ่มกระเป๋าใช้ v88BagKey · C และรูปโปรไฟล์ยังเปิดแค่หน้าตัวละคร · ร้านเปิดอยู่ยังใช้กระเป๋าข้างร้าน", () => {
  const bag = src("ui/bag-v88.ts");
  assert.match(bag, /toggle\(\): void \{\s*const next = v88BagKey\(\{ character: this\.isShown\("character"\), bag: this\.isShown\("bag"\) \}\);/);
  const hud = src("art/hud/art-hud.ts");
  assert.match(hud, /if \(action === "character"\) return this\.pressPortrait\(\);/);
  assert.match(hud, /this\.v88\.toggleCharacter\(\);/);
  assert.match(hud, /if \(this\.shopD2\.shopOpen\) \{\s*this\.shopD2\.setBag\(this\.bag, this\.coins\(\)\);\s*this\.shopD2\.toggleBag\(\);/);
  // คลังเปิดอยู่: ฉากไม่ส่งปุ่มลัดให้ HUD เลย (เหมือนเดิม)
  assert.match(src("scenes/FieldScene.ts"), /if \(!action \|\| this\.transferTo \|\| this\.naming\?\.open \|\| this\.auto\.open \|\| this\.storageWin\?\.isOpen \|\|/);
});

test("G7.113 G7.114 กล่องสูงจนต้องเลื่อนเข้าจอ: ย้ายไปข้างช่อง ไม่ทับของใต้เมาส์ · กล่องปกติชิดช่องเหมือนเดิม", () => {
  const view = { x: 0, y: 0, w: 1440, h: 1000 };
  const slot = { x: 600, y: 560, w: 68, h: 68 };
  const tall = placePopup(slot, { w: V88_POPUP.w, h: 620 }, view);
  assert.equal(tall.shifted, true);
  const overlapX = tall.x < slot.x + slot.w && tall.x + V88_POPUP.w > slot.x;
  assert.equal(overlapX, false, `กล่อง x ${tall.x}..${tall.x + V88_POPUP.w} ไม่ทับช่อง ${slot.x}..${slot.x + slot.w}`);
  assert.equal(tall.x, slot.x + slot.w + V88_POPUP.arrow, "ขวาก่อน");
  // ชิดขอบขวาจอ: ไปซ้าย
  const right = placePopup({ ...slot, x: 1300 }, { w: V88_POPUP.w, h: 620 }, view);
  assert.equal(right.x, 1300 - V88_POPUP.arrow - V88_POPUP.w);
  // ปกติ (พอใต้ช่อง) ยังกึ่งกลางช่องเหมือนเดิม
  const plain = placePopup({ ...slot, y: 100 }, { w: V88_POPUP.w, h: 285 }, view);
  assert.equal(plain.shifted, undefined);
  assert.equal(plain.x, slot.x + slot.w / 2 - V88_POPUP.w / 2);
});

test("G7.113 ข้อมูลกล่องชุดเดียว: ชื่อ หมวด จำนวน คำอธิบาย ที่มา ราคาขาย · ของในร้าน (ไม่ใส่จำนวน) ไม่บอกจำนวน", () => {
  const id = ITEM.hpPotionS;
  const name = ITEM_TYPES[id]!.name;
  const inBag = itemCardData({ itemTypeId: id, name, qty: 3 }, { equipped: [] });
  assert.equal(inBag.name, name);
  assert.match(inBag.sub, new RegExp(` · ${TH.v88.qty("3")}$`));
  assert.equal(inBag.weight, TH.itemCard.weightAll("2", "6"), "น้ำหนักอยู่ในรายละเอียด (G7.126)");
  assert.ok(inBag.lore.length > 0);
  const shop = itemCardData({ itemTypeId: id, name }, { equipped: [] });
  assert.doesNotMatch(shop.sub, /ชิ้น/);
  assert.equal(shop.sellPrice, inBag.sellPrice);
  // ตีบวก: ชื่อจากกองในกระเป๋า (มี +N) และแถวตีบวก
  const sword = ITEM.travelerSword;
  const forged = itemCardData({ itemTypeId: sword, name: ITEM_TYPES[sword]!.name + " +2", qty: 1, forgeLevel: 2 }, { equipped: [] });
  assert.equal(forged.name, ITEM_TYPES[sword]!.name + " +2");
  assert.ok(forged.power.some((p) => p.forged > 0), JSON.stringify(forged.power));
});

test("G7.113 กระเป๋าและกล่องลอยใช้ itemCardData ตัวเดียวกัน · ผูกการชี้ครบทุกที่ · ป้ายของเบราว์เซอร์ไม่ซ้อน", () => {
  const bag = src("ui/bag-v88.ts");
  assert.match(bag, /const card = itemCardData\(line,/);
  assert.match(bag, /bindHover\(slot, \(\) => this\.peekSlot\(slot\), \(\) => this\.unpeek\(\),/, "ช่องกระเป๋า");
  assert.match(bag, /bindHover\(slot, \(\) => this\.peekEquip\(slot\), \(\) => this\.unpeek\(\),/, "ช่องที่สวมอยู่");
  assert.match(bag, /\.v88-pop\.peek,\.v88-pop\.peek \*\{pointer-events:none\}/, "กล่องตอนชี้ไม่บังคลิก");
  assert.match(bag, /if \(this\.detail\?\.stackId === id && !this\.detail\.equippedSlot\) return this\.detail\.peek \? this\.pinDetail\(\) : this\.closeDetail\(\);/, "คลิก = ปักหมุด");
  assert.match(src("ui/storage-window.ts"), /hoverItem\(slot, \(\) => \(this\.opened && !this\.busy \? line\(slot\) : undefined\)\);/, "คลังทั้งสองฝั่ง");
  const shop = src("ui/shop-d2.ts");
  assert.match(shop, /hoverItem\(slot, \(\) => \{/, "กระเป๋าข้างร้าน");
  assert.match(shop, /hoverItem\(card,/, "การ์ดร้าน (ร้านบรอนใช้กล่องเดียวกันแล้ว G7.126)");
  assert.match(src("art/hud/art-hud.ts"), /itemTip\(\)\.show\(b, \{ itemTypeId: item\.itemTypeId,[^\n]*TH\.potion\.slotItemHint\(d\.key\), \{ above: this\.hotbarTop\(\) \}\);/, "ยาในแถบลัด (กล่องเหนือทั้งแถบ ไม่ทับช่องอื่นและปุ่มเล็ก)");
  assert.match(src("ui/quest-offer.ts"), /hoverItem\(badge\.parentElement,/, "รางวัลเควส");
  const tip = src("ui/item-hover.ts");
  assert.match(tip, /\.itip\{position:fixed;[^}]*pointer-events:none/);
  assert.match(tip, /const card = itemCardData\(line, of \?\? context\(\)\);/);
  assert.match(src("ui/storage-window.ts"), /slot\.removeAttribute\("title"\);/);
});

test("G7.114 ดับเบิลคลิก: ส่งคำขอเดียวกับปุ่ม · ของที่สวมไม่ได้ขึ้นข้อความเดียวกับปุ่ม ไม่ส่ง", () => {
  const bag = src("ui/bag-v88.ts");
  assert.match(bag, /if \(e && isDoubleClick\(e\)\) return this\.quickEquip\(id\);/);
  assert.match(bag, /if \(e && isDoubleClick\(e\)\) return this\.quickUnequip\(id\);/);
  assert.match(bag, /const blocked = this\.equipBlock\(eq\);\s*if \(blocked\) return this\.deps\.notice\(blocked, "warn"\);\s*if \(this\.actions\.equip\(stackId, isAccessorySlot\(slot\) \? slot : this\.comparer\.accessorySlot\(line\)\)\) this\.closeDetail\(\);/);
  assert.match(bag, /if \(this\.actions\.unequip\(slotId\)\) this\.closeDetail\(\);/);
  // ปุ่มในกล่องใช้ข้อความชุดเดียวกัน
  assert.match(bag, /const blocked = this\.equipBlock\(eq\);\s*pu\.equipBtn\.disabled/);
  assert.match(bag, /const sent = d\.equippedSlot \? this\.actions\.unequip\?\.\(d\.equippedSlot\) : this\.actions\.equip\?\.\(d\.stackId, line && this\.comparer\.accessorySlot\(line\)\);/);
});

test("G15.32 เลือกอาชีพ: ปุ่มขึ้นเฉพาะ Novice Lv.10 ขึ้นไป · ประกาศเมื่อขึ้นถึง Lv.10 ระหว่างเล่นครั้งเดียว", () => {
  assert.equal(CLASS_CHOICE_LEVEL, 10);
  assert.equal(canChooseClass("novice", 9), false);
  assert.equal(canChooseClass("novice", 10), true);
  assert.equal(canChooseClass("novice", 25), true);
  assert.equal(canChooseClass("warrior", 10), false, "เลือกไปแล้ว");
  assert.equal(canChooseClass(undefined, 10), false, "ยังไม่รู้อาชีพ");
  assert.equal(reachedClassLevel(9, 10, "novice"), true);
  assert.equal(reachedClassLevel(undefined, 10, "novice"), false, "เพิ่งเข้าเกม ไม่ประกาศ");
  assert.equal(reachedClassLevel(10, 11, "novice"), false);
  assert.equal(reachedClassLevel(9, 10, "mage"), false);
  // (G10.71) เลือกอาชีพที่ครูนาเดีย: ปุ่ม C อย่างเดียวเลือกไม่ได้แล้ว
  assert.match(CLASS_READY_NOTICE, /ไปคุยกับครูนาเดียที่ลานฝึกในเมือง/);
  assert.doesNotMatch(CLASS_READY_NOTICE, /กด C/);
});

test("G15.32 โบนัสก่อนยืนยัน (ข้อความเดิมของแถบ) และข้อความผลจากเซิร์ฟเวอร์ทุกเหตุผล", () => {
  // (G7.120 G5.92) ชุดอาชีพ 4 ชิ้นสวมทันที หมวกลงกระเป๋า · (G5.108) เรื่องแต้มสกิลแยกเป็นข้อความเตือน
  const kit = (names: string, hat: string, main: string) => `ได้ฟรีและสวมให้ทันที: ${names} · เสื้อพรานป่า · กางเกงพรานป่า (${hat}และของที่สวมอยู่เข้ากระเป๋า)\nแต้มสเตตัสที่ลงไว้ได้คืนทั้งหมด · ค่าหลักของอาชีพนี้คือ ${main}`;
  assert.equal(choicePreview("warrior", 10), "STR +5 · VIT +3\nHP +42 · MP +5 (รวมผลสเตตัส)\n" + kit("ดาบเหล็กฝึกหัด · โล่นักเดินทาง", "หมวกเกราะอัศวินโอ๊ก", "STR"));
  assert.equal(choicePreview("mage", 10), "INT +5 · DEX +3\nHP +10 · MP +30 (รวมผลสเตตัส)\n" + kit("คทาหยดใบอ่อน · ตำราสปอร์ปุ๊กปิ๊ก", "หมวกเวทสปอร์คราม", "INT"));
  assert.equal(choicePreview("archer", 10), "DEX +5 · AGI +3\nHP +20 · MP +10 (รวมผลสเตตัส)\n" + kit("ธนูปีกด้วงลูกโอ๊ก · ซองลูกธนูปีกโอ๊ก", "หมวกพรานปีกใบ", "DEX"));
  assert.equal(changeJobText({ ok: true }), "เปลี่ยนอาชีพแล้ว");
  const reasons = ["not-ready", "not-next", "unknown-job", "busy", "transferring", "dead", "save-error", "bag-full"] as const;
  for (const reason of reasons) assert.ok(changeJobText({ ok: false, reason }).length > 0, reason);
  assert.equal(changeJobText({ ok: false, reason: "bag-full" }), "กระเป๋าเต็ม เว้นที่ให้ของที่สวมอยู่ก่อน");
  assert.equal(changeJobText({ ok: false, reason: "bag-full", bagNeed: 4, bagFree: 1 }), "กระเป๋าต้องว่าง 4 ช่องให้ของที่สวมอยู่และหมวกอาชีพ (ตอนนี้ว่าง 1 ช่อง) ขายหรือฝากของก่อน");
  assert.equal(changeJobText({ ok: false }), "บันทึกไม่สำเร็จ ลองอีกครั้ง");
});

test("G15.32 ปุ่มทดลองมีเฉพาะหน้าทดสอบในเครื่องที่ใส่ ?novicelab=1 · ลิงก์ผู้เล่นไม่มีแม้ใส่ตัวเลือก", () => {
  assert.equal(noviceLabAllowed({ hostname: "127.0.0.1", search: "?novicelab=1&port=2801" }), true);
  assert.equal(noviceLabAllowed({ hostname: "localhost", search: "?novicelab=1" }), true);
  assert.equal(noviceLabAllowed({ hostname: "127.0.0.1", search: "?port=2801&slot=qa" }), false, "หน้าทดสอบที่ไม่ได้ขอ");
  assert.equal(noviceLabAllowed({ hostname: "127.0.0.1", search: "?entry=1&slot=main" }), false);
  assert.equal(noviceLabAllowed({ hostname: "play.example.com", search: "?novicelab=1" }), false, "ลิงก์ออนไลน์");
});

test("G15.32 ไม่มีแถบเขียวซ้ายจอแล้ว · ฉากต่อผ่าน NoviceChoice · ปุ่มในหน้าตัวละคร · sendChangeJob เดิม", () => {
  assert.equal(existsSync(new URL("../src/ui/novice-panel.ts", import.meta.url)), false);
  const scene = src("scenes/FieldScene.ts");
  assert.doesNotMatch(scene, /NovicePanel|novice-panel/);
  assert.match(scene, /new NoviceChoice\(action=>\{this\.link\.sendNoviceLab\?\.\(\{requestId:this\.newRequestId\(\),action\}\);\},jobId=>this\.sendClassChange\(jobId\),\{/);
  // (G5.91) ข้อความเดิม ส่งจากที่เดียว (sendClassChange ค้างชุดเดิมบนตัวไว้จนแสงสว่างสุด)
  assert.match(scene, /this\.link\.sendChangeJob\?\.\(\{ requestId: this\.newRequestId\(\), jobId \}\) \?\? false;/);
  // (G10.65) ปุ่มเลือกอาชีพผ่านตัวห่อของฉาก: ยังไม่คุยกับครูนาเดีย = พาไปหาครูก่อน
  assert.match(scene, /setClassChoice:open=>\{this\.classChoiceOpen=open&&\(\(\)=>this\.classPath\?\.locked\?this\.goToTrainer\(\):this\.openClassPath\(\)\);this\.hud\.setClassChoice\?\.\(this\.classChoiceOpen\);\}/);
  assert.match(scene, /this\.novicePanel\?\.result\(e\)/);
  const ui = src("ui/class-choice.ts");
  assert.match(ui, /this\.lab = noviceLabAllowed\(location\) \? new NoviceLabStrip\(send\) : undefined;/);
  assert.match(ui, /this\.hud\.setClassChoice\?\.\(ready \? \(\) => this\.window\.open\(\) : undefined\);/);
  assert.match(ui, /b\.dataset\.noviceJob = job;/);
  assert.match(ui, /this\.confirm\.dataset\.novice = "choose";/);
  assert.doesNotMatch(ui, /position:fixed;left:12px;top:clamp/, "ไม่มีแถบเขียวเดิม");
  const bag = src("ui/bag-v88.ts");
  assert.match(bag, /const classBtn = tabButton\(p, "d2-abs v88-class-btn", "เลือกอาชีพ"\);/);
  assert.match(bag, /classBtn\.hidden = true;/);
  assert.match(src("art/hud/art-hud.ts"), /setClassChoice\(open: \(\(\) => void\) \| undefined\): void \{\s*this\.v88\.setClassChoice\(open\);/);
});
