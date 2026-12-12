// ตรวจข้อความจากเครื่องผู้เล่นในเมือง ไม่เชื่อข้อมูลที่ส่งมา · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)

import type { InteractMessage } from "@upclass/shared";

const ID_MAX = 64;
const isId = (v: unknown): v is string => typeof v === "string" && v.length >= 1 && v.length <= ID_MAX;

export function parseInteract(msg: unknown): InteractMessage | null {
  if (typeof msg !== "object" || msg === null) return null;
  const { requestId, targetId } = msg as Record<string, unknown>;
  if (!isId(requestId) || !isId(targetId)) return null;
  return { requestId, targetId };
}

export function requestIdOf(raw: unknown): string | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const id = (raw as { requestId?: unknown }).requestId;
  return typeof id === "string" ? id.slice(0, ID_MAX) : undefined;
}
