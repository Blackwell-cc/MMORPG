// (G10.87 แชมป์ 1 ม.ค. 2027) แสงอ่อนที่พื้น ไอคอนแว่นลอย และแถบเวลาของจุดสำรวจ · เห็นเฉพาะคนที่เควสชี้มา
// ตัวของที่จุดเป็นของประกอบแมพ (map-art.ts) ทุกคนเห็น · ไอคอนใช้ชิปเครื่องหมายเควสแบบเดียวกับป้ายคนในเมือง (town-tags.ts)
import type { SurveyMark } from "../../logic/survey.ts";
import { paintQuestGroundGlow, paintQuestSign, QUEST_SURVEY_MARK_SIZE } from "../ui/quest-sign-art.ts";

const FONT = '"Prompt", "Leelawadee UI", "Noto Sans Thai", Tahoma, sans-serif';
const INK = "#3f311c";
const CHIP = QUEST_SURVEY_MARK_SIZE;
const BAR = { w: 148, h: 34 };
/** ไอคอนลอยเหนือยอดของเท่านี้ (พิกเซลจอ) */
const LIFT = 10;


/** กรอบของไอคอนหรือแถบ (พิกเซลจอ เทียบกับยอดของ) ไว้ให้ป้ายชื่อและข้อความหลบ */
export function surveyMarkBox(mark: SurveyMark): { left: number; right: number; top: number; bottom: number } {
  const w = mark.bar ? BAR.w : CHIP;
  const h = mark.bar ? BAR.h : CHIP;
  const glow=mark.bar?0:7;
  return { left: -w / 2-glow, right: w / 2+glow, top: -LIFT - h - 3-glow, bottom: -LIFT + 3+glow };
}

/** ระยะเลื่อนสั้นสุดให้กรอบพ้นปุ่มและขอบจอ (จุดสำรวจชิดขอบแมพอยู่ใต้กรอบซ้ายบนพอดี) */
export function clearOf(box: { left: number; right: number; top: number; bottom: number }, blocks: readonly { x: number; y: number; w: number; h: number }[]): { dx: number; dy: number } {
  let dx = 0;
  let dy = 0;
  for (let pass = 0; pass < 4; pass++) {
    const b = blocks.find((r) => box.left + dx < r.x + r.w && box.right + dx > r.x && box.top + dy < r.y + r.h && box.bottom + dy > r.y);
    if (!b) break;
    const ways = [
      { dx: b.x + b.w - box.left - dx, dy: 0 }, { dx: b.x - box.right - dx, dy: 0 },
      { dx: 0, dy: b.y + b.h - box.top - dy }, { dx: 0, dy: b.y - box.bottom - dy },
    ];
    const go = ways.reduce((a, c) => (Math.abs(c.dx + c.dy) < Math.abs(a.dx + a.dy) ? c : a));
    dx += go.dx + Math.sign(go.dx) * 0.01;
    dy += go.dy + Math.sign(go.dy) * 0.01;
  }
  return { dx, dy };
}

/** แสงที่พื้นใต้ของ (พิกเซลโลก) */
export function paintSurveyGlow(c: CanvasRenderingContext2D, x: number, y: number, now: number, calm: boolean): void {
  paintQuestGroundGlow(c,"survey",x,y,now,calm);
}

/** (0, 0) = ยอดของ · หน่วยพิกเซลจอ */
export function paintSurveyMark(c: CanvasRenderingContext2D, mark: SurveyMark, now: number, calm: boolean): void {
  c.save();
  c.lineJoin = "round";
  if (mark.bar) paintBar(c, mark.bar);
  else {
    c.translate(0, -LIFT - CHIP / 2 + (calm ? 0 : Math.sin(now * 2.4) * 3));
    paintQuestSign(c,"survey",0,0,CHIP,now,calm);
  }
  c.restore();
}

function chip(c: CanvasRenderingContext2D, w: number, h: number, fill: string): void {
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, 8);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.stroke();
}

function paintBar(c: CanvasRenderingContext2D, bar: { seconds: number; fraction: number }): void {
  const { w, h } = BAR;
  c.translate(0, -LIFT - h / 2);
  chip(c, w, h, "#fff6df");
  paintQuestSign(c,"survey",-w/2+16,-5,23,0,true,false);
  c.fillStyle = INK;
  c.font = `600 14px ${FONT}`;
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.fillText("กำลังสำรวจ", -w / 2 + 30, -4);
  c.textAlign = "right";
  c.fillText(String(bar.seconds), w / 2 - 11, -4);
  const left = -w / 2 + 9;
  const full = w - 18;
  c.fillStyle = "#d9c7a0";
  c.beginPath();
  c.roundRect(left, h / 2 - 9, full, 4, 2);
  c.fill();
  if (bar.fraction <= 0) return;
  c.fillStyle = "#3f9b6c";
  c.beginPath();
  c.roundRect(left, h / 2 - 9, Math.max(4, full * bar.fraction), 4, 2);
  c.fill();
}
