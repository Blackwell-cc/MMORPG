import test from 'node:test';
import assert from 'node:assert/strict';
import { MonsterBrain } from '../../src/rooms/monsters.ts';
import { BaseFieldRoom } from '../../src/rooms/FieldRoom.ts';
import { RING_TYPES, RING_SPECIES } from '@upclass/shared/data/moon-storm.ts';
import { RING_ITEMS, RING_GEAR, RING_SETS, RING_ROLES } from '@upclass/shared/data/moon-storm-gear.ts';
import { SUN_GEAR } from '@upclass/shared/data/sun-gear.ts';
import {PB40_GEAR} from '../../../shared/src/data/pb40-gear.ts';
import { fieldDrops } from '@upclass/shared/rules/assassin-drops.ts';
import { withAccessories } from '@upclass/shared/rules/accessory-drops.ts';
import { PINE_GEAR } from '@upclass/shared/data/pine-gear.ts';
import { wildCrowdPlans } from '@upclass/shared/data/wild-crowd.ts';
import { sellPriceOf,lootPrice } from '@upclass/shared/data/shop.ts';
import { equipmentOf, activeEquipment, equipmentClassOf } from '@upclass/shared/data/equipment.ts';

import { gearSets } from '@upclass/shared/rules/gear-sets.ts';
import { rollForestQuality } from '@upclass/shared/data/meadow-quality.ts';
import { dropOdds,rollDrops } from '@upclass/shared/rules/combat.ts';
import { compileCollision } from '@upclass/shared/rules/collision.ts';
import { MEADOW_01 } from '@upclass/shared/data/maps.ts';
import { FIELD_TOTAL } from '@upclass/shared/data/farm-packs.ts';
import { checkSoulShare } from '../../../shared/test/rules/soul-rows.ts';



for(const [prefix,map,min,max] of [['sv-','shadowveil-pavilion-01',45,57],['jc-','jadecrag-valley-01',43,53],['fg-','frostglass-basin-01',42,51],['sw-','spirit-wreck-01',39,47],['iq-','ironwhorl-quarry-01',36,44],['mm-','moon-mirror-01',38,46],['tp-','thunder-plateau-01',39,48]]){
 test(map+' • live spawns, levels, shield breaks and exclusive loot',()=>{
  const sites=wildCrowdPlans(map);
  assert.equal(sites.length,map==='jadecrag-valley-01'?216:FIELD_TOTAL[map]);
  assert.equal(new Set(sites.map(s=>s.id)).size,sites.length);
  assert.equal(new Set(sites.map(s=>s.def.codexKey)).size,6);
  const defs=RING_TYPES.filter(m=>m.codexKey.startsWith(prefix));
  assert.deepEqual(new Set(sites.map(s=>s.def.typeId)),new Set(defs.map(m=>m.typeId)));
  assert.deepEqual(new Set(defs.map(m=>m.level)),new Set(Array.from({length:max-min+1},(_,i)=>min+i)));
  const found=new Set();
  for(const def of defs){
    assert.ok(def.maxHp>0&&def.exp>0&&def.shield.max>0&&def.shield.stunMs>0&&def.shield.bonusPct>0);
    const loot=fieldDrops(map,def), odds=dropOdds(loot,def.level);
    let base=0;
    for(const d of loot){
      const draws=[base+d.chance/2,0];
      assert.equal(rollDrops(loot,()=>draws.shift(),def.level)[0]?.itemTypeId,d.itemTypeId);
      assert.ok(odds.get(d.itemTypeId)>0,d.itemTypeId);
      if(d.itemTypeId.startsWith(prefix))found.add(d.itemTypeId);base+=d.chance;
    }
    assert.ok(base<=1.000001);
  }
  assert.deepEqual(found,new Set(RING_ITEMS.filter(i=>i.id.startsWith(prefix)&&!/^tp-stormseal-(mage|cleric|warrior)-/.test(i.id)).map(i=>i.id)));
 });
}
test('Gear • equip, roll, vendor prices, independent hands and cumulative tiers',()=>{
 for(const i of RING_ITEMS)assert.equal(sellPriceOf(i.id),lootPrice(i.id,i.pool,i.sell),i.id);
 for(const role of ['warrior','mage','archer','assassin','cleric']){
   for(const i of [...RING_GEAR,...SUN_GEAR]){ // G6.104 Sun Ruins keeps its gear in a file of its own
     assert.equal(equipmentOf(i.id)?.minLevel,i.level,i.id);
     assert.equal(activeEquipment(i.slot,i.id,role),RING_ROLES[i.id].some(r=>r.toLowerCase()===role),role+' '+i.id);
     for(const [draw,n] of /^(sv|fg|sr)-/.test(i.id)?[[0,0],[.62,1],[.85,2],[.96,3],[.99,3]]:[[0,0],[.62,1],[.95,2]])assert.equal(rollForestQuality(i.id,'sample',()=>draw).options.length,n,i.id);
   }
   for(const [key,set] of Object.entries(RING_SETS)){
    if(key==='mirrorfang'){
      const parts=RING_GEAR.filter(i=>i.id.startsWith('sv-')).map(i=>({slot:i.slot,itemTypeId:i.id}));
      for(const part of parts){
        assert.ok(activeEquipment(part.slot,part.itemTypeId,'shadow-fang'));
        assert.ok(!activeEquipment(part.slot,part.itemTypeId,'gale-dancer'));
      }
      parts.push({slot:'accessory-1',itemTypeId:'acc-shadow-veil'});
      const expected=[{},{},{},{},{hp:45,mp:10},{hp:45,mp:10,crit:120,break:150},{hp:45,mp:10,crit:150,break:150,damage:80}];
      for(let k=0;k<64;k++){
        const worn=parts.filter((_,j)=>k&(1<<j));
        assert.deepEqual(gearSets(worn,key,role).bonus,{});
        assert.deepEqual(gearSets([...worn,...worn],key,'shadow-fang').bonus,expected[worn.length]);
      }
      continue;
    }
    if(key==='rimelion'){
      const setRows=RING_GEAR.filter(i=>i.id.startsWith('fg-')).map(i=>({slot:i.slot,itemTypeId:i.id}));
      setRows.push({slot:'accessory-1',itemTypeId:'acc-frost-salt'});
      const expected=[{},{},{},{},{hp:50,mp:8},{hp:50,mp:8,break:175,guard:115},{hp:50,mp:8,break:175,guard:150,damage:75}];
      for(let k=0;k<64;k++){
        const worn=setRows.filter((_,j)=>k&(1<<j));
        assert.deepEqual(gearSets([...worn,...worn],key,role).bonus,expected[role==='warrior'?worn.length:0]);
      }
      continue;
    }
    if(key==='mistbell'||key==='amberspear'){
      // G6.168: one class each, both hands count once (2/3/4); Cleric may hold the staff and book, which is one piece
      const own=key==='mistbell'?'mage':'archer',rows=PB40_GEAR.filter(i=>i.id.startsWith('pb40-'+own+'-')).map(i=>({slot:i.slot,itemTypeId:i.id}));
      assert.equal(rows.length,5);
      assert.deepEqual(set.tiers.map(t=>t.count),[2,3,4]);
      const full={},got=gearSets(rows,key,role);
      for(const t of set.tiers)for(const [id,n] of Object.entries(t.bonus))full[id]=(full[id]??0)+n;
      assert.equal(got.counts[key],role===own?4:key==='mistbell'&&role==='cleric'?1:0,role);
      assert.deepEqual(got.bonus,role===own?full:{},role);
      continue;
    }
    if(key==='solarscribe'||key==='solarlion'){
      // G6.104: the mage set counts both hands once and the sun ring as its fifth piece (G7.225), the Lion Knight set waits for class 3
      const scribe=key==='solarscribe',rows=SUN_GEAR.filter(i=>i.id.startsWith(scribe?'sr-45-':'sr-50-')).map(i=>({slot:i.slot,itemTypeId:i.id}));
      assert.equal(rows.length,5);
      if(scribe)rows.push({slot:'accessory-1',itemTypeId:'acc-sun-stone'});
      assert.deepEqual(set.tiers.map(t=>t.count),scribe?[2,3,4]:[3,4,5]); // the gear table; the accessory register moves the mage set to 3/4/5
      const full={},got=gearSets(rows,key,role);
      for(const t of set.tiers)for(const [id,n] of Object.entries(t.bonus))full[id]=(full[id]??0)+n; // tiers add up
      assert.equal(got.counts[key],!scribe?0:role==='mage'?5:role==='cleric'?2:1,role);
      assert.deepEqual(got.bonus,scribe&&role==='mage'?full:{},role);
      if(!scribe)assert.deepEqual(gearSets(rows,key,'lion-knight').bonus,full);
      continue;
    }
    if(key==='jadeseal'){
      // G6.223: Cleric wears all five (both hands count once). Mage may hold the staff and book, which is one piece.
      const rows=RING_GEAR.filter(i=>i.id.startsWith('jc-')).map(i=>({slot:i.slot,itemTypeId:i.id}));
      assert.equal(rows.length,5);
      const got=gearSets(rows,key,role);
      assert.equal(got.counts.jadeseal,role==='cleric'?4:role==='mage'?1:0);
      assert.deepEqual(got.bonus,role==='cleric'?Object.assign({},...set.tiers.map(t=>t.bonus)):{});
      continue;
    }
    if(key==='spiritguide'&&role!=='mage')continue;
    if(key==='coilguard'&&!['warrior','cleric'].includes(role))continue;
    const rows=RING_GEAR.filter(i=>i.id.includes(key==='spiritguide'?'sw-mage-':key==='coilguard'?'iq-'+role+'-':'-'+key+'-'+role+'-')).map(i=>({slot:i.slot,itemTypeId:i.id}));
    assert.equal(rows.length,5);
    // (G7.193) เริ่มที่ 3 ชิ้น
    assert.equal(gearSets(rows.slice(0,2),key,role).active,null);
    assert.deepEqual(gearSets(rows.slice(0,3),key,role).bonus,set.tiers[0].bonus);
    assert.deepEqual(gearSets(rows,key,role).bonus,Object.assign({},...set.tiers.map(t=>t.bonus)));
   }
 }
});
const collision=compileCollision({...MEADOW_01,props:[]});
function simulate(key,d=60,stepAside=false){
  const def=RING_TYPES.find(m=>m.codexKey===key);
  const rt={state:{x:900+d,y:900,hp:1000,level:40},growth:{noviceProfile:true}};
  const hits=[],actions=[],trail=[];
  const host=Object.assign(Object.create(BaseFieldRoom.prototype),{
    now:1000,exits:{isFrozen:()=>false},cfg:{collision,sight:collision},rng:()=>.5,
    targetablePlayer:()=>rt.state,targetablePlayers:()=>[['s',rt.state]],sessionOfPlayer:()=>null,
    runtimes:new Map([['s',rt]]),isHittablePlayer:()=>true,newActionId:()=>'test',broadcastAction:e=>actions.push(e),
    evades:()=>false,defend:(_,amount)=>({amount,absorbed:0}),sendPlayerHit:(_,__,___,____,hit)=>hits.push({...hit,time:host.now}),
    emberSlowReady:new WeakMap(),emberPushReady:new WeakMap(),knotReady:new WeakMap(),prowPull:new WeakMap(),hookReady:new WeakMap(),monsterRoot:new WeakMap(),pinchedUntil:new WeakMap(),grovePush:new WeakMap(),monsterSlow:new WeakMap()
  });
  const m=new MonsterBrain('test',def,{x:900,y:900},host,null);
  if(key==='tp-wraith')m.counterStorm(host,'s',rt.state);
  for(let i=0;i<90;i++){
    host.now+=25;m.update(host,.025);trail.push({x:m.state.x,y:m.state.y})
    if(stepAside && actions.length)rt.state.y=1140;
  }
  assert.equal(actions.length,1,key);
  return {m,hits,actions,trail,rt,host,root:host.monsterRoot.get(rt),slow:host.monsterSlow.get(rt),pin:host.pinchedUntil.get(rt),push:host.grovePush.get(rt)};
}


for(const spec of RING_SPECIES)test('Skill • '+spec.key,()=>{
 const d=spec.key==='fg-chime'?60:Math.min(130,spec.range-8);
 const {hits,root,push}=simulate(spec.key,d);
 assert.deepEqual(hits.map(h=>h.hitIndex),spec.echo&&spec.key!=='sv-hall'?[0,1]:[0]);
 if(spec.key==='iq-hook')assert.equal(push.hook,48);
 if(spec.key==='tp-jaw'||spec.key==='mm-moon-lotus')assert.ok(root>hits[0].time);
 assert.equal(simulate(spec.key,d,true).hits.length,0);
});

test('Quarry · shield guards are directional or timed and break interrupts windup',()=>{
 for(const [key,ms,factor] of [['fg-rift',550,.8],['sw-anchor',550,.8],['iq-bloom',550,.75],['iq-spiral',600,.8]]){
  const {m}=simulate(key);
  m.state.shield=m.state.shieldMax;
  m.attack={angle:0,startedAt:5000};
  assert.equal(m.shieldFactor(5000,{x:m.state.x+70,y:m.state.y}),factor);
  assert.equal(m.shieldFactor(5000,{x:m.state.x-70,y:m.state.y}),key==='iq-spiral'?factor:1);
  assert.equal(m.shieldFactor(5000+ms,{x:m.state.x+70,y:m.state.y}),1);
  m.shieldBroke(6500);
  assert.equal(m.attack,null);
  assert.equal(m.shieldFactor(5100,{x:m.state.x+70,y:m.state.y}),1);
 }
});

/** Live odds against the approved winnerChance of the map's own table; a Soul Binder piece may take a small share (G5.243). */
function approvedOdds(map,def){
 const own=withAccessories(map,def.typeId,def.drops),gear=new Set(own.filter(d=>d.pool==='equipment').map(d=>d.itemTypeId));
 checkSoulShare(dropOdds(fieldDrops(map,def),def.level),new Map(own.map(d=>[d.itemTypeId,d.winnerChance])),id=>gear.has(id),def.typeId);
}
test("Ironwhorl · actual rates after global adjustment and independent hand slots",()=>{
 const rows=RING_TYPES.filter(d=>d.codexKey.startsWith("iq-"));
 assert.equal(rows.length,18);
 for(const def of rows){
  approvedOdds("ironwhorl-quarry-01",def);
 }
 const hands=RING_GEAR.filter(g=>g.id.startsWith('iq-cleric-')&&g.kind)
   .map(g=>({slot:g.slot,itemTypeId:g.id}));
 assert.equal(hands.length,2);
 assert.equal(gearSets(hands,'coilguard','mage').counts.coilguard,1);
 assert.deepEqual(gearSets(hands,'coilguard','mage').bonus,{});
});
test("Spirit Wreck · actual rates after global adjustment and independent hand slots",()=>{
 const rows=RING_TYPES.filter(d=>d.codexKey.startsWith("sw-"));
 assert.equal(rows.length,18);
 for(const def of rows){
  approvedOdds("spirit-wreck-01",def);
 }
 const hands=RING_GEAR.filter(g=>g.id.startsWith('sw-mage-')&&g.kind)
   .map(g=>({slot:g.slot,itemTypeId:g.id}));
 assert.equal(hands.length,2);
 assert.equal(gearSets(hands,'spiritguide','mage').counts.spiritguide,1);
 assert.deepEqual(gearSets(hands,'spiritguide','mage').bonus,{});
});

test("S-04 • knot cooldown, locked bell range, sideways veil and prow pull",()=>{
 const {slow,rt,host,m,hits}=simulate("sw-knot")
 assert.equal(slow.factor,.8)
 assert.equal(slow.until,hits[0].time+1200)
 assert.equal(host.knotReady.get(rt),hits[0].time+4000)
 for(const dist of [55,64,120])assert.equal(simulate("sw-bell",dist).hits.length,1)
 assert.equal(Math.max(...simulate("sw-veil",80).trail.map(p=>p.y)),952)
 const ship=simulate("sw-prow",175)
 assert.equal(ship.rt.state.x,1035)
 assert.equal(ship.hits.length,1)
 ship.host.pullToMaw('s',ship.m.state,10,'second')
 assert.equal(ship.rt.state.x,1035)
})

test('E-05 • 17 profiles keep approved odds with one rarest accessory and five grades',()=>{
 const defs=RING_TYPES.filter(d=>d.codexKey.startsWith('fg-'));
 assert.equal(defs.length,17);
 for(const d of defs){
   const live=fieldDrops('frostglass-basin-01',d);
   const odds=dropOdds(live,d.level);
   assert.equal(odds.get('acc-frost-salt'),.00005);
   for(const row of d.drops){
     assert.ok(Math.abs(odds.get(row.itemTypeId)-row.winnerChance)<1e-10,row.itemTypeId);
     assert.ok(odds.get(row.itemTypeId)>.00005);
   }
   assert.equal(d.drops.filter(x=>x.pool==='equipment').length,d.codexKey==='fg-spark'?0:1);
 }
 for(const item of RING_GEAR.filter(g=>g.id.startsWith('fg-'))){
   const counts={};
   for(let i=0;i<100;i++){
     const q=rollForestQuality(item.id,'probe',()=>(i+.5)/100);
     counts[q.grade]=(counts[q.grade]??0)+1;
     assert.equal(new Set(q.options.map(o=>o.id)).size,q.options.length);
   }
   assert.deepEqual(counts,{common:59,uncommon:25,rare:11,epic:3,legendary:2});
 }
});

test('E-05 • rush, alternating roots, dew recoil, split bite and concentric bell',()=>{
 const spark=simulate('fg-spark',150);
 assert.ok(spark.trail[5].x>920);
 const pine=simulate('fg-pine',60);
 assert.equal(pine.slow,undefined);
 for(let n=0;n<145;n++){pine.host.now+=25;pine.m.update(pine.host,.025)}
 assert.equal(pine.hits.length,2);
 assert.deepEqual(pine.host.monsterSlow.get(pine.rt),{factor:.8,until:pine.hits[1].time+1200});
 const dew=simulate('fg-dew',60);
 dew.m.state.shield=200;
 for(const t of [4000,5000])dew.m.onDamaged('p','s',1,dew.rt.state,0,t);
 assert.equal(dew.m.push.x,-42);
 const bite=simulate('fg-salt',60);
 assert.equal(bite.hits.length,2);
 assert.ok(Math.abs(bite.hits[1].time-bite.hits[0].time-320)<26);
 const bell=simulate('fg-chime',110);
 assert.equal(bell.hits.length,0);
 for(let n=0;n<156;n++){bell.host.now+=25;bell.m.update(bell.host,.025)}
 assert.equal(bell.hits.length,1);
});

test('E-03 • misses, gate pull, two cuts, thorn slow and alternating pillars',()=>{
 const dodge=simulate('sv-lamp',60,true);
 assert.ok(dodge.trail.some(p=>Math.abs(p.y-900)>=59));
 assert.equal(simulate('sv-gate',96).rt.state.x,966);
 const silk=simulate('sv-silk',80);
 assert.equal(silk.hits.length,2);
 const briar=simulate('sv-thorn');
 assert.equal(briar.slow,undefined);
 for(let t=0;t<115;t++){briar.host.now+=25;briar.m.update(briar.host,.025)}
 assert.deepEqual(briar.host.monsterSlow.get(briar.rt),{until:briar.hits[1].time+1000,factor:.8});
 assert.equal(simulate('sv-hall').hits.length,1);
});

test('E-03 • the third mirror strike remembers a moving target',()=>{
 const echo=simulate('sv-echo',60);
 for(let t=0;t<310;t++){
   echo.host.now+=25;
   if(echo.host.now>=8950)echo.rt.state.y=1010;
   echo.m.update(echo.host,.025);
 }
 assert.equal(echo.actions.length,3);
 assert.equal(echo.hits.length,2);
});

test('E-03 • 24 common drops, Lv.50 gate, approved effective odds and five grades',()=>{
 const common=new Set();
 for(const def of RING_TYPES.filter(t=>t.codexKey.startsWith('sv-'))){
   const odds=dropOdds(fieldDrops('shadowveil-pavilion-01',def),def.level);
   const items=[...odds].filter(([id])=>id.startsWith('sv-loot-'));
   assert.equal(items.length,4);
   for(const [id] of items)common.add(id);
   assert.ok(Math.abs(items.reduce((s,r)=>s+r[1],0)-.387)<1e-8);
   assert.equal(odds.get('acc-shadow-veil'),def.level>=50?.0001:undefined);
   for(const [id,rate] of odds)if(id.startsWith('sv-assassin-')){
     assert.ok(def.level>=50);
     assert.equal(rate,[.0004,.0003,.0004,.00025,.0003][Number(id.at(-1))]);
   }
 }
 assert.equal(common.size,24);
 for(const g of RING_GEAR.filter(g=>g.id.startsWith('sv-'))){
   const grades={};
   for(let j=0;j<100;j++){
     const q=rollForestQuality(g.id,'test',()=>(j+.5)/100);
     grades[q.grade]=(grades[q.grade]??0)+1;
     assert.equal(new Set(q.options.map(o=>o.id)).size,q.options.length);
   }
   assert.deepEqual(grades,{common:59,uncommon:25,rare:11,epic:3,legendary:2});
 }
});

// G6.225 owner-accepted Embercliff passives, with the real brain and hit path.
test('Embercliff • charge, locked two-hit attacks, frontal guard and enrage',()=>{
 const seed=simulate('ec-seed');
 seed.m.attack=null;seed.m.attackCount=2;seed.m.startAttack(seed.host,seed.m.def.attackCycle[0],'s');
 assert.equal(seed.m.attack.move.beats[0].atMs,700);
 assert.equal(seed.m.attack.move.beats[0].damage,Math.round(seed.m.def.attackCycle[0].move.beats[0].damage*1.2));
 assert.equal(seed.m.attack.move.cooldownMs,3000);
 seed.m.shieldBroke(seed.host.now);assert.equal(seed.m.attack,null);assert.equal(seed.m.attackCount,3);
 for(const key of ['ec-steam','ec-troll']){const hit=simulate(key);assert.deepEqual(hit.hits.map(h=>h.hitIndex),[0,1]);assert.equal(simulate(key,60,true).hits.length,0);}
 const guard=simulate('ec-carapace').m;guard.state.shield=guard.state.shieldMax;guard.attack={angle:0,startedAt:5000};
 assert.equal(guard.shieldFactor(5599,{x:guard.state.x+70,y:guard.state.y}),.8);
 assert.equal(guard.shieldFactor(5599,{x:guard.state.x,y:guard.state.y+70}),1);
 assert.equal(guard.shieldFactor(5600,{x:guard.state.x+70,y:guard.state.y}),1);
 const troll=simulate('ec-troll');troll.m.attack=null;troll.m.state.hp=Math.floor(troll.m.state.maxHp/2);troll.m.startAttack(troll.host,troll.m.def.attackCycle[0],'s');
 assert.equal(troll.m.attack.move.cooldownMs,4300);assert.deepEqual(troll.m.attack.move.beats.map(b=>b.atMs),[960,1490]);
});
test('Embercliff • player slow and push only on damage, shared five-second cooldown',()=>{
 const bloom=simulate('ec-bloom');assert.equal(bloom.slow.factor,.8);assert.equal(bloom.slow.until,bloom.hits[0].time+800);
 const imp=simulate('ec-imp');assert.equal(imp.rt.state.x,988);assert.ok(imp.host.emberPushReady.get(imp.rt)>imp.hits[0].time);
});

test('Whitecrown · six passives use locked server geometry and exact contact times',()=>{
 const fork=simulate('wc-shard');
 fork.m.attack=null;fork.m.attackCount=2;fork.m.startAttack(fork.host,fork.m.def.attackCycle[0],'s');
 const attack=fork.m.attack;
 assert.equal(attack.move.beats[0].atMs,740);
 assert.equal(attack.move.beats[0].damage,fork.m.def.attackCycle[0].move.beats[0].damage);
 assert.equal(attack.area.shape,'rect');
 assert.ok(Math.abs(attack.area.secondAngle-attack.area.angle-50*Math.PI/180)<1e-9);
 const origin=fork.m.state,facing=fork.m.state.facing;
 fork.rt.state.x=origin.x+20*Math.cos(facing);fork.rt.state.y=origin.y+20*Math.sin(facing);
 fork.hits.length=0;fork.host.resolveMonsterAttack(fork.m,attack);assert.equal(fork.hits.length,1,'overlap only hits once');

 const moon=simulate('wc-crescent');moon.m.attack=null;moon.m.attackCount=1;moon.m.startAttack(moon.host,moon.m.def.attackCycle[0],'s');
 assert.equal(moon.m.attack.area.innerRadius,82);assert.equal(moon.m.attack.area.radius,172);
 moon.rt.state.x=moon.m.state.x+30;moon.rt.state.y=moon.m.state.y;
 moon.hits.length=0;moon.host.resolveMonsterAttack(moon.m,moon.m.attack);assert.equal(moon.hits.length,0);

 const echo=simulate('wc-cascade');
 assert.deepEqual(echo.hits.map(h=>h.hitIndex),[0,1]);
 assert.equal(echo.actions[0].followup.resolvesAt-echo.actions[0].resolvesAt,540);
 const e=echo.actions[0];assert.equal(e.followup.area.radius,72);
 echo.m.attack=null;echo.m.startAttack(echo.host,echo.m.def.attackCycle[0],'s');
 const a=echo.m.attack;
 const target={...a.lanes[1]};echo.rt.state.x=target.x;echo.rt.state.y=target.y+40;echo.hits.length=0;
 echo.host.resolveMonsterAttack(echo.m,a);assert.equal(echo.hits.length,0,'missed first line');
 a.ringPass=1;a.area=a.lanes[1];echo.host.resolveMonsterAttack(echo.m,a);assert.equal(echo.hits.length,1,'locked echo still lands');

 const guard=simulate('wc-bastion').m;
 guard.state.shield=guard.state.shieldMax;guard.attack={angle:0,startedAt:5000};
 assert.equal(guard.shieldFactor(5739,{x:guard.state.x-70,y:guard.state.y}),.8);
 assert.equal(guard.shieldFactor(5739,{x:guard.state.x+70,y:guard.state.y}),1);
 assert.equal(guard.shieldFactor(5740,{x:guard.state.x-70,y:guard.state.y}),1);
 guard.state.shield=0;assert.equal(guard.shieldFactor(5100,{x:guard.state.x-70,y:guard.state.y}),1);

 const crown=simulate('wc-crown');crown.m.attack=null;crown.m.state.hp=Math.floor(crown.m.state.maxHp/2);
 crown.m.startAttack(crown.host,crown.m.def.attackCycle[0],'s');
 const phase=crown.m.attack;
 assert.deepEqual(phase.move.beats.map(b=>b.atMs),[1060,1670]);
 assert.equal(phase.move.beats.reduce((n,b)=>n+b.damage,0),crown.m.def.attackCycle[0].move.beats[0].damage);
 assert.equal(phase.move.cooldownMs,5100);
 assert.ok(Math.abs(phase.lanes[1].angle-phase.lanes[0].angle-76*Math.PI/180)<1e-9);
 assert.equal(crown.actions.at(-1).followup.resolvesAt-crown.actions.at(-1).resolvesAt,610);
 crown.m.shieldBroke(crown.host.now);assert.equal(crown.m.attack,null);
});
