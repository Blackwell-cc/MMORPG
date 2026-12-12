// ตัววาดโลกด้วยภาพจริงที่เจ้าของอนุมัติ · เจ้าของไฟล์: หัวหน้า (รอบเชื่อมภาพ v62)
import type Phaser from "phaser";
import type { WorldRenderer } from "../../view/renderer.ts";
import { preloadWorldArt } from "./assets.ts";
import { ArtWorld } from "./world.ts";

export function createArtWorld(scene: Phaser.Scene): WorldRenderer {
  return new ArtWorld(scene);
}

export function preloadArtWorld(scene: Phaser.Scene): void {
  preloadWorldArt(scene);
}
