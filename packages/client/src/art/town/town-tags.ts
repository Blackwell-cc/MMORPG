// ป้ายลอยในเมือง v69 · เจ้าของไฟล์: ลูกทีม ค (13 ธันวาคม 2026)
//
// หน้าตาป้ายตามโค้ดตัวอย่างของ Codex (previews/village-v69/explore.mjs drawSigns() @ 11142cb) ตรงตัว:
// ป้ายมนสูง 36 ตัวอักษร Prompt 600 18px · คน = พื้นเขียวเข้ม ไอคอนฟองคำพูด · กระดาน/ทางออก = พื้นน้ำตาล ไอคอนเพชร
// ขอบป้ายเป็นสีครีมเมื่อเป็นสิ่งที่กดใช้ได้ตอนนี้ (Codex ใช้กับป้ายที่ใกล้ที่สุด) · เพิ่มปุ่ม E ข้างป้ายแบบเดิมของเกม
import type { MarkerKind } from "../../logic/town-markers.ts";

const FONT = '"Prompt", "Leelawadee UI", "Noto Sans Thai", Tahoma, sans-serif';

/** (แชมป์ G10.19) ขนาดกรอบคลิกของเครื่องหมายเควส (พิกเซลจอ ก่อนชดเชยซูม) ใหญ่กว่าตัวชิปเล็กน้อยให้กดง่าย */
export const QUEST_MARK_HIT = { w: 46, h: 46 } as const;
const MARK_GAP = 6;
const MARK_SIZE = 34;

/** กลางเครื่องหมายเควส (พิกเซลจอ) เหนือป้ายที่มีกลางอยู่ที่ y */
export function questMarkCenter(y: number): number {
  return y - 18 - MARK_GAP - MARK_SIZE / 2;
}

/**
 * (แชมป์ G10.19) สถานะเควสเหนือป้าย ภาษาภาพเดิมของเกม (G10-c6 ไม่ใช้หน้าตา V109c):
 * ชิปมนแบบเดียวกับปุ่ม E ข้างป้าย ขอบเข้ม กะพริบเบา ๆ เท่ากัน · ! พื้นทอง (สีเพชรของป้ายกระดาน) = รับได้
 * ? พื้นเขียว (สีฟองคำพูดของป้ายคน) = ส่งได้ · ตัวอักษร Prompt สีเดียวกับตัว E
 */
function drawQuestMark(c: CanvasRenderingContext2D, x: number, y: number, kind: "accept" | "report", now: number): void {
  const report = kind === "report";
  const cy = questMarkCenter(y);
  const left = x - MARK_SIZE / 2;
  c.save();
  c.globalAlpha = 0.94 + 0.06 * Math.sin(now * 3);
  c.beginPath();
  c.roundRect(left, cy - MARK_SIZE / 2, MARK_SIZE, MARK_SIZE, 8);
  const fill=c.createLinearGradient(0,cy-MARK_SIZE/2,0,cy+MARK_SIZE/2);
  fill.addColorStop(0,report?"#d2ffe1":"#fff2ac");fill.addColorStop(1,report?"#75d89c":"#e8b74f");
  c.fillStyle=fill;c.fill();
  c.strokeStyle = "#3f311c";
  c.lineWidth = 2.5;
  c.stroke();
  c.strokeStyle=report?"#d1fce6":"#fff3bf";c.lineWidth=1;c.beginPath();c.roundRect(left+2,cy-MARK_SIZE/2+2,MARK_SIZE-4,MARK_SIZE-4,6);c.stroke();
  c.fillStyle = "#173b31";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 22px ${FONT}`;
  c.fillText(report ? "?" : "!", x, cy + 1);
  c.restore();
}

/** (แชมป์ G10.50) กว้างของป้าย (พิกเซลจอ) ตามที่ drawTownTag วาด · ตั้งฟอนต์ป้ายให้ c ด้วย */
export function townTagWidth(c: CanvasRenderingContext2D, label: string): number {
  c.font = `600 18px ${FONT}`;
  return c.measureText(label).width + 61;
}

/**
 * วาดป้าย 1 ป้ายในพิกัดโลก (x, y = กลางป้าย) · current = กดใช้ได้ตอนนี้ (แสดงปุ่ม key ข้างป้าย)
 * mark (G10.19) = สถานะเควสเหนือป้าย คลิกได้ · ปุ่ม key ข้างป้ายยังขึ้นตามเดิมเมื่ออยู่ในระยะ
 */
export function drawTownTag(
  c: CanvasRenderingContext2D,
  tag: { kind: MarkerKind; label: string; x: number; y: number },
  current: boolean,
  now: number,
  key: string,
  mark?: "accept" | "report",
): number {
  const person = tag.kind === "talk";
  const { x, y } = tag;
  c.save();
  const width = townTagWidth(c, tag.label);
  const top = y - 18;
  const left = x - width / 2;
  c.fillStyle = person ? "#164939f5" : "#55361def";
  c.strokeStyle = current ? "#fffad0" : person ? "#a9dba8" : "#ffd384";
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(left, top, width, 36, [13, 5]);
  c.fill();
  c.stroke();
  c.fillStyle = "#fff5d4";
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.fillText(tag.label, left + 39, y + 1);
  c.fillStyle = person ? "#91ecb5" : "#ffda78";
  c.beginPath();
  if (person) {
    c.roundRect(left + 12, y - 7, 19, 13, 5);
    c.fill();
    c.beginPath();
    c.moveTo(left + 16, y + 4);
    c.lineTo(left + 16, y + 10);
    c.lineTo(left + 23, y + 4);
    c.fill();
    c.fillStyle = "#174735";
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(left + 17 + i * 4.5, y, 1.3, 0, 2 * Math.PI);
      c.fill();
    }
  } else {
    c.moveTo(left + 21, y - 10);
    c.lineTo(left + 30, y);
    c.lineTo(left + 21, y + 10);
    c.lineTo(left + 12, y);
    c.fill();
  }
  if (mark) drawQuestMark(c, x, y, mark, now);
  if (current && key) {
    // ปุ่มกดข้างป้าย กะพริบเบา ๆ ให้รู้ว่ากดได้ (แบบเดียวกับป้าย v68 ของเกม)
    const kx = left + width + 8;
    c.globalAlpha = 0.82 + 0.18 * Math.sin(now * 5);
    c.beginPath();
    c.roundRect(kx, top + 3, 30, 30, 7);
    c.fillStyle = "#fff1cf";
    c.fill();
    c.strokeStyle = "#3f311c";
    c.lineWidth = 2.5;
    c.stroke();
    c.fillStyle = "#173b31";
    c.textAlign = "center";
    c.font = `600 17px ${FONT}`;
    c.fillText(key, kx + 15, y + 0.5);
  }
  c.restore();
  return width;
}
