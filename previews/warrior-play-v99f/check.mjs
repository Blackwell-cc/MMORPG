import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createCanvas,art} from '../warrior-rig-v99/io.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {paintCast,durationS as tail,sealAngle} from './cast.mjs';
import {paintSweep,durationS as release} from './sweep.mjs';
import {paintRibbon,paintEdge,wake,durationS as trail} from './blade.mjs';
import {strike,rollPose,poseAt,motionMs,socket} from './poses.mjs';
import {sweepArea,inSweep,interrupt,simulate} from '../warrior-play-v99e/simulation.mjs';
import {WARRIOR_BASIC_COMBO,WARRIOR_SKILL1} from '@upclass/shared/data/warrior.ts';
import {SLIME_LEAF} from '@upclass/shared/data/slime.ts';
import {DASH} from '@upclass/shared/data/dash.ts';

const origin={x:100,y:200},area=sweepArea(origin,0);
const mob=(d,a=0)=>({x:origin.x+Math.cos(a)*d,y:origin.y+Math.sin(a)*d,hp:1,id:String(d)});
const edge=area.radius+SLIME_LEAF.bodyRadius;
const inside=point=>inSweep(area,[point]).length;
assert(inside(mob(edge))&&!inside(mob(edge+.01)));
assert(inside(mob(area.radius,area.spread/2)));
assert(!inside(mob(area.radius,area.spread/2+.15)));
assert(!inside(mob(90,Math.PI)));
assert(!inside({...mob(100),mode:'dead'}));
assert(inSweep(sweepArea(origin,Math.PI),[mob(140,Math.PI)]).length===1);

// Contact follows the caster until the scheduled beat. One resolution per use.
function cast(cancel){
  let now=0,damage=0,contacts=0;
  const callbacks=[];
  const victim=mob(edge+20),hero={...origin,hp:1,level:1,dashUntil:0};
  const server={seq:0,mp:200,now:()=>now,monsters:new Map([[victim.id,victim]]),
    send:fn=>fn(),emit:{emit(){}},setMp(){},later:(at,fn)=>callbacks.push({at,fn}),
    damageMonster:()=>damage++};
  simulate(server,hero,{aimX:800,aimY:200,requestId:'Q'},'skill',now,'self','local',{
    start(){},contact:(_e,fan)=>{assert.equal(fan.x,hero.x);contacts++}
  });
  assert.equal(damage,0);assert.equal(callbacks.length,1);
  hero.x+=60;
  if(cancel)interrupt(server,now+60);
  for(const item of callbacks){now=item.at;item.fn()}
  assert.equal(contacts,cancel?0:1);assert.equal(damage,cancel?0:1);
}
cast(false);cast(true);
const img=await art(),canvas=createCanvas(520,580),c=canvas.getContext('2d');
let renders=0;
function outfits(rig){
  for(const dir of [-1,1]){
    const hashes=new Set();
    for(let bits=0;bits<16;bits++){
      c.clearRect(0,0,520,580);c.save();c.translate(260,560);c.scale(dir,1);
      dress(c,img,rig,bits);c.restore();renders++;
      hashes.add(createHash('sha256').update(c.getImageData(0,0,520,580).data).digest('hex'));
    }
    assert.equal(hashes.size,16,'all equipment combinations must remain distinguishable');
  }
}
import {strike as previousStrike} from '../warrior-play-v99e/poses.mjs';
import {UNIT} from '../../packages/client/src/art/world/units.ts';
const times=[],travel=[],spans=[];
// Maximum separation between any two tip positions, startup through contact.
// This is a visual measurement in world pixels, never a hit distance.
function span(a,draw){
  const points=Array.from({length:a.move.beats[0].atMs+1},(_,ms)=>socket(draw(a,ms/1000),15).tip);
  let widest=0;
  for(const [x,y] of points)for(const [u,v] of points)widest=Math.max(widest,Math.hypot(x-u,y-v));
  return Math.round(widest*.228*UNIT);
}
function near(a,b){assert(Math.abs(a-b)<1e-6,[a,b].join(' vs '))}
function continuity(a){
  const {atMs:h,swingAtMs:s,hitStopMs:pause}=a.move.beats[0];
  const frozen={...a,hitStopped:true,holdUntil:(h+pause)/1000};
  near(motionMs(frozen,(h+pause*.9)/1000),h);
  near(motionMs(frozen,a.move.durationMs/1000),a.move.durationMs);
  assert.equal(wake(a,0,15),null);
  const length=[];
  for(const bits of [0,15]){
    const points=wake(a,h/1000,bits).samples;
    assert.deepEqual(points.at(-1),socket(poseAt(a,h),bits));
    length.push(Math.round(points.slice(1).reduce((sum,q,i)=>sum+Math.hypot(
      q.tip[0]-points[i].tip[0],q.tip[1]-points[i].tip[1]),0)));
    for(let ms=0;ms<a.move.durationMs;ms+=7){
      const rig=poseAt(a,ms),{shoulder,elbow,hand}=rig.right;
      near(Math.hypot(shoulder.x-elbow.x,shoulder.y-elbow.y),50);
      near(Math.hypot(elbow.x-hand.x,elbow.y-hand.y),47);
      if(ms>=s&&ms<=h){
        const fx={action:a,rig,bits};
        paintRibbon(c,ms/1000,fx);paintEdge(c,ms/1000,fx);
      }
    }
  }
  assert(length[0]>130&&length[1]>length[0]);
  travel.push(length);
}
for(let j=0;j<2;j++){
  const action=(k)=>({kind:'basic',combo:k,move:WARRIOR_BASIC_COMBO[k]});
  const a=action(j);
  const end=poseAt(a,a.move.durationMs),next=poseAt(action(j+1),0);
  for(const key of ['root','head','chest','right','left','near','far'])assert.deepEqual(end[key],next[key]);
}
const fan={...area,x:260,y:265,radius:235};
function render(fn,t,p,calm=false){
  c.clearRect(0,0,520,580);fn(c,t,p,calm);
  const data=c.getImageData(0,0,520,580).data;
  return createHash('sha256').update(data).digest('hex');
}
const seal={x:260,y:265,contactS:.258};
const empty=render(paintCast,-1,seal);
assert.notEqual(render(paintCast,.10,seal),render(paintCast,.20,seal));
assert.equal(render(paintCast,.10,seal),render(paintCast,.10,seal));
assert.equal(render(paintCast,.258+tail,seal),empty);
assert.equal(sealAngle(.1,true),sealAngle(.2,true));
assert.equal(render(paintSweep,release,fan),empty);
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  assert.notEqual(render(paintSweep,.14,{...fan,angle}),empty);
  const data=c.getImageData(0,0,520,580).data;
  for(let y=0;y<580;y++)for(let x=0;x<520;x++){
    if(!data[(y*520+x)*4+3])continue;
    const dx=x+.5-fan.x,dy=y+.5-fan.y;
    assert(Math.hypot(dx,dy)<=fan.radius+1.5);
    const u=dx*Math.cos(angle)+dy*Math.sin(angle);
    const v=Math.abs(dy*Math.cos(angle)-dx*Math.sin(angle));
    assert(u*Math.sin(area.spread/2)-v*Math.cos(area.spread/2)>=-1.5);
  }
}
for(const [index,move] of [...WARRIOR_BASIC_COMBO,WARRIOR_SKILL1].entries()){
  const a={kind:move.targeting==='cone'?'skill':'basic',combo:index,move,startAt:0};
  const beat=move.beats[0];
  continuity(a);
  const previous=span(a,previousStrike),current=span(a,strike);
  assert(current>previous);spans.push({previous,current});
  times.push([0,beat.swingAtMs,beat.atMs,move.durationMs]);
  for(const ms of [beat.swingAtMs,beat.atMs,beat.atMs+.32*(move.durationMs-beat.atMs)])outfits(strike(a,ms/1000));
}
for(const t of [.17,.5,.86])outfits(rollPose(t).pose);
assert.equal(rollPose(0).angle,0);assert.equal(rollPose(1).angle,2*Math.PI);
assert.equal(rollPose(0).lift,0);assert.equal(rollPose(1).lift,0);
const manifest={status:'proposal',source:'UPCLASS Online Warrior rigs V99, V99b, V99c, shared move tables, local preview only',
  format:'live rig',faces:'right and mirrored left',slots:['top','pants','main hand','off hand'],
  order:['start','swing','contact','end'],movesMs:{basic:times.slice(0,3),skill:times[3]},dashMs:DASH.durationMs,
  art:'Original UPCLASS Online rig and painters. Internal review only, no new external assets.',
  effects:{bladeTrailMaxSeconds:trail,sealTailSeconds:tail,sweepSeconds:release},
  tipTravelRigPixels:travel,wolfTipSpanWorldPx:spans,
  sweep:{radius:area.radius,spreadRadians:area.spread,contact:'shared isInArea with monster body radius'},outfitRenders:renders};
writeFileSync(new URL('./manifest.json',import.meta.url),JSON.stringify(manifest,null,2)+'\n');
console.log('PASS geometry, moving origin, cancellation, timings and '+renders+' outfit renders');
