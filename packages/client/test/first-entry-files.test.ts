// (แชมป์ G9.80) เข้าเกมครั้งแรก: ตัวโหลดก่อนเข้าฉากไม่ขอไฟล์ที่จอแรกไม่ได้ใช้
// วัด 23 ธ.ค. ที่ 1.6 Mbps: เข้าเกมครั้งแรก 122 วินาที ตัวโหลดก่อนเข้าฉากโหลด 13–14 MB ที่จอแรกไม่ได้ใช้ราว 9.8 MB
import { test } from "node:test";
import assert from "node:assert/strict";
import type Phaser from "phaser";
import { OLD_WARRIOR_ART, WORLD_ART, bootWorldArt, preloadWorldArt, worldImages } from "../src/art/world/assets.ts";

/** ฉากปลอมที่จดว่าตัวโหลดขอไฟล์อะไร */
function fakeScene(have: string[] = []) {
  const urls: string[] = [];
  const keys = new Set(have);
  const scene = {
    textures: {
      exists: (key: string) => keys.has(key),
      get: (key: string) => ({ getSourceImage: () => ({ key }) }),
    },
    load: { image: (_key: string, url: string) => urls.push(url) },
  };
  return { scene: scene as unknown as Phaser.Scene, urls };
}

test("G9.80 start loader: no old warrior sheet (run, combo, between) unless ?warrior=old", () => {
  const { scene, urls } = fakeScene();
  preloadWorldArt(scene);
  const oldFiles = OLD_WARRIOR_ART.map((n) => WORLD_ART[n].file);
  assert.deepEqual(oldFiles, ["warrior/run.png", "warrior/combo.png", "warrior/between.png"]);
  for (const f of oldFiles) assert.ok(!urls.some((u) => u.endsWith(f)), `ไม่ขอ ${f}`);
  assert.ok(urls.some((u) => u.endsWith("warrior/idle.png")), "หน้า Warrior (idle) ยังโหลด");
  assert.ok(urls.some((u) => u.endsWith("v99g/rig.png")), "โครง V99g ยังโหลด");
  // ?warrior=old = โหลดครบเหมือนเดิม
  assert.deepEqual(bootWorldArt(true), Object.keys(WORLD_ART));
  for (const n of OLD_WARRIOR_ART) assert.ok(!bootWorldArt(false).includes(n), n);
});

test("G9.80 an image the start loader skipped is a quiet blank, not Phaser's missing-texture box", () => {
  const prev = (globalThis as { document?: unknown }).document;
  const made: { width: number; height: number }[] = [];
  (globalThis as { document?: unknown }).document = { createElement: () => { const c = { width: 0, height: 0 }; made.push(c); return c; } };
  try {
    const loaded = bootWorldArt(false).map((n) => WORLD_ART[n].key);
    const { scene } = fakeScene(loaded);
    const img = worldImages(scene) as unknown as Record<string, { key?: string; width?: number; height?: number }>;
    for (const n of bootWorldArt(false)) assert.equal(img[n]!.key, WORLD_ART[n].key, `${n} = ภาพที่โหลดแล้ว`);
    for (const n of OLD_WARRIOR_ART) {
      assert.equal(img[n]!.key, undefined, `${n} ไม่ใช่ภาพหายของ Phaser`);
      assert.deepEqual([img[n]!.width, img[n]!.height], [1, 1], `${n} = ภาพว่าง 1 × 1`);
    }
    assert.equal(made.length, 1, "ภาพว่างสร้างครั้งเดียวใช้ร่วมกัน");
  } finally {
    (globalThis as { document?: unknown }).document = prev;
  }
});
