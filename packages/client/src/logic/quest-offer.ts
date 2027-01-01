import { regionalQuestNpc } from "@upclass/shared/data/regional-quest-npcs.ts";
import { POTION_SHOP_INTRO_TITLE } from "@upclass/shared/data/tutorial.ts";
import { MAIN_QUEST_DATA, MAIN_QUEST_GOALS, mainQuestPoint, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { mainQuestReward } from "@upclass/shared/data/quest-pace.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { MONSTER_TYPES, SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { TUTORIAL_GOALS, TUTORIAL_LOOT_ITEM, TUTORIAL_COMPLETION_REWARD } from "@upclass/shared/data/tutorial.ts";
import { TUTORIAL_QUEST_TITLE } from "./tutorial.ts";
import {CLASS_POWER_ID,CLASS_POWER_QUEST,CLASS_POWER_POINTS,CLASS_POWER_TARGET} from "@upclass/shared/data/class-power-quest.ts";
import {FORGE_TUTORIAL_ID,FORGE_TUTORIAL_QUEST} from "@upclass/shared/data/forge-tutorial.ts";
import {FORGE_L10_ORES,FORGE_L10_COMMON} from "@upclass/shared/data/forge-materials.ts";

export type GoalIcon = { monster: string } | { item: string } | "talk" | "inspect";
export interface QuestGoal {
  icon: GoalIcon;
  title: string;
  location: string;
  count: string;
}
export interface QuestOffer {
  title: string;
  category: string;
  level: string;
  recipient: string;
  goals: QuestGoal[];
  /** (G10.67) ไม่มี = เควสนี้ไม่ให้รางวัล (เลือกเส้นทางอาชีพ) การ์ดไม่แสดงหมวดรางวัล */
  reward?: {
    baseExp: number;
    jobExp: number;
    coins: number;
    items: readonly { itemTypeId: string; qty: number }[];
  };
}
export interface TalkAction {
  label: string;
  offer?: QuestOffer;
  onPress: () => void;
}

/**
 * (แชมป์ G10.61) ปุ่มหลักของการ์ดรายละเอียดเควส: ปุ่มคุยใช้คำสั้น "เควส" (เปิดการ์ด) แต่ปุ่มบนการ์ดบอกสิ่งที่จะเกิดจริง
 * ส่งเควส = "ส่งเควส" · อย่างอื่นทั้งหมดเป็นการรับ = "รับเควส"
 */
export function offerButtonLabel(talkLabel: string): string {
  return talkLabel === "ส่งเควส" ? "ส่งเควส" : "รับเควส";
}

export const POTION_SHOP_INTRO_OFFER: QuestOffer = {
  title: POTION_SHOP_INTRO_TITLE, category: "เควสฝึกเล่น", level: "1", recipient: "พริม",
  goals: [{ icon: "talk", title: "คุยกับพริมและเปิดร้านยา", location: "ร้านยาของพริม · ตลาดกลาง", count: "1 ครั้ง" }],
};

export const FIRST_HUNT: QuestOffer = {
  title: TUTORIAL_QUEST_TITLE,
  category: "เควสฝึกเล่น",
  level: "1",
  recipient: "มีนา",
  goals: [
    { icon: { monster: SLIME_LEAF.typeId }, title: "กำจัด" + SLIME_LEAF.name, location: "ทุ่งใบอ่อน", count: TUTORIAL_GOALS.defeat + " ตัว" },
    { icon: { item: TUTORIAL_LOOT_ITEM }, title: "เก็บ" + ITEM_TYPES[TUTORIAL_LOOT_ITEM]!.name + "ไปขายให้โทบี้", location: "เก็บจากสไลม์ใบไม้ · ขายที่ตลาดกลาง", count: TUTORIAL_GOALS.sell + " ชิ้น" },
  ],
  reward: TUTORIAL_COMPLETION_REWARD,
};

/** Complete counts are presentation of the server report-guild step only. */
export function firstHuntOffer(ready: boolean): QuestOffer {
  return ready ? { ...FIRST_HUNT, goals: FIRST_HUNT.goals.map(goal => ({ ...goal, count: goal.count.replace(/^(\d+)/, "$1 / $1") })) } : FIRST_HUNT;
}

/** (G10.79) ขั้นถัดไปของเควสหลักในประโยคเดียว (หน้า "ไปต่อ" หลังรับเควสหรือยืนยันการตรวจ) */
export function storyNext(v: MainQuestView): string {
  const npc = v.npc.label.split(" · ")[0]!;
  if (v.canAccept) return `รับเควส "${v.title}" กับ${npc}`;
  if (v.canSubmit) return "กลับไปส่งเควสกับ" + npc;
  if(v.questId===CLASS_POWER_ID)return v.objective?.label??v.title;
  const at = MAIN_QUEST_DATA.find(q => q.id === v.questId)?.objectives.findIndex(o => o.key === v.objective?.key) ?? -1;
  const goal = storyOffer(v.questId)?.goals[at];
  if (!goal) return v.objective?.label ?? v.title;
  return typeof goal.icon === "object" ? `${goal.title} ${goal.count}` : goal.title;
}

export function storyOffer(id: string): QuestOffer | undefined {
  if(id===CLASS_POWER_ID)return {title:CLASS_POWER_QUEST.title,category:"เควสฝึกเล่น · หลังเปลี่ยนอาชีพ",level:"10–12",recipient:CLASS_POWER_POINTS["class-power-trainer"].label,goals:[
    {icon:"talk",title:"เรียนสกิลโจมตีประจำอาชีพ",location:"หน้าสกิล · ให้ครูนาเดียตรวจ",count:"1 ท่า"},
    {icon:"inspect",title:"ใช้สกิลโจมตีให้โดนหุ่นฝึก",location:"ลานฝึกนาเดีย · หุ่นวัดดาเมจ",count:"1 ครั้ง"},
    {icon:{monster:"goblin.rookie"},title:"กำจัดกอบลินฝึกหัด",location:"ทุ่งใบอ่อน · Lv. 8–10",count:`${CLASS_POWER_TARGET.quantity} ตัว`}],reward:mainQuestReward(CLASS_POWER_QUEST)};
  if(id===FORGE_TUTORIAL_ID)return {title:FORGE_TUTORIAL_QUEST.title,category:"เควสฝึกเล่น · หลังเปลี่ยนอาชีพ",level:"10+",recipient:mainQuestPoint("smith").label,
    goals:[{icon:{item:FORGE_L10_ORES[0]},title:"เตรียมแร่ถ้ำผลึก ใช้สองชนิดปนกันได้",location:"ด้วงมอสแร่หรือปูจีโอด · ถ้ำผลึก",count:"1 ชิ้น"},
      {icon:{item:FORGE_L10_COMMON[0]},title:"เตรียมวัสดุเสริมช่วง Lv.10 ใช้ปนกันได้",location:"ป่าโพรงไม้ ถ้ำผลึก หรือทุ่งกระดิ่งเกสร",count:"8 ชิ้น"},
      {icon:"talk",title:"ตีของ Lv.10–14 หรืออาวุธฝึกอาชีพเป็น +1",location:"ร้านบรอน · ค่าตี 50 เหรียญ · สำเร็จ 100% · ของที่เคยตีแล้วทบทวนได้",count:"1 ชิ้น"}],reward:mainQuestReward(FORGE_TUTORIAL_QUEST)};
  const q = MAIN_QUEST_DATA.find(quest => quest.id === id);
  if (!q) return;
  return {
    title: q.title,
    category: "category" in q && q.category === "regional" ? "เควสภูมิภาค · " + q.mapName : "category" in q && q.category === "survey" ? "เควสสำรวจ · " + q.mapName : "เควสหลัก · ตอนที่ " + q.episode,
    level: q.recommendedLevel.join("–"),
    recipient: ("category" in q && (q.category==="regional"||q.category==="survey") ? regionalQuestNpc(q.objectives[0].kind==="kill"?q.objectives[0].target.mapId:mainQuestPoint(q.objectives[0].target).mapId)?.speaker : undefined) ?? mainQuestPoint(q.submitTo).label.split(" · ")[0]!,
    goals: q.objectives.map((o): QuestGoal => {
      if (o.kind === "kill") {
        const t = o.target;
        const levels = t.minLevel === t.maxLevel ? String(t.minLevel) : t.minLevel + "–" + t.maxLevel;
        return {
          icon: { monster: t.typeId }, title: "กำจัด" + MONSTER_TYPES[t.typeId]!.name,
          location: ("mapName" in q ? q.mapName : "ทุ่งใบอ่อน") + " · มอนสเตอร์ Lv. " + levels,
          count: (MAIN_QUEST_GOALS[o.goalParameter] ?? t.quantity) + " ตัว",
        };
      }
      const point = mainQuestPoint(o.target);
      const talk = o.kind === "interaction-confirm";
      return {
        icon: talk ? "talk" : "inspect", title: (talk ? "คุยกับ" : "ตรวจสอบ") + point.label,
        location: point.mapId === "town-01" ? "หมู่บ้านนักผจญภัย" : ("mapName" in q ? q.mapName : "ทุ่งใบอ่อน"), count: o.goal + " ครั้ง",
      };
    }),
    reward: mainQuestReward(q),
  };
}
