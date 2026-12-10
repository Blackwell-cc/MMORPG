// จุดเริ่มตัวเกมฝั่งผู้เล่น ฐานเริ่มต้นจากหัวหน้า
import Phaser from "phaser";
import { FieldScene } from "./scenes/FieldScene.ts";

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#2f4a33",
  scale: { mode: Phaser.Scale.RESIZE, width: 1280, height: 720 },
  scene: [FieldScene],
});
