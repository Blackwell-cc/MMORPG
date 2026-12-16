// (G10.2 แชมป์ 16 ธ.ค. 2026) บทสอนผู้เล่นใหม่ตาม coord/quest-flow-v110.md (สเปกของ G10.2 ตั้งแต่ 16 ธ.ค. · G10-c6)
// สมัครที่กิลด์ (ยืนยัน ได้ของเริ่มต้นและเงินครั้งเดียว) → สวมของ → ซื้อยา → ออกไปล่าและเก็บของ → กลับเมืองขาย → ส่งเควสที่กิลด์ (จบ ธง A ครั้งเดียว)
// งานปัจจุบันคำนวณจากยอดที่เซิร์ฟเวอร์ยืนยันแล้วชุดเดียว (tutorialObjective คัดลอกตรรกะจาก coord/quest-flow-v110/objective.mjs)
//   หลักชัย 3 ขั้นบันทึกในแถวภารกิจหลัก (สมัคร สวม ส่ง) · ยอดซื้อ ล่า เก็บ ขาย เป็นตัวนับย่อยในตารางภารกิจเดิม กันนับซ้ำด้วยรหัสเหตุการณ์ ไม่เพิ่มตาราง
//   ยอดซื้อสะสมแม้ดื่มแล้ว · ยอดขายไม่ย้อน · ของที่ "มีอยู่" = เยลลี่ในกระเป๋าที่เก็บระหว่างภารกิจและยังไม่ขาย · ออก/เข้าใหม่คำนวณจากยอดล่าสุดและแมพปัจจุบัน
// ภารกิจแรก first-steps (คุยกับเจ้าหน้าที่กิลด์) คงเดิม · คุยหรือปิดหน้าต่างไม่ใช่การสมัคร
// ตัวเลขทั้งหมด (ยา 1 สไลม์ 3 ขาย 1 เงิน 12 ดาบ 1) ค่าทดลอง ยังไม่อนุมัติ อยู่ในตาราง TUTORIAL_GOALS / TUTORIAL_REWARD ที่เดียว
import { ITEM } from "./items.ts";
import { NPC_BY_ID } from "./npcs.ts";
import { TOWN_01 } from "./town-01.ts";
import { MEADOW_01 } from "./maps.ts";
import { SLIME_LEAF } from "./slime.ts";

export const TUTORIAL_QUEST_ID = "guild-journey";
/** ตัวนับย่อย เก็บเป็นภารกิจย่อยในตารางเดิม รหัส `${TUTORIAL_QUEST_ID}.${counter}` (ไม่อยู่ใน QUESTS จึงไม่ส่งในตัวติดตามภารกิจเดิม) */
export type TutorialCounter = "bought" | "defeats" | "picked" | "sold";
export const tutorialCounterId = (counter: TutorialCounter) => `${TUTORIAL_QUEST_ID}.${counter}`;
/** หลักชัยในแถวภารกิจหลัก (progress): 0 ยังไม่สมัคร · 1 สมัครแล้ว · 2 สวมแล้ว · 3 ส่งเควสแล้ว (จบ) */
export const TUTORIAL_MILESTONES = 3;

export type TutorialStepId =
  | "join-guild"
  | "equip-sword"
  | "buy-potion"
  | "go-field"
  | "hunt-slime"
  | "collect-loot"
  | "return-town"
  | "sell-loot"
  | "report-guild";

/** ขั้นที่ผู้เล่นต้องกดยืนยันกับเจ้าหน้าที่กิลด์ (C2S.tutorialConfirm) · ขั้นอื่นผ่านเองเมื่อเซิร์ฟเวอร์เห็นการกระทำจริง */
export type TutorialConfirmStep = "join-guild" | "report-guild";
/** NPC ที่รับยืนยันทั้งสองขั้น */
export const TUTORIAL_CLERK_ID = "guild-clerk";

/**
 * จุดหมายของขั้น สำหรับปุ่มนำทาง (ลูกทีม ง) และตัวติดตาม (ลูกทีม ค) · x, y เป็นพิกเซลโลกของ mapId
 * - npc: เดินไปหา NPC (ถึงแล้วเปิดหน้าต่าง ผู้เล่นตัดสินใจเอง การเดินถึงไม่ทำรายการแทน)
 * - gate: จุดเชื่อมแมพ (ประตู) เดินเข้าวงแล้วเซิร์ฟเวอร์ย้ายห้องตามปกติ
 * - monster: มอนชนิดนี้ในแมพนั้น (ไม่มีพิกัดตายตัว ใช้ตัวที่ใกล้สุดในสถานะห้อง) หยุดก่อนโจมตี
 * - drops: ของชนิดนี้บนพื้นที่เป็นของเรา (ใกล้สุด) ในแมพนั้น
 * - bag: ไม่ต้องเดิน เปิดกระเป๋าแล้วสวมของชิ้นนี้
 */
export type TutorialTarget =
  | { kind: "npc"; mapId: string; npcId: string; x: number; y: number }
  | { kind: "gate"; mapId: string; toMapId: string; linkId: string; x: number; y: number }
  | { kind: "monster"; mapId: string; typeId: string }
  | { kind: "drops"; mapId: string; itemTypeId: string }
  | { kind: "bag"; itemTypeId: string };

const npcTarget = (npcId: string): TutorialTarget => {
  const npc = NPC_BY_ID.get(npcId);
  if (!npc) throw new Error(`บทสอน: ไม่มี NPC ${npcId}`);
  return { kind: "npc", mapId: npc.mapId, npcId, x: npc.x, y: npc.y };
};
const gateTarget = (layout: { id: string; links?: readonly { id: string; x: number; y: number; to: string | null }[] }, linkId: string): TutorialTarget => {
  const link = layout.links?.find((l) => l.id === linkId);
  if (!link?.to) throw new Error(`บทสอน: ไม่มีจุดเชื่อม ${layout.id}/${linkId}`);
  return { kind: "gate", mapId: layout.id, toMapId: link.to, linkId, x: link.x, y: link.y };
};

/** ค่าทดลอง ยังไม่อนุมัติ · เป้าของบทสอนทั้งหมดอยู่ที่นี่ (V110 ใช้ ยา 1 สไลม์ 9 เป็นตัวอย่างทดสอบเท่านั้น) */
export const TUTORIAL_GOALS = { buy: 1, defeat: 3, sell: 1 } as const;
/** ของที่ล่าแล้วเก็บไปขาย (ร้านรับซื้อรับ) */
export const TUTORIAL_LOOT_ITEM = ITEM.slimeJelly;
/** ค่าทดลอง ยังไม่อนุมัติ · ของเริ่มต้นจากกิลด์ ให้ครั้งเดียวในรายการเดียวกับการสมัคร */
export const TUTORIAL_COMPLETION_REWARD = {coins:8, baseExp:30, jobExp:15, items:[{itemTypeId:ITEM.hpPotionS,qty:2}]} as const;
export const TUTORIAL_REWARD = { coins: 12, items: [{ itemTypeId: ITEM.travelerSword, qty: 1 }] } as const;

/** ลำดับงานบนตัวติดตาม (stepIndex) · ออกประตู/กลับเมืองเป็นงานตามตำแหน่ง ไม่บันทึก */
export const TUTORIAL_STEPS: readonly TutorialStepId[] = [
  "join-guild", "equip-sword", "buy-potion", "go-field", "hunt-slime", "collect-loot", "return-town", "sell-loot", "report-guild",
];

export const TUTORIAL_TARGETS: Readonly<Record<TutorialStepId, TutorialTarget>> = {
  "join-guild": npcTarget(TUTORIAL_CLERK_ID),
  "equip-sword": { kind: "bag", itemTypeId: ITEM.travelerSword },
  "buy-potion": npcTarget("potion-seller"),
  "go-field": gateTarget(TOWN_01, "meadow-gate"),
  "hunt-slime": { kind: "monster", mapId: MEADOW_01.id, typeId: SLIME_LEAF.typeId },
  "collect-loot": { kind: "drops", mapId: MEADOW_01.id, itemTypeId: TUTORIAL_LOOT_ITEM },
  "return-town": gateTarget(MEADOW_01, "town-gate"),
  "sell-loot": npcTarget("town-buyer"),
  "report-guild": npcTarget(TUTORIAL_CLERK_ID),
};

export function tutorialStepIndex(id: TutorialStepId): number {
  return TUTORIAL_STEPS.indexOf(id);
}

/** ยาที่นับในยอดซื้อ: ยาทุกชนิด */
export function isTutorialPotion(itemTypeId: string): boolean {
  return itemTypeId.startsWith("potion.");
}

/** ของเริ่มต้นที่ต้องสวม (หลักชัยสวม) */
export function isStarterGear(itemTypeId: string): boolean {
  return TUTORIAL_REWARD.items.some((it) => it.itemTypeId === itemTypeId);
}

/**
 * ยอดที่เซิร์ฟเวอร์ยืนยันแล้วของผู้เล่นหนึ่งคน (เทียบ state ใน objective.mjs)
 * available = เยลลี่ในกระเป๋าที่เก็บระหว่างภารกิจและยังไม่ขาย (ไม่ใช่ยอดเก็บสะสม)
 * where = แมพที่อยู่ตอนนี้ ('town' | 'field') · ระหว่างย้ายห้องไม่คำนวณ
 */
export interface TutorialState {
  accepted: boolean;
  equippedOnce: boolean;
  bought: number;
  defeats: number;
  available: number;
  sold: number;
  reported: boolean;
  where: "town" | "field";
}

export interface TutorialObjective {
  step: TutorialStepId;
  progress: number;
  goal: number;
}

/**
 * งานปัจจุบัน (null = จบแล้ว) · ตรรกะเดียวกับ currentObjective ใน coord/quest-flow-v110/objective.mjs
 * ฟังก์ชันอ่านอย่างเดียว ใช้ยอดชุดเดียวกันได้ผลเดิมเสมอ (เข้าใหม่ = คำนวณใหม่ ไม่มีผลข้างเคียง)
 */
export function tutorialObjective(state: TutorialState, goals: { buy: number; defeat: number; sell: number } = TUTORIAL_GOALS): TutorialObjective | null {
  if (state.reported) return null;
  const { bought, defeats, available, sold, where } = state;
  const objective = (step: TutorialStepId, progress = 0, goal = 1): TutorialObjective => ({ step, progress, goal });
  const town = (step: TutorialStepId, progress?: number, goal?: number) =>
    where === "town" ? objective(step, progress, goal) : objective("return-town");
  if (!state.accepted) return town("join-guild");
  if (!state.equippedOnce) return town("equip-sword");
  if (bought < goals.buy) return town("buy-potion", bought, goals.buy);
  const remaining = Math.max(0, goals.sell - sold);
  if (where === "town" && (defeats < goals.defeat || available < remaining)) return objective("go-field");
  if (defeats < goals.defeat) return objective("hunt-slime", defeats, goals.defeat);
  if (available < remaining) return objective("collect-loot", available, remaining);
  if (remaining > 0) return town("sell-loot", sold, goals.sell);
  return town("report-guild");
}

/**
 * สิ่งที่เกิดขึ้นจริงที่เซิร์ฟเวอร์ยืนยันแล้ว ห้องส่งเข้าบริการบทสอนหลังทำรายการสำเร็จ
 * key = รหัสเหตุการณ์ที่ไม่ซ้ำ กันนับซ้ำเมื่อส่งคำขอเดิมซ้ำหรือต่อใหม่ (ล่า: รหัสรางวัลต่อมอนหนึ่งตัว · เก็บ: รหัสของบนพื้น · ซื้อ/ขาย: requestId ของร้าน)
 */
export type TutorialFact =
  | { kind: "confirm"; step: TutorialConfirmStep }
  | { kind: "equip"; itemTypeId: string }
  | { kind: "buy"; itemTypeId: string; qty: number; key: string }
  | { kind: "kill"; typeId: string; key: string }
  | { kind: "pickup"; itemTypeId: string; qty: number; key: string }
  | { kind: "sell"; itemTypeId: string; qty: number; key: string };
