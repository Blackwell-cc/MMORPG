import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {FOREST_STAIRS} from "@upclass/shared/data/maps.ts";
import {PINE_HOME,PINE_START,PINE_COMBAT,PINE_LOOT} from "@upclass/shared/data/twinpine.ts";
import {rollMiniLoot} from "@upclass/shared/data/glasswing.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {OakBrain,PinePracticeCalendar} from "../../src/rooms/oakheart.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import type {MonsterHost,PendingAttack} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

function setup(dx:number){
  const calendar=new PinePracticeCalendar();
  calendar.tickHourly(1);
  const collision=compileCollision(FOREST_STAIRS);
  const p=Object.assign(new PlayerState(),{x:PINE_HOME.x+dx,y:PINE_HOME.y});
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

test("Twinpine • arrival is clear, hourly cooldown starts at kill, one hand item",()=>{
  const {collision,boss,calendar}=setup(100);
  assert.equal(boss.state.maxHp,PINE_COMBAT.maxHp);
  for(let i=0;i<=50;i++){
    assert.ok(!isBlocked(collision,PINE_START.x+(PINE_HOME.x-PINE_START.x)*i/50,PINE_START.y+(PINE_HOME.y-PINE_START.y)*i/50,46));
  }
  calendar.finish(5000);
  calendar.tickHourly(3604999);assert.equal(Boolean(calendar.data.visit),false);
  calendar.tickHourly(3605000);assert.ok(calendar.data.visit);
  const ids=PINE_LOOT.slice(0,8).map(d=>d.id);
  assert.equal(rollMiniLoot(PINE_LOOT,()=>0,100).filter(v=>ids.includes(v.id)).length,1);
});
function current(boss:OakBrain){
  assert.ok(boss.attack);
  return boss.attack;
}
test("Twinpine • left and right lock opposite sectors, sidestep safe, no bystander hit",()=>{
  const {tick,boss,p,hits}=setup(165);
  const a=current(boss);assert.equal(a.move.moveId,"twinpine.left");
  tick(a.resolvesAt);assert.deepEqual(hits,["fighter"]);
  p.y-=142;
  tick(a.resolvesAt+410);
  const b=current(boss);assert.equal(b.move.moveId,"twinpine.right");
  assert.ok(Math.abs(a.angle!+b.angle!)<1e-4);
  tick(b.resolvesAt);assert.deepEqual(hits,["fighter"]);
});
test("Twinpine • each pinecone marks a fresh spot and detonates only once",()=>{
  const {tick,boss,p,hits}=setup(360);
  const first=current(boss);assert.equal(first.move.moveId,"twinpine.seed");
  p.y+=178;tick(first.resolvesAt);assert.equal(hits.length,0);
  tick(first.resolvesAt+410);
  const second=current(boss);assert.equal(second.move.moveId,"twinpine.burst");
  assert.equal(second.area?.y,p.y);
  tick(second.resolvesAt);tick(second.resolvesAt+50);
  assert.deepEqual(hits,["fighter"]);
});
test("Twinpine • BREAK interrupts a locked cast and clears a queued follow-up",()=>{
  for(const d of [160,360]){
    const {boss,tick,hits}=setup(d);
    const first=current(boss);
    if(d===160)tick(first.resolvesAt);
    boss.stun(first.resolvesAt+3000);
    tick(first.resolvesAt+500);assert.equal(boss.attack,null);
    assert.equal(hits.length,d===160?1:0);
    tick(first.resolvesAt+3050);
    const action=(boss as {attack:PendingAttack|null}).attack;
    assert.ok(!["twinpine.right","twinpine.burst"].includes(action?.move.moveId??""));
  }
});
