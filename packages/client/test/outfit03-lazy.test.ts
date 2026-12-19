// (แชมป์ G7.59) ชุด 03: ชั้นบนตัวไม่อยู่ในรายการโหลดตอนเปิดเกม และไม่วาดชั้นที่ภาพยังไม่มา
import { test } from "node:test";
import assert from "node:assert/strict";
import { WORLD_ART } from "../src/art/world/assets.ts";
import { outfitLayers, outfitReady } from "../src/art/world/outfit-layers.ts";
import { OUTFIT_03, TRACKER } from "../src/logic/warrior-look.ts";

test("เปิดเกม: WORLD_ART (โหลดตอนเปิดทุกคน) ไม่มีไฟล์ใน art/outfit03", () => {
  const files = Object.values(WORLD_ART).map((a) => a.file);
  assert.deepEqual(files.filter((f) => f.startsWith("outfit03/")), []);
  for (const key of ["oakBand", "travelBody", "travelLegs", "travelAtlas"]) assert.ok(!(key in WORLD_ART), key);
});

test("ภาพชั้นบนตัวยังไม่มา: ไม่วาดชั้นนั้น (ใช้ภาพเดิมของช่อง) และ outfitReady เป็นเท็จ", () => {
  const all = OUTFIT_03.head | OUTFIT_03.body | OUTFIT_03.legs;
  assert.equal(outfitLayers({}, all), undefined);
  assert.equal(outfitReady(all), false);
  assert.equal(outfitReady(OUTFIT_03.head), false);
  // ไม่สวมชุด 03 = พร้อมเสมอ ไม่ต้องโหลดอะไร
  assert.equal(outfitReady(0), true);
  assert.equal(outfitReady(OUTFIT_03.shield), true);
});

test("G7.72 tracker art loads only when worn, independently of outfit 03", () => {
  for (const key of ["trackerSword", "trackerShield"]) assert.ok(!(key in WORLD_ART));
  for (const bits of [TRACKER.sword, TRACKER.shield, TRACKER.sword | TRACKER.shield]) {
    assert.equal(outfitReady(bits), false);
    assert.equal(outfitLayers({}, bits), undefined);
  }
});
