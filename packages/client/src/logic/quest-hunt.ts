// (G12.20 แชมป์) เป้าล่าของเควสหลักที่กำลังตาม ให้ AUTO เลือกชนิดนั้นก่อน
// อ่านจากข้อมูลเควสที่ไคลเอนต์มีอยู่แล้ว · เซิร์ฟเวอร์ยังเป็นผู้นับ ตัวนี้แค่บอกว่าควรตีตัวไหนก่อน
import {CLASS_POWER_ID,CLASS_POWER_TARGET} from "@upclass/shared/data/class-power-quest.ts";
import { MAIN_QUEST_DATA, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import type { TutorialEvent } from "../net/tutorial-protocol.ts";

/**
 * typeIds (G12.31) = เควสภูมิภาคที่นับหลายชนิดย่อยตามเลเวล (ชุดเดียวกับที่เซิร์ฟเวอร์นับ) · ไม่มี = นับ typeId ชนิดเดียว
 * questId (G12.31) = เควสของเป้านี้ ใช้บอกผู้เล่นตอนล่าครบ · บทสอนไม่มี (มีข้อความของตัวเองอยู่แล้ว)
 */
export type QuestHunt = { typeId: string; typeIds?: readonly string[]; minLevel?: number; maxLevel?: number; questId?: string };

type KillTarget = { mapId?: string; typeId?: string; typeIds?: readonly string[]; minLevel?: number; maxLevel?: number; enforceLevelFilter?: boolean };

/** เควสที่รับแล้วและเป้าล่ายังไม่ครบ (บนแมพนี้) = ชนิดและช่วงเลเวลที่นับ · อย่างอื่น = ไม่มีเป้า */
export function questHunt(view: MainQuestView | undefined, mapId: string | undefined): QuestHunt | undefined {
  const o = view?.objective;
  if (!view || view.status !== "active" || !o || o.progress >= o.goal) return undefined;
  if(view.questId===CLASS_POWER_ID&&o.key==="hunt"&&mapId===CLASS_POWER_TARGET.mapId)return {typeId:CLASS_POWER_TARGET.typeId,minLevel:CLASS_POWER_TARGET.minLevel,maxLevel:CLASS_POWER_TARGET.maxLevel,questId:CLASS_POWER_ID};
  const quest = MAIN_QUEST_DATA.find(q => q.id === view.questId);
  const step = quest?.objectives.find(s => s.key === o.key);
  if (!step || step.kind !== "kill" || typeof step.target !== "object" || !step.target) return undefined;
  const t = step.target as KillTarget;
  if (!t.typeId || (t.mapId && mapId && t.mapId !== mapId)) return undefined;
  const hunt: QuestHunt = { typeId: t.typeId, questId: view.questId };
  if (t.typeIds?.length) hunt.typeIds = t.typeIds;
  if (t.enforceLevelFilter) {
    if (typeof t.minLevel === "number") hunt.minLevel = t.minLevel;
    if (typeof t.maxLevel === "number") hunt.maxLevel = t.maxLevel;
  }
  return hunt;
}

/** (G12.31) เควสฝึกล่าสไลม์ของมีนา (บทสอน): ขั้นล่ามอนบนแมพนี้ · ขั้นอื่น (เดิน เก็บของ ขาย ส่ง) = ไม่มีเป้า */
export function tutorialHunt(e: TutorialEvent | undefined, mapId: string | undefined): QuestHunt | undefined {
  return e?.step === "hunt-slime" && e.target?.kind === "monster" && e.target.mapId === mapId ? { typeId: e.target.typeId } : undefined;
}

/** (G12.31) ถามเมื่อแมพนี้ไม่มีเป้าล่าของเควสนี้แล้ว: ไปส่งได้ (submit) หรือมีขั้นต่อไป (next) · เปลี่ยนไปตามเควสอื่น หรือห้องยังไม่ส่งขั้นใหม่ = undefined */
export function afterHunt(view: MainQuestView | undefined, questId: string): "submit" | "next" | undefined {
  if (!view || view.questId !== questId || (view.status !== "active" && view.status !== "ready")) return undefined;
  if (view.canSubmit) return "submit";
  const o = view.objective;
  return o && o.progress < o.goal ? "next" : undefined;
}

/** มอนตัวนี้นับให้เควสไหม · มอนที่ไม่รู้เลเวล = นับตามชนิด */
export function questCounts(hunt: QuestHunt | undefined, m: { typeId: string; level?: number | undefined }): boolean {
  if (!hunt || !(hunt.typeIds ? hunt.typeIds.includes(m.typeId) : m.typeId === hunt.typeId)) return false;
  if (typeof m.level !== "number") return true;
  return (hunt.minLevel === undefined || m.level >= hunt.minLevel) && (hunt.maxLevel === undefined || m.level <= hunt.maxLevel);
}
