import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {reachFrom} from "@upclass/shared/data/field-crowd.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {WINDMILL_BLUFF} from "@upclass/shared/data/maps.ts";
import {MARSHAL_HOME,MARSHAL_START,MARSHAL_COMBAT,MARSHAL_LOOT,MARSHAL_MOVES,marshalBudget,MARSHAL_HANDS,MILL_WAVE,waveBand,MARSHAL_OPEN} from "@upclass/shared/data/mill-marshal.ts";
import {rollMiniLoot} from "@upclass/shared/data/glasswing.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {canEscapeOak,OakBrain,MarshalPracticeCalendar} from "../../src/rooms/oakheart.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import type {MonsterHost,PendingAttack} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

function setup(dx:number){
  const calendar=new MarshalPracticeCalendar();
  calendar.tickHourly(1);
  const collision=compileCollision(WINDMILL_BLUFF);
  const p=Object.assign(new PlayerState(),{x:MARSHAL_HOME.x+dx,y:MARSHAL_HOME.y});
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
import {MARSHAL_FIELD,hitFromMonster} from "@upclass/shared/data/field-bosses.ts";


function combo(){
  const fight=setup(360);
  const {boss,tick}=fight;
  const left=current(boss);
  assert.equal(left.move.moveId,"marshal.left");
  tick(left.resolvesAt);
  tick(left.resolvesAt+310);
  const right=current(boss);
  assert.equal(right.move.moveId,"marshal.right");
  tick(right.resolvesAt);
  tick(right.resolvesAt+520);
  const wave=current(boss);
  assert.equal(wave.move.moveId,"marshal.mill");
  assert.equal(wave.area?.shape,"circle");
  return {...fight,wave};
}
test("Marshal • two locked lanes with separate tells and one hit per fist",{skip:!MARSHAL_OPEN},()=>{
  const {boss,tick,p,hits}=setup(360),left=current(boss);
  p.y+=130;
  tick(left.resolvesAt);
  assert.deepEqual(hits,[]);
  tick(left.resolvesAt+310);
  const right=current(boss);
  assert.notEqual(left.actionId,right.actionId);
  assert.notEqual(left.angle,right.angle);
  tick(right.resolvesAt-1);assert.equal(hits.length,0);
  tick(right.resolvesAt);assert.deepEqual(hits,["fighter"]);
});
test("Marshal • traveling ring skips neither ticks nor players, safe core and outside",{skip:!MARSHAL_OPEN},()=>{
  for(const [dx,takesHit] of [[130,false],[156,true],[304,true],[468,true],[488,false]] as const){
    const {tick,p,hits,wave}=combo();
    assert.equal(hits.length,2);
    p.x=MARSHAL_HOME.x+dx;
    for(const t of [-1,0,10,900,920])tick(wave.resolvesAt+t);
    assert.equal(hits.length,takesHit?3:2);
  }
  const {tick,hits,wave}=combo();
  tick(wave.resolvesAt);
  assert.equal(hits.length,2);
  tick(wave.resolvesAt+600);
  assert.equal(hits.length,3);
  tick(wave.resolvesAt+920);
  assert.equal(hits.length,3);
});
test("Marshal • stun cancels follow-up and stops a moving wave",{skip:!MARSHAL_OPEN},()=>{
  const a=setup(360);
  const left=current(a.boss);
  a.tick(left.resolvesAt);a.boss.stun(left.resolvesAt+3000);
  a.tick(left.resolvesAt+3200);
  assert.notEqual(a.boss.attack?.move.moveId,"marshal.right");
  const b=combo();b.tick(b.wave.resolvesAt);b.boss.stun(b.wave.resolvesAt+3000);
  b.tick(b.wave.resolvesAt+920);assert.equal(b.hits.length,2);
});
test("Marshal • hourly scaling, wide skills, loot and safe starts",()=>{
  const collision=compileCollision(WINDMILL_BLUFF);
  assert.equal(MARSHAL_COMBAT.respawnMs,3600000);
  assert.equal(marshalBudget(5).maxHp,132000);
  assert.equal(marshalBudget(6).shieldMax,16800);
  assert.equal(MARSHAL_MOVES[1].width,140*1.3);
  assert.equal(MARSHAL_MOVES[1].reach,520*1.3);
  assert.equal(MILL_WAVE.reach,360*1.3);
  assert.deepEqual(waveBand(0),{innerRadius:156,radius:234});
  assert.deepEqual(waveBand(920),{innerRadius:390,radius:468});
  assert.deepEqual(MARSHAL_MOVES.map(m=>hitFromMonster(m.damage,MARSHAL_FIELD.type.typeId)),[102,189,213,324]);
  assert.ok(!isBlocked(collision,MARSHAL_START.x,MARSHAL_START.y,56));
  const reach=reachFrom(collision,WINDMILL_BLUFF.spawn);
  for(const site of MARSHAL_FIELD.homes){
    let count=0;
    for(let i=0;i<24;i++)for(let r=145;r<485;r+=15){
      const v={x:site.x+r*Math.cos(Math.PI*i/12),y:site.y+r*Math.sin(Math.PI*i/12)};
      if(isBlocked(collision,v.x,v.y,PLAYER.bodyRadius)||!reach(v.x,v.y))continue;
      count++;
      assert.ok(canEscapeOak(collision,{shape:"circle",...site,innerRadius:MILL_WAVE.inner,radius:MILL_WAVE.reach},v,MILL_WAVE.windupMs));
    }
    assert.ok(count>350);
  }
  for(const row of MARSHAL_LOOT)assert.ok(FOREST_ITEMS.some(item=>item.id===row.id),row.id);
  for(let i=0;i<100;i++){
    const won=rollMiniLoot(MARSHAL_LOOT,()=>i/100,100,MARSHAL_HANDS.length);
    assert.equal(won.filter(w=>MARSHAL_HANDS.includes(w)).length,i<24?1:0);
  }
});
