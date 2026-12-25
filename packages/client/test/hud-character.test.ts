// (G15.25 G15.26 G15.27 · แชมป์ 19 ธ.ค. ทีม G) ป้ายแต้มที่ยังไม่ใช้ และหน้าต่างตัวละคร/กระเป๋าที่ย่อแล้วไม่ทับแถบลัด
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { badgeText, pointBadges } from "../src/logic/hud-points.ts";
import { V88_BOTTOM, V88_HOTBAR_GAP, V88_MIN_SHRINK, V88_PANELS, V88_SHRINK, v88Fit, v88PanelRect, type Rect } from "../src/logic/bag-v88.ts";
import { hudLayout, slotBox, V34 } from "../src/art/hud/v34-layout.ts";

/** ขอบบนของกลุ่มแถบลัดในพิกัดภาพ 1920 (art-hud HOTBAR_FRAME = กล่อง Shift / คลิก y 893 − 10) */
const HOTBAR_FRAME_TOP = 883;

/** ขอบบนของกลุ่มแถบลัดบนจอ ตาม art-hud (กลุ่มยึด (960, 1056) ไว้ที่ (กลางจอ, สูง − ขอบ) สเกล combat) */
function hotbarTop(width: number, height: number, percent: number): number {
  const L = hudLayout(width, height, percent);
  return Math.round(height - L.margin) + (HOTBAR_FRAME_TOP - V34.hotbar.anchor.y) * L.combat;
}

/** ช่องลัด 1–8 บนจอ */
function hotbarSlots(width: number, height: number, percent: number): Rect[] {
  const L = hudLayout(width, height, percent);
  const ax = Math.round(width / 2);
  const ay = Math.round(height - L.margin);
  return Array.from({ length: 8 }, (_, i) => {
    const b = slotBox(i);
    return { x: ax + (b.x - V34.hotbar.anchor.x) * L.combat, y: ay + (b.y - V34.hotbar.anchor.y) * L.combat, w: b.w * L.combat, h: b.h * L.combat };
  });
}

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("G15.25 ป้ายตัวเลข: ไม่มีค่า 0 ติดลบ หรือไม่ใช่ตัวเลข = ซ่อน · ปัดลง · เกิน 99 = 99+", () => {
  assert.equal(badgeText(undefined), "");
  assert.equal(badgeText(0), "");
  assert.equal(badgeText(-3), "");
  assert.equal(badgeText(Number.NaN), "");
  assert.equal(badgeText(Number.POSITIVE_INFINITY), "");
  assert.equal(badgeText(0.5), "");
  assert.equal(badgeText(1), "1");
  assert.equal(badgeText(5), "5");
  assert.equal(badgeText(5.9), "5");
  assert.equal(badgeText(99), "99");
  assert.equal(badgeText(100), "99+");
});

test("G15.25 ป้ายแต้มสเตตัส (รูปโปรไฟล์) และแต้มสกิล (ปุ่มสกิล) มาจากข้อมูลเติบโตของเซิร์ฟเวอร์", () => {
  assert.deepEqual(pointBadges(undefined), { stat: "", skill: "" });
  assert.deepEqual(pointBadges({}), { stat: "", skill: "" });
  assert.deepEqual(pointBadges({ statPoints: 3, skillPoints: 5 }), { stat: "3", skill: "5" });
  // ใช้แต้มจนหมด = ป้ายหาย
  assert.deepEqual(pointBadges({ statPoints: 0, skillPoints: 0 }), { stat: "", skill: "" });
  assert.deepEqual(pointBadges({ statPoints: 0, skillPoints: 2 }), { stat: "", skill: "2" });
  // (G5.92) ทุกอาชีพมีผังสกิลเริ่มที่ 0: Archer ที่ยังไม่เรียนท่าใด และ Mage ก็ต้องเห็นป้ายแต้มสกิล
  const hud = readFileSync(new URL("../src/art/hud/art-hud.ts", import.meta.url), "utf8");
  assert.match(hud, /this\.badges\.set\(pointBadges\(this\.points\)\);/);
  // ความเป็น Archer มาจากผังของเซิร์ฟเวอร์ ไม่ใช่จากการเรียนสามศรไล่เงา
  assert.match(hud, /const archer = g\.skillTree === "archer"/);
  assert.doesNotMatch(hud, /volleyRank/);
});

test("G15.27 ก่อนแก้: หน้าต่างขนาดเต็มแบบ D2 ทับแถบลัดทั้งที่ 1366×768 และ 1920×1080 (ที่มาของงาน)", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080]] as const) {
    const base = Math.min(w / 1440, h / 810);
    const y = Math.round((h - 810 * base) / 2);
    assert.ok(y + V88_BOTTOM * base > hotbarTop(w, h, 85), `${w}×${h}`);
  }
});

test("G15.27 ย่อ 20% ทั้งชุด สเกลเดียว (ไม่ยืดภาพ) ขอบบนเท่าเดิม", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080], [1440, 900], [1600, 900], [1280, 720]] as const) {
    const base = Math.min(w / 1440, h / 810);
    const fit = v88Fit(w, h);
    assert.ok(Math.abs(fit.scale - base * V88_SHRINK) < 1e-9, `${w}×${h}`);
    assert.equal(fit.y, Math.round((h - 810 * base) / 2));
    for (const key of ["character", "bag"] as const) {
      const r = v88PanelRect(key, fit);
      const [, , pw, ph] = V88_PANELS[key];
      // กว้างและสูงย่อด้วยอัตราเดียวกัน
      assert.ok(Math.abs(r.w / pw - r.h / ph) < 1e-9);
    }
  }
});

test("G15.27 ที่ 1366×768 และ 1920×1080 (HUD 50–110%) ไม่มีหน้าต่างทับแถบลัด 1–8 และกลุ่มแถบลัด", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080]] as const) {
    for (const percent of [50, 85, 110]) {
      const top = hotbarTop(w, h, percent);
      const fit = v88Fit(w, h, top);
      const slots = hotbarSlots(w, h, percent);
      for (const key of ["character", "bag"] as const) {
        const r = v88PanelRect(key, fit);
        assert.ok(r.y + r.h <= top - V88_HOTBAR_GAP + 1e-6, `${key} ${w}×${h} HUD ${percent}%: ล่าง ${r.y + r.h} แถบลัด ${top}`);
        for (const s of slots) assert.ok(!overlap(r, s), `${key} ทับช่องลัด ${w}×${h} ${percent}%`);
        // อยู่ในจอทั้งหน้าต่าง
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h, `${key} ${w}×${h} ${percent}%`);
      }
      // ที่สองขนาดนี้ย่อ 20% พอแล้ว ไม่ต้องย่อเพิ่ม
      assert.ok(Math.abs(fit.scale - Math.min(w / 1440, h / 810) * V88_SHRINK) < 1e-9, `${w}×${h} ${percent}%`);
    }
  }
});

test("G15.26 ตัวละครชิดซ้าย กระเป๋าชิดขวา ระยะขอบเท่ากัน ไม่ทับกัน · ตรงกลางว่างให้เห็นตัวละครในเกม", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1080], [1024, 768]] as const) {
    const fit = v88Fit(w, h);
    const c = v88PanelRect("character", fit);
    const b = v88PanelRect("bag", fit);
    const leftGap = c.x;
    const rightGap = w - (b.x + b.w);
    assert.ok(Math.abs(leftGap - rightGap) < 1e-6, `${w}×${h} ซ้าย ${leftGap} ขวา ${rightGap}`);
    assert.ok(Math.abs(leftGap - V88_PANELS.character[0] * fit.scale) < 1e-6);
    assert.ok(c.x + c.w < b.x, `${w}×${h} ตัวละครทับกระเป๋า`);
  }
  // 1366: ช่องกลางกว้างพอเห็นตัวละคร (ตัวละครยืนกลางจอ)
  const fit = v88Fit(1366, 768);
  assert.ok(v88PanelRect("character", fit).x + v88PanelRect("character", fit).w < 683 - 40);
  assert.ok(v88PanelRect("bag", fit).x > 683 + 40);
});

test("G15.27 จอเตี้ยหรือ HUD ใหญ่จนย่อ 20% ยังทับ: ย่อเพิ่มให้อยู่เหนือแถบลัด แต่ไม่เล็กกว่า 60%", () => {
  const w = 1920;
  const h = 1080;
  const base = Math.min(w / 1440, h / 810);
  const fit = v88Fit(w, h, 700);
  assert.ok(fit.scale < base * V88_SHRINK);
  assert.ok(Math.abs(fit.y + V88_BOTTOM * fit.scale - (700 - V88_HOTBAR_GAP)) < 1e-6);
  const tiny = v88Fit(w, h, 100);
  assert.ok(Math.abs(tiny.scale - base * V88_MIN_SHRINK) < 1e-9);
  // ค่าแถบลัดใช้ไม่ได้ = ย่อ 20% ตามปกติ
  assert.ok(Math.abs(v88Fit(w, h, Number.NaN).scale - base * V88_SHRINK) < 1e-9);
});
