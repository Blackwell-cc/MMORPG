import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {BOAR_COMBAT,BOAR_HOME,boarBudget} from "@upclass/shared/data/furnace-boar.ts";
import {WATCHTOWER,HOLLOWWOOD_01,MEADOW_01,FOREST_STAIRS} from "@upclass/shared/data/maps.ts";
import {guardianBudget} from "@upclass/shared/data/guardian.ts";
import {compileCollision} from "@upclass/shared/rules/collision.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {OakBrain,OakCalendar,canEscapeOak} from "../../src/rooms/oakheart.ts";
import type {MonsterHost} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

function encounter(map:typeof MEADOW_01){
  const calendar=new OakCalendar(undefined,map===HOLLOWWOOD_01,map===FOREST_STAIRS,map===WATCHTOWER);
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
for(const map of [MEADOW_01,HOLLOWWOOD_01,FOREST_STAIRS,WATCHTOWER]){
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
    assert.equal(b.shieldForHit(64699)?.bonusPct,24-Math.floor(b.def.level!/5));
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
test("(G2.29) the walk-out check of every boss uses a speed no faster than players really walk",()=>{
  assert.ok(PLAYER.bossEscapeSpeed<=PLAYER.walkSpeed);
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

test("Watchtower • first kill of active minute, pity, warning and cooldown are isolated",()=>{
  const c=new OakCalendar(undefined,false,false,true);
  for(let i=0;i<180;i++){
    assert.equal(c.defeat(i*60000,"trial",()=>.0031),false);
    assert.equal(c.defeat(i*60000+5,"trial",()=>0),false);
  }
  const t=180*60000;
  assert.ok(c.defeat(t,"trial",()=>.00899));
  assert.equal(c.data.visit!.arrives,t+60000);
  assert.equal(c.data.visit!.ends,t+480000);
  c.engage(t+65000);
  assert.equal(c.data.visit!.ends,t+545000);
  c.finish(t+545000);
  assert.ok(!c.defeat(t+545001,"trial",()=>0));
  assert.deepEqual(boarBudget(5),{maxHp:574000,shieldMax:88560});
  assert.deepEqual(boarBudget(11),{maxHp:854000,shieldMax:131760});
});

test("Watchtower • locked charge, exactly one follow-up, BREAK cancels ignition",()=>{
  for(const cancel of [false,true]){
    const {b,host,p,step}=encounter(WATCHTOWER);
    assert.equal(b.home.x,BOAR_HOME.x);
    assert.equal(b.home.y,BOAR_HOME.y);
    p.x=b.home.x+330;
    const hits:number[]=[];
    host.resolveMonsterAttack=(_,a)=>{if(a.sweep?.pass===1)hits.push(host.now);};
    step(60100);
    const a=b.attack!;
    assert.equal(a.move.moveId,"boar.breach");
    assert.ok(a.area?.shape==="rect");
    const length=a.area.length;
    p.y+=170;
    const landed=a.resolvesAt+BOAR_COMBAT.dashMs;
    step(a.resolvesAt+250);
    assert.ok(b.state.x>BOAR_HOME.x && b.state.x<BOAR_HOME.x+length);
    step(landed);
    assert.equal(b.state.x,BOAR_HOME.x+length);
    assert.equal(b.state.y,BOAR_HOME.y);
    if(cancel)b.shieldBroke(landed+4000);
    const fire=landed+BOAR_COMBAT.afterburnMs;
    step(fire-1);assert.deepEqual(hits,[]);
    step(fire);step(fire+50);
    assert.deepEqual(hits,cancel?[]:[fire]);
  }
});

test("Watchtower • all five moves are avoidable and respect phase, reset loses scaling",()=>{
  const {b,host,p,step}=encounter(WATCHTOWER);
  const seen=new Set<string>();
  b.onDamaged("b","b",7);
  assert.equal(b.state.maxHp,406000);
  for(let ms=60000;ms<120000;ms+=50){
    if(ms===80000||ms===100000){
      b.state.hp=ms===80000?260000:150000;
      b.onDamaged("a","a",5);
    }
    step(ms);
    const a=b.attack;
    if(!a?.area||ms!==a.startedAt)continue;
    assert.ok(canEscapeOak(host.collision,a.area,p,a.resolvesAt-a.startedAt));
    seen.add(a.move.moveId);
    if(ms<80000)assert.ok(!seen.has("boar.cinders"));
    if(ms<100000)assert.ok(!seen.has("boar.caldera"));
  }
  assert.deepEqual([...seen].sort(),["boar.breach","boar.caldera","boar.cinders","boar.gore","boar.stomp"]);
  host.targetablePlayers=()=>[];
  step(120000);step(140001);
  assert.equal(b.state.maxHp,350000);
  assert.equal(b.state.shield,54000);
  assert.equal(b.damageBy.size,0);
});
