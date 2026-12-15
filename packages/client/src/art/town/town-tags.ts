// ป้ายลอยในเมือง v69 · เจ้าของไฟล์: ลูกทีม ค (13 ธันวาคม 2026)
//
// หน้าตาป้ายตามโค้ดตัวอย่างของ Codex (previews/village-v69/explore.mjs drawSigns() @ 11142cb) ตรงตัว:
// ป้ายมนสูง 36 ตัวอักษร Prompt 600 18px · คน = พื้นเขียวเข้ม ไอคอนฟองคำพูด · กระดาน/ทางออก = พื้นน้ำตาล ไอคอนเพชร
// ขอบป้ายเป็นสีครีมเมื่อเป็นสิ่งที่กดใช้ได้ตอนนี้ (Codex ใช้กับป้ายที่ใกล้ที่สุด) · เพิ่มปุ่ม E ข้างป้ายแบบเดิมของเกม
import type { MarkerKind } from "../../logic/town-markers.ts";

const FONT = '"Prompt", "Leelawadee UI", "Noto Sans Thai", Tahoma, sans-serif';

/** (แชมป์ G10.17 V109c) ขนาดกรอบคลิกของเครื่องหมายเควส (พิกเซลจอ ก่อนชดเชยซูม) */
export const QUEST_MARK_HIT = { w: 64, h: 80 } as const;
const MARK_GAP = 8;
const MARK_SIZE = 58;

/** กลางเครื่องหมายเควส (พิกเซลจอ) เหนือป้ายที่มีกลางอยู่ที่ y */
export function questMarkCenter(y: number): number {
  return y - 18 - MARK_GAP - MARK_SIZE / 2;
}

/**
 * (แชมป์ G10.17) เครื่องหมายเควสเหนือป้ายตามพรีวิว V109c (#questMark ใน previews/hud-v109/game.css):
 * ! ทอง = รับเควสได้ · ? เขียว = ส่งเควสได้ ตัวอักษรหนาขอบเข้ม เรืองแสง ลอยขึ้นลงเบา ๆ
 */
function drawQuestMark(c: CanvasRenderingContext2D, x: number, y: number, kind: "accept" | "report", now: number): void {
  const report = kind === "report";
  const cy = questMarkCenter(y) + Math.sin(now * 3.6) * 3;
  c.save();
  c.font = `800 ${MARK_SIZE}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const g = c.createLinearGradient(0, cy - MARK_SIZE / 2, 0, cy + MARK_SIZE / 2);
  if (report) {
    g.addColorStop(0, "#eeffde");
    g.addColorStop(0.45, "#8affba");
    g.addColorStop(1, "#239261");
  } else {
    g.addColorStop(0, "#fff6b8");
    g.addColorStop(0.45, "#ffd23c");
    g.addColorStop(1, "#d9800f");
  }
  c.shadowColor = report ? "#81ffd4" : "#ffd75a";
  c.shadowBlur = 12;
  c.lineJoin = "round";
  c.lineWidth = 7;
  c.strokeStyle = report ? "#083828" : "#3d2405";
  c.strokeText(report ? "?" : "!", x, cy);
  c.shadowBlur = 0;
  c.fillStyle = g;
  c.fillText(report ? "?" : "!", x, cy);
  c.restore();
}

/**
 * วาดป้าย 1 ป้ายในพิกัดโลก (x, y = กลางป้าย) · current = กดใช้ได้ตอนนี้ (แสดงปุ่ม key ข้างป้าย)
 * mark (G10.17) = มีเครื่องหมายเควสเหนือป้าย แทนปุ่ม key (กด key ยังใช้ได้เหมือนเดิม)
 */
export function drawTownTag(
  c: CanvasRenderingContext2D,
  tag: { kind: MarkerKind; label: string; x: number; y: number },
  current: boolean,
  now: number,
  key: string,
  mark?: "accept" | "report",
): void {
  const person = tag.kind === "talk";
  const { x, y } = tag;
  c.save();
  c.font = `600 18px ${FONT}`;
  const width = c.measureText(tag.label).width + 61;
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
  else if (current) {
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
}
