// ตรวจข้อความจากเครื่องผู้เล่น ไม่เชื่อข้อมูลที่ส่งมา · เจ้าของไฟล์: ลูกทีม ก

import type { AttackKind, AttackMessage, DashMessage, InputMessage, JoinOptions, PickupMessage, ReviveMessage } from "@upclass/shared";

export const PLAYER_KEY_MIN = 8;
export const PLAYER_KEY_MAX = 64;
export const NAME_MAX = 16;
const ID_MAX = 64;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isId = (v: unknown): v is string => typeof v === "string" && v.length >= 1 && v.length <= ID_MAX;
const finite = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

export type JoinCheck = { ok: true; value: JoinOptions } | { ok: false; reason: string };

/** playerKey ยาว 8–64 ตัวอักษร · ชื่อตัดช่องว่างหัวท้าย ยาว 1–16 ตัวอักษร (ว่างแล้วใช้ "Hunter") */
export function checkJoinOptions(options: unknown): JoinCheck {
  if (!isObject(options)) return { ok: false, reason: "bad-join-options" };
  const { playerKey, name } = options;
  if (typeof playerKey !== "string" || playerKey.length < PLAYER_KEY_MIN || playerKey.length > PLAYER_KEY_MAX)
    return { ok: false, reason: "bad-player-key" };
  if (name !== undefined && typeof name !== "string") return { ok: false, reason: "bad-name" };
  const trimmed = (name ?? "").trim();
  if ([...trimmed].length > NAME_MAX) return { ok: false, reason: "name-too-long" };
  return { ok: true, value: { playerKey, name: trimmed || "Hunter" } };
}

export function parseInput(msg: unknown): InputMessage | null {
  if (!isObject(msg)) return null;
  const moveX = finite(msg.moveX);
  const moveY = finite(msg.moveY);
  if (moveX === null || moveY === null) return null;
  return { seq: finite(msg.seq) ?? 0, moveX: Math.max(-1, Math.min(1, moveX)), moveY: Math.max(-1, Math.min(1, moveY)) };
}

export function parseAttack(msg: unknown): AttackMessage | null {
  if (!isObject(msg) || !isId(msg.requestId)) return null;
  const kind = msg.kind as AttackKind;
  if (kind !== "basic" && kind !== "skill") return null;
  const aimX = finite(msg.aimX);
  const aimY = finite(msg.aimY);
  if (aimX === null || aimY === null) return null;
  if (msg.skillId !== undefined && !isId(msg.skillId)) return null;
  if (msg.targetId !== undefined && !isId(msg.targetId)) return null;
  const out: AttackMessage = { requestId: msg.requestId, kind, aimX, aimY };
  if (typeof msg.skillId === "string") out.skillId = msg.skillId;
  if (typeof msg.targetId === "string") out.targetId = msg.targetId;
  return out;
}

/**
 * (13 ธ.ค.) คำขอ Dash: seq เป็นจำนวนเต็ม ทิศเป็นตัวเลขจริงและไม่เป็น 0 · คืนทิศยาว 1
 * ทิศยาวน้อยกว่า 1e-6 ถือว่าเป็น 0 (ทำให้ยาว 1 แล้วตัวเลขเพี้ยน)
 */
export function parseDash(msg: unknown): DashMessage | null {
  if (!isObject(msg)) return null;
  const seq = finite(msg.seq);
  const dirX = finite(msg.dirX);
  const dirY = finite(msg.dirY);
  if (seq === null || !Number.isInteger(seq) || dirX === null || dirY === null) return null;
  const len = Math.hypot(dirX, dirY);
  if (!(len > 1e-6) || !Number.isFinite(len)) return null;
  return { seq, dirX: dirX / len, dirY: dirY / len };
}

/** seq ของคำขอ Dash ที่ใช้ตอบปฏิเสธ (ข้อความผิดรูปก็ยังตอบได้ถ้ามี seq) */
export function dashSeqOf(msg: unknown): string | undefined {
  const seq = isObject(msg) ? finite(msg.seq) : null;
  return seq === null ? undefined : String(seq);
}

export function parsePickup(msg: unknown): PickupMessage | null {
  if (!isObject(msg) || !isId(msg.requestId) || !isId(msg.dropId)) return null;
  return { requestId: msg.requestId, dropId: msg.dropId };
}

/** (G3.7) ล้มแล้วเลือกลุกตรงนั้นหรือกลับเมือง */
export function parseRevive(msg: unknown): ReviveMessage | null {
  if (!isObject(msg) || !isId(msg.requestId) || (msg.mode !== "here" && msg.mode !== "town")) return null;
  return { requestId: msg.requestId, mode: msg.mode };
}

/** requestId ที่ใช้ตอบข้อความผิดรูป · ไม่มีที่ใช้ได้ = "" */
export function reviveRequestIdOf(msg: unknown): string {
  return isObject(msg) && isId(msg.requestId) ? msg.requestId : "";
}

/** requestId ที่เคยเห็นแล้วจากเครื่องนี้ จำล่าสุดไม่เกิน capacity รายการ */
export class RequestMemory {
  private readonly seen = new Set<string>();
  private readonly order: string[] = [];
  constructor(private readonly capacity = 256) {}

  /** คืน true ถ้าเป็นรหัสใหม่ (และจำไว้) คืน false ถ้าเคยเห็นแล้ว */
  remember(id: string): boolean {
    if (this.seen.has(id)) return false;
    this.seen.add(id);
    this.order.push(id);
    if (this.order.length > this.capacity) this.seen.delete(this.order.shift()!);
    return true;
  }
}
