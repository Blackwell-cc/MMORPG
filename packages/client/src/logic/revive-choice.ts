// (G3.8 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) ล้มแล้วเลือก: ลุกตรงนี้ด้วยหยาดรุ่งอรุณ หรือกลับเมือง
// เซิร์ฟเวอร์ตัดสินทุกอย่าง: ไฟล์นี้จำแค่ว่าส่งคำขออะไรค้างไว้ ไม่หักของ ไม่ลด EXP ไม่ย้ายตัวเอง
// ใช้เมื่อเซิร์ฟเวอร์บอกเวลากลับเมืองเอง (PlayerView.townAt มากกว่า 0) · ไม่มี = เซิร์ฟเวอร์รุ่นเก่า ใช้หน้าฟื้นเดิม (field-revive.ts) และห้ามส่งคำขอ
import type { ItemStack, RescueMessage, RescueResult, ReviveFailReason, ReviveMessage, ReviveMode, ReviveResult } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { MAX_LEVEL } from "@upclass/shared/data/progression.ts";
import type { ReviveView } from "./field-revive.ts";

/** รอคำตอบนานเท่านี้แล้วให้กดใหม่ได้ (ms) · กดแบบเดิม = ส่งรหัสเดิม เซิร์ฟเวอร์จึงไม่หักของซ้ำ */
export const REVIVE_ANSWER_MS = 8000;

export const ENCOURAGEMENTS = [
  "อย่าเพิ่งหมดหวังนะ นักผจญภัย\nข้าจะอยู่เคียงข้างเจ้า",
  "พักก่อนเถิด เจ้ายังมีเส้นทางอีกมากให้ก้าวเดิน",
  "ทุกครั้งที่ล้มลง เจ้าจะเรียนรู้ที่จะยืนได้มั่นคงกว่าเดิม",
  "อย่าโทษตัวเองเลยนะ เริ่มใหม่อีกครั้งด้วยหัวใจที่กล้าหาญ",
  "แสงแห่งความหวังยังอยู่กับเจ้าเสมอ",
  "เมื่อเจ้าพร้อม จงลุกขึ้นแล้วก้าวต่อไปเถิด",
] as const;

export const CHOICE_TEXT = {
  title: (seconds: number) => ({ before: "กลับเมืองอัตโนมัติใน", number: String(seconds), after: "วินาที" }),
  /** อ่านเกณฑ์และเรทจากตารางกติกาเดียวกับเซิร์ฟเวอร์ */
  cost: (level: number) =>
    // (G4.39) เลเวลสูงสุดไม่มี EXP ให้เสีย เซิร์ฟเวอร์ไม่หัก (rules: deathExpLoss) ข้อความจึงต้องบอกตามจริง
    level >= MAX_LEVEL ? "เลเวลสูงสุดแล้ว ล้มแล้วไม่เสียอะไรเลยค่ะ" : level < DEATH.expLossFromLevel ? `เลเวลต่ำกว่า ${DEATH.expLossFromLevel} ล้มแล้วไม่เสียอะไรเลยค่ะ` : `กลับเมืองเสีย EXP ${DEATH.expLossPct}% · ลุกตรงนี้ไม่เสียค่ะ`,
  here: "ชุบชีวิตตนเอง",
  hereHave: (owned: number) => `ใช้หยาดรุ่งอรุณ 1 อัน · มี ${owned}`,
  hereNone: "ไม่มีหยาดรุ่งอรุณ · ซื้อได้ที่ร้านพริม",
  town: (_seconds: number) => "กลับเมือง",
  townCost: (level: number) => level >= MAX_LEVEL || level < DEATH.expLossFromLevel ? "ไม่เสีย EXP" : `เสีย EXP ${DEATH.expLossPct}%`,
  townNote: "ไปเริ่มใหม่ที่เมือง",
  sending: "รอสักครู่…",
  /** กลับเมืองแล้วเสีย EXP จริงเท่านี้ (ตัวเลขจากเซิร์ฟเวอร์) */
  lost: (exp: number) => `ล้มแล้วกลับเมือง เสีย ${exp.toLocaleString("en-US")} EXP`,
  leaving: { here: "กำลังลุกขึ้น…", town: "กำลังกลับเมือง…" } satisfies Record<ReviveMode, string>,
  group: "ล้มแล้ว เลือกว่าจะลุกตรงนี้หรือกลับเมือง",
  offline: "ยังส่งไม่ได้ ลองกดใหม่อีกครั้ง",
  slow: "ยังไม่มีคำตอบ ลองกดใหม่อีกครั้ง",
  fail: {
    "no-item": "ไม่มีหยาดรุ่งอรุณแล้ว ซื้อได้ที่ร้านพริม",
    "not-down": "ตอนนี้ไม่ได้ล้มอยู่",
    transferring: "กำลังกลับเมืองอยู่แล้ว",
    busy: "ระบบกำลังทำอยู่ รอสักครู่แล้วกดใหม่",
    "bad-request": "กดไม่สำเร็จ ลองใหม่อีกครั้ง",
    "save-error": "บันทึกไม่สำเร็จ ของยังอยู่ครบ ลองกดใหม่",
  } satisfies Record<ReviveFailReason, string>,
} as const;

/** จำนวนหยาดรุ่งอรุณในกระเป๋า */
export function dawnDropCount(bag: Iterable<Pick<ItemStack, "itemTypeId" | "qty">>): number {
  let n = 0;
  for (const s of bag) if (s.itemTypeId === DEATH.item) n += s.qty;
  return n;
}

export interface ChoiceInput {
  self: { level: number; downAt: number; upAt: number; townAt?: number } | undefined;
  /** นาฬิกาเซิร์ฟเวอร์ที่ประมาณได้ (ms) */
  serverNow: number;
  /** นาฬิกาเครื่อง (ms) ใช้จับเวลารอคำตอบ */
  now: number;
  owned: number;
  party?: boolean;
  partyId?: string;
  /** (G3.18) เพื่อนกำลังดึงเราขึ้น: เซิร์ฟเวอร์รอผลก่อน ยังไม่พากลับเมืองแม้ครบเวลา */
  helper?: { name: string; seconds: number; fraction: number };
}

export class ReviveChoice {
  /** การล้มครั้งนี้ (downAt) · ล้มครั้งใหม่ = เริ่มใหม่หมด */
  private fall = 0;
  private open = false;
  private owned = 0;
  private sent?: ReviveMessage & { at: number; waiting: boolean };
  private done?: ReviveMode;
  private problem?: string;
  private fallCount = 0;
  private rescue?: { requestId: string; at: number; sent: boolean };
  private rescueStatus = "";
  private canAsk = false;
  private lastParty?: string;
  private readonly send: (msg: ReviveMessage) => boolean;
  private readonly newRequestId: () => string;

  constructor(send: (msg: ReviveMessage) => boolean, newRequestId: () => string, private readonly sendRescue?: (msg: RescueMessage) => boolean) {
    this.send = send;
    this.newRequestId = newRequestId;
  }

  /** ทุกเฟรม · undefined = ไม่ใช่หน้านี้ (ไม่ได้ล้ม หรือเซิร์ฟเวอร์รุ่นเก่า) */
  frame(input: ChoiceInput): ReviveView | undefined {
    const p = input.self;
    const down = !!p && p.downAt > 0 && p.downAt > p.upAt;
    if (!down || p.downAt !== this.fall) {
      this.sent = this.done = this.problem = undefined;
      this.rescue = undefined;
      this.rescueStatus = "";
      if (down) this.fallCount++;
      this.fall = down ? p.downAt : 0;
    }
    const left = down ? (p.townAt ?? 0) - input.serverNow : 0;
    this.owned = input.owned;
    this.open = false;
    this.canAsk = false;
    if (!down) return undefined;
    if (this.done) return { show: true, phase: "leaving", mode: this.done };
    if (!((p.townAt ?? 0) > 0)) return undefined;
    if (!(left > 0) && !input.helper) return { show: true, phase: "leaving", mode: "town" };
    if (this.sent?.waiting && input.now - this.sent.at >= REVIVE_ANSWER_MS) {
      this.sent.waiting = false;
      this.problem = CHOICE_TEXT.slow;
    }
    if (this.rescue?.sent && input.now - this.rescue.at >= DEATH.partyRescueRetryMs) {
      this.rescue = undefined;
      this.rescueStatus = "ส่งคำขอแล้ว · กดส่งอีกครั้งได้";
    } else if (this.rescue && !this.rescue.sent && input.now - this.rescue.at >= REVIVE_ANSWER_MS) {
      this.rescue = undefined;
      this.rescueStatus = CHOICE_TEXT.slow;
    }
    if (!input.party || this.lastParty !== input.partyId) { this.rescue = undefined; this.rescueStatus = ""; }
    this.lastParty = input.partyId;
    this.open = true;
    this.canAsk = !!input.party;
    return {
      show: true,
      phase: "choose",
      seconds: Math.ceil(left / 1000),
      fraction: Math.min(1, left / DEATH.autoTownMs),
      owned: input.owned,
      cost: CHOICE_TEXT.cost(p.level),
      sending: this.sent?.waiting ? this.sent.mode : undefined,
      problem: this.problem,
      encouragement: ENCOURAGEMENTS[(this.fallCount - 1) % ENCOURAGEMENTS.length],
      townCost: CHOICE_TEXT.townCost(p.level),
      party: !!input.party,
      rescueStatus: this.rescueStatus,
      rescuePending: !!this.rescue && !this.rescue.sent,
      rescueSent: !!this.rescue?.sent,
      ...(input.helper ? { helper: input.helper.name, seconds: input.helper.seconds, fraction: input.helper.fraction } : {}),
    };
  }

  askRescue(now: number): boolean {
    if (!this.open || !this.canAsk || this.rescue || this.sent?.waiting || !this.sendRescue) return false;
    const requestId = this.newRequestId();
    if (!this.sendRescue({ requestId, action: "request", downAt: this.fall })) {
      this.rescueStatus = CHOICE_TEXT.offline;
      return false;
    }
    this.rescue = { requestId, at: now, sent: false };
    this.rescueStatus = "กำลังส่งคำขอ…";
    return true;
  }

  onRescueResult(result: RescueResult): void {
    if (result.action !== "request" || this.rescue?.requestId !== result.requestId) return;
    if (result.ok) {
      this.rescue.sent = true;
      this.rescueStatus = "ส่งคำขอแล้ว · รอเพื่อนมาช่วย";
    } else {
      this.rescue = undefined;
      this.rescueStatus = result.reason === "no-helper" ? "ยังไม่มีเพื่อนออนไลน์" : "ส่งคำขอไม่ได้ · ลองใหม่";
    }
  }

  /** กดปุ่ม · คืน true เมื่อส่งคำขอออกไป (กดซ้ำระหว่างรอ = ไม่ส่ง) */
  choose(mode: ReviveMode, now: number): boolean {
    if (!this.open || this.sent?.waiting || (mode === "here" && this.owned < 1)) return false;
    // ยังไม่ได้คำตอบของคำขอแบบเดียวกัน = รหัสเดิม
    const requestId = this.sent?.mode === mode ? this.sent.requestId : this.newRequestId();
    this.problem = undefined;
    if (!this.send({ requestId, mode })) {
      this.problem = CHOICE_TEXT.offline;
      return false;
    }
    this.sent = { requestId, mode, at: now, waiting: true };
    return true;
  }

  /** คืนข้อความ EXP ที่เสียจริง ให้ฉากแจ้งผู้เล่น · undefined = ไม่เสีย หรือไม่ใช่คำตอบของเรา */
  onResult(e: ReviveResult): string | undefined {
    // เซิร์ฟเวอร์ส่งกลับเมืองเอง: ไม่ได้ตอบคำขอของเรา
    if (e.ok && e.auto && this.fall) {
      this.done = "town";
      return lostText(e);
    }
    if (!this.sent || e.requestId !== this.sent.requestId) return undefined;
    this.sent = undefined;
    if (e.ok) {
      this.done = e.mode;
      return lostText(e);
    }
    if (e.reason === "transferring") this.done = "town";
    else this.problem = CHOICE_TEXT.fail[e.reason ?? "bad-request"] ?? CHOICE_TEXT.fail["bad-request"];
    return undefined;
  }
}

const lostText = (e: ReviveResult): string | undefined => (e.expLost > 0 ? CHOICE_TEXT.lost(e.expLost) : undefined);
