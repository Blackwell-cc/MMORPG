// (G4.29 · แชมป์ ทีม G 23 ธ.ค. 2026 · เจ้าของอนุมัติ coord/balance-proposal-v2.md ข้อ 4) ปุ่ม + ของแต่ละค่าในหน้าตัวละคร
// บอกว่า +1 ครั้งถัดไปใช้กี่แต้ม (นับที่จัดไว้แล้ว) ผลที่จะได้ แต้มไม่พอขาดอีกกี่แต้ม และถึงค่าสูงสุดแล้วหรือยัง
// ตัวละครแบบเดิม (ไม่ใช่ทาง Novice) ใช้ 1 แต้มต่อ +1 คงหน้าตาเดิมทุกอย่าง: ไม่มีป้ายแต้ม ไม่มีบรรทัดคำแนะนำ
// แต้มคิดจาก 5 + แต้มที่ลงเอง แต่หน้าต่างแสดงค่ารวมโบนัสอาชีพและอุปกรณ์: ถ้าสองค่าอยู่คนละขั้นแต้ม
// (เช่น Warrior เห็น STR 22 แต่ +1 ยังใช้ 1 แต้ม) คำแนะนำบอกค่าที่นับ "นับที่ลงเอง 17"

import { noviceStatCost } from "@upclass/shared/rules/novice.ts";
import type { NextStep } from "./stat-plan.ts";
import { TH } from "./text-th.ts";

export interface PlusView {
  /** กดแล้วไม่ลงแต้ม (แต้มไม่พอหรือถึงค่าสูงสุด) · ปุ่มเป็นสีเทา */
  off: boolean;
  /** ป้ายตัวเลขข้างปุ่ม + = แต้มที่ +1 ครั้งถัดไปใช้ · "" = ไม่มีป้าย */
  badge: string;
  /** สีป้าย: 1 แต้ม · 2 แต้มขึ้นไป · แต้มไม่พอ · ค่าสูงสุด */
  tone: "" | "cheap" | "dear" | "short" | "cap";
  /** บรรทัดคำแนะนำใต้แถวค่า (ตอนชี้หรือโฟกัสปุ่ม +) = hints[0] */
  hint: string;
  /** บรรทัดคำแนะนำจากยาวไปสั้น: หน้าต่างใช้อันแรกที่ไม่ล้นบรรทัด (อันสุดท้ายสั้นที่สุด) */
  hints: string[];
  /** คำแนะนำของเบราว์เซอร์ (title) = ข้อความเต็ม */
  title: string;
  /** ชื่อปุ่มสำหรับโปรแกรมอ่านจอ */
  aria: string;
}

export interface PlusText {
  /** previewText() ของ +1 ครั้งถัดไป เช่น "STR +1 → พลังโจมตี +1" ("" = ไม่มีค่าที่เปลี่ยน) */
  effect: string;
  /** previewShort() เช่น "โจมตี +1" สำหรับบรรทัดที่สั้นลง */
  short?: string;
  /** ค่าที่หน้าต่างแสดง (รวมโบนัสอาชีพและอุปกรณ์) รวมที่จัดไว้ */
  shown?: number;
}

/** key = "STR" · next = nextStep() · rising = ตัวละครทาง Novice (ค่ายิ่งสูงยิ่งใช้แต้มมาก) */
export function plusView(key: string, next: NextStep | undefined, text: PlusText | string, rising: boolean): PlusView {
  const t: PlusText = typeof text === "string" ? { effect: text } : text;
  const more = TH.v88.statMore(key);
  const off = !next || next.atCap || next.missing > 0;
  const plain = (title: string): PlusView => ({ off, badge: "", tone: "", hint: "", hints: [], title, aria: more });
  if (!rising) return plain(off ? "" : t.effect);
  if (!next) return { ...plain(""), off: true };
  if (next.atCap) {
    const hint = TH.v88.statAtCap(key, next.cap);
    return { off, badge: "", tone: "cap", hint, hints: [hint], title: hint, aria: `${more} · ${hint}` };
  }
  // ค่าที่เห็นกับค่าที่นับอยู่คนละขั้นแต้ม: บอกค่าที่นับ
  const counted = next.counted !== undefined && t.shown !== undefined && noviceStatCost(t.shown) !== next.cost ? ` (${TH.v88.statCounted(next.counted)})` : "";
  const cost = TH.v88.statCost(next.cost) + counted;
  const tail = next.missing > 0 ? [TH.v88.statMissing(next.missing)] : t.effect ? [t.effect, t.short ?? ""] : [];
  const hints = [...new Set([...tail.filter(Boolean).map((x) => `${cost} · ${x}`), cost])];
  const hint = hints[0]!;
  return { off, badge: String(next.cost), tone: next.missing > 0 ? "short" : next.cost > 1 ? "dear" : "cheap", hint, hints, title: hint, aria: `${more} · ${hint}` };
}
