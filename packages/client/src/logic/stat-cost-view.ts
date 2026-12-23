// (G4.29 · แชมป์ ทีม G 23 ธ.ค. 2026 · เจ้าของอนุมัติ coord/balance-proposal-v2.md ข้อ 4) ปุ่ม + ของแต่ละค่าในหน้าตัวละคร
// บอกว่า +1 ครั้งถัดไปใช้กี่แต้ม (นับที่จัดไว้แล้ว) ผลที่จะได้ แต้มไม่พอขาดอีกกี่แต้ม และถึงค่าสูงสุดแล้วหรือยัง
// ตัวละครแบบเดิม (ไม่ใช่ทาง Novice) ใช้ 1 แต้มต่อ +1 คงหน้าตาเดิมทุกอย่าง: ไม่มีป้ายแต้ม ไม่มีบรรทัดคำแนะนำ

import type { NextStep } from "./stat-plan.ts";
import { TH } from "./text-th.ts";

export interface PlusView {
  /** กดแล้วไม่ลงแต้ม (แต้มไม่พอหรือถึงค่าสูงสุด) · ปุ่มเป็นสีเทา */
  off: boolean;
  /** ป้ายตัวเลขข้างปุ่ม + = แต้มที่ +1 ครั้งถัดไปใช้ · "" = ไม่มีป้าย */
  badge: string;
  /** สีป้าย: 1 แต้ม · 2 แต้มขึ้นไป · แต้มไม่พอ · ค่าสูงสุด */
  tone: "" | "cheap" | "dear" | "short" | "cap";
  /** บรรทัดคำแนะนำใต้แถวค่า (ตอนชี้หรือโฟกัสปุ่ม +) */
  hint: string;
  /** คำแนะนำของเบราว์เซอร์ (title) */
  title: string;
  /** ชื่อปุ่มสำหรับโปรแกรมอ่านจอ */
  aria: string;
}

/**
 * key = "STR" · next = nextStep() · effect = previewText() ของ +1 ครั้งถัดไป ("" = ไม่มีค่าที่เปลี่ยนหรือไม่แสดง)
 * rising = ตัวละครทาง Novice (ค่ายิ่งสูงยิ่งใช้แต้มมาก)
 */
export function plusView(key: string, next: NextStep | undefined, effect: string, rising: boolean): PlusView {
  const more = TH.v88.statMore(key);
  const off = !next || next.atCap || next.missing > 0;
  if (!rising) return { off, badge: "", tone: "", hint: "", title: off ? "" : effect, aria: more };
  if (!next) return { off: true, badge: "", tone: "", hint: "", title: "", aria: more };
  if (next.atCap) {
    const hint = TH.v88.statAtCap(key, next.cap);
    return { off, badge: "", tone: "cap", hint, title: hint, aria: `${more} · ${hint}` };
  }
  const cost = TH.v88.statCost(next.cost);
  const hint = next.missing > 0 ? `${cost} · ${TH.v88.statMissing(next.missing)}` : effect ? `${cost} · ${effect}` : cost;
  return { off, badge: String(next.cost), tone: next.missing > 0 ? "short" : next.cost > 1 ? "dear" : "cheap", hint, title: hint, aria: `${more} · ${hint}` };
}
