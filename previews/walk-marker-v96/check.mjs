import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { samples } from './samples.mjs';
import { durationS, paintWalkMarker } from '../../art/proposals/walk-marker-v96/paint-walk-marker.mjs';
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
const size = 144;
const c = createCanvas(size,size).getContext('2d');
function state() {
  const m = c.getTransform();
  return [m.a,m.b,m.c,m.d,m.e,m.f,c.lineWidth,c.lineCap,c.lineJoin,c.globalAlpha,c.strokeStyle,c.fillStyle];
}
function frame(t,result,calm=false,scale=1) {
  c.resetTransform();
  c.clearRect(0,0,size,size);
  c.translate(72,72);
  c.scale(scale,scale);
  c.globalAlpha=0.82;
  c.lineWidth=1.75;
  c.lineJoin='bevel';
  c.lineCap='butt';
  const old=state();
  paintWalkMarker(c,t,{x:0,y:0,result},calm);
  assert.deepEqual(state(),old,'canvas state leak on '+result);
  const raw=c.getImageData(0,0,size,size).data;
  let sum=0, width=0;
  for(let i=3;i<raw.length;i+=4) {
    const a=raw[i];
    if(!a) continue;
    const x=(i>>2)%size, y=Math.floor((i>>2)/size);
    assert.ok(x>0 && x<size-1 && y>0 && y<size-1,'bleed beyond reserved area');
    sum+=a;
    width=Math.max(width,Math.abs(72-x));
  }
  return {sum, width, hash:createHash('sha256').update(raw).digest('hex')};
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
      else assert.ok(first.width>mid.width);
      let last=mid.sum;
      for(let ms=360;ms<=560;ms+=10) {
        const n=frame(ms/1000,result,calm,z).sum;
        assert.ok(n<=last,'fade must not flicker');
        last=n;
      }
    }
  }
}
assert.equal(new Set(outcomes.map(id=>frame(.25,id).hash)).size,3);
assert.equal(frame(.15,'blocked').hash,frame(.15,'no-route').hash);
for(const key of [null,undefined,'replaced','map','arrived','npc','monster']) assert.equal(frame(.2,key).sum,0);
const old=state();
for (const params of [null,{}, {x:NaN,y:1,result:'direct'}, {x:12,y:Infinity,result:'adjusted'}]) paintWalkMarker(c,0,params);
assert.deepEqual(old,state());
assert.equal(c.getImageData(0,0,size,size).data.some(Boolean),false);
console.log('OK: map samples, synthetic refusal, 3 symbols, restore, fade, calm, 100/150% zoom, file hash.');
