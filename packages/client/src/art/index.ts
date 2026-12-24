// ตัวสร้างตัววาดภาพจริงทั้งชุด (โลก + HUD) จากไฟล์ใน public/art/v62 · เจ้าของไฟล์: หัวหน้า
// ภาพชั่วคราวยังอยู่ที่ src/placeholder/ เปิด ?art=0 เพื่อกลับไปใช้
import type Phaser from "phaser";
import type { RendererFactory } from "../view/renderer.ts";
import { createArtHud, preloadArtHud } from "./hud/index.ts";
import { createArtWorld, preloadArtWorld } from "./world/index.ts";
import { createFirstUseWarm } from "./first-use-warm.ts";

export const createArtRenderer: RendererFactory = (scene) => {
  const world = createArtWorld(scene);
  const hud = createArtHud(scene);
  // (G9.25 แชมป์) ป้ายประตูหมู่บ้านหลบกรอบ HUD ที่วัดจากจอจริง
  world.setHudFrames?.(() => hud.hudFrames?.() ?? []);
  // (G18.12) สร้างหลังโลก: วาดทับแคนวาสโลกหลังโลกวาดเสร็จในเฟรมเดียวกัน (ใต้จอโหลด)
  const warm = createFirstUseWarm(scene);
  return { world, hud, warm };
};

/** โหลดไฟล์ภาพทั้งชุดก่อนเริ่มฉาก */
export function preloadArt(scene: Phaser.Scene): void {
  preloadArtWorld(scene);
  preloadArtHud(scene);
}
