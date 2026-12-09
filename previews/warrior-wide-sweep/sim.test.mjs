import assert from 'node:assert/strict';
import { WideArena, STARTER_STATS, ATTACK, inArc, offsetPoint } from './sim.mjs';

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
setTargets(world,[[650,427],[573,457],[603,431],[610,485],[665,431],[470,431]]);
assert.equal(world.request('thrust',{x:612,y:431}),true);
run(world,.125);
assert.ok(world.player.x>x,'The thrust drives a short step during release');
assert.ok(world.targets.every(target=>target.hp===118),'The windup cannot damage targets');
run(world,.04);
const thrustHits=world.events.filter(event=>event.type==='hit');
assert.deepEqual(thrustHits.map(({id,damage,primary})=>[id,damage,primary]),[[2,30,true],[1,13,false],[0,13,false]]);
assert.equal(world.player.x,x+30);
assert.equal(world.events.find(event=>event.type==='slash').primaryDistance,91);
assert.equal(world.request('thrust'),false,'Immediate recast is on cooldown');
assert.equal(world.pending,null);
const thrustFrame=world.drawFrame();
assert.deepEqual(thrustFrame,{type:'attack',index:1});
const impactPosition=world.player.x;
run(world,1/120,1);
assert.ok(world.player.x>impactPosition,'Player can move during thrust impact');
assert.deepEqual(world.drawFrame(),thrustFrame);
world.request('basic',{x:630,y:431});
run(world,.22);
assert.equal(world.action.kind,'basic','A normal attack follows the queued thrust');
assert.equal(world.events.filter(event=>event.type==='hit'&&event.kind==='thrust').length,3);

world.reset();
setTargets(world,[[367,431],[330,464],[362,485],[300,431],[563,431],[770,420]]);
world.request('thrust',{x:350,y:431});
run(world,.21);
assert.equal(world.player.facing,-1);
assert.equal(world.player.x,x-30);
assert.deepEqual(world.lastHits.ids,[0,1]);

world.reset();
setTargets(world,[[612,480],[590,496],[765,431],[453,431],[467,470],[755,531]]);
world.request('thrust',{x:612,y:431});
run(world,.37);
assert.equal(world.lastHits.count,0);
assert.equal(world.events.find(event=>event.type==='slash').primaryDistance,null);
assert.ok(world.targets.every(target=>target.hp===118));
assert.equal(world.request('thrust'),false);
run(world,.20);
assert.equal(world.request('thrust'),true);

world.reset();
setTargets(world,[[498,431],[469,431],[900,431],[920,500],[1050,431],[250,431]]);
world.request('thrust',{x:630,y:431});
run(world,.21);
assert.deepEqual(world.lastHits.ids,[0],'The step still contacts a mob in front at the start of the thrust');

console.log('PASS thrust timing, hit lanes, falloff, cooldown, mirroring, charge, wave, beginner speed, slower movement, pose-only freeze, recoil, death burst, loot pickup, equipment swaps, and queued attacks.');
