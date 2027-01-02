import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {reachFrom} from "@upclass/shared/data/field-crowd.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {AMBER_ROOT} from "@upclass/shared/data/maps.ts";
import {COBRA_HOME,COBRA_START,COBRA_COMBAT,COBRA_LOOT,COBRA_MOVES,cobraBudget,COBRA_HANDS,ROOTS,rootBand,leafFan,COBRA_OPEN} from "@upclass/shared/data/amber-cobra.ts";
import {rollMiniLoot} from "@upclass/shared/data/glasswing.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {canEscapeOak,OakBrain,CobraPracticeCalendar} from "../../src/rooms/oakheart.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import type {MonsterHost,PendingAttack} from "../../src/rooms/monsters.ts";
import {PlayerState} from "../../src/rooms/state.ts";

function setup(dx:number){
  const calendar=new CobraPracticeCalendar();
  calendar.tickHourly(1);
  const collision=compileCollision(AMBER_ROOT);
  const p=Object.assign(new PlayerState(),{x:COBRA_HOME.x+dx,y:COBRA_HOME.y});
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
import {COBRA_FIELD,hitFromMonster} from "@upclass/shared/data/field-bosses.ts";



function combo(){
  const fight=setup(360);
  const fan=current(fight.boss);
  assert.equal(fan.move.moveId,"cobra.fan");
  fight.tick(fan.resolvesAt);
  fight.tick(fan.resolvesAt+630);
  const roots=current(fight.boss);
  assert.equal(roots.move.moveId,"cobra.roots");
  return {...fight,roots};
}

test("Cobra • fan locks three separate lanes, ignores spectators and never stacks at the origin",{skip:!COBRA_OPEN},()=>{
  for(const [a,r,n] of [[0,360,1],[.8,360,1],[-.8,360,1],[.4,360,0],[-.4,360,0],[0,670,0],[0,4,1]] as const){
    const {boss,tick,p,hits}=setup(360),fan=current(boss);
    p.x=COBRA_HOME.x+Math.cos(a)*r;p.y=COBRA_HOME.y+Math.sin(a)*r;
    tick(fan.resolvesAt-1);assert.equal(hits.length,0);
    tick(fan.resolvesAt);assert.deepEqual(hits,n?["fighter"]:[]);
  }
});
test("Cobra • ring sweeps inward once with a real opening, a safe core and no tick gaps",{skip:!COBRA_OPEN},()=>{
  for(const [a,r,n] of [[0,115,0],[0,143,1],[0,315,1],[0,520,1],[0,540,0],[1.12,315,0],[1.9,315,1]] as const){
    const {p,tick,hits,roots}=combo();
    p.x=COBRA_HOME.x+Math.cos(a)*r;p.y=COBRA_HOME.y+Math.sin(a)*r;
    for(const t of [-1,0,10,1100,1280])tick(roots.resolvesAt+t);
    assert.equal(hits.length,n+1);
  }
  const {tick,roots,hits,boss}=combo();
  tick(roots.resolvesAt);assert.equal(hits.length,1);
  boss.stun(roots.resolvesAt+3000);
  tick(roots.resolvesAt+1280);assert.equal(hits.length,1);
});
test("Cobra • stats, map items and scaled loot",()=>{
  assert.equal(COBRA_COMBAT.respawnMs,3600000);
  assert.deepEqual(cobraBudget(1),{maxHp:102000,shieldMax:13000});
  assert.deepEqual(cobraBudget(6),{maxHp:163200,shieldMax:20800});
  assert.equal(COBRA_MOVES[1].reach,500*1.3);
  assert.equal(ROOTS.reach,400*1.3);
  assert.deepEqual(rootBand(0),{innerRadius:429,radius:520});
  assert.deepEqual(rootBand(1280),{innerRadius:143,radius:234});
  assert.deepEqual(COBRA_MOVES.map(m=>hitFromMonster(m.damage,COBRA_FIELD.type.typeId)),[102.5,237.5,307.5]);
  for(const row of COBRA_LOOT)assert.ok(FOREST_ITEMS.some(item=>item.id===row.id),row.id);
  for(let i=0;i<100;i++){
    const won=rollMiniLoot(COBRA_LOOT,()=>i/100,100,COBRA_HANDS.length);
    assert.equal(won.filter(w=>COBRA_HANDS.includes(w)).length,i<24?1:0);
  }
});

test("Cobra • safe routes on the actual field for both skills",()=>{
  const collision=compileCollision(AMBER_ROOT),reach=reachFrom(collision,AMBER_ROOT.spawn);
  assert.ok(!isBlocked(collision,COBRA_START.x,COBRA_START.y,56));
  for(const site of COBRA_FIELD.homes){
    let count=0;
    for(let i=0;i<24;i++)for(let r=95;r<=650;r+=15){
      const angle=Math.PI*i/12;
      const p={x:site.x+r*Math.cos(angle),y:site.y+r*Math.sin(angle)};
      if(isBlocked(collision,p.x,p.y,PLAYER.bodyRadius)||!reach(p.x,p.y))continue;
      const fan=COBRA_MOVES[1];
      const [a,b,c]=leafFan({shape:"cone",...site,angle,radius:fan.reach,spread:fan.spread});
      assert.ok(canEscapeOak(collision,a,p,fan.windupMs,b,c));
      if(r<540)assert.ok(canEscapeOak(collision,{shape:"cone",...site,angle:angle+1.12-Math.PI,radius:ROOTS.reach,spread:ROOTS.spread},p,ROOTS.windupMs,undefined,undefined,ROOTS.inner));
      count++;
    }
    assert.ok(count>675);
  }
});
