// (G9.105) หน้า NPC บนแผนที่ย่อ: วงกลมเล็กจากภาพหน้าคนที่อนุมัติแล้ว (v81) และตรากิลด์ของกระดานภารกิจ
// ย่อและตัดวงกลมครั้งเดียวต่อคน แผนที่ย่อวาดซ้ำถี่จึงไม่ย่อภาพใหม่ทุกครั้ง · ภาพยังไม่มา = จุดทอง
import { NPC_LITE_ROOT } from "../world/npc-lite.ts";
import { QUEST_UI, questArt } from "../ui/v71-art.ts";

/** เส้นผ่านศูนย์กลางบนแผนที่ย่อ (หน่วยของช่อง 278 × 178) */
export const MINI_NPC_SIZE = 21;
const PX = 63;

const faces = new Map<string, HTMLCanvasElement | "loading">();

function bake(img: HTMLImageElement, board: boolean): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = cv.height = PX;
  const c = cv.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  const r = PX / 2;
  c.beginPath();
  c.arc(r, r, r - 3, 0, Math.PI * 2);
  c.fillStyle = board ? "#1d4a3e" : "#f6e3b4";
  c.fill();
  c.save();
  c.clip();
  // ครอปแบบเดียวกับแผนที่ใหญ่ (.wmap-face ใน ui/world-map.ts)
  const w = PX * (board ? 0.86 : 1.42), h = (w * img.naturalHeight) / img.naturalWidth;
  c.drawImage(img, r - w * (board ? 0.5 : 0.46), PX * (board ? 0.07 : -0.02), w, h);
  c.restore();
  c.lineWidth = 6;
  c.strokeStyle = "#1a2f28";
  c.stroke();
  c.lineWidth = 3.4;
  c.strokeStyle = "#ffe39c";
  c.stroke();
  return cv;
}

/** วาดหน้า 1 คนที่จุด x,y · ภาพยังโหลดอยู่ = false (ผู้เรียกวาดจุดแทน) */
export function drawMiniNpc(c: CanvasRenderingContext2D, face: string, x: number, y: number, arrived: () => void): boolean {
  const have = faces.get(face);
  if (have instanceof HTMLCanvasElement) {
    c.drawImage(have, x - MINI_NPC_SIZE / 2, y - MINI_NPC_SIZE / 2, MINI_NPC_SIZE, MINI_NPC_SIZE);
    return true;
  }
  if (!have) {
    faces.set(face, "loading");
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { faces.set(face, bake(img, face === "board")); arrived(); };
    img.src = face === "board" ? questArt(QUEST_UI.crest) : `${NPC_LITE_ROOT}portraits/${face}.webp`;
  }
  return false;
}
