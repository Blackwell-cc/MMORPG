import {Arena,touches,escape} from "./arena.mjs";
import assert from "node:assert/strict";
// Deterministic crit and damage rolls in this test process only.
Math.random=()=>.5;
const cast={x:0,y:0,a:0,marks:[{x:40,y:20}],length:600};
for(const [id,x,y,hit] of [
 [0,120,0,true],[0,-75,0,false],[1,210,0,true],[1,250,135,false],
 [2,330,0,true],[2,330,100,false],[3,40,30,true],[3,220,0,false],
 [4,80,0,false],[4,220,0,true],[4,-220,0,true],[4,0,200,false]
])assert.equal(touches({...cast,id},{x,y}),hit);
assert(!touches({...cast,id:2},{x:300,y:0},100,200));
const a=new Arena();
a.start();
for(let n=0;n<190;n++)a.step();
assert.equal(a.timer,480000);
a.message({key:'hit'});
for(let n=0;n<10;n++)a.step();
assert.equal(a.cast.id,1);
const before=a.p.hp;
a.b.shield=1;
a.message({key:'move',fire:true});
for(let n=0;n<25;n++)a.step();
assert.equal(a.breaks,1);
assert.equal(a.cast,null);
assert.equal(a.scene.i,8);
assert(a.cd[1]>a.t);
a.message({key:'move'});
for(let n=0;n<100;n++)a.step();
assert.equal(a.p.hp,before);
a.timer=20;a.step();assert.equal(a.status,'timeout');
const lost=new Arena();
lost.start();lost.engaged=true;lost.p.hp=1;
for(let n=0;n<500;n++)lost.step();
assert.equal(lost.status,'lost');
const win=new Arena(1,10),seen=new Set(),phases=new Set();
win.start();
for(let n=0;n<24000&&win.status==='playing';n++){
 const {p,b,cast:c}=win;
 const evading=c&&!c.resolved,goal=evading?escape(c,p):b;
 const moving=goal&&Math.hypot(p.x-goal.x,p.y-goal.y)>(evading?0:175);
 win.message({key:'move',x:moving?goal.x-p.x:0,y:moving?goal.y-p.y:0,fire:!evading});
 if(p.hp<p.max*.7)win.message({key:'heal'});
 if(c)seen.add(c.id);
 phases.add(win.phase);
 win.step();
}
console.log(win.status,win.breaks,[...seen],[...phases],win.t);
assert.deepEqual([...seen].sort(),[0,1,2,3,4]);
assert.deepEqual([...phases],[1,2,3]);assert.equal(win.breaks,3);
assert.equal(win.status,'victory');assert.equal(win.scene.i,9);
for(let n=0;n<260;n++)win.step();
assert(win.t>=win.scene.end);
