// (G7.30 แชมป์ 22 ธ.ค. 2026) ที่มาของไอเทมที่ไม่ใช่ดรอปมอน อ่านจากตารางเดียวกับที่เซิร์ฟเวอร์ให้ของจริง
// ดรอปมอนอยู่ที่ client logic/bag-v88.ts itemSources (MONSTER_TYPES ตัวเดียวกับที่ห้องสุ่มดรอป)
// - ร้าน: SHOP_STOCK (server items/item-service.ts buy และ buyCart อ่านผ่าน buyPriceOf / shopStockOf)
// - โต๊ะทำของ: WORKSHOP ที่ WORKSHOP_NPC (item-service runBrew และ TownRoom answerBrew)
// - ดาบโล่เริ่มต้น: STARTER_ARMS (persistence/sqlite-backend.ts #starterArms ตอนเข้าเกมในโหมด Novice)
// - ยาเริ่มเกม: STARTER_POTIONS (persistence/sqlite-backend.ts #starterPotions ตอนเข้าเกมในโหมด Novice ครั้งเดียว)
// - ใบวาปกลับเมือง: STARTER_SCROLLS (persistence/sqlite-backend.ts #starterScrolls ตอนเข้าเกม ครั้งเดียวต่อตัวละคร)
// - อาวุธตอนเปลี่ยนอาชีพ: CLASS_ARMS (persistence/sqlite-backend.ts #classArm ตัวที่เปลี่ยนอาชีพก่อน G7.120)
// - ชุดตอนเปลี่ยนอาชีพ: CLASS_KITS (persistence/sqlite-backend.ts #giveClassKit · G7.120 อาวุธ มือรอง เสื้อ กางเกง) และหมวก CLASS_KIT_HATS · ตัวที่เปลี่ยนก่อนหน้านั้นได้ลงกระเป๋าตอนเข้าเกม (#lateClassKit G7.122)
// - รายงานตัวที่กิลด์ (จบบทสอน): TUTORIAL_COMPLETION_REWARD (tutorial/tutorial-service.ts step:report-guild)
// - เควสหลัก: MAIN_QUEST_DATA reward.items (main-quest/main-quest-service.ts submit)
// ไม่นับ: ชุดเริ่มเล่นทดสอบ (playtest.ts เฉพาะเครื่องทดสอบ) ซื้อคืน คลัง และของที่ย้ายจากเซฟเก่า (เป็นของเดิมของผู้เล่น)
import { CLASS_ARMS, CLASS_KIT_HATS, CLASS_KITS, STARTER_ARMS, STARTER_POTIONS, STARTER_SCROLLS } from "./items.ts";
import { SHOP_STOCK } from "./shop.ts";
import { WORKSHOP, WORKSHOP_NPC } from "./workshop.ts";
import { TUTORIAL_COMPLETION_REWARD } from "./tutorial.ts";
import { MAIN_QUEST_DATA } from "./main-quests.ts";

export type ItemOrigin =
  | { kind: "starter" }
  | { kind: "class-change" }
  | { kind: "shop"; npcId: string }
  | { kind: "workshop"; npcId: string }
  | { kind: "guild-report" }
  | { kind: "main-quest"; questId: string; title: string };

interface QuestReward { id: string; title: string; reward?: { items?: readonly { itemTypeId: string }[] } }

/** ทุกทางที่ไม่ใช่ดรอปมอน ตามลำดับที่แผงแสดง · ไม่มีทาง = [] */
export function itemOrigins(itemTypeId: string): ItemOrigin[] {
  const out: ItemOrigin[] = [];
  if (STARTER_ARMS.some(([, id]) => id === itemTypeId)) out.push({ kind: "starter" });
  if ([...Object.values(CLASS_ARMS), ...Object.values(CLASS_KIT_HATS)].includes(itemTypeId) || Object.values(CLASS_KITS).some((kit) => kit.some(([, id]) => id === itemTypeId))) {
    out.push({ kind: "class-change" });
  }
  for (const [npcId, stock] of Object.entries(SHOP_STOCK)) {
    if (stock.some((line) => line.itemTypeId === itemTypeId)) out.push({ kind: "shop", npcId });
  }
  if (WORKSHOP.some((r) => r.itemTypeId === itemTypeId)) out.push({ kind: "workshop", npcId: WORKSHOP_NPC });
  if ([...STARTER_POTIONS, ...STARTER_SCROLLS].some(([id]) => id === itemTypeId)) out.push({ kind: "starter" }); // ได้ครั้งเดียว จึงอยู่หลังร้าน
  if (TUTORIAL_COMPLETION_REWARD.items.some((it) => it.itemTypeId === itemTypeId)) out.push({ kind: "guild-report" });
  for (const q of MAIN_QUEST_DATA as readonly QuestReward[]) {
    if (q.reward?.items?.some((it) => it.itemTypeId === itemTypeId)) out.push({ kind: "main-quest", questId: q.id, title: q.title });
  }
  return out;
}
