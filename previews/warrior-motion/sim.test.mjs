import assert from 'node:assert/strict';
import { ReviewWorld } from './sim.mjs';
const run=(w,t)=>{for(let i=0;i<Math.ceil(t*60);i++)w.step(1/60);};
function fixture(dx=105){const w=new ReviewWorld();w.demo=false;w.enemyActive=false;w.hero.x=500;w.enemy.x=500+dx;return w;}
{
 const w=fixture();assert.ok(w.start('slash'));run(w,.15);assert.equal(w.enemy.hp,74,'startup must not deal damage');run(w,.10);assert.equal(w.enemy.hp,54);run(w,.5);assert.equal(w.enemy.hp,54,'each action can contact a target only once');assert.equal(w.hero.action,null);
}
{
 const w=fixture(300);w.start('slash');run(w,.65);assert.equal(w.enemy.hp,74,'out-of-range swing must miss');assert.equal(w.hits,0);
 const back=fixture(-70);back.start('skill');run(back,.9);assert.equal(back.enemy.hp,74,'enemy behind the right-facing Warrior must not be hit');
}
{
 const w=fixture();w.enemy.y+=90;w.start('skill');run(w,.9);assert.equal(w.enemy.hp,74,'vertical separation must matter');
}
{
 const w=fixture();w.start('skill');run(w,.9);assert.equal(w.enemy.hp,40);assert.equal(w.start('skill'),false,'skill cooldown cannot be bypassed');run(w,.7);assert.ok(w.start('skill'));
}
{
 const w=fixture();w.enemy.hp=20;w.start('slash');run(w,.3);assert.equal(w.enemy.phase,'dead');assert.equal(w.enemy.hp,0);run(w,1.9);assert.equal(w.enemy.hp,74,'review enemy must respawn');assert.equal(w.hits,1);
}
{
 const w=fixture();w.paused=true;w.start('slash');run(w,.5);assert.equal(w.enemy.hp,74);assert.equal(w.time,0);w.paused=false;run(w,.3);assert.equal(w.enemy.hp,54);
}
{
 const w=fixture();const x=w.hero.x;w.step(1/60,{x:1});assert.ok(w.hero.x>x);assert.equal(w.frame().sheet,'walk');
 const auto=new ReviewWorld();run(auto,14);assert.ok(auto.hits>2,'the automatic demonstration must reach and hit a monster');
}
{
 const w=fixture();w.fixture('impact');assert.equal(w.enemy.hp,40);assert.equal(w.frame().sheet,'attack');assert.equal(w.frame().index,1);assert.equal(w.paused,true);
}
console.log('PASS: contact timing, once-only contact, range, direction, vertical range, cooldown, defeat/respawn, pause, movement, auto demo and impact fixture.');
