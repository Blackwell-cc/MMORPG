// (G1.47 เจ้าของสั่ง 1 ม.ค. 2027) ปุ่ม "ตรวจสอบชื่อ": ถามเซิร์ฟเวอร์ว่าชื่อซ้ำหรือไม่เหมาะสมไหม ก่อนสร้างหรือเปลี่ยนชื่อ · ไม่มี DOM
// POST /account-api/check-name {name, slot?} → {ok:true,name} | {ok:false,reason} · ผลนี้ช่วยบอกเท่านั้น เซิร์ฟเวอร์ตรวจอีกครั้งตอนบันทึกเสมอ
import type { NameFailReason } from "../net/name-protocol.ts";
import { nameErrorText, playerNameProblem } from "./player-name.ts";

/** เหตุที่ตัวชื่อเองใช้ไม่ได้ (ไม่รวม already-named ซึ่งไม่เกี่ยวกับชื่อ) */
export type NameProblem = Exclude<NameFailReason, "already-named">;

export type NameCheckView =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "ok" }
  | { state: "bad"; reason: NameProblem }
  /** ถามไม่ได้ · busy = ข้อความของเซิร์ฟเวอร์เมื่อกดถี่เกิน (429) */
  | { state: "failed"; busy?: string };

export type NameCheckPost = (name: string) => Promise<unknown>;

const REASONS: readonly string[] = ["empty", "too-long", "bad-chars", "taken", "not-allowed"] satisfies NameProblem[];
export const isNameFailReason = (reason: unknown): reason is NameProblem => typeof reason === "string" && REASONS.includes(reason);

const IDLE: NameCheckView = { state: "idle" };

/** ผลตรวจของชื่อที่อยู่ในช่องตอนนี้ */
export class NameCheck {
  view: NameCheckView = IDLE;
  private round = 0;
  private name: string | undefined;

  /** เรียกทุกครั้งที่วาด: ชื่อในช่องเปลี่ยนไปแล้ว หรือกำลังส่งชื่อ (undefined) = ผลเก่าหาย และคำตอบที่มาช้าไม่ถูกใช้ */
  keep(name: string | undefined): void {
    if (this.view === IDLE || name === this.name) return;
    this.round++;
    this.view = IDLE;
  }

  /** view เป็น checking ทันทีที่เรียก (วาดได้เลย) · กดซ้ำระหว่างรอไม่ส่งซ้ำ */
  async run(name: string, post: NameCheckPost): Promise<void> {
    if (this.view.state === "checking") return;
    this.name = name;
    const problem = playerNameProblem(name);
    if (problem) {
      this.view = { state: "bad", reason: problem };
      return;
    }
    const round = ++this.round;
    this.view = { state: "checking" };
    let view: NameCheckView = { state: "failed" };
    try {
      const reply = (await post(name)) as { ok?: unknown; reason?: unknown } | null;
      if (reply?.ok === true) view = { state: "ok" };
      else if (reply?.ok === false && isNameFailReason(reply.reason)) view = { state: "bad", reason: reply.reason };
    } catch (err) {
      if (err instanceof Error && (err as Error & { status?: number }).status === 429) view = { state: "failed", busy: err.message };
    }
    if (round === this.round) this.view = view;
  }
}

/** เหตุที่ชื่อใช้ไม่ได้ ภาษาอังกฤษ (หน้าเลือกและสร้างตัวละครมีปุ่ม EN) */
export function nameReasonEnglish(reason: NameFailReason, max: number): string {
  switch (reason) {
    case "empty":
      return "Enter a name";
    case "too-long":
      return `Use up to ${max} characters`;
    case "bad-chars":
      return "Use letters, digits, spaces or - _ .";
    case "taken":
      return "Name taken. Try another.";
    case "not-allowed":
      return "This name is not suitable. Please choose another.";
    case "already-named":
      return "This character already has a name";
  }
}

export function nameCheckText(view: NameCheckView, en: boolean, max: number): string {
  switch (view.state) {
    case "idle":
      return "";
    case "checking":
      return en ? "Checking…" : "กำลังตรวจสอบ";
    case "ok":
      return en ? "This name is available" : "ใช้ชื่อนี้ได้";
    case "bad":
      return en ? nameReasonEnglish(view.reason, max) : nameErrorText(view.reason, max);
    case "failed":
      if (view.busy) return en ? "Too many checks. Wait a moment." : view.busy;
      return en ? "Could not check the name. Try again." : "ตรวจสอบชื่อไม่ได้ ลองอีกครั้ง";
  }
}
