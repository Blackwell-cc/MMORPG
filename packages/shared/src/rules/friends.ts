// ตัดสินคำขอเพื่อน (G11.17 G11.21 · แชมป์ ทีม E 16 ธ.ค. 2026) · ใช้ร่วมกันทั้งตัว SQLite และตัวในหน่วยความจำ ผลจึงตรงกัน
// ตัวบันทึกอ่านสถานะของคู่นี้ในรายการเดียว → decideFriend → ทำตาม ops ในรายการเดียวกัน (ไม่สำเร็จไม่เขียนอะไร)
import { FRIENDS } from "../data/friends.ts";
import type { FriendAction, FriendFailReason, FriendOutcome } from "../social.ts";

/** สถานะของคู่ (a = คนส่งคำสั่ง · b = อีกฝ่าย) ที่ตัวบันทึกอ่านมา */
export interface FriendPair {
  linked: boolean;
  /** a ขอ b ค้างอยู่ */
  aSent: boolean;
  /** b ขอ a ค้างอยู่ */
  bSent: boolean;
  aFriends: number;
  bFriends: number;
  /** คำขอที่ a ส่งค้างอยู่ทั้งหมด */
  aOutgoing: number;
  /** คำขอที่รอ b ตอบทั้งหมด */
  bIncoming: number;
}

/** link = เพิ่มเพื่อนทั้งสองฝั่ง · unlink = ลบทั้งสองฝั่ง (ดาวหายด้วย) · send = คำขอ a→b · drop = ลบคำขอของฝั่งนั้น · star = ดาวของ a บน b */
export type FriendOp = { op: "link" } | { op: "unlink" } | { op: "send" } | { op: "drop"; from: "a" | "b" } | { op: "star"; on: boolean };

export type FriendStep = { ok: true; outcome: FriendOutcome; ops: FriendOp[] } | { ok: false; reason: FriendFailReason };

export interface FriendLimits {
  maxFriends: number;
  maxOutgoing: number;
  maxIncoming: number;
}

/**
 * blocked = ฝั่งใดฝั่งหนึ่งบล็อกอีกฝั่ง (G11.5) · ขอและตอบรับไม่ได้ ("unavailable" ไม่บอกว่าใครบล็อก) · ปฏิเสธ ยกเลิก ลบ ดาว ยังทำได้
 * ขอซ้ำ = สำเร็จแบบ already-sent ไม่สร้างคำขอใหม่ · อีกฝ่ายขอเรามาก่อน = เป็นเพื่อนทันที
 */
export function decideFriend(action: FriendAction, pair: FriendPair, blocked: boolean, on = true, limits: FriendLimits = FRIENDS): FriendStep {
  const full = (): FriendStep | undefined => {
    if (pair.aFriends >= limits.maxFriends) return { ok: false, reason: "my-list-full" };
    if (pair.bFriends >= limits.maxFriends) return { ok: false, reason: "their-list-full" };
    return undefined;
  };
  switch (action) {
    case "request": {
      if (blocked) return { ok: false, reason: "unavailable" };
      if (pair.linked) return { ok: false, reason: "already-friends" };
      if (pair.aSent) return { ok: true, outcome: "already-sent", ops: [] };
      const cap = full();
      if (cap) return cap;
      if (pair.bSent) return { ok: true, outcome: "friends", ops: [{ op: "drop", from: "b" }, { op: "link" }] };
      if (pair.aOutgoing >= limits.maxOutgoing) return { ok: false, reason: "too-many-requests" };
      if (pair.bIncoming >= limits.maxIncoming) return { ok: false, reason: "their-requests-full" };
      return { ok: true, outcome: "sent", ops: [{ op: "send" }] };
    }
    case "accept": {
      if (!pair.bSent) return { ok: false, reason: pair.linked ? "already-friends" : "no-request" };
      if (blocked) return { ok: false, reason: "unavailable" };
      if (pair.linked) return { ok: true, outcome: "friends", ops: [{ op: "drop", from: "b" }] };
      const cap = full();
      if (cap) return cap;
      const ops: FriendOp[] = [{ op: "drop", from: "b" }];
      if (pair.aSent) ops.push({ op: "drop", from: "a" });
      ops.push({ op: "link" });
      return { ok: true, outcome: "friends", ops };
    }
    case "decline":
      return pair.bSent ? { ok: true, outcome: "declined", ops: [{ op: "drop", from: "b" }] } : { ok: false, reason: "no-request" };
    case "cancel":
      return pair.aSent ? { ok: true, outcome: "cancelled", ops: [{ op: "drop", from: "a" }] } : { ok: false, reason: "no-request" };
    case "remove":
      return pair.linked ? { ok: true, outcome: "removed", ops: [{ op: "unlink" }] } : { ok: false, reason: "not-friends" };
    case "favorite":
      return pair.linked ? { ok: true, outcome: on ? "starred" : "unstarred", ops: [{ op: "star", on }] } : { ok: false, reason: "not-friends" };
  }
}

export const FRIEND_ACTIONS: readonly FriendAction[] = ["request", "accept", "decline", "cancel", "remove", "favorite"];

export function isFriendAction(v: unknown): v is FriendAction {
  return typeof v === "string" && (FRIEND_ACTIONS as readonly string[]).includes(v);
}
