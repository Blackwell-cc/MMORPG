import assert from 'node:assert/strict';
import { WideArena, STARTER_STATS, ATTACK, GUARD, inArc, offsetPoint } from './sim.mjs';

const run=(arena,duration,x=0,y=0,hold=false)=>{
  for(let i=0;i<Math.round(duration*120);i++) arena.step(1/120,x,y,hold);
};
const world=new WideArena();
const x=world.player.x,y=world.player.y;
const spec=ATTACK.sweep;
const point=offsetPoint(x,y,77*Math.PI/180,spec.radius-2);
assert.equal(inArc(world.player,{x:point[0],y:point[1]},0,spec.radius,spec.angle),true);
world.request('sweep',{x:950,y});
run(world,.19,1);
assert.equal(world.lastHits,null,'Charge does not hit');
assert.ok(Math.abs(world.player.x-x-.46*STARTER_STATS.runSpeed*23/120)<.0001,'Charge keeps reduced motion');
run(world,.20,1);
assert.deepEqual([...world.lastHits.ids].sort(),[0,1,2,3]);
assert.equal(world.targets[4].hp,118);
assert.equal(world.targets[5].hp,118);
const slash=world.events.find(e=>e.type==='slash');
assert.ok(slash.x>x+30);
assert.ok(world.events.filter(e=>e.type==='hit').every(e=>e.time>=slash.time));
assert.ok(new Set(world.events.filter(e=>e.type==='hit').map(e=>e.id)).size===4);
assert.ok(world.events.filter(e=>e.type==='hit').some(e=>e.time>slash.time+.025),'The wave reaches distant targets later');
run(world,.29,1);
assert.equal(world.action,null);

world.reset();
world.request('basic',{x:650,y});
run(world,.125,1);
assert.equal(world.targets[0].hp,118,'Windup is harmless');
assert.ok(Math.abs(world.player.x-x-.125*315*.58)<.0001);
run(world,.0334,1);
assert.equal(world.targets[0].hp,101);
assert.ok(world.action.poseHoldUntil>world.t);
const poseTime=world.poseTime(), position=world.player.x;
run(world,1/120,1);
assert.equal(world.poseTime(),poseTime);
assert.ok(world.player.x>position,'A held visual pose leaves input and position active');
run(world,.09);
assert.ok(world.targets[0].x>599,'Resolved hit pushes target away');
assert.ok(world.targets[0].fill>=world.targets[0].hp);
assert.ok(world.targets[0].trail>=world.targets[0].fill);
world.request('sweep',{x:950,y});
run(world,.21,1);
assert.equal(world.action.kind,'sweep','A queued sweep follows the basic strike');

world.reset();
world.targets[0].hp=10;
world.request('basic',{x:650,y});
run(world,.41);
const death=world.events.find(e=>e.type==='death');
assert.ok(death && Number.isFinite(world.targets[0].deadAt));
assert.ok(death.time>world.targets[0].hitAt,'The burst follows the last hit');
world.request('basic',{x:650,y});
run(world,.52);
assert.equal(world.events.filter(e=>e.type==='death').length,1);
assert.deepEqual(world.drop,{id:'azure',x:death.x,y:death.y});
assert.equal(world.equip('azure'),false);
assert.equal(world.pickUp(),false,'Loot is out of reach');
world.player.x=death.x-30;
world.player.y=death.y;
assert.equal(world.pickUp(),true);
assert.equal(world.pickUp(),false,'A drop is collected once');
assert.equal(world.equipment.mainHand,'iron','Pickup keeps the current weapon equipped');
assert.equal(world.equip('azure'),true);
assert.equal(world.equipment.mainHand,'azure');
assert.equal(world.equip('iron'),true);

function attackWith(item) {
  const arena=new WideArena();
  arena.inventory.add(item);
  arena.equip(item);
  arena.request('basic');
  run(arena,.50);
  arena.request('sweep');
  run(arena,.65);
  return arena.events;
}
assert.deepEqual(attackWith('iron'),attackWith('azure'),'Changing weapon leaves combat rules unchanged');

world.reset();
run(world,.51,0,0,true);
assert.equal(world.castCount.basic,2,'Starting cadence waits for the first strike to recover');
const quicker=new WideArena({attackSpeed:1.4});
run(quicker,.51,0,0,true);
assert.equal(quicker.castCount.basic,2);
run(quicker,.14,0,0,true);
assert.equal(quicker.castCount.basic,3,'Stat advances the next action timing');
function setTargets(arena,positions){
  for(const [index,[x,y]] of positions.entries())Object.assign(arena.targets[index],{x,y});
}

world.reset();
setTargets(world,[[540,431],[655,418],[724,449],[805,427],[865,431],[675,503]]);
assert.equal(world.request('thrust',{x:850,y:431}),true);
run(world,.075);
assert.equal(world.player.x,x);
assert.ok(world.targets.every(target=>target.hp===118),'The windup cannot damage targets');
run(world,.07);
assert.ok(world.player.x>x+60&&world.player.x<x+140);
assert.deepEqual(world.lastHits.ids,[0],'Only the first target has been reached');
run(world,.13,0,-1);
assert.equal(world.player.y,y,'Movement input cannot steer the committed rush');
run(world,.012);
assert.equal(world.player.x,x+ATTACK.thrust.length);
assert.deepEqual(world.targets.map(target=>target.hp),[88,88,88,88,118,118]);
const thrustHits=world.events.filter(event=>event.type==='hit'&&event.kind==='thrust');
assert.deepEqual(thrustHits.map(event=>event.id),[0,1,2,3]);
assert.ok(thrustHits.every((hit,index)=>!index||thrustHits[index-1].time<hit.time));
assert.equal(world.request('thrust'),false,'Immediate recast is on cooldown');
assert.equal(world.pending,null);
world.request('basic',{x:945,y:431});
run(world,.11);
assert.equal(world.action.kind,'basic','A normal attack follows the queued rush');
assert.equal(world.events.filter(event=>event.type==='hit'&&event.kind==='thrust').length,4);

world.reset();
setTargets(world,[[450,431],[320,438],[179,431],[113,431],[507,431],[230,500]]);
world.request('thrust',{x:110,y:431});
run(world,.30);
assert.equal(world.player.facing,-1);
assert.equal(world.player.x,x-ATTACK.thrust.length);
assert.deepEqual(world.lastHits.ids,[0,1,2]);

world.reset();
Object.assign(world.player,{x:1127,y:550});
setTargets(world,[[1148,564],[1202,600],[900,511],[103,154],[950,590],[505,450]]);
world.request('thrust',{x:1227,y:616});
run(world,.30);
assert.ok(Math.abs(world.player.x-1177)<.0001);
assert.ok(Math.abs(world.player.y-583)<.0001,'Rush clips at the wall along its original ray');
assert.deepEqual(world.lastHits.ids,[0]);

world.reset();
setTargets(world,[[612,480],[590,496],[865,431],[453,431],[467,470],[755,531]]);
world.request('thrust',{x:612,y:431});
run(world,.38);
assert.equal(world.lastHits.count,0);
assert.ok(world.targets.every(target=>target.hp===118));
assert.equal(world.request('thrust'),false);
run(world,.20);
assert.equal(world.request('thrust'),true);
world.reset();
const distant=world.targets[2];
assert.equal(world.targetAt({x:distant.x,y:distant.y-30}).id,distant.id);
assert.equal(world.targetAt({x:distant.x,y:distant.y+50}),null);
assert.equal(world.chase(distant.id),true);
run(world,.35);
assert.ok(world.player.x>x+90,'Click-to-attack closes the distance first');
assert.equal(world.castCount.basic,0);
run(world,.55);
assert.equal(world.lastHits.ids.includes(distant.id),true);
assert.ok(distant.hp<distant.maxHp);
run(world,.05,-1);
assert.equal(world.chaseTargetId,null,'Manual movement cancels click-to-attack');

world.reset();
world.chase(5);
assert.equal(world.requestAbility('thrust'),true);
assert.equal(world.action.targetId,5,'Selected target wins over other nearby enemies');
assert.equal(world.chaseTargetId,null,'Skill cancels the old approach');
run(world,.32);
assert.equal(world.player.facing,-1);
assert.equal(world.lastHits.ids.includes(5),true);

world.reset();
world.chase(5);
assert.equal(world.requestAbility('sweep',2),true);
assert.equal(world.action.targetId,2,'Hovered target wins over selected and closer mobs');
run(world,.38);
assert.ok(world.lastHits.ids.includes(2));

world.reset();
assert.equal(world.requestAbility('thrust',4),true);
assert.equal(world.action.targetId,5,'An out-of-range hover falls back to the closest valid enemy');

world.reset();
setTargets(world,[[950,430],[950,313],[950,384],[950,512],[951,408],[950,421]]);
assert.equal(world.requestAbility('thrust',0),false);
assert.equal(world.requestAbility('sweep'),false);
assert.equal(world.castCount.thrust+world.castCount.sweep,0);
assert.equal(world.action,null,'No target means no cast');

world.reset();
world.targets[0].hp=1;
world.request('basic',world.targets[0]);
run(world,.133);
assert.equal(world.requestAbility('thrust',0),true);
assert.equal(world.pending.targetId,0);
run(world,.38);
assert.equal(world.targets[0].hp,0);
assert.equal(world.castCount.thrust,0,'The queue cannot cast at a dead target or jump to a new one');

world.reset();
setTargets(world,[[x+354,y],[950,313],[950,384],[950,512],[951,408],[950,421]]);
assert.equal(world.requestAbility('thrust',0),true);
run(world,.28,-1);
assert.ok(world.player.x<x);
assert.equal(world.lastHits,null,'Moving out of range during the windup cancels the rush');
assert.ok(world.events.some(event=>event.type==='lock-lost'));

const criticalDemo=new WideArena({criticalChance:.18},()=>.1);
criticalDemo.request('basic',criticalDemo.targets[0]);
run(criticalDemo,.24);
const criticalHit=criticalDemo.events.find(event=>event.type==='hit');
assert.equal(criticalHit.critical,true);
assert.equal(criticalHit.damage,27);
assert.equal(criticalDemo.targets[0].hp,91);
criticalDemo.reset();
criticalDemo.requestAbility('thrust',0);
run(criticalDemo,.32);
assert.ok(criticalDemo.events.filter(event=>event.type==='hit').every(event=>!event.critical&&event.damage===30));

const guarded=new WideArena({guardMax:60});
const slime=guarded.targets[0];
slime.x=548;
for(let i=0;i<3;i++){
  assert.equal(guarded.request('basic',slime),true);
  run(guarded,.50);
  assert.equal(slime.guard,[42,24,0][i]);
}
const breaks=()=>guarded.events.filter(e=>e.type==='hit'&&e.broke&&e.id===slime.id);
assert.equal(breaks().length,1);
const brokenUntil=slime.brokenUntil;
assert.equal(breaks()[0].damage,17,'The hit that breaks the guard keeps base damage');
assert.equal(brokenUntil,breaks()[0].time+GUARD.duration);
assert.equal(guarded.request('sweep',slime),true);
run(guarded,.60);
const followup=guarded.events.find(e=>e.type==='hit'&&e.kind==='sweep'&&e.id===slime.id);
assert.equal(followup.exposed,true);
assert.equal(followup.damage,59);
assert.equal(slime.brokenUntil,brokenUntil,'Bonus hits do not extend the window');
assert.equal(breaks().length,1);
assert.ok(guarded.targets.filter(m=>m.id!==slime.id).every(m=>!m.brokenUntil));
run(guarded,1.2);
assert.equal(slime.guard,slime.guardMax);
assert.equal(slime.brokenUntil,0);

guarded.reset();
setTargets(guarded,[[550,431],[662,432],[810,431],[898,431],[904,520],[740,505]]);
guarded.targets[0].guard=30;
guarded.targets[2].hp=22;
guarded.targets[2].guard=30;
guarded.request('thrust',{x:843,y:431});
run(guarded,.33);
assert.equal(guarded.targets[0].guard,0);
assert.ok(guarded.targets[0].brokenUntil>guarded.t);
assert.equal(guarded.targets[1].guard,30,'A second target tracks its own shield');
assert.equal(guarded.targets[2].hp,0);
assert.equal(guarded.targets[2].brokenUntil,0,'A fatal hit shows death instead of BREAK');
assert.equal(guarded.targets[3].guard,guarded.targets[3].guardMax);
assert.equal(breaks().length,1,'A rush can only deplete each crossed shield once');

console.log('PASS timed multi-hit rush, facing, keyboard and target aim, click-to-attack, cancellation, cooldown, and existing combat.');
