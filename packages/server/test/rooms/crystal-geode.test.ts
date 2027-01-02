import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {reachFrom} from "@upclass/shared/data/field-crowd.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {CRYSTAL_CAVERN} from "@upclass/shared/data/maps.ts";
import {GEODE_HOME,GEODE_START,GEODE_COMBAT,GEODE_LOOT,GEODE_MOVES,geodeBudget,GEODE_HANDS,RIDGES,ridgeRows,GEODE_OPEN} from "@upclass/shared/data/crystal-geode.ts";
import {rollMiniLoot} from "@upclass/shared/data/glasswing.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {canEscapeOak,OakBrain,GeodePracticeCalendar} from "../../src/rooms/oakheart.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import type {MonsterHost,PendingAttack} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

import {FOREST_ITEMS} from "@upclass/shared/data/field-catalog.ts";
import {GEODE_FIELD,hitFromMonster} from "@upclass/shared/data/field-bosses.ts";

function setup(dx:number){
  const calendar=new GeodePracticeCalendar();
  calendar.tickHourly(1);
  const collision=compileCollision(CRYSTAL_CAVERN);
  const p=Object.assign(new PlayerState(),{x:GEODE_HOME.x+dx,y:GEODE_HOME.y});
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
test("Geode • locked claw sector, orange side escape, spectator immunity",{skip:!GEODE_OPEN},()=>{
  for(const [x,y,n] of [[260,0,1],[125,200,0],[415,0,0],[125,-200,1]] as const){
    const {boss,tick,p,hits}=setup(260),cast=current(boss);
    assert.equal(cast.move.moveId,"geode.crush");
    p.x=GEODE_HOME.x+x;p.y=GEODE_HOME.y+y;
    tick(cast.resolvesAt-1);assert.equal(hits.length,0);
    tick(cast.resolvesAt);assert.deepEqual(hits,n?["fighter"]:[]);
  }
});
test("Geode • locked rows alternate gaps, catch up and hit at most once",{skip:!GEODE_OPEN},()=>{
  for(const [x,y,step] of [[90,-150,-1],[260,150,-1],[460,-150,-1],[90,150,0],[260,-150,1],[460,150,2],[182,0,0],[364,0,1],[571,0,-1]] as const){
    for(const lag of [true,false]){
      const {boss,tick,p,hits}=setup(260),cast=current(boss);
      tick(cast.resolvesAt);tick(cast.resolvesAt+650);
      const wave=current(boss);
      assert.equal(wave.move.moveId,"geode.ridges");
      hits.length=0;
      p.x=GEODE_HOME.x+x;p.y=GEODE_HOME.y+y;
      if(!lag)for(let i=0;i<3;i++){
        tick(wave.resolvesAt+i*RIDGES.stepMs-1);
        assert.equal(hits.length,step>=0&&step<i?1:0);
      }
      tick(wave.resolvesAt+RIDGES.travelMs);
      assert.deepEqual(hits,step<0?[]:["fighter"]);
    }
  }
});
test("Geode • break cancels remaining rows",{skip:!GEODE_OPEN},()=>{
  const {boss,tick,p,hits}=setup(260),cast=current(boss);
  tick(cast.resolvesAt);tick(cast.resolvesAt+650);
  const wave=current(boss);
  p.x=GEODE_HOME.x+450;
  tick(wave.resolvesAt);
  boss.stun(wave.resolvesAt+3000);
  tick(wave.resolvesAt+RIDGES.travelMs);assert.equal(hits.length,1);
});
test("Geode • stats, map items and scaled loot",()=>{
  assert.equal(GEODE_COMBAT.respawnMs,3600000);
  assert.deepEqual(geodeBudget(1),{maxHp:25920,shieldMax:3600});
  assert.deepEqual(geodeBudget(6),{maxHp:41472,shieldMax:5760});
  assert.equal(GEODE_MOVES[1].reach,300*1.3);
  assert.equal(RIDGES.reach,420*1.3);
  assert.deepEqual(GEODE_MOVES.map(m=>hitFromMonster(m.damage,GEODE_FIELD.type.typeId)),[40,147.5,172.5]);
  for(const row of GEODE_LOOT)assert.ok(FOREST_ITEMS.some(item=>item.id===row.id),row.id);
  for(let i=0;i<100;i++){
    const won=rollMiniLoot(GEODE_LOOT,()=>i/100,100,GEODE_HANDS.length);
    assert.equal(won.filter(w=>GEODE_HANDS.includes(w)).length,i<24?1:0);
  }
});

test("Geode • safe routes on the actual field for both skills",()=>{
  const collision=compileCollision(CRYSTAL_CAVERN),reach=reachFrom(collision,CRYSTAL_CAVERN.spawn);
  assert.ok(!isBlocked(collision,GEODE_START.x,GEODE_START.y,56));
  for(const site of GEODE_FIELD.homes){
    let count=0;
    for(let i=0;i<24;i++)for(let r=95;r<=650;r+=15){
      const angle=Math.PI*i/12;
      const p={x:site.x+r*Math.cos(angle),y:site.y+r*Math.sin(angle)};
      if(isBlocked(collision,p.x,p.y,PLAYER.bodyRadius)||!reach(p.x,p.y))continue;
      const slam=GEODE_MOVES[1];
      if(r<=slam.reach)assert.ok(canEscapeOak(collision,{shape:"cone",...site,angle:angle+(Math.cos(angle)>=0?-.35:.35),radius:slam.reach,spread:slam.spread},p,slam.windupMs));
      const [a,b,c]=ridgeRows({shape:"rect",...site,angle,length:RIDGES.reach,width:RIDGES.width});
      if(r<=RIDGES.reach)assert.ok(canEscapeOak(collision,a,p,RIDGES.windupMs,b,c));
      count++;
    }
    assert.ok(count>675);
  }
});
