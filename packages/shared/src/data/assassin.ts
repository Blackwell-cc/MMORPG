import type { SkillDef } from "./growth.ts";
import type { MoveDef } from "./moves.ts";

export const GUST = {
  id: "assassin.gust", codexId: "gust", name: "วายุสะบั้น", kind: "active",
  startRank: 0, maxRank: 10, needs: null, mpCost: 6, inGame: true,
} as const satisfies SkillDef;
export const GUST_TARGETS = 3;
export const WIND_BLADE = { close:105, reach:310, halfWidth:62, speed:760 } as const;
export const POISON_POOL = { range:340, radius:108, durationMs:4000, tickMs:1000 } as const;
export const KNIFE_THROW_RANGE = 360;
export const poolTickPercent = (rank:number) => 22 + 2*(rank-1);
export const volleyPercent = (rank:number) => [210,230,255,275,300][rank-1]!;
export const gustPercent = (rank: number) => 115 + 5 * (rank - 1);
export const GUST_MOVE = {
  moveId: GUST.id, name: GUST.name, actor: "player", targeting: "cone",
  durationMs: 620, cooldownMs: 2000, telegraphed: false, spread: Math.PI * .8,
  beats: [170, 350].map(atMs => ({
    atMs, damage: 24, reach: WIND_BLADE.reach, push: 0, hitStopMs: 0, lunge: 0,
  })),
} as const satisfies MoveDef;

export const ASSASSIN_SCALE = .228 * 1.23;
export const KNIFE_REACH = [66,79,68] as const; // peak blade tip x across each active arc at world scale
/**
 * (G5.120 เจ้าของสั่ง 29 ธ.ค. 2026) ระยะตีปกติของมีดคู่ เท่ากันทั้งสามจังหวะ (บวกรัศมีตัวมอนที่เซิร์ฟเวอร์)
 * เดิมใช้ปลายมีดในภาพ (KNIFE_REACH 66–79) สั้นกว่าครึ่งของดาบ (165) และ AUTO ยืนตีที่ 132 จึงฟันลม
 */
export const KNIFE_BASIC_REACH = 140;
/** ระยะยืนตีของหน้าเกม (อยู่ในระยะข้างบน เผื่อเน็ตช้า): near เริ่มฟัน · far มอนถอยเกินนี้จึงตาม · stop วิ่งไปหยุด · auto ระยะของ AUTO */
export const KNIFE_HOLD = { stop: 82, near: 104, far: 128, auto: 122 } as const;
export const SHADOW_REACH = 380;
export const SHADOW_SPLASH = 85;
export const STEP_DURATION = 12000;
export const stepPercent = (rank:number) => [0,5,6,7,8,10][rank] ?? 0;
export const stepFactor = (p:{stepUntil?:number;stepRank?:number},now:number) =>
  (p.stepUntil ?? 0)>now ? 1+stepPercent(p.stepRank??0)/100 : 1;
export const markBonus = (rank:number) => [20,25,27,30,32,35][rank] ?? 20;
export const breathMp = (rank:number) => [0,1,2,2,3,3][rank] ?? 0;
export const breathDelay = (rank:number) => [0,5,5,4,4,3][rank]! * 1000;
export const critPoints = (rank:number) => rank>0 ? rank+1 : 0;
export function poisonPercent(venom:number,deep:number) {
  return (14+venom)*(1+(deep ? 4+4*deep : 0)/100);
}
const id = (key:string) => "assassin."+key;
const need = (key:string) => ({skillId:id(key),rank:5});
const any = (...keys:string[]) => ({skillIds:keys.map(id),rank:5});
const basic = any("gust","venom","lunge");
const skill = (key:string,name:string,cell:number,maxRank:number,mpCost:number,from?:string,extra:Partial<SkillDef>={}) => ({
  id:id(key),codexId:key,name,cell,maxRank,mpCost,startRank:0,inGame:true,
  kind:mpCost===0?"passive":key==="step"?"buff":"active", needs:from?need(from):null,...extra
} satisfies SkillDef & {cell:number});
export const DAGGERS = {
  gust:{...GUST,cell:0},
  spin:skill("spin","คมวายุวน",1,10,10,"gust"),
  step:skill("step","ก้าววายุ",2,5,10,"gust"),
  storm:skill("storm","พายุมีด",3,5,18,"spin",{alsoNeeds:need("step")}),
  venom:skill("venom","คมพิษคราม",5,10,7),
  mist:skill("mist","ละอองพิษ",6,10,11,"venom"),
  deep:skill("deep","พิษฝังลึก",7,5,0,"venom"),
  maze:skill("maze","วงกตพิษ",8,5,18,"mist",{alsoNeeds:need("deep")}),
  lunge:skill("lunge","เงาลอบเชือด",10,10,7),
  cross:skill("cross","คมเงาไขว้",11,10,11,"lunge"),
  mark:skill("mark","รอยสังหาร",12,5,0,"lunge"),
  night:skill("night","ราตรีไร้เสียง",13,5,20,"cross",{alsoNeeds:need("mark")}),
  instinct:skill("instinct","สัญชาตญาณนักฆ่า",4,5,0,undefined,{needsAny:basic}),
  critical:skill("critical","คมสังหาร",9,5,0,"instinct",{needsAny:basic}),
  breath:skill("breath","ลมหายใจนักฆ่า",14,5,0,undefined,{
    needsAny:any("spin","mist","cross"),mastery:{skillIds:any("step","deep","mark").skillIds,paths:[{rank:5,count:1}]}
  }),
};
const defs = Object.values(DAGGERS);
export const ASSASSIN_SKILL_BOOK:ReadonlyMap<string,SkillDef & {cell:number}> = new Map(defs.map(d=>[d.id,d]));
export const TRIAL_POINTS = defs.reduce((n,d)=>n+d.maxRank,0);
type Key = keyof typeof DAGGERS;
export type KnifeMove = MoveDef & {cap:number;percent:(rank:number)=>number; element:"wind"|"poison"|"dark"};
function technique(key:Key,element:KnifeMove["element"],cap:number,reach:number,durationMs:number,cooldownMs:number,
  times:number[],percent:KnifeMove["percent"],spread?:number):KnifeMove {
  const def=DAGGERS[key];
  return {moveId:def.id,name:def.name,actor:"player",telegraphed:false,cap,element,durationMs,cooldownMs,percent,
    targeting:!cap?"self":spread?"cone":"circle", ...(spread?{spread}:{}),
    beats:times.map(atMs=>({atMs,reach,damage:0,push:0,lunge:0,hitStopMs:0}))};
}
const attacks:KnifeMove[]=[
  {...GUST_MOVE,cap:GUST_TARGETS,percent:gustPercent,element:"wind"},
  technique("spin","wind",5,134,750,3000,[200,500],r=>150+8*(r-1)),
  technique("step","wind",0,0,500,30000,[100],()=>0),
  technique("storm","wind",6,180,1220,12000,[185,365,545,725,905,1085],r=>300+25*(r-1)),
  technique("venom","poison",3,135,600,2000,[190],r=>95+5*(r-1),Math.PI),
  technique("mist","poison",5,POISON_POOL.range,730,3000,[235],poolTickPercent),
  technique("maze","poison",1,KNIFE_THROW_RANGE,1020,10000,[150,300,450,600,750],volleyPercent),
  technique("lunge","dark",3,SHADOW_REACH,500,2000,[148],r=>110+5*(r-1)),
  technique("cross","dark",4,119,680,2500,[185,395],r=>140+8*(r-1),Math.PI*.9),
  technique("night","dark",4,145,890,12000,[100,235,370,505,680],r=>320+25*(r-1)),
];
export const KNIFE_MOVES:ReadonlyMap<string,KnifeMove> = new Map(attacks.map(m=>[m.moveId,m]));
/**
 * (G4.40 เจ้าของสั่ง 30 ธ.ค. 2026) ดาเมจมีดคู่ 3 จังหวะ (เดิม 12 12 18 รวม 42) · 100% ในผังสกิล = รวมสามจังหวะนี้
 * ดาบของ Warrior รวม 78 ใน 0.93 วิ ธนู 55 ใน 0.64 วิ มีด 54 ใน 0.8 วิ บวกคริและความไวของอาชีพจึงเท่ากัน
 */
export const KNIFE_BASIC_DAMAGE = [15,15,24] as const;
export const KNIFE_BASIC_TOTAL = KNIFE_BASIC_DAMAGE.reduce((n:number,d)=>n+d,0);
export function splitCut(percent:number,index:number,count:number) {
  const total=Math.round(KNIFE_BASIC_TOTAL*percent/100);
  return Math.floor(total*(index+1)/count)-Math.floor(total*index/count);
}
