// ตัดสินการตั้งชื่อครั้งแรก (G1.2 · แชมป์ 16 ธันวาคม 2026) · ใช้ร่วมกันทั้งตัว SQLite และตัวในหน่วยความจำ ผลจึงตรงกัน
// ลำดับ: ตั้งแล้ว (ชื่อเดิม = สำเร็จ · ชื่ออื่น = already-named) → กติกาข้อความ (rules/player-name.ts) → ชื่อซ้ำกับคนอื่น (taken) → บันทึก
import type { NameFailReason, RemakeCharacterMessage, RemakeFailReason } from "@upclass/shared";
import { legacyLook, type AvatarJob } from "@upclass/shared/avatar.ts";
import { REMAKE_CARD_HAIRSTYLE } from "@upclass/shared/data/remake-card.ts";
import { encodeAppearance, isAppearance } from "@upclass/shared/rules/appearance.ts";
import { normalizePlayerName, playerNameKey, playerNameLookKey } from "@upclass/shared/rules/player-name.ts";
import { newNameProblem } from "../naming/bad-names.ts";

export interface NameNow {
  name: string;
  chosen: boolean;
}

/** กติกาของชื่อใหม่ · ตัว SQLite ส่งตัวที่รู้จักคำที่ทีมงานสอน (naming/name-memory.ts) */
export type NameRule = (raw: string) => NameFailReason | undefined;

export type NameDecision =
  | { ok: true; name: string; /** true = ต้องเขียนชื่อใหม่ลงตัวละคร · false = ชื่อเดิมอยู่แล้ว */ write: boolean; key: string }
  | { ok: false; reason: NameFailReason; name: string };

/** takenByOther(key) = มีตัวละครอื่นตั้งชื่อนี้แล้ว (เทียบด้วย playerNameKey) */
export function decideName(now: NameNow, requested: unknown, takenByOther: (key: string) => boolean, ruleOf: NameRule = newNameProblem): NameDecision {
  const raw = typeof requested === "string" ? requested : "";
  const key = playerNameKey(raw);
  if (now.chosen) {
    return key === playerNameKey(now.name) ? { ok: true, name: now.name, write: false, key } : { ok: false, reason: "already-named", name: now.name };
  }
  const problem = ruleOf(raw);
  if (problem) return { ok: false, reason: problem, name: now.name };
  if (takenByOther(key)) return { ok: false, reason: "taken", name: now.name };
  return { ok: true, name: normalizePlayerName(raw), write: true, key };
}

/**
 * (G1.48) ตั้งชื่อใหม่แทนชื่อที่ไม่เหมาะสม ไม่ใช้การ์ด · unfit = ชื่อปัจจุบันต้องตั้งใหม่ · takenByOther(name) = nameLooksTaken
 * ชื่อปัจจุบันใช้ได้อยู่แล้ว: ส่งชื่อเดิมซ้ำ = สำเร็จ (คำตอบรอบก่อนหายกลางทาง) ชื่ออื่น = already-named
 */
export function decideRename(now: string, requested: string, unfit: NameRule | ((raw: string) => boolean), takenByOther: (name: string) => boolean, ruleOf: NameRule): NameDecision {
  const key = playerNameKey(requested);
  if (!unfit(now)) return key === playerNameKey(now) ? { ok: true, name: now, write: false, key } : { ok: false, reason: "already-named", name: now };
  const problem = ruleOf(requested);
  if (problem) return { ok: false, reason: problem, name: now };
  if (takenByOther(requested)) return { ok: false, reason: "taken", name: now };
  return { ok: true, name: normalizePlayerName(requested), write: true, key };
}

/** (G1.41) การ์ดเปลี่ยนชื่อและสีผม: ใช้ร่วมกันทั้งตัว SQLite และตัวในหน่วยความจำ */
export interface RemakeNow {
  name: string;
  /** หน้าตาที่บันทึกไว้ (ไม่มี = ตัวละครเก่า เกมแสดงตาม legacyLook) */
  look?: string;
  job: AvatarJob;
}

export type RemakeDecision =
  | { ok: true; name: string; key: string; look?: string }
  | { ok: false; reason: RemakeFailReason };

/** (G1.36) ชื่อของคนอื่นที่ซ้ำหรือมองแล้วเหมือนกัน · กติกาเดียวกับหน้าสร้างตัวละคร (auth/character-entry.ts) */
export function nameLooksTaken(name: string, others: Iterable<string>): boolean {
  const key = playerNameKey(name);
  const look = playerNameLookKey(name);
  for (const other of others) if (playerNameKey(other) === key || playerNameLookKey(other) === look) return true;
  return false;
}

/** takenByOther(name) = nameLooksTaken กับชื่อของตัวละครอื่น
 * ชื่อเดิม = ไม่ตรวจกติกาซ้ำ (ชื่อที่ตั้งก่อนมีกติกาใหม่ยังเปลี่ยนสีผมได้) · hairstyle ปิด = คงทรงเดิมเสมอ */
export function decideRemake(
  now: RemakeNow,
  asked: Pick<RemakeCharacterMessage, "name" | "dye" | "style">,
  takenByOther: (name: string) => boolean,
  hairstyle: boolean = REMAKE_CARD_HAIRSTYLE,
  ruleOf: (raw: string) => Exclude<NameFailReason, "already-named"> | undefined = newNameProblem,
): RemakeDecision {
  const saved = isAppearance(now.look) ? now.look : undefined;
  const [style, dye, skin] = (saved ?? legacyLook(now.job)).split(":") as [string, string, string];
  const wanted = hairstyle ? asked.style : undefined;
  const next = wanted ?? style;
  if (next[0] !== style[0]) return { ok: false, reason: "bad-style" };
  // ตัวละครเก่าเปลี่ยนแค่ชื่อ: ไม่เขียนหน้าให้ ภาพในเกมจะได้เหมือนเดิม
  const look = !saved && wanted === undefined && asked.dye === undefined ? undefined : encodeAppearance({ style: next, dye: asked.dye ?? Number(dye), skin: Number(skin) });
  const name = normalizePlayerName(asked.name);
  if (name !== now.name) {
    const problem = ruleOf(asked.name);
    if (problem) return { ok: false, reason: problem };
    if (takenByOther(name)) return { ok: false, reason: "taken" };
  } else if (look === saved) return { ok: false, reason: "no-change" };
  return { ok: true, name, key: playerNameKey(name), ...(look && { look }) };
}
