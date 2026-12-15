// (G10.2 แชมป์ 16 ธ.ค. 2026) บทสอนต่อกันตามลำดับที่เจ้าของเปลี่ยน G10-c1 / V109b (coord/visual-handoff-v109b.md) 9 ขั้น
// สมัครที่กิลด์ (ได้ดาบและเงิน) → สวมดาบ → ซื้อยา → ออกประตูไปทุ่ง → ล่าสไลม์ → เก็บของ → กลับหมู่บ้าน → ขายของ → ส่งเควสที่กิลด์ (จบ ธง A)
// ชื่อขั้นและรูปจุดหมายตามที่ลูกทีม ค เสนอใน playtest-contract (G10.12) · ข้อความบนจอเป็นของเครื่องผู้เล่น
// เซิร์ฟเวอร์ตัดสินทุกขั้น: นับเฉพาะขั้นปัจจุบันตามลำดับ · ทำก่อนถึงขั้นไม่นับ · รางวัลให้ครั้งเดียวในรายการเดียวกับการเลื่อนขั้น
// บันทึกในตารางภารกิจเดิม (quest_progress: progress = จำนวนขั้นที่ผ่าน, goal = จำนวนขั้น · quest_events กันนับซ้ำ) ไม่เพิ่มตาราง
// ภารกิจแรก first-steps (คุยกับเจ้าหน้าที่กิลด์) คงเดิมทุกอย่าง · บทสอนนี้เป็นภารกิจแยก
// V109c (หัวหน้าส่งต่อ 16 ธ.ค.): เก็บเยลลี่ระหว่างล่าได้ ล่าครบแล้วมีเยลลี่ = ผ่านขั้นเก็บของทันที · บอกยอดของขั้นที่เพิ่งผ่าน (passed)
// ตัวเลขทั้งหมด (เงิน 12 ดาบ 1 สไลม์ 3 เยลลี่ 1) ค่าทดลอง ยังไม่อนุมัติ · V109c ใช้สไลม์ 9 เป็นตัวอย่างพรีวิว ยังไม่เปลี่ยน
import { ITEM } from "./items.ts";
import { NPC_BY_ID } from "./npcs.ts";
import { TOWN_01 } from "./town-01.ts";
import { MEADOW_01 } from "./maps.ts";
import { SLIME_LEAF } from "./slime.ts";

export const TUTORIAL_QUEST_ID = "guild-journey";
/** ตัวนับย่อยของขั้นที่ต้องทำหลายครั้ง เก็บเป็นภารกิจย่อยในตารางเดิม รหัส `${TUTORIAL_QUEST_ID}.${stepId}` */
export const tutorialCounterId = (stepId: TutorialStepId) => `${TUTORIAL_QUEST_ID}.${stepId}`;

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

export interface TutorialStepDef {
  id: TutorialStepId;
  /** ต้องทำกี่ครั้ง (มากกว่า 1 ใช้ตัวนับย่อย tutorialCounterId) */
  goal: number;
  target: TutorialTarget;
}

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

/** ค่าทดลอง ยังไม่อนุมัติ · จำนวนสไลม์ที่ต้องล่า (V109b ใช้ 3) */
export const TUTORIAL_SLIME_COUNT = 3;
/** ค่าทดลอง ยังไม่อนุมัติ · จำนวนครั้งที่เก็บเยลลี่ (1 กันค้าง: สไลม์ไม่ได้ดรอปเยลลี่ทุกตัว) */
export const TUTORIAL_LOOT_COUNT = 1;
/** ของที่ต้องเก็บ (ร้านรับซื้อรับ) */
export const TUTORIAL_LOOT_ITEM = ITEM.slimeJelly;

export const TUTORIAL_STEPS: readonly TutorialStepDef[] = [
  { id: "join-guild", goal: 1, target: npcTarget(TUTORIAL_CLERK_ID) },
  { id: "equip-sword", goal: 1, target: { kind: "bag", itemTypeId: ITEM.travelerSword } },
  { id: "buy-potion", goal: 1, target: npcTarget("potion-seller") },
  { id: "go-field", goal: 1, target: gateTarget(TOWN_01, "meadow-gate") },
  { id: "hunt-slime", goal: TUTORIAL_SLIME_COUNT, target: { kind: "monster", mapId: MEADOW_01.id, typeId: SLIME_LEAF.typeId } },
  { id: "collect-loot", goal: TUTORIAL_LOOT_COUNT, target: { kind: "drops", mapId: MEADOW_01.id, itemTypeId: TUTORIAL_LOOT_ITEM } },
  { id: "return-town", goal: 1, target: gateTarget(MEADOW_01, "town-gate") },
  { id: "sell-loot", goal: 1, target: npcTarget("town-buyer") },
  { id: "report-guild", goal: 1, target: npcTarget(TUTORIAL_CLERK_ID) },
];

/** รางวัลของขั้น (ให้ตอนผ่านขั้นนั้น ครั้งเดียว) · ค่าทดลอง ยังไม่อนุมัติ · V109b: สมัครแล้วได้ดาบนักเดินทางและเงินพอซื้อยาขวดเล็ก 1 ขวด */
export const TUTORIAL_REWARDS: Partial<Record<TutorialStepId, { coins: number; items: readonly { itemTypeId: string; qty: number }[] }>> = {
  "join-guild": { coins: 12, items: [{ itemTypeId: ITEM.travelerSword, qty: 1 }] },
};

export function tutorialStepIndex(id: TutorialStepId): number {
  return TUTORIAL_STEPS.findIndex((s) => s.id === id);
}

/** ยาที่นับในขั้นซื้อยา: ยาทุกชนิดในร้านแม่ค้าน้ำยา */
export function isTutorialPotion(itemTypeId: string): boolean {
  return itemTypeId.startsWith("potion.");
}

/**
 * สิ่งที่เกิดขึ้นจริงที่เซิร์ฟเวอร์ยืนยันแล้ว ห้องส่งเข้าบริการบทสอนหลังทำรายการสำเร็จ
 * key = รหัสเหตุการณ์ที่ไม่ซ้ำ ใช้กันนับซ้ำของขั้นที่นับหลายครั้ง (การล่า: รหัสรางวัลต่อมอนหนึ่งตัว · การเก็บ: รหัสของบนพื้น)
 */
export type TutorialFact =
  | { kind: "confirm"; step: TutorialConfirmStep }
  | { kind: "equip"; itemTypeId: string }
  | { kind: "buy"; itemTypeId: string; qty: number }
  | { kind: "enter-map"; mapId: string }
  | { kind: "kill"; typeId: string; key: string }
  | { kind: "pickup"; itemTypeId: string; key: string }
  | { kind: "sell"; qty: number };

/** ข้อเท็จจริงนี้นับให้ขั้น step หรือไม่ */
export function factCountsFor(step: TutorialStepDef, fact: TutorialFact): boolean {
  switch (step.id) {
    case "join-guild":
    case "report-guild":
      return fact.kind === "confirm" && fact.step === step.id;
    case "equip-sword":
      return fact.kind === "equip" && fact.itemTypeId === ITEM.travelerSword;
    case "buy-potion":
      return fact.kind === "buy" && isTutorialPotion(fact.itemTypeId);
    case "go-field":
      return fact.kind === "enter-map" && fact.mapId === MEADOW_01.id;
    case "hunt-slime":
      return fact.kind === "kill" && fact.typeId === SLIME_LEAF.typeId;
    case "collect-loot":
      return fact.kind === "pickup" && fact.itemTypeId === TUTORIAL_LOOT_ITEM;
    case "return-town":
      return fact.kind === "enter-map" && fact.mapId === TOWN_01.id;
    case "sell-loot":
      return fact.kind === "sell";
  }
}

/** ขั้นที่ใช้ตัวนับย่อย (tutorialCounterId) กันนับซ้ำด้วย key: ขั้นทำหลายครั้ง และขั้นเก็บของ (นับล่วงหน้าได้ระหว่างล่า) */
export function stepUsesCounter(step: TutorialStepDef): boolean {
  return step.goal > 1 || step.id === "collect-loot";
}

/**
 * นับล่วงหน้าให้ขั้นถัดไป (V109c): ระหว่างขั้นล่า การเก็บเยลลี่นับเข้าตัวนับของขั้นเก็บของ
 * เมื่อล่าครบแล้วตัวนับเก็บของครบด้วย ขั้นเก็บของผ่านทันที ไม่ต้องหาของตกใหม่
 */
export function earlyCountFor(step: TutorialStepDef, fact: TutorialFact): TutorialStepId | undefined {
  if (step.id === "hunt-slime" && fact.kind === "pickup" && fact.itemTypeId === TUTORIAL_LOOT_ITEM) return "collect-loot";
  return undefined;
}

/** รหัสกันนับซ้ำของข้อเท็จจริงในขั้นที่นับหลายครั้ง (ไม่มี = นับหลายครั้งไม่ได้) */
export function factKey(fact: TutorialFact): string | undefined {
  return fact.kind === "kill" || fact.kind === "pickup" ? fact.key : undefined;
}
