// (G15.36) ข้อความเก็บของซ้ายล่างเหนือแชต: ระดับและสี การรวมแถว เวลา จำนวนแถว ที่วาง และกฎ CSS ที่ห้ามหลุด
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEM, ITEM_GRADES } from "@upclass/shared/data/items.ts";
import { blockRects, hudLayout } from "../src/art/hud/v34-layout.ts";
import { partyFramePlace } from "../src/logic/party.ts";
import { LOOT_COLOR, LOOT_FADE_MS, LOOT_MAX, LOOT_ROW_MIN_PX, LOOT_ROW_PX, LOOT_STAY_MS, LOOT_TIERS, LootLog, lootPlace, lootTier } from "../src/logic/loot-feed.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const pick = (itemTypeId: string, qty = 1, grade?: string) => ({ itemTypeId, name: itemTypeId, qty, grade });
const shown = (log: LootLog) => log.rows.map((r) => `${r.itemTypeId}×${r.qty}`);

test("ระดับและสีตรงมาตรฐาน G7.23 · ธรรมดาขาวล้วน · ระดับสูงสุดส้มทองอยู่นานที่สุด", () => {
  const rules = JSON.parse(readFileSync(new URL("../../../data/Item/gear-quality-v1/rules.json", import.meta.url), "utf8")) as { grades: { key: string; color: string }[] };
  assert.deepEqual(rules.grades.map((g) => g.key), LOOT_TIERS);
  for (const g of rules.grades) assert.equal(LOOT_COLOR[g.key as keyof typeof LOOT_COLOR], g.key === "common" ? "#ffffff" : g.color, g.key);
  assert.deepEqual(LOOT_TIERS.slice(0, ITEM_GRADES.length), ITEM_GRADES);
  const stay = LOOT_TIERS.map((t) => LOOT_STAY_MS[t]);
  assert.equal(stay[0], 4000);
  assert.deepEqual(stay, [...stay].sort((a, b) => a - b));
  assert.ok(LOOT_STAY_MS.legendary > LOOT_STAY_MS.epic && LOOT_STAY_MS.epic > LOOT_STAY_MS.rare);
});

test("ระดับอ่านจากชิ้นก่อนชนิด · ไม่รู้จัก = ธรรมดา", () => {
  assert.equal(lootTier(ITEM.slimeJelly), "common");
  assert.equal(lootTier(ITEM.dew), "uncommon");
  assert.equal(lootTier(ITEM.goldAcorn), "rare");
  assert.equal(lootTier(ITEM.amberRing), "epic");
  assert.equal(lootTier(ITEM.trackerSword, "rare"), "rare");
  assert.equal(lootTier(ITEM.trackerSword), "common");
  assert.equal(lootTier("no-such-item", "no-such-grade"), "common");
});

test("ของเดิมที่ยังอยู่บนจอรวมในแถวเดิม เริ่มนับเวลาใหม่ แถวไม่ย้ายที่ · ของใหม่ = แถวล่างสุด", () => {
  const log = new LootLog();
  log.add(pick(ITEM.slimeJelly), 0);
  log.add(pick(ITEM.slimeJelly, 2), 3000);
  assert.deepEqual(shown(log), [`${ITEM.slimeJelly}×3`]);
  assert.equal(log.rows[0]!.until, 7000);
  log.add(pick(ITEM.coin, 5), 3100);
  log.add(pick(ITEM.slimeJelly), 3200);
  assert.deepEqual(shown(log), [`${ITEM.slimeJelly}×4`, `${ITEM.coin}×5`]);
  assert.equal(log.rows[0]!.until, 7200);
  // อุปกรณ์ชนิดเดียวกันคนละระดับไม่รวมกัน
  log.add(pick(ITEM.trackerSword, 1, "common"), 3300);
  log.add(pick(ITEM.trackerSword, 1, "rare"), 3300);
  assert.equal(log.rows.at(-1)!.tier, "rare");
  assert.equal(log.rows.at(-1)!.qty, 1);
});

test("AUTO เก็บเหรียญสลับเยลลี่ 20 ครั้ง = สองแถวพอดี จำนวนถูก", () => {
  const log = new LootLog();
  for (let i = 0; i < 20; i++) log.add(i % 2 ? pick(ITEM.slimeJelly) : pick(ITEM.coin, 3), i * 500);
  assert.deepEqual(shown(log), [`${ITEM.coin}×30`, `${ITEM.slimeJelly}×10`]);
});

test("แถวหายหลังเวลาแสดงและช่วงจาง · แถวที่เริ่มจางแล้วไม่รับจำนวนเพิ่ม ได้แถวใหม่", () => {
  const log = new LootLog();
  log.add(pick(ITEM.slimeJelly), 0);
  log.add(pick(ITEM.slimeJelly), 4000);
  assert.deepEqual(shown(log), [`${ITEM.slimeJelly}×1`, `${ITEM.slimeJelly}×1`]);
  log.add(pick(ITEM.slimeJelly), 4100);
  assert.deepEqual(shown(log), [`${ITEM.slimeJelly}×1`, `${ITEM.slimeJelly}×2`]);
  log.expire(4000 + LOOT_FADE_MS - 1);
  assert.equal(log.rows.length, 2);
  log.expire(4000 + LOOT_FADE_MS);
  assert.deepEqual(shown(log), [`${ITEM.slimeJelly}×2`]);
});

test("ไม่เกิน 5 แถว: ตัดของระดับต่ำที่เก่าสุดก่อน ของหายากไม่ถูกของธรรมดาดันออก", () => {
  const log = new LootLog();
  log.add(pick(ITEM.amberRing), 0);
  for (const id of [ITEM.slimeJelly, ITEM.youngLeaf, ITEM.clearSeed, ITEM.capChip, ITEM.fluff, ITEM.coin]) log.add(pick(id), 1);
  assert.equal(log.rows.length, LOOT_MAX);
  assert.equal(log.rows[0]!.itemTypeId, ITEM.amberRing);
  assert.equal(log.rows.at(-1)!.itemTypeId, ITEM.coin);
  // แถวใหม่สุดอยู่เสมอแม้ระดับต่ำกว่าทุกแถว
  const rare = new LootLog();
  for (const id of [ITEM.amberRing, ITEM.goldAcorn, ITEM.dew]) rare.add(pick(id), 0, 3);
  rare.add(pick(ITEM.slimeJelly), 1, 3);
  assert.deepEqual(rare.rows.map((r) => r.itemTypeId), [ITEM.amberRing, ITEM.goldAcorn, ITEM.slimeJelly]);
});

const SCREENS = [[1920, 1080], [1366, 768], [1256, 881], [1280, 720], [2560, 1440], [900, 900]] as const;
const HUD_SIZES = [75, 85, 100, 110] as const;

test("ที่วาง: เหนือแชต ชิดซ้ายเท่าแชต และไม่ทับกล่องสถานะ ทุกขนาดจอและ HUD 75–110%", () => {
  for (const [w, h] of SCREENS) for (const percent of HUD_SIZES) {
    const at = `${w}×${h} ${percent}%`;
    const L = hudLayout(w, h, percent);
    const r = blockRects(w, h, percent);
    const p = lootPlace(r.chat, L.css);
    assert.equal(p.left, r.chat.x, at);
    assert.equal(p.max, LOOT_MAX, at);
    assert.ok(p.bottom < r.chat.y && p.bottom > r.chat.y - 12, at);
    const rowPx = Math.max(LOOT_ROW_MIN_PX, LOOT_ROW_PX * L.css);
    assert.ok(p.bottom - LOOT_MAX * rowPx > r.status.y + r.status.h, `${at}: ห้าแถวไม่ถึงกล่องสถานะ`);
  }
});

test("แชตย่อหรือซ่อน: แถวเลื่อนลงตามขอบบนของแชต", () => {
  const open = lootPlace({ x: 24, y: 830, w: 416 }, 1);
  const small = lootPlace({ x: 24, y: 1010, w: 416 }, 1);
  assert.equal(small.bottom - open.bottom, 180);
});

test("มีกรอบปาร์ตี้: แสดงเท่าที่พอ หรือขยับไปข้างขวา ไม่ทับกรอบ", () => {
  for (const [w, h] of SCREENS) for (const percent of HUD_SIZES) for (const count of [1, 2, 3, 4]) {
    const at = `${w}×${h} ${percent}% ${count} คน`;
    const L = hudLayout(w, h, percent);
    const r = blockRects(w, h, percent);
    const f = partyFramePlace(w, h, percent, count);
    const party = { x: f.x, y: f.y, w: 296 * f.scale, h: f.bottom - f.y };
    const p = lootPlace(r.chat, L.css, party);
    const top = p.bottom - p.max * Math.max(LOOT_ROW_MIN_PX, LOOT_ROW_PX * L.css);
    assert.ok(p.max >= 2 && p.max <= LOOT_MAX, at);
    assert.ok(top >= f.bottom || p.left >= party.x + party.w, at);
  }
});

test("กฎหน้าจอ: ไม่รับคลิก ไม่มีการเคลื่อนไหวเมื่อลดเอฟเฟกต์ ขนาดตาม --t และอยู่ใต้แชต", () => {
  const css = src("ui/loot-feed.ts");
  assert.match(css, /\.loot-feed\{[^}]*pointer-events:none/);
  assert.doesNotMatch(css, /pointer-events:auto/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.loot-feed \.loot-row\{animation:none;transition:none\}\}/);
  assert.match(css, /font-size:max\(11px,calc\(15px\*var\(--t\)\)\)/);
  assert.match(css, new RegExp(`height:max\\(${LOOT_ROW_MIN_PX - 3}px,calc\\(${LOOT_ROW_PX - 3}px\\*var\\(--t\\)\\)\\)`));
  assert.match(src("art/hud/art-hud.ts"), /new LootFeed\(this\.root, this\.chatAnchor\)/);
});

test("ข้อความเก็บของไม่ขึ้นกลางบนแล้ว (เหลือเฉพาะ HUD ชั่วคราวที่ไม่มีแถวเก็บของ)", () => {
  const scene = src("scenes/FieldScene.ts");
  assert.equal(scene.split("TH.picked(").length, 2);
  assert.match(scene, /if \(this\.hud\.loot\) this\.hud\.loot\(\{ itemTypeId: gotId, [^\n]*grade: r\.stack\?\.quality\?\.grade \}\);\n\s+else this\.hud\.notice\(TH\.picked\(/);
});
