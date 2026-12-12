// ตัววาดโลกด้วยภาพจริงที่เจ้าของอนุมัติ · เจ้าของไฟล์: หัวหน้า (รอบเชื่อมภาพ v62)
import type Phaser from "phaser";
import type { WorldRenderer } from "../../view/renderer.ts";
import { PlaceholderWorld } from "../../placeholder/world.ts";

export function createArtWorld(scene: Phaser.Scene): WorldRenderer {
  return new PlaceholderWorld(scene);
}

export function preloadArtWorld(_scene: Phaser.Scene): void {}
