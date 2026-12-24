// (G12.20 แชมป์) เป้าล่าของเควสหลักที่กำลังตาม ให้ AUTO เลือกชนิดนั้นก่อน
// อ่านจากข้อมูลเควสที่ไคลเอนต์มีอยู่แล้ว · เซิร์ฟเวอร์ยังเป็นผู้นับ ตัวนี้แค่บอกว่าควรตีตัวไหนก่อน
import { MAIN_QUEST_DATA, type MainQuestView } from "@upclass/shared/data/main-quests.ts";

export type QuestHunt = { typeId: string; minLevel?: number; maxLevel?: number };

type KillTarget = { mapId?: string; typeId?: string; minLevel?: number; maxLevel?: number; enforceLevelFilter?: boolean };

/** เควสที่รับแล้วและเป้าล่ายังไม่ครบ (บนแมพนี้) = ชนิดและช่วงเลเวลที่นับ · อย่างอื่น = ไม่มีเป้า */
export function questHunt(view: MainQuestView | undefined, mapId: string | undefined): QuestHunt | undefined {
  const o = view?.objective;
  if (!view || view.status !== "active" || !o || o.progress >= o.goal) return undefined;
  const quest = MAIN_QUEST_DATA.find(q => q.id === view.questId);
  const step = quest?.objectives.find(s => s.key === o.key);
  if (!step || step.kind !== "kill" || typeof step.target !== "object" || !step.target) return undefined;
  const t = step.target as KillTarget;
  if (!t.typeId || (t.mapId && mapId && t.mapId !== mapId)) return undefined;
  const hunt: QuestHunt = { typeId: t.typeId };
  if (t.enforceLevelFilter) {
    if (typeof t.minLevel === "number") hunt.minLevel = t.minLevel;
    if (typeof t.maxLevel === "number") hunt.maxLevel = t.maxLevel;
  }
  return hunt;
}

/** มอนตัวนี้นับให้เควสไหม · มอนที่ไม่รู้เลเวล = นับตามชนิด */
export function questCounts(hunt: QuestHunt | undefined, m: { typeId: string; level?: number | undefined }): boolean {
  if (!hunt || m.typeId !== hunt.typeId) return false;
  if (typeof m.level !== "number") return true;
  return (hunt.minLevel === undefined || m.level >= hunt.minLevel) && (hunt.maxLevel === undefined || m.level <= hunt.maxLevel);
}
