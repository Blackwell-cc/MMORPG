// HUD ภาพจริงตามแบบ V34 ของ Codex และมินิแมปแบบ A · เจ้าของไฟล์: ลูกทีม ค (รอบเชื่อมภาพ v62)
// ตัววาดอยู่ใน art-hud.ts · ตัวเลขและการจัดวางที่ทดสอบได้อยู่ใน hud-math.ts · ภาพ ฟอนต์ สไตล์อยู่ใน assets.ts
// ขนาด HUD เริ่มต้น 85% ปรับได้ด้วย ?hud=75..110 แบบตัวเลื่อนในเดโมของ Codex
import type Phaser from "phaser";
import type { HudView } from "../../view/renderer.ts";
import { ArtHud } from "./art-hud.ts";
import { queueHudAssets } from "./assets.ts";

export function createArtHud(scene: Phaser.Scene): HudView {
  return new ArtHud(scene);
}

/** โหลดไฟล์ที่ HUD ใช้ (ไอคอน รูปหน้าตัวละคร พื้นมินิแมป ฟอนต์ Prompt) ก่อนเริ่มฉาก · พาธไฟล์อยู่ใน public/art/v62/ */
export function preloadArtHud(scene: Phaser.Scene): void {
  queueHudAssets(scene);
}
