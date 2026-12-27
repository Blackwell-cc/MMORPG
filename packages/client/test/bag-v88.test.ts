import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FIRST_MAP, ROOM_FIELD } from "@upclass/shared/constants.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { SELL_PRICES } from "@upclass/shared/data/shop.ts";
import { FIELD_MONSTER_TYPE_IDS, FIELD_SLIME_COUNT, MONSTER_TYPES, SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { DROP_RATE } from "@upclass/shared/data/drop-rate.ts";
import { dropOdds } from "@upclass/shared/rules/combat.ts";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";
import {
  barFraction,
  chanceByLevel,
  chanceText,
  itemInfo,
  itemSources,
  placePopup,
  rangeText,
  ROOM_MONSTERS,
  V88_CATEGORIES,
  V88_EQUIP_SLOTS,
  V88_GRID,
  V88_PANELS,
  V88_POPUP,
  V88_SORTS,
  v88CategoryOf,
  v88UsedSlots,
  v88View,
  type V88Line,
} from "../src/logic/bag-v88.ts";
import { ITEM_ART_FILES } from "../src/art/ui/item-art.ts";
import { TH } from "../src/logic/text-th.ts";

const jelly = (stackId: string, qty: number, extra: Partial<V88Line> = {}): V88Line => ({ stackId, name: "เยลลี่สไลม์", qty, itemTypeId: ITEM.slimeJelly, ...extra });

test("categories: jelly (mat.) is a monster drop; prefixes map to the V88 column; unknown ids fall back to drops", () => {
  assert.equal(v88CategoryOf(ITEM.slimeJelly), "drop");
  assert.equal(v88CategoryOf("weapon.sword"), "weapon");
  for (const id of ["gear.cap", "armor.vest", "equip.ring", "ring.amber", "accessory.amber-ring", "acc.amber"]) assert.equal(v88CategoryOf(id), "gear", id);
  for (const id of ["mat.leaf", "herb.hibiscus", "loot.copper-button"]) assert.equal(v88CategoryOf(id), "drop", id);
  for (const id of ["use.x", "potion.red", "food.bread"]) assert.equal(v88CategoryOf(id), "use", id);
  assert.equal(v88CategoryOf("refine.ore"), "refine");
  assert.equal(v88CategoryOf("quest.letter"), "quest");
  assert.equal(v88CategoryOf("mystery"), "drop");
  assert.equal(v88CategoryOf(""), "drop");
});

test("V88 จัดกลุ่มตามหมวดและชื่อ เก็บกองล็อกและลำดับเดิมในผลค้นหา", () => {
  const lines = Object.freeze([
    jelly("first", 1, { name: "วุ้นสีแดง", locked: true }),
    jelly("blue", 2, { name: "วุ้นสีคราม" }),
    jelly("last", 8, { name: "วุ้นสีแดง" }),
    jelly("potion", 5, { name: "ยาฟื้นเลือด", itemTypeId: ITEM.hpPotionS }),
  ]);
  const grouped = v88View(lines, "all", "", "category");
  assert.deepEqual(grouped.map(s => s.stackId), ["potion", "blue", "first", "last"]);
  assert.equal(grouped[2], lines[0]);
  assert.equal(grouped[2]?.locked, true);
  assert.deepEqual(v88View(lines, "drop", "วุ้น", "category").map(s => s.stackId), ["blue", "first", "last"]);
  assert.deepEqual(v88View(lines, "drop", "วุ้น", "bag").map(s => s.stackId), ["first", "blue", "last"]);
  assert.deepEqual(v88View(lines, "all", "", "bag"), lines);
});

test("bag view: the coin is never a slot; filters by category and search; sorts without losing stacks", () => {
  const lines: V88Line[] = [
    jelly("a", 40),
    { stackId: "coin", name: "เหรียญ", qty: 500, itemTypeId: ITEM.coin },
    jelly("b", 6, { locked: true }),
    { stackId: "w", name: "ดาบไม้", qty: 1, itemTypeId: "weapon.wood" },
    jelly("c", 25),
  ];
  assert.deepEqual(v88View(lines, "all", "", "bag").map((l) => l.stackId), ["a", "b", "w", "c"]);
  assert.equal(v88UsedSlots(lines), 4);
  assert.deepEqual(v88View(lines, "drop", "", "bag").map((l) => l.stackId), ["a", "b", "c"]);
  assert.deepEqual(v88View(lines, "weapon", "", "bag").map((l) => l.stackId), ["w"]);
  assert.deepEqual(v88View(lines, "quest", "", "bag"), []);
  assert.deepEqual(v88View(lines, "all", "  เยลลี่ ", "bag").map((l) => l.stackId), ["a", "b", "c"]);
  assert.deepEqual(v88View(lines, "all", "เหรียญ", "bag"), [], "coin never shows even when searched");
  assert.deepEqual(v88View(lines, "all", "", "qty").map((l) => l.stackId), ["a", "c", "b", "w"]);
  assert.deepEqual(v88View(lines, "all", "", "category").map((l) => l.stackId), ["w", "a", "b", "c"]);
  const byName = v88View(lines, "all", "", "name").map((l) => l.stackId);
  assert.deepEqual(byName, ["w", "a", "b", "c"], "ด before เ; equal names keep bag order");
  // ไม่แก้ลำดับของต้นฉบับ
  assert.deepEqual(lines.map((l) => l.stackId), ["a", "coin", "b", "w", "c"]);
});

test("item info comes from real data: jelly name, stack size, sell price and source (slime drop table + its map)", () => {
  const info = itemInfo(ITEM.slimeJelly);
  assert.equal(info.name, "เยลลี่สไลม์");
  assert.equal(info.category, "drop");
  assert.equal(info.maxStack, 99);
  assert.equal(info.sellPrice, SELL_PRICES[ITEM.slimeJelly]);
  assert.equal(info.sellPrice, 2);
  const drop = SLIME_LEAF.drops.find((d) => d.itemTypeId === ITEM.slimeJelly)!;
  assert.deepEqual(info.sources, [{ monsterTypeId: SLIME_LEAF.typeId, monsterName: SLIME_LEAF.name, mapIds: [FIRST_MAP.id], chance: dropOdds(SLIME_LEAF.drops, SLIME_LEAF.level).get(ITEM.slimeJelly), min: 1, max: 1 }]);
  // (G6.109) หน้าจอบอกโอกาสจริงหลังลดอัตรา ไม่ใช่ค่าในตารางเดิมของ Codex
  assert.ok(Math.abs(info.sources[0]!.chance - drop.winnerChance! * DROP_RATE.material!) < 1e-12);
  assert.deepEqual([.8, .218, .0127, .00773, .0005, .0001, .00018, .000024].map(chanceText), ["80%", "21.8%", "1.3%", "0.77%", "0.05%", "0.01%", "0.018%", "0.002%"]);
  // มอนชนิดเดียวหลายเลเวล: เท่ากันทุกเลเวล = เลขเดียว · อุปกรณ์มีเพดานที่ Lv 8 จึงแยกช่วง · เลเวลที่ไม่ตกไม่แสดง
  const beetle = MONSTER_TYPES["beetle.acorn"]!, at = (levels: number[]) => levels.map((level) => ({ level, drops: beetle.drops }));
  const common = beetle.drops.find((d) => d.pool === "material")!.itemTypeId, gear = beetle.drops.find((d) => d.pool === "equipment")!.itemTypeId;
  assert.match(chanceByLevel(at([6, 7, 8, 9, 10]), common), /^[\d.]+%$/);
  assert.match(chanceByLevel(at([6, 7, 8, 9, 10]), gear), /^Lv\.6–7 [\d.]+% · Lv\.8–10 [\d.]+%$/);
  assert.match(chanceByLevel([{ level: 5, drops: [] }, ...at([6])], common), /^Lv\.6 [\d.]+%$/);
  assert.equal(chanceByLevel(at([6]), "no.such"), "");
  assert.equal(rangeText(drop.min, drop.max), "1–2");
  assert.equal(rangeText(3, 3), "3");
  // ของที่ไม่มีใครดรอปและร้านไม่รับซื้อ
  const coin = itemInfo(ITEM.coin);
  assert.deepEqual(coin.sources, []);
  assert.equal(coin.sellPrice, undefined);
  const unknown = itemInfo("mat.unknown", "ของแปลก");
  assert.equal(unknown.name, "ของแปลก");
  assert.deepEqual(unknown.sources, []);
  assert.equal(unknown.sellPrice, undefined);
  assert.deepEqual(itemSources("mat.unknown"), []);
});

test("monster-per-room table mirrors the server: the field room spawns SLIME_LEAF × FIELD_SLIME_COUNT on the first map", () => {
  assert.equal(MAP_ROOMS[FIRST_MAP.id], ROOM_FIELD);
  // (G6.3 แชมป์ 15 ธ.ค. แก้ตั้งใจ) ห้องทุ่งมีสไลม์ + มอนทุ่งใบอ่อน 5 ชนิด
  assert.deepEqual(ROOM_MONSTERS[ROOM_FIELD], FIELD_SLIME_COUNT > 0 ? FIELD_MONSTER_TYPE_IDS : FIELD_MONSTER_TYPE_IDS.slice(1));
  // ไฟล์ห้องของลูกทีม ข: ถ้าเปลี่ยนมอนหรือจำนวน เทสต์นี้ล้ม ให้แก้ ROOM_MONSTERS ตาม (หรือย้ายตารางไป shared)
  const server = (p: string) => readFileSync(fileURLToPath(new URL(`../../server/src/rooms/${p}`, import.meta.url)), "utf8");
  const room = server("FieldRoom.ts");
  assert.match(room, /new MonsterBrain\([^)]*SLIME_LEAF/);
  assert.match(room, /layoutSpawns\(this\.cfg\.slimeCount[^)]*SLIME_LEAF\)/);
  assert.match(server("config.ts"), /slimeCount: FIELD_SLIME_COUNT/);
  // (G6.3) มอนทุ่งใบอ่อนวางจากจุดของ Codex ในห้องจริง
  assert.match(room, /planYoungleaf\(this\.cfg\.collision, this\.cfg\.playerSpawn, this\.cfg\.youngleafSites/);
  assert.match(server("config.ts"), /youngleafSites: YOUNGLEAF_SITES/);
});

test("popup points at the slot: below for the first row, above for the last row, arrow centred on the slot", () => {
  const SIZE = { w: V88_POPUP.w, h: 285 };
  const view = { x: 0, y: 0, w: 1440, h: 810 };
  const [bx, by, bw] = V88_PANELS.bag;
  const within = { x: bx + 14, w: bw - 28 };
  const pitch = V88_GRID.slot + V88_GRID.gap;
  const slotAt = (row: number, col: number) => ({ x: bx + 181 + 4 + col * pitch, y: by + 251 + 4 + row * pitch, w: V88_GRID.slot, h: V88_GRID.slot });
  for (let col = 0; col < V88_GRID.cols; col++) {
    const s = slotAt(0, col);
    const p = placePopup(s, SIZE, view, V88_POPUP, within);
    assert.equal(p.side, "below", `row 1 col ${col + 1}`);
    assert.equal(p.y, s.y + s.h + V88_POPUP.arrow);
    assert.ok(Math.abs(p.x + p.arrowX - (s.x + s.w / 2)) < 0.01, "arrow tip at slot centre");
    assert.ok(p.x >= within.x - 0.01 && p.x + V88_POPUP.w <= within.x + within.w + 0.01, "inside the bag window");
    assert.ok(p.arrowX >= V88_POPUP.arrowPad && p.arrowX <= V88_POPUP.w - V88_POPUP.arrowPad);

    const l = slotAt(V88_GRID.rows - 1, col);
    const q = placePopup(l, SIZE, view, V88_POPUP, within);
    assert.equal(q.side, "above", `row 6 col ${col + 1}`);
    assert.equal(q.y + SIZE.h + V88_POPUP.arrow, l.y, "popup bottom + arrow = slot top");
    assert.ok(Math.abs(q.x + q.arrowX - (l.x + l.w / 2)) < 0.01);
  }
  // จอเตี้ย: ไม่พอทั้งบนและล่าง ใช้ด้านล่าง (ยังชี้ช่อง)
  const tiny = placePopup({ x: 100, y: 50, w: 68, h: 68 }, SIZE, { x: 0, y: 0, w: 1440, h: 200 });
  assert.equal(tiny.side, "below");
  // หน้าต่างแคบกว่ากล่อง: ใช้ขอบจอแทน
  const narrow = placePopup({ x: 1400, y: 100, w: 30, h: 30 }, SIZE, view, V88_POPUP, { x: 1380, w: 50 });
  assert.equal(narrow.x, 1440 - V88_POPUP.margin - V88_POPUP.w);
  assert.equal(narrow.arrowX, V88_POPUP.w - V88_POPUP.arrowPad, "arrow clamped near the edge");
});

test("bars: fraction clamps and never divides by zero", () => {
  assert.equal(barFraction(50, 100), 0.5);
  assert.equal(barFraction(150, 100), 1);
  assert.equal(barFraction(-5, 100), 0);
  assert.equal(barFraction(5, 0), 0);
  assert.equal(barFraction(Number.NaN, 10), 0);
});

test("V88 text covers every category, sort and equipment slot; item description is one short line per wired item", () => {
  for (const c of V88_CATEGORIES) assert.ok(TH.v88.categories[c], c);
  for (const s of V88_SORTS) assert.ok(TH.v88.sort[s], s);
  for (const e of V88_EQUIP_SLOTS) assert.ok(TH.v88.equip[e.id], e.id);
  assert.equal(V88_EQUIP_SLOTS.length, 7);
  for (const id of Object.keys(ITEM_ART_FILES)) {
    const line = TH.v88.describe[id];
    assert.ok(line, id);
    assert.ok(!line.includes("\n") && line.length <= 60, line);
  }
  // คำอธิบายเยลลี่พูดเฉพาะเรื่องจริง: สไลม์ใบไม้ดรอป และร้านรับซื้อ
  assert.match(TH.v88.describe[ITEM.slimeJelly]!, new RegExp(SLIME_LEAF.name));
});

test("G7.119 ตั๋วคืนวิชา (ticket.) อยู่แถบของใช้ ไม่ใช่แถบของดรอป", () => {
  assert.equal(ITEM.skillResetTicket, "ticket.skill-reset");
  assert.equal(v88CategoryOf(ITEM.skillResetTicket), "use");
  assert.equal(v88CategoryOf("ticket.anything-later"), "use");
  // รหัสที่ไม่รู้จักยังเป็นของดรอปเหมือนเดิม
  assert.equal(v88CategoryOf("tickets.skill-reset"), "drop");
});
