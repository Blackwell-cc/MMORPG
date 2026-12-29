import fs from "node:fs";
import assert from "node:assert/strict";
import {applyExpGain} from "../packages/shared/src/rules/progression.ts";
import {expAfterLevelGap} from "../packages/shared/src/data/progression.ts";
import {farmCrowdPlans} from "../packages/shared/src/data/farm-crowd.ts";
const pack=JSON.parse(fs.readFileSync("data/Quest/continuation/quests.json","utf8"));
let state={level:10,exp:890};const rows=[];
for(const q of pack.quests){
 const t=q.objectives[0].target,defs=[...new Map(farmCrowdPlans(t.mapId).filter(x=>t.typeIds.includes(x.def.typeId)).map(x=>[x.def.typeId,x.def])).values()];
 const before=state.level;assert.ok(before>=t.minLevel-1&&before<=t.maxLevel+1,q.id+" level drift");
 for(let n=0;n<t.quantity;n++){const d=defs[n%defs.length]!;state=applyExpGain(state.level,state.exp,expAfterLevelGap(d.exp,state.level,d.level!));}
 state=applyExpGain(state.level,state.exp,q.reward.experience);
 rows.push({quest:q.id,map:q.mapName,levelBefore:before,target:[t.minLevel,t.maxLevel],goal:t.quantity,baseReward:q.reward.experience,levelAfter:state.level,expAfter:state.exp});
}
const result=JSON.stringify({kind:"deterministic base EXP only; no elapsed-time/buff/party/gear simulation",start:{level:10,exp:890},basis:"existing episode2-6 fixture lower bound; actual new player kills may add more EXP",rows},null,2)+"\n";
const file="data/Quest/continuation/level-scenario.json";
if(process.argv.includes("--check"))assert.equal(fs.readFileSync(file,"utf8").replaceAll("\r\n","\n"),result);else fs.writeFileSync(file,result);
console.log("36 main steps stay within target band ±1 in this base-EXP scenario; end level "+state.level);
