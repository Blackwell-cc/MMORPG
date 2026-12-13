import assert from 'node:assert/strict';
import { Practice } from './sim.mjs';

const run=(world,seconds,x=0,y=0)=>{
  for(let i=0;i<Math.round(seconds*120);i++) world.step(1/120,x,y);
};
const world=new Practice();
const oldStart=world.player.x;
assert.equal(world.cast(0,1,0),true);
run(world,.085);
assert.equal(world.player.x,oldStart);
assert.equal(world.cast(1),false);
run(world,.3);
assert.ok(world.player.x>oldStart+235);
assert.ok(world.effects.some(e=>e.kind==='dust'));
assert.ok(world.enemies.every(e=>e.hp===126),'Dash is mobility');
run(world,.2);
assert.equal(world.action,null);

world.reset();
assert.ok(world.cast(1));
run(world,.16);
assert.equal(world.enemies[0].hp,126);
run(world,.2);
assert.equal(world.enemies[0].hp,82);
assert.ok(world.enemies[0].display>82,'HP bar chases its resolved value');
world.reset();
world.pin={x:235,y:429};
world.cast(1);
run(world,1);
assert.ok(world.enemies.every(e=>e.hp===126));

world.reset();
world.player.x=390;world.player.y=390;
world.enemies[1].x=585;world.enemies[1].y=390;
world.pin={x:780,y:390};
world.cast(2);
run(world,.64);
assert.ok(world.enemies.every(e=>e.hp===126));
run(world,.11);
assert.equal(world.enemies[1].hp,68);
assert.equal(world.enemies[0].hp,126);
run(world,.22);
assert.equal(world.enemies[0].hp,68);
assert.equal(world.enemies[1].hp,68,'Each enemy takes ice damage once');

world.reset();
world.player.x=442;world.player.y=390;
world.pin={x:756,y:390};
world.cast(3);
run(world,.4);
assert.equal(world.enemies[0].hp,126,'Arrows need travel time');
assert.equal(world.arrows.length,3);
run(world,.29);
assert.ok(world.enemies[0].hp<126);
assert.equal(world.effects.filter(e=>e.kind==='impact'&&e.target===0).length,1);

world.reset();
run(world,.1,-1,0);
assert.equal(world.player.facing,-1);
assert.ok(world.player.moving&&world.player.x<548);
run(world,.01);
assert.equal(world.player.moving,false);
console.log('PASS charge, dash with no damage, blade range and direction, traveling ice, arrow collision, grouped numbers, movement.');
