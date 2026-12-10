// จุดเริ่มตัวเกมฝั่งผู้เล่น
// ?fake=1   โหมดจำลอง ไม่ต้องเปิดเซิร์ฟเวอร์ (เฉพาะตอนพัฒนา) เพิ่ม &lag=150 เพื่อลองเน็ตช้า
// ?slot=2   ใช้ตัวละครแยกในเบราว์เซอร์เดียวกัน ไว้ทดสอบสองคน
// ?name=... ตั้งชื่อบนหัว
import Phaser from "phaser";
import { FieldScene } from "./scenes/FieldScene.ts";
import { createPlaceholderRenderer } from "./placeholder/index.ts";
import { ColyseusLink, getPlayerKey, playerName, playerSlot } from "./net/connection.ts";
import type { GameLink } from "./net/link.ts";

// เมื่อเจ้าของอนุมัติภาพจริงแล้ว เปลี่ยนบรรทัดนี้เป็นตัวสร้างของ Codex ใน src/render/
const createRenderer = createPlaceholderRenderer;

async function createLink(): Promise<GameLink> {
  const params = new URLSearchParams(location.search);
  const slot = playerSlot();
  const playerKey = getPlayerKey(slot);
  const name = playerName(playerKey);
  if (import.meta.env.DEV && params.get("fake") === "1") {
    const { FakeLink } = await import("./fake/fake-link.ts");
    const lagMs = Math.min(1000, Math.max(0, Number(params.get("lag") ?? 80) || 0));
    return new FakeLink({ name, lagMs });
  }
  return new ColyseusLink({ playerKey, name, slot });
}

async function boot(): Promise<void> {
  const link = await createLink();
  new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    backgroundColor: "#1d2a1f",
    scale: { mode: Phaser.Scale.RESIZE, width: 1280, height: 720 },
    // คลิกในเกมแล้วหน้าเว็บไม่เลื่อนหรือเลือกข้อความ
    input: { mouse: { preventDefaultDown: true } },
    scene: [new FieldScene({ link, createRenderer })],
  });
}

void boot();
