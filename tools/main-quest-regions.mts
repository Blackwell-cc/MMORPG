// Regional companion data: generated only from current live crowd plans and collision layouts.
import fs from 'node:fs';
import assert from 'node:assert/strict';
// Read switches before imports; these affect this generator process only.
const flags = [...fs.readFileSync('packages/shared/src/data/west-access.ts','utf8').matchAll(/process\.env\.(UPCLASS_\w+)/g)].map(m=>m[1]!);
for(const key of flags) process.env[key]='1';
const [maps,{WILD_CROWD,NATIVE_CROWD,wildCrowdPlans},{FARM_CROWD,farmCrowdPlans},{compileCollision,isBlocked,nearestFree},{expToNextLevel,MAX_LEVEL},{ITEM}]=await Promise.all([
 import('../packages/shared/src/data/maps.ts'),import('../packages/shared/src/data/wild-crowd.ts'),import('../packages/shared/src/data/farm-crowd.ts'),import('../packages/shared/src/rules/collision.ts'),import('../packages/shared/src/data/progression.ts'),import('../packages/shared/src/data/items.ts')
]);
const design=JSON.parse(fs.readFileSync('data/Quest/continuation/regions-design.json','utf8').replace(/^\uFEFF/,''));
const layouts=Object.values(maps).filter((m:any)=>m&&typeof m==='object'&&typeof m.id==='string'&&m.width&&m.height) as any[];
const byId=new Map(layouts.map(m=>[m.id,m]));
const map=(id:string)=>{const m=byId.get(id);assert.ok(m,'missing layout '+id);return m;};
const RADIUS=18;
type Point={x:number;y:number};
const routeCache=new Map<string,any>();
function routing(m:any,raw:Point,step=64){
 const cacheKey=m.id+':'+raw.x+':'+raw.y+':'+step;if(routeCache.has(cacheKey))return routeCache.get(cacheKey);
 const world=compileCollision(m),entry=nearestFree(world,raw.x,raw.y,RADIUS),cols=Math.floor(m.width/step),rows=Math.floor(m.height/step);
 const point=(k:number)=>({x:(k%cols+.5)*step,y:(Math.floor(k/cols)+.5)*step});
 const clear=(a:Point,b:Point)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/8);for(let i=0;i<=n;i++){const u=n?i/n:0;if(isBlocked(world,a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,RADIUS))return false;}return true;};
 const open=new Uint8Array(cols*rows);for(let k=0;k<open.length;k++){const p=point(k);if(!isBlocked(world,p.x,p.y,RADIUS))open[k]=1;}
 const choices=Array.from(open.keys()).filter(k=>open[k]).sort((a,b)=>Math.hypot(point(a).x-entry.x,point(a).y-entry.y)-Math.hypot(point(b).x-entry.x,point(b).y-entry.y));
 const start=choices.find(k=>Math.hypot(point(k).x-entry.x,point(k).y-entry.y)<200&&clear(entry,point(k)));assert.notEqual(start,undefined,m.id+' entry route');
 const prev=new Int32Array(open.length).fill(-2),queue=[start!];prev[start!]=-1;
 for(let i=0;i<queue.length;i++){const k=queue[i]!,x=k%cols,y=Math.floor(k/cols);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx!,ny=y+dy!;if(nx<0||nx>=cols||ny<0||ny>=rows)continue;const n=ny*cols+nx;if(!open[n]||prev[n]!==-2||!clear(point(k),point(n)))continue;prev[n]=k;queue.push(n);}}
 function at(home:Point,maxDistance=120){let best=-1,d=Infinity;for(const k of queue){const p=point(k),gap=Math.hypot(p.x-home.x,p.y-home.y);if(gap<d){best=k;d=gap;}}if(d>maxDistance)return undefined;
  const path:Point[]=[];for(let k=best;k>=0;k=prev[k]!)path.push(point(k));path.reverse();path.unshift(entry);
  // A free exact destination is preferable to an approximate grid centre.
  const exact=!isBlocked(world,home.x,home.y,RADIUS)&&clear(point(best),home);if(exact)path.push({x:home.x,y:home.y});
  for(let i=1;i<path.length;i++)assert.ok(clear(path[i-1]!,path[i]!),m.id+' clear segment');
  return{point:exact?{x:home.x,y:home.y}:point(best),path,distanceToHome:exact?0:d};
 }
 const result={at,entry,raw,reachableCells:queue.length,step};routeCache.set(cacheKey,result);return result;
}
// A map whose monster file places its own spawns (NATIVE_CROWD) joined after the survey tasks: its hunts are appended, so older episode and cue ids stay.
// (G10.99) A native map whose whole band is above the level cap (Whitecrown Lv60+) gets no hunts yet: nobody could accept them. Its survey stays as it is.
const LIVE_NATIVE:typeof NATIVE_CROWD=Object.fromEntries(Object.entries(NATIVE_CROWD).filter(([,c])=>c.band[0]<=MAX_LEVEL));
const CROWD:Record<string,{entrance:string}>={...WILD_CROWD,...LIVE_NATIVE};
const HUNT_MAPS=Object.keys(CROWD).length,FIRST_LATE=95;
const huntEpisode=(a:number,stage:number)=>a<14?43+a*3+stage:FIRST_LATE+(a-14)*3+stage;
// Graph paths start at the existing meadow; each hop must have a destination-side reciprocal link.
const paths=new Map<string,string[]>([['meadow-01',['meadow-01']]]),pending=['meadow-01'];
for(let i=0;i<pending.length;i++){const id=pending[i]!;for(const l of map(id).links??[]){if(!l.to||!byId.has(l.to)||paths.has(l.to))continue;assert.ok(map(l.to).links?.some((back:any)=>back.to===id&&back.arrive),'reciprocal '+id+' -> '+l.to);paths.set(l.to,[...paths.get(id)!,l.to]);pending.push(l.to);}}
const allHunting=[...Object.keys(FARM_CROWD),...Object.keys(CROWD)];
assert.equal(HUNT_MAPS,15);assert.equal(design.hunting.length,HUNT_MAPS);assert.deepEqual(design.hunting.map((a:any)=>a.map).sort(),Object.keys(CROWD).sort());
assert.equal(allHunting.length,21);for(const id of [...allHunting,...design.survey.map((a:any)=>a.map)])assert.ok(paths.has(id),'reachable graph '+id);
const quests:any[]=[],cues:any[]=[],points:Record<string,any>={},targets:Record<string,any>={},parameters:Record<string,number>={},proofs:any[]=[];
const actors=['mina','kai-return','luna'],names:Record<string,string>={mina:'มีนา','kai-return':'ไค',luna:'ลูน่า'};
const md=['# บทพูดเควสภูมิภาคและสำรวจ','','คิว RG43–84 RG95–97 และ SV85–92 เป็นรหัสอ้างอิง ไม่ใช่ตอนเส้นหลัก ตัวเลขรางวัลเป็นสมดุลสำหรับเล่นทดสอบ','','| คิว | อ้างอิง | ช่วง | คนพูด | บท |','|---|---|---|---|---|'];
function dialogue(episode:number,category:string,actor:string,spoken:string[][]){return spoken.map((line,j)=>{const id=(category==='regional'?'RG':'SV')+episode+'-'+String(j+1).padStart(2,'0');md.push('| '+[id,episode,...line].join(' | ')+' |');cues.push({id,episode,kind:category,speakerName:line[1],speaker:line[1]==='ระบบ'?'system':line[1]==='ผู้เล่น'?'player':actor,text:line[2],source:{file:'regions-dialogue.md',line:md.length}});return id;});}
function reward(level:number,stage:number,survey=false){const base=survey?design.balance.surveyExperience[stage]:Math.floor(expToNextLevel(Math.min(level,MAX_LEVEL-1))*design.balance.huntExpFractions[stage]);const hp=level>=31?ITEM.hpPotionL:level>=16?ITEM.hpPotionM:ITEM.hpPotionS,mp=level>=31?ITEM.mpPotionL:level>=16?ITEM.mpPotionM:ITEM.mpPotionS;
 return{kind:'configured',experience:base,jobExperience:Math.floor(base/2),coins:survey?design.balance.surveyCoins[stage]:35+level*5+stage*15,items:survey?[]:[{itemTypeId:hp,qty:stage+2},{itemTypeId:mp,qty:stage+1}],approval:{status:'owner-directed-playtest-balance',task:'G10.73'},grantOnceOnSubmit:true,authority:'server/quest-completion'};}
function common(id:string,episode:number,arc:any,stage:number,category:string,actor:string,level:number[],ids:string[]){return{id,episode,lane:arc.map,category,displayCategory:category==='regional'?'เควสภูมิภาค':'เควสสำรวจ',title:(category==='regional'?['เปิดทางล่า','ตรวจแนวกลาง','สำรวจแนวลึก']:['ตรวจทางเข้า','ตรวจทางต่อ'])[stage],mapName:arc.name,recommendedLevel:level,minPlayerLevel:category==='survey'?arc.minPlayerLevel:Math.max(10,level[0]!-1),prerequisites:[stage?id.replace(/\d\d$/,String(stage).padStart(2,'0')):'main-return-06'],acceptor:actor,submitTo:actor,mode:'sequential-objectives',acceptCues:ids.slice(0,3),readyCues:ids.slice(4,6),completedCues:[ids[6]],repeatRules:[],completionEffect:{unlock:stage===(category==='regional'?2:1)?null:id.replace(/\d\d$/,String(stage+2).padStart(2,'0')),showTutorialFlag:false,changeClass:false},recommendedLevelIsGate:false,minPlayerLevelIsGate:true,replayable:false,acceptPolicy:'explicit-accept-after-prerequisites-and-min-player-level',submitPolicy:'explicit-confirm-after-all-objectives; server-persists-before-success',stepsProposedForIntegration:false,navigationSiteIds:[id]};}
for(let a=0;a<design.hunting.length;a++){
 const arc=design.hunting[a],m=map(arc.map),entrance=m.links.find((l:any)=>l.id===CROWD[arc.map]!.entrance);assert.ok(entrance?.to&&entrance.arrive,'entry '+arc.map);
 assert.ok(map(entrance.to).links.some((l:any)=>l.to===arc.map),'entry reciprocal '+arc.map);
 const plans=wildCrowdPlans(arc.map);let route=routing(m,entrance.arrive),lastLevel=0,lastReward=0;
 for(let stage=0;stage<3;stage++){
  const episode=huntEpisode(a,stage),id='regional-'+arc.map+'-'+String(stage+1).padStart(2,'0'),key=arc.keys[stage],actor=actors[stage]!,name=names[actor]!;
  const species=plans.filter(p=>p.def.codexKey===key),types=[...new Map(species.map(p=>[p.def.typeId,p.def])).values()].sort((x,y)=>x.level!-y.level!||x.typeId.localeCompare(y.typeId));assert.ok(types.length,'actual species '+id);
  const min=types[0]!.level!,max=types.at(-1)!.level!,monster=types[0]!.name;assert.ok(min>=lastLevel&&min<=MAX_LEVEL&&max<=(arc.map==="shadowveil-pavilion-01"?57:arc.map==="embercliff-flats-01"?58:arc.map==="sun-ruins-01"?52:MAX_LEVEL),id+' level sequence');lastLevel=min;
  let bound:any;for(const p of species.filter(p=>p.def.level===min)){const hit=route.at(p.home);if(hit){bound={...hit,home:p.home,typeId:p.def.typeId};break;}}
  if(!bound){route=routing(m,entrance.arrive,32);for(const p of species.filter(p=>p.def.level===min)){const hit=route.at(p.home);if(hit){bound={...hit,home:p.home,typeId:p.def.typeId};break;}}}assert.ok(bound,'reachable actual habitat '+id);
  const goal=design.balance.huntGoals[stage],parameter='regional.'+arc.map+'.'+(stage+1)+'.goal';assert.equal(parameters[parameter],undefined);parameters[parameter]=goal;
  const ref='regional-inspect-'+arc.map+'-'+(stage+1);points[ref]={id:ref,mapId:arc.map,...bound.point,label:'แนวล่า'+monster};targets[id]={id:'hunt-'+id,mapId:arc.map,...bound.point,label:monster+' Lv'+min+(max===min?'':'–'+max)};
  const observation=['แนวทางเข้ายังผ่านได้ มีมอนอยู่ตามแนวทางเดิม','แนวกลางยังมีทางเลี่ยง กลับไปเติมยาได้','แนวลึกยังเดินกลับทางเดิมได้ ต้องระวังมอนรอบตัว'][stage]!;
  const ids=dialogue(episode,'regional',actor,[['accept',name,'ช่วยล่า'+monster+' '+goal+' ตัวที่'+arc.name+' แล้วตรวจแนวล่าด้วยนะ'],['accept','ผู้เล่น','ได้ครับ ผมจะดูทางกลับไว้ด้วย'],['accept',name,'เตรียมยาให้พอ ถ้าลำบากก็กลับมาพักก่อนได้'],['inspect','ระบบ',observation],['ready',name,'กลับมาแล้ว ทางแถวนั้นเป็นยังไงบ้าง'],['ready','ผู้เล่น',observation+'ครับ'],['completed',name,stage===2?'ขอบคุณนะ ข้อมูลพื้นที่นี้ครบแล้ว ไปเลือกงานพื้นที่อื่นต่อได้เลย':'ขอบคุณนะ ได้ข้อมูลแนวนี้แล้ว ถ้าพร้อมค่อยไปต่อกัน']]);
  const q={...common(id,episode,arc,stage,'regional',actor,[min,max],ids),about:name+' · '+arc.name+' · ล่า'+monster+' Lv'+min+(max===min?'':'–'+max)+' แล้วตรวจแนวล่า',objectives:[{key:'hunt',kind:'kill',goal:null,after:[],readLevelFrom:'server-monster-definition-at-credited-kill',target:{mapId:arc.map,typeId:types[0]!.typeId,typeIds:types.map(t=>t.typeId),monsterDataKey:key,minLevel:min,maxLevel:max,quantity:goal,enforceLevelFilter:true},credit:'server-confirmed-after-accept',goalParameter:parameter},{key:'inspect-region',kind:'inspect-confirm',goal:1,after:['hunt'],target:ref,credit:'server-confirmed-after-accept'}],scenes:[{key:'inspect-region',cues:[ids[3]],trigger:'accepted-and-hunt-complete-explicit-confirm',repeatable:true,objective:'inspect-region',requires:['hunt']}],reward:reward(min,stage)};
  assert.ok(q.reward.experience>lastReward);assert.ok(q.reward.experience<=expToNextLevel(Math.min(min,MAX_LEVEL-1))*.45);lastReward=q.reward.experience;quests.push(q);
  proofs.push({questId:id,mapId:arc.map,mapPathFromMeadow:[...paths.get(entrance.to)!,arc.map],entryLinkId:entrance.id,entryFromMapId:entrance.to,entrySource:'destination-layout.links[entryLinkId].arrive',rawEntry:route.raw,entry:route.entry,step:route.step,reachableCells:route.reachableCells,monsterHome:bound.home,typeId:bound.typeId,point:bound.point,distanceToHome:bound.distanceToHome,path:bound.path});
 }
}
for(let a=0;a<design.survey.length;a++){
 const arc=design.survey[a],m=map(arc.map),entrance=m.links.find((l:any)=>l.to===arc.entryFrom);assert.ok(entrance?.arrive,'survey entry '+arc.map);
 const live=LIVE_NATIVE[arc.map];assert.equal(wildCrowdPlans(arc.map).length+farmCrowdPlans(arc.map).length>0,!!NATIVE_CROWD[arc.map],'survey crowd '+arc.map);if(live){assert.deepEqual(arc.recommendedLevel,[...live.band]);assert.equal(arc.minPlayerLevel,live.band[0]-1);}
 let route=routing(m,entrance.arrive);
 for(let stage=0;stage<2;stage++){
  const episode=85+a*2+stage,id='survey-'+arc.map+'-'+String(stage+1).padStart(2,'0'),actor=actors[(a+stage)%3]!,name=names[actor]!,gate=m.links.find((l:any)=>l.id===arc.links[stage]);assert.ok(gate?.arrive,'visible gate '+id);
  // Survey point sits at a real authored gate approach, never an invented invisible object.
  let bound=route.at(gate.arrive,120);if(!bound){route=routing(m,entrance.arrive,32);bound=route.at(gate.arrive,120);}assert.ok(bound,'reachable survey approach '+id);
  const ref='survey-inspect-'+arc.map+'-'+(stage+1),label='จุดพักหน้าประตู'+gate.label;points[ref]={id:ref,mapId:arc.map,...bound.point,label};targets[id]={id:'hunt-'+id,mapId:arc.map,...bound.point,label};
  const observation='จุดพักหน้าประตู'+gate.label+'ยังเดินถึงได้';
  const ids=dialogue(episode,'survey',actor,[['accept',name,'ช่วยไปดู'+label+'ที่'+arc.name+'ให้หน่อย'],['accept','ผู้เล่น','ได้ครับ ผมจะจดทางกลับไว้ด้วย'],['accept',name,live?'แค่ไปดูทางแล้วกลับมารายงานก็พอ ระวังมอนระหว่างทางด้วยนะ':'แถวนั้นยังไม่มีงานล่า แค่ไปดูทางแล้วกลับมารายงานก็พอ'],['inspect','ระบบ',observation],['ready',name,'ไปถึงจุดพักแล้วใช่ไหม ทางเดินเป็นยังไงบ้าง'],['ready','ผู้เล่น',observation+'ครับ'],['completed',name,stage?'ขอบคุณนะ เส้นทางสำรวจตรงนี้ครบแล้ว':'ขอบคุณนะ คราวหน้าช่วยดูทางถัดไปอีกจุดนะ']]);
  quests.push({...common(id,episode,arc,stage,'survey',actor,arc.recommendedLevel,ids),levelBasis:arc.levelBasis,about:name+' · '+arc.name+' · ตรวจจุดพักหน้าประตูแล้วกลับมารายงาน',objectives:[{key:'inspect-region',kind:'inspect-confirm',goal:1,after:[],target:ref,credit:'server-confirmed-after-accept'}],scenes:[{key:'inspect-region',cues:[ids[3]],trigger:'accepted-explicit-confirm',repeatable:true,objective:'inspect-region',requires:[]}],reward:reward(arc.minPlayerLevel,stage,true)});
  proofs.push({questId:id,mapId:arc.map,mapPathFromMeadow:[...paths.get(arc.entryFrom)!,arc.map],entryLinkId:entrance.id,entryFromMapId:arc.entryFrom,entrySource:'destination-layout.links[entryLinkId].arrive',rawEntry:route.raw,entry:route.entry,step:route.step,reachableCells:route.reachableCells,visibleGateId:gate.id,gateApproach:gate.arrive,point:bound.point,distanceToApproach:bound.distanceToHome,path:bound.path});
 }
}
// Prove geometric travel for every graph hop used by any quest, including intermediate maps.
const travelProofs:any[]=[],travelSeen=new Set<string>();
for(const path of [...allHunting,...design.survey.map((a:any)=>a.map)].map(id=>paths.get(id)!).concat(proofs.map(p=>p.mapPathFromMeadow))){
 for(let hop=0;hop<path.length-1;hop++){
  const id=path[hop]!,next=path[hop+1]!,previous=hop?path[hop-1]!:null,m=map(id);
  const incoming=previous?m.links.find((l:any)=>l.to===previous):null,raw=previous?incoming?.arrive:m.spawn;assert.ok(raw,'travel local arrive '+id);
  const gate=m.links.find((l:any)=>l.to===next);assert.ok(gate,'travel exit '+id+' to '+next);
  const key=id+':'+(previous??'spawn')+':'+gate.id;if(travelSeen.has(key))continue;travelSeen.add(key);
  let route=routing(m,raw),bound=route.at(gate,gate.radius??60);if(!bound){route=routing(m,raw,32);bound=route.at(gate,gate.radius??60);}assert.ok(bound,'reachable world gate '+key);
  const back=map(next).links.find((l:any)=>l.to===id);assert.ok(back?.arrive,'destination reciprocal arrive '+key);
  travelProofs.push({mapId:id,entryFromMapId:previous,entryLinkId:incoming?.id??null,rawEntry:raw,entry:route.entry,exitLinkId:gate.id,toMapId:next,gateCenter:{x:gate.x,y:gate.y},gateRadius:gate.radius??60,point:bound.point,distanceToGate:bound.distanceToHome,destinationEntryLinkId:back.id,destinationArrival:back.arrive,step:route.step,path:bound.path});
 }
}
const TOTAL=HUNT_MAPS*3+design.survey.length*2;
assert.equal(quests.length,TOTAL);assert.equal(cues.length,TOTAL*7);assert.equal(new Set(quests.map(q=>q.id)).size,TOTAL);assert.equal(new Set(quests.map(q=>q.episode)).size,TOTAL);assert.equal(new Set(cues.map(c=>c.id)).size,TOTAL*7);assert.equal(Object.keys(parameters).length,HUNT_MAPS*3);
for(const q of quests){assert.ok(q.minPlayerLevel>=10&&q.minPlayerLevel<=MAX_LEVEL);assert.ok(q.about.length<=100,q.id+' about length '+q.about.length);assert.ok(q.title.length<=20);for(const key of [...q.acceptCues,...q.readyCues,...q.completedCues,...q.scenes.flatMap((s:any)=>s.cues)])assert.ok(cues.some(c=>c.id===key));}
for(const q of quests){
 for(const prerequisite of q.prerequisites)assert.ok(prerequisite==='main-return-06'||quests.some(p=>p.id===prerequisite&&p.lane===q.lane&&p.episode<q.episode),q.id+' lane prerequisite');
 assert.equal(proofs.filter(p=>p.questId===q.id).length,1,q.id+' route proof');
 if(q.category==='survey'){assert.ok(q.objectives.every((o:any)=>o.kind==='inspect-confirm'));assert.ok(q.reward.experience<=120);assert.equal(q.reward.items.length,0);}
 else{const target=q.objectives[0].target;assert.equal(target.quantity,parameters[q.objectives[0].goalParameter]);assert.ok(target.typeIds.includes(target.typeId));}
}
for(const cue of cues){assert.ok(md[cue.source.line-1]!.includes(cue.id));assert.ok(md[cue.source.line-1]!.includes(cue.text));}
const coverage={layoutConstants:byId.size,playableMapIds:[...byId.keys()].sort(),huntingMapIds:allHunting.sort(),existingMainHuntingMapIds:Object.keys(FARM_CROWD).sort(),regionalHuntingMapIds:design.hunting.map((a:any)=>a.map),surveyMapIds:design.survey.map((a:any)=>a.map),noMonsterSurvey:true,surveyMapsWithCrowd:design.survey.map((a:any)=>a.map).filter((id:string)=>LIVE_NATIVE[id]),graphReachableFromMeadow:paths.size};
const out:Record<string,string>={
 'data/Quest/continuation/regions.json':JSON.stringify({formatVersion:1,task:'G10.73',status:'implemented-pending-head-review',runtimeEnabled:true,scope:'45 regional hunts in 15 live-crowd maps; 8 surveys in 4 maps, one of them (jadecrag-valley-01) with a live crowd; main1–42 unchanged',levelCap:MAX_LEVEL,coverage,parameters,quests,points,targets,cues},null,2)+'\n',
 'data/Quest/continuation/regions-dialogue.md':md.join('\n')+'\n',
 'data/Quest/continuation/regions-routes.json':JSON.stringify({radius:RADIUS,steps:[64,32],source:'actual wildCrowdPlans homes; destination-side reciprocal arrive; collision BFS sampled every 8px; process-only map flags',coverage,travelRoutes:travelProofs,routes:proofs},null,2)+'\n'
};
const readme=['# เควสภูมิภาคและสำรวจ G10.73','','ยืนยันขอบเขต: ครบทุกแมพที่รองรับในเกมปัจจุบัน ชุดนี้เพิ่มสายเสริม 15 แมพล่าจริง × 3 งาน และ 4 แมพสำรวจ × 2 งาน (หุบเขาศิลาหยกมีทั้งสองแบบ G6.223) รวม 53 งาน แยกจากตอนหลัก 1–42 ไม่เปลี่ยนแมพ มอน ของดรอป ราคา ตาราง EXP หรือเพดาน50','','เควสภูมิภาคเริ่มหลัง main-return-06 และถึงระดับขั้นต่ำ max(10,ระดับมอนต้นงาน−1) ต่อได้ตาม lane ของแมพโดยไม่ต้องทำเส้นหลักถึง42 งานที่สอง/สามต้องจบงานก่อนในสายเดียวกัน รหัสอ้างอิง43–92 และ95–97 ไม่ใช่ตอนหลัก UIใช้ displayCategory และ title ไม่มีหมายเลขตอน','','รางวัลยังเป็นค่าทดสอบ: ล่า20/25/30ตัว ได้30%/37.5%/45%ของขั้นEXPปัจจุบันตามระดับมอนต้นงาน Jobครึ่งหนึ่ง เงิน35+ระดับ×5+ขั้น×15 ยาHP2/3/4 MP1/2/3ขวด ใช้ขนาดSก่อน16 Mตั้งแต่16 Lตั้งแต่31 ไม่มีไอเทมใหม่ ต้องล่าก่อนแล้วกดยืนยันสำรวจที่ฝูงจริง และส่งกับมีนา/ไค/ลูน่าในเมือง จ่ายครั้งเดียวโดยเซิร์ฟเวอร์','','สำรวจไม่มีฆ่ามอนหรือมอนจำลอง ได้Base80/120 Job40/60 เงิน15/20 ไม่ให้ยา จุดยืนยันอยู่บริเวณทางเข้าประตูที่มีในผังจริง ไม่เพิ่มวัตถุให้ฉาก ช่วงเลเวล winterstorm44–49 อิง paint-meadow.ts; jadecrag43–53 อิงมอนจริง (NATIVE_CROWD); cloudwing/whitecrown ยังรอระดับมอนตาม atlas.ts จึงใช้เกณฑ์เข้าถึงจากbell-pines11หรือwinterstorm44 และระบุlevelBasis ไม่ใช่การกำหนดมอนใหม่','','หลักฐาน: regions-routes.json เก็บจุดเกิดฝูงหรือapproachของประตู เส้นทางBFSรัศมี18 ขั้น64/32 ทุกช่วงตรวจชนทุก8px ทางเข้าใช้arriveของlinkในแมพปลายทางเอง world graph เริ่มmeadowและตรวจreciprocalจริงทุกhop พร้อมtravelRoutes32เส้นพิสูจน์การเดินจากarriveในแมพตัวเองไปถึงวงประตูจริง; เป็นหลักฐานโครงสร้างและcollisionในเครื่อง ไม่ใช่การเล่นในเบราว์เซอร์หรือออนไลน์','','| สาย | รหัส | Lvขั้นต่ำ | เป้า | Base/Job | เงิน |','|---|---|---:|---|---:|---:|'];
for(const q of quests)readme.push('| '+[q.mapName,q.id,q.minPlayerLevel,q.category==='regional'?q.objectives[0].target.typeId+' ×'+q.objectives[0].target.quantity:'สำรวจประตูจริง',q.reward.experience+'/'+q.reward.jobExperience,q.reward.coins].join(' | ')+' |');
readme.push('','สร้าง: `node --import tsx tools/main-quest-regions.mts`','ตรวจซ้ำ deterministic และ invariants: `node --import tsx tools/main-quest-regions.mts --check`','','เปิดสวิตช์ทั้งหมดเฉพาะprocessตัวสร้างเพื่ออ่านผังครบ26แมพ ไม่มีการแก้flagsourceหรือเปิดออนไลน์ Rootรับช่วงเชื่อม runtime/service/client และทดสอบ integration ตามG10.73/G10.55 ไม่เพิ่มงานบอร์ดจากagentเอง');
out['data/Quest/continuation/regions-README.md']=readme.join('\n')+'\n';
for(const[file,text]of Object.entries(out)){if(process.argv.includes('--check'))assert.equal(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n'),text,file);else fs.writeFileSync(file,text);}
console.log('Travel: '+travelProofs.length+' collision-safe world hops');
console.log('Regions: '+quests.length+' quests, '+cues.length+' cues, '+proofs.length+' safe routes; '+allHunting.length+' hunt maps + '+design.survey.length+' survey maps; '+byId.size+' layouts');


