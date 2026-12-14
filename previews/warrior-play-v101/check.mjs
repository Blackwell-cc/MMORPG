import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {art,createCanvas} from '../warrior-rig-v99/io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
import {wind,impact,hold,durationS,poseTime,bashPose,shieldSocket,contactPoint,facing,targetsAt} from './motion.mjs';
import {paintBash,paintShield,paintImpact,durationS as fx,burstS} from './light.mjs';
const manifest=JSON.parse(readFileSync(new URL('manifest.json',import.meta.url),'utf8'));
assert.deepEqual(manifest.timesMs,[0,wind,impact,durationS].map(t=>Math.round(1000*t)));
assert.equal(manifest.effects.sealS,fx);assert.equal(manifest.effects.contactS,burstS);
assert.deepEqual(bashPose(0),bashPose(durationS,0,true));
assert.deepEqual(bashPose(impact),bashPose(impact+hold,0,true));
assert.notDeepEqual(bashPose(impact),bashPose(impact+hold));
const moving=bashPose(impact);
assert(moving.left.hand.x-bashPose(wind).left.hand.x>185);
assert(bashPose(wind).root.y>bashPose(0).root.y+30);
let prev=0;
for(let i=0;i<=784;i++){
  const t=i/1000,r=bashPose(t,0,true),u=poseTime(t,true);
  assert(u>=prev);prev=u;
  if(t>=.251&&t<.55)assert(Math.hypot(r.far.ankle.x-103,r.far.ankle.y+23)<.01);
  for(const side of [r.right,r.left]){
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    assert(Math.abs(dist(side.shoulder,side.elbow)-50)<.001);
    assert(Math.abs(dist(side.elbow,side.hand)-47)<.001);
  }
}
const reach=WARRIOR_BASIC_COMBO[0].beats[0].reach;
for(let i=0;i<8;i++){
  const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a),face=dx<0?-1:1;
  const actor={x:0,y:0,dx,dy,face};
  const mob=(id,d,w,hp=10)=>({id,x:dx*d-dy*w,y:dy*d+dx*w,hp});
  const mobs=[mob(1,100,0),mob(2,reach,0),mob(3,reach+.01,0),mob(4,-5,0),mob(5,reach/2,reach/2+.01),mob(6,89,0,0)];
  const dir=facing(actor,{x:dx,y:dy},a+2,mobs,reach);
  assert(Math.abs(Math.cos(dir)-dx)<1e-6);
  assert.deepEqual(targetsAt(actor,mobs,reach).map(m=>m.id),[1,2]);
  const near=facing(actor,{x:0,y:0},a+2,[mobs[0],mob(7,-55,0)],reach);
  assert(Math.abs(Math.cos(near)+dx)<1e-6);
  const p=contactPoint(actor,15,.28),q=contactPoint({...actor,face:-face},15,.28);
  assert(Math.abs(p.x+q.x)<1e-7&&p.y===q.y);
}
const images=await art(),cv=createCanvas(780,590),c=cv.getContext('2d');
let count=0;
for(const face of [-1,1])for(const t of [wind,impact,.425,.593]){
  const rig=bashPose(t,0,true),copy=structuredClone(rig),frames=new Set();
  for(let bits=0;bits<16;bits++){
    c.clearRect(0,0,780,590);c.save();c.translate(390,470);c.scale(face,1);
    dress(c,images,rig,bits);paintShield(c,t,{rig,bits},false);c.restore();
    assert.deepEqual(rig,copy);
    assert.deepEqual(shieldSocket(rig,bits),shieldSocket(rig,bits&8));
    frames.add(createHash('sha256').update(cv.toBuffer('image/png')).digest('hex'));count++;
  }
  assert.equal(frames.size,16);
}
function sample(calm){
  c.clearRect(0,0,780,590);
  const cast={x:310,y:300,dx:1,dy:0,face:1};
  paintBash(c,.39,{cast,contact:{hits:['m1']}},calm);
  paintImpact(c,.088,{point:contactPoint(cast,15,.28),dx:1,dy:0,points:[{x:425,y:196}]},calm);
  return cv.toBuffer('image/png');
}
assert.deepEqual(sample(false),sample(false));assert.notDeepEqual(sample(false),sample(true));
console.log('PASS shield attachment, contact pause, planted foot, eight directions, calm mode, '+count+' kit renders');
