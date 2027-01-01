// Build the owner-directed continuation from live spawn plans, without changing map flags in the game.
import fs from "node:fs";
import assert from "node:assert/strict";
for (const key of ["UPCLASS_HOLLOWWOOD","UPCLASS_WEST_FIELDS","UPCLASS_CARAVAN_CAMP","UPCLASS_WINDMILL","UPCLASS_AMBER_BRIDGE"]) process.env[key]="1";
const [maps,{FARM_CROWD,farmCrowdPlans},{compileCollision,isBlocked,nearestFree},{expToNextLevel},{ITEM},{mainQuestReward},{MAIN_QUEST_DATA}]=await Promise.all([
 import("../packages/shared/src/data/maps.ts"),import("../packages/shared/src/data/farm-crowd.ts"),import("../packages/shared/src/rules/collision.ts"),import("../packages/shared/src/data/progression.ts"),
 import("../packages/shared/src/data/items.ts"),import("../packages/shared/src/data/quest-pace.ts"),import("../packages/shared/src/data/main-quests.ts")
]);
const arcs=JSON.parse(fs.readFileSync("data/Quest/continuation/design.json","utf8"));
const layout=(id:string)=>Object.values(maps).find((v:any)=>v&&typeof v==="object"&&v.id===id) as any;
const STEP=64,RADIUS=18;
type Point={x:number;y:number};
function routing(map:any,raw:Point){
 const world=compileCollision(map),entry=nearestFree(world,raw.x,raw.y,RADIUS);
 const cols=Math.floor(map.width/STEP),rows=Math.floor(map.height/STEP);
 const point=(k:number)=>({x:(k%cols+.5)*STEP,y:(Math.floor(k/cols)+.5)*STEP});
 const open=new Uint8Array(cols*rows);
 for(let k=0;k<open.length;k++){const p=point(k);if(!isBlocked(world,p.x,p.y,RADIUS))open[k]=1;}
 const clear=(a:Point,b:Point)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/8);for(let i=0;i<=n;i++){const u=n?i/n:0;if(isBlocked(world,a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,RADIUS))return false;}return true;};
 const choices=Array.from(open.keys()).filter(k=>open[k]).sort((a,b)=>Math.hypot(point(a).x-entry.x,point(a).y-entry.y)-Math.hypot(point(b).x-entry.x,point(b).y-entry.y));
 const start=choices.find(k=>Math.hypot(point(k).x-entry.x,point(k).y-entry.y)<200&&clear(entry,point(k)));
 assert.notEqual(start,undefined,map.id+" entry route");
 const prev=new Int32Array(open.length).fill(-2),queue=[start!];prev[start!]=-1;
 for(let i=0;i<queue.length;i++){const k=queue[i]!,x=k%cols,y=Math.floor(k/cols);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx!,ny=y+dy!;if(nx<0||nx>=cols||ny<0||ny>=rows)continue;const n=ny*cols+nx;if(!open[n]||prev[n]!==-2||!clear(point(k),point(n)))continue;prev[n]=k;queue.push(n);}}
 function at(home:Point){let best=-1,d=Infinity;for(const k of queue){const p=point(k),gap=Math.hypot(p.x-home.x,p.y-home.y);if(gap<d){best=k;d=gap;}}if(d>120)return undefined;
  const path:Point[]=[];for(let k=best;k>=0;k=prev[k]!)path.push(point(k));path.reverse();path.unshift(entry);
  return{point:point(best),path,distanceToHome:d};
 }
 return{at,entry,raw,reachableCells:queue.length};
}
const quests:any[]=[],cues:any[]=[],points:Record<string,any>={},targets:Record<string,any>={},parameters:Record<string,number>={},proofs:any[]=[];
const names:Record<string,string>={mina:"มีนา","kai-return":"ไค",luna:"ลูน่า"};
const actors=["mina","kai-return","luna","mina","kai-return","luna"];
const md=["# บทพูดเควสต่อเนื่องหลังตอน6","","คำสั่งเจ้าของ: ยากขึ้นและผลตอบแทนสูงขึ้น ตัวเลขใหม่เป็นชุดเล่นทดสอบ ไม่เปลี่ยนเพดาน/ตารางEXPหรือของดรอป","","| คิว | ตอน | ช่วง | คนพูด | บท |","|---|---|---|---|---|"];
let lastReward=mainQuestReward(MAIN_QUEST_DATA.find(q=>q.episode===6)!).baseExp;
for(let a=0;a<arcs.length;a++){
 const arc=arcs[a],map=layout(arc.map),previous=layout(a?arcs[a-1].map:"meadow-01");
 const incoming=map.links?.find((l:any)=>l.to===previous.id);assert.ok(incoming?.arrive,arc.map+" reciprocal entry");
 const route=routing(map,incoming.arrive),plans=farmCrowdPlans(arc.map);assert.ok(plans.length);
 for(let i=0;i<6;i++){
  const episode=7+a*6+i,id="main-return-"+String(episode).padStart(2,"0"),key=arc.keys[i],actor=actors[i]!,name=names[actor]!;
  const species=plans.filter(p=>p.def.codexKey===key&&p.def.level!>=arc.base+i);
  assert.ok(species.length,id+" live species");
  const types=[...new Map(species.map(p=>[p.def.typeId,p.def])).values()].sort((x,y)=>x.level!-y.level!);
  const min=types[0]!.level!,max=types.at(-1)!.level!,monster=types[0]!.name;
  let bound:any;
  for(const p of species.filter(p=>p.def.level===min)){const hit=route.at(p.home);if(hit){bound={...hit,home:p.home,typeId:p.def.typeId};break;}}
  assert.ok(bound,id+" reachable habitat");
  const goal=[15,20,20,25,25,30][i]!+a*3,parameter="episode"+String(episode).padStart(2,"0")+".monsterGoal";parameters[parameter]=goal;
  const ref="continuation-inspect-"+episode,label="จุดสำรวจ"+monster;
  points[ref]={id:ref,mapId:arc.map,...bound.point,label};
  targets[id]={id:"hunt-"+id,mapId:arc.map,...bound.point,label:monster+" Lv"+min+(max===min?"":"–"+max)};
  const base=Math.max(lastReward+50,Math.ceil(expToNextLevel(min)*.7/50)*50);lastReward=base;
  const hp=min>=31?ITEM.hpPotionL:min>=16?ITEM.hpPotionM:ITEM.hpPotionS,mp=min>=31?ITEM.mpPotionL:min>=16?ITEM.mpPotionM:ITEM.mpPotionS;
  const rewards={kind:"configured",experience:base,jobExperience:Math.floor(base/2),coins:65+(episode-7)*10,items:[{itemTypeId:hp,qty:i===5?3:2},{itemTypeId:mp,qty:i===5?2:1},...(episode===12?[{itemTypeId:ITEM.bagExpansion,qty:1}]:[])],approval:{status:"owner-directed-playtest-balance",task:"G10.73"},grantOnceOnSubmit:true,authority:"server/quest-completion"};
  const prefix="C"+String(episode).padStart(2,"0")+"-";
  const spoken=[
   ["accept",name,"รายงานเดิมช่วยได้มากเลย รอบนี้ช่วยล่า"+monster+goal+"ตัวที่"+arc.name+" แล้วสำรวจรอยทางบริเวณนั้นให้หน่อย"],
   ["accept","ผู้เล่น","ได้ครับ ผมจะดูทั้งทางไปและทางกลับ แล้วเอาสิ่งที่เจอมาบอก"],
   ["accept",name,arc.tips[i]+" ถ้ายาใกล้หมดก็กลับไปพักก่อนได้ งานที่ทำไว้ยังอยู่"],
   ["inspect","ระบบ",arc.notes[i]],
   ["ready",name,"กลับมาแล้ว เป็นยังไงบ้าง ตรงนั้นยังผ่านได้ไหม"],
   ["ready","ผู้เล่น",arc.notes[i]+" ผมจดตำแหน่งไว้แล้วครับ"],
   ["completed",name,i===5?(a===5?"ขอบคุณนะ รายงานทั้งหกพื้นที่ต่อกันแล้ว ส่วนคนที่ทำเครื่องหมายไว้ เรายังต้องหาคำตอบกันต่อ":"ขอบคุณนะ ข้อมูลแถวนี้ครบแล้ว เดี๋ยวเราต่อเส้นทางไป"+arcs[a+1].name+"กัน"):"ขอบคุณนะ ฉันจะเติมข้อมูลนี้ลงรายงาน แล้วเราค่อยไปตรวจจุดถัดไป"]
  ];
  const ids=spoken.map((line,j)=>{const cid=prefix+String(j+1).padStart(2,"0");md.push("| "+[cid,episode,...line].join(" | ")+" |");cues.push({id:cid,episode,kind:"main",speakerName:line[1],speaker:line[1]==="ระบบ"?"system":line[1]==="ผู้เล่น"?"player":actor,text:line[2],source:{file:"dialogue.md",line:md.length}});return cid;});
  quests.push({id,episode,title:arc.titles[i],mapName:arc.name,about:name+"ให้ล่า"+monster+" Lv "+min+(max===min?"":"–"+max)+" ที่"+arc.name+" แล้วสำรวจจุดล่า",recommendedLevel:[min,max],prerequisites:["main-return-"+String(episode-1).padStart(2,"0")],acceptor:actor,submitTo:actor,mode:"sequential-objectives",
   objectives:[{key:"hunt",kind:"kill",goal:null,after:[],readLevelFrom:"server-monster-definition-at-credited-kill",target:{mapId:arc.map,typeId:types[0]!.typeId,typeIds:types.map(t=>t.typeId),monsterDataKey:key,minLevel:min,maxLevel:max,quantity:goal,enforceLevelFilter:true},credit:"server-confirmed-after-accept",goalParameter:parameter},
   {key:"inspect-region",kind:"inspect-confirm",goal:1,after:["hunt"],target:ref,credit:"server-confirmed-after-accept"}],
   acceptCues:ids.slice(0,3),readyCues:ids.slice(4,6),completedCues:[ids[6]],scenes:[{key:"inspect-region",cues:[ids[3]],trigger:"accepted-and-hunt-complete-explicit-confirm",repeatable:true,objective:"inspect-region",requires:["hunt"]}],repeatRules:[],
   completionEffect:{unlock:episode===42?null:"main-return-"+String(episode+1).padStart(2,"0"),showTutorialFlag:false,changeClass:false},recommendedLevelIsGate:false,reward:rewards,replayable:false,acceptPolicy:"explicit-accept-after-prerequisites",submitPolicy:"explicit-confirm-after-all-objectives; server-persists-before-success",stepsProposedForIntegration:false,navigationSiteIds:[id]});
  proofs.push({questId:id,mapId:arc.map,entryLinkId:incoming.id,rawEntry:route.raw,entry:route.entry,reachableCells:route.reachableCells,monsterHome:bound.home,typeId:bound.typeId,point:bound.point,distanceToHome:bound.distanceToHome,path:bound.path});
 }
}
const outputs:Record<string,string>={
 "data/Quest/continuation/quests.json":JSON.stringify({formatVersion:1,task:"G10.73",status:"implemented-pending-head-review",runtimeEnabled:true,parameters,quests,points,targets,cues},null,2)+"\n",
 "data/Quest/continuation/dialogue.md":md.join("\n")+"\n",
 "data/Quest/continuation/routes.json":JSON.stringify({radius:RADIUS,step:STEP,source:"current farmCrowdPlans; map flags enabled in generator process only",routes:proofs},null,2)+"\n"
};
const summary=["# เควสหลักต่อเนื่องตอน7–42","","ใช้มอนและฝูงที่มีในเกม6แผนที่ ไม่เปลี่ยนตอน1–6 เพดาน50 ตารางEXP ราคาหรือเรทดรอป รางวัลสูงขึ้นต่อจากตอน6ที่ให้1600Base/800Job/40เงิน","","| ตอน | แผนที่ / งาน | ล่า | Base / Job EXP | เหรียญ | ไอเทม |","|---|---|---|---:|---:|---|"];
for(const q of quests)summary.push("| "+[q.episode,q.mapName+" · "+q.title,q.objectives[0].target.typeId+" ×"+parameters[q.objectives[0].goalParameter],q.reward.experience+" / "+q.reward.jobExperience,q.reward.coins,q.reward.items.map((it:any)=>it.itemTypeId+"×"+it.qty).join(" ")].join(" | ")+" |");
summary.push("","จำนวนและEXPเป็นสมดุลสำหรับเล่นทดสอบ ไม่ใช่เวลาที่วัดแล้ว รางวัลBaseอิง70%ของขั้นเลเวลมอนจากตารางปัจจุบัน ปัดขึ้นทีละ50และเพิ่มจากตอนก่อน Jobครึ่งหนึ่ง เงิน65→415และยาเล็ก/กลาง/ใหญ่ตามระดับ","", "ทุกตอนต้องรับก่อนล่า ล่าตรงชนิด/ช่วงระดับ/แมพ แล้วกดยืนยันสำรวจและส่งกับผู้ให้ในเมือง รางวัลครั้งเดียว ไม่บังคับล่าบอส/สุ่มของเควส/จับเวลา/ห้ามยา ไม่เปิดแมพหรือคลาสให้เอง","", "ต้นฉบับบทพูด dialogue.md, เป้า/รางวัล quests.json, หลักฐานเดิน routes.json; สร้างด้วย node --import tsx tools/main-quest-continuation.mts และ node coord/generate-main-quest-runtime.mjs");
outputs["data/Quest/continuation/README.md"]=summary.join("\n")+"\n";
for(const [file,text]of Object.entries(outputs)){if(process.argv.includes("--check"))assert.equal(fs.readFileSync(file,"utf8").replaceAll("\r\n","\n"),text,file);else fs.writeFileSync(file,text);}
console.log("Continuation: "+quests.length+" quests, "+cues.length+" cues, "+proofs.length+" collision-safe habitat routes");
