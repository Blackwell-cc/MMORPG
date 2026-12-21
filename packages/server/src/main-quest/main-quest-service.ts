import {MONSTER_TYPES} from "@upclass/shared/data/slime.ts";
import { MAIN_QUEST_DATA, MAIN_QUEST_GOALS, MAIN_QUEST_CUES, MAIN_QUEST_SITES, MAIN_QUEST_FOREST_SITES, mainQuestPoint, type MainQuestView, type MainQuestAction, type MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import type { SaveBackend } from "../persistence/types.ts";
import { bagRulesOf } from "../shop/shop-service.ts";
const data=MAIN_QUEST_DATA as readonly any[];
const cues=new Map<string,{speaker:string;text:string}>(MAIN_QUEST_CUES.map(c=>[c.id,c]));
export function createMainQuestService(store:SaveBackend,rules=bagRulesOf()){
 const value=(rows:Awaited<ReturnType<SaveBackend["getQuests"]>>,id:string)=>rows.find(r=>r.questId===id)?.progress??0;
 const lines=(ids:readonly string[])=>ids.map(id=>cues.get(id)).filter((c):c is {speaker:string;text:string}=>!!c);
 const previousGoals:Record<number,number>={2:5,3:5,4:6,5:5,6:3};
 const objectiveGoal=(q:any,o:any,rows:any[])=>o.kind==='kill'&&value(rows,q.id)===1&&!value(rows,q.id+'.pacing-v2')&&previousGoals[q.episode]&&value(rows,q.id+'.'+o.key)>=previousGoals[q.episode]!?previousGoals[q.episode]:(o.goal??MAIN_QUEST_GOALS[o.goalParameter]??1);
 async function snapshot(playerId:string){
  const rows=await store.getQuests(playerId);
  const enabled=value(rows,"guild-journey")>=3;
  const q=data.find(q=>value(rows,q.id)<2)??data[data.length-1];
  const progress=value(rows,q.id);
  if(progress===1&&previousGoals[q.episode]&&!value(rows,q.id+'.pacing-v2')&&value(rows,q.id+'.hunt')<previousGoals[q.episode]!){await store.advanceQuest({playerId,questId:q.id+'.pacing-v2',eventId:'active-pacing-update',goal:1});rows.push({questId:q.id+'.pacing-v2',progress:1} as any);}
  if(progress===1&&value(rows,q.id+'.pacing-v2')){const hunt=q.objectives.find((o:any)=>o.kind==='kill');if(hunt)await store.rebaseQuestGoal?.({playerId,questId:q.id+'.'+hunt.key,goal:hunt.goal??MAIN_QUEST_GOALS[hunt.goalParameter]??1});}
  const objective=q.objectives.find((o:any)=>value(rows,q.id+"."+o.key)<objectiveGoal(q,o,rows));
  const status:MainQuestView["status"]=!enabled?"locked":progress>=2?"complete":progress===0?"available":objective?"active":"ready";
  let target:MainQuestPoint=mainQuestPoint(q.acceptor);
  if(objective){
   if(objective.kind==="kill"){
    const t=objective.target,site=(t.mapId==='hollowwood-01'?MAIN_QUEST_FOREST_SITES:MAIN_QUEST_SITES).find(s=>s.key===t.monsterDataKey&&s.level>=t.minLevel&&s.level<=t.maxLevel);
    if(!site)throw Error('Unbound quest hunt '+q.id);
    target={id:objective.key,mapId:t.mapId,x:site.x,y:site.y,label:(MONSTER_TYPES[t.typeId]?.name??t.monsterDataKey)+' Lv'+t.minLevel+(t.maxLevel!==t.minLevel?'–'+t.maxLevel:'')};
   }else target=mainQuestPoint(objective.target);
  }
  const scene=q.scenes.find((s:any)=>s.objective===objective?.key);
  const ids=status==="available"?q.acceptCues:status==="ready"?q.readyCues:status==="complete"?q.completedCues:scene?.cues??[];
  const view:MainQuestView={questId:q.id,episode:q.episode,title:q.title,status,npc:mainQuestPoint(status==="available"?q.acceptor:q.submitTo),canAccept:status==="available",canSubmit:status==="ready",dialogue:lines(ids),
   ...(objective&&status==="active"?{objective:{key:objective.key,label:target.label,progress:value(rows,q.id+"."+objective.key),goal:objectiveGoal(q,objective,rows),target}}:{})};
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
   await store.advanceQuest({playerId,questId:q.id+'.pacing-v2',eventId:'accept-pacing',goal:1});
   const r=await store.commitQuestStep({playerId,questId:q.id,goal:2,expectProgress:0,eventId:"accept",bagRules:rules});
   return {ok:r!=="bag-full"};
  }
  if(msg.action==="interact"){
   if(s.view.status!=="active"||!s.objective||s.objective.kind==="kill")return {ok:false,reason:"wrong-step"};
   await store.advanceQuest({playerId,questId:q.id+"."+s.objective.key,eventId:"inspect",goal:1});return {ok:true};
  }
  if(s.view.status!=="ready")return {ok:false,reason:"not-ready"};
  const r=await store.commitQuestStep({playerId,questId:q.id,goal:2,expectProgress:1,eventId:"submit",bagRules:rules,
   grant:{coins:q.reward.coins,baseExp:q.reward.experience,jobExp:q.reward.jobExperience,items:q.reward.items}});
  return r==="bag-full"?{ok:false,reason:"bag-full"}:{ok:true,repeated:r==="stale",completedDialogue:r==="advanced"?lines(q.completedCues):undefined};
 }
 async function kill(playerId:string,event:{key:string;typeId:string;level:number;mapId:string}){
  const s=await snapshot(playerId),o=s.objective;
  if(s.view.status!=="active"||!o||o.kind!=="kill")return;
  const t=o.target;
  if(t.typeId!==event.typeId||t.mapId!==event.mapId||event.level<t.minLevel||event.level>t.maxLevel)return;
  await store.advanceQuest({playerId,questId:s.q.id+"."+o.key,eventId:event.key,goal:objectiveGoal(s.q,o,s.rows)});
 }
 return {view:async(id:string)=>(await snapshot(id)).view,act,kill};
}
export type MainQuestService=ReturnType<typeof createMainQuestService>;
