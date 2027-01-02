// (G15.82) คำว่า "หลบ" เหนือตัวผู้เล่น: หน้าไทยใช้ภาพที่เจ้าของเลือก (V95 แบบ A) · ภาพมีตัวหนังสือไทยในตัว
// หน้าอังกฤษยังไม่มีภาพของทีมภาพ จึงเขียนคำด้วยสีและขอบชุดเดียวกันไปก่อน ได้ภาพจริงแล้วเปลี่ยนที่นี่ที่เดียว
import { LANGUAGE } from "../../logic/language.ts";

/** ขนาดที่วาดบนจอ (พิกเซลจอ) */
export const DODGE_SIZE = { w: 96, h: 40 } as const;

function writeDodge(word: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = DODGE_SIZE.w * 2;
  canvas.height = DODGE_SIZE.h * 2;
  const c = canvas.getContext("2d");
  if (!c) return "";
  c.setTransform(1, 0, -0.2, 1, 8, 0);
  c.lineJoin = "round";
  c.textBaseline = "middle";
  c.font = "800 46px Prompt, Tahoma, sans-serif";
  const fill = c.createLinearGradient(0, 18, 0, 62);
  fill.addColorStop(0, "#ffffff");
  fill.addColorStop(0.45, "#d8f6ff");
  fill.addColorStop(1, "#3fb4e6");
  const width = Math.min(150, c.measureText(word).width), x = 36, y = 42;
  // เส้นความเร็วสามเส้นทางซ้าย
  for (const [from, to, at] of [[10, 34, 30], [2, 30, 42], [14, 30, 54]] as const) {
    c.lineCap = "round";
    c.lineWidth = 9;
    c.strokeStyle = "#0f2f57";
    c.beginPath(); c.moveTo(from, at); c.lineTo(to, at); c.stroke();
    c.lineWidth = 4;
    c.strokeStyle = "#7fd8f5";
    c.beginPath(); c.moveTo(from, at); c.lineTo(to, at); c.stroke();
  }
  c.strokeStyle = "#0f2f57";
  c.lineWidth = 13;
  c.strokeText(word, x, y, width);
  c.fillStyle = fill;
  c.fillText(word, x, y, width);
  return canvas.toDataURL();
}

let url: string | undefined;
export function dodgeWordUrl(): string {
  return (url ??= (LANGUAGE === "en" && writeDodge("Dodge")) || `${import.meta.env.BASE_URL}art/v95/dodge-th.png`);
}
