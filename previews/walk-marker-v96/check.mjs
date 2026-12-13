import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { samples } from './samples.mjs';
import { durationS, paintWalkMarker, touchS } from '../../art/proposals/walk-marker-v96/paint-walk-marker.mjs';
const { createCanvas } = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url))('@napi-rs/canvas');
const dir = new URL('../../art/proposals/walk-marker-v96/', import.meta.url);
const src = readFileSync(new URL('paint-walk-marker.mjs',dir),'utf8');
const meta = JSON.parse(readFileSync(new URL('manifest.json',dir),'utf8'));
assert.equal(meta.status,'proposal');
assert.equal(meta.sha256,createHash('sha256').update(src.replaceAll('\r\n','\n')).digest('hex'));
assert.equal(meta.durationS,durationS);
assert.equal(paintWalkMarker.durationS,durationS);
assert.doesNotMatch(src,/\b(?:document|window|performance|Date)\b|Math\.random/);
const scene = samples();
assert.equal(scene.failure.simulated,true);
assert.equal(scene.bank.marker.result,'adjusted');
assert.equal(scene.bridge.marker.result,'direct');
const outcomes = ['direct','adjusted','no-route','blocked'];
const size = 320;
const c = createCanvas(size,size).getContext('2d');
function state() {
  const m = c.getTransform();
  return [m.a,m.b,m.c,m.d,m.e,m.f,c.lineWidth,c.lineCap,c.lineJoin,c.globalAlpha,c.strokeStyle,c.fillStyle];
}
function frame(t,result,calm=false,scale=1) {
  c.resetTransform();
  c.clearRect(0,0,size,size);
  c.translate(160,160);
  c.scale(scale,scale);
  c.globalAlpha=0.82;
  c.lineWidth=1.75;
  c.lineJoin='bevel';
  c.lineCap='butt';
  const old=state();
  paintWalkMarker(c,t,{x:0,y:0,result},calm);
  assert.deepEqual(state(),old,'canvas state leak on '+result);
  const raw=c.getImageData(0,0,size,size).data;
  let sum=0, width=0, height=0;
  for(let i=3;i<raw.length;i+=4) {
    const a=raw[i];
    if(!a) continue;
    const x=(i>>2)%size, y=Math.floor((i>>2)/size);
    assert.ok(x>0 && x<size-1 && y>0 && y<size-1,'bleed beyond reserved area');
    sum+=a;
    const [left,top,right,bottom]=meta.bounds;
    const px=(x-160)/scale, py=(y-160)/scale;
    assert.ok(px>=left && px<=right && py>=top && py<=bottom,'outside manifest bounds');
    height=Math.max(height,160-y);
    width=Math.max(width,Math.abs(160-x));
  }
  return {sum, width, height, hash:createHash('sha256').update(raw).digest('hex')};
}
for (const result of outcomes) {
  for (const z of [.805,1.2075]) {
    for (const calm of [false,true]) {
      for (const t of [-1,NaN,Infinity,durationS,durationS+1]) assert.equal(frame(t,result,calm,z).sum,0);
      const first=frame(0,result,calm,z);
      const mid=frame(.25,result,calm,z);
      assert.ok(mid.sum>0);
      assert.deepEqual(mid,frame(.25,result,calm,z));
      if(calm) assert.deepEqual(first,mid);
      else {
        assert.notEqual(first.hash,mid.hash);
        for(let ms=20;ms<360;ms+=20) assert.ok(frame(ms/1000,result,false,z).sum>0);
      }
      // The ring still expands at 250 ms. Compare only from fade onset.
      const startMs=Math.round(1000*meta.timing.fadeStartS);
      let last=frame(startMs/1000,result,calm,z).sum;
      assert.ok(last>0);
      for(let ms=startMs+10;ms<=Math.round(durationS*1000);ms+=10) {
        const n=frame(ms/1000,result,calm,z).sum;
        assert.ok(n<=last,'fade must not flicker');
        last=n;
      }
    }
  }
}
assert.equal(new Set(outcomes.map(id=>frame(.25,id,false,1).hash)).size,3);
assert.equal(frame(.15,'blocked').hash,frame(.15,'no-route').hash);
for(const key of [null,undefined,'replaced','map','arrived','npc','monster']) assert.equal(frame(.2,key).sum,0);
const old=state();
for (const params of [null,{}, {x:NaN,y:1,result:'direct'}, {x:12,y:Infinity,result:'adjusted'}]) paintWalkMarker(c,0,params);
assert.deepEqual(old,state());
assert.equal(c.getImageData(0,0,size,size).data.some(Boolean),false);
// Sample the centre as the tips close and the luminous disc opens up.
assert.equal(touchS,meta.timing.touchS);
function alpha(t,x,y) {
  frame(t,'direct');
  return c.getImageData(x+160,y+160,1,1).data[3];
}
assert.ok(alpha(.04,0,0)<25,'no central flash before contact');
assert.ok(alpha(.19,0,0)>175);
assert.ok(alpha(.32,0,0)<alpha(.19,0,0));
assert.ok(alpha(.32,41,0)>alpha(.205,41,0));
assert.ok(alpha(.32,32,0)>alpha(.38,32,0));
assert.ok(alpha(.38,42,0)>alpha(.38,32,0));
assert.ok(frame(.21,'direct').width<frame(.29,'direct').width);
// Track the three curves directly, independently of the glow around them.
const ctx=createCanvas(200,200).getContext('2d');
const tips=[];
const proxy=new Proxy(ctx,{
  get(target,prop) {
    if(prop==='quadraticCurveTo') return (ax,ay,x,y)=>{
      tips.push([x,y]);
      target.quadraticCurveTo(ax,ay,x,y);
    };
    const value=target[prop];
    return typeof value==='function'?value.bind(target):value;
  },
  set(target,prop,value) {target[prop]=value;return true;},
});
for(const t of [0,.06,.11,.145,touchS,.22,.23]) {
  tips.length=0;
  paintWalkMarker(proxy,t,{x:100,y:100,result:'direct'});
  const heads=tips.filter((_,i)=>i%2===0);
  assert.equal(heads.length,t>.221?0:3);
  if(t<touchS) {
    assert.equal(new Set(heads.map(([x,y])=>Math.sign(x)+','+Math.sign(y)+','+Math.round(x))).size,3);
    assert.ok(heads.every(([x,y])=>Math.hypot(x,y)>1));
  } else {
    assert.ok(heads.every(([x,y])=>Math.hypot(x,y)<1e-6));
  }
}
console.log('OK: three arcs converge, contact and expansion, inner band fades first, outcomes, bounds, fade and calm.');
