// (G7.129 · แชมป์ 27 ธ.ค.) กล่องเทียบ: ที่วางไม่ทับของใต้เมาส์และไม่หลุดจอ · ผูกครบทุกหน้าต่าง · กล่องปักหมุดเหมือนเดิม
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { tipScale } from "../src/logic/hover-gate.ts";
import { TIP_EDGE, placeTip, type TipRect, type TipSpot } from "../src/logic/tip-place.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

function check(at: TipSpot, a: TipRect, w: number, h: number, view: { w: number; h: number }, note: string): void {
  const bw = w * at.scale, bh = h * at.scale, e = 0.001;
  assert.ok(at.x >= TIP_EDGE - e && at.y >= TIP_EDGE - e && at.x + bw <= view.w - TIP_EDGE + e && at.y + bh <= view.h - TIP_EDGE + e, `${note} หลุดจอ`);
  assert.ok(at.x + bw <= a.x || at.x >= a.x + a.w || at.y + bh <= a.y || at.y >= a.y + a.h, `${note} ทับของใต้เมาส์`);
}

/** ทุกตำแหน่งบนจอที่ช่องของอยู่ได้ */
function* anchors(view: { w: number; h: number }, w: number, h: number): Generator<TipRect> {
  for (let x = 0; x <= view.w - w; x += 17) for (let y = 0; y <= view.h - h; y += 23) yield { x, y, w, h };
}

test("G7.129 จอ 1366 × 768 และ 1920 × 1080: กล่องเต็มวางได้ทุกตำแหน่ง ไม่ย่อเพิ่ม ไม่ทับช่อง ไม่หลุดจอ", () => {
  for (const view of [{ w: 1366, h: 768 }, { w: 1920, h: 1080 }, { w: 2560, h: 1440 }]) {
    const scale = tipScale(view.h);
    // กว้างตาม .cmp-two (300 + 322 + 9 + ขอบ 28) · สูงถึง 860 · ช่องกระเป๋าและการ์ดร้านบรอน
    for (const [w, h] of [[68, 68], [190, 155]] as const) for (const a of anchors(view, w, h)) {
      const at = placeTip(a, 659, 860, view, scale);
      if (w === 190 && view.w === 1366 && !at) continue; // การ์ดกว้างกลางจอเล็ก: ไปแบบกล่องซ้ายย่อ (เทสต์ถัดไป)
      assert.ok(at, `${view.w} ${JSON.stringify(a)}`);
      assert.equal(at.scale, scale);
      check(at, a, 659, 860, view, `${view.w} ${JSON.stringify(a)}`);
    }
  }
});

test("G7.129 จอเล็ก: กล่องซ้ายย่อวางได้ที่ขนาดปกติ หรือย่อไม่ต่ำกว่าที่กำหนด · ไม่มีที่จริง ๆ = ไม่วาง (กล่องเดียวแบบเดิม)", () => {
  for (const a of anchors({ w: 1366, h: 768 }, 190, 155)) {
    const at = placeTip(a, 525, 860, { w: 1366, h: 768 }, 0.85, 0.75);
    assert.ok(at, JSON.stringify(a));
    check(at, a, 525, 860, { w: 1366, h: 768 }, JSON.stringify(a));
  }
  let shown = 0, none = 0;
  for (const view of [{ w: 1024, h: 640 }, { w: 800, h: 600 }, { w: 640, h: 480 }]) for (const a of anchors(view, 68, 68)) {
    const at = placeTip(a, 525, 640, view, 0.85, 0.75);
    if (!at) { none++; continue; }
    shown++;
    assert.ok(at.scale >= 0.75 && at.scale <= 0.85);
    check(at, a, 525, 640, view, `${view.w} ${JSON.stringify(a)}`);
  }
  assert.ok(shown > 0 && none > 0, `${shown} ${none}`);
  assert.equal(placeTip({ x: 300, y: 200, w: 68, h: 68 }, 525, 640, { w: 640, h: 480 }, 0.85, 0.75), undefined);
});

test("G7.129 วางขวาก่อน แล้วซ้าย แล้วล่างหรือบน", () => {
  const view = { w: 1920, h: 1080 };
  assert.equal(placeTip({ x: 100, y: 500, w: 68, h: 68 }, 659, 700, view, 1)!.x, 178);
  assert.equal(placeTip({ x: 1700, y: 500, w: 68, h: 68 }, 659, 700, view, 1)!.x, 1700 - 10 - 659);
  assert.equal(placeTip({ x: 300, y: 20, w: 400, h: 60 }, 659, 400, { w: 1000, h: 700 }, 1)!.y, 90);
  assert.equal(placeTip({ x: 300, y: 600, w: 400, h: 60 }, 659, 400, { w: 1000, h: 700 }, 1)!.y, 600 - 10 - 400);
});

test("G7.129 กล่องลอยตัวเดียวแสดงสองกล่องในทุกหน้าต่าง · ยาบนแถบลัดยังกล่องเดียว", () => {
  const tip = src("ui/item-hover.ts");
  assert.match(tip, /const cmp = where === "side" && !of \? comparer\(\)\.compare\(line\) : undefined;/);
  assert.match(tip, /for \(const small of \[false, true\]\) \{/, "กล่องซ้ายย่อก่อนแล้วค่อยย่อทั้งกล่อง");
  const bag = src("ui/bag-v88.ts");
  assert.match(bag, /setGearComparer\(\(\) => this\.comparer\);/);
  assert.match(bag, /if \(peek\) \{\s*if \(this\.peekCompare\(slot, stackId\)\) return;/, "เทียบเฉพาะตอนชี้ คลิกยังเป็นกล่องปักหมุดเดิม");
  assert.match(bag, /private closeDetail\(\): void \{\s*this\.hideCompare\(\);/);
  assert.match(bag, /private placeDetail\([^\n]*\{\s*this\.hideCompare\(\);/, "คลิกปักหมุดแล้วกล่องเทียบปิด");
  assert.match(bag, /private unpeek\(\): void \{\s*this\.hideCompare\(\);/);
  assert.match(bag, /this\.compared\.slot\.dataset\.stack !== this\.compared\.stackId/);
  const view = src("ui/item-compare-view.ts");
  assert.match(view, /\.itip\.cmp\{width:min-content;/, "แถบข้อความยาวตัดบรรทัด ไม่ดันกล่องให้กว้างเกินสองกล่อง");
  assert.match(view, /grid-template-columns:300px 322px;/, "ความกว้างที่เทสต์ที่วางใช้ (659)");
  assert.match(view, /grid-template-rows:subgrid/, "หัว ค่า และเซตของสองกล่องอยู่แถวเดียวกัน");
  assert.match(view, /wornLabel\(cmp\.slot\), worn, cmp\.rows, false/);
  assert.match(view, /T\.pointed, pointed, cmp\.rows, true/);
  assert.doesNotMatch(view, /\.png|\.webp|url\(/, "ไม่มีภาพใหม่");
});

test("G7.129 เครื่องหมาย ▲ ในกระเป๋า คลัง ร้าน (ซื้อ ขาย และกระเป๋าข้างร้าน) · ผลอยู่ใน key ของช่อง จึงวาดเมื่อเปลี่ยนเท่านั้น", () => {
  const bag = src("ui/bag-v88.ts"), shop = src("ui/shop-d2.ts"), store = src("ui/storage-window.ts");
  assert.match(bag, /const better = this\.comparer\.upgrade\(line\);\s*const key = line \? [^\n]*\$\{better \? 1 : 0\}` : "";/);
  assert.match(shop, /const better = isUpgrade\(line\);[^\n]*\s*const key = line \? [^\n]*\$\{better \? 1 : 0\}` : "";/);
  assert.match(shop, /if \(better\) upgradeMark\(card\);/);
  assert.match(store, /const better = isUpgrade\(item && [^\n]*\s*const key = item \? [^\n]*\$\{better \? 1 : 0\}` : "";/);
  for (const f of [bag, shop, store]) {
    assert.match(f, /if \(better\) upgradeMark\(slot\);/);
    assert.match(f, /\$\{better \? ` \$\{TH\.compare\.mark\}` : ""\}/, "บอกในชื่อช่องสำหรับโปรแกรมอ่านจอด้วย");
  }
  // มานา HP และ EXP เปลี่ยนบ่อย: ไม่สร้างตัวเทียบหรือวาดกระเป๋าใหม่
  assert.match(bag, /if \(this\.refreshComparer\(\) && this\.opened\) this\.renderBag\(\);/);
  assert.match(bag, /if \(key === this\.comparerKey\) return false;/);
  assert.match(bag, /before\?\.level !== s\.level \|\| before\?\.equipmentClass !== s\.equipmentClass/);
});
