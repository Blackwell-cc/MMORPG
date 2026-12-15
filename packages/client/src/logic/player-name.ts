// (แชมป์ G1.2) กติกาชื่อตัวละครฝั่งหน้าจอ และขั้นตอนส่งชื่อ (ไม่มี Phaser/DOM ทดสอบได้)
// กติกาเป็นสำเนาของที่ทีม ข ตกลง (playtest-contract.md): NFC · ตัดช่องว่างหัวท้าย · ช่องว่างกลางหลายตัวเหลือหนึ่ง
// นับ code point · ใช้ได้ ตัวอักษรทุกภาษา (รวมสระ/วรรณยุกต์ไทย) ตัวเลข เว้นวรรค - _ .
// เซิร์ฟเวอร์ตัดสินจริงเสมอ (ชื่อซ้ำรู้ได้จากเซิร์ฟเวอร์เท่านั้น) · เมื่อ shared มีฟังก์ชันชุดนี้แล้วให้เปลี่ยนมาใช้ของ shared
import type { NameFailReason, NameRequiredEvent, NameResult } from "../net/name-protocol.ts";

export const NAME_MAX_DEFAULT = 16;

export function normalizePlayerName(raw: string): string {
  return raw.normalize("NFC").trim().replace(/\s+/gu, " ");
}

export function playerNameLength(raw: string): number {
  return [...normalizePlayerName(raw)].length;
}

const ALLOWED = /^[\p{L}\p{M}\p{N} ._-]+$/u;

/** ข้อที่ตรวจได้ก่อนส่ง (ชื่อซ้ำ/ตั้งแล้ว ต้องถามเซิร์ฟเวอร์) */
export function playerNameProblem(raw: string, max = NAME_MAX_DEFAULT): "empty" | "too-long" | "bad-chars" | undefined {
  const name = normalizePlayerName(raw);
  if (name === "") return "empty";
  if (!ALLOWED.test(name)) return "bad-chars";
  if ([...name].length > max) return "too-long";
  return undefined;
}

/** ชื่อสุ่ม (ปุ่มสุ่มชื่อ) เลือกในเครื่อง ไม่ส่งอะไร · ยังอาจได้ "taken" จากเซิร์ฟเวอร์ */
export const RANDOM_NAMES: readonly string[] = [
  "Aster",
  "Rowan",
  "Mira",
  "Kai",
  "Nova",
  "Leon",
  "Ivy",
  "Finn",
  "ต้นกล้า",
  "ใบเตย",
  "ฟ้าใส",
  "สายลม",
  "ดาวเหนือ",
  "ทานตะวัน",
  "ลมหนาว",
  "ใบไม้",
];

export function randomName(current: string, rnd: () => number = Math.random): string {
  const pool = RANDOM_NAMES.filter((n) => n !== normalizePlayerName(current));
  return pool[Math.floor(rnd() * pool.length) % pool.length]!;
}

/** เหตุที่แสดงใต้ช่อง (ไทย) */
export type NameError = NameFailReason | "save-error" | "bad-request" | "offline";

export function nameErrorText(e: NameError, max = NAME_MAX_DEFAULT): string {
  switch (e) {
    case "empty":
      return "ใส่ชื่อก่อนนะ";
    case "too-long":
      return `ชื่อยาวได้ไม่เกิน ${max} ตัว`;
    case "bad-chars":
      return "ใช้ได้เฉพาะตัวอักษร ตัวเลข เว้นวรรค และ - _ .";
    case "taken":
      return "ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่นนะ";
    case "already-named":
      return "ตัวละครนี้ตั้งชื่อแล้ว";
    case "save-error":
      return "บันทึกไม่สำเร็จ กดอีกครั้งได้เลย";
    case "bad-request":
      return "ส่งไม่สำเร็จ ลองอีกครั้ง";
    case "offline":
      return "ยังไม่ได้เชื่อมต่อ รอสักครู่แล้วกดอีกครั้ง";
  }
}

export type NamePhase = "hidden" | "editing" | "sending" | "done";

/**
 * ขั้นตอนหน้าตั้งชื่อ: เปิดเมื่อได้ nameRequired · ส่งทีละคำขอ · ปิดเมื่อสำเร็จ (หรือ already-named)
 * ต่อใหม่แล้วได้ nameRequired อีก ระหว่างรอคำตอบ = ส่ง requestId เดิมซ้ำ (เซิร์ฟเวอร์ตอบเดิม ไม่บันทึกซ้ำ)
 */
export class NameFlow {
  phase: NamePhase = "hidden";
  text = "";
  maxLength = NAME_MAX_DEFAULT;
  error: NameError | undefined;
  /** ชื่อที่บันทึกแล้ว (หลังสำเร็จ) */
  saved: string | undefined;
  /** คำขอที่รอคำตอบ หรือที่ต้องใช้ซ้ำเมื่อกดอีกครั้งหลังบันทึกไม่สำเร็จ */
  requestId: string | undefined;
  private pendingName: string | undefined;
  /** ชื่อของคำขอที่บันทึกไม่สำเร็จ (save-error) กดใหม่ด้วยชื่อเดิม = requestId เดิม */
  private retryName: string | undefined;

  /** คืนข้อความที่ต้องส่งซ้ำ (ต่อใหม่ระหว่างรอ) หรือ undefined */
  required(e: NameRequiredEvent): ChooseNameDraft | undefined {
    if (this.phase === "done") return undefined;
    this.maxLength = e.maxLength > 0 ? e.maxLength : NAME_MAX_DEFAULT;
    if (this.phase === "hidden") {
      this.phase = "editing";
      this.text = e.current;
      this.error = undefined;
      return undefined;
    }
    return this.pending();
  }

  /**
   * คำขอที่ส่งไปแล้วยังไม่ได้คำตอบ · ต่อใหม่หรือย้ายห้องแล้วส่งซ้ำด้วย requestId เดิม
   * (เซิร์ฟเวอร์อาจบันทึกไปแล้วแต่คำตอบหาย: ครั้งนั้นจะไม่มี nameRequired มาอีก จึงต้องส่งซ้ำเองเพื่อรับคำตอบเดิม)
   */
  pending(): ChooseNameDraft | undefined {
    if (this.phase !== "sending" || !this.requestId || this.pendingName === undefined) return undefined;
    return { requestId: this.requestId, name: this.pendingName };
  }

  setText(text: string): void {
    if (this.phase !== "editing") return;
    this.text = text;
    // พิมพ์ใหม่แล้วเหตุเดิมไม่ตรงแล้ว ลบทิ้ง · เปลี่ยนชื่อหลังบันทึกไม่สำเร็จ = คำขอใหม่
    this.error = undefined;
    if (this.retryName !== undefined && text !== this.retryName) {
      this.retryName = undefined;
      this.requestId = undefined;
    }
  }

  /** ตรวจในเครื่องแล้วคืนข้อความที่จะส่ง · undefined = ยังส่งไม่ได้ (error บอกเหตุ) */
  submit(newRequestId: () => string): ChooseNameDraft | undefined {
    if (this.phase !== "editing") return undefined;
    const problem = playerNameProblem(this.text, this.maxLength);
    if (problem) {
      this.error = problem;
      return undefined;
    }
    this.requestId ??= newRequestId();
    this.pendingName = this.text;
    this.phase = "sending";
    this.error = undefined;
    return { requestId: this.requestId, name: this.text };
  }

  /** ส่งไม่ออก (ยังไม่ได้เชื่อมต่อ) · คงข้อความ ใช้ requestId เดิมตอนกดใหม่ */
  sendFailed(): void {
    if (this.phase !== "sending") return;
    this.phase = "editing";
    this.error = "offline";
    this.pendingName = undefined;
    this.retryName = this.text;
  }

  /** true = เกี่ยวกับคำขอนี้ (อัปเดตแล้ว) */
  result(r: NameResult): boolean {
    if (this.phase === "done" || r.requestId !== this.requestId) return false;
    this.requestId = undefined;
    this.pendingName = undefined;
    this.retryName = undefined;
    if (r.ok || r.reason === "already-named") {
      this.phase = "done";
      this.saved = r.name;
      this.error = undefined;
      return true;
    }
    this.phase = "editing";
    this.error = r.reason ?? "bad-request";
    return true;
  }

  /** S2C.rejected ที่มี requestId ของเรา: save-error ใช้ requestId เดิมกดใหม่ · อย่างอื่นเริ่มคำขอใหม่ */
  rejected(requestId: string | undefined, reason: string): boolean {
    if (this.phase !== "sending" || !requestId || requestId !== this.requestId) return false;
    this.phase = "editing";
    this.pendingName = undefined;
    if (reason === "save-error") {
      this.error = "save-error";
      this.retryName = this.text;
    } else {
      this.error = "bad-request";
      this.requestId = undefined;
    }
    return true;
  }

  /** ปุ่มเริ่มผจญภัยกดได้ไหม (IME กำลังประกอบคำ = ไม่ได้) */
  canSubmit(composing: boolean): boolean {
    return this.phase === "editing" && !composing && playerNameProblem(this.text, this.maxLength) === undefined;
  }
}

export interface ChooseNameDraft {
  requestId: string;
  name: string;
}
