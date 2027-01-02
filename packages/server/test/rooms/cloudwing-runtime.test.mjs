
import {test,before,after,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
for(const key of ['HOLLOWWOOD','WEST_FIELDS','CARAVAN_CAMP','WINDMILL','AMBER_BRIDGE','CRYSTAL_CAVERN','BELL_PINES','THUNDER_PLATEAU','IRONWHORL_QUARRY','SPIRIT_WRECK','FROSTGLASS_BASIN','SHADOWVEIL_PAVILION','WINTERSTORM_PASS','WHITECROWN_GLACIER','CLOUDWING_RIDGE'])process.env['UPCLASS_'+key]='1';
const {C2S,S2C}=await import('@upclass/shared');
const {ROOM_CLOUDWING,ROOM_PINES,ROOM_WHITE_CROWN}=await import('@upclass/shared/data/world.ts');
const {CLOUDWING_RIDGE,MEADOW_01}=await import('@upclass/shared/data/maps.ts');
const {CLOUDWING_TYPES,CLOUDWING_SPECIES}=await import('@upclass/shared/data/cloudwing-monsters.ts');
const {CLOUDWING_ITEMS,CLOUDWING_GEAR,CLOUDWING_ROLES}=await import('@upclass/shared/data/cloudwing-gear.ts');
const {CLOUDWING_GROUPS,CLOUDWING_ROADS}=await import('@upclass/shared/data/cloudwing-groups.generated.ts');
const {CLOUDWING_CROWD_RULES}=await import('@upclass/shared/data/cloudwing-spawn-rules.ts');
const {wildCrowdPlans}=await import('@upclass/shared/data/wild-crowd.ts');
const {compileCollision,isBlocked}=await import('@upclass/shared/rules/collision.ts');
const {openGround}=await import('@upclass/shared/data/field-crowd.ts');
const {roadGapOf}=await import('@upclass/shared/data/field-packs.ts');
const {fieldDrops}=await import('@upclass/shared/rules/assassin-drops.ts');
const {dropOdds}=await import('@upclass/shared/rules/combat.ts');
const {allowsEquipment,activeEquipment,equipmentOf}=await import('@upclass/shared/data/equipment.ts');
const {rollForestQuality,rollDropQuality}=await import('@upclass/shared/data/meadow-quality.ts');
const {forgeStat,forgeBonusOf}=await import('@upclass/shared/data/forge.ts');
const {cloudwingLanding,cloudwingFrontFactor,cloudwingPushFactor}=await import('@upclass/shared/rules/cloudwing.ts');
const {createDurableServices}=await import('../../src/persistence/index.ts');
const {createServer}=await import('../../src/app.ts');
const {configureFieldRoom,resetFieldRoomConfig}=await import('../../src/rooms/config.ts');
const {MonsterBrain}=await import('../../src/rooms/monsters.ts');
const {BaseFieldRoom}=await import('../../src/rooms/FieldRoom.ts');
const {bootFreePort}=await import('./boot-free-port.ts');
const {join,sendAndWait,newRequestId,until}=await import('./helpers.ts');
const {tempSaves}=await import('../persistence/temp-save.ts');
const profiles=JSON.parse(fs.readFileSync(new URL('../../../../coord/class2-weapons/profiles.json',import.meta.url),'utf8'));
const plan=JSON.parse(fs.readFileSync(new URL('../../../../coord/class2-weapons/drops/plan.json',import.meta.url),'utf8'));
const spawnReport=JSON.parse(fs.readFileSync(new URL('../../../../coord/class2-weapons/runtime-spawn-checks.json',import.meta.url),'utf8'));
const map='cloudwing-ridge-01';

test('N-02 336 accessible native spawns, all 20 profiles, exact accepted combat/drops',()=>{
 const sites=wildCrowdPlans(map),world=compileCollision(CLOUDWING_RIDGE),open=openGround(CLOUDWING_RIDGE,world,CLOUDWING_CROWD_RULES,CLOUDWING_RIDGE.spawn),gap=roadGapOf(CLOUDWING_ROADS);
 assert.equal(sites.length,336);assert.equal(new Set(sites.map(s=>s.id)).size,336);
 assert.equal(new Set(sites.map(s=>s.def.typeId)).size,20);assert.equal(CLOUDWING_SPECIES.length,6);
 assert.deepEqual(CLOUDWING_GROUPS.reduce((o,g)=>(o[g.kind]++,o),{pack:0,pair:0,solo:0}),{pack:39,pair:37,solo:113});
 for(const s of sites){assert.ok(open(s.home),s.id);assert.ok(gap(s.home)>=0,s.id);assert.ok(!isBlocked(world,s.home.x,s.home.y,s.def.bodyRadius));assert.equal(s.def.respawnMs,20000);
  for(const p of spawnReport.reserved)assert.ok(Math.hypot(s.home.x-p.x,s.home.y-p.y)>=380);
  const b=spawnReport.boss;assert.ok(((s.home.x-b.x)/(b.rx+170))**2+((s.home.y-b.y)/(b.ry+170))**2>1);
 }
 const found=new Set();
 for(const d of CLOUDWING_TYPES){
  const m=profiles.models.find(x=>x.name===d.name),p=m.profiles.find(p=>p.level===d.level);
  assert.deepEqual([d.maxHp,d.shield.max,d.exp,d.shield.stunMs,d.shield.bonusPct],[p.hp,p.shield,p.exp,p.stunMs,p.bonusPct]);
  assert.deepEqual(d.attackCycle[0].move.beats.map(b=>b.damage),p.split);
  const expected=plan.groups.find(g=>g.name===d.name).variants.find(v=>d.level>=v.lo&&d.level<=v.hi).rows;
  const odds=dropOdds(fieldDrops(map,d),d.level);assert.equal(odds.size,expected.length);
  for(const r of expected){const id=r.itemTypeId.replace(/^draft-/,'');found.add(id);assert.ok(Math.abs(odds.get(id)-r.rate)<1e-10,id);}
  assert.equal(odds.get('acc-cloudwing'),.0001);
 }
 assert.equal(found.size,27);assert.equal(CLOUDWING_ITEMS.length,26);
});

test('N-02 exact Class II restriction and five grades',()=>{
 const roles=['hunter-trainee','novice','warrior','mage','archer','assassin','cleric','berserker','lion-knight','drake-ranger','nightstalker','frostfire','thunderstone','gale-dancer','shadow-fang','dawn-bishop','apostate'];
 for(const g of CLOUDWING_GEAR){
  const d=equipmentOf(g.id);assert.equal(d.minLevel,g.level);assert.equal(d.slot,g.slot);assert.equal(d.hand??null,g.kind);
  for(const role of roles){const expected=role===CLOUDWING_ROLES[g.id];assert.equal(allowsEquipment(d,role),expected,role+' '+g.id);assert.equal(activeEquipment(g.slot,g.id,role),expected);}
  const counts={};for(let i=0;i<100;i++){const q=rollForestQuality(g.id,'quality',()=>(i+.5)/100);counts[q.grade]=(counts[q.grade]??0)+1;}
  assert.deepEqual(counts,{common:59,uncommon:25,rare:11,epic:3,legendary:2});
 }
 for(const id of ['cw-thunder-gauntlet','cw-thunder-rune']){assert.equal(forgeStat(id).stat,'matk');assert.deepEqual(forgeBonusOf(id,3),{matk:3});}
 assert.equal(equipmentOf('acc-cloudwing').minLevel,60);
 for(const role of roles)assert.ok(allowsEquipment(equipmentOf('acc-cloudwing'),role));
});

test('G6.192 SQLite isolated bag: all 27 items, server rejection for first class, class-II-specific fixture and re-open',async t=>{
 const temp=tempSaves(t);let svc=temp.open({sqlite:{checkpointWorker:false}});
 const playerId=(await svc.save.loadOrCreatePlayer('cw-save','Probe')).playerId;
 const ids=[...CLOUDWING_ITEMS.map(i=>i.id),'acc-cloudwing'];
 for(const id of ids){
  const quality=rollDropQuality(id,'cw-test:'+id,()=>.995);
  const [drop]=svc.loot.spawnDrops({monsterId:'cw:'+id,x:10,y:10,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:id,qty:1,...(quality?{quality}:{})}]});
  const got=await svc.loot.pickup({requestId:'pick:'+id,playerId,playerX:10,playerY:10,dropId:drop.dropId,now:1});assert.ok(got.ok&&got.stack,id);
  if(Object.hasOwn(CLOUDWING_ROLES,id)){
   const wrong=await svc.equipment.answer({requestId:'deny:'+id,playerId,kind:'equip',level:99,role:'warrior',stackId:got.stack.stackId,dead:false});assert.equal(wrong.ok,false,id);
   const low=await svc.equipment.answer({requestId:'low:'+id,playerId,kind:'equip',level:equipmentOf(id).minLevel-1,role:CLOUDWING_ROLES[id],stackId:got.stack.stackId,dead:false});assert.equal(low.ok,false,id);
   const role=CLOUDWING_ROLES[id],level=equipmentOf(id).minLevel,slot=equipmentOf(id).slot;
   assert.ok((await svc.equipment.answer({requestId:'wear:'+id,playerId,kind:'equip',level,role,stackId:got.stack.stackId,dead:false})).ok,id);
   assert.deepEqual((await svc.equipment.getEquipped(playerId)).find(w=>w.slot===slot)?.quality,quality);
   assert.ok((await svc.equipment.answer({requestId:'takeoff:'+id,playerId,kind:'unequip',level,role,slot,dead:false})).ok,id);
  }
 }
 const before=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));assert.equal(before.length,27);
 await svc.save.close();svc=temp.open({sqlite:{checkpointWorker:false}});
 assert.deepEqual((await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId)),before);
 await svc.save.close();
});

const free=compileCollision({...MEADOW_01,props:[]});
function lab(key,d,world=free){
 const def=CLOUDWING_TYPES.find(m=>m.codexKey===key);
 const rt={state:{x:900+d,y:900,hp:10000,level:55},growth:{noviceProfile:true}};
 const hits=[],actions=[],trail=[];
 const host=Object.assign(Object.create(BaseFieldRoom.prototype),{now:1000,exits:{isFrozen:()=>false},cfg:{collision:world,sight:world},rng:()=>.5,targetablePlayer:()=>rt.state,targetablePlayers:()=>[['s',rt.state]],sessionOfPlayer:()=>null,runtimes:new Map([['s',rt]]),isHittablePlayer:()=>true,newActionId:()=>'cw-probe',broadcastAction:e=>actions.push({...e,time:host.now}),evades:()=>false,defend:(_,amount)=>({amount,absorbed:0}),sendPlayerHit:(_a,_b,_c,_d,hit)=>hits.push({...hit,time:host.now}),knotReady:new WeakMap(),prowPull:new WeakMap(),hookReady:new WeakMap(),monsterRoot:new WeakMap(),pinchedUntil:new WeakMap(),grovePush:new WeakMap(),monsterSlow:new WeakMap()});
 const m=new MonsterBrain('probe',def,{x:900,y:900},host,null);
 const step=(ms,each)=>{for(let t=0;t<ms;t+=25){host.now+=25;each?.();m.update(host,.025);trail.push({x:m.state.x,y:m.state.y,time:host.now});}};
 const windup=()=>{for(let i=0;i<200&&!actions.length;i++)step(25);assert.equal(actions.length,1,key);return actions[0].time;};
 return {def,rt,hits,actions,trail,host,m,step,windup};
}
for(const key of CLOUDWING_SPECIES.map(m=>m.key))test(key+' locks aim, exact contact times, misses outside and BREAK cancels',()=>{
 const t=lab(key,100),start=t.windup(),beats=t.def.attackCycle[0].move.beats;
 if(key==='cw-griffin')t.rt.state.x=1080;
 t.step(beats.at(-1).atMs+50);assert.equal(t.hits.length,beats.length,JSON.stringify({key,attack:t.actions[0],hits:t.hits,position:t.m.state.x,player:t.rt.state.x}));
 beats.forEach((b,i)=>assert.ok(Math.abs(t.hits[i].time-start-b.atMs)<=25));
 const miss=lab(key,100);miss.windup();miss.rt.state.y=1200;miss.step(beats.at(-1).atMs+50);assert.equal(miss.hits.length,0);
 const cut=lab(key,100);cut.windup();cut.step(beats[0].atMs-50);cut.m.shieldBroke(cut.host.now);cut.step(200);assert.equal(cut.hits.length,0);
 if(beats.length>1){const late=lab(key,100);late.windup();if(key==='cw-griffin')late.rt.state.x=1080;late.step(beats[0].atMs+50);late.m.shieldBroke(late.host.now);late.step(beats[1].atMs-beats[0].atMs);assert.equal(late.hits.length,1);}
});
test('N-02 guard, serpent slow, bell push and collision-safe griffin landing',()=>{
 assert.equal(cloudwingFrontFactor(400,500,0,{x:0,y:0},{x:40,y:0}),.8);assert.equal(cloudwingFrontFactor(400,500,0,{x:0,y:0},{x:-40,y:0}),1);
 assert.equal(cloudwingPushFactor('cw-bell',100),.8);assert.equal(cloudwingPushFactor('cw-bell',0),1);
 const t=lab('cw-serpent',100);t.windup();t.step(900);assert.deepEqual(t.host.monsterSlow.get(t.rt),{until:t.hits[0].time+650,factor:.8});
 const wall={width:4000,height:3000,circles:[],rects:[{x0:990,y0:840,x1:1040,y1:960}]};
 const landing=cloudwingLanding(wall,{x:900,y:900},0,185,30);assert.ok(landing.point.x<=960&&landing.travel<185);assert.ok(!isBlocked(wall,landing.point.x,landing.point.y,30));
});

const services=createDurableServices(':memory:');let colyseus;
before(async()=>{colyseus=await bootFreePort(createServer(services));});
afterEach(async()=>{resetFieldRoomConfig();await colyseus.cleanup();});
after(()=>colyseus.shutdown());
test('N-02 real Colyseus room: two players, 336 monsters, both gate round trips and all 27 drops persist',async()=>{
 const clock={t:2_000_000};configureFieldRoom({manualClock:clock,arrivalGuardMs:0});
 const pines=await colyseus.createRoom(ROOM_PINES,{}),cloud=await colyseus.createRoom(ROOM_CLOUDWING,{}),white=await colyseus.createRoom(ROOM_WHITE_CROWN,{});
 pines.autoDispose=false;cloud.autoDispose=false;white.autoDispose=false;
 const key='cloudwing-trip',save=await services.save.loadOrCreatePlayer(key,'Traveler');await services.world.setLastMap(save.playerId,pines.fieldLayout.id);
 let traveler=await join(colyseus,pines,key,'Traveler');
 const into=pines.fieldLayout.links.find(g=>g.to===cloud.fieldLayout.id),out=cloud.fieldLayout.links.find(g=>g.to===pines.fieldLayout.id);
 const walk=async(room,player,gate)=>{
  const state=room.state.players.get(player.sessionId);Object.assign(state,{x:gate.arrive.x,y:gate.arrive.y});
  const tickets=[];player.sdk.onMessage(S2C.transfer,e=>tickets.push(e));const len=Math.max(1,Math.hypot(gate.x-state.x,gate.y-state.y));
  const handled=room.waitForMessage(C2S.input);player.sdk.send(C2S.input,{seq:1,moveX:(gate.x-state.x)/len,moveY:(gate.y-state.y)/len});await handled;
  for(let i=0;i<100&&!tickets.length;i++)room.advance(100);
  await until(()=>tickets.length>0,'transfer ticket');return tickets[0];
 };
 const ticket=await walk(pines,traveler,into);assert.equal(ticket.toMapId,map);await traveler.sdk.leave();await until(()=>!pines.state.players.has(traveler.sessionId));
 traveler=await join(colyseus,cloud,key,'Traveler',{transferTicket:ticket.ticket});
 const friendKey='cw-friend',friendSave=await services.save.loadOrCreatePlayer(friendKey,'Friend');await services.world.setLastMap(friendSave.playerId,map);
 const friend=await join(colyseus,cloud,friendKey,'Friend');
 assert.equal(cloud.state.players.size,2);assert.equal(cloud.state.monsters.size,336);
 const monster=[...cloud.state.monsters.keys()].map(id=>cloud.monster(id)).find(m=>m.def.loose);monster.die(cloud.now);const died=cloud.now;while(cloud.now<died+19900)cloud.advance(100);assert.equal(monster.alive,false);for(let i=0;i<20&&!monster.alive;i++)cloud.advance(50);assert.ok(monster.alive);
 const ids=[...CLOUDWING_ITEMS.map(item=>item.id),'acc-cloudwing'];
 const playerState=cloud.state.players.get(traveler.sessionId);
 for(const id of ids){
  const def=CLOUDWING_TYPES.find(d=>fieldDrops(map,d).some(r=>r.itemTypeId===id));assert.ok(def,id);
  const table=fieldDrops(map,def),index=table.findIndex(d=>d.itemTypeId===id);
  const luck=table.slice(0,index).reduce((n,d)=>n+d.chance,0)+table[index].chance/2;
  const brain=[...cloud.state.monsters.keys()].map(key=>cloud.monster(key)).find(m=>m.def.typeId===def.typeId);
  brain.reset(cloud);brain.damageBy.set(save.playerId,1);playerState.level=def.level;
  const before=new Set(cloud.state.drops.keys()),rng=cloud.rng,rolls=[luck,0,.999];
  try{cloud.rng=()=>rolls.shift()??.999;cloud.onMonsterKilled(brain,save.playerId);}finally{cloud.rng=rng;}
  await until(()=>[...cloud.state.drops.keys()].some(key=>!before.has(key)),'drop '+id);
  const dropped=[...cloud.state.drops.values()].filter(d=>!before.has(d.id));assert.deepEqual(dropped.map(d=>d.itemTypeId),[id]);
  Object.assign(playerState,{x:dropped[0].x,y:dropped[0].y});
  await sendAndWait(cloud,traveler,C2S.pickup,{requestId:newRequestId(),dropId:dropped[0].id});
  assert.ok((await services.save.getInventory(save.playerId)).some(s=>s.itemTypeId===id),id);
 }
 playerState.level=1;
 const inventory=await services.save.getInventory(save.playerId);
 const toWhite=cloud.fieldLayout.links.find(g=>g.to===white.fieldLayout.id),fromWhite=white.fieldLayout.links.find(g=>g.to===map);
 assert.ok(toWhite&&fromWhite);
 const whiteTicket=await walk(cloud,traveler,toWhite);assert.equal(whiteTicket.toMapId,white.fieldLayout.id);await traveler.sdk.leave();await until(()=>!cloud.state.players.has(traveler.sessionId));
 traveler=await join(colyseus,white,key,'Traveler',{transferTicket:whiteTicket.ticket});
 const back=await walk(white,traveler,fromWhite);assert.equal(back.toMapId,map);await traveler.sdk.leave();await until(()=>!white.state.players.has(traveler.sessionId));
 traveler=await join(colyseus,cloud,key,'Traveler',{transferTicket:back.ticket});
 assert.deepEqual(await services.save.getInventory(save.playerId),inventory);
 const exit=await walk(cloud,traveler,out);assert.equal(exit.toMapId,pines.fieldLayout.id);await traveler.sdk.leave();await until(()=>!cloud.state.players.has(traveler.sessionId));traveler=await join(colyseus,pines,key,'Traveler',{transferTicket:exit.ticket});
 assert.deepEqual(await services.save.getInventory(save.playerId),inventory);await traveler.sdk.leave();await friend.sdk.leave();
});
