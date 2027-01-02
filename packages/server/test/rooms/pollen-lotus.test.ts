import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {reachFrom} from "@upclass/shared/data/field-crowd.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {POLLEN} from "@upclass/shared/data/maps.ts";
import {LOTUS_HOME,LOTUS_START,LOTUS_COMBAT,LOTUS_LOOT,LOTUS_MOVES,lotusBudget,LOTUS_HANDS,JETS,BLOOM,lotusPetals,LOTUS_OPEN} from "@upclass/shared/data/pollen-lotus.ts";
import {rollMiniLoot} from "@upclass/shared/data/glasswing.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {canEscapeOak,OakBrain,LotusPracticeCalendar} from "../../src/rooms/oakheart.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import type {MonsterHost,PendingAttack} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

import {FOREST_ITEMS} from "@upclass/shared/data/field-catalog.ts";
import {LOTUS_FIELD,hitFromMonster} from "@upclass/shared/data/field-bosses.ts";

function setup(dx:number){
  const calendar=new LotusPracticeCalendar();
  calendar.tickHourly(1);
  const collision=compileCollision(POLLEN);
  const p=Object.assign(new PlayerState(),{x:LOTUS_HOME.x+dx,y:LOTUS_HOME.y});
  const hits:string[]=[];
  const room={
    runtimes:new Map([["fighter",{playerId:"fighter",state:p}],["watcher",{playerId:"watcher",state:p}]]),
    isHittablePlayer:()=>true,hitPlayer:(id:string)=>hits.push(id),
  };
  const host={
    now:1,collision,rng:()=>.5,sessionOfPlayer:(id:string)=>id,
    targetablePlayer:()=>p,targetablePlayers:()=>[["fighter",p],["watcher",p]],
    newActionId:randomUUID,broadcastAction:()=>{},
    resolveMonsterAttack:(b:OakBrain,a:PendingAttack)=>FieldRoom.prototype.resolveMonsterAttack.call(room as unknown as FieldRoom,b,a),
  } as unknown as MonsterHost;
  const boss=new OakBrain(host,calendar,calendar.data.visit!);
  const tick=(time:number)=>{Object.assign(host,{now:time});boss.update(host,.05);};
  tick(100);
  assert.equal(boss.attack,null);
  boss.onDamaged("fighter","fighter",10);
  tick(150);
  return {p,boss,tick,hits,calendar,collision};
}

function current(boss:OakBrain){
  assert.ok(boss.attack);
  return boss.attack;
}
test("Lotus • two ordered jets share one hit, locked aim, spectators safe",{skip:!LOTUS_OPEN},()=>{
  for(const [x,y,first,total] of [[260,-95,1,1],[260,95,0,1],[260,0,1,1],[260,160,0,0],[550,0,0,0]] as const){
    for(const lag of [true,false]){
      const {boss,tick,p,hits}=setup(260),cast=current(boss);
      assert.equal(cast.move.moveId,"lotus.jets");
      p.x=LOTUS_HOME.x+x;p.y=LOTUS_HOME.y+y;
      tick(cast.resolvesAt-1);assert.equal(hits.length,0);
      if(!lag){tick(cast.resolvesAt+JETS.travelMs-1);assert.equal(hits.length,first);}
      tick(cast.resolvesAt+JETS.travelMs);assert.deepEqual(hits,total?["fighter"]:[]);
    }
  }
});
function startLeap(){
  const f=setup(260),jets=current(f.boss);
  f.tick(jets.resolvesAt+JETS.travelMs);
  f.tick(jets.resolvesAt+JETS.travelMs+JETS.recoveryMs);
  const leap=current(f.boss);
  assert.equal(leap.move.moveId,"lotus.bloom");
  f.hits.length=0;
  return {...f,leap};
}
test("Lotus • jumps to the locked point, open gaps between six petals, no overlapping damage",{skip:!LOTUS_OPEN},()=>{
  for(let i=0;i<6;i++)for(const [r,a,n] of [[0,0,1],[140,.5,1],[290,0,1],[225,.5,0],[350,0,0]] as const){
    const {p,boss,tick,hits,leap}=startLeap();
    const x=LOTUS_HOME.x+260;
    p.x=x+r*Math.cos(Math.PI*(i+a)/3);p.y=LOTUS_HOME.y+r*Math.sin(Math.PI*(i+a)/3);
    tick(leap.resolvesAt-BLOOM.airMs/2);
    assert.equal(boss.state.x,x-130);assert.equal(hits.length,0);
    tick(leap.resolvesAt);assert.equal(boss.state.x,x);assert.deepEqual(hits,n?["fighter"]:[]);
  }
});
test("Lotus • break cancels second jet and unfinished landing",{skip:!LOTUS_OPEN},()=>{
  const f=setup(260),jets=current(f.boss);
  f.p.y+=90;
  f.tick(jets.resolvesAt);f.boss.stun(jets.resolvesAt+3000);f.tick(jets.resolvesAt+600);
  assert.equal(f.hits.length,0);
  const {boss,tick,hits,leap}=startLeap();
  tick(leap.resolvesAt-200);boss.stun(leap.resolvesAt+3000);tick(leap.resolvesAt);
  assert.equal(hits.length,0);
});
test("Lotus • stats, map items and scaled loot",()=>{
  assert.equal(LOTUS_COMBAT.respawnMs,3600000);
  assert.deepEqual(lotusBudget(1),{maxHp:16200,shieldMax:1920});
  assert.deepEqual(lotusBudget(6),{maxHp:25920,shieldMax:3072});
  assert.equal(JETS.reach,400*1.3);
  assert.equal(BLOOM.reach,300*1.3);
  assert.equal(BLOOM.radius,110*1.3);
  assert.equal(BLOOM.petalLength,240*1.3);
  assert.deepEqual(LOTUS_MOVES.map(m=>hitFromMonster(m.damage,LOTUS_FIELD.type.typeId)),[36,129,162]);
  for(const row of LOTUS_LOOT)assert.ok(FOREST_ITEMS.some(item=>item.id===row.id),row.id);
  for(let i=0;i<100;i++){
    const won=rollMiniLoot(LOTUS_LOOT,()=>i/100,100,LOTUS_HANDS.length);
    assert.equal(won.filter(w=>LOTUS_HANDS.includes(w)).length,i<24?1:0);
  }
});

test("Lotus • safe routes on the actual field for both skills",()=>{
  const collision=compileCollision(POLLEN),reach=reachFrom(collision,POLLEN.spawn);
  assert.ok(!isBlocked(collision,LOTUS_START.x,LOTUS_START.y,56));
  for(const site of LOTUS_FIELD.homes){
    let count=0;
    for(let i=0;i<24;i++)for(let r=95;r<=650;r+=15){
      const angle=Math.PI*i/12;
      const p={x:site.x+r*Math.cos(angle),y:site.y+r*Math.sin(angle)};
      if(isBlocked(collision,p.x,p.y,PLAYER.bodyRadius)||!reach(p.x,p.y))continue;
      if(r<=JETS.reach)assert.ok(canEscapeOak(collision,{shape:"rect",...site,angle,length:JETS.reach,width:JETS.width},p,JETS.windupMs));
      if(r<=BLOOM.reach&&!isBlocked(collision,p.x,p.y,59)){
        const circle={shape:"circle" as const,x:p.x,y:p.y,radius:BLOOM.radius};
        assert.ok(canEscapeOak(collision,circle,p,BLOOM.windupMs,undefined,undefined,0,lotusPetals(circle)));
      }
      count++;
    }
    assert.ok(count>675);
  }
});
