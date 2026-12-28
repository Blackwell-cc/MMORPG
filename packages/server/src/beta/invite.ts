// (G17.2 แชมป์ ทีม F 16 ธ.ค. 2026) ตรวจรหัสเชิญ (เบต้าปิด) · เซิร์ฟเวอร์ตัดสิน หน้าเกมแค่ถามและจำรหัส
// ไม่ตั้งรหัส = ไม่มีประตู (เปิดตามเดิม) · ลองผิดจากที่อยู่เดียวกันหลายครั้ง = รหัสผิดถูกพักไว้ชั่วคราว (กันสุ่มรหัส)
// (G1.35 แชมป์ 28 ธ.ค.) รหัสที่ถูกผ่านเสมอ คนในบ้านเดียวกันพิมพ์ผิดจึงไม่ทำให้คนที่มีรหัสหรือกำลังย้ายแมพเข้าไม่ได้
import { INVITE_TEXT, normalizeInviteCode, type InviteCheckResult, type InviteRejectReason } from "@upclass/shared/beta.ts";

/** ลองผิดได้กี่ครั้งต่อที่อยู่ ภายในช่วงเวลาเดียว */
export const INVITE_MAX_FAILS = 10;
export const INVITE_FAIL_WINDOW_MS = 10 * 60_000;
/** ผิดมากขนาดนี้ในช่วงเดียว = เครื่องกำลังสุ่มรหัส: จากที่อยู่นั้นรับเฉพาะรหัสที่เคยผ่านจากที่อยู่นั้นแล้ว จนหมดช่วง */
export const INVITE_GUESS_CAP = 200;
/** จำที่อยู่ที่ลองผิดได้มากสุดเท่านี้ (กันหน่วยความจำโต) */
const MAX_TRACKED = 10_000;

export class InviteGate {
  private readonly codes: Set<string>;
  private readonly fails = new Map<string, { count: number; until: number }>();
  /** ที่อยู่ + รหัสที่เคยผ่าน */
  private readonly passed = new Set<string>();

  constructor(
    codes: Iterable<string>,
    private readonly now: () => number = Date.now,
  ) {
    this.codes = new Set([...codes].map(normalizeInviteCode).filter(Boolean));
  }

  get required(): boolean {
    return this.codes.size > 0;
  }

  get size(): number {
    return this.codes.size;
  }

  /** ip = ที่อยู่ของคนขอ (ใช้นับครั้งที่ผิดเท่านั้น ไม่บันทึก) */
  check(raw: unknown, ip: string | undefined): InviteCheckResult {
    if (!this.required) return { ok: true };
    const key = ip ?? "?";
    const t = this.now();
    const rec = this.fails.get(key);
    if (rec && rec.until <= t) this.fails.delete(key);
    const live = this.fails.get(key);
    const wrong = live?.count ?? 0;
    const code = normalizeInviteCode(raw);
    if (code === "") return reject(wrong >= INVITE_MAX_FAILS ? "invite-limited" : "invite-required");
    const seen = `${key} ${code}`;
    if (this.codes.has(code) && (wrong < INVITE_GUESS_CAP || this.passed.has(seen))) {
      if (this.passed.size >= MAX_TRACKED) this.passed.clear();
      this.passed.add(seen);
      return { ok: true };
    }
    if (this.fails.size >= MAX_TRACKED) this.fails.clear();
    this.fails.set(key, { count: wrong + 1, until: live?.until ?? t + INVITE_FAIL_WINDOW_MS });
    return reject(wrong >= INVITE_MAX_FAILS ? "invite-limited" : "invite-wrong");
  }
}

function reject(reason: InviteRejectReason): InviteCheckResult {
  return { ok: false, reason, message: INVITE_TEXT[reason] };
}

let gate = new InviteGate([]);

/** ประตูที่ใช้อยู่ (ตั้งตอนเปิดเซิร์ฟเวอร์) */
export function inviteGate(): InviteGate {
  return gate;
}

/** ตั้งประตู · คืนประตูเดิม (เทสต์ใช้คืนสภาพ) */
export function setInviteGate(next: InviteGate): InviteGate {
  const before = gate;
  gate = next;
  return before;
}
