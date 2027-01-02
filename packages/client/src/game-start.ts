// (G18.61 แชมป์ ทีม G 22 ธ.ค. 2026) ตัวเกม: Phaser ฉากสนาม ตัววาดภาพจริง/รูปทรงชั่วคราว
// แยกจาก main.ts ให้ไฟล์แรกของหน้าเล็ก: main.ts เริ่มโหลดไฟล์นี้ทันทีที่รัน แล้วตรวจบัญชี/เลือกอาชีพ/รหัสเชิญไปพร้อมกัน
// (เน็ตช้า CPU ช้า 6 เท่า: หน้าแรกนิ่ง ~23 วินาทีก่อนฉากเกมขึ้น เพราะต้องโหลดและอ่านสคริปต์ทั้งหมด ~3.2 MB ก่อนเริ่มถามเซิร์ฟเวอร์)
// ค่า Phaser.Game เหมือนเดิมทุกตัว (ย้ายมาจาก main.ts ไม่แก้)
import "./art/steady-canvas.ts"; // (G9.106) ต้องมาก่อนทุกไฟล์ที่สร้างผืนผ้าใบ
import {connectCleric} from "../playtest/cleric-light.ts";
import Phaser from "phaser";
import { FieldScene } from "./scenes/FieldScene.ts";
import { FRAME_BROKEN_EVENT, FrameGuard } from "./logic/frame-guard.ts";
import { clientErrors } from "./logic/client-errors.ts";
import { errorPlace } from "./logic/error-place.ts";
import { startHiddenLoop } from "./logic/hidden-loop.ts";
import { createPlaceholderRenderer } from "./placeholder/index.ts";
import { createArtRenderer, preloadArt } from "./art/index.ts";
import type { GameLink } from "./net/link.ts";
import { installFeedbackWindow } from "./ui/feedback-window.ts";

// (G18.61) ตัวต่อเซิร์ฟเวอร์ (Colyseus ข้อมูลแมพ ~0.5 MB) มากับตัวเกม · main.ts สร้างหลังโหลดไฟล์นี้เสร็จ (ยังไม่ต่อจนฉากเริ่ม)
export { ColyseusLink } from "./net/connection.ts";

export function startGame(link: GameLink): Phaser.Game {
  clientErrors.attach(link, () => errorPlace(link)); // (G9.124) ข้อผิดพลาดในหน้าเกมส่งทางห้องที่ต่ออยู่
  installFeedbackWindow(link); // (G17.32) ปุ่มส่งความเห็นในหน้าตั้งค่า ส่งผ่านตัวต่อเดียวกับเกม
  // ภาพจริงที่เจ้าของอนุมัติอยู่ใน src/art/ · ?art=0 กลับไปใช้รูปทรงชั่วคราว (เทียบภาพ หรือเครื่องที่โหลดภาพใหญ่ไม่ไหว)
  const useArt = new URLSearchParams(location.search).get("art") !== "0";
  const createRenderer = useArt ? createArtRenderer : createPlaceholderRenderer;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    // ภาพจริง: โลกวาดบนผืนผ้าใบชั้นล่าง Phaser โปร่งใสวางทับ (ของที่ Phaser วาด เช่น HUD ชั่วคราว อยู่บนสุด)
    ...(useArt ? { transparent: true } : { backgroundColor: "#1d2a1f" }),
    scale: { mode: Phaser.Scale.RESIZE, width: 1280, height: 720 },
    // คลิกในเกมแล้วหน้าเว็บไม่เลื่อนหรือเลือกข้อความ
    // ล้อเมาส์: Phaser ไม่ยกเลิกเอง (ค่าเดิมยกเลิกทุกครั้ง Ctrl+ล้อจึงซูมเบราว์เซอร์ไม่ได้) ตัวซูมกล้องยกเลิกเฉพาะล้อที่ใช้ซูม · ลูกทีม ก รอบ 9
    input: { mouse: { preventDefaultDown: true, preventDefaultWheel: false } },
    // (G16.51) เกมไม่ใช้เสียงของ Phaser (เสียงทั้งหมดอยู่ที่ logic/page-audio.ts): ไม่ให้สร้างระบบเสียงตัวที่สองของหน้า
    audio: { noAudio: true },
    // (G9.123) พังระหว่างวาดหนึ่งเฟรมต้องไม่หยุดลูปของเกม
    callbacks: {
      postBoot: (g) => {
        const guard = new FrameGuard(
          (err) => {
            console.error("[game] drawing a frame failed", err);
            clientErrors.report("step", err);
          },
          (on) => void g.events.emit(FRAME_BROKEN_EVENT, on),
        );
        guard.wrapStep(g);
        startHiddenLoop(g, (step) => guard.run(step)); // (G12.47) สลับหน้าจอแล้วเกมเล่นต่อ
      },
    },
    scene: [new FieldScene(useArt ? { link, createRenderer, preloadRenderer: preloadArt } : { link, createRenderer })],
  });
  if(useArt) connectCleric(game);
  return game;
}
