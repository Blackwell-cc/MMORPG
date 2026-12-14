import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {art,createCanvas} from '../warrior-rig-v99/io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
import {wind,impact,hold,durationS,poseTime,cleavePose,contactPoint,select} from './motion.mjs';
import {facing,targetsAt} from '../warrior-play-v101/motion.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {durationS as seal} from '../warrior-play-v99f/cast.mjs';
import {paintCleave,paintBlade,paintTrail,paintBurst,durationS as fx,burstS} from './light.mjs';
const manifest=JSON.parse(readFileSync(new URL('manifest.json',import.meta.url),'utf8'));
assert.deepEqual(manifest.timesMs,[0,wind,impact,durationS].map(t=>Math.round(1000*t)));
assert.equal(manifest.effects.sealS,impact+seal);
assert.equal(manifest.effects.groundS,fx);
assert.equal(manifest.contactHoldMs,hold*1000);
assert.equal(manifest.effects.contactS,burstS);
assert.deepEqual(cleavePose(0),cleavePose(durationS,0,true));
assert.deepEqual(cleavePose(impact),cleavePose(impact+hold,0,true));
assert.notDeepEqual(cleavePose(impact),cleavePose(impact+hold,0,false));
const moving=cleavePose(impact);
assert(moving.right.hand.y-cleavePose(wind).right.hand.y>200);
assert(moving.root.y>cleavePose(wind).root.y+60);
for(const bits of [0,15]){
  let y=-Infinity;
  for(let ms=363;ms<=492;ms++){
    const tip=socket(cleavePose(ms/1000),bits).tip;
    assert(tip[1]>y,'Downstroke at '+ms);y=tip[1];
  }
  assert(Math.abs(y)<20);
}
let prev=0;
for(let i=0;i<=1035;i++){
  const t=i/1000,r=cleavePose(t,0,true),u=poseTime(t,true);
  assert(u>=prev);prev=u;
  if(t>=.401&&t<.747)assert(Math.hypot(r.far.ankle.x-104,r.far.ankle.y+23)<.01);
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
  assert.deepEqual(select(actor,targetsAt(actor,mobs.slice().reverse(),reach)).map(m=>m.id),[1]);
  assert.deepEqual(select(actor,[]),[]);
  const near=facing(actor,{x:0,y:0},a+2,[mobs[0],mob(7,-55,0)],reach);
  assert(Math.abs(Math.cos(near)+dx)<1e-6);
  const p=contactPoint(actor,15,.28),q=contactPoint({...actor,face:-face},15,.28);
  const {tip}=socket(cleavePose(impact,dy),15);
  assert.deepEqual(p,{x:tip[0]*face*.28,y:tip[1]*.28});
  assert(Math.abs(p.x+q.x)<1e-7&&p.y===q.y);
}
const images=await art(),cv=createCanvas(780,590),c=cv.getContext('2d');
let count=0;
for(const face of [-1,1])for(const t of [wind,.457,impact,.67]){
  const rig=cleavePose(t,0,true),copy=structuredClone(rig),frames=new Set();
  for(let bits=0;bits<16;bits++){
    c.clearRect(0,0,780,590);c.save();c.translate(390,470);c.scale(face,1);
    paintTrail(c,t,{bits});dress(c,images,rig,bits);paintBlade(c,t,{rig,bits},false);c.restore();
    assert.deepEqual(rig,copy);
    assert.deepEqual(socket(rig,bits),socket(rig,bits&4));
    frames.add(createHash('sha256').update(cv.toBuffer('image/png')).digest('hex'));count++;
  }
  assert.equal(frames.size,16);
}
function sample(calm){
  c.clearRect(0,0,780,590);
  const cast={x:310,y:300,dx:1,dy:0,face:1};
  const point=contactPoint(cast,15,.28);
  paintCleave(c,impact+.088,{cast,contact:{point,hits:['m1']}},calm);
  paintBurst(c,.088,{point,dx:1,dy:0,points:[{x:425,y:196}]},calm);
  return cv.toBuffer('image/png');
}
assert.deepEqual(sample(false),sample(false));assert.notDeepEqual(sample(false),sample(true));
console.log('PASS downstroke, tip attachment, contact pause, planted foot, eight directions, calm mode, '+count+' kit renders');
