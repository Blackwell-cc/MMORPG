import assert from 'node:assert/strict';
import {ReviewWorld} from './sim.mjs';
const run=(w,t,input)=>{for(let i=0;i<Math.round(t*60);i++)w.step(1/60,input)};
function setup(dx=116,dy=0){const w=new ReviewWorld();w.demo=false;w.hero.x=500;w.enemy.x=500+dx;w.enemy.y+=dy;return w}
{
 const w=setup(400);assert.equal(w.frame().sheet,'idle');
 run(w,.4,{x:1});assert.equal(w.frame().sheet,'walk');
 assert.ok(Math.abs(w.hero.walk-(.22+56.8/120))<1e-6);
 run(w,.15);assert.equal(w.frame().sheet,'idle');assert.equal(w.hero.blend,0);
}
{
 const w=setup();w.start('slash');run(w,5/60);assert.equal(w.enemy.hp,74);
 run(w,1/60);assert.equal(w.enemy.hp,54);assert.ok(w.freeze>0);
 const t=w.hero.action.t;run(w,1/60);assert.equal(w.hero.action.t,t);
 run(w,.4);assert.equal(w.hits,1);assert.equal(w.frame().sheet,'idle');
}
{
 const w=setup();w.start('skill');const frames=new Set();
 for(let i=0;i<69;i++){w.step(1/60);frames.add(w.frame().index)}
 assert.ok(frames.size>=10);assert.equal(w.frame().sheet,'idle');
 assert.deepEqual(w.drain().filter(e=>e.type==='hit').map(e=>e.damage),[17,21,36]);
 assert.equal(w.enemy.phase,'dead');assert.equal(w.start('skill'),false);
 run(w,2);assert.equal(w.enemy.hp,74);assert.equal(w.hits,3);
}
for(const args of [[320],[-70],[116,90]]){
 const w=setup(...args);w.start('skill');run(w,1.3);
 assert.equal(w.hits,0);assert.equal(w.drain().filter(e=>e.type==='miss').length,3);
}
{
 const w=setup();w.paused=true;w.start('skill');run(w,1);assert.equal(w.time,0);
 const auto=new ReviewWorld();run(auto,19);assert.ok(auto.hits>=6);
 for(let i=1;i<=3;i++){const f=setup();f.fixture('impact'+i);assert.equal(f.hits,i);assert.ok(f.paused)}
}
console.log('PASS idle, travel, settle, timing, hit stop, combo, misses, cooldown, respawn, pause, demo and fixtures');

{
 const w=setup(-116);w.hero.dir=-1;w.start('skill');run(w,1.2);
 assert.equal(w.hits,3);assert.ok(w.enemy.x<384);assert.ok(w.hero.x<500);
 assert.ok(w.drain().filter(e=>e.type==='swing').every(e=>e.dir===-1));
}
{
 const w=new ReviewWorld();w.walkReview();const seen=new Set();
 for(let i=0;i<660;i++){w.step(1/60);seen.add(w.hero.dir+':'+w.frame().sheet)}
 assert.deepEqual([...seen].sort(),['-1:idle','-1:walk','1:idle','1:walk']);
 w.demo=false;run(w,.3,{x:-1});run(w,.2);assert.equal(w.hero.dir,-1);
 assert.equal(w.frame().sheet,'idle');const y=w.hero.y;run(w,.4,{y:1});assert.equal(w.hero.y,y);
 w.start('skill');run(w,1.2);assert.equal(w.hits,3);
}
console.log('PASS two-sided walking, stops, mirrored contacts and recoil');
