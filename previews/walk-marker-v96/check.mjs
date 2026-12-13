import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { samples } from './samples.mjs';
import { durationS, paintWalkMarker, dropHeight, touchS } from '../../art/proposals/walk-marker-v96/paint-walk-marker.mjs';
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
function frame(t,result,calm=false,scale=1,style='gold') {
  c.resetTransform();
  c.clearRect(0,0,size,size);
  c.translate(160,264);
  c.scale(scale,scale);
  c.globalAlpha=0.82;
  c.lineWidth=1.75;
  c.lineJoin='bevel';
  c.lineCap='butt';
  const old=state();
  paintWalkMarker(c,t,{x:0,y:0,result,style},calm);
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
    const px=(x-160)/scale, py=(y-264)/scale;
    assert.ok(px>=left && px<=right && py>=top && py<=bottom,'outside manifest bounds');
    height=Math.max(height,264-y);
    width=Math.max(width,Math.abs(160-x));
  }
  return {sum, width, height, hash:createHash('sha256').update(raw).digest('hex')};
}
for (const style of Object.keys(meta.styles)) {
  for (const result of outcomes) {
    for (const z of [.805,1.2075]) {
      for (const calm of [false,true]) {
        for (const t of [-1,NaN,Infinity,durationS,durationS+1]) assert.equal(frame(t,result,calm,z,style).sum,0);
        const first=frame(0,result,calm,z,style);
        const mid=frame(.25,result,calm,z,style);
        assert.ok(mid.sum>0);
        assert.deepEqual(mid,frame(.25,result,calm,z,style));
        if(calm) assert.deepEqual(first,mid);
        else {
          assert.notEqual(first.hash,mid.hash);
          for(let ms=20;ms<360;ms+=20) assert.ok(frame(ms/1000,result,false,z,style).sum>0);
        }
        // The ring still expands at 250 ms. Compare only from fade onset.
        const startMs=Math.round(1000*meta.timing.fadeStartS);
        let last=frame(startMs/1000,result,calm,z,style).sum;
        assert.ok(last>0);
        for(let ms=startMs+10;ms<=Math.round(durationS*1000);ms+=10) {
          const n=frame(ms/1000,result,calm,z,style).sum;
          assert.ok(n<=last,'fade must not flicker');
          last=n;
        }
      }
    }
  }
  assert.equal(new Set(outcomes.map(id=>frame(.25,id,false,1,style).hash)).size,3);
}
assert.equal(new Set(Object.keys(meta.styles).map(id=>frame(.18,'direct',false,1,id).hash)).size,3);
assert.equal(frame(.18,'direct',false,1,'other').sum,0);
assert.equal(frame(.15,'blocked').hash,frame(.15,'no-route').hash);
for(const key of [null,undefined,'replaced','map','arrived','npc','monster']) assert.equal(frame(.2,key).sum,0);
const old=state();
for (const params of [null,{}, {x:NaN,y:1,result:'direct'}, {x:12,y:Infinity,result:'adjusted'}]) paintWalkMarker(c,0,params);
assert.deepEqual(old,state());
assert.equal(c.getImageData(0,0,size,size).data.some(Boolean),false);
// Inspect the actual position of the tip at each frame without altering
// the painter. Check the approach, contact and the entire hold before fading.
assert.equal(dropHeight,meta.dropHeight);
assert.equal(touchS,meta.timing.touchS);
for (const style of Object.keys(meta.styles)) for (const result of ['direct','adjusted']) {
  const ctx=createCanvas(200,260).getContext('2d');
  const tip=[];
  const proxy=new Proxy(ctx,{
    get(target,prop) {
      if(prop==='translate') return (x,y)=>{
        target.translate(x,y);
        if (depth===1) {
          const matrix=target.getTransform();
          tip.push({x:matrix.e,y:matrix.f});
        }
      };
      if(prop==='save') return ()=>{depth++;target.save()};
      if(prop==='restore') return ()=>{depth--;target.restore()};
      const value=target[prop];
      return typeof value==='function'?value.bind(target):value;
    },
    set(target,prop,value) { target[prop]=value;return true; },
  });
  let depth=0,previous=0;
  for(let i=0;i<=39;i++) {
    tip.length=0;
    ctx.clearRect(0,0,200,260);
    paintWalkMarker(proxy,i/60,{x:100,y:208,style,result});
    assert.equal(depth,0);
    assert.equal(tip.length,2);
    const point=tip[1];
    assert.equal(point.x,100);
    assert.equal(tip[0].y,208);
    if (!i) assert.equal(point.y,208-dropHeight);
    if(i/60<touchS) assert.ok(point.y>previous && point.y<208);
    else assert.equal(point.y,208);
    previous=point.y;
  }
}
console.log('OK: ground fixed, monotone descent, 15 frames to contact, no rebound, 3 styles, route results, bounds, fade and calm.');
