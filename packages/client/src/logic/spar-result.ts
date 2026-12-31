// (G11.99 แชมป์ 31 ธ.ค. 2026 · เจ้าของสั่ง) ผลประลอง: ใครชนะ เวลาถอยหลังก่อนกลับฉากปกติ และช่วงที่ยังสู้ไม่ได้
// คิดจากเวลาและผลของเซิร์ฟเวอร์เท่านั้น · ไม่มี DOM เทสต์ด้วย node ได้
import { SPAR, type SparState } from "@upclass/shared/sparring.ts";

export type SparTone = "win" | "lose" | "draw";

/** ผลจากมุมของเรา · undefined = ยังไม่จบ */
export function sparTone(winner: SparState["winner"], me: 0 | 1): SparTone | undefined {
  if (winner === null || winner === undefined) return undefined;
  return winner === "draw" ? "draw" : winner === me ? "win" : "lose";
}

/** จบเพราะอะไร ต่อท้ายคำว่า "ผู้ชนะ" · เลือดหมด = ไม่ต้องบอก */
export function sparWhy(by: SparState["by"], tone: SparTone): string {
  if (by === "surrender") return tone === "win" ? "อีกฝ่ายยอมแพ้" : "คุณยอมแพ้";
  if (by === "left") return "อีกฝ่ายหลุดออกไป";
  return by === "time" ? "หมดเวลา" : "";
}

/** เวลาบนแถบ นาที:วินาที (รอบยาวเกิน 60 วินาทีได้) */
export function sparClock(s: Pick<SparState, "start" | "end">, now: number): string {
  const left = Math.max(0, Math.ceil((s.end - Math.max(now, s.start)) / 1000));
  return Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
}

/** เลขถอยหลัง 3 2 1 นับจากเวลาที่ได้ผล · ค้างที่ 1 จนเซิร์ฟเวอร์ปิดฉาก */
export function sparLeave(done: number, now: number): number {
  const most = Math.ceil(SPAR.result / 1000);
  return Math.min(most, Math.max(1, Math.ceil((done + SPAR.result - now) / 1000)));
}

/** ช่วงที่ไม่ส่งท่า: นับถอยหลังก่อนเริ่ม และช่วงประกาศผล */
export function sparHeld(s: SparState, now: number): "wait" | "over" | undefined {
  return s.winner !== null && s.winner !== undefined ? "over" : now < s.start ? "wait" : undefined;
}
