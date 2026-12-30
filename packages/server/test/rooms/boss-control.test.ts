import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {HOLLOWWOOD_01,MEADOW_01,FOREST_STAIRS} from "@upclass/shared/data/maps.ts";
import {guardianBudget} from "@upclass/shared/data/guardian.ts";
import {compileCollision} from "@upclass/shared/rules/collision.ts";
import {OakBrain,OakCalendar,canEscapeOak} from "../../src/rooms/oakheart.ts";
import type {MonsterHost} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

function encounter(map:typeof MEADOW_01){
  const calendar=new OakCalendar(undefined,map===HOLLOWWOOD_01,map===FOREST_STAIRS);
  assert.ok(calendar.defeat(0,"test",()=>0));
  const p=new PlayerState();
  const host:MonsterHost={
    now:60000,collision:compileCollision(map),rng:()=>.5,sessionOfPlayer:id=>id,
    targetablePlayer:()=>p,targetablePlayers:()=>[["a",p]],newActionId:randomUUID,
    broadcastAction:()=>{},resolveMonsterAttack:()=>{}
  };
  const b=new OakBrain(host,calendar,calendar.data.visit!);
  p.x=b.home.x+70;p.y=b.home.y;
  b.onDamaged("a","a",10);
  const step=(now:number)=>{Object.assign(host,{now});b.update(host,.05);};
  return {b,p,step,host};
}
for(const map of [MEADOW_01,HOLLOWWOOD_01,FOREST_STAIRS]){
  test("Boss V4 • "+map.id+" shares stun immunity, BREAK bypasses it and is the only damage window",()=>{
    const {b,step}=encounter(map);
    b.skillStun(60000,4000);
    assert.equal(b.state.stunUntil,60400);
    assert.equal(b.shieldForHit(60050)?.bonusPct,0);
    b.skillStun(60300,4000);
    assert.equal(b.state.stunUntil,60400);
    step(60400);
    const cast=b.attack;
    assert.ok(cast);
    b.skillStun(60500,4000);
    assert.equal(b.attack,cast);
    assert.equal(b.state.stunUntil,0);
    b.state.shield=0;
    b.shieldBroke(64700);
    assert.equal(b.attack,null);
    assert.equal(b.shieldForHit(64699)?.bonusPct,map===MEADOW_01?35:40);
    b.skillStun(64699,4000);
    assert.equal(b.state.stunUntil,64700);
    step(64700);
    b.skillStun(72699,4000);
    assert.equal(b.state.stunUntil,0);
    b.skillStun(72700,4000);
    assert.equal(b.state.stunUntil,73100);
  });
}
test("Guardian • counts unique opening contributors, preserves progress and caps at ten",()=>{
  const {b,host}=encounter(HOLLOWWOOD_01);
  b.state.hp=157500;b.state.shield=16000;
  for(let i=1;i<5;i++)b.onDamaged("p"+i,"s"+i,5);
  assert.deepEqual([b.state.hp,b.state.shield],[233100,23680]);
  b.onDamaged("a","a",1);
  assert.equal(b.state.maxHp,310800);
  b.state.hp=210000;b.onDamaged("a","a",1);
  assert.equal(b.state.shield,47360,"phase transition replenishes the scaled shield");
  Object.assign(host,{now:72000});
  b.onDamaged("late","late",10);
  assert.equal(b.state.maxHp,310800);
  assert.deepEqual(guardianBudget(30),{maxHp:436800,shieldMax:66560});
});
test("Guardian • all five skills lock an escapable shape, second phase and ultimate included",()=>{
  const {b,host,p,step}=encounter(HOLLOWWOOD_01);
  const seen=new Set<string>();
  for(let ms=60000;ms<120000;ms+=50){
    if(ms===80000||ms===100000){b.state.hp=ms===80000?132000:74000;b.onDamaged("a","a",5);}
    if(ms===69000 || ms===92000)p.x=b.home.x+255;
    if(ms===74000 || ms===97000)p.x=b.home.x+70;
    step(ms);
    const a=b.attack;
    if(!a?.area||ms!==a.startedAt)continue;
    assert.ok(canEscapeOak(host.collision,a.area,p,a.resolvesAt-a.startedAt));
    seen.add(a.move.moveId);
    if(ms<80000)assert.ok(!seen.has("guardian.spores"));
    if(ms<100000)assert.ok(!seen.has("guardian.uproot"));
  }
  assert.deepEqual([...seen].sort(),["guardian.fault","guardian.fist","guardian.rings","guardian.spores","guardian.uproot"]);
});
