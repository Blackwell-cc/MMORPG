import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {LIVE_MAPS,switchesFor} from "../test-live-maps.mts";

const root=process.cwd();
if(process.env.UPCLASS_ENV==="production")throw Error("Local QA only");
// The release record (coord/current-runtime.json and coord/online-version.md) lists 16 maps.
const expected=[...LIVE_MAPS].sort();
assert.equal(expected.length,16,"Update the audit baseline for a new release");
if(process.env.UPCLASS_QA_HEALTH){
 const response=await fetch(process.env.UPCLASS_QA_HEALTH,{signal:AbortSignal.timeout(5000)});
 const health=await response.json() as {maps:string[]};
 assert.deepEqual([...health.maps].sort(),expected,"Update the recorded beta map list if health has changed");
}
Object.assign(process.env,switchesFor(expected));
process.env.UPCLASS_TUTORIAL="1";
process.env.UPCLASS_COMBAT_STATS="0";
process.env.UPCLASS_CHECKPOINT_WORKER="0";
const [{MAP_ROOMS},{MAP_LAYOUTS},{NPCS,NPC_BY_ID},{MAIN_QUEST_DATA},{SURVEY_POINTS,surveyPoint},{regionalQuestNpc},{EXP_TO_NEXT,MAX_LEVEL},{compileCollision,isBlocked},{questPointNpc,questMapPins,mainQuestMarker},{surveySpots},{mapPercent,worldFromMap,worldMapNpcs},{miniProjection,miniPoint},{createDurableServices},{createServer},{applyServerSwitches,serverSwitchesFromEnv},{setNoviceMode},{createServer:createVite},{default:config}]=await Promise.all([
 import("../../packages/shared/src/data/world.ts"),import("../../packages/shared/src/data/maps.ts"),import("../../packages/shared/src/data/npcs.ts"),import("../../packages/shared/src/data/main-quests.ts"),import("../../packages/shared/src/data/survey.ts"),import("../../packages/shared/src/data/regional-quest-npcs.ts"),import("../../packages/shared/src/data/progression.ts"),import("../../packages/shared/src/rules/collision.ts"),import("../../packages/client/src/logic/main-quest-marker.ts"),import("../../packages/client/src/logic/survey-spots.ts"),import("../../packages/client/src/logic/world-map.ts"),import("../../packages/client/src/art/hud/hud-math.ts"),import("../../packages/server/src/persistence/index.ts"),import("../../packages/server/src/app.ts"),import("../../packages/server/src/server-switches.ts"),import("../../packages/server/src/growth/novice-mode.ts"),import("vite"),import("../../packages/client/vite.config.ts")
]);
assert.deepEqual(Object.keys(MAP_ROOMS).sort(),expected);
assert.deepEqual(Object.keys(MAP_LAYOUTS).sort(),expected);
applyServerSwitches(serverSwitchesFromEnv());setNoviceMode(true);
const out=path.join(root,"coord/quest-world-qa/local/open-maps");
fs.mkdirSync(out,{recursive:true});
const publicDir=process.env.UPCLASS_QA_PUBLIC??path.join(root,"packages/client/public");
const run=Date.now(),services=createDurableServices(path.join(out,run+".sqlite"));
const svc=services.mainQuest!;
const byMap=new Map(expected.map(mapId=>[mapId,{mapId,npcs:0,surveys:0,accept:0,report:0,talk:0,inspect:0,maxSurveyOffset:0}]));
const qdata=MAIN_QUEST_DATA as readonly any[];
const squad=qdata.filter(q=>expected.includes(q.objectives.find((o:any)=>o.kind==="kill")?.target.mapId??surveyPoint(q.id,q.objectives[0].key)?.mapId));
let counter=0;
const same=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y)<.01;
function project(p:{mapId:string;x:number;y:number}){
 const layout=MAP_LAYOUTS[p.mapId]!;
 assert.ok(layout&&p.x>0&&p.x<layout.width&&p.y>0&&p.y<layout.height,p.mapId);
 const percent=mapPercent(p,layout),port={width:1000,height:562.5};
 const back=worldFromMap({x:percent.left*port.width/100,y:percent.top*port.height/100},port,layout)!;
 assert.ok(same(back,p),"map inverse "+p.mapId);
 for(const zoom of [1,1.5,2]){
  const pr=miniProjection(layout,p,zoom),xy=miniPoint(p,pr);
  assert.ok(same({x:(xy.x-pr.ox)/pr.scale,y:(xy.y-pr.oy)/pr.scale},p),"minimap inverse "+p.mapId);
 }
}
const artSource=fs.readFileSync(path.join(root,"packages/client/src/art/world/map-art.ts"),"utf8");
const visualSpots=new Map<string,{x:number;y:number;height:number;sprite?:string}>();
for(const mapId of expected){
 const layout=MAP_LAYOUTS[mapId]!,row=byMap.get(mapId)!;
 const world=compileCollision(layout);
 const npcs=NPCS.filter(n=>n.mapId===mapId&&n.role!=="ambient");
 for(const n of npcs){
  project(n);const around=[{x:n.x+80,y:n.y},{x:n.x-80,y:n.y},{x:n.x,y:n.y+80},{x:n.x,y:n.y-80}];assert.ok(around.some(p=>!isBlocked(world,p.x,p.y,18)),n.id+" accessible interaction range");
  const pin=worldMapNpcs([n])[0];assert.ok(pin&&same(pin,n),n.id);row.npcs++;
 }
 const dir=artSource.match(new RegExp('"'+mapId+'": "(art/[^"]+)"'))?.[1];
 assert.ok(dir,mapId);
 const sprites=JSON.parse(fs.readFileSync(path.join(publicDir,dir,"manifest.json"),"utf8")).sprites;
 const points=SURVEY_POINTS.filter(p=>p.mapId===mapId),spots=surveySpots(layout,sprites,points);
 for(let i=0;i<points.length;i++){
  const p=points[i]!,spot=spots[i]!;project(p);
  assert.equal(p.id,spot.pointId);assert.equal(isBlocked(world,p.x,p.y,18),false,p.id);
  assert.ok(spot.height>0&&Math.hypot(p.x-spot.x,p.y-spot.y)<=140,p.id);
  if(spot.sprite)assert.ok(fs.existsSync(path.join(publicDir,dir,sprites[spot.sprite].file)),spot.sprite);
  visualSpots.set(p.id,spot);row.surveys++;row.maxSurveyOffset=Math.max(row.maxSurveyOffset,Math.round(Math.hypot(p.x-spot.x,p.y-spot.y)*10)/10);
 }
}
async function seed(q:any,tag:string){
 const key="open-map-"+run+"-"+tag+"-"+(++counter);
 const id=(await services.save.loadOrCreatePlayer(key,"MapQA"+counter)).playerId;
 await services.save.applyKillReward({playerId:id,rewardId:"level",expGained:EXP_TO_NEXT.reduce((a,b)=>a+b,0),newLevel:MAX_LEVEL,newExp:0});
 for(let i=0;i<3;i++)await services.save.advanceQuest({playerId:id,questId:"guild-journey",goal:3,eventId:"guild"+i});
 const lane=q.lane??"main";
 const before=qdata.slice(0,qdata.indexOf(q)).filter(old=>(old.lane??"main")===lane).map(old=>old.id);
 for(const prior of new Set([...before,...(q.prerequisites??[])]))for(let i=0;i<2;i++)await services.save.advanceQuest({playerId:id,questId:prior,goal:2,eventId:"fixture"+i});
 const tracked=await svc.act(id,{questId:q.id,action:"track",requestId:"track"},"town-01",{x:0,y:0});
 assert.ok(tracked.ok,q.id+" track "+JSON.stringify(tracked));
 return {key,id};
}
function checkPin(view:any,kind:"accept"|"report"|"survey",p:any,survey?:any){
 project(p);
 const pin=questMapPins(view,survey).find(pin=>pin.kind===kind&&pin.questId===view.questId);
 assert.ok(pin&&pin.mapId===p.mapId&&same(pin,p),view.questId+" "+kind);
 if(kind!=="survey"){
  const npcId=questPointNpc(p,NPCS);
  const npc=npcId&&NPC_BY_ID.get(npcId);
  assert.ok(npc&&same(npc,p)&&mainQuestMarker(p,NPCS,kind==="accept").mark?.npcId===npc.id,view.questId+" npc");
 }else assert.ok(visualSpots.has(p.id),p.id);
}
async function accept(id:string,q:any){
 const view=await svc.view(id);
 assert.equal(view.questId,q.id);assert.equal(view.status,"available");
 checkPin(view,"accept",view.npc);
 assert.ok((await svc.act(id,{questId:q.id,action:"accept",requestId:"accept"},view.npc.mapId,view.npc)).ok,q.id);
 return view;
}
async function advance(id:string,q:any,stopAtSurvey:boolean){
 for(let guard=0;guard<8;guard++){
  const view=await svc.view(id);
  if(view.status==="ready")return view;
  const objective=view.objective!;assert.equal(view.status,"active",q.id);
  const step=q.objectives.find((o:any)=>o.key===objective.key)!;
  if(step.kind==="kill"){
   for(let i=objective.progress;i<objective.goal;i++)await svc.kill(id,{key:q.id+"-fixture-"+i,typeId:step.target.typeIds?.[0]??step.target.typeId,level:step.target.minLevel,mapId:step.target.mapId});
   continue;
  }
  const survey=surveyPoint(q.id,step.key);
  if(survey){
   assert.equal(objective.target.mapId,survey.mapId);
   assert.ok(same(objective.target,survey),q.id);
   checkPin(view,"survey",survey,survey);
   if(stopAtSurvey)return view;
   byMap.get(survey.mapId)!.inspect++;
  }else{
   checkPin(view,"report",objective.target);
   byMap.get(objective.target.mapId)!.talk++;
  }
  assert.ok((await svc.act(id,{questId:q.id,action:"interact",objectiveKey:objective.key,requestId:"inspect-"+guard},objective.target.mapId,objective.target,true)).ok,q.id);
 }
 throw Error(q.id+" did not finish");
}
for(const q of squad){
 const {id}=await seed(q,"audit");
 const offer=await accept(id,q);byMap.get(offer.npc.mapId)!.accept++;
 const ready=await advance(id,q,false);assert.equal(ready.status,"ready",q.id);
 checkPin(ready,"report",ready.npc);byMap.get(ready.npc.mapId)!.report++;
 assert.ok((await svc.act(id,{questId:q.id,action:"submit",requestId:"submit"},ready.npc.mapId,ready.npc)).ok,q.id);
}
const keys=[];
for(const mapId of expected){
 const regional=squad.find(q=>q.category==="regional"&&regionalQuestNpc(mapId)&&q.objectives[0].target.mapId===mapId);
 const quest=mapId==="town-01"?squad.find(q=>q.episode===2):regional??squad.find(q=>q.objectives.some((o:any)=>surveyPoint(q.id,o.key)?.mapId===mapId));
 assert.ok(quest,mapId+" quest fixture");
 if(mapId==="town-01"||regional){
  const {key,id}=await seed(quest,"offer");
  const view=await svc.view(id);const npc=view.npc;
  assert.equal(npc.mapId,mapId);checkPin(view,"accept",npc);
  const layout=MAP_LAYOUTS[mapId]!,world=compileCollision(layout);
  const spawn=[{x:npc.x-80,y:npc.y+40},{x:npc.x+80,y:npc.y+40},{x:npc.x,y:npc.y+80},{x:npc.x,y:npc.y-80}].find(p=>!isBlocked(world,p.x,p.y,18))??npc;
  await services.world.setLastMap(id,mapId,spawn);
  keys.push({key,mapId,stage:"offer",questId:quest.id,point:npc,world:{width:layout.width,height:layout.height}});
 }
 if(mapId!=="town-01"){
  const {key,id}=await seed(quest,"survey");
  await accept(id,quest);const view=await advance(id,quest,true);const point=view.objective!.target;
  assert.equal(point.mapId,mapId);assert.ok(visualSpots.has(point.id));
  await services.world.setLastMap(id,mapId,point);
  const layout=MAP_LAYOUTS[mapId]!;
  keys.push({key,mapId,stage:"survey",questId:quest.id,point,world:{width:layout.width,height:layout.height},contact:view.npc});
 }
}

const {TUTORIAL_TARGETS,POTION_SHOP_INTRO_TARGET}=await import("../../packages/shared/src/data/tutorial.ts");
const {CLASS_POWER_POINTS}=await import("../../packages/shared/src/data/class-power-quest.ts");
const {MAIN_QUEST_POINTS}=await import("../../packages/shared/src/data/main-quests.ts");
const {trainerPoint}=await import("../../packages/client/src/logic/class-path-control.ts");
const {storagePoint}=await import("../../packages/client/src/logic/storage-intro-control.ts");
const {giftPoint}=await import("../../packages/client/src/logic/level30-gift-control.ts");
const extraPoints=[
 ...Object.entries(TUTORIAL_TARGETS).flatMap(([name,p])=>p.kind==="npc"?[{name,...p,id:p.npcId,label:name}]:[]),
 {...POTION_SHOP_INTRO_TARGET as {mapId:string;x:number;y:number;npcId:string},id:"potion-seller",label:"ร้านยา",name:"potion"},
 {...trainerPoint(),name:"class-path"},{...storagePoint(),name:"storage"},{...giftPoint(),name:"gift30"},
 {...CLASS_POWER_POINTS["class-power-trainer"],name:"class-power"},{...MAIN_QUEST_POINTS.smith,name:"forge"}
];
for(const p of extraPoints){
 project(p);const npc=NPC_BY_ID.get(p.id)??NPCS.find(n=>n.mapId===p.mapId&&same(n,p));
 assert.ok(npc&&same(npc,p),p.name);
 const pin=questMapPins(undefined,undefined,[{...p,kind:"accept"}])[0]!;
 assert.ok(same(pin,p)&&pin.mapId===p.mapId,p.name);
}
project(CLASS_POWER_POINTS["class-power-dummy"]);
const townQuest=squad.find(q=>q.episode===2)!;
const {key:readyKey,id:readyId}=await seed(townQuest,"town-ready");
await accept(readyId,townQuest);const townReady=await advance(readyId,townQuest,false);const readyNpc=townReady.npc;
checkPin(townReady,"report",readyNpc);
const townLayout=MAP_LAYOUTS["town-01"]!,townWorld=compileCollision(townLayout);
const readySpawn=[{x:readyNpc.x-80,y:readyNpc.y+40},{x:readyNpc.x+80,y:readyNpc.y+40},{x:readyNpc.x,y:readyNpc.y+80}].find(p=>!isBlocked(townWorld,p.x,p.y,18))??readyNpc;
await services.world.setLastMap(readyId,"town-01",readySpawn);
keys.push({key:readyKey,mapId:"town-01",stage:"ready",questId:townQuest.id,point:readyNpc,world:{width:townLayout.width,height:townLayout.height}});
const audit={version:"46f0990f8 (release record)",mapCount:expected.length,quests:squad.length,maps:[...byMap.values()],supplemental:extraPoints.map(p=>({name:p.name,npc:p.id,mapId:p.mapId,x:p.x,y:p.y})),fixtures:keys.length,fixturePoints:keys.map(({key,...point})=>point)};
if(process.argv.includes("--compare-browser")){
 const previous=JSON.parse(fs.readFileSync(path.join(out,"browser-report.json"),"utf8"));
 assert.equal(previous.ok,true);assert.equal(previous.results.length,audit.fixturePoints.length);
 for(const f of audit.fixturePoints){
  const old=previous.results.find((r:any)=>r.mapId===f.mapId&&r.stage===f.stage);
  assert.ok(old&&old.questId===f.questId&&old.point.mapId===f.point.mapId&&same(old.point,f.point),f.mapId+" "+f.stage+" changed");
  if("contact" in f)assert.ok(old.readyContact?.mapId===f.contact.mapId&&same(old.readyContact,f.contact),f.mapId+" turn-in changed");
 }
 Object.assign(audit,{browserPointsCompared:audit.fixturePoints.length,changedBrowserPoints:0});
}
fs.writeFileSync(path.join(out,"audit.json"),JSON.stringify(audit,null,2));
console.log(JSON.stringify(audit));
if(process.argv.includes("--audit-only"))process.exit(0);
const server=createServer(services);await server.listen(2763,"127.0.0.1");
// Prefer tracked art from this integration branch, with the complete team public folder as the remaining read-only source.
const branchPublic=path.join(root,"packages/client/public");
const branchArt={name:"qa-branch-art",configureServer(vite:any){
 vite.middlewares.use((req:any,res:any,next:()=>void)=>{
  const url=decodeURIComponent(new URL(req.url??"/","http://localhost").pathname);
  if(!url.startsWith("/art/"))return next();
  const file=path.resolve(branchPublic,"."+url),relative=path.relative(branchPublic,file);
  if(relative.startsWith("..")||path.isAbsolute(relative)||!fs.existsSync(file)||!fs.statSync(file).isFile())return next();
  const type=({".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg",".svg":"image/svg+xml",".json":"application/json"} as Record<string,string>)[path.extname(file)];
  if(!type)return next();
  res.setHeader("Content-Type",type);fs.createReadStream(file).pipe(res);
 });
}};
const vite=await createVite({...config,plugins:[branchArt,...(config.plugins??[])],configFile:false,root:path.join(root,"packages/client"),publicDir,cacheDir:path.join(root,"node_modules/.quest-world-open-vite"),server:{host:"127.0.0.1",port:5207,strictPort:true,fs:{allow:[root,publicDir]}}});
await vite.listen();
const onlyMap=process.argv.find(arg=>arg.startsWith("--map="))?.slice(6);
const selected=process.argv.includes("--town-ready")?keys.filter(k=>k.stage==="ready"):onlyMap?keys.filter(k=>k.mapId===onlyMap):keys;
assert.ok(selected.length,"No matching fixtures");
fs.writeFileSync(path.join(out,"active.json"),JSON.stringify({url:"http://127.0.0.1:5207/?port=2763&play=warrior&mute=1",keys:selected}));
console.log("OPEN_MAP_QUEST_QA_READY");
