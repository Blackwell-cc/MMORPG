import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas} from '../warrior-rig-v99/io.mjs';
import {WARRIOR_SKILL1 as q,WARRIOR_BASIC_COMBO as basics} from '@upclass/shared/data/warrior.ts';
import {profile} from './profile.mjs';
import {poseAt,socket,timing} from '../warrior-play-v99f/poses.mjs';
import {palette,wake} from '../warrior-play-v99f/blade.mjs';
import {paintSweep,durationS} from '../warrior-play-v99f/sweep.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';

const skill={kind:'skill',move:q,visual:profile};
const combo=basics.map((move,i)=>({kind:'basic',combo:i,move,visual:profile}));
const [s,h,end]=timing(skill),colors={};
for(let bits=0;bits<16;bits++){
  const [first,second,third]=combo.map(a=>palette(a,bits));
  assert.deepEqual(first,second);assert.deepEqual(first,third);
  assert.deepEqual(first,palette({...combo[0],visual:null},bits));
  assert.deepEqual(palette(skill,bits),palette({...skill,visual:null},bits));
  colors[bits&4?'wolf':'starter']=first;
  // The trail ends exactly at the socket of the equipped blade, even at impact.
  for(const a of [...combo,skill]){
    const at=timing(a)[1];
    assert.deepEqual(wake(a,at/1000,bits).samples.at(-1),socket(poseAt(a,at),bits));
  }
}
for(const a of combo){
  for(let ms=0;ms<=a.move.durationMs;ms+=4){
    assert.deepEqual(poseAt(a,ms),poseAt({...a,visual:null},ms));
  }
}
const high=poseAt(skill,s),low=poseAt(skill,h);
assert(low.root.y-high.root.y>35&&low.root.x-high.root.x>40);
assert(low.right.hand.y>high.right.hand.y+150);
assert.deepEqual(poseAt(skill,0),poseAt(skill,end));
for(const bits of [0,15]){
  const apex=socket(high,bits).tip,hit=socket(low,bits).tip;
  assert(hit[1]-apex[1]>300);
  // After passing the highest point, the tip must keep driving down through contact.
  let y=-Infinity;
  for(let ms=s+26;ms<=h;ms++){
    const p=socket(poseAt(skill,ms),bits).tip;
    assert(p[1]>=y,'tip reversed at '+ms);y=p[1];
  }
}
for(const face of [-1,1]){
  const point=(r,u)=>[r*face*320*Math.cos(u*q.spread/2),face*r*320*Math.sin(u*q.spread/2)];
  const tip=[face*82,-18];
  let prev=-Infinity;
  for(let ms=0;ms<=128;ms+=4){
    const t=ms/1000;
    const crest=profile.release({t,face,point,tip,grow:ease(t/.112),lo:1,hi:-1})(1);
    if(ms===0)assert.deepEqual(crest.at(-1),tip);
    const head=crest.at(-1)[1];
    assert(crest[0][1]<head&&head>=prev-.001,'downward release at '+ms);
    prev=head;
  }
}
assert(profile.crackReach(.065,-.6)>profile.crackReach(.065,.6));
const c=createCanvas(520,520).getContext('2d');
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  for(const t of [.035,.14,.4]){
    c.clearRect(0,0,520,520);
    paintSweep(c,t,{x:260,y:260,angle,spread:q.spread,radius:230,visual:profile},false);
    const data=c.getImageData(0,0,520,520).data;
    let count=0;
    for(let i=0;i<data.length;i+=4){
      if(!data[i+3])continue;
      const x=i/4%520-259.5,y=Math.floor(i/2080)-259.5;
      const u=x*Math.cos(angle)+y*Math.sin(angle),v=Math.abs(y*Math.cos(angle)-x*Math.sin(angle));
      assert(Math.hypot(x,y)<=231.5);
      assert(u*Math.sin(q.spread/2)-v*Math.cos(q.spread/2)>=-1.5);
      count++;
    }
    assert(count>0);
  }
}
const measured={format:'live rig',source:'Original UPCLASS Online V99f Warrior and V99g motion. Internal art preview. No added external assets.',
  faces:'right and mirrored left',order:['start','swing','contact','end'],
  movesMs:[...combo,skill].map(a=>[0,...timing(a)]),
  basicPalette:colors,skillPalette:palette(skill,15),direction:'overhead to ground',
  impact:{radius:q.beats[0].reach,spread:q.spread,tailSeconds:durationS}};
// The review decision belongs to the owner. Check the motion data without rewriting it.
const saved=JSON.parse(readFileSync(new URL('manifest.json',import.meta.url),'utf8'));
delete saved.status;
delete saved.approval;
assert.deepEqual(measured,saved);
console.log('PASS both blades, 16 kits, unchanged basics, downward swing and wave, clipping on four axes');
