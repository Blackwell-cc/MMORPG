import { ITEM } from "./data/items.ts";
import { boostId } from "./boosts.ts";

export const BATTLE_PASS_LEVELS = 30;
export const BATTLE_PASS_XP = 1000;
export const BATTLE_PASS_DAYS = 28;
export const BP_DAY = 86_400_000;
export const BP_THAI_OFFSET = 7 * 3_600_000;
export type PassPeriod = "daily" | "weekly" | "season";
export type PassMetric = "kills" | "loot" | "species" | "dailyDone";
export type PassChoice = "stat" | "skill";
export interface PassReward { itemTypeId: string; qty: number; name?: string }
export interface PassTier { level: number; free: readonly PassReward[]; premium: readonly PassReward[]; choice?: true }
const item = (itemTypeId: string, qty = 1, name?: string): PassReward => ({ itemTypeId, qty, ...(name && { name }) });
const boost = (kind: Parameters<typeof boostId>[0]) => item(boostId(kind, true));
const chest = () => item(ITEM.giftChest, 1, "หีบเสบียงนักผจญภัย");
const free: (readonly PassReward[])[] = [
  [item(ITEM.hpPotionM,20)], [item(ITEM.mpPotionM,20)], [boost("drop")], [item(ITEM.coin,500)], [item(ITEM.townScroll,3),boost("pack")],
  [boost("job")], [item(ITEM.hpPotionM,20)], [boost("base")], [item(ITEM.coin,750)], [chest()],
  [boost("job")], [item(ITEM.shellShard,20)], [item(ITEM.mpPotionM,25)], [item(ITEM.coin,1000)], [item(ITEM.statResetCardBound)],
  [item(ITEM.hpPotionM,25)], [boost("job")], [boost("drop")], [item(ITEM.coin,1250)], [item(ITEM.bagExpansion)],
  [item(ITEM.mpPotionM,25)], [boost("pack")], [boost("base")], [item(ITEM.coin,1500)], [chest()],
  [item(ITEM.hpPotionM,30)], [item(ITEM.mpPotionM,30)], [boost("drop")], [item(ITEM.coin,2000)],
  // Existing cosmetic for QA; replace with the season-specific hat when the owner approves the item art.
  [item("fashion.traveler-cap",1,"หมวกผู้บุกเบิก (ตัวอย่าง)")],
];
const premium: (readonly PassReward[])[] = [
  [item(ITEM.hpPotionM,30)], [item(ITEM.mpPotionM,30)], [boost("job")], [item(ITEM.townScroll,3)], [item("fashion.leaf-brooch",1,"เข็มกลัดผู้พิทักษ์ใบไม้")],
  [boost("pack")], [item(ITEM.hpPotionM,30)], [item(ITEM.mpPotionM,30)], [boost("pack")], [item("fashion.traveler-cap",1,"หมวกผู้พิทักษ์ใบไม้")],
  [item(ITEM.hpPotionM,35)], [boost("job")], [chest()], [item(ITEM.mpPotionM,35)], [item(ITEM.storageExpansion)],
  [boost("base")], [boost("job")], [item(ITEM.hpPotionM,35)], [item(ITEM.mpPotionM,35)], [item("fashion.ceremonial-cloak",1,"ผ้าคลุมผู้พิทักษ์ใบไม้")],
  [item(ITEM.townScroll,3)], [boost("pack")], [boost("job")], [boost("drop")], [chest()],
  [item(ITEM.hpPotionM,40)], [item(ITEM.mpPotionM,40)], [boost("base")], [item(ITEM.dawnDrop)], [item("fashion.traveler-outfit",1,"ชุดผู้พิทักษ์ใบไม้")],
];
export const BATTLE_PASS_TIERS: readonly PassTier[] = free.map((rewards,i) => ({level:i+1,free:rewards,premium:premium[i]!,...(i===14 && {choice:true as const})}));
export function passRewards(level: number, choice?: PassChoice): readonly PassReward[] | undefined {
  const tier = BATTLE_PASS_TIERS[level-1];
  if (!tier) return undefined;
  if (tier.choice) return choice === "stat" ? [item(ITEM.statResetCardBound)] : choice === "skill" ? [item(ITEM.skillResetTicketBound)] : undefined;
  return tier.free;
}
export interface PassMissionRule { id: string; period: PassPeriod; metric: PassMetric; title: string; goal: number; xp: number }
export const PASS_MISSIONS: readonly PassMissionRule[] = [
  {id:"daily-kill",period:"daily",metric:"kills",title:"กำจัดมอนสเตอร์ใกล้ระดับตัวเอง",goal:30,xp:100},
  {id:"daily-species",period:"daily",metric:"species",title:"ล่ามอนสเตอร์ต่างชนิด",goal:3,xp:100},
  {id:"daily-loot",period:"daily",metric:"loot",title:"เก็บวัตถุดิบจากพื้น",goal:10,xp:200},
  {id:"weekly-kill",period:"weekly",metric:"kills",title:"กำจัดมอนสเตอร์สะสม",goal:250,xp:1500},
  {id:"weekly-loot",period:"weekly",metric:"loot",title:"เก็บวัตถุดิบสะสม",goal:80,xp:1500},
  {id:"weekly-species",period:"weekly",metric:"species",title:"ล่ามอนสเตอร์หลายชนิด",goal:10,xp:1500},
  {id:"season-kill",period:"season",metric:"kills",title:"นักล่าประจำซีซัน",goal:800,xp:2000},
  {id:"season-loot",period:"season",metric:"loot",title:"นักสะสมประจำซีซัน",goal:250,xp:2000},
  {id:"season-species",period:"season",metric:"species",title:"นักสำรวจโลกมอนสเตอร์",goal:15,xp:2000},
  {id:"season-daily",period:"season",metric:"dailyDone",title:"สำเร็จภารกิจรายวันสะสม",goal:15,xp:2000},
];
export interface PassSeason { id:string; startAt:number; endAt:number }
export function passSeason(startAt:number):PassSeason { return {id:`season-0-${startAt}`,startAt,endAt:startAt+BATTLE_PASS_DAYS*BP_DAY}; }
export function passPeriods(season: PassSeason, now:number) {
  const day=Math.floor((Math.max(now,season.startAt)+BP_THAI_OFFSET)/BP_DAY);
  const week=Math.floor((day+3)/7); // Monday, Bangkok calendar.
  return {day,week,dailyEndsAt:Math.min((day+1)*BP_DAY-BP_THAI_OFFSET,season.endAt),weeklyEndsAt:Math.min((week*7+4)*BP_DAY-BP_THAI_OFFSET,season.endAt)};
}
export interface PassMission extends PassMissionRule {progress:number;done:boolean}
export type PassResult = "claimed"|"mailed"|"already-claimed"|"locked"|"choice-needed"|"premium-locked"|"unavailable";
export interface BattlePassState {
  season?:PassSeason; availability:"preview"|"upcoming"|"active"|"ended"; unlocked:boolean; xp:number; level:number;
  premium:false; now:number; dailyEndsAt:number; weeklyEndsAt:number; missions:readonly PassMission[]; claimed:readonly number[];
  result?:{status:PassResult;levels:readonly number[]};
}
export type BattlePassAction = {action:"status"}|{action:"claim";level:number;choice?:PassChoice}|{action:"claim-all"}|{action:"premium"};
export interface BattlePassKill {species:string;monsterLevel:number;eventId:string}
