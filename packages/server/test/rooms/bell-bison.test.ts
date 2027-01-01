import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {CARAVAN_CAMP} from "@upclass/shared/data/maps.ts";
import {BELL_HOME,BELL_START,BELL_COMBAT,BELL_LOOT,BELL_MOVES,bellBudget,bellLanes,BELL_OPEN} from "@upclass/shared/data/bell-bison.ts";
import {rollMiniLoot} from "@upclass/shared/data/glasswing.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {canEscapeOak,OakBrain,BellPracticeCalendar} from "../../src/rooms/oakheart.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import type {MonsterHost,PendingAttack} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

function setup(dx:number){
  const calendar=new BellPracticeCalendar();
  calendar.tickHourly(1);
  const collision=compileCollision(CARAVAN_CAMP);
  const p=Object.assign(new PlayerState(),{x:BELL_HOME.x+dx,y:BELL_HOME.y});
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
import {FOREST_ITEMS} from "@upclass/shared/data/field-catalog.ts";
import {BELL_FIELD,hitFromMonster} from "@upclass/shared/data/field-bosses.ts";

test("Bell • a 180 degree sweep locks on cast and leaves the back safe",{skip:!BELL_OPEN},()=>{
  for(const [dx,dy,hitsExpected] of [[0,340,1],[-60,80,0],[380,0,1],[381,0,0]] as const){
    const {boss,tick,p,hits}=setup(355);
    const a=current(boss);
    assert.equal(a.move.moveId,"bell.sweep");
    assert.equal(hitFromMonster(a.move.beats[0]!.damage,boss.def.typeId),227.5);
    p.x=BELL_HOME.x+dx;p.y=BELL_HOME.y+dy;
    tick(a.resolvesAt-1);assert.equal(hits.length,0);
    tick(a.resolvesAt);assert.deepEqual(hits,hitsExpected?["fighter"]:[]);
  }
});
test("Bell • all three rifts hit once even at the overlap, gaps stay safe",{skip:!BELL_OPEN},()=>{
  for(const [angle,r,takesHit] of [[0,40,true],[0,728,true],[.74,520,true],[-.74,520,true],[.37,490,false],[0,760,false]] as const){
    const {boss,tick,p,hits}=setup(510);
    const a=current(boss);
    assert.equal(a.move.moveId,"bell.rift");
    assert.equal(hitFromMonster(a.move.beats[0]!.damage,boss.def.typeId),282.5);
    p.x=BELL_HOME.x+r*Math.cos(angle);p.y=BELL_HOME.y+r*Math.sin(angle);
    tick(a.resolvesAt);
    assert.deepEqual(hits,takesHit?["fighter"]:[]);
  }
});
test("Bell • stun cancels the stomp and the fighter budget caps at five",{skip:!BELL_OPEN},()=>{
  const {boss,tick,hits}=setup(520);
  const a=current(boss);
  boss.onHealed("friend","fighter",12);
  assert.equal(boss.state.maxHp,bellBudget(2).maxHp);
  assert.equal(boss.state.shieldMax,bellBudget(2).shieldMax);
  boss.stun(3500);
  tick(a.resolvesAt);assert.equal(hits.length,0);
  assert.equal(boss.attack,null);
  assert.equal(bellBudget(5).maxHp,bellBudget(9).maxHp);
});
test("Bell • the scaled lengths and the warning permit walking out at every site",()=>{
  const collision=compileCollision(CARAVAN_CAMP);
  const [,sweep,rift]=BELL_MOVES;
  assert.equal(sweep.reach,280*1.3);
  assert.equal(rift.width,120*1.3);
  assert.equal(rift.reach,560*1.3);
  assert.equal(BELL_COMBAT.respawnMs,3600000);
  assert.ok(!isBlocked(collision,BELL_START.x,BELL_START.y,61));
  for(const site of BELL_FIELD.homes){
    const [a,b,c]=bellLanes({...site,shape:"rect",angle:0,length:rift.reach,width:rift.width});
    assert.ok(canEscapeOak(collision,a!,{...site,x:site.x+118},rift.windupMs,b,c));
    assert.ok(canEscapeOak(collision,{...site,shape:"cone",angle:0,radius:sweep.reach,spread:sweep.spread},{...site,x:site.x+180},sweep.windupMs));
  }
});
test("Bell • reuses camp items and rolls at most one piece of hand equipment",()=>{
  for(const row of BELL_LOOT)assert.ok(FOREST_ITEMS.some(item=>item.id===row.id),row.id);
  const hand=BELL_LOOT.slice(0,8);
  assert.equal(hand.reduce((n,d)=>n+d.chancePct,0),24);
  for(let i=0;i<100;i++){
    const drops=rollMiniLoot(BELL_LOOT,()=>i/100,100);
    assert.equal(drops.filter(d=>hand.includes(d)).length,i<24?1:0);
  }
});
