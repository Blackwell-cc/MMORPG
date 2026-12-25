import { MAIN_QUEST_DATA, MAIN_QUEST_GOALS, MAIN_QUEST_CUES, MAIN_QUEST_SITES, mainQuestPoint, type MainQuestView, type MainQuestAction, type MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { MEADOW_QUEST_SITE_AT } from "@upclass/shared/data/meadow-packs.ts";
import { mainQuestReward } from "@upclass/shared/data/quest-pace.ts";
import type { SaveBackend } from "../persistence/types.ts";
import { bagRulesOf } from "../shop/shop-service.ts";
const data=MAIN_QUEST_DATA as readonly any[];
const cues=new Map<string,{speaker:string;text:string}>(MAIN_QUEST_CUES.map(c=>[c.id,c]));
export function createMainQuestService(store:SaveBackend,rules=bagRulesOf()){
 const value=(rows:Awaited<ReturnType<SaveBackend["getQuests"]>>,id:string)=>rows.find(r=>r.questId===id)?.progress??0;
 const lines=(ids:readonly string[])=>ids.map(id=>cues.get(id)).filter((c):c is {speaker:string;text:string}=>!!c);
 async function snapshot(playerId:string){
  const rows=await store.getQuests(playerId);
  const enabled=value(rows,"guild-journey")>=3;
  const q=data.find(q=>value(rows,q.id)<2)??data[data.length-1];
  const progress=value(rows,q.id);
  const objective=q.objectives.find((o:any)=>value(rows,q.id+"."+o.key)<(o.goal??q.parameters?.[o.goalParameter]??goals[o.goalParameter]??1));
  const status:MainQuestView["status"]=!enabled?"locked":progress>=2?"complete":progress===0?"available":objective?"active":"ready";
  let target:MainQuestPoint=mainQuestPoint(q.acceptor);
  if(objective){
   if(objective.kind==="kill"){
    const t=objective.target,site=MAIN_QUEST_SITES.find(s=>s.key===t.monsterDataKey&&s.level>=t.minLevel&&s.level<=t.maxLevel)!;
    // (G6.92) จุดเควสย้ายเข้ากลุ่มแล้ว: ชี้ไปที่มอนตัวนั้นจริง (ไม่ใช่จุดเดิมของ Codex)
    const at=MEADOW_QUEST_SITE_AT[site.id]??site;
    target={id:objective.key,mapId:"meadow-01",x:at.x,y:at.y,label:({ "puffcap.sleepy":"เห็ดปุ๊กปิ๊ก","bun.sprout":"กระต่ายใบอ่อน","crab.pebble":"ปูหินลำธาร","beetle.acorn":"ด้วงลูกโอ๊ก","goblin.rookie":"กอบลินฝึกหัด" } as Record<string,string>)[t.typeId]+" Lv"+t.minLevel+(t.maxLevel!==t.minLevel?"–"+t.maxLevel:"")};
   }else target=mainQuestPoint(objective.target);
  }
  const scene=q.scenes.find((s:any)=>s.objective===objective?.key);
  const ids=status==="available"?q.acceptCues:status==="ready"?q.readyCues:status==="complete"?q.completedCues:scene?.cues??[];
  const view:MainQuestView={questId:q.id,episode:q.episode,title:q.title,status,npc:mainQuestPoint(status==="available"?q.acceptor:q.submitTo),canAccept:status==="available",canSubmit:status==="ready",dialogue:lines(ids),
   ...(objective&&status==="active"?{objective:{key:objective.key,label:target.label,progress:value(rows,q.id+"."+objective.key),goal:objective.goal??goals[objective.goalParameter]??1,target}}:{})};
  return {rows,q,objective,view};
 }
 const goals=MAIN_QUEST_GOALS;
 async function act(playerId:string,msg:MainQuestAction,mapId:string,position:{x:number;y:number}){
  const s=await snapshot(playerId),q=data.find(q=>q.id===msg.questId);
  if(!q)return {ok:false,reason:"unknown-quest"};
  if(value(s.rows,q.id)>=2)return {ok:true,repeated:true};
  if(s.q.id!==q.id||s.view.status==="locked")return {ok:false,reason:"locked"};
  if(msg.action==="interact"&&msg.objectiveKey!==s.objective?.key){
   const old=q.objectives.find((o:any)=>o.key===msg.objectiveKey);
   return old&&value(s.rows,q.id+"."+old.key)>=1?{ok:true,repeated:true}:{ok:false,reason:"wrong-step"};
  }
  const point=msg.action==="interact"?s.view.objective?.target:mainQuestPoint(msg.action==="submit"?q.submitTo:q.acceptor);
  if(!point||point.mapId!==mapId||Math.hypot(point.x-position.x,point.y-position.y)>140)return {ok:false,reason:"too-far"};
  if(msg.action==="accept"){
   if(s.view.status!=="available")return {ok:true,repeated:true};
   const r=await store.commitQuestStep({playerId,questId:q.id,goal:2,expectProgress:0,eventId:"accept",bagRules:rules});
   return {ok:r!=="bag-full"};
  }
  if(msg.action==="interact"){
   if(s.view.status!=="active"||!s.objective||s.objective.kind==="kill")return {ok:false,reason:"wrong-step"};
   await store.advanceQuest({playerId,questId:q.id+"."+s.objective.key,eventId:"inspect",goal:1});return {ok:true};
  }
  if(s.view.status!=="ready")return {ok:false,reason:"not-ready"};
  const r=await store.commitQuestStep({playerId,questId:q.id,goal:2,expectProgress:1,eventId:"submit",bagRules:rules,
   grant:mainQuestReward(q)});
  return r==="bag-full"?{ok:false,reason:"bag-full"}:{ok:true,repeated:r==="stale",completedDialogue:r==="advanced"?lines(q.completedCues):undefined};
 }
 async function kill(playerId:string,event:{key:string;typeId:string;level:number;mapId:string}){
  const s=await snapshot(playerId),o=s.objective;
  if(s.view.status!=="active"||!o||o.kind!=="kill")return;
  const t=o.target;
  if(t.typeId!==event.typeId||t.mapId!==event.mapId||event.level<t.minLevel||event.level>t.maxLevel)return;
  await store.advanceQuest({playerId,questId:s.q.id+"."+o.key,eventId:event.key,goal:o.goal??goals[o.goalParameter]??1});
 }
 return {view:async(id:string)=>(await snapshot(id)).view,act,kill};
}
export type MainQuestService=ReturnType<typeof createMainQuestService>;
