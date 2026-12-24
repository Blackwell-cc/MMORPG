// (G7.110 ทีม G) กล่องรายละเอียดไอเทม: ที่จองต้องพอกับแถวที่วาดจริง ทุกไอเทมในแคตตาล็อก
// เดิม placeDetail จองด้วยตัวเลขตายตัวแยกจาก renderDetail: ของชุดเซ็ตที่ไม่มีคุณภาพ (wt-diadem) ได้ 34 แต่วาด 4 แถว → ทับ "ได้จาก"
// ชื่อมอนเกิน 4 ได้เพิ่มแค่ 24 (18 ชื่อซ่อนในกล่องเลื่อน) · บรรทัดยาว (ร้าน โต๊ะทำของ เควส) ถูกตัดในสองคอลัมน์
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SET_BY_ID } from "@upclass/shared/data/field-catalog.ts";
import { gearBonusOf } from "@upclass/shared/data/training.ts";
import { FORGE_MAX, forgeBonusLine } from "@upclass/shared/data/forge.ts";
import { MEADOW_GRADES } from "@upclass/shared/data/meadow-quality.ts";
import {
  DETAIL_LINE_H,
  DETAIL_OPTIONS_PAD,
  DETAIL_ROW_H,
  DETAIL_ROW_H_SIX,
  FROM_MAX_NAMES,
  V88_GRID,
  V88_PANELS,
  V88_POPUP,
  detailPlan,
  detailRoom,
  fromPlan,
  fromRoom,
  itemFromLines,
  itemFromParts,
  placePopup,
  v88Fit,
} from "../src/logic/bag-v88.ts";
import { TH } from "../src/logic/text-th.ts";

const ui = readFileSync(new URL("../src/ui/bag-v88.ts", import.meta.url), "utf8");
// (G7.113 แชมป์ 23 ธ.ค.) แถวในกล่องย้ายไป logic/item-card.ts (กล่องในกระเป๋าและกล่องลอยในร้าน/คลังใช้ตัวเดียวกัน)
const card = readFileSync(new URL("../src/logic/item-card.ts", import.meta.url), "utf8");
const css = (rule: string) => {
  const at = ui.indexOf("\n" + rule + "{");
  assert.ok(at >= 0, `CSS ${rule}`);
  return ui.slice(at + 1, ui.indexOf("\n", at + 1));
};
const px = (block: string, prop: string) => Number(new RegExp(`(?:^|[{;])${prop}:(\\d+)px`).exec(block)?.[1]);

/** ผังเดิมใน placeDetail: คำอธิบายเริ่ม 83 · เส้นคั่นที่ 132 + details · "ได้จาก" สูง 44 + from · ปุ่มสวมใส่เพิ่ม 44 */
const DESC_TOP = 83, RULE_TOP = 132, FROM_BASE = 44, EQUIP_EXTRA = 44;
const LORE_H = px(css(".gear-lore"), "height");
const MAX_OPTIONS = Math.max(...Object.values(MEADOW_GRADES).map((g) => g.count));
const ids = Object.keys(ITEM_TYPES);

test("G7.110 ตัวเลขผังตรงกับ CSS ที่วาดจริง (แถว 29 · แถวชุด 6 แถว 22 · กล่องออปชัน 6 + 5 + 5 · บรรทัด 22)", () => {
  assert.equal(px(css(".gear-detail-row"), "height"), DETAIL_ROW_H);
  assert.equal(px(css(".v88-pop-desc.gear-six-rows .gear-detail-row"), "height"), DETAIL_ROW_H_SIX);
  const opts = css(".gear-options");
  const [padTop] = /padding:(\d+)px/.exec(opts)!.slice(1).map(Number);
  assert.equal(px(opts, "margin-top") + 2 * padTop!, DETAIL_OPTIONS_PAD);
  assert.equal(px(opts, "line-height"), DETAIL_LINE_H);
  assert.match(css(".v88-pop-value"), new RegExp(`15px/${DETAIL_LINE_H}px`));
  assert.equal(LORE_H, 46);
});

test("G7.110 ทุกไอเทม ทุกแบบ (มี/ไม่มีคุณภาพ ออปชัน 0–สูงสุด ตีบวก 0/สูงสุด): แถวที่วาดอยู่เหนือเส้นคั่น ไม่ทับ \"ได้จาก\"", () => {
  assert.ok(ids.length > 300);
  let checked = 0, tallest = { id: "", room: 0 };
  for (const id of ids) {
    for (const options of [undefined, ...Array.from({ length: MAX_OPTIONS + 1 }, (_, n) => n)]) {
      const quality = options === undefined ? undefined : { options: Array.from({ length: options }, () => ({})) };
      for (const forge of [0, FORGE_MAX]) {
        const plan = detailPlan(id, quality, forge);
        // แถวที่ renderDetail วาด นับเองจากข้อมูลชุดเดียวกัน (ไม่ใช้ detailPlan)
        const family = SET_BY_ID[id];
        const six = family === "maple" || family === "slate";
        const rows = (quality ? 1 : 0) + (gearBonusOf(id) ? 1 : 0) + (forgeBonusLine(id, forge) ? 1 : 0) + (family ? (six ? 4 : 3) : 0);
        assert.equal(plan.rows.length, rows, `${id} rows`);
        assert.equal(plan.six, six, `${id} six`);
        const n = quality?.options.length ?? 0;
        const drawn = LORE_H + rows * (six ? DETAIL_ROW_H_SIX : DETAIL_ROW_H) + (n ? DETAIL_OPTIONS_PAD + DETAIL_LINE_H * (1 + n) : 0);
        const room = detailRoom(plan);
        assert.ok(DESC_TOP + drawn <= RULE_TOP + room, `${id} q=${options} +${forge}: ${drawn} px drawn, rule at ${RULE_TOP + room - DESC_TOP}`);
        if (room > tallest.room) tallest = { id, room };
        checked++;
      }
    }
  }
  assert.ok(checked > ids.length * 4);
  assert.ok(tallest.room > 0);
});

test("G7.110 ของชุดเซ็ตไม่มีคุณภาพ (wt-diadem): จองครบ 4 แถว ไม่ใช่ 34 แบบเดิม", () => {
  const plan = detailPlan("wt-diadem");
  assert.deepEqual(plan.rows, ["power", "set", "set-2", "set-3"]);
  assert.equal(detailRoom(plan), 4 * DETAIL_ROW_H);
});

test("G7.110 ทุกไอเทม: \"ได้จาก\" จองพอทุกบรรทัด · บรรทัดยาวเต็มความกว้าง · มอนเกิน 6 ชื่อขึ้น \"และอีก N ชนิด\"", () => {
  for (const id of ids) {
    const parts = itemFromParts(id);
    assert.deepEqual([...parts.lines, ...parts.monsters], itemFromLines(id), id);
    const p = fromPlan(parts);
    assert.deepEqual(p.wide, parts.lines, id);
    assert.equal(p.names.length + p.more, parts.monsters.length, id);
    assert.ok(p.names.length <= FROM_MAX_NAMES, id);
    assert.equal(p.more > 0, parts.monsters.length > FROM_MAX_NAMES, id);
    if (p.more) assert.deepEqual(p.names, parts.monsters.slice(0, p.names.length), `${id} first names`);
    const drawnLines = Math.max(1, p.wide.length + Math.ceil(p.names.length / 2) + (p.more ? 1 : 0));
    assert.ok(drawnLines * DETAIL_LINE_H <= FROM_BASE + fromRoom(p), `${id}: ${drawnLines} lines`);
  }
  const star = fromPlan(itemFromParts("hw-starbloom"));
  assert.equal(star.names.length, 4);
  assert.equal(star.more, 14);
  assert.equal(TH.v88.fromMore(star.more), "และอีก 14 ชนิด");
  const potion = fromPlan(itemFromParts("potion.hp-s"));
  assert.equal(potion.wide.length, 5, "4 sources plus the starter potions (G7.116)");
  assert.equal(fromRoom(potion), 3 * DETAIL_LINE_H);
});

test("G7.110 กล่องสูงสุดของแคตตาล็อก (บรรทัดยาวตัดเป็น 2 บรรทัดทุกบรรทัด) อยู่ในจอ 1366 × 768 และ 1920 × 1080 จากทุกแถวของกระเป๋า", () => {
  let worst = 0, worstId = "";
  for (const id of ids) {
    const p = fromPlan(itemFromParts(id));
    const h = V88_POPUP.h + detailRoom(detailPlan(id, { options: Array.from({ length: MAX_OPTIONS }, () => ({})) }, FORGE_MAX))
      + fromRoom(p) + p.wide.length * DETAIL_LINE_H + EQUIP_EXTRA;
    if (h > worst) [worst, worstId] = [h, id];
  }
  for (const [w, hgt] of [[1366, 768], [1920, 1080]] as const) {
    const fit = v88Fit(w, hgt);
    const view = { x: -fit.x / fit.scale, y: -fit.y / fit.scale, w: w / fit.scale, h: hgt / fit.scale };
    for (let row = 0; row < V88_GRID.rows; row++) {
      const slot = { x: V88_PANELS.bag[0] + fit.bagShift + 181 + 4, y: V88_PANELS.bag[1] + 251 + 4 + row * (V88_GRID.slot + V88_GRID.gap), w: V88_GRID.slot, h: V88_GRID.slot };
      const at = placePopup(slot, { w: V88_POPUP.w, h: worst }, view);
      assert.ok(at.y >= view.y && at.y + worst <= view.y + view.h, `${w}: ${worstId} h=${worst} from bag row ${row} → y ${Math.round(at.y)}..${Math.round(at.y + worst)} of ${Math.round(view.h)}`);
      // กล่องปกติ (ของไม่มีรายละเอียดเพิ่ม) ยังชิดช่องเหมือนเดิม มีลูกศร
      const plain = placePopup(slot, V88_POPUP, view);
      assert.equal(plain.shifted, undefined, `${w} row ${row} plain popup stays next to the slot`);
    }
  }
});

test("G7.110 สูงเกินทั้งบนและล่าง: ใช้ด้านที่เหลือมากกว่า เลื่อนเข้าจอ ซ่อนลูกศร · พอด้านใดด้านหนึ่งยังชิดช่องเหมือนเดิม", () => {
  const view = { x: 0, y: 0, w: 1440, h: 1000 };
  const mid = placePopup({ x: 600, y: 560, w: 68, h: 68 }, { w: V88_POPUP.w, h: 620 }, view);
  assert.equal(mid.shifted, true);
  assert.equal(mid.side, "above", "542 units free above, 354 below");
  assert.ok(mid.y >= V88_POPUP.margin && mid.y + 620 <= 1000 - V88_POPUP.margin);
  const fits = placePopup({ x: 600, y: 100, w: 68, h: 68 }, { w: V88_POPUP.w, h: 620 }, view);
  assert.equal(fits.shifted, undefined);
  assert.equal(fits.y, 100 + 68 + V88_POPUP.arrow);
  assert.match(ui, /arrow\.style\.visibility = at\.shifted \? "hidden" : ""/);
});

test("G7.110 แผงใช้แผนเดียวกันทั้งตอนจองและตอนวาด และวัดบรรทัดที่ตัดจริง", () => {
  assert.match(ui, /detailRoom\(detailPlan\(type \?\? "", entry\?\.quality, entry\?\.forgeLevel\)\)/);
  assert.match(card, /const plan = detailPlan\(id, q, line\.forgeLevel\);/);
  assert.match(card, /for \(const r of plan\.rows\)/);
  assert.match(ui, /itemCardData\(line, \{ equipped: this\.equipped, equipmentClass: this\.stats\?\.equipmentClass \}\)/);
  assert.match(ui, /for \(const \[name, text\] of card\.rows\)/);
  assert.match(ui, /fromRoom\(fromPlan\(itemFromParts\(type \?\? ""\)\)\)/);
  assert.match(ui, /this\.pu\.from\.scrollHeight - this\.pu\.from\.clientHeight/);
  assert.match(ui, /pu\.from\.title = src\.more \? src\.all\.join\("\\n"\) : ""/);
  assert.doesNotMatch(ui, /setRoom|moreNames/);
});

// (G7.111 แชมป์ ทีม G 23 ธ.ค.) ชื่อมอนยาว (ตั๊กแตนเคียวดอกขาว) เคยถูกตัดเป็น "…" ในช่องครึ่งแถว: ให้ขึ้นบรรทัดที่สองในช่องเดิม
// ความสูงที่เพิ่มวัดจากบรรทัดที่วาดจริง (scrollHeight ข้างบน) จึงไม่ต้องจองเพิ่ม
test("G7.111 ชื่อในช่องครึ่งแถวขึ้นบรรทัดใหม่ได้ ไม่ถูกตัดเป็น …", () => {
  const rule = ui.match(/\.gear-sources span\{[^}]*\}/)?.[0] ?? "";
  assert.match(rule, /overflow-wrap:anywhere/);
  assert.doesNotMatch(rule, /nowrap|ellipsis|overflow:hidden/);
  assert.match(ui, /\.gear-sources\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, "ชื่อสั้นยังอยู่ 2 คอลัมน์");
});
