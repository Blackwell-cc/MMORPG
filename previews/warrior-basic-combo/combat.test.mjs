import assert from 'node:assert/strict';
import { Arena, HealthDisplay } from './combat.mjs';

function run(arena, seconds, direction = 0) {
  for (let i = 0; i < Math.round(seconds * 120); i++) arena.step(1 / 120, direction);
}

const arena = new Arena();
assert.equal(arena.attack(), true);
assert.equal(arena.attack(), false);
run(arena, .09);
assert.equal(arena.enemy.hp, 132, 'Windup cannot damage');
run(arena, 1.05);
assert.equal(arena.action, null);
assert.deepEqual(arena.drain().filter(x=>x.type==='hit').map(x=>x.damage), [18,24,36]);
assert.equal(arena.enemy.hp, 54);
arena.attack();
run(arena, 1.1);
assert.equal(arena.enemy.hp, 0);
assert.deepEqual(arena.drain().filter(x=>x.type==='hit').map(x=>x.damage), [18,24,12]);

arena.reset();
arena.enemy.x = 880;
arena.attack();
run(arena, 1.1);
assert.equal(arena.enemy.hp, 132);
assert.equal(arena.drain().filter(x=>x.type==='miss').length,3);

arena.reset();
arena.player.facing = -1;
arena.attack();
run(arena, 1.1);
assert.equal(arena.hits, 0);

arena.reset(-1);
arena.attack();
run(arena, 1.1);
assert.equal(arena.enemy.hp, 54);
assert.ok(arena.enemy.x < 524, 'Recoil follows the hit direction');

const health = new HealthDisplay(132);
health.hit(114, 1);
health.update(1.1);
assert.ok(health.fill < 132 && health.fill > 114);
assert.equal(health.trail, 132);
health.hit(90, 1.18);
health.update(1.42);
assert.equal(health.fill, 90);
assert.ok(health.trail < 132 && health.trail > 90);
health.update(2.1);
assert.equal(health.trail, 90);

arena.reset();
const start = arena.player.x;
run(arena,.1,1);
assert.equal(arena.player.x,start+31.5);
assert.equal(arena.player.moving,true);
run(arena,1/120,0);
assert.equal(arena.player.moving,false);
console.log('PASS combo, misses, left/right recoil, KO, smooth HP with trailing loss, and v8 run/idle.');
