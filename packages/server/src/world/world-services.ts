// ทางเรียกแมพล่าสุดและภารกิจจากห้องแมพ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)

import type { QuestEvent, WorldStore } from "@upclass/shared";
import { QUESTS } from "@upclass/shared/data/quests.ts";
import { getServices } from "../services.ts";
import { createMemoryWorldStore } from "./memory-world-store.ts";

let fallback: WorldStore | null = null;

/** ช่อง world ของบริการ ถ้าไม่มีใช้ตัวในหน่วยความจำตัวเดียวของทั้งเซิร์ฟเวอร์ */
export function worldStore(): WorldStore {
  const services = getServices();
  if (services.world) return services.world;
  fallback ??= createMemoryWorldStore();
  return fallback;
}

/** ทดสอบเท่านั้น: ล้างตัวในหน่วยความจำ */
export function resetMemoryWorldStore(): void {
  fallback = null;
}

/** จดแมพล่าสุดเมื่อผู้เล่นเข้าห้องแมพ ล้มเหลวแล้วแค่บันทึก log (ไม่ขวางการเล่น) */
export async function recordArrival(playerId: string, mapId: string): Promise<void> {
  try {
    await worldStore().setLastMap(playerId, mapId);
  } catch (err) {
    console.error(`[world] จดแมพล่าสุดของ ${playerId} ไม่สำเร็จ`, err);
  }
}

/** ความคืบหน้าภารกิจทุกรายการใน QUESTS (ที่ยังไม่เริ่มเป็น 0) เรียงตาม QUESTS */
export async function questSnapshot(playerId: string): Promise<QuestEvent> {
  const saved = new Map((await worldStore().getQuests(playerId)).map((q) => [q.questId, q]));
  return {
    quests: QUESTS.map(
      (def) => saved.get(def.id) ?? { questId: def.id, progress: 0, goal: def.goal, completed: false },
    ),
  };
}
