import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {art,createCanvas} from '../warrior-rig-v99/io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {SKILLS} from '@upclass/shared/data/growth.ts';
import {skills} from '../skills/rules.mjs';
import {atlasOrder} from '../skills/progression.mjs';
import {moves,pose,inside,activeKeys,guarding} from './moves.mjs';
import {createTrial} from './room.mjs';
import {sample} from './sound.mjs';
import {colors} from './passives.mjs';
import {edge,ground} from './effects.mjs';

const manifest=JSON.parse(readFileSync(new URL('manifest.json',import.meta.url),'utf8'));
assert.equal(SKILLS.length,11);
assert.equal(new Set(Object.values(activeKeys)).size,9);
assert.deepEqual(Object.keys(manifest.skills).sort(),Object.keys(skills).sort());
assert.deepEqual(Object.keys(skills).sort(),[...atlasOrder].sort());
for(const [id,entry] of Object.entries(manifest.skills)){
  const s=SKILLS.find(s=>s.codexId===id);
  assert.equal(entry.roster,s?'shared':'V53 proposal');
  assert.equal(entry.moveId,s?.id);
  assert.equal(entry.name,skills[id].name);
  if(entry.kind==='passive'){assert(colors[id]);continue}
  assert.equal(entry.key,activeKeys[id]);
  assert.equal(entry.timesMs.length,4);
  entry.timesMs.forEach((v,i)=>assert(i===0?v===0:v>entry.timesMs[i-1]));
  if(moves[id])assert.deepEqual(entry.timesMs,moves[id].times.map(t=>Math.round(t*1000)));
}
function audio(id,key){
  const peak=sample(id,key).reduce((p,x)=>Math.max(p,Math.abs(x)),0);
  assert(peak>0&&peak<1,id+' '+key);
}
for(const id of [...Object.keys(colors),'drill'])audio(id,'proc');
const images=await art(),cv=createCanvas(540,540),c=cv.getContext('2d');
let count=0;
for(const [id,spec] of Object.entries(moves)){
  for(const key of ['brace','drive','impact'])audio(id,key);
  const t=spec.times[2],cast={x:270,y:320,dx:1,dy:0,face:1};
  for(const face of [-1,1]){
    const rig=pose(id,t),copy=structuredClone(rig),sigs=new Set();
    for(let bits=0;bits<16;bits++){
      c.clearRect(0,0,540,540);
      c.save();c.translate(270,470);c.scale(face*(rig.mirror??1)*.54,.54);
      dress(c,images,rig,bits);edge(id,c,t,{rig,bits},false);
      c.restore();assert.deepEqual(rig,copy);
      sigs.add(createHash('sha256').update(cv.toBuffer('image/png')).digest('hex'));count++;
    }
    assert.equal(sigs.size,16);
  }
  if(spec.range>0){
    const m={hp:1,x:cast.x,y:cast.y+spec.range*.68};
    assert(inside(id,cast,m));m.y+=.1;assert(!inside(id,cast,m));
    m.y=cast.y;m.x+=spec.range;assert(inside(id,cast,m));m.hp=0;assert(!inside(id,cast,m));
  }
  function draw(calm){
    c.clearRect(0,0,540,540);
    ground(id,c,t+.19,{cast,contact:{hits:[]}},calm);
    return cv.toBuffer('image/png');
  }
  assert.deepEqual(draw(false),draw(false));assert.notDeepEqual(draw(false),draw(true));
}
const base=pose('guard',0);
const walk=guarding(base,1,.7,true);
for(const leg of ['near','far']){
  const p=base[leg].ankle,q=walk[leg].ankle;
  assert(Math.hypot(p.x-q.x,p.y-q.y)<.001);
}
let ms=0;
const me={id:'self',hp:100,maxHp:100,x:0,y:0},ally={...me,id:'ally',x:35},far={...me,id:'far',x:9999};
const players=new Map([me,ally,far].map(p=>[p.id,p]));
const srv={players,now:()=>ms,monsters:new Map(),brains:new Map(),damageMonster:(m,v)=>m.hp-=v};
const s=createTrial(srv,null,0,'self','self',()=>{});
s.step(0,{},true);
const cast={x:0,y:0,dx:1,dy:0};
s.begin('guard',cast);s.apply('guard',cast,[],{});
assert.equal(s.incoming({x:-1,y:0},me,100),100);
assert(s.incoming({x:1,y:0},me,100)<100);
s.begin('valor',cast);s.apply('valor',cast,[],{});
assert(!s.guard);assert.deepEqual(cast.roster,['self','ally']);
const mob={hp:1000};
srv.damageMonster(mob,100,false,'ally','one',0);assert(mob.hp<900);
ms=30000;s.step(ms,{},true);assert.equal(s.party.size,0);
const last=mob.hp;srv.damageMonster(mob,100,false,'ally','two',0);
assert.equal(last-mob.hp,100);
console.log('PASS V103 roster, timing, rig, sound, range, calm mode, directional guard, party expiry and '+count+' renders');
