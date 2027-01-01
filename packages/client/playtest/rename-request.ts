// (G1.48) ส่งชื่อใหม่ของตัวละครที่ต้องตั้งชื่อใหม่ (ไม่แตะหน้าเว็บ) · กล่องอยู่ที่ stage-rename.ts
// ข้อตกลงกับเซิร์ฟเวอร์: characters → character.mustRename · rename-character {slot,name} → {ok:true,name,slots} | {ok:false,reason}
import { isNameFailReason, type NameProblem } from "../src/logic/name-check.ts";

export type RenameSeat = { slot: string; character: { name: string; mustRename?: boolean } | null };
export type RenamePost = (path: string, body?: unknown) => Promise<unknown>;

export type RenameOutcome<S> =
  | { kind: "renamed"; slots: S[] }
  | { kind: "problem"; reason: NameProblem }
  | { kind: "failed"; busy?: string };

/**
 * ส่งชื่อใหม่ของช่องหนึ่ง · คำตอบหายหรืออ่านไม่ออก = ถามรายชื่ออีกครั้ง: เซิร์ฟเวอร์อาจเปลี่ยนให้แล้ว (หรือเปลี่ยนจากอีกแท็บ)
 */
export async function sendRename<S extends RenameSeat>(slot: string, name: string, post: RenamePost): Promise<RenameOutcome<S>> {
  let busy: string | undefined;
  try {
    const reply = (await post("rename-character", { slot, name })) as { ok?: unknown; slots?: unknown; reason?: unknown } | null;
    if (reply?.ok === true && Array.isArray(reply.slots)) return { kind: "renamed", slots: reply.slots as S[] };
    if (reply?.ok === false && isNameFailReason(reply.reason)) return { kind: "problem", reason: reply.reason };
  } catch (err) {
    if (err instanceof Error && (err as Error & { status?: number }).status === 429) busy = err.message;
  }
  if (!busy) {
    try {
      const { slots } = (await post("characters")) as { slots: S[] };
      const now = slots.find((s) => s.slot === slot)?.character;
      if (now && !now.mustRename) return { kind: "renamed", slots };
    } catch {
      // ยังติดต่อไม่ได้: ให้ผู้เล่นกดใหม่
    }
  }
  return busy ? { kind: "failed", busy } : { kind: "failed" };
}
