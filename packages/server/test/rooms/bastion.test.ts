import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {WATCHTOWER} from "@upclass/shared/data/maps.ts";
import {BASTION_HOME,BASTION_START,BASTION_COMBAT,BASTION_LOOT,BASTION_MOVES,bastionBudget} from "@upclass/shared/data/bastion.ts";
import {rollMiniLoot} from "@upclass/shared/data/glasswing.ts";
import {hitFromMonster} from "@upclass/shared/data/field-bosses.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {canEscapeOak,OakBrain,BastionPracticeCalendar} from "../../src/rooms/oakheart.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import type {MonsterHost,PendingAttack} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

function setup(dx:number){
  const calendar=new BastionPracticeCalendar();
  calendar.tickHourly(1);
  const collision=compileCollision(WATCHTOWER);
  const p=Object.assign(new PlayerState(),{x:BASTION_HOME.x+dx,y:BASTION_HOME.y});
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
test("Bastion • reachable arena, same hourly reset and independent loot",()=>{
  const {calendar,collision,boss}=setup(180);
  assert.equal(boss.state.maxHp,46200);
  assert.equal(boss.state.shield,5800);
  for(let i=0;i<=50;i++){
    assert.ok(!isBlocked(collision,BASTION_START.x+(BASTION_HOME.x-BASTION_START.x)*i/50,BASTION_START.y+(BASTION_HOME.y-BASTION_START.y)*i/50,54));
  }
  const hand=BASTION_LOOT.slice(0,8).map(d=>d.id);
  assert.equal(rollMiniLoot(BASTION_LOOT,()=>0,100).filter(d=>hand.includes(d.id)).length,1);
  calendar.finish(5000);
  calendar.tickHourly(3604999);assert.equal(Boolean(calendar.data.visit),false);
  calendar.tickHourly(3605000);assert.ok(calendar.data.visit);
});
test("Bastion • mid-burrow travels along the locked path, only a fighter at impact takes damage",()=>{
  for(const step of [0,210,240]){
    const {boss,tick,p,hits}=setup(345);
    const a=current(boss);
    assert.equal(a.move.moveId,"bastion.breach");
    assert.equal(hitFromMonster(a.move.beats[0]!.damage,boss.def.typeId),217.5);
    tick(a.startedAt+720);
    assert.ok(boss.state.x>BASTION_HOME.x && boss.state.x<a.area!.x);
    p.y+=step;
    tick(a.resolvesAt-1);assert.equal(hits.length,0);
    tick(a.resolvesAt);tick(a.resolvesAt+50);
    assert.equal(boss.state.x,a.area!.x);
    assert.deepEqual(hits,step===240?[]:["fighter"]);
  }
});
test("Bastion • volley re-aims once, two independent safe windows",()=>{
  const {boss,tick,p,hits}=setup(620);
  const a=current(boss);
  assert.equal(a.move.moveId,"bastion.tile");
  p.y+=202;
  tick(a.resolvesAt);
  assert.equal(hits.length,0);
  tick(a.resolvesAt+BASTION_MOVES[2].recoveryMs);
  const b=current(boss);
  assert.equal(b.move.moveId,"bastion.salvo");
  assert.equal(b.area!.y,p.y);
  tick(b.resolvesAt);tick(b.resolvesAt+50);
  assert.deepEqual(hits,["fighter"]);
});
test("Bastion • BREAK stops travel and cancels the second shot",()=>{
  for(const dx of [345,620]){
    const {boss,tick,hits}=setup(dx);
    const a=current(boss);
    tick(dx===345?a.startedAt+675:a.resolvesAt);
    const x=boss.state.x;
    boss.shieldBroke(a.resolvesAt+3000);
    tick(a.resolvesAt+350);
    assert.equal(boss.state.x,x);
    assert.equal(boss.attack,null);
    tick(a.resolvesAt+3050);
    assert.notEqual((boss as {attack:PendingAttack|null}).attack?.move.moveId,"bastion.salvo");
    assert.equal(hits.length,dx===345?0:1);
  }
});
test("Bastion • scaling, one shield refill and quicker close-range counter",()=>{
  const {boss,tick}=setup(146);
  const a=current(boss);
  boss.onDamaged("other","other",2);
  assert.equal(boss.state.maxHp,bastionBudget(2).maxHp);
  boss.state.hp=boss.state.maxHp/2;
  boss.state.shield=0;
  boss.onDamaged("fighter","fighter",1);
  assert.equal(boss.state.shield,bastionBudget(2).shieldMax);
  boss.state.shield=0;boss.onDamaged("fighter","fighter",1);
  assert.equal(boss.state.shield,0);
  tick(a.resolvesAt);tick(a.resolvesAt+BASTION_MOVES[1].recoveryMs);
  assert.equal(current(boss).move.moveId,"bastion.rake");
  assert.equal(current(boss).move.beats[0]!.reach,186);
  assert.equal(BASTION_COMBAT.chaseSpeed,175);
});

test("Bastion • skill stun immunity is shared, shield BREAK still interrupts",()=>{
  const {boss,tick}=setup(345);
  boss.skillStun(250,5000);
  assert.equal(boss.state.stunUntil,650);
  tick(700);
  const cast=current(boss);
  boss.skillStun(750,3000);
  assert.equal(boss.attack,cast);
  boss.shieldBroke(3800);
  assert.equal(boss.attack,null);
  assert.equal(boss.state.stunUntil,3800);
});

test("Bastion • both skills grow 30%, cadence and aim distances unchanged, exits remain reachable",()=>{
  const collision=compileCollision(WATCHTOWER);
  for(const [i,oldRadius,cycle,reach] of [[1,168,1840,465],[2,134,1580,680],[3,124,1740,680]] as const){
    const move=BASTION_MOVES[i];
    assert.ok(Math.abs(move.radius-oldRadius*1.3)<1e-8);
    assert.equal(move.reach,reach);
    assert.equal(move.windupMs+move.recoveryMs,cycle);
    assert.ok(canEscapeOak(collision,{shape:"circle",...BASTION_HOME,radius:move.radius},BASTION_HOME,move.windupMs));
  }
  assert.equal(BASTION_MOVES[0].reach,186);
});
test("Bastion • a sidestep outside the old tile mark now takes a hit",()=>{
  const {boss,tick,hits,p}=setup(620);
  const a=current(boss);
  p.y+=160;
  tick(a.resolvesAt);
  assert.deepEqual(hits,["fighter"]);
});
