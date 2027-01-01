import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createDurableServices} from "../../src/persistence/index.ts";
import {calendarFor,glasswingFor,dewdropFor} from "../../src/rooms/oakheart.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {HOLLOWWOOD_01} from "@upclass/shared/data/maps.ts";
import {WASP_HOME,WASP_COMBAT,WASP_MOVES,crossOther,rollWaspLoot} from "@upclass/shared/data/glasswing.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {isInArea} from "@upclass/shared/rules/geometry.ts";
import {OakBrain,OakCalendar,canEscapeOak} from "../../src/rooms/oakheart.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import type {MonsterHost,PendingAttack} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

function setup(dx:number){
  const calendar=new OakCalendar(undefined,false,false,false,false,true);
  calendar.tickHourly(1);
  const collision=compileCollision(HOLLOWWOOD_01);
  const p=Object.assign(new PlayerState(),{x:WASP_HOME.x+dx,y:WASP_HOME.y});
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
test("Glasswing • Hollowwood gate, open path and private hourly clock",()=>{
  const {calendar,collision}=setup(110);
  const gate=HOLLOWWOOD_01.links!.find(l=>l.id==="meadow-hollow")!.arrive!;
  for(let j=0;j<=100;j++){
    const t=j/100;
    assert.ok(!isBlocked(collision,gate.x+t*(WASP_HOME.x-gate.x),gate.y+t*(WASP_HOME.y-gate.y),38));
  }
  calendar.finish(5000);
  calendar.tickHourly(3604999);assert.equal(Boolean(calendar.data.visit),false);
  calendar.tickHourly(3605000);assert.ok(calendar.data.visit);
  assert.equal(rollWaspLoot(()=>0,100).length,6);
});
test("Glasswing • the crossing deals only one hit, both slashes work, a gap is safe",()=>{
  for(const offset of [[0,0],[65,65],[65,-65],[0,112]] as const){
    const {boss,p,hits,tick,collision}=setup(115);
    const a=boss.attack!;
    assert.equal(a.move.moveId,"glasswing.cross");
    assert.ok(a.area?.shape==="rect");
    assert.ok(canEscapeOak(collision,a.area,p,WASP_MOVES[1].windupMs,crossOther(a.area)));
    p.x+=offset[0];p.y+=offset[1];
    tick(a.resolvesAt-1);assert.equal(hits.length,0);
    tick(a.resolvesAt);
    assert.deepEqual(hits,offset[1]===112?[]:["fighter"]);
  }
});
test("Glasswing • first pass locks, second re-aims, one contact per pass",()=>{
  const {boss,p,hits,tick}=setup(262);
  const first=boss.attack!;
  assert.equal(first.move.moveId,"glasswing.lance");
  assert.ok(first.area?.shape==="rect");
  const start=boss.state.x;
  tick(first.resolvesAt-1);assert.equal(boss.state.x,start);
  for(let dt=0;dt<=440;dt+=20)tick(first.resolvesAt+dt);
  assert.deepEqual(hits,["fighter"]);
  assert.ok(Math.abs(boss.state.x-start-first.area.length)<.01);
  p.y+=58;
  tick(first.resolvesAt+WASP_COMBAT.dashMs+WASP_MOVES[2].recoveryMs);
  const second=boss.attack!;
  assert.equal(second.move.moveId,"glasswing.return");
  assert.notEqual(first.actionId,second.actionId);
  assert.ok(second.area && isInArea(second.area,p.x,p.y));
  tick(second.resolvesAt-1);assert.equal(hits.length,1);
  tick(second.resolvesAt+WASP_COMBAT.dashMs);
  assert.deepEqual(hits,["fighter","fighter"]);
});
test("Glasswing • sidestep, BREAK cancels the return, resisted stun keeps the cast",()=>{
  const {boss,p,hits,tick}=setup(262);
  const first=boss.attack!;
  p.y+=90;
  tick(first.resolvesAt+440);
  assert.equal(hits.length,0);
  boss.state.shield=0;boss.shieldBroke(first.resolvesAt+3440);
  tick(first.resolvesAt+3440);
  assert.notEqual(boss.attack?.move.moveId,"glasswing.return");
  const cast=boss.attack;
  boss.skillStun(first.resolvesAt+3500,4000);
  assert.equal(boss.attack,cast);
});

test("Glasswing • restart preserves all sibling timers, no early or duplicate spawn",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"glasswing-"));
  const open=()=>createDurableServices(join(dir,"world.sqlite"),{sqlite:{checkpointWorker:false}});
  let services=open();
  try{
    const now=1_800_000_000_000;
    const guardian=calendarFor(services,true),lotus=dewdropFor(services);
    guardian.defeat(now,"grove",()=>0);
    const bigId=guardian.data.visit!.id;
    lotus.tickHourly(now);
    const mini=glasswingFor(services);
    assert.equal(mini,glasswingFor(services));
    mini.tickHourly(now);
    assert.notEqual(mini.data.visit!.id,lotus.data.visit!.id);
    mini.engage(now+2000);
    mini.finish(now+9000);
    guardian.engage(now+61000);
    lotus.finish(now+63000);
    calendarFor(services).defeat(now+65000,"field",()=>0);
    await services.save.close();services=open();
    const restored=glasswingFor(services),due=now+9000+3600000;
    assert.equal(restored.data.next,due);
    assert.equal(calendarFor(services,true).data.visit!.id,bigId);
    assert.equal(dewdropFor(services).data.next,now+63000+3600000);
    restored.tickHourly(due-1);
    assert.equal(Boolean(restored.data.visit),false);
    restored.tickHourly(due);
    const id=restored.data.visit!.id;
    assert.ok(id);
    calendarFor(services,true).finish(due+1);
    calendarFor(services).finish(due+2);
    await services.save.close();services=open();
    const active=glasswingFor(services);
    active.tickHourly(due+3600000);
    assert.equal(active.data.visit!.id,id);
    assert.equal(calendarFor(services,true).data.next,due+1+3600000);
  }finally{await services.save.close();rmSync(dir,{recursive:true,force:true});}
});
