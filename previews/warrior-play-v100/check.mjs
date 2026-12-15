import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {art,createCanvas} from '../warrior-rig-v99/io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {advance,arrival,crossed,launch,reach,thrustPose,travelLimit,wind,durationS} from './motion.mjs';
import {paintRush,paintPoint,paintContact,durationS as fx} from './light.mjs';
const manifest=JSON.parse(readFileSync(new URL('manifest.json',import.meta.url),'utf8'));
assert.deepEqual(manifest.timesMs,[0,wind,launch,durationS].map(v=>Math.round(v*1000)));
assert.equal(manifest.durationS,fx);
assert.equal(advance(launch),0);assert.equal(advance(arrival),1);
assert.deepEqual(thrustPose(0),thrustPose(durationS));
assert(thrustPose(.35).right.hand.x-thrustPose(wind).right.hand.x>135);
const wall=(x,y,u,v)=>({x:Math.min(94,x+u),y:y+v});
assert.equal(travelLimit(0,0,1,0,wall),92);
assert.equal(travelLimit(0,0,-1,0,wall),reach);
for(let i=0;i<8;i++){
  const a=Math.PI*i/4,dx=Math.cos(a),dy=Math.sin(a);
  const mob=(id,d,w,hp=1)=>({id,x:dx*d-dy*w,y:dy*d+dx*w,hp});
  const monsters=[mob(1,0,0),mob(2,61,50),mob(3,360,-50),mob(4,90,50.1),mob(5,-1,0),mob(6,360.1,0),mob(7,50,0,0)];
  for(const steps of [[360],[0,61,93,191,360],Array.from({length:101},(_,k)=>advance(k/100)*360)]){
    const path={x:0,y:0,dx,dy,seen:new Set()};
    let prev=0;
    for(const next of steps){
      assert(next>=prev);
      for(const {m} of crossed(path,prev,next,monsters)){
        assert(!path.seen.has(m.id));path.seen.add(m.id);
      }
      prev=next;
    }
    assert.deepEqual([...path.seen],[1,2,3]);
  }
}
const images=await art(),canvas=createCanvas(760,600),ctx=canvas.getContext('2d');
let n=0;
for(const face of [-1,1])for(const t of [wind,.357,arrival,.545]){
  const rig=thrustPose(t),copy=structuredClone(rig),frames=new Set();
  for(let bits=0;bits<16;bits++){
    ctx.clearRect(0,0,760,600);ctx.save();ctx.translate(380,486);ctx.scale(face,1);
    dress(ctx,images,rig,bits);paintPoint(ctx,t,{rig,bits},false);ctx.restore();
    assert.deepEqual(rig,copy);assert.deepEqual(socket(rig,bits),socket(rig,bits&4));
    frames.add(createHash('sha256').update(canvas.toBuffer('image/png')).digest('hex'));n++;
  }
  assert.equal(frames.size,16);
}
function trial(calm){
  ctx.clearRect(0,0,760,600);
  const path={x:160,y:338,dx:1,dy:0,d:reach*advance(.412),face:1,limit:reach};
  paintRush(ctx,.412,{path,images,bits:15,scale:.28},calm);
  paintContact(ctx,.07,{...path,x:330},calm);
  return canvas.toBuffer('image/png');
}
assert.deepEqual(trial(false),trial(false));assert.notDeepEqual(trial(true),trial(false));
console.log('PASS travel, terrain, contact bounds x 8 directions, dropped frames, calm mode and '+n+' kit renders');
