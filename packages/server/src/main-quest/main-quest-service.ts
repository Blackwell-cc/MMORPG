import {
 MAIN_QUEST_GOALS,MAIN_QUEST_SITES,MAIN_QUEST_REACH,
 MAIN_QUEST_REGIONAL_TARGETS,mainQuestPoint,type MainQuestAction,type MainQuestView,type MainQuestResult,type MainQuestPoint,type MainQuestRoute
} from "@upclass/shared/data/main-quests.ts";
import {QUEST_CATALOGUE as MAIN_QUEST_DATA,QUEST_CUES as MAIN_QUEST_CUES} from "@upclass/shared/data/quest-catalogue.ts";
import {FORGE_TUTORIAL_ID,FORGE_TUTORIAL_CREDIT,forgeTutorialEligible,forgeTutorialGear} from "@upclass/shared/data/forge-tutorial.ts";
import { regionalQuestNpc } from "@upclass/shared/data/regional-quest-npcs.ts";
import { CLASS_POWER_ID, CLASS_POWER_POINTS, CLASS_POWER_HUNT_POINT, classPowerDialogue, classPowerEligible, classPowerLearned, classPowerCombatSkill } from "@upclass/shared/data/class-power-quest.ts";
import {forgeMaterialCount} from "@upclass/shared/data/forge-materials.ts";
import {forgeStep} from "@upclass/shared/data/forge.ts";
import {mainQuestReward,questMinLevel} from "@upclass/shared/data/quest-pace.ts";
import {MEADOW_QUEST_SITE_AT} from "@upclass/shared/data/meadow-packs.ts";
import {surveyPoint} from "@upclass/shared/data/survey.ts";
import {roomForMap} from "@upclass/shared/data/world.ts";
import type {SaveBackend} from "../persistence/types.ts";
import {bagRulesOf} from "../shop/shop-service.ts";
import {huntSpot} from "./hunt-spot.ts";
const data=MAIN_QUEST_DATA as readonly any[];
const questPoint=(ref:string):MainQuestPoint=>CLASS_POWER_POINTS[ref as keyof typeof CLASS_POWER_POINTS]??mainQuestPoint(ref);
// (G6.167) Where the guide and AUTO go to hunt: found once per quest, monsters never move house while the server runs.
const spots=new Map<string,MainQuestPoint>();
const regionalSpot=(id:string,t:any):MainQuestPoint|undefined=>{
 const at=MAIN_QUEST_REGIONAL_TARGETS[id];if(!at||!t)return at;
 let p=spots.get(id);if(!p)spots.set(id,p=huntSpot(at,t));
 return p;
};
const cues=new Map<string,{speaker:string;text:string}>(MAIN_QUEST_CUES.map(c=>[c.id,c]));
type Rows=Awaited<ReturnType<SaveBackend["getQuests"]>>;
const value=(rows:Rows,id:string)=>rows.find(r=>r.questId===id)?.progress??0;
const laneOf=(q:any):string=>q.lane??"main";
const lanes=[...new Set(data.map(laneOf))];
const inLane=(lane:string)=>data.filter(q=>laneOf(q)===lane);
const current=(rows:Rows,lane:string)=>{const all=inLane(lane);return all.find(q=>value(rows,q.id)<2)??all.at(-1)!;};
const goal=(o:any)=>o.goal??MAIN_QUEST_GOALS[o.goalParameter]??1;
const objective=(rows:Rows,q:any)=>q.objectives.find((o:any)=>value(rows,q.id+"."+o.key)<goal(o));
const selection=(rows:Rows)=>rows.filter(r=>r.questId.startsWith("main-quest.selection:"))
 .sort((a,b)=>b.progress-a.progress).map(r=>r.questId.slice("main-quest.selection:".length)).find(l=>lanes.includes(l))??"main";
/** (G10.87) คำตอบของ act: อยู่ถูกขั้นถูกที่แล้ว แต่จุดนี้ต้องสำรวจให้ครบเวลาก่อน (ห้องจับเวลา rooms/survey.ts) */
export const SURVEY_FIRST="survey-first";
export function createMainQuestService(store:SaveBackend,rules=bagRulesOf(),options:{mapAvailable?:(mapId:string)=>boolean}={}){
 const lines=(ids:readonly string[])=>ids.map(id=>cues.get(id)).filter((c):c is {speaker:string;text:string}=>!!c);
 const mapOpen=(mapId:string)=>options.mapAvailable?options.mapAvailable(mapId):!!roomForMap(mapId);
 function mapOf(q:any):string{
  const hunt=q.objectives.find((o:any)=>o.kind==="kill");
  return hunt?.target.mapId??(q.episode>6?mainQuestPoint(q.objectives[0].target).mapId:"meadow-01");
 }
 function enabled(rows:Rows,q:any,level:number,job=""){
  if(q.id===CLASS_POWER_ID)return classPowerEligible(level,job)&&mapOpen("meadow-01");
  if(q.id===FORGE_TUTORIAL_ID)return forgeTutorialEligible(level,job)&&mapOpen("crystal-cavern-01")&&mapOpen("hollowwood-01");
  return value(rows,"guild-journey")>=3&&(q.episode<=6||(
   (q.prerequisites??[]).every((id:string)=>value(rows,id)>=2)&&level>=questMinLevel(q)&&mapOpen(mapOf(q))));
 }
 // Regional guild jobs now have local contacts. Mina remains an alternate
 // turn-in for players who travelled back before this change.
 function regionalContact(q:any) { return q.id.startsWith("regional-")||q.id.startsWith("survey-") ? regionalQuestNpc(mapOf(q)) : undefined; }
 function contactPoint(q:any, ref:string):MainQuestPoint {
  const npc=regionalContact(q);
  return npc ? {id:npc.id,mapId:npc.mapId,x:npc.x,y:npc.y,label:npc.name} : questPoint(ref);
 }
 function contactLines(q:any, ids:readonly string[]) {
  const npc=regionalContact(q);
  return lines(ids).map(line=>npc&&["มีนา","ไค","ลูน่า"].includes(line.speaker)?{...line,speaker:npc.speaker}:line);
 }
 // (G10.78) An accepted map quest rests, kept as it is, while nothing of it can be done: its map is closed today, or the map got
 // stronger monsters after the quest was taken and the player has not hunted one yet. It goes on by itself once map and level fit.
 function resting(rows:Rows,q:any,level:number,o:any){
  if((q.category!=="regional"&&q.category!=="survey")||!o)return false;
  return !mapOpen(mapOf(q))||o.kind==="kill"&&value(rows,q.id+"."+o.key)===0&&level<questMinLevel(q);
 }
 function describe(rows:Rows,q:any,level:number,job=""):MainQuestView{
  const progress=value(rows,q.id),o=objective(rows,q);
  const status:MainQuestView["status"]=progress>=2?"complete":progress===1&&resting(rows,q,level,o)?"locked":progress===0?(!enabled(rows,q,level,job)?"locked":"available"):o?"active":"ready";
  let target:MainQuestPoint=questPoint(q.acceptor);
  if(q.id===CLASS_POWER_ID&&o?.kind==="kill")target=CLASS_POWER_HUNT_POINT;
  else if(o?.kind==="kill"){
   const regional=regionalSpot(q.id,o.target);
   if(regional)target=regional;
   else{
    const t=o.target,site=MAIN_QUEST_SITES.find(s=>s.key===t.monsterDataKey&&s.level>=t.minLevel&&s.level<=t.maxLevel)!;
    const at=MEADOW_QUEST_SITE_AT[site.id]??site;
    target={id:o.key,mapId:t.mapId,x:at.x,y:at.y,label:({"puffcap.sleepy":"เห็ดปุ๊กปิ๊ก","bun.sprout":"กระต่ายใบอ่อน","crab.pebble":"ปูหินลำธาร","beetle.acorn":"ด้วงลูกโอ๊ก","goblin.rookie":"กอบลินฝึกหัด"} as Record<string,string>)[t.typeId]+" Lv"+t.minLevel+(t.maxLevel!==t.minLevel?"–"+t.maxLevel:"")};
   }
  }else if(o)target=questPoint(o.target);
  const scene=q.scenes.find((s:any)=>s.objective===o?.key);
  const ids=status==="available"?q.acceptCues:status==="ready"?q.readyCues:status==="complete"?q.completedCues:scene?.cues??[];
  return {questId:q.id,episode:q.episode,title:q.title,status,lane:laneOf(q),category:q.category??"main",
   npc:contactPoint(q,status==="available"?q.acceptor:q.submitTo),canAccept:status==="available",canSubmit:status==="ready",dialogue:q.id===CLASS_POWER_ID?classPowerDialogue(job,status==="active"?o.key:status==="locked"?"available":status):contactLines(q,ids),
   ...(o&&status==="active"?{objective:{key:o.key,label:q.id===CLASS_POWER_ID&&o.key==="learn"?"เรียนสกิลโจมตี 1 ท่า แล้วให้ครูตรวจ":q.id===CLASS_POWER_ID&&o.key==="dummy"?"ใช้สกิลโจมตีให้โดนหุ่น":target.label,progress:value(rows,q.id+"."+o.key),goal:goal(o),target}}:{})};
 }
 async function snapshot(playerId:string){
  const [rows,progress,growth]=await Promise.all([store.getQuests(playerId),store.tutorialProgress(playerId),store.loadGrowth(playerId)]);
  const job=growth.jobId;
  // (G10.75) A finished side route hands the guide back to the main story instead of showing a done quest with nothing to press.
  // (G10.78) So does a side quest that rests.
  const picked=selection(rows),side=current(rows,picked),lane=value(rows,side.id)>=2||picked!=="main"&&describe(rows,side,progress.level,job).status==="locked"?"main":picked;let q=current(rows,lane),view=describe(rows,q,progress.level,job);
  const forge=data.find(q=>q.id===FORGE_TUTORIAL_ID)!,forgeOpen=enabled(rows,forge,progress.level,job);
  if(view.status==="locked"&&forgeOpen&&value(rows,FORGE_TUTORIAL_ID)<2){q=forge;view=describe(rows,q,progress.level,job);}
  // Keep the established post-episode-six guidance when the next field is not enabled.
  // (G10.86) Same guidance while the next chapter waits for a level, plus which chapter and level it is.
  const early=mapOpen(mapOf(q))&&progress.level<questMinLevel(q)?{title:q.title as string,level:questMinLevel(q)}:undefined;
  if(lane==="main"&&view.status==="locked"&&value(rows,"main-return-06")>=2&&(early||!mapOpen(mapOf(q)))){
   const completed=inLane("main").filter(q=>value(rows,q.id)>=2).at(-1);
   if(completed){q=completed;view=describe(rows,q,progress.level,job);if(early)view.nextStory=early;}
  }
  const power=data.find(q=>q.id===CLASS_POWER_ID)!;
  if(view.status==="locked"&&enabled(rows,power,progress.level,job)&&value(rows,CLASS_POWER_ID)<2){q=power;view=describe(rows,q,progress.level,job);}
  if(value(rows,"main-return-06")>=2||forgeOpen||enabled(rows,power,progress.level,job)){
   view.routes=lanes.map(id=>{
    const next=current(rows,id),v=describe(rows,next,progress.level,job);
    return {lane:id,questId:next.id,title:next.title,mapName:next.mapName??"เส้นทางหลัก",category:next.category??"main",status:v.status,minLevel:next.recommendedLevel[0],maxLevel:next.recommendedLevel[1],trackable:v.status!=="locked",...(v.canAccept||v.canSubmit?{marker:{point:v.npc,kind:v.canAccept?"accept":"report"}}:{})} satisfies MainQuestRoute;
   }).filter(r=>r.trackable);
  }
  view.completedQuestIds=data.filter(q=>value(rows,q.id)>=2).map(q=>q.id);
  if(q.id===FORGE_TUTORIAL_ID&&view.status!=="locked"){
   const [bag,equipped]=await Promise.all([store.getInventory(playerId),store.getEquipped(playerId)]);
   const owned=[...bag,...equipped].filter(s=>forgeTutorialGear(s.itemTypeId,job)),recipe=forgeStep(0,"weapon.training-sword")!;
   const reviewExisting=owned.some(s=>(s.forgeLevel??0)>=1);
   view.forgePreparation={ore:forgeMaterialCount(recipe.materials[0]!,bag),common:forgeMaterialCount(recipe.materials[1]!,bag),coins:bag.find(s=>s.itemTypeId==="currency.coin")?.qty??0,gear:owned.some(s=>!s.locked&&(s.forgeLevel??0)===0),reviewExisting};
   if(view.status==="active"){
    const p=view.forgePreparation;
    const target=reviewExisting||!p.gear||p.ore>=1&&p.common>=8?mainQuestPoint("smith"):p.ore<1?MAIN_QUEST_REGIONAL_TARGETS["regional-crystal-cavern-01-01"]!:MAIN_QUEST_REGIONAL_TARGETS["main-return-07"]!;
    view.objective={key:target.mapId==="town-01"?"forge-first":"hunt",label:reviewExisting?"คุยบรอนเพื่อทบทวนของที่ตีแล้ว":!p.gear?"เตรียมอุปกรณ์ Lv.10–14 ที่อาชีพเราใช้ได้":p.ore<1?"หาแร่จากด้วงมอสแร่หรือปูจีโอด":p.common<8?"หาวัสดุเสริมช่วง Lv.10 รวม 8 ชิ้น":"เปิดร้านบรอนแล้วเลือกแท็บตีบวก",progress:0,goal:1,target};
   }
  }
  return {rows,q,objective:objective(rows,q),view,level:progress.level,job};
 }
 async function run(playerId:string,msg:MainQuestAction,mapId:string,position:{x:number;y:number},surveyed:boolean):Promise<Omit<MainQuestResult,"requestId">&{repeated?:boolean}>{
  const s=await snapshot(playerId),q=data.find(q=>q.id===msg.questId);
  if(!q)return {ok:false,reason:"unknown-quest"};
  if(msg.action==="track"){
   const lane=laneOf(q),next=current(s.rows,lane);
   if(next.id!==q.id||describe(s.rows,next,s.level,s.job).status==="locked")return {ok:false,reason:"locked"};
   if(!store.selectMainQuestLane)return {ok:false,reason:"unavailable"};
   return {ok:true,...await store.selectMainQuestLane({playerId,lane,requestId:msg.requestId})};
  }
  if(value(s.rows,q.id)>=2)return {ok:true,repeated:true};
  if(s.q.id!==q.id||s.view.status==="locked")return {ok:false,reason:"locked"};
  if(msg.action==="interact"&&msg.objectiveKey!==s.objective?.key){
   const old=q.objectives.find((o:any)=>o.key===msg.objectiveKey);
   return old&&value(s.rows,q.id+"."+old.key)>=1?{ok:true,repeated:true}:{ok:false,reason:"wrong-step"};
  }
  const ref=msg.action==="submit"?q.submitTo:q.acceptor;
  const point=msg.action==="interact"?s.view.objective?.target:contactPoint(q,ref);
  const within=(p:MainQuestPoint|undefined)=>!!p&&p.mapId===mapId&&Math.hypot(p.x-position.x,p.y-position.y)<=MAIN_QUEST_REACH;
  const oldContact=msg.action!=="interact"&&regionalContact(q)?questPoint(ref):undefined;
  if(!within(point)&&!within(oldContact))return {ok:false,reason:"too-far"};
  if(msg.action==="accept"){
   if(s.view.status!=="available")return {ok:true,repeated:true};
   const r=await store.commitQuestStep({playerId,questId:q.id,goal:2,expectProgress:0,eventId:"accept",bagRules:rules});
   return {ok:r!=="bag-full"};
  }
  if(msg.action==="interact"){
   if(q.id===CLASS_POWER_ID){
    if(s.view.status!=="active"||s.objective?.key!=="learn")return {ok:false,reason:"wrong-step"};
    const growth=await store.loadGrowth(playerId);
    if(!classPowerLearned(growth.jobId,growth.record.skillsLearned))return {ok:false,reason:"learn-skill-first"};
    await store.advanceQuest({playerId,questId:q.id+".learn",eventId:"learned-skill",goal:1});
    return {ok:true};
   }
   if(q.id===FORGE_TUTORIAL_ID){
    if(!s.view.forgePreparation?.reviewExisting)return {ok:false,reason:"use-forge"};
    return {ok:await store.reviewForgeTutorial?.(playerId)??false};
   }
   if(s.view.status!=="active"||!s.objective||s.objective.kind==="kill")return {ok:false,reason:"wrong-step"};
   if(!surveyed&&surveyPoint(q.id,s.objective.key))return {ok:false,reason:SURVEY_FIRST};
   await store.advanceQuest({playerId,questId:q.id+"."+s.objective.key,eventId:"inspect",goal:1});return {ok:true};
  }
  if(msg.action!=="submit"||s.view.status!=="ready")return {ok:false,reason:"not-ready"};
  const r=await store.commitQuestStep({playerId,questId:q.id,goal:2,expectProgress:1,eventId:"submit",bagRules:rules,grant:mainQuestReward(q)});
  return r==="bag-full"?{ok:false,reason:"bag-full"}:{ok:true,repeated:r==="stale",completedDialogue:r==="advanced"?(q.id===CLASS_POWER_ID?classPowerDialogue(s.job,"complete"):contactLines(q,q.completedCues)):undefined};
 }
 async function kill(playerId:string,event:{key:string;typeId:string;level:number;mapId:string}){
  const rows=await store.getQuests(playerId);
  // Accepted routes may progress in parallel. A selected route is a display preference, never credit authority.
  for(const lane of lanes){
   const q=current(rows,lane);if(value(rows,q.id)!==1)continue;
   const o=objective(rows,q);if(o?.kind!=="kill")continue;
   const t=o.target;
   if((t.typeIds?!t.typeIds.includes(event.typeId):t.typeId!==event.typeId)||t.mapId!==event.mapId||event.level<t.minLevel||event.level>t.maxLevel)continue;
   await store.advanceQuest({playerId,questId:q.id+"."+o.key,eventId:event.key,goal:goal(o)});
  }
 }
 const answered=new Map<string,Map<string,Promise<Awaited<ReturnType<typeof run>>>>>();
 const queues=new Map<string,Promise<unknown>>();
 /** @param surveyed (G10.87) ห้องจับเวลาสำรวจครบแล้วเท่านั้น · ไม่รับค่านี้จากข้อความของผู้เล่น */
 function act(playerId:string,msg:MainQuestAction,mapId:string,position:{x:number;y:number},surveyed=false){
  let mine=answered.get(playerId);if(!mine){mine=new Map();answered.set(playerId,mine);}
  const prior=mine.get(msg.requestId);if(prior)return prior.then(r=>r.ok?{...r,repeated:true}:r);
  const job=(queues.get(playerId)??Promise.resolve()).catch(()=>{}).then(()=>run(playerId,msg,mapId,position,surveyed));
  queues.set(playerId,job);void job.finally(()=>{if(queues.get(playerId)===job)queues.delete(playerId);}).catch(()=>{});
  mine.set(msg.requestId,job);if(mine.size>32)mine.delete(mine.keys().next().value!);
  const forget=()=>{if(mine!.get(msg.requestId)===job)mine!.delete(msg.requestId);};job.then(r=>{if(!r.ok)forget();},forget);return job;
 }
 /** (แชมป์ G10.80) รับเควสตีบวกครั้งแรกอยู่และยังไม่ส่งไหม: อ่านแถวเควสอย่างเดียว ใช้ก่อนส่งยอดวัตถุดิบใหม่ทุกครั้งที่เก็บหรือซื้อขาย */
 async function classPowerDummy(playerId:string,moveId:string,eventId:string):Promise<boolean>{
  const rows=await store.getQuests(playerId);
  if(value(rows,CLASS_POWER_ID)!==1||value(rows,CLASS_POWER_ID+".learn")<1||value(rows,CLASS_POWER_ID+".dummy")>=1)return false;
  const growth=await store.loadGrowth(playerId);
  if(!classPowerCombatSkill(growth.jobId,moveId,growth.record.skillsLearned))return false;
  await store.advanceQuest({playerId,questId:CLASS_POWER_ID+".dummy",eventId,goal:1});
  return true;
 }
 async function forging(playerId:string){return value(await store.getQuests(playerId),FORGE_TUTORIAL_ID)===1;}
 return {view:async(id:string)=>(await snapshot(id)).view,act,kill,forging,classPowerDummy};
}
export type MainQuestService=ReturnType<typeof createMainQuestService>;
