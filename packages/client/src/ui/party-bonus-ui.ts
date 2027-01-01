// (G11.117 G11.118 แชมป์ ทีม G 1 ม.ค. 2027) ชิ้นเล็กของหน้าต่างและกรอบปาร์ตี้: ป้ายแบ่ง EXP สัญญาณไม่แบ่ง และแถวบัฟปาร์ตี้
// ไม่มีภาพใหม่: ใช้ภาพเป้ขนนกและโคลเวอร์ของแถบบัฟ · ข้อความและเงื่อนไขอยู่ใน logic/party-bonus.ts
import { BONUS_TH, bonusRows, type BonusRow, type ShareNote } from "../logic/party-bonus.ts";
import { el, img } from "./town-panels.ts";
import "./party-bonus.css";

const ART: Record<BonusRow["kind"], string> = { carry: "/art/boosts/pack-buff.png?v=136", drop: "/art/boosts/drop-buff.png?v=136" };

/** บรรทัดในการ์ดสมาชิก: แบ่ง EXP กับคนนี้ได้แค่ไหน */
export function shareLine(share: ShareNote | undefined, parent: HTMLElement): void {
  if (!share) return;
  const line = el("div", `pty-share${share.pct <= 0 ? " none" : share.pct < 100 ? " part" : ""}`, parent);
  line.textContent = share.text;
  line.title = share.hint;
}

/** ป้าย EXP ขีดฆ่าบนแถวในกรอบบนจอ เฉพาะคนที่ตอนนี้ไม่ได้แบ่ง EXP */
export function noExpMark(share: ShareNote | undefined, row: HTMLElement): void {
  if (!share || share.pct > 0) return;
  const mark = el("s", "pty-noexp", row);
  mark.textContent = "EXP";
  mark.title = `${share.text}\n${share.hint}`;
  row.setAttribute("aria-label", `${row.getAttribute("aria-label")} ${share.text}`);
}

/** แถวบัฟปาร์ตี้: ได้อะไรอยู่ และขาดอีกกี่คนถึงได้ขั้นถัดไป */
export function bonusStrip(members: number, online: number): HTMLElement[] {
  const head = el("b", "");
  head.textContent = BONUS_TH.title;
  return [head, ...bonusRows(members, online).map((r) => {
    const box = el("div", r.on ? "on" : "");
    img(ART[r.kind], "", box);
    const words = el("span", "", box);
    el("span", "", words).textContent = r.name;
    el("small", "", words).textContent = r.text;
    return box;
  })];
}
