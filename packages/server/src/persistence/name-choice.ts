// ตัดสินการตั้งชื่อครั้งแรก (G1.2 · แชมป์ 16 ธันวาคม 2026) · ใช้ร่วมกันทั้งตัว SQLite และตัวในหน่วยความจำ ผลจึงตรงกัน
// ลำดับ: ตั้งแล้ว (ชื่อเดิม = สำเร็จ · ชื่ออื่น = already-named) → กติกาข้อความ (rules/player-name.ts) → ชื่อซ้ำกับคนอื่น (taken) → บันทึก
import type { NameFailReason } from "@upclass/shared";
import { normalizePlayerName, playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { newNameProblem } from "../naming/bad-names.ts";

export interface NameNow {
  name: string;
  chosen: boolean;
}

export type NameDecision =
  | { ok: true; name: string; /** true = ต้องเขียนชื่อใหม่ลงตัวละคร · false = ชื่อเดิมอยู่แล้ว */ write: boolean; key: string }
  | { ok: false; reason: NameFailReason; name: string };

/** takenByOther(key) = มีตัวละครอื่นตั้งชื่อนี้แล้ว (เทียบด้วย playerNameKey) */
export function decideName(now: NameNow, requested: unknown, takenByOther: (key: string) => boolean): NameDecision {
  const raw = typeof requested === "string" ? requested : "";
  const key = playerNameKey(raw);
  if (now.chosen) {
    return key === playerNameKey(now.name) ? { ok: true, name: now.name, write: false, key } : { ok: false, reason: "already-named", name: now.name };
  }
  const problem = newNameProblem(raw);
  if (problem) return { ok: false, reason: problem, name: now.name };
  if (takenByOther(key)) return { ok: false, reason: "taken", name: now.name };
  return { ok: true, name: normalizePlayerName(raw), write: true, key };
}
