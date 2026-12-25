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
  // (G18.12) สร้างหลังโลก: วาดทับแคนวาสโลกหลังโลกวาดเสร็จในเฟรมเดียวกัน (ใต้จอโหลด)
  // (G18.82) ส่ง HUD ให้ด้วย: เปิดกระเป๋าและหน้าต่างสกิลใต้จอโหลดแรกหนึ่งครั้ง (pipeline ของ CSS หน้าต่าง)
  const warm = createFirstUseWarm(scene, hud);
  return { world, hud, warm };
};

/** โหลดไฟล์ภาพทั้งชุดก่อนเริ่มฉาก */
export function preloadArt(scene: Phaser.Scene): void {
  preloadArtWorld(scene);
  preloadArtHud(scene);
}
