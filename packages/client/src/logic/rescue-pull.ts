// (G3.18 แชมป์ 31 ธ.ค. 2026) ฝั่งจอของการดึงเพื่อนที่ล้มขึ้น 5 วินาที · เซิร์ฟเวอร์จับเวลาและตัดสิน (server rooms/rescue-pull.ts)
import type { PlayerView, RescueFailReason, RescueResult } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";

/** รอคำตอบแรกนานเท่านี้ (ms) แล้วกดใหม่ได้ */
const ANSWER_MS = 2500;
/** สถานะห้องไม่ตรงกับที่จำไว้นานเท่านี้ (ms) = จบไปแล้ว (คำตอบหายตอนเน็ตสะดุด) */
const DRIFT_MS = 1000;
/** ปุ่มยกเลิกขึ้นแทนปุ่มชุบที่เดิม: แตะซ้ำเร็วเกินนี้ไม่นับ */
const DOUBLE_TAP_MS = 600;

export interface PullBar {
  /** วินาทีที่เหลือ ปัดขึ้น */
  seconds: number;
  /** 0 → 1 */
  fraction: number;
}

export function pullBar(until: number, serverNow: number): PullBar {
  const left = Math.min(DEATH.partyRescuePullMs, Math.max(0, until - serverNow));
  return { seconds: Math.max(1, Math.ceil(left / 1000)), fraction: 1 - left / DEATH.partyRescuePullMs };
}

/** ใครกำลังดึงคนนี้อยู่ · undefined = ไม่มี */
export function pulledBy(p: Pick<PlayerView, "hp" | "rescueBy" | "rescueUntil"> | undefined, serverNow: number): (PullBar & { helperId: string }) | undefined {
  return p && p.hp <= 0 && p.rescueBy ? { helperId: p.rescueBy, ...pullBar(p.rescueUntil ?? 0, serverNow) } : undefined;
}

/** การดึงที่เราเป็นคนทำ: ระหว่างนี้ AUTO และการเดินตามปาร์ตี้พักไว้ */
export class OwnPull {
  private pull?: { requestId: string; targetId: string; at: number; until?: number; seenAt: number };

  begin(requestId: string, targetId: string, now: number): void {
    this.pull = { requestId, targetId, at: now, seenAt: now };
  }

  get targetId(): string | undefined {
    return this.pull?.targetId;
  }

  get until(): number | undefined {
    return this.pull?.until;
  }

  onResult(r: RescueResult, now: number): void {
    if (this.pull?.requestId !== r.requestId) return;
    if (r.ok && r.phase === "start") {
      this.pull.until = r.until;
      this.pull.seenAt = now;
    } else this.pull = undefined;
  }

  clear(): void {
    this.pull = undefined;
  }

  /** ยังดึงอยู่ไหม · mine = สถานะห้องบอกว่าเรากำลังดึงคนนี้ */
  active(now: number, connected: boolean, mine: (targetId: string) => boolean): boolean {
    const p = this.pull;
    if (!p) return false;
    if (p.until !== undefined && mine(p.targetId)) p.seenAt = now;
    if (!connected || now - p.seenAt > (p.until === undefined ? ANSWER_MS : DRIFT_MS)) this.pull = undefined;
    return !!this.pull;
  }

  canCancel(now: number): boolean {
    return !!this.pull && now - this.pull.at >= DOUBLE_TAP_MS;
  }
}

const STOPPED: Partial<Record<RescueFailReason, string>> = {
  moving: "หยุดช่วยแล้ว เพราะขยับตัว · กดชุบใหม่ได้",
  acted: "หยุดช่วยแล้ว เพราะโจมตี · กดชุบใหม่ได้",
  "out-of-range": "หยุดช่วยแล้ว เพราะอยู่ไกลเพื่อนเกินไป",
  "not-down": "เพื่อนลุกแล้ว",
  "target-left": "เพื่อนไม่อยู่ตรงนี้แล้ว",
};
const REFUSED: Partial<Record<RescueFailReason, string>> = {
  moving: "ยืนนิ่งก่อน แล้วกดชุบอีกครั้ง",
  "out-of-range": "เข้าไปใกล้เพื่อนเพื่อชุบ",
  "being-helped": "มีคนกำลังช่วยอยู่",
  "not-down": "เพื่อนไม่ได้ล้มอยู่แล้ว",
  "not-party": "ช่วยได้เฉพาะเพื่อนในปาร์ตี้",
};

/** ข้อความแจ้งผลของ action assist · undefined = ไม่ต้องแจ้ง */
export function rescueNews(r: RescueResult): { text: string; tone: "good" | "info" | "warn" } | undefined {
  if (r.ok) return r.phase === "start" ? undefined : { text: "ชุบชีวิตสำเร็จแล้ว", tone: "good" };
  const why = r.reason ?? "bad-request";
  return r.phase === "end" ? { text: STOPPED[why] ?? "หยุดช่วยแล้ว", tone: "info" } : { text: REFUSED[why] ?? "ยังชุบชีวิตไม่ได้", tone: "warn" };
}
