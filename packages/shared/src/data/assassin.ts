import type { SkillDef } from "./growth.ts";
import type { MoveDef } from "./moves.ts";

export const GUST = {
  id: "assassin.gust", codexId: "gust", name: "วายุสะบั้น", kind: "active",
  startRank: 0, maxRank: 10, needs: null, mpCost: 6, inGame: true,
} as const satisfies SkillDef;
export const GUST_TARGETS = 3;
export const gustPercent = (rank: number) => 115 + 5 * (rank - 1);
export const GUST_MOVE = {
  moveId: GUST.id, name: GUST.name, actor: "player", targeting: "cone",
  durationMs: 620, cooldownMs: 2000, telegraphed: false, spread: Math.PI * .8,
  beats: [170, 350].map(atMs => ({
    atMs, damage: 24, reach: 105, push: 0, hitStopMs: 0, lunge: 0,
  })),
} as const satisfies MoveDef;

export const ASSASSIN_SCALE = .228 * 1.23;
export const KNIFE_REACH = [66,79,68] as const; // peak blade tip x across each active arc at world scale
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
  technique("spin","wind",5,134,750,3000,[160,365,570],r=>150+8*(r-1)),
  technique("step","wind",0,0,500,30000,[100],()=>0),
  technique("storm","wind",6,180,1220,12000,[185,365,545,725,905,1085],r=>300+25*(r-1)),
  technique("venom","poison",3,108,600,2000,[190],r=>95+5*(r-1),Math.PI*.8),
  technique("mist","poison",5,143,730,3000,[335],r=>110+6*(r-1)),
  technique("maze","poison",5,168,1200,10000,[255,585,915],r=>[210,230,255,275,300][r-1]!),
  technique("lunge","dark",3,SHADOW_REACH,500,2000,[148],r=>110+5*(r-1)),
  technique("cross","dark",4,119,680,2500,[185,395],r=>140+8*(r-1),Math.PI*.9),
  technique("night","dark",4,145,890,12000,[100,235,370,505,680],r=>320+25*(r-1)),
];
export const KNIFE_MOVES:ReadonlyMap<string,KnifeMove> = new Map(attacks.map(m=>[m.moveId,m]));
export function splitCut(percent:number,index:number,count:number) {
  const total=Math.round(42*percent/100);
  return Math.floor(total*(index+1)/count)-Math.floor(total*index/count);
}
