// (G16.50 แชมป์ ทีม G) "LEVEL UP!" ของ Codex ถูกป้ายชื่อและหลอด HP/MP ของเราทับ
// พบ 22 ธ.ค. ตอนตรวจ G10.50 (1366×768 ซูม 100% และ 140%): ตัวอักษรอยู่ระดับเดียวกับ "Lv. 2 ชื่อ" + หลอด ซึ่งวาดทีหลัง
// แก้: ป้ายและหลอดของคนที่เลเวลอัปจางหลบช่วงตัวอักษร (~1.2 วิ) ไม่แตะภาพหรือตำแหน่งตัวอักษรของ Codex
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEVEL_UP_LABEL_TIMING, levelUpPlateAlpha } from "../src/logic/level-up-plate.ts";

const painters = readFileSync(new URL("../src/art/world/codex/painters.js", import.meta.url), "utf8");
const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");

/** ความทึบตัวอักษร LEVEL UP ตาม painters.js paintAscension (ไม่รวมช่วงเด้ง) เมื่อเลเวลอัปไปแล้ว since วินาที */
function labelAlpha(since: number): number {
  const u = since - LEVEL_UP_LABEL_TIMING.appearAt;
  if (u < 0 || u >= 1.02) return 0;
  const x = Math.min(1, Math.max(0, (u - 0.52) / 0.5));
  return 1 - x * x * (3 - 2 * x);
}

test("G16.50 the timing follows Codex's LEVEL UP label in painters.js (fails if Codex retimes or moves it)", () => {
  const consts = painters.match(/export const LEVEL_AT=([\d.]+), SKY_START=LEVEL_AT-([\d.]+);/);
  assert.ok(consts, "LEVEL_AT / SKY_START ยังอยู่แบบเดิม");
  const appearAt = Number(consts[2]); // LEVEL_AT − SKY_START
  assert.ok(Math.abs(LEVEL_UP_LABEL_TIMING.appearAt - appearAt) < 1e-9);
  assert.match(painters, /if\(t<SKY_START\|\|u>=1\.02\)return;/, "ตัวอักษรหายที่ u = 1.02");
  assert.ok(Math.abs(LEVEL_UP_LABEL_TIMING.goneAt - (appearAt + 1.02)) < 1e-9);
  assert.match(painters, /fade=1-smoothSky\(\(u-\.52\)\/\.5\)/, "ตัวอักษรเริ่มจางที่ u = 0.52 นาน 0.5");
  assert.ok(Math.abs(LEVEL_UP_LABEL_TIMING.fadeFrom - (appearAt + 0.52)) < 1e-9);
  // ตัวอักษรยังอยู่ระดับป้ายชื่อ (−120 เหนือเท้า) · ถ้า Codex ยกขึ้นแล้ว ทางนี้อาจไม่จำเป็น ให้ทบทวน
  assert.match(painters, /c\.translate\(0,-120\+\(calm\?0:10\*\(1-rise\)\)\);/);
  assert.match(painters, /label\('LEVEL UP!',0,0,title,25\);/);
  // world.ts นับเวลาฉากจากเวลาเซิร์ฟเวอร์ยืนยัน + SKY_START (since = 0 คือเวลาที่ p.levelUpAt ตั้ง)
  assert.match(world, /const t = now - p\.levelUpAt \+ SKY_START;/);
});

test("G16.50 the name tag is never fully visible together with LEVEL UP, and gone while the label is clear", () => {
  for (let ms = 0; ms <= 1500; ms += 5) {
    const since = ms / 1000;
    const plate = levelUpPlateAlpha(since);
    const label = labelAlpha(since);
    assert.ok(plate + label <= 1 + 1e-9, `ที่ ${ms} ms ป้าย ${plate.toFixed(3)} + ตัวอักษร ${label.toFixed(3)} เกิน 1`);
    if (label === 1) assert.equal(plate, 0, `ที่ ${ms} ms ตัวอักษรชัดเต็ม ป้ายต้องไม่วาด`);
  }
});

test("G16.50 the name tag fades out just before the label, and comes back as it fades (about 1.2 s in all)", () => {
  assert.equal(levelUpPlateAlpha(Number.POSITIVE_INFINITY), 1, "ไม่เคยเลเวลอัป (levelUpAt = −Infinity)");
  assert.equal(levelUpPlateAlpha(Number.NaN), 1);
  assert.equal(levelUpPlateAlpha(-0.5), 1, "นาฬิกาเพี้ยน ไม่ซ่อน");
  assert.equal(levelUpPlateAlpha(0), 1);
  assert.ok(Math.abs(levelUpPlateAlpha(0.07) - 0.5) < 1e-9, "จางครึ่งทางก่อนตัวอักษรขึ้น");
  for (const since of [0.14, 0.3, 0.5, 0.66]) assert.equal(levelUpPlateAlpha(since), 0, `${since} วิ`);
  assert.ok(Math.abs(levelUpPlateAlpha(0.91) - 0.5) < 1e-9, "กลับครึ่งทางตอนตัวอักษรจางครึ่ง");
  assert.equal(levelUpPlateAlpha(1.16), 1);
  assert.equal(levelUpPlateAlpha(3), 1);
  let prev = 1;
  for (let ms = 0; ms <= 140; ms += 5) {
    const a = levelUpPlateAlpha(ms / 1000);
    assert.ok(a <= prev + 1e-12, "ช่วงจางออกลดลงอย่างเดียว");
    prev = a;
  }
  prev = 0;
  for (let ms = 660; ms <= 1160; ms += 5) {
    const a = levelUpPlateAlpha(ms / 1000);
    assert.ok(a >= prev - 1e-12, "ช่วงกลับมาเพิ่มขึ้นอย่างเดียว");
    prev = a;
  }
});

test("G16.50 world.ts uses the rule only on drawing the name tag; plate positions are still worked out", () => {
  const draw = world.slice(world.indexOf("private drawNameplates("), world.indexOf("/** ทุกตัวแสดงเลเวลและธาตุ"));
  assert.ok(draw.length > 0);
  assert.match(draw, /const alpha = levelUpPlateAlpha\(now - p\.levelUpAt\);/);
  assert.match(draw, /if \(\(show \|\| p\.duel\) && alpha > 0\) atScreenSize\([^\n]*this\.drawNameplate\(ctx, p, lift, alpha\)\)/);
  assert.ok(draw.indexOf("this.plateLiftOf.set(p, lift);") < draw.indexOf("levelUpPlateAlpha("), "ตำแหน่งป้ายตั้งก่อน คำที่ลอยตามป้ายยังอยู่ที่เดิม");
  assert.match(world, /ctx\.globalAlpha = \(p\.disconnected \? 0\.5 : 1\) \* alpha;/, "หลอด HP/MP และชื่อจางพร้อมกัน");
});
