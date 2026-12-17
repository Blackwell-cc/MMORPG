// ภารกิจ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// ความคืบหน้าเก็บถาวรในฐานข้อมูล (ตาราง quest_progress) เซิร์ฟเวอร์เป็นผู้นับ
// เหตุการณ์เดียวกันนับได้ครั้งเดียวต่อภารกิจ (เช่น คุยกับ NPC ตัวเดิมซ้ำไม่นับเพิ่ม) และไม่เกิน goal
// ยังไม่มีรางวัล: ตัวเลขรางวัลต้องให้เจ้าของตัดสินก่อน

import { npcInSentence } from "./npc-names.ts";

export interface QuestDef {
  id: string;
  title: string;
  /** สิ่งที่ต้องทำ แสดงต่อท้ายชื่อ เช่น "ก้าวแรกของนักผจญภัย · คุยกับมีนา เจ้าหน้าที่กิลด์ 0/1" */
  objective: string;
  goal: number;
  /** อะไรนับความคืบหน้า ตอนนี้มีแบบเดียว: คุยกับ NPC */
  trigger: { kind: "talk"; npcId: string };
}

export const FIRST_STEPS_QUEST: QuestDef = {
  id: "first-steps",
  title: "ก้าวแรกของนักผจญภัย",
  objective: `คุยกับ${npcInSentence("guild-clerk")}`,
  goal: 1,
  trigger: { kind: "talk", npcId: "guild-clerk" },
};

/** ภารกิจที่ผู้เล่นทุกคนมีตั้งแต่เริ่ม เรียงตามลำดับที่แสดง */
export const QUESTS: readonly QuestDef[] = [FIRST_STEPS_QUEST];

export function questsForTalk(npcId: string): QuestDef[] {
  return QUESTS.filter((q) => q.trigger.kind === "talk" && q.trigger.npcId === npcId);
}

/** รหัสเหตุการณ์ของการคุย ใช้กันนับซ้ำ */
export function talkEventId(npcId: string): string {
  return `talk:${npcId}`;
}
