// ป้ายลอยในเมือง v69 · เจ้าของไฟล์: ลูกทีม ค (13 ธันวาคม 2026)
//
// หน้าตาป้ายตามโค้ดตัวอย่างของ Codex (previews/village-v69/explore.mjs drawSigns() @ 11142cb) ตรงตัว:
// ป้ายมนสูง 36 ตัวอักษร Prompt 600 18px · คน = พื้นเขียวเข้ม ไอคอนฟองคำพูด · กระดาน/ทางออก = พื้นน้ำตาล ไอคอนเพชร
// ขอบป้ายเป็นสีครีมเมื่อเป็นสิ่งที่กดใช้ได้ตอนนี้ (Codex ใช้กับป้ายที่ใกล้ที่สุด) · เพิ่มปุ่ม E ข้างป้ายแบบเดิมของเกม
import type { MarkerKind } from "../../logic/town-markers.ts";

const FONT = '"Prompt", "Leelawadee UI", "Noto Sans Thai", Tahoma, sans-serif';

/** วาดป้าย 1 ป้ายในพิกัดโลก (x, y = กลางป้าย) · current = กดใช้ได้ตอนนี้ (แสดงปุ่ม key ข้างป้าย) */
export function drawTownTag(
  c: CanvasRenderingContext2D,
  tag: { kind: MarkerKind; label: string; x: number; y: number },
  current: boolean,
  now: number,
  key: string,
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
  if (current) {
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
