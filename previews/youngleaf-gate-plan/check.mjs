import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEADOW_01, TOWN_01 } from '../../packages/shared/src/data/maps.ts';
import { PLAYER } from '../../packages/shared/src/data/player.ts';
import { compileCollision, isBlocked } from '../../packages/shared/src/rules/collision.ts';
import './plan.js';

const { matrix, links, tracks } = globalThis.gatePlan;
const atlas = JSON.parse(readFileSync(new URL('../../art/final/world-atlas-v1/manifest.json',import.meta.url)));
const ring = id => atlas.zones.find(z => z.id === 'core-' + id).ring;
const ids = matrix.flat();
assert.equal(new Set(ids).size,9);
assert.equal(links.length,12);
const sides = new Set(), pairs = new Set();
for (const [id,a,b,type,here,there] of links) {
  const x = ids.indexOf(a), y = ids.indexOf(b);
  assert.ok(x>=0 && y>=0 && (y===x+3 || (y===x+1 && x%3!==2)), 'not cardinal '+id);
  assert.ok(ring(a).some(k=>ring(b).includes(-k)), 'no shared border '+id);
  assert.ok(!pairs.has(id) && type && here && there);
  pairs.add(id);
  const vertical = y===x+3;
  for(const side of [a+(vertical?'-s':'-e'), b+(vertical?'-n':'-w')]){
    assert.ok(!sides.has(side),side);
    sides.add(side);
  }
}
assert.deepEqual([...pairs].sort((a,b)=>a-b),[1,3,5,7,9,10,11,12,13,14,15,16]);
assert.ok(!links.some(([,a,b])=>[a,b].includes('c') && [a,b].includes('e')));
assert.deepEqual(links.filter(([,a,b])=>[a,b].includes('ne')).map(([n])=>n),[16,9,1]);
assert.deepEqual(tracks.map(t=>t.id),[16,9,1]);
const cave=MEADOW_01.links.find(l=>l.id==='cave');
const gate=MEADOW_01.links.find(l=>l.id==='town-gate');
assert.deepEqual([cave.x,cave.y,cave.to],[960,762,null]);
const moved=gate.y===3990;
assert.deepEqual([gate.x,gate.y,gate.to],moved?[5500,3990,'town-01']:[6620,560,'town-01']);
assert.ok(TOWN_01.links.some(l=>l.to==='meadow-01' && l.x===6060 && l.y===550));
const world=compileCollision(MEADOW_01);
assert.deepEqual([world.width,world.height],[7680,4320]);
const scale=4, radius=PLAYER.bodyRadius;
console.log('12 two-way links, 24 distinct sides, 4 city gates. Static collision shapes:',world.circles.length+world.rects.length);
const example = globalThis.gatePlan.example;
const east = tracks.find(t=>t.id===9), south = tracks.find(t=>t.id===1);
assert.deepEqual(example.path.at(0), south.path.at(-2));
assert.deepEqual(example.path[example.extendFrom], south.path[south.extendFrom]);
assert.deepEqual(example.path[example.extendTo], east.path[east.extendFrom]);
assert.deepEqual(example.path.at(-1), east.path.at(-1));
for(const {id,path,extendFrom,extendTo} of [...tracks,{id:'01-09',...example}]) {
  if(!extendTo)assert.deepEqual(path[0].map(v=>v*scale),[MEADOW_01.spawn.x,MEADOW_01.spawn.y]);
  const [x,y]=path.at(-1).map(v=>v*scale), [rx,ry]=path.at(-2).map(v=>v*scale);
  assert.ok(id===1 ? y>world.height*.9 && ry<y : id===9 || extendTo ? x>world.width*.95 && rx<x : x<world.width*.05 && rx>x);
  assert.ok(Math.hypot(x-rx,y-ry)>gate.radius+radius);
  for(const [px,py] of [[x,y],[rx,ry]])assert.ok(!isBlocked(world,px,py,gate.radius));
  let total=0, extension=0;
  for(let i=1;i<path.length;i++) {
    const [a,b]=path[i-1], [c,d]=path[i], length=scale*Math.hypot(c-a,d-b);
    total+=length;
    if(extendTo ? i<=extendFrom || i>extendTo : i>extendFrom)extension+=length;
    // Step <= 1 world pixel and add 1px to the actual player radius for the interval between samples.
    const steps=Math.ceil(length);
    for(let j=0;j<=steps;j++){
      const px=scale*(a+(c-a)*j/steps),py=scale*(b+(d-b)*j/steps);
      assert.ok(px>radius && py>radius && px<world.width-radius && py<world.height-radius);
      assert.ok(!isBlocked(world,px,py,radius+1),id+' blocked at '+px+','+py);
      assert.ok(MEADOW_01.links.every(l=>(moved && l.x===x && l.y===y) || Math.hypot(l.x-px,l.y-py)>l.radius+radius));
    }
  }
  console.log({id, gate:[x,y], arrival:[rx,ry], length:Math.round(total), newTrail:Math.round(extension),radius});
}
