import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {art,createCanvas} from '../warrior-rig-v99/io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {bashPose,impact as bashHit,wind as bashWind,durationS as bashEnd} from '../warrior-play-v101/motion.mjs';
import {cleavePose,impact as previousHit} from '../warrior-play-v102/motion.mjs';
import {height,launch,wind,impact,durationS,jumpPose,area,radius,flatten} from './motion.mjs';
import {createControl,shove,stunMs,flightMs} from './control.mjs';
import {quakeSamples} from './sound.mjs';
import {blade,trail,paintQuake,paintRocks} from './quake.mjs';
import {edgeShield,paintAegis,paintStun} from './aegis.mjs';
const spec=JSON.parse(readFileSync(new URL('manifest.json',import.meta.url),'utf8'));
const times=(...ts)=>ts.map(t=>Math.round(t*1000));
assert.deepEqual(spec.bash.timesMs,times(0,bashWind,bashHit,bashEnd));
assert.equal(spec.bash.stunMs,stunMs);
assert.deepEqual(spec.cleave.timesMs,times(0,wind,impact,durationS));
assert.equal(height(launch),0);assert.equal(height(impact),0);
assert(height(.43)>350);
assert.deepEqual(jumpPose(impact),cleavePose(previousHit));
assert.deepEqual(jumpPose(durationS),cleavePose(0));
for(let i=0;i<=1239;i++){
  const t=i/1000,p=jumpPose(t);
  for(const s of [p.right,p.left,p.near,p.far]){
    const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    if(s.hand){
      assert(Math.abs(d(s.shoulder,s.elbow)-50)<.0001);
      assert(Math.abs(d(s.elbow,s.hand)-47)<.0001);
    }else{
      assert(Math.abs(d(s.hip,s.knee)-70)<.0001);
      assert(Math.abs(d(s.knee,s.ankle)-64)<.0001);
    }
  }
}
for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
  const mob=(r,hp=60)=>({x:r*x,y:r*y*flatten,hp});
  const valid=mob(radius);
  assert.deepEqual(area({x:0,y:0},[valid,mob(radius+.001),mob(100,0),{...valid,mode:'dead'}]),[valid]);
}
function controlTest(block){
  let now=0,ticks=0,removed=0;
  const m={x:99,y:0,id:'test',hp:42};
  const s={monsters:new Map([[m.id,m]]),brains:new Map([[m.id,{slam:{actionId:'slam'}}]]),
    now:()=>now,tickMonster:()=>ticks++};
  const room=createControl(s,null,(_,x,y,dx)=>({x:Math.min(block,x+dx),y}));
  const scene={telegraphs:new Map([['slam',{handle:{destroy:()=>removed++}}]]),world:{monsters:new Map()}};
  const tick=t=>{now=t;s.tickMonster(m.id,m,t,.01)};
  room.apply(scene,{x:0,y:0},[m],{});
  assert.equal(removed,1);assert(!s.brains.get(m.id).slam);
  tick(flightMs+15);assert(Math.abs(m.x-Math.min(block,99+shove))<.001);
  tick(stunMs-1);assert.equal(ticks,0);
  tick(stunMs);assert.equal(ticks,1);
  room.apply(scene,{x:0,y:0},[m],{});
  m.hp=0;tick(stunMs+10);assert.equal(ticks,2);assert.equal(room.states.size,0);
  m.hp=50;room.apply(scene,{x:0,y:0},[m],{});
  s.monsters.set(m.id,{...m});assert.equal(room.stateOf(m.id),undefined);
}
controlTest(Infinity);controlTest(121);
for(const id of ['brace','drive','impact','step']){
  const peak=quakeSamples(id).reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  assert(peak>0&&peak<1);
}
const images=await art(),cv=createCanvas(520,540),c=cv.getContext('2d');
let count=0;
for(const face of [-1,1])for(const [t,shield] of [[.25,true],[bashHit,true],[.43,false],[.64,false],[impact,false]]){
  const rig=shield?bashPose(t):jumpPose(t),copy=structuredClone(rig),sigs=new Set();
  for(let bits=0;bits<16;bits++){
    const params={rig,bits};
    c.clearRect(0,0,520,540);c.save();c.translate(260,475);c.scale(face*.53,.53);
    if(!shield)trail(c,t,params);
    dress(c,images,rig,bits);
    if(shield)edgeShield(c,t,params);else blade(c,t,params);
    c.restore();assert.deepEqual(rig,copy);
    sigs.add(createHash('sha256').update(cv.toBuffer('image/png')).digest('hex'));count++;
  }
  assert.equal(sigs.size,16);
}
function render(calm){
  c.clearRect(0,0,520,540);
  const cast={x:180,y:318,dx:1,dy:0},point={x:265,y:318};
  paintQuake(c,impact+.24,{cast,contact:{point}},calm);
  paintRocks(c,.24,{cast,point,dx:1,dy:0},calm);
  paintAegis(c,.2,{point,dx:1,dy:0},calm);
  paintStun(c,.44,{x:417,y:300},calm);
  return cv.toBuffer('image/png');
}
assert.deepEqual(render(false),render(false));assert.notDeepEqual(render(false),render(true));
console.log('PASS jump, equipment, control, ellipse, sound, calm mode and '+count+' renders');
