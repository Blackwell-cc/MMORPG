import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {art,createCanvas} from '../warrior-rig-v99/io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
import {jobs,library,moves,targets,group,origin,pose,melee} from './moves.mjs';
import {guards,createClass} from './room.mjs';
import {paintFloor,paintEdge,paintTrail,paintRelease} from './effects.mjs';
import {sample} from './sound.mjs';

const manifest=JSON.parse(readFileSync(new URL('manifest.json',import.meta.url),'utf8'));
assert.equal(Object.keys(library).length,22);
assert.equal(Object.keys(moves).length,16);
for(const job of Object.values(jobs)){
  assert.equal(job.skills.length,11);
  assert.deepEqual(job.skills.map(s=>library[s.id].key),['1','2','3','4','5','6','7','8',null,null,null]);
  assert(job.combo.every(id=>library[id].job===job.id));
}
for(const [id,s] of Object.entries(library)){
  const item=manifest.skills[id];
  assert.equal(item.name,s.name);assert.equal(item.key,s.key);
  const m=moves[id];
  if(m){
    assert.deepEqual(item.timesMs,m.timesMs);
    assert(m.timesMs.every((v,i,a)=>i===0?v===0:v>a[i-1]));
    for(const t of m.beats??[m.impact])assert(t>=m.wind&&t<m.durationS);
    for(const age of [0,m.wind,m.impact,m.durationS,m.durationS+.26])
      for(const dy of [-1,0,1])assert(!JSON.stringify(pose(id,age,dy)).includes('null'));
  }else assert(item.trigger);
  for(const kind of m?['brace','drive','impact','step']:['proc']){
    const peak=sample(id,kind).reduce((v,x)=>Math.max(v,Math.abs(x)),0);
    assert(peak>0&&peak<1,id+' '+kind);
  }
}
const images=await art(),cv=createCanvas(540,540),c=cv.getContext('2d');
let count=0;
for(const [id,m] of Object.entries(moves)){
  const t=m.impact,cast={x:260,y:319,dx:1,dy:0,face:1,from:{x:174,y:319}};
  const point=origin(id,cast,15,.28),points=[{x:360,y:269}],contact={point,points};
  for(const face of [-1,1]){
    const rig=pose(id,t),copy=structuredClone(rig),sigs=new Set();
    for(let bits=0;bits<16;bits++){
      c.clearRect(0,0,540,540);
      c.save();c.translate(270,470);c.scale(face*.54,.54);
      const params={rig,bits,dy:0};
      paintTrail(id,c,t,params,false);
      dress(c,images,rig,bits);paintEdge(id,c,t,params,false);
      c.restore();assert.deepEqual(rig,copy);
      sigs.add(createHash('sha256').update(cv.toBuffer('image/png')).digest('hex'));count++;
    }
    assert.equal(sigs.size,16,id);
  }
  if(['fan','ring','line','point'].includes(m.shape)){
    const at={hp:1,x:cast.x+m.range,y:cast.y};
    assert.deepEqual(targets(id,cast,[at]),[at],id);
    assert(!targets(id,cast,[{...at,x:at.x+.1},{...at,hp:0},{...at,mode:'dead'}]).length);
  }
  function render(calm){
    c.clearRect(0,0,540,540);
    paintFloor(id,c,t+.164,{cast,contact},calm);
    paintRelease(id,c,.164,{cast,point,points,dx:1,dy:0},calm);
    return cv.toBuffer('image/png');
  }
  assert.deepEqual(render(false),render(false));assert.notDeepEqual(render(false),render(true));
}
const me={hp:100,x:0,y:0,id:'me'},ally={...me,id:'ally',x:-35},far={...me,id:'far',x:800};
const g={dir:{x:1,y:0}},m={x:85,y:0,hp:100,id:'m'};
assert(guards(g,me,ally,m));assert(!guards(g,me,far,m));assert(!guards(g,me,me,{x:-100,y:0}));
assert.deepEqual(group('finish',[m,ally,far]),[m]);
assert.deepEqual(targets('cross',{...me,x:100,dx:1,dy:0,from:me},[m]),[m]);
assert.equal(targets('pierce',{...me,dx:1,dy:0},[{...m,y:moves.pierce.width+1}]).length,0);
let clock=0;
const server={now:()=>clock,players:new Map([me,ally,far].map(p=>[p.id,p])),monsters:new Map(),damageMonster:()=>{}};
const original=[...WARRIOR_BASIC_COMBO];
const s=createClass(server,null,0,'me','me','royal',()=>{});
const use=(id,mobs=[])=>{
  const cast={id,x:0,y:0,dx:1,dy:0,skill:moves[id]},log={};
  s.begin(id,cast);s.apply(id,cast,mobs,log);return log;
};
assert.deepEqual(use('oath').allies,['me','ally']);
assert.equal(s.counts.safeguard,undefined);
const end=s.wards.get(ally);
use('rampart');assert.equal(s.incoming(m,me,1),0);
assert(s.mirror);assert(s.wards.get(ally)>end);assert.equal(s.counts.wall,1);
s.incoming(m,ally,1);assert.equal(s.counts.wall,1);
assert(use('sunseal').charged);assert(!s.mirror);
assert(!use('sunseal').charged);
me.maxHp=100;me.hp=12;
const tick=()=>s.step(clock,{x:0,y:0},true,true);
tick();assert(s.stand>0);s.danger();assert.equal(s.counts.laststand,1);
assert.equal(s.incoming(m,me,1),0);clock=9200;tick();assert.equal(s.incoming(m,me,1),1);
s.reset();s.choose('master');
use('tempo');assert(s.steady);assert(s.chain({skill:moves.maelstrom},.88));
assert.equal(s.incoming(m,me,1),1);assert(!s.steady);assert(s.recovery<.1);
s.incoming(m,me,1);assert.equal(s.counts.poise,1);
assert.equal(s.counts.honed,undefined);
use('royalcut',[{...m,hp:0}]);assert(use('maelstrom',[m]).charged);
assert(!use('maelstrom',[m]).charged);
const gale={id:'test',x:0,y:0,dx:1,dy:0};
s.begin('gale',gale);s.apply('gale',gale,[m],{});s.apply('gale',gale,[ally],{});
assert(!s.counts.doubleedge);
s.reset();assert.deepEqual(WARRIOR_BASIC_COMBO,original);
assert.equal(count,512);
console.log('PASS',count,'rig renders / both directions / 16 gear permutations, deterministic FX, sound, targeting, six trait conditions');
