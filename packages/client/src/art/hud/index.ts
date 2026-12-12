// HUD ภาพจริงตามแบบ V34 ของ Codex · เจ้าของไฟล์: ลูกทีม ค (รอบเชื่อมภาพ v62)
// ตอนนี้ยังใช้ HUD ชั่วคราว ลูกทีม ค แทนที่ด้วย HUD จริงที่ทำตาม HudView
import type Phaser from "phaser";
import type { HudView } from "../../view/renderer.ts";
import { PlaceholderHud } from "../../placeholder/hud.ts";

export function createArtHud(scene: Phaser.Scene): HudView {
  return new PlaceholderHud(scene);
}

/** โหลดไฟล์ที่ HUD ใช้ (ไอคอน ฟอนต์) ก่อนเริ่มฉาก · พาธไฟล์อยู่ใน public/art/v62/ */
export function preloadArtHud(_scene: Phaser.Scene): void {}
