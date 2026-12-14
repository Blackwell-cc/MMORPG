// ตัววาดโลกด้วยภาพจริงที่เจ้าของอนุมัติ · เจ้าของไฟล์: หัวหน้า (รอบเชื่อมภาพ v62)
import type Phaser from "phaser";
import type { WorldRenderer } from "../../view/renderer.ts";
import { preloadWorldArt } from "./assets.ts";
import { ArtWorld, prepareAudio } from "./world.ts";
import { warmGpuShaders } from "../gpu-warmup.ts";
import { ensurePanelStyle } from "../../ui/town-panels.ts";

export function createArtWorld(scene: Phaser.Scene): WorldRenderer {
  return new ArtWorld(scene);
}

export function preloadArtWorld(scene: Phaser.Scene): void {
  preloadWorldArt(scene);
  // ระหว่างโหลดเกม: เตรียม shader ที่เมืองใช้ ไม่ให้การ์ดจอค้างตอนเข้าเมืองครั้งแรก (ลูกทีม ก รอบ 10)
  warmGpuShaders(ensurePanelStyle);
  // (ลูกทีม ก รอบ 20 · T12) สร้างระบบเสียงระหว่างโหลด ไม่ให้เฟรมที่ผู้เล่นกดปุ่มแรกค้าง 50–200 ms
  prepareAudio();
}
